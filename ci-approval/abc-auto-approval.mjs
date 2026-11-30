const yes=(v)=>v===true;
const C_PREFLIGHT=Object.freeze(['cAutoAllowlisted','ownerPreauthorizedExactRunbook','runbookHashMatch','nonAdmin','fixedTarget','oneShot','casPass','backupPass','receiptDurable','noSecurityPolicyChange']);
const B_PREFLIGHT=Object.freeze(['boundedPolicyMatch','exactRequest','exactEffect','exactTarget','sourceHashMatch','policyMatch','lockLeasePass','backupPlanMatch']);
const missingCPreflight=x=>C_PREFLIGHT.filter(k=>!yes(x[k]));
export function classifyAutomaticApproval(x={}){
 const deny=(reason)=>({decision:'DENY',reason,executionCount:0});
 if(x.class==='A'){
  return ['allowlisted','registeredHost','authenticated','policyMatch','readOnly','fixedScope'].every(k=>yes(x[k]))&&!yes(x.callerControlledTarget)?{decision:'AUTO_APPROVE',reason:'EXISTING_A_READ_ONLY_ALLOWLIST',executionCount:1}:deny('A_SCOPE_OR_EVIDENCE_MISMATCH');
 }
 if(x.class==='B'){
  return [...B_PREFLIGHT,'oneShot','receiptDurable'].every(k=>yes(x[k]))?{decision:'AUTO_APPROVE',reason:'BOUNDED_B_POLICY_ONE_SHOT',executionCount:1}:deny('B_SCOPE_OR_EVIDENCE_MISMATCH');
 }
 if(x.class==='C'){
  // Admission is decided only from preflight evidence. Post-execution readback
  // is reported separately and must never be a prerequisite for dispatch.
  return missingCPreflight(x).length===0?{decision:'AUTO_APPROVE',reason:'PREAUTHORIZED_C_AUTO_RUNBOOK',executionCount:1}:deny('C_NOT_IN_PREAUTHORIZED_AUTO_ALLOWLIST');
 }
 return deny('UNKNOWN_OPERATION_CLASS');
}


// B's static admission phase runs before the durable one-shot claim. It proves
// the exact manifest/request/target/policy/CAS/backup-plan contract; it does
// not authorize execution. The final classifier runs only after the claim is
// durably written and read back by the same process.
export function diagnoseBAutoApprovalPhases(x={}){
 const missing=B_PREFLIGHT.filter(k=>!yes(x[k]));
 return {preflight:missing.length?'BLOCKED':'READY_FOR_ONE_SHOT_CLAIM',
  missing,executionAuthorized:false};
}

// Readback is a post-execution result, not a preflight/admission condition.
// This diagnostic is advisory and never grants execution authority.
export function diagnoseCAutoApprovalPhases(x={}){
 const missing=missingCPreflight(x);
 return {preflight:missing.length?'BLOCKED':'READY_FOR_EXISTING_ADMISSION',missing,postExecution:x.readbackPass===true?'VERIFIED':x.readbackPass===false?'FAILED':'NOT_OBSERVED',executionAuthorized:false};
}
