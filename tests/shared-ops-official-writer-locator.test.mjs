import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOfficialWriterExecutionLocator} from '../tools/shared-ops-official-result-locator.mjs';
import {createOfficialWriterExecutionReader} from '../tools/shared-ops-integrated-collector.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',pin='a'.repeat(40),execution='b'.repeat(40),
 source='c'.repeat(40),effect='d'.repeat(64),manifest='e'.repeat(64),now='2026-12-20T16:00:30.000Z',
 observedAt='2026-12-20T16:00:00.000Z',issueCreated='2026-12-20T15:58:00Z',
 receiptCreated='2026-12-20T16:00:04Z',issueUpdated='2026-12-20T16:00:05Z';
const digest=(kind,bytes)=>createHash(kind).update(bytes).digest('hex');
const blob=bytes=>digest('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]));
function fixture(component='WriterB'){
 const a=component==='WriterA',requestId=a?'pc-writer-a-20261220-01':'22345678-1234-4123-8123-123456789abc',
  path=a?'results/500-1-seat-2.json':'results/maintenance-'+requestId+'.json',number=a?100:200;
 const request=a?{schema:'ZGMINI_PC_JOB_V1',requestId,operation:'writer-install-preimage-readonly',
  sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:source,preimageManifestSha256:manifest}:
  {schema:'ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1',requestId,operation:'pc-writer-source-install',controlRepository:repo,effectSha256:effect};
 const proof={schema:'ZGMINI_WRITER_EXECUTION_IDENTITY_V1',requestId,effectSha256:effect,lane:'WriterB',
  executionRepository:repo,executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER',executionVerified:true,
  executionSha:execution,observedAt,installedManifestSha256:manifest};
 const identity={...proof,evidenceSha256:digest('sha256',Buffer.from(JSON.stringify(proof)))};
 const result=a?{schema:'ZGMINI_PC_RESULT_V1',status:'PASS',requestId,
  jobId:'run-500-1-seat-2',operation:request.operation,sourceRepository:request.sourceRepository,
  sourceBranch:request.sourceBranch,requestedSourceSha:request.sourceSha,actualExecutionSha:execution,
  controlSourceSha:execution,operationalWrites:0,result:{runtimeSourceVerified:true,observedAt}}:
  {schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status:'SUCCEEDED',writerStatus:'WRITER_NATIVE_CORE_REGISTERED',
   writerEffectSha256:effect,writerManifestSha256:manifest,writerSourceSha:source,
   automaticRetryAllowed:false,writerExecutionIdentity:identity};
 const issue={id:1,number,title:a?'pc-job':'pc-writer-source-install',
  state:'closed',user:{id:327938088,login:'ansqhd5774-Choi'},
  labels:a?[{name:'pc-job'}]:[{name:'pc-writer-b-install'},{name:'pc-independent'}],created_at:issueCreated,updated_at:issueUpdated,
  body:JSON.stringify(request)};
 const body=a?['<!-- zgmini-pc-result:500:1:2 -->','**PASS — WRITER_APPROVED_PREIMAGE_READONLY**',
   'https://github.com/'+repo+'/blob/main/'+path,
   'https://github.com/'+repo+'/blob/main/'+path.replace(/\.json$/,'.txt')].join('\n'):
   ['<!-- zgmini-pc-maintenance-result:'+requestId+' -->',
    'REQUEST_ID: '+requestId,'STATUS: SUCCEEDED','REPORT_UPLOAD: VERIFIED',
    'WRITER_EFFECT_SHA256: '+effect,'WRITER_MANIFEST_SHA256: '+manifest,
    'WRITER_SOURCE_SHA: '+source,'WRITER_EXECUTION_IDENTITY: '+JSON.stringify(identity),
    'RESULT_JSON: '+path].join('\n');
 const comment={id:a?10:20,user:{id:a?41898282:327938088,login:a?'github-actions[bot]':'ansqhd5774-Choi'},
  created_at:receiptCreated,updated_at:receiptCreated,
  issue_url:'https://api.github.com/repos/'+repo+'/issues/'+number,body};
 const state={issue,comment,result,extra:[],commentsExtra:[],badBlob:false,badRevision:false,
   pages:'complete',failGet:false,failFile:false};
 const reader={
  async get(r,p,params={}){
   assert.equal(r,repo);
   if(state.failGet)throw Error('GITHUB_HTTP_500');
   if(p==='issues'){
    if(state.pages==='ambiguous')return {data:Array.from({length:100},(_,i)=>({...issue,id:i+1,number:i+1})),link:null};
    if(state.pages==='truncated')return {data:[issue],link:'rel="next"'};
    return {data:[state.issue,...state.extra],link:null};
   }
   if(p==='issues/'+number+'/comments')return {data:[state.comment,...state.commentsExtra],link:null};
   if(p==='issues/'+number)return {data:state.issue};
   if(p==='issues/comments/'+state.comment.id)return {data:state.comment};
   return {data:[],link:null};
  },
  async snapshotFile(snapshot,r,p){
   if(state.failFile)throw Error('BLOB_UNAVAILABLE');
   assert.deepEqual(snapshot,{[repo]:pin});assert.equal(r,repo);assert.equal(p,path);
   const bytes=Buffer.from(JSON.stringify(state.result));
   return {revision:state.badRevision?'0'.repeat(40):pin,blobSha:state.badBlob?'0'.repeat(40):blob(bytes),bytes};
  }
 };
 const locate=createOfficialWriterExecutionLocator({reader,component});
 const read=createOfficialWriterExecutionReader({reader,locate,component});
 return {state,reader,locate,read,requestId,path,number};
}
const options={repository:repo,snapshot:{[repo]:pin},now,maxAgeMs:60000};
for(const component of ['WriterA','WriterB']){
 test(component+' latest verified original locator and Reader end-to-end',async()=>{
  const f=fixture(component),reference=await f.locate(options);
  assert.equal(reference.component,component);
  assert.equal(reference.latestVerified,true);
  assert.equal(reference.revision,pin);
  assert.equal(reference.observedAt,observedAt);
  assert.equal(reference.path,f.path);
  assert.match(reference.evidenceSha256,/^[a-f0-9]{64}$/);
  const read=await f.read({snapshot:options.snapshot,now,maxAgeMs:60000});
  assert.equal(read.executionSha,execution);
  assert.equal(read.scope,'LANE_EXECUTION');
 });
 test(component+' rejects expired and future evidence',async()=>{
  const f=fixture(component);
  assert.equal(await f.locate({...options,now:'2026-12-20T16:05:00.000Z'}),null);
  assert.equal(await f.locate({...options,now:'2026-12-20T15:59:00.000Z'}),null);
 });
 test(component+' rejects owner/author forgery and mutated Git blob',async()=>{
  for(const key of ['owner','author','blob','revision']){
   const f=fixture(component);
   if(key==='owner')f.state.issue.user.id=1;
   if(key==='author')f.state.comment.user.id=1;
   if(key==='blob')f.state.badBlob=true;
   if(key==='revision')f.state.badRevision=true;
   assert.equal(await f.locate(options),null,key);
  }
 });
 test(component+' rejects duplicate receipts, incomplete pagination and unresolved newer issue',async()=>{
  for(const key of ['duplicate','ambiguous','truncated','unresolved']){
   const f=fixture(component);
   if(key==='duplicate')f.state.commentsExtra.push({...f.state.comment,id:11});
   if(key==='ambiguous'||key==='truncated')f.state.pages=key;
   if(key==='unresolved')f.state.extra.push({...f.state.issue,id:9,number:999,body:'NOT_JSON',updated_at:now});
   assert.equal(await f.locate(options),null,key);
  }
 });
 test(component+' denies missing official receipt and unavailable GitHub read',async()=>{
  for(const key of ['missing','read','file']){
   const f=fixture(component);
   if(key==='missing')f.state.comment.body='UNTRUSTED';
   if(key==='read')f.state.failGet=true;
   if(key==='file')f.state.failFile=true;
   assert.equal(await f.locate(options),null,key);
  }
 });
 test(component+' rejects mismatch of original request, observed time or execution evidence',async()=>{
  const f=fixture(component);
  f.state.issue.body=JSON.stringify({...JSON.parse(f.state.issue.body),operation:'different'});
  assert.equal(await f.locate(options),null);
  const z=fixture(component);
  if(component==='WriterA')z.state.result.result.runtimeSourceVerified=false;
  else z.state.result.writerExecutionIdentity.evidenceSha256='0'.repeat(64);
  assert.equal(await z.locate(options),null);
 });
}
test('Writer B old successful Native registration without execution identity stays UNKNOWN',async()=>{
 const f=fixture('WriterB');delete f.state.result.writerExecutionIdentity;
 assert.equal(await f.locate(options),null);
});
test('Writer A replayed CI result never authenticates execution',async()=>{
 const f=fixture('WriterA');f.state.result.reused=true;
 assert.equal(await f.locate(options),null);
});
test('fixed Writer Locator accepts only the supported component and trusted reader',()=>{
 assert.throws(()=>createOfficialWriterExecutionLocator({reader:{get(){},snapshotFile(){}},component:'Core'}),/WRITER_LOCATOR_POLICY/);
 assert.throws(()=>createOfficialWriterExecutionLocator({component:'WriterA'}),/WRITER_LOCATOR_POLICY/);
});


import {createRepositorySnapshotCollector} from '../tools/shared-ops-integrated-collector.mjs';
import {createCollectedSharedOpsPublisher} from '../tools/shared-ops-publisher.mjs';
test('scheduled #8074 official Writer A/B sources publish both fields without installation privileges',async()=>{
 const a=fixture('WriterA'),b=fixture('WriterB');
 let body='<!-- shared-ops-snapshot:start -->\n31. 공통 운영 원장 및 검증 증거 경로 — UNKNOWN\n<!-- shared-ops-snapshot:end -->';
 const rows=[a,b],reads=[],writes=[];
 const fetchImpl=async(url,options)=>{
  assert.equal(options.method,'GET');
  const u=new URL(url),p=u.pathname;
  reads.push(p);
  let data=null;
  if(p==='/repos/'+repo)data={id:1442936296,full_name:repo,private:false};
  if(p==='/repos/'+repo+'/git/ref/heads/main')data={ref:'refs/heads/main',object:{type:'commit',sha:pin}};
  if(p==='/repos/'+repo+'/issues'){
   const label=u.searchParams.get('labels');
   if(label==='pc-job')data=[a.state.issue];
   else if(label==='pc-writer-b-install')data=[b.state.issue];
   else data=[];
  }
  for(const row of rows){
   if(p==='/repos/'+repo+'/issues/'+row.number+'/comments')data=[row.state.comment];
   if(p==='/repos/'+repo+'/issues/'+row.number)data=row.state.issue;
   if(p==='/repos/'+repo+'/issues/comments/'+row.state.comment.id)data=row.state.comment;
   if(p==='/repos/'+repo+'/contents/'+row.path){
    assert.equal(u.searchParams.get('ref'),pin);
    const bytes=Buffer.from(JSON.stringify(row.state.result));
    data={type:'file',path:row.path,encoding:'base64',content:bytes.toString('base64'),
      size:bytes.length,sha:blob(bytes)};
   }
  }
  return {ok:data!==null,status:data===null?404:200,json:async()=>data,headers:{get:()=>null}};
 };
 const collector=createRepositorySnapshotCollector({token:'test-token',repositories:[
  {name:repo,private:false,id:1442936296,publishComparison:true}
 ],fetchImpl,writerAExecutionLocator:true,writerBExecutionLocator:true});
 const publisher=createCollectedSharedOpsPublisher({collector,maxAgeMs:60000,clock:()=>now,
  serialize:async(_key,fn)=>fn(),
  transport:{read:async()=>({repository:repo,issue:8074,state:'open',body}),
   updateBody:async x=>{writes.push(x);body=x.body;}}
 });
 assert.equal((await publisher.publish()).status,'PUBLISHED');
 assert.match(body,/6\. Writer A 인증 실행 소스 SHA — VALID/);
 assert.match(body,/7\. Writer B 인증 실행 소스 SHA — VALID/);
 assert.match(body,/5\. 최종 운영 Controller SHA — UNKNOWN/);
 assert.match(body,/8\. 최종 운영 Core SHA — UNKNOWN/);
 assert.equal(writes.length,1);
 assert.ok(reads.includes('/repos/'+repo+'/issues'));
 assert.equal((await publisher.publish()).status,'UNCHANGED');
 assert.equal(writes.length,1);
});


test('unrelated newer pc-job does not suppress genuine Writer A original',async()=>{
 const f=fixture('WriterA');
 f.state.extra.push({...f.state.issue,id:999,number:999,updated_at:now,
  body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',requestId:'pc-other-job-20261220-01',operation:'core-status'})});
 const r=await f.locate(options);
 assert.equal(r?.issueNumber,f.number);
});
test('Writer B missing independent admission label is not accepted',async()=>{
 const f=fixture('WriterB');
 f.state.issue.labels=f.state.issue.labels.filter(x=>x.name!=='pc-independent');
 assert.equal(await f.locate(options),null);
});
