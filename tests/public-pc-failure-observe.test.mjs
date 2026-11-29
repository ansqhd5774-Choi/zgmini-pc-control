import test from 'node:test';
import assert from 'node:assert/strict';
import {observePcFailure} from '../agent-handoff/public-pc-failure-observe.mjs';
const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088}};
const fixture=()=>({getWorkflow:async()=>({id:456,path:'.github/workflows/pc-job.yml',name:'ZGMINI PC Job',state:'active'}),event:{action:'completed',repository:structuredClone(repo),workflow_run:{id:123,run_attempt:1,workflow_id:456,name:'ZGMINI PC Job',path:'.github/workflows/pc-job.yml',event:'issues',status:'completed',conclusion:'failure',actor:{id:327938088},repository:structuredClone(repo),head_repository:{id:repo.id},head_sha:'a'.repeat(40)}},env:{GITHUB_REPOSITORY:repo.full_name,GITHUB_EVENT_NAME:'workflow_run',GITHUB_REF:'refs/heads/main',ZGMINI_OBSERVER_RUNNER_ENV:'github-hosted'}});
test('exact public run observation never authorizes PC writes',async()=>{const x=fixture();const result=await observePcFailure({...x,getRun:async(id,attempt)=>{assert.equal(id,123);assert.equal(attempt,1);return structuredClone(x.event.workflow_run)}});assert.equal(result.state,'RUN_OBSERVED_ONLY');assert.equal(result.pcOperationalWrites,0);assert.equal(result.automaticPcRetries,0)});
test('untrusted events stop before API read',async()=>{for(const mutate of [x=>x.event.repository.id++,x=>x.event.workflow_run.actor.id++,x=>x.event.workflow_run.head_repository.id++,x=>x.env.ZGMINI_OBSERVER_RUNNER_ENV='self-hosted',x=>x.event.workflow_run.path='other.yml']){const x=fixture();mutate(x);let reads=0;assert.equal((await observePcFailure({...x,getRun:async()=>{reads++}})).state,'EVIDENCE_UNVERIFIED');assert.equal(reads,0)}});
test('live run mismatch or API failure fails closed',async()=>{for(const getRun of [async()=>{throw Error('network')},async()=>({...fixture().event.workflow_run,run_attempt:2}),async()=>({...fixture().event.workflow_run,conclusion:'success'})])assert.equal((await observePcFailure({...fixture(),getRun})).state,'EVIDENCE_UNVERIFIED')});

import {classifyPublicPcSummary} from '../agent-handoff/public-pc-failure-observe.mjs';
test('redacted public summary never authorizes incident even when failure',()=>{
 const context={runId:123,attempt:1,seat:5};
 const report={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-5',seat:5,status:'FAIL',code:'PUBLIC_RESULT_CODE_REDACTED',reportTransfer:{status:'SUMMARY_ONLY',code:'PUBLIC_REPOSITORY_REDACTED'}};
 assert.equal(classifyPublicPcSummary(report,context).state,'PUBLIC_SUMMARY_ONLY');
 assert.equal(classifyPublicPcSummary(report,context).incidentAuthorized,false);
 assert.equal(classifyPublicPcSummary({...report,seat:4},context).state,'EVIDENCE_UNVERIFIED');
});

test('independent workflow registration mismatch stops run lookup',async()=>{const x=fixture();let reads=0;const result=await observePcFailure({...x,getWorkflow:async()=>({id:999,path:'.github/workflows/pc-job.yml',name:'ZGMINI PC Job',state:'active'}),getRun:async()=>{reads++}});assert.equal(result.state,'EVIDENCE_UNVERIFIED');assert.equal(reads,0)});

import {createPublicPcReadPorts,observeWithGithub} from '../agent-handoff/public-pc-failure-read-ports.mjs';
test('live adapter uses fixed GET endpoints and rejects redirects',async()=>{
 const x=fixture(),calls=[];
 const result=await observeWithGithub({...x,env:{...x.env,GITHUB_TOKEN:'fixture-token'},fetchImpl:async(url,options)=>{
 calls.push(url);assert.equal(options.method,'GET');assert.equal(options.redirect,'error');
 return {ok:true,json:async()=>url.endsWith('pc-job.yml')?await x.getWorkflow():x.event.workflow_run};
 }});
 assert.equal(result.state,'RUN_OBSERVED_ONLY');
 assert.deepEqual(calls,['https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/workflows/pc-job.yml','https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/runs/123/attempts/1']);
});
test('read ports reject arbitrary workflow and invalid run paths',()=>{
 const p=createPublicPcReadPorts({token:'fixture-token',fetchImpl:()=>{throw Error('unexpected fetch')}});
 assert.throws(()=>p.getWorkflow('other.yml'),/SCOPE_DENIED/);
 assert.throws(()=>p.getRun('../issues',1),/SCOPE_DENIED/);
});
