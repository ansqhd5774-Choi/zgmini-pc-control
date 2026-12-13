// Pure validation of an independently read Legacy Core invocation receipt.
// This module does not access the filesystem, start Tasks, call providers, or write.
const SHA=/^[a-f0-9]{64}$/;
const SHA40=/^[a-f0-9]{40}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const PROOF_NAMES=Object.freeze([
 'core-cycle-id.mjs','core-origin-runtime.mjs','core-origin-wmi.mjs',
]);
const fail=code=>Object.freeze({status:'UNVERIFIED',code,
 operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false});

const exactProofMap=(recorded,verified)=>!!recorded&&!!verified&&
 Object.keys(recorded).sort().join('|')===PROOF_NAMES.slice().sort().join('|')&&
 Object.keys(verified).sort().join('|')===PROOF_NAMES.slice().sort().join('|')&&
 PROOF_NAMES.every(name=>SHA.test(recorded[name]??'')&&
  SHA.test(verified[name]??'')&&recorded[name]===verified[name]);

/**
 * Input values must come from the fixed bounded reader and the existing
 * independently verified Core source-lineage reader. A receipt's self-reported
 * hashes alone are never sufficient to produce PASS.
 */
export function classifyLegacyCoreInvocationReadback({
 launch,cycle,configBytes,lineage,completionBytes,receiptBytes
}={}){
 const receipt=launch?.legacyInvocation;
 if(!lineage||lineage.status!=='PASS'||
    lineage.collectionWriterSameCycleVerified!==true||
    !SHA40.test(lineage.sourceSha??'')||!UUID.test(lineage.coreCycleId??''))
  return fail('LEGACY_CORE_SOURCE_LINEAGE_UNVERIFIED');
 if(!launch||launch.status!=='CHILD_EXIT_OBSERVED'||launch.exitCode!==0||
    launch.legacyInvocationStatus!=='VERIFIED'||!receipt||
    receipt.schema!=='ZGMINI_LEGACY_CORE_INVOCATION_V1'||
    receipt.status!=='CHILD_EXIT_OBSERVED'||receipt.exitCode!==0||
    receipt.taskOriginVerified!==true||receipt.worktreeClean!==true)
  return fail('LEGACY_CORE_INVOCATION_RECEIPT_UNVERIFIED');

 let config;
 try{
  config=JSON.parse(configBytes.toString('utf8'));
 }catch{return fail('LEGACY_CORE_CONFIG_INVALID');}
 if(!config||typeof config!=='object'||Array.isArray(config)||
    config.enabled!==true||config.collectionTarget!=='pc'||config.coreRelease||
    config.source!==lineage.sourceSha||
    !Buffer.isBuffer(configBytes)||configBytes.length<2||configBytes.length>65536)
  return fail('LEGACY_CORE_CONFIG_OR_SOURCE_MISMATCH');
 const configHash=globalThis.__zgminiLegacyReceiptDigest
  ?globalThis.__zgminiLegacyReceiptDigest(configBytes):null;
 if(configHash!==null&&configHash!==receipt.configSha256)
  return fail('LEGACY_CORE_CONFIG_OR_SOURCE_MISMATCH');

 if(!SHA.test(receipt.configSha256??'')||
    !SHA40.test(receipt.source??'')||receipt.source!==lineage.sourceSha||
    launch.source!==receipt.source||!UUID.test(receipt.runId??'')||
    launch.runId!==receipt.runId)
  return fail('LEGACY_CORE_CONFIG_OR_SOURCE_MISMATCH');

 if(receipt.coreCycleId!==lineage.coreCycleId||
    receipt.coreCycleId!==cycle?.coreCycleId||
    receipt.coreStatus!==cycle?.status||
    receipt.publicationExit!==cycle?.publicationExit||
    receipt.collectionExit!==cycle?.collectionExit||
    receipt.coreCycleStartedAt!==cycle?.coreCycleStartedAt||
    receipt.completedAt!==cycle?.at||
    receipt.parentPid!==cycle?.coreParentPid||
    receipt.childPid!==cycle?.coreProcessPid||
    receipt.childParentPid!==cycle?.coreParentPid||
    receipt.childCreatedAtMs!==cycle?.coreNodeCreatedAtMs||
    cycle?.lane!=='core'||
    cycle?.coreCheckoutSourceSha!==lineage.sourceSha||
    cycle?.coreOriginEvidence!=='TASK_ENGINE_WMI_CAPTURED_AT_START'||
    cycle?.coreOriginCode!=='CORE_TASK_ENGINE_CAPTURED_AT_START')
  return fail('LEGACY_CORE_CYCLE_OR_PROCESS_MISMATCH');

 const started=Date.parse(receipt.coreCycleStartedAt??'');
 const finished=Date.parse(receipt.completedAt??'');
 if(!Number.isFinite(started)||!Number.isFinite(finished)||finished<started||
    !Number.isSafeInteger(receipt.parentPid)||receipt.parentPid<1||
    !Number.isSafeInteger(receipt.parentCreatedAtMs)||receipt.parentCreatedAtMs<1||
    !Number.isSafeInteger(receipt.childPid)||receipt.childPid<1||
    !Number.isSafeInteger(receipt.childCreatedAtMs)||receipt.childCreatedAtMs<1||
    !Number.isSafeInteger(receipt.childParentPid)||receipt.childParentPid<1)
  return fail('LEGACY_CORE_TIME_OR_PROCESS_INVALID');

 if(!Buffer.isBuffer(completionBytes)||completionBytes.length<2||
    completionBytes.length>2_000_000||!SHA.test(receipt.completionFileSha256??'')||
    globalThis.__zgminiLegacyReceiptDigest?.(completionBytes)!==receipt.completionFileSha256)
  return fail('LEGACY_CORE_COMPLETION_FILE_MISMATCH');
 if(!Buffer.isBuffer(receiptBytes)||receiptBytes.length<2||
    receiptBytes.length>2_000_000||!SHA.test(receipt.parentCommandLineSha256??''))
  return fail('LEGACY_CORE_RECEIPT_BYTES_INVALID');

 if(!SHA.test(receipt.coreEntrypointSha256??'')||
    receipt.coreEntrypointSha256!==cycle?.coreEntrypointSha256||
    !exactProofMap(receipt.coreProofFileSha256,cycle?.coreProofFileSha256))
  return fail('LEGACY_CORE_PRODUCER_PROOF_MISMATCH');

 if(!Number.isFinite(Date.parse(cycle?.coreCycleStartedAt??''))||
    !Number.isFinite(Date.parse(cycle?.at??''))||
    !Number.isSafeInteger(cycle?.coreProcessPid)||cycle.coreProcessPid<1||
    !Number.isSafeInteger(cycle?.coreParentPid)||cycle.coreParentPid<1||
    !Number.isSafeInteger(cycle?.coreNodeCreatedAtMs)||cycle.coreNodeCreatedAtMs<1||
    !SHA.test(cycle?.coreEntrypointSha256??'')||
    PROOF_NAMES.some(name=>!SHA.test(cycle?.coreProofFileSha256?.[name]??'')))
  return fail('LEGACY_CORE_COMPLETED_CORE_INVALID');

 return Object.freeze({
  status:'PASS',code:'LEGACY_CORE_INVOCATION_SOURCE_PROOF_VERIFIED',
  sourceSha:lineage.sourceSha,coreCycleId:lineage.coreCycleId,
  configSha256:receipt.configSha256,
  completionFileSha256:receipt.completionFileSha256,
  entrypointSha256:receipt.coreEntrypointSha256,
  proofFileSha256:Object.freeze({...receipt.coreProofFileSha256}),
  parentCommandLineSha256:receipt.parentCommandLineSha256,
  receiptSha256:globalThis.__zgminiLegacyReceiptDigest?.(receiptBytes)??null,
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false
 });
}
