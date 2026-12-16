// #7735: transaction boundary for the fixed Windows Owner archive adapter.
// All file effects are supplied by the separately tested local Owner ports.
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
 // The plan is evidence only. The Owner adapter separately authenticates its
 // exact Main approval bytes and Desktop ancestry before calling the executor.
 return Object.freeze({schema:'ZGMINI_7735_ARCHIVE_TRANSACTION_PLAN_V1',
  status:'EVIDENCE_READY',code:'ARCHIVE_CAS_EVIDENCE_READY',requestId:ID,
  pinned:expected,executeAuthorized:false,operationalWrites:0});
}

export async function coordinate7735ArchivePlan(plan,ports={}){
 need(plan?.schema==='ZGMINI_7735_ARCHIVE_TRANSACTION_PLAN_V1'&&
  plan.status==='EVIDENCE_READY'&&plan.requestId===ID&&
  plan.executeAuthorized===false&&plan.operationalWrites===0&&
  Object.values(plan.pinned??{}).length===4&&
  Object.values(plan.pinned).every(x=>SHA.test(x)),
  'ARCHIVE_PLAN_UNVERIFIED');
 for(const name of ['observe','acquire','assertOwned','journal','archiveStage',
  'archiveBacklog','verifyPost','release','verifyReleased'])
  need(typeof ports[name]==='function','ARCHIVE_PORT_NOT_CONFIGURED');
 let held=false,started=false;
 try{
  const before=prepare7735ArchivePlan(await ports.observe());
  need(before.status==='EVIDENCE_READY'&&
   JSON.stringify(before.pinned)===JSON.stringify(plan.pinned),
   'ARCHIVE_PRELOCK_CAS_CHANGED');
  await ports.acquire();held=true;
  need(await ports.assertOwned()===true,'ARCHIVE_OWNER_LOCK_UNVERIFIED');
  const lockedSnapshot=await ports.observe();
  need(lockedSnapshot?.local?.installLockHeld===true&&
   lockedSnapshot?.local?.installLockRecoveryRequired===false&&
   lockedSnapshot?.local?.installLockOwnerVerified===true,
   'ARCHIVE_POSTLOCK_OWNER_READBACK_UNVERIFIED');
  const locked=prepare7735ArchivePlan(lockedSnapshot,{ownerLockVerified:true});
  need(locked.status==='EVIDENCE_READY'&&
   JSON.stringify(locked.pinned)===JSON.stringify(plan.pinned),
   'ARCHIVE_POSTLOCK_CAS_CHANGED');
  started=true;
  await ports.journal('PREPARED');
  const stage=await ports.archiveStage(plan.pinned);
  need(stage?.sourceAbsent===true&&stage?.archiveByteVerified===true&&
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
  need(result?.originalStageAbsent===true&&
   result?.originalBacklogAbsent===true&&
   result?.archivedStageAndHostVerified===true&&
   result?.archivedBacklogVerified===true&&
   result?.installedControllerUnchanged===true&&
   result?.protectedStateUnchanged===true&&
   result?.originalLedgerUnchanged===true&&
   result?.effectClaimUnchanged===true&&
   result?.intakeActive===true&&
   result?.ownerLockStillHeld===true,
   'ARCHIVE_FINAL_CAS_UNVERIFIED');
  await ports.journal('COMPLETE');
  // Complete is durable before releasing the exact lock. Keep the transaction
  // in recovery mode until the post-release CAS succeeds. If that readback
  // fails, finally asks the adapter to reacquire a fresh recovery lease; an
  // intervening foreign Owner is never overwritten.
  await ports.release({retain:false});
  need(await ports.verifyReleased(plan.pinned)===true,
   'ARCHIVE_OWNER_LOCK_RELEASE_UNVERIFIED');
  held=false;
  started=false;
  return Object.freeze({
   schema:'ZGMINI_7735_ARCHIVE_TRANSACTION_RESULT_V1',status:'PASS',
   code:'BLOCKED_DRAIN_STAGE_BACKLOG_ARCHIVED_WITH_READBACK',
   originalRequestId:ID,controllerInstalled:false,
   effectClaimRemoved:false,originalRequestRetried:false,
   workerVersionAttested:false,ownerLockReleased:true
  });
 }catch(error){
  throw fail(bounded(error));
 }finally{
  if(held)await ports.release({retain:started});
 }
}
