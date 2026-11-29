import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observePublicWriterB} from '../agent-handoff/public-writer-b-failure-observe.mjs';
const fixture=()=>{
 const repository={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088,login:'ansqhd5774-Choi'}};
 const run={id:123,workflow_id:456,name:'ZGMINI Approved Writer B Source Overlay Once',path:'.github/workflows/pc-writer-b-source-once.yml',event:'issues',status:'completed',conclusion:'failure',run_attempt:1,head_sha:'a'.repeat(40),head_branch:'main',actor:{id:327938088,login:'ansqhd5774-Choi'},repository,head_repository:structuredClone(repository)};
 return {event:{action:'completed',repository,workflow_run:run},env:{GITHUB_REPOSITORY:repository.full_name,GITHUB_EVENT_NAME:'workflow_run',GITHUB_REF:'refs/heads/main',ZGMINI_OBSERVER_RUNNER_ENV:'github-hosted'},getWorkflow:async()=>({id:456,path:run.path,name:run.name,state:'active'}),getRun:async()=>structuredClone(run),getJobs:async()=>[{name:'writer-source-approved-b',conclusion:'failure',steps:[{name:'Create-only sanitized result and originating Issue comment',conclusion:'success'}]}]};
};
test('reporter completion requires receipt, never incident authorization',async()=>{const x=await observePublicWriterB(fixture());assert.equal(x.state,'RECEIPT_VERIFICATION_REQUIRED');assert.equal(x.incidentAuthorized,false);assert.equal(x.automaticPcRetries,0)});
test('skipped source and skipped reporter are distinct',async()=>{for(const [jobs,state] of [[[{name:'writer-source-approved-b',conclusion:'skipped'}],'SOURCE_JOB_SKIPPED'],[[{name:'writer-source-approved-b',conclusion:'failure',steps:[{name:'Create-only sanitized result and originating Issue comment',conclusion:'skipped'}]}],'REPORTER_SKIPPED_UNVERIFIED']])assert.equal((await observePublicWriterB({...fixture(),getJobs:async()=>jobs})).state,state)});
test('rerun and forged workflow/run origin fail closed before reads',async()=>{for(const mutate of [x=>x.event.workflow_run.run_attempt=2,x=>x.event.workflow_run.actor.login='attacker',x=>x.event.workflow_run.head_repository.full_name='attacker/fork',x=>x.event.workflow_run.head_repository.private=true,x=>x.event.workflow_run.repository.owner.login='attacker',x=>x.event.workflow_run.head_branch='feature']){const x=fixture();mutate(x);let reads=0;assert.equal((await observePublicWriterB({...x,getWorkflow:async()=>{reads++;return x.getWorkflow()}})).state,'EVIDENCE_UNVERIFIED');assert.equal(reads,0)}assert.equal((await observePublicWriterB({...fixture(),getWorkflow:async()=>({id:999})})).state,'EVIDENCE_UNVERIFIED')});

import {classifyWriterBReceipt} from '../agent-handoff/public-writer-b-failure-observe.mjs';
test('rejection receipt is distinct from installation failure and duplicate is denied',()=>{
 const body='<!-- zgmini-writer-b-request-rejected:123 -->\nWriter B request: **REJECTED_BEFORE_PC** (WRITER_B_REQUEST_CONTRACT_STOP)\nPC_INSTALL: NOT_EXECUTED; RESULT_PAIR: NOT_CREATED_INVALID_REQUEST\nRUN_ID: 123; RETRY: NO_REEXECUTE\n';
 const c={user:{login:'github-actions[bot]',id:42,type:'Bot'},issue_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4135',body};
 const x={comments:[c],runId:123,issueNumber:4135,botId:42};
 assert.equal(classifyWriterBReceipt(x).state,'REJECTION_RECEIPT_OBSERVED');
 assert.equal(classifyWriterBReceipt(x).incidentAuthorized,false);
 assert.equal(classifyWriterBReceipt({...x,comments:[c,c]}).state,'EVIDENCE_UNVERIFIED');
 assert.equal(classifyWriterBReceipt({...x,botId:43}).state,'EVIDENCE_UNVERIFIED');
});

import {verifyWriterBPublicPair} from '../agent-handoff/public-writer-b-failure-observe.mjs';
import {createHash} from 'node:crypto';
test('pair consistency is not provenance and altered bytes are rejected',()=>{
 const requestId='12345678-1234-4234-8234-123456789abc',runId=123;
 const manifestBytes=JSON.stringify({schema:'ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1',status:'APPROVED_B',scope:'PC_WRITER_APPROVED_FILE_OVERLAY_ONLY',runCount:1,sourceRepository:'ansqhd5774-Choi/zgmini',candidateSourceSha:'a'.repeat(40)});
 const j={schema:'ZGMINI_PC_WRITER_SOURCE_B_RESULT_V1',requestId,runId:String(runId),status:'WRITER_B_PREFLIGHT_STOP',code:'WRITER_B_TEST_STOP',retry:'READ_ONLY_RECONCILE_NO_REEXECUTE'};
 const txtBytes=['REQUEST_ID='+requestId,'RUN_ID='+runId,'STATUS='+j.status,'CODE='+j.code,'RETRY='+j.retry].join('\n');
 const x={requestId,runId,manifestBytes,manifestSha256:createHash('sha256').update(manifestBytes).digest('hex'),jsonBytes:JSON.stringify(j),txtBytes};
 assert.equal(verifyWriterBPublicPair(x).state,'PAIR_CONSISTENT_PROVENANCE_REQUIRED');
 assert.equal(verifyWriterBPublicPair(x).incidentAuthorized,false);
 assert.equal(verifyWriterBPublicPair({...x,manifestBytes:manifestBytes+' '}).state,'EVIDENCE_UNVERIFIED');
 assert.equal(verifyWriterBPublicPair({...x,txtBytes:txtBytes+'\nRUN_ID=123'}).state,'EVIDENCE_UNVERIFIED');
});

import {createWriterBReadPorts,observeWriterBWithGithub} from '../agent-handoff/public-writer-b-read-ports.mjs';
test('authenticated API run with branch/actor/head-repository drift is rejected',async()=>{for(const change of [r=>{r.head_branch='feature'},r=>{r.actor.login='attacker'},r=>{r.head_repository.private=true},r=>{r.head_repository.full_name='attacker/fork'}]){const x=fixture(),run=await x.getRun();change(run);assert.equal((await observePublicWriterB({...x,getRun:async()=>run})).state,'EVIDENCE_UNVERIFIED')}});
test('Writer B adapter uses exact attempt and complete job inventory',async()=>{
 const x=fixture(),calls=[];
 const result=await observeWriterBWithGithub({event:x.event,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl:async(url,o)=>{
 calls.push(url);assert.equal(o.method,'GET');assert.equal(o.redirect,'error');
 return {ok:true,json:async()=>url.endsWith('pc-writer-b-source-once.yml')?x.getWorkflow():url.endsWith('per_page=100')?{total_count:1,jobs:await x.getJobs()}:x.getRun()};
 }});
 assert.equal(result.state,'RECEIPT_VERIFICATION_REQUIRED');assert.equal(calls.length,3);
 assert.ok(calls[2].endsWith('/runs/123/attempts/1/jobs?per_page=100'));
 const p=createWriterBReadPorts({token:'fixture',fetchImpl:async()=>({ok:true,json:async()=>({total_count:2,jobs:[]})})});
 await assert.rejects(p.getJobs(123,1),/JOBS_INCOMPLETE/);
 assert.throws(()=>p.getRun(123,2),/RUN_SCOPE_DENIED/);
});

test('Writer B workflow_run gate requires exact public Owner main-branch run',()=>{
 const yml=readFileSync(new URL('../.github/workflows/public-writer-b-run-observation.yml',import.meta.url),'utf8');
 for(const required of [
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  'github.event.workflow_run.repository.id == 1442936296',
  'github.event.workflow_run.repository.full_name == github.repository',
  'github.event.workflow_run.repository.private == false',
  'github.event.workflow_run.head_repository.full_name == github.repository',
  'github.event.workflow_run.head_repository.private == false',
  'github.event.workflow_run.actor.id == 327938088',
  "github.event.workflow_run.actor.login == 'ansqhd5774-Choi'",
  "github.event.workflow_run.event == 'issues'",
  'github.event.workflow_run.run_attempt == 1',
  "github.event.workflow_run.head_branch == 'main'",
  "github.ref == 'refs/heads/main'",
  'actions: read','contents: read'
 ]) assert.ok(yml.includes(required),required);
 assert.doesNotMatch(yml,/contents: write|issues: write|self-hosted|workflow_dispatch:/);
});
