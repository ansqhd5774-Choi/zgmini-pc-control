import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateRequest} from '../controller/common.mjs';
import {assessPublicPcJobCandidate} from '../tools/public-pc-job-candidate.mjs';
import {buildPcJobIssue,submitPcJob} from '../tools/pc-job-request.mjs';
import {bindPublicReadbackScope,PUBLIC_READBACK_SOURCE_FILES,hasAttestedReadbackSources} from '../controller/public-readback-request-contract.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',owner={id:327938088,login:'ansqhd5774-Choi'};
const policy=JSON.parse(readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
const eventSha='b'.repeat(40);
function fixture(target='consumption'){
 const path='specs/data/public-readback/'+target+'-v1.json';
 const bytes=readFileSync(new URL('../'+path,import.meta.url));
 const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-readback-contract-6565',chatId:'chat-6565',operation:'public-market-spec-readback-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40),readbackTarget:target,readbackSpecPath:path,readbackSpecSha256:createHash('sha256').update(bytes).digest('hex')};
 const event={action:'opened',sender:owner,repository:{id:1442936296,full_name:repo,private:false,visibility:'public',owner},issue:{number:6565,title:'pc-job',state:'open',user:owner,labels:[{name:'pc-job'}],body:JSON.stringify(request)}};
 const env={GITHUB_REPOSITORY:repo,GITHUB_EVENT_NAME:'issues',RUNNER_ENVIRONMENT:'github-hosted',GITHUB_ACTOR:owner.login,GITHUB_SHA:eventSha};
 return {request,event,env,bytes};
}
function noAuthority(out){
 for(const key of ['executionAuthorized','selfHostedAuthorized','controllerBAuthorized','approvalVerified'])assert.equal(out[key],false);
 assert.equal(out.operationalWrites,0);assert.equal(out.sourceOnly,true);
}
function apiFixture(f,{remote,existing=false,lost=false}={}){
 const calls=[];
 const api=(route,method,p)=>{
  calls.push({route,method});
  if(route==='user')return owner;
  if(route.startsWith('search/issues?'))return {incomplete_results:false,total_count:existing?1:0,items:existing?[{number:42}]:[]};
  if(method==='POST'){
   assert.equal(route,'repos/'+repo+'/issues');assert.equal(p.body,JSON.stringify(f.request));assert.equal(p.title,'pc-job');assert.deepEqual(p.labels,['pc-job']);
   if(lost)throw Error('fixture lost response');
   return {...p,number:43,user:owner,labels:[{name:'pc-job'}]};
  }
  assert.equal(route,'repos/'+repo+'/contents/'+f.request.readbackSpecPath+'?ref=main');
  if(remote instanceof Error)throw remote;
  return remote??{type:'file',path:f.request.readbackSpecPath,encoding:'base64',content:f.bytes.toString('base64')};
 };
 return {api,calls};
}
for(const target of ['consumption','employment','rates'])test('exact '+target+' scope passes syntax only and submits once',()=>{
 const f=fixture(target);assert.deepEqual(validateRequest(f.request,policy),f.request);
 const out=assessPublicPcJobCandidate(f);assert.equal(out.status,'CANDIDATE_ONLY');noAuthority(out);
 assert.equal(buildPcJobIssue(f.request).body,JSON.stringify(f.request));
 const scope=bindPublicReadbackScope(f.request,eventSha);assert.equal(scope.sourceSha,eventSha);assert.notEqual(scope.sourceSha,f.request.sourceSha);assert.ok(Object.isFrozen(scope));
 const x=apiFixture(f);assert.equal(submitPcJob(f.request,x).state,'SUBMITTED_NOT_EXECUTED');
 assert.deepEqual(x.calls.map(c=>c.method),['GET','GET','GET','POST']);
});
for(const [name,mutate] of [
 ['missing digest',r=>delete r.readbackSpecSha256],
 ['unknown target',r=>r.readbackTarget='private'],
 ['cross-target path',r=>r.readbackSpecPath='specs/data/public-readback/employment-v1.json'],
 ['traversal',r=>r.readbackSpecPath='../secret.json'],
 ['uppercase digest',r=>r.readbackSpecSha256='A'.repeat(64)],
 ['short digest',r=>r.readbackSpecSha256='a'.repeat(40)],
 ['arbitrary SQL',r=>r.sql='SELECT 1'],
 ['arbitrary URL',r=>r.url='https://example.invalid'],
 ['source override',r=>r.sourceBranch='topic'],
 ['event SHA override',r=>r.eventSha=eventSha],
 ['legacy scope injection',r=>r.operation='runner-smoke']
])test('all admission layers reject '+name,()=>{
 const f=fixture();mutate(f.request);f.event.issue.body=JSON.stringify(f.request);
 assert.throws(()=>validateRequest(f.request,policy));
 const out=assessPublicPcJobCandidate(f);assert.equal(out.status,'BLOCKED');noAuthority(out);
 let calls=0;assert.throws(()=>submitPcJob(f.request,{api:()=>{calls++;}}));assert.equal(calls,0);
});
for(const [name,mutate] of [
 ['wrong actor',f=>f.env.GITHUB_ACTOR='other'],
 ['wrong repository ID',f=>f.event.repository.id=1],
 ['wrong runner',f=>f.env.RUNNER_ENVIRONMENT='self-hosted'],
 ['wrong sender',f=>f.event.sender={id:1,login:'other'}],
 ['closed issue',f=>f.event.issue.state='closed'],
 ['missing label',f=>f.event.issue.labels=[]],
 ['duplicate JSON key',f=>f.event.issue.body=f.event.issue.body.replace('{','{"schema":"ZGMINI_PC_JOB_V1",')],
 ['invalid event SHA',f=>f.env.GITHUB_SHA='bad']
])test('hosted observer denies '+name,()=>{
 const f=fixture();mutate(f);const out=assessPublicPcJobCandidate(f);assert.equal(out.status,'BLOCKED');noAuthority(out);
});
for(const [name,remote] of [
 ['missing file',()=>Error('HTTP 404')],
 ['directory',f=>({type:'dir',path:f.request.readbackSpecPath,encoding:'base64',content:f.bytes.toString('base64')})],
 ['wrong path',f=>({type:'file',path:'other',encoding:'base64',content:f.bytes.toString('base64')})],
 ['invalid base64',f=>({type:'file',path:f.request.readbackSpecPath,encoding:'base64',content:'!bad'})],
 ['wrong bytes',f=>({type:'file',path:f.request.readbackSpecPath,encoding:'base64',content:Buffer.from('{}').toString('base64')})],
 ['oversized bytes',f=>({type:'file',path:f.request.readbackSpecPath,encoding:'base64',content:Buffer.alloc(16385).toString('base64')})]
])test('client never posts '+name,()=>{
 const f=fixture(),x=apiFixture(f,{remote:remote(f)});assert.throws(()=>submitPcJob(f.request,x));assert.deepEqual(x.calls.map(c=>c.method),['GET','GET','GET']);
});
test('existing request skips spec fetch and POST; ambiguous POST never retries',()=>{
 const f=fixture(),existing=apiFixture(f,{existing:true}),lost=apiFixture(f,{lost:true});
 assert.equal(submitPcJob(f.request,existing).state,'EXISTING_REQUEST_REVIEW_REQUIRED');assert.equal(existing.calls.length,2);
 const out=submitPcJob(f.request,lost);assert.equal(out.state,'SUBMISSION_STATE_UNKNOWN');assert.equal(out.automaticRetries,0);assert.equal(lost.calls.filter(c=>c.method==='POST').length,1);
});

test('readback source attestation rejects every missing or malformed required hash',()=>{
 const files=Object.fromEntries(PUBLIC_READBACK_SOURCE_FILES.map(p=>[p,'a'.repeat(64)]));
 assert.equal(hasAttestedReadbackSources({controllerFiles:files}),true);
 for(const p of PUBLIC_READBACK_SOURCE_FILES){
  const missing={...files};delete missing[p];
  assert.equal(hasAttestedReadbackSources({controllerFiles:missing}),false,p);
  assert.equal(hasAttestedReadbackSources({controllerFiles:{...files,[p]:'bad'}}),false,p);
 }
});
test('old installed-tree spec path is rejected',()=>{
 const f=fixture();f.request.readbackSpecPath='controller/specs/public-readback/consumption-v1.json';
 assert.equal(bindPublicReadbackScope(f.request,eventSha),null);
 assert.throws(()=>validateRequest(f.request,policy));
});
