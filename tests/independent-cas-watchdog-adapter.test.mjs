import test from 'node:test';
import assert from 'node:assert/strict';
import {selectIndependentCasIntent,selectIndependentCasIntents,classifyIndependentCasReceipt,makeIndependentCasReceipt} from '../tools/independent-cas-watchdog-adapter.mjs';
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

const bRequest={...request,operation:'controller-b-policy-readonly'};
const bObservation={
 schema:'ZGMINI_INDEPENDENT_CONTROLLER_B_OBSERVATION_V1',status:'OBSERVED',
 code:'CONTROLLER_B_POLICY_BYTES_OBSERVED',manifestSha256:'a'.repeat(64),
 installedSourceSha:'b'.repeat(40),policySchema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',
 workflowId:430972394,workflowBlobSha:'d56e7feeeadeb96b5229c324fb6cdb2cbd92e052',
 workflowReferenceState:'RETIRED_REFERENCE_ONLY',matchingRuntimeFiles:7,executionAuthorized:false,operationalWrites:0
};
test('Controller B observation is preserved in a non-authorizing terminal receipt',()=>{
 const receipt=makeIndependentCasReceipt({request:bRequest,issueNumber:7,status:'UNKNOWN',
  code:'CONTROLLER_B_WORKFLOW_REFERENCE_RETIRED',at:'2026-12-01T00:00:00.000Z',observation:bObservation});
 assert.ok(receipt);assert.equal(receipt.executionAuthorized,false);
 assert.deepEqual(receipt.observation,bObservation);
 assert.equal(classifyIndependentCasReceipt({receipt,request:bRequest,issueNumber:7}).status,'EXISTING');
 assert.equal(receipt.status,'UNKNOWN');assert.equal(receipt.code,'CONTROLLER_B_WORKFLOW_REFERENCE_RETIRED');
});
test('Controller B receipt rejects malformed or authorization-bearing observation',()=>{
 const bad={...bObservation,executionAuthorized:true};
 assert.equal(makeIndependentCasReceipt({request:bRequest,issueNumber:7,status:'UNKNOWN',
  code:'CONTROLLER_B_WORKFLOW_REFERENCE_RETIRED',at:'2026-12-01T00:00:00.000Z',observation:bad}),null);
});
test('Controller B observation cannot be attached to unrelated operations',()=>{
 assert.equal(makeIndependentCasReceipt({request,issueNumber:7,status:'PASS',
  code:'CONTROLLER_B_POLICY_BYTES_OBSERVED',at:'2026-12-01T00:00:00.000Z',observation:bObservation}),null);
});

test('batch intake admits distinct valid requests independently',()=>{
 const second={...issue,number:8,body:JSON.stringify({...request,requestId:'12345678-1234-4234-8234-123456789abd'})};
 const result=selectIndependentCasIntents({repository,issues:[second,issue],readerVerified:true});
 assert.equal(result.status,'ADMITTED');
 assert.deepEqual(result.admitted.map(x=>x.issueNumber),[7,8]);
 assert.equal(result.executionAuthorized,false);
});
test('batch intake rejects invalid owner without blocking valid request',()=>{
 const invalid={...issue,number:9,user:{id:2,login:'other'}};
 const result=selectIndependentCasIntents({repository,issues:[invalid,issue],readerVerified:true});
 assert.deepEqual(result.admitted.map(x=>x.issueNumber),[7]);
 assert.deepEqual(result.rejected,[{issueNumber:9,code:'REQUEST_REJECTED'}]);
});
test('batch intake rejects duplicate request IDs even across different issues',()=>{
 const duplicate={...issue,number:8};
 const result=selectIndependentCasIntents({repository,issues:[issue,duplicate],readerVerified:true});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.admitted.length,0);
 assert.equal(result.rejected.length,2);
});
test('batch intake does not bypass reader identity verification',()=>{
 const result=selectIndependentCasIntents({repository,issues:[issue],readerVerified:false});
 assert.equal(result.admitted.length,0);
 assert.equal(result.rejected[0].code,'REQUEST_REJECTED');
});

test('batch selection accepts whitespace-preserving JSON bodies',()=>{const second={...issue,number:8,body:JSON.stringify({...request,requestId:'12345678-1234-4234-8234-123456789abd'},null,2)};const result=selectIndependentCasIntents({repository,issues:[issue,second],readerVerified:true});assert.equal(result.admitted.length,2);});
