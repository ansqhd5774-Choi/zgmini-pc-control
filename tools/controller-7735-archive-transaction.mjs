// #7735: transaction boundary for a future, separately authorized Windows Owner
// executor. No direct file operations, process controls, claim deletion, or CLI.
// The installed Owner adapter must independently verify exact source, approval,
// byte identities, lease/CAS, and protection before supplying these ports.
import {assess7735ArchivePreflight} from './controller-7735-stage-archive-preflight.mjs';

const ID='pc-update-77160000-0000-4000-8000-202612160001';
const CODE=/^[A-Z][A-Z0-9_]{0,95}$/;
const SHA=/^[a-f0-9]{64}$/;
const fail=code=>Object.assign(Error(code),{code});
const need=(condition,code)=>{if(!condition)throw fail(code);};
const bounded=e=>CODE.test(e?.code??'')?e.code:'ARCHIVE_UNVERIFIED';

export function prepare7735ArchivePlan(snapshot,{ownerLockVerified=false}={}){
 const gate=assess7735ArchivePreflight(snapshot,{ownerLockVerified});
 if(gate.status!=='EVIDENCE_READY')
  return Object.freeze({schema:'ZGMINI_7735_ARCHIVE_TRANSACTION_PLAN_V1',
   status:'BLOCKED',code:CODE.test(gate.code)?gate.code:'ARCHIVE_INPUT_UNVERIFIED',
   requestId:ID,executeAuthorized:false,operationalWrites:0});
 const expected={
  stageTree:snapshot.approval.expectedStageTreeSha256,
  stageHost:snapshot.approval.expectedStageHostSha256,
  originalManifest:snapshot.approval.originalManifestSha256,
  backlog:snapshot.approval.expectedBacklogSha256
 };
 if(Object.values(expected).some(x=>!SHA.test(x))||
  snapshot.stage?.originalBacklogSha256!==expected.backlog||
  snapshot.stage?.originalBacklogClosed!==true||
  snapshot.stage?.originalBacklogReplayCount!==0)
  return Object.freeze({schema:'ZGMINI_7735_ARCHIVE_TRANSACTION_PLAN_V1',
   status:'BLOCKED',code:'ORIGINAL_BACKLOG_BYTES_NOT_ATTESTED',
   requestId:ID,executeAuthorized:false,operationalWrites:0});
 // A proposal is never a grant to execute. Exact approval and Owner CAS must
 // be authenticated outside this module by a separate installed executor.
 return Object.freeze({schema:'ZGMINI_7735_ARCHIVE_TRANSACTION_PLAN_V1',
  status:'EVIDENCE_READY',code:'ARCHIVE_CAS_EVIDENCE_READY',requestId:ID,
  pinned:expected,executeAuthorized:false,operationalWrites:0});
}

// Defer all effects to an independently reviewed Owner-only adapter. Failures
// after the first durable journal/rename retain the Owner lock and preserve
// a partial recovery state for inspection; never silently roll back or delete.
export async function coordinate7735ArchivePlan(plan,ports={}){
 need(plan?.schema==='ZGMINI_7735_ARCHIVE_TRANSACTION_PLAN_V1'&&
  plan.status==='EVIDENCE_READY'&&plan.requestId===ID&&
  plan.executeAuthorized===false&&plan.operationalWrites===0&&
  Object.values(plan.pinned??{}).length===4&&
  Object.values(plan.pinned).every(x=>SHA.test(x)),
  'ARCHIVE_PLAN_UNVERIFIED');
 for(const name of ['observe','acquire','assertOwned','journal','archiveStage','archiveBacklog','verifyPost','release','verifyReleased'])
  need(typeof ports[name]==='function','ARCHIVE_PORT_NOT_CONFIGURED');
 let held=false,ownerAttested=false,lockReadbackVerified=false,started=false;
 try{
  const before=prepare7735ArchivePlan(await ports.observe());
  need(before.status==='EVIDENCE_READY'&&
   JSON.stringify(before.pinned)===JSON.stringify(plan.pinned),
   'ARCHIVE_PRELOCK_CAS_CHANGED');
  await ports.acquire();held=true;
  // The installed Owner must prove its exact exclusive lease; the post-lock
  // observation is required to see the lock as held. Treat an absent, foreign,
  // or ambiguous lock as drift. Never turn it off in the underlying runtime.
  need(await ports.assertOwned()===true,'ARCHIVE_OWNER_LOCK_UNVERIFIED');
  ownerAttested=true;
  const lockedSnapshot=await ports.observe();
  need(lockedSnapshot?.local?.ownerReservationHeld===true&&
   lockedSnapshot?.local?.installLockHeld===true&&
   lockedSnapshot?.local?.installLockRecoveryRequired===false,
   'ARCHIVE_POSTLOCK_OWNER_READBACK_UNVERIFIED');
  lockReadbackVerified=true;
  const locked=prepare7735ArchivePlan(lockedSnapshot,{ownerLockVerified:true});
  need(locked.status==='EVIDENCE_READY'&&
   JSON.stringify(locked.pinned)===JSON.stringify(plan.pinned),
   'ARCHIVE_POSTLOCK_CAS_CHANGED');
  // A durable prepare record precedes any mutation. If recording fails and
  // no artifact was moved, release is only permitted on an explicit clean
  // adapter attestation; default to retaining the lock.
  started=true;
  await ports.journal('PREPARED');
  const stage=await ports.archiveStage(plan.pinned);
  // The successor admission requires backupRoot ABSENT, not only stageRoot.
  // An adapter which moves only the stage/ child leaves the original backup
  // directory behind and must never be reported as a successful recovery.
  need(stage?.sourceAbsent===true&&stage?.originalBackupRootAbsent===true&&
   stage?.archiveByteVerified===true&&
   stage?.archiveTreeSha256===plan.pinned.stageTree&&
   stage?.archiveHostSha256===plan.pinned.stageHost,
   'ARCHIVE_STAGE_READBACK_UNVERIFIED');
  await ports.journal('STAGE_ARCHIVED');
  const backlog=await ports.archiveBacklog(plan.pinned);
  need(backlog?.sourceAbsent===true&&backlog?.archiveByteVerified===true&&
   backlog?.archiveSha256===plan.pinned.backlog,
   'ARCHIVE_BACKLOG_READBACK_UNVERIFIED');
  await ports.journal('BACKLOG_ARCHIVED');
  const result=await ports.verifyPost(plan.pinned);
  // Match the exact original artifact scope used by the Controller successor
  // eligibility gate. A partial or synthetic PASS cannot unblock the next B.
  const originalKeys=['backupRoot','stageRoot','snapshotRoot','stagedHost',
   'originalHost','protectedBefore','previousHost'];
  // The shared controller-install lease MUST remain held here. Check its
  // exact owned presence now; prove ABSENT only AFTER release completes.
  need(result?.originalArtifacts?.status==='OBSERVED'&&
   originalKeys.every(key=>result.originalArtifacts.artifacts?.[key]==='ABSENT')&&
   result.originalArtifacts.backlog?.file==='ABSENT'&&
   result.originalArtifacts.lease?.directory==='PRESENT'&&
   result.originalArtifacts.lease?.ownerFile==='PRESENT'&&
   result.originalArtifacts.lease?.recoveryMarker==='ABSENT',
   'ARCHIVE_SUCCESSOR_ARTIFACT_GATE_UNVERIFIED');
  need(result?.originalStageAbsent===true&&
   result?.originalBackupRootAbsent===true&&
   result?.originalBacklogAbsent===true&&
   result?.archivedStageAndHostVerified===true&&
   result?.archivedBacklogVerified===true&&
   result?.installedControllerUnchanged===true&&
   result?.protectedStateUnchanged===true&&
   result?.originalLedgerUnchanged===true&&
   result?.effectClaimUnchanged===true&&
   result?.intakeActive===true&&
   result?.installLeaseOwned===true,
   'ARCHIVE_FINAL_CAS_UNVERIFIED');
  // A single atomic transaction cannot observe the same shared lease as
  // held AND absent. Drop the nonce-attested install lease after the under-
  // lock byte CAS, and independently prove the release before COMPLETE.
  // The Owner recovery reservation remains durable after this release.
  held=false; // Never call release twice if its outcome is uncertain.
  await ports.release({retain:false});
  const unlocked=await ports.verifyReleased(plan.pinned);
  need(unlocked?.installLockHeld===false&&
   unlocked?.installLockRecoveryRequired===false&&
   unlocked?.originalArtifacts?.status==='OBSERVED'&&
   originalKeys.every(key=>unlocked.originalArtifacts.artifacts?.[key]==='ABSENT')&&
   unlocked.originalArtifacts.backlog?.file==='ABSENT'&&
   unlocked.originalArtifacts.lease?.directory==='ABSENT'&&
   unlocked?.archivedStageAndHostVerified===true&&
   unlocked?.archivedBacklogVerified===true&&
   unlocked?.installedControllerUnchanged===true&&
   unlocked?.protectedStateUnchanged===true&&
   unlocked?.originalLedgerUnchanged===true&&
   unlocked?.effectClaimUnchanged===true&&
   unlocked?.intakeActive===true&&
   unlocked?.ownerRecoveryReservationRetained===true,
   'ARCHIVE_RELEASE_READBACK_UNVERIFIED');
  await ports.journal('COMPLETE');
  started=false;
  return Object.freeze({
   schema:'ZGMINI_7735_ARCHIVE_TRANSACTION_RESULT_V1',status:'PASS',
   code:'BLOCKED_DRAIN_STAGE_BACKLOG_ARCHIVED_WITH_READBACK',
   originalRequestId:ID,controllerInstalled:false,
   effectClaimRemoved:false,originalRequestRetried:false,
   workerVersionAttested:false
  });
 }catch(error){
  throw fail(bounded(error));
 }finally{
  if(held)await ports.release({retain:started||!ownerAttested||!lockReadbackVerified});
 }
}
