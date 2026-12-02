import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SINGLE_PC_WRITER as F,authorizeSinglePcWriterOwner,assertAuthenticatedWriterBIssue,authorizeWriterBIssue} from './contract.mjs';
import {validateLocalSinglePcContext} from './single-pc-owner-once.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',owner='ansqhd5774-Choi';
function fixture(){
 return {repository:{id:F.repositoryId,full_name:repo,private:false,owner:{id:F.ownerId}},
  identity:{id:F.ownerId,login:owner},controlSha:'a'.repeat(40),
  manifestBytes:fs.readFileSync(new URL('../'+F.manifestPath,import.meta.url)),
  issue:{number:5001,state:'open',title:F.title,user:{id:F.ownerId,login:owner},labels:[{name:F.label}],
   body:JSON.stringify({schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',
    requestId:'1ddf2c65-423d-4e71-8259-d490366ec714',chatId:'a67cd0f6-508a-4a73-87e3-88174bd8e52e',
    operation:'pc-writer-source-install',controlRepository:repo,
    approvalManifestPath:F.manifestPath,approvalManifestSha256:F.manifestSha256})}};
}
test('single-PC local Owner seals only the already-approved exact four-file transaction',()=>{
 const a=authorizeSinglePcWriterOwner(fixture());assert.doesNotThrow(()=>assertAuthenticatedWriterBIssue(a));
 assert.equal(a.manifest.files.length,4);assert.equal(a.manifest.allowProviderCalls,false);
 assert.equal(a.manifest.allowDbChanges,false);assert.ok(Object.isFrozen(a.manifest.files[0]));
 assert.equal(a.issueNumber,5001);
});
for(const [name,edit] of [
 ['wrong repository id',x=>x.repository.id++],['wrong Owner repository',x=>x.repository.owner.id++],
 ['private repository',x=>x.repository.private=true],['wrong authenticated account',x=>x.identity.id++],
 ['wrong author',x=>x.issue.user.id++],['missing opt-in',x=>x.issue.labels=[]],
 ['wrong title',x=>x.issue.title='pc-writer-source-install'],['closed request',x=>x.issue.state='closed'],
 ['PR request',x=>x.issue.pull_request={}],['wrong manifest bytes',x=>x.manifestBytes=Buffer.from('{}')],
 ['retired request',x=>{const b=JSON.parse(x.issue.body);b.requestId='310c8035-7cbb-4158-afde-f759a95c852b';x.issue.body=JSON.stringify(b);}],
 ['extra command',x=>{const b=JSON.parse(x.issue.body);b.command='arbitrary';x.issue.body=JSON.stringify(b);}],
 ['different approval path',x=>{const b=JSON.parse(x.issue.body);b.approvalManifestPath='approvals/writer-updates/other.json';x.issue.body=JSON.stringify(b);}],
])test('single-PC Owner denies '+name,()=>{const x=fixture();edit(x);assert.throws(()=>authorizeSinglePcWriterOwner(x),/^Error: WRITER_B_/);});
test('legacy Private Issue admission is unchanged and rejects a Public Issue',()=>{
 const x=fixture();assert.throws(()=>authorizeWriterBIssue({manifestBytes:x.manifestBytes,
  env:{GITHUB_REPOSITORY:repo,GITHUB_EVENT_NAME:'issues',GITHUB_EVENT_ACTION:'opened',GITHUB_ACTOR:owner,GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:x.controlSha},
  event:{repository:x.repository,sender:x.identity,issue:{...x.issue,title:'pc-writer-source-install',labels:[{name:'pc-writer-b-install'}]}}}),/WRITER_B_ISSUE_AUTH_STOP/);
});
test('local route rejects Runner execution, different host and non-Windows before any work',()=>{
 assert.doesNotThrow(()=>validateLocalSinglePcContext({platform:'win32',hostname:'pc',env:{}}));
 for(const x of [{platform:'linux',hostname:'PC',env:{}},{platform:'win32',hostname:'DESKTOP-N62L0NG',env:{}},
  {platform:'win32',hostname:'PC',env:{RUNNER_NAME:'zgmini-pc-06'}},{platform:'win32',hostname:'PC',env:{GITHUB_ACTIONS:'true'}}]){
  assert.throws(()=>validateLocalSinglePcContext(x),/WRITER_B_SINGLE_PC_LOCAL_OPERATOR_STOP/);
 }
});
