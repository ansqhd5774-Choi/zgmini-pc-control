import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOfficialWriterExecutionReader} from '../tools/shared-ops-integrated-collector.mjs';
import {createInstallationCollector} from '../tools/shared-ops-installation-collector.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',now='2026-12-20T16:00:00.000Z';
const revision='a'.repeat(40),executionSha='b'.repeat(40),sourceSha='c'.repeat(40),effect='d'.repeat(64),manifest='e'.repeat(64);
const digest=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const snapshot={[repository]:revision};
function fixture(component='WriterB',patch={}){
 const isA=component==='WriterA',requestId=isA?'pc-writer-a-test-20261220-01':'22345678-1234-4123-8123-123456789abc';
 const issueNumber=230,commentId=231,path=isA?'results/230-1-seat-1.json':'results/maintenance-'+requestId+'.json';
 const proof={schema:'ZGMINI_WRITER_EXECUTION_IDENTITY_V1',requestId,effectSha256:effect,lane:'WriterB',executionRepository:repository,
  executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER',executionVerified:true,executionSha,observedAt:now,installedManifestSha256:manifest};
 const identity={...proof,evidenceSha256:digest(Buffer.from(JSON.stringify(proof)))};
 let result=isA?{schema:'ZGMINI_PC_RESULT_V1',status:'PASS',operation:'writer-install-preimage-readonly',requestId,jobId:'run-230-1-seat-1',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',requestedSourceSha:sourceSha,
  actualExecutionSha:executionSha,controlSourceSha:executionSha,operationalWrites:0,reused:false,
  result:{runtimeSourceVerified:true,installedManifestSha256:manifest,observedAt:now}}
  :{schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status:'SUCCEEDED',writerStatus:'WRITER_B_INSTALLED_VERIFIED',
  writerEffectSha256:effect,writerManifestSha256:manifest,writerSourceSha:sourceSha,
  writerExecutionIdentity:identity,automaticRetryAllowed:false};
 let request=isA?{schema:'ZGMINI_PC_JOB_V1',requestId,operation:'writer-install-preimage-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha,preimageManifestSha256:manifest}:{schema:'ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1',requestId,operation:'pc-writer-source-install',controlRepository:repository,effectSha256:effect};
 let issue={number:issueNumber,title:isA?'pc-job':'pc-writer-source-install',
  body:JSON.stringify(request),user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:isA?'pc-job':'pc-independent'}]};
 let lines=isA?['<!-- zgmini-pc-result:230:1:1 -->','**PASS — WRITER_APPROVED_PREIMAGE_READONLY**','',
  'https://github.com/'+repository+'/blob/main/'+path,'https://github.com/'+repository+'/blob/main/'+path.replace(/\.json$/,'.txt')]:
  ['<!-- zgmini-pc-maintenance-result:'+requestId+' -->','REQUEST_ID: '+requestId,'STATUS: SUCCEEDED',
   'WRITER_EFFECT_SHA256: '+effect,'WRITER_MANIFEST_SHA256: '+manifest,'WRITER_SOURCE_SHA: '+sourceSha,
   'WRITER_EXECUTION_IDENTITY: '+JSON.stringify(identity),'RESULT_JSON: '+path];
 let comment={id:commentId,user:{id:isA?41898282:327938088,login:isA?'github-actions[bot]':'ansqhd5774-Choi'},
  issue_url:'https://api.github.com/repos/'+repository+'/issues/'+issueNumber,
  created_at:'2026-12-20T16:00:00Z',body:lines.join('\n')};
 const state={result,request,issue,comment,revision,origin:true};
 const reader={
  get:async(repo,endpoint)=>{
   assert.equal(repo,repository);
   if(endpoint==='issues/'+issueNumber)return {data:state.issue};
   if(endpoint==='issues/comments/'+commentId)return {data:state.comment};
   throw Error('unexpected '+endpoint);
  },
  snapshotFile:async(pin,repo,file)=>{
   assert.deepEqual(pin,snapshot);assert.equal(repo,repository);assert.equal(file,path);
   const bytes=Buffer.from(JSON.stringify(state.result));
   return {revision:state.revision,bytes,blobSha:state.corruptBlob?'0'.repeat(40):blob(bytes)};
  }
 };
 const locate=async()=>state.origin?{latestVerified:true,authenticated:true,publicationAllowed:true,component,
  repository,revision,issueNumber,commentId,path,requestId,observedAt:now,evidenceSha256:digest(Buffer.from(JSON.stringify(state.result)))}:null;
 const read=createOfficialWriterExecutionReader({reader,locate,component});
 const collect=()=>createInstallationCollector({publicRepositories:[repository],providers:{[component]:read}})
  .collect({now,maxAgeMs:60000,snapshot});
 return {state,read,collect,requestId,identity,now};
}
for(const component of ['WriterA','WriterB']){
 test(component+' authenticated original execution reaches field '+(component==='WriterA'?6:7),async()=>{
  const f=fixture(component),e=await f.read({snapshot,now,maxAgeMs:60000});
  assert.equal(e.executionSha,executionSha);assert.equal(e.scope,'LANE_EXECUTION');
  const x=await f.collect(),field=component==='WriterA'?6:7;
  assert.equal(x.observations[field].value.executionSha,executionSha);assert.deepEqual(x.installations,[]);
 });
 test(component+' stale, untrusted and historical original remain unknown',async()=>{
  const f=fixture(component);
  assert.equal(await f.read({snapshot,now:'2026-12-20T16:02:00.000Z',maxAgeMs:60000}),null);
  f.state.origin=false;assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
  f.state.origin=true;
  if(component==='WriterA')f.state.result.result.runtimeSourceVerified=false;
  else f.state.result.reused=true;
  assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
 });
 test(component+' rejects forged owner and Git blob',async()=>{
  const f=fixture(component);
  f.state.issue.user.id=1;assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
  f.state.issue.user.id=327938088;
  f.state.corruptBlob=true;assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
  f.state.corruptBlob=false;
  f.state.comment.user.id=1;assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
 });
 test(component+' rejects request, manifest or reported SHA mismatch',async()=>{
  const f=fixture(component);
  f.state.request.requestId='another-id';f.state.issue.body=JSON.stringify(f.state.request);
  assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
  f.state.request.requestId=f.requestId;f.state.issue.body=JSON.stringify(f.state.request);
  if(component==='WriterA'){f.state.request.preimageManifestSha256=null;f.state.issue.body=JSON.stringify(f.state.request);}
  else f.state.result.writerExecutionIdentity.installedManifestSha256='f'.repeat(64);
  assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
 });
}
test('Writer B replayed original identity with altered digest is not published',async()=>{
 const f=fixture();
 f.state.result.writerExecutionIdentity.evidenceSha256='0'.repeat(64);
 assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
});
test('Writer B comment must match the actual identity and pinned result bytes',async()=>{
 const f=fixture();
 f.state.comment.body=f.state.comment.body.replace('WRITER_EXECUTION_IDENTITY: ','WRITER_EXECUTION_IDENTITY: forged-');
 assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
});

import {createWriterExecutionPublicationPolicy,createInstallationPublicationPolicy} from '../tools/shared-ops-installation-result-provider.mjs';
import {createLedgerBackedInstallationCollector} from '../tools/shared-ops-ledger-backed-installation-collector.mjs';
import {createWatchdogSharedOpsPublisher} from '../tools/shared-ops-watchdog-publisher.mjs';

test('Writer execution publication policy is distinct from existing installation policy',()=>{
 const p=createWriterExecutionPublicationPolicy({publicRepositories:[repository]});
 const install=createInstallationPublicationPolicy({publicRepositories:[repository]});
 const e={component:'WriterA',lane:'WriterA',scope:'LANE_EXECUTION',repository,
  executionSha,executionVerified:true,authenticated:true,publicationAllowed:true,evidenceSha256:manifest,observedAt:now};
 assert.equal(p(e),true);
 assert.equal(p({...e,component:'WriterB',lane:'WriterB'}),true);
 assert.equal(install(e),false);
 for(const altered of [
  {...e,scope:'LANE_INSTALLATION'}, {...e,lane:'WriterB'}, {...e,executionVerified:false},
  {...e,repository:'private/repo'}, {...e,authenticated:false}, {...e,publicationAllowed:false},
  {...e,executionSha:sourceSha.slice(0,39)}, {...e,evidenceSha256:null}
 ])assert.equal(p(altered),false);
 const old={component:'WriterA',repository,authenticated:true,installationVerified:true,installedSha:executionSha,
  evidenceSha256:manifest,observedAt:now,scope:'LANE_INSTALLATION',lane:'WriterA',installationUnit:'WATCHDOG_CAS_BUNDLE'};
 assert.equal(install(old),true);
 assert.equal(p(old),false);
});
function protectedLaneFixture(){
 const a=fixture('WriterA'),b=fixture('WriterB');
 const state={generation:1,expected:1,drift:false,writes:0,
  body:'<!-- shared-ops-snapshot:start -->\n31. 공통 운영 원장 및 검증 증거 경로 — UNKNOWN\n<!-- shared-ops-snapshot:end -->'};
 const guarded=read=>async ctx=>{
  const initial=state.generation;
  if(initial!==state.expected)throw Error('SHARED_AUTH_GENERATION_DRIFT');
  const evidence=await read(ctx);
  if(state.drift)state.generation++;
  if(state.generation!==initial)throw Error('SHARED_AUTH_GENERATION_DRIFT');
  return evidence;
 };
 const ledger=createLedgerBackedInstallationCollector({officialReader:{read:async()=>null},
  ledgerAuthority:{readLedger:async()=>null,authenticateLedger:async()=>null,verifyCurrentInstallation:async()=>null},
  publicRepositories:[repository],now:()=>now,maxAgeMs:60000,
  writerExecutionProviders:{WriterA:guarded(a.read),WriterB:guarded(b.read)}});
 const publisher=createWatchdogSharedOpsPublisher({pid:7,nonce:'protected',
  readOwner:async()=>({pid:7,nonce:'protected'}),authorize:async()=>true,exclusive:async()=>true,
  createInstallation:async()=>ledger,publicRepositories:[repository],clock:()=>now,maxAgeMs:60000,
  reader:{repositorySnapshot:async()=>snapshot},
  run:async args=>{
   if(args.includes('PATCH')){state.writes++;state.body=args.at(-1).slice(5);}
   return JSON.stringify({number:8074,repository_url:'https://api.github.com/repos/'+repository,
    user:{id:327938088},state:'open',body:state.body});
  }});
 return {a,b,state,ledger,publisher};
}
test('protected Watchdog to official locator to ledger to #8074 publisher retains Writer execution lanes',async()=>{
 const f=protectedLaneFixture();
 const receipt=await f.ledger.collect({now,maxAgeMs:60000,snapshot});
 assert.equal(receipt.observations[6].value.executionSha,executionSha);
 assert.equal(receipt.observations[7].value.executionSha,executionSha);
 assert.deepEqual(receipt.installations,[]);
 assert.equal((await f.publisher.publish()).status,'PUBLISHED');
 assert.match(f.state.body,/6\. Writer A 인증 실행 소스 SHA — VALID/);
 assert.match(f.state.body,/7\. Writer B 인증 실행 소스 SHA — VALID/);
 assert.match(f.state.body,/5\. 최종 운영 Controller SHA — UNKNOWN/);
 assert.equal(f.state.writes,1);
});
test('protected generation drift after original locator read rejects both Writer lanes',async()=>{
 const f=protectedLaneFixture();f.state.drift=true;
 const out=await f.ledger.collect({now,maxAgeMs:60000,snapshot});
 assert.equal(out.observations[6],undefined);
 assert.equal(out.observations[7],undefined);
 assert.deepEqual(out.installations,[]);
 assert.equal((await f.publisher.publish()).status,'PUBLISHED');
 assert.match(f.state.body,/6\. Writer A 인증 실행 소스 SHA — UNKNOWN/);
 assert.match(f.state.body,/7\. Writer B 인증 실행 소스 SHA — UNKNOWN/);
});
test('missing original receipt or forged execution identity cannot become installed pin',async()=>{
 const f=protectedLaneFixture();
 f.a.state.origin=false;
 f.b.state.result.writerExecutionIdentity.evidenceSha256='0'.repeat(64);
 const out=await f.ledger.collect({now,maxAgeMs:60000,snapshot});
 assert.equal(out.observations[6],undefined);
 assert.equal(out.observations[7],undefined);
 assert.deepEqual(out.installations,[]);
});

test('Writer B rejects wrong request operation or foreign repository despite owner comment',async()=>{
 const f=fixture('WriterB');f.state.request.controlRepository='foreign/repo';f.state.issue.body=JSON.stringify(f.state.request);
 assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
 f.state.request.controlRepository=repository;f.state.request.operation='controller-update';f.state.issue.body=JSON.stringify(f.state.request);
 assert.equal(await f.read({snapshot,now,maxAgeMs:60000}),null);
});
