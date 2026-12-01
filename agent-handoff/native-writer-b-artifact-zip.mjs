import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {verifyNativeWriterBArtifactPair} from './native-writer-b-artifact-content.mjs';

const MAX_ARCHIVE=1048576,MAX_ENTRY=8192,MAX_TOTAL=16384,ENTRY_COUNT=2;
const crcTable=(()=>{const table=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);table[n]=c>>>0;}return table;})();
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
const fail=reason=>({state:'EVIDENCE_UNVERIFIED',reason,files:null,archiveDigestVerified:false});
function expectedNames(runId,files){
 const prefix='zgmini-ci-native-writer-b-'+runId+'-';
 const names=new Set(files.map(f=>f.name));
 if(names.size!==2||files.length!==2)return false;
 const json=[...names].find(n=>n.endsWith('.json')),txt=[...names].find(n=>n.endsWith('.txt'));
 if(!json||!txt)return false;
 const j=json.slice(prefix.length,-5),t=txt.slice(prefix.length,-4);
 const valid=s=>s==='setup-preflight'||s==='setup-execute'||/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
 return json.startsWith(prefix)&&txt.startsWith(prefix)&&j===t&&valid(j);
}
export function parseNativeWriterBArtifactZip({runId,zipBytes,expectedSize,expectedDigest}={}){
 try{
  if(!/^[1-9][0-9]{0,18}$/.test(String(runId))||!(zipBytes instanceof Uint8Array)||
   zipBytes.byteLength<22||zipBytes.byteLength>MAX_ARCHIVE||zipBytes.byteLength!==expectedSize||
   !/^sha256:[a-f0-9]{64}$/i.test(expectedDigest??''))return fail('ARCHIVE_METADATA_INVALID');
  const bytes=Buffer.from(zipBytes.buffer,zipBytes.byteOffset,zipBytes.byteLength);
  const digest='sha256:'+createHash('sha256').update(bytes).digest('hex');
  if(digest.toLowerCase()!==expectedDigest.toLowerCase())return fail('ARCHIVE_DIGEST_MISMATCH');

  let eocd=-1;
  const floor=Math.max(0,bytes.length-22-65535);
  for(let i=bytes.length-22;i>=floor;i--)if(bytes.readUInt32LE(i)===0x06054b50){eocd=i;break;}
  if(eocd<0)return fail('ZIP_EOCD_MISSING');
  const disk=bytes.readUInt16LE(eocd+4),cdDisk=bytes.readUInt16LE(eocd+6);
  const diskCount=bytes.readUInt16LE(eocd+8),count=bytes.readUInt16LE(eocd+10);
  const cdSize=bytes.readUInt32LE(eocd+12),cdOffset=bytes.readUInt32LE(eocd+16);
  const commentLength=bytes.readUInt16LE(eocd+20);
  if(disk!==0||cdDisk!==0||diskCount!==ENTRY_COUNT||count!==ENTRY_COUNT||
   commentLength!==bytes.length-eocd-22||cdOffset+cdSize!==eocd||
   cdOffset>bytes.length||cdSize>65536)return fail('ZIP_DIRECTORY_INVALID');

  const entries=[],seenNames=new Set(),seenOffsets=new Set();
  let cursor=cdOffset,total=0;
  for(let index=0;index<count;index++){
   if(cursor+46>eocd||bytes.readUInt32LE(cursor)!==0x02014b50)return fail('ZIP_CENTRAL_ENTRY_INVALID');
   const madeBy=bytes.readUInt16LE(cursor+4),flags=bytes.readUInt16LE(cursor+8);
   const method=bytes.readUInt16LE(cursor+10),crc=bytes.readUInt32LE(cursor+16);
   const compressed=bytes.readUInt32LE(cursor+20),uncompressed=bytes.readUInt32LE(cursor+24);
   const nameLength=bytes.readUInt16LE(cursor+28),extraLength=bytes.readUInt16LE(cursor+30);
   const entryComment=bytes.readUInt16LE(cursor+32),diskStart=bytes.readUInt16LE(cursor+34);
   const external=bytes.readUInt32LE(cursor+38),localOffset=bytes.readUInt32LE(cursor+42);
   const end=cursor+46+nameLength+extraLength+entryComment;
   if(end>eocd||nameLength<1||extraLength!==0||entryComment!==0||diskStart!==0||
    (flags&~0x0808)!==0||(method!==0&&method!==8)||compressed>MAX_ENTRY||uncompressed>MAX_ENTRY||
    total+uncompressed>MAX_TOTAL||localOffset>=cdOffset||seenOffsets.has(localOffset))return fail('ZIP_ENTRY_LIMIT_OR_FLAGS');
   const nameBytes=bytes.subarray(cursor+46,cursor+46+nameLength);
   if(!(flags&0x0800)&&nameBytes.some(b=>b>0x7f))return fail('ZIP_FILENAME_ENCODING_INVALID');
   const name=nameBytes.toString('utf8');
   if(!/^[A-Za-z0-9._-]+$/.test(name)||name.startsWith('.')||name.includes('..')||
    name.includes('/')||name.includes('\\')||seenNames.has(name))return fail('ZIP_FILENAME_INVALID');
   const unixMode=madeBy>>>8===3?(external>>>16)&0xffff:0;
   const fileType=unixMode&0xf000;
   if(fileType!==0&&fileType!==0x8000)return fail('ZIP_NONREGULAR_FILE');
   seenNames.add(name);seenOffsets.add(localOffset);total+=uncompressed;
   entries.push({name,flags,method,crc,compressed,uncompressed,localOffset});
   cursor=end;
  }
  if(cursor!==eocd)return fail('ZIP_DIRECTORY_TRAILING_DATA');
  entries.sort((a,b)=>a.localOffset-b.localOffset);
  const files=[];
  for(let index=0;index<entries.length;index++){
   const entry=entries[index],offset=entry.localOffset;
   if(offset+30>cdOffset||bytes.readUInt32LE(offset)!==0x04034b50)return fail('ZIP_LOCAL_HEADER_INVALID');
   const localFlags=bytes.readUInt16LE(offset+6),localMethod=bytes.readUInt16LE(offset+8);
   const localCrc=bytes.readUInt32LE(offset+14),localCompressed=bytes.readUInt32LE(offset+18);
   const localUncompressed=bytes.readUInt32LE(offset+22),nameLength=bytes.readUInt16LE(offset+26);
   const extraLength=bytes.readUInt16LE(offset+28),nameStart=offset+30,nameEnd=nameStart+nameLength;
   const dataStart=nameEnd+extraLength,dataEnd=dataStart+entry.compressed;
   const nextOffset=entries[index+1]?.localOffset??cdOffset;
   if(nameLength<1||extraLength!==0||nameEnd>cdOffset||dataEnd>nextOffset||
    localFlags!==entry.flags||localMethod!==entry.method||
    bytes.subarray(nameStart,nameEnd).toString('utf8')!==entry.name||
    (!(entry.flags&8)&&(localCrc!==entry.crc||localCompressed!==entry.compressed||localUncompressed!==entry.uncompressed))||
    ((entry.flags&8)&&!([0,entry.crc].includes(localCrc)&&[0,entry.compressed].includes(localCompressed)&&[0,entry.uncompressed].includes(localUncompressed))))return fail('ZIP_LOCAL_CENTRAL_MISMATCH');
   let descriptorEnd=dataEnd;
   if(entry.flags&8){
    const remaining=nextOffset-dataEnd;
    if(remaining!==12&&remaining!==16)return fail('ZIP_DATA_DESCRIPTOR_INVALID');
    const hasSignature=remaining===16&&bytes.readUInt32LE(dataEnd)===0x08074b50;
    const descriptorStart=dataEnd+(hasSignature?4:0);
    if(bytes.readUInt32LE(descriptorStart)!==entry.crc||
     bytes.readUInt32LE(descriptorStart+4)!==entry.compressed||
     bytes.readUInt32LE(descriptorStart+8)!==entry.uncompressed)return fail('ZIP_DATA_DESCRIPTOR_INVALID');
    descriptorEnd=nextOffset;
   }else if(dataEnd!==nextOffset)return fail('ZIP_ENTRY_OVERLAP');
   if(descriptorEnd>nextOffset)return fail('ZIP_ENTRY_OVERLAP');
   const compressed=bytes.subarray(dataStart,dataEnd);
   let content;
   try{content=entry.method===0?Buffer.from(compressed):inflateRawSync(compressed,{maxOutputLength:MAX_ENTRY});}catch{return fail('ZIP_DECOMPRESSION_FAILED');}
   if(content.length!==entry.uncompressed||crc32(content)!==entry.crc)return fail('ZIP_ENTRY_CHECKSUM_MISMATCH');
   files.push({name:entry.name,content:content.toString('utf8')});
  }
  if(!expectedNames(runId,files))return fail('ZIP_RECEIPT_FILE_SET_INVALID');
  const receipt=verifyNativeWriterBArtifactPair({runId,attempt:1,files});
  return {state:receipt.state,reason:receipt.reason??null,archiveDigestVerified:true,
   archiveSha256:digest,archiveSizeBytes:bytes.length,fileCount:files.length,
   receipt,files};
 }catch{return fail('ZIP_PARSE_FAILED');}
}
