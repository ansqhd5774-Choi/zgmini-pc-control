import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';

import {
 deliverDevelopmentProposal,
 PRIVATE_REPOSITORY
} from '../controller/cline-development-private-delivery.mjs';

function hash(bytes){
 return createHash('sha256').update(bytes).digest('hex');
}

function blob(bytes){
 return createHash('sha1')
  .update(Buffer.from('blob '+bytes.length+'\0'))
  .update(bytes).digest('hex');
}

function fixture(t){
 const workspace=fs.mkdtempSync(
  path.join(os.tmpdir(),'zgmini-cline-delivery-')
 );

 t.after(()=>fs.rmSync(
  workspace,{recursive:true,force:true}
 ));

 const requestId='pc-cline-delivery-test';
 const sourceSha='a'.repeat(40);

 const artifact={
  schema:'ZGMINI_CLINE_STORED_PROPOSAL_V1',
  evidence:{
   status:'RESULT_VALID',
   sourceSha,
   changesCount:1
  },
  patch:{
   status:'PATCH_VALID',
   requestId,
   sourceSha,
   changes:[{
    path:'lib/synthetic.mjs',
    content:'PRIVATE_SYNTHETIC_CONTENT'
   }]
  }
 };

 const bytes=Buffer.from(JSON.stringify(artifact));

 const file=path.join(workspace,'CLINE_PROPOSAL.json');
 fs.writeFileSync(file,bytes);

 const proposal={
  status:'PROPOSAL_STORED',
  fileName:'CLINE_PROPOSAL.json',
  sha256:hash(bytes),
  bytes:bytes.length,
  changesCount:1,
  proposalOnly:true
 };

 const repo={
  id:1483026037,
  owner:{id:327938088},
  full_name:PRIVATE_REPOSITORY,
  private:true,
  visibility:'private',
  permissions:{push:true}
 };

 const state={
  remote:null,
  puts:0,
  calls:0,
  timeout:false,
  badReadback:false
 };

 const api=async(endpoint,options={})=>{
  state.calls++;

  if(endpoint==='repos/'+PRIVATE_REPOSITORY)return repo;

  if(options.method==='PUT'){
   state.puts++;
   assert.equal(options.body.sha,undefined);
   state.remote=Buffer.from(options.body.content,'base64');

   if(state.timeout){
    state.timeout=false;
    throw Error('TIMEOUT_AFTER_COMMIT');
   }

   return {};
  }

  if(!state.remote){
   throw Object.assign(Error('missing'),{status:404});
  }

  return {
   type:'file',
   sha:state.badReadback?'0'.repeat(40):blob(state.remote),
   size:state.remote.length
  };
 };

 const input={workspace,requestId,sourceSha,proposal,api};

 return {
  input,state,repo,bytes,file,
  deliver:()=>deliverDevelopmentProposal(input)
 };
}

test('01 private delivery and readback',async t=>{
 const f=fixture(t);
 const result=await f.deliver();
 assert.equal(result.status,'DELIVERED');
 assert.equal(result.sha256,hash(f.bytes));
 assert.deepEqual(f.state.remote,f.bytes);
 assert.equal(f.state.puts,1);
 assert.doesNotMatch(
  JSON.stringify(result),/PRIVATE_SYNTHETIC_CONTENT/
 );
});

test('02 duplicate delivery does not upload again',async t=>{
 const f=fixture(t);
 assert.equal((await f.deliver()).status,'DELIVERED');
 assert.equal((await f.deliver()).status,'DELIVERED');
 assert.equal(f.state.puts,1);
});

test('03 ambiguous commit is reconciled',async t=>{
 const f=fixture(t);
 f.state.timeout=true;
 assert.equal((await f.deliver()).status,'PENDING');
 assert.equal((await f.deliver()).status,'DELIVERED');
 assert.equal(f.state.puts,1);
});

test('04 conflicting remote is preserved',async t=>{
 const f=fixture(t);
 f.state.remote=Buffer.from('conflict');
 assert.equal(
  (await f.deliver()).code,
  'DEV_PRIVATE_REMOTE_CONFLICT'
 );
 assert.equal(f.state.puts,0);
});

test('05 tampered local proposal never uploads',async t=>{
 const f=fixture(t);
 fs.appendFileSync(f.file,' ');
 assert.equal(
  (await f.deliver()).code,
  'DEV_PRIVATE_LOCAL_MISMATCH'
 );
 assert.equal(f.state.calls,0);
});

test('06 public destination is refused',async t=>{
 const f=fixture(t);
 f.repo.private=false;
 assert.equal(
  (await f.deliver()).code,
  'DEV_PRIVATE_DESTINATION_UNVERIFIED'
 );
 assert.equal(f.state.puts,0);
});

test('07 missing write permission is refused',async t=>{
 const f=fixture(t);
 f.repo.permissions.push=false;
 assert.equal(
  (await f.deliver()).code,
  'DEV_PRIVATE_DESTINATION_UNVERIFIED'
 );
 assert.equal(f.state.puts,0);
});

test('08 source substitution is refused',async t=>{
 const f=fixture(t);
 f.input.sourceSha='b'.repeat(40);
 assert.equal(
  (await f.deliver()).code,
  'DEV_PRIVATE_LOCAL_MISMATCH'
 );
 assert.equal(f.state.calls,0);
});

test('09 request substitution is refused',async t=>{
 const f=fixture(t);
 f.input.requestId='pc-other-request';
 assert.equal(
  (await f.deliver()).code,
  'DEV_PRIVATE_LOCAL_MISMATCH'
 );
 assert.equal(f.state.calls,0);
});

test('10 failed readback retains local proposal',async t=>{
 const f=fixture(t);
 f.state.badReadback=true;
 assert.equal(
  (await f.deliver()).code,
  'DEV_PRIVATE_READBACK_UNVERIFIED'
 );
 assert.deepEqual(fs.readFileSync(f.file),f.bytes);
});

test('11 wrong repository identity is refused',async t=>{
 const f=fixture(t);
 f.repo.id++;
 assert.equal(
  (await f.deliver()).code,
  'DEV_PRIVATE_DESTINATION_UNVERIFIED'
 );
 assert.equal(f.state.puts,0);
});