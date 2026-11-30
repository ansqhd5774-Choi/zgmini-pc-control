import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {classifyIndependentRequest,planIndependentRecovery} from '../tools/independent-cas-contract.mjs';
import {recordIndependentIncident} from '../tools/independent-cas-receipt-store.mjs';
const identity={ownerVerified:true,repositoryVerified:true};
const request={schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)};
const input={request,identity,issueNumber:1,observedManifestSha256:'a'.repeat(64)};
const receipt=status=>({schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',requestId:request.requestId,issueNumber:1,status,code:'OBSERVED',at:new Date().toISOString(),executionAuthorized:false});
test('bounded classifier covers only the four fixed A operations, never Writer B or arbitrary targets',()=>{
 for(const operation of ['operating-policy-cas-readonly','controller-b-policy-readonly','writer-install-preimage-readonly','writer-bundle-refresh-preimage-readonly'])assert.equal(classifyIndependentRequest({...request,operation},identity).class,'A');
 for(const q of [{...request,operation:'writer-install'},{...request,path:'C:/secret'},request])assert.equal(classifyIndependentRequest(q,q===request?{}:identity).class,'DENIED');
 assert.equal(classifyIndependentRequest(request,identity).maxAutomaticDispatches,0);
});
test('terminal and interrupted outcomes never issue another request or execute fallback',()=>{
 const done=planIndependentRecovery({...input,result:{receipt:receipt('PASS')}});assert.equal(done.action,'REUSE_TERMINAL_REPORT_ONLY');assert.equal(done.incidentKey,null);
 const running=planIndependentRecovery({...input,result:{receipt:receipt('RUNNING')}});assert.equal(running.action,'RECONCILE_RUNNING_NO_REEXECUTE');assert.equal(running.automaticRetries,0);assert.equal(running.fallback.canExecute,false);
 const lost=planIndependentRecovery({...input,result:{status:'UNKNOWN'}});assert.equal(lost.action,'RECONCILE_OUTCOME_NO_NEW_REQUEST');
});
test('exact drift proposal is not an approval, and historical PASS remains valid',()=>{
 const drift=planIndependentRecovery({...input,observedManifestSha256:'b'.repeat(64)});assert.equal(drift.action,'REVIEW_EXACT_TRANSITION_NO_APPLY');assert.equal(drift.transitionProposal.approved,false);assert.equal(drift.transitionProposal.canApply,false);
 const old=planIndependentRecovery({...input,observedManifestSha256:'b'.repeat(64),result:{receipt:receipt('PASS')}});assert.equal(old.action,'REUSE_TERMINAL_REPORT_ONLY');assert.equal(old.currentManifestDrift,true);
});
test('cross-operation drift incidents deduplicate by the same exact resource generation',t=>{
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'recovery-incident-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const a=planIndependentRecovery({...input,observedManifestSha256:'b'.repeat(64)});
 const b=planIndependentRecovery({...input,request:{...request,operation:'writer-install-preimage-readonly',requestId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'},observedManifestSha256:'b'.repeat(64)});
 assert.equal(a.incidentKey,b.incidentKey);assert.equal(recordIndependentIncident({plan:a,directory:root}).status,'RECORDED');assert.equal(recordIndependentIncident({plan:b,directory:root}).status,'EXISTING');assert.equal(fs.readdirSync(path.join(root,'incidents')).length,1);
 const changed=planIndependentRecovery({...input,observedManifestSha256:'c'.repeat(64)});assert.notEqual(changed.incidentKey,a.incidentKey);
});
test('tampered incident records and forged authority are never accepted',t=>{
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'recovery-bad-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const plan=planIndependentRecovery(input);
 assert.equal(recordIndependentIncident({plan:{...plan,executionAuthorized:true},directory:root}).status,'UNVERIFIED');
 assert.equal(recordIndependentIncident({plan,directory:root}).status,'RECORDED');fs.writeFileSync(path.join(root,'incidents',plan.incidentKey+'.json'),'{}');assert.equal(recordIndependentIncident({plan,directory:root}).status,'UNVERIFIED');
});
