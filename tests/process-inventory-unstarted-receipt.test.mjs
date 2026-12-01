import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reportUnstartedWP06Inventory} from '../scripts/process-inventory-unstarted-receipt.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const repo=()=>({id:1442936296,full_name:REPO,private:false,owner:{id:327938088}});
const run=()=>({id:46734900640,workflow_id:415184550,
 name:'ZGMINI Operating PC Process Inventory Readonly',
 path:'.github/workflows/pc-process-inventory-readonly.yml',
 event:'issues',run_attempt:1,status:'completed',conclusion:'failure',
 head_branch:'main',head_sha:'9bad7cf147ff47dc7e188c9daeee6507c55f2e99',
 actor:{id:327938088},repository:repo(),head_repository:repo(),
 created_at:'2026-12-01T20:11:36Z',display_title:'pc-process-inventory-readonly'});
const issue=()=>({number:5298,state:'open',title:'pc-process-inventory-readonly',
 user:{id:327938088},created_at:'2026-12-01T20:11:31Z',
 body:JSON.stringify({schema:'ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1',
 operation:'process-inventory-readonly',role:'operating',
 requestId:'52590000-4cba-4f29-9da1-202612020002',
 probe:'wp06-5259-maintenance-status-readonly'})});
const jobs=()=>({total_count:1,jobs:[{name:'operating-process-snapshot',
 status:'completed',conclusion:'failure',steps:[
 {name:'Set up job',status:'completed',conclusion:'success'},
 {name:'Run actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
 status:'in_progress',conclusion:null},
 {name:'Collect read-only runtime process snapshot on existing operating PC',status:'pending',conclusion:null}]}]});
function fixture({alter=()=>{},existing=false}={}){
 const f={event:{action:'completed',repository:repo(),workflow_run:run()},
  current:run(),issue:issue(),jobs:jobs()};
 alter(f);let posted=null;const calls=[];
 const api=async(route,{method='GET',body}={})=>{
  calls.push({route,method,body});
  if(route==='actions/runs/46734900640/attempts/1')return f.current;
  if(route==='actions/runs/46734900640/attempts/1/jobs?per_page=100')return f.jobs;
  if(route==='issues/5298')return f.issue;
  if(route==='issues/5298/comments?per_page=100&page=1')
   return existing?[{user:{id:41898282},body:'<!-- zgmini-process-inventory-unstarted:46734900640:1:5298 -->\nprior'}]:[];
  if(route==='issues/5298/comments'&&method==='POST'){posted=body.body;return {id:771};}
  if(route==='issues/comments/771')return {body:posted,user:{id:41898282}};
  throw Error('Unexpected: '+route);
 };
 return {f,calls,api};
}
test('exact interrupted #5298 observation records a BLOCKED receipt, never a backup PASS',async()=>{
 const x=fixture();const r=await reportUnstartedWP06Inventory({event:x.f.event,api:x.api});
 assert.deepEqual(r,{state:'RECORDED',issueNumber:5298});
 const calls=x.calls.filter(y=>y.method==='POST');
 assert.equal(calls.length,1);
 assert.match(calls[0].body.body,/PROCESS_INVENTORY_OBSERVATION_NOT_STARTED/);
 assert.match(calls[0].body.body,/reason is UNKNOWN/);
 assert.match(calls[0].body.body,/backup-byte observation and sanitized result upload are not verified/);
 assert.doesNotMatch(calls[0].body.body,/Bearer|raw bytes|ledgerSha256|authorization/i);
});
test('unstarted observation receipt idempotently reuses exact existing bot marker',async()=>{
 const x=fixture({existing:true});const r=await reportUnstartedWP06Inventory({event:x.f.event,api:x.api});
 assert.equal(r.state,'REUSED');assert.equal(x.calls.filter(t=>t.method==='POST').length,0);
});
test('wrong actor/branch/version, unverified issue, started controller or invalid run fail closed',async()=>{
 const cases=[
 f=>f.event.workflow_run.id=1,
 f=>f.event.repository.private=true,
 f=>f.current.workflow_id=1,
 f=>f.current.head_sha='a'.repeat(40),
 f=>f.current.display_title='ZGMINI Operating Process Inventory issue #7777',
 f=>f.current.run_attempt=2,
 f=>f.jobs.total_count=2,
 f=>f.jobs.jobs[0].steps[2].conclusion='success',
 f=>{f.jobs.jobs[0].steps[2].status='completed';f.jobs.jobs[0].steps[2].conclusion='failure';},
 f=>f.issue.state='closed',
 f=>f.issue.user.id=1234,
 f=>f.issue.body=JSON.stringify({schema:'WRONG'}),
 f=>f.issue.created_at='2020-01-01T00:00:00Z'
 ];
 for(const mutate of cases){
  const x=fixture({alter:mutate});
  const r=await reportUnstartedWP06Inventory({event:x.f.event,api:x.api});
  assert.equal(r.state,'IGNORED',JSON.stringify(r));
  assert.equal(x.calls.filter(v=>v.method==='POST').length,0);
 }
});
test('future run-name binds original issue identity rather than guessed issue chronology',async()=>{
 const x=fixture({alter:f=>{
  f.current.id=46734900640;f.current.head_sha='a'.repeat(40);
  f.event.workflow_run.head_sha='a'.repeat(40);
  f.current.display_title='ZGMINI Operating Process Inventory issue #5298';
 }});
 const r=await reportUnstartedWP06Inventory({event:x.f.event,api:x.api});
 assert.equal(r.state,'RECORDED');
});
test('hosted failure receipt and inventory run-name have no new PC action entry',()=>{
 const y=readFileSync(new URL('../.github/workflows/process-inventory-unstarted-receipt.yml',import.meta.url),'utf8');
 const source=readFileSync(new URL('../.github/workflows/pc-process-inventory-readonly.yml',import.meta.url),'utf8');
 assert.ok(source.includes("run-name: 'ZGMINI Operating Process Inventory issue #"));
 for(const text of ['runs-on: ubuntu-24.04','workflow_id == 415184550',
  'ref: main','persist-credentials: false','issues: write',
  'github.event.workflow_run.run_attempt == 1',
  'github.event.workflow_run.conclusion == \'failure\''])
  assert.ok(y.includes(text),text);
 assert.doesNotMatch(y,/self-hosted|workflow_dispatch:|schedule:|pull_request_target:|controller\/entry/);
});
