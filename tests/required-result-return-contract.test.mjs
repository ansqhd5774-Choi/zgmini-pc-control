import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projectTechnicalEvidence as projectControllerTechnicalEvidence} from '../controller/core-source-context.mjs';
import {publicPcReportProjection} from '../controller/common.mjs';
import {projectTechnicalEvidence,publicTechnicalCode,normalizeTechnicalEnvelope} from '../tools/independent-cas-projection.mjs';
import {renderCompleteReport,assembleReportParts} from '../controller/report-upload-verified.mjs';
import {independentPublicReceipt,projectIndependentMaintenanceDiagnostics,executeIndependentJob} from '../tools/independent-cas-watchdog-runtime.mjs';
const h='a'.repeat(64),sha='b'.repeat(40);
const report=()=>({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-12345-1-seat-2',requestId:'pc-native-after-fixture',operation:'writer-install-preimage-readonly',seat:2,status:'PASS',code:'WRITER_APPROVED_PREIMAGE_READONLY',actualExecutionSha:sha,result:{status:'PASS',scopedPreimage:{manifestPath:'approvals/writer-preimage/test.json',manifestSha256:h,files:[{path:'worker/a.mjs',state:'PRESENT',sha256:h,nativeAfter:{nativeSourceSha:sha,nativeManifestSha256:h,beforeSha256:h,candidateSha256:h,afterSha256:h}},{path:'worker/new.mjs',state:'ABSENT',sha256:null}]},config:{token:'DO_NOT_PUBLISH'},command:'DO_NOT_PUBLISH',message:'DO_NOT_PUBLISH'}});

test('approved scoped and Native AFTER evidence reaches public JSON without config or raw messages',()=>{
 const input=report(),before=structuredClone(input),out=publicPcReportProjection(input);
 assert.equal(out.code,input.code);assert.equal(out.result.scopedPreimage.files[0].nativeAfter.afterSha256,h);
 assert.equal(out.result.scopedPreimage.files[1].state,'ABSENT');assert.equal(out.result.scopedPreimage.files[1].sha256,null);
 assert.equal(out.returnContract.status,'COMPLETE');assert.equal(out.reportTransfer.status,'TECHNICAL_EVIDENCE');
 assert.doesNotMatch(JSON.stringify(out),/DO_NOT_PUBLISH|token|command|message/);assert.deepEqual(input,before);
});
test('missing required PRESENT or AFTER hash is delivery incomplete while execution remains PASS',()=>{
 const input=report();delete input.result.scopedPreimage.files[0].nativeAfter.afterSha256;
 input.result.scopedPreimage.files[0].sha256=null;
 const out=publicPcReportProjection(input);assert.equal(out.status,'PASS');assert.equal(out.returnContract.status,'INCOMPLETE');
 assert.ok(out.returnContract.missingFields.some(x=>x.endsWith('/afterSha256')));
 assert.ok(out.returnContract.missingFields.some(x=>x.endsWith('/sha256')));
 const normalized=normalizeTechnicalEnvelope({value:{status:'PASS'},returnContract:out.returnContract});
 assert.equal(normalized.returnContract.status,'INCOMPLETE');
 assert.ok(normalized.returnContract.missingFields.some(x=>x.endsWith('/afterSha256')));
});
test('large result round trips every file, verifies chunks and rejects missing, reordered and tampered parts',()=>{
 const input=report();input.result.files=Array.from({length:600},(_,i)=>({path:'worker/file-'+i+'.mjs',sha256:h,state:'PRESENT'}));
 const projected=publicPcReportProjection(input),rendered=renderCompleteReport(projected,4096),envelope=JSON.parse(rendered.json);
 assert.ok(rendered.parts.length>1);assert.equal(envelope.reportTransfer.status,'PAGED');
 assert.deepEqual(assembleReportParts(envelope,rendered.parts),projected);
 assert.throws(()=>assembleReportParts(envelope,rendered.parts.slice(1)),/REPORT_PARTS_INCOMPLETE/);
 assert.throws(()=>assembleReportParts(envelope,[...rendered.parts].reverse()),/REPORT_PART_INVALID/);
 const bad=JSON.parse(rendered.parts[0]);bad.data=Buffer.from('changed').toString('base64');
 assert.throws(()=>assembleReportParts(envelope,[JSON.stringify(bad),...rendered.parts.slice(1)]),/REPORT_PART_HASH/);
});
test('independent A normalizes an already projected inventory envelope without double projection',async()=>{
 const hash='a'.repeat(64);
 const envelope={
  value:{
   status:'PASS',code:'SERVICE_TASK_INVENTORY_COLLECTED',
   snapshot:{
    observedAtUtc:'2026-12-16T04:25:00.000Z',
    services:[{name:'actions.runner.owner-repo.runner',state:'Running',startMode:'Auto'}],
    tasks:[{name:'ZGMINI-PC-Local-Core',state:'Running'}],
    taskFingerprints:[{name:'ZGMINI-PC-GetMarketHistory-ETF',state:'Disabled',enabled:false,
     xmlSha256:hash,actionSha256:hash,principalSha256:hash,actionCount:1,triggerCount:1,
     runningInstances:0,sourceProcesses:0,lastRunTimeUtc:null,lastTaskResult:0}],
    processCounts:[{name:'Runner.Listener.exe',count:1},{name:'node.exe',count:2}],
    processes:[{name:'Runner.Listener.exe',pid:101,ppid:1,session:0,workingSetMiB:12,privateCommitMiB:16}],
    totalProcessCount:30,selectedProcessCount:3,processListTruncated:true
   },
   operationalWrites:0,providerCalls:0,d1Writes:0
  },
  returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',status:'COMPLETE',
   missingFields:[],protectedFieldCount:0,executionStatusUnchanged:true}
 };
 const a=await executeIndependentJob({title:'pc-independent-job',body:'{}'},{
  executeA:async()=>({report:{schema:'ZGMINI_PC_RESULT_V1',status:'PASS',
   code:'SERVICE_TASK_INVENTORY_COLLECTED',actualExecutionSha:sha,result:envelope}})
 });
 const value=a.operationEvidence.value;
 assert.equal(a.operationEvidence.returnContract.status,'COMPLETE');
 assert.equal(value.snapshot.services[0].name,'actions.runner.owner-repo.runner');
 assert.equal(value.snapshot.services[0].state,'Running');
 assert.equal(value.snapshot.tasks[0].state,'Running');
 assert.equal(value.snapshot.taskFingerprints[0].name,'ZGMINI-PC-GetMarketHistory-ETF');
 assert.equal(value.snapshot.taskFingerprints[0].state,'Disabled');
 assert.deepEqual(value.snapshot.processCounts,[{name:'Runner.Listener.exe',count:1},{name:'node.exe',count:2}]);
 assert.equal(value.snapshot.processes[0].name,'Runner.Listener.exe');
 assert.equal(value.snapshot.processes[0].pid,101);
 const body=independentPublicReceipt({issueNumber:7687,grade:'A',status:a.status,code:a.code,
  actualExecutionSha:a.actualExecutionSha,operationEvidence:a.operationEvidence});
 assert.match(body,/Runner\.Listener\.exe/);
 assert.match(body,/actions\.runner\.owner-repo\.runner/);
 assert.doesNotMatch(body,/commandLine|sourceRootAbsolute|DO_NOT_PUBLISH/);
});
test('process inventory exposes only fixed process names and marks unknown names incomplete',()=>{
 const sample={status:'PASS',snapshot:{
  processCounts:[{name:'Runner.Listener.exe',count:1},{name:'secret.exe',count:1}],
  processes:[{name:'Runner.Listener.exe',pid:2,ppid:1,session:0,workingSetMiB:1,privateCommitMiB:2}]
 }};
 const out=projectTechnicalEvidence(sample);
 assert.equal(out.value.snapshot.processCounts[0].name,'Runner.Listener.exe');
 assert.equal(out.value.snapshot.processCounts[1].name,undefined);
 assert.equal(out.returnContract.status,'INCOMPLETE');
 assert.ok(out.returnContract.missingFields.includes('/snapshot/processCounts/1/name'));
});
test('provider activity projection preserves only bounded public host and HTTP status evidence through double normalization',()=>{
 const sample={status:'PASS',code:'PROVIDER_ACTIVITY_OBSERVED',
  scope:'FIXED_LOCAL_JSONL_ONLY',
  hosts:[{host:'api.bls.gov',requestCount:8,lastRunRequests:2,
   lastAttemptAt:'2026-12-16T06:51:28.586Z',
   lastRunStatuses:{'404':1,'200':1},
   lastRunResponses:{ok2xx:1,client4xx:1,server5xx:0,networkError:0,quotaGuard:0,other:0},
   statusCounts:{ok2xx:5,client4xx:3,server5xx:0,networkError:0,quotaGuard:0,other:0},
   monitoringState:'failed',lastOutcome:'mixed',reason:'LAST_HTTP_ERROR'}],
  http:{normal:12,failed:2,unknown:1,total:15},
  allActiveEndpointsVerified:false,providerCalls:0,operationalWrites:0,d1Writes:0,
  commandLine:'DO_NOT_PUBLISH',requestUrl:'https://api.bls.gov/private/path?secret=yes'};
 const first=projectTechnicalEvidence(sample);
 assert.equal(first.returnContract.status,'COMPLETE');
 assert.equal(first.value.hosts[0].host,'api.bls.gov');
 assert.deepEqual(first.value.hosts[0].lastRunStatuses,{'404':1,'200':1});
 assert.equal(first.value.hosts[0].monitoringState,'failed');
 assert.equal(first.value.hosts[0].lastOutcome,'mixed');
 assert.deepEqual(first.value.hosts[0].statusCounts,sample.hosts[0].statusCounts);
 assert.deepEqual(first.value.hosts[0].lastRunResponses,sample.hosts[0].lastRunResponses);
 assert.deepEqual(first.value.http,sample.http);
 const normalized=normalizeTechnicalEnvelope({value:first.value,returnContract:first.returnContract});
 assert.equal(normalized.returnContract.status,'COMPLETE');
 assert.equal(normalized.value.hosts[0].host,'api.bls.gov');
 assert.deepEqual(normalized.value.hosts[0].lastRunStatuses,{'404':1,'200':1});
 assert.deepEqual(normalized.value.http,sample.http);
 assert.doesNotMatch(JSON.stringify(normalized),/DO_NOT_PUBLISH|requestUrl|private|secret=yes|commandLine/);
});
test('provider projection rejects non-public hostnames and unregistered status/count keys',()=>{
 const out=projectTechnicalEvidence({hosts:[{host:'runner.internal',
  lastRunStatuses:{'404x':1},statusCounts:{unexpected:2}}]});
 assert.equal(out.value.hosts[0].host,undefined);
 assert.equal(out.returnContract.status,'INCOMPLETE');
 assert.ok(out.returnContract.missingFields.includes('/hosts/0/host'));
 assert.ok(out.returnContract.missingFields.includes('/hosts/0/lastRunStatuses/404x'));
 assert.ok(out.returnContract.missingFields.includes('/hosts/0/statusCounts/unexpected'));
});
test('general A retains structured result and B keeps hashes, waits, timing and original failure state',async()=>{
 const a=await executeIndependentJob({title:'pc-independent-job',body:'{}'},{executeA:async()=>({report:report()})});
 assert.equal(a.operationEvidence.value.scopedPreimage.files[0].sha256,h);
 const b=projectIndependentMaintenanceDiagnostics({writerManifestSha256:h,writerSourceSha:sha,writerFileCount:2,protectedStateUnchanged:null,writerTiming:{coordinatorMs:100,naturalIdleWaitMs:10,confirmedLockIntervalMs:null},idleObservation:{samples:2,activeSamples:2}});
 assert.equal(b.writerManifestSha256,h);assert.equal(b.writerTiming.naturalIdleWaitMs,10);assert.equal(b.idleObservation.samples,2);
 for(const status of ['FAILED','RECOVERY_REQUIRED'])assert.match(independentPublicReceipt({issueNumber:1,grade:'B',status,code:'NEW_REGISTERED_FAILURE'}),new RegExp('— '+status));
 assert.equal(publicTechnicalCode('NEW_REGISTERED_FAILURE'),'NEW_REGISTERED_FAILURE');assert.equal(publicTechnicalCode('SECRET_PRIVATE_VALUE'),null);
 assert.equal(projectTechnicalEvidence({path:'E:/private/config.json',secret:'DO_NOT_PUBLISH'}).value.path,undefined);
});
test('Controller and existing 19-module bundle embed byte-identical pure return contract',()=>{
 const src=fs.readFileSync(new URL('../tools/independent-cas-projection.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 const expected=src.slice(src.indexOf('// One technical-evidence contract'),src.indexOf('export function projectIndependentCas('));
 const controller=fs.readFileSync(new URL('../controller/core-source-context.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 assert.equal(controller.split('// BEGIN GENERATED TECHNICAL RETURN CONTRACT\n')[1].split('// END GENERATED TECHNICAL RETURN CONTRACT')[0],expected);
});
test('Controller and Writer receipt identifiers both retain direct result links',()=>{
 for(const prefix of ['', 'pc-', 'pc-update-']){
  const id=prefix+'3a05665f-7b09-40de-9af1-a53a901b9cfb';
  const body=independentPublicReceipt({issueNumber:6554,grade:'B',status:'SUCCEEDED',code:'CONTROLLER_UPDATED',maintenanceRequestId:id});
  assert.ok(body.includes('results/maintenance-'+id+'.json'));
 }
 assert.doesNotMatch(independentPublicReceipt({issueNumber:1,grade:'B',status:'BLOCKED',maintenanceRequestId:'../secret'}),/\.\.\/secret/);
});

test('existing algorithm-prefixed hashes survive without weakening required scoped SHA256',()=>{
 const formulaHash='sha256:'+ 'a'.repeat(64), legacyHash='sha1:'+'b'.repeat(40);
 const p=projectTechnicalEvidence({formulaHash,legacyHash});
 assert.equal(p.value.formulaHash,formulaHash);assert.equal(p.value.legacyHash,legacyHash);assert.equal(p.returnContract.status,'COMPLETE');
 assert.equal(projectTechnicalEvidence({formulaHash:'sha256:INVALID'}).returnContract.status,'INCOMPLETE');
});

test('duplicate delivery recovers bound original evidence without another operation',()=>{
 const prior=report(), reused={...prior,jobId:'run-12346-1-seat-3',seat:3,result:undefined,reused:true,reuseCode:'DUPLICATE_REUSED_NO_EXECUTION',prior};
 const out=publicPcReportProjection(reused);assert.equal(out.returnContract.status,'COMPLETE');assert.equal(out.result.scopedPreimage.files[0].sha256,h);assert.equal(out.reused,true);
 const twice={...reused,prior:reused};assert.equal(publicPcReportProjection(twice).result.scopedPreimage.files[0].sha256,h);
 for(const key of ['requestId','operation','actualExecutionSha']){const bad=structuredClone(reused);bad.prior[key]='different';assert.equal(publicPcReportProjection(bad).result,undefined);}
});


test('Controller PC Job projection retains bounded Writer stages and redacts arbitrary stage text',()=>{
 const input={...report(),result:{status:'PASS',failures:[
  {stage:'market',reason:'MARKET_REQUIRED_SCORE_MISSING'},
  {stage:'w05-saved-sidecar:qfr',reason:'QFR_D1_SOURCE_STALE'},
  {stage:'private response body with credentials',reason:'UNCLASSIFIED_FAILURE'},
 ]}};
 const out=publicPcReportProjection(input);
 assert.deepEqual(out.result.failures,[
  {stage:'market',reason:'MARKET_REQUIRED_SCORE_MISSING'},
  {stage:'w05-saved-sidecar:qfr',reason:'QFR_D1_SOURCE_STALE'},
  {reason:'UNCLASSIFIED_FAILURE'},
 ]);

 assert.equal(out.returnContract.status,'INCOMPLETE');
 assert.ok(out.returnContract.missingFields.includes('/failures/2/stage'));
 assert.equal(JSON.stringify(out).includes('private response body'),false);
});

test('V3 Archive reportedStatus is exposed only for fixed unauthenticated sidecar candidates',()=>{
 const allowed=['BLOCKED','LOCAL_STORED','LOCAL_STORED_REMOTE_FAILED','SKIPPED_ACTIVE_CYCLE'];
 const sample={archiveTrace:{sidecar:{candidates:allowed.map(reportedStatus=>({reportedStatus}))}}};
 const independent=projectTechnicalEvidence(sample);
 const controller=projectControllerTechnicalEvidence(sample);
 assert.deepEqual(controller,independent);
 assert.deepEqual(independent.value.archiveTrace.sidecar.candidates.map(x=>x.reportedStatus),allowed);
 assert.equal(independent.returnContract.status,'COMPLETE');
 const unsupported=projectTechnicalEvidence({archiveTrace:{sidecar:{candidates:[{reportedStatus:'SECRET_PRIVATE_STATUS'}]}}});
 assert.equal(unsupported.value.archiveTrace.sidecar.candidates[0].reportedStatus,undefined);
 assert.ok(unsupported.returnContract.missingFields.includes('/archiveTrace/sidecar/candidates/0/reportedStatus'));
 const outsideScope=projectTechnicalEvidence({other:{sidecar:{candidates:[{reportedStatus:'LOCAL_STORED'}]}}});
 assert.equal(outsideScope.value.other.sidecar.candidates[0].reportedStatus,undefined);
 assert.equal(outsideScope.returnContract.status,'COMPLETE');
 assert.deepEqual(outsideScope.returnContract.missingFields,[]);
 assert.equal(outsideScope.returnContract.protectedFieldCount,1);
 assert.deepEqual(projectControllerTechnicalEvidence({other:{sidecar:{candidates:[{reportedStatus:'LOCAL_STORED'}]}}}),outsideScope);
});

test('fear-greed archive currentPublic projection preserves only bounded status, score and storedAt fields',()=>{
 const sample={status:'PASS',local:{status:'READ',currentPublic:{
  status:'verified',score:24.8,observedAt:'2026-12-16T09:16:16.000Z',storedAt:1797412576000
 }}};
 const out=projectTechnicalEvidence(sample);
 assert.deepEqual(out.value.local.currentPublic,sample.local.currentPublic);
 assert.equal(out.returnContract.status,'COMPLETE');
 const bad=projectTechnicalEvidence({local:{currentPublic:{
  status:'private-status',score:100.1,observedAt:'2026-12-16T09:16:16.000Z',storedAt:'not-a-timestamp'
 }}});
 assert.deepEqual(bad.value.local.currentPublic,{observedAt:'2026-12-16T09:16:16.000Z'});
 assert.equal(bad.returnContract.status,'INCOMPLETE');
 assert.deepEqual(bad.returnContract.missingFields,[
  '/local/currentPublic/status','/local/currentPublic/score','/local/currentPublic/storedAt'
 ]);
});

test('isolated Cline result preserves exact stages and flags missing evidence',()=>{
 const sample={schema:'ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1',status:'PASS',code:'ISOLATED_APPLY_AND_TEST_PASS',requestId:'cline-test-123',sourceSha:sha,targetBranch:'fix/example',cleanupVerified:true,operationalWrites:0,providerCalls:0,d1Writes:0,testResult:{status:'PASS',executed:true,stdout:'DO_NOT_PUBLISH'},developmentStages:{proposal:'VERIFIED',apply:'VERIFIED_ISOLATED',test:'PASS',commitOrPr:'NOT_EXECUTED',deployment:'NOT_EXECUTED'}};
 const out=projectTechnicalEvidence(sample);
 assert.equal(out.returnContract.status,'COMPLETE');
 assert.equal(out.value.targetBranch,sample.targetBranch);
 assert.deepEqual(out.value.developmentStages,sample.developmentStages);
 assert.equal(out.value.testResult.executed,true);
 assert.doesNotMatch(JSON.stringify(out),/DO_NOT_PUBLISH/);
 const pc=publicPcReportProjection({...report(),operation:'cline-development-isolated-verify',result:sample});
 assert.deepEqual(pc.result.developmentStages,sample.developmentStages);
 const bad=structuredClone(sample);delete bad.developmentStages.apply;delete bad.testResult.executed;
 const p=projectTechnicalEvidence(bad);assert.equal(p.returnContract.status,'INCOMPLETE');
 assert.ok(p.returnContract.missingFields.includes('/developmentStages/apply'));
 assert.ok(p.returnContract.missingFields.includes('/testResult/executed'));
 const other=projectTechnicalEvidence({...sample,schema:'OTHER_RESULT'});
 assert.equal(other.value.targetBranch,undefined);assert.equal(other.value.developmentStages.apply,undefined);
});

test('projected isolated result satisfies existing recipe success contract',async()=>{
 const {verifiedIsolatedResult}=await import('../skills/recipe-cline-r1.mjs');
 const request={requestId:'cline-test-123',sourceSha:sha,sourceBranch:'fix/example'};
 const result={schema:'ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1',status:'PASS',code:'ISOLATED_APPLY_AND_TEST_PASS',requestId:request.requestId,sourceSha:sha,targetBranch:request.sourceBranch,cleanupVerified:true,operationalWrites:0,providerCalls:0,d1Writes:0,testResult:{status:'PASS',executed:true},developmentStages:{proposal:'VERIFIED',apply:'VERIFIED_ISOLATED',test:'PASS',commitOrPr:'NOT_EXECUTED',deployment:'NOT_EXECUTED'}};
 const projected=publicPcReportProjection({...report(),operation:'cline-development-isolated-verify',result});
 assert.equal(projected.returnContract.status,'COMPLETE');
 assert.equal(verifiedIsolatedResult(request,projected.result),true);
 for(const k of ['targetBranch','cleanupVerified','developmentStages','testResult']){
  const bad=structuredClone(result);delete bad[k];
  assert.equal(verifiedIsolatedResult(request,publicPcReportProjection({...report(),result:bad}).result),false);
 }
});


test('bounded shared resource diagnostic survives official JSON and repeated projection',async()=>{
 const {inspectSharedResourceReleaseReadonly}=await import('../controller/shared-resource-release-readonly.mjs');
 const codes=["WINDOWS_TASK_REQUIRED","DATA_ROOT_UNVERIFIED","WRITER_ROOT_UNVERIFIED","CONFIG_UNVERIFIED","CONFIG_READ_DRIFT","CONFIG_SOURCE_UNVERIFIED","TASK_XML_UNVERIFIED","TASK_PROBE_UNAVAILABLE","TASK_PROBE_FAILED","NATIVE_SOURCE_UNVERIFIED","UNCLASSIFIED_PROBE_FAILURE"];
 for(const code of codes){
  const result=await inspectSharedResourceReleaseReadonly({platform:'win32',sample:()=>{throw Error(code)},wait:async()=>{}});
  const input={...report(),operation:'shared-resource-release-readonly',status:result.status,code:result.code,result};
  const out=publicPcReportProjection(input);
  assert.equal(out.result.diagnosticCode,code);
  assert.equal(out.status,'STATE_UNKNOWN');assert.equal(out.result.releaseVerified,false);
  assert.equal(out.result.operationalWrites,0);assert.equal(out.returnContract.status,'COMPLETE');
  assert.equal(normalizeTechnicalEnvelope({value:out.result,returnContract:out.returnContract}).value.diagnosticCode,code);
  const rendered=renderCompleteReport(out,65536);assert.equal(JSON.parse(rendered.json).result.diagnosticCode,code);
 }
 for(const project of [projectTechnicalEvidence,projectControllerTechnicalEvidence]){
  const base={status:'STATE_UNKNOWN',code:'SHARED_RESOURCE_READONLY_PROBE_UNAVAILABLE'};
  for(const v of ['SECRET_PRIVATE_VALUE','DO_NOT_PUBLISH','ARBITRARY_CODE',null,true,42,{},['TASK_PROBE_FAILED']])assert.equal(project({...base,diagnosticCode:v}).value.diagnosticCode,undefined);
  assert.equal(project({status:'PASS',diagnosticCode:'TASK_PROBE_FAILED'}).value.diagnosticCode,undefined);
  assert.equal(project({...base,nested:{diagnosticCode:'TASK_PROBE_FAILED'}}).value.nested.diagnosticCode,undefined);
  assert.equal(project({...base,diagnosticCode:'TASK_PROBE_FAILED',message:'DO_NOT_PUBLISH'}).value.message,undefined);
 }
});

test('independent lock observations survive official return without granting authority',async()=>{
 const {inspectSharedResourceReleaseReadonly}=await import('../controller/shared-resource-release-readonly.mjs');
 for(const writerLock of [false,true])for(const coreLock of [false,true]){
  let n=0;
  const result=await inspectSharedResourceReleaseReadonly({platform:'win32',wait:async()=>{},sample:()=>({
   task:{ok:true,enabled:true,state:3,instances:0,relatedProcesses:0,unknownProcessLines:0},
   taskXmlSha256:'a'.repeat(64),configSourceSha:'b'.repeat(40),coreLock,writerLock,
   nativeSourceUnverified:true,observedAtMs:10000+1500*n++
  })});
  const out=publicPcReportProjection({...report(),operation:'shared-resource-release-readonly',status:result.status,code:result.code,result});
  const normalized=normalizeTechnicalEnvelope({value:out.result,returnContract:out.returnContract}).value;
  const rendered=JSON.parse(renderCompleteReport(out,65536).json).result;
  for(const v of [out.result,normalized,rendered]){
   assert.equal(v.status,'STATE_UNKNOWN');assert.equal(v.diagnosticCode,'NATIVE_SOURCE_UNVERIFIED');
   assert.equal(v.resources['writer-source'].state,'UNVERIFIED');
   assert.equal(v.resources['writer-source'].writerLockObserved,writerLock);
   assert.equal(v.resources['writer-source'].coreLockObserved,coreLock);
   for(const k of ['releaseVerified','runtimeSourceVerified','approvalVerified','ownerReplanAuthorized'])assert.equal(v[k],false);
   assert.equal(v.operationalWrites,0);
  }
  assert.equal(out.returnContract.status,'COMPLETE');
 }
});

test('#2782 worker failure stage survives public JSON and TXT without broadening disclosure',async()=>{
 const {deliver2782EvidenceInternal}=await import('../controller/native-2782-private-delivery.mjs');
 const stages=['COLLECT_NATIVE_EVIDENCE','NATIVE_SNAPSHOT_UNVERIFIED','NATIVE_PATH_UNVERIFIED','NATIVE_FILE_READ_UNVERIFIED','NATIVE_INVENTORY_SHA256_UNVERIFIED','NATIVE_DOUBLE_READ_UNVERIFIED','VERIFY_PRIVATE_REPOSITORY','PRIVATE_REPO_API_FAILED','PRIVATE_REPO_TIMEOUT','PRIVATE_REPO_CLI_UNAVAILABLE','PRIVATE_REPO_ACCESS_DENIED','PRIVATE_REPO_JSON_INVALID','PRIVATE_REPO_ID_MISMATCH','PRIVATE_REPO_OWNER_MISMATCH','PRIVATE_REPO_NAME_MISMATCH','PRIVATE_REPO_VISIBILITY_MISMATCH','PRIVATE_REPO_PUSH_DENIED','READ_PRIVATE_TARGET','CREATE_PRIVATE_TARGET','VERIFY_PRIVATE_READBACK'];
 const raw=await deliver2782EvidenceInternal({collect:()=>{throw Object.assign(Error('DO_NOT_PUBLISH'),{evidenceStage:'NATIVE_PATH_UNVERIFIED'});},api:()=>{throw Error('unexpected API');}});
 assert.equal(raw.failedStage,'NATIVE_PATH_UNVERIFIED');
 const base={...report(),operation:'native-2782-private-evidence-readonly',status:raw.status,code:raw.code};
 for(const failedStage of stages){
  const input={...base,result:{...raw,failedStage,message:'DO_NOT_PUBLISH',nested:{failedStage:'NATIVE_PATH_UNVERIFIED'}}};
  const projected=publicPcReportProjection(input);
  const rendered=renderCompleteReport(projected,65536);
  assert.equal(JSON.parse(rendered.json).result.failedStage,failedStage);
  assert.equal(JSON.parse(rendered.json).failedStage,failedStage);
  assert.ok(rendered.txt.includes('failedStage='+failedStage+'\r\n'));
  assert.equal(projected.result.nested.failedStage,undefined);
  assert.doesNotMatch(rendered.json+rendered.txt,/DO_NOT_PUBLISH/);
  assert.equal(projected.status,'STATE_UNKNOWN');
  assert.equal(projected.result.releaseAuthorized,false);
 }
 for(const failedStage of ['DO_NOT_PUBLISH',null,{},['NATIVE_PATH_UNVERIFIED'],undefined]){
  const out=publicPcReportProjection({...base,result:{...raw,failedStage}});
  assert.equal(out.failedStage,undefined);assert.equal(out.result.failedStage,undefined);
  assert.equal(out.returnContract.status,'INCOMPLETE');
 }
 const unrelated=publicPcReportProjection({...base,operation:'core-status',result:raw});
 assert.equal(unrelated.failedStage,undefined);assert.equal(unrelated.result.failedStage,undefined);
});
