import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {POLICY_INSTALL as F,policyDigest as hash,ACTIVATED_4135_PREIMAGE as PREV,makeActivated4135SuccessorProof} from '../ci-approval/native-policy-install.mjs';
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
 for(const id of [F.requestId,'d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8','310c8035-7cbb-4158-afde-f759a95c852b','bad']) {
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
 }),/NATIVE_POLICY_SUCCESSOR_HOST_REPORT_STOP/);
});

test('fresh successor accepts unchanged verified source workflow bytes',()=>{
 const p={"schema":"ZGMINI_CI_NATIVE_DISPATCH_V1","enabled":true,"effect":"B_WRITER_SOURCE","repositoryVisibility":"public","sourceRunMode":"EVENT_COMPLETION_V1","sourceAttempt":1,"sourceWorkflowId":416355595,"sourceHeadSha":"55e40e183d5d85fa4897e6449f3c8a13161f9adf","sourceWorkflowPath":".github/workflows/controller-maintenance-source-tests.yml","sourceWorkflowBlobSha":"a8f49337200d2e7ce902ab3ecf23d42c811fabe2","receiverWorkflowPath":".github/workflows/ci-approved-writer-b-once.yml","receiverWorkflowBlobSha":"5dfd0a01c05fde78879c46237af8353b1e665f38","businessApprovalSha256":"c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda","approvedRequestSha256":"15fe91a91915e10551698de38200ff7c1f354fdae61ce117248b31182c8f35fa","policyRevision":"8c198b3e47e0f8607f080a186560991fbfd71152","installedControllerSha":"15c109dcc2e64a9d2d443f50efc7fe4ce06ff807","nativeWriterBExecutionEnabled":true,"nativeWriterBControlMode":"PINNED_CHECKOUT_V1","nativeWriterBControlSha":"8c198b3e47e0f8607f080a186560991fbfd71152","nativeWriterBAdapterSha256":"e93794b006caa41cd930b9e1f9b7cb81148fa6834d3f094becdc073a5b7a855a"};
 const approval=fs.readFileSync(new URL('../'+F.approvalPath,import.meta.url));
 const oldScopeBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',policy:p,approvalBytesBase64:approval.toString('base64'),requestBytesBase64:originalRequest.toString('base64')})+'\n');
 assert.equal(hash(oldScopeBytes),'270193a4fd8b5ccd244bcd664cf3d5f2b4bdbba3a2008554b1ec213041f27e41');
 const id='11111111-1111-4111-8111-111111111111';
 const request=make4135SuccessorRequestBytes({originalRequestBytes:originalRequest,successorRequestId:id});
 const oldProof={schema:'ZGMINI_CI_NATIVE_POLICY_INSTALLED_PROOF_V1',effect:'B_WRITER_SOURCE',nativePolicySha256:hash(JSON.stringify(p)),policy:p,actualControllerSha:p.installedControllerSha,installationReceiptSha256:'a5243e0fe55c1bca18def241ec08a66eaac79ce099ac610f0512e56947f26c57',installationReceiptPath:'results/native-policy-656f5fa9-5ba0-4b52-b70c-fc0c6e3576ab.json'};
 const key=hash(JSON.stringify(['B_WRITER_SOURCE',p.businessApprovalSha256,p.approvedRequestSha256]));
 const priorDispatch={schema:'ZGMINI_CI_NATIVE_DISPATCH_RECEIPT_V1',phase:'DISPATCH_ACCEPTED_NOT_EXECUTED',effect:'B_WRITER_SOURCE',effectKey:key,inputs:{effect_key:key,request_sha256:p.approvedRequestSha256,approval_sha256:p.businessApprovalSha256,source_run_id:'46153862987',source_attempt:'1'},downstreamRunId:46153936719};
 const receiverRun={id:46153936719,status:'completed',conclusion:'failure',run_attempt:1,event:'workflow_dispatch'};
 const receiverJobs=[{name:'verify-native-receiver',conclusion:'failure',steps:[
 ['Independently verify CI receiver scope without PC execution','success'],
 ['Verify installed native Writer B grant and emit exact approved candidate','failure'],
 ['Checkout only the independently approved Writer B candidate SHA','skipped'],
 ['Execute existing Writer B CAS lease and rollback transaction once','skipped']
 ].map(([name,conclusion])=>({name,conclusion}))}];
 const nextPolicy={...p,approvedRequestSha256:request.sha256,policyRevision:'a'.repeat(40),nativeWriterBControlSha:'a'.repeat(40),nativeWriterBAdapterSha256:'b'.repeat(64),sourceHeadSha:'c'.repeat(40)};
 const result=prepare4135ActivatedSuccessor({oldScopeBytes,oldProof,priorDispatch,receiverRun,receiverJobs,successorRequestId:id,nextPolicy});
 assert.equal(result.state,'REVIEWED_NOT_INSTALLED');assert.equal(result.canDispatch,false);
 assert.equal(JSON.parse(result.scopeBytes).policy.sourceWorkflowBlobSha,p.sourceWorkflowBlobSha);
});

import {review4135ConsumedActiveGeneration} from '../ci-approval/native-policy-successor-owner.mjs';
import {prepare4135NextGenerationReview} from '../ci-approval/native-policy-successor-owner.mjs';
import {review4135InstalledNextGeneration} from '../ci-approval/native-policy-successor-owner.mjs';
import {execFileSync} from 'node:child_process';
function consumedActiveFixture(){
 const priorBytes=execFileSync('git',['show','HEAD:'+PREV.receiptPath],{
  cwd:process.cwd(),windowsHide:true,maxBuffer:200000});
 const prior=JSON.parse(priorBytes),policy={
  schema:'ZGMINI_CI_NATIVE_DISPATCH_V1',enabled:true,effect:'B_WRITER_SOURCE',
  repositoryVisibility:'public',sourceRunMode:'EVENT_COMPLETION_V1',sourceAttempt:1,
  sourceWorkflowId:416355595,sourceHeadSha:'5'.repeat(40),
  sourceWorkflowPath:'.github/workflows/controller-maintenance-source-tests.yml',
  sourceWorkflowBlobSha:'6'.repeat(40),
  receiverWorkflowPath:'.github/workflows/ci-approved-writer-b-once.yml',
  receiverWorkflowBlobSha:'7'.repeat(40),businessApprovalSha256:F.approvalSha256,
  approvedRequestSha256:'8'.repeat(64),policyRevision:'9'.repeat(40),
  installedControllerSha:prior.actualControllerSha,nativeWriterBExecutionEnabled:true,
  nativeWriterBControlMode:'PINNED_CHECKOUT_V1',nativeWriterBControlSha:'9'.repeat(40),
  nativeWriterBAdapterSha256:'a'.repeat(64)
 };
 const request=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',
  requestId:'310c8035-7cbb-4158-afde-f759a95c852b',
  chatId:'a67cd0f6-508a-4a73-87e3-88174bd8e52e',
  operation:'pc-writer-source-install',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  approvalManifestPath:F.approvalPath,approvalManifestSha256:F.approvalSha256}));
 policy.approvedRequestSha256=hash(request);
 const approval=fs.readFileSync(new URL('../'+F.approvalPath,import.meta.url));
 const scope=Buffer.from(JSON.stringify({schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',
  policy,approvalBytesBase64:approval.toString('base64'),
  requestBytesBase64:request.toString('base64')})+'\n');
 const policySha=hash(JSON.stringify(policy));
 const hosts=['PC','DESKTOP-N62L0NG'].map((host,i)=>({host,
  status:'SUCCESSOR_SCOPE_INSTALLED_VERIFIED',scopeSha256:hash(scope),
  previousScopeSha256:PREV.scopeSha256,previousProofSha256:PREV.proofSha256,
  policySha256:policySha,aclSha256:(i?'b':'c').repeat(64),aclVerified:true,
  independentOperatorVerified:true,originalClaimPreserved:true,
  successorClaimAbsent:true,backupVerified:true,observedAt:'2026-11-28T15:53:27Z'}));
 const receipt={schema:'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1',
  effect:'B_WRITER_SOURCE',status:'POLICY_INSTALLED_VERIFIED',
  installationRequestId:'native-policy-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  successorRequestId:JSON.parse(request).requestId,nativePolicySha256:policySha,
  actualControllerSha:policy.installedControllerSha,approvalSha256:F.approvalSha256,
  requestSha256:policy.approvedRequestSha256,previousScopeSha256:PREV.scopeSha256,
  previousPolicySha256:PREV.policySha256,previousProofSha256:PREV.proofSha256,
  previousReceiptPath:PREV.receiptPath,previousReceiptSha256:PREV.receiptSha256,
  previousEffectKey:PREV.effectKey,failedReceiverRunId:PREV.failedReceiverRunId,
  failedInstallEffect:'NOT_STARTED',originalDispatchPreserved:true,
  originalWriterClaimPreserved:true,controllerChanged:false,writerChanged:false,
  variablesChanged:false,dispatched:false,hosts};
 const receiptBytes=Buffer.from(JSON.stringify(receipt));
 const proof=makeActivated4135SuccessorProof({policy,receipt,receiptBytes,
  priorReceiptBytes:priorBytes,requestBytes:request,installationRequestId:receipt.installationRequestId});
 const proofBytes=Buffer.from(JSON.stringify(proof)+'\n');
 const key=hash(JSON.stringify(['B_WRITER_SOURCE',F.approvalSha256,policy.approvedRequestSha256]));
 const dispatch=Buffer.from(JSON.stringify({schema:'ZGMINI_CI_NATIVE_DISPATCH_RECEIPT_V1',
  phase:'DISPATCH_ACCEPTED_NOT_EXECUTED',effect:'B_WRITER_SOURCE',effectKey:key,
  receiver:'.github/workflows/ci-approved-writer-b-once.yml',ref:'main',
  inputs:{effect:'B_WRITER_SOURCE',source_run_id:'46165216148',source_attempt:'1',
   approval_sha256:F.approvalSha256,request_sha256:policy.approvedRequestSha256,effect_key:key},
  downstreamRunId:46165285983}));
 const resultBytes=Buffer.from(JSON.stringify({requestId:JSON.parse(request).requestId,
  status:'WRITER_B_PREFLIGHT_STOP',code:'WRITER_B_CANDIDATE_DRIFT_STOP',
  retry:'READ_ONLY_RECONCILE_NO_REEXECUTE'}));
 const evidence={runId:46165285983,workflowId:431989246,
  workflowPath:'.github/workflows/ci-approved-writer-b-once.yml',
  event:'workflow_dispatch',actor:'github-actions[bot]',runAttempt:1,conclusion:'failure',
  sourceRunId:46165216148,sourceAttempt:1,installedControlVerified:true,
  candidateCheckout:'SUCCESS',executeStep:'FAILED',
  writerClaimCreated:false,backupCreated:false,writerTransactionReached:false,resultBytes};
 return {scope,proofBytes,receiptBytes,priorBytes,dispatch,evidence,request};
}
function sourceWorkflowEvidence(){
 const workflowPath='.github/workflows/native-writer-b-source-review.yml';
 const workflowBytes=fs.readFileSync(new URL('./fixtures/native-policy-generation2/source-review-workflow.yml',import.meta.url));
 const workflowBlobSha=createHash('sha1').update('blob '+workflowBytes.length+'\0').update(workflowBytes).digest('hex');
 assert.equal(workflowBlobSha,'340a67a9a28d1e08b93f38d1ba2cd86eee63aed1');
 return {run:{id:46257243903,workflow_id:434557874,path:workflowPath,event:'pull_request',
  status:'completed',conclusion:'success',run_attempt:1,head_sha:'f0018b283c6143dadc97c1fbfa305360bb172170',
  repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'},
  head_repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'},
  pull_requests:[{head:{sha:'a861a27a39c46001e0f4cce88ce94d133d45d3f5',repo:{id:1442936296}},base:{ref:'main'}}]},
  workflow:{type:'file',path:workflowPath,ref:'f0018b283c6143dadc97c1fbfa305360bb172170',sha:workflowBlobSha,encoding:'base64',content:workflowBytes.toString('base64')}};
}

test('next generation preserves predecessor evidence and remains review only',()=>{
 const x=consumedActiveFixture(),evidence={scopeBytes:x.scope,proofBytes:x.proofBytes,
  receiptBytes:x.receiptBytes,priorReceiptBytes:x.priorBytes,dispatchBytes:x.dispatch,receiverEvidence:x.evidence};
 const old=JSON.parse(x.scope),oldRequest=JSON.parse(x.request);
 const id='22222222-2222-4222-8222-222222222222';
 const nextRequest=Buffer.from(JSON.stringify({...oldRequest,requestId:id}));
 const source=sourceWorkflowEvidence();
 const nextPolicy={...old.policy,approvedRequestSha256:hash(nextRequest),policyRevision:'b'.repeat(40),
  nativeWriterBControlSha:'b'.repeat(40),nativeWriterBAdapterSha256:'c'.repeat(64),
  sourceHeadSha:source.run.head_sha,sourceWorkflowBlobSha:source.workflow.sha,
  sourceWorkflowId:434557874,sourceWorkflowPath:source.workflow.path};
 const args={evidence,successorRequestId:id,nextPolicy,sourceWorkflowEvidence:source};
 const result=prepare4135NextGenerationReview(args);
 assert.equal(result.state,'NEXT_GENERATION_REVIEW_ONLY');assert.equal(result.canInstall,false);
 assert.equal(result.canDispatch,false);assert.equal(result.requiresAuthorization,true);
 assert.equal(result.previousScopeSha256,hash(x.scope));
 assert.deepEqual({...JSON.parse(Buffer.from(JSON.parse(result.scopeBytes).requestBytesBase64,'base64')),requestId:oldRequest.requestId},oldRequest);
 assert.throws(()=>prepare4135NextGenerationReview({...args,successorRequestId:oldRequest.requestId}),/REQUEST_STOP/);
 assert.throws(()=>prepare4135NextGenerationReview({...args,nextPolicy:{...nextPolicy,effect:'A_READONLY'}}),/POLICY_STOP/);
 assert.throws(()=>prepare4135NextGenerationReview({...args,evidence:{...evidence,proofBytes:Buffer.from('{}')}}));
 assert.throws(()=>review4135InstalledNextGeneration(args),/INSTALLED_LINEAGE_STOP/);
 for(const field of ['scopeBytes','proofBytes','receiptBytes','priorReceiptBytes']){
  const modified=Buffer.concat([evidence[field],Buffer.from(' ')]);
  assert.throws(()=>prepare4135NextGenerationReview({...args,evidence:{...evidence,[field]:modified}}),field);
 }
 assert.throws(()=>prepare4135NextGenerationReview({...args,evidence:{...evidence,
  receiverEvidence:{...evidence.receiverEvidence,writerTransactionReached:true}}}),/EFFECT_STOP/);
 assert.throws(()=>prepare4135NextGenerationReview({...args,nextPolicy:{...nextPolicy,
  businessApprovalSha256:'0'.repeat(64)}}),/POLICY_STOP/);
 for(const [name,edit] of [
  ['wrong workflow id',x=>{x.run.workflow_id=416355595}],
  ['wrong workflow path',x=>{x.run.path='.github/workflows/controller-maintenance-source-tests.yml'}],
  ['wrong workflow blob',x=>{x.workflow.sha='0'.repeat(40)}],
  ['wrong source head',x=>{x.run.head_sha='0'.repeat(40)}],
  ['wrong workflow ref',x=>{x.workflow.ref='0'.repeat(40)}],
  ['wrong PR repository',x=>{x.run.pull_requests[0].head.repo.id=1}],
  ['wrong PR base',x=>{x.run.pull_requests[0].base.ref='dev'}],
  ['non-success run',x=>{x.run.conclusion='failure'}],
  ['wrong event',x=>{x.run.event='workflow_dispatch'}]
 ]){const bad=sourceWorkflowEvidence();edit(bad);assert.throws(()=>prepare4135NextGenerationReview({...args,sourceWorkflowEvidence:bad}),/NATIVE_POLICY_NEXT_GENERATION_SOURCE_/,name)}
 assert.throws(()=>prepare4135NextGenerationReview({...args,successorRequestId:F.requestId}),/REQUEST_STOP/);
});
test('#4135 consumed active generation reconciles exact receipt dispatch and preflight without authority',()=>{
 const x=consumedActiveFixture();
 const result=review4135ConsumedActiveGeneration({scopeBytes:x.scope,proofBytes:x.proofBytes,
  receiptBytes:x.receiptBytes,priorReceiptBytes:x.priorBytes,dispatchBytes:x.dispatch,
  receiverEvidence:x.evidence});
 assert.equal(result.state,'ACTIVE_GENERATION_CONSUMED_PREFLIGHT_FAILED');
 assert.equal(result.requestId,JSON.parse(x.request).requestId);
 assert.equal(result.effectKey,JSON.parse(x.dispatch).effectKey);
 assert.equal(result.publisherEffect,'CONSUMED');
 assert.equal(result.canPrepareNextRequest,false);
 assert.equal(result.canDispatch,false);assert.equal(result.canReexecute,false);
 assert.equal(result.writerEffect,'NOT_STARTED');
});
for(const [name,edit] of [
 ['request bytes changed',x=>{const s=JSON.parse(x.scope);const q=JSON.parse(Buffer.from(s.requestBytesBase64,'base64'));q.requestId='49428fe3-8667-4589-b1a2-8a067dfb536e';s.requestBytesBase64=Buffer.from(JSON.stringify(q)).toString('base64');x.scope=Buffer.from(JSON.stringify(s)+'\n')}],
 ['dispatch effect changed',x=>{const d=JSON.parse(x.dispatch);d.effectKey='0'.repeat(64);x.dispatch=Buffer.from(JSON.stringify(d))}],
 ['wrong receiver run',x=>{x.evidence.runId++}],
 ['claim created',x=>{x.evidence.writerClaimCreated=true}],
 ['retry allowed',x=>{const q=JSON.parse(x.evidence.resultBytes);q.retry='RETRY';x.evidence.resultBytes=Buffer.from(JSON.stringify(q))}]
])test('consumed active generation rejects '+name,()=>{
 const x=consumedActiveFixture();edit(x);
 assert.throws(()=>review4135ConsumedActiveGeneration({scopeBytes:x.scope,proofBytes:x.proofBytes,
  receiptBytes:x.receiptBytes,priorReceiptBytes:x.priorBytes,dispatchBytes:x.dispatch,
  receiverEvidence:x.evidence}),/NATIVE_POLICY_ACTIVE_GENERATION_.*_STOP/);
});

// Keep the existing reviewed source-workflow byte pin; run generation2 in its Owner suite.
import './ci-native-policy-generation2.test.mjs';
