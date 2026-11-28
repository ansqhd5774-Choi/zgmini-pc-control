import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {POLICY_INSTALL as F,policyDigest as hash} from '../ci-approval/native-policy-install.mjs';
import {
 make4135SuccessorRequestBytes,prepare4135ActivatedSuccessor,
 finalize4135ActivatedSuccessor
} from '../ci-approval/native-policy-successor-owner.mjs';

const originalRequest=Buffer.from(JSON.stringify({
 schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',
 requestId:F.requestId,
 chatId:'a67cd0f6-508a-4a73-87e3-88174bd8e52e',
 operation:'pc-writer-source-install',
 controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
 approvalManifestPath:F.approvalPath,
 approvalManifestSha256:F.approvalSha256
}));

test('#4135 successor request changes only the consumed request UUID',()=>{
 const next=make4135SuccessorRequestBytes({
  originalRequestBytes:originalRequest,
  successorRequestId:'11111111-1111-4111-8111-111111111111'
 });
 const parsed=JSON.parse(next.bytes);
 assert.equal(next.sha256,hash(next.bytes));
 assert.equal(parsed.requestId,next.requestId);
 assert.deepEqual({...parsed,requestId:F.requestId},JSON.parse(originalRequest));
 assert.equal(hash(Buffer.from(JSON.stringify({...parsed,requestId:F.requestId}))),F.requestSha256);
});

test('#4135 successor request refuses consumed, malformed and modified inputs',()=>{
 for(const id of [F.requestId,'d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8','bad']) {
  assert.throws(()=>make4135SuccessorRequestBytes({originalRequestBytes:originalRequest,successorRequestId:id}),
   /NATIVE_POLICY_SUCCESSOR_REQUEST_ID_STOP/);
 }
 const changed=Buffer.from(JSON.stringify({...JSON.parse(originalRequest),operation:'other'}));
 assert.throws(()=>make4135SuccessorRequestBytes({
  originalRequestBytes:changed,successorRequestId:'11111111-1111-4111-8111-111111111111'
 }),/NATIVE_POLICY_SUCCESSOR_ORIGINAL_REQUEST_STOP/);
});

test('#4135 successor Owner plan requires authenticated active predecessor evidence',()=>{
 assert.throws(()=>prepare4135ActivatedSuccessor({}),/NATIVE_POLICY_SUCCESSOR_OLD_SCOPE_STOP/);
 assert.throws(()=>finalize4135ActivatedSuccessor({}),/NATIVE_POLICY_SUCCESSOR_PACKAGE_STOP/);
});

test('#4135 successor Owner finalization refuses partial host evidence',()=>{
 const requestBytes=originalRequest;
 const approvalBytes=fs.readFileSync(new URL('../'+F.approvalPath,import.meta.url));
 const scopeBytes=Buffer.from(JSON.stringify({
  schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',
  policy:{approvedRequestSha256:hash(requestBytes)},
  approvalBytesBase64:approvalBytes.toString('base64'),
  requestBytesBase64:requestBytes.toString('base64')
 })+'\n');
 const plan={
  schema:'ZGMINI_NATIVE_POLICY_SUCCESSOR_OWNER_PACKAGE_V1',
  state:'REVIEWED_NOT_INSTALLED',canInstall:false,canDispatch:false,
  scopeBytes,scopeSha256:hash(scopeBytes),requestSha256:hash(requestBytes)
 };
 assert.throws(()=>finalize4135ActivatedSuccessor({
  packagePlan:plan,hostReports:[{host:'PC'},{}]
 }),/NATIVE_POLICY_SUCCESSOR_HOST_IDENTITY_STOP/);
});
