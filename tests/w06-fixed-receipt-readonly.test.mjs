import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspectW06FixedReceiptsReadonly,inspectW065375ReceiptsReadonly} from '../controller/w06-fixed-receipt-readonly.mjs';
import {W06_CASES} from '../tools/w06-local-a-receipt-readonly.mjs';
const root=()=>fs.mkdtempSync(path.join(os.tmpdir(),'w06-fixed-'));
const write=(base,file,value)=>{const dest=path.join(base,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(value));};
test('missing original is UNKNOWN, never fabricated',()=>{
 const base=root();try{
  const out=inspectW06FixedReceiptsReadonly(base);
  assert.equal(out.status,'STATE_UNKNOWN');
  assert.equal(out.cases.length,2);
  assert.equal(out.providerCalls+out.d1Writes+out.operationalWrites,0);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});
test('fixed original receipts yield only finite classifications, never raw codes',()=>{
 const base=root();try{
  for(const item of W06_CASES){
   write(base,'ledger/'+item.requestId+'.json',{payloadSha:'a'.repeat(64),report:{requestId:item.requestId,status:'STATE_UNKNOWN',code:'PRIVATE_TOKEN'}});
   for(const jobId of item.jobs)write(base,'jobs/'+jobId+'/RESULT.json',{
    jobId,requestId:item.requestId,status:'STATE_UNKNOWN',
    code:'READONLY_RESULT_PROTECTION_UNVERIFIED',
    workerOutcome:{status:'PASS',code:'PRIVATE_WORKER_SECRET'},reused:false,
    result:{private:'DO_NOT_EXPOSE'}
   });
  }
  const out=inspectW06FixedReceiptsReadonly(base);
  assert.equal(out.status,'PASS');
  assert.equal(out.cases[0].jobs[0].outerClass,'PROTECTION_OBSERVATION');
  assert.equal(out.cases[0].jobs[0].workerPass,true);
  assert.equal(JSON.stringify(out).includes('PRIVATE'),false);
  assert.equal(JSON.stringify(out).includes('DO_NOT_EXPOSE'),false);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});
test('invalid identity is not reported as verified',()=>{
 const base=root();try{
  const item=W06_CASES[0],jobId=item.jobs[0];
  write(base,'jobs/'+jobId+'/RESULT.json',{jobId,requestId:'pc-unrelated',status:'PASS'});
  assert.equal(inspectW06FixedReceiptsReadonly(base).cases[0].jobs[0].identityVerified,false);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});

test('existing A registry and dispatcher include only the fixed W06 operation',()=>{
 const operations=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 const fixed=operations.operations['w06-fixed-receipt-readonly'];
 assert.equal(fixed.grade,'A');
 assert.equal(fixed.resource,'light');
 const dispatch=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');
 assert.match(dispatch,/request\.operation==='w06-fixed-receipt-readonly'/);
 assert.match(dispatch,/inspectW06FixedReceiptsReadonly\(\)/);
});
test('unknown diagnostic code cannot appear in result projection',()=>{
 const base=root();try{
  const item=W06_CASES[0];
  write(base,'ledger/'+item.requestId+'.json',{report:{requestId:item.requestId}});
  write(base,'jobs/'+item.jobs[0]+'/RESULT.json',{
   jobId:item.jobs[0],requestId:item.requestId,status:'STATE_UNKNOWN',
   code:'PRIVATE_SECRET_FROM_UNTRUSTED_RESULT',workerOutcome:{status:'FAIL',code:'SECRET'}
  });
  const result=inspectW06FixedReceiptsReadonly(base);
  assert.equal(result.cases[0].jobs[0].outerClass,'UNCLASSIFIED');
  assert.equal(JSON.stringify(result).includes('SECRET'),false);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});

test('5375 fixed receipt readback separates worker failure and protection without exposing private data',()=>{
 const base=root();try{
  const requestId='pc-w06-exact-readback-5373-20261203';
  const ids=['run-46919948043-1-seat-5','run-46919949236-1-seat-2'];
  const report=(jobId,patch)=>({schema:'ZGMINI_PC_RESULT_V1',jobId,requestId,
   operation:'cnn-public-d1-api-readback-readonly',
   actualExecutionSha:'2c667d7a4ea2770b481dc99e4e712f49f90f0fa0',
   status:'STATE_UNKNOWN',...patch});
  const first=report(ids[0],{code:'CNN_APPROVED_D1_READ_UNVERIFIED',
   result:{status:'STATE_UNKNOWN',code:'CNN_APPROVED_D1_READ_UNVERIFIED',
    failurePhase:'GIT_HEAD',private:'DO_NOT_EXPOSE'}});
  const second=report(ids[1],{code:'READONLY_RESULT_PROTECTION_UNVERIFIED',
   workerOutcome:{status:'PASS',code:'CNN_SQLITE_D1_API_1D_1W_MATCHED'},
   result:{private:'DO_NOT_EXPOSE'}});
  write(base,'ledger/'+requestId+'.json',{payloadSha:'a'.repeat(64),report:first});
  write(base,'jobs/'+ids[0]+'/RESULT.json',first);
  assert.equal(inspectW065375ReceiptsReadonly(base).status,'STATE_UNKNOWN');
  write(base,'jobs/'+ids[1]+'/RESULT.json',second);
  const out=inspectW065375ReceiptsReadonly(base);
  assert.equal(out.status,'PASS');
  assert.equal(out.jobs[0].workerClass,'D1_READ');
  assert.equal(out.jobs[0].d1Phase,'GIT_HEAD');
  assert.equal(out.jobs[1].outerClass,'PROTECTION_OBSERVATION');
  assert.equal(out.jobs[1].workerPass,true);
  assert.doesNotMatch(JSON.stringify(out),/DO_NOT_EXPOSE|actualExecutionSha|requestId/);
  write(base,'jobs/'+ids[0]+'/RESULT.json',{...first,actualExecutionSha:'f'.repeat(40)});
  assert.equal(inspectW065375ReceiptsReadonly(base).status,'STATE_UNKNOWN');
  write(base,'jobs/'+ids[0]+'/RESULT.json',{...first,code:'PRIVATE_SECRET',
   result:{status:'STATE_UNKNOWN',code:'PRIVATE_SECRET',failurePhase:'PRIVATE_SECRET'}});
  const safe=inspectW065375ReceiptsReadonly(base);
  assert.equal(safe.jobs[0].outerClass,'UNCLASSIFIED');
  assert.equal(safe.jobs[0].d1Phase,null);
  assert.doesNotMatch(JSON.stringify(safe),/PRIVATE_SECRET/);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});
