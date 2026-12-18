import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {verifyRuntimePackage,planRuntimeInventory,validateRuntimeRelativePath,PACKAGE_SHA256} from './gmail-runtime-build-contract.mjs';
const need=(v,c)=>{if(!v)throw Error(c);};
const sha=b=>createHash('sha256').update(b).digest('hex');
const LIMIT=512*1024*1024;
const TARGET='bundled/pythoncore-3.15-64-3.15.0.zip';
function zip64Extra(extra,values){
 let p=0,field=null;
 while(p<extra.length){
  need(p+4<=extra.length,'ZIP_EXTRA');
  const id=extra.readUInt16LE(p),n=extra.readUInt16LE(p+2);p+=4;
  need(p+n<=extra.length,'ZIP_EXTRA');
  if(id===1){need(field===null,'ZIP64_EXTRA_DUPLICATE');field=extra.subarray(p,p+n);}
  p+=n;
 }
 const required=values.filter(v=>v===0xffffffff).length;
 if(!required){need(field===null,'ZIP64_EXTRA_UNEXPECTED');return values;}
 need(field!==null&&field.length===required*8,'ZIP64_EXTRA_LENGTH');
 let at=0;
 return values.map(v=>{
  if(v!==0xffffffff)return v;
  const n=field.readBigUInt64LE(at);at+=8;
  need(n<=BigInt(LIMIT),'ZIP64_RANGE');return Number(n);
 });
}
export function readRuntimeZip(input,{msix=false}={}){

 need(Buffer.isBuffer(input)&&input.length>=22&&input.length<=LIMIT,'ZIP_SIZE');
 const b=Buffer.from(input);
 const u16=p=>b.readUInt16LE(p),u32=p=>b.readUInt32LE(p);
 let end=-1;
 for(let p=b.length-22;p>=Math.max(0,b.length-65557);p--){
  if(u32(p)===0x06054b50&&p+22+u16(p+20)===b.length){end=p;break;}
 }
 need(end>=0,'ZIP_END');
 let count=u16(end+10),start=u32(end+16),size=u32(end+12),directoryEnd=end;
 need(u16(end+4)===0&&u16(end+6)===0&&u16(end+8)===count,'ZIP_DIRECTORY');
 if(count===0xffff||start===0xffffffff||size===0xffffffff){
  const locator=end-20;
  need(locator>=0&&u32(locator)===0x07064b50&&u32(locator+4)===0&&u32(locator+16)===1,'ZIP64_LOCATOR');
  const safe=p=>{const n=b.readBigUInt64LE(p);need(n<=BigInt(Number.MAX_SAFE_INTEGER),'ZIP64_RANGE');return Number(n);};
  const record=safe(locator+8);
  need(record<=locator-56&&u32(record)===0x06064b50,'ZIP64_RECORD');
  const recordSize=safe(record+4);
  need(recordSize===44&&record+12+recordSize===locator&&u32(record+16)===0&&u32(record+20)===0,'ZIP64_RECORD');
  const actualCount=safe(record+32),actualSize=safe(record+40),actualStart=safe(record+48);
  need(safe(record+24)===actualCount&&(count===0xffff||count===actualCount)&&(size===0xffffffff||size===actualSize)&&(start===0xffffffff||start===actualStart),'ZIP64_CONFLICT');
  count=actualCount;size=actualSize;start=actualStart;directoryEnd=record;
 }
 need(count>0&&count<10000&&start<=directoryEnd&&size===directoryEnd-start,'ZIP_DIRECTORY');
 // Resolve physical boundaries independently of central-directory ordering.
 const offsets=[];
 let scan=start;
 for(let i=0;i<count;i++){
  need(scan+46<=directoryEnd&&u32(scan)===0x02014b50,'ZIP_CENTRAL');
  const n=u16(scan+28),x=u16(scan+30),c=u16(scan+32);
  need(scan+46+n+x+c<=directoryEnd,'ZIP_CENTRAL');
  const [, ,off]=zip64Extra(b.subarray(scan+46+n,scan+46+n+x),[u32(scan+24),u32(scan+20),u32(scan+42)]);
  need(off+30<=start&&u32(off)===0x04034b50,'ZIP_LOCAL');
  offsets.push(off);scan+=46+n+x+c;
 }
 need(scan===directoryEnd,'ZIP_DIRECTORY_LENGTH');
 offsets.sort((a,b)=>a-b);
 const boundaries=new Map();
 for(let i=0;i<offsets.length;i++){
  need(!boundaries.has(offsets[i]),'ZIP_LOCAL_MISMATCH');
  boundaries.set(offsets[i],offsets[i+1]??start);
 }
 let p=start,total=0;const seen=new Set(),ranges=[],out=[];
 for(let i=0;i<count;i++){
  need(p+46<=directoryEnd&&u32(p)===0x02014b50,'ZIP_CENTRAL');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed32=u32(p+20),length32=u32(p+24),n=u16(p+28),x=u16(p+30),c=u16(p+32),attr=u32(p+38),off32=u32(p+42);
  need(p+46+n+x+c<=directoryEnd&&u16(p+34)===0&&(flags&~0x80e)===0&&(method===0||method===8),'ZIP_FEATURE');
  const [length,packed,off]=zip64Extra(b.subarray(p+46+n,p+46+n+x),[length32,packed32,off32]);
  const name=b.subarray(p+46,p+46+n).toString('utf8');
  const dir=name.endsWith('/'),path=dir?name.slice(0,-1):name;
  if(!(msix&&!dir&&path==='[Content_Types].xml'))validateRuntimeRelativePath(path);
  const key=path.toLowerCase();
  need(!seen.has(key),'ZIP_DUPLICATE');seen.add(key);
  const type=(attr>>>16)&0xf000;
  need((attr&0x400)===0&&(type===0||type===(dir?0x4000:0x8000)),'ZIP_LINK');
  need(off+30<=start&&u32(off)===0x04034b50,'ZIP_LOCAL');
  const ln=u16(off+26),lx=u16(off+28),data=off+30+ln+lx;
  need(data<=start,'ZIP_LOCAL_MISMATCH');
  const [localLength,localPacked]=zip64Extra(b.subarray(off+30+ln,data),[u32(off+22),u32(off+18)]);
  const descriptor=(flags&8)!==0;
  need(data+packed<=start&&u16(off+6)===flags&&u16(off+8)===method&&b.subarray(off+30,off+30+ln).equals(b.subarray(p+46,p+46+n)),'ZIP_LOCAL_MISMATCH');
  need(descriptor?((u32(off+14)===0||u32(off+14)===crc)&&(localPacked===0||localPacked===packed)&&(localLength===0||localLength===length)):(u32(off+14)===crc&&localPacked===packed&&localLength===length),'ZIP_LOCAL_MISMATCH');
  let recordEnd=data+packed;
  if(descriptor){
   const matches=[];
   for(const signed of [false,true]){
    const q=recordEnd+(signed?4:0);
    if(signed&&(recordEnd+4>start||u32(recordEnd)!==0x08074b50))continue;
    for(const wide of [false,true]){
     const stop=q+(wide?20:12);
     if(stop>start||u32(q)!==crc)continue;
     if(wide?(b.readBigUInt64LE(q+4)===BigInt(packed)&&b.readBigUInt64LE(q+12)===BigInt(length)):(u32(q+4)===packed&&u32(q+8)===length))matches.push(stop);
    }
   }
   const exact=matches.filter(stop=>stop===boundaries.get(off));
   need(exact.length===1,'ZIP_DESCRIPTOR');
   recordEnd=exact[0];
  }
  total+=length;need(total<=LIMIT&&length<=128*1024*1024,'ZIP_EXPANSION');
  const raw=b.subarray(data,data+packed);
  const bytes=method===0?Buffer.from(raw):inflateRawSync(raw,{maxOutputLength:Math.max(1,length)});
  need(bytes.length===length,'ZIP_LENGTH');
  let check=0xffffffff;
  for(const v of bytes){check^=v;for(let j=0;j<8;j++)check=(check>>>1)^((check&1)?0xedb88320:0);}
  need(((check^0xffffffff)>>>0)===crc,'ZIP_CRC');
  ranges.push([off,recordEnd]);
  need(!dir||length===0,'ZIP_DIRECTORY_DATA');
  if(!dir)out.push({path,kind:'file',bytes});
  p+=46+n+x+c;
 }
 need(p===directoryEnd,'ZIP_DIRECTORY_LENGTH');
 ranges.sort((a,b)=>a[0]-b[0]);
 for(let i=1;i<ranges.length;i++)need(ranges[i-1][1]<=ranges[i][0],'ZIP_OVERLAP');
 return out;
}
export function bindOfficialRuntime(packageBytes){
 need(Buffer.isBuffer(packageBytes)&&packageBytes.length<=LIMIT,'ZIP_SIZE');
 const snapshot=Buffer.from(packageBytes);
 verifyRuntimePackage(snapshot);
 const outer=readRuntimeZip(snapshot,{msix:true});
 const entry=outer.find(e=>e.path===TARGET);
 need(entry,'RUNTIME_ZIP_MISSING');
 const inventory=planRuntimeInventory(readRuntimeZip(entry.bytes));
 const bindingBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_GMAIL_RUNTIME_BINDING_V1',packageSha256:PACKAGE_SHA256,zipPath:TARGET,zipSha256:sha(entry.bytes),inventorySha256:inventory.manifestSha256})+'\n');
 return {...inventory,bindingBytes,bindingSha256:sha(bindingBytes),packageBindingVerified:true,installationAuthorized:false,runtimeExecuted:false};
}
