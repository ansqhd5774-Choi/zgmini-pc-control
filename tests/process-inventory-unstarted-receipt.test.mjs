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
 const runId=f.event.workflow_run.id,issueNumber=f.issue.number;
 const api=async(route,{method='GET',body}={})=>{
  calls.push({route,method,body});
  if(route==='actions/runs/'+runId+'/attempts/1')return f.current;
  if(route==='actions/runs/'+runId+'/attempts/1/jobs?per_page=100')return f.jobs;
  if(/^issues\/[0-9]+$/.test(route))return f.issue;
  if(route==='issues/'+issueNumber+'/comments?per_page=100&page=1')
   return existing?[{user:{id:41898282},body:'<!-- zgmini-process-inventory-unstarted:'+runId+':1:'+issueNumber+' -->\nprior'}]:[];
  if(route==='issues/'+issueNumber+'/comments'&&method==='POST'){posted=body.body;return {id:771};}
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
 assert.match(calls[0].body.body,/cause is UNKNOWN/);
 assert.match(calls[0].body.body,/backup-byte observation and sanitized result upload are not verified/);
 assert.doesNotMatch(calls[0].body.body,/Bearer|raw bytes|ledgerSha256|github_pat_/i);
});
test('unstarted observation receipt idempotently reuses exact existing bot marker',async()=>{
 const x=fixture({existing:true});const r=await reportUnstartedWP06Inventory({event:x.f.event,api:x.api});
 assert.equal(r.state,'REUSED');assert.equal(x.calls.filter(t=>t.method==='POST').length,0);
});
test('wrong actor/branch/version, unverified issue, started controller or invalid run fail closed',async()=>{
 const cases=[
 f=>f.current.id=1,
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
test('future run-name binds new original WP06 Issue #5400, not only historical #5298',async()=>{
 const x=fixture({alter:f=>{
  const id=46750000001;
  f.event.workflow_run.id=id;f.current.id=id;
  f.current.head_sha='a'.repeat(40);f.event.workflow_run.head_sha='a'.repeat(40);
  f.current.display_title='ZGMINI Operating Process Inventory issue #5400';
  f.event.workflow_run.display_title=f.current.display_title;
  f.issue.number=5400;
  f.issue.body=JSON.stringify({...JSON.parse(f.issue.body),
   requestId:'52590001-4cba-4f29-9da1-202612020003'});
 }});
 const r=await reportUnstartedWP06Inventory({event:x.f.event,api:x.api});
 assert.deepEqual(r,{state:'RECORDED',issueNumber:5400});
 assert.equal(x.calls.filter(v=>v.method==='POST'&&v.route==='issues/5400/comments').length,1);
});
test('future report refuses mismatched issue id, wrong probe or invalid/ambiguous request',async()=>{
 const make=f=>{
  const id=46750000001;
  f.event.workflow_run.id=id;f.current.id=id;
  f.current.head_sha='a'.repeat(40);f.event.workflow_run.head_sha='a'.repeat(40);
  f.current.display_title='ZGMINI Operating Process Inventory issue #5400';
  f.issue.number=5400;
  f.issue.body=JSON.stringify({...JSON.parse(f.issue.body),
   requestId:'52590001-4cba-4f29-9da1-202612020003'});
 };
 for(const mutate of [
  f=>f.issue.number=5298,
  f=>{const b=JSON.parse(f.issue.body);b.probe='unrelated';f.issue.body=JSON.stringify(b);},
  f=>{const b=JSON.parse(f.issue.body);b.requestId='bad';f.issue.body=JSON.stringify(b);},
  f=>{const b=JSON.parse(f.issue.body);b.extra='unexpected';f.issue.body=JSON.stringify(b);},
  f=>f.issue.title='pc-job',
  f=>f.current.display_title='ZGMINI Operating Process Inventory issue #9999',
 ]){
  const x=fixture({alter:f=>{make(f);mutate(f);}});
  const r=await reportUnstartedWP06Inventory({event:x.f.event,api:x.api});
  assert.equal(r.state,'IGNORED',JSON.stringify(r));
  assert.equal(x.calls.filter(v=>v.method==='POST').length,0);
 }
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

test('both PR and Main hosted CI listen to the exact WP06 receipt source and tests',()=>{
 const yaml=readFileSync(new URL('../.github/workflows/public-event-negative-contract-ci.yml',import.meta.url),'utf8');
 const pull=yaml.split('  pull_request:')[1]?.split('  push:')[0]??'';
 const push=yaml.split('  push:')[1]?.split('permissions:')[0]??'';
 for(const section of [pull,push])
  for(const file of ["scripts/process-inventory-unstarted-receipt.mjs",
   "tests/process-inventory-unstarted-receipt.test.mjs"])
   assert.ok(section.includes("      - '"+file+"'"),file);
});

test('exact hosted status jobs preserve independent original unstarted receipt',async()=>{
 const x=fixture({alter:f=>{
  f.jobs.jobs.push({name:'acknowledge-request',status:'completed',conclusion:'success'},
   {name:'report-execution-status',status:'completed',conclusion:'success'});
  f.jobs.total_count=3;
 }});
 const r=await reportUnstartedWP06Inventory({event:x.f.event,api:x.api});
 assert.equal(r.state,'RECORDED');
 assert.equal(x.calls.filter(v=>v.method==='POST').length,1);
});
test('unexpected or duplicate workflow jobs are not treated as a verified interruption',async()=>{
 for(const names of [['unexpected','report-execution-status'],['operating-process-snapshot','report-execution-status']]){
  const x=fixture({alter:f=>{
   f.jobs.jobs.push(...names.map(name=>({name,status:'completed',conclusion:'success'})));
   f.jobs.total_count=3;
  }});
  assert.equal((await reportUnstartedWP06Inventory({event:x.f.event,api:x.api})).state,'IGNORED');
  assert.equal(x.calls.filter(v=>v.method==='POST').length,0);
 }
});
test('hosted acknowledgement and failure reporting do not gate or expand PC execution',()=>{
 const source=readFileSync(new URL('../.github/workflows/pc-process-inventory-readonly.yml',import.meta.url),'utf8');
 const ack=source.split('  acknowledge-request:\n')[1].split('  operating-process-snapshot:\n')[0];
 const pc=source.split('  operating-process-snapshot:\n')[1].split('  report-execution-status:\n')[0];
 const report=source.split('  report-execution-status:\n')[1];
 for(const job of [ack,report]){
  assert.match(job,/runs-on: ubuntu-24\.04/);
  assert.match(job,/permissions:\n      issues: write/);
  assert.doesNotMatch(job,/self-hosted|contents: write|actions\/checkout|github\.actor|github\.event\.issue\.body|github\.event\.issue\.user|secrets\./);
  assert.match(job,/\.user\.id == 41898282/);
  assert.match(job,/zgmini-pc-process-status:/);
 }
 assert.doesNotMatch(pc,/needs:/);
 assert.match(pc,/github\.actor_id == 327938088/);
 assert.match(pc,/github\.run_attempt == 1/);
 assert.match(report,/always\(\)/);
 assert.match(report,/--method PATCH/);
 assert.match(report,/skipped\|failure\|cancelled/);
});
