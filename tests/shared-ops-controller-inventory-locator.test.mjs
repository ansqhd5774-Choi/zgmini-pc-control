import test from 'node:test';
import assert from 'node:assert/strict';
import {createControllerInventoryLocator} from '../tools/shared-ops-controller-inventory-locator.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',pin='a'.repeat(40),now='2026-12-19T00:10:00.000Z';
const run={id:500,created_at:'2026-12-19T00:09:00Z',path:'.github/workflows/pc-process-inventory-readonly.yml',event:'issues',run_attempt:1,status:'completed',conclusion:'success',repository:{id:1442936296},actor:{id:327938088},triggering_actor:{id:327938088},display_title:'ZGMINI Operating Process Inventory issue #7969'};
const record={runId:'500',attempt:'1',issueNumber:7969,role:'operating',requestId:'test-request',maintenance:{observedAtUtc:'2026-12-19T00:09:30.000Z'}};
function reader({runs=[run],issue={},job={},recordOverride=record,total=runs.length}={}){
 return {async get(r,path){
  assert.equal(r,repo);
  if(path==='actions/runs')return {data:{total_count:total,workflow_runs:runs}};
  if(path==='issues/7969')return {data:{number:7969,title:'pc-process-inventory-readonly',user:{id:327938088},body:'{"role":"operating"}',...issue}};
  if(path==='actions/runs/500/jobs')return {data:{total_count:1,jobs:[{name:'operating-process-snapshot',run_id:500,status:'completed',conclusion:'success',runner_name:'zgmini-pc-02',completed_at:'2026-12-19T00:09:50Z',...job}]}};
  throw Error('UNEXPECTED_PATH');
 },async snapshotFile(snapshot,r,path){assert.equal(snapshot[repo],pin);assert.equal(path,'results/pc-process-inventory-500-1-operating.json');return {revision:pin,bytes:Buffer.from(JSON.stringify(recordOverride))};}};
}
const locate=reader=>createControllerInventoryLocator({reader})({repository:repo,snapshot:{[repo]:pin},now,maxAgeMs:300000});
test('matching operating Actions run, issue, job and pinned result selected',async()=>{const r=await locate(reader());assert.equal(r?.authenticated,true);assert.equal(r?.latestVerified,true);assert.equal(r?.requestId,'test-request')});
test('skipped latest run fails closed',async()=>assert.equal(await locate(reader({runs:[{...run,conclusion:'skipped'}]})),null));
test('incomplete Actions listing fails closed',async()=>assert.equal(await locate(reader({total:101})),null));
test('wrong issue owner fails closed',async()=>assert.equal(await locate(reader({issue:{user:{id:1}}})),null));
test('failed operating job fails closed',async()=>assert.equal(await locate(reader({job:{conclusion:'failure'}})),null));
test('result/run mismatch fails closed',async()=>assert.equal(await locate(reader({recordOverride:{...record,runId:'499'}})),null));
test('expired result fails closed',async()=>assert.equal(await locate(reader({recordOverride:{...record,maintenance:{observedAtUtc:'2026-12-18T00:00:00.000Z'}}})),null));
