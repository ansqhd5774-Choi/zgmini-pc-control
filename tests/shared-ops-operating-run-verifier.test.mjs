import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyOperatingInventoryRun} from '../tools/shared-ops-operating-run-verifier.mjs';
const issueNumber=8108;
const run={id:50413044685,repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',id:1442936296,owner:{id:327938088}},actor:{id:327938088},triggering_actor:{id:327938088},event:'issues',path:'.github/workflows/pc-process-inventory-readonly.yml',name:'ZGMINI Operating PC Process Inventory Readonly',display_title:'ZGMINI Operating Process Inventory issue #8108',status:'completed',conclusion:'success',run_attempt:1};
const jobs=[{name:'operating-process-snapshot',run_id:run.id,status:'completed',conclusion:'success'}];
const verify=(r=run,j=jobs)=>verifyOperatingInventoryRun({run:r,jobs:j,issueNumber});
test('accepts authenticated completed operating job',()=>assert.equal(verify().runId,String(run.id)));
test('rejects skipped latest run even if workflow completed',()=>assert.equal(verify({...run,conclusion:'skipped'},[{...jobs[0],conclusion:'skipped'}]),null));
test('rejects successful workflow without successful PC job',()=>assert.equal(verify(run,[{...jobs[0],conclusion:'skipped'}]),null));
test('rejects wrong owner, workflow, issue and attempt',()=>{
 for(const patch of [{actor:{id:1}},{triggering_actor:{id:1}},{path:'other.yml'},{display_title:'ZGMINI Operating Process Inventory issue #8107'},{run_attempt:2},{event:'workflow_dispatch'}])assert.equal(verify({...run,...patch}),null);
});
test('rejects absent, duplicate and mismatched operating jobs',()=>{
 for(const j of [[],[...jobs,...jobs],[{...jobs[0],run_id:1}]])assert.equal(verify(run,j),null);
});
