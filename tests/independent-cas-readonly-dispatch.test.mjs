import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {processIndependentCasReadOnly} from '../tools/independent-cas-readonly-dispatch.mjs';
const repository={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'};
const request={schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)};
const issue={number:51,user:{id:327938088,login:'ansqhd5774-Choi'},state:'open',title:'pc-independent-cas-readonly',body:JSON.stringify(request)};
function fixture(t){const receiptDirectory=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'cas-dispatch-'));t.after(()=>fs.rmSync(receiptDirectory,{recursive:true,force:true}));return {repository,issues:[issue],readerVerified:true,receiptDirectory,at:'2026-11-29T00:00:00.000Z'};}
test('dispatch observes and returns durable non-authorizing receipt',async t=>{
 const x=fixture(t);let calls=0;const out=await processIndependentCasReadOnly({...x,observe:async()=>{calls++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}});
 assert.equal(calls,1);assert.equal(out.status,'PASS');assert.equal(out.executionAuthorized,false);
 assert.equal(fs.existsSync(path.join(x.receiptDirectory,request.requestId+'.result.json')),true);
});
test('observer failure is recorded as UNKNOWN',async t=>{
 const x=fixture(t);const out=await processIndependentCasReadOnly({...x,observe:async()=>{throw Error('offline');}});
 assert.equal(out.status,'UNKNOWN');assert.equal(out.code,'OBSERVER_EXCEPTION');
});
test('invalid observer result cannot be accepted',async t=>{
 const x=fixture(t);const out=await processIndependentCasReadOnly({...x,observe:async()=>({status:'PASS',executionAuthorized:true})});
 assert.equal(out.status,'BLOCKED');assert.equal(out.executionAuthorized,false);
});
test('missing observer fails closed before claim',async t=>{
 const x=fixture(t);const out=await processIndependentCasReadOnly(x);assert.equal(out.code,'OBSERVER_UNAVAILABLE');
 assert.deepEqual(fs.readdirSync(x.receiptDirectory),[]);
});
