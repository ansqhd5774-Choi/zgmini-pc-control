import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {classifyLegacyCoreInvocationReadback} from '../controller/legacy-core-invocation-readonly.mjs';

const source='72e78ff9fa311840b573973198db2a48fdda76ad';
const runId='398d202b-2b47-45d0-ab96-d744f44101ea';
const cycleId='8813b946-fcc3-41d8-9095-0066ae117afe';
const started='2026-12-12T22:41:00.000Z';
const completedAt='2026-12-12T22:41:05.000Z';
const parentPid=48100,childPid=48120,childCreatedAtMs=Date.parse(started);
const sha=value=>createHash('sha256').update(value).digest('hex');
const proofFileSha256={
 'core-cycle-id.mjs':'d'.repeat(64),
 'core-origin-runtime.mjs':'e'.repeat(64),
 'core-origin-wmi.mjs':'f'.repeat(64),
};
function fixture(){
 const configBytes=Buffer.from(JSON.stringify({enabled:true,collectionTarget:'pc',
  source,account:'core',core:'db1',history:'db2'}));
 const completion={
  lane:'core',status:'COMPLETE',coreCheckoutSourceSha:source,coreCycleId:cycleId,
  coreCycleStartedAt:started,at:completedAt,publicationExit:0,collectionExit:0,
  coreParentPid:parentPid,coreProcessPid:childPid,coreNodeCreatedAtMs:childCreatedAtMs,
  coreOriginEvidence:'TASK_ENGINE_WMI_CAPTURED_AT_START',
  coreOriginCode:'CORE_TASK_ENGINE_CAPTURED_AT_START',
  coreEntrypointSha256:'c'.repeat(64),coreProofFileSha256:{...proofFileSha256},
 };
 const completionBytes=Buffer.from(JSON.stringify(completion));
 const receipt={
  schema:'ZGMINI_LEGACY_CORE_INVOCATION_V1',status:'CHILD_EXIT_OBSERVED',exitCode:0,
  taskOriginVerified:true,worktreeClean:true,source,runId,configSha256:sha(configBytes),
  coreCycleId:cycleId,parentPid,parentCreatedAtMs:Date.parse('2026-12-12T22:40:00.000Z'),
  childPid,childCreatedAtMs,childParentPid:parentPid,coreCycleStartedAt:started,
  completedAt:completedAt,coreStatus:'COMPLETE',collectionExit:0,publicationExit:0,
  coreEntrypointSha256:'c'.repeat(64),coreProofFileSha256:{...proofFileSha256},
  completionFileSha256:sha(completionBytes),parentCommandLineSha256:'b'.repeat(64),
 };
 const receiptBytes=Buffer.from(JSON.stringify({legacyInvocation:receipt}));
 const launch={status:'CHILD_EXIT_OBSERVED',exitCode:0,source,runId,
  legacyInvocationStatus:'VERIFIED',legacyInvocation:receipt};
 const lineage={status:'PASS',collectionWriterSameCycleVerified:true,sourceSha:source,coreCycleId};
 return {launch,cycle:completion,configBytes,lineage,completionBytes,receiptBytes};
}
const classify=overrides=>{
 const f=fixture();
 return classifyLegacyCoreInvocationReadback({...f,...overrides});
};

test('independent Legacy receipt readback binds exact approved source, cycle and producer hashes',()=>{
 const r=classify();
 assert.equal(r.status,'PASS');
 assert.equal(r.code,'LEGACY_CORE_INVOCATION_SOURCE_PROOF_VERIFIED');
 assert.equal(r.sourceSha,source);
 assert.equal(r.coreCycleId,cycleId);
 assert.equal(r.operationalWrites,0);
 assert.equal(r.providerCalls,0);
 assert.equal(r.d1Writes,0);
 assert.equal(r.sqliteOpened,false);
});

test('missing or non-PASS source lineage blocks the receipt',()=>{
 for(const lineage of [null,{status:'UNVERIFIED',sourceSha:source,coreCycleId}]){
  const r=classify({lineage});
  assert.equal(r.status,'UNVERIFIED');
  assert.equal(r.code,'LEGACY_CORE_SOURCE_LINEAGE_UNVERIFIED');
 }
});

test('missing, unknown, or failed launcher receipt blocks Legacy classification',()=>{
 for(const launch of [null,{status:'OUTCOME_UNKNOWN'},{
  ...fixture().launch,legacyInvocationStatus:'UNVERIFIED'
 }]){
  const r=classify({launch});
  assert.equal(r.status,'UNVERIFIED');
  assert.equal(r.code,'LEGACY_CORE_INVOCATION_RECEIPT_UNVERIFIED');
 }
});

test('source, config and run identity must match the approved source snapshot',()=>{
 const f=fixture();
 const wrongSource={...f.launch,source:'a'.repeat(40),
  legacyInvocation:{...f.launch.legacyInvocation,source:'a'.repeat(40)}};
 assert.equal(classify({launch:wrongSource}).code,'LEGACY_CORE_CONFIG_OR_SOURCE_MISMATCH');
 const alteredConfig=Buffer.from(JSON.stringify({enabled:true,collectionTarget:'pc',
  source,account:'different',core:'db1',history:'db2'}));
 assert.equal(classify({configBytes:alteredConfig}).code,'LEGACY_CORE_CONFIG_OR_SOURCE_MISMATCH');
});

test('receipt must bind the same Core Cycle and exact parent/child identities',()=>{
 for(const nested of [
  {coreCycleId:'9813b946-fcc3-41d8-9095-0066ae117afe'},
  {parentPid:parentPid+1},
  {childPid:childPid+1},
  {childParentPid:parentPid+1},
  {childCreatedAtMs:childCreatedAtMs+1},
 ]){
  const f=fixture();
  const launch={...f.launch,legacyInvocation:{...f.launch.legacyInvocation,...nested}};
  const r=classify({launch});
  assert.equal(r.code,'LEGACY_CORE_CYCLE_OR_PROCESS_MISMATCH');
 }
});

test('Core timestamps, status and publication result must match the completed report',()=>{
 for(const nested of [
  {coreCycleStartedAt:'2026-12-12T22:42:00.000Z'},
  {completedAt:'2026-12-12T22:41:06.000Z'},
  {coreStatus:'COMPLETE_WITH_COLLECTION_GAPS'},
  {publicationExit:1},
  {collectionExit:1},
 ]){
  const f=fixture();
  const launch={...f.launch,legacyInvocation:{...f.launch.legacyInvocation,...nested}};
  const r=classify({launch});
  assert.equal(r.code,'LEGACY_CORE_CYCLE_OR_PROCESS_MISMATCH');
 }
});

test('the fresh Core completion report bytes must match the receipt SHA-256',()=>{
 const r=classify({completionBytes:Buffer.from('stale report')});
 assert.equal(r.code,'LEGACY_CORE_COMPLETION_FILE_MISMATCH');
});

test('entrypoint and all three proof-file hashes must match the independently verified report',()=>{
 const f=fixture();
 const launch={...f.launch,legacyInvocation:{
  ...f.launch.legacyInvocation,coreEntrypointSha256:'8'.repeat(64)
 }};
 assert.equal(classify({launch}).code,'LEGACY_CORE_PRODUCER_PROOF_MISMATCH');
 for(const name of Object.keys(proofFileSha256)){
  const bad={...f.launch,legacyInvocation:{
   ...f.launch.legacyInvocation,
   coreProofFileSha256:{...f.launch.legacyInvocation.coreProofFileSha256,[name]:'8'.repeat(64)}
  }};
  assert.equal(classify({launch:bad}).code,'LEGACY_CORE_PRODUCER_PROOF_MISMATCH');
 }
});

test('proof map must have exactly the approved three source files',()=>{
 const f=fixture();
 const extra={...f.launch,legacyInvocation:{
  ...f.launch.legacyInvocation,
  coreProofFileSha256:{...f.launch.legacyInvocation.coreProofFileSha256,'unapproved.mjs':'1'.repeat(64)}
 }};
 assert.equal(classify({launch:extra}).code,'LEGACY_CORE_PRODUCER_PROOF_MISMATCH');
});

test('parent command and receipt bytes must contain fixed SHA-256 evidence',()=>{
 const f=fixture();
 const launch={...f.launch,legacyInvocation:{...f.launch.legacyInvocation,parentCommandLineSha256:'invalid'}};
 assert.equal(classify({launch}).code,'LEGACY_CORE_PARENT_RECEIPT_INVALID');
 assert.equal(classify({receiptBytes:Buffer.alloc(0)}).code,'LEGACY_CORE_PARENT_RECEIPT_INVALID');
});
