import test from 'node:test';
import assert from 'node:assert/strict';

import {
 acquireDevelopmentOriginals,
 SOURCE_TOTAL_TIMEOUT_MS
} from '../controller/cline-development-source-reader.mjs';

const sha='1'.repeat(40);
const treeSha='2'.repeat(40);

function fixture(){
 const request={
  schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
  requestId:'pc-dev-deadline-6568',
  issueNumber:6568,
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceSha:sha,
  targetBranch:'codex/deadline-6568',
  operation:'development-patch',
  allowedFiles:['lib/synthetic.mjs'],
  testProfile:'node-focused',
  instruction:'Synthetic deadline test.'
 };

 const spec={
  requestId:request.requestId,
  issueNumber:request.issueNumber,
  sourceRepository:request.sourceRepository,
  sourceSha:request.sourceSha,
  targetBranch:request.targetBranch,
  operation:request.operation,
  approvedAllowedFiles:[...request.allowedFiles],
  testProfile:request.testProfile,
  instruction:request.instruction
 };

 return {request,spec};
}

test('01 total deadline prevents first HTTP call',async()=>{
 const f=fixture();
 let clockCalls=0;
 let requests=0;

 const result=await acquireDevelopmentOriginals(
  f.request,f.spec,{
   now:()=>clockCalls++===0
    ?0:SOURCE_TOTAL_TIMEOUT_MS,
   githubGet:async()=>{
    requests++;
    throw Error('Unexpected network call');
   }
  }
 );

 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'SOURCE_TOTAL_TIMEOUT');
 assert.equal(requests,0);
});

test('02 expired deadline stops further requests',async()=>{
 const f=fixture();
 let clock=0;
 let requests=0;

 const result=await acquireDevelopmentOriginals(
  f.request,f.spec,{
   now:()=>clock,
   githubGet:async()=>{
    requests++;
    clock=SOURCE_TOTAL_TIMEOUT_MS;

    return {
     sha,
     tree:{sha:treeSha}
    };
   }
  }
 );

 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'SOURCE_TOTAL_TIMEOUT');
 assert.equal(requests,1);
});

test('03 individual HTTP timeout preserves reason',async()=>{
 const f=fixture();
 let requests=0;

 const result=await acquireDevelopmentOriginals(
  f.request,f.spec,{
   now:()=>0,
   githubGet:async()=>{
    requests++;
    throw new DOMException(
     'Synthetic timeout','TimeoutError'
    );
   }
  }
 );

 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'SOURCE_HTTP_TIMEOUT');
 assert.equal(requests,1);
});

test('04 total deadline takes precedence',async()=>{
 const f=fixture();
 let clock=0;

 const result=await acquireDevelopmentOriginals(
  f.request,f.spec,{
   now:()=>clock,
   githubGet:async()=>{
    clock=SOURCE_TOTAL_TIMEOUT_MS;
    throw new DOMException(
     'Synthetic timeout','TimeoutError'
    );
   }
  }
 );

 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'SOURCE_TOTAL_TIMEOUT');
});

test('05 shared abort signal reaches HTTP boundary',async()=>{
 const f=fixture();
 let observedSignal=null;

 const result=await acquireDevelopmentOriginals(
  f.request,f.spec,{
   now:()=>0,
   githubGet:async(resource,{signal})=>{
    observedSignal=signal;

    throw new DOMException(
     'Synthetic timeout','TimeoutError'
    );
   }
  }
 );

 assert.ok(observedSignal instanceof AbortSignal);
 assert.equal(result.code,'SOURCE_HTTP_TIMEOUT');
});

test('06 invalid approval does not consume HTTP budget',async()=>{
 const f=fixture();
 f.request.allowedFiles=['lib/unapproved.mjs'];

 let requests=0;

 const result=await acquireDevelopmentOriginals(
  f.request,f.spec,{
   githubGet:async()=>{
    requests++;
    throw Error('Unexpected network call');
   }
  }
 );

 assert.equal(result.status,'BLOCKED');
 assert.equal(requests,0);
});