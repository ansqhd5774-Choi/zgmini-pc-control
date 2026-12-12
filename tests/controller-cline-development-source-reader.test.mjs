import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {
 acquireDevelopmentOriginals
} from '../controller/cline-development-source-reader.mjs';

const sourceSha='1'.repeat(40);
const rootSha='2'.repeat(40);
const libSha='3'.repeat(40);
const content='export const value=1;\n';
const bytes=Buffer.from(content);

const blobSha=createHash('sha1')
 .update(`blob ${bytes.length}\0`)
 .update(bytes).digest('hex');

function fixture(){
 const request={
  schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
  requestId:'synthetic-6568',
  issueNumber:6568,
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceSha,
  targetBranch:'codex/synthetic-6568',
  operation:'development-patch',
  allowedFiles:['lib/synthetic.mjs'],
  testProfile:'node-focused',
  instruction:'Change synthetic value to 2.'
 };

 const spec={
  requestId:request.requestId,
  issueNumber:request.issueNumber,
  sourceRepository:request.sourceRepository,
  sourceSha,
  targetBranch:request.targetBranch,
  operation:request.operation,
  approvedAllowedFiles:[...request.allowedFiles],
  testProfile:request.testProfile,
  instruction:request.instruction
 };

 const data={
  ['git/commits/'+sourceSha]:{
   sha:sourceSha,
   tree:{sha:rootSha}
  },
  ['git/trees/'+rootSha]:{
   sha:rootSha,
   truncated:false,
   tree:[
    {path:'lib',type:'tree',mode:'040000',sha:libSha}
   ]
  },
  ['git/trees/'+libSha]:{
   sha:libSha,
   truncated:false,
   tree:[
    {
     path:'synthetic.mjs',
     type:'blob',
     mode:'100644',
     sha:blobSha
    }
   ]
  },
  ['git/blobs/'+blobSha]:{
   sha:blobSha,
   encoding:'base64',
   size:bytes.length,
   content:bytes.toString('base64')
  }
 };

 const calls=[];

 const githubGet=async resource=>{
  calls.push(resource);
  assert.ok(Object.hasOwn(data,resource));
  return data[resource];
 };

 return {
  request,spec,data,calls,
  run:()=>acquireDevelopmentOriginals(
   request,spec,{githubGet}
  )
 };
}

test('01 exact commit tree and blob verified',async()=>{
 const f=fixture();
 const r=await f.run();
 assert.equal(r.status,'PASS');
 assert.deepEqual(r.originals,{
  sourceSha,
  files:[{
   path:'lib/synthetic.mjs',
   mode:'100644',
   content
  }]
 });
 assert.equal(f.calls.length,4);
});

test('02 request differs from spec before fetch',async()=>{
 const f=fixture();
 f.request.instruction='not approved';
 assert.equal(
  (await f.run()).code,
  'SOURCE_REQUEST_CONTRACT_REJECTED'
 );
 assert.equal(f.calls.length,0);
});

test('03 unapproved path before fetch',async()=>{
 const f=fixture();
 f.request.allowedFiles=['lib/other.mjs'];
 assert.equal(
  (await f.run()).code,
  'SOURCE_REQUEST_CONTRACT_REJECTED'
 );
 assert.equal(f.calls.length,0);
});

test('04 wrong commit refused',async()=>{
 const f=fixture();
 f.data['git/commits/'+sourceSha].sha='9'.repeat(40);
 assert.equal(
  (await f.run()).code,
  'SOURCE_COMMIT_MISMATCH'
 );
});

test('05 truncated tree refused',async()=>{
 const f=fixture();
 f.data['git/trees/'+rootSha].truncated=true;
 assert.equal(
  (await f.run()).code,
  'SOURCE_TREE_UNVERIFIED'
 );
});

test('06 absent path refused',async()=>{
 const f=fixture();
 f.data['git/trees/'+libSha].tree=[];
 assert.equal(
  (await f.run()).code,
  'SOURCE_PATH_NOT_FOUND'
 );
});

test('07 symbolic link refused',async()=>{
 const f=fixture();
 f.data['git/trees/'+libSha].tree[0].mode='120000';
 assert.equal(
  (await f.run()).code,
  'SOURCE_FILE_MODE_DENIED'
 );
});

test('08 executable file refused',async()=>{
 const f=fixture();
 f.data['git/trees/'+libSha].tree[0].mode='100755';
 assert.equal(
  (await f.run()).code,
  'SOURCE_FILE_MODE_DENIED'
 );
});

test('09 blob tampering refused',async()=>{
 const f=fixture();
 const b=Buffer.from('x'.repeat(bytes.length));
 f.data['git/blobs/'+blobSha].content=b.toString('base64');
 assert.equal(
  (await f.run()).code,
  'SOURCE_BLOB_INTEGRITY_MISMATCH'
 );
});

test('10 noncanonical base64 refused',async()=>{
 const f=fixture();
 f.data['git/blobs/'+blobSha].content+='!';
 assert.equal(
  (await f.run()).code,
  'SOURCE_BLOB_INTEGRITY_MISMATCH'
 );
});

test('11 oversized file refused',async()=>{
 const f=fixture();
 f.data['git/blobs/'+blobSha].size=200000;
 assert.equal(
  (await f.run()).code,
  'SOURCE_BLOB_INVALID'
 );
});

test('12 duplicate tree path refused',async()=>{
 const f=fixture();
 const tree=f.data['git/trees/'+libSha].tree;
 tree.push({...tree[0]});
 assert.equal(
  (await f.run()).code,
  'SOURCE_PATH_NOT_FOUND'
 );
});