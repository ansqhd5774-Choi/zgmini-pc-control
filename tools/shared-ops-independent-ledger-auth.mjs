// Historical evidence only: never grants execution or publication authority.
import {createHash} from 'node:crypto';
import {validateUpdateRequest} from './maintenance-contract.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const decode=(bytes,expected)=>{
 if(!Buffer.isBuffer(bytes)||bytes.length>262144||!hash(expected)||digest(bytes)!==expected)throw Error('EVIDENCE_HASH');
 return JSON.parse(bytes.toString('utf8'));
};
// The caller must independently authenticate the observation, source and postcheck.
// This module is deliberately not wired into the publisher until those adapters exist.
export function verifyIndependentLedger({issue,manifestBytes,executionBytes,executionSha256,operatorBytes,operatorSha256,recoveryBeforeBytes,recoveryBeforeSha256,postcheck,source}={}){
 try{
  if(issue?.user?.id!==327938088||issue.user.login!=='ansqhd5774-Choi'||issue.pull_request||!Number.isSafeInteger(issue.number)||typeof issue.body!=='string'||!Buffer.isBuffer(manifestBytes))return null;
  const q=JSON.parse(issue.body),e=decode(executionBytes,executionSha256),o=decode(operatorBytes,operatorSha256);
  if(q.operation!=='controller-update'||!/^pc-update-[a-f0-9-]{36}$/.test(q.requestId??'')||e.schema!=='ZGMINI_PC_UPDATE_RESULT_V1'||e.requestId!==q.requestId||e.issueNumber!==issue.number||e.targetSha!==q.targetControllerSha||e.actualInstalledSha!==e.targetSha||e.status!=='PASS'||e.phase!=='PASS'||!sha(e.installedShaBefore))return null;
  validateUpdateRequest(q,manifestBytes,{actor:issue.user.login,installedSha:e.installedShaBefore});
  if(digest(manifestBytes)!==q.approvalManifestSha256||source?.authenticated!==true||!sha(source.revision)||!hash(source.sha256)||source.requestId!==q.requestId||source.targetSha!==e.targetSha)return null;
  if(postcheck?.authenticated!==true||postcheck.status!=='PASS'||postcheck.operation!=='core-status'||postcheck.requestId!==q.requestId+'-postcheck'||postcheck.actualExecutionSha!==e.targetSha||!Number.isSafeInteger(e.postIssueNumber)||postcheck.issueNumber!==e.postIssueNumber)return null;
  let route;
  if(o.schema==='ZGMINI_PUBLIC_B_OPERATOR_ONCE_V1'&&o.phase==='FINAL_RESULT'&&o.status==='PASS'&&o.code==='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'&&o.requestId===q.requestId&&o.issueNumber===issue.number&&o.targetSha===e.targetSha&&o.actualInstalledSha===e.targetSha&&source.route==='INDEPENDENT_B')route='INDEPENDENT_B';
  else if(issue.number===4263&&q.requestId==='pc-update-3f1c0413-37dd-4b44-900e-75c709d492ff'&&o.schema==='ZGMINI_B4263_RESUME_V1'&&o.phase==='DONE'&&o.status==='PASS'&&o.requestId===q.requestId&&o.controllerSha===e.targetSha&&o.leaseArchived===true&&o.postIssueNumber===e.postIssueNumber&&source.route==='RECOVER_4263'&&source.revision==='9a6a892e94d4362de7cd27761c567d708752a728'){
   const before=decode(recoveryBeforeBytes,recoveryBeforeSha256);
   if(o.originalLedgerSha256!==recoveryBeforeSha256||before.schema!==e.schema||before.requestId!==q.requestId||before.issueNumber!==issue.number||before.targetSha!==e.targetSha||before.installedShaBefore!==e.installedShaBefore||before.status!=='RUNNING'||before.phase!=='SWITCHED')return null;
   route='RECOVER_4263';
  }else return null;
  return {route,requestId:q.requestId,issueNumber:issue.number,targetSha:e.targetSha,historicalOnly:true,publicationAllowed:false};
 }catch{return null;}
}
