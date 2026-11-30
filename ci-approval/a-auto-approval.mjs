// Independently pinned A-only advisory. B/C changes cannot change these bytes.
export function classifyAutomaticApproval(x={}){
 const deny=reason=>({decision:'DENY',reason,executionCount:0});
 if(x.class!=='A')return deny('UNKNOWN_OPERATION_CLASS');
 return ['allowlisted','registeredHost','authenticated','policyMatch','readOnly','fixedScope'].every(k=>x[k]===true)&&x.callerControlledTarget!==true?{decision:'AUTO_APPROVE',reason:'EXISTING_A_READ_ONLY_ALLOWLIST',executionCount:1}:deny('A_SCOPE_OR_EVIDENCE_MISMATCH');
}
