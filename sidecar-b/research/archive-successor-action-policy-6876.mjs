// Compatibility projection over the reviewed #6876 Native/Legacy policy.
// The old synthetic receipt contract is intentionally removed. Inputs must use
// the exact normalized shapes consumed by hybrid-archive-policy-6876.mjs.
// This module has no IO or installation authority.
import {decideHybridArchive,normalizeHybridExecutionMode} from './hybrid-archive-policy-6876.mjs';
import {readLegacyCoreInvocationProof} from '../../controller/legacy-core-invocation-readonly.mjs';

export function projectArchiveSuccessorAction(input={}){
 const normalized=normalizeHybridExecutionMode(input);
 const decision=decideHybridArchive(input);
 if(decision.mode==='NATIVE_VERIFIED'){
  return Object.freeze({
   status:'NATIVE_VERIFIED',
   archiveAction:'RETIRE_DUPLICATE_ARCHIVE_ONLY',
   effectAuthorized:false,
   source:decision.source,
   requestId:decision.requestId,
   runId:decision.runId,
   coreCycleId:decision.coreCycleId,
   policyAction:decision.action
  });
 }
 if(decision.mode==='LEGACY_PRESERVE'){
  return Object.freeze({
   status:'LEGACY_PRESERVE',
   archiveAction:'PRESERVE_LEGACY_ARCHIVE',
   effectAuthorized:false,
   source:decision.source,
   runId:normalized.runId,
   coreCycleId:decision.coreCycleId,
   policyAction:decision.action
  });
 }
 return Object.freeze({
  status:'UNKNOWN_OR_FAILED',
  archiveAction:'BLOCK',
  effectAuthorized:false,
  reason:decision.reason??normalized.reason??'EXECUTION_MODE_NOT_PROVEN'
 });
}

/**
 * Actual read-only entry for the Hybrid/Legacy successor decision.
 * Native remains on its existing exact completion contract. Legacy never
 * accepts caller-supplied proof: it runs the fixed-path independent reader
 * and overwrites any shadow legacyProof supplied by the caller.
 */
export function projectArchiveSuccessorActionWithIndependentProof(input={},{
 proofReader=readLegacyCoreInvocationProof,
}={}){
 if(input?.completed?.coreReleaseExecution)
  return projectArchiveSuccessorAction(input);
 let proof;
 try{proof=proofReader();}catch{
  proof={status:'UNVERIFIED',code:'LEGACY_INDEPENDENT_PROOF_READER_FAILED'};
 }
 return projectArchiveSuccessorAction({...input,legacyProof:proof});
}
