import test from 'node:test';
import assert from 'node:assert/strict';
import {directFields,jobFields,assertMapping,assertJobQueueMapping} from './helpers/workflow-job-fields.mjs';
import {readFileSync} from 'node:fs';
import {REPO,WORKFLOWS,triage,markerFor,caseKeyFor,recurrenceCandidates} from '../scripts/ci-failure-issue.mjs';
import {createGithubApiMetrics,githubApiRoute} from '../agent-handoff/github-api-metrics.mjs';

const event=(overrides={})=>({
 action:'completed',repository:{full_name:REPO,private:true},
 workflow_run:{id:123456,run_attempt:1,name:WORKFLOWS[0],
  status:'completed',conclusion:'failure',event:'pull_request',
  head_sha:'a'.repeat(40),head_repository:{full_name:REPO},...overrides}
});
const failureJob={id:87,name:'source-check',conclusion:'failure',steps:[
 {name:'checkout',conclusion:'success'},{name:'Regression tests',conclusion:'failure'}]};
function fixture({existing=false,comments=[],commentPage2=[],workflowName=WORKFLOWS[0]}={}){
 const calls=[];
 let lastPostedComment=null;
 const hash=caseKeyFor(workflowName,'source-check','Regression tests',123456,1,87,2);
 const marker=markerFor(hash);
 const issue={number:6200,body:marker+'\nold failure',
  user:{login:'github-actions[bot]'}};
 const request=async(resource,{method='GET',body}={})=>{
  calls.push({resource,method,body});
  if(resource==='actions/runs/123456/attempts/1/jobs?per_page=100')
   return {total_count:1,jobs:[failureJob]};
  if(resource==='issues?state=open&per_page=100&page=1')
   return existing?[issue]:[];
  if(resource==='issues/6200/comments?per_page=100')return comments;
  if(resource==='issues/6200/comments?per_page=100&page=2')return commentPage2;
  if(resource==='issues/6200/comments'&&method==='POST'){
   lastPostedComment=body.body;return {id:1};
  }
  if(resource==='issues/comments/1')return {id:1,body:lastPostedComment};
  if(resource==='issues'&&method==='POST')return {...issue,body:body.body};
  if(resource==='issues/6200')return {...issue,body:marker+'\ncreated'};
  throw Error('unexpected route '+method+' '+resource);
 };
 return {request,calls,hash,marker};
}

test('exact failed job and step produce one metadata-only Issue with verified identity',async()=>{
 const f=fixture();
 const result=await triage({event:event(),request:f.request});
 assert.deepEqual(result,{state:'CREATED',issue:6200});
 const post=f.calls.find(x=>x.resource==='issues'&&x.method==='POST');
 assert.match(post.body.title,/\[CI\]/);
 assert.ok(post.body.body.includes(f.marker));
 assert.match(post.body.body,/actions\/runs\/123456/);
 assert.match(post.body.body,/HEAD: /);
 assert.doesNotMatch(post.body.body,/secret value|job log|raw trace/i);
 assert.equal(f.calls.filter(x=>x.method==='POST').length,1);
});
test('same failure class links to existing Issue and repeated run is idempotent',async()=>{
 const f=fixture({existing:true});
 const result=await triage({event:event(),request:f.request});
 assert.deepEqual(result,{state:'COMMENTED',issue:6200});
 assert.equal(f.calls.filter(x=>x.method==='POST'&&x.resource==='issues').length,0);
 assert.equal(f.calls.filter(x=>x.method==='POST'&&x.resource.endsWith('/comments')).length,1);
 const duplicate=fixture({existing:true,comments:[
  {body:'<!-- zgmini-ci-run:123456:1:job:87:step:2 -->\nalready reported'}]});
 assert.deepEqual(await triage({event:event(),request:duplicate.request}),
  {state:'REUSED',issue:6200});
 assert.equal(duplicate.calls.filter(x=>x.method==='POST').length,0);
});
test('success, cancelled, unknown workflow and fork origin cause no GitHub API calls',async()=>{
 for(const changed of [{conclusion:'success'},{conclusion:'cancelled'},
  {name:'unlisted workflow'},{event:'workflow_run',name:WORKFLOWS[0]},
  {head_repository:{full_name:'outsider/fork'}}]){
  let calls=0;
  const r=await triage({event:event(changed),request:async()=>{calls++;throw Error('must not call');}});
  assert.deepEqual(r,{state:'IGNORED'});assert.equal(calls,0);
 }
});
test('incomplete GitHub evidence fails closed without Issue writes',async()=>{
 const request=async(resource)=>{
  if(resource.startsWith('actions/runs/'))return {total_count:101,jobs:[]};
  throw Error('must not write or enumerate');
 };
 await assert.rejects(triage({event:event(),request}),/CI_INCIDENT_JOB_INVENTORY_INCOMPLETE/);
});
test('tracked workflows and intake permission are fixed, without schedule or PC operations',()=>{
 const yml=readFileSync(new URL('../.github/workflows/ci-failure-issue-intake.yml',import.meta.url),'utf8');
 const retired=['C996 R5 Readonly Source Checks','ZGMINI PC Secret Scan','ZGMINI Controller Maintenance Source Tests'];
 const active=WORKFLOWS.filter(name=>!retired.includes(name));
 const subscriptions=[...yml.matchAll(/^      - '([^']+)'\s*$/gm)].map(match=>match[1]);
 assert.equal(active.length,13);
 assert.deepEqual(subscriptions,active);
 for(const name of retired){assert.ok(WORKFLOWS.includes(name));assert.ok(!subscriptions.includes(name));}
 assert.match(yml,/workflow_run:/);
 assert.match(yml,/issues: write/);
 assert.match(yml,/actions: read/);
 assert.match(yml,/ref: main/);
 assert.doesNotMatch(yml,/schedule:|issue_comment:|workflow_dispatch:|pc-job\.yml/);
});

test('Public Controller B workflow_run failures are authenticated and recorded',async()=>{
 const publicRepository={id:1442936296,full_name:REPO,private:false,
  owner:{id:327938088,login:'ansqhd5774-Choi'}};
 const run={id:456789,run_attempt:1,workflow_id:430972394,
  name:'ZGMINI CI Controller B Submission',
  path:'.github/workflows/ci-approval-controller-b.yml',
  head_sha:'d'.repeat(40),event:'workflow_run',status:'completed',conclusion:'failure',
  actor:{login:'ansqhd5774-Choi',id:327938088},head_branch:'main',
  repository:publicRepository,head_repository:publicRepository};
 const calls=[];
 const request=async(resource,{method='GET',body}={})=>{
  calls.push({resource,method,body});
  if(resource==='actions/runs/456789/attempts/1')return structuredClone(run);
  if(resource==='actions/runs/456789/attempts/1/jobs?per_page=100')
   return {total_count:1,jobs:[{id:987,name:'observe-public-source',conclusion:'failure',
    steps:[{number:4,name:'Verify Public source CI completion from independent read-only run',
     conclusion:'failure'}]}]};
  if(resource==='issues?state=open&per_page=100&page=1')return [];
  if(resource==='issues?state=closed&per_page=100&page=1')return [];
  if(resource==='issues'&&method==='POST')return {number:6203,body:body.body};
  if(resource==='issues/6203')return {number:6203,body:bodyForCreated};
  throw Error('unexpected route '+method+' '+resource);
 };
 let bodyForCreated='';
 const wrapped=async(resource,opts={})=>{
  const result=await request(resource,opts);
  if(resource==='issues'&&opts.method==='POST')bodyForCreated=opts.body.body;
  return result;
 };
 const result=await triage({event:{action:'completed',repository:publicRepository,workflow_run:run},
  request:wrapped});
 assert.deepEqual(result,{state:'CREATED',issue:6203});
 assert.ok(calls.some(x=>x.resource==='actions/runs/456789/attempts/1'));
 assert.ok(calls.some(x=>x.resource==='actions/runs/456789/attempts/1/jobs?per_page=100'));
 assert.ok(bodyForCreated.includes('ZGMINI CI Controller B Submission'));
 assert.ok(bodyForCreated.includes('Run 456789')||bodyForCreated.includes('actions/runs/456789'));
});

test('timed out second attempt records the exact attempt and timeout metadata',async()=>{
 const calls=[];
 const issue={number:6201,user:{login:'github-actions[bot]'}};
 const request=async(resource,{method='GET',body}={})=>{
  calls.push({resource,method,body});
  if(resource==='actions/runs/123456/attempts/2/jobs?per_page=100')
   return {total_count:1,jobs:[{id:88,name:'CI timeout',conclusion:'timed_out',steps:[]}]};
  if(resource==='issues?state=open&per_page=100&page=1')return [];
  if(resource==='issues'&&method==='POST')return {...issue,body:body.body};
  if(resource==='issues/6201')return {...issue,body:markerFor(caseKeyFor(WORKFLOWS[0],'CI timeout','JOB_TIMEOUT',123456,2,88,0))};
  throw Error('unexpected route '+resource);
 };
 assert.deepEqual(await triage({event:event({run_attempt:2,conclusion:'timed_out'}),request}),
  {state:'CREATED',issue:6201});
 assert.equal(calls.some(x=>x.resource==='actions/runs/123456/attempts/1/jobs?per_page=100'),false);
 const created=calls.find(x=>x.resource==='issues'&&x.method==='POST');
 assert.match(created.body.body,/Attempt: 2/);
 assert.match(created.body.body,/Conclusion: timed_out/);
 assert.match(created.body.title,/JOB_TIMEOUT/);
});
test('invalid run identity fails closed without GitHub API requests',async()=>{
 for(const changed of [{id:0},{run_attempt:0},{head_sha:'invalid'}]){
  let calls=0;
  await assert.rejects(triage({event:event(changed),request:async()=>{calls++;throw Error('unexpected');}}),
   /CI_INCIDENT_RUN_IDENTITY_INVALID/);
  assert.equal(calls,0);
 }
});
test('GitHub job retrieval errors are propagated with zero issue writes',async()=>{
 const calls=[];
 await assert.rejects(triage({event:event(),request:async(resource,{method='GET'}={})=>{
  calls.push({resource,method});throw Error('CI_INCIDENT_GITHUB_HTTP_403');
 }}),/CI_INCIDENT_GITHUB_HTTP_403/);
 assert.deepEqual(calls.map(x=>x.method),['GET']);
});
test('the 100-comment boundary checks the next page and reuses an exact receipt',async()=>{
 const receipt='<!-- zgmini-ci-run:123456:1:job:87:step:2 -->';
 const f=fixture({existing:true,
  comments:Array.from({length:100},()=>({body:'different observed run'})),
  commentPage2:[{body:receipt+'\noriginal evidence'}]});
 const result=await triage({event:event(),request:f.request});
 assert.deepEqual(result,{state:'REUSED',issue:6200});
 assert.ok(f.calls.some(c=>c.resource==='issues/6200/comments?per_page=100&page=2'));
 assert.equal(f.calls.filter(c=>c.method==='POST').length,0);
});
test('incomplete 1000-comment evidence fails closed without writes',async()=>{
 const calls=[];
 const hash=caseKeyFor(WORKFLOWS[0],'source-check','Regression tests',123456,1,87,2);
 const request=async(resource,{method='GET'}={})=>{
  calls.push({resource,method});
  if(resource.startsWith('actions/runs/'))return {total_count:1,jobs:[failureJob]};
  if(resource==='issues?state=open&per_page=100&page=1')return [{
   number:6200,body:markerFor(hash),user:{login:'github-actions[bot]'}}];
  if(/^issues\/6200\/comments\?per_page=100/.test(resource))
   return Array.from({length:100},()=>({body:'different incident'}));
  throw Error('must not write');
 };
 await assert.rejects(triage({event:event(),request}),/CI_INCIDENT_COMMENTS_UNVERIFIED/);
 assert.equal(calls.filter(c=>c.method==='POST').length,0);
});
test('an incorrect Issue creation readback is rejected',async()=>{
 let wrote=0;
 const request=async(resource,{method='GET',body}={})=>{
  if(resource==='actions/runs/123456/attempts/1/jobs?per_page=100')
   return {total_count:1,jobs:[failureJob]};
  if(resource==='issues?state=open&per_page=100&page=1')return [];
  if(resource==='issues'&&method==='POST'){wrote++;return {number:6202};}
  if(resource==='issues/6202')return {number:6202,body:'missing marker'};
  throw Error('unexpected route '+resource);
 };
 await assert.rejects(triage({event:event(),request}),/CI_INCIDENT_ISSUE_CREATE_READBACK/);
 assert.equal(wrote,1);
});

test('failure intake queues overlapping events instead of replacing earlier pending failures',()=>{
 const yml=readFileSync(new URL('../.github/workflows/ci-failure-issue-intake.yml',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 assert.doesNotMatch(yml,/^concurrency:/m);
 const job=yml.split('  record-verified-failure:\n')[1];
 assert.ok(job);
 assertJobQueueMapping(yml,'record-verified-failure','ci-failure-issue-intake');
 assert.match(job,/github\.event\.workflow_run\.conclusion == 'failure' \|\|\n       github\.event\.workflow_run\.conclusion == 'timed_out'/);
 assert.match(yml,/workflow_run:/);
});

test('nonempty GitHub job count with omitted jobs fails closed before Issue writes',async()=>{
 const calls=[];
 const request=async(resource,{method='GET'}={})=>{
  calls.push({resource,method});
  if(resource==='actions/runs/123456/attempts/1/jobs?per_page=100')
   return {total_count:1,jobs:[]};
  throw Error('must not enumerate or write Issues');
 };
 await assert.rejects(triage({event:event(),request}),/CI_INCIDENT_JOB_INVENTORY_INCOMPLETE/);
 assert.deepEqual(calls.map(c=>c.method),['GET']);
});
test('created Issue isolates unverified causes by exact run and records its execution scope',async()=>{
 const f=fixture();
 assert.deepEqual(await triage({event:event(),request:f.request}),{state:'CREATED',issue:6200});
 const created=f.calls.find(x=>x.resource==='issues'&&x.method==='POST');
 assert.ok(created.body.body.includes('원인 미확정, 실행별 독립 사건'));
 assert.ok(created.body.body.includes('분류: 실행·Job·Step 위치만 확인됨'));
 assert.ok(created.body.body.includes('zgmini-ci-run:123456:1:job:87:step:2'));
 assert.doesNotMatch(created.body.body,/묶음 기준: 같은 Workflow\/Job\/Step/);

});

test('unknown causes in identical CI steps are separated by run and attempt',()=>{
 const a=caseKeyFor(WORKFLOWS[0],'source-check','Regression tests',123456,1,87,2);
 const b=caseKeyFor(WORKFLOWS[0],'source-check','Regression tests',123457,1,87,2);
 const c=caseKeyFor(WORKFLOWS[0],'source-check','Regression tests',123456,2,87,2);
 assert.notEqual(a,b);
 assert.notEqual(a,c);
});

test('all failing jobs and failed steps are reported without conflating causes',async()=>{
 const calls=[],stored=new Map();
 let issueNumber=6300;
 const request=async(resource,{method='GET',body}={})=>{
  calls.push({resource,method,body});
  if(resource==='actions/runs/123456/attempts/1/jobs?per_page=100')
   return {total_count:2,jobs:[
    {id:87,name:'source-check',conclusion:'failure',steps:[
     {number:1,name:'Unit',conclusion:'failure'},
     {number:2,name:'Integration',conclusion:'failure'}]},
    {id:88,name:'security-check',conclusion:'failure',steps:[
     {number:1,name:'Secret scan',conclusion:'failure'}]}
   ]};
  if(resource==='issues?state=open&per_page=100&page=1')return [];
  if(resource==='issues'&&method==='POST'){
   const n=issueNumber++;
   stored.set(n,{number:n,body:body.body});
   return {number:n};
  }
  const match=resource.match(/^issues\/(\d+)$/);
  if(match&&method==='GET')return stored.get(Number(match[1]));
  throw Error('unexpected '+method+' '+resource);
 };
 const result=await triage({event:event(),request});
 assert.equal(result.state,'MULTIPLE_INCIDENTS');
 assert.deepEqual(result.incidents.map(i=>i.state),['CREATED','CREATED','CREATED']);
 const posted=calls.filter(c=>c.resource==='issues'&&c.method==='POST');
 assert.equal(posted.length,3);
 assert.ok(posted.some(x=>x.body.body.includes('- Job ID: 88')));
 assert.ok(posted.some(x=>x.body.body.includes('- Step: Integration')));
 assert.ok(posted.every(x=>x.body.body.includes('원인 미확정')));
 assert.equal(new Set(posted.map(x=>x.body.body.match(/zgmini-ci-failure:([a-f0-9]+)/)?.[1])).size,3);
});

test('missing failed-job identity is refused before incident writes',async()=>{
 const calls=[];
 await assert.rejects(triage({event:event(),request:async(resource,{method='GET'}={})=>{
  calls.push({resource,method});
  if(resource.startsWith('actions/runs/'))return {total_count:1,jobs:[
   {name:'anonymous',conclusion:'failure',steps:[{name:'Unit',conclusion:'failure'}]}]};
  throw Error('unexpected Issue access');
 }}),/CI_INCIDENT_JOB_IDENTITY_INVALID/);
 assert.equal(calls.length,1);
});

test('Retired C996 and Secret Scan workflows remain absent',()=>{
 for(const path of ['c996-r5-readonly-source-checks.yml','pc-secret-scan.yml','controller-maintenance-source-tests.yml']){
  assert.throws(()=>readFileSync(new URL('../.github/workflows/'+path,import.meta.url),'utf8'),{code:'ENOENT'},'retired workflow must remain absent: '+path);
 }
});

test('101 attempt jobs are fully paged, including a failure on page two',async()=>{
 const calls=[],stored=new Map();
 let issue=7500;
 const jobs=Array.from({length:101},(_,i)=>({
  id:10000+i,name:'job-'+i,conclusion:i===0||i===100?'failure':'success',
  steps:i===0||i===100?[{name:'Unit',number:1,conclusion:'failure'}]:[]}));
 const prefix='actions/runs/123456/attempts/1/jobs?per_page=100';
 const request=async(resource,{method='GET',body}={})=>{
  calls.push({resource,method});
  if(resource===prefix)return {total_count:101,jobs:jobs.slice(0,100)};
  if(resource===prefix+'&page=2')return {total_count:101,jobs:jobs.slice(100)};
  if(resource==='issues?state=open&per_page=100&page=1')return [];
  if(resource==='issues'&&method==='POST'){
   const number=issue++;
   stored.set(number,{number,body:body.body});return {number};
  }
  const m=resource.match(/^issues\/(\d+)$/);
  if(m)return stored.get(Number(m[1]));
  throw Error('unexpected '+resource);
 };
 const result=await triage({event:event(),request});
 assert.equal(result.state,'MULTIPLE_INCIDENTS');
 assert.equal(result.incidents.length,2);
 assert.ok(calls.some(c=>c.resource===prefix+'&page=2'));
 assert.equal(issue,7502);
});
test('short second job page fails closed without creating an Issue',async()=>{
 const jobs=Array.from({length:100},(_,i)=>({
  id:11000+i,name:'job-'+i,conclusion:'success',steps:[]}));
 let wrote=false;
 const request=async(resource,{method='GET'}={})=>{
  if(resource.endsWith('/jobs?per_page=100'))return {total_count:101,jobs};
  if(resource.endsWith('/jobs?per_page=100&page=2'))
   return {total_count:101,jobs:[]};
  wrote=wrote||method==='POST';throw Error('unexpected Issue access');
 };
 await assert.rejects(triage({event:event(),request}),/CI_INCIDENT_JOB_INVENTORY_INCOMPLETE/);
 assert.equal(wrote,false);
});
test('comment acknowledgement requires an exact remote receipt readback',async()=>{
 const hash=caseKeyFor(WORKFLOWS[0],'source-check','Regression tests',123456,1,87,2);
 let posts=0;
 const request=async(resource,{method='GET'}={})=>{
  if(resource.startsWith('actions/runs/'))return {total_count:1,jobs:[failureJob]};
  if(resource==='issues?state=open&per_page=100&page=1')
   return [{number:6200,body:markerFor(hash),user:{login:'github-actions[bot]'}}];
  if(resource==='issues/6200/comments?per_page=100')return [];
  if(resource==='issues/6200/comments'&&method==='POST'){posts++;return {id:5};}
  if(resource==='issues/comments/5')return {id:5,body:'missing receipt'};
  throw Error('unexpected route '+resource);
 };
 await assert.rejects(triage({event:event(),request}),/CI_INCIDENT_ISSUE_COMMENT_READBACK/);
 assert.equal(posts,1);
});

test('historical closed CI candidates require exact workflow, job, step and are capped',()=>{
 const data=[
  {number:100,body:'**CI 실패 관측**\n- Workflow: CI-A\n- Job: test\n- Step: regression'},
  {number:101,body:'**CI 실패 관측**\n- Workflow: CI-A\n- Job: test\n- Step: regression'},
  {number:102,body:'**CI 실패 관측**\n- Workflow: CI-A\n- Job: test\n- Step: regression'},
  {number:103,body:'**CI 실패 관측**\n- Workflow: CI-A\n- Job: test\n- Step: regression'},
  {number:104,body:'**CI 실패 관측**\n- Workflow: CI-A\n- Job: test\n- Step: different'},
  {number:105,pull_request:{url:'pr'},body:'**CI 실패 관측**\n- Workflow: CI-A\n- Job: test\n- Step: regression'}
 ];
 assert.deepEqual(recurrenceCandidates(data,{workflow:'CI-A',job:'test',step:'regression'}),[100,101,102]);
 assert.deepEqual(recurrenceCandidates(data,{workflow:'CI-A',job:'test',step:'different'}),[104]);
 assert.deepEqual(recurrenceCandidates(data,{workflow:'CI-A',job:'other',step:'regression'}),[]);
});
test('new CI failure lists previously closed matching step as candidate without claiming same cause',async()=>{
 const calls=[];
 const issueBody='**CI 실패 관측 (원인 미확정, 실행별 독립 사건)**\n'+
  '- Workflow: '+WORKFLOWS[0]+'\n- Job: source-check\n- Step: Regression tests';
 let created;
 const request=async(resource,{method='GET',body}={})=>{
  calls.push({resource,method});
  if(resource==='actions/runs/123456/attempts/1/jobs?per_page=100')
   return {total_count:1,jobs:[failureJob]};
  if(resource==='issues?state=open&per_page=100&page=1')return [];
  if(resource==='issues?state=closed&per_page=100&page=1')
   return [{number:5000,body:issueBody},
    {number:5001,body:issueBody.replace('Regression tests','another failure')}];
  if(resource==='issues'&&method==='POST'){
   created={number:6200,body:body.body};return created;
  }
  if(resource==='issues/6200')return created;
  throw Error('unexpected route '+resource);
 };
 const result=await triage({event:event(),request});
 assert.deepEqual(result,{state:'CREATED',issue:6200});
 assert.match(created.body,/이전 종결 CI 관측 후보.*#5000/);
 assert.doesNotMatch(created.body,/#5001/);
 assert.match(created.body,/재발 판정: 미확인/);
 assert.equal(calls.filter(x=>x.method==='POST').length,1);
});
test('closed issue read failure does not block original incident submission or assert no recurrence',async()=>{
 const calls=[];
 let created;
 const request=async(resource,{method='GET',body}={})=>{
  calls.push({resource,method});
  if(resource==='actions/runs/123456/attempts/1/jobs?per_page=100')
   return {total_count:1,jobs:[failureJob]};
  if(resource==='issues?state=open&per_page=100&page=1')return [];
  if(resource.startsWith('issues?state=closed'))throw Error('403 read-only candidate lookup');
  if(resource==='issues'&&method==='POST'){
   created={number:6200,body:body.body};return created;
  }
  if(resource==='issues/6200')return created;
  throw Error('unexpected route '+resource);
 };
 assert.deepEqual(await triage({event:event(),request}),{state:'CREATED',issue:6200});
 assert.match(created.body,/HISTORY_UNAVAILABLE/);
 assert.match(created.body,/재발 판정: 미확인/);
 assert.equal(calls.filter(x=>x.method==='POST').length,1);
});

// Use exact GitHub public attempt metadata; all writes below are in-memory fakes.
const publicEvent=(patch={})=>{
 const r={full_name:REPO,id:1442936296,private:false,owner:{id:327938088,login:'ansqhd5774-Choi'}};
 const e=event({repository:r,head_repository:r,workflow_id:415136577,
  actor:{login:'ansqhd5774-Choi',id:327938088},head_branch:'feature/public-source-tests',
  path:'.github/workflows/c996-r5-readonly-source-checks.yml',...patch});
 e.repository=r;return e;
};
const nativeWriterFailureEvent=(patch={})=>{
 const r={full_name:REPO,id:1442936296,private:false,owner:{id:327938088,login:'ansqhd5774-Choi'}};
 return {action:'completed',repository:r,workflow_run:{
  id:123456,run_attempt:1,workflow_id:431989246,
  name:'ZGMINI CI Native Writer B Receiver Admission',
  path:'.github/workflows/ci-approved-writer-b-once.yml',
  event:'workflow_dispatch',status:'completed',conclusion:'failure',
  head_sha:'d'.repeat(40),head_branch:'main',actor:{login:'github-actions[bot]',id:41898282},
  repository:r,head_repository:r,...patch
 }};
};
test('Native Writer B Receiver failure uses exact-attempt shared CI incident intake',async()=>{
 const e=nativeWriterFailureEvent(),f=fixture({workflowName:e.workflow_run.name}),calls=[];
 const result=await triage({event:e,request:async(resource,options)=>{
  calls.push(resource);
  if(resource==='actions/runs/123456/attempts/1')return structuredClone(e.workflow_run);
  return f.request(resource,options);
 }});
 assert.deepEqual(result,{state:'CREATED',issue:6200});
 assert.equal(calls[0],'actions/runs/123456/attempts/1');
 assert.ok(f.calls.some(x=>x.resource==='actions/runs/123456/attempts/1/jobs?per_page=100'));
 const post=f.calls.find(x=>x.resource==='issues'&&x.method==='POST');
 assert.match(post.body.title,/ZGMINI CI Native Writer B Receiver Admission/);
 assert.match(post.body.body,/actions\/runs\/123456/);assert.match(post.body.body,/- Attempt: 1/);
 assert.doesNotMatch(post.body.body,/requestId|approvalManifestSha256|manifestBytes|raw trace/i);
 assert.equal(f.calls.filter(x=>x.method==='POST').length,1);
});
test('Native Writer B Receiver intake rejects wrong workflow, actor or control branch',async()=>{
 for(const patch of [{workflow_id:1},{path:'.github/workflows/other.yml'},
  {actor:{login:'owner',id:327938088}},{head_branch:'feature'},
  {head_repository:{id:1,full_name:'other/fork'}}]){
  let reads=0;
  const result=await triage({event:nativeWriterFailureEvent(patch),request:async()=>{
   reads++;throw Error('untrusted run must not be read');
  }});
  assert.deepEqual(result,{state:'IGNORED'});assert.equal(reads,0);
 }
});

test('Native Writer B exact API attempt rechecks Bot actor and Main branch before incident intake',async()=>{
 for(const patch of [
  {actor:{login:'github-actions[bot]',id:1}},
  {actor:{login:'another-bot[bot]',id:41898282}},
  {head_branch:'feature'}
 ]){
  const e=nativeWriterFailureEvent(),calls=[];
  await assert.rejects(triage({event:e,request:async(resource)=>{
   calls.push(resource);
   assert.equal(resource,'actions/runs/123456/attempts/1');
   return {...structuredClone(e.workflow_run),...patch};
  }}),/CI_INCIDENT_PUBLIC_NATIVE_WRITER_RUN_PROVENANCE_UNVERIFIED/);
  assert.deepEqual(calls,['actions/runs/123456/attempts/1']);
 }
});

test('Public exact API attempt pins numeric Owner IDs on base and head repositories',async()=>{
 for(const patch of [
  {repository:{...nativeWriterFailureEvent().workflow_run.repository,owner:{id:1,login:'ansqhd5774-Choi'}}},
  {head_repository:{...nativeWriterFailureEvent().workflow_run.head_repository,owner:{id:1,login:'ansqhd5774-Choi'}}}
 ]){
  const e=nativeWriterFailureEvent();
  let reads=0;
  await assert.rejects(triage({event:e,request:async()=>{
   reads++;
   return {...structuredClone(e.workflow_run),...patch};
  }}),/CI_INCIDENT_PUBLIC_RUN_IDENTITY_UNVERIFIED/);
  assert.equal(reads,1);
 }
});

test('Public webhook with mismatched repository Owner ID is ignored before API reads',async()=>{
 const e=publicEvent();
 e.repository={...e.repository,owner:{id:1,login:'ansqhd5774-Choi'}};
 let reads=0;
 assert.deepEqual(await triage({event:e,request:async()=>{reads++;throw Error('unexpected')}}),{state:'IGNORED'});
 assert.equal(reads,0);
});
test('Public CI failure verifies exact attempt before existing metadata-only Issue intake',async()=>{
 const e=publicEvent(),f=fixture();
 const calls=[];
 const result=await triage({event:e,request:async(resource,options)=>{
  calls.push(resource);
  if(resource==='actions/runs/123456/attempts/1')return structuredClone(e.workflow_run);
  return f.request(resource,options);
 }});
 assert.deepEqual(result,{state:'CREATED',issue:6200});
 assert.equal(calls[0],'actions/runs/123456/attempts/1');
 assert.equal(f.calls.filter(x=>x.method==='POST').length,1);
 const posted=f.calls.find(x=>x.method==='POST');
 assert.match(posted.body.body,/actions\/runs\/123456/);
 assert.doesNotMatch(posted.body.body,/secret value|raw trace|job log/i);
 assert.ok(!calls.some(x=>/\/logs|\/artifacts/.test(x)));
});
test('Public success, cancellation, skipped, fork, unknown path or missing privacy do not intake',async()=>{
 const inputs=[publicEvent({conclusion:'success'}),publicEvent({conclusion:'cancelled'}),
  publicEvent({conclusion:'skipped'}),publicEvent({head_repository:{full_name:'other/fork',id:1,private:false}}),
  publicEvent({path:'.github/workflows/other.yml'}),publicEvent({workflow_id:0}),publicEvent()];
 inputs.at(-1).repository={full_name:REPO,id:1442936296};
 for(const e of inputs){
  let calls=0;
  assert.deepEqual(await triage({event:e,request:async()=>{calls++;throw Error('unexpected');}}),{state:'IGNORED'});
  assert.equal(calls,0);
 }
});
test('Public stale or mismatched exact run attempt cannot write an Issue',async()=>{
 for(const patch of [{run_attempt:2},{head_sha:'b'.repeat(40)},{conclusion:'success'},{workflow_id:1},
   {path:'.github/workflows/other.yml'},{repository:{full_name:REPO,id:1442936296,private:true}}]){
  const e=publicEvent(),calls=[];
  await assert.rejects(triage({event:e,request:async(resource,{method='GET'}={})=>{
   calls.push({resource,method});
   return {...e.workflow_run,...patch};
  }}),/CI_INCIDENT_PUBLIC_RUN_IDENTITY_UNVERIFIED/);
  assert.deepEqual(calls,[{resource:'actions/runs/123456/attempts/1',method:'GET'}]);
 }
});
test('Public exact-attempt readback rejects actor and head-branch drift before any Issue write',async()=>{
 for(const patch of [
  {actor:{login:'attacker',id:9}},
  {actor:{login:'github-actions[bot]',id:41898282}},
  {actor:undefined},
  {actor:{login:'',id:0}},
  {head_branch:'main'},
  {head_branch:undefined},
  {head_branch:''},
  {head_repository:{full_name:'outsider/fork',id:9,private:false}}
 ]){
  const e=publicEvent(),calls=[];
  await assert.rejects(triage({event:e,request:async(resource,options={})=>{
   calls.push({resource,method:options.method??'GET'});
   return {...e.workflow_run,...patch};
  }}),/CI_INCIDENT_PUBLIC_RUN_IDENTITY_UNVERIFIED/);
  assert.deepEqual(calls,[{resource:'actions/runs/123456/attempts/1',method:'GET'}]);
 }
});
test('Public workflow event requires actor ID/login and head branch before API read',async()=>{
 for(const patch of [{actor:undefined},{actor:{login:'',id:0}},{actor:{login:'ansqhd5774-Choi',id:0}},{head_branch:undefined},{head_branch:''}]){
  const e=publicEvent(patch);let reads=0;
  assert.deepEqual(await triage({event:e,request:async()=>{reads++;throw Error('incomplete event identity must be rejected before read');}}),{state:'IGNORED'});
  assert.equal(reads,0);
 }
});
test('Public intake timeout and repeated exact receipt preserve idempotency',async()=>{
 const e=publicEvent({conclusion:'timed_out'});
 const f=fixture({existing:true,comments:[{body:'<!-- zgmini-ci-run:123456:1:job:87:step:2 -->'}]});
 assert.deepEqual(await triage({event:e,request:async(resource,options)=>{
  if(resource==='actions/runs/123456/attempts/1')return e.workflow_run;
  return f.request(resource,options);
 }}),{state:'REUSED',issue:6200});
 assert.equal(f.calls.filter(x=>x.method==='POST').length,0);
});


test('handoff API metrics report actual route/method/page/status/time counts without URL or body retention',()=>{
 let now=100;const metrics=createGithubApiMetrics({now:()=>now});
 const a=metrics.begin('actions/runs?status=failure&created=private&page=2','GET');now=125;metrics.finish(a,200);
 const b=metrics.begin('issues/1743/comments?per_page=100&page=1','GET');now=140;metrics.finish(b,403);
 const c=metrics.begin('issues/123/comments','POST');now=150;metrics.fail(c);
 const value=metrics.snapshot();
 assert.equal(value.schema,'ZGMINI_GITHUB_API_USAGE_V1');
 assert.equal(value.requests,3);assert.equal(value.completed,2);assert.equal(value.transportFailures,1);
 assert.equal(value.byRoute['actions.runs.list'].requests,1);
 assert.equal(value.byRoute['issues.comments'].requests,2);
 assert.equal(value.byStatus['2xx'],1);assert.equal(value.byStatus['4xx'],1);
 assert.deepEqual(value.pages,{'actions.runs.list':1,'issues.comments':1});
 assert.equal(githubApiRoute('actions/jobs/99/logs'),'actions.jobs.logs');
 assert.doesNotMatch(JSON.stringify(value),/private|created=/i);
});

test('all three private handoff runners emit sanitized per-run GitHub API metrics',()=>{
 for(const path of ['proactive-diagnostics-runner.mjs','deep-diagnostics-runner.mjs']){
  const source=readFileSync(new URL('../agent-handoff/'+path,import.meta.url),'utf8');
  assert.match(source,/API_METRICS\.begin\(/,path);
  assert.match(source,/API_METRICS\.finish\(/,path);
  assert.match(source,/ZGMINI_GITHUB_API_METRICS=/,path);
 }
});

test('CI failure intake Node24 Actions preserve authenticated read-main issue write contract',()=>{
 const yml=readFileSync(new URL('../.github/workflows/ci-failure-issue-intake.yml',import.meta.url),'utf8');
 for(const required of [
  'workflow_run:',
  'types: [completed]',
  'runs-on: ubuntu-24.04',
  'contents: read',
  'actions: read',
  'issues: write',
  'ref: main',
  'persist-credentials: false',
  'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  'actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444',
  "node-version: '22'",
  'package-manager-cache: false',
  "github.event.workflow_run.conclusion == 'failure'",
  "github.event.workflow_run.conclusion == 'timed_out'",
  'github.event.workflow_run.head_repository.full_name == github.repository',
  'queue: max',
  'cancel-in-progress: false'
 ])assert.ok(yml.includes(required),'intake contract lost: '+required);
 for(const forbidden of [
  'actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020',
  'self-hosted','ref: ${{ github.event.workflow_run.head_sha }}'
 ])assert.ok(!yml.includes(forbidden),'intake contract violation: '+forbidden);
});

test('Intake focused regression failure reaches existing authenticated issue intake',async()=>{
 const e=publicEvent({name:'Intake focused regression',workflow_id:434245006,path:'.github/workflows/intake-focused-regression.yml'});
 const f=fixture({workflowName:e.workflow_run.name});
 assert.deepEqual(await triage({event:e,request:async(resource,options)=>resource==='actions/runs/123456/attempts/1'?structuredClone(e.workflow_run):f.request(resource,options)}),{state:'CREATED',issue:6200});
 const posted=f.calls.find(x=>x.resource==='issues'&&x.method==='POST');
 assert.match(posted.body.body,/Intake focused regression/);
});
