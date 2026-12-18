import test from 'node:test';
import assert from 'node:assert/strict';
import {validateGmailReadRequest,createGmailReadAdapter} from '../controller/gmail-read-adapter.mjs';
const req=(operation='profile.get',args={})=>({schema:'ZGMINI_GMAIL_BRIDGE_V1',requestId:'test-1',operation,args});
const cases=[['profile.get',{}],['label.list',{}],['label.get',{label_id:'L1'}],['message.search',{query:'test',max_results:500}],['message.get',{message_id:'M1',format:'raw'}],['message.raw',{message_id:'M1'}],['thread.get',{thread_id:'T1'}],['attachment.get',{message_id:'M1',attachment_id:'A1'}]];
for(const [op,args] of cases)test('valid '+op,()=>assert.deepEqual(validateGmailReadRequest(req(op,args)),req(op,args)));
for(const [name,input] of [
 ['write',req('message.send')],['prototype',req('__proto__')],['extra arg',req('profile.get',{command:'x'})],['missing id',req('message.get')],['bad id',req('message.get',{message_id:'../x'})],['bad format',req('thread.get',{thread_id:'T1',format:'raw'})],['bad count',req('message.search',{max_results:501})],['bad boolean',req('message.search',{include_spam_trash:'true'})],['bad query',req('message.search',{query:'x'.repeat(4097)})]
])test('reject '+name,()=>assert.throws(()=>validateGmailReadRequest(input),/GMAIL_/));
const response=r=>(({args,...r})=>({...r,accounting:{oauthHttpAttempts:1,gmailHttpAttempts:1},outcome:'SUCCEEDED',result:{secret:'PRIVATE_TEST'}}))(r);
test('private delivery and public projection',async()=>{
 let calls=0;
 const execute=createGmailReadAdapter({executeBridge:async r=>response(r),deliverPrivate:async r=>{calls++;assert.equal(r.result.secret,'PRIVATE_TEST');return {status:'DELIVERED',requestId:r.requestId};}});
 assert.deepEqual(await execute(req()),{status:'PASS',code:'GMAIL_READ_COMPLETED'});assert.equal(calls,1);
});
test('mismatch prevents delivery',async()=>{
 const execute=createGmailReadAdapter({executeBridge:async r=>({...response(r),requestId:'wrong'}),deliverPrivate:async()=>assert.fail()});
 assert.equal((await execute(req())).code,'GMAIL_RESPONSE_INVALID');
});
test('delivery failure is unknown without retry',async()=>{
 let calls=0;
 const execute=createGmailReadAdapter({executeBridge:async r=>response(r),deliverPrivate:async()=>{calls++;throw Error('PRIVATE_TEST');}});
 assert.deepEqual(await execute(req()),{status:'UNKNOWN',code:'GMAIL_PRIVATE_DELIVERY_UNVERIFIED'});assert.equal(calls,1);
});
test('bridge failure is redacted',async()=>{
 const execute=createGmailReadAdapter({executeBridge:async()=>{throw Error('PRIVATE_TEST');},deliverPrivate:async()=>assert.fail()});
 assert.deepEqual(await execute(req()),{status:'UNKNOWN',code:'GMAIL_READ_FAILED'});
});

test('missing or invalid accounting prevents delivery',async()=>{for(const accounting of [undefined,{oauthHttpAttempts:1,gmailHttpAttempts:0},{oauthHttpAttempts:2,gmailHttpAttempts:1}]){const execute=createGmailReadAdapter({executeBridge:async r=>({...response(r),accounting}),deliverPrivate:async()=>assert.fail()});assert.equal((await execute(req())).code,'GMAIL_RESPONSE_INVALID');}});
