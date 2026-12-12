import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';

import {
 recoverDevelopmentDelivery
} from '../controller/cline-development-delivery-recovery.mjs';

import {
 PRIVATE_REPOSITORY
} from '../controller/cline-development-private-delivery.mjs';

function fixture(t){
 const root=fs.realpathSync.native(
  fs.mkdtempSync(path.join(os.tmpdir(),'cline-recovery-'))
 );

 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));

 const requestId='pc-cline-recovery-test';
 const sourceSha='a'.repeat(40);
 const jobId='run-12345-1-seat-1';

 const workspace=path.join(root,'jobs',jobId);
 const ledger=path.join(root,'ledger');

 fs.mkdirSync(workspace,{recursive:true});
 fs.mkdirSync(ledger);

 const bytes=Buffer.from(JSON.stringify({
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
    content:'PRIVATE_TEST_CONTENT'
   }]
  }
 }));

 const file=path.join(workspace,'CLINE_PROPOSAL.json');

 fs.writeFileSync(file,bytes);

 const report={
  schema:'ZGMINI_PC_RESULT_V1',
  operation:'cline-development-proposal',
  requestId,
  requestedSourceSha:sourceSha,
  sourceRepository:'ansqhd5774-Choi/zgmini',
  jobId,
  status:'PASS',
  code:'DEV_PROPOSAL_LOCAL_VERIFIED',
  protectedStateUnchanged:true,
  result:{
   proposal:{
    status:'PROPOSAL_STORED',
    fileName:'CLINE_PROPOSAL.json',
    sha256:createHash('sha256').update(bytes).digest('hex'),
    bytes:bytes.length,
    changesCount:1,
    proposalOnly:true
   }
  }
 };

 const ledgerFile=path.join(ledger,requestId+'.json');

 function save(value=report){
  fs.writeFileSync(
   ledgerFile,JSON.stringify({report:value})
  );
 }

 save();

 const state={
  calls:0,
  puts:0,
  remote:null,
  timeout:false
 };

 const api=async(endpoint,options={})=>{
  state.calls++;

  if(endpoint==='repos/'+PRIVATE_REPOSITORY){
   return {
    id:1483026037,
    owner:{id:327938088},
    full_name:PRIVATE_REPOSITORY,
    private:true,
    visibility:'private',
    permissions:{push:true}
   };
  }

  if(options.method==='PUT'){
   state.puts++;
   state.remote=Buffer.from(options.body.content,'base64');

   if(state.timeout){
    state.timeout=false;
    throw Error('AMBIGUOUS_COMMIT');
   }

   return {};
  }

  if(!state.remote)
   throw Object.assign(Error('missing'),{status:404});

  return {
   type:'file',
   size:state.remote.length,
   sha:createHash('sha1')
    .update(Buffer.from('blob '+state.remote.length+'\0'))
    .update(state.remote).digest('hex')
  };
 };

 const recover=()=>recoverDevelopmentDelivery({
  root,requestId,api
 });

 return {
  root,report,save,state,recover,
  workspace,file,bytes,ledgerFile
 };
}

test('01 completed ledger delivers retained proposal',async t=>{
 const f=fixture(t);
 const before=fs.readFileSync(f.ledgerFile);
 const result=await f.recover();

 assert.equal(result.status,'DELIVERED');
 assert.deepEqual(f.state.remote,f.bytes);
 assert.deepEqual(fs.readFileSync(f.ledgerFile),before);
 assert.deepEqual(fs.readFileSync(f.file),f.bytes);
 assert.doesNotMatch(
  JSON.stringify(result),/PRIVATE_TEST_CONTENT/
 );
});

test('02 repeated recovery does not upload twice',async t=>{
 const f=fixture(t);

 assert.equal((await f.recover()).status,'DELIVERED');
 assert.equal((await f.recover()).status,'DELIVERED');
 assert.equal(f.state.puts,1);
});

test('03 ambiguous upload recovers without model execution',async t=>{
 const f=fixture(t);
 f.state.timeout=true;

 assert.equal((await f.recover()).status,'PENDING');
 assert.equal((await f.recover()).status,'DELIVERED');
 assert.equal(f.state.puts,1);
});

test('04 incomplete execution does not upload',async t=>{
 const f=fixture(t);
 f.report.status='STATE_UNKNOWN';
 f.save();

 assert.equal((await f.recover()).status,'SKIPPED');
 assert.equal(f.state.calls,0);
});

test('05 missing proposal is retained as pending',async t=>{
 const f=fixture(t);
 fs.unlinkSync(f.file);

 assert.equal((await f.recover()).status,'PENDING');
 assert.equal(f.state.puts,0);
});

test('06 unrelated operation is refused',async t=>{
 const f=fixture(t);
 f.report.operation='core-status';
 f.save();

 assert.equal(
  (await f.recover()).code,
  'DEV_RECOVERY_IDENTITY_MISMATCH'
 );
 assert.equal(f.state.calls,0);
});

test('07 workspace traversal is refused',async t=>{
 const f=fixture(t);
 f.report.jobId='../other';
 f.save();

 assert.equal(
  (await f.recover()).code,
  'DEV_RECOVERY_REPORT_UNVERIFIED'
 );
 assert.equal(f.state.calls,0);
});

test('08 duplicate execution reuses original workspace',async t=>{
 const f=fixture(t);
 const original=structuredClone(f.report);

 f.save({
  ...f.report,
  jobId:'run-99999-1-seat-2',
  reused:true,
  prior:original
 });

 assert.equal((await f.recover()).status,'DELIVERED');
 assert.equal(f.state.puts,1);
});

test('09 unresolved termination is refused',async t=>{
 const f=fixture(t);

 fs.writeFileSync(
  path.join(f.workspace,'RECOVERY_REQUIRED.json'),'{}'
 );

 assert.equal(
  (await f.recover()).code,
  'DEV_RECOVERY_EXECUTION_UNCERTAIN'
 );
 assert.equal(f.state.calls,0);
});

test('10 changed protected state is refused',async t=>{
 const f=fixture(t);
 f.report.protectedStateUnchanged=false;
 f.save();

 assert.equal(
  (await f.recover()).code,
  'DEV_RECOVERY_REPORT_UNVERIFIED'
 );
 assert.equal(f.state.calls,0);
});

test('11 existing CLI transport delivers through ledger',async t=>{
 const f=fixture(t);
 const {
  recoverInstalledDevelopmentDelivery
 }=await import('../controller/cline-development-delivery-recovery.mjs');

 let stored=null,puts=0;

 const run=(exe,args,options)=>{
  assert.equal(exe,'C:/Program Files/GitHub CLI/gh.exe');
  assert.equal(args[0],'api');
  assert.equal(options.timeout,20000);

  if(args[1]==='repos/'+PRIVATE_REPOSITORY)
   return JSON.stringify({
    id:1483026037,
    owner:{id:327938088},
    full_name:PRIVATE_REPOSITORY,
    private:true,
    visibility:'private',
    permissions:{push:true}
   });

  if(args.includes('PUT')){
   puts++;
   assert.ok(args.includes('--input'));
   assert.ok(args.includes('-'));
   assert.doesNotMatch(args.join(' '),/PRIVATE_TEST_CONTENT/);

   const body=JSON.parse(options.input);
   assert.equal(body.sha,undefined);
   stored=Buffer.from(body.content,'base64');

   return '{}';
  }

  if(!stored)
   throw Object.assign(Error('missing'),{
    stderr:'gh: Not Found (HTTP 404)'
   });

  return JSON.stringify({
   type:'file',
   size:stored.length,
   sha:createHash('sha1')
    .update(Buffer.from('blob '+stored.length+'\0'))
    .update(stored).digest('hex')
  });
 };

 const input={
  root:f.root,
  requestId:f.report.requestId,
  run
 };

 assert.equal(
  (await recoverInstalledDevelopmentDelivery(input)).status,
  'DELIVERED'
 );

 assert.equal(
  (await recoverInstalledDevelopmentDelivery(input)).status,
  'DELIVERED'
 );

 assert.equal(puts,1);
 assert.deepEqual(stored,f.bytes);
});

test('12 transport rejects unrelated destinations',async()=>{
 const {createDevelopmentDeliveryApi}=
  await import('../controller/cline-development-delivery-recovery.mjs');

 let calls=0;

 const api=createDevelopmentDeliveryApi({
  run:()=>{calls++;return '{}';}
 });

 await assert.rejects(
  api('repos/other/public/contents/result.json'),
  /DEV_PRIVATE_ENDPOINT_INVALID/
 );

 assert.equal(calls,0);
});

test('13 transport failure does not disclose stderr',async()=>{
 const {createDevelopmentDeliveryApi}=
  await import('../controller/cline-development-delivery-recovery.mjs');

 const api=createDevelopmentDeliveryApi({
  run:()=>{throw Object.assign(Error('raw'),{
   stderr:'PRIVATE_RAW_ERROR'
  });}
 });

 await assert.rejects(
  api('repos/'+PRIVATE_REPOSITORY),
  error=>error.message==='DEV_PRIVATE_DELIVERY_PENDING'
 );
});

test('development protection accepts exact Engine NOT_APPLICABLE contract',async()=>{
 const {developmentProtectionAccepted}=await import(
  '../controller/cline-development-delivery-recovery.mjs'
 );

 const report={
  protectedStateUnchanged:null,
  protectionObservation:'NOT_APPLICABLE',
  effectClass:'POLICY_A_MUTATIONS_DISABLED',
  protectionScope:{
   activeTasks:false,
   protectedTasks:[],
   writerFiles:false,
   retiredTask:false
  },
  protectedBeforeSha256:null,
  protectedAfterSha256:null
 };

 assert.equal(developmentProtectionAccepted(report),true);

 assert.equal(developmentProtectionAccepted({
  protectedStateUnchanged:true
 }),true);

 for(const changes of [
  {protectedStateUnchanged:false},
  {protectionObservation:'UNVERIFIED'},
  {protectionObservation:undefined},
  {effectClass:'REGISTERED_OPERATION'},
  {protectionScope:undefined},
  {protectedBeforeSha256:'a'.repeat(64)},
  {protectedAfterSha256:'b'.repeat(64)},
  {protectionScope:{
   ...report.protectionScope,
   activeTasks:true
  }},
  {protectionScope:{
   ...report.protectionScope,
   protectedTasks:['unexpected']
  }},
  {protectionScope:{
   ...report.protectionScope,
   writerFiles:true
  }},
  {protectionScope:{
   ...report.protectionScope,
   retiredTask:true
  }}
 ]){
  assert.equal(
   developmentProtectionAccepted({
    ...report,...changes
   }),
   false
  );
 }
});
