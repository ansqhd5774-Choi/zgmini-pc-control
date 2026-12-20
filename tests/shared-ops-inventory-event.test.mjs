import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isInventoryCompletion} from '../tools/shared-ops-inventory-event.mjs';
const valid=()=>({action:'completed',repository:{id:1442936296,owner:{id:327938088}},workflow_run:{id:50479235040,repository:{id:1442936296},actor:{id:327938088},triggering_actor:{id:327938088},path:'.github/workflows/pc-process-inventory-readonly.yml',event:'issues',run_attempt:1,status:'completed',conclusion:'success'}});
test('authenticated inventory completion accepted',()=>assert.equal(isInventoryCompletion(valid()),true));
test('invalid completion provenance rejected',()=>{
 for(const [key,value] of Object.entries({id:0,repository:{id:1},actor:{id:1},triggering_actor:{id:1},path:'other.yml',event:'push',run_attempt:2,status:'in_progress',conclusion:'failure'})){
  const e=valid();e.workflow_run[key]=value;assert.ok(!isInventoryCompletion(e),key);
 }
 for(const e of [null,{}, {...valid(),action:'requested'},{...valid(),repository:{id:1442936296,owner:{id:1}}}])assert.ok(!isInventoryCompletion(e));
});
test('workflow completion trigger retains pinned execution checkout and authenticated gate',()=>{
 const w=readFileSync(new URL('../.github/workflows/shared-ops-8074.yml',import.meta.url),'utf8');
 assert.match(w,/workflow_run:\s+workflows: \['ZGMINI Operating PC Process Inventory Readonly', 'ZGMINI Independent CAS 16-Module Refresh Preflight \(Read-only\)'\]\s+types: \[completed\]/);
 assert.match(w,/github.event.workflow_run.conclusion == 'success'/);
 assert.match(w,/github.event.workflow_run.run_attempt == 1/);
 assert.match(w,/ref: \$\{\{ github\.sha \}\}/);
});
