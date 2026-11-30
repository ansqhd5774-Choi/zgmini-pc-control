import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyAutomaticApproval,diagnoseBAutoApprovalPhases,diagnoseBAutomaticExecutionReadiness,diagnoseCAutoApprovalPhases} from '../ci-approval/abc-auto-approval.mjs';
test('A is automatic only for fixed read-only allowlisted operations',()=>{
 const base={class:'A',allowlisted:true,registeredHost:true,authenticated:true,policyMatch:true,readOnly:true,fixedScope:true,callerControlledTarget:false};
 assert.equal(classifyAutomaticApproval(base).decision,'AUTO_APPROVE');
 assert.equal(classifyAutomaticApproval({...base,readOnly:false}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({...base,callerControlledTarget:true}).decision,'DENY');
});
test('B auto-approves an exact existing manifest without mixing in execution readiness',()=>{
 const base={class:'B',existingOwnerApprovedManifest:true,exactRequest:true,exactEffect:true,
  exactTarget:true,sourceHashMatch:true,policyMatch:true,oneShot:true};
 assert.deepEqual(classifyAutomaticApproval(base),{
  decision:'AUTO_APPROVE',reason:'EXISTING_B_APPROVED_ONE_SHOT',executionCount:1
 });
 for(const key of ['exactRequest','exactEffect','exactTarget','sourceHashMatch','policyMatch','oneShot']){
  assert.deepEqual(classifyAutomaticApproval({...base,[key]:false}),
   {decision:'DENY',reason:'B_APPROVAL_OR_SCOPE_MISMATCH',executionCount:0},key);
 }
 // A fixed, independently installed B effect grant replaces per-request Owner
 // approval. It does not accept an arbitrary manifest or broaden request scope.
 const preauthorized={...base,existingOwnerApprovedManifest:false,preauthorizedEffectPolicy:true};
 assert.deepEqual(classifyAutomaticApproval(preauthorized),{
  decision:'AUTO_APPROVE',reason:'INSTALLED_B_EFFECT_POLICY_ONE_SHOT',executionCount:1
 });
 assert.equal(classifyAutomaticApproval({...preauthorized,preauthorizedEffectPolicy:false}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({...preauthorized,exactTarget:false}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({...base,oneShot:false}).executionCount,0);
});
test('B execution readiness is independent and remains fail-closed before one-shot effect',()=>{
 const approved={class:'B',existingOwnerApprovedManifest:true,exactRequest:true,exactEffect:true,
  exactTarget:true,sourceHashMatch:true,policyMatch:true,oneShot:true};
 assert.equal(classifyAutomaticApproval(approved).decision,'AUTO_APPROVE');
 assert.deepEqual(diagnoseBAutomaticExecutionReadiness({}),{
  state:'WAIT_FOR_EXECUTION_PREFLIGHT',missing:['lockLeasePass','backupPass','receiptDurable'],
  executionAuthorized:false
 });
 assert.deepEqual(diagnoseBAutomaticExecutionReadiness({
  lockLeasePass:true,backupPass:true,receiptDurable:true
 }),{state:'READY_FOR_ONE_SHOT',missing:[],executionAuthorized:false});
});
test('C admission uses only exact preflight evidence; post-execution readback is independent',()=>{
 const base={class:'C',cAutoAllowlisted:true,ownerPreauthorizedExactRunbook:true,runbookHashMatch:true,nonAdmin:true,fixedTarget:true,oneShot:true,casPass:true,backupPass:true,receiptDurable:true,noSecurityPolicyChange:true};
 assert.equal(classifyAutomaticApproval(base).decision,'AUTO_APPROVE','missing readback must not block admission');
 assert.equal(classifyAutomaticApproval({...base,readbackPass:false}).decision,'AUTO_APPROVE','failed post-check must not retroactively alter preflight decision');
 for(const k of ['cAutoAllowlisted','ownerPreauthorizedExactRunbook','runbookHashMatch','nonAdmin','fixedTarget','oneShot','casPass','backupPass','receiptDurable','noSecurityPolicyChange'])assert.equal(classifyAutomaticApproval({...base,[k]:false}).decision,'DENY',k);
});
test('unknown class or missing preflight evidence never auto approves',()=>{
 assert.equal(classifyAutomaticApproval({class:'C'}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({class:'X'}).decision,'DENY');
});
test('C phase diagnosis reports post-execution readback separately and never grants authority',()=>{
 const x={cAutoAllowlisted:true,ownerPreauthorizedExactRunbook:true,runbookHashMatch:true,nonAdmin:true,fixedTarget:true,oneShot:true,casPass:true,backupPass:true,receiptDurable:true,noSecurityPolicyChange:true};
 assert.deepEqual(diagnoseCAutoApprovalPhases(x),{preflight:'READY_FOR_EXISTING_ADMISSION',missing:[],postExecution:'NOT_OBSERVED',executionAuthorized:false});
 assert.equal(diagnoseCAutoApprovalPhases({...x,readbackPass:false}).postExecution,'FAILED');
 assert.equal(diagnoseCAutoApprovalPhases({...x,readbackPass:true}).postExecution,'VERIFIED');
 assert.equal(diagnoseCAutoApprovalPhases({...x,casPass:false,readbackPass:true}).preflight,'BLOCKED');
 assert.equal(diagnoseCAutoApprovalPhases(x).executionAuthorized,false);
});

test('B is automatic inside a bounded manifest policy without a repeated Owner flag',()=>{
 const base={class:'B',boundedPolicyMatch:true,exactRequest:true,exactEffect:true,exactTarget:true,
  sourceHashMatch:true,policyMatch:true,lockLeasePass:true,backupPlanMatch:true,oneShot:true,receiptDurable:true};
 assert.equal(classifyAutomaticApproval(base).decision,'AUTO_APPROVE');
 assert.equal(classifyAutomaticApproval({...base,existingOwnerApprovedManifest:false}).decision,'AUTO_APPROVE',
  'the generic historical Owner flag is not a second approval gate');
 for(const key of ['boundedPolicyMatch','exactRequest','exactEffect','exactTarget','sourceHashMatch',
  'policyMatch','lockLeasePass','backupPlanMatch','oneShot','receiptDurable'])
  assert.equal(classifyAutomaticApproval({...base,[key]:false}).decision,'DENY',key);
});
test('B preflight is only eligible for a one-shot claim and never grants execution authority',()=>{
 const preflight={boundedPolicyMatch:true,exactRequest:true,exactEffect:true,exactTarget:true,
  sourceHashMatch:true,policyMatch:true,lockLeasePass:true,backupPlanMatch:true};
 assert.deepEqual(diagnoseBAutoApprovalPhases(preflight),{
  preflight:'READY_FOR_ONE_SHOT_CLAIM',missing:[],executionAuthorized:false});
 assert.equal(diagnoseBAutoApprovalPhases({...preflight,sourceHashMatch:false}).preflight,'BLOCKED');
 assert.equal(diagnoseBAutoApprovalPhases(preflight).executionAuthorized,false);
 assert.equal(classifyAutomaticApproval({class:'B',...preflight,oneShot:false,receiptDurable:false}).decision,'DENY');
});
