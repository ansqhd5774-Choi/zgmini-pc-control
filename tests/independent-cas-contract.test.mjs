import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRequest,assessResult} from '../tools/independent-cas-contract.mjs';
const request={schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)};
const context={ownerVerified:true,repositoryVerified:true,readerVerified:true,nowMs:100000};
const result={schema:'ZGMINI_INDEPENDENT_CAS_RESULT_V1',requestId:request.requestId,observedAtMs:99000,manifestMatches:true,runtimeMatches:true,startupMatches:true,receiverVerified:true,leaseClear:true,recoveryClear:true,operationalWrites:0};
test('valid fixed request',()=>assert.equal(validateRequest(request,context),true));
test('valid observation grants no authority',()=>assert.deepEqual(assessResult(request,result,context),{status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false}));
for(const [name,patch] of Object.entries({command:{command:'unexpected'},operation:{operation:'write'},uuid:{requestId:'bad'},sha:{expectedManifestSha256:'bad'}})){
 test('reject request '+name,()=>assert.equal(validateRequest({...request,...patch},context),false));
}
for(const key of ['ownerVerified','repositoryVerified','readerVerified']){
 test('reject identity '+key,()=>assert.equal(assessResult(request,result,{...context,[key]:false}).status,'UNKNOWN'));
}
for(const [name,patch] of Object.entries({stale:{observedAtMs:39999},future:{observedAtMs:100001},wrongId:{requestId:'other'},writes:{operationalWrites:1},extra:{executionAuthorized:true},missing:{manifestMatches:undefined}})){
 test('reject result '+name,()=>assert.equal(assessResult(request,{...result,...patch},context).status,'UNKNOWN'));
}
for(const key of ['manifestMatches','runtimeMatches','startupMatches','receiverVerified','leaseClear','recoveryClear']){
 test('reject failed precondition '+key,()=>assert.equal(assessResult(request,{...result,[key]:false},context).status,'UNKNOWN'));
}

test('Controller B operation is admitted only with the existing owner/repository identity',()=>{
 const b={...request,operation:'controller-b-policy-readonly'};
 assert.equal(validateRequest(b,context),true);
 assert.equal(assessResult(b,result,context).status,'UNKNOWN');
 assert.equal(validateRequest(b,{...context,ownerVerified:false}),false);
 assert.equal(validateRequest({...b,command:'write'},context),false);
});

test('Writer bundle refresh operation is admitted only as the exact four-field read-only contract',()=>{const b={...request,operation:'writer-bundle-refresh-preimage-readonly'};assert.equal(validateRequest(b,context),true);assert.equal(validateRequest({...b,command:'powershell'},context),false);});
