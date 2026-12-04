// Reusable Writer B transaction coordinator. Source-only and I/O-free.
// An independently authorized Windows B adapter must implement these exact
// bounded methods; this module is NOT a pc-job handler or remote shell.
import {assertAuthenticatedWriterBIssue,validateWriterBManifest,
 approvedCoreDrainWindowMs} from './contract.mjs';
import {safeWriterBImportDiagnostic,
 safeWriterBImportDiagnosticBatch} from './import-availability.mjs';
import {performance} from 'node:perf_hooks';
import {MAX_CORE_IDLE_WAIT_MS} from './core-idle-window.mjs';

const SHA40=/^[a-f0-9]{40}$/i;
const SHA64=/^[a-f0-9]{64}$/i;
const stop=code=>{throw Object.assign(new Error(code),{code});};
const need=(test,code)=>{if(!test)stop(code);};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const sameKeys=(map,keys)=>object(map)&&Object.keys(map).length===keys.length&&
  keys.every(x=>Object.hasOwn(map,x));
const samePaths=(actual,expected)=>Array.isArray(actual)&&actual.length===expected.length&&
  actual.every(x=>expected.includes(x))&&new Set(actual).size===actual.length;
// Only these exact upstream R17 shared-lock/one-shot claim errors are allowed
// through the generic Writer B result contract. No arbitrary upstream codes
// or untrusted Error.message text may reach GitHub result evidence.
const SHARED_CLAIM_CODES=Object.freeze({
 R17_B_SHARED_INSTALL_BUSY_NOOP_STOP:'WRITER_B_SHARED_INSTALL_BUSY_NOOP_STOP',
 R17_B_REQUEST_ALREADY_CLAIMED_STOP:'WRITER_B_REQUEST_ALREADY_CLAIMED_STOP',
 R17_B_SHARED_INSTALL_LOCK_STOP:'WRITER_B_SHARED_INSTALL_LOCK_STOP',
 R17_B_SHARED_LOCK_DRIFT_STOP:'WRITER_B_SHARED_LOCK_DRIFT_STOP',
 R17_B_CLAIM_INITIALIZATION_STOP:'WRITER_B_CLAIM_INITIALIZATION_STOP',
});
function publicErrorCode(error,fallback){
 const code=error?.code;
 if(typeof code!=='string')return fallback;
 return /^WRITER_B_[A-Z0-9_]+$/.test(code)?code:
  (Object.hasOwn(SHARED_CLAIM_CODES,code)?SHARED_CLAIM_CODES[code]:fallback);
}

// A preclaim PC preimage mismatch remains fail-closed. Expose only which
// fixed guard failed; never return the observed SHA, path, config or Task XML.
const PREIMAGE_CHECKS=new Set([
 'OBJECT','SOURCE_ROOT','CONFIG_PATH','CORE_TASK','HEAD','CONFIG_SOURCE',
 'CONFIG_HASH_SHAPE','TASK_XML_HASH_SHAPE','BRANCH_SHAPE','TASK_ENABLED',
 'TARGET_PATHS_CLEAN','BEFORE_KEYSET','PROTECTED_KEYSET','CONSUMER_KEYSET'
]);
function requirePreimage(ok,check){
 if(!ok)throw Object.assign(new Error('WRITER_B_PC_PREIMAGE_STOP'),{
  code:'WRITER_B_PC_PREIMAGE_STOP',preimageCheck:check});
}
export function safeWriterBPreimageCheck(error){
 return error?.code==='WRITER_B_PC_PREIMAGE_STOP'&&
  PREIMAGE_CHECKS.has(error?.preimageCheck)?error.preimageCheck:null;
}

// Expose bounded aggregate counts only; never expose Task probes/PIDs/paths.
export function safeWriterBIdleObservation(error){
 if(!['WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED',
  'WRITER_B_CORE_WINDOW_UNVERIFIED_DEFERRED',
  'WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'].includes(error?.code))return null;
 const x=error?.idleObservation;
 if(!x||typeof x!=='object'||Array.isArray(x))return null;
 const keys=['windowMs','samples','readySamples','activeSamples',
  'otherSamples','maxReadyStreak'];
 if(keys.some(k=>!Number.isSafeInteger(x[k])))return null;
 if(x.windowMs<0||x.windowMs>360000||
  (x.windowMs===0&&(error.code==='WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'||x.samples!==1||x.readySamples!==0))||
  x.samples<1||x.samples>Math.ceil(x.windowMs/1500)+2||
  [x.readySamples,x.activeSamples,x.otherSamples].some(n=>n<0||n>x.samples)||
  x.readySamples+x.activeSamples+x.otherSamples!==x.samples||
  x.maxReadyStreak<0||x.maxReadyStreak>1||
  x.maxReadyStreak>x.readySamples||
  (x.readySamples>0)!==(x.maxReadyStreak===1))return null;
 const last=x.lastBlocker;
 const validLast=last&&typeof last==='object'&&!Array.isArray(last)&&
  Object.keys(last).length===6&&
  typeof last.enabled==='boolean'&&
  typeof last.cycleLockPresent==='boolean'&&
  ['state','instances','relatedProcesses','unknownProcessLines'].every(k=>
   Number.isSafeInteger(last[k])&&last[k]>=0&&last[k]<=100000)&&
  last.state<=4;
 return {...Object.fromEntries(keys.map(k=>[k,x[k]])),
  ...(validLast?{lastBlocker:Object.fromEntries(
   ['enabled','state','instances','relatedProcesses',
    'unknownProcessLines','cycleLockPresent'].map(k=>[k,last[k]]))}:{})};
}

export function verifyWriterBPreimage(manifest,preimage){
 validateWriterBManifest(manifest);
 const changed=manifest.files.map(x=>x.path);
 const protectedPaths=manifest.protectedFiles.map(x=>x.path);
 const runtimePaths=manifest.runtimeDependencies.consumers.map(x=>x.path);
 requirePreimage(object(preimage),'OBJECT');
 requirePreimage(preimage.sourceRoot===manifest.sourceRoot,'SOURCE_ROOT');
 requirePreimage(preimage.configPath===manifest.configPath,'CONFIG_PATH');
 requirePreimage(preimage.coreTask===manifest.coreTask,'CORE_TASK');
 requirePreimage(preimage.head===manifest.baseHead,'HEAD');
 requirePreimage(preimage.configSource===manifest.baseConfigSourceSha,'CONFIG_SOURCE');
 requirePreimage(SHA64.test(preimage.originalConfigSha256??''),'CONFIG_HASH_SHAPE');
 requirePreimage(SHA64.test(preimage.originalTaskDefinitionSha256??''),'TASK_XML_HASH_SHAPE');
 requirePreimage(typeof preimage.originalBranch==='string'&&
   /^[a-z0-9][a-z0-9._/-]{0,127}$/i.test(preimage.originalBranch)&&
   !preimage.originalBranch.includes('..'),'BRANCH_SHAPE');
 requirePreimage(preimage.coreTaskEnabled===true,'TASK_ENABLED');
 requirePreimage(preimage.targetPathsClean===true,'TARGET_PATHS_CLEAN');
 requirePreimage(sameKeys(preimage.beforeSha256,changed),'BEFORE_KEYSET');
 requirePreimage(sameKeys(preimage.protectedSha256,protectedPaths),'PROTECTED_KEYSET');
 requirePreimage(sameKeys(preimage.runtimeConsumerSha256,runtimePaths),'CONSUMER_KEYSET');
 for(const item of manifest.files){
  const actual=preimage.beforeSha256[item.path];
  need(item.change==='A'?actual===null:actual===item.beforeSha256,
    'WRITER_B_TARGET_PREIMAGE_SHA_STOP');
 }
 for(const item of manifest.protectedFiles)
  need(preimage.protectedSha256[item.path]===item.sha256,
    'WRITER_B_PROTECTED_SHA_STOP');
 if(manifest.runtimeDependencies.taskXmlSha256!==null)
  need(preimage.originalTaskDefinitionSha256===
   manifest.runtimeDependencies.taskXmlSha256,
   'WRITER_B_TASK_APPROVED_XML_SHA_STOP');
 for(const item of manifest.runtimeDependencies.consumers)
  need(preimage.runtimeConsumerSha256[item.path]===item.sha256,
   'WRITER_B_RUNTIME_CONSUMER_SHA_STOP');
 // Unrelated dirty files are deliberately not an automatic global install gate.
 // The adapter must snapshot them and prove that the switch preserves them.
 return preimage;
}

export function verifyWriterBCandidate(manifest,candidate){
 validateWriterBManifest(manifest);
 const paths=manifest.files.map(x=>x.path);
 need(object(candidate)&&candidate.sourceSha===manifest.candidateSourceSha&&
   candidate.clean===true&&sameKeys(candidate.sha256,paths),
   'WRITER_B_CANDIDATE_SOURCE_STOP');
 for(const item of manifest.files)
  need(candidate.sha256[item.path]===
   (Object.hasOwn(item,'insertions')?item.candidateSha256:item.afterSha256),
    'WRITER_B_CANDIDATE_HASH_STOP');
 return candidate;
}

export function verifyPreparedWriterCommit(manifest,prepared){
 const paths=manifest.files.map(x=>x.path);
 need(object(prepared)&&SHA40.test(prepared.sha??'')&&
   prepared.sha!==manifest.baseHead&&prepared.parent===manifest.baseHead&&
   SHA40.test(prepared.baseTreeOid??'')&&
   SHA40.test(prepared.preparedTreeOid??'')&&
   prepared.baseTreeOid!==prepared.preparedTreeOid&&
   SHA64.test(prepared.provenanceSha256??'')&&
   prepared.mode==='LOCAL_OVERLAY'&&prepared.localOnly===true&&
   prepared.clean===true&&samePaths(prepared.changedPaths,paths)&&
   sameKeys(prepared.sha256,paths),
   'WRITER_B_PREPARED_SCOPE_STOP');
 for(const entry of manifest.files)
  need(prepared.sha256[entry.path]===entry.afterSha256,
    'WRITER_B_PREPARED_HASH_STOP');
 return prepared;
}

const REQUIRED_IO=[
 'acquireSharedWriterLock','readPcPreimage','readCandidate','claimRequest',
 'backupOriginal','prepareIsolatedCommit','waitForCoreIdleWindow',
 'pauseCore','waitForCoreDrain',
 'assertCoreQuiet','switchPreparedSource','assertWriterSource','changeConfigSource',
 'assertConfigSource','restoreCore','verifyCoreDefinitionUnchanged',
 'restoreOriginalConfig','restoreOriginalSource','verifyOriginalState',
 'releaseSharedWriterLock',
];

// Failures after a possible Core state transition are never marked harmless
// unless the exact original source/config/task state is proven restored.
export async function performWriterBInstall(auth,io,{captureTiming=false}={}){
 // No caller-supplied boolean can attest a registered B request. The future
 // Windows adapter must use the exact authorization object returned by
 // authorizeWriterBIssue after fetching the immutable approved manifest.
 assertAuthenticatedWriterBIssue(auth);
 const manifest=validateWriterBManifest(auth.manifest);
 const reservedWindow=approvedCoreDrainWindowMs(manifest.coreMaintenance)!==null;
 need(object(io)&&REQUIRED_IO.every(name=>typeof io[name]==='function'),
   'WRITER_B_ADAPTER_CONTRACT_STOP');
 let acquired=false,claimed=false,taskMayHaveChanged=false;
 let sourceMayHaveChanged=false,configMayHaveChanged=false,retain=false;
 let before=null,prepared=null,result=null;
 let preclaimReleaseUnverified=false;
 // Timing never changes an authorization or recovery decision.
 const began=performance.now();
 let acquiredAt=null,lockMs=0,idleMs=0,lockComplete=true;
 const idle=async fn=>{const t=performance.now();try{return await fn();}
  finally{idleMs+=performance.now()-t;}};
 const released=()=>{if(acquiredAt!==null)lockMs+=performance.now()-acquiredAt;acquiredAt=null;};
 try{
  if(typeof io.readCandidateBeforeLock==='function')
   verifyWriterBCandidate(manifest,await io.readCandidateBeforeLock(manifest));
  // The Windows adapter offers a read-only, lock-free natural-idle observer.
  // Legacy adapters retain their original preclaim contract. Reserved drain
  // approvals do not wait for natural idle and retain the original sequence.
  const unlockedIdle=!reservedWindow&&
   typeof io.observeCoreIdleBeforeLock==='function'&&
   typeof io.assertCoreIdleBeforeClaim==='function';
  const deadline=unlockedIdle?performance.now()+MAX_CORE_IDLE_WAIT_MS:0;
  let lastIdleRace=null;
  for(;;){
   if(unlockedIdle){
    const remaining=Math.min(MAX_CORE_IDLE_WAIT_MS,
     Math.ceil(deadline-performance.now()));
    if(remaining<1)throw lastIdleRace??Object.assign(
     new Error('WRITER_B_CORE_WINDOW_UNVERIFIED_DEFERRED'),
     {code:'WRITER_B_CORE_WINDOW_UNVERIFIED_DEFERRED'});
    await idle(()=>io.observeCoreIdleBeforeLock(remaining));
   }
   try{await io.acquireSharedWriterLock(auth.requestId);}catch(error){lockComplete=false;throw error;}
   acquired=true;acquiredAt=performance.now();
   // Every acquisition requires a fresh exact preimage and candidate check.
   // A previous observation is never authorization to reuse stale PC state.
   before=verifyWriterBPreimage(manifest,await io.readPcPreimage(manifest));
   verifyWriterBCandidate(manifest,await io.readCandidate(manifest));
   if(reservedWindow)break;
   if(!unlockedIdle){
    await idle(()=>io.waitForCoreIdleWindow());
    break;
   }
   try{await io.assertCoreIdleBeforeClaim();break;}
   catch(error){
    if(!['WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED',
     'WRITER_B_CORE_WINDOW_UNVERIFIED_DEFERRED'].includes(error?.code)||
     performance.now()>=deadline)throw error;
    lastIdleRace=error;
    // The Core restarted between observation and preimage validation.
    // No claim, backup or PC effect has occurred. Release exactly once;
    // uncertain release is a recovery case, not permission to retry.
    acquired=false;
    try{await io.releaseSharedWriterLock({requestId:auth.requestId,retain:false});released();}
    catch(releaseError){lockComplete=false;preclaimReleaseUnverified=true;throw releaseError;}
    before=null;
   }
  }

  await io.claimRequest(auth.requestId);claimed=true;
  await io.backupOriginal(before,manifest);
  prepared=verifyPreparedWriterCommit(manifest,
    await io.prepareIsolatedCommit(before,manifest));

  // Preparing the isolated overlay can overlap a new, legitimate Core cycle.
  // Reuse the existing bounded natural-idle wait just before the final
  // pause check. The wait never disables Core or bypasses the last CAS.
  if(!reservedWindow)await idle(()=>io.waitForCoreIdleWindow('POST_PREPARE'));

  // The last Core pre-pause CAS can race with a legitimate Scheduler start
  // even after the second bounded idle sample. Do not weaken that guard.
  // A single further natural-idle observation is allowed ONLY when the
  // adapter independently proves that the original source/config/Task remain
  // unchanged. A persistent race, uncertain Task mutation or any other error
  // still enters the original rollback path. The consumed Issue is never
  // replayed; this is one bounded reconciliation inside its sole transaction.
  for(let pauseAttempt=0;pauseAttempt<2;pauseAttempt++){
   taskMayHaveChanged=true;
   try{await io.pauseCore(before);break;}
   catch(error){
    if(reservedWindow||pauseAttempt!==0||
       error?.code!=='WRITER_B_CORE_PREPAUSE_RACE_DEFERRED')throw error;
    // Never infer a harmless refusal solely from an exception code. This
    // readback must succeed before marking the potential Task mutation false.
    await io.verifyOriginalState(before,manifest);
    taskMayHaveChanged=false;
    await idle(()=>io.waitForCoreIdleWindow('POST_PREPARE'));
   }
  }
  await io.waitForCoreDrain(before);
  await io.assertCoreQuiet();

  sourceMayHaveChanged=true;
  await io.switchPreparedSource(prepared,before);
  await io.assertWriterSource(prepared,manifest);
  configMayHaveChanged=true;
  await io.changeConfigSource(before.configSource,prepared.sha);
  await io.assertConfigSource(prepared.sha);

  await io.restoreCore(before);
  await io.verifyCoreDefinitionUnchanged(before);
  // schtasks /Enable returning zero is not proof the task actually became
  // enabled. Keep rollback eligibility until the readback proves it.
  taskMayHaveChanged=false;
  await io.assertWriterSource(prepared,manifest);
  await io.assertConfigSource(prepared.sha);
  result={status:'WRITER_B_INSTALLED_VERIFIED',sourceSha:prepared.sha,
    requestId:auth.requestId,changedPaths:manifest.files.map(x=>x.path),
    mode:'LOCAL_OVERLAY',localOnly:true,baseHead:manifest.baseHead,
    candidateSourceSha:manifest.candidateSourceSha,
    manifestSha256:auth.manifestSha256,
    baseTreeOid:prepared.baseTreeOid,
    preparedTreeOid:prepared.preparedTreeOid,
    provenanceSha256:prepared.provenanceSha256};
 }catch(error){
  const code=publicErrorCode(error,'WRITER_B_ADAPTER_UNEXPECTED_STOP');
  if(preclaimReleaseUnverified){
   result={status:'WRITER_B_RECOVERY_REQUIRED',
     code:publicErrorCode(error,'WRITER_B_LOCK_FINALIZE_STOP'),requestId:auth.requestId,
     recovery:'READ_ONLY_RECONCILE_LOCK_AND_SOURCE'};
  }else if(!claimed){
   const idleObservation=safeWriterBIdleObservation(error);
   const diagnostic=safeWriterBImportDiagnostic(error);
   const batch=safeWriterBImportDiagnosticBatch(error);
   const preimageCheck=safeWriterBPreimageCheck(error);
   result={status:'WRITER_B_PREFLIGHT_STOP',code,requestId:auth.requestId,
    ...(diagnostic?{diagnostic}:{}),...(batch??{}),
    ...(preimageCheck?{preimageCheck}:{}),
    ...(idleObservation?{idleObservation}:{})};
  }else{
   try{
    if(configMayHaveChanged||sourceMayHaveChanged){
     // A failure can occur after Core was resumed. Reacquire the same approved
     // maintenance window before restoring source; never terminate active work.
     if(typeof io.prepareRollback==='function'){
      taskMayHaveChanged=true;
      await io.prepareRollback(before,prepared);
      await io.waitForCoreDrain(before);
     }
     await io.assertCoreQuiet();
     if(configMayHaveChanged)await io.restoreOriginalConfig(before,prepared);
     if(sourceMayHaveChanged)await io.restoreOriginalSource(before,prepared);
    }
    if(taskMayHaveChanged)await io.restoreCore(before);
    await io.verifyOriginalState(before,manifest);
    result={status:'WRITER_B_INSTALL_STOP_RESTORED',code,
      requestId:auth.requestId,recovery:'ORIGINAL_VERIFIED',
      ...(safeWriterBIdleObservation(error)?
       {idleObservation:safeWriterBIdleObservation(error)}:{})};
   }catch(rollbackError){
    retain=true;
    result={status:'WRITER_B_RECOVERY_REQUIRED',code,
      rollbackFailureCode:publicErrorCode(rollbackError,'WRITER_B_ROLLBACK_UNVERIFIED'),
      requestId:auth.requestId,recovery:'RECONCILE_EXACT_REQUEST_NO_RETRY'};
   }
  }
 }finally{
  if(acquired){
   try{await io.releaseSharedWriterLock({requestId:auth.requestId,retain});if(retain)lockComplete=false;else released();}
   catch(error){
    lockComplete=false;
    // A missing release confirmation is never a verified successful install.
    result={status:'WRITER_B_RECOVERY_REQUIRED',
      code:publicErrorCode(error,'WRITER_B_LOCK_FINALIZE_STOP'),requestId:auth.requestId,
      recovery:'READ_ONLY_RECONCILE_LOCK_AND_SOURCE'};
   }
  }
 }
 if(captureTiming===true&&result){
  const coordinatorMs=Math.ceil(performance.now()-began);
  result.writerTiming={coordinatorMs,naturalIdleWaitMs:Math.min(coordinatorMs,Math.ceil(idleMs)),
   confirmedLockIntervalMs:lockComplete?Math.min(coordinatorMs,Math.ceil(lockMs)):null};
 }
 return result;
}

