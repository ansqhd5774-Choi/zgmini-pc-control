import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {Worker} from 'node:worker_threads';
import {claimIndependentCasReceipt,finalizeIndependentCasReceipt} from '../tools/independent-cas-receipt-store.mjs';
const id='12345678-1234-4234-8234-123456789abc';
function fixture(t){const directory=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'receipt-race-'));t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));return {directory,request:{requestId:id},issueNumber:41,at:'2026-11-29T00:00:00.000Z'};}
function workerClaim(data){return new Promise((resolve,reject)=>{const w=new Worker(new URL('./fixtures/independent-cas-receipt-claim-worker.mjs',import.meta.url),{workerData:data});w.once('message',resolve);w.once('error',reject);w.once('exit',code=>{if(code!==0)reject(Error('worker exit '+code));});});}
test('16 worker threads create exactly one running receipt',async t=>{
 const x=fixture(t);const outcomes=await Promise.all(Array.from({length:16},()=>workerClaim(x)));
 assert.equal(outcomes.filter(v=>v.status==='CLAIMED').length,1);
 assert.equal(fs.readdirSync(x.directory).filter(n=>n===id+'.json').length,1);
 assert.equal(outcomes.every(v=>v.executionAuthorized===false),true);
});
test('concurrent terminal writes preserve first result',async t=>{
 const x=fixture(t);assert.equal(claimIndependentCasReceipt(x).status,'CLAIMED');
 const outcomes=await Promise.all([
  Promise.resolve().then(()=>finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED'})),
  Promise.resolve().then(()=>finalizeIndependentCasReceipt({...x,status:'BLOCKED',code:'OTHER_RESULT'}))
 ]);
 const stored=JSON.parse(fs.readFileSync(path.join(x.directory,id+'.result.json'),'utf8'));
 assert.ok(['PASS','BLOCKED'].includes(stored.status));
 assert.equal(outcomes.filter(v=>v.status==='FINALIZED').length,1);
 assert.equal(outcomes.every(v=>v.executionAuthorized===false),true);
});
test('invalid request identifier cannot create a file',t=>{
 const x=fixture(t);const result=claimIndependentCasReceipt({...x,request:{requestId:'../../escape'}});
 assert.equal(result.status,'BLOCKED');assert.deepEqual(fs.readdirSync(x.directory),[]);
});
