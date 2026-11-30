import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyAutomaticApproval,diagnoseCAutoApprovalPhases} from '../ci-approval/abc-auto-approval.mjs';
test('A is automatic only for fixed read-only allowlisted operations',()=>{
 const base={class:'A',allowlisted:true,registeredHost:true,authenticated:true,policyMatch:true,readOnly:true,fixedScope:true,callerControlledTarget:false};
 assert.equal(classifyAutomaticApproval(base).decision,'AUTO_APPROVE');
 assert.equal(classifyAutomaticApproval({...base,readOnly:false}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({...base,callerControlledTarget:true}).decision,'DENY');
});
test('B auto-approves only an already Owner-approved exact one-shot effect',()=>{
 const base={class:'B',existingOwnerApprovedManifest:true,exactRequest:true,exactEffect:true,
  exactTarget:true,sourceHashMatch:true,policyMatch:true,lockLeasePass:true,
  backupPass:true,oneShot:true,receiptDurable:true};
 assert.deepEqual(classifyAutomaticApproval(base),{
  decision:'AUTO_APPROVE',reason:'EXISTING_B_APPROVED_ONE_SHOT',executionCount:1
 });
 // Every admission fact is independently required. A missing, stale or widened
 // fact must deny before the existing one-shot receiver path can run.
 for(const key of ['existingOwnerApprovedManifest','exactRequest','exactEffect','exactTarget',
  'sourceHashMatch','policyMatch','lockLeasePass','backupPass','oneShot','receiptDurable']){
  const result=classifyAutomaticApproval({...base,[key]:false});
  assert.deepEqual(result,{decision:'DENY',reason:'B_APPROVAL_OR_MANIFEST_MISMATCH',executionCount:0},key);
 }
 // An unapproved draft is never made executable by a matching CI run or target hash.
 assert.equal(classifyAutomaticApproval({...base,existingOwnerApprovedManifest:false,sourceHashMatch:true}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({...base,oneShot:false,receiptDurable:true}).executionCount,0);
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
