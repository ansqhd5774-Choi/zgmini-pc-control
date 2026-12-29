import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {COMMON_READBACK_SOURCE_FILES} from '../controller/public-readback-request-contract.mjs';
import {validateRequest,publicJobLogEnvelope,publicPcReportProjection} from '../controller/common.mjs';
import {validatePreimageApproval,readStagedPreimageScope,preimageStageFile,
 stagedPayload,isSafePreimagePath,blockedPayload} from '../controller/preimage-manifest-contract.mjs';
import {stagePreimageManifest,verifyInstalledStageSource,preimageStageLogStatus} from '../controller/preimage-manifest-stager.mjs';
import {executeJob} from '../controller/engine.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const MANIFEST='approvals/writer-preimage/inflation-candidates-7-r1.json';
const SOURCE_SHA='a'.repeat(40);
const base={schema:'ZGMINI_PC_JOB_V1',requestId:'preimage-test-12345',chatId:'preimage-test',
 operation:'writer-install-preimage-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',
 sourceBranch:'main',sourceSha:SOURCE_SHA};
const policy={controlRepository:'ansqhd5774-Choi/zgmini-pc-control',sourceRepository:'ansqhd5774-Choi/zgmini',operations:{
 'writer-install-preimage-readonly':{},'core-status':{}}};
const approval={schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',
 status:'APPROVED_A_READONLY',scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',
 sourceRoot:'projects/zgmini-earnings-history-pc-release',
 files:[{path:'scripts/pc-writer/run-local.mjs',change:'M'},
  {path:'worker/inflation-causal-candidates-public-7-r1.mjs',change:'A'}],
 allowOtherPaths:false};
const bytes=()=>Buffer.from(JSON.stringify(approval));
const scoped=()=>({...base,preimageManifestPath:MANIFEST,
 preimageManifestSha256:sha(bytes())});
const env=tmp=>({GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',
 GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_EVENT_NAME:'issues',GITHUB_REF:'refs/heads/main',GITHUB_WORKFLOW_REF:'ansqhd5774-Choi/zgmini-pc-control/.github/workflows/pc-job.yml@refs/heads/main',GITHUB_RUN_ID:'999333',
 GITHUB_RUN_ATTEMPT:'1',RUNNER_TEMP:tmp,GITHUB_SHA:SOURCE_SHA,GITHUB_TOKEN:'token-test-without-data-leak-123'});
const event=request=>({action:'opened',sender:{login:'ansqhd5774-Choi',id:327938088},repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:true,owner:{login:'ansqhd5774-Choi',id:327938088}},
 issue:{number:1,title:'pc-job',user:{login:'ansqhd5774-Choi',id:327938088},labels:[{name:'pc-job'}],
 body:JSON.stringify(request)}});

test('legacy seven-field A contract unchanged; scope only for fixed preimage operation',()=>{
 assert.deepEqual(validateRequest(base,policy),base);
 assert.deepEqual(validateRequest(scoped(),policy),scoped());
 assert.throws(()=>validateRequest({...base,files:['C:\\private']},policy),{code:'REQUEST_FIELDS'});
 assert.throws(()=>validateRequest({...scoped(),operation:'core-status'},policy),{code:'REQUEST_FIELDS'});
 assert.throws(()=>validateRequest({...scoped(),preimageManifestPath:'../../private.json'},policy),
  {code:'PREIMAGE_MANIFEST_PATH'});
 assert.throws(()=>validateRequest({...scoped(),preimageManifestSha256:'0'},policy),
  {code:'PREIMAGE_MANIFEST_SHA'});
});

test('approved scope validates hash, exact keys, path, effect, count and case collision',()=>{
 const good=bytes();const expectedSha256=sha(good);
 const read=validatePreimageApproval(good,{expectedSha256,manifestPath:MANIFEST});
 assert.equal(read.files.length,2);assert.equal(read.scope,'APPROVED_MANIFEST');
 assert.equal(isSafePreimagePath('scripts/pc-writer/run-local.mjs'),true);
 assert.equal(isSafePreimagePath('scripts/research/company-v4-targeted.mjs'),true);
 assert.equal(isSafePreimagePath('scripts/other/foo.mjs'),false);
 assert.equal(isSafePreimagePath('.env'),false);
 assert.equal(isSafePreimagePath('lib/../../private.mjs'),false);
 assert.equal(isSafePreimagePath('secret/private.mjs'),false);
 assert.throws(()=>validatePreimageApproval(good,{expectedSha256:'f'.repeat(64),
  manifestPath:MANIFEST}),{code:'PREIMAGE_STAGE_MANIFEST_HASH_STOP'});
 for(const replacement of [
  {...approval,files:[{path:'../private.mjs',change:'M'}]},
  {...approval,files:[{path:'scripts/pc-writer/run-local.mjs',change:'A'},
   {path:'scripts/pc-writer/RUN-LOCAL.mjs',change:'M'}]},
  {...approval,allowOtherPaths:true},
  {...approval,files:Array.from({length:33},(_,i)=>({path:`lib/x${i}.mjs`,change:'M'}))},
  {...approval,files:[{path:'lib/x.mjs',change:'M',command:'cmd /c whoami'}]},
 ]){const altered=Buffer.from(JSON.stringify(replacement));
  assert.throws(()=>validatePreimageApproval(altered,{expectedSha256:sha(altered),
   manifestPath:MANIFEST}),{code:'PREIMAGE_STAGE_MANIFEST_SCOPE_STOP'});
 }
});

test('Native insertion scope accepts actual LF and rejects literal slash-n',()=>{
 const nativeApproval={...approval,files:[{
  path:'scripts/pc-writer/run-local.mjs',change:'M',
  nativeAfter:{insertions:[{anchor:'// approved anchor',position:'before',
   text:'// first line\n// second line\n'}]}
 }]};
 const nativeBytes=Buffer.from(JSON.stringify(nativeApproval));
 const read=validatePreimageApproval(nativeBytes,{expectedSha256:sha(nativeBytes),manifestPath:MANIFEST});
 assert.equal(read.files[0].nativeAfter.insertions[0].text,nativeApproval.files[0].nativeAfter.insertions[0].text);
 const invalid={...nativeApproval,files:[{...nativeApproval.files[0],
  nativeAfter:{insertions:[{anchor:'// approved anchor',position:'before',text:'// literal slash-n\\n'}]}}]};
 const invalidBytes=Buffer.from(JSON.stringify(invalid));
 assert.throws(()=>validatePreimageApproval(invalidBytes,{expectedSha256:sha(invalidBytes),manifestPath:MANIFEST}),
  {code:'WRITER_B_INSERT_CONTRACT_STOP'});
});

test('authenticated stage pins immutable event SHA and sends no token in output',async()=>{
 const request=scoped(),e=event(request),t=fs.mkdtempSync(path.join(os.tmpdir(),'preimage-stage-'));
 try{
  const captured=[];
  const stage=await stagePreimageManifest({env:env(t),event:e,policy,
   fetchImpl:async(url,options)=>{captured.push({url,headers:options.headers});
    return {ok:true,text:async()=>JSON.stringify({type:'file',encoding:'base64',
     content:bytes().toString('base64')})};}});
  assert.match(captured[0].url,/\?ref=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa$/);
  assert.equal(JSON.stringify(stage).includes(env(t).GITHUB_TOKEN),false);
  assert.equal(stage.manifestSha256,request.preimageManifestSha256);
  const file=preimageStageFile(env(t));fs.writeFileSync(file,JSON.stringify(stage));
  const observed=readStagedPreimageScope({env:env(t),request});
  assert.deepEqual(observed.files,approval.files);
  assert.equal(readStagedPreimageScope({env:env(t),request:base}),null);
  assert.throws(()=>readStagedPreimageScope({env:{...env(t),GITHUB_SHA:'b'.repeat(40)},
   request}),{code:'PREIMAGE_STAGE_OUTPUT_STOP'});
 }finally{fs.rmSync(t,{recursive:true,force:true});}
});

test('failed fetch, invalid token or foreign actor never produces an approved scope',async()=>{
 const request=scoped(),e=event(request),t=fs.mkdtempSync(path.join(os.tmpdir(),'preimage-reject-'));
 try{
  await assert.rejects(stagePreimageManifest({env:{...env(t),GITHUB_TOKEN:''},
   event:e,policy}),{code:'PREIMAGE_STAGE_AUTH_UNAVAILABLE'});
  await assert.rejects(stagePreimageManifest({env:env(t),event:{...e,
   issue:{...e.issue,user:{login:'other'}}},policy}),{code:'PREIMAGE_STAGE_EVENT_STOP'});
  await assert.rejects(stagePreimageManifest({env:env(t),event:e,policy,
   fetchImpl:async()=>({ok:false})}),{code:'PREIMAGE_STAGE_FETCH_STOP'});
 }finally{fs.rmSync(t,{recursive:true,force:true});}
});

test('credential step checks all installed controller SHA records before token use',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'preimage-host-'));
 const names=['controller/preimage-manifest-stager.mjs',
  'controller/preimage-manifest-contract.mjs','config/operations.json',
  ...COMMON_READBACK_SOURCE_FILES,'controller/entry.mjs'];
 try{
  const controllerFiles={};
  for(const rel of names){const file=path.join(root,rel);
   fs.mkdirSync(path.dirname(file),{recursive:true});
   const data=Buffer.from('approved installed '+rel);
   fs.writeFileSync(file,data);controllerFiles[rel]=sha(data);
  }
  assert.doesNotThrow(()=>verifyInstalledStageSource(root,{controllerFiles}));
  assert.throws(()=>verifyInstalledStageSource(root,{controllerFiles:{...controllerFiles,
   'controller/common.mjs':'a'.repeat(64)}}),{code:'PREIMAGE_STAGE_SOURCE_NOT_ATTESTED'});
  assert.throws(()=>verifyInstalledStageSource(root,{controllerFiles:Object.fromEntries(
   Object.entries(controllerFiles).filter(([p])=>!p.endsWith('preimage-manifest-stager.mjs')))}),
   {code:'PREIMAGE_STAGE_SOURCE_NOT_ATTESTED'});
  for(const missing of [...COMMON_READBACK_SOURCE_FILES,'config/operations.json']){
   const incomplete={...controllerFiles};delete incomplete[missing];
   assert.throws(()=>verifyInstalledStageSource(root,{controllerFiles:incomplete}),{code:'PREIMAGE_STAGE_SOURCE_NOT_ATTESTED'});
  }
  fs.unlinkSync(path.join(root,'controller/entry.mjs'));
  assert.throws(()=>verifyInstalledStageSource(root,{controllerFiles}),
   {code:'PREIMAGE_STAGE_SOURCE_NOT_ATTESTED'});
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('a failed stage yields a bounded BLOCKED code, never a default scope',()=>{
 const request=scoped(),t=fs.mkdtempSync(path.join(os.tmpdir(),'preimage-block-'));
 try{
  const file=preimageStageFile(env(t));
  fs.writeFileSync(file,JSON.stringify(blockedPayload('PREIMAGE_STAGE_SOURCE_NOT_ATTESTED')));
  assert.throws(()=>readStagedPreimageScope({env:env(t),request}),
   {code:'PREIMAGE_STAGE_SOURCE_NOT_ATTESTED'});
  assert.deepEqual(blockedPayload('arbitrary credential error'),
   {status:'BLOCKED',code:'PREIMAGE_STAGE_OUTPUT_STOP'});
 }finally{fs.rmSync(t,{recursive:true,force:true});}
});

test('engine passes only approved read-only scope in isolated worker input, not credential',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'preimage-engine-'));
 const dataRoot=path.join(root,'data');
 const actualPolicy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url)));
 const secret='integration-secret-never-forward-to-worker';
 const original=process.env.GITHUB_TOKEN;
 try{
  fs.mkdirSync(path.join(dataRoot,'pc-writer'),{recursive:true});
  fs.writeFileSync(path.join(dataRoot,'pc-writer/config.json'),
   JSON.stringify({source:SOURCE_SHA}));
  process.env.GITHUB_TOKEN=secret;
  const request=scoped();
  const approvedPreimageScope=validatePreimageApproval(bytes(),{
   expectedSha256:request.preimageManifestSha256,
   manifestPath:request.preimageManifestPath});
  const result=await executeJob(request,{root,policy:actualPolicy,
   host:{dataRoot,controllerSourceSha:'b'.repeat(40)},seat:1,runId:'800801',
   queryTask:()=>Buffer.from('fixture task'),
   retiredTaskEvidence:()=> 'APPROVED_RETIRED_ABSENT',approvedPreimageScope});
  const input=JSON.parse(fs.readFileSync(path.join(result.workspace,'input.json'),'utf8'));
  assert.deepEqual(input.context.approvedPreimageScope,approvedPreimageScope);
  assert.equal(JSON.stringify(input).includes(secret),false);
  assert.equal(fs.readFileSync(path.join(result.workspace,'RESULT.json'),'utf8').includes(secret),false);
  assert.equal(result.report.requestId,request.requestId);
 }finally{
  if(original===undefined)delete process.env.GITHUB_TOKEN;
  else process.env.GITHUB_TOKEN=original;
  fs.rmSync(root,{recursive:true,force:true});
 }
});

test('preimage stage logs preserve READY versus BLOCKED without disclosing payload',()=>{
 assert.equal(preimageStageLogStatus({status:'READY',manifestBase64:'private'}),'PREIMAGE_SCOPE_STAGE_READY');
 assert.equal(preimageStageLogStatus({status:'BLOCKED',code:'PREIMAGE_STAGE_FETCH_STOP'}),'PREIMAGE_SCOPE_STAGE_BLOCKED');
 assert.equal(preimageStageLogStatus(null),'PREIMAGE_SCOPE_STAGE_NOT_STAGED');
 assert.equal(preimageStageLogStatus({status:'OTHER',token:'private'}),'PREIMAGE_SCOPE_STAGE_NOT_STAGED');
});

test('REQUEST_FIELDS diagnostics are bounded and never include field values',()=>{
 const {chatId,...missing}=base;
 assert.throws(()=>validateRequest({...missing,unexpected:'PRIVATE_VALUE',apiToken:'PRIVATE_VALUE','bad-name':1,['x'.repeat(49)]:1},policy),e=>{
  assert.equal(e.code,'REQUEST_FIELDS');assert.deepEqual(e.missingFields,['chatId']);assert.deepEqual(e.rejectedFields,['unexpected']);assert.ok(!JSON.stringify(e).includes('PRIVATE_VALUE'));return true;
 });
 assert.throws(()=>validateRequest({...base,...Object.fromEntries(Array.from({length:40},(_,i)=>['extra'+i,1]))},policy),e=>e.code==='REQUEST_FIELDS'&&e.rejectedFields.length===32);
});

test('REQUEST_FIELDS final log preserves safe private diagnostics and public redaction',()=>{
 const report={status:'BLOCKED',code:'REQUEST_FIELDS',missingFields:['chatId','apiToken','chatId'],rejectedFields:['unexpected','bad-name','x'.repeat(49),{value:'PRIVATE_VALUE'},...Array.from({length:40},(_,i)=>'z'+i)]};
 const result=JSON.parse(JSON.stringify(publicJobLogEnvelope(report,true)));
 assert.deepEqual(result.missingFields,['chatId']);
 assert.equal(result.rejectedFields.length,32);
 assert.ok(result.rejectedFields.includes('unexpected'));
 assert.ok(!JSON.stringify(result).includes('PRIVATE_VALUE'));
 assert.ok(!JSON.stringify(result).includes('apiToken'));
 const publicResult=publicJobLogEnvelope(report,false);
 assert.equal(publicResult.code,'REQUEST_FIELDS');
 assert.equal(Object.hasOwn(publicResult,'missingFields'),false);
 assert.equal(Object.hasOwn(publicResult,'rejectedFields'),false);
});

test('REQUEST_FIELDS uploaded JSON preserves only bounded safe field names',async()=>{
 const {renderCompleteReport}=await import('../controller/report-upload-verified.mjs');
 const report={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-1',status:'BLOCKED',code:'REQUEST_FIELDS',missingFields:['chatId'],rejectedFields:['unexpected','apiToken','bad-name'],raw:'PRIVATE_VALUE'};
 const projected=publicPcReportProjection(report);
 const rendered=renderCompleteReport(projected,65536);
 const published=JSON.parse(rendered.json);
 assert.deepEqual(published.missingFields,['chatId']);
 assert.deepEqual(published.rejectedFields,['unexpected']);
 assert.ok(!rendered.json.includes('PRIVATE_VALUE'));
 assert.ok(!rendered.json.includes('apiToken'));
});
