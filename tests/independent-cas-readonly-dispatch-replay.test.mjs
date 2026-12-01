import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {processIndependentCasReadOnly} from '../tools/independent-cas-readonly-dispatch.mjs';
const repository={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'};
const request={schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)};
const issue={number:52,user:{id:327938088,login:'ansqhd5774-Choi'},state:'open',title:'pc-independent-cas-readonly',body:JSON.stringify(request)};
function fixture(t){const receiptDirectory=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'cas-dispatch-replay-'));t.after(()=>fs.rmSync(receiptDirectory,{recursive:true,force:true}));return {repository,issues:[issue],readerVerified:true,receiptDirectory,at:'2026-11-29T00:00:00.000Z'};}
test('completed request is never observed or executed again',async t=>{
 const x=fixture(t);let calls=0;const observe=async()=>{calls++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};};
 const first=await processIndependentCasReadOnly({...x,observe});
 assert.equal(first.status,'PASS');
 const second=await processIndependentCasReadOnly({...x,observe});
 assert.equal(second.status,'PASS');assert.equal(second.replayed,true);assert.equal(second.code,first.code);assert.equal(calls,1);
});
test('changed ACL/path pin blocks before creating a running claim',async t=>{
 const x=fixture(t);let observed=0;
 const result=await processIndependentCasReadOnly({...x,
  verifyTrustedPath:()=>false,
  observe:async()=>{observed++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}
 });
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'RECEIPT_TRUST_CHANGED_BEFORE_CLAIM');
 assert.equal(observed,0);
 assert.deepEqual(fs.readdirSync(x.receiptDirectory),[]);
});
test('changed ACL/path pin after observation prevents terminal receipt write',async t=>{
 const x=fixture(t);let trustChecks=0,observed=0;
 const result=await processIndependentCasReadOnly({...x,
  verifyTrustedPath:()=>++trustChecks===1,
  observe:async()=>{observed++;return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};}
 });
 assert.equal(result.status,'UNKNOWN');
 assert.equal(result.code,'RECEIPT_TRUST_CHANGED_AFTER_OBSERVATION');
 assert.equal(observed,1);
 assert.equal(fs.existsSync(path.join(x.receiptDirectory,request.requestId+'.json')),true);
 assert.equal(fs.existsSync(path.join(x.receiptDirectory,request.requestId+'.result.json')),false);
});
test('running claim blocks duplicate dispatcher',async t=>{
 const x=fixture(t);const observe=async()=>({status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false});
 // A first observer failure still finalizes UNKNOWN; the durable claim prevents a second pass.
 const first=await processIndependentCasReadOnly({...x,observe:async()=>{throw Error('simulated interruption');}});
 assert.equal(first.status,'UNKNOWN');
 const second=await processIndependentCasReadOnly({...x,observe});
 assert.notEqual(second.status,'PASS');
});
