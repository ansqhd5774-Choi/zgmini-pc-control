import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
 runOperation
} from '../controller/operations.mjs';

const operation='cline-development-proposal';
const sourceSha='1'.repeat(40);

function fixture(){
 const request={
  schema:'ZGMINI_PC_JOB_V1',
  requestId:'pc-dev-route-6568',
  chatId:'chat-6568',
  operation,
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceBranch:'codex/route-6568',
  sourceSha,
  developmentManifestPath:
   'approvals/cline-development/pc-dev-route-6568.json',
  developmentManifestSha256:'2'.repeat(64)
 };

 const approved={
  schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
  requestId:request.requestId,
  issueNumber:6568,
  sourceRepository:request.sourceRepository,
  sourceSha,
  targetBranch:request.sourceBranch,
  operation:'development-patch',
  allowedFiles:['lib/synthetic.mjs'],
  testProfile:'node-focused',
  instruction:'Synthetic route test only.'
 };

 const spec={
  requestId:approved.requestId,
  issueNumber:approved.issueNumber,
  sourceRepository:approved.sourceRepository,
  sourceSha,
  targetBranch:approved.targetBranch,
  operation:approved.operation,
  approvedAllowedFiles:[...approved.allowedFiles],
  testProfile:approved.testProfile,
  instruction:approved.instruction
 };

 const scope={
  status:'PASS',
  code:'DEV_APPROVAL_MANIFEST_VERIFIED',
  request:approved,
  spec,
  provenance:{
   controlRepository:
    'ansqhd5774-Choi/zgmini-pc-control',
   githubSha:'3'.repeat(40),
   issueNumber:6568,
   manifestSha256:request.developmentManifestSha256
  }
 };

 const context={
  workspace:'synthetic-no-filesystem',
  dataRoot:'synthetic-no-filesystem',
  policy:{},
  host:{},
  approvedDevelopmentScope:scope
 };

 return {
  request,scope,context,
  run:()=>runOperation(request,context)
 };
}

function blocked(result,code){
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,code);
 assert.equal(result.modelInferenceCalls,0);
 assert.equal(result.operationalWrites,0);
}

async function withSyntheticSource(
 f,callback,{tampered=false}={}
){
 const root=fs.mkdtempSync(
  path.join(os.tmpdir(),'zgmini-route-6568-')
 );

 const originalFetch=globalThis.fetch;
 const requests=[];
 const bytes=Buffer.from(
  'export const value=1;\n','utf8'
 );

 const blobSha=createHash('sha1')
  .update(Buffer.from(
   `blob ${bytes.length}\0`,'utf8'
  ))
  .update(bytes)
  .digest('hex');

 const rootSha='4'.repeat(40);
 const libSha='5'.repeat(40);

 const prefix=
  'https://api.github.com/repos/'+
  'ansqhd5774-Choi/zgmini/';

 f.context.workspace=root;

 globalThis.fetch=async(url,options)=>{
  const address=String(url);

  assert.ok(address.startsWith(prefix));
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');

  const resource=address.slice(prefix.length);
  requests.push(resource);

  let body;

  if(resource===`git/commits/${sourceSha}`){
   body={
    sha:sourceSha,
    tree:{sha:rootSha}
   };
  }else if(resource===`git/trees/${rootSha}`){
   body={
    sha:rootSha,
    truncated:false,
    tree:[{
     path:'lib',
     mode:'040000',
     type:'tree',
     sha:libSha
    }]
   };
  }else if(resource===`git/trees/${libSha}`){
   body={
    sha:libSha,
    truncated:false,
    tree:[{
     path:'synthetic.mjs',
     mode:'100644',
     type:'blob',
     sha:blobSha,
     size:bytes.length
    }]
   };
  }else if(resource===`git/blobs/${blobSha}`){
   body={
    sha:blobSha,
    encoding:'base64',
    size:bytes.length,
    content:tampered
     ?Buffer.from(
       'x'.repeat(bytes.length)
      ).toString('base64')
     :bytes.toString('base64')
   };
  }else{
   throw Error('UNEXPECTED_HTTP_RESOURCE');
  }

  return new Response(
   JSON.stringify(body),
   {
    status:200,
    headers:{
     'Content-Type':'application/json'
    }
   }
  );
 };

 try{
  const result=await f.run();

  await callback({
   result,requests,root,bytes
  });

 }finally{
  globalThis.fetch=originalFetch;
  fs.rmSync(root,{recursive:true,force:true});
 }
}

test('01 approved originals reach real fixed Child', {skip:process.platform!=='win32'?'Requires the registered Windows Node runtime':false}, async()=>{
 const f=fixture();

 await withSyntheticSource(
  f,async({result,requests,root})=>{
   blocked(result,'APPROVAL_BINDING_NOT_READY');

   assert.equal(result.sourceVerified,true);
   assert.equal(result.terminationVerified,true);
   assert.equal(requests.length,4);
   assert.deepEqual(fs.readdirSync(root),[]);
  }
 );
});

test('11 tampered original blocks Host execution',async()=>{
 const f=fixture();

 await withSyntheticSource(
  f,async({result,requests,root})=>{
   assert.equal(result.status,'BLOCKED');
   assert.match(result.code,/^SOURCE_/);
   assert.equal(result.modelInferenceCalls,0);
   assert.equal(requests.length,4);
   assert.deepEqual(fs.readdirSync(root),[]);
  },
  {tampered:true}
 );
});

test('12 result excludes raw source and approval instruction',async()=>{
 const f=fixture();

 await withSyntheticSource(
  f,async({result,bytes})=>{
   const serialized=JSON.stringify(result);

   assert.equal(
    serialized.includes(bytes.toString('utf8')),
    false
   );

   assert.equal(
    serialized.includes(f.scope.request.instruction),
    false
   );

   assert.equal(Object.hasOwn(result,'stdout'),false);
   assert.equal(Object.hasOwn(result,'originals'),false);
   assert.equal(Object.hasOwn(result,'patch'),false);
   assert.equal(result.operationalWrites,0);
  }
 );
});

test('13 unauthorized request makes no HTTP calls',async()=>{
 const f=fixture();
 delete f.context.approvedDevelopmentScope;

 const originalFetch=globalThis.fetch;
 let calls=0;

 globalThis.fetch=async()=>{
  calls++;
  throw Error('UNEXPECTED_HTTP_CALL');
 };

 try{
  blocked(
   await f.run(),
   'DEV_APPROVAL_STAGE_UNVERIFIED'
  );

  assert.equal(calls,0);
 }finally{
  globalThis.fetch=originalFetch;
 }
});

test('02 missing approval is rejected',async()=>{
 const f=fixture();
 delete f.context.approvedDevelopmentScope;
 blocked(await f.run(),
  'DEV_APPROVAL_STAGE_UNVERIFIED');
});

test('03 unverified scope is rejected',async()=>{
 const f=fixture();
 f.scope.status='BLOCKED';
 blocked(await f.run(),
  'DEV_APPROVAL_STAGE_UNVERIFIED');
});

test('04 request substitution is rejected',async()=>{
 const f=fixture();
 f.request.requestId='pc-dev-other-6568';
 blocked(await f.run(),
  'DEV_WORKER_APPROVAL_BINDING_MISMATCH');
});

test('05 source SHA substitution is rejected',async()=>{
 const f=fixture();
 f.request.sourceSha='9'.repeat(40);
 blocked(await f.run(),
  'DEV_WORKER_APPROVAL_BINDING_MISMATCH');
});

test('06 branch substitution is rejected',async()=>{
 const f=fixture();
 f.request.sourceBranch='codex/other-6568';
 blocked(await f.run(),
  'DEV_WORKER_APPROVAL_BINDING_MISMATCH');
});

test('07 manifest digest substitution is rejected',async()=>{
 const f=fixture();
 f.request.developmentManifestSha256='9'.repeat(64);
 blocked(await f.run(),
  'DEV_WORKER_APPROVAL_BINDING_MISMATCH');
});

test('08 instruction substitution is rejected',async()=>{
 const f=fixture();
 f.scope.request.instruction='unapproved';
 blocked(await f.run(),
  'DEV_WORKER_CONTRACT_REJECTED');
});

test('09 unapproved file is rejected',async()=>{
 const f=fixture();
 f.scope.request.allowedFiles=['lib/other.mjs'];
 blocked(await f.run(),
  'DEV_WORKER_CONTRACT_REJECTED');
});

test('10 repository substitution is rejected',async()=>{
 const f=fixture();
 f.request.sourceRepository='other/repository';
 blocked(await f.run(),
  'DEV_WORKER_APPROVAL_BINDING_MISMATCH');
});

test('7057 early approval refusal preserves bounded timing evidence',async()=>{
 const f=fixture();
 const result=await runOperation(f.request,{...f.context,approvedDevelopmentScope:{status:'BLOCKED'}});
 blocked(result,'DEV_APPROVAL_STAGE_UNVERIFIED');
 assert.deepEqual(result.hostTiming,{});
 assert.deepEqual(result.timing,{});
});

test('7057 early approval binding mismatch records only numeric timing',async()=>{
 const f=fixture();
 const result=await runOperation(f.request,{...f.context,approvedDevelopmentScope:{...f.scope,provenance:{...f.scope.provenance,manifestSha256:'0'.repeat(64)}}});
 blocked(result,'DEV_WORKER_APPROVAL_BINDING_MISMATCH');
 assert.deepEqual(result.hostTiming,{});
 assert.deepEqual(result.timing,{});
});
