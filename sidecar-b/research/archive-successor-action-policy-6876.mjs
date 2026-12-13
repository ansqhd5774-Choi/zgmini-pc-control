// Pure research policy for a future dedicated Archive successor runner.
// No filesystem, GitHub, Windows, Task, provider, database or installation APIs.
export const NATIVE_SCHEMA='ZGMINI_CORE_RELEASE_EXECUTION_V1';
export const LEGACY_SCHEMA='ZGMINI_LEGACY_CORE_INVOCATION_V1';
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const ID=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const UNKNOWN={status:'UNKNOWN',archiveAction:'BLOCK',effectAuthorized:false};
const BLOCKED={status:'BLOCKED',archiveAction:'BLOCK',effectAuthorized:false};
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&
 Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const same=(a,b)=>typeof a==='string'&&a.length>0&&a===b;
const hasId=x=>typeof x==='string'&&ID.test(x);
const hash40=x=>typeof x==='string'&&SHA40.test(x);
const hash64=x=>typeof x==='string'&&SHA64.test(x);

function validCommon(e){
 return e&&typeof e==='object'&&!Array.isArray(e)&&
  hasId(e.invocationId)&&hasId(e.runId)&&hasId(e.coreCycleId)&&
  hash40(e.sourceSha)&&hash40(e.configSource)&&
  e.sourceSha===e.configSource&&
  hash64(e.taskDefinitionSha256)&&hash64(e.wrapperSha256)&&
  e.launchReceipt?.sameInvocation===true&&
  same(e.launchReceipt.invocationId,e.invocationId)&&
  same(e.launchReceipt.runId,e.runId)&&
  same(e.launchReceipt.coreCycleId,e.coreCycleId)&&
  same(e.launchReceipt.sourceSha,e.sourceSha);
}

function validNative(e){
 const n=e.coreReleaseExecution,l=e.coreResultLineage;
 if(!exact(n,['schema','pid','createdAtMs','launcherSha','runId',
   'releaseId','nativeOriginVerified','invocationId','coreCycleId','sourceSha'])||
  n.schema!==NATIVE_SCHEMA||!Number.isSafeInteger(n.pid)||n.pid<=0||
  !Number.isSafeInteger(n.createdAtMs)||n.createdAtMs<=0||
  !hash40(n.launcherSha)||n.nativeOriginVerified!==true||
  !hasId(n.releaseId)||!same(n.runId,e.runId)||
  !same(n.invocationId,e.invocationId)||
  !same(n.coreCycleId,e.coreCycleId)||!same(n.sourceSha,e.sourceSha))return false;
 if(!exact(l,['schema','invocationId','runId','coreCycleId','sourceSha',
   'collectionOutcome','writerOutcome','publicationOutcome','launchReceiptMatched'])||
  l.schema!=='ZGMINI_CORE_RESULT_LINEAGE_V1'||
  !same(l.invocationId,e.invocationId)||!same(l.runId,e.runId)||
  !same(l.coreCycleId,e.coreCycleId)||!same(l.sourceSha,e.sourceSha)||
  l.collectionOutcome!=='COMPLETE'||l.writerOutcome!=='VERIFIED'||
  l.publicationOutcome!=='VERIFIED'||l.launchReceiptMatched!==true)return false;
 return e.requiredEffectsVerified===true&&e.consumerOwnershipVerified===true;
}

function validLegacy(e){
 const l=e.legacyInvocation;
 return exact(l,['schema','invocationId','runId','coreCycleId','sourceSha',
  'taskOriginVerified','childExitObserved','exitCode','restoreOwnerVerified'])&&
  l.schema===LEGACY_SCHEMA&&
  same(l.invocationId,e.invocationId)&&same(l.runId,e.runId)&&
  same(l.coreCycleId,e.coreCycleId)&&same(l.sourceSha,e.sourceSha)&&
  l.taskOriginVerified===true&&l.childExitObserved===true&&l.exitCode===0&&
  l.restoreOwnerVerified===true&&e.legacyConsumerOwnershipVerified===true;
}

/**
 * Input is a normalized, same-invocation proof projection created by a future
 * independently reviewed adapter. This function does NOT authenticate the
 * source of those facts. Positive results remain policy recommendations,
 * never effect authorization.
 */
export function projectArchiveSuccessorAction(e){
 if(!validCommon(e))return UNKNOWN;
 if(e.outcome==='FAILED'||e.outcome==='PARTIAL'||e.outcome==='CANCELLED')
  return {status:'FAILED',archiveAction:'PRESERVE_FAILURE_AND_RUN_LEGACY_CONTRACT',
   effectAuthorized:false,exitCode:e.exitCode};
 if(e.outcome!=='COMPLETE'||e.exitCode!==0)return UNKNOWN;
 const nativePresent=e.coreReleaseExecution!==undefined&&e.coreReleaseExecution!==null;
 const legacyPresent=e.legacyInvocation!==undefined&&e.legacyInvocation!==null;
 if(nativePresent&&legacyPresent)return UNKNOWN;
 if(nativePresent){
  if(!validNative(e))return UNKNOWN;
  return {status:'NATIVE_VERIFIED',archiveAction:'RETIRE_DUPLICATE_ARCHIVE_ONLY',
   effectAuthorized:false,invocationId:e.invocationId,runId:e.runId,
   coreCycleId:e.coreCycleId,sourceSha:e.sourceSha};
 }
 if(legacyPresent){
  if(!validLegacy(e))return UNKNOWN;
  return {status:'LEGACY_VERIFIED',archiveAction:'PRESERVE_LEGACY_ARCHIVE',
   effectAuthorized:false,invocationId:e.invocationId,runId:e.runId,
   coreCycleId:e.coreCycleId,sourceSha:e.sourceSha};
 }
 return UNKNOWN;
}
