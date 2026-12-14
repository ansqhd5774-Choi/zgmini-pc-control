import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectArchiveSuccessorAction,projectArchiveSuccessorActionWithIndependentProof} from './archive-successor-action-policy-6876.mjs';

const source='477ef911035099844d1524ea223adaef9bb7ba1b';
const legacySource='72e78ff9fa311840b573973198db2a48fdda76ad';
const requestId='22720000-6912-4e7c-9a51-202612120007';
const manifestSha256='6d81588d54c3fc59faaac3b1812dd2abc34da79130b131e728956f4241331664';
const runId='398d202b-2b47-45d0-ab96-d744f44101ea';
const cycle='8813b946-fcc3-41d8-9095-0066ae117afe';
function native(){
 return {
  legacy:{head:legacySource,configSource:legacySource,approvedDescendant:true,worktreeClean:true,legacyContractVerified:true},
  nativeSelection:{source,requestId,manifestSha256,activationId:requestId},
  completed:{lane:'core',status:'COMPLETE',collectionStatus:'COMPLETE',publicationExit:0,
   coreCheckoutSourceSha:source,coreCycleId:cycle,
   coreReleaseExecution:{schema:'ZGMINI_CORE_RELEASE_EXECUTION_V1',runId,pid:48400,
    createdAtMs:1797056407519,nativeOriginVerified:true,
    coreRelease:{source,requestId,manifestSha256,activationId:requestId}},
   coreResultLineage:{status:'VERIFIED',coreCycleId:cycle,
    writer:{source,status:'VERIFIED',mode:'PUBLISH'}}},
  writer:{source,status:'VERIFIED',mode:'PUBLISH',coreCycleId:cycle},
  publication:{source,status:'VERIFIED',coreCycleId:cycle},
  launchReceipt:{source,status:'CHILD_EXIT_OBSERVED',exitCode:0,runId},
  outer:{sameInvocationVerified:true,activeCoreCycle:false,producerCreatedAtMs:1000,consumerCreatedAtMs:2000},
  requiredEffects:[{name:'cnn-observation',required:true,status:'VERIFIED'},
   {name:'composite-publication',required:true,status:'VERIFIED'}]
 };
}
function legacy(){
 const parentPid=48100,childPid=48120;
 const started='2026-12-12T22:41:00.000Z',finished='2026-12-12T22:41:05.000Z';
 const receipt={
  schema:'ZGMINI_LEGACY_CORE_INVOCATION_V1',status:'CHILD_EXIT_OBSERVED',
  exitCode:0,taskOriginVerified:true,source:legacySource,runId,
  worktreeClean:true,configSha256:'9'.repeat(64),coreCycleId:cycle,
  parentPid,parentCreatedAtMs:Date.parse('2026-12-12T22:40:00.000Z'),
  childPid,childCreatedAtMs:Date.parse(started),childParentPid:parentPid,
  coreCycleStartedAt:started,completedAt:finished,coreStatus:'COMPLETE',
  collectionExit:0,publicationExit:0,coreEntrypointSha256:'c'.repeat(64),
  coreProofFileSha256:{'core-cycle-id.mjs':'d'.repeat(64),
   'core-origin-runtime.mjs':'e'.repeat(64),'core-origin-wmi.mjs':'f'.repeat(64)},
  completionFileSha256:'a'.repeat(64),parentCommandLineSha256:'b'.repeat(64)
 };
 return {
  completed:{lane:'core',status:'COMPLETE',coreCheckoutSourceSha:legacySource,
   coreCycleId:cycle,runId,publicationExit:0,coreParentPid:parentPid,
   coreProcessPid:childPid,coreNodeCreatedAtMs:Date.parse(started),
   coreCycleStartedAt:started,at:finished,
   coreOriginEvidence:'TASK_ENGINE_WMI_CAPTURED_AT_START',
   coreOriginCode:'CORE_TASK_ENGINE_CAPTURED_AT_START'},
  legacy:{head:legacySource,configSource:legacySource,enabled:true,collectionTarget:'pc',
   configSha256:'9'.repeat(64),approvedDescendant:true,approvedManifestSetVerified:true,
   legacyContractVerified:true,worktreeClean:true},
  writer:{source:legacySource,status:'VERIFIED',mode:'PUBLISH',coreCycleId:cycle},
  legacyInvocationReceipt:receipt,
  launchReceipt:{source:legacySource,status:'CHILD_EXIT_OBSERVED',exitCode:0,runId,
   legacyInvocation:receipt},
  legacyProof:{
   status:'VERIFIED',code:'LEGACY_CORE_INVOCATION_PROOF_VERIFIED',
   independentProofVerified:true,evidenceKind:'INDEPENDENT_CHECKOUT_FILE_READ',
   sourceSha:legacySource,coreCycleId:cycle,receiptSha256:'1'.repeat(64),
   receiptObjectSha256:createHash('sha256').update(JSON.stringify(receipt)).digest('hex'),
   completionSha256:receipt.completionFileSha256,configSha256:receipt.configSha256,
   coreEntrypointSha256:receipt.coreEntrypointSha256,
   coreProofFileSha256:{...receipt.coreProofFileSha256},receipt,
  },
  outer:{sameInvocationVerified:true,activeCoreCycle:false,producerCreatedAtMs:1000,consumerCreatedAtMs:2000}
 };
}
test('uses the exact nested Native Core release and lineage schema',()=>{
 const r=projectArchiveSuccessorAction(native());
 assert.equal(r.status,'NATIVE_VERIFIED');
 assert.equal(r.archiveAction,'RETIRE_DUPLICATE_ARCHIVE_ONLY');
 assert.equal(r.effectAuthorized,false);
 assert.equal(r.coreCycleId,cycle);
});
test('uses the exact nested Legacy fixed-launcher invocation receipt',()=>{
 const r=projectArchiveSuccessorAction(legacy());
 assert.equal(r.status,'LEGACY_PRESERVE');
 assert.equal(r.archiveAction,'PRESERVE_LEGACY_ARCHIVE');
 assert.equal(r.effectAuthorized,false);
 assert.equal(r.coreCycleId,cycle);
});
test('missing Native receipt does not infer Legacy execution',()=>{
 const r=projectArchiveSuccessorAction({completed:{lane:'core',status:'COMPLETE'}});
 assert.equal(r.status,'UNKNOWN_OR_FAILED');
 assert.equal(r.archiveAction,'BLOCK');
 assert.equal(r.effectAuthorized,false);
});
test('Legacy without nested invocation receipt remains blocked',()=>{
 const input=legacy();input.legacyInvocationReceipt=null;
 input.launchReceipt.legacyInvocation=null;
 const r=projectArchiveSuccessorActionWithIndependentProof(input,{proofReader:()=>({status:'UNVERIFIED',code:'MISSING_RECEIPT'})});
 assert.equal(r.status,'UNKNOWN_OR_FAILED');
 assert.equal(r.archiveAction,'BLOCK');
 assert.equal(r.effectAuthorized,false);
});
test('conflicting Native and Legacy source evidence remains blocked',()=>{
 const input=native();input.legacy.head='f'.repeat(40);
 const r=projectArchiveSuccessorAction(input);
 assert.equal(r.status,'UNKNOWN_OR_FAILED');
});
test('failed or partial native effects cannot authorize duplicate retirement',()=>{
 const input=native();input.requiredEffects[1].status='MISSING';
 const r=projectArchiveSuccessorAction(input);
 assert.equal(r.status,'UNKNOWN_OR_FAILED');
 assert.equal(r.effectAuthorized,false);
});

test('Legacy adapter blocks when independent source proof is missing or mismatched',()=>{
 for(const mutate of [
  p=>p.status='UNVERIFIED',
  p=>p.evidenceKind='CALLER_BOOLEAN',
  p=>p.receiptObjectSha256='f'.repeat(64),
  p=>p.coreProofFileSha256['core-origin-runtime.mjs']='f'.repeat(64),
 ]){
  const input=legacy();mutate(input.legacyProof);
  const r=projectArchiveSuccessorAction(input);
  assert.equal(r.status,'UNKNOWN_OR_FAILED');
  assert.equal(r.archiveAction,'BLOCK');
  assert.equal(r.effectAuthorized,false);
 }
});

test('the read-only successor entry ignores caller proof and invokes fixed independent reader',()=>{
 const input=legacy();let reads=0;
 const result=projectArchiveSuccessorActionWithIndependentProof(input,{
  proofReader:()=>{reads++;return input.legacyProof;},
 });
 assert.equal(reads,1);
 assert.equal(result.status,'LEGACY_PRESERVE');
 assert.equal(result.effectAuthorized,false);
});
test('the read-only successor entry blocks on failed independent reader and skips reader for Native',()=>{
 const input=legacy();
 const blocked=projectArchiveSuccessorActionWithIndependentProof(input,{
  proofReader:()=>({status:'UNVERIFIED',code:'READ_FAILED'}),
 });
 assert.equal(blocked.status,'UNKNOWN_OR_FAILED');
 assert.equal(blocked.archiveAction,'BLOCK');
 const nativeInput=native();let reads=0;
 const nativeResult=projectArchiveSuccessorActionWithIndependentProof(nativeInput,{
  proofReader:()=>{reads++;throw Error('MUST_NOT_RUN');},
 });
 assert.equal(reads,0);
 assert.equal(nativeResult.status,'NATIVE_VERIFIED');
});
