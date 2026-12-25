import test from 'node:test';
import assert from 'node:assert/strict';
import {FSC_KONEX_REPLAY_SOURCE,bindFscProbe,executeFscProbe} from '../controller/fsc-2535-probe-contract.mjs';
import {copyApprovedFscSource} from '../controller/fsc-2535-isolated-source.mjs';
const input={sourceSha:FSC_KONEX_REPLAY_SOURCE,date:'20261223'};
test('KONEX replay admits exact SHA and fixed command only',()=>{
 assert.deepEqual(bindFscProbe(input).args,['--konex-replay-readonly']);
 assert.throws(()=>bindFscProbe({...input,sourceSha:'0'.repeat(40)}),/FSC_PROBE_CONTRACT/);
 assert.throws(()=>bindFscProbe({...input,history:{}}),/FSC_PROBE_CONTRACT/);
 assert.throws(()=>bindFscProbe({...input,command:'other'}),/FSC_PROBE_CONTRACT/);
 assert.throws(()=>copyApprovedFscSource({host:{approvedSources:{}},sourceSha:input.sourceSha}),/FSC_SOURCE_NOT_APPROVED/);
});
test('KONEX replay rejects altered publication and write receipts',async()=>{
 const result={status:'PASS',operationalWrites:0,publicationAllowed:false,result:{publicationAllowed:false}};
 assert.deepEqual(await executeFscProbe(input,{runVerifiedSource:async()=>result}),result);
 for(const bad of [{...result,operationalWrites:1},{...result,publicationAllowed:true},{...result,result:{publicationAllowed:true}}]){
  await assert.rejects(executeFscProbe(input,{runVerifiedSource:async()=>bad}),/FSC_PROBE_RESULT_REJECTED/);
 }
});
