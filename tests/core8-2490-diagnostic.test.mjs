import test from 'node:test';
import assert from 'node:assert/strict';
import {bindCore8Probe,CORE8_PROBE_SOURCE,executeCore8Probe} from '../controller/core8-2490-probe-contract.mjs';
import {core8ChildCode} from '../controller/core8-2490-probe-runner.mjs';
test('fixed registered source and coded rejection',()=>{assert.equal(CORE8_PROBE_SOURCE,'33c6770f617d5c9ab5c74e71b93f44f3de98298e');assert.throws(()=>bindCore8Probe({sourceSha:'old'}),{code:'CORE8_PROBE_CONTRACT'});});
test('safe child codes only',()=>{assert.equal(core8ChildCode({stderr:'CORE8_SQLITE_INIT_FAILED\n'}),'CORE8_SQLITE_INIT_FAILED');assert.equal(core8ChildCode({stderr:'CORE8_PROVIDER_HTTP_403'}),'CORE8_PROVIDER_HTTP_403');assert.equal(core8ChildCode({stderr:'secret path'}),'CORE8_CHILD_FAILED');assert.equal(core8ChildCode({killed:true}),'CORE8_CHILD_TIMEOUT');});
test('invalid result fails closed',async()=>{await assert.rejects(executeCore8Probe({sourceSha:CORE8_PROBE_SOURCE},{runVerifiedSource:async()=>({status:'PASS'})}),{code:'CORE8_PROBE_RESULT_REJECTED'});});
