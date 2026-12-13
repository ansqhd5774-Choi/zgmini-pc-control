import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {
  decideHybridArchive,
  normalizeHybridExecutionMode,
  isHybridSlotReclaimable,
  planHybridSlotReservation,
} from './hybrid-archive-policy-6876.mjs';

const legacyHead='72e78ff9fa311840b573973198db2a48fdda76ad';
const nativeSource='477ef911035099844d1524ea223adaef9bb7ba1b';
const requestId='22720000-6912-4e7c-9a51-202612120007';
const manifestSha256='6d81588d54c3fc59faaac3b1812dd2abc34da79130b131e728956f4241331664';
const runId='398d202b-2b47-45d0-ab96-d744f44101ea';
const cycleId='8813b946-fcc3-41d8-9095-0066ae117afe';
const coreCycleId=cycleId;

function nativeFixture(overrides={}) {
 const input={
  legacy:{head:legacyHead,configSource:legacyHead,approvedDescendant:true,worktreeClean:true,legacyContractVerified:true},
  nativeSelection:{source:nativeSource,requestId,manifestSha256,activationId:requestId},
  completed:{
   lane:'core',status:'COMPLETE',collectionStatus:'COMPLETE',publicationExit:0,
   coreCheckoutSourceSha:nativeSource,coreCycleId:cycleId,
   coreReleaseExecution:{schema:'ZGMINI_CORE_RELEASE_EXECUTION_V1',runId,pid:48400,createdAtMs:1797056407519,nativeOriginVerified:true,
    coreRelease:{source:nativeSource,requestId,manifestSha256,activationId:requestId}},
   coreResultLineage:{status:'VERIFIED',coreCycleId:cycleId,
    writer:{source:nativeSource,status:'VERIFIED',mode:'PUBLISH'}},
  },
  writer:{source:nativeSource,status:'VERIFIED',mode:'PUBLISH',coreCycleId:cycleId},
  publication:{source:nativeSource,status:'VERIFIED',coreCycleId:cycleId},
  launchReceipt:{source:nativeSource,status:'CHILD_EXIT_OBSERVED',exitCode:0,runId},
  outer:{sameInvocationVerified:true,activeCoreCycle:false,producerCreatedAtMs:1000,consumerCreatedAtMs:2000},
  requiredEffects:[{name:'cnn-observation',required:true,status:'VERIFIED'},
   {name:'composite-publication',required:true,status:'VERIFIED'}],
 };
 return {
  ...input,...overrides,
  legacy:{...input.legacy,...(overrides.legacy??{})},
  nativeSelection:{...input.nativeSelection,...(overrides.nativeSelection??{})},
  completed:{
   ...input.completed,...(overrides.completed??{}),
   coreReleaseExecution:{
    ...input.completed.coreReleaseExecution,
    ...(overrides.completed?.coreReleaseExecution??{}),
    coreRelease:{
     ...input.completed.coreReleaseExecution.coreRelease,
     ...(overrides.completed?.coreReleaseExecution?.coreRelease??{}),
    },
   },
   coreResultLineage:{
    ...input.completed.coreResultLineage,
    ...(overrides.completed?.coreResultLineage??{}),
    writer:{
     ...input.completed.coreResultLineage.writer,
     ...(overrides.completed?.coreResultLineage?.writer??{}),
    },
   },
  },
  writer:{...input.writer,...(overrides.writer??{})},
  publication:{...input.publication,...(overrides.publication??{})},
  launchReceipt:{...input.launchReceipt,...(overrides.launchReceipt??{})},
  outer:{...input.outer,...(overrides.outer??{})},
 };
}
const legacyParentPid=48100,legacyChildPid=48120;
const legacyParentCreatedAt=Date.parse('2026-12-12T22:40:00.000Z');
const legacyChildCreatedAt=Date.parse('2026-12-12T22:41:00.000Z');
const legacyCycleStartedAt='2026-12-12T22:41:00.000Z';
const legacyCompletedAt='2026-12-12T22:41:05.000Z';
const legacyCompletionSha='a'.repeat(64);
const receiptObjectHash=receipt=>createHash('sha256').update(JSON.stringify(receipt)).digest('hex');
function independentProof(receipt){
 if(!receipt)return null;
 return {status:'VERIFIED',code:'LEGACY_CORE_INVOCATION_PROOF_VERIFIED',
  independentProofVerified:true,evidenceKind:'INDEPENDENT_CHECKOUT_FILE_READ',
  sourceSha:receipt.source,coreCycleId:receipt.coreCycleId,
  receiptSha256:'1'.repeat(64),receiptObjectSha256:receiptObjectHash(receipt),
  completionSha256:receipt.completionFileSha256,configSha256:receipt.configSha256,
  coreEntrypointSha256:receipt.coreEntrypointSha256,
  coreProofFileSha256:{...receipt.coreProofFileSha256},receipt};
}
function legacyFixture(overrides={}) {
 const legacyInvocation={
  schema:'ZGMINI_LEGACY_CORE_INVOCATION_V1',status:'CHILD_EXIT_OBSERVED',
  exitCode:0,taskOriginVerified:true,worktreeClean:true,source:legacyHead,configSha256:'9'.repeat(64),runId,coreCycleId,
  parentPid:legacyParentPid,parentCreatedAtMs:legacyParentCreatedAt,
  childPid:legacyChildPid,childCreatedAtMs:legacyChildCreatedAt,
  childParentPid:legacyParentPid,coreCycleStartedAt:legacyCycleStartedAt,
  completedAt:legacyCompletedAt,coreStatus:'COMPLETE',collectionExit:0,
  publicationExit:0,coreEntrypointSha256:'c'.repeat(64),
  coreProofFileSha256:{
   'core-cycle-id.mjs':'d'.repeat(64),
   'core-origin-runtime.mjs':'e'.repeat(64),
   'core-origin-wmi.mjs':'f'.repeat(64),
  },
  completionFileSha256:legacyCompletionSha,
  parentCommandLineSha256:'b'.repeat(64),
 };
 const input={
  completed:{lane:'core',status:'COMPLETE',coreCheckoutSourceSha:legacyHead,
   coreCycleId,runId,publicationExit:0,coreParentPid:legacyParentPid,
   coreProcessPid:legacyChildPid,coreNodeCreatedAtMs:legacyChildCreatedAt,
   coreCycleStartedAt:legacyCycleStartedAt,at:legacyCompletedAt,
   coreOriginEvidence:'TASK_ENGINE_WMI_CAPTURED_AT_START',
   coreOriginCode:'CORE_TASK_ENGINE_CAPTURED_AT_START'},
  legacy:{head:legacyHead,configSource:legacyHead,enabled:true,collectionTarget:'pc',
   configSha256:'9'.repeat(64),approvedDescendant:true,approvedManifestSetVerified:true,
   legacyContractVerified:true,worktreeClean:true},
  writer:{source:legacyHead,status:'VERIFIED',mode:'PUBLISH',coreCycleId},
  legacyInvocationReceipt:legacyInvocation,
  launchReceipt:{source:legacyHead,status:'CHILD_EXIT_OBSERVED',exitCode:0,runId,
   legacyInvocation},
  outer:{sameInvocationVerified:true,activeCoreCycle:false,producerCreatedAtMs:1000,consumerCreatedAtMs:2000},
 };
 const result={
  ...input,...overrides,
  completed:{...input.completed,...(overrides.completed??{})},
  legacy:{...input.legacy,...(overrides.legacy??{})},
  writer:{...input.writer,...(overrides.writer??{})},
  launchReceipt:{
   ...input.launchReceipt,...(overrides.launchReceipt??{}),
   legacyInvocation:{
    ...input.launchReceipt.legacyInvocation,
    ...(overrides.launchReceipt?.legacyInvocation??{}),
   },
  },
  legacyInvocationReceipt:Object.prototype.hasOwnProperty.call(overrides,'legacyInvocationReceipt')
   ?(overrides.legacyInvocationReceipt===null?null:{
     ...input.legacyInvocationReceipt,...(overrides.legacyInvocationReceipt??{}),
    })
   :input.legacyInvocationReceipt,
  outer:{...input.outer,...(overrides.outer??{})},
 };
 result.legacyProof=Object.prototype.hasOwnProperty.call(overrides,'legacyProof')
  ?overrides.legacyProof:independentProof(result.legacyInvocationReceipt);
 return result;
}

test('verified Native execution retires only duplicate Archive work',()=>{
 const d=decideHybridArchive(nativeFixture());
 assert.equal(d.mode,'NATIVE_VERIFIED');
 assert.equal(d.action,'RETIRE_DUPLICATE_ARCHIVE');
 assert.equal(d.receiptStatus,'RETIRED_NATIVE_DUPLICATE');
 assert.equal(d.executionAuthorized,false);
});

test('verified Legacy execution preserves the original Archive work',()=>{
 const d=decideHybridArchive(legacyFixture());
 assert.equal(d.mode,'LEGACY_PRESERVE');
 assert.equal(d.action,'RUN_LEGACY_ARCHIVE');
 assert.equal(d.receiptStatus,'LEGACY_ARCHIVE_CONTINUED');
 assert.equal(d.executionAuthorized,false);
});

test('Legacy mode requires a fixed-launcher invocation receipt, not missing Native data',()=>{
 const d=decideHybridArchive(legacyFixture({legacyProof:null}));
 assert.equal(d.mode,'UNKNOWN_OR_FAILED');
 assert.equal(d.reason,'LEGACY_EXECUTION_RECEIPT_MISSING_OR_INVALID');
});

test('Native execution mode is derived from the exact nested Core release receipt',()=>{
 const f=nativeFixture();
 assert.deepEqual(normalizeHybridExecutionMode(f),{
  mode:'NATIVE',source:nativeSource,requestId,manifestSha256,
  runId,coreCycleId:cycleId,
 });
});

test('Legacy execution mode is derived from the nested fixed-launcher receipt and exact Core identities',()=>{
 const f=legacyFixture();
 delete f.legacyProof;
 assert.deepEqual(normalizeHybridExecutionMode(f),{
  mode:'LEGACY',source:legacyHead,configSha256:'9'.repeat(64),runId,coreCycleId:cycleId,
 });
});

test('Legacy Archive mode rejects a receipt from a dirty Legacy checkout',()=>{
 const f=legacyFixture();
 f.legacyInvocationReceipt.worktreeClean=false;
 delete f.legacyInvocationReceipt;
 f.launchReceipt.legacyInvocation.worktreeClean=false;
 assert.equal(normalizeHybridExecutionMode(f).mode,'UNKNOWN');
});

test('Legacy classification requires the same fixed PC config and execution source',()=>{
 const badHash=legacyFixture({legacy:{configSha256:'8'.repeat(64)}});
 assert.equal(normalizeHybridExecutionMode(badHash).mode,'UNKNOWN');
 const badMode=legacyFixture({legacy:{enabled:false}});
 assert.equal(normalizeHybridExecutionMode(badMode).mode,'UNKNOWN');
 const badTarget=legacyFixture({legacy:{collectionTarget:'remote'}});
 assert.equal(normalizeHybridExecutionMode(badTarget).mode,'UNKNOWN');
});

test('Legacy invocation receipt must contain a stable config content hash',()=>{
 const f=legacyFixture({legacyInvocationReceipt:{configSha256:'invalid'}});
 assert.equal(normalizeHybridExecutionMode(f).mode,'UNKNOWN');
});

test('Legacy invocation receipt must match the real parent and child PID identities',()=>{
 const f=legacyFixture({legacyInvocationReceipt:{parentPid:legacyParentPid+1}});
 assert.equal(normalizeHybridExecutionMode(f).reason,'LEGACY_EXECUTION_RECEIPT_MISSING_OR_INVALID');
});

test('Legacy invocation receipt must match the completion file hash and final timestamp',()=>{
 const f=legacyFixture({legacyInvocationReceipt:{completionFileSha256:'invalid'}});
 assert.equal(normalizeHybridExecutionMode(f).mode,'UNKNOWN');
});

test('Legacy Archive remains eligible when the same-cycle Writer reports verified gaps',()=>{
 const d=decideHybridArchive(legacyFixture({writer:{status:'VERIFIED_WITH_GAPS'}}));
 assert.equal(d.mode,'LEGACY_PRESERVE');
 assert.equal(d.action,'RUN_LEGACY_ARCHIVE');
});

test('absence of a Native selector never implies Legacy mode',()=>{
 const d=decideHybridArchive({completed:{status:'COMPLETE'}});
 assert.equal(d.mode,'UNKNOWN_OR_FAILED');
 assert.equal(d.reason,'CORE_COMPLETION_NOT_VERIFIED');
});

test('Native selection pointer does not override a verified Legacy execution',()=>{
 const d=decideHybridArchive({...legacyFixture(),nativeSelection:{source:nativeSource}});
 assert.equal(d.mode,'LEGACY_PRESERVE');
 assert.equal(d.action,'RUN_LEGACY_ARCHIVE');
});

test('Legacy completion is rejected when invocation receipt belongs to a different Core Cycle',()=>{
 const d=decideHybridArchive(legacyFixture({legacyInvocationReceipt:{
  coreCycleId:'9813b946-fcc3-41d8-9095-0066ae117afe',
 }}));
 assert.equal(d.mode,'UNKNOWN_OR_FAILED');
 assert.equal(d.reason,'LEGACY_EXECUTION_RECEIPT_MISSING_OR_INVALID');
});

test('Legacy approved-manifest evidence is mandatory',()=>{
 const d=decideHybridArchive(legacyFixture({legacy:{approvedManifestSetVerified:false}}));
 assert.equal(d.reason,'LEGACY_RESTORE_NOT_VERIFIED');
});

test('Legacy must preserve the exact Legacy HEAD/config relationship',()=>{
 const d=decideHybridArchive(legacyFixture({legacy:{configSource:nativeSource}}));
 assert.equal(d.mode,'UNKNOWN_OR_FAILED');
 assert.equal(d.reason,'LEGACY_EXECUTION_RECEIPT_MISSING_OR_INVALID');
});

test('Legacy must have a clean approved worktree',()=>{
 const d=decideHybridArchive(legacyFixture({legacy:{worktreeClean:false}}));
 assert.equal(d.reason,'LEGACY_RESTORE_NOT_VERIFIED');
});

test('Native source, request, manifest and activation must match',()=>{
 const cases=[
  {nativeSelection:{source:legacyHead}},
  {nativeSelection:{requestId:'invalid'}},
  {nativeSelection:{manifestSha256:'bad'}},
  {nativeSelection:{activationId:'32720000-6912-4e7c-9a51-202612120007'}},
 ];
 for(const patch of cases)assert.equal(decideHybridArchive(nativeFixture(patch)).mode,'UNKNOWN_OR_FAILED');
});

test('Native completed checkout must match the selected Native source',()=>{
 const d=decideHybridArchive(nativeFixture({completed:{coreCheckoutSourceSha:legacyHead}}));
 assert.equal(d.reason,'NATIVE_EXECUTION_RECEIPT_MISMATCH');
});

test('Native origin and exact run identity are mandatory',()=>{
 assert.equal(decideHybridArchive(nativeFixture({completed:{
  coreReleaseExecution:{nativeOriginVerified:false},
 }})).reason,'NATIVE_EXECUTION_RECEIPT_MISMATCH');
 assert.equal(decideHybridArchive(nativeFixture({launchReceipt:{runId:'498d202b-2b47-45d0-ab96-d744f44101ea'}})).reason,'NATIVE_EXECUTION_RECEIPT_MISMATCH');
});

test('Native Core Cycle and Writer Cycle must match',()=>{
 const d=decideHybridArchive(nativeFixture({writer:{coreCycleId:'9813b946-fcc3-41d8-9095-0066ae117afe'}}));
 assert.equal(d.reason,'NATIVE_WRITER_MISMATCH');
});

test('Native Publication must match the selected source and Cycle',()=>{
 const d=decideHybridArchive(nativeFixture({publication:{source:legacyHead}}));
 assert.equal(d.reason,'NATIVE_PUBLICATION_MISMATCH');
});

test('Native retirement blocks when Publication omits the exact Core Cycle',()=>{
 const d=decideHybridArchive(nativeFixture({publication:{coreCycleId:null}}));
 assert.equal(d.reason,'NATIVE_PUBLICATION_MISMATCH');
});

test('Native outer invocation must be proven and no Core cycle may remain active',()=>{
 assert.equal(decideHybridArchive(nativeFixture({outer:{sameInvocationVerified:false}})).reason,'OUTER_INVOCATION_NOT_VERIFIED');
 assert.equal(decideHybridArchive(nativeFixture({outer:{activeCoreCycle:true}})).reason,'OUTER_INVOCATION_NOT_VERIFIED');
});

test('PARTIAL collection is not a global gate when required Native effects are verified',()=>{
 const d=decideHybridArchive(nativeFixture({completed:{status:'COMPLETE_WITH_COLLECTION_GAPS',collectionStatus:'PARTIAL'}}));
 assert.equal(d.mode,'NATIVE_VERIFIED');
 assert.equal(d.collectionStatus,'PARTIAL');
});

test('missing required feature publication blocks Native retirement',()=>{
 const d=decideHybridArchive(nativeFixture({requiredEffects:[{name:'composite-publication',required:true,status:'UNKNOWN'}]}));
 assert.equal(d.reason,'REQUIRED_NATIVE_EFFECT_NOT_VERIFIED');
});

test('PARTIAL with missing required effect blocks Native retirement',()=>{
 const d=decideHybridArchive(nativeFixture({
  completed:{status:'COMPLETE_WITH_COLLECTION_GAPS',collectionStatus:'PARTIAL'},
  requiredEffects:[{name:'composite-publication',required:true,status:'MISSING'}],
 }));
 assert.equal(d.reason,'REQUIRED_NATIVE_EFFECT_NOT_VERIFIED');
});

test('Core exit failure never becomes a retirement success',()=>{
 const d=decideHybridArchive(nativeFixture({launchReceipt:{exitCode:2}}));
 assert.equal(d.reason,'NATIVE_EXECUTION_RECEIPT_MISMATCH');
});

test('consumed slot is not reclaimable while either original process identity is alive',()=>{
 const slot={state:'CONSUMED',producer:{pid:20,createdAtMs:100},consumer:{pid:21,createdAtMs:200}};
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[{pid:20,createdAtMs:100}]},{nowMs:1001}),false);
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[{pid:21,createdAtMs:200}]},{nowMs:1001}),false);
});

test('slot is not reclaimable when process enumeration is unknown or malformed',()=>{
 const slot={state:'CONSUMED',producer:{pid:20,createdAtMs:100},consumer:{pid:21,createdAtMs:200}};
 assert.equal(isHybridSlotReclaimable(slot,{status:'UNKNOWN',complete:false,observedAtMs:1000,processes:[]},{nowMs:1001}),false);
 assert.equal(isHybridSlotReclaimable(slot,null,{nowMs:1001}),false);
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[null]},{nowMs:1001}),false);
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[{pid:20,createdAtMs:100},{pid:20,createdAtMs:200}]},{nowMs:1001}),false);
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[{pid:20}]},{nowMs:1001}),false);
});

test('consumed slot without a consumer identity cannot be reclaimed',()=>{
 const slot={state:'CONSUMED',producer:{pid:20,createdAtMs:100}};
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[]},{nowMs:1001}),false);
});

test('stale process inventory cannot authorize slot deletion',()=>{
 const slot={state:'CONSUMED',producer:{pid:20,createdAtMs:100},consumer:{pid:21,createdAtMs:200}};
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[]},{nowMs:7000}),false);
});

test('PID reuse with different creation time does not retain an old process identity',()=>{
 const slot={state:'CONSUMED',producer:{pid:20,createdAtMs:100},consumer:{pid:21,createdAtMs:200}};
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[{pid:20,createdAtMs:999},{pid:21,createdAtMs:888}]},{nowMs:1001}),true);
});

test('abandoned slot with producer still alive is retained',()=>{
 const slot={state:'ABANDONED',producer:{pid:20,createdAtMs:100},consumer:null};
 assert.equal(isHybridSlotReclaimable(slot,{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[{pid:20,createdAtMs:100}]},{nowMs:1001}),false);
});

test('active and ambiguous slots are never reclaimed',()=>{
 for(const state of ['RESERVED','PRODUCED','CLAIMED','UNKNOWN']){
  assert.equal(isHybridSlotReclaimable({state,producer:{pid:20,createdAtMs:100},consumer:{pid:21,createdAtMs:200}},
   {status:'VERIFIED',complete:true,observedAtMs:1000,processes:[]},{nowMs:1001}),false);
 }
});

test('slot reservation reuses only terminal stale slots',()=>{
 const slots=[
  {state:'CLAIMED',producer:{pid:20,createdAtMs:100},consumer:{pid:21,createdAtMs:200}},
  {state:'CONSUMED',producer:{pid:30,createdAtMs:300},consumer:{pid:31,createdAtMs:400}},
 ];
 const plan=planHybridSlotReservation(slots,{capacity:2,processSnapshot:{status:'VERIFIED',complete:true,observedAtMs:1000,processes:[{pid:20,createdAtMs:100}]},nowMs:1001});
 assert.deepEqual(plan,{status:'SLOT_AVAILABLE',slotIndex:1,requiresReclaim:true,atomicCreateRequired:true});
});

test('full capacity blocks when every slot is active or ambiguous',()=>{
 const slots=Array.from({length:256},(_,i)=>({state:'CLAIMED',producer:{pid:i+1,createdAtMs:100+i},consumer:{pid:i+1000,createdAtMs:2000+i}}));
 const plan=planHybridSlotReservation(slots,{capacity:256,processSnapshot:{status:'VERIFIED',complete:true,observedAtMs:1000,processes:slots.flatMap(s=>[s.producer,s.consumer])},nowMs:1001});
 assert.equal(plan.status,'BLOCKED');
 assert.equal(plan.reason,'CAPACITY_FULL_OR_EVIDENCE_ACTIVE');
});

test('257 existing slots is an integrity failure, not a cleanup request',()=>{
 const slots=Array.from({length:257},()=>({state:'UNKNOWN'}));
 assert.equal(planHybridSlotReservation(slots,{capacity:256}).reason,'CAPACITY_INVENTORY_OVERFLOW');
});

test('first free slot is reserved atomically without global locking',()=>{
 const plan=planHybridSlotReservation([null,{state:'CLAIMED'}],{capacity:256});
 assert.equal(plan.status,'SLOT_AVAILABLE');
 assert.equal(plan.slotIndex,0);
 assert.equal(plan.atomicCreateRequired,true);
});

test('Legacy independent proof is mandatory even if producer receipt exists in launch wrapper',()=>{
 const f=legacyFixture();delete f.legacyProof;
 const d=decideHybridArchive(f);
 assert.equal(d.mode,'UNKNOWN_OR_FAILED');
 assert.equal(d.reason,'LEGACY_INDEPENDENT_PROOF_MISSING_OR_INVALID');
});
test('Legacy proof must be independently read, verified and tied to exact receipt bytes',()=>{
 for(const mutate of [
  p=>p.status='UNVERIFIED',p=>p.independentProofVerified=false,
  p=>p.evidenceKind='CALLER_BOOLEAN',p=>p.receiptObjectSha256='f'.repeat(64),
  p=>p.sourceSha='f'.repeat(40),p=>p.coreCycleId='9813b946-fcc3-41d8-9095-0066ae117afe',
  p=>p.completionSha256='f'.repeat(64),p=>p.configSha256='f'.repeat(64),
  p=>p.coreEntrypointSha256='f'.repeat(64),
  p=>p.coreProofFileSha256['core-origin-wmi.mjs']='f'.repeat(64),
 ]){
  const f=legacyFixture();mutate(f.legacyProof);
  const d=decideHybridArchive(f);
  assert.equal(d.mode,'UNKNOWN_OR_FAILED');
  assert.equal(d.reason,'LEGACY_INDEPENDENT_PROOF_MISSING_OR_INVALID');
 }
});
test('Legacy policy uses the independently read receipt rather than caller shadow receipt',()=>{
 const f=legacyFixture();
 f.legacyInvocationReceipt={...f.legacyInvocationReceipt,source:'f'.repeat(40)};
 const d=decideHybridArchive(f);
 assert.equal(d.mode,'LEGACY_PRESERVE');
 assert.equal(d.executionAuthorized,false);
});
test('valid Legacy proof preserves Archive but never authorizes an effect',()=>{
 const d=decideHybridArchive(legacyFixture());
 assert.equal(d.mode,'LEGACY_PRESERVE');
 assert.equal(d.executionAuthorized,false);
 assert.equal(d.action,'RUN_LEGACY_ARCHIVE');
});
