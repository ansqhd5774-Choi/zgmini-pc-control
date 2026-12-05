// Fixed entry for the installed, authenticated independent Maintenance Receiver.
// No CLI, scheduler, arbitrary paths or commands in Issue input.
import {readIndependentWriterRequest,authorizeIndependentScopedWriter,sha256,validateWriterBPreparationEffect,assertCompletedOpenWriterA} from './contract.mjs';
import {validateScopedPreparationIssue,readScopedWriterLedger} from './single-pc-owner-once.mjs';
import {validatePreimageApproval} from '../controller/preimage-manifest-contract.mjs';
import {assertScopedWriterBBaseBeforeCandidate,prepareScopedWriterBValidated,makeWindowsBAdapter} from './windows-adapter.mjs';
import {performWriterBInstall,safeWriterBIdleObservation,safeWriterBPreimageCheck} from './installer.mjs';
import {writerBImportDiagnosticProjection} from './import-availability.mjs';
import {authorizeIndependentNativeWriter,executeNativeCoreRelease,hasNativeCoreRegistration} from './native-core-release.mjs';
export {hasNativeCoreRegistration};
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};

// Called only after authenticating the fixed A request. Both read-only paths
// are derived from that request and pinned by the Receiver to the same Main
// SHA. Keep scope validation and error precedence before effect acceptance.
export async function readIndependentWriterApprovals(aRequest,readApprovalBlob){
 const scopePath=aRequest.preimageManifestPath;
 const [scopeRead,effectRead]=await Promise.allSettled([
  Promise.resolve().then(()=>readApprovalBlob(scopePath)),
  Promise.resolve().then(()=>readApprovalBlob(scopePath.replace('/writer-preimage/','/writer-effects/')))
 ]);
 if(scopeRead.status==='rejected')throw scopeRead.reason;
 const scope=validatePreimageApproval(scopeRead.value,{
  expectedSha256:aRequest.preimageManifestSha256,manifestPath:scopePath});
 if(effectRead.status==='rejected')throw effectRead.reason;
 return {scope,effectBytes:effectRead.value};
}

// A terminal receipt cannot override cancellation, reopening or edits.
export function assertIndependentOpenAUnchanged(context,original,current){
 validateScopedPreparationIssue({...context,issue:current});
 need(original?.state==='open'&&original.body===current.body&&
  original.number===current.number,
  'WRITER_B_PREPARATION_A_DRIFT_STOP');
}

// All evidence is obtained from the Receiver's actual canonical API and the
// fixed protected local ledger. The caller does not supply a manifest or
// choose a path, command, candidate repository or execution source.
export async function executeIndependentWriterB(ports){
 try{return await executeValidatedIndependentWriterB(ports);}
 catch(error){if(error&&typeof error==='object')Object.assign(error,writerBImportDiagnosticProjection(error));throw error;}
}
async function executeValidatedIndependentWriterB({repository,identity,issue,controlSha,
 getIssue,readApprovalBlob,stageCandidate,verifyOrigin,restoredWriterReplan,onInstallStart=()=>{},nativeCoreRuntime=false}){
 need(typeof verifyOrigin==='function'&&verifyOrigin()===true,'WRITER_B_INDEPENDENT_ORIGIN_STOP');
 const context={repository,identity,issue,controlSha};
 const request=readIndependentWriterRequest(context);
 const aIssue=await getIssue(request.preimageIssueNumber);
 const aContext={repository,identity,number:request.preimageIssueNumber,allowOpenForReceipt:true};
 const aRequest=validateScopedPreparationIssue({...aContext,issue:aIssue});
 const {scope,effectBytes}=await readIndependentWriterApprovals(aRequest,readApprovalBlob);
 need(Buffer.isBuffer(effectBytes)&&sha256(effectBytes)===request.effectSha256,'WRITER_B_SCOPED_BYTES_STOP');
 const effect=JSON.parse(effectBytes.toString('utf8'));
 const ledger=readScopedWriterLedger(aRequest);
 const openA=aIssue.state==='open';
 if(effect.schema==='ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1'){
  need(!restoredWriterReplan,'WRITER_NATIVE_REPLAN_USE_ORIGINAL_JOURNAL');
  const candidateRoot=await stageCandidate(aRequest.sourceSha,aRequest.sourceBranch),fresh=await getIssue(issue.number);
  need(fresh?.number===issue.number&&fresh.body===issue.body&&verifyOrigin()===true,'WRITER_B_INDEPENDENT_REQUEST_DRIFT_STOP');
  const auth=authorizeIndependentNativeWriter({context:{...context,issue:fresh},effectBytes,aRequest,aScope:scope,ledger,candidateRoot});
  onInstallStart();const result=executeNativeCoreRelease(auth);
  return {status:'WRITER_B_INSTALLED_VERIFIED',code:'WRITER_B_INSTALLED_VERIFIED',requestId:request.requestId,sourceSha:result.source,fileCount:effect.files.length,effectSha256:request.effectSha256,manifestSha256:result.manifestSha256,versionedCore:true,runtimeVerified:false};
 }
 validateWriterBPreparationEffect(effect,{request:aRequest,scope,issueNumber:request.preimageIssueNumber});
 if(openA)assertCompletedOpenWriterA({request:aRequest,ledger,effect});
 // Refuse stale original before candidate staging. Full preparation and
 // the locked installer still reread live state.
 assertScopedWriterBBaseBeforeCandidate({request:aRequest,ledger,effect,scope,
  issueNumber:request.preimageIssueNumber});
 const candidateRoot=await stageCandidate(aRequest.sourceSha,aRequest.sourceBranch);
 const {manifest,observed,preparedReferences}=prepareScopedWriterBValidated({request:aRequest,ledger,effect,scope,
  issueNumber:request.preimageIssueNumber,candidateRoot});
 // Owner may cancel or edit the issue while preparation is in progress.
 // Only the exceptional open-A route needs a fresh A observation. Overlap
 // it with the existing mandatory B read. Never PATCH A or wait for closure.
 const [fresh,freshA]=openA?await Promise.all([
  getIssue(issue.number),getIssue(request.preimageIssueNumber)
 ]):[await getIssue(issue.number),null];
 if(openA)assertIndependentOpenAUnchanged(aContext,aIssue,freshA);
 need(fresh?.number===issue.number&&fresh.body===issue.body&&verifyOrigin()===true,
  'WRITER_B_INDEPENDENT_REQUEST_DRIFT_STOP');
 const auth=authorizeIndependentScopedWriter({...context,issue:fresh,effectBytes,aRequest,
  aScope:scope,ledger,observed,manifest,restoredWriterReplan});
 onInstallStart();
 const result=await performWriterBInstall(auth,makeWindowsBAdapter(auth,{candidateRoot,preparedReferences}),{captureTiming:true});
 return {status:result.status,code:result.code??result.status,requestId:auth.requestId,
  ...writerBImportDiagnosticProjection(result),
  ...(result.writerTiming?{writerTiming:result.writerTiming}:{}),
  ...(safeWriterBIdleObservation(result)?{idleObservation:safeWriterBIdleObservation(result)}:{}),
  ...(safeWriterBPreimageCheck(result)?{guardCheck:safeWriterBPreimageCheck(result)}:{}),
  effectSha256:request.effectSha256,manifestSha256:auth.manifestSha256,
  candidateSourceSha:auth.manifest.candidateSourceSha,
  ...(result.status==='WRITER_B_INSTALLED_VERIFIED'?{sourceSha:result.sourceSha,
   fileCount:result.changedPaths.length}:{}),
  ...(result.rollbackFailureCode?{rollbackFailureCode:result.rollbackFailureCode}:{})};
}
