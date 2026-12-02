import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateRequest} from '../controller/common.mjs';
import {runOperation} from '../controller/operations.mjs';

test('retired Alpaca operation cannot reach local data or provider execution',async()=>{
 const result=await runOperation({operation:'alpaca-quota-readonly'},{get dataRoot(){return undefined;},queryTask(){throw Error('unexpected task access');}});
 assert.deepEqual(result,{status:'BLOCKED',code:'PROVIDER_REMOVED_ALPACA_REQUEST_DENIED',operationalWrites:0,providerCalls:0,d1Writes:0});
});

test('retired Alpaca is excluded from active admission; normal A operations remain valid',()=>{
 const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 const request={schema:'ZGMINI_PC_JOB_V1',requestId:'alpaca-retirement-fixture',chatId:'retirement-test',operation:'alpaca-quota-readonly',sourceRepository:policy.sourceRepository,sourceBranch:'main',sourceSha:'a'.repeat(40)};
 assert.equal(Object.hasOwn(policy.operations,request.operation),false);
 assert.throws(()=>validateRequest(request,policy),/OPERATION_NOT_ALLOWED/);
 for(const operation of ['runner-smoke','core-status','fear-greed-archive-status']){
  assert.equal(policy.operations[operation].grade,'A');
  const normal={...request,operation};
  assert.equal(validateRequest(normal,policy),normal);
 }
});
