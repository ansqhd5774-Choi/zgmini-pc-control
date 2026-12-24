import test from 'node:test';
import assert from 'node:assert/strict';
import {FSC_PROBE_SOURCE,bindFscProbe} from '../controller/fsc-2535-probe-contract.mjs';
test('registered FSC source is accepted and superseded source rejected',()=>{
 assert.equal(FSC_PROBE_SOURCE,'8760dca18ca7ce143f62776fd41c445290736c5c');
 assert.throws(()=>bindFscProbe({sourceSha:'4effb416ba590078fe46ffcad2935676520e9e97',date:'20261221'}),/FSC_PROBE_CONTRACT/);
 assert.equal(bindFscProbe({sourceSha:FSC_PROBE_SOURCE,date:'20261221'}).sourceSha,FSC_PROBE_SOURCE);
 assert.throws(()=>bindFscProbe({sourceSha:'5e08151076cd6dab1a7ddc3996172812a5752f8b',date:'20261221'}),/FSC_PROBE_CONTRACT/);
 assert.throws(()=>bindFscProbe({sourceSha:'29642dccc513997958b76c0730225c481cd47ace',date:'20261221'}),/FSC_PROBE_CONTRACT/);
});
