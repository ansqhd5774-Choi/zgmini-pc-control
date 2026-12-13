import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projectTechnicalEvidence} from '../controller/core-source-context.mjs';
import {developmentHostFailureEvidence} from '../controller/operations.mjs';
// Isolated branch regression; does not spawn Host or execute operational jobs.
const source=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');
const start=source.indexOf('  const hostFailure={');
const end=source.indexOf('  let child;',start);
assert.ok(start>=0&&end>start);
const branch=new Function('hostResult','blocked','developmentHostFailureEvidence',source.slice(start,end)+'return null;');
for(const [status,code,terminationVerified,cleanupFailed] of [
 ['FAILED','TIMEOUT',true,false],
 ['FAILED','CHILD_EXIT_NONZERO',true,true],
 ['STATE_UNKNOWN','TIMEOUT',false,false],
 ['FAILED','SECRET_TEST',true,false],
 ['COMPLETED','HOST_PROCESS_EXITED',true,true],
 ['COMPLETED','HOST_PROCESS_EXITED',true,false]
]){
 test('Host '+status+' '+code+' cleanup='+cleanupFailed,()=>{
  const result=branch({status,code,terminationVerified,cleanupFailed},code=>({status:'BLOCKED',code}),developmentHostFailureEvidence);
  if(status==='COMPLETED'&&!cleanupFailed){assert.equal(result,null);return;}
  assert.equal(result.code,status==='STATE_UNKNOWN'?'DEV_HOST_TERMINATION_UNVERIFIED':'DEV_HOST_EXECUTION_FAILED');
  assert.equal(result.status,status==='STATE_UNKNOWN'?'STATE_UNKNOWN':'BLOCKED');
  assert.equal(result.terminationVerified,terminationVerified);
  assert.deepEqual(result.hostFailure,{code:code==='SECRET_TEST'?'UNKNOWN':code,cleanupFailed});
 });
}
for(const hostFailure of [{code:'TIMEOUT',cleanupFailed:false},{code:'CHILD_EXIT_NONZERO',cleanupFailed:true},{code:'UNKNOWN',cleanupFailed:false}]){
 test('Projection '+hostFailure.code,()=>{
  const result=projectTechnicalEvidence({status:'BLOCKED',code:'DEV_HOST_EXECUTION_FAILED',hostFailure,stdout:'private',stderr:'private'});
  assert.deepEqual(result.value.hostFailure,hostFailure);
  assert.equal(result.value.status,'BLOCKED');
  assert.equal(result.returnContract.status,'COMPLETE');
  assert.equal(Object.hasOwn(result.value,'stdout'),false);
  assert.equal(Object.hasOwn(result.value,'stderr'),false);
 });
}
