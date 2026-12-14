// Safe result projection for the existing core-runtime-source-readonly A operation.
// The raw receipt and PID/command-line details remain local to the fixed reader.
import {readLegacyCoreInvocationProof} from './legacy-core-invocation-readonly.mjs';

const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const safeTime=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))
 ?new Date(Date.parse(value)).toISOString():null;
const unknown=(code,observedAt)=>Object.freeze({
 status:'STATE_UNKNOWN',
 code:/^LEGACY_RECEIPT_[A-Z0-9_]{1,80}$/.test(code??'')?code:'LEGACY_RECEIPT_OBSERVATION_UNAVAILABLE',
 proofVerified:false,
 observedAt,
 operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,
});

/** Project only bounded evidence needed to correlate the latest fixed Legacy run. */
export function projectLegacyCoreInvocationOperation(proof,{nowMs=Date.now()}={}){
 const observedAt=new Date(nowMs).toISOString();
 if(proof?.status!=='VERIFIED'||proof?.code!=='LEGACY_CORE_INVOCATION_PROOF_VERIFIED'||
  proof?.independentProofVerified!==true||
  proof?.evidenceKind!=='INDEPENDENT_CHECKOUT_FILE_READ'||
  !SHA64.test(proof?.receiptObjectSha256??''))
  return unknown(proof?.code,observedAt);
 const source=proof.sourceSha;
 const coreCycleId=proof.coreCycleId;
 const receiptRecordedAt=safeTime(proof.receiptRecordedAt);
 const receiptSha256=proof.receiptSha256;
 const completionSha256=proof.completionSha256;
 const configSha256=proof.configSha256;
 const coreEntrypointSha256=proof.coreEntrypointSha256;
 if(!SHA40.test(source??'')||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(coreCycleId??'')||
  !receiptRecordedAt||![receiptSha256,completionSha256,configSha256,coreEntrypointSha256].every(x=>SHA64.test(x??''))||
  !Number.isSafeInteger(proof.receiptAgeMs)||proof.receiptAgeMs<0||
  !proof.coreProofFileSha256||typeof proof.coreProofFileSha256!=='object'||Array.isArray(proof.coreProofFileSha256))return unknown('LEGACY_RECEIPT_PROJECTION_INPUT_INVALID',observedAt);
 const proofFileHashes=Object.entries(proof.coreProofFileSha256??{}).map(([name,sha256])=>({
  path:name,sha256
 }));
 if(proofFileHashes.length!==3||proofFileHashes.some(x=>
  !['core-cycle-id.mjs','core-origin-runtime.mjs','core-origin-wmi.mjs'].includes(x.path)||
  !SHA64.test(x.sha256??''))||
  new Set(proofFileHashes.map(x=>x.path)).size!==3)
  return unknown('LEGACY_RECEIPT_PROJECTION_PROOF_FILES_INVALID',observedAt);
 return Object.freeze({
  status:'PASS',
  code:'LEGACY_CORE_INVOCATION_RECEIPT_VERIFIED',
  proofVerified:true,
  source,
  coreCycleId,
  receiptSha256,
  receiptObjectSha256:proof.receiptObjectSha256,
  completionSha256,
  configSha256,
  coreEntrypointSha256,
  proofFileHashes:Object.freeze(proofFileHashes.map(Object.freeze)),
  receiptRecordedAt,
  receiptAgeMs:proof.receiptAgeMs,
  observedAt,
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,
 });
}

/**
 * Attach the fixed live receipt observation to an existing runtime observation.
 * Caller cannot supply file paths; the default reader uses only its fixed paths.
 */
export function attachLegacyCoreInvocationObservation(runtimeObservation,{
 receiptReader=readLegacyCoreInvocationProof,now=Date.now,
}={}){
 let proof;
 try{proof=receiptReader();}catch{proof={status:'UNVERIFIED',code:'LEGACY_RECEIPT_READER_THREW'};}
 const nowMs=now();
 return Object.freeze({
  ...runtimeObservation,
  legacyInvocationReceipt:projectLegacyCoreInvocationOperation(proof,{nowMs}),
 });
}
