// #6876 hybrid Archive policy model. Pure decision logic only; no side effects.
import {createHash} from 'node:crypto';
const HEX40=/^[a-f0-9]{40}$/;
const HEX64=/^[a-f0-9]{64}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const CORE_HASH=x=>HEX64.test(x??'');
const receiptObjectHash=receipt=>createHash('sha256').update(JSON.stringify(receipt)).digest('hex');
const NATIVE_COMPLETE=new Set(['COMPLETE','COMPLETE_WITH_COLLECTION_GAPS']);
const LEGACY_COMPLETE=new Set(['COMPLETE','COMPLETE_WITH_COLLECTION_GAPS']);
const NATIVE_EXECUTION_SCHEMA='ZGMINI_CORE_RELEASE_EXECUTION_V1';
const LEGACY_EXECUTION_SCHEMA='ZGMINI_LEGACY_CORE_INVOCATION_V1';

function blocked(reason){
 return Object.freeze({mode:'UNKNOWN_OR_FAILED',action:'BLOCK',reason,executionAuthorized:false});
}
function nativeDecision(input){
 const {legacy,nativeSelection,completed,writer,publication,launchReceipt,outer,requiredEffects=[]}=input;
 if(!legacy||legacy.head!==legacy.configSource||!HEX40.test(legacy.head??'')||
    legacy.approvedDescendant!==true||legacy.worktreeClean!==true||
    legacy.legacyContractVerified!==true)return blocked('LEGACY_BASELINE_NOT_VERIFIED');
 if(!nativeSelection||!HEX40.test(nativeSelection.source??'')||
    !UUID.test(nativeSelection.requestId??'')||
    !HEX64.test(nativeSelection.manifestSha256??'')||
    nativeSelection.activationId!==nativeSelection.requestId)return blocked('NATIVE_SELECTION_INVALID');
 const exec=completed?.coreReleaseExecution;
 const rel=exec?.coreRelease;
 if(exec?.schema!==NATIVE_EXECUTION_SCHEMA||!NATIVE_COMPLETE.has(completed?.status)||!['COMPLETE','PARTIAL'].includes(completed?.collectionStatus)||
    completed?.publicationExit!==0||completed?.coreCheckoutSourceSha!==nativeSelection.source||
    exec?.nativeOriginVerified!==true||!Number.isSafeInteger(exec?.pid)||exec.pid<=0||
    !UUID.test(exec?.runId??'')||rel?.source!==nativeSelection.source||
    rel?.requestId!==nativeSelection.requestId||rel?.manifestSha256!==nativeSelection.manifestSha256||
    rel?.activationId!==nativeSelection.activationId)return blocked('NATIVE_COMPLETION_NOT_VERIFIED');
 const cycle=completed?.coreCycleId, lineage=completed?.coreResultLineage;
 if(!UUID.test(cycle??'')||lineage?.status!=='VERIFIED'||lineage?.coreCycleId!==cycle||
    lineage?.writer?.source!==nativeSelection.source||lineage?.writer?.status!=='VERIFIED'||
    lineage?.writer?.mode!=='PUBLISH')return blocked('NATIVE_LINEAGE_MISMATCH');
 if(writer?.status!=='VERIFIED'||writer?.mode!=='PUBLISH'||
    writer?.source!==nativeSelection.source||writer?.coreCycleId!==cycle)return blocked('NATIVE_WRITER_MISMATCH');
 if(publication?.status!=='VERIFIED'||publication?.source!==nativeSelection.source||
    publication?.coreCycleId!==cycle)return blocked('NATIVE_PUBLICATION_MISMATCH');
 if(launchReceipt?.status!=='CHILD_EXIT_OBSERVED'||launchReceipt?.exitCode!==0||
    launchReceipt?.source!==nativeSelection.source||launchReceipt?.runId!==exec.runId)return blocked('NATIVE_LAUNCH_RECEIPT_MISMATCH');
 if(outer?.sameInvocationVerified!==true||outer?.activeCoreCycle===true||
    !Number.isSafeInteger(outer?.producerCreatedAtMs)||!Number.isSafeInteger(outer?.consumerCreatedAtMs)||
    outer.consumerCreatedAtMs<outer.producerCreatedAtMs)return blocked('OUTER_INVOCATION_NOT_VERIFIED');
 if(!Array.isArray(requiredEffects)||requiredEffects.length===0||
    requiredEffects.some(e=>e?.status!=='VERIFIED'||e?.required!==true))return blocked('REQUIRED_NATIVE_EFFECT_NOT_VERIFIED');
 return Object.freeze({
  mode:'NATIVE_VERIFIED',action:'RETIRE_DUPLICATE_ARCHIVE',
  reason:'SAME_VERIFIED_NATIVE_CYCLE',executionAuthorized:false,
  source:nativeSelection.source,requestId:nativeSelection.requestId,
  manifestSha256:nativeSelection.manifestSha256,runId:exec.runId,
  coreCycleId:cycle,collectionStatus:completed.collectionStatus,
  receiptStatus:'RETIRED_NATIVE_DUPLICATE'
 });
}
function legacyDecision(input){
 const {legacy,completed,writer,launchReceipt,outer,normalized}=input;
 if(!legacy||legacy.legacyContractVerified!==true||legacy.enabled!==true||legacy.collectionTarget!=='pc'||
    !HEX40.test(legacy.head??'')||legacy.head!==legacy.configSource||
    legacy.approvedDescendant!==true||legacy.worktreeClean!==true||
    legacy.approvedManifestSetVerified!==true||legacy.configSha256!==normalized?.configSha256)return blocked('LEGACY_RESTORE_NOT_VERIFIED');
 if(!LEGACY_COMPLETE.has(completed?.status)||completed?.lane!=='core'||completed?.publicationExit!==0||
    completed?.coreCheckoutSourceSha!==legacy.head||!UUID.test(completed?.coreCycleId??''))return blocked('LEGACY_CORE_COMPLETION_NOT_VERIFIED');
 const cycle=completed.coreCycleId;
 if(!['VERIFIED','VERIFIED_WITH_GAPS'].includes(writer?.status)||writer?.source!==legacy.head||writer?.coreCycleId!==cycle||
    writer?.mode!=='PUBLISH')return blocked('LEGACY_WRITER_OWNERSHIP_NOT_VERIFIED');
 if(launchReceipt?.status!=='CHILD_EXIT_OBSERVED'||launchReceipt?.exitCode!==0||
    launchReceipt?.source!==legacy.head||launchReceipt?.runId!==normalized?.runId)return blocked('LEGACY_LAUNCH_RECEIPT_MISMATCH');
 if(outer?.sameInvocationVerified!==true||outer?.activeCoreCycle===true||
    !Number.isSafeInteger(outer?.producerCreatedAtMs)||!Number.isSafeInteger(outer?.consumerCreatedAtMs)||
    outer.consumerCreatedAtMs<outer.producerCreatedAtMs)return blocked('LEGACY_OUTER_INVOCATION_NOT_VERIFIED');
 return Object.freeze({
  mode:'LEGACY_PRESERVE',action:'RUN_LEGACY_ARCHIVE',
  reason:'VERIFIED_LEGACY_RESTORE_CYCLE',executionAuthorized:false,
  source:legacy.head,coreCycleId:cycle,receiptStatus:'LEGACY_ARCHIVE_CONTINUED'
 });
}

/**
 * Decide using a verified completion mode, never by selector presence alone.
 * A Native selection with a Legacy fallback is evaluated only from the actual
 * completed executionMode and its distinct Legacy completion proof.
 */
/**
 * Normalize the real Core receipt shape. A missing Native proof is not evidence
 * of Legacy: Legacy needs its own invocation receipt from the fixed launcher.
 */
export function normalizeHybridExecutionMode(input={}){
 const {completed,launchReceipt,legacy,legacyProof}=input;
 if(!completed||completed.lane!=='core'||!HEX40.test(completed.coreCheckoutSourceSha??'')||
    !UUID.test(completed.coreCycleId??'')||!NATIVE_COMPLETE.has(completed.status))
  return Object.freeze({mode:'UNKNOWN',reason:'CORE_COMPLETION_NOT_VERIFIED'});
 const native=completed.coreReleaseExecution;
 if(native!==undefined&&native!==null){
  const release=native?.coreRelease;
  const valid=native.schema===NATIVE_EXECUTION_SCHEMA&&native.nativeOriginVerified===true&&
   Number.isSafeInteger(native.pid)&&native.pid>0&&Number.isSafeInteger(native.createdAtMs)&&
   native.createdAtMs>0&&UUID.test(native.runId??'')&&
   release?.source===completed.coreCheckoutSourceSha&&
   HEX40.test(release.source??'')&&UUID.test(release.requestId??'')&&
   HEX64.test(release.manifestSha256??'')&&release.activationId===release.requestId&&
   launchReceipt?.status==='CHILD_EXIT_OBSERVED'&&launchReceipt.exitCode===0&&
   launchReceipt.source===release.source&&launchReceipt.runId===native.runId;
  return Object.freeze(valid
   ?{mode:'NATIVE',source:release.source,requestId:release.requestId,
     manifestSha256:release.manifestSha256,runId:native.runId,coreCycleId:completed.coreCycleId}
   :{mode:'UNKNOWN',reason:'NATIVE_EXECUTION_RECEIPT_MISMATCH'});
 }
 // A producer-authored receipt is never sufficient by itself. Require the
 // independent fixed-path reader result, bound to this exact parsed receipt.
 const legacyReceipt=legacyProof?.receipt;
 const proofHashes=legacyProof?.coreProofFileSha256;
 const proofValid=legacyProof?.status==='VERIFIED'&&
  legacyProof?.code==='LEGACY_CORE_INVOCATION_PROOF_VERIFIED'&&
  legacyProof?.independentProofVerified===true&&
  legacyProof?.evidenceKind==='INDEPENDENT_CHECKOUT_FILE_READ'&&
  legacyReceipt?.schema===LEGACY_EXECUTION_SCHEMA&&
  HEX64.test(legacyProof.receiptSha256??'')&&
  legacyProof.receiptObjectSha256===receiptObjectHash(legacyReceipt)&&
  legacyProof.sourceSha===legacyReceipt.source&&
  legacyProof.coreCycleId===legacyReceipt.coreCycleId&&
  legacyProof.completionSha256===legacyReceipt.completionFileSha256&&
  legacyProof.configSha256===legacyReceipt.configSha256&&
  legacyProof.coreEntrypointSha256===legacyReceipt.coreEntrypointSha256&&
  CORE_HASH(legacyProof.completionSha256)&&CORE_HASH(legacyProof.configSha256)&&
  CORE_HASH(legacyProof.coreEntrypointSha256)&&
  ['core-cycle-id.mjs','core-origin-runtime.mjs','core-origin-wmi.mjs'].every(name=>
   CORE_HASH(proofHashes?.[name])&&proofHashes[name]===legacyReceipt.coreProofFileSha256?.[name]);
 if(!proofValid)return Object.freeze({mode:'UNKNOWN',reason:'LEGACY_INDEPENDENT_PROOF_MISSING_OR_INVALID'});
 const started=Date.parse(legacyReceipt?.coreCycleStartedAt??'');
 const finished=Date.parse(legacyReceipt?.completedAt??'');
 const validLegacy=legacyReceipt?.schema===LEGACY_EXECUTION_SCHEMA&&
  legacyReceipt.status==='CHILD_EXIT_OBSERVED'&&legacyReceipt.exitCode===0&&
  legacyReceipt.taskOriginVerified===true&&legacyReceipt.worktreeClean===true&&
  legacyReceipt.source===completed.coreCheckoutSourceSha&&
  CORE_HASH(legacyReceipt.configSha256)&&legacy?.configSha256===legacyReceipt.configSha256&&
  legacy?.configSource===legacyReceipt.source&&legacy?.enabled===true&&legacy?.collectionTarget==='pc'&&HEX40.test(legacyReceipt.source??'')&&
  UUID.test(legacyReceipt.runId??'')&&legacyReceipt.coreCycleId===completed.coreCycleId&&
  legacyReceipt.coreStatus===completed.status&&legacyReceipt.publicationExit===completed.publicationExit&&
  legacyReceipt.parentPid===completed.coreParentPid&&legacyReceipt.childPid===completed.coreProcessPid&&
  legacyReceipt.childParentPid===completed.coreParentPid&&
  legacyReceipt.childCreatedAtMs===completed.coreNodeCreatedAtMs&&
  legacyReceipt.coreCycleStartedAt===completed.coreCycleStartedAt&&legacyReceipt.completedAt===completed.at&&
  CORE_HASH(legacyReceipt.completionFileSha256)&&CORE_HASH(legacyReceipt.parentCommandLineSha256)&&
  HEX64.test(legacyReceipt.coreEntrypointSha256??'')&&
  Number.isFinite(started)&&Number.isFinite(finished)&&finished>=started&&
  launchReceipt?.status==='CHILD_EXIT_OBSERVED'&&launchReceipt.exitCode===0&&
  launchReceipt.source===legacyReceipt.source&&launchReceipt.runId===legacyReceipt.runId;
 return Object.freeze(validLegacy
  ?{mode:'LEGACY',source:legacyReceipt.source,configSha256:legacyReceipt.configSha256,
    runId:legacyReceipt.runId,coreCycleId:completed.coreCycleId}
  :{mode:'UNKNOWN',reason:'LEGACY_EXECUTION_RECEIPT_MISSING_OR_INVALID'});
}

export function decideHybridArchive(input={}){
 const normalized=normalizeHybridExecutionMode(input);
 if(normalized.mode==='NATIVE')return nativeDecision(input);
 if(normalized.mode==='LEGACY')return legacyDecision({...input,normalized});
 return blocked(normalized.reason??'EXECUTION_MODE_NOT_PROVEN');
}

/**
 * A slot is reusable only after a terminal state is durable and all recorded
 * process identities are proven absent from a successful process snapshot.
 * A missing/failed snapshot is never interpreted as process absence.
 */
export function isHybridSlotReclaimable(slot,processSnapshot,{nowMs,maxSnapshotAgeMs=5000}={}){
 if(!slot||!['CONSUMED','ABANDONED'].includes(slot.state))return false;
 if(!processSnapshot||processSnapshot.status!=='VERIFIED'||processSnapshot.complete!==true||
    !Array.isArray(processSnapshot.processes)||!Number.isSafeInteger(processSnapshot.observedAtMs)||
    !Number.isSafeInteger(nowMs)||!Number.isSafeInteger(maxSnapshotAgeMs)||maxSnapshotAgeMs<0||
    processSnapshot.observedAtMs>nowMs||
    nowMs-processSnapshot.observedAtMs>maxSnapshotAgeMs)return false;
 // A VERIFIED/complete snapshot is unusable if even one row is malformed.
 // Do not let null rows throw or let partial process identity data prove absence.
 const seenPids=new Set();
 for(const process of processSnapshot.processes){
  if(!process||typeof process!=='object'||Array.isArray(process)||
     !Number.isSafeInteger(process.pid)||process.pid<=0||
     !Number.isSafeInteger(process.createdAtMs)||process.createdAtMs<=0||
     seenPids.has(process.pid))return false;
  seenPids.add(process.pid);
 }
 const identities=[slot.producer,slot.consumer].filter(Boolean);
 if(!slot.producer||typeof slot.producer!=='object'||Array.isArray(slot.producer)||
    slot.state==='CONSUMED'&&!slot.consumer||
    slot.state==='ABANDONED'&&slot.consumer!==undefined&&slot.consumer!==null&&
      (typeof slot.consumer!=='object'||Array.isArray(slot.consumer)))return false;
 for(const id of identities){
  if(!id||typeof id!=='object'||Array.isArray(id)||
     !Number.isSafeInteger(id.pid)||id.pid<=0||
     !Number.isSafeInteger(id.createdAtMs)||id.createdAtMs<=0)return false;
  if(seenPids.has(id.pid)&&processSnapshot.processes.some(p=>p.pid===id.pid&&p.createdAtMs===id.createdAtMs))return false;
 }
 return true;
}

export function planHybridSlotReservation(slots,{capacity=256,processSnapshot,nowMs,maxSnapshotAgeMs=5000}={}){
 if(!Array.isArray(slots)||!Number.isSafeInteger(capacity)||capacity<1)return {status:'BLOCKED',reason:'INVALID_SLOT_INVENTORY'};
 const normalized=slots.slice(0,capacity);
 if(slots.length>capacity)return {status:'BLOCKED',reason:'CAPACITY_INVENTORY_OVERFLOW'};
 const reusable=normalized.findIndex(slot=>slot===null||slot===undefined||
  isHybridSlotReclaimable(slot,processSnapshot,{nowMs,maxSnapshotAgeMs}));
 if(reusable>=0)return {status:'SLOT_AVAILABLE',slotIndex:reusable,requiresReclaim:normalized[reusable]!=null,atomicCreateRequired:true};
 if(normalized.length<capacity)return {status:'SLOT_AVAILABLE',slotIndex:normalized.length,requiresReclaim:false,atomicCreateRequired:true};
 return {status:'BLOCKED',reason:'CAPACITY_FULL_OR_EVIDENCE_ACTIVE'};
}
