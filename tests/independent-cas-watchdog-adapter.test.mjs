import test from 'node:test';
import assert from 'node:assert/strict';
import {selectIndependentCasIntent,classifyIndependentCasReceipt,makeIndependentCasReceipt} from '../tools/independent-cas-watchdog-adapter.mjs';
const repository={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'};
const request={schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)};
const issue={number:7,user:{id:327938088,login:'ansqhd5774-Choi'},state:'open',title:'pc-independent-cas-readonly',body:JSON.stringify(request)};
test('no request is idle',()=>assert.equal(selectIndependentCasIntent({repository,issues:[],readerVerified:true}).status,'IDLE'));
test('one authenticated request admitted',()=>assert.equal(selectIndependentCasIntent({repository,issues:[issue],readerVerified:true}).status,'ADMITTED'));
test('multiple requests fail closed',()=>assert.equal(selectIndependentCasIntent({repository,issues:[issue,issue],readerVerified:true}).code,'MULTIPLE_REQUESTS'));
test('wrong owner rejected',()=>assert.equal(selectIndependentCasIntent({repository,issues:[{...issue,user:{id:2,login:'x'}}],readerVerified:true}).status,'BLOCKED'));
test('unverified reader rejected',()=>assert.equal(selectIndependentCasIntent({repository,issues:[issue],readerVerified:false}).status,'BLOCKED'));
test('oversized issue list rejected',()=>assert.equal(selectIndependentCasIntent({repository,issues:new Array(1001).fill(issue),readerVerified:true}).code,'ISSUE_LIST_INVALID'));
const receipt=makeIndependentCasReceipt({request,issueNumber:7,status:'RUNNING',code:'REQUEST_CLAIMED',at:'2026-11-29T00:00:00.000Z'});
test('receipt is one-use and non-authorizing',()=>{assert.equal(receipt.executionAuthorized,false);assert.equal(classifyIndependentCasReceipt({receipt,request,issueNumber:7}).status,'UNKNOWN');});
test('existing terminal receipt is not re-executed',()=>assert.equal(classifyIndependentCasReceipt({receipt:{...receipt,status:'PASS'},request,issueNumber:7}).code,'DO_NOT_REEXECUTE'));
test('receipt identity mismatch rejected',()=>assert.equal(classifyIndependentCasReceipt({receipt,request,issueNumber:8}).status,'BLOCKED'));
test('invalid receipt cannot be created',()=>assert.equal(makeIndependentCasReceipt({request,issueNumber:7,status:'EXECUTE',code:'X',at:'bad'}),null));

test('Writer bundle refresh receipt operation is accepted only for authenticated owner requests',()=>{const b={...request,operation:'writer-bundle-refresh-preimage-readonly'};const x={...issue,body:JSON.stringify(b)};assert.equal(selectIndependentCasIntent({repository,issues:[x],readerVerified:true}).status,'ADMITTED');assert.equal(selectIndependentCasIntent({repository,issues:[{...x,user:{id:2,login:'x'}}],readerVerified:true}).status,'BLOCKED');});
