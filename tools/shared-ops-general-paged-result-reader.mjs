import {createHash} from 'node:crypto';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
import {assembleReportParts} from '../controller/report-upload-verified.mjs';
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=(b,a='sha256')=>createHash(a).update(b).digest('hex');
const need=(ok,code)=>{if(!ok)throw Error(code);};
export function createGeneralPagedResultReader({token,repositories,fetchImpl=fetch,verifyOrigin,maxBytes=32*1024*1024}={}){
 need(typeof verifyOrigin==='function','GENERAL_PAGED_AUTHORITY_REQUIRED');
 need(Number.isSafeInteger(maxBytes)&&maxBytes>0&&maxBytes<=32*1024*1024,'GENERAL_PAGED_LIMIT');
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 async function readFile(repository,path,revision){
  const {bytes,blobSha}=await reader.file(repository,path,revision);
  need(digest(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')===blobSha,'GENERAL_PAGED_BLOB');
  return bytes;
 }
 return Object.freeze({async read({repository,revision,issueNumber,requestId,jobId,operation,expectedSha256,envelopeSha256}={}){
  need(sha(revision)&&hash(expectedSha256)&&hash(envelopeSha256)&&Number.isSafeInteger(issueNumber)&&issueNumber>0&&/^run-[0-9]{1,20}-[0-9]{1,3}-seat-[1-6]$/.test(jobId??'')&&/^pc-[a-z0-9-]{5,77}$/.test(requestId??'')&&/^[a-z0-9-]{1,96}$/.test(operation??''),'GENERAL_PAGED_IDENTITY');
  const binding={repository,revision,issueNumber,requestId,jobId,operation,expectedSha256,envelopeSha256};
  need(await verifyOrigin(binding)===true,'GENERAL_PAGED_ORIGIN');
  const base='results/'+jobId.slice(4),bytes=await readFile(repository,base+'.json',revision);
  need(digest(bytes)===envelopeSha256,'GENERAL_PAGED_ENVELOPE_HASH');
  const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
  const envelope=JSON.parse(decode(bytes)),t=envelope?.reportTransfer;
  const bound=x=>x?.schema==='ZGMINI_PC_RESULT_V1'&&x.jobId===jobId&&x.requestId===requestId&&x.operation===operation&&sha(x.actualExecutionSha)&&['PASS','FAIL','BLOCKED','UNKNOWN','STATE_UNKNOWN'].includes(x.status);
  need(bound(envelope)&&t?.status==='PAGED'&&t.fullSha256===expectedSha256&&Number.isSafeInteger(t.fullBytes)&&t.fullBytes>0&&t.fullBytes<=maxBytes&&Number.isSafeInteger(t.partCount)&&t.partCount>=1&&t.partCount<=1024,'GENERAL_PAGED_ENVELOPE');
  need(t.pathPattern===base+'.part-<0001..'+String(t.partCount).padStart(4,'0')+'>.json','GENERAL_PAGED_PATH');
  const parts=[];let total=0;
  for(let i=1;i<=t.partCount;i++){
   const raw=await readFile(repository,base+'.part-'+String(i).padStart(4,'0')+'.json',revision);
   const p=JSON.parse(decode(raw));
   need(typeof p?.data==='string','GENERAL_PAGED_PART');
   total+=Buffer.from(p.data,'base64').length;
   need(total<=t.fullBytes,'GENERAL_PAGED_SIZE');
   parts.push(p);
  }
  const report=assembleReportParts(envelope,parts);
  need(bound(report)&&report.status===envelope.status&&report.actualExecutionSha===envelope.actualExecutionSha,'GENERAL_PAGED_BINDING');
  return {report,evidenceSha256:expectedSha256,evidenceStatus:['COMPLETE','INCOMPLETE'].includes(report.returnContract?.status)?report.returnContract.status:'UNKNOWN'};
 }});
}
