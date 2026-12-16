import test from 'node:test';
import assert from 'node:assert/strict';
import {assess7735ArchivePreflight} from '../tools/controller-7735-stage-archive-preflight.mjs';
const id='pc-update-77160000-0000-4000-8000-202612160001';
const old='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const next='9e5e8f419a95cc72c088cf48ff709626cca69e6c';
const manifestDigest='9'.repeat(64);
const stageDigest='a'.repeat(64);
const hostDigest='b'.repeat(64);
const files=[{path:'controller/operations.mjs',sha256:'b'.repeat(64),exactPinnedBytes:true,safeFile:true,nonHardlinked:true},
 {path:'config/operations.json',sha256:'c'.repeat(64),exactPinnedBytes:true,safeFile:true,nonHardlinked:true}];
function clean(){
 return {original:{requestId:id,issueNumber:7726,
  ledger:{requestId:id,status:'BLOCKED',phase:'BLOCKED',
   code:'DRAIN_WAIT_TIMEOUT',firstFail:'INTAKE_PAUSED',
   failureOperation:'waitForDrain',affectedScope:'SHARED_INTAKE',
   mutationStarted:true,intakePaused:false,workflowEnabled:true,
   installedShaBefore:old,actualInstalledSha:old,targetSha:next},
  artifacts:{status:'OBSERVED',artifacts:{
   backupRoot:'PRESENT',stageRoot:'PRESENT',stagedHost:'PRESENT',
   snapshotRoot:'ABSENT',originalHost:'ABSENT',protectedBefore:'ABSENT',previousHost:'ABSENT'},
   backlog:{file:'PRESENT',openWindows:0},lease:{directory:'ABSENT'}}},
  local:{installedSha:old,controllerFilesVerified:true,
   protectedStateUnchanged:true,supervisorIdentityVerified:true,
   maintenanceFilesVerified:true,sourceClean:true,workflowState:'active',
   installLockHeld:false,installLockRecoveryRequired:false},
  runner:{originalOwnerAlive:false,controllerInstallerActive:false,
   originalRequestReplaying:false,effectClaimMatchesOriginal:true},
  approval:{requestId:id,targetSha:next,originalPackageAuthentic:true,
   originalIssueAuthentic:true,originalManifestSha256:manifestDigest,
   expectedStageTreeSha256:stageDigest,expectedStageHostSha256:hostDigest,
   expectedFileCount:2},
  stage:{files:structuredClone(files),exactRequestNamespace:true,
   noSymlinksOrReparsePoints:true,onlyAllowlistedFiles:true,
   stageHostVerified:true,originalBacklogBytesVerified:true,
   originalStageTreeDigest:stageDigest,
   originalStageHostDigest:hostDigest,originalManifestSha256:manifestDigest}};
}
test('exact pinned evidence only reaches non-authorizing plan',()=>{
 const result=assess7735ArchivePreflight(clean());
 assert.deepEqual(result,{schema:'ZGMINI_7735_STAGE_ARCHIVE_PREFLIGHT_V1',
  status:'EVIDENCE_READY',code:'ORIGINAL_STAGED_BYTES_READONLY_ATTESTED',
  originalRequestId:id,expectedFileCount:2,
  archiveAuthorized:false,executionAuthorized:false,operationalWrites:0});
});
test('original blocked drain requires exact authenticated operation lineage',()=>{
 for(const fn of [
  f=>f.original.ledger.status='RECOVERY_REQUIRED',
  f=>f.original.ledger.code='OTHER',
  f=>f.original.ledger.firstFail='BACKED_UP',
  f=>f.original.ledger.failureOperation='stage',
  f=>f.original.ledger.intakePaused=true,
  f=>f.original.ledger.mutationStarted=false,
  f=>f.original.issueNumber=7727,
  f=>f.original.ledger.actualInstalledSha=next
 ]){const f=clean();fn(f);assert.equal(assess7735ArchivePreflight(f).status,'BLOCKED');}
});
test('stage, backlog and lease residuals fail closed',()=>{
 for(const fn of [
  f=>f.original.artifacts.artifacts.snapshotRoot='PRESENT',
  f=>f.original.artifacts.artifacts.stageRoot='UNKNOWN',
  f=>f.original.artifacts.backlog.openWindows=1,
  f=>f.original.artifacts.backlog.file='UNVERIFIED',
  f=>f.original.artifacts.lease.directory='PRESENT',
  f=>f.original.artifacts.status='UNVERIFIED'
 ]){const f=clean();fn(f);assert.equal(assess7735ArchivePreflight(f).status,'BLOCKED');}
});
test('controller, Owner and source/CAS mismatches fail closed',()=>{
 for(const fn of [
  f=>f.local.installedSha=next,
  f=>f.local.controllerFilesVerified=null,
  f=>f.local.protectedStateUnchanged=false,
  f=>f.local.workflowState='disabled_manually',
  f=>f.local.installLockHeld=true,
  f=>f.runner.originalOwnerAlive=true,
  f=>f.runner.controllerInstallerActive=true,
  f=>f.runner.effectClaimMatchesOriginal=false,
  f=>f.approval.originalPackageAuthentic=false
 ]){const f=clean();fn(f);assert.equal(assess7735ArchivePreflight(f).status,'BLOCKED');}
});
test('stage alias, hardlink, duplicate and unexpected file fail closed',()=>{
 for(const fn of [
  f=>f.stage.files[0].safeFile=false,
  f=>f.stage.files[0].nonHardlinked=false,
  f=>f.stage.files[0].path='../host.json',
  f=>f.stage.files[1].path=f.stage.files[0].path,
  f=>f.stage.onlyAllowlistedFiles=false,
  f=>f.stage.noSymlinksOrReparsePoints=false,
  f=>f.stage.stageHostVerified=false,
  f=>f.stage.originalBacklogBytesVerified=false,
  f=>f.stage.originalStageTreeDigest='0'.repeat(64),
  f=>f.stage.originalStageHostDigest='0'.repeat(64),
  f=>f.stage.originalManifestSha256='0'.repeat(64)
 ]){const f=clean();fn(f);assert.equal(assess7735ArchivePreflight(f).status,'BLOCKED');}
});
test('no input or private values are ever disclosed',()=>{
 const result=assess7735ArchivePreflight({...clean(),privateOwnerToken:'SECRET'});
 assert.doesNotMatch(JSON.stringify(result),/SECRET|sha256|privateOwnerToken/);
 assert.equal(assess7735ArchivePreflight().archiveAuthorized,false);
});

test('independent manifest, Stage tree, and host digests must match their own pins',()=>{
 const x=clean();
 assert.notEqual(x.approval.originalManifestSha256,x.approval.expectedStageTreeSha256);
 assert.notEqual(x.approval.expectedStageHostSha256,x.approval.expectedStageTreeSha256);
 assert.equal(assess7735ArchivePreflight(x).status,'EVIDENCE_READY');
 for(const key of ['originalManifestSha256','expectedStageTreeSha256','expectedStageHostSha256']){
  const c=clean();c.approval[key]='0'.repeat(64);
  assert.equal(assess7735ArchivePreflight(c).status,'BLOCKED');
 }
});

test('only the exact newly acquired Owner lease is admitted during locked CAS',()=>{
 const x=clean();x.local.installLockHeld=true;x.local.installLockOwnerVerified=true;
 x.original.artifacts.lease={directory:'PRESENT',ownerFile:'PRESENT',recoveryMarker:'ABSENT'};
 assert.equal(assess7735ArchivePreflight(x).status,'BLOCKED');
 assert.equal(assess7735ArchivePreflight(x,{ownerLockVerified:true}).status,'EVIDENCE_READY');
 x.original.artifacts.lease.ownerFile='ABSENT';
 assert.equal(assess7735ArchivePreflight(x,{ownerLockVerified:true}).status,'BLOCKED');
 x.original.artifacts.lease.ownerFile='PRESENT';
 x.original.artifacts.lease.recoveryMarker='PRESENT';
 assert.equal(assess7735ArchivePreflight(x,{ownerLockVerified:true}).status,'BLOCKED');
});
