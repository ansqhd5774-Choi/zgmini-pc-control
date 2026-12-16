import test from 'node:test';
import './controller-7735-original-cas-readonly.test.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {project7716DrainLedgerReadonly,inspect7716DrainLedgerReadonly,project7716RecoveryArtifactsReadonly} from '../tools/pc-process-inventory-readonly.mjs';

const originalId='pc-update-77160000-0000-4000-8000-202612160001';
const successorId='pc-update-77160000-0000-4000-8000-202612160002';
const original={requestId:originalId,issueNumber:7726,status:'BLOCKED',result:{code:'DRAIN_WAIT_TIMEOUT'}};
const successor={requestId:successorId,issueNumber:7731,status:'BLOCKED',result:{code:'DUPLICATE_EFFECT_SUPPRESSED'}};
const updater={requestId:originalId,status:'BLOCKED',phase:'BLOCKED',code:'DRAIN_WAIT_TIMEOUT',
 firstFail:'INTAKE_PAUSED',failureOperation:'waitForDrain',affectedScope:'SHARED_INTAKE',
 mutationStarted:true,intakePaused:false,owner:{token:'PRIVATE'},nonce:'PRIVATE'};
test('exact original and duplicate receipt project limited read-only fields',()=>{
 const x=project7716DrainLedgerReadonly({original,successor,updater});
 assert.equal(x.status,'OBSERVED');
 assert.equal(x.originalUpdater.failureOperation,'waitForDrain');
 assert.equal(x.successorReceiver.code,'DUPLICATE_EFFECT_SUPPRESSED');
 assert.equal(x.recoveryEligible,false);
 assert.equal(x.executionAuthorized,false);
 assert.equal(x.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(x),/PRIVATE|nonce|owner|token/);
});
test('missing successor ledger is a normal unresolved receiver outcome',()=>{
 const x=project7716DrainLedgerReadonly({original,updater});
 assert.equal(x.status,'OBSERVED');
 assert.equal(x.successorReceiver,null);
});
test('wrong request id and missing updater never promote observation',()=>{
 for(const input of [
  {original:{...original,issueNumber:7725},successor,updater},
  {original,successor,updater:{...updater,requestId:successorId}},
  {original,successor}
 ])assert.equal(project7716DrainLedgerReadonly(input).status,'UNVERIFIED');
});
test('reads exactly fixed ledger and hashed receiver paths, never arbitrary user paths',()=>{
 const key=x=>createHash('sha256').update(x).digest('hex');
 const calls=[];
 const state={
  ['requests/'+key(originalId)+'.json']:original,
  ['requests/'+key(successorId)+'.json']:successor,
  ['ledger/'+originalId+'.json']:updater
 };
 const x=inspect7716DrainLedgerReadonly({readRecovery:()=>null,readBytes:(p,options)=>{
  const rel=p.replace(/\\/g,'/').split('/pc-maintenance/')[1];
  calls.push({rel,opts:options});
  const payload=state[rel];
  return payload?{ok:true,bytes:Buffer.from(JSON.stringify(payload))}:{ok:false};
 }});
 assert.equal(x.status,'OBSERVED');
 assert.deepEqual(calls.map(x=>x.rel).sort(),Object.keys(state).sort());
 for(const c of calls){
  assert.equal(c.opts.maxBytes,131072);
  assert.equal(c.opts.verifiedRoot,'E:/ZGmini/automation/pc-maintenance');
 }
});

test('read-only original/successor artifact projection is bounded',()=>{
 const items=['backupRoot','stageRoot','snapshotRoot','stagedHost',
  'originalHost','protectedBefore','previousHost'];
 const empty={status:'STATUS',actualControllerSha:'0d335722bb1d86dafeea886ff951df2236ec5c2b',
  controlSensitiveClean:true,installLock:{held:false,recoveryRequired:false},
  artifacts:{status:'OBSERVED',artifacts:Object.fromEntries(items.map(k=>[k,'ABSENT'])),
   backlog:{file:'ABSENT',openWindows:0},lease:{directory:'ABSENT'}}};
 const observed=project7716RecoveryArtifactsReadonly(empty);
 assert.equal(observed.status,'OBSERVED');
 assert.equal(observed.noResidualArtifactsObserved,true);
 assert.equal(observed.executionAuthorized,false);
 assert.equal(observed.recoveryEligible,false);
 assert.equal(observed.operationalWrites,0);
 const withStaged=structuredClone(empty);withStaged.artifacts.artifacts.stageRoot='PRESENT';
 assert.equal(project7716RecoveryArtifactsReadonly(withStaged).noResidualArtifactsObserved,false);
 assert.equal(project7716RecoveryArtifactsReadonly(null).status,'UNVERIFIED');
});
test('fixed probe reads only exact two recovery ids and reports no secrets',()=>{
 const ids=[];const x=inspect7716DrainLedgerReadonly({
  readBytes:()=>({ok:false}),
  readRecovery:id=>{ids.push(id);return {
   status:'STATUS',controlSensitiveClean:true,
   actualControllerSha:'0d335722bb1d86dafeea886ff951df2236ec5c2b',
   installLock:{held:false,recoveryRequired:false},
   artifacts:{status:'OBSERVED',artifacts:{stageRoot:'PRESENT',token:'PRIVATE'},
    backlog:{file:'ABSENT',openWindows:0},lease:{directory:'ABSENT'}}
  };}});
 assert.deepEqual(ids,[originalId,successorId]);
 assert.equal(x.status,'UNVERIFIED');
 assert.equal(x.originalArtifacts.artifacts.stageRoot,'PRESENT');
 assert.equal(x.originalArtifacts.noResidualArtifactsObserved,false);
 assert.doesNotMatch(JSON.stringify(x),/PRIVATE|token/);
});

test('fixed #7716 PC probe binds immutable staged-content observation only',()=>{
 const val={status:'OBSERVED',code:'PINNED_STAGE_CONTENT_READONLY_VERIFIED',
  stageTreeSha256:'a'.repeat(64),archiveAuthorized:false,executionAuthorized:false,operationalWrites:0};
 const x=inspect7716DrainLedgerReadonly({readBytes:()=>({ok:false}),
  readRecovery:()=>null,readStageContent:()=>val});
 assert.deepEqual(x.originalStageContent,val);
 assert.equal(x.status,'UNVERIFIED');
});

test('fixed #7716 probe exports backlog hash without any archive authority',()=>{
 const val={schema:'ZGMINI_7735_BACKLOG_BYTE_A_V1',status:'OBSERVED',
  code:'ORIGINAL_CLOSED_BACKLOG_SHA256_VERIFIED',
  backlogSha256:'c'.repeat(64),closedWindows:1,replayCount:0,
  archiveAuthorized:false,executionAuthorized:false,operationalWrites:0};
 const x=inspect7716DrainLedgerReadonly({
  readBytes:()=>({ok:false}),readRecovery:()=>null,
  readStageContent:()=>({status:'UNVERIFIED'}),
  readBacklogContent:()=>val
 });
 assert.deepEqual(x.originalBacklogContent,val);
 assert.equal(x.status,'UNVERIFIED');
});
