import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reconcilePublicAPinFailure} from '../scripts/public-a-pin-failure-receipt.mjs';

const repo=()=>({id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',
 private:false,owner:{id:327938088}});
const number=5262, id=46720103119;
const run=()=>({id,workflow_id:404502862,
 path:'.github/workflows/pc-job.yml',name:'ZGMINI PC Job issue #5262',
 display_title:'ZGMINI PC Job issue #5262',event:'issues',run_attempt:1,
 status:'completed',conclusion:'failure',head_branch:'main',
 actor:{id:327938088},repository:repo(),head_repository:repo()});
const issue=()=>({number,state:'open',title:'PC Update pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f postcheck',
 user:{id:327938088},labels:[{name:'pc-job'}],
 body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',
 requestId:'pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f-postcheck',
 operation:'core-status',sourceRepository:'ansqhd5774-Choi/zgmini',
 sourceBranch:'main'})});
const jobs=()=>({total_count:1,jobs:[{name:'public-approved-a',
 status:'completed',conclusion:'failure',steps:[
 {name:'Verify pinned installed Public A Controller before all host actions',conclusion:'failure'},
 {name:'Execute fixed host allowlist entry',conclusion:'skipped'},
 {name:'Upload sanitized TXT JSON and issue result',conclusion:'skipped'}]}]});
function mock({already=false,alter=()=>{}}={}){
 const fixture={event:{action:'completed',repository:repo(),workflow_run:run()},
  current:run(),issue:issue(),jobs:jobs()};
 alter(fixture);
 const calls=[];let posted=null;
 const api=async(route,opts={})=>{
  calls.push({route,...opts});
  if(route==='actions/runs/'+id+'/attempts/1')return fixture.current;
  if(route==='actions/runs/'+id+'/attempts/1/jobs?per_page=100')return fixture.jobs;
  if(route==='issues/'+number)return fixture.issue;
  if(route==='issues/'+number+'/comments?per_page=100&page=1')
   return already?[{user:{id:41898282},body:'<!-- zgmini-public-a-pin-failure:'+id+':1:'+number+' -->\nprevious'}]:[];
  if(route==='issues/'+number+'/comments'&&opts.method==='POST'){
   posted=opts.body.body;return {id:12};}
  if(route==='issues/comments/12')return {body:posted,user:{id:41898282}};
  throw Error('unexpected endpoint '+route);
 };
 return {fixture,calls,api};
}
test('exact historic Public A pin guard failure gets a static BLOCKED receipt, no PC replay',async()=>{
 const x=mock();const r=await reconcilePublicAPinFailure({event:x.fixture.event,api:x.api});
 assert.deepEqual(r,{state:'RECORDED',issueNumber:5262});
 const p=x.calls.find(z=>z.method==='POST');
 assert.equal(x.calls.filter(z=>z.method==='POST').length,1);
 assert.match(p.body.body,/INSTALLED_PUBLIC_A_PIN_VERIFICATION_FAILED/);
 assert.match(p.body.body,/46720103119/);
 assert.match(p.body.body,/not a completed postcheck/);
 assert.doesNotMatch(p.body.body,/token|node\.exe|ledgerSha256|local path/i);
});
test('same original run is idempotent and never re-submits',async()=>{
 const x=mock({already:true});
 const r=await reconcilePublicAPinFailure({event:x.fixture.event,api:x.api});
 assert.equal(r.state,'REUSED');assert.equal(x.calls.filter(z=>z.method==='POST').length,0);
});
test('wrong workflow, origin, rerun, steps, request or owner fail closed',async()=>{
 const cases=[
 f=>f.event.workflow_run.workflow_id=1,
 f=>f.event.workflow_run.conclusion='success',
 f=>f.event.workflow_run.event='workflow_dispatch',
 f=>f.event.workflow_run.run_attempt=2,
 f=>f.event.repository.private=true,
 f=>f.event.workflow_run.head_repository.id=1,
 f=>f.current.workflow_id=1,
 f=>f.current.display_title='ZGMINI PC Job issue #9999',
 f=>f.jobs.jobs[0].steps[0].conclusion='success',
 f=>f.jobs.jobs[0].steps[1].conclusion='success',
 f=>f.jobs.jobs[0].steps[2].conclusion='success',
 f=>f.jobs.total_count=101,
 f=>f.issue.title='pc-job',
 f=>f.issue.user.id=1,
 f=>f.issue.labels=[],
 f=>{const q=JSON.parse(f.issue.body);q.requestId='different';f.issue.body=JSON.stringify(q);},
 ];
 for(const mutate of cases){
  const x=mock({alter:mutate});
  const r=await reconcilePublicAPinFailure({event:x.fixture.event,api:x.api});
  assert.equal(r.state,'IGNORED',JSON.stringify(r));
  assert.equal(x.calls.filter(z=>z.method==='POST').length,0);
 }
});
test('hosted failure recorder is main-pinned, no self-hosted controller or rerun',()=>{
 const yaml=readFileSync(new URL('../.github/workflows/public-a-pin-failure-receipt.yml',import.meta.url),'utf8');
 assert.ok(yaml.includes("workflows: ['ZGMINI PC Job']"));
 for(const fixed of ['workflow_id == 404502862','runs-on: ubuntu-24.04',
   'github.event.repository.private == false',
   'github.event.workflow_run.run_attempt == 1',
   'github.event.workflow_run.conclusion == \'failure\'',
   'ref: main','persist-credentials: false','actions: read','issues: write'])
  assert.ok(yaml.includes(fixed),fixed);
 assert.doesNotMatch(yaml,/pull_request_target:|self-hosted|workflow_dispatch:|schedule:|pc-control\\controller/);
});
