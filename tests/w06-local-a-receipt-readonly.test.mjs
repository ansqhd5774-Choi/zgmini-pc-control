import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {summarizeW06Receipts,W06_CASES} from '../tools/w06-local-a-receipt-readonly.mjs';
const fixture=()=>fs.mkdtempSync(path.join(os.tmpdir(),'w06-a-receipt-'));
const put=(root,rel,obj)=>{
 const file=path.join(root,rel);fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,JSON.stringify(obj));
};
test('missing original receipts stay missing, no guessed result',()=>{
 const root=fixture();
 try{
  const out=summarizeW06Receipts(root);
  assert.equal(out.networkCalls,0);assert.equal(out.mutationCount,0);
  assert.equal(out.results.length,2);
  assert.equal(out.results[0].ledgerState,'MISSING');
  assert.deepEqual(out.results[0].jobs.map(x=>x.fileState),['MISSING','MISSING']);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('local status, worker result and reuse are separated without raw data leakage',()=>{
 const root=fixture();
 try{
  const c=W06_CASES[1],jobId=c.jobs[0];
  put(root,'ledger/'+c.requestId+'.json',{payloadSha:'not-returned',
   report:{requestId:c.requestId,status:'STATE_UNKNOWN',code:'READONLY_RESULT_PROTECTION_UNVERIFIED',
   firstFail:'PROTECTED_STATE_OBSERVATION',secret:'must-not-appear'}});
  put(root,'jobs/'+jobId+'/RESULT.json',{jobId,requestId:c.requestId,
   status:'STATE_UNKNOWN',code:'READONLY_RESULT_PROTECTION_UNVERIFIED',
   firstFail:'PROTECTED_STATE_OBSERVATION',workerOutcome:{status:'PASS',code:'CNN_SQLITE_D1_API_1D_1W_MATCHED'},
   reused:false,result:{secret:'private-sqlite-data'}});
  const data=summarizeW06Receipts(root);const row=data.results[1];
  assert.equal(row.ledgerIdentityOk,true);
  assert.equal(row.jobs[0].workerStatus,'PASS');
  assert.equal(row.jobs[0].status,'STATE_UNKNOWN');
  assert.equal(row.jobs[0].workerCode,'CNN_SQLITE_D1_API_1D_1W_MATCHED');
  assert.equal(JSON.stringify(data).includes('private-sqlite-data'),false);
  assert.equal(JSON.stringify(data).includes('must-not-appear'),false);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('forged identity in an otherwise readable file is rejected',()=>{
 const root=fixture();
 try{
  const c=W06_CASES[1];
  put(root,'jobs/'+c.jobs[0]+'/RESULT.json',{jobId:c.jobs[0],requestId:'pc-not-same',
   status:'PASS',code:'CNN_SQLITE_D1_API_1D_1W_MATCHED'});
  let row=summarizeW06Receipts(root).results[1].jobs[0];
  assert.equal(row.identityOk,false);
  assert.equal(row.status,null);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('symlinked job receipt is not read',()=>{
 const root=fixture(),other=fixture();
 try{
  const c=W06_CASES[1],target=path.join(other,'private.json');
  fs.writeFileSync(target,JSON.stringify({jobId:c.jobs[0],requestId:c.requestId,status:'PASS'}));
  fs.mkdirSync(path.join(root,'jobs',c.jobs[0]),{recursive:true});
  fs.symlinkSync(target,path.join(root,'jobs',c.jobs[0],'RESULT.json'));
  const row=summarizeW06Receipts(root).results[1].jobs[0];
  assert.equal(row.identityOk,false);
  assert.equal(row.fileState,'UNSAFE_PATH');
 }finally{fs.rmSync(root,{recursive:true,force:true});fs.rmSync(other,{recursive:true,force:true});}
});
test('absolute root is mandatory',()=>assert.throws(()=>summarizeW06Receipts('relative'),/ABSOLUTE_/));
