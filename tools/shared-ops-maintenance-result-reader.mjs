import {createHash} from 'node:crypto';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^(?:pc-(?:update-)?)?[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
const digest=(b,a='sha256')=>createHash(a).update(b).digest('hex');
const need=(x,c)=>{if(!x)throw Error(c);};
export function createMaintenanceResultReader({token,repositories,fetchImpl=fetch,receiptReader,verifyResultOrigin,readPostcheck,verifyEvidenceCompleteness}={}){
 need(typeof receiptReader?.read==='function'&&typeof verifyResultOrigin==='function','MAINTENANCE_AUTHORITY_REQUIRED');
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 return Object.freeze({async read({issueNumber,receiptSha256,revision,resultSha256,continuation=false}={}){
  need(Number.isSafeInteger(issueNumber)&&issueNumber>0&&hash(receiptSha256)&&sha(revision)&&hash(resultSha256)&&typeof continuation==='boolean','MAINTENANCE_IDENTITY');
  const receipt=await receiptReader.read({issueNumber,grade:'B',expectedSha256:receiptSha256});
  need(receipt?.grade==='B'&&receipt.issueNumber===issueNumber&&receipt.evidenceSha256===receiptSha256&&id(receipt.maintenanceRequestId),'MAINTENANCE_RECEIPT');
  const requestId=receipt.maintenanceRequestId;
  const path='results/maintenance-'+requestId+(continuation?'-continuation-1':'')+'.json';
  const {bytes,blobSha}=await reader.file(repository,path,revision);
  need(digest(bytes)===resultSha256&&digest(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')===blobSha,'MAINTENANCE_INTEGRITY');
  const result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  need(result?.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&result.requestId===requestId&&typeof result.status==='string'&&typeof result.code==='string','MAINTENANCE_BINDING');
  const binding={repository,issueNumber,requestId,receiptSha256,revision,resultSha256,continuation};
  need(await verifyResultOrigin(binding)===true,'MAINTENANCE_ORIGIN');
  const installationStatus=receipt.status==='SUCCEEDED'&&result.status==='SUCCEEDED'?'SUCCEEDED':receipt.status===result.status?result.status:'UNKNOWN';
  let evidenceStatus='UNKNOWN';
  if(receipt.status!==result.status)evidenceStatus='INCOMPLETE';
  else if(typeof verifyEvidenceCompleteness==='function'){
   try{
    const e=await verifyEvidenceCompleteness(binding,result);
    if(e?.requestId===requestId&&e.resultSha256===resultSha256&&e.authenticated===true&&['COMPLETE','INCOMPLETE'].includes(e.status))evidenceStatus=e.status;
   }catch{/* Completeness unavailable; retain authenticated original. */}
  }
  let postcheckStatus='UNKNOWN',postcheckEvidenceSha256=null;
  if(typeof readPostcheck==='function'){
   let p;try{p=await readPostcheck(binding);}catch{/* Preserve original result. */}
   if(p?.authenticated===true&&p.requestId===requestId&&p.resultSha256===resultSha256&&hash(p.evidenceSha256)&&['PASS','FAIL','BLOCKED'].includes(p.status)){postcheckStatus=p.status;postcheckEvidenceSha256=p.evidenceSha256;}
  }
  return {requestId,evidenceStatus,installationStatus,receiptStatus:receipt.status,resultStatus:result.status,code:result.code,postcheckStatus,postcheckEvidenceSha256,evidenceSha256:resultSha256,actualControllerSha:sha(result.actualControllerSha)?result.actualControllerSha:null,writerSourceSha:sha(result.writerSourceSha)?result.writerSourceSha:null,writerManifestSha256:hash(result.writerManifestSha256)?result.writerManifestSha256:null};
 }});
}
