import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

import {
 validateDevelopmentIntake,
 validateDevelopmentApproval,
 authenticateDevelopmentApproval
} from '../controller/cline-development-approval.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi';
const SHA='1'.repeat(40);

function fixture(){
 const request={
  schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
  requestId:'pc-dev-synthetic-6568',
  issueNumber:6568,
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceSha:SHA,
  targetBranch:'codex/synthetic-6568',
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

 const manifest={
  schema:'ZGMINI_CLINE_APPROVAL_V1',
  status:'APPROVED',
  scope:'PROPOSAL_ONLY',
  request,spec
 };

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
  developmentManifestSha256:''
 };

 const policy={
  controlRepository:CONTROL,
  mutationsEnabled:false,
  operations:{
   'cline-development-proposal':{grade:'A'}
  }
 };

 const env={
  GITHUB_REPOSITORY:CONTROL,
  GITHUB_EVENT_NAME:'issues',
  GITHUB_REF:'refs/heads/main',
  GITHUB_WORKFLOW_REF:
   CONTROL+'/.github/workflows/pc-job.yml@refs/heads/main',
  GITHUB_RUN_ATTEMPT:'1',
  GITHUB_ACTOR:OWNER,
  GITHUB_SHA:SHA
 };

 const owner={login:OWNER,id:327938088};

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
   labels:[{name:'pc-job'}],
   user:{...owner},
   body:''
  }
 };

 let reads=0;
 let bytes;

 function bind(){
  bytes=Buffer.from(JSON.stringify(manifest));
  raw.developmentManifestSha256=
   createHash('sha256').update(bytes).digest('hex');
  event.issue.body=JSON.stringify(raw);
 }

 bind();

 return {
  raw,manifest,event,env,policy,bind,
  get bytes(){return bytes;},
  get reads(){return reads;},

  validate:()=>validateDevelopmentApproval(
   raw,bytes,{issueNumber:6568,githubSha:SHA}
  ),

  run:()=>authenticateDevelopmentApproval({
   event,env,policy,
   readManifest:async query=>{
    reads++;
    assert.equal(query.repository,CONTROL);
    assert.equal(query.ref,SHA);
    assert.equal(query.path,raw.developmentManifestPath);
    return bytes;
   }
  })
 };
}

test('01 exact approval verified',async()=>{
 const f=fixture();
 assert.equal((await f.validate()).status,'PASS');
});

test('02 owner authenticated staging',async()=>{
 const f=fixture();
 assert.equal((await f.run()).status,'PASS');
 assert.equal(f.reads,1);
});

test('03 wrong owner denied before read',async()=>{
 const f=fixture();
 f.event.sender.id=999;
 assert.equal((await f.run()).status,'BLOCKED');
 assert.equal(f.reads,0);
});

test('04 wrong workflow denied before read',async()=>{
 const f=fixture();
 f.env.GITHUB_WORKFLOW_REF='untrusted';
 assert.equal((await f.run()).status,'BLOCKED');
 assert.equal(f.reads,0);
});

test('05 rerun denied before read',async()=>{
 const f=fixture();
 f.env.GITHUB_RUN_ATTEMPT='2';
 assert.equal((await f.run()).status,'BLOCKED');
 assert.equal(f.reads,0);
});

test('06 unregistered operation denied',async()=>{
 const f=fixture();
 f.policy.operations={};
 assert.equal((await f.run()).status,'BLOCKED');
 assert.equal(f.reads,0);
});

test('07 manifest hash mismatch',async()=>{
 const f=fixture();
 f.raw.developmentManifestSha256='0'.repeat(64);
 await assert.rejects(
  f.validate(),{code:'DEV_APPROVAL_HASH_MISMATCH'}
 );
});

test('08 wrong issue binding rejected',async()=>{
 const f=fixture();
 f.manifest.request.issueNumber=123;
 f.bind();
 await assert.rejects(
  f.validate(),{code:'DEV_APPROVAL_REQUEST_MISMATCH'}
 );
});

test('09 mismatched instruction rejected',async()=>{
 const f=fixture();
 f.manifest.request.instruction='not approved';
 f.bind();
 await assert.rejects(
  f.validate(),{code:'DEV_APPROVAL_CONTRACT_REJECTED'}
 );
});

test('10 unapproved file rejected',async()=>{
 const f=fixture();
 f.manifest.request.allowedFiles=['lib/other.mjs'];
 f.bind();
 await assert.rejects(
  f.validate(),{code:'DEV_APPROVAL_CONTRACT_REJECTED'}
 );
});

test('11 extra intake field rejected',()=>{
 const f=fixture();
 f.raw.command='denied';
 assert.throws(
  ()=>validateDevelopmentIntake(f.raw),
  {code:'DEV_INTAKE_FIELDS'}
 );
});

test('12 manifest path mismatch rejected',()=>{
 const f=fixture();
 f.raw.developmentManifestPath='approvals/other.json';
 assert.throws(
  ()=>validateDevelopmentIntake(f.raw),
  {code:'DEV_INTAKE_MANIFEST'}
 );
});

test('13 production mutation policy denied',async()=>{
 const f=fixture();
 f.policy.mutationsEnabled=true;
 assert.equal((await f.run()).status,'BLOCKED');
 assert.equal(f.reads,0);
});

test('14 non-proposal scope denied',async()=>{
 const f=fixture();
 f.manifest.scope='UNRESTRICTED_EXECUTION';
 f.bind();
 await assert.rejects(
  f.validate(),{code:'DEV_APPROVAL_SCOPE'}
 );
});

test('15 denied branch rejected',()=>{
 const f=fixture();
 f.raw.sourceBranch='main';
 assert.throws(
  ()=>validateDevelopmentIntake(f.raw),
  {code:'DEV_INTAKE_SOURCE'}
 );
});