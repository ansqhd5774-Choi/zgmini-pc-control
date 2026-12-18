import {createHash} from 'node:crypto';
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=b=>createHash('sha256').update(b).digest('hex');
const files=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs','tools/maintenance-agent.mjs','tools/maintenance-lock.mjs','tools/update.mjs','tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs'];
// Authority must authenticate protected bytes, approved installation and
// the exact normalizer generation before exposing any executable function.
export function createMaintenanceDeliveryReader({readProtectedGeneration,loadVerifiedNormalizer}={}){
 if(typeof readProtectedGeneration!=='function'||typeof loadVerifiedNormalizer!=='function')throw Error('MAINTENANCE_AUTHORITY_REQUIRED');
 const validate=(g,c)=>{
  if(g?.authenticated!==true||g.approvalVerified!==true||!hash(g.aclSha256)||!Buffer.isBuffer(g.manifestBytes)||!Buffer.isBuffer(g.ledgerBytes)||g.manifestBytes.length>131072||g.ledgerBytes.length>1048576)return null;
  const m=JSON.parse(g.manifestBytes),e=JSON.parse(g.ledgerBytes);
  if(m.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||!sha(m.sourceSha)||Object.keys(m.files??{}).length!==files.length||Object.keys(g.files??{}).length!==files.length||!files.every(p=>hash(m.files[p])&&Buffer.isBuffer(g.files[p])&&digest(g.files[p])===m.files[p]))return null;
  if(e.schema!=='ZGMINI_PC_MAINTENANCE_LEDGER_V1'||e.actor!=='ansqhd5774-Choi'||e.requestId!==c.requestId||e.issueNumber!==c.issueNumber||e.bodyDigest!==c.bodyDigest||!hash(e.bodyDigest)||!hash(e.fingerprint)||e.status!=='SUCCEEDED'||e.reportUploadStatus!=='VERIFIED'||e.reportUploadCode!=='REPORT_UPLOAD_VERIFIED'||!sha(e.targetControllerSha)||e.targetControllerSha!==c.installedSha||e.result?.requestId!==e.requestId||e.result.status!=='SUCCEEDED'||e.result.actualControllerSha!==e.targetControllerSha||e.result.targetControllerSha!==e.targetControllerSha||e.result.protectedStateUnchanged!==true||!Number.isFinite(Date.parse(e.completedAt)))return null;
  if(e.continuation!==undefined&&e.continuation?.revision!==1)return null;
  const ledgerSha256=digest(g.ledgerBytes);
  if(ledgerSha256!==c.requestLedgerSha256)return null;
  return {m,e,ledgerSha256,generation:JSON.stringify([g.aclSha256,digest(g.manifestBytes),ledgerSha256,...files.map(p=>m.files[p])])};
 };
 return async function readAuthenticatedDelivery(candidate){
  try{
   if(!candidate||typeof candidate.requestId!=='string'||!/^[a-z0-9][a-z0-9-]{7,79}$/.test(candidate.requestId)||!Number.isSafeInteger(candidate.issueNumber)||candidate.issueNumber<1)return null;
   const g=await readProtectedGeneration(candidate),v=validate(g,candidate);
   if(!v)return null;
   const pinned=Object.fromEntries(files.map(p=>[p,Buffer.from(g.files[p])]));
   const normalize=await loadVerifiedNormalizer({sourceSha:v.m.sourceSha,files:pinned,manifestBytes:Buffer.from(g.manifestBytes)});
   if(typeof normalize!=='function')return null;
   const e=v.e;
   let result=normalize({requestId:e.requestId,targetControllerSha:e.targetControllerSha,operation:'controller-update',targetWatchdogSourceSha:e.targetWatchdogSourceSha,watchdogManifestSha256:e.watchdogManifestSha256,writerEffectSha256:e.writerEffectSha256},e.result,e.result.code);
   if(result?.schema!=='ZGMINI_PC_MAINTENANCE_RESULT_V1'||result.requestId!==e.requestId||result.status!==e.result.status||result.actualControllerSha!==e.targetControllerSha||result.protectedStateUnchanged!==true)return null;
   if(['A_READONLY','B_WRITER_SOURCE'].includes(e.result.ciNativeEffect)&&hash(e.result.ciNativePolicySha256))result={...result,ciNativeEffect:e.result.ciNativeEffect,ciNativePolicySha256:e.result.ciNativePolicySha256};
   const bytes=Buffer.from(JSON.stringify(result,null,2)+'\n');
   if(bytes.length>1048576)return null;
   const after=validate(await readProtectedGeneration(candidate),candidate);
   if(!after||after.generation!==v.generation)return null;
   return {authenticated:true,requestId:e.requestId,issueNumber:e.issueNumber,bodyDigest:e.bodyDigest,ledgerSha256:v.ledgerSha256,revision:e.continuation?.revision===1?1:0,bytes};
  }catch{return null;}
 };
}

// Controller-only projection of the reviewed normalizer generation.
// No Maintenance agent or its executable dependencies are imported.
export function loadVerifiedControllerNormalizer({files}={}){
 const bytes=files?.['tools/maintenance-agent.mjs'];
 if(!Buffer.isBuffer(bytes)||createHash('sha1').update('blob '+bytes.length).update(Buffer.from([0])).update(bytes).digest('hex')!=='fc3c968e86cdd2accdac1e4ec10ce429c2c277c5')return null;
 const safe=x=>typeof x==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(x)?x:'UNSPECIFIED_FAILURE';
 return (q,f,code)=>{
  if(q.operation!=='controller-update'||f.status!=='SUCCEEDED')return null;
  return {schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId:q.requestId,targetControllerSha:q.targetControllerSha,
   ...(/^[a-z0-9][a-z0-9-]{7,79}$/.test(f.effectSuccessorOf??'')&&Number.isSafeInteger(f.effectSuccessorIssueNumber)&&f.effectSuccessorIssueNumber>0&&hash(f.effectSuccessorEvidenceSha256)?{effectSuccessorOf:f.effectSuccessorOf,effectSuccessorIssueNumber:f.effectSuccessorIssueNumber,effectSuccessorEvidenceSha256:f.effectSuccessorEvidenceSha256}:{}),
   status:'SUCCEEDED',code:safe(code??f.code??'UNKNOWN_OUTCOME'),lastPass:safe(f.lastPass??'NONE'),firstFail:safe(f.firstFail??'NONE'),
   actualControllerSha:sha(f.actualControllerSha??f.actualInstalledSha)?(f.actualControllerSha??f.actualInstalledSha):null,recoverySha:sha(f.recoverySha)?f.recoverySha:null,
   protectedStateUnchanged:typeof f.protectedStateUnchanged==='boolean'?f.protectedStateUnchanged:null,workflowEnabled:typeof f.workflowEnabled==='boolean'?f.workflowEnabled:null,
   ...(f.originalFailureCode?{originalFailureCode:safe(f.originalFailureCode),rollbackFailureCode:f.rollbackFailureCode?safe(f.rollbackFailureCode):null}:{}),
   ...(f.supervisorIdleWait&&Number.isSafeInteger(f.supervisorIdleWait.retryCount)&&f.supervisorIdleWait.retryCount>=0&&Number.isSafeInteger(f.supervisorIdleWait.elapsedMs)&&f.supervisorIdleWait.elapsedMs>=0&&typeof f.supervisorIdleWait.observedBusy==='boolean'?{supervisorIdleWait:{retryCount:f.supervisorIdleWait.retryCount,elapsedMs:f.supervisorIdleWait.elapsedMs,observedBusy:f.supervisorIdleWait.observedBusy}}:{})};
 };
}
