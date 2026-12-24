import {sharedOpsAuthFiles,sharedOpsAuthFilesV2} from '../tools/shared-ops-install-approval.mjs';
import './process-inventory-timeout.test.mjs';
// The existing independent CAS regression entry includes fixed collection boundary fixtures.
import './independent-company-identity-effect.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInstallApproval,validateRemoteRefreshApproval,validateInstalledBundlePreimage,installSourceFiles,main,summarizeReadyPreimageDigests,findActiveIndependentCasTransitionMarkers,independentCasTransitionMarkers,summarizeControllerInstallLease,summarizeIndependentCasReadOnlyObservation,summarizeExternalRuntimeManifestPins} from '../tools/independent-cas-install.mjs';
import {validateResult as validateRefreshReceipt} from '../tools/independent-cas-refresh-preflight-report.mjs';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
import {independentControllerPolicy,independentRuntimeManifestPinSchema,validIndependentRuntimeManifestPins} from '../tools/independent-cas-watchdog-runtime.mjs';
import {classifyPreflightOutcome,validateResult,postOnceOrReconcile} from '../tools/independent-cas-refresh-preflight-report.mjs';
const good=()=>({schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',approved:true,scope:'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION',sourceSha:'a'.repeat(40),preimageManifestSha256:'b'.repeat(64),preimageSourceSha256:'c'.repeat(64),receiptPathAclSha256:'d'.repeat(64),requestId:'12345678-1234-4234-8234-123456789abc',files:Object.fromEntries(installSourceFiles.map(p=>[p,'e'.repeat(64)]))});
test('ready preimage digests reuse the exact manifest and Watchdog byte snapshots',()=>{
 const manifestBytes=Buffer.from('{"sha256":"placeholder"}\n');
 const watchdogBytes=Buffer.from('watchdog-source');
 const manifest={sha256:digest(watchdogBytes)};
 const result=summarizeReadyPreimageDigests(manifestBytes,watchdogBytes,manifest);
 assert.deepEqual(result,{manifestSha256:digest(manifestBytes),sourceSha256:digest(watchdogBytes)});
 assert.throws(()=>summarizeReadyPreimageDigests(manifestBytes,watchdogBytes,{sha256:'0'.repeat(64)}),/INSTALL_PREIMAGE_DRIFT/);
 assert.throws(()=>summarizeReadyPreimageDigests('not-bytes',watchdogBytes,manifest),/INSTALL_PREIMAGE_BYTES_INVALID/);
});

test('operator installation binds all transitive source and exact preimage',()=>assert.equal(validateInstallApproval(good()).approved,true));
test('missing trust pin, alias path and omitted dependency are rejected',()=>{
 for(const mutate of [a=>delete a.receiptPathAclSha256,a=>a.files['../escape.mjs']='f'.repeat(64),a=>delete a.files['tools/independent-cas-bundle-verifier.mjs'],a=>delete a.files['watchdog-b/upgrade.mjs'],a=>a.requestId='reused']){
  const a=good();mutate(a);assert.throws(()=>validateInstallApproval(a));
 }
});
test('Actions cannot invoke operator prepare or installation',async()=>{
 const prior=process.env.GITHUB_ACTIONS;try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--prepare']),/INSTALL_OPERATOR_ONLY/);}finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});

import {createHash} from 'node:crypto';
import {legacyIndependentCasFiles,priorWriterCasFiles,currentWriterCasFiles,validateTenModuleUpgradePreimage,validateSixteenModuleRefreshPreimage} from '../tools/independent-cas-install.mjs';
const digest=x=>createHash('sha256').update(x).digest('hex');
function legacyPreimage(){
 const files=Object.fromEntries(legacyIndependentCasFiles.map((p,i)=>[p,String(i+1).repeat(64).slice(0,64)]));
 const bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:legacyIndependentCasFiles.map(path=>({path,sha256:files[path]}))};
 const manifest={independentCasPolicy:{schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',
  scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',
  repositoryId:1442936296,ownerId:327938088,bundleManifest:bundle,
  bundleManifestSha256:digest(Buffer.from(JSON.stringify(bundle))),receiptPathAclSha256:'f'.repeat(64)}};
 return {manifest,files};
}
test('ten-module to eleven-module upgrade requires the exact ordered installed bundle preimage',()=>{
 const {manifest,files}=legacyPreimage();
 assert.equal(validateTenModuleUpgradePreimage(manifest,files,false),true);
 assert.equal(validateTenModuleUpgradePreimage(manifest,Object.fromEntries(Object.entries(files).reverse()),false),true);
 assert.equal(validateTenModuleUpgradePreimage(manifest,files,true),false);
});
test('upgrade preimage fails closed on a missing, reordered, extra, or drifted module',()=>{
 const {manifest,files}=legacyPreimage();
 const missing={...files};delete missing[legacyIndependentCasFiles[0]];
 assert.equal(validateTenModuleUpgradePreimage(manifest,missing,false),false);
 const reordered={...manifest,independentCasPolicy:{...manifest.independentCasPolicy,
  bundleManifest:{...manifest.independentCasPolicy.bundleManifest,
   files:[...manifest.independentCasPolicy.bundleManifest.files].reverse()}}};
 reordered.independentCasPolicy.bundleManifestSha256=digest(Buffer.from(JSON.stringify(reordered.independentCasPolicy.bundleManifest)));
 assert.equal(validateTenModuleUpgradePreimage(reordered,files,false),false);
 const drifted={...files,[legacyIndependentCasFiles[1]]:'0'.repeat(64)};
 assert.equal(validateTenModuleUpgradePreimage(manifest,drifted,false),false);
 assert.equal(validateTenModuleUpgradePreimage({...manifest,independentCasPolicy:{
  ...manifest.independentCasPolicy,bundleManifest:{...manifest.independentCasPolicy.bundleManifest,
   files:[...manifest.independentCasPolicy.bundleManifest.files,{path:'extra.mjs',sha256:'a'.repeat(64)}]}}},
  files,false),false);
});
test('upgrade approval requires ten-file preimage pins; initial approval remains compatible',()=>{
 const {manifest,files}=legacyPreimage();
 const a={...good(),mode:'UPGRADE_10_TO_11',
  preimageBundleManifestSha256:manifest.independentCasPolicy.bundleManifestSha256,
  preimageBundleFiles:files};
 assert.equal(validateInstallApproval(a).mode,'UPGRADE_10_TO_11');
 for(const mutate of [x=>delete x.preimageBundleFiles[legacyIndependentCasFiles[0]],
  x=>x.preimageBundleManifestSha256='z'.repeat(64),x=>x.mode='UNKNOWN']){
  const bad={...a,preimageBundleFiles:{...a.preimageBundleFiles}};mutate(bad);
  assert.throws(()=>validateInstallApproval(bad));
 }
 assert.equal(validateInstallApproval(good()).approved,true);
});
test('upgrade prepare is operator-only and performs no Actions-host preparation',async()=>{
 const prior=process.env.GITHUB_ACTIONS;
 try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--prepare-upgrade']),/INSTALL_OPERATOR_ONLY/);}
 finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});

test('upgrade source pin set includes the new Controller B observation module',()=>{
 assert.ok(installSourceFiles.includes('tools/independent-controller-b-observation.mjs'));
});

function writerBundle16(){
 const files=Object.fromEntries(currentWriterCasFiles.map((p,i)=>[p,(i+1).toString(16).padStart(2,'0').repeat(32)]));
 const bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',
  files:currentWriterCasFiles.map(path=>({path,sha256:files[path]}))};
 const manifest={independentCasPolicy:{schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',
  scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',
  repositoryId:1442936296,ownerId:327938088,bundleManifest:bundle,
  bundleManifestSha256:digest(Buffer.from(JSON.stringify(bundle))),receiptPathAclSha256:'f'.repeat(64)}};
 return {manifest,files};
}
test('read-only preflight receipt is not installation approval; separate exact 16-file approval is required',()=>{
 const {manifest,files}=writerBundle16();
 const requestId='12345678-1234-4234-8234-123456789abc';
 const sourceSha='a'.repeat(40),runnerName='zgmini-pc-04';
 const approval={...good(),mode:'UPGRADE_16_TO_19_CAS_WITH_WRITER_A',sourceSha,requestId,
  expectedRunnerName:runnerName,
  preimageBundleManifestSha256:manifest.independentCasPolicy.bundleManifestSha256,
  preimageBundleFiles:files};
 const request={schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',
  operation:'writer-bundle-refresh',requestId,sourceSha,runnerName};
 assert.deepEqual(validateRemoteRefreshApproval({request,approval,runnerName,sourceSha}),
  {requestId,sourceSha,runnerName});
 const receipt={schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',requestId,
  issueNumber:4853,status:'PASS',code:'OBSERVED',executionAuthorized:false,
  installationAuthorized:false};
 assert.throws(()=>validateRemoteRefreshApproval({request,approval:receipt,runnerName,sourceSha}),
  /INSTALL_EXECUTION_SPEC_INVALID/);
 const missingModule={...approval,preimageBundleFiles:{...files}};
 delete missingModule.preimageBundleFiles[currentWriterCasFiles[0]];
 assert.throws(()=>validateRemoteRefreshApproval({request,approval:missingModule,runnerName,sourceSha}),
  /INSTALL_UPGRADE_PREIMAGE_INVALID/);
 assert.throws(()=>validateRemoteRefreshApproval({request,approval,runnerName:'zgmini-pc-06',sourceSha}),
  /INSTALL_REMOTE_REFRESH_BINDING_DENIED/);
 assert.throws(()=>validateRemoteRefreshApproval({request:{...request,requestId:'87654321-1234-4234-8234-123456789abc'},approval,runnerName,sourceSha}),
  /INSTALL_REMOTE_REFRESH_BINDING_DENIED/);
});

test('sixteen-module in-place refresh requires the exact ordered current bundle preimage',()=>{
 const {manifest,files}=writerBundle16();
 assert.equal(currentWriterCasFiles.length,16);
 assert.equal(priorWriterCasFiles.length,11);
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,files,false),true);
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,Object.fromEntries(Object.entries(files).reverse()),false),true);
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,files,true),false);
});
test('sixteen-module refresh rejects missing, reordered, extra or drifted installed files',()=>{
 const {manifest,files}=writerBundle16();
 const missing={...files};delete missing[currentWriterCasFiles[0]];
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,missing,false),false);
 const drifted={...files,[currentWriterCasFiles[1]]:'0'.repeat(64)};
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,drifted,false),false);
 const reordered={...manifest,independentCasPolicy:{...manifest.independentCasPolicy,
  bundleManifest:{...manifest.independentCasPolicy.bundleManifest,
   files:[...manifest.independentCasPolicy.bundleManifest.files].reverse()}}};
 reordered.independentCasPolicy.bundleManifestSha256=digest(Buffer.from(JSON.stringify(reordered.independentCasPolicy.bundleManifest)));
 assert.equal(validateSixteenModuleRefreshPreimage(reordered,files,false),false);
 const extra={...files,'unexpected.mjs':'a'.repeat(64)};
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,extra,false),false);
});
test('sixteen-module refresh approval binds all 16 preimage hashes and fixed source set',()=>{
 const {manifest,files}=writerBundle16();
 const approval={...good(),mode:'UPGRADE_16_TO_19_CAS_WITH_WRITER_A',
  preimageBundleManifestSha256:manifest.independentCasPolicy.bundleManifestSha256,
  preimageBundleFiles:files};
 assert.equal(validateInstallApproval(approval).mode,'UPGRADE_16_TO_19_CAS_WITH_WRITER_A');
 const missing={...approval,preimageBundleFiles:{...files}};
 delete missing.preimageBundleFiles[currentWriterCasFiles[5]];
 assert.throws(()=>validateInstallApproval(missing));
 assert.throws(()=>validateInstallApproval({...approval,mode:'UPGRADE_16_TO_11_WRITER_A'}));
});
test('Actions cannot invoke sixteen-module refresh preparation',async()=>{
 const prior=process.env.GITHUB_ACTIONS;
 try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--prepare-writer-refresh']),/INSTALL_OPERATOR_ONLY/);}
 finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});

import {validateRefreshPreflightEvent} from '../tools/independent-cas-install.mjs';
import fs from 'node:fs';
const refreshReporterSource=fs.readFileSync(new URL('../tools/independent-cas-refresh-preflight-report.mjs',import.meta.url),'utf8');
const independentCasInstallSource=fs.readFileSync(new URL('../tools/independent-cas-install.mjs',import.meta.url),'utf8');
const maintenanceRecoverySource=fs.readFileSync(new URL('../tools/maintenance-recovery.mjs',import.meta.url),'utf8');
const refreshWorkflowSource=fs.readFileSync(new URL('../.github/workflows/pc-independent-cas-refresh-preflight.yml',import.meta.url),'utf8');
const fallbackStart=refreshWorkflowSource.indexOf('Publish a bounded UNKNOWN receipt if trusted reporter checkout fails');
const fallbackSource=refreshWorkflowSource.slice(fallbackStart,refreshWorkflowSource.indexOf('      - name: Use the pinned Node runtime',fallbackStart));
function preflightEvent(){
 const request={schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',
  operation:'writer-bundle-refresh-preimage-readonly',requestId:'12345678-1234-4234-8234-123456789abc'};
 return {event:{action:'opened',
  repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',id:1442936296,
   owner:{id:327938088},private:false},
  sender:{login:'ansqhd5774-Choi',id:327938088},
  issue:{number:99,title:'pc-independent-cas-refresh-preimage',
   user:{login:'ansqhd5774-Choi',id:327938088},
   labels:[{name:'pc-maintenance'}],body:JSON.stringify(request)}},
  env:{GITHUB_ACTIONS:'true',GITHUB_EVENT_NAME:'issues',GITHUB_EVENT_ACTION:'opened',
   GITHUB_RUN_ATTEMPT:'1',GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',
   GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_ACTOR_ID:'327938088',
   GITHUB_WORKFLOW_REF:'ansqhd5774-Choi/zgmini-pc-control/.github/workflows/pc-independent-cas-refresh-preflight.yml@refs/heads/main',
   RUNNER_OS:'Windows',RUNNER_ARCH:'X64',RUNNER_NAME:'zgmini-pc-06'}};
}
test('approved read-only refresh preflight admits the owner issue on any registered operating Runner',()=>{
 for(let seat=1;seat<=6;seat++){const candidate=preflightEvent();candidate.env.RUNNER_NAME=`zgmini-pc-0${seat}`;assert.ok(validateRefreshPreflightEvent(candidate));}
 const x=preflightEvent();assert.deepEqual(validateRefreshPreflightEvent(x),{
  operation:'writer-bundle-refresh-preimage-readonly',
  requestId:'12345678-1234-4234-8234-123456789abc',issueNumber:99,runnerName:'zgmini-pc-06'});
 for(const mutate of [
  x=>x.env.RUNNER_NAME='unregistered-runner',
  x=>x.env.GITHUB_RUN_ATTEMPT='2',
  x=>x.env.GITHUB_WORKFLOW_REF='other/workflow',
  x=>x.event.repository.private=true,
  x=>x.event.sender.id=7,
  x=>x.event.issue.title='pc-job',
  x=>x.event.issue.labels=[],
  x=>{const r=JSON.parse(x.event.issue.body);r.command='whoami';x.event.issue.body=JSON.stringify(r);}
 ]){
  const bad=preflightEvent();mutate(bad);assert.equal(validateRefreshPreflightEvent(bad),null);
 }
});

test('current 19-module CAS preflight routes only the current-bundle read to PC-04',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/pc-independent-cas-refresh-preflight.yml',import.meta.url),'utf8');
 assert.ok(workflow.includes("contains(github.event.issue.body, '\"operation\":\"current-bundle-refresh-preimage-readonly\"')"));
 assert.ok(workflow.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\",\"zgmini-seat-04\"]')"));
 assert.ok(workflow.includes("|| fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\"]')"));
});
test('16-to-19 CAS preflight receipt validates the exact 16-file preimage, three new modules and both live manifest pins',()=>{
 const {event}=preflightEvent();
 const request=JSON.parse(event.issue.body);
 const pins={schema:independentRuntimeManifestPinSchema,
  controller:{schema:'ZGMINI_PC_HOST_V1',sourceSha:'1'.repeat(40),sha256:'2'.repeat(64)},
  maintenance:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'3'.repeat(40),sha256:'4'.repeat(64)}};
 const expectedNewModules=independentCasFiles.filter(p=>!currentWriterCasFiles.includes(p));
 assert.equal(currentWriterCasFiles.length,16);
 assert.equal(independentCasFiles.length,19);
 assert.equal(expectedNewModules.length,3);
 const result={status:'UPGRADE_PREPARED',mode:'UPGRADE_16_TO_19_CAS_WITH_WRITER_A',
  receiptPathAclSha256:'a'.repeat(64),preimageManifestSha256:'b'.repeat(64),
  preimageSourceSha256:'c'.repeat(64),preimageBundleManifestSha256:'d'.repeat(64),
  preimageBundleFiles:Object.fromEntries(currentWriterCasFiles.map((p,i)=>[p,(i+1).toString(16).padStart(2,'0').repeat(32)])),
  installedModuleCount:16,expectedRunnerName:'zgmini-pc-05',
  preflightRequestId:request.requestId,preflightIssueNumber:event.issue.number,
  sourceSha:'e'.repeat(40),expectedNewModules,newModulePresent:false,aclWrites:0,
  externalRuntimeManifestPins:pins};
 assert.equal(validIndependentRuntimeManifestPins(pins),true);
 assert.equal(validateResult(result,request,event),result);
 assert.deepEqual(classifyPreflightOutcome({jobResult:'success',checkoutOutcome:'success',
  preflightOutcome:'success',payload:result}),{status:'PASS',code:'PREIMAGE_VERIFIED'});
 assert.throws(()=>validateResult({...result,externalRuntimeManifestPins:undefined},request,event),
  /REFRESH_PREFLIGHT_RESULT_INVALID/);
 assert.throws(()=>validateResult({...result,expectedNewModules:[]},request,event),
  /REFRESH_PREFLIGHT_RESULT_INVALID/);
 assert.throws(()=>validateResult({...result,preimageBundleFiles:{...result.preimageBundleFiles,
  [independentCasFiles[4]]:'f'.repeat(64)}},request,event),/REFRESH_PREFLIGHT_RESULT_INVALID/);
});
test('owner-only read-only observation request is admitted with a separate non-install operation',()=>{
 const x=preflightEvent();
 const request=JSON.parse(x.event.issue.body);
 request.operation='independent-cas-read-only-observation';
 x.event.issue.body=JSON.stringify(request);
 assert.deepEqual(validateRefreshPreflightEvent(x),{
  operation:'independent-cas-read-only-observation',
  requestId:'12345678-1234-4234-8234-123456789abc',
  issueNumber:99,runnerName:'zgmini-pc-06'
 });
 request.operation='unapproved-operation';
 x.event.issue.body=JSON.stringify(request);
 assert.equal(validateRefreshPreflightEvent(x),null);
});

test('read-only operational receipt accepts only bounded diagnostic data and no authority',()=>{
 const request={schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',
  operation:'independent-cas-read-only-observation',
  requestId:'12345678-1234-4234-8234-123456789abc'};
 const event={issue:{number:99}};
 const read={status:'READ',sha256:'a'.repeat(64),size:100};
 const controllerRecovery={
  schema:'ZGMINI_INSTALLED_CONTROLLER_RECOVERY_READONLY_V1',
  requestId:'pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6',issueNumber:4938,
  status:'COMPLETE',targetControllerSha:'0323d47515b6be1687f3b93084461bd095554320',observationCode:null,
  actualControllerSha:'0323d47515b6be1687f3b93084461bd095554320',
  originalLedger:{sha256:'a'.repeat(64),status:'RECOVERY_REQUIRED',code:'POSTCHECK_OUTCOME_UNKNOWN',
   firstFail:'POSTCHECK_PENDING',installedShaBefore:'b'.repeat(40),
   targetSha:'0323d47515b6be1687f3b93084461bd095554320',postIssueNumber:null},
  lease:{state:'HELD',ownerProcess:'DEAD',ownerSha256:'a'.repeat(64),markerSha256:'a'.repeat(64),ownerMarkerCorrelated:true},
  backlog:{status:'READ',sha256:'a'.repeat(64),windowCount:1,openWindows:1,replayCount:0},
  snapshot:{status:'READ',sha256:'a'.repeat(64),controllerSourceSha:'b'.repeat(40),matchesInstalledBefore:true},
  protectedBefore:{status:'READ',sha256:'a'.repeat(64),currentComparison:'RECOVERY_ORIGINAL_PROTECTION_UNCHANGED',unchanged:true},
  currentHost:{status:'READ',sha256:'a'.repeat(64),controllerSourceSha:'0323d47515b6be1687f3b93084461bd095554320',controllerFilesVerified:true},
  maintenance:{verified:true},workflow:{state:'active'},
  runners:{setVerified:true,idle:true,otherControllerLeaseCount:0},
  supervisor:{evidenceAvailable:true,runtimeState:'HEALTHY',ownerProcessAlive:true,identityVerified:true,
   heartbeatFresh:true,childrenVerified:true,childCount:6,mode:'LISTENING'},
  facts:{originalIdentity:true,originalPostcheckUnknown:true,controllerAtTarget:true,
   currentControllerBytesVerified:true,maintenanceBytesVerified:true,ownerDead:true,
   ownerMarkerCorrelated:true,recoveryMarkerPresent:true,backlogReadable:true,
   snapshotReadable:true,protectedBeforeReadable:true,protectedStateUnchanged:true,
   workflowEnabled:true,sixRunnerSetVerified:true,sixRunnersIdle:true,noOtherControllerLeases:true,
   supervisorVerified:true},
  operationalWrites:0,providerCalls:0,d1Writes:0,executionAuthorized:false,installationAuthorized:false
 };
 const result={
  schema:'ZGMINI_INDEPENDENT_CAS_READ_ONLY_OBSERVATION_V1',
  status:'COMPLETE',observationOnly:true,executionAuthorized:false,installationAuthorized:false,
  activeMarkers:['PAUSE'],
  controllerInstallLease:{state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'},
  controllerRecovery,
  files:{manifest:read,watchdog:read,startup:read,
   bundle:Object.fromEntries(currentWriterCasFiles.map(path=>[path,read])),
   receiptAcl:{status:'OBSERVED',sha256:'b'.repeat(64)}},
  checks:{manifestReadable:true,watchdogReadable:true,startupReadable:true,bundleReadable:true,
   watchdogMatchesManifest:true,startupMatchesManifest:true,bundleMatchesManifest:true,receiptAclMatchesManifest:true},
  expectedRunnerName:'zgmini-pc-06',preflightRequestId:request.requestId,preflightIssueNumber:99
 };
 assert.equal(validateResult(result,request,event),result);
 assert.deepEqual(classifyPreflightOutcome({jobResult:'success',payload:result}),
  {status:'OBSERVED',code:'READ_ONLY_OBSERVATION_COMPLETE'});
 const nineteen={...result,files:{...result.files,bundle:Object.fromEntries(independentCasFiles.map(p=>[p,read]))}};
 assert.equal(validateResult(nineteen,request,event),nineteen);
 // Regression for the actual #5759 producer/consumer mismatch: the
 // non-completed legacy projection must include the observed evidence hashes.
 const missingLedger=structuredClone(nineteen);
 delete missingLedger.controllerRecovery.originalLedger.sha256;
 assert.throws(()=>validateResult(missingLedger,request,event),/READ_ONLY_CONTROLLER_RECOVERY_LEDGER_INVALID/);
 const missingLease=structuredClone(nineteen);
 delete missingLease.controllerRecovery.lease.ownerSha256;
 delete missingLease.controllerRecovery.lease.markerSha256;
 assert.throws(()=>validateResult(missingLease,request,event),/READ_ONLY_CONTROLLER_RECOVERY_LEASE_INVALID/);
 const recoveryProducer=fs.readFileSync(new URL('../tools/maintenance-recovery.mjs',import.meta.url),'utf8');
 assert.match(recoveryProducer,/originalLedger:\{sha256:files\.ledger\.sha256\?\?null,status:ledger\?\.status/);
 assert.match(recoveryProducer,/ownerSha256:Buffer\.isBuffer\(before\.ownerBytes\)\?digest\(before\.ownerBytes\):null/);
 assert.match(recoveryProducer,/markerSha256:Buffer\.isBuffer\(before\.markerBytes\)\?digest\(before\.markerBytes\):null/);

 const recovered={...nineteen,controllerRecovery:{...controllerRecovery,status:'RECOVERED_INSTALLED_STATE',observationCode:'RECOVERY_COMPLETION_ARCHIVE_VERIFIED',lease:{...controllerRecovery.lease,state:'ABSENT'}}};
 assert.equal(validateResult(recovered,request,event),recovered);
 assert.equal(recovered.executionAuthorized,false);
 assert.throws(()=>validateResult({...nineteen,files:{...nineteen.files,bundle:{...nineteen.files.bundle,'tools/foreign.mjs':read}}},request,event),/BUNDLE_INVALID/);

 assert.throws(()=>validateResult({...result,installationAuthorized:true},request,event),
  /READ_ONLY_OBSERVATION_AUTHORITY_INVALID/);
 assert.throws(()=>validateResult({...result,activeMarkers:['C:/secret/path']},request,event),
  /READ_ONLY_OBSERVATION_MARKERS_INVALID/);
});

test('read-only observation validator accepts only the exact historical or current bundle inventory',()=>{
 assert.equal(currentWriterCasFiles.length,16);
 assert.equal(independentCasFiles.length,19);
 assert.match(refreshReporterSource,/\[currentWriterCasFiles,independentCasFiles\]\.some/);
 assert.match(refreshReporterSource,/Object\.keys\(files\.bundle\)\.length===known\.length/);
 assert.match(refreshReporterSource,/known\.every\(p=>Object\.hasOwn\(files\.bundle,p\)/);
});

test('read-only observation validator exposes a bounded reason for each contract failure',()=>{
 for(const code of ['ENVELOPE_SHAPE','IDENTITY','AUTHORITY','MARKERS','LEASE','FILES','BUNDLE','ACL','CHECKS','COMPLETENESS','PROVENANCE'])
  assert.ok(refreshReporterSource.includes('READ_ONLY_OBSERVATION_'+code+'_INVALID'));
});

test('receipt delivery uses event and preflight-result identity without duplicate runner env checks',()=>{
 const eventStart=refreshReporterSource.indexOf('export function validateEvent(event){');
 const resultStart=refreshReporterSource.indexOf('export function validateResult(result,request,event){');
 const mainStart=refreshReporterSource.indexOf('async function main(){');
 assert.ok(eventStart>=0&&resultStart>eventStart&&mainStart>resultStart);
 const eventValidator=refreshReporterSource.slice(eventStart,resultStart);
 const resultValidator=refreshReporterSource.slice(resultStart,mainStart);
 assert.match(eventValidator,/event\.repository\?\.id!==1442936296/);
 assert.match(eventValidator,/event\.issue\?\.title!=='pc-independent-cas-refresh-preimage'/);
 assert.doesNotMatch(eventValidator,/GITHUB_WORKFLOW_REF|RUNNER_NAME|RUNNER_OS/);
 assert.match(resultValidator,/preflightRequestId!==request\.requestId/);
 assert.match(resultValidator,/preflightIssueNumber!==event\.issue\.number/);
 assert.ok(resultValidator.includes('allowedOperatingRunner(result.expectedRunnerName)'));
});

test('refresh preflight uses the operating Runner only for local reads and hosted reporting for GitHub work',()=>{
 const preflightStart=refreshWorkflowSource.indexOf('  refresh-preimage-readonly:');
 const hostedStart=refreshWorkflowSource.indexOf('  deliver-readonly-receipt:');
 assert.ok(preflightStart>=0&&hostedStart>preflightStart);
 const preflightJob=refreshWorkflowSource.slice(preflightStart,hostedStart);
 const hostedJob=refreshWorkflowSource.slice(hostedStart);
 assert.match(preflightJob,/runs-on:\s*\$\{\{/);
 assert.ok(preflightJob.includes('current-bundle-refresh-preimage-readonly'));
 assert.ok(preflightJob.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\",\"zgmini-seat-04\"]')"));
 assert.ok(preflightJob.includes("|| fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\"]')"));
 assert.doesNotMatch(preflightJob,/operating-seat|MachineName|OPERATING_PC_IDENTITY_STOP|COMPUTERNAME/);
 assert.doesNotMatch(preflightJob,/ZGMINI_JOB_RUNNER|zgmini-seat-06|zgmini-pc-06/);
 assert.doesNotMatch(preflightJob,/shell: powershell|shell: pwsh/);
 assert.match(preflightJob,/steps\.checkout\.outcome == 'success' && contains\(github\.event\.issue\.body/);
 assert.match(preflightJob,/timeout-minutes: 5/);
 assert.match(preflightJob,/permissions:[\s\S]*?contents:\s*read/);
 assert.doesNotMatch(preflightJob,/issues:\s*write/);
 assert.match(preflightJob,/b\.length>65536/);
 assert.match(preflightJob,/preflight_json:/);
 assert.match(hostedJob,/runs-on: ubuntu-24\.04/);
 assert.match(hostedJob,/timeout-minutes: 3/);
 assert.match(hostedJob,/issues:\s*write/);
 assert.match(hostedJob,/PREFLIGHT_JSON_BASE64/);
 assert.match(hostedJob,/if: >-/);
 assert.match(hostedJob,/always\(\)/);
 assert.match(hostedJob,/github\.event\.issue\.title == 'pc-independent-cas-refresh-preimage'/);
 assert.match(preflightJob,/group: zgmini-independent-cas-refresh-preflight-\$\{\{ github\.event\.issue\.number \}\}/);
 assert.match(hostedJob,/PREFLIGHT_JOB_RESULT/);
 assert.match(hostedJob,/PREFLIGHT_CHECKOUT_OUTCOME/);
 assert.match(hostedJob,/PREFLIGHT_STEP_OUTCOME/);
 assert.match(preflightJob,/if: always\(\) && steps\.checkout\.outcome == 'success'/);
 assert.match(preflightJob,/id: preflight-observe/);
 assert.match(preflightJob,/independent-cas-read-only-observation/);
 assert.match(preflightJob,/--observe/);
 assert.match(preflightJob,/id: preflight-observe/);
 assert.match(preflightJob,/independent-cas-read-only-observation/);
 assert.match(preflightJob,/--observe/);
 assert.match(hostedJob,/steps\.source\.outcome != 'success'/);
 assert.match(hostedJob,/HOSTED_REPORTER_SOURCE_CHECKOUT_FAILED/);
 assert.match(hostedJob,/UNKNOWN_RECEIPT_DELIVERY_UNCONFIRMED/);
 assert.match(refreshWorkflowSource,/checkout_outcome: \$\{\{ steps\.checkout\.outcome \}\}/);
 assert.match(refreshWorkflowSource,/preflight_outcome:.*preflight-observe/);
 assert.match(refreshWorkflowSource,/ownerProcess/);
 assert.match(refreshWorkflowSource,/recoveryMarker/);
 assert.match(refreshReporterSource,/ownerProcess/);
 assert.match(refreshReporterSource,/recoveryMarker/);
 assert.doesNotMatch(refreshReporterSource,/ownerPid|nonce|absolutePath/);
 assert.match(refreshReporterSource,/status:'FAILED'/);
 assert.match(refreshReporterSource,/status:'UNKNOWN'/);
 assert.match(refreshReporterSource,/retryAuthorized:false/);
 assert.match(refreshReporterSource,/postOnceOrReconcile/);
 assert.match(refreshReporterSource,/path\.resolve\(process\.argv\[1\]\)===fileURLToPath\(import\.meta\.url\)/);
 assert.doesNotMatch(refreshWorkflowSource,/schedule:/);
 assert.ok(refreshReporterSource.includes("path.join(process.env.RUNNER_TEMP,'independent-cas-refresh-preflight.json')"));
 assert.ok(refreshReporterSource.includes("process.platform==='win32'?'C:/Program Files/GitHub CLI/gh.exe':'gh'"));
});

test('read-only recovery fallback preserves the exact reporter schema and bounded failure code',()=>{
 assert.match(independentCasInstallSource,/observationCode:\/\^RECOVERY_\[A-Z0-9_\]\{1,80\}\$\//);
 assert.match(independentCasInstallSource,/supervisor:\{evidenceAvailable:false,runtimeState:'UNVERIFIED'/);
 assert.match(independentCasInstallSource,/supervisorVerified:false/);
 assert.match(independentCasInstallSource,/workflow:\{state:'unknown'\}/);
 assert.match(maintenanceRecoverySource,/actualControllerSha:state\.actualSha\?\?null,observationCode:null/);
 assert.match(refreshReporterSource,/recovery\.observationCode===null/);
});

test('active CAS transition marker diagnostics return only fixed safe identifiers',()=>{
 const known=independentCasTransitionMarkers.map(x=>x.id);
 assert.deepEqual(known,['PAUSE','GUARDIAN_STOP','DRAIN','CONTROLLER_INSTALL_LEASE','RECOVERY_REQUIRED','MAINTENANCE_RECOVERY_REQUIRED','HANDOFF_RECEIVER_PROBE_GUARD']);
 assert.deepEqual(findActiveIndependentCasTransitionMarkers(file=>file.endsWith('/PAUSE')||file.endsWith('/DRAIN')),
  ['PAUSE','DRAIN']);
 assert.deepEqual(findActiveIndependentCasTransitionMarkers(()=>false),[]);
});

test('Controller install lease observation returns only bounded owner and recovery states',()=>{
 assert.deepEqual(summarizeControllerInstallLease({held:true,ownerPid:123,ownerAlive:true,recoveryRequired:false}),
  {state:'HELD',ownerProcess:'ALIVE',recoveryMarker:'ABSENT'});
 assert.deepEqual(summarizeControllerInstallLease({held:true,ownerPid:123,ownerAlive:false,recoveryRequired:true}),
  {state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'});
 assert.deepEqual(summarizeControllerInstallLease({held:true,ownerPid:null,ownerAlive:null,recoveryRequired:null}),
  {state:'OWNER_UNVERIFIED',ownerProcess:'UNKNOWN',recoveryMarker:'UNKNOWN'});
 assert.deepEqual(summarizeControllerInstallLease({held:false}),
  {state:'UNVERIFIED',ownerProcess:'UNKNOWN',recoveryMarker:'UNKNOWN'});
});

test('FAILED receipt preserves sanitized Controller lease state but no owner identity',()=>{
 const base={jobResult:'failure',checkoutOutcome:'success',preflightOutcome:'failure',
  payload:{status:'BLOCKED',code:'INSTALL_TRANSITION_OR_RECOVERY_ACTIVE',
   activeMarkers:['CONTROLLER_INSTALL_LEASE'],
   controllerInstallLease:{state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'}}};
 assert.deepEqual(classifyPreflightOutcome(base),{
  status:'FAILED',code:'INSTALL_TRANSITION_OR_RECOVERY_ACTIVE',activeMarkers:['CONTROLLER_INSTALL_LEASE'],
  controllerInstallLease:{state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'}});
 assert.equal(classifyPreflightOutcome({...base,payload:{...base.payload,
  controllerInstallLease:{state:'HELD',ownerProcess:'123',recoveryMarker:'PRESENT'}}}).controllerInstallLease,undefined);
});

test('FAILED preflight receipt preserves only allowlisted active marker IDs',()=>{
 const base={jobResult:'failure',checkoutOutcome:'success',preflightOutcome:'failure',
  payload:{status:'BLOCKED',code:'INSTALL_TRANSITION_OR_RECOVERY_ACTIVE',activeMarkers:['PAUSE','DRAIN']}};
 assert.deepEqual(classifyPreflightOutcome(base),{
  status:'FAILED',code:'INSTALL_TRANSITION_OR_RECOVERY_ACTIVE',activeMarkers:['PAUSE','DRAIN']});
 assert.deepEqual(classifyPreflightOutcome({...base,payload:{...base.payload,activeMarkers:['C:/secret/path']}}),
  {status:'FAILED',code:'INSTALL_TRANSITION_OR_RECOVERY_ACTIVE'});
 assert.equal(classifyPreflightOutcome({...base,payload:{...base.payload,activeMarkers:Array(8).fill('PAUSE')}}).activeMarkers,undefined);
});

test('a skipped preflight job still produces a bounded UNKNOWN receipt',()=>{
 assert.deepEqual(classifyPreflightOutcome({jobResult:'skipped',checkoutOutcome:'skipped',preflightOutcome:'skipped',payload:null}),
  {status:'UNKNOWN',code:'PREFLIGHT_JOB_SKIPPED'});
});

test('preflight failures produce terminal FAILED or UNKNOWN states without claiming PASS',()=>{
 assert.deepEqual(classifyPreflightOutcome({jobResult:'success',checkoutOutcome:'success',preflightOutcome:'success',payload:{status:'UPGRADE_PREPARED'}}),
  {status:'PASS',code:'PREIMAGE_VERIFIED'});
 assert.deepEqual(classifyPreflightOutcome({jobResult:'failure',checkoutOutcome:'success',preflightOutcome:'failure',payload:{status:'BLOCKED',code:'INSTALL_RUNTIME_UNVERIFIED'}}),
  {status:'FAILED',code:'INSTALL_RUNTIME_UNVERIFIED'});
 assert.deepEqual(classifyPreflightOutcome({jobResult:'failure',checkoutOutcome:'failure',preflightOutcome:'skipped',payload:null}),
  {status:'UNKNOWN',code:'SOURCE_CHECKOUT_FAILED'});
 assert.deepEqual(classifyPreflightOutcome({jobResult:'failure',checkoutOutcome:'success',preflightOutcome:'skipped',payload:null}),
  {status:'UNKNOWN',code:'PREFLIGHT_NOT_EXECUTED'});
 assert.deepEqual(classifyPreflightOutcome({jobResult:'cancelled',checkoutOutcome:'success',preflightOutcome:'in_progress',payload:null}),
  {status:'UNKNOWN',code:'PREFLIGHT_INTERRUPTED'});
 assert.deepEqual(classifyPreflightOutcome({jobResult:'failure',checkoutOutcome:'success',preflightOutcome:'failure',payload:{status:'BLOCKED',code:'bad code'}}),
  {status:'UNKNOWN',code:'PREFLIGHT_RESULT_UNCONFIRMED'});
 assert.equal(classifyPreflightOutcome({jobResult:'success',checkoutOutcome:'success',preflightOutcome:'success',payload:{status:'BLOCKED',code:'INSTALL_RUNTIME_UNVERIFIED'}}).status,'UNKNOWN');
});

test('ambiguous Issue comment post is reconciled without a blind duplicate write',async()=>{
 let posted=false,posts=0,reads=0;
 const result=await postOnceOrReconcile({
  findExisting:async()=>{reads++;return posted;},
  post:async()=>{posts++;posted=true;throw new Error('response lost after server commit');}
 });
 assert.equal(result,'RECONCILED');
 assert.equal(posts,1);
 assert.equal(reads,2);
 const existing=await postOnceOrReconcile({
  findExisting:async()=>true,
  post:async()=>{throw new Error('must not post');}
 });
 assert.equal(existing,'EXISTING');
});

test('unconfirmed Issue comment write is not blindly repeated',async()=>{
 let posts=0,reads=0;
 await assert.rejects(postOnceOrReconcile({
  findExisting:async()=>{reads++;return false;},
  post:async()=>{posts++;throw new Error('network unavailable');}
 }),/network unavailable/);
 assert.equal(posts,1);
 assert.equal(reads,2);
});

test('hosted reporter fallback accepts the exact read-only preflight request schema',()=>{
 assert.ok(fallbackStart>=0&&fallbackSource.length>0);
 assert.ok(fallbackSource.includes("request.schema !== 'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1'"));
 assert.ok(!fallbackSource.includes("ZGMINI_INDEPENDENT_CAS_REFRESH_V1"));
 assert.ok(fallbackSource.includes("status:'UNKNOWN'"));
 assert.ok(fallbackSource.includes("installationAuthorized:false"));
});

test('16-module refresh approval source contract includes the exact preflight workflow and reporter',()=>{
 assert.ok(installSourceFiles.includes('tools/independent-cas-refresh-preflight-report.mjs'));
 assert.ok(installSourceFiles.includes('.github/workflows/pc-independent-cas-refresh-preflight.yml'));
});


test('read-only observation carries fixed #4938 recovery facts but never installation authority',()=>{
 const id='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
 const sha='a'.repeat(64),source='b'.repeat(40);
 const recovery={
  schema:'ZGMINI_INSTALLED_CONTROLLER_RECOVERY_READONLY_V1',requestId:id,issueNumber:4938,
  status:'COMPLETE',targetControllerSha:'0323d47515b6be1687f3b93084461bd095554320',
  actualControllerSha:'0323d47515b6be1687f3b93084461bd095554320',observationCode:null,
  originalLedger:{sha256:sha,status:'RECOVERY_REQUIRED',code:'POSTCHECK_OUTCOME_UNKNOWN',
   firstFail:'POSTCHECK_PENDING',installedShaBefore:source,targetSha:'0323d47515b6be1687f3b93084461bd095554320',postIssueNumber:null},
  lease:{state:'HELD',ownerProcess:'DEAD',ownerSha256:sha,markerSha256:sha,ownerMarkerCorrelated:true},
  backlog:{status:'READ',sha256:sha,windowCount:1,openWindows:1,replayCount:0},
  snapshot:{status:'READ',sha256:sha,controllerSourceSha:source,matchesInstalledBefore:true},
  protectedBefore:{status:'READ',sha256:sha,currentComparison:'RECOVERY_ORIGINAL_PROTECTION_UNCHANGED',unchanged:true},
  currentHost:{status:'READ',sha256:sha,controllerSourceSha:'0323d47515b6be1687f3b93084461bd095554320',controllerFilesVerified:true},
  maintenance:{verified:true},workflow:{state:'active'},
  runners:{setVerified:true,idle:true,otherControllerLeaseCount:0},
  supervisor:{evidenceAvailable:true,runtimeState:'HEALTHY',ownerProcessAlive:true,identityVerified:true,
   heartbeatFresh:true,childrenVerified:true,childCount:6,mode:'LISTENING'},
  facts:{originalIdentity:true,originalPostcheckUnknown:true,controllerAtTarget:true,
   currentControllerBytesVerified:true,maintenanceBytesVerified:true,ownerDead:true,
   ownerMarkerCorrelated:true,recoveryMarkerPresent:true,backlogReadable:true,
   snapshotReadable:true,protectedBeforeReadable:true,protectedStateUnchanged:true,
   workflowEnabled:true,sixRunnerSetVerified:true,sixRunnersIdle:true,noOtherControllerLeases:true,supervisorVerified:true},
  operationalWrites:0,providerCalls:0,d1Writes:0,executionAuthorized:false,installationAuthorized:false
 };
 const checks={manifestReadable:true,watchdogReadable:true,startupReadable:true,bundleReadable:true,
  watchdogMatchesManifest:true,startupMatchesManifest:true,bundleMatchesManifest:true,receiptAclMatchesManifest:true};
 const files={manifest:{status:'READ',sha256:sha,size:1},watchdog:{status:'READ',sha256:sha,size:1},
  startup:{status:'READ',sha256:sha,size:1},
  bundle:Object.fromEntries(currentWriterCasFiles.map(p=>[p,{status:'READ',sha256:sha,size:1}])),
  receiptAcl:{status:'OBSERVED',sha256:sha}};
 const result={...summarizeIndependentCasReadOnlyObservation({
  activeMarkers:['CONTROLLER_INSTALL_LEASE'],
  controllerInstallLease:{state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'},
  files,checks,controllerRecovery:recovery
 }),expectedRunnerName:'zgmini-pc-06',preflightRequestId:'12345678-1234-4234-8234-123456789abc',preflightIssueNumber:99};
 assert.equal(result.controllerRecovery.requestId,id);
 assert.equal(result.controllerRecovery.facts.protectedStateUnchanged,true);
 assert.equal(result.controllerRecovery.operationalWrites,0);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.installationAuthorized,false);
 const request={schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',
  operation:'independent-cas-read-only-observation',requestId:'12345678-1234-4234-8234-123456789abc'};
 const event={action:'opened',repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',id:1442936296,
  owner:{id:327938088},private:false},sender:{login:'ansqhd5774-Choi',id:327938088},
  issue:{user:{login:'ansqhd5774-Choi',id:327938088},title:'pc-independent-cas-refresh-preimage',
   labels:[{name:'pc-maintenance'}],number:99}};
 result.preflightRequestId=request.requestId;
 assert.doesNotThrow(()=>validateRefreshReceipt(result,request,event));
 const unsafe=structuredClone(result);unsafe.controllerRecovery.installationAuthorized=true;
 assert.throws(()=>validateRefreshReceipt(unsafe,request,event),/READ_ONLY_CONTROLLER_RECOVERY_AUTHORIZATION_INVALID/);
});

test('preimage observation status is independent of the #4938 recovery projection',()=>{
 const id='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
 const result=summarizeIndependentCasReadOnlyObservation({
  checks:{manifestReadable:true,watchdogReadable:true,startupReadable:true,bundleReadable:true,
   watchdogMatchesManifest:true,startupMatchesManifest:true,bundleMatchesManifest:true,receiptAclMatchesManifest:true},
  controllerRecovery:{schema:'ZGMINI_INSTALLED_CONTROLLER_RECOVERY_READONLY_V1',
   requestId:id,issueNumber:4938,status:'INCOMPLETE',executionAuthorized:false,installationAuthorized:false}
 });
 assert.equal(result.status,'COMPLETE');
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.installationAuthorized,false);
});

test('read-only observation is operator-only and cannot be invoked from Actions',async()=>{
 const prior=process.env.GITHUB_ACTIONS;
 try{
  process.env.GITHUB_ACTIONS='true';
  await assert.rejects(main(['--observe']),/INSTALL_OPERATOR_ONLY/);
 }finally{
  if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;
 }
});

test('target-specific install evidence survives the bounded read-only observation projection',()=>{
 const target={schema:'ZGMINI_TARGET_INSTALL_EVIDENCE_READONLY_V1',
  requestId:'640a0000-2028-4a09-8a09-202612080001',journal:{status:'ABSENT',sha256:null,identityMatched:false,record:null},
  snapshot:{status:'ABSENT',sha256:null,identityMatched:false,sourceSha:null,
   preimageSourceMatches:null,preimageManifestMatches:null,bundleExpectedCount:null,bundleReadCount:0,bundleMatchCount:0},
  backup:{directory:'ABSENT',watchdog:'ABSENT',manifest:'ABSENT',
   bundle:Object.fromEntries(independentCasFiles.map(p=>[p,{status:'ABSENT'}]))},
  lease:{current:{directory:'ABSENT',owner:'UNAVAILABLE',marker:'UNAVAILABLE',ownerMarkerCorrelated:false,ownerProcess:'UNKNOWN'},
   archived:{directory:'ABSENT',owner:'UNAVAILABLE',marker:'UNAVAILABLE',ownerMarkerCorrelated:false,ownerProcess:'UNKNOWN'}},
  observationOnly:true,executionAuthorized:false,installationAuthorized:false};
 const result=summarizeIndependentCasReadOnlyObservation({
  activeMarkers:[],controllerInstallLease:{state:'ABSENT',ownerProcess:'UNKNOWN',recoveryMarker:'ABSENT'},
  files:{manifest:{status:'READ',sha256:'a'.repeat(64),size:10}},
  checks:{manifestReadable:true},targetInstallEvidence:target
 });
 assert.equal(result.targetInstallEvidence,target);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.installationAuthorized,false);
});
test('read-only observation remains available with active transition markers and DEAD recovery lease',()=>{
 const result=summarizeIndependentCasReadOnlyObservation({
  activeMarkers:['PAUSE','CONTROLLER_INSTALL_LEASE','UNKNOWN_PATH'],
  controllerInstallLease:{state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'},
  files:{manifest:{status:'READ',sha256:'a'.repeat(64)}},
  checks:{manifestReadable:true,bundleMatchesManifest:false}
 });
 assert.equal(result.schema,'ZGMINI_INDEPENDENT_CAS_READ_ONLY_OBSERVATION_V1');
 assert.equal(result.status,'INCOMPLETE');
 assert.deepEqual(result.activeMarkers,['PAUSE','CONTROLLER_INSTALL_LEASE']);
 assert.deepEqual(result.controllerInstallLease,
  {state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'});
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.installationAuthorized,false);
});

test('complete read-only observation never becomes installation readiness or authorization',()=>{
 const result=summarizeIndependentCasReadOnlyObservation({
  activeMarkers:['DRAIN'],
  controllerInstallLease:{state:'HELD',ownerProcess:'ALIVE',recoveryMarker:'ABSENT'},
  files:{manifest:{status:'READ'},bundle:{module:{status:'READ'}}},
  checks:{manifestReadable:true,bundleReadable:true,hashesStable:true}
 });
 assert.equal(result.status,'COMPLETE');
 assert.deepEqual(result.activeMarkers,['DRAIN']);
 assert.equal(result.controllerInstallLease.state,'HELD');
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.installationAuthorized,false);
});

test('unknown lease state is reduced to bounded UNVERIFIED diagnostic data',()=>{
 const result=summarizeIndependentCasReadOnlyObservation({
  controllerInstallLease:{state:'RECLAIMED',ownerProcess:'pid-123',recoveryMarker:'REMOVED'},
  checks:{readable:true}
 });
 assert.deepEqual(result.controllerInstallLease,
  {state:'UNVERIFIED',ownerProcess:'UNKNOWN',recoveryMarker:'UNKNOWN'});
 assert.equal(result.status,'COMPLETE');
});

test('preflight UUID validation accepts the full four-character RFC 4122 variant group',()=>{
 const x=preflightEvent();
 assert.deepEqual(validateRefreshPreflightEvent(x),{
  operation:'writer-bundle-refresh-preimage-readonly',
  requestId:'12345678-1234-4234-8234-123456789abc',issueNumber:99,runnerName:'zgmini-pc-06'
 });
 const request=JSON.parse(x.event.issue.body);
 request.requestId='12345678-1234-4234-8234-123456789ab';
 x.event.issue.body=JSON.stringify(request);
 assert.equal(validateRefreshPreflightEvent(x),null);
});

test('existing Installer command rejects unverified Actions installation evidence',async()=>{
 const old={actions:process.env.GITHUB_ACTIONS,runner:process.env.RUNNER_NAME};
 try{process.env.GITHUB_ACTIONS='true';process.env.RUNNER_NAME='zgmini-pc-06';
  await assert.rejects(main(['--prepare-writer-refresh']),/INSTALL_OPERATOR_ONLY/);
 }finally{if(old.actions===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=old.actions;
  if(old.runner===undefined)delete process.env.RUNNER_NAME;else process.env.RUNNER_NAME=old.runner;}
});

test('historical installation inventories remain explicit and immutable',async()=>{
 const {legacyIndependentCasFiles,priorWriterCasFiles}=await import('../tools/independent-cas-install.mjs');
 assert.equal(Object.isFrozen(legacyIndependentCasFiles),true);
 assert.equal(Object.isFrozen(priorWriterCasFiles),true);
 assert.deepEqual(legacyIndependentCasFiles,[
 'tools/independent-cas-bundle-verifier.mjs','tools/independent-cas-contract.mjs','tools/independent-cas-installed-bytes.mjs','tools/independent-cas-projection.mjs','tools/independent-cas-watchdog-runtime.mjs','tools/independent-cas-intake.mjs','tools/independent-cas-watchdog-adapter.mjs','tools/independent-cas-receipt-store.mjs','tools/independent-cas-local-observation.mjs','tools/independent-cas-readonly-dispatch.mjs']);
 assert.deepEqual(priorWriterCasFiles,[...legacyIndependentCasFiles,'tools/independent-controller-b-observation.mjs']);
});

test('V1 refresh preimage inventory is independent of future deployment expansion',()=>{
 assert.equal(Object.isFrozen(currentWriterCasFiles),true);
 assert.deepEqual(currentWriterCasFiles,[...priorWriterCasFiles,
 'tools/independent-cas-writer-observation.mjs',
 'tools/independent-writer/writer-install-preimage-readonly.mjs',
 'tools/independent-writer/pc-source-readonly.mjs',
 'tools/independent-writer/fixed-readonly-bytes.mjs',
 'tools/independent-writer/preimage-manifest-contract.mjs']);
});

test('ABC activation requires its actual write/system installation scope; old readonly approvals cannot enable it',()=>{
 const a={...good(),independentControllerPolicy};assert.throws(()=>validateInstallApproval(a),/INSTALL_EXECUTION_SPEC_INVALID/);
 a.scope='OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION';
 assert.throws(()=>validateInstallApproval(a),/INSTALL_EXTERNAL_RUNTIME_PINS_INVALID/);
 a.externalRuntimeManifestPins={schema:independentRuntimeManifestPinSchema,
  controller:{schema:'ZGMINI_PC_HOST_V1',sourceSha:'1'.repeat(40),sha256:'2'.repeat(64)},
  maintenance:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'3'.repeat(40),sha256:'4'.repeat(64)}};
 assert.equal(validateInstallApproval(a).independentControllerPolicy.write,true);
 assert.throws(()=>validateInstallApproval({...a,independentControllerPolicy:{...independentControllerPolicy,arbitraryCommands:true}}));
});

const abcApproval=()=>({...good(),scope:'OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION',
 independentControllerPolicy,externalRuntimeManifestPins:{schema:independentRuntimeManifestPinSchema,
  controller:{schema:'ZGMINI_PC_HOST_V1',sourceSha:'1'.repeat(40),sha256:'2'.repeat(64)},
  maintenance:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'3'.repeat(40),sha256:'4'.repeat(64)}}});
test('A/B/C installation approval requires exact Owner-pinned external runtime manifests',()=>{
 const approval=abcApproval();assert.equal(validateInstallApproval(approval).approved,true);
 for(const mutate of [x=>delete x.externalRuntimeManifestPins,
  x=>x.externalRuntimeManifestPins.controller.sha256='z'.repeat(64),
  x=>x.externalRuntimeManifestPins.maintenance.schema='OTHER',
  x=>x.externalRuntimeManifestPins.extra=true]){
  const bad=structuredClone(approval);mutate(bad);assert.throws(()=>validateInstallApproval(bad));
 }
});
test('external runtime manifest pin preparation records exact bytes and schema identities',()=>{
 const controllerBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:'a'.repeat(40)}));
 const maintenanceBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'b'.repeat(40)}));
 assert.deepEqual(summarizeExternalRuntimeManifestPins({controllerBytes,maintenanceBytes}),{
  schema:independentRuntimeManifestPinSchema,
  controller:{schema:'ZGMINI_PC_HOST_V1',sourceSha:'a'.repeat(40),sha256:digest(controllerBytes)},
  maintenance:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'b'.repeat(40),sha256:digest(maintenanceBytes)}});
 assert.throws(()=>summarizeExternalRuntimeManifestPins({controllerBytes,maintenanceBytes:Buffer.from('{}')}));
});

 test('deployment additions use inventory membership rather than position',async()=>{
 const {deploymentAdditions}=await import('../tools/independent-cas-install.mjs');
 assert.deepEqual(deploymentAdditions(['a','b'],['b','c','a','d']),['c','d']);
 assert.deepEqual(deploymentAdditions(independentCasFiles),[]);
 assert.deepEqual(deploymentAdditions(currentWriterCasFiles),independentCasFiles.filter(p=>!currentWriterCasFiles.includes(p)));
 assert.deepEqual(deploymentAdditions(priorWriterCasFiles),independentCasFiles.filter(p=>!priorWriterCasFiles.includes(p)));
 });


test('nineteen-module refresh requires exact pinned 19-file preimage and keeps the installed scope',()=>{
 const files=Object.fromEntries(independentCasFiles.map((p,i)=>[p,(i+1).toString(16).padStart(2,'0').repeat(32)]));
 const bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasFiles.map(path=>({path,sha256:files[path]}))};
 const manifest={independentCasPolicy:{
  schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',
  enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,
  ownerId:327938088,bundleManifest:bundle,bundleManifestSha256:digest(Buffer.from(JSON.stringify(bundle))),
  receiptPathAclSha256:'f'.repeat(64)
 }};
 const approval={...abcApproval(),mode:'REFRESH_19_TO_19_CAS',
  preimageBundleManifestSha256:manifest.independentCasPolicy.bundleManifestSha256,
  preimageBundleFiles:files};
 assert.equal(validateInstallApproval(approval).mode,'REFRESH_19_TO_19_CAS');
 assert.equal(validateInstalledBundlePreimage(manifest,files,independentCasFiles,false),true);
 for(const invalid of [
  {...approval,preimageBundleFiles:{...files,extra:'0'.repeat(64)}},
  {...approval,preimageBundleFiles:Object.fromEntries(Object.entries(files).slice(1))},
  {...approval,preimageBundleFiles:{...files,[independentCasFiles[0]]:'z'.repeat(64)}}
 ])assert.throws(()=>validateInstallApproval(invalid));
 const drift={...files,[independentCasFiles[0]]:'0'.repeat(64)};
 assert.equal(validateInstalledBundlePreimage(manifest,drift,independentCasFiles,false),false);
 const altered={...manifest,independentCasPolicy:{...manifest.independentCasPolicy,
  bundleManifest:{...bundle,files:[...bundle.files].reverse()}}};
 altered.independentCasPolicy.bundleManifestSha256=digest(Buffer.from(JSON.stringify(altered.independentCasPolicy.bundleManifest)));
 assert.equal(validateInstalledBundlePreimage(altered,files,independentCasFiles,false),false);
 assert.equal(validateInstalledBundlePreimage(manifest,files,independentCasFiles,true),false);
});
test('nineteen-module refresh preparation rejects unauthenticated Actions, never permits Actions install',async()=>{
 const previous=process.env.GITHUB_ACTIONS;
 try{process.env.GITHUB_ACTIONS='true';
  await assert.rejects(main(['--prepare-current-refresh']),/INSTALL_OPERATOR_ONLY/);
 }finally{
  if(previous===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=previous;
 }
});

test('ordinary pinned B installation does not require a human approval flag',()=>{const a=good();a.approved=false;assert.equal(validateInstallApproval(a).approved,false);delete a.approved;assert.ok(validateInstallApproval(a));});

test('CAS refresh uses Node24 in both read-only host checkout and hosted receipt without effect expansion',()=>{
 const split=refreshWorkflowSource.split('  deliver-readonly-receipt:');
 assert.equal(split.length,2,'exact hosted delivery job');
 const selfhost=split[0], hosted=split[1];
 for(const retained of [
   'runs-on: ${{',
   'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
   'ref: ${{ github.sha }}',
   "github.event.issue.title == 'pc-independent-cas-refresh-preimage'"
 ])assert.ok(selfhost.includes(retained),'self-hosted contract changed: '+retained);
 assert.ok(selfhost.includes('current-bundle-refresh-preimage-readonly'));
 assert.ok(selfhost.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\",\"zgmini-seat-04\"]')"));
 assert.ok(selfhost.includes("|| fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\"]')"));
 for(const disallowed of [
   'actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
   'actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020',
   'issues: write'
 ])assert.ok(!selfhost.slice(selfhost.indexOf('  refresh-preimage-readonly:')).includes(disallowed),'self-hosted read-only scope violation: '+disallowed);
 for(const required of [
   'needs: refresh-preimage-readonly',
   'always()',
   'runs-on: ubuntu-24.04',
   'contents: read',
   'issues: write',
   'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
   'actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444',
   'persist-credentials: false',
   'ref: ${{ github.sha }}',
   "node-version: '22'",
   'package-manager-cache: false',
   'HOSTED_REPORTER_SOURCE_CHECKOUT_FAILED',
   'UNKNOWN_RECEIPT_DELIVERY_UNCONFIRMED',
   'PREFLIGHT_JOB_RESULT',
   'PREFLIGHT_JSON_BASE64'
 ])assert.ok(hosted.includes(required),'hosted receipt contract lost: '+required);
 for(const forbidden of [
   'self-hosted',
   'actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
   'actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020'
 ])assert.ok(!hosted.includes(forbidden),'hosted receipt forbidden: '+forbidden);
});

test('authenticated current 19-module preflight binds exact mode, files and provenance',()=>{
 const x=preflightEvent();const request=JSON.parse(x.event.issue.body);
 request.operation='current-bundle-refresh-preimage-readonly';x.event.issue.body=JSON.stringify(request);
 assert.equal(validateRefreshPreflightEvent(x).operation,request.operation);
 const pins={schema:independentRuntimeManifestPinSchema,
  controller:{schema:'ZGMINI_PC_HOST_V1',sourceSha:'1'.repeat(40),sha256:'2'.repeat(64)},
  maintenance:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'3'.repeat(40),sha256:'4'.repeat(64)}};
 const result={status:'UPGRADE_PREPARED',mode:'REFRESH_19_TO_19_CAS',
  receiptPathAclSha256:'a'.repeat(64),preimageManifestSha256:'b'.repeat(64),
  preimageSourceSha256:'c'.repeat(64),preimageBundleManifestSha256:'d'.repeat(64),
  preimageBundleFiles:Object.fromEntries(independentCasFiles.map(p=>[p,'f'.repeat(64)])),
  installedModuleCount:19,expectedRunnerName:'zgmini-pc-06',
  preflightRequestId:request.requestId,preflightIssueNumber:x.event.issue.number,
  sourceSha:'e'.repeat(40),expectedNewModules:[],newModulePresent:false,aclWrites:0,
  externalRuntimeManifestPins:pins,maintenancePreimage:{status:'UNVERIFIED'},
  sharedOpsAuthPreimageFiles:Object.fromEntries(sharedOpsAuthFiles.map((p,i)=>[p,i===0?null:'a'.repeat(64)]))};
 assert.equal(validateResult(result,request,x.event),result);
 const v2={...request,schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2'};
 const eventV2=structuredClone(x);eventV2.event.issue.body=JSON.stringify(v2);
 assert.equal(validateRefreshPreflightEvent(eventV2)?.expand,true);
 assert.equal(validateRefreshPreflightEvent(x)?.expand,undefined);
 const expanded={...result,sharedOpsAuthPreimageFiles:Object.fromEntries(sharedOpsAuthFilesV2.map(p=>[p,'a'.repeat(64)]))};
 assert.equal(Object.keys(validateResult(expanded,v2,eventV2.event).sharedOpsAuthPreimageFiles).length,31);
 assert.equal(Object.keys(validateResult(result,request,x.event).sharedOpsAuthPreimageFiles).length,20);
 assert.throws(()=>validateResult(expanded,request,x.event),/REFRESH_PREFLIGHT_RESULT_INVALID/);
 assert.throws(()=>validateResult(result,v2,eventV2.event),/REFRESH_PREFLIGHT_RESULT_INVALID/);
 const missing={...expanded.sharedOpsAuthPreimageFiles};delete missing[sharedOpsAuthFilesV2.at(-1)];
 for(const bad of [missing,{...expanded.sharedOpsAuthPreimageFiles,[sharedOpsAuthFilesV2.at(-1)]:'tampered'}])
  assert.throws(()=>validateResult({...expanded,sharedOpsAuthPreimageFiles:bad},v2,eventV2.event),/REFRESH_PREFLIGHT_RESULT_INVALID/);
 const {sharedOpsAuthPreimageFiles:authPins,...missingAuth}=result;
 for(const bad of [missingAuth,
  {...result,sharedOpsAuthPreimageFiles:Object.fromEntries(Object.entries(authPins).slice(1))},
  {...result,sharedOpsAuthPreimageFiles:{...authPins,extra:null}},
  {...result,sharedOpsAuthPreimageFiles:{...authPins,[sharedOpsAuthFiles[0]]:'UNKNOWN'}},
  {...result,sharedOpsAuthPreimageFiles:{...authPins,[sharedOpsAuthFiles.at(-1)]:null}}])
  assert.throws(()=>validateResult(bad,request,x.event),/REFRESH_PREFLIGHT_RESULT_INVALID/);

 for(const bad of [{...result,mode:'UPGRADE_16_TO_19_CAS_WITH_WRITER_A'},
  {...result,installedModuleCount:16},{...result,expectedNewModules:['unexpected']},
  {...result,preimageBundleFiles:Object.fromEntries(Object.entries(result.preimageBundleFiles).slice(1))},
  {...result,preflightIssueNumber:100},{...result,aclWrites:1}]){
  assert.throws(()=>validateResult(bad,request,x.event),/REFRESH_PREFLIGHT_RESULT_INVALID/);
 }
 assert.throws(()=>validateResult(result,{...request,operation:'writer-bundle-refresh-preimage-readonly'},x.event),/REFRESH_PREFLIGHT_RESULT_INVALID/);
 x.env.GITHUB_RUN_ATTEMPT='2';assert.equal(validateRefreshPreflightEvent(x),null);
 assert.match(refreshWorkflowSource,/--prepare-current-refresh/);
 assert.doesNotMatch(refreshWorkflowSource,/--apply/);
});

test('target install evidence SHA validation is explicit and bounded',async()=>{
 const {isValidTargetInstallSha}=await import('../tools/independent-cas-install.mjs');
 assert.equal(isValidTargetInstallSha('a'.repeat(40)),true);
 assert.equal(isValidTargetInstallSha('A'.repeat(40)),false);
 assert.equal(isValidTargetInstallSha('a'.repeat(39)),false);
 assert.equal(isValidTargetInstallSha('a'.repeat(64)),false);
 assert.equal(isValidTargetInstallSha(null),false);
});
test('target-bound read-only preflight requires a UUID target and projects only fixed request evidence',()=>{
 const x=preflightEvent();const request=JSON.parse(x.event.issue.body);
 request.operation='independent-cas-read-only-observation';
 request.targetRequestId='22345678-1234-4234-8234-123456789abc';
 x.event.issue.body=JSON.stringify(request);
 assert.equal(validateRefreshPreflightEvent(x).targetRequestId,request.targetRequestId);
 const bad={...x,event:structuredClone(x.event)};
 const invalid=JSON.parse(bad.event.issue.body);invalid.targetRequestId='../outside';
 bad.event.issue.body=JSON.stringify(invalid);
 assert.equal(validateRefreshPreflightEvent(bad),null);
 const wrong={...x,event:structuredClone(x.event)};
 const wrongRequest=JSON.parse(wrong.event.issue.body);wrongRequest.operation='current-bundle-refresh-preimage-readonly';
 wrong.event.issue.body=JSON.stringify(wrongRequest);
 assert.equal(validateRefreshPreflightEvent(wrong),null);
});
test('current refresh maintenance preimage is exact, stable and bounded',async()=>{
 const {collectMaintenancePreimage}=await import('../tools/independent-cas-install.mjs');
 const {validMaintenancePreimage}=await import('../tools/independent-cas-refresh-preflight-report.mjs');
 const pins={maintenance:{sourceSha:'1'.repeat(40),sha256:'2'.repeat(64)}};
 const runtimeSha256=Object.fromEntries(['maintenance-contract.mjs','maintenance-apply.mjs',
  'maintenance-agent.mjs','maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs',
  'source-bundle-register.mjs'].map(n=>['tools/'+n,'3'.repeat(64)]));
 const bytes={sourceSha:pins.maintenance.sourceSha,manifestSha256:pins.maintenance.sha256,
  startupSha256:'4'.repeat(64),runtimeSha256,maintenanceFilesVerified:true,startupHashVerified:true};
 const base={pins,inspect:()=>bytes,readPins:()=>pins,readMarkers:()=>[]};
 const result=collectMaintenancePreimage(base);
 assert.equal(result.status,'VERIFIED');
 assert.equal(validMaintenancePreimage(result,pins),true);
 assert.equal(validMaintenancePreimage({...result,activeMarkers:['CONTROLLER_INSTALL_LEASE']},pins),true);
 assert.equal(validMaintenancePreimage({...result,activeMarkers:['C:/private']},pins),false);
 assert.equal(validMaintenancePreimage({...result,manifestSha256:'a'.repeat(64)},pins),false);
 assert.equal(validMaintenancePreimage({...result,runtimeSha256:{...runtimeSha256,extra:'3'.repeat(64)}},pins),false);
 assert.equal(validMaintenancePreimage({...result,runtimeSha256:{}},pins),false);
 assert.equal(validMaintenancePreimage({status:'UNVERIFIED'},pins),true);
 assert.equal(validMaintenancePreimage({status:'UNVERIFIED',raw:'private'},pins),false);
 let count=0;
 assert.deepEqual(collectMaintenancePreimage({...base,readMarkers:()=>++count===1?[]:['DRAIN']}),{status:'UNVERIFIED'});
 assert.deepEqual(collectMaintenancePreimage({...base,readPins:()=>({maintenance:{...pins.maintenance,sha256:'f'.repeat(64)}})}),{status:'UNVERIFIED'});
 assert.deepEqual(collectMaintenancePreimage({...base,inspect:()=>({...bytes,startupHashVerified:false})}),{status:'UNVERIFIED'});
 assert.deepEqual(collectMaintenancePreimage({...base,readMarkers:()=>{throw Error('denied');}}),{status:'UNVERIFIED'});
});

import {summarizeAdmissionObservation} from '../tools/independent-cas-install.mjs';
test('target admission observation distinguishes absent malformed matching and foreign claims without mutation',()=>{
 const id='12345678-1234-4234-8234-123456789abc';
 const owner={schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_V1',requestId:id,pid:42,targetSourceSha:'a'.repeat(40),approvalSha256:'b'.repeat(64)};
 const file=o=>{const bytes=Buffer.from(JSON.stringify(o));return {status:'READ',bytes,sha256:digest(bytes)};};
 assert.equal(summarizeAdmissionObservation('ABSENT',{status:'ABSENT'},id,()=>{throw Error('unexpected');}).targetMatches,null);
 assert.equal(summarizeAdmissionObservation('PRESENT',file({}),id,()=>true).requestId,null);
 assert.equal(summarizeAdmissionObservation('PRESENT',file(owner),id,()=>false).pidState,'DEAD');
 assert.equal(summarizeAdmissionObservation('PRESENT',file(owner),id,()=>true).targetMatches,true);
 assert.equal(summarizeAdmissionObservation('PRESENT',file({...owner,requestId:'22345678-1234-4234-8234-123456789abc'}),id,()=>true).targetMatches,false);
 assert.match(refreshWorkflowSource,/runs-on:.*targetRequestId.*zgmini-seat-04/);
});

import {verifyApprovedSourceFiles,runtimeReady} from '../tools/independent-cas-install.mjs';
import {createHash as stabilityHash} from 'node:crypto';
test('refresh source verification batches tree lookup and rejects source or worktree drift',()=>{
 const bytes=Buffer.from('source'),blob='a'.repeat(40),sha='b'.repeat(40),rel='tools/example.mjs';
 const approval={sourceSha:sha,files:{[rel]:stabilityHash('sha256').update(bytes).digest('hex')}};
 const calls=[];
 const run=args=>{calls.push(args);if(args[0]==='ls-tree')return Buffer.from('100644 blob '+blob+'\t'+rel+'\0');if(args[0]==='show')return bytes;if(args[0]==='hash-object')return Buffer.from(blob+'\n');throw Error('unexpected');};
 verifyApprovedSourceFiles(approval,run);
 assert.equal(calls.length,3);
 assert.throws(()=>verifyApprovedSourceFiles(approval,args=>args[0]==='show'?Buffer.from('changed'):run(args)),/INSTALL_SOURCE_HASH_MISMATCH/);
 assert.throws(()=>verifyApprovedSourceFiles(approval,args=>args[0]==='hash-object'?Buffer.from('c'.repeat(40)):run(args)),/INSTALL_SOURCE_HASH_MISMATCH/);
 assert.throws(()=>verifyApprovedSourceFiles(approval,args=>args[0]==='ls-tree'?Buffer.alloc(0):run(args)),/INSTALL_SOURCE_HASH_MISMATCH/);
});
test('runtime readiness preserves freshness, process identity and both standby requirements',()=>{
 const now=Date.parse('2026-12-20T00:00:00Z'),owner={pid:123},status={pid:123,state:'HEALTHY',standbyReadyCount:2,at:new Date(now-1000).toISOString()};
 assert.equal(runtimeReady(owner,status,()=>true,now),true);
 for(const patch of [{pid:124},{state:'DEGRADED'},{standbyReadyCount:1},{at:new Date(now-60000).toISOString()},{at:new Date(now+1).toISOString()}])assert.equal(runtimeReady(owner,{...status,...patch},()=>true,now),false);
 assert.equal(runtimeReady(owner,status,()=>false,now),false);
});

 test('current refresh reads exactly Core and Korea approvals from Git and rejects invalid scope',async()=>{
 const {readCurrentRefreshTaskPreimages}=await import('../tools/independent-cas-install.mjs');
 const {requireCurrentProtection}=await import('../watchdog-b/upgrade.mjs');
 const core='ZGMINI-PC-Local-Core',korea='ZGMINI-PC-Local-Korea',host='E:/ZGmini/automation/pc-control/host.json';
 const pins={[core]:{historicalSha256:'a'.repeat(64),currentSha256:'b'.repeat(64)},[korea]:{historicalSha256:'c'.repeat(64),currentSha256:'f'.repeat(64)}};
 const approval={mode:'REFRESH_19_TO_19_CAS',approvedTaskPreimages:pins};
 const read=a=>readCurrentRefreshTaskPreimages(args=>{assert.deepEqual(args,['show','HEAD:approvals/independent-cas-task-preimages/8503-20261224.json']);return Buffer.from(JSON.stringify(a));});
 assert.deepEqual(read(approval),pins);
 for(const p of [undefined,{}, {[core]:pins[core]}, {...pins,unknown:pins[core]}, {...pins,[korea]:{...pins[korea],currentSha256:'bad'}}, {...pins,[core]:{...pins[core],currentSha256:'bad'}}])assert.throws(()=>read({...approval,approvedTaskPreimages:p}),/INSTALL_TASK_PREIMAGE_INVALID/);
 const historical={[core]:'a'.repeat(64),[korea]:'c'.repeat(64),[host]:'d'.repeat(64)};
 const current={...historical,[core]:'b'.repeat(64),[korea]:'f'.repeat(64),'ZGMINI-PC-Iran-Progress-R13':'APPROVED_RETIRED_ABSENT'};
 assert.equal(requireCurrentProtection({historical,current,approvedTaskPreimages:read(approval)}),true);
 for(const patch of [{[core]:'e'.repeat(64)},{[korea]:'e'.repeat(64)}])assert.throws(()=>requireCurrentProtection({historical,current:{...current,...patch},approvedTaskPreimages:pins}),/WATCHDOG_B_CORE_KOREA_TASK_DRIFT/);
 });

test('task protection observation exposes only fixed digests and never grants authority',async()=>{
 const {observeTaskProtection}=await import('../tools/independent-cas-install.mjs');
 const {validTaskProtectionObservation}=await import('../tools/independent-cas-refresh-preflight-report.mjs');
 const core='ZGMINI-PC-Local-Core',korea='ZGMINI-PC-Local-Korea';
 const historical={[core]:'a'.repeat(64),[korea]:'b'.repeat(64),private:'not returned'};
 const current={[core]:'c'.repeat(64),[korea]:'d'.repeat(64)};
 const approved={[core]:{historicalSha256:'a'.repeat(64),currentSha256:'e'.repeat(64)}};
 const v=observeTaskProtection(historical,current,approved);
 assert.equal(validTaskProtectionObservation(v),true);
 assert.equal(v.tasks[core].currentSha256,current[core]);
 assert.equal(v.tasks[core].approvedCurrentSha256,approved[core].currentSha256);
 assert.equal(v.tasks[korea].approvedCurrentSha256,null);
 assert.equal(JSON.stringify(v).includes('not returned'),false);
 assert.equal(validTaskProtectionObservation({...v,executionAuthorized:true}),false);
 assert.equal(validTaskProtectionObservation({status:'UNAVAILABLE'}),true);
 assert.equal(validTaskProtectionObservation({status:'UNAVAILABLE',tasks:v.tasks}),false);
 assert.throws(()=>observeTaskProtection(historical,{...current,[core]:'bad'},approved),/INSTALL_TASK_PREIMAGE_INVALID/);
});

test('8503 preflight stage maps native errors without exposing command output',async()=>{
 const {preflightStage}=await import('../tools/independent-cas-install.mjs');
 for(const code of ['INSTALL_GUARDIAN_PROBE_FAILED','INSTALL_PROTECTION_QUERY_FAILED','INSTALL_TASK_PREIMAGE_READ_FAILED','INSTALL_BUNDLE_PREIMAGE_READ_FAILED']){
  assert.throws(()=>preflightStage(code,()=>{throw Object.assign(Error('private command output'),{status:1});}),e=>e.code===code&&e.message===code);
 }
 assert.throws(()=>preflightStage('INSTALL_PROTECTION_QUERY_FAILED',()=>{throw Object.assign(Error('known'),{code:'WATCHDOG_IRAN_TASK_REAPPEARED'});}),{code:'WATCHDOG_IRAN_TASK_REAPPEARED'});
 assert.equal(preflightStage('INSTALL_PROTECTION_QUERY_FAILED',()=>42),42);
});

test('8503 install approval preserves Core-only compatibility and accepts exact Korea pin',()=>{
 const core='ZGMINI-PC-Local-Core',korea='ZGMINI-PC-Local-Korea';
 const pair={historicalSha256:'a'.repeat(64),currentSha256:'b'.repeat(64)};
 const approval={...abcApproval(),mode:'REFRESH_19_TO_19_CAS',preimageBundleManifestSha256:'c'.repeat(64),preimageBundleFiles:Object.fromEntries(independentCasFiles.map(p=>[p,'d'.repeat(64)]))};
 for(const pins of [{[core]:pair},{[core]:pair,[korea]:pair}])assert.equal(validateInstallApproval({...approval,approvedTaskPreimages:pins}).approved,true);
 for(const pins of [{},{[korea]:pair},{[core]:pair,unknown:pair},{[core]:pair,[korea]:{...pair,currentSha256:'bad'}},{[core]:pair,[korea]:{...pair,extra:true}}])assert.throws(()=>validateInstallApproval({...approval,approvedTaskPreimages:pins}),/INSTALL_TASK_PREIMAGE_INVALID/);
});
