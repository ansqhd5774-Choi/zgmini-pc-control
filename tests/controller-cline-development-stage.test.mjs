import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';

import {
 developmentStageFile,
 stageDevelopmentApproval,
 readStagedDevelopmentApproval
} from '../controller/cline-development-stage.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi';
const SHA='1'.repeat(40);

function fixture(t){
 const root=fs.mkdtempSync(
  path.join(os.tmpdir(),'zgmini-6568-stage-')
 );

 t.after(()=>fs.rmSync(root,{
  recursive:true,force:true
 }));

 const request={
  schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
  requestId:'pc-dev-stage-6568',
  issueNumber:6568,
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceSha:SHA,
  targetBranch:'codex/stage-6568',
  operation:'development-patch',
  allowedFiles:['lib/synthetic.mjs'],
  testProfile:'node-focused',
  instruction:'Synthetic proposal only.'
 };

 const spec={
  requestId:request.requestId,
  issueNumber:request.issueNumber,
  sourceRepository:request.sourceRepository,
  sourceSha:SHA,
  targetBranch:request.targetBranch,
  operation:request.operation,
  approvedAllowedFiles:[...request.allowedFiles],
  testProfile:request.testProfile,
  instruction:request.instruction
 };

 const bytes=Buffer.from(JSON.stringify({
  schema:'ZGMINI_CLINE_APPROVAL_V1',
  status:'APPROVED',
  scope:'PROPOSAL_ONLY',
  request,spec
 }));

 const raw={
  schema:'ZGMINI_PC_JOB_V1',
  requestId:request.requestId,
  chatId:'chat-6568',
  operation:'cline-development-proposal',
  sourceRepository:request.sourceRepository,
  sourceBranch:request.targetBranch,
  sourceSha:SHA,
  developmentManifestPath:
   'approvals/cline-development/'+request.requestId+'.json',
  developmentManifestSha256:
   createHash('sha256').update(bytes).digest('hex')
 };

 const owner={login:OWNER,id:327938088};

 const env={
  GITHUB_REPOSITORY:CONTROL,
  GITHUB_EVENT_NAME:'issues',
  GITHUB_REF:'refs/heads/main',
  GITHUB_WORKFLOW_REF:
   CONTROL+'/.github/workflows/pc-job.yml@refs/heads/main',
  GITHUB_RUN_ATTEMPT:'1',
  GITHUB_RUN_ID:'123456',
  GITHUB_ACTOR:OWNER,
  GITHUB_SHA:SHA,
  RUNNER_TEMP:root
 };

 const event={
  action:'opened',
  repository:{
   id:1442936296,
   full_name:CONTROL,
   private:false,
   owner
  },
  sender:{...owner},
  issue:{
   number:6568,
   title:'pc-job',
   user:{...owner},
   labels:[{name:'pc-job'}],
   body:JSON.stringify(raw)
  }
 };

 const policy={
  controlRepository:CONTROL,
  mutationsEnabled:false,
  operations:{
   'cline-development-proposal':{grade:'A'}
  }
 };

 const file=developmentStageFile(env);

 return {
  raw,event,env,policy,file,
  stage:()=>stageDevelopmentApproval({
   event,env,policy,
   readManifest:async()=>bytes
  }),
  read:()=>readStagedDevelopmentApproval({
   raw,env,issueNumber:6568
  }),
  edit:fn=>{
   const data=JSON.parse(fs.readFileSync(file,'utf8'));
   fn(data);
   fs.writeFileSync(file,JSON.stringify(data));
  }
 };
}

test('01 authorized stage and readback',async t=>{
 const f=fixture(t);
 assert.equal((await f.stage()).status,'READY');
 assert.equal((await f.read()).status,'PASS');
});

test('02 unrelated operation untouched',async t=>{
 const f=fixture(t);
 f.event.issue.body=JSON.stringify({
  operation:'core-status'
 });
 assert.equal(await f.stage(),null);
 assert.equal(fs.existsSync(f.file),false);
});

test('03 duplicate stage cannot overwrite',async t=>{
 const f=fixture(t);
 await f.stage();
 const before=fs.readFileSync(f.file);
 await assert.rejects(f.stage(),{code:'EEXIST'});
 assert.deepEqual(fs.readFileSync(f.file),before);
});

test('04 missing stage rejected',async t=>{
 const f=fixture(t);
 await assert.rejects(
  f.read(),{code:'DEV_STAGE_READ_FAILED'}
 );
});

test('05 changed request identity rejected',async t=>{
 const f=fixture(t);
 await f.stage();
 f.edit(x=>x.requestId='different-request');
 await assert.rejects(
  f.read(),{code:'DEV_STAGE_BINDING_MISMATCH'}
 );
});

test('06 changed issue identity rejected',async t=>{
 const f=fixture(t);
 await f.stage();
 f.edit(x=>x.issueNumber=999);
 await assert.rejects(
  f.read(),{code:'DEV_STAGE_BINDING_MISMATCH'}
 );
});

test('07 changed workflow source rejected',async t=>{
 const f=fixture(t);
 await f.stage();
 f.edit(x=>x.githubSha='9'.repeat(40));
 await assert.rejects(
  f.read(),{code:'DEV_STAGE_BINDING_MISMATCH'}
 );
});

test('08 changed workflow run rejected',async t=>{
 const f=fixture(t);
 await f.stage();
 f.edit(x=>x.runId='999');
 await assert.rejects(
  f.read(),{code:'DEV_STAGE_BINDING_MISMATCH'}
 );
});

test('09 manifest tampering rejected',async t=>{
 const f=fixture(t);
 await f.stage();
 f.edit(x=>x.manifestBase64=
  Buffer.from('tampered').toString('base64'));
 await assert.rejects(
  f.read(),{code:'DEV_APPROVAL_HASH_MISMATCH'}
 );
});

test('10 invalid encoding rejected',async t=>{
 const f=fixture(t);
 await f.stage();
 f.edit(x=>x.manifestBase64+='!');
 await assert.rejects(
  f.read(),{code:'DEV_STAGE_ENCODING_INVALID'}
 );
});

test('11 unauthorized event blocked',async t=>{
 const f=fixture(t);
 f.event.sender.id=999;
 assert.equal((await f.stage()).status,'BLOCKED');
 await assert.rejects(
  f.read(),{code:'DEV_STAGE_APPROVAL_BLOCKED'}
 );
});

test('12 extra staged field rejected',async t=>{
 const f=fixture(t);
 await f.stage();
 f.edit(x=>x.command='denied');
 await assert.rejects(
  f.read(),{code:'DEV_STAGE_FIELDS_INVALID'}
 );
});

test('13 unrelated request does not read stage',async t=>{
 const f=fixture(t);
 assert.equal(await readStagedDevelopmentApproval({
  raw:{operation:'core-status'},
  env:f.env,
  issueNumber:6568
 }),null);
});

test('14 rerun stage path denied',t=>{
 const f=fixture(t);
 f.env.GITHUB_RUN_ATTEMPT='2';
 assert.throws(
  ()=>developmentStageFile(f.env),
  {code:'DEV_STAGE_CONTEXT_INVALID'}
 );
});