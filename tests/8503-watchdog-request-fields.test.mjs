import test from 'node:test';
import assert from 'node:assert/strict';
import {executeIndependentJob,independentPublicReceipt} from '../tools/independent-cas-watchdog-runtime.mjs';
const issue={title:'pc-independent-job',body:'{}'};
test('REQUEST_FIELDS survives adapter and public receipt without sensitive names or values',async()=>{
 const result=await executeIndependentJob(issue,{executeA:async()=>({report:{status:'BLOCKED',code:'REQUEST_FIELDS',missingFields:['sourceBranch','sourceBranch','apiToken'],rejectedFields:['diagnosticProbe','password','../host',null],rawValue:'SYNTHETIC_VALUE_NOT_SECRET'}})});
 assert.deepEqual(result.missingFields,['sourceBranch']);
 assert.deepEqual(result.rejectedFields,['diagnosticProbe']);
 const receipt=JSON.parse(JSON.stringify({...result,issueNumber:8541}));
 const body=independentPublicReceipt(receipt);
 assert.match(body,/REQUEST_FIELD_DIAGNOSTICS: /);
 assert.deepEqual(JSON.parse(body.split('REQUEST_FIELD_DIAGNOSTICS: ')[1]),{missingFields:['sourceBranch'],rejectedFields:['diagnosticProbe']});
 assert.doesNotMatch(body,/apiToken|password|SYNTHETIC_VALUE_NOT_SECRET/);
});
test('other codes do not carry request field diagnostics',async()=>{
 const result=await executeIndependentJob(issue,{executeA:async()=>({status:'BLOCKED',code:'RESOURCE_WAIT_MEMORY',missingFields:['sourceBranch']})});
 assert.equal(Object.hasOwn(result,'missingFields'),false);
 assert.doesNotMatch(independentPublicReceipt({...result,issueNumber:8541}),/REQUEST_FIELD_DIAGNOSTICS/);
});
test('public receipt independently bounds and filters field names',()=>{
 const body=independentPublicReceipt({grade:'A',issueNumber:8541,status:'BLOCKED',code:'REQUEST_FIELDS',missingFields:Array.from({length:40},(_,i)=>'field'+i),rejectedFields:['credential','authorization','safeField']});
 const fields=JSON.parse(body.split('REQUEST_FIELD_DIAGNOSTICS: ')[1]);
 assert.equal(fields.missingFields.length,32);
 assert.deepEqual(fields.rejectedFields,['safeField']);
});
