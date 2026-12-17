// Explicit opt-in existing A-grade route. Never dispatch from the read-only coordinator.
import {createHash} from 'node:crypto';
import {buildPcJobIssue,submitPcJob} from '../tools/pc-job-request.mjs';
import {validateIsolatedVerifyRequest} from '../controller/cline-development-isolated-verify.mjs';
import {createClineReceiptRecovery} from './recipe-cline-recovery-r1.mjs';
const operation='cline-development-isolated-verify';
const sha=v=>createHash('sha256').update(v).digest('hex');
function checked(request){
 if(request?.operation!==operation||request.schema!=='ZGMINI_PC_JOB_V1')throw Error('INVALID_CLINE_REQUEST');
 const v=validateIsolatedVerifyRequest({schema:'ZGMINI_CLINE_ISOLATED_VERIFY_V1',requestId:request.requestId,sourceRepository:request.sourceRepository,sourceSha:request.sourceSha,targetBranch:request.sourceBranch,allowedFiles:request.allowedFiles,testFiles:request.testFiles,proposal:request.proposal});
 if(v.status!=='REQUEST_VALID')throw Error(v.code);
 const issue=buildPcJobIssue(request);
 return sha(issue.body);
}
export function verifiedIsolatedResult(request,result){
 return result?.schema==='ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1'&&result.requestId===request.requestId&&result.sourceSha===request.sourceSha&&result.targetBranch===request.sourceBranch&&result.status==='PASS'&&result.code==='ISOLATED_APPLY_AND_TEST_PASS'&&result.cleanupVerified===true&&result.operationalWrites===0&&result.providerCalls===0&&result.d1Writes===0&&result.developmentStages?.apply==='VERIFIED_ISOLATED'&&result.developmentStages?.test==='PASS'&&result.developmentStages?.commitOrPr==='NOT_EXECUTED'&&result.developmentStages?.deployment==='NOT_EXECUTED'&&result.testResult?.status==='PASS'&&result.testResult.executed===true;
}
// store: trusted private single-writer checkpoint. recover: existing authenticated
// exact issue/run/result reader, returns {requestBodySha256,result} or null.
// Reconciliation precedes submission; a persisted intent is never blindly replayed.
export async function advanceClineVerification({request,sourceEvidence,store,recover=createClineReceiptRecovery(),submit=submitPcJob,submitRequested=false}){
 const identity=checked(request);
 if(sourceEvidence?.status!=='PASS'||sourceEvidence.code!=='SOURCE_COMMIT_READONLY_VERIFIED'||sourceEvidence.sourceSha!==request.sourceSha||sourceEvidence.executedCandidateCode!==false)throw Error('SOURCE_EVIDENCE_UNVERIFIED');
 if(typeof recover!=='function')throw Error('RECOVERY_ADAPTER_REQUIRED');
 const previous=store.load();
 if(previous!==null&&(previous.schema!=='ZGMINI_RECIPE_CLINE_CHECKPOINT_R1'||previous.identity!==identity||previous.requestId!==request.requestId))throw Error('CHECKPOINT_IDENTITY_MISMATCH');
 const save=(state,extra={})=>{const row={schema:'ZGMINI_RECIPE_CLINE_CHECKPOINT_R1',identity,requestId:request.requestId,sourceSha:request.sourceSha,state,automaticRetries:0,...extra};store.save(row);return row;};
 const found=await recover({requestId:request.requestId,requestBodySha256:identity,issueNumber:previous?.issueNumber??null});
 if(found!==null){
  if(found?.requestBodySha256!==identity)return save('RECONCILIATION_REQUIRED');
  if(found.pending===true&&Number.isSafeInteger(found.issueNumber)&&found.issueNumber>0)return save('SUBMITTED_NOT_EXECUTED',{issueNumber:found.issueNumber});
  if(verifiedIsolatedResult(request,found.result))return save('PASS',{code:found.result.code,cleanupVerified:true,operationalWrites:0});
  const failure=found.result;
  const bound=failure?.schema==='ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1'&&failure.requestId===request.requestId&&failure.sourceSha===request.sourceSha&&failure.targetBranch===request.sourceBranch;
  const safeCode=bound&&typeof failure.code==='string'&&/^[A-Z][A-Z0-9_]{0,99}$/.test(failure.code)&&!/(?:DO_NOT_PUBLISH|CANARY|SECRET|TOKEN|PASSWORD|API_KEY|AUTHORIZATION|PRIVATE_KEY)/.test(failure.code)?failure.code:null;
  return save('RECONCILIATION_REQUIRED',{code:'ORIGINAL_RESULT_NOT_VERIFIED',...(safeCode?{originalResultCode:safeCode}:{})});
 }
 if(previous!==null)return previous.state==='PASS'?save('RECONCILIATION_REQUIRED'):previous;
 if(submitRequested!==true)return {state:'READY_FOR_EXPLICIT_SUBMISSION',automaticRetries:0};
 save('SUBMISSION_INTENT');
 let reply;
 try{reply=await submit(request);}catch{return save('SUBMISSION_STATE_UNKNOWN');}
 if(reply?.state==='SUBMITTED_NOT_EXECUTED'&&Number.isSafeInteger(reply.issueNumber)&&reply.issueNumber>0)return save(reply.state,{issueNumber:reply.issueNumber});
 return save('RECONCILIATION_REQUIRED');
}
