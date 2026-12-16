import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare7735ArchivePlan,coordinate7735ArchivePlan} from '../tools/controller-7735-archive-transaction.mjs';
const ID='pc-update-77160000-0000-4000-8000-202612160001';
const PRE='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const TARGET='9e5e8f419a95cc72c088cf48ff709626cca69e6c';
const digests={stageTree:'a'.repeat(64),stageHost:'b'.repeat(64),
 originalManifest:'c'.repeat(64),backlog:'d'.repeat(64)};
const files=[{path:'controller/operations.mjs',sha256:'e'.repeat(64),
 exactPinnedBytes:true,safeFile:true,nonHardlinked:true},
 {path:'config/operations.json',sha256:'f'.repeat(64),
 exactPinnedBytes:true,safeFile:true,nonHardlinked:true}];
function snapshot(){
 return {original:{requestId:ID,issueNumber:7726,
  ledger:{requestId:ID,status:'BLOCKED',phase:'BLOCKED',
   code:'DRAIN_WAIT_TIMEOUT',firstFail:'INTAKE_PAUSED',
   failureOperation:'waitForDrain',affectedScope:'SHARED_INTAKE',
   mutationStarted:true,intakePaused:false,workflowEnabled:true,
   installedShaBefore:PRE,actualInstalledSha:PRE,targetSha:TARGET},
  artifacts:{status:'OBSERVED',artifacts:{backupRoot:'PRESENT',
   stageRoot:'PRESENT',stagedHost:'PRESENT',snapshotRoot:'ABSENT',
   originalHost:'ABSENT',protectedBefore:'ABSENT',previousHost:'ABSENT'},
   backlog:{file:'PRESENT',openWindows:0},lease:{directory:'ABSENT'}}},
  local:{installedSha:PRE,controllerFilesVerified:true,
   protectedStateUnchanged:true,supervisorIdentityVerified:true,
   maintenanceFilesVerified:true,sourceClean:true,workflowState:'active',
   installLockHeld:false,installLockRecoveryRequired:false},
  runner:{originalOwnerAlive:false,controllerInstallerActive:false,
   originalRequestReplaying:false,effectClaimMatchesOriginal:true},
  approval:{requestId:ID,targetSha:TARGET,originalPackageAuthentic:true,
   originalIssueAuthentic:true,originalManifestSha256:digests.originalManifest,
   expectedStageTreeSha256:digests.stageTree,
   expectedStageHostSha256:digests.stageHost,
   expectedBacklogSha256:digests.backlog,expectedFileCount:files.length},
  stage:{files:structuredClone(files),exactRequestNamespace:true,
   noSymlinksOrReparsePoints:true,onlyAllowlistedFiles:true,
   stageHostVerified:true,originalBacklogBytesVerified:true,
   originalBacklogSha256:digests.backlog,originalBacklogClosed:true,
   originalBacklogReplayCount:0,
   originalStageTreeDigest:digests.stageTree,
   originalStageHostDigest:digests.stageHost,
   originalManifestSha256:digests.originalManifest}};
}
function ports(sample=(n)=>{const x=snapshot();if(n===2){x.local.installLockHeld=true;x.original.artifacts.lease={directory:'PRESENT',ownerFile:'PRESENT',recoveryMarker:'ABSENT'};}return x;}){
 const calls=[];let seen=0;
 return {calls,observe:async()=>{calls.push('observe');return sample(++seen);},
  acquire:async()=>{calls.push('acquire');},
  assertOwned:async()=>{calls.push('assertOwned');return true;},
  journal:async step=>{calls.push('journal:'+step);},
  archiveStage:async()=>{calls.push('archiveStage');return {
   sourceAbsent:true,originalBackupRootAbsent:true,archiveByteVerified:true,
   archiveTreeSha256:digests.stageTree,archiveHostSha256:digests.stageHost};},
  archiveBacklog:async()=>{calls.push('archiveBacklog');return {
   sourceAbsent:true,originalBackupRootAbsent:true,archiveByteVerified:true,archiveSha256:digests.backlog};},
  verifyPost:async()=>{calls.push('verifyPost');return {
   originalArtifacts:{status:'OBSERVED',artifacts:{backupRoot:'ABSENT',
    stageRoot:'ABSENT',snapshotRoot:'ABSENT',stagedHost:'ABSENT',
    originalHost:'ABSENT',protectedBefore:'ABSENT',previousHost:'ABSENT'},
    backlog:{file:'ABSENT'},lease:{directory:'PRESENT',ownerFile:'PRESENT',recoveryMarker:'ABSENT'}},
   originalStageAbsent:true,originalBackupRootAbsent:true,originalBacklogAbsent:true,
   archivedStageAndHostVerified:true,archivedBacklogVerified:true,
   installedControllerUnchanged:true,protectedStateUnchanged:true,
   originalLedgerUnchanged:true,effectClaimUnchanged:true,
   intakeActive:true,installLeaseOwned:true};},
  verifyReleased:async()=>{calls.push('verifyReleased');return {
   installLockHeld:false,installLockRecoveryRequired:false,
   originalArtifacts:{status:'OBSERVED',artifacts:{backupRoot:'ABSENT',
    stageRoot:'ABSENT',snapshotRoot:'ABSENT',stagedHost:'ABSENT',
    originalHost:'ABSENT',protectedBefore:'ABSENT',previousHost:'ABSENT'},
    backlog:{file:'ABSENT'},lease:{directory:'ABSENT'}},
   archivedStageAndHostVerified:true,archivedBacklogVerified:true,
   installedControllerUnchanged:true,protectedStateUnchanged:true,
   originalLedgerUnchanged:true,effectClaimUnchanged:true,
   intakeActive:true,ownerRecoveryReservationRetained:true};},
  release:async({retain})=>{calls.push('release:'+retain);}};
}
test('preflight is only evidence-ready, never permission to move real files',()=>{
 const plan=prepare7735ArchivePlan(snapshot());
 assert.equal(plan.status,'EVIDENCE_READY');
 assert.equal(plan.executeAuthorized,false);
 assert.equal(plan.operationalWrites,0);
 assert.deepEqual(plan.pinned,digests);
});
test('missing or altered backlog proof refuses plan',()=>{
 for(const fn of [
  x=>x.approval.expectedBacklogSha256='0'.repeat(64),
  x=>x.stage.originalBacklogSha256='0'.repeat(64),
  x=>x.stage.originalBacklogClosed=false,
  x=>x.stage.originalBacklogReplayCount=1,
  x=>x.original.artifacts.lease.directory='PRESENT',
  x=>x.local.protectedStateUnchanged=false
 ]){
  const x=snapshot();fn(x);
  assert.equal(prepare7735ArchivePlan(x).status,'BLOCKED');
 }
});
test('post-lock CAS is validated against the observed held lock, not a rewritten unlocked snapshot',async()=>{
 const x=snapshot();x.local.installLockHeld=true;
 x.original.artifacts.lease={directory:'PRESENT',ownerFile:'PRESENT',recoveryMarker:'ABSENT'};
 assert.equal(prepare7735ArchivePlan(x).status,'BLOCKED');
 assert.equal(prepare7735ArchivePlan(x,{ownerLockVerified:true}).status,'EVIDENCE_READY');
 x.local.installLockRecoveryRequired=true;
 assert.equal(prepare7735ArchivePlan(x,{ownerLockVerified:true}).status,'BLOCKED');
});

test('an injected Owner adapter can only progress through journal and two CAS readbacks',async()=>{
 const p=ports();
 const out=await coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p);
 assert.equal(out.status,'PASS');
 assert.equal(out.effectClaimRemoved,false);
 assert.equal(out.controllerInstalled,false);
 assert.deepEqual(p.calls,['observe','acquire','assertOwned','observe','journal:PREPARED',
  'archiveStage','journal:STAGE_ARCHIVED','archiveBacklog',
  'journal:BACKLOG_ARCHIVED','verifyPost','release:false',
  'verifyReleased','journal:COMPLETE']);
});
test('rejects missing ports before lock acquisition or mutations',async()=>{
 const plan=prepare7735ArchivePlan(snapshot());
 await assert.rejects(coordinate7735ArchivePlan(plan,{}),/ARCHIVE_PORT_NOT_CONFIGURED/);
 await assert.rejects(coordinate7735ArchivePlan({...plan,executeAuthorized:true},ports()),
  /ARCHIVE_PLAN_UNVERIFIED/);
});
test('pre-lock drift rejects before any acquisition',async()=>{
 const x=snapshot();x.stage.originalBacklogSha256='0'.repeat(64);
 const p=ports(()=>x);
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_PRELOCK_CAS_CHANGED/);
 assert.deepEqual(p.calls,['observe']);
});
test('post-lock drift releases lock with no staging',async()=>{
 let n=0;
 const p=ports(()=>{n++;const s=snapshot();if(n===2){s.runner.originalOwnerAlive=true;s.local.installLockHeld=true;}return s;});
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_POSTLOCK_CAS_CHANGED/);
 assert.deepEqual(p.calls,['observe','acquire','assertOwned','observe','release:false']);
});
test('stage failure preserves lock and does not attempt backlog mutation',async()=>{
 const p=ports();p.archiveStage=async()=>{p.calls.push('archiveStage');return {
  sourceAbsent:false,archiveByteVerified:true,
  archiveTreeSha256:digests.stageTree,archiveHostSha256:digests.stageHost};};
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_STAGE_READBACK_UNVERIFIED/);
 assert.ok(p.calls.includes('release:true'));
 assert.ok(!p.calls.includes('archiveBacklog'));
});
test('backlog failure preserves recovery lock and original ledger',async()=>{
 const p=ports();p.archiveBacklog=async()=>{p.calls.push('archiveBacklog');return {
  sourceAbsent:false,archiveByteVerified:false,archiveSha256:digests.backlog};};
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_BACKLOG_READBACK_UNVERIFIED/);
 assert.ok(p.calls.includes('release:true'));
 assert.ok(!p.calls.includes('verifyPost'));
});
test('final protected-state drift prevents success and retains lock',async()=>{
 const p=ports();
 const old=p.verifyPost;p.verifyPost=async()=>({...await old(),protectedStateUnchanged:false});
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_FINAL_CAS_UNVERIFIED/);
 assert.ok(p.calls.includes('release:true'));
 assert.ok(!p.calls.includes('journal:COMPLETE'));
});
test('unexpected adapter error never leaks secret',async()=>{
 const p=ports();p.archiveStage=async()=>{throw Error('SECRET_TOKEN');};
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_UNVERIFIED/);
 assert.ok(p.calls.includes('release:true'));
});

test('foreign or missing owner lock fails before any staging',async()=>{
 for(const proof of [false,null]){
  const p=ports();p.assertOwned=async()=>{p.calls.push('assertOwned');return proof;};
  await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
   /ARCHIVE_OWNER_LOCK_UNVERIFIED/);
  assert.ok(!p.calls.includes('archiveStage'));
  assert.ok(p.calls.includes('release:true'));
 }
});
test('post-acquisition lock MUST be observable as held',async()=>{
 const p=ports(()=>snapshot());
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_POSTLOCK_OWNER_READBACK_UNVERIFIED/);
 assert.ok(!p.calls.includes('journal:PREPARED'));
 assert.ok(p.calls.includes('release:true'));
});

test('archiveStage must remove original backup root, not merely its stage child',async()=>{
 const p=ports();
 const old=p.archiveStage;
 p.archiveStage=async()=>({...await old(),originalBackupRootAbsent:false});
 await assert.rejects(
  coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_STAGE_READBACK_UNVERIFIED/
 );
 assert.equal(p.calls.includes('archiveBacklog'),false);
 assert.equal(p.calls.includes('release:true'),true);
});
test('final CAS rejects leftover original backup root even when stage/backlog absent',async()=>{
 const p=ports();
 const old=p.verifyPost;
 p.verifyPost=async()=>({...await old(),originalBackupRootAbsent:false});
 await assert.rejects(
  coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_FINAL_CAS_UNVERIFIED/
 );
 assert.equal(p.calls.includes('journal:COMPLETE'),false);
 assert.equal(p.calls.includes('release:true'),true);
});

test('all seven original successor artifacts require observed ABSENT readback',async()=>{
 const keys=['backupRoot','stageRoot','snapshotRoot','stagedHost',
  'originalHost','protectedBefore','previousHost'];
 for(const key of keys){
  const p=ports(),old=p.verifyPost;
  p.verifyPost=async()=>{const x=await old();x.originalArtifacts.artifacts[key]='PRESENT';return x;};
  await assert.rejects(
   coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
   /ARCHIVE_SUCCESSOR_ARTIFACT_GATE_UNVERIFIED/
  );
  assert.equal(p.calls.includes('journal:COMPLETE'),false);
  assert.equal(p.calls.includes('release:true'),true);
 }
});
test('unknown, omitted, nonterminal backlog or lease blocks recovery SUCCESS',async()=>{
 for(const mutate of [
  x=>{delete x.originalArtifacts;},
  x=>{x.originalArtifacts.status='UNVERIFIED';},
  x=>{x.originalArtifacts.backlog.file='PRESENT';},
  x=>{x.originalArtifacts.lease.directory='ABSENT';},
  x=>{delete x.originalArtifacts.artifacts.originalHost;},
 ]){
  const p=ports(),old=p.verifyPost;
  p.verifyPost=async()=>{const x=await old();mutate(x);return x;};
  await assert.rejects(
   coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
   /ARCHIVE_SUCCESSOR_ARTIFACT_GATE_UNVERIFIED/
  );
  assert.equal(p.calls.includes('journal:COMPLETE'),false);
  assert.equal(p.calls.includes('release:true'),true);
 }
});

test('under-lock final CAS requires the actual install lease, not absence',async()=>{
 const p=ports(),old=p.verifyPost;
 p.verifyPost=async()=>{const x=await old();x.originalArtifacts.lease.directory='ABSENT';return x;};
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_SUCCESSOR_ARTIFACT_GATE_UNVERIFIED/);
 assert.equal(p.calls.includes('verifyReleased'),false);
 assert.equal(p.calls.includes('release:true'),true);
});
test('post-release proof requires install lease ABSENT before COMPLETE',async()=>{
 for(const mutate of [
  x=>{x.installLockHeld=true;},
  x=>{x.originalArtifacts.lease.directory='PRESENT';},
  x=>{x.ownerRecoveryReservationRetained=false;},
  x=>{x.effectClaimUnchanged=false;},
  x=>{x.originalArtifacts.backlog.file='PRESENT';}
 ]){
  const p=ports(),old=p.verifyReleased;
  p.verifyReleased=async()=>{const x=await old();mutate(x);return x;};
  await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
   /ARCHIVE_RELEASE_READBACK_UNVERIFIED/);
  assert.equal(p.calls.includes('release:false'),true);
  assert.equal(p.calls.includes('release:true'),false);
  assert.equal(p.calls.includes('journal:COMPLETE'),false);
 }
});
test('release uncertainty never retries a non-idempotent lease release',async()=>{
 const p=ports();p.release=async({retain})=>{p.calls.push('release:'+retain);
  throw Error('UNKNOWN_RESULT');};
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_UNVERIFIED/);
 assert.equal(p.calls.filter(v=>v==='release:false').length,1);
 assert.equal(p.calls.includes('release:true'),false);
 assert.equal(p.calls.includes('journal:COMPLETE'),false);
});

test('post-lock preflight rejects unlocked or foreign/unsafe install lease despite held flag',()=>{
 for(const lease of [
  {directory:'ABSENT'}, {directory:'PRESENT',ownerFile:'ABSENT',recoveryMarker:'ABSENT'},
  {directory:'PRESENT',ownerFile:'PRESENT',recoveryMarker:'PRESENT'},
  {directory:'UNKNOWN',ownerFile:'UNKNOWN',recoveryMarker:'UNKNOWN'}
 ]){
  const x=snapshot();
  x.local.installLockHeld=true;
  x.original.artifacts.lease=lease;
  assert.equal(prepare7735ArchivePlan(x,{ownerLockVerified:true}).status,'BLOCKED');
 }
});
test('post-acquisition artifact lease CAS rejects missing owned lease before journal',async()=>{
 const p=ports(n=>{const x=snapshot();if(n===2)x.local.installLockHeld=true;return x;});
 await assert.rejects(coordinate7735ArchivePlan(prepare7735ArchivePlan(snapshot()),p),
  /ARCHIVE_POSTLOCK_CAS_CHANGED/);
 assert.equal(p.calls.includes('journal:PREPARED'),false);
 assert.equal(p.calls.includes('release:false'),true);
});
