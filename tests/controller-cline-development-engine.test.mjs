import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
 executeJob
} from '../controller/engine.mjs';

const OP='cline-development-proposal';

const BASE=JSON.parse(
 fs.readFileSync(
  new URL(
   '../config/operations.json',
   import.meta.url
  )
 )
);

function fixture(){

 const root=fs.mkdtempSync(
  path.join(os.tmpdir(),'zgmini-6568-engine-')
 );

 const dataRoot=path.join(root,'data');

 fs.mkdirSync(
  path.join(dataRoot,'pc-writer'),
  {recursive:true}
 );

 fs.writeFileSync(
  path.join(dataRoot,'pc-writer/config.json'),
  JSON.stringify({source:'a'.repeat(40)})
 );

 const policy=structuredClone(BASE);

 policy.operations[OP]={
  ...structuredClone(
   policy.operations['runner-smoke']
  ),
  grade:'A',
  timeoutSeconds:30
 };

 const request={
  schema:'ZGMINI_PC_JOB_V1',
  requestId:'development-engine-fixture-01',
  chatId:'fixture',
  operation:OP,
  sourceRepository:policy.sourceRepository,
  sourceBranch:'codex/development-fixture',
  sourceSha:'a'.repeat(40),
  developmentManifestPath:
   'approvals/cline-development/'+
   'development-engine-fixture-01.json',
  developmentManifestSha256:'b'.repeat(64)
 };

 const context={
  root,
  policy,
  host:{
   dataRoot,
   controllerSourceSha:'b'.repeat(40)
  },
  queryTask:()=>Buffer.from('fixed-task'),
  retiredTaskEvidence:()=>
   'APPROVED_RETIRED_ABSENT',
  runId:'656801',
  seat:1,
  fixture:true,
  fixtureFreeMiB:()=>8192
 };

 return {root,request,context};
}

test(
 '01 real Worker approval rejection releases leases',
 async()=>{

 const f=fixture();

 try{

  const result=await executeJob(
   f.request,f.context
  );

  assert.equal(
   result.report.status,'BLOCKED',
   JSON.stringify({
    status:result.report.status,
    code:result.report.code,
    firstFail:result.report.firstFail,
    failureOperation:
     result.report.failureOperation
   })
  );

  assert.equal(
   result.report.code,
   'DEV_APPROVAL_STAGE_UNVERIFIED'
  );

  assert.notEqual(
   result.report.resourceLeasesRetained,
   true
  );

  assert.equal(
   fs.existsSync(path.join(
    result.workspace,
    'RECOVERY_REQUIRED.json'
   )),false
  );

  assert.equal(
   fs.existsSync(path.join(
    f.root,'leases','seat-1'
   )),false
  );

  assert.equal(
   fs.existsSync(path.join(
    f.root,'leases',
    'request-'+f.request.requestId
   )),false
  );

  assert.equal(
   result.report.operationalWrites,0
  );

  assert.ok(
   fs.existsSync(path.join(
    result.workspace,'RESULT.json'
   ))
  );

  assert.ok(
   fs.existsSync(path.join(
    result.workspace,'worker-result.json'
   ))
  );

 }finally{

  fs.rmSync(
   f.root,{recursive:true,force:true}
  );

 }
});

test(
 '02 development denial does not replay the Worker',
 async()=>{

 const f=fixture();

 try{

  const first=await executeJob(
   f.request,f.context
  );

  assert.equal(
   first.report.code,
   'DEV_APPROVAL_STAGE_UNVERIFIED'
  );

  const again=await executeJob(
   f.request,{
    ...f.context,
    runId:'656802'
   }
  );

  assert.equal(again.report.reused,true);

  assert.equal(
   again.report.reuseCode,
   'DUPLICATE_REUSED_NO_EXECUTION'
  );

  assert.equal(
   again.report.code,first.report.code
  );

  assert.equal(
   fs.existsSync(path.join(
    again.workspace,'input.json'
   )),false
  );

 }finally{

  fs.rmSync(
   f.root,{recursive:true,force:true}
  );

 }
});