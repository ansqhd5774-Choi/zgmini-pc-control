import test from 'node:test';
import assert from 'node:assert/strict';
import {FSC_PROBE_SOURCE,bindFscProbe} from '../controller/fsc-2535-probe-contract.mjs';
test('registered FSC source is accepted and superseded source rejected',()=>{
 assert.equal(FSC_PROBE_SOURCE,'5e08151076cd6dab1a7ddc3996172812a5752f8b');
 assert.equal(bindFscProbe({sourceSha:FSC_PROBE_SOURCE,date:'20261221'}).sourceSha,FSC_PROBE_SOURCE);
 assert.throws(()=>bindFscProbe({sourceSha:'29642dccc513997958b76c0730225c481cd47ace',date:'20261221'}),/FSC_PROBE_CONTRACT/);
});
