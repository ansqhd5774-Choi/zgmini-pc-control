// Fixed #7735 original-request CAS evidence. Read-only; never archives,
// resumes intake, deletes claims, changes installation state or authorizes B.
import {createHash} from 'node:crypto';
import path from 'node:path';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';

const ORIGINAL='pc-update-77160000-0000-4000-8000-202612160001';
const SUCCESSOR='pc-update-77160000-0000-4000-8000-202612160002';
const ORIGINAL_ISSUE=7726;
const SUCCESSOR_ISSUE=7731;
const OWNER='ansqhd5774-Choi';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const BEFORE='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const TARGET='9e5e8f419a95cc72c088cf48ff709626cca69e6c';
const CONTROL='E:\\ZGmini\\automation\\pc-control';
const MAINT='E:\\ZGmini\\automation\\pc-maintenance';
const W=path.win32;
const SHA=/^[a-f0-9]{64}$/;
const digest=value=>createHash('sha256').update(value).digest('hex');
const idHash=id=>digest(Buffer.from(id,'utf8'));
const unknown=(code='ORIGINAL_CAS_EVIDENCE_UNVERIFIED')=>Object.freeze({
 schema:'ZGMINI_7735_ORIGINAL_CAS_CONTENT_A_V1',status:'UNVERIFIED',code,
 approvedPackage:null,requestLedger:null,effectClaim:null,backlog:null,
 host:null,successor:{requestLedger:'UNVERIFIED',effectClaim:'UNVERIFIED'},
 archiveAuthorized:false,executionAuthorized:false,recoveryEligible:false,
 operationalWrites:0,providerCalls:0,d1Writes:0
});
function readStable(file,root,readBytes,maxBytes=131072){
 const opts={verifiedRoot:root,minBytes:2,maxBytes};
 let first,second;
 try{first=readBytes(file,opts);}catch{return {state:'UNVERIFIED',bytes:null};}
 if(first?.ok!==true||!Buffer.isBuffer(first.bytes)){
  return {state:first?.reason==='MISSING'?'ABSENT':'UNVERIFIED',bytes:null};
 }
 try{second=readBytes(file,opts);}catch{return {state:'UNVERIFIED',bytes:null};}
 if(second?.ok!==true||!Buffer.isBuffer(second.bytes)||
  !first.bytes.equals(second.bytes))return {state:'UNVERIFIED',bytes:null};
 return {state:'READ',bytes:second.bytes,sha256:digest(second.bytes),byteLength:second.bytes.length};
}
function parseJson(read){
 if(read?.state!=='READ')return null;
 try{const value=JSON.parse(read.bytes.toString('utf8'));
  return value&&typeof value==='object'&&!Array.isArray(value)?value:null;
 }catch{return null;}
}
function sha(value){return typeof value==='string'&&SHA.test(value);}
function validReplayState(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 if(value.status==='DONE'||value.status==='SKIPPED_RESULT_PRESENT')return true;
 return value.status==='REJECTED_INVALID_ORIGINAL'&&sha(value.originalBodySha256);
}
function readPath(relative,root,readBytes,maxBytes){
 return readStable(W.join(root,...relative.split('/')),root,readBytes,maxBytes);
}
export function project7735OriginalCasEvidence({
 approvedPackage,requestLedger,effectClaim,backlog,host,
 successorRequestLedger,successorEffectClaim
}={}){
 const pkg=parseJson(approvedPackage),request=parseJson(requestLedger),
  effect=parseJson(effectClaim),state=parseJson(backlog),installed=parseJson(host);
 const issue=pkg?.issue,rawText=pkg?.manifestRawBase64;
 let raw=null,manifest=null;
 try{
  if(typeof rawText==='string'&&/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(rawText)){
   raw=Buffer.from(rawText,'base64');
   if(raw.length>0&&raw.toString('base64')===rawText)manifest=JSON.parse(raw.toString('utf8'));
  }
 }catch{}
 const packageValid=approvedPackage?.state==='READ'&&pkg?.actor===OWNER&&
  pkg.issueNumber===ORIGINAL_ISSUE&&issue?.schema==='ZGMINI_PC_MAINTENANCE_REQUEST_V1'&&
  issue.requestId===ORIGINAL&&issue.chatId==='chat-7716-w05-parity-20261216'&&
  issue.operation==='controller-update'&&issue.controlRepository===REPO&&
  issue.targetControllerSha===TARGET&&sha(issue.approvalManifestSha256)&&
  Buffer.isBuffer(raw)&&digest(raw)===issue.approvalManifestSha256&&
  manifest?.installedSha===BEFORE&&manifest?.targetSha===TARGET&&
  Array.isArray(manifest.allowFiles)&&manifest.allowFiles.length===3&&
  pkg.manifest&&JSON.stringify(pkg.manifest)===JSON.stringify(manifest);
 const packageSha=approvedPackage?.state==='READ'?approvedPackage.sha256:null;
 const key=packageValid?digest(Buffer.from(JSON.stringify({
  operation:'controller-update',installedSha:manifest.installedSha,
  targetSha:manifest.targetSha,manifest
 }))):null;
 const bodyDigest=packageValid?digest(Buffer.from(JSON.stringify(issue))):null;
 const requestValid=requestLedger?.state==='READ'&&request?.schema==='ZGMINI_PC_MAINTENANCE_LEDGER_V1'&&
  request.requestId===ORIGINAL&&request.issueNumber===ORIGINAL_ISSUE&&request.actor===OWNER&&
  request.targetControllerSha===TARGET&&sha(request.bodyDigest)&&request.bodyDigest===bodyDigest&&
  sha(request.fingerprint)&&typeof request.status==='string'&&/^[A-Z_]{2,40}$/.test(request.status);
 const effectValid=effectClaim?.state==='READ'&&effect?.schema==='ZGMINI_PC_MAINTENANCE_EFFECT_V1'&&
  effect.key===key&&effect.requestId===ORIGINAL&&effect.issueNumber===ORIGINAL_ISSUE&&effect.actor===OWNER;
 let backlogValid=false,backlogWindows=null,backlogOpenWindows=null,replayCount=null,
  replaysTerminal=false;
 if(backlog?.state==='READ'&&state?.schema==='ZGMINI_PC_BACKLOG_V1'&&
   state.requestId===ORIGINAL&&Array.isArray(state.windows)&&state.windows.length>=1&&
   state.windows.length<=8&&state.replays&&typeof state.replays==='object'&&!Array.isArray(state.replays)){
  const windows=state.windows;
  backlogValid=windows.every(w=>{
   const start=Date.parse(w?.pausedAt??'');
   const end=w?.resumedAt==null?null:Date.parse(w.resumedAt);
   return Number.isFinite(start)&&(end===null||(Number.isFinite(end)&&end>=start));
  });
  if(backlogValid){
   backlogWindows=windows.length;
   backlogOpenWindows=windows.filter(w=>w.resumedAt==null).length;
   const rows=Object.entries(state.replays);
   replayCount=rows.length;
   replaysTerminal=rows.every(([k,v])=>/^\\d{1,10}$/.test(k)&&validReplayState(v));
  }
 }
 const hostValid=host?.state==='READ'&&installed?.controllerSourceSha===BEFORE&&
  installed.controllerFiles&&typeof installed.controllerFiles==='object'&&
  !Array.isArray(installed.controllerFiles)&&Object.keys(installed.controllerFiles).length>=1&&
  Object.values(installed.controllerFiles).every(sha);
 const successorRequest=parseJson(successorRequestLedger),successorEffect=parseJson(successorEffectClaim);
 const successorRequestState=successorRequestLedger?.state??'UNVERIFIED';
 const successorEffectState=successorEffectClaim?.state??'UNVERIFIED';
 const successorRequestValid=successorRequestState==='ABSENT'||
  (successorRequestState==='READ'&&successorRequest?.requestId===SUCCESSOR&&
   successorRequest.issueNumber===SUCCESSOR_ISSUE&&successorRequest.actor===OWNER&&
   sha(successorRequest.bodyDigest)&&sha(successorRequest.fingerprint));
 const successorEffectValid=successorEffectState==='ABSENT'||
  (successorEffectState==='READ'&&successorEffect?.schema==='ZGMINI_PC_EFFECT_SUCCESSOR_V1'&&
   successorEffect.key===key&&successorEffect.parentRequestId===ORIGINAL&&
   successorEffect.requestId===SUCCESSOR&&successorEffect.issueNumber===SUCCESSOR_ISSUE&&
   successorEffect.actor===OWNER&&sha(successorEffect.bodyDigest)&&
   successorEffect.approvalManifestSha256===issue?.approvalManifestSha256&&
   sha(successorEffect.priorReceiverSha256)&&sha(successorEffect.priorUpdaterSha256));
 const required=packageValid&&requestValid&&effectValid&&backlogValid&&hostValid&&
  successorRequestValid&&successorEffectValid;
 return Object.freeze({
  schema:'ZGMINI_7735_ORIGINAL_CAS_CONTENT_A_V1',
  status:required?'OBSERVED':'UNVERIFIED',
  code:required?'ORIGINAL_B_EFFECT_AND_BACKLOG_BYTES_READONLY_VERIFIED':
   'ORIGINAL_B_EFFECT_OR_BACKLOG_CAS_UNVERIFIED',
  approvedPackage:{status:packageValid?'MATCHED':'UNVERIFIED',
   sha256:packageSha,manifestSha256:packageValid?digest(raw):null,
   allowFileCount:packageValid?manifest.allowFiles.length:null},
  requestLedger:{status:requestValid?'MATCHED':'UNVERIFIED',
   sha256:requestLedger?.state==='READ'?requestLedger.sha256:null,
   issueNumber:requestValid?request.issueNumber:null,
   terminalStatus:requestValid?request.status:null},
  effectClaim:{status:effectValid?'MATCHED':'UNVERIFIED',
   sha256:effectClaim?.state==='READ'?effectClaim.sha256:null,
   effectKeySha256:key},
  backlog:{status:backlogValid?'OBSERVED':'UNVERIFIED',
   sha256:backlog?.state==='READ'?backlog.sha256:null,
   windows:backlogWindows,openWindows:backlogOpenWindows,
   replayCount,replaysTerminal},
  host:{status:hostValid?'MATCHED':'UNVERIFIED',
   sha256:host?.state==='READ'?host.sha256:null,
   installedShaMatchesOriginal:hostValid},
  successor:{
   requestLedger:successorRequestState==='ABSENT'?'ABSENT':successorRequestValid?'MATCHED':'UNVERIFIED',
   effectClaim:successorEffectState==='ABSENT'?'ABSENT':successorEffectValid?'MATCHED':'UNVERIFIED',
   successorRequestStatus:successorRequestValid&&successorRequestState==='READ'?successorRequest.status:null
  },
  archiveAuthorized:false,executionAuthorized:false,recoveryEligible:false,
  operationalWrites:0,providerCalls:0,d1Writes:0
 });
}
/** Fixed paths and IDs only. Every existing file is opened twice through the
 * symlink/hardlink-safe byte reader. No input can select a path or request ID.
 */
export function inspect7735OriginalCasReadonly({readBytes=readFixedReadonlyBytes}={}){
 try{
  const approvedPackage=readPath('approved/'+ORIGINAL+'.json',MAINT,readBytes,262144);
  const packageData=parseJson(approvedPackage),issue=packageData?.issue;
  let manifest=null,raw=null,key=null;
  try{
   raw=Buffer.from(packageData?.manifestRawBase64??'','base64');
   manifest=JSON.parse(raw.toString('utf8'));
   if(raw.length===0||raw.toString('base64')!==packageData.manifestRawBase64)throw Error();
   key=digest(Buffer.from(JSON.stringify({operation:'controller-update',
    installedSha:manifest.installedSha,targetSha:manifest.targetSha,manifest})));
  }catch{key=null;}
  const originalHash=idHash(ORIGINAL),successorHash=idHash(SUCCESSOR);
  const effectKey=key??'0'.repeat(64);
  const requestLedger=readPath('requests/'+originalHash+'.json',MAINT,readBytes,131072);
  const effectClaim=key?readPath('requests/effect-'+effectKey+'.json',MAINT,readBytes,131072):
   {state:'UNVERIFIED'};
  const backlog=readPath('backlog/'+ORIGINAL+'.json',MAINT,readBytes,131072);
  const host=readPath('host.json',CONTROL,readBytes,262144);
  const successorRequestLedger=readPath('requests/'+successorHash+'.json',MAINT,readBytes,131072);
  const successorEffectClaim=key?readPath('requests/effect-'+effectKey+'-successor-'+originalHash+'.json',MAINT,readBytes,131072):
   {state:'UNVERIFIED'};
  return project7735OriginalCasEvidence({approvedPackage,requestLedger,effectClaim,
   backlog,host,successorRequestLedger,successorEffectClaim});
 }catch{return unknown('ORIGINAL_CAS_FIXED_READ_FAILED');}
}
