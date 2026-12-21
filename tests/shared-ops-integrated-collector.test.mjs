import test from 'node:test';
import assert from 'node:assert/strict';
import {createIntegratedSnapshotCollector,createRepositorySnapshotCollector} from '../tools/shared-ops-integrated-collector.mjs';
const repo='owner/public',main='a'.repeat(40),now='2026-12-19T00:00:00.000Z',args={now,maxAgeMs:60000};
const obs=value=>({verified:true,observedAt:now,source:'test',value});
function fixture(overrides={}){
 const snapshot={[repo]:main};
 return createIntegratedSnapshotCollector({reader:{repositorySnapshot:async()=>({...snapshot,'owner/private':'b'.repeat(40)})},publicRepositories:[repo],installation:{collect:async()=>({observations:{5:obs({installedSha:main})},installations:[{component:'Controller',repository:repo,installed:main,authenticated:true,comparable:true}]})},comparison:{collect:async input=>{assert.deepEqual(input.snapshot,snapshot);return {main:snapshot,results:{Controller:{identity:'MATCH',lineage:'IDENTICAL',pendingCommits:0,changedFiles:[]}}};}},operating:{collect:async()=>({17:obs({scope:'protection',rows:[]}),28:obs('wrong scope')})},resources:{collect:async input=>{assert.deepEqual(input.snapshot,snapshot);return {26:obs({documents:[]})};}},installationEvidence:{collect:async()=>({15:obs('PASS')})},...overrides});
}
test('31 fields and shared pin',async()=>{const s=await fixture().collect(args);assert.equal(Object.keys(s.fields).length,31);assert.equal(s.fields[10].value.Controller,'MATCH');assert.equal(s.fields[12].value.Controller,0);assert.equal(s.fields[15].value,'PASS');assert.equal(s.fields[26].status,'VALID');assert.equal(s.fields[28].status,'UNKNOWN');assert.ok(!JSON.stringify(s).includes('owner/private'));});
test('comparison drift rejected',async()=>{const s=await fixture({comparison:{collect:async()=>({main:{[repo]:'b'.repeat(40)},results:{Controller:{identity:'MATCH'}}})}}).collect(args);assert.equal(s.fields[10].status,'UNKNOWN');});
test('isolated failure preserves prior as stale',async()=>{const previous=await fixture().collect(args);const s=await fixture({operating:{collect:async()=>{throw Error('private error');}}}).collect({...args,previous});assert.equal(s.fields[17].status,'STALE');assert.equal(s.fields[26].status,'VALID');assert.ok(!JSON.stringify(s).includes('private error'));});
test('repository failure does not stop independent collection',async()=>{const s=await fixture({reader:{repositorySnapshot:async()=>{throw Error('failure');}}}).collect(args);assert.equal(s.fields[4].status,'UNKNOWN');assert.equal(s.fields[5].status,'VALID');assert.equal(s.fields[26].status,'UNKNOWN');});
test('unchanged observation does not change hash',async()=>{const previous=await fixture().collect(args);const s=await fixture().collect({...args,previous});assert.equal(s.changed,false);assert.equal(s.hash,previous.hash);});
test('missing evidence remains unknown',async()=>{const s=await fixture({installationEvidence:undefined}).collect(args);assert.equal(s.fields[15].status,'UNKNOWN');assert.equal(s.fields[16].status,'UNKNOWN');});


test('repository-only entry uses existing reader and leaves operating state unknown',async()=>{
 const calls=[];
 const fetchImpl=async(url,options)=>{calls.push(url);assert.equal(options.method,'GET');const p=new URL(url).pathname;const data=p.endsWith('/git/ref/heads/main')?{ref:'refs/heads/main',object:{type:'commit',sha:main}}:p==='/repos/'+repo?{id:1,full_name:repo,private:false}:null;return {ok:data!==null,status:data?200:404,json:async()=>data,headers:{get:()=>null}};};
 const s=await createRepositorySnapshotCollector({token:'fixture',repositories:[{name:repo,private:false,id:1},{name:'owner/private',private:true}],fetchImpl}).collect(args);
 assert.equal(s.fields[4].value[repo],main);assert.equal(s.fields[5].status,'UNKNOWN');assert.equal(s.fields[15].status,'UNKNOWN');assert.deepEqual(calls,['https://api.github.com/repos/'+repo,'https://api.github.com/repos/'+repo+'/git/ref/heads/main']);
});

const linkedInstall={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',status:'SUCCEEDED',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',lastPass:'PASS',firstFail:'NONE',actualControllerSha:main,targetControllerSha:main,requestId:'pc-update-15e49df7-4a1b-4510-9c37-b4e454c5ae32'};
const linkedReceipt={schema:'ZGMINI_PC_RESULT_V1',requestId:linkedInstall.requestId+'-postcheck',operation:'core-status',status:'PASS',code:'CORE_READONLY_DIAGNOSIS',actualExecutionSha:main,controlSourceSha:main,startedAt:now,finishedAt:now,exitCode:0,operationalWrites:0,providerCalls:0,d1Writes:0,protectedStateUnchanged:true,protectedBeforeSha256:'c'.repeat(64),protectedAfterSha256:'c'.repeat(64),returnContract:{status:'COMPLETE',missingFields:[]}};
const linked={latestVerified:true,authenticated:true,publicationAllowed:true,evidenceSha256:'b'.repeat(64),installation:linkedInstall,record:linkedReceipt};
const withPostcheck=postcheck=>fixture({installationEvidence:{collect:async()=>({15:obs('PASS'),postcheck})}});
test('integrated collector projects verified latest linked postcheck',async()=>{const s=await withPostcheck(linked).collect(args);assert.equal(s.fields[16].status,'VALID');assert.equal(s.fields[16].value.installedSha,main);assert.equal(s.fields[15].value,'PASS');});
test('unverified latest or reused postcheck remains unknown',async()=>{for(const postcheck of [{...linked,latestVerified:false},{...linked,record:{...linkedReceipt,reused:true}},{...linked,authenticated:false}]){const s=await withPostcheck(postcheck).collect(args);assert.equal(s.fields[16].status,'UNKNOWN');assert.equal(s.fields[15].status,'VALID');}});
test('missing latest evidence preserves previous postcheck as stale',async()=>{const previous=await withPostcheck(linked).collect(args);const s=await withPostcheck(undefined).collect({...args,previous});assert.equal(s.fields[16].status,'STALE');assert.deepEqual(s.fields[16].value,previous.fields[16].value);});
test('direct field 16 cannot bypass official projection',async()=>{const s=await fixture({installationEvidence:{collect:async()=>({16:obs('PASS')})}}).collect(args);assert.equal(s.fields[16].status,'UNKNOWN');});

import {createHash} from 'node:crypto';
import {createOfficialInstallationEvidenceReader} from '../tools/shared-ops-integrated-collector.mjs';
function evidenceFixture(patch={},badBlob=false){
 const snapshot={[repo]:main},calls=[];
 const reader={repositorySnapshot:async()=>snapshot,get:async(repository,path)=>{assert.equal(repository,repo);calls.push(path);return {data:[]};},snapshotFile:async(pin,repository,path)=>{
 assert.equal(repository,repo);
 assert.deepEqual(pin,snapshot);calls.push(path);
 const bytes=Buffer.from(JSON.stringify(path.includes('maintenance-')?linkedInstall:linkedReceipt));
 return {revision:main,bytes,blobSha:badBlob?'b'.repeat(40):createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])).digest('hex')};
 }};
 const locate=async({get})=>{await get('issues');return {revision:main,requestId:linkedInstall.requestId,observedAt:now,latestVerified:true,authenticated:true,publicationAllowed:true,postcheckLatestVerified:true,postcheckPath:'results/123-1-seat-1.json',...patch};};
 return {calls,provider:createOfficialInstallationEvidenceReader({reader,repository:repo,locate})};
}
test('official artifact adapter reads pinned blobs and integrates both results',async()=>{
 const {provider,calls}=evidenceFixture();
 const s=await fixture({installationEvidence:provider}).collect(args);
 assert.equal(s.fields[15].status,'VALID');assert.equal(s.fields[16].status,'VALID');
 assert.deepEqual(calls,['issues','results/maintenance-'+linkedInstall.requestId+'.json','results/123-1-seat-1.json']);
});
test('official artifact adapter rejects unverified locator or wrong pin',async()=>{
 for(const patch of [{latestVerified:false},{authenticated:false},{publicationAllowed:false},{revision:'b'.repeat(40)}]){
 const {provider,calls}=evidenceFixture(patch);assert.deepEqual(await provider.collect(args),{});assert.deepEqual(calls,['issues']);
 }
});
test('official artifact adapter rejects corrupt blob',async()=>{assert.deepEqual(await evidenceFixture({},true).provider.collect(args),{});});
test('official artifact adapter keeps installation when postcheck not verified',async()=>{const result=await evidenceFixture({postcheckLatestVerified:false}).provider.collect(args);assert.ok(result[15]);assert.equal(result.postcheck,undefined);});

test('absent optional collectors fail closed without losing repository pin',async()=>{
 const s=await fixture({installation:undefined,comparison:undefined,operating:undefined,resources:undefined,installationEvidence:undefined}).collect(args);
 assert.equal(s.fields[4].value[repo],main);
 for(const id of [5,10,15,16,17,26])assert.equal(s.fields[id].status,'UNKNOWN');
});


test('repository factory wires comparison without promoting noncomparable Controller evidence',async()=>{
 const repository='ansqhd5774-Choi/zgmini-pc-control',calls=[];
 const fetchImpl=async(url,options)=>{
  calls.push(url);assert.equal(options.method,'GET');
  const p=new URL(url).pathname;
  const data=p.endsWith('/git/ref/heads/main')?{ref:'refs/heads/main',object:{type:'commit',sha:main}}:p==='/repos/'+repository?{id:1442936296,full_name:repository,private:false}:null;
  return {ok:data!==null,status:data?200:404,json:async()=>data,headers:{get:()=>null}};
 };
 const controllerInventoryReader=async()=>({repository,authenticated:true,publicationAllowed:true,evidenceSha256:'c'.repeat(64),record:{
  schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',status:'PASS',code:'PROCESS_INVENTORY_COLLECTED',role:'operating',operationalWrites:0,providerCalls:0,d1Writes:0,
  maintenance:{status:'PASS',code:'MAINTENANCE_SOURCE_READONLY',localRuntimeObservation:'OBSERVED',integrityState:'VERIFIED',runtimeSignals:{controllerFilesVerified:true},actualControllerSha:'b'.repeat(40),observedAtUtc:now,installLockReadbackVerified:true,installLockHeld:false,installLockRecoveryRequired:false}
 }});
 const s=await createRepositorySnapshotCollector({token:'fixture',repositories:[{name:repository,private:false,id:1442936296,publishComparison:true}],fetchImpl,controllerInventoryReader}).collect(args);
 assert.equal(s.fields[5].status,'VALID');
 assert.equal(s.fields[14].value.Controller.installed,'b'.repeat(40));
 assert.equal(s.fields[14].value.Controller.comparable,false);
 for(const id of [10,11,12,13])assert.equal(s.fields[id].status,'UNKNOWN');
 assert.ok(!calls.some(url=>url.includes('/compare/')));
});


test('repository factory consumes authenticated Core inventory and isolates rejected evidence',async()=>{
 const repository='ansqhd5774-Choi/zgmini',selected='b'.repeat(40),active='c'.repeat(40),digest='d'.repeat(64);
 const fetchImpl=async(url,options)=>{
  assert.equal(options.method,'GET');
  const p=new URL(url).pathname;
  const data=p.endsWith('/git/ref/heads/main')?{ref:'refs/heads/main',object:{type:'commit',sha:main}}:p==='/repos/'+repository?{id:1,full_name:repository,private:false}:null;
  return {ok:data!==null,status:data?200:404,json:async()=>data,headers:{get:()=>null}};
 };
 const evidence={repository,authenticated:true,publicationAllowed:true,evidenceSha256:digest,observedAt:now,record:{
  schema:'ZGMINI_PC_RESULT_V1',operation:'core-status',status:'PASS',result:{core:{nativeCore:{
   status:'PASS',code:'NATIVE_CORE_OBSERVED',mode:'NATIVE',operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,
   selected:{status:'VERIFIED',sourceSha:selected,manifestSha256:digest},
   active:{status:'VERIFIED',verified:true,taskOriginVerified:true,sourceSha:active,manifestSha256:digest}
  }}}
 }};
 const collect=coreInventoryReader=>createRepositorySnapshotCollector({token:'fixture',repositories:[{name:repository,private:false,id:1,publishComparison:true}],fetchImpl,coreInventoryReader}).collect(args);
 const s=await collect(async context=>{assert.equal(context.snapshot[repository],main);return evidence;});
 assert.equal(s.fields[8].status,'VALID');
 assert.equal(s.fields[8].value.installedSha,selected);
 assert.equal(s.fields[8].value.activeSha,active);
 assert.equal(s.fields[8].value.scope,'VERIFIED_SELECTED_RELEASE');
 for(const invalid of [{...evidence,authenticated:false},{...evidence,publicationAllowed:false},{...evidence,observedAt:'2026-12-18T00:00:00.000Z'}]){
  const rejected=await collect(async()=>invalid);
  assert.equal(rejected.fields[8].status,'UNKNOWN');assert.equal(rejected.fields[4].status,'VALID');
 }
 assert.equal((await collect(async()=>{throw Error('unavailable');})).fields[8].status,'UNKNOWN');
});

import {renderBoundedReport} from '../controller/report-upload-verified.mjs';
import {createCollectedSharedOpsPublisher} from '../tools/shared-ops-publisher.mjs';
test('public Core locator through repository factory and publisher',async()=>{
 const control='ansqhd5774-Choi/zgmini-pc-control',core='ansqhd5774-Choi/zgmini',owner={id:327938088},selected='b'.repeat(40);
 const requestId='pc-core-status-8004',jobId='run-908004-1-seat-1',base='results/908004-1-seat-1';
 const nativeCore={status:'PASS',mode:'NATIVE',code:'NATIVE_CORE_OBSERVED',operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,selected:{status:'VERIFIED',sourceSha:selected,manifestSha256:'c'.repeat(64)},active:{status:'IDLE',verified:false}};
 const record={schema:'ZGMINI_PC_RESULT_V1',executionRoute:'INDEPENDENT_WATCHDOG',jobId,requestId,operation:'core-status',seat:1,sourceRepository:core,sourceBranch:'main',requestedSourceSha:main,status:'PASS',actualExecutionSha:main,nativeCore,reportTransfer:{status:'NATIVE_SUMMARY',code:'FIXED_NATIVE_PROJECTION'}};
 const rendered=renderBoundedReport(record,32768);
 const issue={id:8004,number:8004,title:'pc-independent-job',user:owner,created_at:'2026-12-18T23:59:30Z',updated_at:now,body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',requestId,operation:'core-status',sourceRepository:core,sourceBranch:'main',sourceSha:main})};
 const comments=[{id:1,user:owner,created_at:now,updated_at:now,body:['<!-- zgmini-independent-job:8004 -->','Independent Controller A — PASS','','executionRoute=INDEPENDENT_WATCHDOG; issue=8004; code=RESULT_REDACTED; actualExecutionSha='+main].join('\n')},{id:2,user:owner,created_at:now,updated_at:now,body:['<!-- zgmini-independent-diagnostic-v1:8004 -->','Independent A fixed diagnostic (saved result; no replay)','',''+JSON.stringify({historical:{operation:'core-status',status:'PASS',finishedAt:now,jobId,seat:1,nativeCore}}),'','https://github.com/'+control+'/blob/main/'+base+'.json','https://github.com/'+control+'/blob/main/'+base+'.txt'].join('\n')}];
 for(const corrupt of [false,true]){
 const fetchImpl=async(url,options)=>{
  assert.equal(options.method,'GET');const u=new URL(url),p=u.pathname;let data=null;
  for(const [name,id] of [[control,1442936296],[core,1398455648]]){
   if(p==='/repos/'+name)data={id,full_name:name,private:false};
   if(p==='/repos/'+name+'/git/ref/heads/main')data={ref:'refs/heads/main',object:{type:'commit',sha:main}};
  }
  if(p==='/repos/'+control+'/issues')data=u.searchParams.get('labels')==='pc-independent'?[issue]:[];
  if(p==='/repos/'+control+'/issues/8004/comments')data=comments;
  for(const ext of ['json','txt'])if(p==='/repos/'+control+'/contents/'+base+'.'+ext){
   assert.equal(u.searchParams.get('ref'),main);const bytes=Buffer.from(rendered[ext]+(corrupt&&ext==='txt'?'changed':''));
   data={type:'file',path:base+'.'+ext,encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])).digest('hex')};
  }
  return {ok:data!==null,status:data===null?404:200,json:async()=>data,headers:{get:()=>null}};
 };
 const collector=createRepositorySnapshotCollector({token:'fixture',repositories:[{name:control,private:false,id:1442936296,publishComparison:true},{name:core,private:false,id:1398455648,publishComparison:true}],fetchImpl,coreInventoryLocator:true});
 let body='<!-- shared-ops-snapshot:start -->\n31. 공통 운영 원장 및 검증 증거 경로 — UNKNOWN\n<!-- shared-ops-snapshot:end -->';
 const publisher=createCollectedSharedOpsPublisher({collector,clock:()=>now,maxAgeMs:60000,serialize:async(k,fn)=>fn(),transport:{read:async()=>({repository:control,issue:8074,state:'open',body}),updateBody:async x=>{body=x.body;}}});
 assert.equal((await publisher.publish()).status,'PUBLISHED');
 assert.ok(body.includes('8. 최종 운영 Core SHA — '+(corrupt?'UNKNOWN':'VALID')));
 if(!corrupt){assert.ok(body.includes(selected));assert.ok(body.includes('14. 운영 구성요소별 버전 차이 — VALID'));}
 for(const [id,label] of [[10,'Main과 운영 설치 SHA 일치 여부'],[11,'Main과 운영 설치 SHA의 커밋 계보'],[12,'운영 미반영 커밋 수'],[13,'운영 미반영 변경 파일 목록']])assert.ok(body.includes(id+'. '+label+' — UNKNOWN'));
 }
});

 test('historical receipts remain valid only after latest official reauthentication',async()=>{
 const {provider}=evidenceFixture();
 const later={now:'2026-12-20T00:00:00.000Z',maxAgeMs:60000};
 const previous=await fixture({installationEvidence:provider}).collect(later);
 for(const id of [15,16]){assert.equal(previous.fields[id].status,'VALID');assert.equal(previous.fields[id].observedAt,now);}
 assert.equal(previous.fields[5].status,'STALE');
 const missing=await fixture({installationEvidence:undefined}).collect({...later,previous});
 for(const id of [15,16])assert.equal(missing.fields[id].status,'STALE');
 const unverified=await fixture().collect(later);assert.equal(unverified.fields[15].status,'STALE');
 });

test('execution lanes never enter installation comparisons',async()=>{const s=await fixture({installation:{collect:async()=>({observations:{6:obs({executionSha:main})},installations:['Controller','WriterA','WriterB','Core'].map(component=>({component,repository:repo,installed:main,authenticated:true,comparable:true}))})},comparison:{collect:async({installations})=>{assert.deepEqual(installations.map(x=>x.component),['Controller','Core']);return {main:{[repo]:main},results:{Controller:{identity:'MATCH',lineage:'IDENTICAL',pendingCommits:0,changedFiles:[]}}};}}}).collect(args);assert.equal(s.fields[6].status,'VALID');for(const id of [10,11,12,13,14])assert.deepEqual(Object.keys(s.fields[id].value),['Controller','Core']);});
