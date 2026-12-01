import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspectW06FixedReceiptsReadonly} from '../controller/w06-fixed-receipt-readonly.mjs';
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
