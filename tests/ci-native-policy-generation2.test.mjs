import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {policyDigest as hash,ACTIVATED_4135_PREIMAGE as ANCESTOR} from '../ci-approval/native-policy-install.mjs';
import {GENERATION2_PREIMAGE as P,finalize4135Generation2,verify4135Generation2Receipt} from '../ci-approval/native-policy-generation2.mjs';
import {review4135InstalledNextGeneration} from '../ci-approval/native-policy-successor-owner.mjs';
import {verifyNativeInstalledProof} from '../ci-approval/native-publisher-entry.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url));
const fixture=n=>read('tests/fixtures/native-policy-generation2/'+n);
function sourceWorkflowEvidence(){
 const workflowPath='.github/workflows/native-writer-b-source-review.yml';
 const workflowBytes=fixture('source-review-workflow.yml');
 const workflowBlobSha=createHash('sha1').update('blob '+workflowBytes.length+'\0').update(workflowBytes).digest('hex');
 assert.equal(workflowBlobSha,'340a67a9a28d1e08b93f38d1ba2cd86eee63aed1');
 return {run:{id:46257243903,workflow_id:434557874,path:workflowPath,event:'pull_request',
  status:'completed',conclusion:'success',run_attempt:1,head_sha:'f0018b283c6143dadc97c1fbfa305360bb172170',
  repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'},
  head_repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'},
  pull_requests:[{head:{sha:'a861a27a39c46001e0f4cce88ce94d133d45d3f5',repo:{id:1442936296}},base:{ref:'main'}}]},
  workflow:{type:'file',path:workflowPath,ref:'f0018b283c6143dadc97c1fbfa305360bb172170',sha:workflowBlobSha,encoding:'base64',content:workflowBytes.toString('base64')}};
}


function setup(){
 const scopeBytes=fixture('scope.json'),old=JSON.parse(scopeBytes),proofBytes=fixture('proof.json');
 const evidence={scopeBytes,proofBytes,receiptBytes:read(P.receiptPath),priorReceiptBytes:read(ANCESTOR.receiptPath),
  dispatchBytes:fixture('consumed-dispatch.json'),
  // Synthetic execution assertions exercising the verifier, NOT a new runtime observation.
  receiverEvidence:{runId:46165285983,workflowId:431989246,workflowPath:'.github/workflows/ci-approved-writer-b-once.yml',
   event:'workflow_dispatch',actor:'github-actions[bot]',runAttempt:1,conclusion:'failure',sourceRunId:46165216148,
   sourceAttempt:1,installedControlVerified:true,candidateCheckout:'SUCCESS',executeStep:'FAILED',writerClaimCreated:false,
   backupCreated:false,writerTransactionReached:false,resultBytes:Buffer.from(JSON.stringify({requestId:P.requestId,
    status:'WRITER_B_PREFLIGHT_STOP',code:'WRITER_B_CANDIDATE_DRIFT_STOP',retry:'READ_ONLY_RECONCILE_NO_REEXECUTE'}))}};
 const successorRequestId='22222222-2222-4222-8222-222222222222';
 const requestBytes=Buffer.from(JSON.stringify({...JSON.parse(Buffer.from(old.requestBytesBase64,'base64')),requestId:successorRequestId}));
 const source=sourceWorkflowEvidence();
 const nextPolicy={...old.policy,approvedRequestSha256:hash(requestBytes),policyRevision:'b'.repeat(40),
  nativeWriterBControlSha:'b'.repeat(40),nativeWriterBAdapterSha256:'c'.repeat(64),
  sourceHeadSha:source.run.head_sha,sourceWorkflowBlobSha:source.workflow.sha,
  sourceWorkflowId:434557874,sourceWorkflowPath:source.workflow.path};
 const plan=review4135InstalledNextGeneration({evidence,successorRequestId,nextPolicy,sourceWorkflowEvidence:source});
 const hostReports=['PC','DESKTOP-N62L0NG'].map((host,i)=>({host,status:'SUCCESSOR_SCOPE_INSTALLED_VERIFIED',
  scopeSha256:plan.scopeSha256,policySha256:hash(JSON.stringify(nextPolicy)),previousScopeSha256:P.scopeSha256,
  previousProofSha256:P.proofSha256,aclSha256:(i?'e':'f').repeat(64),aclVerified:true,independentOperatorVerified:true,
  originalClaimPreserved:true,successorClaimAbsent:true,backupVerified:true,observedAt:'2026-11-29T00:00:00Z'}));
 const args={evidence,successorRequestId,nextPolicy,sourceWorkflowEvidence:source,hostReports,installationRequestId:'native-policy-33333333-3333-4333-8333-333333333333'};
 const check={priorReceiptBytes:evidence.receiptBytes,ancestorReceiptBytes:evidence.priorReceiptBytes,requestBytes};
 return {args,check,plan};
}
test('generation2 finalizer and real publisher verifier agree on exact predecessor chain',async()=>{
 const {args,check}=setup(),out=finalize4135Generation2(args);
 assert.equal(out.proof.schema,'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V2');
 assert.equal(verify4135Generation2Receipt(out.receipt,args.nextPolicy,check),out.receipt);
 const getJson=async route=>{
  const p=route.slice('contents/'.length).split('?')[0];
  const bytes=p===out.proof.installationReceiptPath?out.receiptBytes:read(p);
  return {type:'file',path:p,encoding:'base64',content:bytes.toString('base64')};
 };
 assert.deepEqual(await verifyNativeInstalledProof('B_WRITER_SOURCE',out.proof,{getJson,requestBytes:check.requestBytes}),args.nextPolicy);
 await assert.rejects(verifyNativeInstalledProof('B_WRITER_SOURCE',{...out.proof,successorRequestId:'44444444-4444-4444-8444-444444444444'},
  {getJson,requestBytes:check.requestBytes}),/PROOF_RECEIPT_MISMATCH/);
});
for(const [name,mutate] of [
 ['partial hosts',a=>a.hostReports.pop()],['duplicate hosts',a=>a.hostReports[1]=a.hostReports[0]],
 ['wrong host scope',a=>a.hostReports[1].scopeSha256='0'.repeat(64)],
 ['unprotected ACL',a=>a.hostReports[1].aclVerified=false],['backup missing',a=>a.hostReports[0].backupVerified=false],
 ['consumed claim',a=>a.hostReports[1].successorClaimAbsent=false],
 ['lost prior claim',a=>a.hostReports[1].originalClaimPreserved=false],
 ['runner impersonation',a=>a.hostReports[0].independentOperatorVerified=false],
 ['old request',a=>a.successorRequestId=P.requestId],
 ['withdrawn request',a=>a.successorRequestId='49428fe3-8667-4589-b1a2-8a067dfb536e'],
 ['wider effect',a=>a.nextPolicy.effect='A_READONLY'],
 ['replaced previous receipt',a=>a.evidence.receiptBytes=Buffer.from('{}')]
])test('generation2 denies '+name,()=>{const {args}=setup();mutate(args);assert.throws(()=>finalize4135Generation2(args));});
test('publisher rejects changed remote receipt and ancestor without consuming effects',async()=>{
 const {args,check}=setup(),out=finalize4135Generation2(args);
 for(const bad of [out.proof.installationReceiptPath,P.receiptPath,ANCESTOR.receiptPath]){
  const getJson=async route=>{const p=route.slice(9).split('?')[0];return {type:'file',path:p,encoding:'base64',
   content:(p===bad?Buffer.from('{}'):p===out.proof.installationReceiptPath?out.receiptBytes:read(p)).toString('base64')};};
  await assert.rejects(verifyNativeInstalledProof('B_WRITER_SOURCE',out.proof,{getJson,requestBytes:check.requestBytes}));
 }
});
