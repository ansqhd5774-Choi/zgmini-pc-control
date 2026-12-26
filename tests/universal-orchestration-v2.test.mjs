import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateUniversalJobV2,authenticateUniversalJobV2,continueUniversalJobV2} from '../orchestration/universal-job-v2.mjs';
import {runContinuousJob,formatOrchestrationGuidance} from '../tools/event-orchestration.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const C_REPO='ansqhd5774-Choi/zgmini-pc-control';
const S_REPO='ansqhd5774-Choi/zgmini';
const OWNER=327938088;

function sharedSnapshot(at,{activeInstallProcessCount=0,coreReleaseSha='c'.repeat(40),lastCompletedCheckoutSha='c'.repeat(40),publicationExit=0,marketStatus='VERIFIED'}={}){
 const items=Array.from({length:31},(_,i)=>({id:i+1,title:'item',status:'VALID',value:null}));
 items[1].value=at;
 items[7].value={coreReleaseSha,lastCompletedCheckoutSha,lastCompletedStatus:'COMPLETE',collectionStatus:'COMPLETE',publicationExit,marketStatus,marketValidationIssues:[],marketFailures:[],lastCompletedAt:at};
 items[19].value={activeInstallProcessCount};
 const digest=hash(JSON.stringify(items.filter(x=>x.id!==2)));
 return {number:8074,user:{id:OWNER},body:'<!-- shared-ops-snapshot:start -->\n<!-- shared-ops-meta:'+digest+':'+at+' -->\n'+items.map(x=>x.id+'. item — VALID — '+JSON.stringify(x.value)+' — 출처 "pc-local-publisher" — 관측 '+at).join('\n')+'\n<!-- shared-ops-snapshot:end -->'};
}

function nativeFixture(){
 const sourceSha='a'.repeat(40),execSha='d'.repeat(40),installedSha='e'.repeat(40),wf='f'.repeat(40);
 const manifestPath='approvals/writer-preimage/sample-2727.json',effectPath='approvals/writer-effects/sample-2727.json';
 const preimageFiles=[{path:'scripts/pc-writer/collect-local.mjs',change:'M'},{path:'scripts/pc-writer/commodities-v11-collector.mjs',change:'A'}];
 const scopeBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',status:'APPROVED_A_READONLY',scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',sourceRoot:'projects/zgmini-earnings-history-pc-release',files:preimageFiles,allowOtherPaths:false}));
 const effect={schema:'ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1',mode:'ACTIVATE',sourceRepository:S_REPO,candidateSourceSha:sourceSha,preimageIssueNumber:101,preimageRequestId:'27270000-2727-4e7c-9a51-202612260001',preimageManifestPath:manifestPath,preimageManifestSha256:hash(scopeBytes),preimageExecutionSha:execSha,files:preimageFiles.map(f=>({...f,afterSha256:'1'.repeat(64)}))};
 const effectBytes=Buffer.from(JSON.stringify(effect));
 const job={schema:'ZGMINI_EVENT_ORCHESTRATION_JOB_V2',kind:'native-core-b',issue:2727,approvalPr:200,source:{repository:S_REPO,sourceSha},preimage:{issue:101,requestId:effect.preimageRequestId,manifestPath,manifestSha256:hash(scopeBytes)},effect:{path:effectPath,sha256:hash(effectBytes)},install:{issue:102,requestId:'27270000-2727-4e7c-9a51-202612260002'},workflowBlobSha:wf,verification:{requireCoreRun:true,marketStatus:'VERIFIED'},cloudflare:{checkName:'Workers Builds:'},liveApi:{url:'https://zgmini.kr/api/market-score',expectedModelVersion:'CM-V2',expectedStatus:'READY'},closeOnSuccess:true};
 const at='2026-12-26T08:00:00.000Z';
 const state={
  closed:false,aActivated:0,bActivated:0,aReceipt:null,bReceipt:null,activeInstall:0,coreReleaseSha:'0'.repeat(40),lastCompletedSha:'0'.repeat(40),
  cfStatus:'completed',cfConclusion:'success',liveModel:'CM-V2',liveStatus:'READY',publications:[],lastPubBody:null,
  aIssue:{number:101,user:{id:OWNER},state:'open',title:'orchestration-preimage-2727',body:'{"schema":"ZGMINI_PC_JOB_V1"}',labels:[]},
  bIssue:{number:102,user:{id:OWNER},state:'open',title:'orchestration-native-b-2727',body:JSON.stringify({requestId:job.install.requestId,preimageIssueNumber:101,effectSha256:job.effect.sha256}),labels:[]},
  scopeBytes,effectBytes,
 };
 const ports={
  now:()=>Date.parse(at),
  get:async route=>{
   if(route==='issues/2727')return {state:state.closed?'closed':'open'};
   if(route==='pulls/200')return {merged:true,user:{id:OWNER},merged_by:{id:OWNER},base:{ref:'main',repo:{full_name:C_REPO}},merge_commit_sha:sourceSha};
   if(route==='issues/101')return state.aIssue;
   if(route==='issues/101/comments?per_page=100')return state.aReceipt?[{body:'```json\n'+JSON.stringify(state.aReceipt)+'\n```'}]:[];
   if(route==='issues/102')return state.bIssue;
   if(route==='issues/8074')return sharedSnapshot(at,{activeInstallProcessCount:state.activeInstall,coreReleaseSha:state.coreReleaseSha,lastCompletedCheckoutSha:state.lastCompletedSha});
   throw Error('UNEXPECTED_GET:'+route);
  },
  getSourceRepo:async route=>{
   if(route.endsWith('/check-runs'))return {check_runs:[{id:1,name:'Workers Builds: zgmini-migration-candidate-r5',status:state.cfStatus,conclusion:state.cfConclusion,html_url:'https://example.test/cf'}]};
   throw Error('UNEXPECTED_SRC_GET:'+route);
  },
  bytes:async p=>{
   if(p===manifestPath)return state.scopeBytes;
   if(p===effectPath)return state.effectBytes;
   if(p===`approvals/orchestration/${job.issue}.json`)return Buffer.from(JSON.stringify(job));
   if(p===`results/maintenance-${job.install.requestId}.json`){if(!state.bReceipt)throw Object.assign(Error('missing'),{status:404});return Buffer.from(JSON.stringify(state.bReceipt));}
   throw Error('UNEXPECTED_BYTES:'+p);
  },
  activatePreimage:async()=>{state.aActivated++;state.aIssue={...state.aIssue,title:'pc-job',labels:[{name:'pc-job'}]};},
  activateNativeB:async()=>{state.bActivated++;state.bIssue={...state.bIssue,title:'pc-writer-source-install',labels:['pc-maintenance','pc-writer-b-install','pc-independent'].map(name=>({name}))};},
  fetchJson:async()=>({modelVersion:state.liveModel,overall:{status:state.liveStatus},updatedAt:at}),
  publish:async r=>{const s=JSON.stringify(r);const changed=s!==state.lastPubBody;state.lastPubBody=s;state.publications.push(structuredClone(r));return {changed};},
  close:async()=>{state.closed=true;},
  trustedWorkflow:async()=>wf,
 };
 return {job,state,ports,execSha,installedSha};
}

test('universal v2 native-core-b drives preimage, lock wait, install, verify and close',async()=>{
 const f=nativeFixture();
 assert.equal(await authenticateUniversalJobV2(f.job,Buffer.from(JSON.stringify(f.job)),{...f.ports,workflowBlobSha:f.job.workflowBlobSha}),true);

 // 1. Activates staged Preimage(A) once and waits
 let r=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(r.status,'RUNNING');assert.equal(r.code,'PREIMAGE_PENDING');assert.equal(f.state.aActivated,1);

 // 2. Preimage PASS + busy install lock -> WAITING_INSTALL_LOCK without activating B
 f.state.aReceipt={schema:'ZGMINI_PC_RESULT_V1',requestId:f.job.preimage.requestId,operation:'writer-install-preimage-readonly',status:'PASS',code:'WRITER_APPROVED_PREIMAGE_READONLY',protectedStateUnchanged:true,operationalWrites:0,actualExecutionSha:f.execSha};
 f.state.activeInstall=1;
 r=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(r.status,'RUNNING');assert.equal(r.code,'WAITING_INSTALL_LOCK');assert.equal(f.state.bActivated,0);

 // 3. Lock clears -> activates B once and waits
 f.state.activeInstall=0;
 r=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(r.status,'RUNNING');assert.equal(r.code,'NATIVE_B_PENDING');assert.equal(f.state.bActivated,1);

 // 4. B blocked transiently by controller-install lease -> stays RUNNING WAITING_INSTALL_LOCK
 f.state.bReceipt={requestId:f.job.install.requestId,status:'BLOCKED',code:'WRITER_NATIVE_CONTROLLER_INSTALL_ACTIVE'};
 r=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(r.status,'RUNNING');assert.equal(r.code,'WAITING_INSTALL_LOCK');

 // 5. B succeeds, Core installed, waiting for first Core run
 f.state.bReceipt={requestId:f.job.install.requestId,status:'SUCCEEDED',code:'WRITER_NATIVE_CORE_REGISTERED',writerSourceSha:f.installedSha,writerManifestSha256:'2'.repeat(64)};
 f.state.coreReleaseSha=f.installedSha;
 r=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(r.status,'RUNNING');assert.equal(r.code,'CORE_FIRST_RUN_PENDING');

 // 6. Core run completes + Cloudflare + live API PASS -> SUCCESS and closed
 f.state.lastCompletedSha=f.installedSha;
 r=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(r.status,'SUCCESS');assert.equal(r.code,'APPROVED_JOB_COMPLETED');assert.equal(f.state.closed,true);
});

test('universal v2 native-core-b blocks mismatched Effect/Preimage scope before activating B',async()=>{
 const f=nativeFixture();
 f.state.aReceipt={schema:'ZGMINI_PC_RESULT_V1',requestId:f.job.preimage.requestId,operation:'writer-install-preimage-readonly',status:'PASS',code:'WRITER_APPROVED_PREIMAGE_READONLY',protectedStateUnchanged:true,operationalWrites:0,actualExecutionSha:f.execSha};
 const badScope=Buffer.from(JSON.stringify({schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',status:'APPROVED_A_READONLY',scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',sourceRoot:'projects/zgmini-earnings-history-pc-release',files:[{path:'scripts/pc-writer/collect-local.mjs',change:'M'}],allowOtherPaths:false}));
 f.state.scopeBytes=badScope;
 f.job.preimage.manifestSha256=hash(badScope);
 const eff=JSON.parse(f.state.effectBytes.toString('utf8'));
 eff.preimageManifestSha256=hash(badScope);
 f.state.effectBytes=Buffer.from(JSON.stringify(eff));
 f.job.effect.sha256=hash(f.state.effectBytes);
 const r=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(r.status,'BLOCKED');assert.equal(r.code,'EFFECT_PREIMAGE_SCOPE_MISMATCH');assert.equal(f.state.bActivated,0);assert.equal(f.state.closed,false);
});

test('universal v2 repeated terminal FAILED receipt is suppressed on subsequent events',async()=>{
 const f=nativeFixture();
 f.state.aReceipt={schema:'ZGMINI_PC_RESULT_V1',requestId:f.job.preimage.requestId,operation:'writer-install-preimage-readonly',status:'FAILED',code:'PREIMAGE_BOOM'};
 const first=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(first.status,'FAILED');assert.equal(Boolean(first.repeatedTerminalSuppressed),false);
 const second=await continueUniversalJobV2(f.job,f.ports);
 assert.equal(second.status,'FAILED');assert.equal(second.repeatedTerminalSuppressed,true);
});

test('universal v2 web-cloudflare waits for Cloudflare check and live API then closes',async()=>{
 const headSha='a'.repeat(40),mergeSha='b'.repeat(40),wf='f'.repeat(40);
 const job={schema:'ZGMINI_EVENT_ORCHESTRATION_JOB_V2',kind:'web-cloudflare',issue:2800,approvalPr:201,source:{repository:S_REPO,pr:50,headSha,sourceSha:headSha,workflowId:99},workflowBlobSha:wf,cloudflare:{checkName:'Workers Builds:'},liveApi:{url:'https://zgmini.kr/api/market-score',expectedModelVersion:'CM-V2',expectedStatus:'READY'},closeOnSuccess:true};
 validateUniversalJobV2(job);
 let closed=false,cfStatus='in_progress',liveModel='CM-R1',lastBody=null;
 const ports={
  get:async r=>r==='issues/2800'?{state:closed?'closed':'open'}:Promise.reject(Error(r)),
  getSourceRepo:async r=>{
   if(r==='pulls/50')return {user:{id:OWNER},head:{sha:headSha},base:{ref:'main',repo:{full_name:S_REPO}},merged:true,merge_commit_sha:mergeSha};
   if(r===`commits/${mergeSha}/check-runs`)return {check_runs:[{id:1,name:'Workers Builds: zgmini-migration-candidate-r5',status:cfStatus,conclusion:cfStatus==='completed'?'success':null}]};
   throw Error(r);
  },
  fetchJson:async()=>({modelVersion:liveModel,overall:{status:'READY'}}),
  publish:async r=>{const s=JSON.stringify(r);const changed=s!==lastBody;lastBody=s;return {changed};},
  close:async()=>{closed=true;},
 };
 assert.equal((await continueUniversalJobV2(job,ports)).code,'CLOUDFLARE_DEPLOY_PENDING');
 cfStatus='completed';
 assert.equal((await continueUniversalJobV2(job,ports)).code,'LIVE_API_UPDATE_PENDING');
 liveModel='CM-V2';
 const done=await continueUniversalJobV2(job,ports);
 assert.equal(done.status,'SUCCESS');assert.equal(closed,true);
});

test('runContinuousJob dispatches V2 schema cleanly',async()=>{
 const f=nativeFixture();
 const r=await runContinuousJob('2727',f.ports);
 assert.equal(r.status,'RUNNING');assert.equal(r.code,'PREIMAGE_PENDING');assert.equal(r.awaitingEvent,true);
});

test('formatOrchestrationGuidance emits clear Korean worker banners for every state',()=>{
 const running=formatOrchestrationGuidance({issue:8767,kind:'native-core-b',status:'RUNNING',stage:'INSTALL',code:'NATIVE_B_PENDING',progress:50,requestIssue:8768});
 assert.match(running,/공용 자동화 진행 중/);assert.match(running,/수동 개입 금지/);assert.match(running,/issues\/8768/);assert.match(running,/results\/maintenance-\*\.json/);
 const waiting=formatOrchestrationGuidance({issue:8767,kind:'native-core-b',status:'RUNNING',stage:'INSTALL',code:'WAITING_INSTALL_LOCK',progress:50,requestIssue:8768});
 assert.match(waiting,/설치 잠금 대기 중/);assert.match(waiting,/수동 개입 금지/);
 const failed=formatOrchestrationGuidance({issue:8767,kind:'native-core-b',status:'BLOCKED',stage:'EFFECT',firstFail:'EFFECT',code:'EFFECT_PREIMAGE_SCOPE_MISMATCH',progress:25});
 assert.match(failed,/작업자 개입 필요/);assert.match(failed,/EFFECT_PREIMAGE_SCOPE_MISMATCH/);
 const ok=formatOrchestrationGuidance({issue:8767,kind:'native-core-b',status:'SUCCESS',stage:'COMPLETE',code:'APPROVED_JOB_COMPLETED',progress:100,installedCoreSha:'e'.repeat(40)});
 assert.match(ok,/공용 자동화 완료/);assert.match(ok,/e{40}/);
});
