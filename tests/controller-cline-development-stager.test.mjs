import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';

import {
 runDevelopmentStager
} from '../controller/cline-development-stager.mjs';

import {
 developmentStageFile,
 readStagedDevelopmentApproval
} from '../controller/cline-development-stage.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi';
const SHA='1'.repeat(40);
const TOKEN='synthetic-test-token-only';

function fixture(t,httpStatus=200){
 const root=fs.mkdtempSync(
  path.join(os.tmpdir(),'zg6568-stager-')
 );

 t.after(()=>fs.rmSync(root,{
  recursive:true,force:true
 }));

 const request={
  schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
  requestId:'pc-dev-stager-6568',
  issueNumber:6568,
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceSha:SHA,
  targetBranch:'codex/stager-6568',
  operation:'development-patch',
  allowedFiles:['lib/synthetic.mjs'],
  testProfile:'node-focused',
  instruction:'Synthetic proposal only.'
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

 const event={
  action:'labeled',
  label:{name:'pc-job'},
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
  GITHUB_TOKEN:TOKEN,
  RUNNER_TEMP:root
 };

 const policy={
  controlRepository:CONTROL,
  mutationsEnabled:false,
  operations:{
   'cline-development-proposal':{grade:'A'}
  }
 };

 let calls=0;

 const fetchImpl=async(url,options)=>{
  calls++;

  assert.equal(
   options.headers.Authorization,
   'Bearer '+TOKEN
  );

  assert.equal(
   url,
   'https://api.github.com/repos/'+CONTROL+
    '/contents/'+raw.developmentManifestPath+
    '?ref='+SHA
  );

  return new Response(JSON.stringify({
   type:'file',
   path:raw.developmentManifestPath,
   encoding:'base64',
   size:bytes.length,
   content:bytes.toString('base64'),
   sha:createHash('sha1')
    .update(`blob ${bytes.length}\0`)
    .update(bytes).digest('hex')
  }),{status:httpStatus});
 };

 const file=developmentStageFile(env);

 return {
  raw,event,env,policy,file,

  get calls(){return calls;},

  run:()=>runDevelopmentStager({
   event,env,policy,fetchImpl
  }),

  read:()=>readStagedDevelopmentApproval({
   raw,env,issueNumber:6568
  })
 };
}

test('01 complete labeled-event staging chain',async t=>{
 const f=fixture(t);
 const r=await f.run();

 assert.deepEqual(r,{
  status:'READY',
  code:'DEV_STAGE_READY'
 });

 assert.equal(f.calls,1);
 assert.equal((await f.read()).status,'PASS');

 assert.ok(!fs.readFileSync(f.file,'utf8').includes(TOKEN));
 assert.ok(!JSON.stringify(r).includes(TOKEN));
});

test('02 unrelated operation does not require token',async t=>{
 const f=fixture(t);

 delete f.env.GITHUB_TOKEN;

 f.event.issue.body=JSON.stringify({
  operation:'core-status'
 });

 assert.equal(await f.run(),null);
 assert.equal(f.calls,0);
 assert.equal(fs.existsSync(f.file),false);
});

test('03 unauthorized actor denied before network',async t=>{
 const f=fixture(t);

 f.event.sender.id=999;

 assert.equal((await f.run()).status,'BLOCKED');
 assert.equal(f.calls,0);
});

test('04 missing token preserves exact failure',async t=>{
 const f=fixture(t);

 delete f.env.GITHUB_TOKEN;

 assert.deepEqual(await f.run(),{
  status:'BLOCKED',
  code:'DEV_MANIFEST_AUTH_UNAVAILABLE'
 });

 assert.equal(f.calls,0);
});

test('05 HTTP 403 preserves staging failure',async t=>{
 const f=fixture(t,403);

 assert.deepEqual(await f.run(),{
  status:'BLOCKED',
  code:'DEV_MANIFEST_ACCESS_DENIED'
 });

 assert.equal(f.calls,1);
});

test('06 HTTP 404 preserves staging failure',async t=>{
 const f=fixture(t,404);

 assert.deepEqual(await f.run(),{
  status:'BLOCKED',
  code:'DEV_MANIFEST_NOT_FOUND'
 });

 assert.equal(f.calls,1);
});

test('07 existing stage is not overwritten',async t=>{
 const f=fixture(t);

 await f.run();

 const before=fs.readFileSync(f.file);

 assert.deepEqual(await f.run(),{
  status:'BLOCKED',
  code:'DEV_STAGE_ALREADY_EXISTS'
 });

 assert.deepEqual(fs.readFileSync(f.file),before);
 assert.equal(f.calls,1);
});

test('08 token excluded from verified approval result',async t=>{
 const f=fixture(t);

 await f.run();

 const r=await f.read();

 assert.equal(r.status,'PASS');
 assert.ok(!JSON.stringify(r).includes(TOKEN));
 assert.equal(Object.hasOwn(r,'env'),false);
});