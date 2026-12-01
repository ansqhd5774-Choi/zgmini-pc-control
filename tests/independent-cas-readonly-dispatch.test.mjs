import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {processIndependentCasReadOnly,processIndependentCasReadOnlyBatch} from '../tools/independent-cas-readonly-dispatch.mjs';
import {finalizeIndependentCasReceipt} from '../tools/independent-cas-receipt-store.mjs';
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

test('batch dispatch independently persists two requests and does not replay',async t=>{
 const x=fixture(t),secondRequest={...request,requestId:'12345678-1234-4234-8234-123456789abd'};
 const second={...issue,number:52,body:JSON.stringify(secondRequest,null,2)};
 let calls=0;
 const options={...x,issues:[second,issue],observe:async()=>{calls++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}};
 const first=await processIndependentCasReadOnlyBatch(options);
 assert.equal(first.status,'PROCESSED');assert.equal(first.results.length,2);assert.equal(calls,2);
 assert.deepEqual(first.results.map(x=>x.issueNumber),[51,52]);
 assert.equal(fs.existsSync(path.join(x.receiptDirectory,secondRequest.requestId+'.result.json')),true);
 const again=await processIndependentCasReadOnlyBatch(options);
 assert.equal(calls,2,'terminal receipts must prevent re-execution');
 assert.equal(again.results.length,2);
});
test('batch dispatch isolates invalid Owner and observer failure',async t=>{
 const x=fixture(t),secondRequest={...request,requestId:'12345678-1234-4234-8234-123456789abd'};
 const second={...issue,number:52,body:JSON.stringify(secondRequest)};
 const invalid={...issue,number:53,user:{id:2,login:'untrusted'}};
 let calls=0;
 const result=await processIndependentCasReadOnlyBatch({...x,issues:[invalid,issue,second],
  observe:async({request:r})=>{calls++;if(r.requestId===request.requestId)throw Error('fault');return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}});
 assert.equal(result.results.length,2);assert.equal(result.rejected.length,1);assert.equal(calls,2);
 assert.equal(result.results[0].status,'UNKNOWN');assert.equal(result.results[1].status,'PASS');
});

test('batch dispatch never observes ambiguous duplicate Issue numbers',async t=>{
 const x=fixture(t);
 const other={...issue,body:JSON.stringify({...request,requestId:'12345678-1234-4234-8234-123456789abd'})};
 let calls=0;
 const result=await processIndependentCasReadOnlyBatch({...x,issues:[issue,other],
  observe:async()=>{calls++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.rejected.length,2);
 assert.equal(result.results.length,0);
 assert.equal(calls,0);
});
test('batch dispatch rejects duplicate request identity across different Issue numbers',async t=>{
 const x=fixture(t);let calls=0;
 const result=await processIndependentCasReadOnlyBatch({...x,issues:[issue,{...issue,number:52}],
  observe:async()=>{calls++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.rejected.length,2);
 assert.equal(calls,0);
});

test('reconciled terminal PASS reports original outcome without observing again',async t=>{
 const x=fixture(t);let calls=0;
 const options={...x,observe:async()=>{calls++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}};
 const first=await processIndependentCasReadOnly(options);
 const second=await processIndependentCasReadOnly(options);
 assert.equal(first.status,'PASS');
 assert.equal(second.status,'PASS');
 assert.equal(second.code,'READONLY_CAS_OBSERVED');
 assert.equal(second.replayed,true);
 assert.equal(second.receipt.status,'PASS');
 assert.equal(calls,1);
});
test('reconciled terminal UNKNOWN remains UNKNOWN with original diagnostic',async t=>{
 const x=fixture(t);let calls=0;
 const options={...x,observe:async()=>{calls++;throw Error('offline');}};
 const first=await processIndependentCasReadOnly(options);
 const second=await processIndependentCasReadOnly(options);
 assert.equal(first.status,'UNKNOWN');
 assert.equal(second.status,'UNKNOWN');
 assert.equal(second.code,'OBSERVER_EXCEPTION');
 assert.equal(second.replayed,true);
 assert.equal(calls,1);
});

test('concurrent terminal finalize reports durable result rather than speculative observer status',async t=>{
 const x=fixture(t);
 const out=await processIndependentCasReadOnly({...x,observe:async()=>{
  const competing=finalizeIndependentCasReceipt({directory:x.receiptDirectory,request,issueNumber:issue.number,
   status:'UNKNOWN',code:'CONCURRENT_OBSERVATION_UNVERIFIED',at:'2026-12-01T00:00:00.000Z'});
  assert.equal(competing.status,'FINALIZED');
  return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};
 }});
 assert.equal(out.status,'UNKNOWN');
 assert.equal(out.code,'CONCURRENT_OBSERVATION_UNVERIFIED');
 assert.equal(out.receipt.status,'UNKNOWN');
 assert.equal(out.replayed,true);
});

test('batch summary exposes observer failures rather than reporting success',async t=>{
 const x=fixture(t);
 const out=await processIndependentCasReadOnlyBatch({...x,
  observe:async()=>{throw Error('offline');}});
 assert.equal(out.status,'PARTIAL');
 assert.equal(out.code,'BATCH_HAS_FAILURES');
 assert.deepEqual(out.counts,{passed:0,failed:1,rejected:0});
 assert.equal(out.results[0].code,'OBSERVER_EXCEPTION');
});
test('mixed batch preserves successful observations and reports failed count',async t=>{
 const x=fixture(t);
 const secondRequest={...request,requestId:'12345678-1234-4234-8234-123456789abd'};
 const second={...issue,number:52,body:JSON.stringify(secondRequest)};
 const out=await processIndependentCasReadOnlyBatch({...x,issues:[issue,second],
  observe:async({request:r})=>r.requestId===request.requestId
   ?{status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false}
   :{status:'UNKNOWN',code:'REMOTE_READ_FAILED',executionAuthorized:false}});
 assert.equal(out.status,'PARTIAL');
 assert.deepEqual(out.counts,{passed:1,failed:1,rejected:0});
 assert.deepEqual(out.results.map(x=>x.status),['PASS','UNKNOWN']);
});

test('valid request plus rejected non-owner reports PARTIAL while processing valid request',async t=>{
 const x=fixture(t),invalid={...issue,number:53,user:{id:2,login:'other'}};
 let calls=0;
 const out=await processIndependentCasReadOnlyBatch({...x,issues:[issue,invalid],
  observe:async()=>{calls++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}});
 assert.equal(calls,1);
 assert.equal(out.status,'PARTIAL');
 assert.equal(out.code,'BATCH_HAS_FAILURES');
 assert.deepEqual(out.counts,{passed:1,failed:0,rejected:1});
});
test('batch of only rejected requests never invokes observer',async t=>{
 const x=fixture(t),invalid={...issue,user:{id:2,login:'other'}};
 let calls=0;
 const out=await processIndependentCasReadOnlyBatch({...x,issues:[invalid],
  observe:async()=>{calls++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}});
 assert.equal(calls,0);
 assert.equal(out.status,'BLOCKED');
 assert.equal(out.rejected.length,1);
});
