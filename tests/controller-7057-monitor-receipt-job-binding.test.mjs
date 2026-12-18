import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {bindProposalJob} from '../tools/7057-monitor-receipt-job-binding.mjs';
function fixture(){
 const C='ansqhd5774-Choi/zgmini-pc-control',P='ansqhd5774-Choi/zgmini-private-results',sourceSha='a'.repeat(40),executionSha='b'.repeat(40),requestId='fixture-7057',sourceRepository='ansqhd5774-Choi/zgmini',sourceBranch='fixture',operation='cline-development-proposal';
 const proposalBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_STORED_PROPOSAL_V1',evidence:{status:'RESULT_VALID',sourceSha,changesCount:1},patch:{status:'PATCH_VALID',sourceSha,requestId,changes:[{}]}}));
 const sha256=createHash('sha256').update(proposalBytes).digest('hex'),blobSha=createHash('sha1').update('blob '+proposalBytes.length+'\0').update(proposalBytes).digest('hex'),key=requestId+'/'+sourceSha+'/'+sha256;
 const issue={number:8048,repository_url:'https://api.github.com/repos/'+C,user:{id:327938088,login:'ansqhd5774-Choi'},title:'pc-job',labels:[{name:'pc-job'}],body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',requestId,sourceSha,sourceRepository,sourceBranch,operation})};
 const run={id:50302696333,run_attempt:1,repository:{id:1442936296,full_name:C},event:'issues',path:'.github/workflows/pc-job.yml',display_title:'ZGMINI PC Job issue #8048',status:'completed',conclusion:'success'};
 const report={schema:'ZGMINI_PC_RESULT_V1',controlRepository:C,operation,sourceRepository,sourceBranch,jobId:'run-50302696333-1-seat-2',requestId,seat:2,requestedSourceSha:sourceSha,actualExecutionSha:executionSha,status:'PASS',code:'DEV_PROPOSAL_LOCAL_VERIFIED',result:{status:'PASS',code:'DEV_PROPOSAL_LOCAL_VERIFIED',proposal:{status:'PROPOSAL_STORED',sha256,bytes:proposalBytes.length,proposalOnly:true}},returnContract:{status:'COMPLETE',executionStatusUnchanged:true},reportTransfer:{status:'TECHNICAL_EVIDENCE'},startedAt:'2026-12-18T00:00:00Z',finishedAt:'2026-12-18T00:01:00Z'};
 const delivery={status:'DELIVERED',code:'DEV_PRIVATE_DELIVERY_VERIFIED',repository:P,proposalOnly:true,requestId,sourceSha,sha256,blobSha,bytes:proposalBytes.length,path:'cline-development/'+key+'.json'};
 const receipt={status:'REOBSERVED',productionAuthenticated:false,key,issueNumber:8048,runId:run.id,receiptId:'gmail:fixture',evidenceSha256:'c'.repeat(64)};
 return {issue,run,report,proposalBytes,delivery,receipt,executionSha};
}
test('bind exact proposal and receipt without asserting production authentication',()=>{const r=bindProposalJob(fixture());assert.equal(r.status,'BOUND');assert.equal(r.productionAuthenticated,false);});
for(const [name,mutate,code] of [
 ['wrong owner',f=>f.issue.user.id=1,'ISSUE_INVALID'],
 ['wrong run issue',f=>f.run.display_title='ZGMINI PC Job issue #8049','RUN_INVALID'],
 ['wrong run attempt',f=>f.run.run_attempt=2,'EXECUTION_MISMATCH'],
 ['wrong workflow',f=>f.run.path='other.yml','RUN_INVALID'],
 ['wrong source',f=>f.report.requestedSourceSha='f'.repeat(40),'EXECUTION_MISMATCH'],
 ['wrong proposal bytes',f=>f.proposalBytes[0]^=1,'DIGEST_MISMATCH'],
 ['wrong receipt key',f=>f.receipt.key='other','RECEIPT_JOB_MISMATCH'],
 ['wrong receipt run',f=>f.receipt.runId=1,'RECEIPT_JOB_MISMATCH'],
 ['wrong receipt issue',f=>f.receipt.issueNumber=1,'RECEIPT_JOB_MISMATCH'],
 ['unsupported operation',f=>f.issue.body=f.issue.body.replace('cline-development-proposal','cline-development-isolated-verify'),'REQUEST_INVALID']
])test(name,()=>{const f=fixture();mutate(f);assert.equal(bindProposalJob(f).code,code);});
