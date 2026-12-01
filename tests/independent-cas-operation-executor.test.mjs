import test from 'node:test';
import assert from 'node:assert/strict';
import {executeIndependentCasObservation} from '../tools/independent-cas-operation-executor.mjs';

test('executor invokes only the handler registered for the admitted operation',async()=>{
 const calls=[];
 const result=await executeIndependentCasObservation({
  request:{operation:'writer-install-preimage-readonly',requestId:'r1'},
  identity:{ownerId:1},
  handlers:{
   CAS:()=>{calls.push('CAS');return {status:'PASS',code:'CAS'};},
   WRITER_INSTALL:({request,identity})=>{calls.push([request.requestId,identity.ownerId]);return {status:'PASS',code:'WRITER_INSTALL'};},
   WRITER_REFRESH:()=>{calls.push('WRITER_REFRESH');return {status:'PASS'};}
  }
 });
 assert.deepEqual(calls,[['r1',1]]);
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'WRITER_INSTALL');
});
test('executor denies unknown operations and missing handlers without invoking another handler',async()=>{
 let calls=0;
 for(const request of [{operation:'unknown'},{operation:'controller-b-policy-readonly'}]){
  const result=await executeIndependentCasObservation({request,handlers:{CAS:()=>{calls++;return {status:'PASS'};}}});
  assert.equal(result.status,'BLOCKED');
  assert.equal(result.code,'UNREGISTERED_OPERATION');
 }
 assert.equal(calls,0);
});
test('executor converts handler exceptions and malformed results into bounded UNKNOWN',async()=>{
 const thrown=await executeIndependentCasObservation({request:{operation:'operating-policy-cas-readonly'},handlers:{CAS:()=>{throw Error('secret');}}});
 assert.deepEqual(thrown,{status:'UNKNOWN',code:'OPERATION_HANDLER_EXCEPTION',executionAuthorized:false});
 const malformed=await executeIndependentCasObservation({request:{operation:'operating-policy-cas-readonly'},handlers:{CAS:()=>null}});
 assert.deepEqual(malformed,{status:'UNKNOWN',code:'INVALID_OPERATION_RESULT',executionAuthorized:false});
});
