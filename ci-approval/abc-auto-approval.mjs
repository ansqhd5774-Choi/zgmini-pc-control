const yes=(v)=>v===true;
export function classifyAutomaticApproval(x={}){
 const deny=(reason)=>({decision:'DENY',reason,executionCount:0});
 if(x.class==='A'){
  return ['allowlisted','registeredHost','authenticated','policyMatch','readOnly','fixedScope'].every(k=>yes(x[k]))&&!yes(x.callerControlledTarget)?{decision:'AUTO_APPROVE',reason:'EXISTING_A_READ_ONLY_ALLOWLIST',executionCount:1}:deny('A_SCOPE_OR_EVIDENCE_MISMATCH');
 }
 if(x.class==='B'){
  return ['existingOwnerApprovedManifest','exactRequest','exactEffect','exactTarget','sourceHashMatch','policyMatch','lockLeasePass','backupPass','oneShot','receiptDurable'].every(k=>yes(x[k]))?{decision:'AUTO_APPROVE',reason:'EXISTING_B_APPROVED_ONE_SHOT',executionCount:1}:deny('B_APPROVAL_OR_MANIFEST_MISMATCH');
 }
 if(x.class==='C'){
  return ['cAutoAllowlisted','ownerPreauthorizedExactRunbook','runbookHashMatch','nonAdmin','fixedTarget','oneShot','casPass','backupPass','receiptDurable','readbackPass','noSecurityPolicyChange'].every(k=>yes(x[k]))?{decision:'AUTO_APPROVE',reason:'PREAUTHORIZED_C_AUTO_RUNBOOK',executionCount:1}:deny('C_NOT_IN_PREAUTHORIZED_AUTO_ALLOWLIST');
 }
 return deny('UNKNOWN_OPERATION_CLASS');
}

// Advisory phase diagnosis only: does not replace the existing admission gate.
export function diagnoseCAutoApprovalPhases(x={}){
 const preconditions=['cAutoAllowlisted','ownerPreauthorizedExactRunbook','runbookHashMatch','nonAdmin','fixedTarget','oneShot','casPass','backupPass','receiptDurable','noSecurityPolicyChange'];
 const missing=preconditions.filter(k=>x[k]!==true);
 return {preflight:missing.length?'BLOCKED':'READY_FOR_EXISTING_ADMISSION',missing,postExecution:x.readbackPass===true?'VERIFIED':x.readbackPass===false?'FAILED':'NOT_OBSERVED',executionAuthorized:false};
}
