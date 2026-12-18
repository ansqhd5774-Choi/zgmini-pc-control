import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {identifyIsolatedResult,bindMonitorJob} from '../tools/7057-monitor-isolated-binding.mjs';
const C='ansqhd5774-Choi/zgmini-pc-control',op='cline-development-isolated-verify',requestId='fixture-isolated-7057',sourceSha='a'.repeat(40),executionSha='b'.repeat(40),sourceRepository='ansqhd5774-Choi/zgmini',sourceBranch='codex/fixture-isolated-7057';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(){
 const issue={number:123,repository_url:'https://api.github.com/repos/'+C,user:{id:327938088,login:'ansqhd5774-Choi'},title:'pc-job',labels:[{name:'pc-job'}],body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',operation:op,requestId,sourceSha,sourceRepository,sourceBranch,allowedFiles:['src/a.mjs'],testFiles:['tests/a.test.mjs'],proposal:{schema:'ZGMINI_CLINE_PATCH_V1',requestId,sourceSha}})};
 const run={id:456,run_attempt:1,repository:{id:1442936296,full_name:C},event:'issues',path:'.github/workflows/pc-job.yml',display_title:'ZGMINI PC Job issue #123',status:'completed',conclusion:'success'};
 const zero={operationalWrites:0,providerCalls:0,d1Writes:0},status='PASS',code='ISOLATED_APPLY_AND_TEST_PASS';
 const report={...zero,schema:'ZGMINI_PC_RESULT_V1',controlRepository:C,operation:op,jobId:'run-456-1-seat-2',seat:2,requestId,sourceRepository,sourceBranch,requestedSourceSha:sourceSha,actualExecutionSha:executionSha,status,code,returnContract:{status:'COMPLETE',executionStatusUnchanged:true},reportTransfer:{status:'TECHNICAL_EVIDENCE'},result:{...zero,schema:'ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1',status,code,requestId,sourceSha,targetBranch:sourceBranch,cleanupVerified:true,appliedFiles:[{path:'src/a.mjs',beforeSha256:'c'.repeat(64),afterSha256:'d'.repeat(64)}],testResult:{executed:true,status:'PASS',exitCode:0,total:2,passed:2,skipped:0,failed:0},developmentStages:{proposal:'VERIFIED',apply:'VERIFIED_ISOLATED',test:'PASS',commitOrPr:'NOT_EXECUTED',deployment:'NOT_EXECUTED'}}};
 const f={issue,run,report,executionSha};seal(f);return f;
}
function seal(f){f.reportBytes=Buffer.from(JSON.stringify(f.report,null,2)+'\n');f.blobSha=createHash('sha1').update('blob '+f.reportBytes.length+'\0').update(f.reportBytes).digest('hex');f.comment={user:{login:'github-actions[bot]'},issue_url:'https://api.github.com/repos/'+C+'/issues/123',body:'<!-- zgmini-pc-result:456:1:2 -->\n\nJSON 결과:\n\n```json\n'+f.reportBytes.toString()+'```\n'};}
test('isolated domain identity and common receipt path',()=>{const f=fixture(),r=identifyIsolatedResult(f);assert.equal(r.status,'IDENTIFIED');assert.equal(r.reportSha256,hash(f.reportBytes));assert.notEqual(r.resultSha256,r.reportSha256);assert.equal(r.key,requestId+'/'+sourceSha+'/'+r.resultSha256);f.receipt={status:'REOBSERVED',productionAuthenticated:false,key:r.key,issueNumber:123,runId:456,receiptId:'gmail:fixture',evidenceSha256:'e'.repeat(64)};assert.equal(bindMonitorJob(f).status,'BOUND');assert.equal(bindMonitorJob(f).productionAuthenticated,false);f.receipt.key=requestId+'/'+sourceSha+'/'+r.reportSha256;assert.equal(bindMonitorJob(f).code,'RECEIPT_JOB_MISMATCH');});
for(const [name,change,code] of [
 ['cleanup',r=>r.result.cleanupVerified=false,'ISOLATED_RESULT_INVALID'],
 ['operational write',r=>r.result.operationalWrites=1,'ISOLATED_RESULT_INVALID'],
 ['deployment',r=>r.result.developmentStages.deployment='PASS','ISOLATED_RESULT_INVALID'],
 ['test counts',r=>r.result.testResult.passed=1,'TEST_RESULT_INVALID'],
 ['outside allowlist',r=>r.result.appliedFiles[0].path='other.mjs','APPLIED_FILES_INVALID'],
 ['wrong request',r=>r.requestId='other','REPORT_IDENTITY']
])test(name,()=>{const f=fixture();change(f.report);seal(f);assert.equal(identifyIsolatedResult(f).code,code);});
test('tampered bytes',()=>{const f=fixture();f.reportBytes[0]^=1;assert.equal(identifyIsolatedResult(f).code,'REPORT_BYTES');});
test('wrong bot comment',()=>{const f=fixture();f.comment.body+='';f.comment.user.login='other';assert.equal(identifyIsolatedResult(f).code,'COMMENT_MISMATCH');});
test('proposal dispatch preserves original verifier',()=>{const f=fixture();f.issue.body=f.issue.body.replace(op,'cline-development-proposal');f.issue.user.id=1;assert.equal(bindMonitorJob(f).code,'ISSUE_INVALID');});

import {bindReobservedReceipt} from '../tools/monitor-receipt-binding.mjs';
test('shared receipt binding works across independent job identities without configuration changes',()=>{
 const ids=[{key:'job-alpha/'+'1'.repeat(40)+'/'+'2'.repeat(64),issueNumber:100,runId:1000},{key:'job-beta/'+'3'.repeat(40)+'/'+'4'.repeat(64),issueNumber:200,runId:2000}];
 const receipts=ids.map((x,i)=>({...x,status:'REOBSERVED',productionAuthenticated:false,receiptId:'gmail:message-'+i,evidenceSha256:'e'.repeat(64)}));
 for(let i=0;i<2;i++){assert.equal(bindReobservedReceipt(ids[i],receipts[i]).status,'BOUND');assert.equal(bindReobservedReceipt(ids[i],receipts[1-i]).status,'BLOCKED');}
});
test('shared receipt binding rejects invalid identity and unsupported authentication assertion',()=>{
 const id={key:'job-alpha/'+'1'.repeat(40)+'/'+'2'.repeat(64),issueNumber:100,runId:1000};
 const receipt={...id,status:'REOBSERVED',productionAuthenticated:false,receiptId:'gmail:message',evidenceSha256:'e'.repeat(64)};
 assert.equal(bindReobservedReceipt({...id,issueNumber:0},receipt).status,'BLOCKED');
 assert.equal(bindReobservedReceipt(id,{...receipt,productionAuthenticated:true}).status,'BLOCKED');
});
