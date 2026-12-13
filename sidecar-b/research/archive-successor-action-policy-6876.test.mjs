import test from 'node:test';
import assert from 'node:assert/strict';
import {NATIVE_SCHEMA,LEGACY_SCHEMA,projectArchiveSuccessorAction} from './archive-successor-action-policy-6876.mjs';
const common=()=>({
 invocationId:'inv-001',runId:'run-001',coreCycleId:'cycle-001',
 sourceSha:'a'.repeat(40),configSource:'a'.repeat(40),
 taskDefinitionSha256:'b'.repeat(64),wrapperSha256:'c'.repeat(64),
 outcome:'COMPLETE',exitCode:0,requiredEffectsVerified:true,
 consumerOwnershipVerified:true,
 launchReceipt:{sameInvocation:true,invocationId:'inv-001',
  runId:'run-001',coreCycleId:'cycle-001',sourceSha:'a'.repeat(40)}
});
const native=()=>{const e=common();e.coreReleaseExecution={
 schema:NATIVE_SCHEMA,pid:1234,createdAtMs:1000,launcherSha:'d'.repeat(40),
 runId:'run-001',releaseId:'release-01',nativeOriginVerified:true,
 invocationId:'inv-001',coreCycleId:'cycle-001',sourceSha:'a'.repeat(40)
 };e.coreResultLineage={
 schema:'ZGMINI_CORE_RESULT_LINEAGE_V1',invocationId:'inv-001',
 runId:'run-001',coreCycleId:'cycle-001',sourceSha:'a'.repeat(40),
 collectionOutcome:'COMPLETE',writerOutcome:'VERIFIED',
 publicationOutcome:'VERIFIED',launchReceiptMatched:true
 };return e;};
const legacy=()=>{const e=common();e.legacyInvocation={
 schema:LEGACY_SCHEMA,invocationId:'inv-001',runId:'run-001',
 coreCycleId:'cycle-001',sourceSha:'a'.repeat(40),
 taskOriginVerified:true,childExitObserved:true,exitCode:0,
 restoreOwnerVerified:true
 };e.legacyConsumerOwnershipVerified=true;return e;};
const unknown=r=>{assert.deepEqual(r,{status:'UNKNOWN',archiveAction:'BLOCK',effectAuthorized:false});};
test('same-invocation fully proven Native retires only duplicate Archive and grants no authority',()=>{
 const r=projectArchiveSuccessorAction(native());
 assert.equal(r.status,'NATIVE_VERIFIED');
 assert.equal(r.archiveAction,'RETIRE_DUPLICATE_ARCHIVE_ONLY');
 assert.equal(r.effectAuthorized,false);
});
test('explicit same-invocation Legacy receipt preserves Legacy Archive',()=>{
 const r=projectArchiveSuccessorAction(legacy());
 assert.equal(r.status,'LEGACY_VERIFIED');
 assert.equal(r.archiveAction,'PRESERVE_LEGACY_ARCHIVE');
 assert.equal(r.effectAuthorized,false);
});
test('missing Native and missing Legacy evidence is UNKNOWN, not inferred Legacy',()=>{
 unknown(projectArchiveSuccessorAction(common()));
});
test('Legacy without explicit receipt is UNKNOWN',()=>{
 const e=common();e.reportLane='core';e.legacyFallbackObserved=true;
 unknown(projectArchiveSuccessorAction(e));
});
for(const [name,change] of [
 ['invocation',e=>{e.coreReleaseExecution.invocationId='other';}],
 ['run',e=>{e.coreReleaseExecution.runId='other';}],
 ['cycle',e=>{e.coreReleaseExecution.coreCycleId='other';}],
 ['source',e=>{e.coreReleaseExecution.sourceSha='e'.repeat(40);}],
 ['native origin',e=>{e.coreReleaseExecution.nativeOriginVerified=false;}],
 ['receipt pid',e=>{e.coreReleaseExecution.pid=0;}],
 ['lineage cycle',e=>{e.coreResultLineage.coreCycleId='other';}],
 ['lineage writer',e=>{e.coreResultLineage.writerOutcome='PARTIAL';}],
 ['lineage publication',e=>{e.coreResultLineage.publicationOutcome='UNKNOWN';}],
 ['required effects',e=>{e.requiredEffectsVerified=false;}],
 ['consumer ownership',e=>{e.consumerOwnershipVerified=false;}],
 ['launch receipt',e=>{e.launchReceipt.runId='other';}]
])test('Native proof mismatch '+name+' fails closed',()=>{
 const e=native();change(e);unknown(projectArchiveSuccessorAction(e));
});
for(const [name,change] of [
 ['invocation',e=>{e.legacyInvocation.invocationId='other';}],
 ['cycle',e=>{e.legacyInvocation.coreCycleId='other';}],
 ['source',e=>{e.legacyInvocation.sourceSha='e'.repeat(40);}],
 ['task origin',e=>{e.legacyInvocation.taskOriginVerified=false;}],
 ['child exit observation',e=>{e.legacyInvocation.childExitObserved=false;}],
 ['nonzero child exit',e=>{e.legacyInvocation.exitCode=1;}],
 ['restore owner',e=>{e.legacyInvocation.restoreOwnerVerified=false;}],
 ['consumer owner',e=>{e.legacyConsumerOwnershipVerified=false;}]
])test('Legacy proof mismatch '+name+' fails closed',()=>{
 const e=legacy();change(e);unknown(projectArchiveSuccessorAction(e));
});
test('both Native and Legacy evidence together is ambiguous and UNKNOWN',()=>{
 const e=native();const l=legacy();e.legacyInvocation=l.legacyInvocation;
 e.legacyConsumerOwnershipVerified=true;unknown(projectArchiveSuccessorAction(e));
});
test('Native selection pointer without actual execution receipt is UNKNOWN',()=>{
 const e=common();e.configCoreRelease='selected';unknown(projectArchiveSuccessorAction(e));
});
test('stale or mismatched top-level lineage is UNKNOWN',()=>{
 for(const key of ['invocationId','runId','coreCycleId','sourceSha','configSource']){
  const e=native();e[key]=key==='sourceSha'||key==='configSource'?'f'.repeat(40):'other';
  unknown(projectArchiveSuccessorAction(e));
 }
});
test('PARTIAL/FAILED/CANCELLED outcome preserves failure instead of retiring archive',()=>{
 for(const outcome of ['FAILED','PARTIAL','CANCELLED']){
  const e=native();e.outcome=outcome;e.exitCode=7;
  const r=projectArchiveSuccessorAction(e);
  assert.equal(r.status,'FAILED');
  assert.equal(r.archiveAction,'PRESERVE_FAILURE_AND_RUN_LEGACY_CONTRACT');
  assert.equal(r.effectAuthorized,false);
  assert.equal(r.exitCode,7);
 }
});
test('COMPLETE with nonzero exit never becomes Native verified',()=>{
 const e=native();e.exitCode=9;unknown(projectArchiveSuccessorAction(e));
});
test('missing publication evidence never becomes Native verified',()=>{
 const e=native();e.coreResultLineage.publicationOutcome='MISSING';
 unknown(projectArchiveSuccessorAction(e));
});
test('extra receipt fields fail exact schema projection',()=>{
 const e=native();e.coreReleaseExecution.unreviewed=true;
 unknown(projectArchiveSuccessorAction(e));
});
