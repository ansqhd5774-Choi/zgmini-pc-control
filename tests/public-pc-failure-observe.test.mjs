import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observePcFailure,classifyPublicPcSummary} from '../agent-handoff/public-pc-failure-observe.mjs';
import {createPublicPcReadPorts,observeWithGithub} from '../agent-handoff/public-pc-failure-read-ports.mjs';
const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088,login:'ansqhd5774-Choi'}};
const jobs=()=>[{name:'approved-pc-job',status:'completed',conclusion:'skipped'},{name:'public-approved-a',status:'completed',conclusion:'skipped'},{name:'public-readonly-intake',status:'completed',conclusion:'success'}];
const fixture=()=>({getWorkflow:async()=>({id:456,path:'.github/workflows/pc-job.yml',name:'ZGMINI PC Job',state:'active'}),getJobs:async()=>jobs(),event:{action:'completed',repository:structuredClone(repo),workflow_run:{id:123,run_attempt:1,workflow_id:456,name:'ZGMINI PC Job',path:'.github/workflows/pc-job.yml',event:'issues',status:'completed',conclusion:'success',actor:{id:327938088,login:'ansqhd5774-Choi'},repository:structuredClone(repo),head_repository:structuredClone(repo),head_branch:'main',head_sha:'a'.repeat(40)}},env:{GITHUB_REPOSITORY:repo.full_name,GITHUB_EVENT_NAME:'workflow_run',GITHUB_REF:'refs/heads/main',ZGMINI_OBSERVER_RUNNER_ENV:'github-hosted'}});
test('exact public run observes all source job outcomes without authorizing PC writes',async()=>{const x=fixture();const result=await observePcFailure({...x,getRun:async(id,attempt)=>{assert.equal(id,123);assert.equal(attempt,1);return structuredClone(x.event.workflow_run)}});assert.equal(result.state,'PUBLIC_READONLY_ONLY');assert.equal(result.jobOutcomes['public-readonly-intake'],'success');assert.equal(result.jobOutcomes['public-approved-a'],'skipped');assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0);assert.equal(result.automaticPcRetries,0)});
test('all three source jobs skipped is explicitly distinguished',async()=>{const x=fixture();const r=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>jobs().map(j=>({...j,conclusion:'skipped'}))});assert.equal(r.state,'SOURCE_JOBS_ALL_SKIPPED')});
test('public A job success is observed but never interpreted as installation proof',async()=>{const x=fixture();const r=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>jobs().map(j=>j.name==='public-approved-a'?{...j,conclusion:'success'}:j)});assert.equal(r.state,'PUBLIC_A_JOB_RAN');assert.equal(r.incidentAuthorized,false)});
test('untrusted events stop before API read',async()=>{for(const mutate of [x=>x.event.repository.id++,x=>x.event.workflow_run.actor.id++,x=>x.event.workflow_run.actor.login='attacker',x=>x.event.workflow_run.head_repository.id++,x=>x.event.workflow_run.head_repository.full_name='attacker/fork',x=>x.event.workflow_run.head_repository.private=true,x=>x.event.workflow_run.head_branch='feature',x=>x.event.workflow_run.repository.owner.login='attacker',x=>x.event.workflow_run.run_attempt=2,x=>x.env.ZGMINI_OBSERVER_RUNNER_ENV='self-hosted',x=>x.event.workflow_run.path='other.yml']){const x=fixture();mutate(x);let reads=0;assert.equal((await observePcFailure({...x,getRun:async()=>{reads++}})).state,'EVIDENCE_UNVERIFIED');assert.equal(reads,0)}});
test('live run mismatch or API failure fails closed',async()=>{for(const getRun of [async()=>{throw Error('network')},async()=>({...fixture().event.workflow_run,run_attempt:2}),async()=>({...fixture().event.workflow_run,head_branch:'feature'}),async()=>({...fixture().event.workflow_run,actor:{id:327938088,login:'attacker'}}),async()=>({...fixture().event.workflow_run,head_repository:{...repo,private:true}}),async()=>({...fixture().event.workflow_run,conclusion:'failure'})])assert.equal((await observePcFailure({...fixture(),getRun})).state,'EVIDENCE_UNVERIFIED')});
test('redacted public summary never authorizes incident even when failure',()=>{const context={runId:123,attempt:1,seat:5};const report={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-5',seat:5,status:'FAIL',code:'PUBLIC_RESULT_CODE_REDACTED',reportTransfer:{status:'SUMMARY_ONLY',code:'PUBLIC_REPOSITORY_REDACTED'}};assert.equal(classifyPublicPcSummary(report,context).state,'PUBLIC_SUMMARY_ONLY');assert.equal(classifyPublicPcSummary(report,context).incidentAuthorized,false);assert.equal(classifyPublicPcSummary({...report,seat:4},context).state,'EVIDENCE_UNVERIFIED')});
test('independent workflow registration mismatch stops run lookup',async()=>{const x=fixture();let reads=0;const result=await observePcFailure({...x,getWorkflow:async()=>({id:999,path:'.github/workflows/pc-job.yml',name:'ZGMINI PC Job',state:'active'}),getRun:async()=>{reads++}});assert.equal(result.state,'EVIDENCE_UNVERIFIED');assert.equal(reads,0)});
test('live adapter reads exact workflow, run and complete three-job inventory with GET only',async()=>{const x=fixture(),calls=[];const result=await observeWithGithub({...x,env:{...x.env,GITHUB_TOKEN:'fixture-token'},fetchImpl:async(url,options)=>{calls.push(url);assert.equal(options.method,'GET');assert.equal(options.redirect,'error');return {ok:true,json:async()=>url.endsWith('pc-job.yml')?await x.getWorkflow():url.endsWith('/jobs?per_page=100')?{total_count:3,jobs:jobs()}:x.event.workflow_run}}});assert.equal(result.state,'PUBLIC_READONLY_ONLY');assert.deepEqual(calls,['https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/workflows/pc-job.yml','https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/runs/123/attempts/1','https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/runs/123/attempts/1/jobs?per_page=100'])});
test('job inventory is exact and complete',async()=>{const x=fixture();let reads=0;const result=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>{reads++;return jobs().slice(0,2)}});assert.equal(result.state,'EVIDENCE_UNVERIFIED');assert.equal(reads,1)});
test('read ports reject arbitrary workflow and invalid run paths',()=>{const p=createPublicPcReadPorts({token:'fixture-token',fetchImpl:()=>{throw Error('unexpected fetch')}});assert.throws(()=>p.getWorkflow('other.yml'),/SCOPE_DENIED/);assert.throws(()=>p.getRun('../issues',1),/SCOPE_DENIED/)});

test('workflow_run observer gate requires exact public main-branch Owner run and first attempt',()=>{
 const yml=readFileSync(new URL('../.github/workflows/public-pc-failure-run-observation.yml',import.meta.url),'utf8');
 for(const required of [
  "github.event.repository.private == false",
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  'github.event.workflow_run.repository.id == 1442936296',
  "github.event.workflow_run.repository.full_name == github.repository",
  'github.event.workflow_run.repository.private == false',
  'github.event.workflow_run.head_repository.id == 1442936296',
  'github.event.workflow_run.head_repository.full_name == github.repository',
  'github.event.workflow_run.head_repository.private == false',
  'github.event.workflow_run.actor.id == 327938088',
  "github.event.workflow_run.actor.login == 'ansqhd5774-Choi'",
  "github.event.workflow_run.event == 'issues'",
  "github.event.workflow_run.head_branch == 'main'",
  'github.event.workflow_run.run_attempt == 1',
  "github.ref == 'refs/heads/main'",
  'actions: read',
  'contents: read'
 ]) assert.ok(yml.includes(required),required);
 assert.doesNotMatch(yml,/contents: write|issues: write|self-hosted|workflow_dispatch/);
});
