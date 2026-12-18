import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {verifyRuntimePackage,planRuntimeInventory,validateRuntimeRelativePath,PACKAGE_SHA256} from './gmail-runtime-build-contract.mjs';
const need=(v,c)=>{if(!v)throw Error(c);};
const sha=b=>createHash('sha256').update(b).digest('hex');
const LIMIT=512*1024*1024;
const TARGET='bundled/pythoncore-3.15-64-3.15.0.zip';
export function readRuntimeZip(input){
 need(Buffer.isBuffer(input)&&input.length>=22&&input.length<=LIMIT,'ZIP_SIZE');
 const b=Buffer.from(input);
 const u16=p=>b.readUInt16LE(p),u32=p=>b.readUInt32LE(p);
 let end=-1;
 for(let p=b.length-22;p>=Math.max(0,b.length-65557);p--){
  if(u32(p)===0x06054b50&&p+22+u16(p+20)===b.length){end=p;break;}
 }
 need(end>=0,'ZIP_END');
 const count=u16(end+10),start=u32(end+16),size=u32(end+12);
 need(u16(end+4)===0&&u16(end+6)===0&&u16(end+8)===count&&count>0&&count<10000&&start+size===end,'ZIP_DIRECTORY');
 let p=start,total=0;const seen=new Set(),ranges=[],out=[];
 for(let i=0;i<count;i++){
  need(p+46<=end&&u32(p)===0x02014b50,'ZIP_CENTRAL');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed=u32(p+20),length=u32(p+24),n=u16(p+28),x=u16(p+30),c=u16(p+32),attr=u32(p+38),off=u32(p+42);
  need(p+46+n+x+c<=end&&u16(p+34)===0&&(flags&~0x806)===0&&(method===0||method===8),'ZIP_FEATURE');
  const name=b.subarray(p+46,p+46+n).toString('utf8');
  const dir=name.endsWith('/'),path=dir?name.slice(0,-1):name;
  validateRuntimeRelativePath(path);
  const key=path.toLowerCase();
  need(!seen.has(key),'ZIP_DUPLICATE');seen.add(key);
  const type=(attr>>>16)&0xf000;
  need((attr&0x400)===0&&(type===0||type===(dir?0x4000:0x8000)),'ZIP_LINK');
  need(off+30<=start&&u32(off)===0x04034b50,'ZIP_LOCAL');
  const ln=u16(off+26),lx=u16(off+28),data=off+30+ln+lx;
  need(data+packed<=start&&u16(off+6)===flags&&u16(off+8)===method&&u32(off+14)===crc&&u32(off+18)===packed&&u32(off+22)===length&&b.subarray(off+30,off+30+ln).equals(b.subarray(p+46,p+46+n)),'ZIP_LOCAL_MISMATCH');
  total+=length;need(total<=LIMIT&&length<=128*1024*1024,'ZIP_EXPANSION');
  const raw=b.subarray(data,data+packed);
  const bytes=method===0?Buffer.from(raw):inflateRawSync(raw,{maxOutputLength:Math.max(1,length)});
  need(bytes.length===length,'ZIP_LENGTH');
  let check=0xffffffff;
  for(const v of bytes){check^=v;for(let j=0;j<8;j++)check=(check>>>1)^((check&1)?0xedb88320:0);}
  need(((check^0xffffffff)>>>0)===crc,'ZIP_CRC');
  ranges.push([off,data+packed]);
  need(!dir||length===0,'ZIP_DIRECTORY_DATA');
  if(!dir)out.push({path,kind:'file',bytes});
  p+=46+n+x+c;
 }
 need(p===end,'ZIP_DIRECTORY_LENGTH');
 ranges.sort((a,b)=>a[0]-b[0]);
 for(let i=1;i<ranges.length;i++)need(ranges[i-1][1]<=ranges[i][0],'ZIP_OVERLAP');
 return out;
}
export function bindOfficialRuntime(packageBytes){
 need(Buffer.isBuffer(packageBytes)&&packageBytes.length<=LIMIT,'ZIP_SIZE');
 const snapshot=Buffer.from(packageBytes);
 verifyRuntimePackage(snapshot);
 const outer=readRuntimeZip(snapshot);
 const entry=outer.find(e=>e.path===TARGET);
 need(entry,'RUNTIME_ZIP_MISSING');
 const inventory=planRuntimeInventory(readRuntimeZip(entry.bytes));
 const bindingBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_GMAIL_RUNTIME_BINDING_V1',packageSha256:PACKAGE_SHA256,zipPath:TARGET,zipSha256:sha(entry.bytes),inventorySha256:inventory.manifestSha256})+'\n');
 return {...inventory,bindingBytes,bindingSha256:sha(bindingBytes),packageBindingVerified:true,installationAuthorized:false,runtimeExecuted:false};
}
