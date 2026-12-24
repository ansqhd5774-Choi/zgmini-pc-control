import test from 'node:test';
import assert from 'node:assert/strict';
import {bindFscProbe,executeFscProbe,FSC_PROBE_SOURCE} from '../controller/fsc-2535-probe-contract.mjs';
const input={sourceSha:FSC_PROBE_SOURCE,date:'20261221'};
test('FSC binds fixed entry and date',()=>assert.deepEqual(bindFscProbe(input).args,['--fsc-probe','20261221']));
test('FSC rejects arbitrary source and command fields',()=>{for(const x of [{...input,sourceSha:'a'.repeat(40)},{...input,command:'node'},{...input,env:{}},{...input,date:'20260230'}])assert.throws(()=>bindFscProbe(x),/FSC_PROBE_CONTRACT/);});
test('FSC binds bounded history',()=>assert.deepEqual(bindFscProbe({...input,history:{kind:'bond',idxNm:'fixture',beginBasDt:'20200101',endBasDt:'20261222'}}).args.slice(2),['bond','fixture','20200101','20261222']));
test('FSC fails closed without approved runner',async()=>assert.rejects(executeFscProbe(input),/FSC_PROBE_RUNNER_NOT_BOUND/));
test('FSC rejects publication or operational writes',async()=>{for(const result of [{status:'PASS',operationalWrites:1,publicationAllowed:false},{status:'PASS',operationalWrites:0,publicationAllowed:true}])await assert.rejects(executeFscProbe(input,{runVerifiedSource:async()=>result}),/FSC_PROBE_RESULT_REJECTED/);});
test('FSC accepts isolated result',async()=>{const result={status:'PASS',operationalWrites:0,publicationAllowed:false,result:{publicationAllowed:false}};assert.equal(await executeFscProbe(input,{runVerifiedSource:async spec=>{assert.equal(spec.sourceSha,FSC_PROBE_SOURCE);return result;}}),result);});

const extended={kind:'extended',idxNm:'equities-options',beginBasDt:'20261201',endBasDt:'20261222'};
test('FSC extended binds fixed registered source and mode',()=>assert.deepEqual(bindFscProbe({...input,history:extended}).args,['--fsc-probe','20261221','extended','equities-options','20261201','20261222']));
test('FSC extended rejects arbitrary mode and excessive range',()=>{for(const history of [{...extended,idxNm:'other'},{...extended,beginBasDt:'20260101'},{...extended,endBasDt:'20260230'}])assert.throws(()=>bindFscProbe({...input,history}),/FSC_PROBE_CONTRACT/);});

const long={kind:'long-options',idxNm:'1500',beginBasDt:'20230101',endBasDt:'20261201'};
test('FSC long options binds exact CLI order and timeout',()=>{const x=bindFscProbe({...input,history:long});assert.deepEqual(x.args,['--fsc-probe','20261221','long-options','20230101','20261201','1500']);assert.equal(x.timeoutSeconds,1800);assert.equal(bindFscProbe(input).timeoutSeconds,180);assert.equal(x.publicationAllowed,false)});
test('FSC long options rejects invalid caps and range',()=>{for(const history of [{...long,idxNm:'0'},{...long,idxNm:'2001'},{...long,idxNm:'1.5'},{...long,beginBasDt:'20200101'},{...long,endBasDt:'20261222'}])assert.throws(()=>bindFscProbe({...input,history}),/FSC_PROBE_CONTRACT/)});
