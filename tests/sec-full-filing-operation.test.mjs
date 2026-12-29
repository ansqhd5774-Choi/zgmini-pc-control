import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateFullFilingRequest,fullFilingTransport} from '../tools/sec-full-filing-operation.mjs';
const pin='a'.repeat(40);
function request(){const requests=[{cik:'0000001800',accession:'0000001800-24-000001',url:'https://www.sec.gov/Archives/edgar/data/1800/000000180024000001/0000001800-24-000001.txt',acceptedAt:'2024-01-01T00:00:00Z',cutoffs:['2024-02-01T00:00:00Z']}];return {schema:'ZGMINI_SEC_FULL_FILING_COLLECTION_V1',requestId:'12345678-1234-4234-8234-123456789abc',sourceSha:pin,planSha256:createHash('sha256').update(JSON.stringify(requests)).digest('hex'),requests,maxRequests:1}}
test('valid manifest',()=>assert.deepEqual(validateFullFilingRequest(request(),pin),request()));
test('wrong pin and plan rejected',()=>{assert.throws(()=>validateFullFilingRequest(request(),'b'.repeat(40)));assert.throws(()=>validateFullFilingRequest({...request(),planSha256:'0'.repeat(64)},pin))});
test('transport denies other URLs and duplicate GET',async()=>{const r=request();let calls=0;const f=fullFilingTransport(r,pin,async(u,i)=>{calls++;assert.equal(i.redirect,'manual');return new Response('ok')});await assert.rejects(f('https://example.com'));await f(r.requests[0].url);await assert.rejects(f(r.requests[0].url));assert.equal(calls,1)});

test('owner intake and durable claim prevent duplicate launch',async t=>{
 const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path');
 const {pollFullFilingIssue}=await import('../tools/sec-full-filing-operation.mjs');
 const receipts=fs.mkdtempSync(path.join(os.tmpdir(),'full-filing-'));t.after(()=>fs.rmSync(receipts,{recursive:true,force:true}));
 const issue={number:1,state:'open',title:'pc-sec-full-filing-collection',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-independent'}],body:JSON.stringify(request())};
 let launches=0;const opts={approvedSourceSha:pin,receipts,startFixedWorker:async()=>{launches++}};
 assert.equal((await pollFullFilingIssue(issue,opts)).status,'QUEUED');
 assert.equal((await pollFullFilingIssue(issue,opts)).status,'QUEUED');assert.equal(launches,1);
 await assert.rejects(pollFullFilingIssue({...issue,user:{id:1}},opts));
});
