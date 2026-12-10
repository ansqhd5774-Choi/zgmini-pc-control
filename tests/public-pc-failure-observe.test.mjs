import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observePcFailure,classifyPublicPcSummary,planGuardObservation} from '../agent-handoff/public-pc-failure-observe.mjs';
import {createPublicPcReadPorts,observeWithGithub,verifySourceRunContract,reportGuardObservation} from '../agent-handoff/public-pc-failure-read-ports.mjs';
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

test('workflow_run observer gate requires exact public main-branch Owner run and first attempt',()=>{const yml=readFileSync(new URL('../.github/workflows/public-pc-failure-run-observation.yml',import.meta.url),'utf8');for(const required of ["github.event.repository.private == false",'github.event.repository.id == 1442936296','github.event.repository.owner.id == 327938088','github.event.workflow_run.repository.id == 1442936296','github.event.workflow_run.repository.full_name == github.repository','github.event.workflow_run.repository.private == false','github.event.workflow_run.head_repository.id == 1442936296','github.event.workflow_run.head_repository.full_name == github.repository','github.event.workflow_run.head_repository.private == false','github.event.workflow_run.actor.id == 327938088',"github.event.workflow_run.actor.login == 'ansqhd5774-Choi'","github.event.workflow_run.event == 'issues'","github.event.workflow_run.head_branch == 'main",'github.event.workflow_run.run_attempt == 1',"github.ref == 'refs/heads/main'"])assert.ok(yml.includes(required),required);assert.doesNotMatch(yml,/contents: write|issues: write|self-hosted|workflow_dispatch/);});

test('verified guard failure is distinguished from other job failures without authorizing writes',async()=>{const x=fixture();const guard={name:'Verify pinned installed Public A Controller before all host actions',status:'completed',conclusion:'failure'};for(const [steps,expected] of [[[guard],'PUBLIC_A_CONTROLLER_GUARD_FAILED'],[[],'SOURCE_JOB_FAILURE_OR_CANCELLED'],[[guard,guard],'SOURCE_JOB_FAILURE_OR_CANCELLED'],[[{...guard,conclusion:'success'}],'SOURCE_JOB_FAILURE_OR_CANCELLED']]){const result=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>jobs().map(j=>j.name==='public-approved-a'?{...j,conclusion:'failure',steps}:j)});assert.equal(result.state,expected);assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0);assert.equal(result.automaticPcRetries,0)}});

test('run title correlation requires matching live metadata and never authorizes writes',async()=>{for(const [eventTitle,liveTitle,expected] of [['ZGMINI PC Job issue #5137','ZGMINI PC Job issue #5137',5137],['ZGMINI PC Job issue #5137','ZGMINI PC Job issue #5138',null],['ZGMINI PC Job issue #9007199254740992','ZGMINI PC Job issue #9007199254740992',null],['other #5137','other #5137',null]]){const x=fixture();x.event.workflow_run.display_title=eventTitle;const result=await observePcFailure({...x,getRun:async()=>({...x.event.workflow_run,display_title:liveTitle})});assert.equal(result.sourceIssueCandidate,expected);assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0)}});

test('guard failure checks current source issue identity without granting write authority',async()=>{const x=fixture();x.event.workflow_run.display_title='ZGMINI PC Job issue #123';x.event.workflow_run.created_at='2026-12-01T12:00:00Z';const issue={number:123,repository_url:'https://api.github.com/repos/'+repo.full_name,user:repo.owner,title:'pc-job',labels:[{name:'pc-job'}],created_at:'2026-12-01T11:00:00Z'};for(const [value,expected] of [[issue,true],[{...issue,user:{...issue.user,id:9}},false],[{...issue,number:124},false],[{...issue,pull_request:{}},false],[{...issue,labels:[]},false],[{...issue,created_at:'2026-12-01T13:00:00Z'},false]]){const result=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>jobs().map(j=>j.name==='public-approved-a'?{...j,conclusion:'failure',steps:[{name:'Verify pinned installed Public A Controller before all host actions',status:'completed',conclusion:'failure'}]}:j),getIssue:async n=>{assert.equal(n,123);return value}});assert.equal(result.sourceIssueVerified,expected);assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0)}});

test('guard observation candidate is separate from execution receipt and deduplicated',()=>{const r={state:'PUBLIC_A_CONTROLLER_GUARD_FAILED',sourceIssueVerified:true,sourceIssueCandidate:123,runId:456,attempt:1};const p=planGuardObservation(r,[]);assert.equal(p.state,'OBSERVATION_CANDIDATE');assert.equal(p.writeAuthorized,false);assert.equal(planGuardObservation(r,[{body:p.marker,user:{login:'github-actions[bot]'}}]).state,'OBSERVATION_PRESENT');assert.equal(planGuardObservation(r,[{body:p.marker,user:{login:'other'}}]).state,'OBSERVATION_CONFLICT');assert.equal(planGuardObservation({...r,sourceIssueVerified:false},[]).state,'OBSERVATION_UNVERIFIED');assert.equal(planGuardObservation(r,Array(800).fill({})).state,'OBSERVATION_UNVERIFIED')});

test('comment inventory port is numeric, bounded and GET only',async()=>{const calls=[];const p=createPublicPcReadPorts({token:'fixture',fetchImpl:async(url,opts)=>{calls.push(url);assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');return {ok:true,json:async()=>[]}}});assert.deepEqual(await p.getComments(123),[]);await assert.rejects(()=>p.getComments('123/other'));await assert.rejects(()=>p.getComments(0));assert.deepEqual(calls,['https://api.github.com/repos/'+repo.full_name+'/issues/123/comments?per_page=100'])});
test('live guard observation reads comments only after verified issue and fails closed on read error',async()=>{const x=fixture();const run=x.event.workflow_run;run.display_title='ZGMINI PC Job issue #123';run.created_at='2026-12-01T12:00:00Z';const issue={number:123,repository_url:'https://api.github.com/repos/'+repo.full_name,user:repo.owner,title:'pc-job',labels:[{name:'pc-job'}],created_at:'2026-12-01T11:00:00Z'};for(const mode of ['empty','error','full','invalidIssue']){let reads=0;const result=await observeWithGithub({...x,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl:async(url,opts)=>{assert.equal(opts.method,'GET');if(url.includes('/comments?')){reads++;if(mode==='error')throw Error('network');return {ok:true,json:async()=>mode==='full'?Array(100).fill({}):[]}}return {ok:true,json:async()=>url.endsWith('pc-job.yml')?await x.getWorkflow():url.includes('/jobs?')?{total_count:3,jobs:jobs().map(j=>j.name==='public-approved-a'?{...j,conclusion:'failure',steps:[{name:'Verify pinned installed Public A Controller before all host actions',status:'completed',conclusion:'failure'}]}:j)}:url.endsWith('/issues/123')?{...issue,number:mode==='invalidIssue'?124:123}:run}}});assert.equal(reads,mode==='invalidIssue'?0:1);assert.equal(result.observation?.state,mode==='invalidIssue'?undefined:mode==='empty'?'OBSERVATION_CANDIDATE':'OBSERVATION_UNVERIFIED');assert.equal(result.incidentAuthorized,false)}});

test('comment inventory paginates and rejects duplicate IDs or exhausted budget',async()=>{for(const mode of ['complete','duplicate','exhausted']){let page=0;const p=createPublicPcReadPorts({token:'fixture',fetchImpl:async(url,opts)=>{assert.equal(opts.method,'GET');page++;const rows=mode==='complete'&&page===2?[{id:101}]:Array.from({length:100},(_,i)=>({id:(mode==='duplicate'?0:(page-1)*100)+i+1}));return {ok:true,json:async()=>rows}}});if(mode==='complete'){assert.equal((await p.getComments(123)).length,101);assert.equal(page,2)}else{await assert.rejects(()=>p.getComments(123),/COMMENTS_INCOMPLETE/);assert.equal(page,mode==='duplicate'?2:8)}}});

test('aggregate read deadline stops further API calls and late response',async()=>{let clock=0,calls=0;const p=createPublicPcReadPorts({token:'fixture',now:()=>clock,fetchImpl:async()=>{calls++;return {ok:true,json:async()=>{clock+=30000;return {}}}}});await p.getIssue(1);await p.getIssue(1);await assert.rejects(()=>p.getIssue(1),/READ_DEADLINE_EXCEEDED/);await assert.rejects(()=>p.getIssue(1),/READ_DEADLINE_EXCEEDED/);assert.equal(calls,3)});

test('observer concurrency is scoped to source run and attempt without cancelling active work',()=>{const wf=readFileSync(new URL('../.github/workflows/public-pc-failure-run-observation.yml',import.meta.url),'utf8');assert.ok(wf.includes('group: public-pc-guard-observation-${{ github.event.workflow_run.id }}-${{ github.event.workflow_run.run_attempt }}'));assert.match(wf,/cancel-in-progress: false/)});

test('source run correlation contract requires exact unique top-level expression',()=>{const line="run-name: 'ZGMINI PC Job issue #${{ github.event.issue.number }}'";assert.equal(verifySourceRunContract(line+'\nname: ZGMINI PC Job'),true);for(const s of ['',line+'\n'+line,'  '+line,line.replace('issue.number','issue.title')])assert.equal(verifySourceRunContract(s),false)});
test('source workflow GET is pinned to exact revision',async()=>{const sha='a'.repeat(40),calls=[];const p=createPublicPcReadPorts({token:'fixture',fetchImpl:async(url,opts)=>{calls.push(url);assert.equal(opts.method,'GET');return {ok:true,json:async()=>({type:'file',path:'.github/workflows/pc-job.yml',encoding:'base64',content:Buffer.from('name: test').toString('base64')})}}});assert.equal(await p.getSourceWorkflow(sha),'name: test');await assert.rejects(()=>p.getSourceWorkflow('main'));assert.deepEqual(calls,['https://api.github.com/repos/'+repo.full_name+'/contents/.github/workflows/pc-job.yml?ref='+sha])});

test('report entry point reobserves source and never retries ambiguous POST',async()=>{for(const mode of ['success','unknown','unverified','existing']){const x=fixture(),run=x.event.workflow_run;run.display_title='ZGMINI PC Job issue #123';run.created_at='2026-12-01T12:00:00Z';let posts=0;const result=await reportGuardObservation({...x,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl:async(url,opts)=>{if(opts.method==='POST'){posts++;assert.ok(url.endsWith('/issues/123/comments'));if(mode==='unknown')throw Error('network');return {status:201,json:async()=>({id:1,user:{login:'github-actions[bot]'},body:JSON.parse(opts.body).body})}}return {ok:true,json:async()=>url.endsWith('pc-job.yml')?await x.getWorkflow():url.includes('/jobs?')?{total_count:3,jobs:jobs().map(j=>j.name==='public-approved-a'?{...j,conclusion:'failure',steps:[{name:'Verify pinned installed Public A Controller before all host actions',status:'completed',conclusion:'failure'}]}:j)}:url.endsWith('/issues/123')?{number:123,repository_url:'https://api.github.com/repos/'+repo.full_name,user:repo.owner,title:'pc-job',labels:[{name:'pc-job'}],created_at:'2026-12-01T11:00:00Z'}:url.includes('/comments?')?mode==='existing'?[{id:1,body:'<!-- zgmini-pc-guard-observation:123:1 -->',user:{login:'github-actions[bot]'}}]:[]:url.includes('/contents/')?{type:'file',path:'.github/workflows/pc-job.yml',encoding:'base64',content:Buffer.from(mode==='unverified'?'invalid':"run-name: 'ZGMINI PC Job issue #${{ github.event.issue.number }}'").toString('base64')}:run}}});assert.equal(posts,['success','unknown'].includes(mode)?1:0);assert.equal(result.state,{success:'REPORTED',unknown:'REPORT_OUTCOME_UNKNOWN',unverified:'REPORT_NOT_ELIGIBLE',existing:'ALREADY_REPORTED'}[mode])}});

test('read-only workflow_run observer uses immutable Node24 Actions without new authority',()=>{
 const yaml=readFileSync(new URL('../.github/workflows/public-pc-failure-run-observation.yml',import.meta.url),'utf8');
 for(const required of [
  'workflow_run:',
  'types: [completed]',
  'runs-on: ubuntu-24.04',
  'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  'actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444',
  'persist-credentials: false',
  "node-version: '22'",
  'package-manager-cache: false',
  'github.event.workflow_run.run_attempt == 1',
  'github.event.workflow_run.head_branch == \'main\''
 ])assert.ok(yaml.includes(required),'required contract: '+required);
 for(const forbidden of [
  'actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
  'actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020',
  'self-hosted','contents: write','actions: write','issues: write'
 ])assert.ok(!yaml.includes(forbidden),'forbidden contract: '+forbidden);
});

 test('observer diagnostics preserve closed gates and suppress arbitrary error details',async()=>{const x=fixture();for(const [patch,stage,code] of [[{event:{}},'EVENT_VALIDATION','EVIDENCE_UNVERIFIED'],[{getWorkflow:async()=>{throw Error('secret fixture')}},'WORKFLOW_LOOKUP','EVIDENCE_UNVERIFIED'],[{getWorkflow:async()=>({id:0})},'WORKFLOW_IDENTITY','EVIDENCE_UNVERIFIED'],[{getRun:async()=>{throw Error('API_RESOURCE_NOT_FOUND')}},'RUN_LOOKUP','API_RESOURCE_NOT_FOUND'],[{getRun:async()=>({})},'RUN_IDENTITY','EVIDENCE_UNVERIFIED'],[{getJobs:async()=>{throw Error('JOBS_INCOMPLETE')}},'JOB_LOOKUP','JOBS_INCOMPLETE'],[{getJobs:async()=>[]},'JOB_CONTRACT','EVIDENCE_UNVERIFIED']]){const r=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,...patch});assert.equal(r.state,'EVIDENCE_UNVERIFIED');assert.equal(r.failureStage,stage);assert.equal(r.failureCode,code);assert.equal(r.incidentAuthorized,false);assert.equal(r.pcOperationalWrites,0);assert.equal(r.automaticPcRetries,0);assert.ok(!JSON.stringify(r).includes('secret fixture'));}});
 test('observer reports allowlisted HTTP failures without response body or retry',async()=>{for(const [status,code] of [[401,'API_AUTHENTICATION_FAILED'],[403,'API_ACCESS_DENIED'],[404,'API_RESOURCE_NOT_FOUND'],[429,'API_RATE_LIMITED'],[500,'API_READ_UNAVAILABLE']]){const x=fixture();let calls=0;const r=await observeWithGithub({...x,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl:async()=>{calls++;return {ok:false,status,json:async()=>{throw Error('must not read body')}}}});assert.equal(r.failureStage,'WORKFLOW_LOOKUP');assert.equal(r.failureCode,code);assert.equal(calls,1);assert.equal(r.incidentAuthorized,false);}});

test('actual #5340 dynamic run name preserves static workflow identity and all-skipped result',async()=>{for(const names of [['dynamic','dynamic'],['static','dynamic'],['dynamic','static']]){const x=fixture(),title='ZGMINI PC Job issue #5340';const run={...x.event.workflow_run,id:46762306322,workflow_id:404502862,conclusion:'skipped',head_sha:'86607b461e17f55554e474d5ab4e8405826f5ef3',display_title:title};x.event.workflow_run={...run,name:names[0]==='dynamic'?title:'ZGMINI PC Job'};const result=await observePcFailure({...x,getWorkflow:async()=>({...await x.getWorkflow(),id:404502862}),getRun:async()=>({...run,name:names[1]==='dynamic'?title:'ZGMINI PC Job'}),getJobs:async()=>jobs().map(j=>({...j,conclusion:'skipped'}))});assert.equal(result.state,'SOURCE_JOBS_ALL_SKIPPED');assert.equal(result.sourceIssueCandidate,5340);assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0);}});
test('dynamic names reject mismatched titles, unsafe integers, arbitrary names and wrong workflow registration',async()=>{const title='ZGMINI PC Job issue #5340';for(const [eventName,eventTitle,liveName,liveTitle,workflowName] of [[title,title,title,'ZGMINI PC Job issue #5341','ZGMINI PC Job'],[title,title,'ZGMINI PC Job issue #5341','ZGMINI PC Job issue #5341','ZGMINI PC Job'],['ZGMINI PC Job issue #9007199254740992','ZGMINI PC Job issue #9007199254740992',title,title,'ZGMINI PC Job'],['other',title,title,title,'ZGMINI PC Job'],[title,title,title,title,title]]){const x=fixture();Object.assign(x.event.workflow_run,{name:eventName,display_title:eventTitle});const result=await observePcFailure({...x,getWorkflow:async()=>({...await x.getWorkflow(),name:workflowName}),getRun:async()=>({...x.event.workflow_run,name:liveName,display_title:liveTitle})});assert.equal(result.state,'EVIDENCE_UNVERIFIED');assert.equal(result.incidentAuthorized,false);}});

test('bounded identical GET recovers only a well-formed partial job inventory',async()=>{
 for(const total of [0,1,2,3])for(let n=0;n<=Math.min(total,2);n++){
  const x=fixture(),calls=[],waits=[];
  const result=await observeWithGithub({...x,env:{...x.env,GITHUB_TOKEN:'fixture'},wait:async ms=>{waits.push(ms)},fetchImpl:async(url,opts)=>{
   assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');
   if(url.endsWith('/jobs?per_page=100')){
    calls.push(url);return {ok:true,json:async()=>calls.length===1?{total_count:total,jobs:jobs().slice(0,n)}:{total_count:3,jobs:jobs()}};
   }
   return {ok:true,json:async()=>url.endsWith('pc-job.yml')?await x.getWorkflow():x.event.workflow_run};
  }});
  assert.equal(result.state,'PUBLIC_READONLY_ONLY');assert.equal(calls.length,2);assert.equal(calls[0],calls[1]);assert.deepEqual(waits,[30000]);
  assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0);assert.equal(result.automaticPcRetries,0);
 }
});
test('persistent partial inventory fails closed with verified run identity and safe counts',async()=>{
 const x=fixture(),waits=[];let reads=0;
 const result=await observeWithGithub({...x,env:{...x.env,GITHUB_TOKEN:'fixture'},wait:async ms=>{waits.push(ms)},fetchImpl:async(url,opts)=>{
  assert.equal(opts.method,'GET');
  if(url.endsWith('/jobs?per_page=100')){reads++;return {ok:true,json:async()=>({total_count:3,jobs:jobs().slice(0,1),secret:'fixture-secret'})};}
  return {ok:true,json:async()=>url.endsWith('pc-job.yml')?await x.getWorkflow():x.event.workflow_run};
 }});
 assert.equal(reads,2);assert.deepEqual(waits,[30000]);assert.equal(result.state,'EVIDENCE_UNVERIFIED');assert.equal(result.failureCode,'JOBS_INCOMPLETE');
 assert.equal(result.runId,123);assert.equal(result.attempt,1);assert.equal(result.totalJobCount,3);assert.equal(result.returnedJobCount,1);assert.equal(result.jobLookupReads,2);
 assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0);assert.equal(result.automaticPcRetries,0);assert.ok(!JSON.stringify(result).includes('fixture-secret'));
});
test('malformed or expanded job responses never trigger a second GET',async()=>{
 const malformed=[null,{total_count:5,jobs:jobs()},{total_count:1,jobs:jobs().slice(0,2)},{total_count:'3',jobs:[]},{total_count:3,jobs:null},{total_count:3,jobs:[jobs()[0],jobs()[0]]},{total_count:3,jobs:[{...jobs()[0],name:'foreign'}]},{total_count:3,jobs:[{...jobs()[0],status:'queued'}]}];
 for(const value of malformed){
  let reads=0;const p=createPublicPcReadPorts({token:'fixture',fetchImpl:async()=>{reads++;return {ok:true,json:async()=>value}}});
  await assert.rejects(()=>p.getJobs(123,1),/JOBS_INCOMPLETE/);assert.equal(reads,1);
 }
});
test('partial job retry uses existing deadline and never retries HTTP errors',async()=>{
 let clock=0,reads=0;
 const p=createPublicPcReadPorts({token:'fixture',now:()=>clock,fetchImpl:async()=>{reads++;return {ok:true,json:async()=>{clock=90000;return {total_count:2,jobs:[]}}}}});
 await assert.rejects(()=>p.getJobs(123,1),/READ_DEADLINE_EXCEEDED/);assert.equal(reads,1);
 for(const status of [401,403,404,429,500]){
  let calls=0;const port=createPublicPcReadPorts({token:'fixture',fetchImpl:async()=>{calls++;return {ok:false,status}}});
  await assert.rejects(()=>port.getJobs(123,1));assert.equal(calls,1);
 }
});
test('unverified run identity remains redacted; complete wrong job names remain rejected',async()=>{
 const x=fixture();let reads=0;
 const bad=await observePcFailure({...x,getRun:async()=>({...x.event.workflow_run,id:999}),getJobs:async()=>{reads++;return jobs()}});
 assert.equal(bad.state,'EVIDENCE_UNVERIFIED');assert.equal(bad.runId,undefined);assert.equal(bad.attempt,undefined);assert.equal(reads,0);
 const invalid=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>jobs().map((j,i)=>i===0?{...j,name:'foreign'}:j)});
 assert.equal(invalid.state,'EVIDENCE_UNVERIFIED');assert.equal(invalid.failureStage,'JOB_CONTRACT');assert.equal(invalid.runId,123);assert.equal(invalid.incidentAuthorized,false);
});

test('intake denial is reportable even with a wrong Issue title, without relaxing guard identity',async()=>{
 const x=fixture();Object.assign(x.event.workflow_run,{display_title:'ZGMINI PC Job issue #6422',created_at:'2026-12-08T11:41:58Z',conclusion:'failure'});
 const getIssue=async()=>({number:6422,repository_url:'https://api.github.com/repos/'+repo.full_name,user:repo.owner,title:'#1883 SEC diagnostic',labels:[{name:'pc-job'}],created_at:'2026-12-08T11:41:50Z'});
 const r=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>jobs().map(j=>({...j,conclusion:j.name==='public-readonly-intake'?'failure':'skipped'})),getIssue});
 assert.equal(r.state,'PUBLIC_READONLY_INTAKE_FAILED');assert.equal(r.sourceIssueVerified,true);assert.equal(r.intakeReason,'TITLE_MISMATCH');assert.equal(r.pcOperationalWrites,0);assert.equal(r.automaticPcRetries,0);assert.equal(planGuardObservation(r,[]).marker,'<!-- zgmini-pc-intake-observation:123:1 -->');
 const other=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>jobs().map(j=>({...j,conclusion:j.name==='public-approved-a'?'failure':'skipped',steps:j.name==='public-approved-a'?[{name:'Verify pinned installed Public A Controller before all host actions',status:'completed',conclusion:'failure'}]:[]})),getIssue});assert.equal(other.sourceIssueVerified,false);
});

test('new intake state reports exactly once and does not expose the Issue body',async()=>{
 const x=fixture();Object.assign(x.event.workflow_run,{display_title:'ZGMINI PC Job issue #6422',created_at:'2026-12-08T11:41:58Z',conclusion:'failure'});let posts=0;const marker='<!-- zgmini-pc-intake-observation:123:1 -->';let existing=false;
 const fetchImpl=async(url,opts)=>{
  if(opts.method==='POST'){posts++;const body=JSON.parse(opts.body).body;assert.match(body,/INTAKE_REJECTED/);assert.match(body,/TITLE_MISMATCH/);assert.doesNotMatch(body,/secret-raw-body/);return{status:201,json:async()=>({id:1,user:{login:'github-actions[bot]'},body})};}
  const data=url.endsWith('pc-job.yml')?await x.getWorkflow():url.includes('/jobs?')?{total_count:3,jobs:jobs().map(j=>({...j,conclusion:j.name==='public-readonly-intake'?'failure':'skipped'}))}:url.endsWith('/issues/6422')?{number:6422,repository_url:'https://api.github.com/repos/'+repo.full_name,user:repo.owner,title:'bad-title',body:'secret-raw-body',labels:[{name:'pc-job'}],created_at:'2026-12-08T11:41:50Z'}:url.includes('/comments?')?(existing?[{id:1,user:{login:'github-actions[bot]'},body:marker+'\nexisting'}]:[]):url.includes('/contents/')?{type:'file',path:'.github/workflows/pc-job.yml',encoding:'base64',content:Buffer.from("run-name: 'ZGMINI PC Job issue #${{ github.event.issue.number }}'").toString('base64')}:x.event.workflow_run;
  return{ok:true,json:async()=>data};
 };
 assert.equal((await reportGuardObservation({...x,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl})).state,'REPORTED');existing=true;assert.equal((await reportGuardObservation({...x,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl})).state,'ALREADY_REPORTED');assert.equal(posts,1);
});

import {reportPcFailureEvent} from '../agent-handoff/public-pc-failure-read-ports.mjs';
test('historical observation dispatch denies unauthenticated identity before API reads',async()=>{
 let reads=0;for(const env of [{},{GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_REPOSITORY:repo.full_name,GITHUB_REF:'refs/heads/main',GITHUB_ACTOR:'foreign'}])assert.equal((await reportPcFailureEvent({event:{inputs:{source_run_id:'123',confirmation:'observe-completed-pc-run',mode:'apply'}},env,fetchImpl:async()=>{reads++}})).state,'REPORT_NOT_ELIGIBLE');assert.equal(reads,0);
});

test('authenticated historical dispatch observes the real source run; preview never writes',async()=>{
 const x=fixture(),run={...x.event.workflow_run,display_title:'ZGMINI PC Job issue #6422',created_at:'2026-12-08T11:41:58Z',conclusion:'failure'};
 const env={...x.env,GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_ACTOR_ID:'327938088',RUNNER_ENVIRONMENT:'github-hosted',GITHUB_TOKEN:'fixture',GITHUB_WORKFLOW_REF:repo.full_name+'/.github/workflows/agent-handoff-pc-failure-intake.yml@refs/heads/main'};
 for(const mode of ['preview','apply']){
  let posts=0;const event={repository:structuredClone(repo),sender:structuredClone(repo.owner),inputs:{source_run_id:'123',confirmation:'observe-completed-pc-run',mode}};
  const fetchImpl=async(url,opts)=>{
   if(opts.method==='POST'){posts++;return{status:201,json:async()=>({id:1,user:{login:'github-actions[bot]'},body:JSON.parse(opts.body).body})};}
   const value=url.endsWith('pc-job.yml')?await x.getWorkflow():url.includes('/jobs?')?{total_count:3,jobs:jobs().map(j=>({...j,conclusion:j.name==='public-readonly-intake'?'failure':'skipped'}))}:url.endsWith('/issues/6422')?{number:6422,repository_url:'https://api.github.com/repos/'+repo.full_name,user:repo.owner,title:'wrong-title',labels:[{name:'pc-job'}],created_at:'2026-12-08T11:41:50Z'}:url.includes('/comments?')?[]:url.includes('/contents/')?{type:'file',path:'.github/workflows/pc-job.yml',encoding:'base64',content:Buffer.from("run-name: 'ZGMINI PC Job issue #${{ github.event.issue.number }}'").toString('base64')}:run;
   return{ok:true,json:async()=>value};
  };
  const result=await reportPcFailureEvent({event,env,fetchImpl});assert.equal(result.state,mode==='preview'?'OBSERVATION_CANDIDATE':'REPORTED');assert.equal(posts,mode==='preview'?0:1);
 }
});

test('job metadata recheck waits only within remaining read budget',async()=>{
 for(const [mode,expectedReads,expectedWaits] of [['complete',1,0],['recover',2,1],['persistent',2,1],['budget',1,0],['oversleep',1,1]]){
  let clock=0,reads=0;const waits=[],routes=[];
  const p=createPublicPcReadPorts({token:'fixture',now:()=>clock,wait:async ms=>{waits.push(ms);clock+=mode==='oversleep'?76000:ms;},fetchImpl:async(url,opts)=>{
   routes.push(url);assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');reads++;
   if(mode==='budget')clock=45001;
   const complete=mode==='complete'||(mode==='recover'&&reads===2);
   return {ok:true,json:async()=>({total_count:3,jobs:complete?jobs():jobs().slice(0,2)})};
  }});
  if(mode==='complete'||mode==='recover')assert.equal((await p.getJobs(123,1)).length,3);
  else await assert.rejects(()=>p.getJobs(123,1),e=>e.message==='JOBS_INCOMPLETE'&&e.jobLookupReads===expectedReads);
  assert.equal(reads,expectedReads);assert.deepEqual(waits,Array(expectedWaits).fill(30000));
  assert.equal(new Set(routes).size,1);
 }
});

test('workflow registration mismatch identifies fixed fields without exposing metadata or reading downstream',async()=>{
 const cases=[
  [{id:999},['ID']],
  [{path:'private-fixture-path'},['PATH']],
  [{name:'private-fixture-name'},['NAME']],
  [{state:'disabled_manually'},['STATE']],
  [{id:999,name:'private-fixture-name',state:'disabled_manually'},['ID','NAME','STATE']],
  [null,['ID','PATH','NAME','STATE']],
  [{},['ID','PATH','NAME','STATE']]
 ];
 for(const [patch,expected] of cases){
  const x=fixture(),registration=patch===null?null:Object.keys(patch).length?{...await x.getWorkflow(),...patch}:{};
  const calls=[];
  const result=await observeWithGithub({...x,env:{...x.env,GITHUB_TOKEN:'private-fixture-token'},fetchImpl:async(url,opts)=>{
   calls.push(url);assert.equal(opts.method,'GET');assert.ok(url.endsWith('/workflows/pc-job.yml'));
   return {ok:true,json:async()=>registration};
  }});
  assert.equal(result.state,'EVIDENCE_UNVERIFIED');assert.equal(result.failureStage,'WORKFLOW_IDENTITY');assert.equal(result.failureCode,'EVIDENCE_UNVERIFIED');
  assert.deepEqual(result.workflowIdentityMismatch,expected);assert.equal(calls.length,1);
  assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0);assert.equal(result.automaticPcRetries,0);
  assert.ok(!JSON.stringify(result).includes('private-fixture'));assert.ok(!JSON.stringify(result).includes('disabled_manually'));
 }
 const x=fixture();const result=await observePcFailure({...x,getRun:async()=>x.event.workflow_run});
 assert.equal(result.state,'PUBLIC_READONLY_ONLY');assert.equal(result.workflowIdentityMismatch,undefined);
 const error=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getWorkflow:async()=>{throw Error('API_ACCESS_DENIED')}});
 assert.equal(error.failureStage,'WORKFLOW_LOOKUP');assert.equal(error.failureCode,'API_ACCESS_DENIED');assert.equal(error.workflowIdentityMismatch,undefined);
});

test('actual #6654 four-job contract reports guard failure without PC work',async()=>{
 const x=fixture(),run=x.event.workflow_run;
 Object.assign(run,{display_title:'ZGMINI PC Job issue #6654',created_at:'2026-12-10T12:14:15Z',conclusion:'failure'});
 const list=[...jobs().map(j=>j.name==='public-approved-a'?{...j,conclusion:'failure',steps:[
  {name:'Verify pinned installed Public A Controller before all host actions',status:'completed',conclusion:'failure'},
  {name:'Execute fixed host allowlist entry',status:'completed',conclusion:'skipped'},
  {name:'Upload sanitized TXT JSON and issue result',status:'completed',conclusion:'skipped'}]}:j),
  {name:'owner-missing-label-notice',status:'completed',conclusion:'skipped'}];
 for(const mode of ['valid','wrong-source','foreign','duplicate','notice-active']){
  let posts=0;const rows=structuredClone(list);
  if(mode==='foreign')rows[3].name='unknown-job';
  if(mode==='duplicate')rows[3].name=rows[0].name;
  if(mode==='notice-active')rows[3].conclusion='success';
  const fetchImpl=async(url,opts)=>{
   if(opts.method==='POST'){posts++;assert.ok(url.endsWith('/issues/6654/comments'));const body=JSON.parse(opts.body).body;assert.match(body,/FIRST_FAIL: INSTALLED_CONTROLLER_GUARD/);return {status:201,json:async()=>({id:1,user:{login:'github-actions[bot]'},body})};}
   assert.equal(opts.method,'GET');
   const value=url.endsWith('pc-job.yml')?await x.getWorkflow():url.includes('/jobs?')?{total_count:4,jobs:rows}:url.endsWith('/issues/6654')?{number:6654,repository_url:'https://api.github.com/repos/'+repo.full_name,user:repo.owner,title:'pc-job',labels:[{name:'pc-job'}],created_at:'2026-12-10T12:14:11Z'}:url.includes('/comments?')?[]:url.includes('/contents/')?{type:'file',path:'.github/workflows/pc-job.yml',encoding:'base64',content:Buffer.from("run-name: 'ZGMINI PC Job issue #${{ github.event.issue.number }}'"+(mode==='wrong-source'?'':'\njobs:\n  owner-missing-label-notice:\n    runs-on: ubuntu-latest')).toString('base64')}:run;
   return {ok:true,json:async()=>value};
  };
  const result=await reportGuardObservation({...x,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl});
  assert.equal(result.state,mode==='valid'?'REPORTED':'REPORT_NOT_ELIGIBLE',mode);
  assert.equal(posts,mode==='valid'?1:0,mode);
 }
});
test('known fourth job supports bounded partial read and does not turn notice-only into all-skipped',async()=>{
 const rows=[...jobs(),{name:'owner-missing-label-notice',status:'completed',conclusion:'skipped'}];
 let reads=0,waits=0;
 const p=createPublicPcReadPorts({token:'fixture',wait:async()=>{waits++},fetchImpl:async()=>({ok:true,json:async()=>({total_count:4,jobs:++reads===1?rows.slice(0,3):rows})})});
 assert.equal((await p.getJobs(123,1)).length,4);assert.equal(reads,2);assert.equal(waits,1);
 const x=fixture();const result=await observePcFailure({...x,getRun:async()=>x.event.workflow_run,getJobs:async()=>rows.map(j=>({...j,conclusion:j.name==='owner-missing-label-notice'?'success':'skipped'}))});
 assert.equal(result.state,'SOURCE_JOB_MIXED_OUTCOME');assert.equal(result.incidentAuthorized,false);assert.equal(result.pcOperationalWrites,0);
});
