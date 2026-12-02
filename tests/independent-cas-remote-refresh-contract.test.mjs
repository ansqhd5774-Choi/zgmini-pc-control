import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRemoteRefreshBinding as validate} from '../tools/independent-cas-remote-refresh-contract.mjs';
const requestId='12345678-1234-4123-8123-123456789abc',sourceSha='a'.repeat(40),runnerName='zgmini-pc-04',h='b'.repeat(64);
const request={schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',operation:'writer-bundle-refresh',requestId,sourceSha,runnerName};
const approval={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',approved:true,scope:'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION',mode:'UPGRADE_16_TO_19_CAS_WITH_WRITER_A',requestId,sourceSha,expectedRunnerName:runnerName,preimageManifestSha256:h,preimageSourceSha256:h,preimageBundleManifestSha256:h,receiptPathAclSha256:h};
const valid={request,approval,runnerName,sourceSha};
test('exact binding accepted',()=>assert.deepEqual(validate(valid),{requestId,sourceSha,runnerName}));
for(const [key,value] of Object.entries({mode:'UPGRADE_10_TO_11',requestId:'invalid',sourceSha:'c'.repeat(40),expectedRunnerName:'zgmini-pc-05',receiptPathAclSha256:'invalid',scope:'other'})){
 test('reject approval '+key,()=>assert.equal(validate({...valid,approval:{...approval,[key]:value}}),null));
}
test('reject wrong runner',()=>assert.equal(validate({...valid,runnerName:'zgmini-pc-05'}),null));
test('reject extra request field',()=>assert.equal(validate({...valid,request:{...request,command:'anything'}}),null));
test('reject wrong source',()=>assert.equal(validate({...valid,sourceSha:'c'.repeat(40)}),null));
test('reject absent approval',()=>assert.equal(validate({...valid,approval:null}),null));

test('ordinary B remote refresh accepts a spec without a human approval flag',()=>{assert.ok(validate({...valid,approval:{...approval,approved:false}}));const a={...approval};delete a.approved;assert.ok(validate({...valid,approval:a}));});

// #5248: do not mistake a local installer mode for an authenticated remote execution route.
test('19-to-19 local mode is not admitted by the existing remote contract',()=>assert.equal(validate({...valid,approval:{...approval,mode:'REFRESH_19_TO_19_CAS'}}),null));
test('ABC runtime scope cannot be substituted into the legacy readonly remote contract',()=>assert.equal(validate({...valid,approval:{...approval,scope:'OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION'}}),null));

// Contract validation alone never grants Windows execution authority.
const current={...valid,request:{...request,operation:'current-bundle-refresh'},approval:{...approval,mode:'REFRESH_19_TO_19_CAS',scope:'OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION'}};
test('current refresh binds exact operation, mode and scope',()=>assert.deepEqual(validate(current),{requestId,sourceSha,runnerName}));
test('current refresh rejects mixed legacy mode or scope',()=>{
 for(const field of ['mode','scope'])assert.equal(validate({...current,approval:{...current.approval,[field]:approval[field]}}),null);
 assert.equal(validate({...current,request}),null);
});
test('current refresh rejects drift and arbitrary fields',()=>{
 for(const [key,value] of Object.entries({requestId:'invalid',sourceSha:'c'.repeat(40),expectedRunnerName:'zgmini-pc-05',preimageManifestSha256:'invalid',preimageSourceSha256:'invalid',preimageBundleManifestSha256:'invalid',receiptPathAclSha256:'invalid'}))assert.equal(validate({...current,approval:{...current.approval,[key]:value}}),null);
 assert.equal(validate({...current,request:{...current.request,command:'anything'}}),null);
});
