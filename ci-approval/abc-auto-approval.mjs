import {classifyAutomaticApproval as classifyA} from './a-auto-approval.mjs';
import {classifyMaintenanceBAutomaticApproval,diagnoseMaintenanceBAutoApprovalPhases} from '../tools/maintenance-contract.mjs';
const yes=(v)=>v===true;
const C_PREFLIGHT=Object.freeze(['cAutoAllowlisted','ownerPreauthorizedExactRunbook','runbookHashMatch','nonAdmin','fixedTarget','oneShot','casPass','backupPass','receiptDurable','noSecurityPolicyChange']);
const missingCPreflight=x=>C_PREFLIGHT.filter(k=>!yes(x[k]));
export function classifyAutomaticApproval(x={}){
 const deny=(reason)=>({decision:'DENY',reason,executionCount:0});
 if(x.class==='A')return classifyA(x);
 if(x.class==='B'){
  if(x.boundedPolicyMatch===true)return classifyMaintenanceBAutomaticApproval(x);
  // Approval is a policy decision, not an operational readiness checklist.
  // An exact already-approved manifest OR an exact installed preauthorization
  // is sufficient; runtime lock/backup/receipt checks are evaluated separately.
  const authorization=yes(x.existingOwnerApprovedManifest)||yes(x.preauthorizedEffectPolicy);
  const exact=['exactRequest','exactEffect','exactTarget','sourceHashMatch','policyMatch','oneShot'].every(k=>yes(x[k]));
  if(authorization&&exact)return {decision:'AUTO_APPROVE',
   reason:yes(x.preauthorizedEffectPolicy)&&!yes(x.existingOwnerApprovedManifest)
    ?'INSTALLED_B_EFFECT_POLICY_ONE_SHOT':'EXISTING_B_APPROVED_ONE_SHOT',executionCount:1};
  return deny('B_APPROVAL_OR_SCOPE_MISMATCH');
 }
 if(x.class==='C'){
  // Admission is decided only from preflight evidence. Post-execution readback
  // is reported separately and must never be a prerequisite for dispatch.
  return missingCPreflight(x).length===0?{decision:'AUTO_APPROVE',reason:'PREAUTHORIZED_C_AUTO_RUNBOOK',executionCount:1}:deny('C_NOT_IN_PREAUTHORIZED_AUTO_ALLOWLIST');
 }
 return deny('UNKNOWN_OPERATION_CLASS');
}

// Readback is a post-execution result, not a preflight/admission condition.
// This diagnostic is advisory and never grants execution authority.
export function diagnoseCAutoApprovalPhases(x={}){
 const missing=missingCPreflight(x);
 return {preflight:missing.length?'BLOCKED':'READY_FOR_EXISTING_ADMISSION',missing,postExecution:x.readbackPass===true?'VERIFIED':x.readbackPass===false?'FAILED':'NOT_OBSERVED',executionAuthorized:false};
}
// Operational readiness is deliberately separate from approval. These facts
// are checked by the real receiver/installer immediately before any effect.
const B_READINESS=Object.freeze(['lockLeasePass','backupPass','receiptDurable']);
export function diagnoseBAutomaticExecutionReadiness(x={}){
 const missing=B_READINESS.filter(k=>!yes(x[k]));
 return Object.freeze({state:missing.length?'WAIT_FOR_EXECUTION_PREFLIGHT':'READY_FOR_ONE_SHOT',
  missing,executionAuthorized:false});
}

export const diagnoseBAutoApprovalPhases=diagnoseMaintenanceBAutoApprovalPhases;
