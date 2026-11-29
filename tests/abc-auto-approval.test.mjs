import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyAutomaticApproval} from '../ci-approval/abc-auto-approval.mjs';
test('A is automatic only for fixed read-only allowlisted operations',()=>{
 const base={class:'A',allowlisted:true,registeredHost:true,authenticated:true,policyMatch:true,readOnly:true,fixedScope:true,callerControlledTarget:false};
 assert.equal(classifyAutomaticApproval(base).decision,'AUTO_APPROVE');
 assert.equal(classifyAutomaticApproval({...base,readOnly:false}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({...base,callerControlledTarget:true}).decision,'DENY');
});
test('B is automatic only for exact existing approved one-shot manifest',()=>{
 const base={class:'B',existingOwnerApprovedManifest:true,exactRequest:true,exactEffect:true,exactTarget:true,sourceHashMatch:true,policyMatch:true,lockLeasePass:true,backupPass:true,oneShot:true,receiptDurable:true};
 assert.equal(classifyAutomaticApproval(base).decision,'AUTO_APPROVE');
 assert.equal(classifyAutomaticApproval({...base,exactTarget:false}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({...base,oneShot:false}).decision,'DENY');
});
test('C auto approval requires exact preapproved allowlisted non-admin bounded runbook',()=>{
 const base={class:'C',cAutoAllowlisted:true,ownerPreauthorizedExactRunbook:true,runbookHashMatch:true,nonAdmin:true,fixedTarget:true,oneShot:true,casPass:true,backupPass:true,receiptDurable:true,readbackPass:true,noSecurityPolicyChange:true};
 assert.equal(classifyAutomaticApproval(base).decision,'AUTO_APPROVE');
 for(const k of ['cAutoAllowlisted','ownerPreauthorizedExactRunbook','runbookHashMatch','nonAdmin','fixedTarget','oneShot','casPass','backupPass','receiptDurable','readbackPass','noSecurityPolicyChange'])assert.equal(classifyAutomaticApproval({...base,[k]:false}).decision,'DENY',k);
});
test('unknown class or missing evidence never auto approves',()=>{
 assert.equal(classifyAutomaticApproval({class:'C'}).decision,'DENY');
 assert.equal(classifyAutomaticApproval({class:'X'}).decision,'DENY');
});
