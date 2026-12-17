import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceClineVerification} from '../skills/recipe-cline-r1.mjs';
const sourceSha='a'.repeat(40),requestId='cline-iso-recipe-test';
const request={schema:'ZGMINI_PC_JOB_V1',requestId,chatId:'chat-recipe-test',operation:'cline-development-isolated-verify',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'fix/recipe-test',sourceSha,allowedFiles:['lib/example.mjs'],testFiles:['tests/example.test.mjs'],proposal:{schema:'ZGMINI_CLINE_PATCH_V2',requestId,sourceSha,changes:[{path:'lib/example.mjs',beforeSha256:'b'.repeat(64),edits:[{oldText:'a',newText:'b'}]}]}};
const evidence={status:'PASS',code:'SOURCE_COMMIT_READONLY_VERIFIED',sourceSha,executedCandidateCode:false};
function fixture(){let row=null,calls=0;return {request,sourceEvidence:evidence,store:{load:()=>row,save:x=>{row=x;}},recover:async()=>null,submit:async()=>{calls++;return {state:'SUBMITTED_NOT_EXECUTED',issueNumber:123};},count:()=>calls};}
test('explicit submit only, persisted intent prevents duplicate',async()=>{const f=fixture();assert.equal((await advanceClineVerification(f)).state,'READY_FOR_EXPLICIT_SUBMISSION');assert.equal(f.count(),0);assert.equal((await advanceClineVerification({...f,submitRequested:true})).state,'SUBMITTED_NOT_EXECUTED');await advanceClineVerification({...f,submitRequested:true});assert.equal(f.count(),1);});
test('uncertain submission is not retried',async()=>{const f=fixture();f.submit=async()=>{throw Error('transport');};assert.equal((await advanceClineVerification({...f,submitRequested:true})).state,'SUBMISSION_STATE_UNKNOWN');f.submit=async()=>{throw Error('must not run');};assert.equal((await advanceClineVerification({...f,submitRequested:true})).state,'SUBMISSION_STATE_UNKNOWN');});
test('exact recovered result only, no dispatch',async()=>{const f=fixture();f.recover=async x=>({requestBodySha256:x.requestBodySha256,result:{schema:'ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1',requestId,sourceSha,targetBranch:request.sourceBranch,status:'PASS',code:'ISOLATED_APPLY_AND_TEST_PASS',cleanupVerified:true,operationalWrites:0,providerCalls:0,d1Writes:0,developmentStages:{apply:'VERIFIED_ISOLATED',test:'PASS',commitOrPr:'NOT_EXECUTED',deployment:'NOT_EXECUTED'},testResult:{status:'PASS',executed:true}}});assert.equal((await advanceClineVerification(f)).state,'PASS');assert.equal(f.count(),0);});
test('source mismatch blocks before submit',async()=>{const f=fixture();await assert.rejects(advanceClineVerification({...f,sourceEvidence:{...evidence,sourceSha:'c'.repeat(40)},submitRequested:true}),/SOURCE_EVIDENCE_UNVERIFIED/);assert.equal(f.count(),0);});

test('bound original failure code survives without replay; mismatched or sensitive code does not',async()=>{
 for(const [code,branch,expected] of [['ISOLATED_TEST_FAILED',request.sourceBranch,'ISOLATED_TEST_FAILED'],['ISOLATED_TEST_FAILED','fix/other',undefined],['SECRET_PRIVATE_VALUE',request.sourceBranch,undefined]]){
  const f=fixture();f.recover=async x=>({requestBodySha256:x.requestBodySha256,result:{schema:'ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1',requestId,sourceSha,targetBranch:branch,status:'FAILED',code}});
  const row=await advanceClineVerification({...f,submitRequested:true});
  assert.equal(row.state,'RECONCILIATION_REQUIRED');assert.equal(row.originalResultCode,expected);assert.equal(f.count(),0);
 }
});
test('existing pending issue persists its identity without submitting',async()=>{
 const f=fixture();f.recover=async x=>({requestBodySha256:x.requestBodySha256,issueNumber:123,pending:true});
 const row=await advanceClineVerification({...f,submitRequested:true});assert.equal(row.state,'SUBMITTED_NOT_EXECUTED');assert.equal(row.issueNumber,123);assert.equal(f.count(),0);
});
