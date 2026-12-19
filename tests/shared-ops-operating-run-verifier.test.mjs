import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyOperatingInventoryRun} from '../tools/shared-ops-operating-run-verifier.mjs';
const issueNumber=8108;
const run={id:50413044685,repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',id:1442936296,owner:{id:327938088}},actor:{id:327938088},triggering_actor:{id:327938088},event:'issues',path:'.github/workflows/pc-process-inventory-readonly.yml',name:'ZGMINI Operating PC Process Inventory Readonly',display_title:'ZGMINI Operating Process Inventory issue #8108',status:'completed',conclusion:'success',run_attempt:1,head_sha:'a'.repeat(40),updated_at:'2026-12-19T00:02:00Z'};
const jobs=[{name:'operating-process-snapshot',run_id:run.id,status:'completed',conclusion:'success',started_at:'2026-12-19T00:00:00Z',completed_at:'2026-12-19T00:01:00Z'}];
const now=Date.parse('2026-12-19T00:03:00Z');
const verify=(r=run,j=jobs)=>verifyOperatingInventoryRun({run:r,jobs:j,issueNumber,now,maxAgeMs:300000});
test('accepts authenticated completed operating job',()=>assert.equal(verify().runId,String(run.id)));
test('rejects skipped latest run even if workflow completed',()=>assert.equal(verify({...run,conclusion:'skipped'},[{...jobs[0],conclusion:'skipped'}]),null));
test('rejects successful workflow without successful PC job',()=>assert.equal(verify(run,[{...jobs[0],conclusion:'skipped'}]),null));
test('rejects wrong owner, workflow, issue and attempt',()=>{
 for(const patch of [{actor:{id:1}},{triggering_actor:{id:1}},{path:'other.yml'},{display_title:'ZGMINI Operating Process Inventory issue #8107'},{run_attempt:2},{event:'workflow_dispatch'}])assert.equal(verify({...run,...patch}),null);
});
test('rejects absent, duplicate and mismatched operating jobs',()=>{
 for(const j of [[],[...jobs,...jobs],[{...jobs[0],run_id:1}]])assert.equal(verify(run,j),null);
});

test('rejects unpinned run and missing job execution timestamps',()=>{
 assert.equal(verify({...run,head_sha:null}),null);
 assert.equal(verify(run,[{...jobs[0],completed_at:null}]),null);
 assert.equal(verify(run,[{...jobs[0],completed_at:'2026-12-18T00:00:00Z'}]),null);
});
test('accepts GitHub workflow path with main ref suffix',()=>assert.ok(verify({...run,path:run.path+'@main'})));

test('rejects stale, future and missing workflow observation time',()=>{
 assert.equal(verify({...run,updated_at:null}),null);
 assert.equal(verify({...run,updated_at:'2026-12-18T23:00:00Z'}),null);
 assert.equal(verify({...run,updated_at:'2026-12-19T00:04:00Z'}),null);
 assert.equal(verifyOperatingInventoryRun({run,jobs,issueNumber}),null);
 assert.equal(verify(run,[{...jobs[0],completed_at:'2026-12-19T00:03:00Z'}]),null);
});
