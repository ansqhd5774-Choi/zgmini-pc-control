// Historical two-PC workflow assertions use immutable fixtures; current topology is tested in single-operating-pc.test.mjs.
import './w04-3409-source-preflight-readonly.test.mjs';
import './w06-fixed-receipt-readonly.test.mjs';
import './active-task-action-fingerprint-readonly.test.mjs';
import './w04-3516-archive-receipt-readonly.test.mjs';
import test from 'node:test';
// Source-only fixed orphan Owner CAS hashes, no operational effect.
import './supervisor-orphan-owner-preimage-readonly.test.mjs';
// The existing A job may compare only its OWN process env to pinned old Owner bytes.
import './supervisor-orphan-runner-self-nonce-readonly.test.mjs';
// Two private Win32 WMI birth samples, pinned old Owner CAS and sanitized A summary.
import './supervisor-orphan-six-birth-bound-readonly.test.mjs';
// Existing inventory CI owns this fixed, operating-only orphan seat proof.
import './supervisor-orphan-seat-readonly.test.mjs';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspectTask, TASK} from '../tools/marketparquet-task-source-readonly.mjs';
import {safeRuntimeSignals} from '../tools/automation-status.mjs';
import {inspectCiControllerBReceiverReadOnly,inspectCiControllerBPolicyCasReadonly} from '../tools/pc-process-inventory-readonly.mjs';
import assert from 'node:assert/strict';
import {classifyInstalledReconciliationProof,main as maintenanceRecoveryMain} from '../tools/maintenance-recovery.mjs';
import {processInventoryExitCode,authenticateProcess,collect,sanitizeProbe,sanitizeMaintenanceStatus,project2960MaintenanceStatus,project3409MaintenanceStatus,compact3409ProcessResult,projectEr1PostcheckLinkReadonly,assess3409OriginalLeaseLineage,project3516MaintenanceStatus,compact3516ProcessResult,assess3516OriginalLeaseLineage,project4938MaintenanceStatus,compact4938ProcessResult,assess4938OriginalLeaseLineage,project3409PauseWindows,compare2960ProtectedBaseline,classify2960ProtectionDifference,assess2960OriginalLeaseLineage,compact2960ProcessResult,projectD05WriterCheckpoint,compactD05WriterResult,inspectD05PrivateFinalReceiptReadonly,classify996LeaseCorrelation,inspect996LeaseCorrelation,classify1501LeaseCorrelation,inspect1501LeaseCorrelation,classify1501RecoveryCheckpoint,classify1841RecoveryCheckpoint,summarize2094StageStatus,inspect2094StageReadonly,collect2094HistoricalStageReadonly,project2505RecoveryReadonly,inspect2505RecoveryReadonly,inspect2505RecoveryByteProof,collect2505HistoricalRecoveryReadonly,project2505WriterSourceOnlyDelta,inspect1841LeaseCorrelation,inspectW052821RecoveryCasReadonly,inspectW052821CheckoutReadonly,collectW052821RecoveryReadonly,classifyW052821OwnerPidChronology,sanitizeW05OperatorTopologyProbe,collectW05OperatorTopology,w05OperatorTopologyText,projectObservedProviderHosts,classify1501BacklogBytes,inspect1501BacklogReadonly,sanitizeRuntimeSignals,sanitizeDedicatedRunnerEvidence,projectTargetEndpointStatus,serializeProcessResult,toText,projectMaintenanceReceiverReadonly,collectMaintenanceReceiverReadonly,project6128RefreshReadback,projectWatchdog6199OutcomeReadonly,isWatchdog6199TargetRunner,SCHEMA,TITLE,ROLE_OPERATION,collectMarketTaskAndLegacyGmhReadonly}
 from '../tools/pc-process-inventory-readonly.mjs';
import {inspect3160RecoveryCasReadonly,inspectGenericRecoveryCasReadonly,inspectPreSwitchProtectionReadonly,inspectSuccessfulProtectionHistoryReadonly,inspect5667WriterOverlapReadonly} from '../tools/pc-process-inventory-readonly.mjs';
import {inspect3160RollbackPreflightReadonly} from '../tools/pc-process-inventory-readonly.mjs';
import {projectCnnSidecarStaticGuard} from '../tools/pc-process-inventory-readonly.mjs';
import {inspectR3WatchdogPreimageReadonly} from '../tools/pc-process-inventory-readonly.mjs';
import {classifyR3RunnerWmiRows,inspectR3RunnerWmiReadonly} from '../tools/pc-process-inventory-readonly.mjs';
import {assessR4StandbyRuntimeSnapshot,inspectR4StandbyRuntimeReadonly} from '../tools/pc-process-inventory-readonly.mjs';
import {assessR5StandbyRuntimeSnapshot,inspectR5StandbyRuntimeReadonly} from '../tools/pc-process-inventory-readonly.mjs';
import {assessR6StandbyRuntimeSnapshot,inspectR6StandbyRuntimeReadonly} from '../tools/pc-process-inventory-readonly.mjs';
import {inspect4834FirstFailReadonly} from '../tools/pc-process-inventory-readonly.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
function event(role='operating'){
 const request={schema:SCHEMA,operation:ROLE_OPERATION,role,
  requestId:'2d605c34-939e-43e4-8ca1-58d678bf3862'};
 return {action:'opened',repository:{full_name:REPO,private:true},
  issue:{number:2001,user:{login:'ansqhd5774-Choi'},title:TITLE,
   body:JSON.stringify(request)}};
}
const env={GITHUB_REPOSITORY:REPO,GITHUB_ACTOR:'ansqhd5774-Choi',
 GITHUB_EVENT_NAME:'issues',GITHUB_RUN_ID:'43110000000',GITHUB_RUN_ATTEMPT:'1'};

test('generic recovery CAS probe admits only the exact operating scope and original request ID',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const id='pc-update-12345678-1234-4234-8234-123456789abc';
 const body={...raw,probe:'installed-recovery-cas-readonly',recoveryRequestId:id};
 const scoped=x=>({...e,issue:{...e.issue,body:JSON.stringify(x)}});
 assert.equal(authenticateProcess(scoped(body),env,'operating').genericRecoveryCasRequestId,id);
 assert.throws(()=>authenticateProcess(scoped(body),env,'handoff'));
 for(const bad of [{...body,recoveryRequestId:'../../private'},
  {...body,recoveryRequestId:id+'/other'},{...body,path:'E:/private'},
  {...body,recoveryRequestId:undefined},{...body,probe:'other-probe'}])
  assert.throws(()=>authenticateProcess(scoped(bad),env,'operating'));
 assert.equal(authenticateProcess(e,env,'operating').genericRecoveryCasRequestId,undefined);
});
test('generic recovery CAS observes only authenticated original lineage and stable fixed bytes',()=>{
 const id='pc-update-12345678-1234-4234-8234-123456789abc';
 const target='a'.repeat(40),prior='b'.repeat(40),nonce='11111111-2222-3333-4444-555555555555';
 const ledger={requestId:id,issueNumber:300,postIssueNumber:301,targetSha:target,installedShaBefore:prior,
  status:'RECOVERY_REQUIRED',phase:'RECOVERY_REQUIRED',code:'POSTCHECK_OUTCOME_UNKNOWN',
  firstFail:'POSTCHECK_PENDING',updatedAt:'2026-12-02T12:00:01Z'};
 const owner={pid:123,nonce,at:'2026-12-02T12:00:00Z'};
 const marker={requestOwnerPid:123,nonce,at:'2026-12-02T12:00:01Z'};
 const values={ledger,owner,marker,backlog:{schema:'ZGMINI_PC_BACKLOG_V1',requestId:id},
  snapshot:{controllerSourceSha:prior},protection:{protected:true},writer:{fixture:'private fixture'},
  approved:{fixture:'original package'}};
 const keyOf=p=>{
  p=p.replaceAll('\\','/');
  if(p.includes('/approved/'))return 'approved';
  if(p.includes('/ledger/'))return 'ledger';
  if(p.includes('/backlog/'))return 'backlog';
  if(p.endsWith('/owner.json'))return 'owner';
  if(p.endsWith('/RECOVERY_REQUIRED.json'))return 'marker';
  if(p.endsWith('/snapshot/host.json'))return 'snapshot';
  if(p.endsWith('/PROTECTED_BEFORE.json'))return 'protection';
  if(p.endsWith('/pc-writer/config.json'))return 'writer';
  throw Error('unexpected path');
 };
 const original={actor:'ansqhd5774-Choi',issueNumber:300,
  issue:{requestId:id,operation:'controller-update',controlRepository:REPO,targetControllerSha:target},
  manifest:{installedSha:prior,targetSha:target}};
 const run=({change=null,drift=null,alive=false,pkg=original}={})=>{
  const reads={};
  return inspectGenericRecoveryCasReadonly(id,{
   loadPackage:()=>pkg,ownerAliveProbe:()=>alive,
   readBytes:p=>{
    const k=keyOf(p);reads[k]=(reads[k]??0)+1;
    const value=change?.[k]??values[k];
    return {ok:true,bytes:Buffer.from(JSON.stringify(drift===k&&reads[k]>1?{changed:true}:value))};
   }
  });
 };
 const result=run();
 assert.equal(result.status,'OBSERVED');
 assert.equal(result.recoveryEligible,false);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.ledgerUpdatedAt,ledger.updatedAt);
 assert.equal(Object.keys(result.casDigests).length,7);
 assert.ok(Object.values(result.casDigests).every(v=>/^[a-f0-9]{64}$/.test(v)));
 assert.ok(!JSON.stringify(result).includes('private fixture'));
 for(const drift of Object.keys(values))assert.equal(run({drift}).casDigests,null,drift);
 for(const change of [{ledger:{...ledger,issueNumber:302}},{ledger:{...ledger,code:'WRONG'}},
  {owner:{...owner,requestId:'wrong'}},{marker:{...marker,nonce:'wrong'}},
  {snapshot:{controllerSourceSha:target}},{backlog:{...values.backlog,requestId:'wrong'}}])
  assert.equal(run({change}).casDigests,null);
 assert.equal(run({alive:true}).casDigests,null);
 assert.equal(run({alive:null}).casDigests,null);
 assert.equal(run({pkg:{...original,actor:'other'}}).casDigests,null);
 assert.equal(run({pkg:{...original,manifest:{...original.manifest,targetSha:prior}}}).casDigests,null);
});

test('6128 fixed receipt probe is admitted only for the exact operating read-only scope',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,
  probe:'watchdog-6128-refresh-cas-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').watchdog6128RefreshCasReadonly,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const probe of ['watchdog-6128-refresh-cas-readonly;cmd','watchdog-6128-refresh-cas-readonly-other'])
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...raw,probe})}},env,'operating'));
 assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,
  body:JSON.stringify({...JSON.parse(scoped.issue.body),path:'E:/private'})}},env,'operating'));
});

test('6128 local receipt projection binds exact CAS and maintenance request identities',()=>{
 const casClaim={schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',
  requestId:'61280000-0000-4000-8000-202612060004',issueNumber:6180,
  status:'RUNNING',code:'REQUEST_CLAIMED',at:'2026-12-06T14:20:00.000Z',executionAuthorized:false};
 const casResult={schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',
  requestId:'61280000-0000-4000-8000-202612060004',issueNumber:6180,
  status:'PASS',code:'READONLY_CAS_OBSERVED',at:'2026-12-06T14:20:06.000Z',executionAuthorized:false};
 const ledger={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',
  requestId:'61280000-0000-4000-8000-202612060002',issueNumber:6175,actor:'ansqhd5774-Choi',
  bodyDigest:'3c7c636c373e58d2a2f321b1d7e70a7bd6669493d5d1135d5fd5335c69dc4aa4',
  fingerprint:'b868468771bb5138b959cfc1f8327a9d15c43439d771baf813c17ca0ce8affd2',
  targetControllerSha:null,targetWatchdogSourceSha:'3fba859d360d46610337cd93a993d907a0e9d7ee',
  watchdogManifestSha256:'86c7671ad4b969896787b6d909ff0064863cfc93463e421429391ddace581e89',
  status:'RUNNING',createdAt:'2026-12-06T14:21:00.000Z',result:null,
  progressReceiptStatus:'POSTED'};
 const receiver={status:'LISTENING',at:'2026-12-06T14:21:01.000Z',
  results:[{issueNumber:6175,status:'BLOCKED',code:'WATCHDOG_REFRESH_RECEIVER_ORIGIN_UNVERIFIED',executionStarted:false}]};
 const projected=project6128RefreshReadback({casClaim,casResult,maintenanceLedger:ledger,receiverStatus:receiver});
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.watchdogCas.status,'PASS');
 assert.equal(projected.watchdogCas.code,'READONLY_CAS_OBSERVED');
 assert.equal(projected.maintenanceRequest.status,'RUNNING');
 assert.equal(projected.maintenanceRequest.progressReceiptStatus,'POSTED');
 assert.equal(projected.receiverPoll.requestResult.status,'BLOCKED');
 assert.equal(projected.receiverPoll.requestResult.code,'WATCHDOG_REFRESH_RECEIVER_ORIGIN_UNVERIFIED');
 assert.equal(projected.operationalWrites,0);
 assert.equal(projected.providerCalls,0);
 assert.equal(projected.d1Writes,0);
 assert.equal(JSON.stringify(projected).includes('ansqhd5774-Choi'),false);
 assert.equal(JSON.stringify(projected).includes('E:/ZGmini'),false);
 assert.equal(JSON.stringify(projected).includes('bodyDigest'),false);
});

test('#6390 exact 6128 observation exits normally without promoting blocked maintenance',()=>{
 const p=project6128RefreshReadback({receiverStatus:{status:'LISTENING',at:'2026-12-06T14:21:01.000Z',results:[{issueNumber:6175,status:'BLOCKED',code:'WATCHDOG_REFRESH_REQUEST_BINDING_INVALID',executionStarted:false}]}});
 const result={role:'operating',status:p.status,code:p.code,watchdog6128RefreshCas:p};
 const ctx={watchdog6128RefreshCasReadonly:true};
 assert.equal(processInventoryExitCode(result,ctx),0);
 assert.equal(result.status,'READ_ONLY_OBSERVED');
 assert.equal(p.receiverPoll.requestResult.status,'BLOCKED');
 assert.equal(processInventoryExitCode(result,{}),2);
 assert.equal(processInventoryExitCode({...result,role:'handoff'},ctx),2);
 for(const status of ['PARTIAL','STATE_UNKNOWN','BLOCKED'])assert.equal(processInventoryExitCode({...result,status},ctx),2);
 assert.equal(processInventoryExitCode({...result,code:'OTHER'},ctx),2);
 for(const key of ['watchdogCas','maintenanceRequest','installJournal','receiverPoll']){
  assert.equal(processInventoryExitCode({...result,watchdog6128RefreshCas:{...p,[key]:{status:'STATE_UNKNOWN'}}},ctx),2);
 }
 assert.equal(processInventoryExitCode({...result,watchdog6128RefreshCas:{...p,operationalWrites:1}},ctx),2);
 assert.equal(processInventoryExitCode({status:'PASS'},{}),0);
});
test('6128 local receipt projection does not promote missing or mismatched claims',()=>{
 const absent=project6128RefreshReadback({});
 assert.equal(absent.watchdogCas.status,'NOT_CLAIMED');
 const malformed=project6128RefreshReadback({casClaim:{requestId:'wrong'}});
 assert.equal(malformed.watchdogCas.status,'STATE_UNKNOWN');
 const wrongId=project6128RefreshReadback({
  casClaim:{schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',requestId:'wrong',issueNumber:6180,
   status:'RUNNING',code:'REQUEST_CLAIMED',at:'2026-12-06T14:20:00.000Z',executionAuthorized:false}
 });
 assert.equal(wrongId.watchdogCas.code,'CAS_RECEIPT_IDENTITY_OR_SHAPE_INVALID');
 const ledger={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',
  requestId:'61280000-0000-4000-8000-202612060002',issueNumber:6175,actor:'ansqhd5774-Choi',
  bodyDigest:'wrong',fingerprint:'wrong',targetControllerSha:null,
  targetWatchdogSourceSha:'3fba859d360d46610337cd93a993d907a0e9d7ee',
  watchdogManifestSha256:'86c7671ad4b969896787b6d909ff0064863cfc93463e421429391ddace581e89',
  status:'RUNNING',createdAt:'2026-12-06T14:21:00.000Z',result:null};
 assert.equal(project6128RefreshReadback({maintenanceLedger:ledger}).maintenanceRequest.code,
  'MAINTENANCE_LEDGER_IDENTITY_INVALID');
});

test('maintenance receiver probe admits only a fixed operating read-only request',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,
  probe:'maintenance-receiver-readonly'})}};
 const admitted=authenticateProcess(scoped,env,'operating');
 assert.equal(admitted.maintenanceReceiverReadonly,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const probe of ['maintenance-receiver-readonly;cmd','maintenance-receiver-readonly-other']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...raw,probe})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,
  body:JSON.stringify({...JSON.parse(scoped.issue.body),path:'E:/private'})}},env,'operating'));
});

test('maintenance receiver projection is fixed, minimal and under atomic result budget',()=>{
 const projected=projectMaintenanceReceiverReadonly({
  observedAt:'2026-12-01T00:00:00.000Z',
  maintenanceSourceSha:'a'.repeat(40),maintenanceFilesVerified:true,
  installLock:{held:true,recoveryRequired:true},receiverStatus:'LISTENING',
  maintenanceState:'HEALTHY',automationState:'PARTIAL_OR_UNVERIFIED',
  runtimeState:'HEALTHY',actualControllerSha:'b'.repeat(40),
  controllerFilesVerified:true,workflowState:'active',
  commandLine:'MUST_NOT_APPEAR',secret:'MUST_NOT_APPEAR'
 });
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.maintenanceSourceSha,'a'.repeat(40));
 assert.equal(projected.receiverStatus,'LISTENING');
 assert.equal(projected.receiverFresh,true);
 assert.equal(projected.installLockHeld,true);
 assert.equal(projected.installLockRecoveryRequired,true);
 assert.equal(projected.operationalWrites,0);
 assert.equal(projected.d1Writes,0);
 assert.equal('secret' in projected,false);
 assert.equal('commandLine' in projected,false);
 assert.ok(Buffer.byteLength(JSON.stringify(projected))<32768);
 const unknown=projectMaintenanceReceiverReadonly({
  maintenanceSourceSha:null,maintenanceFilesVerified:false,
  installLock:{held:null,recoveryRequired:null}
 });
 assert.equal(unknown.status,'STATE_UNKNOWN');
});

test('receiver collector projects raw maintenance state exactly once, preserving lock readback',()=>{
 const raw={observedAt:'2026-12-02T00:05:00.000Z',
  maintenanceSourceSha:'a'.repeat(40),maintenanceFilesVerified:true,
  installLock:{held:false,recoveryRequired:false},receiverStatus:'LISTENING',
  maintenanceState:'HEALTHY',runtimeState:'HEALTHY',
  actualControllerSha:'b'.repeat(40),controllerFilesVerified:true,
  workflowState:'active'};
 const observed=collectMaintenanceReceiverReadonly((args,options)=>{
  assert.deepEqual(args,[]);assert.deepEqual(options,{localOnly:false});return raw;
 });
 assert.equal(observed.status,'READ_ONLY_OBSERVED');
 assert.equal(observed.installLockReadbackVerified,true);
 assert.equal(observed.installLockHeld,false);
 assert.equal(observed.installLockRecoveryRequired,false);
 assert.equal(observed.receiverStatus,'LISTENING');
 assert.equal(observed.receiverFresh,true);
 assert.equal(observed.observedAtUtc,'2026-12-02T00:05:00.000Z');
 const formerlyDoubleSanitized=projectMaintenanceReceiverReadonly(sanitizeMaintenanceStatus(raw));
 assert.equal(formerlyDoubleSanitized.status,'STATE_UNKNOWN');
 assert.equal(formerlyDoubleSanitized.installLockReadbackVerified,false);
 const failed=collectMaintenanceReceiverReadonly(()=>{throw Error('unavailable');});
 assert.equal(failed.status,'STATE_UNKNOWN');
 assert.equal(failed.installLockReadbackVerified,false);
 assert.equal(failed.operationalWrites,0);
});

test('Public Owner Issue reaches fixed process read-only admission only with owner IDs and main',()=>{
 const e=event(),ownerEvent={...e,repository:{full_name:REPO,private:false,id:1442936296,
  owner:{id:327938088}},sender:{login:'ansqhd5774-Choi',id:327938088},
  issue:{...e.issue,user:{login:'ansqhd5774-Choi',id:327938088}}};
 const publicEnv={...env,GITHUB_REF:'refs/heads/main'};
 assert.equal(authenticateProcess(ownerEvent,publicEnv,'operating').role,'operating');
 const forged=structuredClone(ownerEvent);forged.sender.id=1;
 assert.throws(()=>authenticateProcess(forged,publicEnv,'operating'));
 assert.throws(()=>authenticateProcess(ownerEvent,{...publicEnv,GITHUB_REF:'refs/heads/feature'},'operating'));
});
test('W06 fixed task cadence scope accepts operating-only request and no arbitrary args',()=>{
 const original=event(),body=JSON.parse(original.issue.body);
 const scoped={...original,issue:{...original.issue,body:JSON.stringify({...body,
  probe:'w06-cnn-task-cadence-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').w06TaskCadence,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const bad of ['w06-cnn-task-cadence-readonly;cmd',
  'w06-cnn-task-cadence-list-all']){
  const altered={...scoped,issue:{...scoped.issue,body:JSON.stringify({...body,probe:bad})}};
  assert.throws(()=>authenticateProcess(altered,env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,
  body:JSON.stringify({...body,probe:'w06-cnn-task-cadence-readonly',
   taskName:'SECRET'})}},env,'operating'));
});
test('W06 fixed historical receipt inventory admits only exact operating probe',()=>{
 const e=event(),raw=JSON.parse(e.issue.body),probe='w06-fixed-receipt-readonly';
 const request=(extra={})=>({...e,issue:{...e.issue,body:JSON.stringify({...raw,probe,...extra})}});
 assert.equal(authenticateProcess(request(),env,'operating').w06FixedReceiptReadonly,true);
 assert.equal(authenticateProcess(e,env,'operating').w06FixedReceiptReadonly,undefined);
 assert.throws(()=>authenticateProcess(request(),env,'handoff'));
 for(const extra of [{probe:probe+';cmd'},{probe:'w06-any-receipt-readonly'},{path:'E:/private'},{jobId:'arbitrary'},{originalRequestId:'arbitrary'}])
  assert.throws(()=>authenticateProcess(request(extra),env,'operating'));
 const fixed={status:'STATE_UNKNOWN',code:'W06_FIXED_RECEIPTS_UNVERIFIED',cases:[],operationalWrites:0};
 const result={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',w06FixedReceipt:fixed};
 assert.deepEqual(JSON.parse(serializeProcessResult(result)).w06FixedReceipt,fixed);
 assert.ok(toText(result).includes('w06FixedReceipt='+JSON.stringify(fixed)));
});
test('exact read-only schema, owner, roles and run provenance',()=>{
 assert.equal(authenticateProcess(event(),env,'operating').role,'operating');
 assert.equal(authenticateProcess(event('handoff'),env,'handoff').role,'handoff');
 for(const role of ['operating','handoff']){
  const e=event(role),b=JSON.parse(e.issue.body);
  for(const prop of ['cmd','path','script','token','operationWrites']){
   assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
    body:JSON.stringify({...b,[prop]:'not-allowed'})}},env,role));
  }
 }
 assert.throws(()=>authenticateProcess({...event(),action:'labeled'},env,'operating'));
 assert.throws(()=>authenticateProcess(event(),{...env,GITHUB_ACTOR:'other'},'operating'));
});

test('#3409 fixed maintenance scope accepts operating only and rejects paths',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...p,
  probe:'w04-3409-maintenance-status-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').w043409MaintenanceStatus,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const probe of ['w04-3409-maintenance-status-readonly;cmd','w04-3410-maintenance-status-readonly']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...p,probe})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
  body:JSON.stringify({...p,probe:'w04-3409-maintenance-status-readonly',
   path:'E:/private'})}},env,'operating'));
});
test('#4938 maintenance reconciliation is fixed to the original installed Controller request',()=>{
 const requestId='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
 const target='0323d47515b6be1687f3b93084461bd095554320';
 const e=event(),body=JSON.parse(e.issue.body);
 const request={...e,issue:{...e.issue,body:JSON.stringify({
  ...body,probe:'w04-4938-maintenance-status-readonly'})}};
 const scoped=authenticateProcess(request,env,'operating');
 assert.equal(scoped.w04938MaintenanceStatus,true);
 assert.equal(request.issue.number,2001);
 assert.throws(()=>authenticateProcess({...request,issue:{...request.issue,body:JSON.stringify({
  ...JSON.parse(request.issue.body),path:'E:/private'})}},env,'operating'));
 assert.throws(()=>authenticateProcess(request,env,'handoff'));
 const raw={
  actualControllerSha:target,
  historicalRequest:{requestId,status:'RECOVERY_REQUIRED',code:'POSTCHECK_OUTCOME_UNKNOWN',
   phase:'RECOVERY_REQUIRED',firstFail:'POSTCHECK_PENDING',postIssueNumber:4942,
   secret:'SECRET_LEDGER'},
  recoveryEvidence:{requestId,leaseHeld:true,recoveryRequired:true,postIssueNumber:4942,
   artifacts:{backupRoot:'PRESENT',snapshotRoot:'PRESENT',protectedBefore:'PRESENT'},
   backlog:{file:'PRESENT',windows:1,openWindows:0,replayCount:1},
   installLease:{directory:'PRESENT',ownerFile:'PRESENT',recoveryMarker:'PRESENT',
    ownerMarkerMatch:true,secret:'SECRET_OWNER'}},
  workflowState:'active'
 };
 const projected=project4938MaintenanceStatus(raw);
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.actualControllerSha,target);
 assert.equal(projected.historicalRequest.postIssueNumber,4942);
 assert.equal(project4938MaintenanceStatus({...raw,actualControllerSha:'f'.repeat(40)}).status,'STATE_UNKNOWN');
 assert.equal(project4938MaintenanceStatus({...raw,historicalRequest:{...raw.historicalRequest,postIssueNumber:999}}).status,'STATE_UNKNOWN');
 assert.equal(assess4938OriginalLeaseLineage({
  requestId,issueNumber:4938,status:'RECOVERY_REQUIRED',firstFail:'POSTCHECK_PENDING',
  postIssueNumber:4942,targetSha:target,updatedAt:'2026-12-01T00:00:00.000Z'
 },{pid:123,nonce:'12345678-1234-1234-1234-123456789abc',at:'2026-12-01T00:00:00.000Z'},
 {requestOwnerPid:123,nonce:'12345678-1234-1234-1234-123456789abc',at:'2026-12-01T00:00:01.000Z'}).correlated,true);
 const base={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',role:'operating',
  requestId:'probe',issueNumber:4938,runId:'43110000000',attempt:1,host:'PC',
  runnerName:'zgmini-pc-06',runnerLabel:'zgmini-pc-control',operationalWrites:0,
  providerCalls:0,d1Writes:0,automaticRetries:0};
 const compact=compact4938ProcessResult(base,projected);
 assert.equal(compact.w04938MaintenanceStatus.status,'READ_ONLY_OBSERVED');
 assert.equal(compact.status,'PASS');
 assert.doesNotMatch(JSON.stringify(compact),/SECRET_LEDGER|SECRET_OWNER/);
 assert.equal(compact.w04938MaintenanceStatus.executionAuthorized,undefined);
});
test('#6199 read-only evidence is pinned to the original target Runner PC-04',()=>{
 assert.equal(isWatchdog6199TargetRunner('zgmini-pc-04'),true);
 for(const name of ['zgmini-pc-01','zgmini-pc-03','zgmini-pc-05','zgmini-pc-06',''])
  assert.equal(isWatchdog6199TargetRunner(name),false);
 const workflow=fs.readFileSync(new URL('../.github/workflows/pc-process-inventory-readonly.yml',import.meta.url),'utf8');
 assert.ok(workflow.includes("contains(github.event.issue.body, '\"probe\":\"watchdog-6199-refresh-outcome-readonly\"')"));
 assert.ok(workflow.includes('zgmini-seat-04'));
 assert.ok(workflow.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\",\"zgmini-seat-04\"]')"));
 assert.ok(workflow.includes("contains(github.event.issue.body, 'w04-4938-maintenance-status-readonly')"));
 assert.ok(workflow.includes('zgmini-seat-06'));
 assert.ok(workflow.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\"]')"));
});
test('#4938 workflow routes only its exact probe to the single operating seat',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/pc-process-inventory-readonly.yml',import.meta.url),'utf8');
 assert.ok(workflow.includes("contains(github.event.issue.body, 'w04-4938-maintenance-status-readonly')"));
 assert.ok(workflow.includes('zgmini-seat-06'));
 assert.ok(workflow.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\",\"zgmini-seat-06\"]')"));
 assert.ok(workflow.includes("github.event.issue.title == 'pc-process-inventory-readonly'"));
});
test('#3409 original maintenance ledger projection strips secrets and fails closed',()=>{
 const requestId='pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0';
 const fixture={actualControllerSha:'6'.repeat(40),workflowState:'active',
  historicalRequest:{requestId,status:'RECOVERY_REQUIRED',code:'POSTCHECK_OUTCOME_UNKNOWN',
   phase:'RECOVERY_REQUIRED',firstFail:'POSTCHECK_PENDING',postIssueNumber:3410,
   secret:'SECRET_LEDGER'},
  recoveryEvidence:{requestId,leaseHeld:true,recoveryRequired:true,
   installLease:{directory:'PRESENT',ownerFile:'PRESENT',recoveryMarker:'PRESENT',
    ownerMarkerMatch:true,ownerPid:12345,nonce:'SECRET_OWNER'},
   backlog:{file:'PRESENT',windows:1,openWindows:0,replayCount:0,secret:'SECRET_BACKLOG'}}};
 const result=project3409MaintenanceStatus(fixture);
 assert.equal(result.status,'READ_ONLY_OBSERVED');
 assert.equal(result.historicalRequest.postIssueNumber,3410);
 assert.equal(result.recoveryEvidence.recoveryRequired,true);
 assert.equal(result.recoveryEligible,false);
 assert.equal(result.protectedStateUnchanged,null);
 assert.doesNotMatch(JSON.stringify(result),/SECRET|nonce|ownerPid|token/i);
 const compact=compact3409ProcessResult({requestId:'fixed'},result);
 assert.equal(compact.status,'PASS');
 assert.ok(Buffer.byteLength(JSON.stringify(compact))<32768);
 assert.equal(project3409MaintenanceStatus({...fixture,recoveryEvidence:{
  ...fixture.recoveryEvidence,requestId:'another-request'}}).status,'STATE_UNKNOWN');
 assert.equal(project3409MaintenanceStatus(null).status,'STATE_UNKNOWN');
 assert.equal(compact3409ProcessResult({requestId:'fixed'},
  project3409MaintenanceStatus(null)).status,'PARTIAL');
});
test('#3587 fixed ER1 postcheck link probe only accepts operating role and exact input',()=>{
 const e=event(),p=JSON.parse(e.issue.body),probe='w04-3587-postcheck-link-readonly';
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...p,probe})}};
 assert.equal(authenticateProcess(scoped,env,'operating').w043587PostcheckLink,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const bad of ['w04-3588-postcheck-link-readonly',probe+';cmd']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...p,probe:bad})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
  body:JSON.stringify({...p,probe,path:'E:/private'})}},env,'operating'));
});
test('#3587 local ledger projection distinguishes actual linked pair from external PASS',()=>{
 const id='pc-update-f4ad863b-608b-4c04-b23c-921a8b4823fe';
 const fixture={requestId:id,issueNumber:3587,
  targetSha:'502aac841475fa94b7cc9d56c028fd38b0554831',
  postIssueNumber:3590,secret:'NEVER_EXPOSE_LEDGER_SECRET',
  postcheckLink:{schema:'ZGMINI_MAINTENANCE_POSTCHECK_LINK_V1',
   requestId:id,issueNumber:3590,state:'RESULT_REPORTED',
   reportedRunJobLinked:true,runId:45617472368,jobId:139216506442,
   reportedStatus:'PASS',postSourceVerified:true,
   observedAtUtc:'2026-11-25T12:50:00.000Z',nonce:'NEVER_EXPOSE_NONCE'}};
 const good=projectEr1PostcheckLinkReadonly(fixture);
 assert.equal(good.status,'PASS');
 assert.equal(good.exactRunJobMatched,true);
 assert.equal(good.reportedRunJobLinked,true);
 assert.equal(good.sourceCommitExistenceVerified,null);
 assert.equal(good.postSourceMetadataMatched,true);
 assert.equal(good.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(good),/NEVER_EXPOSE|nonce|secret/);
 for(const alteration of [
  {postIssueNumber:3591},{targetSha:'a'.repeat(40)},
  {requestId:'other'},{issueNumber:3590}
 ]){
  assert.equal(projectEr1PostcheckLinkReadonly({...fixture,...alteration}).status,'STATE_UNKNOWN');
 }
 for(const linkChange of [
  {reportedRunJobLinked:false},{reportedRunJobLinked:undefined},
  {runId:45617472369},{jobId:139216506443},
  {reportedStatus:'FAIL'},{issueNumber:3591}
 ]){
  const r=projectEr1PostcheckLinkReadonly({...fixture,
   postcheckLink:{...fixture.postcheckLink,...linkChange}});
  assert.notEqual(r.status,'PASS');
  assert.equal(r.exactRunJobMatched,false);
 }
 assert.equal(projectEr1PostcheckLinkReadonly(null).status,'STATE_UNKNOWN');
 assert.equal(projectEr1PostcheckLinkReadonly({...fixture,
  postcheckLink:{...fixture.postcheckLink,requestId:'other'}}).status,'STATE_UNKNOWN');
 assert.ok(Buffer.byteLength(JSON.stringify(good))<2048);
});
test('W04 #3409 pause-window projection is exact, bounded and redacts raw data',()=>{
 const id='pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0';
 const pausedAt='2026-11-24T17:08:20.000Z',resumedAt='2026-11-24T17:09:30.000Z';
 const x={schema:'ZGMINI_PC_BACKLOG_V1',requestId:id,
  windows:[{pausedAt,resumedAt,nonce:'PRIVATE_VALUE'}],replays:{secret:'PRIVATE_VALUE'}};
 assert.deepEqual(project3409PauseWindows(x),[{pausedAtUtc:pausedAt,resumedAtUtc:resumedAt}]);
 assert.doesNotMatch(JSON.stringify(project3409PauseWindows(x)),/PRIVATE_VALUE|nonce|replays/);
 assert.equal(project3409PauseWindows({...x,requestId:'wrong'}),null);
 assert.equal(project3409PauseWindows({...x,windows:[{pausedAt,resumedAt:'2026-11-24T17:01:00.000Z'}]}),null);
 assert.equal(project3409PauseWindows({...x,windows:Array(9).fill({pausedAt,resumedAt})}),null);
 assert.deepEqual(project3409PauseWindows({...x,windows:[{pausedAt,resumedAt:null}]}),
  [{pausedAtUtc:pausedAt,resumedAtUtc:null}]);
 assert.equal(project3409PauseWindows({...x,windows:[{pausedAt:'NOT_DATE',resumedAt}]}),null);
});
test('W04 #3409 lease lineage requires exact request, target, owner and chronology',()=>{
 const id='pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0';
 const target='6b3c9c0ce77354d81babe4c9ea7785663c6c2cb4';
 const ledger={requestId:id,issueNumber:3409,status:'RECOVERY_REQUIRED',
  firstFail:'POSTCHECK_PENDING',postIssueNumber:3410,targetSha:target,
  updatedAt:'2026-11-24T17:15:43.183Z'};
 const owner={pid:3210,nonce:'11111111-2222-4333-8444-555555555555',
  at:'2026-11-24T17:08:01.000Z'};
 const marker={requestOwnerPid:3210,nonce:owner.nonce,
  at:'2026-11-24T17:15:43.300Z'};
 assert.equal(assess3409OriginalLeaseLineage(ledger,owner,marker).correlated,true);
 for(const change of [
  {requestId:'not-original'},{issueNumber:999},{postIssueNumber:999},
  {targetSha:'a'.repeat(40)},{status:'PASS'}]){
  assert.equal(assess3409OriginalLeaseLineage({...ledger,...change},owner,marker).correlated,false);
 }
 assert.equal(assess3409OriginalLeaseLineage(ledger,owner,{...marker,nonce:'different'}).correlated,false);
 assert.equal(assess3409OriginalLeaseLineage(ledger,owner,
  {...marker,at:'2026-11-24T17:30:00.000Z'}).correlated,false);
});
test('#2960 exact recovery probe rejects arbitrary parameters and handoff host',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const q={...e,issue:{...e.issue,body:JSON.stringify({...p,
  probe:'w05-2960-maintenance-status-readonly'})}};
 assert.equal(authenticateProcess(q,env,'operating').w052960MaintenanceStatus,true);
 assert.throws(()=>authenticateProcess(q,env,'handoff'));
 for(const probe of ['maintenance-status','w05-2960-other','w05-2960-maintenance-status-readonly;cmd']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...p,probe})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
  body:JSON.stringify({...p,probe:'w05-2960-maintenance-status-readonly',
   path:'SECRET'})}},env,'operating'));
});
test('#2960 exact status strips secrets and never authorizes recovery',()=>{
 const id='pc-update-e8767e20-6bad-4418-97c6-561cf79a8213';
 const r={actualControllerSha:'a'.repeat(40),workflowState:'active',
  historicalRequest:{requestId:id,status:'RECOVERY_REQUIRED',
   firstFail:'POSTCHECK_PENDING',code:'POSTCHECK_OUTCOME_UNKNOWN',
   phase:'RECOVERY_REQUIRED',postIssueNumber:2965,secret:'SECRET_H'},
  recoveryEvidence:{requestId:id,leaseHeld:true,recoveryRequired:true,
   backlog:{file:'PRESENT',windows:2,openWindows:0,replayCount:0,secret:'SECRET_B'},
   installLease:{directory:'PRESENT',ownerFile:'PRESENT',
    recoveryMarker:'PRESENT',ownerMarkerMatch:true,nonce:'SECRET_L'}}};
 const out=project2960MaintenanceStatus(r);
 assert.equal(out.status,'READ_ONLY_OBSERVED');
 assert.equal(out.historicalRequest.firstFail,'POSTCHECK_PENDING');
 assert.equal(out.recoveryEvidence.backlog.windows,2);
 assert.equal(out.leaseBoundToOriginalRequest,null);
 assert.equal(out.recoveryEligible,false);
 assert.doesNotMatch(JSON.stringify(out),/SECRET|nonce|ownerPid|command/i);
 assert.equal(project2960MaintenanceStatus({...r,recoveryEvidence:{
  ...r.recoveryEvidence,requestId:'wrong'}}).status,'STATE_UNKNOWN');
 assert.equal(project2960MaintenanceStatus(null).status,'STATE_UNKNOWN');
});


test('#2960 compact receipt respects 32 KiB atomic result limit',()=>{
 const base={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',role:'operating',
  requestId:'21f1eecd-4f3b-443e-89cd-f6362871f9ea',issueNumber:2977,
  runId:'45184776880',attempt:'1',host:'PC',runnerName:'zgmini-pc-03',
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0};
 const id='pc-update-e8767e20-6bad-4418-97c6-561cf79a8213';
 const s=project2960MaintenanceStatus({actualControllerSha:'a'.repeat(40),
  workflowState:'active',historicalRequest:{requestId:id,status:'RECOVERY_REQUIRED'},
  recoveryEvidence:{requestId:id,leaseHeld:true,recoveryRequired:true,
   backlog:{file:'PRESENT',windows:1,openWindows:0,replayCount:0}}});
 const out=compact2960ProcessResult(base,s);
 assert.equal(out.status,'PASS');
 assert.equal(out.w052960MaintenanceStatus.status,'READ_ONLY_OBSERVED');
 assert.equal(out.snapshot,undefined);
 assert.equal(out.maintenance,undefined);
 assert.ok(Buffer.byteLength(serializeProcessResult(out))<32768);
 assert.ok(Buffer.byteLength(toText(out))<32768);
 assert.equal(compact2960ProcessResult(base,project2960MaintenanceStatus(null)).status,'PARTIAL');
});

test('D05 fixed Writer probe uses exact operating-only request contract',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const q={...e,issue:{...e.issue,body:JSON.stringify({...p,probe:'d05-writer-checkpoint-readonly'})}};
 assert.equal(authenticateProcess(q,env,'operating').d05WriterCheckpoint,true);
 assert.throws(()=>authenticateProcess(q,env,'handoff'));
 for(const probe of ['d05-writer-status','d05-writer-checkpoint-readonly -c',
  'd05-writer-checkpoint-readonly\\\\cmd']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...p,probe})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
  body:JSON.stringify({...p,probe:'d05-writer-checkpoint-readonly',
   file:'E:/SECRET'})}},env,'operating'));
});
test('D05 Writer checkpoint projection distinguishes unchanged and unproven without leaking data',()=>{
 const raw={at:'2026-11-23T13:40:15.000Z',mode:'PUBLISH',
  status:'VERIFIED',source:'a'.repeat(40),
  market:{status:'LOCAL_STORED'},compositeObserved:{status:'UNCHANGED'},
  d05PrivateLineageStatus:'UNPROVEN',
  credentials:'SECRET',failure:{message:'SECRET'},providerInputs:['SECRET']};
 const out=projectD05WriterCheckpoint(raw);
 assert.equal(out.status,'READ_ONLY_OBSERVED');
 assert.equal(out.compositeArchiveStage,'UNCHANGED');
 assert.equal(out.actualLineageAppendProven,false);
 assert.equal(out.archiveAppendConditionMet,false);
 assert.equal(out.recoveryEligible,false);
 assert.doesNotMatch(JSON.stringify(out),/SECRET|credentials|providerInputs|message/);
 const yes=projectD05WriterCheckpoint({...raw,market:{status:'VERIFIED'},
  compositeObserved:{status:'LOCAL_STORED'},
  d05PrivateLineageStatus:'APPENDED_VERIFIED_LOCAL_ONLY'});
 assert.equal(yes.marketStage,'VERIFIED');
 assert.equal(yes.archiveAppendConditionMet,true);
 assert.equal(yes.actualLineageAppendProven,true);
 const missing=projectD05WriterCheckpoint({...raw,d05PrivateLineageStatus:null});
 assert.equal(missing.d05PrivateLineageStage,null);
 assert.equal(projectD05WriterCheckpoint(null).status,'STATE_UNKNOWN');
 assert.equal(projectD05WriterCheckpoint({...raw,status:'SECRET'}).status,'STATE_UNKNOWN');
 const base={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',role:'operating',
  requestId:'218d558d-418a-4967-a015-7c2e43261bfd',issueNumber:2985,
  runId:'45187447318',attempt:'1',host:'PC',runnerName:'zgmini-pc-03',operationalWrites:0,
  providerCalls:0,d1Writes:0,automaticRetries:0};
 const compact=compactD05WriterResult(base,out);
 assert.equal(compact.status,'PASS');
 assert.ok(Buffer.byteLength(serializeProcessResult(compact))<32768);
 assert.ok(Buffer.byteLength(toText(compact))<32768);
});

test('sanitize output keeps only bounded whitelisted Windows process metadata',()=>{
 const result=sanitizeProbe({schema:'ZGMINI_PC_PROCESS_PROBE_V1',
  observedAtUtc:'2026-11-12T10:00:00Z',totalProcessCount:151,
  selectedProcessCount:84,processCounts:[{name:'Runner.Listener.exe',count:6},
   {name:'node.exe',count:10},{name:'cmd.exe',count:16},{name:'conhost.exe',count:39}],processes:[
  {name:'Runner.Listener.exe',pid:44,ppid:3,session:1,workingSetMiB:84,commandLine:'super-secret'},
  {name:'node.exe',pid:46,ppid:44,session:1,workingSetMiB:31,
   path:'C:\\Users\\secret'}],services:[{name:'actions.runner.zgmini-pc-03',
  state:'Running',startMode:'Auto',path:'C:\\SECRET'}],
  serviceStatus:'OK',tasks:[{name:'ZGMINI-PC-Local-Core',state:'Ready',argument:'SECRET'}],
  taskStatus:'OK',startup:['ZGMINI_PC_CONTROL.vbs'],startupStatus:'OK'});
 assert.equal(result.processes.length,2);
 assert.equal(result.totalProcessCount,151);
 assert.equal(result.processCounts.find(x=>x.name==='Runner.Listener.exe').count,6);
 assert.equal(result.processListTruncated,true);
 assert.doesNotMatch(JSON.stringify(result),/super-secret|C:\\Users|SECRET/);
 assert.equal(result.services[0].startMode,'Auto');
 assert.equal(result.tasks[0].state,'Ready');
});
test('aggregated memory coverage exposes only fixed process classes and private commit',()=>{
 const sample={schema:'ZGMINI_PC_PROCESS_PROBE_V1',totalProcessCount:3,
  selectedProcessCount:1,processes:[
   {name:'node.exe',pid:12,ppid:10,session:1,workingSetMiB:0,
    privateCommitMiB:512,commandLine:'SECRET'}],
  memoryGroups:[
   {kind:'NODE_NONRUNNER',count:1,workingSetMiB:0,privateCommitMiB:512,
    zeroWorkingSetCount:1,unknownWorkingSetCount:0,unknownPrivateCommitCount:0,
    commandLine:'SECRET'},
   {kind:'OTHER_PROCESSES',count:2,workingSetMiB:300,privateCommitMiB:900,
    zeroWorkingSetCount:0,unknownWorkingSetCount:0,unknownPrivateCommitCount:0,
    applicationName:'Private-Browser'}]};
 const out=sanitizeProbe(sample);
 assert.equal(out.memoryGroupCoverage,'COUNT_COMPLETE');
 assert.equal(out.memoryGroups.reduce((n,g)=>n+g.count,0),3);
 assert.equal(out.memoryGroups[0].privateCommitMiB,512);
 assert.equal(out.processes[0].privateCommitMiB,512);
 assert.equal(out.processes[0].workingSetMiB,0);
 assert.doesNotMatch(JSON.stringify(out),/SECRET|Private-Browser|applicationName|commandLine/);
 assert.equal(sanitizeProbe({...sample,totalProcessCount:4}).memoryGroupCoverage,'COUNT_PARTIAL');
 assert.equal(sanitizeProbe({...sample,memoryGroups:[]}).memoryGroupCoverage,'UNAVAILABLE');
});
test('memory groups fail closed for unapproved labels and forged counters',()=>{
 const base={schema:'ZGMINI_PC_PROCESS_PROBE_V1',totalProcessCount:1,
  processes:[],services:[],tasks:[]};
 const valid={kind:'NODE_NONRUNNER',count:1,workingSetMiB:0,
  privateCommitMiB:30,zeroWorkingSetCount:1,
  unknownWorkingSetCount:0,unknownPrivateCommitCount:0};
 const cases=[
  [{...valid,kind:'secret-app.exe'}],
  [{...valid,zeroWorkingSetCount:2}],
  [{...valid,privateCommitMiB:-1}],
  [valid,valid]];
 for(const groups of cases)
  assert.throws(()=>sanitizeProbe({...base,memoryGroups:groups}));
});
test('compact result preserves full memory attribution and large readonly roster without truncation',()=>{
 const complete={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
  role:'operating',status:'PASS',code:'PROCESS_INVENTORY_COLLECTED',
  snapshot:{memoryGroupCoverage:'COUNT_COMPLETE',
   memoryGroups:[{kind:'NODE_NONRUNNER',count:14,workingSetMiB:0,
    privateCommitMiB:3000,zeroWorkingSetCount:14,
    unknownWorkingSetCount:0,unknownPrivateCommitCount:0}],
   processes:Array.from({length:60},(_,i)=>({name:'node.exe',pid:i+1,
    ppid:123,session:1,workingSetMiB:0,privateCommitMiB:90}))},
  observedHttpHostRoster:{hosts:Array.from({length:32},(_,i)=>({
   host:'example-'+i+'.gov',summary:'X'.repeat(180),readOnly:true}))}};
 const raw=serializeProcessResult(complete);
 assert.ok(Buffer.byteLength(raw)<32768);
 assert.ok(Buffer.byteLength(raw)<Buffer.byteLength(JSON.stringify(complete,null,2)));
 assert.deepEqual(JSON.parse(raw),complete);
 assert.match(raw,/privateCommitMiB/);
});
test('bounded broad categories resolve OTHER process group without leaking names',()=>{
 const base={schema:'ZGMINI_PC_PROCESS_PROBE_V1',totalProcessCount:4,
  selectedProcessCount:0,processes:[],services:[],tasks:[],
  memoryGroups:[{kind:'OTHER_PROCESSES',count:4,workingSetMiB:4000,
   privateCommitMiB:3000,zeroWorkingSetCount:0,
   unknownWorkingSetCount:0,unknownPrivateCommitCount:0}],
  otherSubgroups:[
   {category:'BROWSER_WEBVIEW',count:2,workingSetMiB:3000,privateCommitMiB:2000,
    processName:'DO_NOT_LEAK_USER_APP'},
   {category:'WINDOWS_CORE_UI',count:1,workingSetMiB:700,privateCommitMiB:600},
   {category:'UNCLASSIFIED_OTHER',count:1,workingSetMiB:300,privateCommitMiB:400}],
  otherTopMemory:[{category:'BROWSER_WEBVIEW',workingSetMiB:2500,
   privateCommitMiB:1600,commandLine:'SECRET_DO_NOT_LEAK'}]};
 const out=sanitizeProbe(base);
 assert.equal(out.memoryGroupCoverage,'COUNT_COMPLETE');
 assert.equal(out.otherSubgroupCoverage,'COUNT_COMPLETE');
 assert.equal(out.otherSubgroups.reduce((n,g)=>n+g.count,0),4);
 assert.equal(out.otherTopMemory[0].workingSetMiB,2500);
 assert.deepEqual(Object.keys(out.otherTopMemory[0]),
  ['category','workingSetMiB','privateCommitMiB']);
 assert.doesNotMatch(JSON.stringify(out),/DO_NOT_LEAK|SECRET|processName|commandLine/);
 assert.equal(sanitizeProbe({...base,otherSubgroups:base.otherSubgroups.slice(0,2)})
  .otherSubgroupCoverage,'COUNT_PARTIAL');
 assert.equal(sanitizeProbe({...base,otherSubgroups:[]}).otherSubgroupCoverage,'UNAVAILABLE');
});
test('broad category sanitizer rejects names, forged data, duplicate classes',()=>{
 const base={schema:'ZGMINI_PC_PROCESS_PROBE_V1',totalProcessCount:1,
  processes:[],memoryGroups:[{kind:'OTHER_PROCESSES',count:1,
   workingSetMiB:123,privateCommitMiB:66,zeroWorkingSetCount:0,
   unknownWorkingSetCount:0,unknownPrivateCommitCount:0}]};
 const valid={category:'UNCLASSIFIED_OTHER',count:1,
  workingSetMiB:123,privateCommitMiB:66};
 for(const groups of [
  [{...valid,category:'private.exe'}],
  [{...valid,workingSetMiB:-1}],
  [valid,valid]
 ])assert.throws(()=>sanitizeProbe({...base,otherSubgroups:groups}));
 for(const row of [
  {category:'private.exe',workingSetMiB:123,privateCommitMiB:1},
  {category:'WINDOWS_CORE_UI',workingSetMiB:-1,privateCommitMiB:1},
 ])assert.throws(()=>sanitizeProbe({...base,otherTopMemory:[row]}));
});
test('reject unapproved process names, task names, service names',()=>{
 const raw={schema:'ZGMINI_PC_PROCESS_PROBE_V1',
  processes:[{name:'unknown.exe',pid:1,ppid:0}],services:[],tasks:[]};
 assert.throws(()=>sanitizeProbe(raw),/PROBE_PROCESS_NOT_ALLOWLISTED/);
 assert.throws(()=>sanitizeProbe({...raw,processes:[],tasks:[{name:'MicrosoftWindows',state:'Ready'}]}));
 assert.throws(()=>sanitizeProbe({...raw,processes:[],services:[{name:'SecretsService',state:'Running'}]}));
});
test('result text is limited to safe run summary',()=>{
 const text=toText({schema:'R',requestId:'id',role:'handoff',runId:'1',
  attempt:'1',host:'PC',runnerName:'runner',status:'PASS',
  code:'PROCESS_INVENTORY_COLLECTED',observedAtUtc:'2026-11-12T00:00Z',
  snapshot:{totalProcessCount:140,selectedProcessCount:12}});
 assert.match(text,/totalProcessCount=140/);
 assert.doesNotMatch(text,/cmd|token|AppData|C:\\Users/i);
});
test('no implicit cross-host worker execution',()=>{
 const out=collect('operating',{requestId:'id',issueNumber:2,runId:'2',attempt:'1'},
  {RUNNER_NAME:'zgmini-handoff-ci-spare-01'});
 assert.equal(out.status,'BLOCKED');
});

test('CI installed policy readback never exposes the CI installed policy or local path',()=>{
 const fixed='E:/ZGmini/automation/pc-maintenance/MAINTENANCE_INSTALL.json';
 const base={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',
  sourceSha:'a'.repeat(40),startupSha256:'b'.repeat(64),
  files:Object.fromEntries(Array.from({length:7},(_,i)=>['tools/file'+i+'.mjs','c'.repeat(64)])),
  token:'NEVER_PRINT_PRIVATE_TOKEN',root:'E:/PRIVATE_CREDENTIAL_ROOT'};
 const policy={schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V1',enabled:true,
  workflowId:430972394,workflowBlobSha:'d'.repeat(40),
  workflowPath:'.github/workflows/ci-approval-controller-b.yml'};
 const fake=(content,{link=false,size=160}={})=>({
  lstatSync:p=>{assert.equal(p,fixed);return{
   isFile:()=>true,isSymbolicLink:()=>link,size};},
  readFileSync:(p,encoding)=>{assert.equal(p,fixed);assert.equal(encoding,'utf8');return content;}
 });
 const absent=inspectCiControllerBReceiverReadOnly(fake(JSON.stringify(base)));
 assert.equal(absent.policyState,'ABSENT_IN_INSTALLED_MANIFEST');
 assert.equal(absent.manifestReadable,true);
 const present=inspectCiControllerBReceiverReadOnly(fake(JSON.stringify({...base,ciControllerBPolicy:policy})));
 assert.equal(present.policyState,'PRESENT_FORMAT_ONLY');
 assert.equal(present.approvedV2PinMatches,false);
 const v2=inspectCiControllerBReceiverReadOnly(fake(JSON.stringify({...base,
  sourceSha:'08c0df1c4315019d85502dca2b0e4fd980eef48a',
  ciControllerBPolicy:{...policy,workflowBlobSha:'d3c175329a7ac955f5b45ce2b13dad78ce272d9a'}})));
 assert.equal(v2.policyState,'PRESENT_FORMAT_ONLY');
 assert.equal(v2.approvedV2PinMatches,true);
 assert.equal(v2.approvedReceiptGuardPinMatches,false);
 const receiptGuard=inspectCiControllerBReceiverReadOnly(fake(JSON.stringify({...base,
  sourceSha:'73f70de98b030d4bac0af48ac50023ec1bd7ce1f',
  ciControllerBPolicy:{...policy,workflowBlobSha:'b568bbc5de05b2d6fff75419b88322b3e2de020c'}})));
 assert.equal(receiptGuard.policyState,'PRESENT_FORMAT_ONLY');
 assert.equal(receiptGuard.approvedReceiptGuardPinMatches,true);
 assert.equal(receiptGuard.approvedV2PinMatches,false);
 const mismatchedId=inspectCiControllerBReceiverReadOnly(fake(JSON.stringify({...base,
  sourceSha:'08c0df1c4315019d85502dca2b0e4fd980eef48a',
  ciControllerBPolicy:{...policy,workflowId:430972395,
   workflowBlobSha:'d3c175329a7ac955f5b45ce2b13dad78ce272d9a'}})));
 assert.equal(mismatchedId.approvedV2PinMatches,false);
 assert.equal(mismatchedId.approvedReceiptGuardPinMatches,false);
 assert.equal(present.approvedReceiptGuardPinMatches,false);
 assert.equal(present.installedSourceIntegrityAsserted,false);
 assert.equal(present.executionAuthorized,false);
 assert.equal(present.operationalWrites,0);
 const invalid=inspectCiControllerBReceiverReadOnly(fake(JSON.stringify({...base,
  ciControllerBPolicy:{...policy,workflowBlobSha:'BAD'}})));
 assert.equal(invalid.policyState,'INVALID');
 for(const value of [invalid,absent,present])
  assert.doesNotMatch(JSON.stringify(value),/PRIVATE|TOKEN|credential|430972394|dddddddd/i);
 for(const value of [invalid,absent,present])assert.equal(JSON.stringify(value).includes('E:/'),false);
 for(const unverified of [
  inspectCiControllerBReceiverReadOnly(fake('invalid JSON')),
  inspectCiControllerBReceiverReadOnly(fake(JSON.stringify(base),{link:true})),
  inspectCiControllerBReceiverReadOnly(fake(JSON.stringify(base),{size:131073})),
  inspectCiControllerBReceiverReadOnly({lstatSync:()=>{throw Error('PRIVATE PATH')}}),
  inspectCiControllerBReceiverReadOnly(fake('{}'))
 ])assert.equal(unverified.policyState,'UNVERIFIED');
});

test('operating maintainer status exposes only bounded hashes and safe lease booleans',()=>{
 const raw={maintenanceSourceSha:'a'.repeat(40),actualControllerSha:'b'.repeat(40),
  maintenanceFilesVerified:true,controllerFilesVerified:true,
  installLock:{held:true,recoveryRequired:true,owner:{nonce:'SECRET_NONCE'}},
  diagnostics:[],receiverStatus:'LISTENING',workflowState:'active',
  observedAt:'2026-11-13T01:02:03.123Z',privatePath:'E:/SECRET',
  token:'super-secret'};
 const out=sanitizeMaintenanceStatus(raw);
 assert.equal(out.status,'PASS');
 assert.equal(out.maintenanceSourceSha,'a'.repeat(40));
 assert.equal(out.actualControllerSha,'b'.repeat(40));
 assert.equal(out.installLockHeld,true);
 assert.equal(out.installLockRecoveryRequired,true);
 assert.equal(out.observedAtUtc,'2026-11-13T01:02:03.123Z');
 assert.equal(out.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(out),/SECRET|nonce|token|privatePath|owner/i);
});
test('missing lease evidence is unknown even if fallback marker claims it is held',()=>{
 const out=sanitizeMaintenanceStatus({maintenanceSourceSha:'a'.repeat(40),
  maintenanceFilesVerified:true,installLock:{held:true,recoveryRequired:true},
  diagnostics:['INSTALL_LEASE_UNAVAILABLE']});
 assert.equal(out.status,'STATE_UNKNOWN');
 assert.equal(out.installLockReadbackVerified,false);
 assert.equal(out.installLockHeld,null);
 assert.equal(out.installLockRecoveryRequired,null);
 assert.equal(sanitizeMaintenanceStatus(null).status,'STATE_UNKNOWN');
 assert.equal(sanitizeMaintenanceStatus({maintenanceSourceSha:'invalid'}).maintenanceSourceSha,null);
});

const pinned996=()=>({
 lockBefore:{held:true,recoveryRequired:true,ownerPid:4567},
 lockAfter:{held:true,recoveryRequired:true,ownerPid:4567},
 first:{
  owner:Buffer.from(JSON.stringify({pid:4567,nonce:'11111111-2222-4333-8444-555555555555',
   at:'2026-11-12T20:32:30.000Z'})),
  marker:Buffer.from(JSON.stringify({requestOwnerPid:4567,nonce:'11111111-2222-4333-8444-555555555555',
   at:'2026-11-12T20:32:32.000Z'})),
  ledger:Buffer.from(JSON.stringify({requestId:'pc-update-0010b2cf-9bca-40cf-89c5-b750fa42b404',
   issueNumber:996,targetSha:'9db6fff689c488a59fe8771f013b7c5d3bafc0a8',
   updatedAt:'2026-11-12T20:32:33.000Z'}))
 }
});
test('fixed 996 lease snapshots correlate only owner marker and pinned original ledger',()=>{
 const x=pinned996();x.second={...x.first};
 const result=classify996LeaseCorrelation(x);
 assert.equal(result.status,'CORRELATED');
 assert.equal(result.ownerPid,4567);
 assert.equal(result.ownerMarkerIdentityMatched,true);
 assert.equal(result.ledger996Matched,true);
 assert.equal(result.ledgerMarkerTimeMatched,true);
 for(const sha of ['ownerSha256','markerSha256','ledgerSha256'])
  assert.match(result[sha],/^[0-9a-f]{64}$/);
 assert.doesNotMatch(JSON.stringify(result),/11111111|targetSha|owner\\.json|nonce|owner\\.at|ZGmini/i);
});
test('mismatched original request and changed file snapshots never claim C996 ownership',()=>{
 const base=pinned996();
 const wrong={...base,second:{...base.first},
  first:{...base.first,ledger:Buffer.from(JSON.stringify({requestId:'another-request',
   issueNumber:996,targetSha:'9db6fff689c488a59fe8771f013b7c5d3bafc0a8',
   updatedAt:'2026-11-12T20:32:33.000Z'}))}};
 wrong.second={...wrong.first};
 assert.equal(classify996LeaseCorrelation(wrong).status,'STATE_UNKNOWN');
 assert.equal(classify996LeaseCorrelation(wrong).ledger996Matched,false);
 const drifting={...base,second:{...base.first,
  marker:Buffer.from('changed between snapshots')}};
 assert.equal(classify996LeaseCorrelation(drifting).code,'C996_ORIGINAL_SNAPSHOT_UNVERIFIED');
 assert.equal(classify996LeaseCorrelation({
  ...base,lockAfter:{held:false,recoveryRequired:false}}).status,'STATE_UNKNOWN');
});
test('read-only collector fails closed without fixed local files',()=>{
 const result=inspect996LeaseCorrelation({
  lock:()=>({held:true,recoveryRequired:true,ownerPid:4567}),
  stat:()=>{throw Error('offline');},
  read:()=>{throw Error('no file');}});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'C996_ORIGINAL_FILES_UNAVAILABLE');
 assert.equal(result.operationalWrites,0);
});
test('fixed 1501 lease snapshot distinguishes current owner from unrelated C996 ledger',()=>{
 const p=pinned996(),o=JSON.parse(p.first.owner.toString('utf8'));
 const ledger={requestId:'pc-update-95a0c24a-e0eb-4ad5-a250-559750f8450b',
  issueNumber:1501,targetSha:'b2ff49dd14a09ebeba482e2ae9a84530e00f094f',
  updatedAt:'2026-11-12T20:32:33.000Z'};
 const x={...p,first:{...p.first,ledger:Buffer.from(JSON.stringify(ledger))}};
 x.second={...x.first};
 const ok=classify1501LeaseCorrelation(x);
 assert.equal(ok.status,'CORRELATED');
 assert.equal(ok.code,'C1501_LEASE_IDENTITY_CORRELATED');
 assert.equal(ok.ledger1501Matched,true);
 assert.equal(ok.ownerMarkerIdentityMatched,true);
 assert.equal(ok.ledgerMarkerTimeMatched,true);
 assert.equal(Object.hasOwn(ok,'ledger996Matched'),false);
 assert.equal(classify996LeaseCorrelation(x).status,'STATE_UNKNOWN');
 const late={...x,first:{...x.first,ledger:Buffer.from(JSON.stringify({...ledger,
  updatedAt:'2026-11-16T12:00:00.000Z'}))}};
 late.second={...late.first};
 const mis=classify1501LeaseCorrelation(late);
 assert.equal(mis.status,'STATE_UNKNOWN');
 assert.equal(mis.ledger1501Matched,true);
 assert.equal(mis.ledgerMarkerTimeMatched,false);
 assert.doesNotMatch(JSON.stringify(mis),/95a0c24a|b2ff49dd|11111111|nonce|ZGmini/i);
});
test('fixed 1501 operation never follows user-controlled path or mutates files',()=>{
 const q=inspect1501LeaseCorrelation({lock:()=>({held:true,recoveryRequired:true,ownerPid:42}),
  stat:()=>{throw Error('no mounted ledger');},
  read:()=>{throw Error('unexpected read');}});
 assert.equal(q.status,'STATE_UNKNOWN');
 assert.equal(q.code,'C1501_ORIGINAL_FILES_UNAVAILABLE');
 assert.equal(q.operationalWrites,0);
 assert.equal(Object.hasOwn(q,'ledger996Matched'),false);
});
test('1501 backlog reuses already-observed lease correlation instead of rereading it',()=>{
 let correlationCalls=0,reads=0;
 const result=inspect1501BacklogReadonly({
  correlation:()=>{correlationCalls++;return {status:'STATE_UNKNOWN'};},
  correlationResult:{status:'STATE_UNKNOWN'},
  stat:()=>{reads++;throw Error('should not stat without a correlated owner');},
  read:()=>{reads++;throw Error('should not read without a correlated owner');}
 });
 assert.equal(result.code,'C1501_BACKLOG_OWNER_UNVERIFIED');
 assert.equal(correlationCalls,0);assert.equal(reads,0);
});
test('1501 recovery checkpoint preserves phase and PID existence without claiming safe release',()=>{
 const x=pinned996();
 x.first.ledger=Buffer.from(JSON.stringify({
  requestId:'pc-update-95a0c24a-e0eb-4ad5-a250-559750f8450b',
  issueNumber:1501,targetSha:'b2ff49dd14a09ebeba482e2ae9a84530e00f094f',
  status:'RECOVERY_REQUIRED',phase:'RECOVERY_REQUIRED',firstFail:'RECONNECTED',
  failureOperation:'resumeIntake',intakePaused:true,workflowEnabled:false,
  updatedAt:'2026-11-12T20:32:33.000Z',token:'SECRET_TOKEN'}));
 x.second={...x.first};
 const z=classify1501RecoveryCheckpoint(x,{
  signal:(pid,flag)=>{assert.equal(pid,4567);assert.equal(flag,0);},
  backupPresent:true,backlogPresent:false});
 assert.equal(z.status,'CORRELATED');
 assert.equal(z.ledgerPhase,'RECOVERY_REQUIRED');
 assert.equal(z.ledgerFirstFail,'RECONNECTED');
 assert.equal(z.ledgerFailureOperation,'resumeIntake');
 assert.equal(z.ownerPidObservation,'PID_PRESENT_IDENTITY_UNVERIFIED');
 assert.equal(z.backupPresent,true);
 assert.equal(z.backlogPresent,false);
 assert.equal(z.eligibleForAutomaticRelease,false);
 assert.doesNotMatch(JSON.stringify(z),/SECRET_TOKEN|nonce|targetSha|requestId|ZGmini/i);
 const absent=classify1501RecoveryCheckpoint(x,{
  signal:()=>{const e=new Error('not found');e.code='ESRCH';throw e;}});
 assert.equal(absent.ownerPidObservation,'PID_NOT_PRESENT');
 assert.equal(absent.eligibleForAutomaticRelease,false);
});
test('1501 recovery checkpoint refuses to interpret uncorrelated or malformed phase',()=>{
 const x=pinned996();x.second={...x.first};
 const no=classify1501RecoveryCheckpoint(x,{signal:()=>{throw Error('should not probe');}});
 assert.equal(no.status,'STATE_UNKNOWN');
 assert.equal(no.ownerPidObservation,'UNKNOWN');
 assert.equal(no.ledgerPhase,null);
});
test('#1841 original ledger is correlated only with its own matching live owner marker',()=>{
 const x=pinned996();
 x.first.ledger=Buffer.from(JSON.stringify({
  requestId:'pc-update-7acb05d3-2860-4d19-8e30-55fe78892b12',
  issueNumber:1841,targetSha:'2f569c18e09a55e54e81052985a80f6a8765d680',
  status:'RECOVERY_REQUIRED',phase:'SWITCHED',firstFail:'SWITCHED',
  failureOperation:'reconcileBacklog',intakePaused:true,workflowEnabled:false,
  updatedAt:'2026-11-12T20:32:33.000Z',token:'SECRET_DO_NOT_LEAK'}));
 x.second={...x.first};
 const result=classify1841RecoveryCheckpoint(x,{
  signal:()=>{const e=new Error('absent');e.code='ESRCH';throw e;},
  backupPresent:true,backlogPresent:true});
 assert.equal(result.status,'CORRELATED');
 assert.equal(result.code,'C1841_LEASE_IDENTITY_CORRELATED');
 assert.equal(result.ledger1841Matched,true);
 assert.equal(result.ledgerPhase,'SWITCHED');
 assert.equal(result.ledgerFirstFail,'SWITCHED');
 assert.equal(result.ledgerFailureOperation,'reconcileBacklog');
 assert.equal(result.ownerPidObservation,'PID_NOT_PRESENT');
 assert.equal(result.backupPresent,true);
 assert.equal(result.backlogPresent,true);
 assert.equal(result.eligibleForAutomaticRelease,false);
 assert.equal(Object.hasOwn(result,'ledger996Matched'),false);
 assert.doesNotMatch(JSON.stringify(result),/SECRET_DO_NOT_LEAK|7acb05d3|2f569c18|nonce|ZGmini/i);
});
test('#1841 stale ledger timing or another owner never authenticates a held lease',()=>{
 const x=pinned996();
 const wrong=classify1841RecoveryCheckpoint({...x,second:{...x.first}});
 assert.equal(wrong.status,'STATE_UNKNOWN');
 assert.equal(wrong.ledger1841Matched,false);
 x.first.ledger=Buffer.from(JSON.stringify({
  requestId:'pc-update-7acb05d3-2860-4d19-8e30-55fe78892b12',
  issueNumber:1841,targetSha:'2f569c18e09a55e54e81052985a80f6a8765d680',
  status:'RECOVERY_REQUIRED',phase:'SWITCHED',firstFail:'SWITCHED',
  updatedAt:'2026-11-17T01:40:00.000Z',note:'SECRET'}));
 x.second={...x.first};
 const stale=classify1841RecoveryCheckpoint(x,{backupPresent:true,backlogPresent:false,
  signal:()=>{throw Error('MUST_NOT_SIGNAL_UNVERIFIED_OWNER');}});
 assert.equal(stale.status,'STATE_UNKNOWN');
 assert.equal(stale.ledger1841Matched,true);
 assert.equal(stale.ownerMarkerIdentityMatched,true);
 assert.equal(stale.ledgerMarkerTimeMatched,false);
 assert.equal(stale.ledgerPhase,'SWITCHED');
 assert.equal(stale.ownerPidObservation,'UNKNOWN');
 assert.equal(stale.eligibleForAutomaticRelease,false);
 assert.doesNotMatch(JSON.stringify(stale),/SECRET|7acb05d3|nonce|ZGmini/i);
});
test('#1841 fixed read-only probe rejects missing original bytes without writing or executing',()=>{
 const out=inspect1841LeaseCorrelation({
  lock:()=>({held:true,recoveryRequired:true,ownerPid:1}),
  stat:()=>{throw Error('absent');},
  read:()=>{throw Error('MUST_NOT_READ_UNSAFE');},
  signal:()=>{throw Error('MUST_NOT_EXECUTE');}});
 assert.equal(out.status,'STATE_UNKNOWN');
 assert.equal(out.code,'C1841_ORIGINAL_FILES_UNAVAILABLE');
 assert.equal(out.operationalWrites,0);
 assert.equal(out.providerCalls,0);
 assert.equal(out.d1Writes,0);
});
test('workflow state distinguishes current active and manual disable without exposing raw data',()=>{
 const base={maintenanceSourceSha:'a'.repeat(40),maintenanceFilesVerified:true,
  installLock:{held:true,recoveryRequired:true},diagnostics:[]};
 assert.equal(sanitizeMaintenanceStatus({...base,workflowState:'active'}).workflowState,'active');
 assert.equal(sanitizeMaintenanceStatus({...base,workflowState:'disabled_manually'}).workflowState,'disabled_manually');
 assert.equal(sanitizeMaintenanceStatus({...base,workflowState:'disabled_inactivity'}).workflowState,'disabled_inactivity');
 assert.equal(sanitizeMaintenanceStatus({...base,workflowState:'SECRET_TOKEN'}).workflowState,'UNVERIFIED');
});
test('project repeated HTTP host names only, never raw tokens, one-off, or URL paths',()=>{
 const raw={status:'PASS',source:'PC_COLLECTION_EVENTS_FETCH_WRAPPER',scope:'FIXED_LOCAL_JSONL_ONLY',
  now:'2026-11-16T12:00:00Z',windowDays:14,monitoredHostCount:2,
  monitoredHostsReturned:2,omittedHosts:0,
  http:{normal:1,failed:1,unknown:0,total:2},
  hosts:[
   {host:'api.example.gov',monitored:true,monitoringState:'normal',reason:'RECENT_2XX',
    lastAttemptAt:'2026-11-16T11:00:00Z',last2xxRunAt:'2026-11-16T11:00:00Z',
    lastRunStatuses:{200:1},token:'DO_NOT_LEAK',url:'https://secret/path?key=secret'},
   {host:'status.example.gov',monitored:true,monitoringState:'failed',
    reason:'LAST_HTTP_ERROR',lastAttemptAt:'2026-11-16T11:10:00Z',
    last2xxRunAt:null,lastRunStatuses:{503:2}},
   {host:'only-once.example.gov',monitored:false,monitoringState:'unknown',
    reason:'NOT_REPEATED',lastAttemptAt:'2026-11-16T11:00:00Z',
    last2xxRunAt:null,lastRunStatuses:{200:1}}
  ]};
 const projected=projectObservedProviderHosts(raw);
 assert.equal(projected.status,'PASS');
 assert.equal(projected.monitoredCount,2);
 assert.equal(projected.rosterComplete,true);
 assert.deepEqual(projected.http,{normal:1,failed:1,unknown:0,total:2});
 assert.deepEqual(projected.hosts.map(x=>x.host),['api.example.gov','status.example.gov']);
 assert.doesNotMatch(JSON.stringify(projected),/DO_NOT_LEAK|only-once|secret\/path|token|https:\/\//i);
 assert.equal(projected.providerCalls,0);assert.equal(projected.operationalWrites,0);
});
test('partial or malformed observed HTTP evidence does not assert validated connection health',()=>{
 const row={status:'STATE_UNKNOWN',source:'PC_COLLECTION_EVENTS_FETCH_WRAPPER',
  scope:'FIXED_LOCAL_JSONL_ONLY',now:'2026-11-16T12:00:00Z',windowDays:14,
  monitoredHostCount:2,monitoredHostsReturned:1,omittedHosts:1,
  http:{normal:2,failed:0,unknown:0,total:2},
  hosts:[{host:'api.example.gov',monitored:true,monitoringState:'normal',reason:'RECENT_2XX',
   lastAttemptAt:'2026-11-16T11:00:00Z',last2xxRunAt:'2026-11-16T11:00:00Z',
   lastRunStatuses:{200:1}}]};
 const partial=projectObservedProviderHosts(row);
 assert.equal(partial.status,'STATE_UNKNOWN');
 assert.equal(partial.rosterComplete,false);
 assert.equal(partial.hosts.length,1);
 assert.equal(partial.http,null);
 assert.equal(projectObservedProviderHosts({...row,hosts:[{...row.hosts[0],
  host:'user:password@api.example.gov'}]}).status,'STATE_UNKNOWN');
});
test('#1501 open paused backlog window and durable replays summarize without raw content',()=>{
 const raw=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_BACKLOG_V1',
  windows:[{pausedAt:'2026-11-16T00:35:00Z',resumedAt:null}],
  replays:{'1503':{status:'POSTING',body:'SECRET_TOKEN'},
   '1508':{status:'SKIPPED_RESULT_PRESENT',command:'secret cmd'},
   '1510':{status:'DONE'}},token:'SECRET_TOKEN'}));
 const x=classify1501BacklogBytes(raw,raw);
 assert.equal(x.status,'PASS');assert.equal(x.openWindowCount,1);
 assert.equal(x.windowCount,1);assert.equal(x.replayCount,3);
 assert.deepEqual(x.replayCounts,{done:1,skippedResultPresent:1,posting:1,otherUnverified:0});
 assert.deepEqual(x.replays.map(z=>z.issueNumber),[1503,1508,1510]);
 assert.equal(x.mutationAllowed,false);
 assert.doesNotMatch(JSON.stringify(x),/SECRET_TOKEN|secret cmd|nonce|body/i);
 assert.equal(classify1501BacklogBytes(raw,Buffer.from('drift')).status,'STATE_UNKNOWN');
});
test('#1501 backlog refuses wrong schema, invalid windows, symlink, missing owner',()=>{
 const build=v=>Buffer.from(JSON.stringify(v));
 assert.equal(classify1501BacklogBytes(build({schema:'OTHER'}),build({schema:'OTHER'})).status,'STATE_UNKNOWN');
 const invalid=build({schema:'ZGMINI_PC_BACKLOG_V1',windows:[{pausedAt:'x',resumedAt:null}]});
 assert.equal(classify1501BacklogBytes(invalid,invalid).status,'STATE_UNKNOWN');
 const q=inspect1501BacklogReadonly({correlation:()=>({status:'STATE_UNKNOWN'}),
  stat:()=>{throw Error('must not read');},read:()=>{throw Error('must not read');}});
 assert.equal(q.code,'C1501_BACKLOG_OWNER_UNVERIFIED');
 const unsafe=inspect1501BacklogReadonly({correlation:()=>({status:'CORRELATED'}),
  stat:()=>({isDirectory:()=>false,isSymbolicLink:()=>true}),
  read:()=>{throw Error('must not read');}});
 assert.equal(unsafe.code,'C1501_BACKLOG_UNSAFE_DIRECTORY');
});
test('#1501 current runtime and independent maintenance health are distinct from workflow and lease',()=>{
 const base={maintenanceSourceSha:'a'.repeat(40),maintenanceFilesVerified:true,
  actualControllerSha:'b'.repeat(40),
  installLock:{held:true,recoveryRequired:true},diagnostics:[],
  workflowState:'active',runtimeState:'HEALTHY',
  maintenanceState:'HEALTHY',automationState:'HEALTHY',nonce:'secret'};
 const ok=sanitizeMaintenanceStatus(base);
 assert.equal(ok.runtimeState,'HEALTHY');
 assert.equal(ok.maintenanceState,'HEALTHY');
 assert.equal(ok.automationState,'HEALTHY');
 assert.equal(ok.workflowState,'active');
 assert.equal(ok.installLockHeld,true);
 assert.doesNotMatch(JSON.stringify(ok),/nonce|secret/i);
 const unknown=sanitizeMaintenanceStatus({...base,runtimeState:'COMPROMISED',
  maintenanceState:'COMPROMISED',automationState:'COMPROMISED'});
 assert.equal(unknown.runtimeState,'UNVERIFIED');
 assert.equal(unknown.maintenanceState,'UNVERIFIED');
 assert.equal(unknown.automationState,'PARTIAL_OR_UNVERIFIED');
});
test('#1501 isolate runtime signal that prevents healthy classification',()=>{
 const sample={controllerFilesVerified:true,supervisorAlive:false,
  supervisorIdentityVerified:false,supervisorFresh:false,
  supervisorChildrenVerified:false,runnerSetOnline:true,workflowState:'active',
  nonce:'SECRET_NONCE',ownerPid:4567};
 const signals=safeRuntimeSignals(sample);
 assert.deepEqual(signals,{
  controllerFilesVerified:true,supervisorAlive:false,
  supervisorIdentityVerified:false,supervisorFresh:false,
  supervisorChildrenVerified:false,runnerSetOnline:true,workflowActive:true});
 const projected=sanitizeRuntimeSignals(signals);
 assert.deepEqual(projected,signals);
 assert.doesNotMatch(JSON.stringify(projected),/SECRET|nonce|ownerPid|4567/);
 const unknown=safeRuntimeSignals({workflowState:'ERROR',
  supervisorAlive:'yes',runnerSetOnline:'online'});
 assert.equal(unknown.supervisorAlive,null);
 assert.equal(unknown.runnerSetOnline,null);
 assert.equal(unknown.workflowActive,null);
 assert.equal(sanitizeRuntimeSignals({supervisorAlive:'false'}).supervisorAlive,null);
});
test('runner-query missing cannot be misreported as actual offline six seats',()=>{
 const q=sanitizeDedicatedRunnerEvidence({diagnostics:['RUNNERS_QUERY_UNAVAILABLE'],runners:null});
 assert.equal(q.queryState,'QUERY_UNAVAILABLE');
 assert.equal(q.allSixOnline,null);
 assert.deepEqual(q.runners.map(x=>x.status),Array(6).fill('UNVERIFIED'));
 const rows=Array.from({length:6},(_,i)=>({
  name:'zgmini-pc-0'+(i+1),status:'online',busy:false,token:'HIDDEN'}));
 const x=sanitizeDedicatedRunnerEvidence({runners:rows});
 assert.equal(x.queryState,'QUERY_RETURNED');
 assert.equal(x.allSixOnline,true);
 assert.equal(x.runners.length,6);
 assert.doesNotMatch(JSON.stringify(x),/HIDDEN|token/);
 const partial=sanitizeDedicatedRunnerEvidence({runners:[
  ...rows.slice(0,4),{...rows[4],status:'offline'},rows[5],rows[5]]});
 assert.equal(partial.allSixOnline,false);
 assert.equal(partial.runners[4].status,'offline');
 assert.equal(partial.runners[5].status,'DUPLICATE');
 const unknown=sanitizeDedicatedRunnerEvidence({runners:[{name:'zgmini-pc-01',
  status:'SUSPICIOUS',busy:'maybe',password:'SECRET'}]});
 assert.equal(unknown.runners[0].status,'UNVERIFIED');
 assert.equal(unknown.runners[0].busy,null);
 assert.doesNotMatch(JSON.stringify(unknown),/SECRET|password/);
});
test('runner query HTTP 403 emits read-only forbidden classification, no fabricated offline list',()=>{
 const x=sanitizeDedicatedRunnerEvidence({diagnostics:['RUNNERS_QUERY_UNAVAILABLE'],
  runnerQueryError:'HTTP_403_FORBIDDEN',runners:null,token:'SECRET'});
 assert.equal(x.queryState,'QUERY_UNAVAILABLE');
 assert.equal(x.queryFailureReason,'HTTP_403_FORBIDDEN');
 assert.equal(x.allSixOnline,null);
 assert.deepEqual(x.runners.map(row=>row.status),Array(6).fill('UNVERIFIED'));
 assert.doesNotMatch(JSON.stringify(x),/SECRET|token/);
 assert.equal(sanitizeDedicatedRunnerEvidence({diagnostics:['RUNNERS_QUERY_UNAVAILABLE'],
  runnerQueryError:'PRIVATE'}).queryFailureReason,null);
});

test('three fixed hosts preserve hashed endpoint 404 receipts without paths or credentials',()=>{
 const NOW=Date.parse('2026-11-16T13:10:00Z');
 const hash='a'.repeat(32),other='b'.repeat(32);
 const lines=[
  JSON.stringify({at:'2026-11-16T11:05:00Z',endpointPaths:{
   'data.sec.gov':{[hash]:{requests:2,statuses:{200:1,404:1}}},
   'cdn.www.census.gov':{[other]:{requests:1,statuses:{200:1}}},
   'private.example.org':{[other]:{requests:1,statuses:{500:1}}},
   },secret:'DO_NOT_PUBLISH',url:'https://data.sec.gov/secret-path?token=x'}),
  JSON.stringify({at:'2026-11-16T11:06:00Z',endpointPaths:{
   'data.sec.gov':{[hash]:{requests:1,statuses:{404:1}}}}},
  )];
 const q=projectTargetEndpointStatus(lines,NOW);
 assert.equal(q.status,'OBSERVED');
 assert.equal(q.hosts.length,3);
 assert.equal(q.hosts[0].host,'data.sec.gov');
 assert.equal(q.hosts[0].endpointCount,1);
 assert.deepEqual(q.hosts[0].endpointHashes[0].lastStatuses,{'404':1});
 assert.equal(q.hosts[0].endpointHashes[0].last2xxAt,'2026-11-16T11:05:00.000Z');
 assert.equal(q.hosts[0].endpointHashes[0].last404At,'2026-11-16T11:06:00.000Z');
 assert.equal(q.endpointCoverageVerified,false);
 assert.doesNotMatch(JSON.stringify(q),/DO_NOT_PUBLISH|private\.example|secret-path|token|https:\/\//);
});
test('invalid and partial endpoint log cannot claim comprehensive HTTP coverage',()=>{
 const now=Date.parse('2026-11-16T13:10:00Z');
 const bad=projectTargetEndpointStatus(['{"at": "garbage"}'],now);
 assert.equal(bad.status,'STATE_UNKNOWN');
 assert.equal(bad.invalidEvents,1);
 const partial=projectTargetEndpointStatus([JSON.stringify({
  at:'2026-11-16T13:00:00Z',endpointPaths:{'data.sec.gov':{
   ['c'.repeat(32)]:{requests:1,statuses:{200:1}}}}})],now,{partialTail:true});
 assert.equal(partial.status,'STATE_UNKNOWN');
 assert.equal(partial.endpointCoverageVerified,false);
 const forged=projectTargetEndpointStatus([JSON.stringify({
  at:'2026-11-16T13:00:00Z',endpointPaths:{'data.sec.gov':{
   'user:pass@api':{requests:1,statuses:{200:1}}}}})],now);
 assert.equal(forged.status,'STATE_UNKNOWN');
});

test('recent real HTTP 200 with unverified cadence is safe in exact A roster projection',()=>{
 const host={host:'data.alpaca.markets',monitored:true,monitoringState:'normal',
  reason:'RECENT_2XX_CADENCE_UNVERIFIED',lastAttemptAt:'2026-11-16T00:00:11.478Z',
  last2xxRunAt:'2026-11-16T00:00:11.478Z',lastRunStatuses:{200:1},
  secret:'PRIVATE_CREDENTIAL'};
 const raw={status:'PASS',source:'PC_COLLECTION_EVENTS_FETCH_WRAPPER',
  scope:'FIXED_LOCAL_JSONL_ONLY',now:'2026-11-16T14:34:00Z',
  windowDays:14,monitoredHostCount:1,monitoredHostsReturned:1,
  omittedHosts:0,http:{normal:1,failed:0,unknown:0,total:1},hosts:[host]};
 const projected=projectObservedProviderHosts(raw);
 assert.equal(projected.status,'PASS');
 assert.deepEqual(projected.http,{normal:1,failed:0,unknown:0,total:1});
 assert.equal(projected.hosts[0].reason,'RECENT_2XX_CADENCE_UNVERIFIED');
 assert.doesNotMatch(JSON.stringify(projected),/PRIVATE_CREDENTIAL/);
 assert.equal(projected.providerCalls,0);
 assert.equal(projected.operationalWrites,0);
 assert.equal(projectObservedProviderHosts({...raw,hosts:[
  {...host,reason:'RECENT_2XX_SECRET_COMMAND'}]}).status,'STATE_UNKNOWN');
});

test('bounded monthly Census source evidence is allowed in sanitised 32-host roster',()=>{
 const h={host:'cdn.www.census.gov',monitored:true,monitoringState:'normal',
  reason:'MONTHLY_BFS_2XX_IN_OBSERVED_WINDOW',
  lastAttemptAt:'2026-11-03T21:00:36.518Z',
  last2xxRunAt:'2026-11-03T21:00:36.518Z',
  lastRunStatuses:{200:1},rawSecret:'DO_NOT_PRINT'};
 const raw={status:'PASS',source:'PC_COLLECTION_EVENTS_FETCH_WRAPPER',
  scope:'FIXED_LOCAL_JSONL_ONLY',now:'2026-11-16T14:34:00Z',
  windowDays:14,monitoredHostCount:1,monitoredHostsReturned:1,
  omittedHosts:0,http:{normal:1,failed:0,unknown:0,total:1},hosts:[h]};
 const result=projectObservedProviderHosts(raw);
 assert.equal(result.rosterComplete,true);
 assert.deepEqual(result.http,{normal:1,failed:0,unknown:0,total:1});
 assert.equal(result.hosts[0].reason,'MONTHLY_BFS_2XX_IN_OBSERVED_WINDOW');
 assert.equal(result.providerCalls,0);assert.equal(result.operationalWrites,0);
 assert.ok(!JSON.stringify(result).includes('DO_NOT_PRINT'));
 const tampered=projectObservedProviderHosts({...raw,hosts:[{...h,
  reason:'MONTHLY_BFS_2XX_IN_OBSERVED_WINDOW_SECRET'}]});
 assert.equal(tampered.status,'STATE_UNKNOWN');
});


test('browser attribution distinguishes Runner descendants from nonzero Windows sessions using only aggregate memory',()=>{
 const fixture={schema:'ZGMINI_PC_PROCESS_PROBE_V1',totalProcessCount:3,
  selectedProcessCount:0,processes:[],services:[],tasks:[],
  memoryGroups:[{kind:'OTHER_PROCESSES',count:3,workingSetMiB:6000,
   privateCommitMiB:12000,zeroWorkingSetCount:0,
   unknownWorkingSetCount:0,unknownPrivateCommitCount:0}],
  otherSubgroups:[{category:'BROWSER_WEBVIEW',count:3,workingSetMiB:6000,
   privateCommitMiB:12000}],
  browserAttribution:[
   {class:'RUNNER_DESCENDANT',count:1,workingSetMiB:400,privateCommitMiB:900,
    pid:123,name:'SECRET_USER_BROWSER'},
   {class:'NONZERO_SESSION_NONRUNNER',count:2,workingSetMiB:5600,
    privateCommitMiB:11100,cmd:'NEVER_SHOW'}
  ]};
 const out=sanitizeProbe(fixture);
 assert.equal(out.browserAttributionCoverage,'COUNT_COMPLETE');
 assert.equal(out.browserAttribution.length,2);
 assert.equal(out.browserAttribution.reduce((v,g)=>v+g.workingSetMiB,0),6000);
 assert.deepEqual(Object.keys(out.browserAttribution[0]),
  ['class','count','workingSetMiB','privateCommitMiB']);
 assert.doesNotMatch(JSON.stringify(out),/SECRET_USER_BROWSER|NEVER_SHOW|pid|cmd/);
 assert.equal(sanitizeProbe({...fixture,browserAttribution:undefined})
  .browserAttributionCoverage,'UNAVAILABLE');
 for(const bad of [
  [{...fixture.browserAttribution[0],class:'SECRET_APPLICATION'},
   fixture.browserAttribution[1]],
  [{...fixture.browserAttribution[0],count:2},fixture.browserAttribution[1]],
  [{...fixture.browserAttribution[0],workingSetMiB:-1},fixture.browserAttribution[1]],
  [fixture.browserAttribution[0],fixture.browserAttribution[0]],
  [fixture.browserAttribution[0]],
  [{...fixture.browserAttribution[0],class:'SESSION_ZERO_NONRUNNER',count:0},
   fixture.browserAttribution[1]]
 ])assert.throws(()=>sanitizeProbe({...fixture,browserAttribution:bad}));
});
test('zero-browser inventory yields complete empty attribution and rejects invented browser processes',()=>{
 const raw={schema:'ZGMINI_PC_PROCESS_PROBE_V1',totalProcessCount:1,
  selectedProcessCount:0,processes:[],otherSubgroups:[
   {category:'WINDOWS_CORE_UI',count:1,workingSetMiB:10,privateCommitMiB:15}],
  browserAttribution:[]};
 assert.equal(sanitizeProbe(raw).browserAttributionCoverage,'COUNT_COMPLETE');
 assert.throws(()=>sanitizeProbe({...raw,browserAttribution:[
  {class:'NONZERO_SESSION_NONRUNNER',count:1,workingSetMiB:10,privateCommitMiB:15}
 ]}));
});


test('unclassified OTHER attribution keeps exact class totals without leaking process identifiers',()=>{
 const base={schema:'ZGMINI_PC_PROCESS_PROBE_V1',
  totalProcessCount:4,selectedProcessCount:0,processes:[],services:[],tasks:[],
  memoryGroups:[{kind:'OTHER_PROCESSES',count:4,workingSetMiB:4402,
   privateCommitMiB:7300,zeroWorkingSetCount:0,
   unknownWorkingSetCount:0,unknownPrivateCommitCount:0}],
  otherSubgroups:[{category:'UNCLASSIFIED_OTHER',count:4,
   workingSetMiB:4402,privateCommitMiB:7300}],
  unclassifiedAttribution:[
   {class:'RUNNER_DESCENDANT',count:1,workingSetMiB:1659,
    privateCommitMiB:1865,name:'PRIVATE_PROCESS',pid:123,commandLine:'secret'},
   {class:'NONZERO_SESSION_NONRUNNER',count:3,workingSetMiB:2743,
    privateCommitMiB:5435,username:'PRIVATE_USER',path:'SECRET_PATH'}
  ]};
 const result=sanitizeProbe(base);
 assert.equal(result.unclassifiedAttributionCoverage,'COUNT_COMPLETE');
 assert.equal(result.unclassifiedAttribution.length,2);
 assert.equal(result.unclassifiedAttribution.reduce((n,g)=>n+g.workingSetMiB,0),4402);
 assert.deepEqual(Object.keys(result.unclassifiedAttribution[0]),
  ['class','count','workingSetMiB','privateCommitMiB']);
 assert.doesNotMatch(JSON.stringify(result),
  /PRIVATE_PROCESS|PRIVATE_USER|SECRET_PATH|secret|commandLine|username/);
 assert.equal(sanitizeProbe({...base,unclassifiedAttribution:undefined})
  .unclassifiedAttributionCoverage,'UNAVAILABLE');
 for(const invalid of [
  [{...base.unclassifiedAttribution[0],class:'UNAPPROVED_APP'},
   base.unclassifiedAttribution[1]],
  [base.unclassifiedAttribution[0],base.unclassifiedAttribution[0]],
  [{...base.unclassifiedAttribution[0],count:2},
   base.unclassifiedAttribution[1]],
  [{...base.unclassifiedAttribution[0],workingSetMiB:-1},
   base.unclassifiedAttribution[1]],
  [{...base.unclassifiedAttribution[0],count:0},
   base.unclassifiedAttribution[1]],
  [base.unclassifiedAttribution[0]]
 ])assert.throws(()=>sanitizeProbe({...base,unclassifiedAttribution:invalid}));
});
test('no UNCLASSIFIED_OTHER gives complete empty attribution only for empty groups',()=>{
 const base={schema:'ZGMINI_PC_PROCESS_PROBE_V1',totalProcessCount:1,
  selectedProcessCount:0,processes:[],
  otherSubgroups:[{category:'WINDOWS_CORE_UI',count:1,
   workingSetMiB:50,privateCommitMiB:80}],
  unclassifiedAttribution:[]};
 assert.equal(sanitizeProbe(base).unclassifiedAttributionCoverage,'COUNT_COMPLETE');
 assert.throws(()=>sanitizeProbe({...base,unclassifiedAttribution:[
  {class:'SESSION_ZERO_NONRUNNER',count:1,workingSetMiB:50,privateCommitMiB:80}
 ]}));
});

const C2094_ID='pc-update-dbed28c1-a59b-403b-84c6-8cf190930cb5';
function stage2094Fixture(){
 return {status:'STATUS',installedReadbackCode:null,ledgerReadbackCode:null,
  lockReadbackCode:null,artifactReadbackCode:null,
  actualControllerSha:'f7f1559bc0ef15bb9b375982d048369c474c490f',
  installLock:{held:false,recoveryRequired:false,ownerPid:12345,nonce:'NO_EXPORT'},
  ledger:{schema:'ZGMINI_PC_UPDATE_RESULT_V1',requestId:C2094_ID,
   issueNumber:2094,targetSha:'ead5d2d585ff2ce2a6df5f9b6cf720f65d90b49b',
   installedShaBefore:'f7f1559bc0ef15bb9b375982d048369c474c490f',
   status:'BLOCKED',phase:'BLOCKED',firstFail:'STAGED',
   failureOperation:'pauseIntake',code:'WORKFLOW_DISABLE_NOT_CONFIRMED',
   workflowEnabled:true,nonce:'CONFIDENTIAL',absolutePath:'E:/PRIVATE/data',
   providerApiKey:'SECRET'},
  artifacts:{schema:'ZGMINI_PC_UPDATE_ARTIFACT_READBACK_V1',requestId:C2094_ID,
   status:'OBSERVED',recoveryComplete:false,installSuccessProven:false,
   artifacts:{backupRoot:'PRESENT',stageRoot:'PRESENT',stagedHost:'PRESENT',
    snapshotRoot:'ABSENT',originalHost:'ABSENT',protectedBefore:'ABSENT',
    previousHost:'ABSENT'},backlog:{file:'PRESENT',windows:1,openWindows:0,
     replayCount:0,secret:'NO_EXPORT'},
   lease:{directory:'ABSENT',ownerFile:'ABSENT',recoveryMarker:'ABSENT',
    ownerMarkerMatch:null,privateOwner:'NO_EXPORT'}}};
}
test('C2094 historical stage evidence is collected only through explicit collector',()=>{
 let calls=0;
 const observed={status:'READ_ONLY_OBSERVED',code:'C2094_PINNED_ARTIFACTS_OBSERVED'};
 const result=collect2094HistoricalStageReadonly(()=>{calls++;return observed;});
 assert.equal(calls,1);assert.equal(result.status,'PASS');
 assert.equal(result.c2094StageEvidence,observed);
 assert.equal(result.operationalWrites,0);assert.equal(result.providerCalls,0);assert.equal(result.d1Writes,0);
 const unknown=collect2094HistoricalStageReadonly(()=>({status:'STATE_UNKNOWN',code:'UNKNOWN'}));
 assert.equal(unknown.status,'STATE_UNKNOWN');
});
test('C2094 fixed A scope reports actual stage metadata but NEVER approves recovery',()=>{
 const j=stage2094Fixture(),r=summarize2094StageStatus(j);
 assert.equal(r.status,'READ_ONLY_OBSERVED');
 assert.equal(r.ledgerFirstFail,'STAGED');
 assert.equal(r.ledgerFailureOperation,'pauseIntake');
 assert.equal(r.backup.stageRoot,'PRESENT');
 assert.equal(r.backlog.openWindows,0);
 assert.equal(r.lease.held,false);
 assert.equal(r.restorationVerified,false);
 assert.equal(r.recoveryEligible,false);
 const output=JSON.stringify(r);
 assert.doesNotMatch(output,/NO_EXPORT|CONFIDENTIAL|SECRET|PRIVATE|ownerPid|nonce|absolutePath|providerApiKey/);
 assert.equal(inspect2094StageReadonly(()=>j).status,'READ_ONLY_OBSERVED');
});
test('C2094 fixed A scope rejects wrong issue, target, prior SHA and foreign request',()=>{
 const a=stage2094Fixture(),bad=[
  {...a,ledger:{...a.ledger,requestId:'pc-update-other-1234567890'}},
  {...a,ledger:{...a.ledger,issueNumber:9999}},
  {...a,ledger:{...a.ledger,targetSha:'a'.repeat(40)}},
  {...a,ledger:{...a.ledger,installedShaBefore:'b'.repeat(40)}},
  {...a,artifacts:{...a.artifacts,requestId:'pc-update-other-1234567890'}},
  {...a,installedReadbackCode:'INSTALLED_MANIFEST_UNAVAILABLE'}
 ];
 for(const j of bad)assert.equal(summarize2094StageStatus(j).status,'STATE_UNKNOWN');
});
test('C2094 fixed A scope fails closed on unknown type, damaged readback or unstable snapshot',()=>{
 const a=stage2094Fixture();
 for(const j of [
  {...a,artifacts:{...a.artifacts,status:'UNVERIFIED'}},
  {...a,artifactReadbackCode:'UPDATE_ARTIFACTS_UNVERIFIED'},
  {...a,installLock:{held:'false'}},
  {...a,artifacts:{...a.artifacts,artifacts:{...a.artifacts.artifacts,stageRoot:'SYMLINK'}}},
  {...a,artifacts:{...a.artifacts,backlog:{...a.artifacts.backlog,openWindows:-1}}},
 ]){
  const result=summarize2094StageStatus(j);
  assert.equal(result.status,'STATE_UNKNOWN');
  assert.equal(result.recoveryEligible,false);
 }
 assert.equal(inspect2094StageReadonly(()=>{throw Error('secret token');}).status,'STATE_UNKNOWN');
 let reads=0;
 const changed=inspect2094StageReadonly(()=>({
  ...a,artifacts:{...a.artifacts,backlog:{...a.artifacts.backlog,openWindows:reads++?1:0}}}));
 assert.equal(changed.code,'C2094_DOUBLE_READ_CHANGED');
 assert.doesNotMatch(JSON.stringify(changed),/secret|token/i);
});

test('fixed MarketParquet Task fingerprint never reveals credentials or command line',()=>{
 const xml='<Task><Settings><Enabled>true</Enabled></Settings><Actions><Exec>'+
  '<Command>C:\\Windows\\System32\\cmd.exe</Command>'+
  '<Arguments>/d /c &quot;E:\\ZGmini\\data\\pc-writer\\legacy\\collect.cmd&quot; SECRET_TOKEN</Arguments>'+
  '</Exec></Actions></Task>';
 const bytes=Buffer.from(xml);
 const evidence=inspectTask({platform:'win32',query:()=>({status:0,stdout:bytes}),
  hashEntry:p=>{assert.equal(p,'E:\\ZGmini\\data\\pc-writer\\legacy\\collect.cmd');return 'a'.repeat(64);},
  clock:()=> '2026-11-18T09:00:00Z'});
 assert.equal(TASK,'ZGMINI-PC-MarketParquet-ETF');
 assert.equal(evidence.status,'PASS');
 assert.equal(evidence.taskEnabled,true);
 assert.equal(evidence.actionKind,'CMD');
 assert.equal(evidence.entryFileScope,'E_DATA');
 assert.equal(evidence.entryFileLeaf,'collect.cmd');
 assert.equal(evidence.entryFileSha256,'a'.repeat(64));
 assert.equal(evidence.taskXmlSha256,createHash('sha256').update(bytes).digest('hex'));
 assert.doesNotMatch(JSON.stringify(evidence),/SECRET_TOKEN|legacy|\/d \/c|C:\\Windows/);
});
test('MarketParquet Task probe fails closed for missing/ambiguous/unapproved sources',()=>{
 const doc=(enabled,execs)=>'<Task><Settings><Enabled>'+enabled+'</Enabled></Settings><Actions>'+execs+'</Actions></Task>';
 const exec=p=>'<Exec><Command>E:\\ZGmini\\runtime\\node.exe</Command><Arguments>'+p+'</Arguments></Exec>';
 const probe=x=>inspectTask({platform:'win32',query:()=>({status:0,stdout:Buffer.from(x)}),
  hashEntry:()=> 'b'.repeat(64)});
 assert.equal(inspectTask({platform:'linux'}).status,'STATE_UNKNOWN');
 assert.equal(probe(doc('true',exec('C:\\Users\\x.mjs'))).code,'TASK_SOURCE_OUTSIDE_APPROVED_ROOT');
 assert.equal(probe(doc('true',exec('E:\\ZGmini\\data\\a.mjs')+exec('E:\\ZGmini\\data\\b.mjs'))).code,'TASK_EXEC_ACTION_COUNT_NOT_ONE');
 assert.equal(probe(doc('false',exec('E:\\ZGmini\\data\\x.mjs'))).taskEnabled,false);
 assert.equal(probe(doc('true','')).status,'STATE_UNKNOWN');
 assert.equal(inspectTask({platform:'win32',query:()=>({status:1,stderr:Buffer.from('SECRET')})}).code,
  'TASK_QUERY_UNAVAILABLE');
});

test('Task XML without explicit Settings Enabled still fingerprints one action without claiming Task enabled',()=>{
 const xml='<Task><Settings></Settings><Actions><Exec>'+
  '<Command>E:\\ZGmini\\runtime\\node.exe</Command>'+
  '<Arguments>E:\\ZGmini\\data\\pc-writer\\collector.mjs</Arguments>'+
  '</Exec></Actions></Task>';
 const result=inspectTask({platform:'win32',query:()=>({status:0,stdout:Buffer.from(xml)}),
  hashEntry:()=> 'f'.repeat(64)});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'TASK_ENABLED_FIELD_ABSENT_SOURCE_FINGERPRINTED');
 assert.equal(result.enabledFieldPresent,false);
 assert.equal(result.execActionCount,1);
 assert.equal(result.taskEnabled,null);
 assert.equal(result.entryFileLeaf,'collector.mjs');
 assert.equal(result.entryFileSha256,'f'.repeat(64));
 assert.equal(result.operationalWrites,0);
 assert.equal(result.providerCalls,0);
});
test('missing and multiple Task Exec actions are distinct hard-UNKNOWN without source access',()=>{
 const inspect=xml=>inspectTask({platform:'win32',
  query:()=>({status:0,stdout:Buffer.from(xml)}),
  hashEntry:()=>{throw Error('HASH_ENTRY_MUST_NOT_RUN');}});
 const empty=inspect('<Task><Settings><Enabled>true</Enabled></Settings><Actions></Actions></Task>');
 assert.equal(empty.status,'STATE_UNKNOWN');
 assert.equal(empty.code,'TASK_EXEC_ACTION_COUNT_NOT_ONE');
 assert.equal(empty.execActionCount,0);
 const two=inspect('<Task><Settings></Settings><Actions><Exec></Exec><Exec></Exec></Actions></Task>');
 assert.equal(two.status,'STATE_UNKNOWN');
 assert.equal(two.execActionCount,2);
 assert.equal(two.taskEnabled,null);
});


const C2505_FIXED_ID='pc-update-8f413b02-4bb7-4d99-b71f-64d9c51a294a';
const C2505_FIXED_SHA='0f1effad0c58e8b7bd684aa638521180183ca902';
function c2505Fixture(){
 return {status:'STATUS',actualControllerSha:C2505_FIXED_SHA,
  installedReadbackCode:null,ledgerReadbackCode:null,lockReadbackCode:null,
  artifactReadbackCode:null,installLock:{held:true,recoveryRequired:true},
  ledger:{requestId:C2505_FIXED_ID,issueNumber:2505,targetSha:C2505_FIXED_SHA,
   status:'RECOVERY_REQUIRED',phase:'RECOVERY_REQUIRED',
   firstFail:'POSTCHECK_PENDING',postIssueNumber:2506,
   workflowEnabled:null,intakePaused:false,
   privateUnrelated:'secret-do-not-publish'},
  artifacts:{schema:'ZGMINI_PC_UPDATE_ARTIFACT_READBACK_V1',
   requestId:C2505_FIXED_ID,status:'OBSERVED',
   artifacts:{backupRoot:'PRESENT',stageRoot:'PRESENT',snapshotRoot:'PRESENT',
    stagedHost:'PRESENT',originalHost:'PRESENT',protectedBefore:'PRESENT',
    previousHost:'PRESENT'},
   backlog:{file:'PRESENT',windows:1,openWindows:0,replayCount:0},
   lease:{directory:'PRESENT',ownerFile:'PRESENT',
    recoveryMarker:'PRESENT',ownerMarkerMatch:true,
    nonce:'secret-do-not-publish'}}};
}
test('C2505 deep historical evidence runs only through its explicit collector',()=>{
 let checkpointCalls=0,proofCalls=0;
 const result=collect2505HistoricalRecoveryReadonly({
  checkpoint:()=>{checkpointCalls++;return {status:'READ_ONLY_OBSERVED'};},
  byteProof:()=>{proofCalls++;return {status:'READ_ONLY_OBSERVED'};}
 });
 assert.equal(checkpointCalls,1);
 assert.equal(proofCalls,1);
 assert.equal(result.status,'READ_ONLY_OBSERVED');
 assert.equal(result.code,'C2505_HISTORICAL_EVIDENCE_OBSERVED');
 assert.equal(result.operationalWrites,0);
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
 const incomplete=collect2505HistoricalRecoveryReadonly({
  checkpoint:()=>({status:'READ_ONLY_OBSERVED'}),
  byteProof:()=>({status:'STATE_UNKNOWN'})
 });
 assert.equal(incomplete.status,'STATE_UNKNOWN');
 assert.equal(incomplete.code,'C2505_HISTORICAL_EVIDENCE_INCOMPLETE');
});

test('C2505 exact fixed recovery read is bounded and cannot authorize lease release',()=>{
 const result=inspect2505RecoveryReadonly(()=>c2505Fixture());
 assert.equal(result.status,'READ_ONLY_OBSERVED');
 assert.equal(result.actualControllerSha,C2505_FIXED_SHA);
 assert.equal(result.ledgerFirstFail,'POSTCHECK_PENDING');
 assert.equal(result.postIssueNumber,2506);
 assert.equal(result.backup.protectedBefore,'PRESENT');
 assert.equal(result.backlog.openWindows,0);
 assert.equal(result.lease.held,true);
 assert.equal(result.lease.recoveryRequired,true);
 assert.equal(result.lease.ownerRequestIdentityVerified,null);
 assert.equal(result.recoveryEligible,false);
 assert.equal(result.installSuccessProven,false);
 assert.equal(result.operationalWrites,0);
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
 assert.equal(JSON.stringify(result).includes('secret-do-not-publish'),false);
});
test('C2505 reports unknown for wrong request, incomplete evidence or changing readback',()=>{
 const wrong=c2505Fixture();wrong.ledger.requestId='pc-foreign';
 assert.equal(project2505RecoveryReadonly(wrong).code,
  'C2505_LEDGER_IDENTITY_UNVERIFIED');
 const invalid=c2505Fixture();
 invalid.artifacts.artifacts.snapshotRoot='UNSAFE';
 assert.equal(project2505RecoveryReadonly(invalid).status,'STATE_UNKNOWN');
 const truncated=c2505Fixture();truncated.artifactReadbackCode='UPDATE_ARTIFACTS_UNVERIFIED';
 assert.equal(project2505RecoveryReadonly(truncated).status,'STATE_UNKNOWN');
 let n=0;
 const changed=inspect2505RecoveryReadonly(()=>{
  const x=c2505Fixture();if(++n===2)x.artifacts.artifacts.stageRoot='ABSENT';
  return x;
 });
 assert.equal(changed.code,'C2505_DOUBLE_READ_CHANGED');
 assert.equal(inspect2505RecoveryReadonly(()=>{throw Error('private');}).code,
  'C2505_READBACK_FAILED');
});

test('C2505 byte proof verifies saved Controller closure and baseline without exposing lease identity',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-c2505-proof-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const controlRoot=path.join(dir,'control'),maintenanceRoot=path.join(dir,'maintenance');
 const id='pc-update-8f413b02-4bb7-4d99-b71f-64d9c51a294a';
 const root=path.join(controlRoot,'backups','controller-update-'+id);
 const write=(file,body)=>{fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,typeof body==='string'?body:JSON.stringify(body));};
 const old='5e805bc907a4fb9e8d2fb2d53432bfec7b7cea59';
 const target='0f1effad0c58e8b7bd684aa638521180183ca902';
 const nonce='11111111-2222-4333-8444-555555555555';
 const stamp=['2026-11-20T14:20:19.000Z',
  '2026-11-20T14:25:00.000Z','2026-11-20T14:25:01.000Z'];
 const ledger={requestId:id,issueNumber:2505,installedShaBefore:old,targetSha:target,
  status:'RECOVERY_REQUIRED',firstFail:'POSTCHECK_PENDING',updatedAt:stamp[1]};
 const owner={pid:3210,nonce,at:stamp[0]};
 const marker={requestOwnerPid:3210,nonce,at:stamp[2]};
 const files={};
 for(const rel of ['controller/entry.mjs','controller/engine.mjs',
  'controller/operations.mjs','controller/common.mjs','config/operations.json']){
  const bytes='fixture:'+rel;
  files[rel]=createHash('sha256').update(bytes).digest('hex');
  write(path.join(root,'snapshot',rel),bytes);
 }
 const savedHost=JSON.stringify({controllerSourceSha:old,controllerFiles:files});
 const writerDataRoot=path.join(dir,'writer-data');
 const writerBytes=JSON.stringify({fixture:true});
 const writerSha=createHash('sha256').update(writerBytes).digest('hex');
 const baseline={files:{'config.json':writerSha},tasks:{'ZGMINI-PC-Local-Core':'b'}};
 write(path.join(writerDataRoot,'config.json'),writerBytes);
 write(path.join(maintenanceRoot,'backlog',id+'.json'),{schema:'ZGMINI_PC_BACKLOG_V1',requestId:id,windows:[{pausedAt:stamp[0],resumedAt:stamp[1]}],replays:{}});
 write(path.join(maintenanceRoot,'ledger',id+'.json'),ledger);
 write(path.join(maintenanceRoot,'leases/controller-install/owner.json'),owner);
 write(path.join(maintenanceRoot,'leases/controller-install/RECOVERY_REQUIRED.json'),marker);
 write(path.join(controlRoot,'host.json'),{controllerSourceSha:target});
 write(path.join(root,'snapshot/host.json'),savedHost);
 write(path.join(root,'previous-host.json'),savedHost);
 write(path.join(root,'PROTECTED_BEFORE.json'),baseline);
 const args={controlRoot,maintenanceRoot,writerDataRoot,
  protectedProbe:()=>baseline,pidProbe:()=>false};
 const good=inspect2505RecoveryByteProof(args);
 assert.equal(good.status,'READ_ONLY_OBSERVED');
 assert.equal(good.snapshotFilesVerified,true);
 assert.equal(good.previousHostMatchesSnapshot,true);
 assert.equal(good.protectedBaselineMatchesCurrent,true);
 assert.equal(good.ownerMarkerMatches,true);
 assert.equal(good.ownerPidPresent,false);
 assert.equal(good.leaseTimelineAligned,true);
 assert.equal(good.currentTargetMatches,true);
 assert.equal(good.leaseBoundToOriginalRequest,null);
 assert.equal(good.recoveryEligible,false);
 assert.equal(good.casDigests.currentWriterConfigSha256,writerSha);
 assert.match(good.casDigests.ownerSha256,/^[a-f0-9]{64}$/);
 assert.match(good.casDigests.markerSha256,/^[a-f0-9]{64}$/);
 assert.match(good.casDigests.ledgerSha256,/^[a-f0-9]{64}$/);
 assert.match(good.casDigests.snapshotHostSha256,/^[a-f0-9]{64}$/);
 assert.match(good.casDigests.protectedBeforeSha256,/^[a-f0-9]{64}$/);
 assert.match(good.casDigests.backlogSha256,/^[a-f0-9]{64}$/);
 assert.ok(Date.parse(good.writerConfigModifiedAtUtc)>0);
 assert.equal(good.operationalWrites,0);
 assert.equal(good.providerCalls,0);
 assert.equal(good.d1Writes,0);
 assert.equal(JSON.stringify(good).includes(nonce),false);
 const changedKnown=inspect2505RecoveryByteProof({...args,protectedProbe:()=>({
  files:{'config.json':writerSha},
  tasks:{'ZGMINI-PC-Local-Core':'different'}
 })});
 assert.equal(changedKnown.protectedBaselineMatchesCurrent,false);
 assert.equal(changedKnown.protectedDifferenceClass,'KNOWN_SCOPES');
 assert.deepEqual(changedKnown.protectedDifferenceScopes,['LOCAL_CORE_TASK']);
 const extraKey=inspect2505RecoveryByteProof({...args,protectedProbe:()=>({
  files:{'config.json':writerSha,'PRIVATE_PATH':'private'},tasks:{'ZGMINI-PC-Local-Core':'b'}
 })});
 assert.equal(extraKey.protectedDifferenceClass,'UNVERIFIED_EXTRA_KEYS');
 assert.equal(JSON.stringify(extraKey).includes('PRIVATE_PATH'),false);
 const drift=inspect2505RecoveryByteProof({...args,protectedProbe:()=>({
  files:{'config.json':writerSha},tasks:{'ZGMINI-PC-Local-Core':'changed'}
 })});
 assert.equal(drift.protectedBaselineMatchesCurrent,false);
 // A different live Writer hash than the injected protected snapshot must STOP.
 const changingConfig=inspect2505RecoveryByteProof({...args,protectedProbe:()=>({
  files:{'config.json':'a'.repeat(64)},tasks:{'ZGMINI-PC-Local-Core':'b'}
 })});
 assert.equal(changingConfig.code,'C2505_WRITER_CONFIG_READBACK_DRIFT');
 const modulePath=path.join(root,'snapshot/controller/entry.mjs');
 write(modulePath,'changed');
 assert.equal(inspect2505RecoveryByteProof(args).snapshotFilesVerified,false);
 fs.rmSync(path.join(root,'previous-host.json'));
 assert.equal(inspect2505RecoveryByteProof(args).status,'STATE_UNKNOWN');
});

test('C2505 Writer B source-only CAS proves exact original byte digest, not a changed baseline',()=>{
 const old='7965b337cf69a6d48cb152b1594833d64266a677';
 const latest='a96c35cbf43877e9f3f640e77c10dbe47ab5b067';
 const before='{\n  "enabled": true,\n  "source": "'+old+'",\n  "other": "preserve-this"\n}\n';
 const baselineHash=createHash('sha256').update(before).digest('hex');
 const now=Buffer.from(before.replace(old,latest));
 const ok=project2505WriterSourceOnlyDelta(now,baselineHash);
 assert.equal(ok.code,'C2505_WRITER_SOURCE_ONLY_REVERSED_EXACT');
 assert.equal(ok.sourceMatched,true);
 assert.equal(ok.reversesToOriginal,true);
 assert.equal(ok.recoveryEligible,false);
 assert.equal(ok.safeToReplaceProtectedBefore,false);
 assert.equal(JSON.stringify(ok).includes('preserve-this'),false);
 const altered=Buffer.from(before.replace(old,latest).replace('preserve-this','unexpected'));
 assert.equal(project2505WriterSourceOnlyDelta(altered,baselineHash).code,
  'C2505_WRITER_SOURCE_ONLY_REVERSE_DIFFERS');
 const outdated=Buffer.from(before);
 assert.equal(project2505WriterSourceOnlyDelta(outdated,baselineHash).code,
  'C2505_WRITER_SOURCE_NOT_LAST_RECEIPT');
 const duplicate=Buffer.from('{"source":"'+latest+'","nested":{"source":"'+latest+'"}}');
 assert.equal(project2505WriterSourceOnlyDelta(duplicate,baselineHash).code,
  'C2505_WRITER_SOURCE_FIELD_AMBIGUOUS');
 assert.equal(project2505WriterSourceOnlyDelta(now,'not-a-sha').code,
  'C2505_WRITER_SOURCE_BYTES_UNVERIFIED');
});

test('W05 #2821 fixed read-only CAS observes stable original bytes without claiming recovery',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'w05-2821-cas-'));
 const maintenanceRoot=path.join(root,'maintenance'),controlRoot=path.join(root,'control');
 const id='pc-update-c09a58ae-4d2d-4f70-ae66-aa64d976ee51';
 const old='2f3ebcf3518a5e9b694bafbb7e6331840a6a4a25';
 const target='08f0b656faa9ad5c46a813a0cdda4b43107eefbd';
 const backup=path.join(controlRoot,'backups','controller-update-'+id);
 const write=(p,b)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);};
 const entry=Buffer.from('export const safe=true;\n');
 const host={controllerSourceSha:old,
  controllerFiles:{'controller/entry.mjs':createHash('sha256').update(entry).digest('hex')}};
 const protectedBefore={files:{'config.json':'0'.repeat(64)},tasks:{}};
 const owner={pid:1234,nonce:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'};
 const marker={requestOwnerPid:owner.pid,nonce:owner.nonce};
 const ledger={requestId:id,issueNumber:2821,installedShaBefore:old,targetSha:target,
  status:'RECOVERY_REQUIRED',phase:'RECOVERY_REQUIRED',firstFail:'BACKED_UP'};
 write(path.join(maintenanceRoot,'ledger',id+'.json'),JSON.stringify(ledger));
 write(path.join(maintenanceRoot,'leases/controller-install/owner.json'),JSON.stringify(owner));
 write(path.join(maintenanceRoot,'leases/controller-install/RECOVERY_REQUIRED.json'),JSON.stringify(marker));
 write(path.join(controlRoot,'host.json'),JSON.stringify(host));
 write(path.join(backup,'snapshot/host.json'),JSON.stringify(host));
 write(path.join(backup,'snapshot/controller/entry.mjs'),entry);
 write(path.join(backup,'PROTECTED_BEFORE.json'),JSON.stringify(protectedBefore));
 const args={maintenanceRoot,controlRoot,lock:()=>({held:true,recoveryRequired:true}),
  isAlive:()=>false,protectedProbe:()=>protectedBefore};
 try{
  const observed=inspectW052821RecoveryCasReadonly(args);
  assert.equal(observed.status,'READ_ONLY_OBSERVED');
  assert.equal(observed.code,'W05_2821_FIXED_RECOVERY_CAS');
  assert.equal(observed.phase,'RECOVERY_REQUIRED');
  assert.equal(observed.firstFail,'BACKED_UP');
  assert.equal(observed.ownerMarkerSame,true);
  assert.equal(observed.ownerAlive,false);
  assert.equal(observed.hostSame,true);
  assert.equal(observed.backupFilesVerified,true);
  assert.equal(observed.protectionSame,true);
  for(const key of ['ledgerSha256','ownerSha256','markerSha256',
   'snapshotHostSha256','protectionSha256'])
   assert.match(observed.digests[key],/^[a-f0-9]{64}$/);
  assert.equal(observed.recoveryEligible,false);
  assert.equal(Object.hasOwn(observed,'checkoutCode'),false);
  assert.equal(observed.operationalWrites,0);
  assert.equal(JSON.stringify(observed).includes(owner.nonce),false);
  write(path.join(maintenanceRoot,'ledger',id+'.json'),JSON.stringify({...ledger,issueNumber:999}));
  assert.equal(inspectW052821RecoveryCasReadonly(args).code,
   'W05_2821_ORIGINAL_LEDGER_IDENTITY_DRIFT');
  write(path.join(maintenanceRoot,'ledger',id+'.json'),JSON.stringify(ledger));
  write(path.join(backup,'snapshot/controller/entry.mjs'),'altered');
  assert.equal(inspectW052821RecoveryCasReadonly(args).backupFilesVerified,false);
  assert.equal(inspectW052821RecoveryCasReadonly({...args,
   lock:()=>({held:false,recoveryRequired:false})}).status,'STATE_UNKNOWN');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});


test('W05 #2821 historical recovery and checkout evidence is explicit opt-in',()=>{
 const e=event('operating'),raw=JSON.parse(e.issue.body);
 const make=(role,probe,extra={})=>{const x=event(role);return {...x,issue:{...x.issue,
  body:JSON.stringify({...raw,role,probe,...extra})}};};
 const request=make('operating','w05-2821-recovery-cas-readonly');
 assert.equal(authenticateProcess(request,env,'operating').w052821RecoveryCas,true);
 assert.throws(()=>authenticateProcess(make('handoff','w05-2821-recovery-cas-readonly'),env,'handoff'));
 for(const extra of [{path:'E:/other'},{command:'cmd.exe'},
  {probe:'w05-2821-recovery-cas-readonly;taskkill'}])
  assert.throws(()=>authenticateProcess(make('operating','w05-2821-recovery-cas-readonly',extra),env,'operating'));
});
test('W05 #2821 collector invokes historical CAS and checkout once only on opt-in',()=>{
 let recoveryCalls=0,checkoutCalls=0;
 const result=collectW052821RecoveryReadonly({
  recovery:()=>{recoveryCalls++;return {status:'READ_ONLY_OBSERVED',code:'W05_2821_FIXED_RECOVERY_CAS'};},
  checkout:()=>{checkoutCalls++;return 'W05_CHECKOUT_BYTES_VERIFIED';}
 });
 assert.equal(recoveryCalls,1);assert.equal(checkoutCalls,1);
 assert.equal(result.status,'PASS');assert.equal(result.checkoutStatus,'PASS');
 assert.equal(result.operationalWrites,0);assert.equal(result.providerCalls,0);assert.equal(result.d1Writes,0);
 const unknown=collectW052821RecoveryReadonly({recovery:()=>({status:'STATE_UNKNOWN',code:'UNKNOWN'}),checkout:()=> 'W05_APPROVAL_MISSING'});
 assert.equal(unknown.status,'STATE_UNKNOWN');assert.equal(unknown.checkoutStatus,'STATE_UNKNOWN');
});

test('W05 #2821 rollback local checkout is read-only and checks pinned 5 files',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'w05-checkout-'));
 const id='pc-update-c09a58ae-4d2d-4f70-ae66-aa64d976ee51';
 const source='fda563c93f4680709788ba782ad1918abf74ff2d';
 const paths=['tools/controller-rollback-recovery.mjs','tools/update.mjs',
  'tools/maintenance-apply.mjs','tools/maintenance-contract.mjs',
  'tools/maintenance-lock.mjs'];
 const save=(rel,bytes)=>{
  const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});
  fs.writeFileSync(p,bytes);
 };
 const expected=paths.map((p,i)=>{
  const b=Buffer.from('trusted-'+i+'\n');
  save(p,b);
  return [p,createHash('sha256').update(b).digest('hex')];
 });
 const approval={schema:'ZGMINI_PC_ROLLBACK_APPROVAL_V1',approved:true,
  requestId:id,sourceSha:source,
  files:expected.map(([p,h])=>({path:p,sha256:h}))};
 const approvalPath='approvals/maintenance-recoveries/'+id+'.rollback.json';
 save(approvalPath,JSON.stringify(approval));
 const check=()=>inspectW052821CheckoutReadonly({checkoutRoot:root,expected});
 try{
  assert.equal(check(),'W05_CHECKOUT_BYTES_VERIFIED');
  save(paths[1],'tampered');
  assert.equal(check(),'W05_CHECKOUT_SOURCE_DRIFT');
  save(paths[1],Buffer.from('trusted-1\n'));
  save(approvalPath,JSON.stringify({...approval,sourceSha:'0'.repeat(40)}));
  assert.equal(check(),'W05_CHECKOUT_APPROVAL_DRIFT');
  fs.rmSync(path.join(root,approvalPath));
  assert.equal(check(),'W05_APPROVAL_MISSING');
  save(approvalPath,JSON.stringify(approval));
  fs.rmSync(path.join(root,paths[1]));
  assert.equal(check(),'W05_SOURCE_MISSING');
  save(paths[1],Buffer.from('trusted-1\n'));
  assert.equal(check(),'W05_CHECKOUT_BYTES_VERIFIED');
  assert.equal(inspectW052821CheckoutReadonly({checkoutRoot:path.join(root,'absent'),expected}),
   'W05_PROJECT_ROOT_UNAVAILABLE');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('W05 #2821 pinned PID chronology proves reuse only after original lease timestamp',()=>{
 const ownerAtUtc='2026-11-22T10:00:00.000Z';
 const cas={status:'READ_ONLY_OBSERVED',code:'W05_2821_FIXED_RECOVERY_CAS',
  firstFail:'BACKED_UP',ownerMarkerSame:true,ownerAlive:true,ownerPid:14356,
  ownerAtUtc,digests:{ownerSha256:
   'eb6c203bef862af8f24e95c6dc5b0c890c33d14e2ebfdef6bfb43df3548c98a0'}};
 const observe=(candidate,override={})=>
  classifyW052821OwnerPidChronology({...cas,...override},candidate);
 const reused=observe({pid:14356,state:'OBSERVED',
  startedAtUtc:'2026-11-23T04:50:00.000Z'});
 assert.equal(reused.status,'READ_ONLY_OBSERVED');
 assert.equal(reused.code,'W05_OWNER_PID_REUSED_AFTER_LEASE');
 assert.equal(reused.ownerAtUtc,ownerAtUtc);
 assert.equal(reused.processStartedAtUtc,'2026-11-23T04:50:00.000Z');
 assert.equal(reused.recoveryEligible,false);
 const sameWindow=observe({pid:14356,state:'OBSERVED',
  startedAtUtc:'2026-11-22T10:00:03.000Z'});
 assert.equal(sameWindow.code,'W05_OWNER_PID_IDENTITY_UNVERIFIED');
 const older=observe({pid:14356,state:'OBSERVED',
  startedAtUtc:'2026-11-22T09:00:00.000Z'});
 assert.equal(older.code,'W05_OWNER_PID_IDENTITY_UNVERIFIED');
 assert.equal(observe({pid:14356,state:'NOT_PRESENT'},
  {ownerAlive:false}).code,'W05_OWNER_PID_NOT_PRESENT');
 assert.equal(observe({pid:14356,state:'NOT_PRESENT'}).code,
  'W05_OWNER_PID_SNAPSHOT_CHANGED');
 for(const candidate of [
  {pid:99999,state:'OBSERVED',startedAtUtc:'2026-11-23T04:50:00Z'},
  {pid:14356,state:'UNKNOWN',startedAtUtc:null},
  {pid:14356,state:'OBSERVED',startedAtUtc:'invalid'}]){
  const result=observe(candidate);
  assert.equal(result.status,'STATE_UNKNOWN');assert.equal(result.recoveryEligible,false);
 }
 assert.equal(observe({pid:14356,state:'OBSERVED',
   startedAtUtc:'2026-11-23T04:50:00Z'},
  {digests:{ownerSha256:'0'.repeat(64)}}).code,
  'W05_OWNER_LEASE_CAS_UNVERIFIED');
 assert.equal(observe({pid:14356,state:'OBSERVED',
   startedAtUtc:'2026-11-23T04:50:00Z'},
  {ownerAtUtc:null}).code,
  'W05_OWNER_LEASE_TIME_UNVERIFIED');
 assert.doesNotMatch(JSON.stringify(reused),/nonce|commandline|token|credential/i);
});


test('W05 optional operator topology request admits only exact fixed operating read',()=>{
 const e=event();
 const body=JSON.parse(e.issue.body);
 const good={...e,issue:{...e.issue,body:JSON.stringify({...body,probe:'w05-operator-topology-readonly'})}};
 assert.equal(authenticateProcess(good,env,'operating').w05OperatorTopology,true);
 assert.throws(()=>authenticateProcess({...good,issue:{...good.issue,
  body:JSON.stringify({...body,probe:'arbitrary-command'})}},env,'operating'),/REQUEST_SCOPE_INVALID/);
 assert.throws(()=>authenticateProcess({...good,issue:{...good.issue,
  body:JSON.stringify({...body,probe:'w05-operator-topology-readonly',cmd:'arbitrary'})}},
  env,'operating'),/REQUEST_SCOPE_INVALID/);
 const handoff=event('handoff'),raw=JSON.parse(handoff.issue.body);
 assert.throws(()=>authenticateProcess({...handoff,issue:{...handoff.issue,
  body:JSON.stringify({...raw,probe:'w05-operator-topology-readonly'})}},env,'handoff'),/REQUEST_SCOPE_INVALID/);
});
test('W05 operator topology sanitizes fixed first-boundary classifications without SID or path',()=>{
 const rows={schema:'ZGMINI_W05_OPERATOR_TOPOLOGY_PROBE_V1',candidateTotal:3,
  cases:[{pid:101,reason:'PARENT_UNAVAILABLE'},
   {pid:102,reason:'SID_UNAVAILABLE'},{pid:103,reason:'EXPLORER_CHAIN_CANDIDATE'}]};
 const r=sanitizeW05OperatorTopologyProbe(rows);
 assert.equal(r.status,'PASS');assert.equal(r.code,'W05_OPERATOR_CANDIDATE_TOPOLOGY_COLLECTED');
 assert.equal(r.independentOperatorAttested,false);
 assert.equal(r.recoveryEligible,false);
 assert.deepEqual(r.cases.map(x=>x.firstBoundary),
  ['PARENT_UNAVAILABLE','SID_UNAVAILABLE','EXPLORER_CHAIN_CANDIDATE']);
 assert.equal(sanitizeW05OperatorTopologyProbe({schema:rows.schema,candidateTotal:0,cases:[]}).status,
  'STATE_UNKNOWN');
});

test('W05 operator topology denies untrusted/missing/cross-run data',()=>{
 const basic={schema:'ZGMINI_W05_OPERATOR_TOPOLOGY_PROBE_V1',candidateTotal:1,
  cases:[{pid:123,reason:'RUNNER_ANCESTRY'}]};
 for(const raw of [
  {...basic,cases:[{pid:123,reason:'INDEPENDENT_OPERATOR'}]},
  {...basic,cases:[{pid:123,reason:'PARENT_UNAVAILABLE',sid:'private'}]},
  {...basic,candidateTotal:2},
  {...basic,cases:[{pid:123,reason:'RUNNER_ANCESTRY'},{pid:123,reason:'RUNNER_ANCESTRY'}],candidateTotal:2},
  {...basic,cases:[]},
  {...basic,candidateTotal:-1},
  {...basic,candidateTotal:8,cases:Array.from({length:7},(_,i)=>({pid:i+1,reason:'PARENT_UNAVAILABLE'}))}
 ])assert.throws(()=>sanitizeW05OperatorTopologyProbe(raw));
});
test('W05 operator topology collector uses fixed read-only WMI on operating PC',()=>{
 const ctx={requestId:'2d605c34-939e-43e4-8ca1-58d678bf3862',
  issueNumber:2860,runId:'45120000000',attempt:'1'};
 const response={schema:'ZGMINI_W05_OPERATOR_TOPOLOGY_PROBE_V1',candidateTotal:2,
  cases:[{pid:2399,reason:'PARENT_UNAVAILABLE'},
   {pid:2500,reason:'RUNNER_ANCESTRY'}]};
 let count=0;
 const opts={platform:()=> 'win32',hostname:()=> 'PC',exists:()=>true,
  spawn:(exe,args,options)=>{
   count++;
   assert.ok(exe.endsWith('powershell.exe'));
   assert.deepEqual(args.slice(0,4),['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand']);
   const ps=Buffer.from(args[4],'base64').toString('utf16le');
   assert.match(ps,/Get-CimInstance/);
   assert.match(ps,/Invoke-CimMethod/);
   assert.match(ps,/GetOwnerSid/);
   assert.doesNotMatch(ps,/Set-ScheduledTask|Remove-Item|taskkill|reg add|workflow enable/i);
   assert.equal(options.shell,false);
   return {status:0,stdout:JSON.stringify(response)};
  }};
 const localEnv={...env,RUNNER_NAME:'zgmini-pc-01',COMPUTERNAME:'PC'};
 const r=collectW05OperatorTopology(ctx,localEnv,opts);
 assert.equal(count,1);assert.equal(r.status,'PASS');
 assert.equal(r.code,'W05_OPERATOR_CANDIDATE_TOPOLOGY_COLLECTED');
 assert.equal(r.cases.length,2);
 assert.equal(r.operationalWrites,0);assert.equal(r.recoveryEligible,false);
 assert.equal(r.independentOperatorAttested,false);
 assert.equal(r.ownerSidsCaptured,false);assert.equal(r.commandLinesCaptured,false);
 assert.doesNotMatch(JSON.stringify(r),/PRIVATE_SECRET|"commandLine"\\s*:|"sid"\\s*:|"userName"\\s*:/i);
 const txt=w05OperatorTopologyText(r);
 assert.match(txt,/candidate.2399=PARENT_UNAVAILABLE/);
 assert.match(txt,/independentOperatorAttested=false/);
 assert.doesNotMatch(txt,/SID-[0-9]|CommandLine|token|environment/i);
 assert.equal(collectW05OperatorTopology(ctx,{...localEnv,RUNNER_NAME:'untrusted'},opts).status,'BLOCKED');
 assert.equal(count,1);
 const failed=collectW05OperatorTopology(ctx,localEnv,{...opts,
  spawn:()=>({status:2,stderr:'PRIVATE_SECRET'})});
 assert.equal(failed.code,'W05_OPERATOR_WMI_UNAVAILABLE');
 assert.doesNotMatch(JSON.stringify(failed),/PRIVATE_SECRET/);
});

test('fixed #2960 protection probe compares exact baseline and fails closed',()=>{
 const before={files:{'config.json':'a'.repeat(64),'core.json':'b'.repeat(64)},
  tasks:{'ZGMINI-PC-Local-Core':{enabled:true}}};
 const identical=structuredClone(before);
 const changed=structuredClone(before);
 changed.files['config.json']='c'.repeat(64);
 assert.equal(compare2960ProtectedBaseline(before,identical),true);
 assert.equal(compare2960ProtectedBaseline(before,changed),false);
 assert.equal(compare2960ProtectedBaseline(null,identical),null);
 assert.equal(compare2960ProtectedBaseline(before,{files:{}}),null);
 assert.equal(compare2960ProtectedBaseline([],identical),null);
 assert.equal(typeof compare2960ProtectedBaseline(before,identical),'boolean');
});

test('fixed #2960 drift scope is descriptive only and never approves recovery',()=>{
 const before={files:{'config.json':'a'.repeat(64),
  'quota-runner.cmd':'b'.repeat(64),'run-local.cmd':'c'.repeat(64)},
  tasks:{'ZGMINI-PC-Local-Core':'d'.repeat(64),
   'ZGMINI-PC-Local-Korea':'e'.repeat(64)}};
 const same=structuredClone(before);
 assert.equal(classify2960ProtectionDifference(before,same),'UNCHANGED');
 const writer=structuredClone(before);
 writer.files['config.json']='f'.repeat(64);
 assert.equal(classify2960ProtectionDifference(before,writer),'WRITER_CONFIG_ONLY');
 const task=structuredClone(writer);
 task.tasks['ZGMINI-PC-Local-Core']='0'.repeat(64);
 assert.equal(classify2960ProtectionDifference(before,task),'OTHER_PROTECTED_DRIFT');
 const secondFile=structuredClone(writer);
 secondFile.files['quota-runner.cmd']='1'.repeat(64);
 assert.equal(classify2960ProtectionDifference(before,secondFile),'OTHER_PROTECTED_DRIFT');
 const invalid=structuredClone(writer);
 invalid.files['config.json']='not-a-hash';
 assert.equal(classify2960ProtectionDifference(before,invalid),'OTHER_PROTECTED_DRIFT');
 assert.equal(classify2960ProtectionDifference(null,writer),'UNVERIFIED');
 assert.equal(classify2960ProtectionDifference(before,{files:{}}),'UNVERIFIED');
});

test('fixed #2960 lease lineage requires exact original journal, owner and recovery timing',()=>{
 const ledger={requestId:'pc-update-e8767e20-6bad-4418-97c6-561cf79a8213',
  issueNumber:2960,status:'RECOVERY_REQUIRED',
  firstFail:'POSTCHECK_PENDING',postIssueNumber:2965,
  updatedAt:'2026-11-23T12:26:43.563Z'};
 const owner={pid:18001,nonce:'e8767e20-6bad-4418-97c6-561cf79a8213',
  at:'2026-11-23T12:15:00.000Z'};
 const marker={requestOwnerPid:owner.pid,nonce:owner.nonce,
  at:'2026-11-23T12:26:43.800Z'};
 const valid=assess2960OriginalLeaseLineage(ledger,owner,marker);
 assert.deepEqual(valid,{originalLedgerMatches:true,ownerMarkerMatches:true,
  recoveryTimelineMatches:true,correlated:true});
 assert.doesNotMatch(JSON.stringify(valid),/18001|e8767e20/);
 assert.equal(assess2960OriginalLeaseLineage(
  {...ledger,requestId:'pc-update-00000000-0000-4000-8000-000000000000'},
  owner,marker).correlated,false);
 assert.equal(assess2960OriginalLeaseLineage(
  {...ledger,issueNumber:2999},owner,marker).correlated,false);
 assert.equal(assess2960OriginalLeaseLineage(
  {...ledger,postIssueNumber:2966},owner,marker).correlated,false);
 assert.equal(assess2960OriginalLeaseLineage(
  ledger,owner,{...marker,requestOwnerPid:100}).correlated,false);
 assert.equal(assess2960OriginalLeaseLineage(
  ledger,owner,{...marker,nonce:'00000000-0000-4000-8000-000000000000'}).correlated,false);
 assert.equal(assess2960OriginalLeaseLineage(
  ledger,owner,{...marker,at:'2026-11-23T12:27:10.000Z'}).correlated,false);
 assert.equal(assess2960OriginalLeaseLineage(
  ledger,{...owner,at:'2026-11-23T12:26:44.000Z'},marker).correlated,false);
 assert.equal(assess2960OriginalLeaseLineage(null,null,null).correlated,false);
});

test('#2960 installed reconciliation is all-or-nothing and never rewrites historical postcheck',()=>{
 const base={
  originalLedger:true,ownerAndMarker:true,ownerDead:true,
  controllerVerified:true,maintenanceVerified:true,
  workflowActive:true,backlogReconciled:true,supervisorVerified:true,
  protectedWriterPreserved:true,sourceAndCasVerified:true,
  currentAReceiptVerified:true,operatorVerified:true
 };
 const allowed=classifyInstalledReconciliationProof(base);
 assert.equal(allowed.status,'INSTALLED_RECONCILIATION_ELIGIBLE');
 assert.equal(allowed.originalPostcheckVerified,false);
 assert.equal(allowed.originalLedgerPreserved,true);
 const all=Object.keys(base);
 for(const name of all){
  const denied=classifyInstalledReconciliationProof({...base,[name]:false});
  assert.equal(denied.status,'RECOVERY_REQUIRED',name);
  assert.equal(denied.originalPostcheckVerified,false);
  assert.equal(denied.checks[
   {originalLedger:'ORIGINAL_LEDGER',ownerAndMarker:'EXACT_OWNER_AND_DEAD',
    ownerDead:'EXACT_OWNER_AND_DEAD',controllerVerified:'CURRENT_TARGET_BYTES',
    maintenanceVerified:'MAINTAINER_BYTES',workflowActive:'ACTIVE_WORKFLOW',
    backlogReconciled:'BACKLOG_RECONCILED',
    supervisorVerified:'CURRENT_SUPERVISOR',
    protectedWriterPreserved:'CURRENT_PROTECTION',
    sourceAndCasVerified:'EXACT_SOURCE_AND_CAS',
    currentAReceiptVerified:'CURRENT_A_SUCCESS',
    operatorVerified:'INDEPENDENT_OPERATOR'}[name]],false,name);
 }
 assert.equal(classifyInstalledReconciliationProof(null).status,'RECOVERY_REQUIRED');
 assert.equal(classifyInstalledReconciliationProof({...base,ownerDead:null}).status,'RECOVERY_REQUIRED');
 assert.equal(classifyInstalledReconciliationProof({...base,currentAReceiptVerified:'PASS'}).status,'RECOVERY_REQUIRED');
});
test('#2960 B reconciliation is not callable inside any Actions or isolated runner',()=>{
 assert.throws(()=>maintenanceRecoveryMain([
  'reconcile-installed','--request-id',
  'pc-update-e8767e20-6bad-4418-97c6-561cf79a8213',
  '--source-sha','a'.repeat(40)]),/RECOVERY_OPERATOR_WINDOWS_REQUIRED/);
});

test('D05 theme final-output probe admits only the fixed operating scope',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const request=(probe,extra={})=>({...e,issue:{...e.issue,body:JSON.stringify({...p,probe,...extra})}});
 const exact=request('d05-theme-final-outputs-readonly');
 assert.equal(authenticateProcess(exact,env,'operating').d05ThemeFinalOutputs,true);
 assert.throws(()=>authenticateProcess(exact,env,'handoff'));
 assert.throws(()=>authenticateProcess(request('d05-theme-final-outputs-readonly',{path:'E:/outside'}),env,'operating'));
 assert.throws(()=>authenticateProcess(request('d05-theme-final-outputs-readonly --other'),env,'operating'));
 const txt=toText({schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',d05ThemeFinalOutputs:{
  code:'D05_THEME_FINAL_OUTPUTS_INCOMPLETE',distinctThemeCount:12,dailyFinalScorePoints:45,
  currentReceiptMatched:false,archiveScanComplete:true}});
 assert.match(txt,/d05ThemeCount=12/);
 assert.match(txt,/d05DailyPoints=45/);
});


test('D05 configured registration probe is fixed scope, operating-only, and count-only',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const request=(probe,extra={})=>({...e,issue:{...e.issue,body:JSON.stringify({...p,probe,...extra})}});
 const exact=request('d05-configured-registration-readonly');
 assert.equal(authenticateProcess(exact,env,'operating').d05ConfiguredRegistrations,true);
 assert.throws(()=>authenticateProcess(exact,env,'handoff'));
 assert.throws(()=>authenticateProcess(request('d05-configured-registration-readonly',{path:'E:/secret'}),env,'operating'));
 assert.throws(()=>authenticateProcess(request('d05-configured-registration-readonly cmd'),env,'operating'));
 const txt=toText({schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',d05ConfiguredRegistrations:{
  code:'D05_CONFIGURED_REGISTRATIONS_READONLY',registeredDefinitionCount:1,
  registryManifestSha256:'a'.repeat(64)}});
 assert.match(txt,/d05ConfiguredDefinitionCount=1/);
 assert.match(txt,/d05ConfiguredInventoryHash=/);
});


test('#3160 scoped CAS read-only request accepts only exact operating probe',()=>{
 const raw=event(),request=JSON.parse(raw.issue.body);
 const mk=(probe,extra={})=>({...raw,issue:{...raw.issue,
  body:JSON.stringify({...request,probe,...extra})}});
 const exact=mk('c3160-rollback-cas-readonly');
 assert.equal(authenticateProcess(exact,env,'operating').c3160RecoveryCas,true);
 assert.throws(()=>authenticateProcess(exact,env,'handoff'));
 assert.throws(()=>authenticateProcess(mk('c3160-rollback-cas-readonly',{path:'E:/other'}),env,'operating'));
 assert.throws(()=>authenticateProcess(mk('c3160-rollback-cas-readonly;cmd'),env,'operating'));
});

test('#3160 exact BACKED_UP CAS is bound to immutable bytes and never approves recovery',()=>{
 const id='pc-update-56444e31-5488-48df-aea9-474d259cb198';
 const m='E:/ZGmini/automation/pc-maintenance';
 const c='E:/ZGmini/automation/pc-control';
 const backup=path.join(c,'backups','controller-update-'+id);
 const sha=x=>createHash('sha256').update(x).digest('hex');
 const host={controllerSourceSha:'4396d2bb326d86b8ce9e27c528519bf0090b8e9e',
  controllerFiles:{'controller/operations.mjs':sha('original controller file')}};
 const nonce='56444e31-5488-48df-aea9-474d259cb198';
 const owner={pid:12345,nonce},marker={requestOwnerPid:12345,nonce};
 const ledger={requestId:id,issueNumber:3160,status:'RECOVERY_REQUIRED',
  firstFail:'BACKED_UP',installedShaBefore:host.controllerSourceSha,
  targetSha:'56a3d9d7420709714a45dac37aeab74d055f4265'};
 const baseline={files:{'config.json':'a'.repeat(64)},tasks:{core:'b'.repeat(64)}};
 const backlog={schema:'ZGMINI_PC_BACKLOG_V1',requestId:id,
  windows:[{pausedAt:'2026-11-24T03:15:00Z',resumedAt:null}],replays:{}};
 const entries=[
  [path.join(m,'ledger',id+'.json'),ledger],
  [path.join(m,'leases/controller-install/owner.json'),owner],
  [path.join(m,'leases/controller-install/RECOVERY_REQUIRED.json'),marker],
  [path.join(c,'host.json'),host],
  [path.join(backup,'snapshot/host.json'),host],
  [path.join(backup,'PROTECTED_BEFORE.json'),baseline],
  [path.join(m,'backlog',id+'.json'),backlog],
  [path.join(backup,'snapshot/controller/operations.mjs'),'original controller file'],
  [path.join(c,'controller/operations.mjs'),'original controller file']
 ];
 const bytes=new Map(entries.map(([key,v])=>[key,Buffer.from(
  typeof v==='string'?v:JSON.stringify(v))]));
 const read=p=>{if(!bytes.has(p))throw Error('not found');return bytes.get(p);};
 const stat=p=>{const v=read(p);return{isFile:()=>true,isSymbolicLink:()=>false,size:v.length};};
 const run=()=>inspect3160RecoveryCasReadonly({
  maintenanceRoot:m,controlRoot:c,read,stat,protectedProbe:()=>baseline,
  lock:()=>({held:true,recoveryRequired:true}),pidProbe:()=>false});
 const result=run();
 assert.equal(result.status,'READ_ONLY_OBSERVED');
 assert.equal(result.ownerMarkerMatches,true);
 assert.equal(result.ownerPidObservation,'PID_NOT_PRESENT');
 assert.equal(result.snapshotHostSameAsCurrent,true);
 assert.equal(result.backupFilesVerified,true);
 assert.equal(result.liveFilesVerified,true);
 assert.equal(result.protectionDifference,'UNCHANGED');
 assert.equal(result.backlog.openWindows,1);
 for(const v of Object.values(result.digests))assert.match(v,/^[a-f0-9]{64}$/);
 assert.equal(result.recoveryEligible,false);
 assert.equal(result.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(result),/12345|56444e31-5488-48df-aea9-474d259cb198-rawsecret/);
 bytes.set(path.join(m,'ledger',id+'.json'),Buffer.from(JSON.stringify({...ledger,issueNumber:9999})));
 assert.equal(run().code,'C3160_LEDGER_IDENTITY_OR_PHASE_DRIFT');
 bytes.delete(path.join(m,'leases/controller-install/RECOVERY_REQUIRED.json'));
 assert.equal(run().code,'C3160_ORIGINAL_FILES_UNAVAILABLE');
});


test('#3160 ENOENT preflight distinguishes absent local manifest from original lease without writes',()=>{
 const id='pc-update-56444e31-5488-48df-aea9-474d259cb198';
 const root='E:/ZGmini/projects/zgmini-pc-control';
 const maintenance='E:/ZGmini/automation/pc-maintenance';
 const manifestPath=path.join(root,'approvals/maintenance-recoveries',id+'.rollback.json');
 const packagePath=path.join(maintenance,'approved',id+'.json');
 const toolPath=path.join(root,'tools/controller-rollback-recovery.mjs');
 const data=new Map([[packagePath,Buffer.from('{}')],[toolPath,Buffer.from('not pinned')]]);
 const read=p=>{if(!data.has(p))throw Object.assign(Error('missing'),{code:'ENOENT'});return data.get(p);};
 const stat=p=>{
  if(p===path.join(maintenance,'leases/controller-recovery'))throw Object.assign(Error('missing'),{code:'ENOENT'});
  const b=read(p);return{isFile:()=>true,isDirectory:()=>false,isSymbolicLink:()=>false,size:b.length};
 };
 const run=()=>inspect3160RollbackPreflightReadonly({checkoutRoot:root,
  maintenanceRoot:maintenance,read,stat,list:()=>[],
  gitAvailable:()=>({status:0}),gitCheck:()=>({status:1,stdout:Buffer.alloc(0)})});
 const before=run();
 assert.equal(before.status,'READ_ONLY_OBSERVED');
 assert.equal(before.localApproval,'ABSENT');
 assert.equal(before.approvalIdentity,'MISSING');
 assert.equal(before.localApprovedPackage,'PRESENT');
 assert.equal(before.checkoutHeadApproval,'NOT_READABLE_FROM_HEAD');
 assert.equal(before.recoveryClaim,'ABSENT');
 assert.equal(before.recoveryRecordCount,0);
 assert.equal(before.localRecoveryToolShaVerified,false);
 assert.equal(before.recoveryEligible,false);
 assert.equal(before.operationalWrites,0);
 const approved={schema:'ZGMINI_PC_ROLLBACK_APPROVAL_V1',approved:true,requestId:id,
  sourceSha:'a19ce199142d64b0aa6de800f1c2c6d9b07c141c',
  ledgerSha256:'9359ea893172168cc96c67990310f2b9f87141ea6765571abbdc8f73a3444c71'};
 data.set(manifestPath,Buffer.from(JSON.stringify(approved)));
 const after=run();
 assert.equal(after.localApproval,'PRESENT');
 assert.equal(after.approvalIdentity,'EXPECTED_IDENTITY');
 assert.equal(after.recoveryEligible,false);
});


test('D05 #3178 private final receipt probe is exact, operating-only and refuses paths',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const request=(probe,extra={})=>({...e,issue:{...e.issue,
  body:JSON.stringify({...p,probe,...extra})}});
 const q=request('d05-private-final-events-readonly');
 assert.equal(authenticateProcess(q,env,'operating').d05PrivateFinalReceipt,true);
 assert.throws(()=>authenticateProcess(q,env,'handoff'));
 assert.throws(()=>authenticateProcess(request('d05-private-final-events-readonly;cmd'),env,'operating'));
 assert.throws(()=>authenticateProcess(request('d05-private-final-events-readonly',{path:'E:/SECRET'}),env,'operating'));
});

test('D05 #3178 actual private receipt validates both immutable bytes and run linkage',()=>{
 
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'d05-private-receipt-'));
 const dir=path.join(root,'pc-writer','marketparquet-paid'),derived=path.join(dir,'derived');
 const calc='2026-11-24T05:01:30.000Z',confirmedDate='2026-11-24',
  privateSha='a'.repeat(64);
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
 try{
  fs.mkdirSync(derived,{recursive:true});
  const envelope={schema:'ZGMINI_D05_PRIVATE_THEME_FINAL_EVENTS_R1',
   privateBodySha256:privateSha,sourceVersion:'b'.repeat(64),
   registrySha256:'c'.repeat(64),calculatedAt:calc,
   confirmedObservationDate:confirmedDate,
   events:[{scoreId:'theme:ai-software',phase:'CONFIRMED',
    asOfDate:confirmedDate,calculatedAt:calc,score:51,secret:'SECRET_SCORE'}]};
  const bytes=Buffer.from(JSON.stringify(envelope)),receiptSha=hash(bytes);
  const receipt=path.join(derived,'d05-private-final-theme-'+receiptSha+'.json');
  fs.writeFileSync(receipt,bytes);
  const run={confirmedDate,privateStored:{status:'PRIVATE_STORED_READBACK_VERIFIED',
   count:1,bodySha256:privateSha,secret:'SECRET_INPUT'},
   d05PrivateFinalOutputReadback:{status:'LOCAL_PRIVATE_FINAL_THEME_EVENTS_VERIFIED',
    calculatedAt:calc,confirmedObservationDate:confirmedDate,
    scoreCount:1,privateBodySha256:privateSha,finalEventBodySha256:receiptSha},
   credentials:'SECRET_TOKEN'};
  const report=path.join(dir,'theme-last-run.json');
  fs.writeFileSync(report,JSON.stringify(run));
  const ok=inspectD05PrivateFinalReceiptReadonly({root,now:Date.parse(calc)+90000});
  // The incorrect parent-level lookup must remain absent; the production
  // pc-writer subdirectory is the only accepted fixed path.
  assert.equal(fs.existsSync(path.join(root,'marketparquet-paid','theme-last-run.json')),false);
  assert.equal(ok.status,'PASS');
  assert.equal(ok.receiptMatched,true);
  assert.equal(ok.scoreCount,1);
  assert.equal(ok.calculatedAt,calc);
  assert.equal(ok.finalEventBodySha256,receiptSha);
  assert.equal(ok.operationalWrites,0);
  assert.doesNotMatch(JSON.stringify(ok),/SECRET|score:51|SECRET_INPUT/);
  assert.equal(ok.privateBodySha256,privateSha);
  const serialized=serializeProcessResult({schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
   d05PrivateFinalReceipt:ok});
  assert.ok(Buffer.byteLength(serialized)<32768);
  assert.match(toText({schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
   d05PrivateFinalReceipt:ok}),/d05PrivateReceiptMatched=true/);
  fs.writeFileSync(receipt,Buffer.from(JSON.stringify({...envelope,secret:'SECRET_TAMPER'})));
  assert.equal(inspectD05PrivateFinalReceiptReadonly({root,now:Date.parse(calc)+90000}).code,
   'D05_PRIVATE_RECEIPT_HASH_MISMATCH');
  fs.writeFileSync(receipt,bytes);
  fs.writeFileSync(report,JSON.stringify({...run,confirmedDate:'2026-11-23'}));
  assert.equal(inspectD05PrivateFinalReceiptReadonly({root,now:Date.parse(calc)+90000}).code,
   'D05_PRIVATE_RUN_RECEIPT_MISMATCH');
  fs.writeFileSync(report,JSON.stringify({...run,d05PrivateFinalOutputReadback:
   {status:'NO_VERIFIED_PRIVATE_FINAL_OUTPUT'}}));
  assert.equal(inspectD05PrivateFinalReceiptReadonly({root,now:Date.parse(calc)+90000}).code,
   'D05_PRIVATE_OUTPUT_NOT_VERIFIED');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('CNN pinned static guard uses existing operating-only probe and no caller paths',()=>{
 const e=event(),body=JSON.parse(e.issue.body);
 const request={...body,probe:'cnn-sidecar-static-guard-readonly'};
 const exact={...e,issue:{...e.issue,body:JSON.stringify(request)}};
 assert.equal(authenticateProcess(exact,env,'operating').cnnSidecarStaticGuard,true);
 assert.throws(()=>authenticateProcess(exact,env,'handoff'));
 for(const data of [
  {...request,path:'E:/other'}, {...request,script:'unsafe'},
  {...request,probe:'cnn-sidecar-static-guard-readonly;cmd'},
  {...request,probe:'cnn-source-full-text-readonly'}
 ]){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify(data)}},env,'operating'));
 }
});

test('CNN static projection exposes only pinned candidates, never raw private text',()=>{
 const raw={ledgerStatus:'READ',scriptStatus:[
  'archive-run.mjs','run-original-then-archive.vbs',
  'archive-core-r10.mjs','verified-checks-r10.mjs'
 ].map(file=>({file,status:'MATCH',modifiedAfterLedger:false})),
 ledgerOriginCandidates:['archive-run.mjs'],
 sourceGuardCandidates:[{file:'archive-run.mjs',line:42,kind:'GIT_REFERENCE',
  secret:'DO_NOT_EXPOSE'}],reasonConcepts:['SOURCE','SHA'],
 matchingErrorSite:'NONE',rawSource:'DO_NOT_EXPOSE',reason:'DO_NOT_EXPOSE'};
 const result=projectCnnSidecarStaticGuard(raw);
 assert.equal(result.status,'PASS');
 assert.equal(result.sidecarFailureResolved,false);
 assert.equal(result.sameLedgerSnapshotVerified,false);
 assert.deepEqual(result.sourceGuardCandidates,[{file:'archive-run.mjs',line:42,
  kind:'GIT_REFERENCE'}]);
 assert.equal(result.operationalWrites,0);
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
 assert.ok(!JSON.stringify(result).includes('DO_NOT_EXPOSE'));
 for(const invalid of [
  {...raw,sourceGuardCandidates:[{file:'private.txt',line:1,kind:'GIT_REFERENCE'}]},
  {...raw,scriptStatus:raw.scriptStatus.map((x,i)=>i===0?{...x,modifiedAfterLedger:true}:x)},
  {...raw,ledgerStatus:'CHANGED_DURING_DIAGNOSIS'},
  {...raw,reasonConcepts:['SOURCE','SECRET']},
  {...raw,sourceGuardCandidates:[{file:'archive-run.mjs',line:0,kind:'GIT_REFERENCE'}]}
 ]){
  const r=projectCnnSidecarStaticGuard(invalid);
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.deepEqual(r.sourceGuardCandidates,[]);
  assert.equal(r.sidecarFailureResolved,false);
 }
});


test('CNN Git predicate probe is fixed operating-only and rejects arbitrary inputs',()=>{
 const e=event(),body=JSON.parse(e.issue.body);
 const request={...body,probe:'cnn-sidecar-git-predicates-readonly'};
 const exact={...e,issue:{...e.issue,body:JSON.stringify(request)}};
 assert.equal(authenticateProcess(exact,env,'operating').cnnSidecarGitPredicates,true);
 assert.throws(()=>authenticateProcess(exact,env,'handoff'));
 for(const extra of [
  {path:'C:/unexpected'},{script:'archive-run.mjs'},
  {probe:'cnn-sidecar-git-predicates-readonly;cmd'},
  {checkout:'E:/different'}
 ]){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...request,...extra})}},env,'operating'));
 }
});
test('CNN Git evidence differentiates mismatch, dirty, unknown and verified bounds',async()=>{
 const {projectCnnGitEvidence,inspectCnnGitPredicatesReadonly}=
  await import('../controller/cnn-sidecar-git-predicates-readonly.mjs');
 const raw={sourcePin:true,ledgerStable:true,ledgerStatus:'BLOCKED',
  head:'a'.repeat(40),approved:'b'.repeat(40),checkpoint:'a'.repeat(40),
  gitVerified:true,trackedClean:false,mentionsCheckout:true,guardSites:true,
  secret:'SECRET_PRIVATE_SOURCE_DO_NOT_LEAK'};
 const output=projectCnnGitEvidence(raw);
 assert.equal(output.status,'PASS');
 assert.equal(output.gitHeadMatchesConfig,false);
 assert.equal(output.trackedTreeClean,false);
 assert.equal(output.gitHeadMatchesCheckpoint,true);
 assert.equal(output.ledgerBlocked,true);
 assert.equal(output.failurePredicateResolved,false);
 assert.equal(output.sidecarFailureResolved,false);
 assert.equal(output.operationalWrites,0);
 assert.ok(!JSON.stringify(output).includes('SECRET_PRIVATE_SOURCE_DO_NOT_LEAK'));
 for(const bad of [
  {...raw,sourcePin:false},{...raw,ledgerStable:false},
  {...raw,gitVerified:false},{...raw,approved:null},
  {...raw,trackedClean:null},{...raw,head:'invalid'},
 ]){
  const uncertain=projectCnnGitEvidence(bad);
  assert.equal(uncertain.status,'STATE_UNKNOWN');
  assert.equal(uncertain.failurePredicateResolved,false);
 }
 const wrongRoot=inspectCnnGitPredicatesReadonly('/unapproved/location');
 assert.equal(wrongRoot.status,'STATE_UNKNOWN');
 assert.equal(wrongRoot.operationalWrites,0);
});

test('CNN tracks untracked-only dirt separately from tracked status with safe classification',async()=>{
 const {projectCnnGitEvidence}=await import('../controller/cnn-sidecar-git-predicates-readonly.mjs');
 const base={sourcePin:true,ledgerStable:true,ledgerStatus:'BLOCKED',
  head:'a'.repeat(40),approved:'a'.repeat(40),checkpoint:'a'.repeat(40),
  gitVerified:true,trackedClean:true,wholeTreeClean:false,
  mentionsCheckout:true,guardSites:true,
  sourceStatusGuardClass:'DEFAULT_OR_UNKNOWN',
  sourceText:'PRIVATE_SOURCE_DO_NOT_LOG',
  untrackedStatus:'?? SECRET_CREDENTIALS.txt'};
 const x=projectCnnGitEvidence(base);
 assert.equal(x.status,'PASS');
 assert.equal(x.gitHeadMatchesConfig,true);
 assert.equal(x.trackedTreeClean,true);
 assert.equal(x.wholeTreeClean,false);
 assert.equal(x.untrackedOnlyDirty,true);
 assert.equal(x.sourceStatusGuardClass,'DEFAULT_OR_UNKNOWN');
 assert.equal(x.failurePredicateResolved,false);
 assert.equal(x.sidecarFailureResolved,false);
 assert.equal(x.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(x),/PRIVATE_SOURCE_DO_NOT_LOG|SECRET_CREDENTIALS/);
 const clean=projectCnnGitEvidence({...base,wholeTreeClean:true});
 assert.equal(clean.untrackedOnlyDirty,false);
 const unknown=projectCnnGitEvidence({...base,wholeTreeClean:null});
 assert.equal(unknown.wholeTreeClean,null);
 assert.equal(unknown.untrackedOnlyDirty,null);
 const invalid=projectCnnGitEvidence({...base,sourceStatusGuardClass:'SECRET_VALUE'});
 assert.equal(invalid.sourceStatusGuardClass,'UNVERIFIED');
 const withoutPin=projectCnnGitEvidence({...base,sourcePin:false});
 assert.equal(withoutPin.sourceStatusGuardClass,'UNVERIFIED');
 assert.equal(withoutPin.status,'STATE_UNKNOWN');
});

test('CNN pinned SOURCE SHA origin classifier returns only bounded static classes',async()=>{
 const {classifyPinnedCnnGuardOrigin,projectCnnGitEvidence}=
  await import('../controller/cnn-sidecar-git-predicates-readonly.mjs');
 const source=[
  'const EXPECTED_SOURCE_SHA="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";',
  'const secret="PRIVATE_TOKEN_MUST_NOT_ESCAPE";',
  "const v=execFileSync('git',['rev-parse','HEAD']);",
  "if(!v) throw Error('SOURCE SHA');"
 ].join('\n');
 const a=classifyPinnedCnnGuardOrigin(source,'b'.repeat(40));
 assert.equal(a.reasonLine,4);
 assert.equal(a.reasonSiteClass,'THROW');
 assert.equal(a.gitBinaryClass,'PATH_LOOKUP');
 assert.equal(a.fixedShaRelation,'MISMATCH');
 assert.doesNotMatch(JSON.stringify(a),/PRIVATE_TOKEN|aaaaaaaa|bbbbbbbb/);
 const b=classifyPinnedCnnGuardOrigin(source,'a'.repeat(40));
 assert.equal(b.fixedShaRelation,'MATCH');
 const c=classifyPinnedCnnGuardOrigin(source.replace("throw Error('SOURCE SHA');",
  "need(v,'SOURCE SHA');"),'a'.repeat(40));
 assert.equal(c.reasonSiteClass,'CHECK_HELPER');
 const d=classifyPinnedCnnGuardOrigin('const z=10;','a'.repeat(40));
 assert.equal(d.reasonSiteClass,'NO_DIRECT_LITERAL');
 assert.equal(d.gitBinaryClass,'UNVERIFIED');
 const e=classifyPinnedCnnGuardOrigin(source+'\nthrow Error("SOURCE SHA");','a'.repeat(40));
 assert.equal(e.reasonLine,null);
 assert.equal(e.reasonSiteClass,'MULTIPLE_LITERAL_SITES');
 const old={sourcePin:true,ledgerStable:true,ledgerStatus:'BLOCKED',
  head:'b'.repeat(40),approved:'b'.repeat(40),checkpoint:'b'.repeat(40),
  gitVerified:true,trackedClean:true,wholeTreeClean:true,guardSites:true,
  guardOrigin:a};
 const projected=projectCnnGitEvidence(old);
 assert.equal(projected.guardOrigin.reasonLine,4);
 assert.equal(projected.guardOrigin.gitBinaryClass,'PATH_LOOKUP');
 assert.equal(projected.guardOrigin.fixedShaRelation,'MISMATCH');
 assert.equal(projected.failurePredicateResolved,false);
 assert.equal(projected.operationalWrites,0);
 assert.equal(projected.providerCalls,0);
 assert.equal(projected.d1Writes,0);
 const unknown=projectCnnGitEvidence({...old,sourcePin:false});
 assert.equal(unknown.guardOrigin,null);
 assert.equal(unknown.status,'STATE_UNKNOWN');
});

test('CNN SHA40 literal comparison is bounded and never exposes private pins',async()=>{
 const {projectCnnGitEvidence}=await import('../controller/cnn-sidecar-git-predicates-readonly.mjs');
 const base={sourcePin:true,ledgerStable:true,ledgerStatus:'BLOCKED',
  head:'a'.repeat(40),approved:'a'.repeat(40),checkpoint:'a'.repeat(40),
  gitVerified:true,trackedClean:true,wholeTreeClean:true,
  sourceShaLiterals:['b'.repeat(40)],
  secret:'PRIVATE_CODE_OR_TOKEN_DO_NOT_LEAK'};
 const probe=v=>projectCnnGitEvidence({...base,...v});
 assert.equal(probe({}).pinnedScriptSha40LiteralRelation,'OTHER_ONLY');
 assert.equal(probe({sourceShaLiterals:['a'.repeat(40)]})
  .pinnedScriptSha40LiteralRelation,'APPROVED_ONLY');
 assert.equal(probe({sourceShaLiterals:['a'.repeat(40),'b'.repeat(40)]})
  .pinnedScriptSha40LiteralRelation,'MIXED');
 assert.equal(probe({sourceShaLiterals:[]})
  .pinnedScriptSha40LiteralRelation,'NONE');
 assert.equal(probe({sourceShaLiterals:Array.from({length:5},(_,i)=>
  String(i+1).repeat(40))}).pinnedScriptSha40LiteralRelation,'AMBIGUOUS');
 for(const invalid of [{sourcePin:false},{ledgerStable:false},
  {gitVerified:false},{approved:null},{sourceShaLiterals:null}]){
  assert.equal(probe(invalid).pinnedScriptSha40LiteralRelation,'UNVERIFIED');
 }
 const output=probe({});
 assert.equal(output.failurePredicateResolved,false);
 assert.equal(output.sidecarFailureResolved,false);
 assert.equal(output.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(output),/PRIVATE_CODE_OR_TOKEN|bbbbbbbbbbbb|aaaaaaaaaaaa/);
});

test('CNN fixed SHA guard reference only reports candidate line categories',async()=>{
 const {classifyPinnedCnnGuardOrigin,projectCnnGitEvidence}=
  await import('../controller/cnn-sidecar-git-predicates-readonly.mjs');
 const lines=Array.from({length:26},()=>'const noop=0;');
 lines[0]='const APPROVED_SOURCE_SHA="'+('a'.repeat(40))+'";';
 lines[18]="if(head !== APPROVED_SOURCE_SHA) throw Error('SOURCE SHA');";
 lines[20]="if(config !== head) throw Error('OTHER');";
 lines[22]="if(dirty) throw Error('DIRTY');";
 const original=lines.join('\n')+'\nconst PRIVATE_SECRET="NEVER_PUBLISH";';
 const exact=classifyPinnedCnnGuardOrigin(original,'b'.repeat(40));
 assert.equal(exact.fixedShaRelation,'MISMATCH');
 assert.equal(exact.fixedShaGuardReference,'LINE_19');
 assert.doesNotMatch(JSON.stringify(exact),/NEVER_PUBLISH|APPROVED_SOURCE_SHA|aaaaaaaa/);
 lines[18]="if(head !== other) throw Error('SOURCE SHA');";
 assert.equal(classifyPinnedCnnGuardOrigin(lines.join('\n'),'b'.repeat(40))
  .fixedShaGuardReference,'NOT_REFERENCED_IN_CANDIDATE_GUARDS');
 lines[18]="if(head !== APPROVED_SOURCE_SHA) throw Error('SOURCE SHA');";
 lines[20]="if(config !== APPROVED_SOURCE_SHA) throw Error('OTHER');";
 assert.equal(classifyPinnedCnnGuardOrigin(lines.join('\n'),'b'.repeat(40))
  .fixedShaGuardReference,'MULTIPLE_CANDIDATE_GUARDS');
 const output=projectCnnGitEvidence({sourcePin:true,ledgerStable:true,ledgerStatus:'BLOCKED',
  gitVerified:true,trackedClean:true,wholeTreeClean:true,
  head:'b'.repeat(40),approved:'b'.repeat(40),checkpoint:'b'.repeat(40),
  sourceShaLiterals:['a'.repeat(40)],guardOrigin:exact});
 assert.equal(output.guardOrigin.fixedShaGuardReference,'LINE_19');
 assert.equal(output.pinnedScriptSha40LiteralRelation,'OTHER_ONLY');
 assert.equal(output.failurePredicateResolved,false);
 assert.equal(output.operationalWrites,0);
 assert.equal(output.providerCalls,0);
 assert.equal(output.d1Writes,0);
 assert.equal(projectCnnGitEvidence({...output,sourcePin:false}).guardOrigin,null);
});

test('CNN guard classifier includes exact source and approved names rather than returning false unknown',async()=>{
 const {classifyPinnedCnnGuardOrigin}=await import('../controller/cnn-sidecar-git-predicates-readonly.mjs');
 const make=name=>{
  const rows=Array.from({length:25},()=>'const noop=0;');
  rows[0]='const '+name+'="'+('a'.repeat(40))+'";';
  rows[18]="if(head !== "+name+") need(false,'SOURCE SHA');";
  rows[20]="if(config !== head) need(false,'OTHER');";
  rows[22]="if(dirty) need(false,'DIRTY');";
  return rows.join('\n');
 };
 for(const name of ['source','approved','SOURCE','APPROVED_SOURCE_SHA']){
  const v=classifyPinnedCnnGuardOrigin(make(name),'b'.repeat(40));
  assert.equal(v.fixedShaRelation,'MISMATCH');
  assert.equal(v.fixedShaGuardReference,'LINE_19');
  assert.equal(v.reasonSiteClass,'CHECK_HELPER');
  assert.doesNotMatch(JSON.stringify(v),/aaaaaaaaaaaaaaaa|APPROVED_SOURCE_SHA/);
 }
 const d=classifyPinnedCnnGuardOrigin(make('irrelevant'),'b'.repeat(40));
 assert.equal(d.fixedShaGuardReference,'UNVERIFIED');
});

test('CNN pinned source-guard windows do not double count an adjacent guard',async()=>{
 const {classifyPinnedCnnGuardOrigin,projectCnnGitEvidence}=
  await import('../controller/cnn-sidecar-git-predicates-readonly.mjs');
 const pin='a'.repeat(40),approved='b'.repeat(40);
 const make=()=>Array.from({length:26},(_,i)=>i===0?
  'const APPROVED_SOURCE_SHA="'+pin+'";':'const noop=0;');
 const classify=lines=>classifyPinnedCnnGuardOrigin(lines.join('\n'),approved);
 let lines=make();
 lines[18]="if (a) need(true,'OTHER');";
 lines[20]="if (head!==APPROVED_SOURCE_SHA) need(false,'SOURCE SHA');";
 lines[22]="if (dirty) need(false,'DIRTY');";
 let result=classify(lines);
 // Prior [19,22) and [21,24) scans both included physical line 21.
 assert.equal(result.fixedShaRelation,'MISMATCH');
 assert.equal(result.fixedShaGuardReference,'LINE_21');
 lines=make();
 lines[18]="if (a) need(true,'OTHER');";
 lines[20]="if (b) need(true,'OTHER');";
 lines[22]="if (head!==APPROVED_SOURCE_SHA) need(false,'SOURCE SHA');";
 result=classify(lines);
 assert.equal(result.fixedShaGuardReference,'LINE_23');
 lines[18]="if (head!==APPROVED_SOURCE_SHA) need(false,'SOURCE SHA');";
 assert.equal(classify(lines).fixedShaGuardReference,'MULTIPLE_CANDIDATE_GUARDS');
 lines=make();
 lines[18]="if (head !== (";
 lines[19]="APPROVED_SOURCE_SHA)) need(false,'SOURCE SHA');";
 lines[20]="if (other) need(true,'OTHER');";
 lines[22]="if (dirty) need(false,'DIRTY');";
 assert.equal(classify(lines).fixedShaGuardReference,'LINE_19');
 lines=make();
 lines[18]="if (other) need(true,'OTHER');";
 lines[20]="if (other) need(true,'OTHER');";
 lines[22]="if (dirty) need(false,'DIRTY');";
 assert.equal(classify(lines).fixedShaGuardReference,'NOT_REFERENCED_IN_CANDIDATE_GUARDS');
 assert.equal(classify(lines).gitBinaryClass,'UNVERIFIED');
 assert.doesNotMatch(JSON.stringify(result),/aaaaaaaaaaaaaaaa|bbbbbbbbbbbb/);
 const output=projectCnnGitEvidence({sourcePin:true,ledgerStable:true,
  ledgerStatus:'BLOCKED',head:approved,approved,checkpoint:approved,
  gitVerified:true,trackedClean:true,wholeTreeClean:true,guardOrigin:result});
 assert.equal(output.failurePredicateResolved,false);
 assert.equal(output.sidecarFailureResolved,false);
 assert.equal(output.operationalWrites,0);
 assert.equal(output.providerCalls,0);
 assert.equal(output.d1Writes,0);
});


test('CNN Sidecar B manifest pin read is strictly fixed operating owner A only',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const q={...e,issue:{...e.issue,body:JSON.stringify({...p,
  probe:'cnn-sidecar-b-preimage-pins-readonly'})}};
 const auth=authenticateProcess(q,env,'operating');
 assert.equal(auth.cnnSidecarBPreimagePins,true);
 assert.throws(()=>authenticateProcess(q,env,'handoff'));
 for(const bad of ['cnn-sidecar-b-preimage-pins-readonly;cmd',
  'cnn-sidecar-b-preimage-pins','cnn-sidecar-b-preimage-pins-readonly ']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...p,probe:bad})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...q,issue:{...q.issue,
  body:JSON.stringify({...p,probe:'cnn-sidecar-b-preimage-pins-readonly',target:'SECRET'})}},env,'operating'));
});


test('CNN Sidecar B resource check is a fixed operating-only A route',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const q={...e,issue:{...e.issue,body:JSON.stringify({...p,
  probe:'cnn-sidecar-b-resource-readonly'})}};
 const auth=authenticateProcess(q,env,'operating');
 assert.equal(auth.cnnSidecarBResources,true);
 assert.throws(()=>authenticateProcess(q,env,'handoff'));
 for(const bad of ['cnn-sidecar-b-resource-readonly;cmd',
  'cnn-sidecar-b-resource-readonly ','cnn-sidecar-b-resource']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...p,probe:bad})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...q,issue:{...q.issue,
  body:JSON.stringify({...p,probe:'cnn-sidecar-b-resource-readonly',
   target:'SECRET'})}},env,'operating'));
});


test('CNN B Core readiness probe requires exact operating A owner',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const q={...e,issue:{...e.issue,body:JSON.stringify({...p,
  probe:'cnn-sidecar-b-core-readonly'})}};
 assert.equal(authenticateProcess(q,env,'operating').cnnSidecarBCore,true);
 assert.throws(()=>authenticateProcess(q,env,'handoff'));
 for(const name of ['cnn-sidecar-b-core-readonly ','cnn-sidecar-b-core-readonly;cmd',
  'cnn-sidecar-b-core']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...p,probe:name})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...q,issue:{...q.issue,
  body:JSON.stringify({...p,probe:'cnn-sidecar-b-core-readonly',
   command:'PRIVATE'})}},env,'operating'));
});

test('W04 #3516 fixed recovery A scope accepts only operating role and no arbitrary path',()=>{
 const e=event(),b=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...b,
  probe:'w04-3516-maintenance-status-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').w043516MaintenanceStatus,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const probe of ['w04-3516-maintenance-status-readonly;cmd',
  'w04-3519-maintenance-status-readonly','w04-3516-maintenance-status-readonly/../../']) {
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...b,probe})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,
  body:JSON.stringify({...b,probe:'w04-3516-maintenance-status-readonly',
   path:'E:/ZGmini/data/core.sqlite'})}},env,'operating'));
});
test('W04 #3516 recovery attestation must bind exact issue, SHA and postcheck',()=>{
 const id='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1';
 const sha='83679b013ac9a9820331d93311ec97e572b18e13';
 const raw={actualControllerSha:sha,workflowState:'active',
  historicalRequest:{requestId:id,status:'RECOVERY_REQUIRED',
   code:'POSTCHECK_OUTCOME_UNKNOWN',phase:'RECOVERY_REQUIRED',
   firstFail:'POSTCHECK_PENDING',postIssueNumber:3519,secret:'SECRET_LEDGER'},
  recoveryEvidence:{requestId:id,leaseHeld:true,recoveryRequired:true,
   postIssueNumber:3519,
   installLease:{directory:'PRESENT',ownerFile:'PRESENT',
    recoveryMarker:'PRESENT',ownerMarkerMatch:true,nonce:'SECRET_OWNER'},
   backlog:{file:'PRESENT',windows:1,openWindows:0,replayCount:0,
    secret:'SECRET_BACKLOG'}}};
 const p=project3516MaintenanceStatus(raw);
 assert.equal(p.status,'READ_ONLY_OBSERVED');
 assert.equal(p.recoveryEligible,false);
 assert.equal(p.protectedStateUnchanged,null);
 assert.equal(p.historicalRequest.postIssueNumber,3519);
 assert.equal(p.recoveryEvidence.leaseHeld,true);
 assert.doesNotMatch(JSON.stringify(p),/SECRET_|nonce|ownerPid|command/i);
 for(const changed of [
  {...raw,actualControllerSha:'a'.repeat(40)},
  {...raw,historicalRequest:{...raw.historicalRequest,postIssueNumber:3518}},
  {...raw,recoveryEvidence:{...raw.recoveryEvidence,postIssueNumber:3518}},
  {...raw,recoveryEvidence:{...raw.recoveryEvidence,requestId:'not-target'}},
 ])assert.equal(project3516MaintenanceStatus(changed).status,'STATE_UNKNOWN');
 const unknown=project3516MaintenanceStatus(null);
 assert.equal(unknown.status,'STATE_UNKNOWN');
 assert.equal(compact3516ProcessResult({requestId:'safe'},unknown).status,'PARTIAL');
 const compact=compact3516ProcessResult({requestId:'safe',status:'RUNNING'},p);
 assert.equal(compact.status,'PASS');
 assert.equal(compact.maintenance,undefined);
 assert.ok(Buffer.byteLength(serializeProcessResult(compact))<32768);
 const text=toText(compact);
 assert.match(text,/w043516Status=READ_ONLY_OBSERVED/);
 assert.match(text,/w043516LeaseHeld=true/);
 assert.match(text,/w043516RecoveryArchive=UNVERIFIED/);
 const withArchive=compact3516ProcessResult({requestId:'safe'},
  {...p,recoveryArchive:{status:'ARCHIVE_VERIFIED',archiveRecordVerified:true}});
 assert.match(toText(withArchive),/w043516RecoveryArchive=ARCHIVE_VERIFIED/);
 assert.match(toText(withArchive),/w043516ArchiveRecord=true/);
 assert.doesNotMatch(text,/SECRET_|nonce/i);
});
test('W04 #3516 lease lineage requires original Issue/postcheck/target/marker chronology',()=>{
 const requestId='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1';
 const targetSha='83679b013ac9a9820331d93311ec97e572b18e13';
 const ledger={requestId,issueNumber:3516,postIssueNumber:3519,targetSha,
  status:'RECOVERY_REQUIRED',firstFail:'POSTCHECK_PENDING',
  updatedAt:'2026-11-25T08:27:03.200Z'};
 const owner={pid:10101,nonce:'11111111-2222-4333-8444-555555555555',
  at:'2026-11-25T08:21:20.000Z'};
 const marker={requestOwnerPid:10101,nonce:owner.nonce,
  at:'2026-11-25T08:27:03.250Z'};
 assert.equal(assess3516OriginalLeaseLineage(ledger,owner,marker).correlated,true);
 for(const broken of [
  {...ledger,requestId:'wrong'},
  {...ledger,issueNumber:3409},
  {...ledger,postIssueNumber:3518},
  {...ledger,targetSha:'b'.repeat(40)},
  {...ledger,status:'PASS'},
 ])assert.equal(assess3516OriginalLeaseLineage(broken,owner,marker).correlated,false);
 assert.equal(assess3516OriginalLeaseLineage(ledger,owner,{...marker,nonce:'wrong'}).correlated,false);
 assert.equal(assess3516OriginalLeaseLineage(ledger,owner,
  {...marker,at:'2026-11-25T08:32:03.250Z'}).correlated,false);
});

test('R3 exact operating A probe only admits fixed Watchdog preimage, no commands',()=>{
 const e=event(),p=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({
  ...p,probe:'controller-standby-watchdog-preimage-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').watchdogR3Preimage,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const probe of ['controller-standby-watchdog-preimage-readonly;cmd',
  'controller-standby-watchdog-preimage-readonly/../secret']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...p,probe})}},env,'operating'));
 }
 assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
  body:JSON.stringify({...p,probe:'controller-standby-watchdog-preimage-readonly',
   path:'E:/outside'})}},env,'operating'));
});
test('R3 Watchdog A attests fixed source bytes, matching raw manifest and scope',()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-r3-watchdog-preimage-'));
 const code=Buffer.from('// faithful source fixture only, no runner or worker spawn');
 const hash=b=>createHash('sha256').update(b).digest('hex');
 try{
  fs.writeFileSync(path.join(home,'runner-watchdog.mjs'),code);
  const manifest={sha256:hash(code),scope:'RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1'};
  const raw=Buffer.from(JSON.stringify(manifest));
  fs.writeFileSync(path.join(home,'INSTALL.json'),raw);
  const r=inspectR3WatchdogPreimageReadonly({watchdogHome:home});
  assert.equal(r.status,'PASS');
  assert.equal(r.installedMatch,true);
  assert.equal(r.sourceSha256,hash(code));
  assert.equal(r.manifestSha256,hash(raw));
  assert.equal(r.declaredSha256,manifest.sha256);
  assert.equal(r.scope,manifest.scope);
  assert.equal(r.operationalWrites,0);
  assert.equal(r.providerCalls,0);
  assert.equal(r.d1Writes,0);
  const txt=toText({schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
   watchdogR3Preimage:r});
  assert.match(txt,/watchdogSourceSha256=/);
  assert.doesNotMatch(txt,/faithful source|INSTALL\.json|E:\\\\ZGmini/);
  assert.ok(Buffer.byteLength(JSON.stringify(r))<2048);
 }finally{fs.rmSync(home,{recursive:true,force:true});}
});
test('R3 Watchdog A distinguishes mismatched source, manifest, alias and missing files',()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-r3-watchdog-denied-'));
 const code='// fixed watchdog source, one file, no other changes';
 const hash=b=>createHash('sha256').update(b).digest('hex');
 try{
  fs.writeFileSync(path.join(home,'runner-watchdog.mjs'),code);
  const f=path.join(home,'INSTALL.json');
  fs.writeFileSync(f,JSON.stringify({sha256:hash(code),scope:'RUNNER_RECOVERY_ONLY'}));
  assert.equal(inspectR3WatchdogPreimageReadonly({watchdogHome:home}).status,'PASS');
  fs.writeFileSync(path.join(home,'runner-watchdog.mjs'),code+' changed');
  const mismatch=inspectR3WatchdogPreimageReadonly({watchdogHome:home});
  assert.equal(mismatch.status,'STATE_UNKNOWN');
  assert.equal(mismatch.installedMatch,false);
  assert.notEqual(mismatch.sourceSha256,mismatch.declaredSha256);
  fs.writeFileSync(f,JSON.stringify({sha256:hash(code+' changed'),scope:'UNTRUSTED'}));
  assert.equal(inspectR3WatchdogPreimageReadonly({watchdogHome:home}).status,'STATE_UNKNOWN');
  fs.rmSync(f);
  const absent=inspectR3WatchdogPreimageReadonly({watchdogHome:home});
  assert.equal(absent.status,'STATE_UNKNOWN');
  assert.equal(absent.sourceSha256,null);
 }finally{fs.rmSync(home,{recursive:true,force:true});}
});

test('R3 fixed operating A WMI probe authenticates without arbitrary path or role',()=>{
 const original=event('operating'),body=JSON.parse(original.issue.body);
 const requested={...original,issue:{...original.issue,body:JSON.stringify({
  ...body,probe:'controller-standby-runner-wmi-readonly'})}};
 assert.equal(authenticateProcess(requested,env,'operating').standbyRunnerWmi,true);
 assert.throws(()=>authenticateProcess(requested,env,'handoff'));
 for(const probe of ['controller-standby-runner-wmi-readonly;whoami',
  'controller-standby-runner-wmi-test-only']){
  const bad={...original,issue:{...original.issue,body:JSON.stringify({...body,probe})}};
  assert.throws(()=>authenticateProcess(bad,env,'operating'));
 }
 const pathAttack={...original,issue:{...original.issue,body:JSON.stringify({
  ...body,probe:'controller-standby-runner-wmi-readonly',path:'C:/Windows/secrets'})}};
 assert.throws(()=>authenticateProcess(pathAttack,env,'operating'));
});

test('R3 WMI classifier returns only bounded category counts, no PID or executable path',()=>{
 const canonicalize=p=>p;
 const fixture={rows:[
  {pid:4311,name:'Runner.Listener.exe',
   executablePath:'E:\\ZGmini\\automation\\pc-control\\runners\\seat-1\\Runner.Listener.exe'},
  {pid:4312,name:'Runner.Worker.exe',
   executablePath:'E:\\ZGmini\\automation\\pc-control\\runners\\seat-2\\Runner.Worker.exe'},
  {pid:4313,name:'Runner.Listener.exe',
   executablePath:'C:\\DifferentRunner\\Runner.Listener.exe'}]};
 const observed=classifyR3RunnerWmiRows(fixture,{canonicalize});
 assert.equal(observed.status,'PASS');
 assert.equal(observed.code,'STANDBY_WMI_EXECUTABLE_PATHS_CLASSIFIED');
 assert.equal(observed.controllerListenerCount,1);
 assert.equal(observed.controllerWorkerCount,1);
 assert.equal(observed.unknownPathCount,0);
 assert.equal(observed.promotionApproved,false);
 assert.doesNotMatch(JSON.stringify(observed),/4311|seat-1|DifferentRunner|executablePath/i);
 for(const wrong of [
  null,{rows:'bad'},{rows:[...fixture.rows,fixture.rows[0]]},
  {rows:[{pid:4314,name:'node.exe',executablePath:'E:\\runner.exe'}]},
  {rows:[{pid:4314,name:'Runner.Listener.exe',executablePath:''}]},
  {rows:Array.from({length:257},(_,i)=>({pid:1000+i,name:'Runner.Worker.exe',
   executablePath:'E:\\ZGmini\\automation\\pc-control\\runners\\seat-1\\Runner.Worker.exe'}))}
 ]){
  assert.equal(classifyR3RunnerWmiRows(wrong,{canonicalize}).status,'STATE_UNKNOWN');
 }
 const inaccessible=classifyR3RunnerWmiRows(fixture,{canonicalize:p=>{
  if(p.includes('DifferentRunner'))throw Error('EPERM');return p;}});
 assert.equal(inaccessible.status,'STATE_UNKNOWN');
});

test('R3 WMI Windows source uses fixed no-shell CIM executable and fails closed',()=>{
 const script=inspectR3RunnerWmiReadonly({
  env:{SystemRoot:'C:\\Windows'},run:()=>({status:0,stdout:'{}'}),
  filesystem:{statSync:()=>({isFile:()=>true})},canonicalize:p=>p});
 // Off-host CI must not mistake synthetic inputs for real WMI proof.
 if(process.platform!=='win32'){
  assert.equal(script.status,'STATE_UNKNOWN');
  assert.equal(script.code,'STANDBY_WMI_WINDOWS_SCOPE_UNVERIFIED');
 }else{
  assert.equal(script.status,'STATE_UNKNOWN');
  assert.equal(script.code,'STANDBY_WMI_ROWS_UNVERIFIED');
 }
 assert.equal(script.promotionApproved,false);
});

test('R3 WMI exact unknown process type and cause remain safe aggregate counts',()=>{
 const rows=[
  {pid:7501,name:'Runner.Listener.exe',
   executablePath:'E:\\ZGmini\\automation\\pc-control\\runners\\seat-1\\Runner.Listener.exe'},
  {pid:7502,name:'Runner.Worker.exe',executablePath:''},
  {pid:7503,name:'Runner.Worker.exe',
   executablePath:'E:\\ZGmini\\automation\\pc-control\\runners\\seat-3\\Runner.Worker.exe'},
  {pid:7504,name:'Runner.Worker.exe',executablePath:'relative.exe'}];
 const result=classifyR3RunnerWmiRows({rows},{canonicalize:p=>{
  if(p.includes('seat-3'))throw Error('REDACTED_EXAMPLE_ACCESS_DENIED');
  return p;}});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'STANDBY_WMI_EXECUTABLE_PATH_UNVERIFIED');
 assert.equal(result.controllerListenerCount,1);
 assert.equal(result.unknownPathCount,3);
 assert.equal(result.unknownListenerCount,0);
 assert.equal(result.unknownWorkerCount,3);
 assert.equal(result.missingWmiPathCount,1);
 assert.equal(result.nonAbsoluteWmiPathCount,1);
 assert.equal(result.canonicalizationFailedCount,1);
 assert.equal(result.promotionApproved,false);
 assert.equal(result.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(result),/7501|7502|7503|7504|relative\.exe|seat-3|ACCESS_DENIED|executablePath/i);
 const text=toText({schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
  requestId:'fixed',role:'operating',runId:1,attempt:1,host:'PC',
  runnerName:'zgmini-pc-01',status:result.status,code:result.code,
  observedAtUtc:'2026-11-26T00:00:00.000Z',standbyRunnerWmi:result});
 assert.match(text,/wmiUnknownWorkerCount=3/);
 assert.match(text,/wmiMissingPathCount=1/);
 assert.match(text,/wmiCanonicalizationFailedCount=1/);
 assert.doesNotMatch(text,/7501|7502|7503|7504|relative\.exe|seat-3|ACCESS_DENIED/);
});

test('R3 missing WMI Listener reports bounded session-zero service ancestry without promotion',()=>{
 const canonicalize=p=>p;
 const name='Runner.Listener.exe';
 const input={rows:[
  {pid:8001,name,executablePath:'E:\\ZGmini\\automation\\pc-control\\runners\\01\\Runner.Listener.exe',sessionId:1,serviceAncestor:false,serviceObservationAvailable:true},
  {pid:8002,name,executablePath:'',sessionId:0,serviceAncestor:true,serviceObservationAvailable:true}
 ]};
 const result=classifyR3RunnerWmiRows(input,{canonicalize});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.unknownListenerCount,1);
 assert.equal(result.unknownSession0Count,1);
 assert.equal(result.unknownServiceAncestorCount,1);
 assert.equal(result.unknownSession0ServiceAncestorCount,1);
 assert.equal(result.serviceObservationUnavailableCount,0);
 assert.equal(result.promotionApproved,false);
 assert.doesNotMatch(JSON.stringify(result),/8001|8002|actions\.runner|ExecutablePath|SessionId|serviceName/i);
 const unreliable=classifyR3RunnerWmiRows({rows:[{
  ...input.rows[1],serviceAncestor:false,serviceObservationAvailable:false
 }]},{canonicalize});
 assert.equal(unreliable.unknownSession0Count,1);
 assert.equal(unreliable.unknownServiceAncestorCount,0);
 assert.equal(unreliable.serviceObservationUnavailableCount,1);
 assert.equal(unreliable.status,'STATE_UNKNOWN');
 const output=toText({schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
  requestId:'fixed',role:'operating',runId:1,attempt:1,host:'PC',
  runnerName:'zgmini-pc-01',status:result.status,code:result.code,
  observedAtUtc:'2026-11-26T00:00:00Z',standbyRunnerWmi:result});
 assert.match(output,/wmiUnknownSession0ServiceAncestorCount=1/);
 assert.match(output,/wmiUnknownSession0Count=1/);
 assert.doesNotMatch(output,/8001|8002|E:\\ZGmini|actions\.runner/i);
});

test('R3 WMI fixed ancestry code invokes only read-only process/service CIM in Windows',()=>{
 let calls=0;
 const result=inspectR3RunnerWmiReadonly({
  env:{SystemRoot:'C:\\Windows'},
  filesystem:{statSync:()=>({isFile:()=>true})},
  canonicalize:p=>p,
  run:(command,args,opts)=>{
   calls++;
   assert.match(command,/powershell\.exe$/i);
   assert.equal(opts.shell,false);
   assert.equal(opts.maxBuffer,65536);
   assert.ok(args.includes('-NonInteractive'));
   assert.match(args[args.length-1],/Win32_Process/);
   assert.match(args[args.length-1],/Win32_Service/);
   assert.match(args[args.length-1],/ParentProcessId/);
   return {status:0,stdout:JSON.stringify({rows:[{
    pid:8002,name:'Runner.Listener.exe',executablePath:'',
    sessionId:0,serviceAncestor:true,serviceObservationAvailable:true
   }]})};
  }
 });
 if(process.platform==='win32'){
  assert.equal(calls,1);
  assert.equal(result.unknownSession0ServiceAncestorCount,1);
  assert.equal(result.status,'STATE_UNKNOWN');
 }else{
  assert.equal(calls,0);
  assert.equal(result.status,'STATE_UNKNOWN');
 }
 assert.equal(result.promotionApproved,false);
});


import {inspectCiControllerBReceiptRootReadonly}
 from '../tools/ci-controller-b-receipt-root-readonly.mjs';

test('CI B receipt root probe authenticates only the existing isolated handoff role',()=>{
 const e=event('handoff'),raw=JSON.parse(e.issue.body),probe='ci-controller-b-receipt-root-readonly';
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,probe})}};
 assert.equal(authenticateProcess(scoped,env,'handoff').ciControllerBReceiptRoot,true);
 assert.throws(()=>authenticateProcess(scoped,env,'operating'));
 assert.throws(()=>authenticateProcess({
  ...event('operating'),issue:{...event('operating').issue,
   body:JSON.stringify({...JSON.parse(event('operating').issue.body),probe})}},env,'operating'));
 for(const invalid of [probe+';cmd','ci-controller-b-receipt-root-write']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...raw,probe:invalid})}},env,'handoff'));
 }
 assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
  body:JSON.stringify({...raw,probe,path:'E:\\private'})}},env,'handoff'));
});

test('CI B receipt-root A inspector never reports directory paths or write authority',()=>{
 const root='E:\\ZGmini\\ci-controller-b-receipts';
 const io={lstatSync:()=>({isDirectory:()=>true,isSymbolicLink:()=>false}),
  realpathSync:{native:x=>x},readdirSync:()=>[]};
 const inspect=(args={})=>inspectCiControllerBReceiptRootReadonly({
  platform:'win32',filesystem:io,root,...args});
 const present=inspect();
 assert.equal(present.status,'PARTIAL');
 assert.equal(present.code,'CI_RECEIPT_ROOT_DIRECTORY_PRESENT_READONLY');
 assert.equal(present.configured,true);
 assert.equal(present.directoryPresent,true);
 assert.equal(present.readable,true);
 assert.equal(present.writableVerified,false);
 assert.equal(present.durableAcrossRunsVerified,false);
 assert.equal(present.executionAuthorized,false);
 assert.equal(present.operationalWrites,0);
 assert.equal(JSON.stringify(present).includes(root),false);
 const notConfigured=inspect({root:''});
 assert.equal(notConfigured.code,'CI_RECEIPT_ROOT_NOT_CONFIGURED');
 assert.equal(notConfigured.configured,false);
 assert.equal(notConfigured.directoryPresent,null);
 assert.equal(notConfigured.readable,null);
 assert.equal(inspect({root:'relative'}).code,'CI_RECEIPT_ROOT_PATH_UNSAFE');
 assert.equal(inspect({root:'E:\\'}).code,'CI_RECEIPT_ROOT_PATH_UNSAFE');
 assert.equal(inspect({volatileRoots:['E:\\ZGmini']}).code,'CI_RECEIPT_ROOT_VOLATILE');
 assert.equal(inspect({platform:'linux'}).code,'CI_RECEIPT_WINDOWS_REQUIRED');
 const aliased={...io,lstatSync:p=>({
  isDirectory:()=>true,isSymbolicLink:()=>p==='E:\\ZGmini'})};
 assert.equal(inspect({filesystem:aliased}).code,'CI_RECEIPT_ROOT_PATH_ALIAS');
 const missing={...io,lstatSync:()=>{const e=Error('missing');e.code='ENOENT';throw e;}};
 const absent=inspect({filesystem:missing});
 assert.equal(absent.code,'CI_RECEIPT_ROOT_DIRECTORY_ABSENT');
 assert.equal(absent.configured,true);
 assert.equal(absent.directoryPresent,false);
 assert.equal(absent.readable,false);
 const unreadable={...io,readdirSync:()=>{throw Error('permission')}};
 assert.equal(inspect({filesystem:unreadable}).code,'CI_RECEIPT_ROOT_READ_UNVERIFIED');
});


const r4RuntimeFixture=()=>({
 sourceSha256:'9150a024bcb979b69a9d908c75b8eb7cec6794d22506384a28b64a722074951b',
 install:{scope:'RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1',
  approvedTargetSourceSha:'f9c2760ae92ce98ca20784e4a26150edbd0e3578',
  sha256:'9150a024bcb979b69a9d908c75b8eb7cec6794d22506384a28b64a722074951b',
  upgradedAt:'2026-11-26T01:10:00Z',
  standby:{mode:'ACTIVE_1_STANDBY_1',approved:true}},
 controllerHost:{controllerSourceSha:'b91340d5047daf753e1c17a5c966e4d2aecea586'},
 owner:{pid:5311,nonce:'fixed-r4-owner-nonce-very-long',at:'2026-11-26T01:10:30Z'},
 status:{pid:5311,state:'HEALTHY',standbyRole:'READY',
  standbyPid:5333,supervisorPid:5322,at:'2026-11-26T01:11:45Z'}
});
const r4Now=Date.parse('2026-11-26T01:12:00Z');
const r4Assess=x=>assessR4StandbyRuntimeSnapshot(x,{now:r4Now,pidAlive:()=>true});

test('R4 Watchdog runtime A is only the fixed authenticated operating probe',()=>{
 const original=event(),body=JSON.parse(original.issue.body);
 const request={...original,issue:{...original.issue,body:JSON.stringify({
  ...body,probe:'controller-standby-r4-runtime-readonly'})}};
 assert.equal(authenticateProcess(request,env,'operating').watchdogR4Runtime,true);
 assert.throws(()=>authenticateProcess(request,env,'handoff'));
 for(const probe of ['controller-standby-r4-runtime-readonly;Remove-Item',
  'controller-standby-r4-runtime-test']){
  const bad={...original,issue:{...original.issue,body:JSON.stringify({...body,probe})}};
  assert.throws(()=>authenticateProcess(bad,env,'operating'));
 }
 const bad={...original,issue:{...original.issue,body:JSON.stringify({
  ...body,probe:'controller-standby-r4-runtime-readonly',
  path:'C:/private/anything'})}};
 assert.throws(()=>authenticateProcess(bad,env,'operating'));
});

test('R4 Watchdog active and passive IPC readiness is not failover proof',()=>{
 const result=r4Assess(r4RuntimeFixture());
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'WATCHDOG_R4_ACTIVE_HEALTHY_STANDBY_IPC_READY');
 for(const field of ['installedMatch','controllerTargetMatch','naturalRestartObserved',
  'statusFresh','watchdogOwnerVerified','activeSupervisorVerified','standbyIpcReady'])
  assert.equal(result[field],true);
 assert.equal(result.failoverTested,false);
 assert.equal(result.promotionApproved,false);
 assert.equal(result.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(result),/5311|5322|5333|nonce|ExecutablePath|userName|commandLine/i);
});

test('R4 Watchdog candidate before natural restart or without exact live identity fails closed',()=>{
 const edits=[
  [x=>x.owner.at='2026-11-26T01:09:00Z','WATCHDOG_R4_NATURAL_RESTART_PENDING'],
  [x=>x.status.standbyRole='STARTING','WATCHDOG_R4_STANDBY_IPC_UNVERIFIED'],
  [x=>x.status.standbyPid=x.status.supervisorPid,'WATCHDOG_R4_STANDBY_IPC_UNVERIFIED'],
  [x=>x.status.pid=5,'WATCHDOG_R4_PROCESS_OWNER_UNVERIFIED'],
  [x=>x.status.at='2026-11-26T01:08:00Z','WATCHDOG_R4_NATURAL_RESTART_PENDING'],
  [x=>x.status.state='BLOCKED','WATCHDOG_R4_HEALTH_STATUS_UNVERIFIED'],
  [x=>x.sourceSha256='0'.repeat(64),'WATCHDOG_R4_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>x.controllerHost.controllerSourceSha='old','WATCHDOG_R4_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>x.install.standby.approved=false,'WATCHDOG_R4_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
 ];
 for(const [edit,code] of edits){
  const x=r4RuntimeFixture();edit(x);
  const result=r4Assess(x);
  assert.equal(result.status,'STATE_UNKNOWN');
  assert.equal(result.code,code);
  assert.equal(result.failoverTested,false);
  assert.equal(result.promotionApproved,false);
 }
 const unavailable=assessR4StandbyRuntimeSnapshot(r4RuntimeFixture(),{
  now:r4Now,pidAlive:()=>null});
 assert.equal(unavailable.status,'STATE_UNKNOWN');
 assert.equal(unavailable.code,'WATCHDOG_R4_PROCESS_OWNER_UNVERIFIED');
});

test('R4 Watchdog runtime A accepts only the exact W06 selective Controller B successor',()=>{
 const w06Files={
  'controller/common.mjs':'91e4ceb5d26412893cc047670a420338aa8ef293e95498f852ac0a2f5edd6cc6',
  'controller/engine.mjs':'6112b5a357d6ecba2ffb299857c2649ee51ca97e1e7755162efd69337976769f',
  'controller/operations.mjs':'d4a76910806cba861b3253f5fd24eccc8968fcbaa66133999483034b2f661cd3',
  'controller/entry.mjs':'407ea8693ab48a03b04ec77fe63f86d05537a37661b42c9ddcd55f5b36aa01d7',
  'controller/supervisor.mjs':'5ec0952872adcaa16eb14adec614f024bac7264deb5b59fb68b9080f0edb0344',
  'controller/standby.mjs':'e18c09b7e9b90fc483d5200e1e0c4741d2e4f93e049328566d710e37c21be7e7',
  'controller/preimage-manifest-contract.mjs':'c59d5d36f0024b7a4b1781ea6eef9351f6275db33c8799bec05bf99abebbfcc1'
 };
 const fixture=()=>{
  const x=r4RuntimeFixture();
  x.controllerHost={controllerSourceSha:'182bb46f2838306ba40d8b4ec32bac40ab75b69a',
   controllerFiles:{...w06Files}};
  return x;
 };
 const good=r4Assess(fixture());
 assert.equal(good.status,'PASS');
 assert.equal(good.controllerTargetMatch,true);
 assert.equal(good.failoverTested,false);
 assert.equal(good.promotionApproved,false);
 for(const file of Object.keys(w06Files)){
  const x=fixture();delete x.controllerHost.controllerFiles[file];
  const denied=r4Assess(x);
  assert.equal(denied.status,'STATE_UNKNOWN');
  assert.equal(denied.code,'WATCHDOG_R4_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED');
  assert.equal(denied.controllerTargetMatch,false);
 }
 for(const mutation of [
  x=>x.controllerHost.controllerSourceSha='f'.repeat(40),
  x=>x.controllerHost.controllerFiles['controller/standby.mjs']='0'.repeat(64),
  x=>x.controllerHost.controllerFiles['controller/preimage-manifest-contract.mjs']='0'.repeat(64),
  x=>x.controllerHost.controllerFiles=[],
  x=>x.controllerHost.controllerFiles=null,
  x=>x.install.sha256='0'.repeat(64)
 ]){
  const x=fixture();mutation(x);
  assert.equal(r4Assess(x).status,'STATE_UNKNOWN');
  assert.equal(r4Assess(x).failoverTested,false);
  assert.equal(r4Assess(x).promotionApproved,false);
 }
 const beforeRestart=fixture();beforeRestart.owner.at='2026-11-26T01:09:00Z';
 assert.equal(r4Assess(beforeRestart).code,'WATCHDOG_R4_NATURAL_RESTART_PENDING');
});

test('R4 fixed read-only file evidence rejects a later R5 source and unsafe aliases',()=>{
 const wd=path.resolve('fixture-r4-watchdog'),controller=path.resolve('fixture-r4-controller');
 const exactSource=fs.readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url));
 const x=r4RuntimeFixture();
 const data=new Map([
  [path.join(wd,'runner-watchdog.mjs'),exactSource],
  [path.join(wd,'INSTALL.json'),Buffer.from(JSON.stringify(x.install))],
  [path.join(wd,'receiver/owner.json'),Buffer.from(JSON.stringify(x.owner))],
  [path.join(wd,'STATUS.json'),Buffer.from(JSON.stringify(x.status))],
  [path.join(controller,'host.json'),Buffer.from(JSON.stringify(x.controllerHost))]
 ]);
 let writes=0;
 const makeFs=badPath=>({
  lstatSync:p=>{
   if(p===wd||p===controller)return {isDirectory:()=>true,isSymbolicLink:()=>false};
   const b=data.get(p);if(!b)throw Error('missing');
   return {isFile:()=>true,isSymbolicLink:()=>p===badPath,
    nlink:1,size:b.length,mtimeMs:1,ino:p};
  },
  readFileSync:p=>data.get(p),
  writeFileSync:()=>{writes++;throw Error('UNEXPECTED_WRITE');}
 });
 const options={watchdogHome:wd,controllerHome:controller,
  now:r4Now,pidAlive:()=>true};
 // The mutable checkout now contains the newer R5 Watchdog. It MUST NOT
 // be misattributed to the immutable on-disk R4 STAGED source in this fixture.
 assert.notEqual(createHash('sha256').update(exactSource).digest('hex'),
  x.install.sha256);
 const matched=inspectR4StandbyRuntimeReadonly({...options,filesystem:makeFs()});
 assert.equal(matched.status,'STATE_UNKNOWN');
 assert.equal(matched.code,'WATCHDOG_R4_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED');
 assert.equal(matched.installedMatch,false);
 assert.equal(matched.failoverTested,false);
 assert.equal(writes,0);
 const denied=inspectR4StandbyRuntimeReadonly({...options,
  filesystem:makeFs(path.join(wd,'INSTALL.json'))});
 assert.equal(denied.status,'STATE_UNKNOWN');
 assert.equal(denied.code,'WATCHDOG_R4_RUNTIME_READ_UNVERIFIED');
 assert.equal(denied.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(denied),/fixture|5311|5333|nonce/i);
});

test('CI source test queue isolates separate PRs from Issue A requests',()=>{
 const workflow=fs.readFileSync(new URL('./fixtures/retired-two-pc/workflows/pc-process-inventory-readonly.yml',import.meta.url),'utf8');
 // Both events have a stable GitHub number; PR numbers are absent from issue payloads.
 assert.ok(workflow.includes(
  'group: pc-process-inventory-${{ github.event_name }}-${{ github.event.pull_request.number || github.event.issue.number }}'));
 assert.match(workflow,/cancel-in-progress: false/);
 assert.ok(!workflow.includes('group: pc-process-inventory-${{ github.event.issue.number }}'));
});


import {classifyR4GuardianOrigin,inspectR4GuardianOriginReadonly}
 from '../tools/pc-process-inventory-readonly.mjs';

const GUARDIAN_PROOF_KEYS=['WATCH_PRESENT','NODE_PATH','COMMAND_EXACT',
 'COMMAND_CONTAINS','PARENT_PRESENT','PARENT_WSCRIPT','PARENT_STARTUP',
 'OWNER_SID','SESSION','PARENT_BEFORE','AGE_600'];
const guardianProof=(changed={})=>'PROOF|'+GUARDIAN_PROOF_KEYS.map(k=>
 k+'='+(Object.hasOwn(changed,k)?changed[k]:1)).join('|');
const r4Pending=()=>({
 installedMatch:true,controllerTargetMatch:true,naturalRestartObserved:false
});
test('R4 Guardian WMI PROBE classifies known lineage without issuing activation',()=>{
 const p=classifyR4GuardianOrigin({
  runtime:r4Pending(),probeOutput:'WATCHDOG_ROTATION_VERIFIED',
  originOutput:guardianProof()});
 assert.equal(p.status,'READ_ONLY_OBSERVED');
 assert.equal(p.code,'WATCHDOG_R4_GUARDIAN_WMI_PROBE_VERIFIED');
 assert.equal(p.guardianProbePassed,true);
 assert.equal(p.activationExecuted,false);
 assert.equal(p.activationApproved,false);
 assert.equal(p.promotionApproved,false);
 assert.equal(p.operationalWrites,0);
 const quoting=classifyR4GuardianOrigin({runtime:r4Pending(),
  probeOutput:'WATCHDOG_ROTATION_VERIFIED',
  originOutput:guardianProof({COMMAND_EXACT:0})});
 assert.equal(quoting.guardianProbePassed,true);
 assert.deepEqual(quoting.originMismatches,['COMMAND_EXACT']);
});
test('R4 Guardian cannot treat an unverified source, mismatch or malformed proof as eligible',()=>{
 for(const runtime of [null,
  {...r4Pending(),installedMatch:false},
  {...r4Pending(),controllerTargetMatch:false}]){
  const r=classifyR4GuardianOrigin({runtime,probeOutput:'WATCHDOG_ROTATION_VERIFIED',
   originOutput:guardianProof()});
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(r.guardianProbePassed,false);
 }
 const restarted=classifyR4GuardianOrigin({
  runtime:{...r4Pending(),naturalRestartObserved:true}});
 assert.equal(restarted.code,'WATCHDOG_R4_ALREADY_RESTARTED');
 assert.equal(restarted.guardianProbePassed,false);
 const denied=classifyR4GuardianOrigin({runtime:r4Pending(),
  probeOutput:'WATCHDOG_ROTATION_DENIED',originOutput:guardianProof({OWNER_SID:0})});
 assert.equal(denied.guardianProbePassed,false);
 assert.deepEqual(denied.originMismatches,['OWNER_SID']);
 const conflicting=classifyR4GuardianOrigin({runtime:r4Pending(),
  probeOutput:'WATCHDOG_ROTATION_VERIFIED',originOutput:guardianProof({PARENT_WSCRIPT:0})});
 assert.equal(conflicting.status,'STATE_UNKNOWN');
 assert.equal(conflicting.code,'WATCHDOG_R4_GUARDIAN_PROOFS_CONFLICT');
 assert.equal(classifyR4GuardianOrigin({runtime:r4Pending(),
  probeOutput:'WATCHDOG_ROTATION_VERIFIED',originOutput:'UNSAFE'}).status,'STATE_UNKNOWN');
});
test('R4 Guardian A admits one fixed operating probe but no path, command or handoff',()=>{
 const e=event(),body=JSON.parse(e.issue.body);
 const withProbe={...body,probe:'controller-standby-r4-guardian-origin-readonly'};
 const scoped={...e,issue:{...e.issue,body:JSON.stringify(withProbe)}};
 assert.equal(authenticateProcess(scoped,env,'operating').watchdogR4GuardianOrigin,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const patch of [
  {probe:'controller-standby-r4-guardian-origin-readonly;cmd'},
  {probe:'controller-standby-r4-guardian-origin-write'},
  {path:'E:/ZGmini/data'},
  {command:'ACTIVATE'}]){
  const attempt={...scoped,issue:{...scoped.issue,
   body:JSON.stringify({...withProbe,...patch})}};
  assert.throws(()=>authenticateProcess(attempt,env,'operating'));
 }
});
test('R4 Guardian inspector runs ONLY the pinned historical helper PROBE, never ACTIVATE',()=>{
 const helper=fs.readFileSync(new URL('../watchdog-b/guardian-rotate-r4-historical.vbs',import.meta.url));
 assert.equal(createHash('sha256').update(helper).digest('hex'),
  'ba4890ca8c8dd7ba4d885d88aff000443a58d1a8b1c9d01f386e10b3e0aa3bbe');
 const paths=[],calls=[];
 const fakefs={
  lstatSync(p){assert.match(p,/owner\.json$/);
   return {isFile:()=>true,isSymbolicLink:()=>false,nlink:1,size:120};},
  readFileSync(p,encoding){
   if(p.endsWith('owner.json'))return JSON.stringify({pid:12345});
   return fs.readFileSync(p,encoding);
  }
 };
 const run=(binary,args,opts)=>{
  calls.push({binary,args,opts});
  assert.equal(binary,'C:/Windows/System32/cscript.exe');
  return {status:0,stdout:args[1].includes('guardian-origin-readonly.vbs')?
   guardianProof():'WATCHDOG_ROTATION_VERIFIED'};
 };
 const result=inspectR4GuardianOriginReadonly({
  runtime:r4Pending(),filesystem:fakefs,run});
 assert.equal(result.guardianProbePassed,true);
 assert.equal(calls.length,2);
 assert.equal(calls[0].args[0],'//NoLogo');
 assert.equal(calls[0].args[2],'12345');
 assert.equal(calls[1].args[2],'PROBE');
 assert.equal(calls[1].args[3],'12345');
 assert.equal(calls.every(c=>!c.args.includes('ACTIVATE')),true);
 assert.equal(calls.every(c=>c.opts.windowsHide===true&&c.opts.timeout===15000),true);
});

const r5RuntimeFixture=()=>{
 const x=r4RuntimeFixture();
 x.sourceSha256='9137447231d354d9999cdadbbb5b2a6dee7f0bf869df61881742902ac445128f';
 x.install.approvedTargetSourceSha='45807c661ee7f5f11a20b5780e6fd31116b24f84';
 x.install.sha256=x.sourceSha256;
 x.install.standby.mode='ACTIVE_1_STANDBY_2';
 x.controllerHost={
  controllerSourceSha:'182bb46f2838306ba40d8b4ec32bac40ab75b69a',
  controllerFiles:{
   'controller/common.mjs':'91e4ceb5d26412893cc047670a420338aa8ef293e95498f852ac0a2f5edd6cc6',
   'controller/engine.mjs':'6112b5a357d6ecba2ffb299857c2649ee51ca97e1e7755162efd69337976769f',
   'controller/operations.mjs':'d4a76910806cba861b3253f5fd24eccc8968fcbaa66133999483034b2f661cd3',
   'controller/entry.mjs':'407ea8693ab48a03b04ec77fe63f86d05537a37661b42c9ddcd55f5b36aa01d7',
   'controller/supervisor.mjs':'5ec0952872adcaa16eb14adec614f024bac7264deb5b59fb68b9080f0edb0344',
   'controller/standby.mjs':'e18c09b7e9b90fc483d5200e1e0c4741d2e4f93e049328566d710e37c21be7e7',
   'controller/preimage-manifest-contract.mjs':'c59d5d36f0024b7a4b1781ea6eef9351f6275db33c8799bec05bf99abebbfcc1'
  }
 };
 x.status.secondStandbyRole='READY';
 x.status.secondStandbyPid=5344;
 x.status.standbyReadyCount=2;
 return x;
};
const r5Assess=x=>assessR5StandbyRuntimeSnapshot(x,{now:r4Now,pidAlive:()=>true});
test('R5 dual Standby A only admits exact fixed operating read-only probe',()=>{
 const e=event(),body=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({
  ...body,probe:'controller-standby-r5-runtime-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').watchdogR5Runtime,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const patch of [
  {probe:'controller-standby-r5-runtime-readonly;stop'},
  {probe:'controller-standby-r5-runtime-write'},
  {command:'taskkill'},
  {path:'E:/ZGmini/operating'}]){
  const bad={...e,issue:{...e.issue,body:JSON.stringify({
   ...body,probe:'controller-standby-r5-runtime-readonly',...patch})}};
  assert.throws(()=>authenticateProcess(bad,env,'operating'));
 }
});
test('R5 dual Standby A verifies one Active and TWO distinct live passive READY slots',()=>{
 const x=r5RuntimeFixture();
 const r=r5Assess(x);
 assert.equal(r.status,'PASS');
 assert.equal(r.code,'WATCHDOG_R5_ACTIVE_HEALTHY_TWO_STANDBY_IPC_READY');
 for(const key of ['installedMatch','controllerTargetMatch','naturalRestartObserved',
  'watchdogOwnerVerified','activeSupervisorVerified','firstStandbyIpcReady',
  'secondStandbyIpcReady','statusFresh'])assert.equal(r[key],true);
 assert.equal(r.standbyReadyCount,2);
 assert.equal(r.failoverTested,false);
 assert.equal(r.promotionApproved,false);
 assert.equal(r.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(r),/5311|5322|5333|5344|nonce|commandLine/i);
});
test('R5 A admits exact #4036 approved R2 Controller but never promotes or writes',()=>{
 const x=r5RuntimeFixture();
 x.controllerHost.controllerSourceSha='3c7d4cfefacf072fd35cb19706b352c64c5e4fd2';
 x.controllerHost.controllerFiles['controller/operations.mjs']=
  'bac7412c51c156d31b68f725f2532011cccf38359fe18e66a4d3851aa3a2b803';
 x.controllerHost.controllerFiles['controller/us-breadth-r2-private-readonly.mjs']=
  'e5f1d87626c0fb192831f4fc76fc9e13931af6105a38e503f90f7e656d180fb1';
 const valid=r5Assess(x);
 assert.equal(valid.status,'PASS');
 assert.equal(valid.code,'WATCHDOG_R5_ACTIVE_HEALTHY_TWO_STANDBY_IPC_READY');
 assert.equal(valid.controllerTargetMatch,true);
 assert.equal(valid.failoverTested,false);
 assert.equal(valid.promotionApproved,false);
 assert.equal(valid.operationalWrites,0);
 const reject=[
  v=>{v.controllerHost.controllerSourceSha='f'.repeat(40);},
  v=>{v.controllerHost.controllerSourceSha='__proto__';},
  v=>{v.controllerHost.controllerFiles['controller/operations.mjs']='d4a76910806cba861b3253f5fd24eccc8968fcbaa66133999483034b2f661cd3';},
  v=>{delete v.controllerHost.controllerFiles['controller/us-breadth-r2-private-readonly.mjs'];},
  v=>{v.controllerHost.controllerFiles['controller/us-breadth-r2-private-readonly.mjs']='0'.repeat(64);},
  v=>{delete v.controllerHost.controllerFiles['controller/standby.mjs'];}
 ];
 for(const change of reject){
  const bad=structuredClone(x);change(bad);
  const r=r5Assess(bad);
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(r.code,'WATCHDOG_R5_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED');
  assert.equal(r.promotionApproved,false);
 }
 const stale=structuredClone(x);
 // More than 60s old, but still after the verified Watchdog owner start.
 stale.status.at='2026-11-26T01:10:40Z';
 assert.equal(r5Assess(stale).code,'WATCHDOG_R5_HEALTH_STATUS_UNVERIFIED');
});

test('R5 A classifies only allowlisted Watchdog health state after owner verification',()=>{
 for(const state of ['PAUSED','PAUSED_WORKFLOW','BLOCKED_LIVE_OR_UNKNOWN',
   'BLOCKED_STANDBY_NOT_READY','BLOCKED_OLD_RUNNER_CHILD_UNVERIFIED',
   'STARTING']){
  const x=r5RuntimeFixture();x.status.state=state;
  const p=r5Assess(x);
  assert.equal(p.status,'STATE_UNKNOWN');
  assert.equal(p.code,'WATCHDOG_R5_HEALTH_STATUS_UNVERIFIED');
  assert.equal(p.statusFresh,true);
  assert.equal(p.watchdogOwnerVerified,true);
  assert.equal(p.watchdogHealthState,state);
  assert.equal(p.promotionApproved,false);
  assert.equal(p.operationalWrites,0);
 }
 const healthy=r5Assess(r5RuntimeFixture());
 assert.equal(healthy.watchdogHealthState,'HEALTHY');
 const malicious=r5RuntimeFixture();
 malicious.status.state='C:/secret; nonce=hidden';
 const rejected=r5Assess(malicious);
 assert.equal(rejected.watchdogHealthState,'UNRECOGNIZED');
 assert.doesNotMatch(JSON.stringify(rejected),/secret|hidden|nonce/i);
 const stale=r5RuntimeFixture();
 stale.status.at='2026-11-26T01:10:40Z';
 const staleResult=r5Assess(stale);
 assert.equal(staleResult.code,'WATCHDOG_R5_HEALTH_STATUS_UNVERIFIED');
 assert.equal(staleResult.watchdogHealthState,'STALE_OR_UNVERIFIED');
 const invalidOwner=r5RuntimeFixture();
 invalidOwner.status.pid=999999;
 const invalid=r5Assess(invalidOwner);
 assert.equal(invalid.code,'WATCHDOG_R5_PROCESS_OWNER_UNVERIFIED');
 assert.equal(invalid.watchdogHealthState,undefined);
});

test('R5 A fails closed on missing second slot, stale status, source or controller drift',()=>{
 const changes=[
  [x=>{x.status.secondStandbyRole='STARTING';},'WATCHDOG_R5_SECOND_STANDBY_IPC_UNVERIFIED'],
  [x=>{x.status.secondStandbyPid=x.status.standbyPid;},'WATCHDOG_R5_SECOND_STANDBY_IPC_UNVERIFIED'],
  [x=>{x.status.standbyReadyCount=1;},'WATCHDOG_R5_SECOND_STANDBY_IPC_UNVERIFIED'],
  [x=>{x.status.standbyRole='STARTING';},'WATCHDOG_R5_STANDBY_IPC_UNVERIFIED'],
  [x=>{x.status.supervisorPid=x.owner.pid;},'WATCHDOG_R5_ACTIVE_SUPERVISOR_UNVERIFIED'],
  [x=>{x.status.state='BLOCKED';},'WATCHDOG_R5_HEALTH_STATUS_UNVERIFIED'],
  [x=>{x.owner.at='2026-11-26T01:09:00Z';},'WATCHDOG_R5_NATURAL_RESTART_PENDING'],
  [x=>{x.sourceSha256='0'.repeat(64);},'WATCHDOG_R5_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>{x.install.standby.mode='ACTIVE_1_STANDBY_1';},'WATCHDOG_R5_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>{x.controllerHost.controllerSourceSha='b91340d5047daf753e1c17a5c966e4d2aecea586';},
   'WATCHDOG_R5_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>{delete x.controllerHost.controllerFiles['controller/standby.mjs'];},
   'WATCHDOG_R5_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED']
 ];
 for(const [change,expected] of changes){
  const x=r5RuntimeFixture();change(x);
  const r=r5Assess(x);assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(r.code,expected);assert.equal(r.promotionApproved,false);
 }
 const x=r5RuntimeFixture(),r=assessR5StandbyRuntimeSnapshot(x,{
  now:r4Now,pidAlive:pid=>pid!==5344});
 assert.equal(r.code,'WATCHDOG_R5_SECOND_STANDBY_IPC_UNVERIFIED');
});

test('R5 A never treats unsafe or missing fixed operating files as READY',()=>{
 const r=inspectR5StandbyRuntimeReadonly({
  watchdogHome:'E:/ZGmini/unsafe',
  controllerHome:'E:/ZGmini/unsafe',
  filesystem:{lstatSync:()=>{throw Error('NO_FILE');}}
 });
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'WATCHDOG_R5_RUNTIME_READ_UNVERIFIED');
 assert.equal(r.firstStandbyIpcReady,false);
 assert.equal(r.secondStandbyIpcReady,false);
 assert.equal(r.operationalWrites,0);
});

import {projectS6ApprovalPreimageReadonly,
 inspectS6ApprovalPreimageReadonly} from '../tools/pc-process-inventory-readonly.mjs';

test('S6 A fixed preimage admission: owner-only existing operating probe, no commands',()=>{
 const base=event(),p=JSON.parse(base.issue.body),probe='controller-s6-once-approval-preimage-readonly';
 const scoped={...base,issue:{...base.issue,body:JSON.stringify({...p,probe})}};
 assert.equal(authenticateProcess(scoped,env,'operating').s6ApprovalPreimage,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const tampered of [{...p,probe,cmd:'taskkill'}, {...p,probe,manifest:'approval.json'},
  {...p,probe:probe+';STOP'}, {...p,probe:'controller-s6-once-apply'}]){
  assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,
   body:JSON.stringify(tampered)}},env,'operating'));
 }
});
test('S6 current maintainer A requires operating-only fixed probe and no source injection',()=>{
 const e=event(),b=JSON.parse(e.issue.body),probe='controller-s6-next-preimage-readonly';
 const exact={...e,issue:{...e.issue,body:JSON.stringify({...b,probe})}};
 assert.equal(authenticateProcess(exact,env,'operating').s6NextPreimage,true);
 assert.throws(()=>authenticateProcess(exact,env,'handoff'));
 for(const extra of [{sourceSha:'f'.repeat(40)},{path:'E:/private'},{probe:probe+';STOP'}]){
  const bad={...b,probe,...extra};
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify(bad)}},env,'operating'));
 }
});

test('S6 private A candidate does not approve B, attest independent maintainer or leak into TXT',()=>{
 const at=Date.parse('2026-11-27T00:00:00.000Z'),digest='d'.repeat(64);
 const raw={maintainerSourceSha:'05ef3bd6b5dc753c5abfbecccacc09375eb18d10',
  maintainerFilesVerified:true,controllerFilesVerified:true,installLockHeld:false,
  controllerSha:'c'.repeat(40),watchdogSourceSha256:digest,watchdogActualSha256:digest,
  watchdogMode:'ACTIVE_1_STANDBY_2',watchdogApproved:true,
  wd:{at:new Date(at-1000).toISOString(),state:'HEALTHY',standbyRole:'READY',
   secondStandbyRole:'READY',standbyReadyCount:2,pid:14001,standbyPid:14002,
   secondStandbyPid:14003},receiverPid:14001,
  owner:{pid:14004,nonce:'abcdef01-1234-4567-890a-0123456789ab'},
  supervisor:{pid:14004,mode:'LISTENING',sourceSha:'c'.repeat(40),
   children:[{seat:1},{seat:2},{seat:3},{seat:4},{seat:5},{seat:6}]},
  ownerSha256:digest,protectedSha256:digest};
 const current={...raw,maintainerSourceSha:'20a2939d419675ede3e8ab38a3ea3b70756981ac'};
 const currentProof=projectS6ApprovalPreimageReadonly(current,{now:at,sourceVersion:'CURRENT'});
 assert.equal(currentProof.status,'PASS');
 assert.equal(currentProof.s6Live.installedMaintainerSha,
  '20a2939d419675ede3e8ab38a3ea3b70756981ac');
 // #4024 installed a policy-only 7-to-7 handoff; all nine file digests
 // (seven runtime files) remain identical. Accept both approved source pins,
 // but not any unapproved source or a failed seven-file readback.
 const policyOnly={...current,maintainerSourceSha:
  '5a85f803fd9cb280561395f88a3544ee8e7d4660'};
 const policyProof=projectS6ApprovalPreimageReadonly(policyOnly,
  {now:at,sourceVersion:'CURRENT'});
 assert.equal(policyProof.status,'PASS');
 assert.equal(policyProof.s6Live.installedMaintainerSha,
  '5a85f803fd9cb280561395f88a3544ee8e7d4660');
 assert.equal(policyProof.bAuthorization,false);
 assert.equal(policyProof.promotionApproved,false);
 assert.equal(projectS6ApprovalPreimageReadonly(policyOnly,{now:at}).code,
  'S6_A_MAINTAINER_SOURCE_UNVERIFIED');
 assert.equal(projectS6ApprovalPreimageReadonly({...policyOnly,
  maintainerSourceSha:'f'.repeat(40)},{now:at,sourceVersion:'CURRENT'}).code,
  'S6_A_MAINTAINER_SOURCE_UNVERIFIED');
 assert.equal(projectS6ApprovalPreimageReadonly({...policyOnly,
  maintainerFilesVerified:false},{now:at,sourceVersion:'CURRENT'}).code,
  'S6_A_MAINTAINER_SOURCE_UNVERIFIED');
 const sourceFile=JSON.parse(fs.readFileSync(new URL(
  '../approvals/maintenance-handoffs/5a85f803fd9cb280561395f88a3544ee8e7d4660.json',
  import.meta.url),'utf8'));
 const earlier=JSON.parse(fs.readFileSync(new URL(
  '../approvals/maintenance-handoffs/20a2939d419675ede3e8ab38a3ea3b70756981ac.json',
  import.meta.url),'utf8'));
 assert.equal(sourceFile.approved,true);
 assert.equal(sourceFile.installedSha,earlier.targetSha);
 assert.equal(sourceFile.targetSha,policyOnly.maintainerSourceSha);
 assert.deepEqual(sourceFile.files,earlier.files);
 assert.deepEqual(sourceFile.runtimeChangedFiles,[]);
 assert.notDeepEqual(sourceFile.ciControllerBPolicy,earlier.ciControllerBPolicy);
 assert.equal(currentProof.bAuthorization,false);
 assert.equal(currentProof.promotionApproved,false);
 assert.equal(projectS6ApprovalPreimageReadonly(current,{now:at}).code,
  'S6_A_MAINTAINER_SOURCE_UNVERIFIED');
 assert.equal(projectS6ApprovalPreimageReadonly(raw,
  {now:at,sourceVersion:'CURRENT'}).code,'S6_A_MAINTAINER_SOURCE_UNVERIFIED');
 const proof=projectS6ApprovalPreimageReadonly(raw,{now:at});
 assert.equal(proof.status,'PASS');assert.equal(proof.independentOperatorAttested,false);
 assert.equal(proof.bAuthorization,false);assert.equal(proof.failoverTested,false);
 assert.equal(proof.workflowActiveVerified,false);
 assert.deepEqual(proof.s6Live.standbyPids,[14002,14003]);
 const result={schema:SCHEMA,requestId:'id',role:'operating',runId:123,attempt:1,
  host:'PC',runnerName:'zgmini-pc-01',status:proof.status,code:proof.code,
  observedAtUtc:new Date(at).toISOString(),s6ApprovalPreimage:proof};
 const txt=toText(result);
 assert.doesNotMatch(txt,/14001|14002|14003|14004|abcdef01|ownerSha256|protectedSha256/);
 assert.equal(projectS6ApprovalPreimageReadonly({...raw,wd:{...raw.wd,standbyPid:14001}},
  {now:at}).status,'STATE_UNKNOWN');
 assert.equal(projectS6ApprovalPreimageReadonly({...raw,installLockHeld:true},
  {now:at}).status,'STATE_UNKNOWN');
 const stale=projectS6ApprovalPreimageReadonly({...raw,wd:{...raw.wd,
  at:new Date(at-50000).toISOString()}},{now:at});
 assert.equal(stale.status,'STATE_UNKNOWN');
 assert.equal(stale.code,'S6_A_WATCHDOG_HEARTBEAT_UNVERIFIED');
 assert.equal(projectS6ApprovalPreimageReadonly({...raw,wd:{...raw.wd,
  at:new Date(at+1000).toISOString()}},{now:at}).code,
  'S6_A_WATCHDOG_HEARTBEAT_UNVERIFIED');
 assert.equal(projectS6ApprovalPreimageReadonly({...raw,wd:{...raw.wd,
  standbyReadyCount:1}},{now:at}).code,
  'S6_A_WATCHDOG_STANDBY_STATE_UNVERIFIED');
 assert.equal(projectS6ApprovalPreimageReadonly({...raw,wd:{...raw.wd,
  standbyPid:14001}},{now:at}).code,
  'S6_A_WATCHDOG_OWNER_IDENTITY_UNVERIFIED');
 const publicErrors=JSON.stringify({stale,
  standby:projectS6ApprovalPreimageReadonly({...raw,wd:{...raw.wd,
   secondStandbyRole:'STARTING'}},{now:at}),
  owner:projectS6ApprovalPreimageReadonly({...raw,receiverPid:14003},{now:at})});
 assert.doesNotMatch(publicErrors,/14001|14002|14003|abcdef01|ownerSha256|protectedSha256|nonce/i);
 assert.equal(projectS6ApprovalPreimageReadonly({...raw,watchdogActualSha256:'a'.repeat(64)},
  {now:at}).status,'STATE_UNKNOWN');
 assert.equal(projectS6ApprovalPreimageReadonly({...raw,maintainerFilesVerified:false},
  {now:at}).status,'STATE_UNKNOWN');
 assert.equal(inspectS6ApprovalPreimageReadonly({
  io:{lstatSync(){throw Error('unavailable');}},now:at}).status,'STATE_UNKNOWN');
});

test('S6 A file reader reuses real nested controller integrity signal and exact seven source digests',()=>{
 const base='E:/ZGmini/automation/pc-maintenance',wd='E:/ZGmini/automation/pc-watchdog',
  ctl='E:/ZGmini/automation/pc-control',now=Date.parse('2026-11-27T00:00:00Z');
 const f=new Map(),write=(p,b)=>f.set(p,Buffer.from(b));
 const sha=x=>createHash('sha256').update(x).digest('hex');
 const files=['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs',
  'maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs'];
 const source={};
 for(const [i,name]of files.entries()){
  const rel='tools/'+name,contents='s6-test-source-'+i+'\n';
  source[rel]=sha(contents);write(path.join(base,rel),contents);
 }
 const target='05ef3bd6b5dc753c5abfbecccacc09375eb18d10',
  ctlSha='1'.repeat(40),nonce='abcdef01-1234-4567-890a-0123456789ab';
 write(path.join(base,'MAINTENANCE_INSTALL.json'),
  JSON.stringify({sourceSha:target,files:source}));
 const watchBytes=Buffer.from('s6-watchdog-test-file\n');
 write(path.join(wd,'runner-watchdog.mjs'),watchBytes);
 write(path.join(wd,'INSTALL.json'),JSON.stringify({sha256:sha(watchBytes),
  standby:{mode:'ACTIVE_1_STANDBY_2',approved:true}}));
 write(path.join(wd,'STATUS.json'),JSON.stringify({
  at:new Date(now-1000).toISOString(),state:'HEALTHY',standbyRole:'READY',
  secondStandbyRole:'READY',standbyReadyCount:2,pid:2001,standbyPid:2002,
  secondStandbyPid:2003}));
 write(path.join(wd,'receiver/owner.json'),JSON.stringify({pid:2001}));
 write(path.join(ctl,'leases/supervisor/owner.json'),JSON.stringify({pid:2004,nonce}));
 write(path.join(ctl,'SUPERVISOR_STATUS.json'),JSON.stringify({pid:2004,
  mode:'LISTENING',sourceSha:ctlSha,children:new Array(6).fill({alive:true})}));
 const io={lstatSync(p){
  const contents=f.get(p);
  if(!contents)throw Error('MISSING');
  return {size:contents.length,nlink:1,isFile:()=>true,isSymbolicLink:()=>false};
 },readFileSync(p){if(!f.has(p))throw Error('MISSING');return f.get(p);}};
 const maintenance=()=>({maintenanceFilesVerified:true,
  // top level controllerFilesVerified was historically null; nested truth is authoritative.
  controllerFilesVerified:null,runtimeSignals:{controllerFilesVerified:true},
  actualControllerSha:ctlSha,installLockReadbackVerified:true,installLockHeld:false});
 const inspect=()=>inspectS6ApprovalPreimageReadonly({io,maintenance,now,
  protect:()=>({files:{},tasks:{}})});
 const result=inspect();
 assert.equal(result.code,'S6_APPROVAL_PREIMAGE_CANDIDATE_ONLY');
 assert.equal(result.s6Live.installedMaintainerSha,target);
 assert.equal(result.s6Live.watchdogSourceSha256,sha(watchBytes));
 assert.equal(result.s6Live.protectedSha256,sha(JSON.stringify({files:{},tasks:{}})));
 assert.equal(result.independentOperatorAttested,false);
 // Production S6 target update.mjs is 213203 bytes; pinned source files
 // must not inherit the 128 KiB status-JSON bound.
 const largeSource='S'.repeat(213203);
 source['tools/update.mjs']=sha(largeSource);
 write(path.join(base,'tools/update.mjs'),largeSource);
 write(path.join(base,'MAINTENANCE_INSTALL.json'),
  JSON.stringify({sourceSha:target,files:source}));
 assert.equal(inspect().code,'S6_APPROVAL_PREIMAGE_CANDIDATE_ONLY');
 // The exception is source-only and bounded by existing 2 MB source contract.
 const overLimit='X'.repeat(2000001);
 source['tools/update.mjs']=sha(overLimit);
 write(path.join(base,'tools/update.mjs'),overLimit);
 write(path.join(base,'MAINTENANCE_INSTALL.json'),
  JSON.stringify({sourceSha:target,files:source}));
 assert.equal(inspect().code,'S6_A_MAINTAINER_FILES_READ_UNVERIFIED');
 source['tools/update.mjs']=sha(largeSource);
 write(path.join(base,'tools/update.mjs'),'tampered');
 write(path.join(base,'MAINTENANCE_INSTALL.json'),
  JSON.stringify({sourceSha:target,files:source}));
 assert.equal(inspect().status,'STATE_UNKNOWN');
});

test('S6 A negative evidence returns bounded stage code without raw identity or retry effects',()=>{
 const unavailable=inspectS6ApprovalPreimageReadonly({maintenance:()=>{throw Error('SECRET_ACCESS_DENIED');}});
 assert.equal(unavailable.status,'STATE_UNKNOWN');
 assert.equal(unavailable.code,'S6_A_MAINTENANCE_STATUS_READ_UNVERIFIED');
 const unreadable=inspectS6ApprovalPreimageReadonly({
  maintenance:()=>({maintenanceFilesVerified:true}),
  io:{lstatSync(){throw Error('SECRET_OPERATIONAL_ROOT');}}
 });
 assert.equal(unreadable.status,'STATE_UNKNOWN');
 assert.equal(unreadable.code,'S6_A_WATCHDOG_INSTALL_READ_UNVERIFIED');
 assert.doesNotMatch(JSON.stringify(unreadable)+JSON.stringify(unavailable),
   /SECRET|C:\\|E:\\|ownerPid|nonce|token|password/i);
 assert.equal(unavailable.independentOperatorAttested,false);
 assert.equal(unavailable.bAuthorization,false);
 assert.equal(unavailable.operationalWrites,0);
 assert.equal(projectS6ApprovalPreimageReadonly(null).code,'S6_A_ROSTER_UNAVAILABLE');
});

import {projectS6ReceiverLedgerReadonly,inspectS6ReceiverLedgerReadonly}
 from '../tools/pc-process-inventory-readonly.mjs';
test('S6 original receiver #3947 and distinct one-shot claim correlate without replay authority',()=>{
 const e=event(),body=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...body,
  probe:'controller-s6-once-receiver-ledger-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').s6ReceiverLedger,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const extra of [
  {path:'E:/private'},{requestIdTarget:'foreign'},
  {probe:'controller-s6-once-receiver-ledger-readonly;cmd'}
 ]){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...body,probe:'controller-s6-once-receiver-ledger-readonly',...extra})}},
   env,'operating'));
 }
 const id='pc-s6-d7c0a971-5219-4a3a-9dce-30b0543b0e72';
 const receiver={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',
  requestId:id,issueNumber:3947,actor:'ansqhd5774-Choi',
  fingerprint:'a'.repeat(64),bodyDigest:'b'.repeat(64),
  targetControllerSha:'182bb46f2838306ba40d8b4ec32bac40ab75b69a',
  status:'UNKNOWN',reportUploadStatus:'VERIFIED',
  result:{requestId:id,status:'UNKNOWN',code:'S6_ONCE_OUTCOME_UNKNOWN',
   firstFail:'S6_ONCE_OUTCOME_UNKNOWN'}};
 const port={requestId:id,status:'READ_ONLY_OBSERVED',
  code:'S6_ONCE_CLAIM_ABSENT_AT_OBSERVATION',claimPresent:false,
  priorOwnerByteMatch:true};
 const good=projectS6ReceiverLedgerReadonly(receiver,port);
 assert.equal(good.status,'READ_ONLY_OBSERVED');
 assert.equal(good.receiverClaimPresent,true);
 assert.equal(good.portClaimPresent,false);
 assert.equal(good.receiverUploadVerified,true);
 assert.equal(good.historicalEffectEstablished,false);
 assert.equal(good.replayAuthorized,false);
 for(const bad of [
  {...receiver,issueNumber:3948},{...receiver,result:{...receiver.result,status:'PASS'}},
  {...receiver,actor:'ANOTHER_ACTOR'},{...receiver,fingerprint:'secret'},
  {...receiver,bodyDigest:'INVALID'}
 ]){
  assert.equal(projectS6ReceiverLedgerReadonly(bad,port).status,'STATE_UNKNOWN');
 }
 assert.equal(projectS6ReceiverLedgerReadonly(receiver,{...port,claimPresent:true}).status,
  'STATE_UNKNOWN');
 const spoofed=projectS6ReceiverLedgerReadonly(receiver,{...port,
  code:'SECRET_PRIVATE_PORT_LEDGER'});
 assert.equal(spoofed.status,'STATE_UNKNOWN');
 assert.doesNotMatch(JSON.stringify(spoofed),/SECRET_PRIVATE_PORT_LEDGER/);
 assert.equal(projectS6ReceiverLedgerReadonly(null,port).receiverClaimPresent,null);
 assert.doesNotMatch(JSON.stringify(good),/ownerPid|nonce|fingerprint|bodyDigest|SECRET|[a-f0-9]{64}/i);
 const filename=path.join('E:/ZGmini/automation/pc-maintenance','requests',
  createHash('sha256').update(id).digest('hex')+'.json');
 const bytes=Buffer.from(JSON.stringify({...receiver,privateSecret:'SECRET_PRIVATE_DATA'}));
 const mock={lstatSync(p){
  if(p===filename)return {isFile:()=>true,isSymbolicLink:()=>false,
   nlink:1,size:bytes.length};
  return {isDirectory:()=>true,isSymbolicLink:()=>false};
 },readFileSync(p){assert.equal(p,filename);return bytes;}};
 const observed=inspectS6ReceiverLedgerReadonly({io:mock,
  inspectPort:()=>port});
 assert.equal(observed.code,'S6_RECEIVER_UNKNOWN_PORT_CLAIM_ABSENT_AT_OBSERVATION');
 assert.doesNotMatch(JSON.stringify(observed),/SECRET_PRIVATE_DATA/);
 const badReader=inspectS6ReceiverLedgerReadonly({io:{
  lstatSync(){throw Error('PRIVATE_LOCAL_PATH');}},inspectPort:()=>port});
 assert.equal(badReader.status,'STATE_UNKNOWN');
 assert.doesNotMatch(JSON.stringify(badReader),/PRIVATE_LOCAL_PATH/);
});
import {projectS6OnceJournalReadonly,projectS64078BacklogReadonly,
 inspectS6OnceJournalReadonly} from '../tools/pc-process-inventory-readonly.mjs';

test('S6 #4069 fixed original #4078 pause and replay status are read-only and never assert A execution',()=>{
 const requestId='pc-s6-63afb126-72dc-4ec5-a721-4819771fa9ee';
 const start='2026-11-26T19:12:40Z',resume='2026-11-26T19:20:11Z';
 const backlog={schema:'ZGMINI_PC_BACKLOG_V1',requestId,
  pausedAt:start,resumedAt:resume,
  windows:[{pausedAt:start,resumedAt:resume}],replays:{}};
 const proj=projectS64078BacklogReadonly(backlog);
 assert.equal(proj.pauseWindowContainsIssueOpenedAt,true);
 assert.equal(proj.replayLedgerStatus,'NOT_RECORDED');
 assert.equal(proj.windowCount,1);
 assert.equal(proj.executionEstablished,false);
 assert.equal(projectS64078BacklogReadonly({...backlog,
  windows:[{pausedAt:'2026-11-26T19:16:00Z',resumedAt:resume}]}).
  pauseWindowContainsIssueOpenedAt,false);
 assert.equal(projectS64078BacklogReadonly({...backlog,replays:{
  '4078':{status:'POSTING',privateNonce:'SECRET_PRIVATE_DATA'}}}).
  replayLedgerStatus,'POSTING');
 assert.equal(projectS64078BacklogReadonly({...backlog,replays:{
  '4078':{status:'DONE',replayIssueNumber:999999}}}).executionEstablished,false);
 assert.equal(projectS64078BacklogReadonly({...backlog,
  windows:[{pausedAt:start,resumedAt:null}]}).pauseWindowContainsIssueOpenedAt,null);
 assert.equal(projectS64078BacklogReadonly({...backlog,requestId:'other'}).replayLedgerStatus,'UNVERIFIED');
 const raw={approvalValid:true,ownerByteMatch:false,claimPresent:true,claimValid:true,
  journal:{schema:'ZGMINI_S6_ONCE_JOURNAL_V1',requestId,phase:'RECOVERY_REQUIRED'},
  backlog};
 const observed=projectS6OnceJournalReadonly(raw,{scope:'CURRENT'});
 assert.equal(observed.status,'READ_ONLY_OBSERVED');
 assert.deepEqual(observed.backlog4078,proj);
 assert.equal(observed.successEstablished,false);
 assert.equal(observed.recoveryAuthorized,false);
 assert.equal(observed.originalRequestRetried,false);
 assert.equal(observed.operationalWrites,0);
 assert.equal(projectS6OnceJournalReadonly(raw,{scope:'ORIGINAL'}).status,'STATE_UNKNOWN');
 assert.doesNotMatch(JSON.stringify(observed),/SECRET_PRIVATE_DATA|nonce|token|ownerPid|privatePath/i);
});
test('S6 #3947 journal A uses only fixed operating scope, no arbitrary command or effect',()=>{
 const e=event(),b=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...b,
  probe:'controller-s6-once-journal-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').s6OnceJournal,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const extra of [
  {...b,probe:'controller-s6-once-journal-readonly',path:'../ledger'},
  {...b,probe:'controller-s6-once-journal-readonly',targetRequestId:'pc-s6-other'},
  {...b,probe:'controller-s6-once-journal-readonly;stop'},
  {...b,probe:'controller-s6-once-apply'}
 ]){
  assert.throws(()=>authenticateProcess({...scoped,issue:{...e.issue,
   body:JSON.stringify(extra)}},env,'operating'));
 }
});
test('S6 one-shot UNKNOWN journal classification preserves claim/stop uncertainty and redacts owner',()=>{
 const requestId='pc-s6-d7c0a971-5219-4a3a-9dce-30b0543b0e72';
 const base={approvalValid:true,ownerByteMatch:true,claimPresent:false,
  journal:null,backlog:null};
 const absent=projectS6OnceJournalReadonly(base);
 assert.equal(absent.status,'READ_ONLY_OBSERVED');
 assert.equal(absent.code,'S6_ONCE_CLAIM_ABSENT_AT_OBSERVATION');
 assert.equal(absent.priorOwnerByteMatch,true);
 assert.equal(absent.successEstablished,false);
 assert.equal(absent.effectExecuted,null);
 const claimed=projectS6OnceJournalReadonly({...base,claimPresent:true,claimValid:true});
 assert.equal(claimed.status,'STATE_UNKNOWN');
 assert.equal(claimed.code,'S6_ONCE_CLAIM_WITHOUT_JOURNAL');
 const attempted=projectS6OnceJournalReadonly({...base,claimPresent:true,claimValid:true,
  journal:{schema:'ZGMINI_S6_ONCE_JOURNAL_V1',requestId,
   phase:'RECOVERY_REQUIRED',failedAt:'INTAKE_PAUSE_ATTEMPT',
   code:'S6_PORT_INTAKE_STATE_CHANGED',mutationAttempted:true,
   leaseReleaseAcknowledged:false},
  backlog:{schema:'ZGMINI_PC_BACKLOG_V1',requestId,
   pausedAt:'2026-11-27T00:00:00Z',resumedAt:null,
   windows:[{pausedAt:'2026-11-27T00:00:00Z',resumedAt:null}]}});
 assert.equal(attempted.status,'READ_ONLY_OBSERVED');
 assert.equal(attempted.journalPhase,'RECOVERY_REQUIRED');
 assert.equal(attempted.failedAt,'INTAKE_PAUSE_ATTEMPT');
 assert.equal(attempted.failedCode,'S6_PORT_INTAKE_STATE_CHANGED');
 assert.equal(attempted.mutationAttempted,true);
 assert.equal(attempted.backlogState,'PAUSED');
 assert.equal(attempted.successEstablished,false);
 const claimedPass=projectS6OnceJournalReadonly({...base,claimPresent:true,claimValid:true,
  journal:{schema:'ZGMINI_S6_ONCE_JOURNAL_V1',requestId,
   phase:'PROMOTED_READBACK_VERIFIED'}});
 assert.equal(claimedPass.successEstablished,false);
 assert.equal(claimedPass.journalPhase,'PROMOTED_READBACK_VERIFIED');
 assert.equal(claimedPass.effectExecuted,null);
 assert.equal(projectS6OnceJournalReadonly({...base,claimPresent:true,claimValid:true,
  journal:{schema:'ZGMINI_S6_ONCE_JOURNAL_V1',requestId,phase:'FAKE_PASS'}})
  .status,'STATE_UNKNOWN');
 assert.equal(projectS6OnceJournalReadonly({...base,approvalValid:false})
  .status,'STATE_UNKNOWN');
 const sample={schema:SCHEMA,role:'operating',requestId:'fixedA',status:'PASS',
  code:'S6_ONCE_JOURNAL_PHASE_OBSERVED',s6OnceJournal:attempted};
 assert.doesNotMatch(toText(sample),/ownerSha256|nonce|watchdogPid=|standbyPids=|ownerPid=|approvalManifest|token|secret|[a-f0-9]{64}/i);
 const ioFailure=inspectS6OnceJournalReadonly({
  io:{lstatSync(){throw Error('SECRET_OWNER_LOCAL_PATH');}}
 });
 assert.equal(ioFailure.status,'STATE_UNKNOWN');
 assert.equal(ioFailure.code,'S6_ONCE_APPROVAL_READ_UNVERIFIED');
 assert.doesNotMatch(JSON.stringify(ioFailure),/SECRET_OWNER_LOCAL_PATH/);
 assert.equal(ioFailure.operationalWrites,0);
});


import {s6OncePinnedApprovalCheckoutBytes} from '../tools/pc-process-inventory-readonly.mjs';

test('S6 #3947 raw approved manifest checksum survives LF and reusable Windows CRLF checkout',()=>{
 const ref='b8fed5bebec6a473730ed0b09ede5b5dc173db53af5cfc1e619e34a45bb8aefd';
 const attrs=fs.readFileSync(new URL('../.gitattributes',import.meta.url),'utf8');
 assert.ok(attrs.split(/\r?\n/).includes('approvals/controller-s6/*.json text eol=lf'));
 const checkout=fs.readFileSync(new URL('../approvals/controller-s6/'+ref+'.json',import.meta.url));
 const approved=s6OncePinnedApprovalCheckoutBytes(checkout);
 assert.ok(Buffer.isBuffer(approved));
 assert.equal(approved.includes(Buffer.from('\r\n')),false);
 assert.equal(createHash('sha256').update(approved).digest('hex'),ref);
 // Previously checked-out Windows working trees may retain CRLF even
 // after the new checkout attribute appears; this is never B authority.
 const crlf=Buffer.from(approved.toString('utf8').replace(/\n/g,'\r\n'),'utf8');
 const pinned=s6OncePinnedApprovalCheckoutBytes(crlf);
 assert.ok(Buffer.isBuffer(pinned));
 assert.ok(pinned.equals(approved));
 assert.equal(s6OncePinnedApprovalCheckoutBytes(Buffer.from(
  approved.toString('utf8').replace(/\n/,'\r'), 'utf8')),null);
 const edited=Buffer.from(crlf);edited[10]^=1;
 assert.equal(s6OncePinnedApprovalCheckoutBytes(edited),null);
 assert.equal(s6OncePinnedApprovalCheckoutBytes(Buffer.alloc(32769,65)),null);
});
test('S6 #4069 current approved journal uses pinned bytes, owner, phase, and read-only operating scope',()=>{
 const e=event(),body=JSON.parse(e.issue.body);
 const probe='controller-s6-4069-journal-readonly';
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...body,probe})}};
 assert.equal(authenticateProcess(scoped,env,'operating').s6CurrentJournal,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'),/REQUEST_SCOPE_INVALID/);
 for(const invalid of [{path:'E:/other'},{targetRequestId:'other'},{probe:probe+';stop'}]){
  assert.throws(()=>authenticateProcess({...scoped,issue:{...e.issue,
   body:JSON.stringify({...body,probe,...invalid})}},env,'operating'),/REQUEST_SCOPE_INVALID/);
 }
 const ref='1fceeba061f7f8731811220b27cac245bd91d44e87d68935cd8475117f094141';
 const requestId='pc-s6-63afb126-72dc-4ec5-a721-4819771fa9ee';
 const checkout=fs.readFileSync(new URL('../approvals/controller-s6/'+ref+'.json',import.meta.url));
 const approved=s6OncePinnedApprovalCheckoutBytes(checkout,{scope:'CURRENT'});
 assert.ok(Buffer.isBuffer(approved));
 assert.equal(JSON.parse(approved.toString('utf8')).requestId,requestId);
 assert.equal(createHash('sha256').update(approved).digest('hex'),ref);
 const crlf=Buffer.from(approved.toString('utf8').replace(/\n/g,'\r\n'));
 assert.ok(s6OncePinnedApprovalCheckoutBytes(crlf,{scope:'CURRENT'}).equals(approved));
 assert.equal(s6OncePinnedApprovalCheckoutBytes(checkout,{scope:'OTHER'}),null);
 assert.equal(s6OncePinnedApprovalCheckoutBytes(checkout,{scope:'ORIGINAL'}),null);
 const changed=Buffer.from(checkout);changed[10]^=1;
 assert.equal(s6OncePinnedApprovalCheckoutBytes(changed,{scope:'CURRENT'}),null);
 const raw={approvalValid:true,ownerByteMatch:false,claimPresent:true,claimValid:true,
  journal:{schema:'ZGMINI_S6_ONCE_JOURNAL_V1',requestId,
   phase:'OLD_TREE_STOP_ATTEMPT'},backlog:null};
 const observed=projectS6OnceJournalReadonly(raw,{scope:'CURRENT'});
 assert.equal(observed.status,'READ_ONLY_OBSERVED');
 assert.equal(observed.journalPhase,'OLD_TREE_STOP_ATTEMPT');
 assert.equal(observed.priorOwnerByteMatch,false);
 assert.equal(observed.requestId,requestId);
 assert.equal(observed.effectExecuted,null);
 assert.equal(observed.successEstablished,false);
 assert.equal(observed.recoveryAuthorized,false);
 assert.equal(observed.operationalWrites,0);
 const wrong={...raw,journal:{...raw.journal,
  requestId:'pc-s6-d7c0a971-5219-4a3a-9dce-30b0543b0e72'}};
 assert.equal(projectS6OnceJournalReadonly(wrong,{scope:'CURRENT'}).status,'STATE_UNKNOWN');
 assert.equal(projectS6OnceJournalReadonly(raw,{scope:'BAD'}).code,'S6_ONCE_FIXED_SCOPE_DENIED');
 const denied=inspectS6OnceJournalReadonly({scope:'CURRENT',
  io:{lstatSync(){throw Error('PRIVATE_WIN32_PATH');}}});
 assert.equal(denied.code,'S6_ONCE_APPROVAL_READ_UNVERIFIED');
 assert.doesNotMatch(JSON.stringify(denied),/PRIVATE_WIN32_PATH/);
 assert.doesNotMatch(toText({schema:SCHEMA,role:'operating',requestId:'A',
  status:'READ_ONLY_OBSERVED',code:observed.code,s6CurrentJournal:observed}),
  /ownerSha256|nonce|standbyPids=|ownerPid=|[a-f0-9]{64}/i);
});
test('exact Controller B installed-policy CAS A uses one fixed operating-only probe',()=>{
 const original=event('operating'),body=JSON.parse(original.issue.body);
 const scoped={...original,issue:{...original.issue,body:JSON.stringify({...body,
  probe:'ci-controller-b-policy-cas-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').ciControllerBPolicyCas,true);
 assert.throws(()=>authenticateProcess({...event('handoff'),
  issue:{...event('handoff').issue,body:JSON.stringify({...body,
   role:'handoff',probe:'ci-controller-b-policy-cas-readonly'})}},env,'handoff'),
  /REQUEST_SCOPE_INVALID/);
 for(const extra of [{path:'E:/private'}, {policy:'override'},
   {probe:'ci-controller-b-policy-cas-readonly;cmd'}]){
  assert.throws(()=>authenticateProcess({...scoped,
   issue:{...scoped.issue,body:JSON.stringify({...body,
    probe:'ci-controller-b-policy-cas-readonly',...extra})}},env,'operating'),
   /REQUEST_SCOPE_INVALID/);
 }
 const installed={
  schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',
  sourceSha:'20a2939d419675ede3e8ab38a3ea3b70756981ac',
  startupSha256:'f'.repeat(64),
  files:Object.fromEntries([
   'tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
   'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs',
   'tools/update.mjs','tools/maintenance-ancestry.vbs',
   'tools/source-bundle-register.mjs'].map(p=>[p,'a'.repeat(64)])),
  ciControllerBPolicy:{
   schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V1',
   enabled:true,workflowId:430972394,
   workflowBlobSha:'b568bbc5de05b2d6fff75419b88322b3e2de020c',
   workflowPath:'.github/workflows/ci-approval-controller-b.yml'}
 };
 const bytes=Buffer.from(JSON.stringify(installed)+'\n','utf8');
 const fixed='E:/ZGmini/automation/pc-maintenance/MAINTENANCE_INSTALL.json';
 const fake=(b,{link=false,size=b.length}={})=>({
  lstatSync:p=>{assert.equal(p,fixed);return{
   isFile:()=>true,isSymbolicLink:()=>link,size};},
  readFileSync:p=>{assert.equal(p,fixed);return b;}
 });
 const good=inspectCiControllerBPolicyCasReadonly(fake(bytes));
 assert.equal(good.schema,'ZGMINI_CI_CONTROLLER_B_POLICY_CAS_READONLY_V1');
 assert.equal(good.status,'PASS');
 assert.equal(good.code,'CI_POLICY_CAS_READONLY_OBSERVED');
 assert.equal(good.policyCas.sourceSha,installed.sourceSha);
 assert.equal(good.policyCas.installedManifestSha256,
  createHash('sha256').update(bytes).digest('hex'));
 assert.equal(good.policyCas.workflowId,430972394);
 assert.equal(good.policyCas.workflowBlobSha,installed.ciControllerBPolicy.workflowBlobSha);
 assert.equal(good.policyCas.fixedWorkflowPathVerified,true);
 assert.equal(good.policyCas.enabledShapeVerified,true);
 assert.equal(good.executionAuthorized,false);
 assert.equal(good.operationalWrites,0);
 assert.equal(good.providerCalls,0);
 assert.equal(good.d1Writes,0);
 assert.doesNotMatch(JSON.stringify(good),/E:\/|secret|password|token/i);
 const cases=[
  fake(Buffer.from('not json')),
  fake(Buffer.from(JSON.stringify({...installed,ciControllerBPolicy:undefined}))),
  fake(Buffer.from(JSON.stringify({...installed,sourceSha:'bad'}))),
  fake(Buffer.from(JSON.stringify({...installed,ciControllerBPolicy:{
   ...installed.ciControllerBPolicy,workflowBlobSha:'bad'}}))),
  fake(bytes,{link:true}),
  fake(bytes,{size:bytes.length+1}),
  {lstatSync:()=>{throw Error('PRIVATE TOKEN');}}
 ];
 for(const fixture of cases){
  const result=inspectCiControllerBPolicyCasReadonly(fixture);
  assert.equal(result.status,'STATE_UNKNOWN');
  assert.equal(result.code,'CI_POLICY_CAS_NOT_VERIFIED');
  assert.equal(result.policyCas,null);
  assert.equal(result.executionAuthorized,false);
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE|TOKEN|E:\//i);
 }
});

import {projectS6PreDrainInputsReadonly,inspectS6PreDrainInputsReadonly}
 from '../tools/pc-process-inventory-readonly.mjs';

test('S6 PRE_DRAIN fixed probe only authenticates operating A without custom commands or scope',()=>{
 const e=event(),body=JSON.parse(e.issue.body),
  probe='controller-s6-predrain-inputs-readonly';
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...body,probe})}};
 assert.equal(authenticateProcess(scoped,env,'operating').s6PredrainInputs,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const extra of [
  {path:'E:/private'}, {requestIdTarget:'pc-s6-something'},
  {workflow:'other.yml'},{probe:probe+';taskkill'}, {status:'queued'}
 ]){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...body,probe,...extra})}},env,'operating'));
 }
});

test('S6 PRE_DRAIN A distinguishes lease and three workflow counts without granting B',()=>{
 const check=(leases,counts)=>projectS6PreDrainInputsReadonly({
  relatedLeaseCount:leases,workflowCounts:counts
 },Date.parse('2026-11-27T00:00:00Z'));
 const empty={in_progress:0,queued:0,waiting:0};
 const idle=check(0,empty);
 assert.equal(idle.status,'PASS');
 assert.equal(idle.inputClearAtObservation,true);
 assert.equal(idle.bAuthorization,false);
 assert.equal(idle.replayAuthorized,false);
 assert.equal(idle.historicalBlockerIdentified,false);
 assert.equal(idle.operationalWrites,0);
 for(const [leases,counts] of [
  [2,empty],[0,{in_progress:1,queued:0,waiting:0}],
  [0,{in_progress:0,queued:3,waiting:0}],
  [0,{in_progress:0,queued:0,waiting:2}],
  [1,{in_progress:0,queued:1,waiting:0}]
 ]){
  const o=check(leases,counts);
  assert.equal(o.status,'PASS');
  assert.equal(o.inputClearAtObservation,false);
  assert.equal(o.relatedLeaseCount,leases);
  assert.equal(o.pendingWorkCount,counts.in_progress+counts.queued+counts.waiting);
 }
 const missing=check(0,{in_progress:0,queued:0});
 assert.equal(missing.status,'STATE_UNKNOWN');
 assert.equal(missing.workflowCounts.waiting,null);
 assert.equal(missing.pendingWorkCount,null);
 assert.equal(missing.inputClearAtObservation,null);
 assert.equal(check(null,empty).status,'STATE_UNKNOWN');
 assert.equal(check(-1,empty).status,'STATE_UNKNOWN');
 assert.equal(check(0,{...empty,waiting:-2}).status,'STATE_UNKNOWN');
});
test('S6 PRE_DRAIN A inspects only fixed lease directory and three literal API GETs',()=>{
 const invocations=[],now=Date.parse('2026-11-27T00:00:00Z');
 const root='E:/ZGmini/automation/pc-control/leases';
 const fakeFs={lstatSync(p){
  assert.equal(p,root);
  return{isDirectory:()=>true,isSymbolicLink:()=>false};
 },readdirSync(p){
  assert.equal(p,root);
  return['supervisor','supervisor.dead-2026','runner-06','w06-work'];
 }};
 const fakeRun=(exe,args,options)=>{
  invocations.push({exe,args,options});
  assert.equal(exe,'C:/Program Files/GitHub CLI/gh.exe');
  assert.deepEqual(args.slice(0,3),['api','-X','GET']);
  assert.equal(options.env.GH_TOKEN,'PRIVATE_GITHUB_TOKEN');
  if(args[3]==='repos/ansqhd5774-Choi/zgmini-pc-control/actions/runners?per_page=100'){
   return{status:0,stdout:JSON.stringify({total_count:7,runners:[
    {name:'zgmini-pc-01',status:'online',busy:false},
    {name:'zgmini-pc-02',status:'online',busy:false},
    {name:'zgmini-pc-03',status:'online',busy:false},
    {name:'zgmini-pc-04',status:'offline',busy:false},
    {name:'zgmini-pc-05',status:'online',busy:true},
    {name:'zgmini-pc-06',status:'online',busy:false},
    {name:'other-runner',status:'online',busy:false}
   ]})};
  }
  const state=new URL('https://github.invalid/'+args[3]).searchParams.get('status');
  const counts={in_progress:0,queued:5,waiting:0};
  assert.ok(Object.hasOwn(counts,state));
  return{status:0,stdout:JSON.stringify({total_count:counts[state],workflow_runs:[]})};
 };
 const value=inspectS6PreDrainInputsReadonly({
  filesystem:fakeFs,run:fakeRun,env:{GITHUB_TOKEN:'PRIVATE_GITHUB_TOKEN'},now
 });
 assert.equal(value.status,'PASS');
 assert.equal(value.relatedLeaseCount,2);
 assert.equal(value.pendingWorkCount,5);
 assert.deepEqual(value.workflowCounts,{in_progress:0,queued:5,waiting:0});
 assert.equal(value.inputClearAtObservation,false);
 assert.equal(invocations.length,4);
 assert.equal(value.runnerInventoryVerified,true);
 assert.equal(value.runnerCount,6);
 assert.equal(value.runnersOnline,false);
 assert.equal(value.runnersIdle,false);
 assert.equal(value.fullDrainClearAtObservation,false);
 assert.deepEqual(value.runnerStates.map(x=>x.name),[
  'zgmini-pc-01','zgmini-pc-02','zgmini-pc-03','zgmini-pc-04','zgmini-pc-05','zgmini-pc-06'
 ]);
 assert.deepEqual(invocations.map(x=>x.args[3]),[
  'repos/ansqhd5774-Choi/zgmini-pc-control/actions/workflows/pc-job.yml/runs?status=in_progress&per_page=1',
  'repos/ansqhd5774-Choi/zgmini-pc-control/actions/workflows/pc-job.yml/runs?status=queued&per_page=1',
  'repos/ansqhd5774-Choi/zgmini-pc-control/actions/workflows/pc-job.yml/runs?status=waiting&per_page=1',
  'repos/ansqhd5774-Choi/zgmini-pc-control/actions/runners?per_page=100'
 ]);
 assert.doesNotMatch(JSON.stringify(value),/PRIVATE_GITHUB_TOKEN|runner-06|w06-work/);
 const missing=inspectS6PreDrainInputsReadonly({
  filesystem:fakeFs,run:fakeRun,env:{GITHUB_TOKEN:''},now
 });
 assert.equal(missing.status,'STATE_UNKNOWN');
 assert.equal(missing.relatedLeaseCount,2);
 assert.equal(missing.pendingWorkCount,null);
 assert.equal(missing.inputClearAtObservation,null);
 const fail=inspectS6PreDrainInputsReadonly({
  filesystem:{lstatSync(){throw Error('PRIVATE_PATH');}},run:()=>({
   status:1,stdout:'SECRET_OUTPUT'
  }),env:{GITHUB_TOKEN:'PRIVATE_GITHUB_TOKEN'},now
 });
 assert.equal(fail.status,'STATE_UNKNOWN');
 assert.equal(fail.relatedLeaseCount,null);
 assert.equal(fail.pendingWorkCount,null);
 assert.doesNotMatch(JSON.stringify(fail),/PRIVATE_PATH|SECRET_OUTPUT|PRIVATE_GITHUB_TOKEN/);
 const contract=fs.readFileSync(new URL('../tools/update.mjs',import.meta.url),'utf8');
 assert.ok(contract.includes("x!=='supervisor'&&!x.startsWith('supervisor.dead-')"));
 assert.ok(contract.includes("['in_progress','queued','waiting']"));
 const workflow=fs.readFileSync(new URL('./fixtures/retired-two-pc/workflows/pc-process-inventory-readonly.yml',
  import.meta.url),'utf8');
 assert.match(workflow,/operating-process-snapshot:\s*permissions:\s*contents: write\s*issues: write\s*actions: read/);
});

test('R6 watchdog A permits fixed operating probe only; never gives effect authority',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({
  ...raw,probe:'controller-standby-r6-runtime-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').watchdogR6Runtime,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const patch of [
  {probe:'controller-standby-r6-runtime-readonly;taskkill'},
  {probe:'controller-standby-r6-runtime-upgrade'},
  {command:'restart-watchdog'},
  {approval:'true'}]){
  const bad={...e,issue:{...e.issue,body:JSON.stringify({
   ...raw,probe:'controller-standby-r6-runtime-readonly',...patch})}};
  assert.throws(()=>authenticateProcess(bad,env,'operating'));
 }
});
const r6RuntimeFixture=()=>{
 const x=r5RuntimeFixture();
 x.sourceSha256='8d98b99b24eef14d0577a93457832e7e7ba3459f00b65dbfa6df349efd958891';
 x.install.sha256=x.sourceSha256;
 x.install.approvedTargetSourceSha='8bdeca9b55457fc9c9d35585aacd7eea14af63f0';
 x.controllerHost.controllerSourceSha='3c7d4cfefacf072fd35cb19706b352c64c5e4fd2';
 x.controllerHost.controllerFiles['controller/operations.mjs']='bac7412c51c156d31b68f725f2532011cccf38359fe18e66a4d3851aa3a2b803';
 x.controllerHost.controllerFiles['controller/us-breadth-r2-private-readonly.mjs']='e5f1d87626c0fb192831f4fc76fc9e13931af6105a38e503f90f7e656d180fb1';
 return x;
};
const r6Assess=x=>assessR6StandbyRuntimeSnapshot(x,{now:r4Now,pidAlive:()=>true});
test('R6 active status requires exact R2 eight-file pins and fresh live two-Standby owner',()=>{
 const proof=r6Assess(r6RuntimeFixture());
 assert.equal(proof.status,'PASS');
 assert.equal(proof.code,'WATCHDOG_R6_ACTIVE_HEALTHY_TWO_STANDBY_IPC_READY');
 for(const key of ['installedMatch','controllerTargetMatch','naturalRestartObserved',
  'statusFresh','watchdogOwnerVerified','firstStandbyIpcReady','secondStandbyIpcReady',
  'activeSupervisorVerified'])assert.equal(proof[key],true);
 assert.equal(proof.standbyReadyCount,2);
 assert.equal(proof.failoverTested,false);
 assert.equal(proof.promotionApproved,false);
 assert.equal(proof.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(proof),/5311|5322|5333|5344|nonce|commandLine|privatePath/i);
});
test('R6 STAGED source is not live until later Guardian process with matching owner',()=>{
 const stage=r6RuntimeFixture();
 stage.install.upgradedAt='2026-11-26T01:10:50Z';
 const proof=r6Assess(stage);
 assert.equal(proof.code,'WATCHDOG_R6_NATURAL_RESTART_PENDING');
 assert.equal(proof.installedMatch,true);
 assert.equal(proof.naturalRestartObserved,false);
 assert.equal(proof.status,'STATE_UNKNOWN');
});
test('R6 read-only refuses SHA drift, malformed Owner, stale heartbeat or partial standby',()=>{
 const cases=[
  [x=>x.sourceSha256='0'.repeat(64),'WATCHDOG_R6_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>x.install.approvedTargetSourceSha='45807c661ee7f5f11a20b5780e6fd31116b24f84','WATCHDOG_R6_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>x.controllerHost.controllerSourceSha='182bb46f2838306ba40d8b4ec32bac40ab75b69a','WATCHDOG_R6_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>delete x.controllerHost.controllerFiles['controller/us-breadth-r2-private-readonly.mjs'],'WATCHDOG_R6_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>x.controllerHost.controllerFiles['controller/operations.mjs']='0'.repeat(64),'WATCHDOG_R6_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED'],
  [x=>x.status.pid=999,'WATCHDOG_R6_PROCESS_OWNER_UNVERIFIED'],
  [x=>x.status.state='BLOCKED','WATCHDOG_R6_HEALTH_STATUS_UNVERIFIED'],
  [x=>x.status.at='2026-11-26T01:10:35Z','WATCHDOG_R6_HEALTH_STATUS_UNVERIFIED'],
  [x=>x.status.supervisorPid=x.owner.pid,'WATCHDOG_R6_ACTIVE_SUPERVISOR_UNVERIFIED'],
  [x=>x.status.standbyRole='STARTING','WATCHDOG_R6_STANDBY_IPC_UNVERIFIED'],
  [x=>x.status.secondStandbyPid=x.status.standbyPid,'WATCHDOG_R6_SECOND_STANDBY_IPC_UNVERIFIED'],
  [x=>x.status.secondStandbyRole='UNVERIFIED','WATCHDOG_R6_SECOND_STANDBY_IPC_UNVERIFIED']
 ];
 for(const [edit,code] of cases){
  const x=r6RuntimeFixture();edit(x);
  const result=r6Assess(x);
  assert.equal(result.status,'STATE_UNKNOWN',code);
  assert.equal(result.code,code);
  assert.equal(result.operationalWrites,0);
 }
 assert.equal(assessR6StandbyRuntimeSnapshot(r6RuntimeFixture(),{
  now:r4Now,pidAlive:pid=>pid!==5344}).code,'WATCHDOG_R6_SECOND_STANDBY_IPC_UNVERIFIED');
 const missing=inspectR6StandbyRuntimeReadonly({watchdogHome:'E:/ZGmini/absent',
  controllerHome:'E:/ZGmini/absent'});
 assert.equal(missing.status,'STATE_UNKNOWN');
 assert.equal(missing.code,'WATCHDOG_R6_RUNTIME_READ_UNVERIFIED');
});

test('fixed orphan per-seat A accepts only canonical operating-only probe',()=>{
 const e=event('operating'),body=JSON.parse(e.issue.body);
 const request={...e,issue:{...e.issue,body:JSON.stringify({...body,
  probe:'controller-orphan-seat-map-readonly'})}};
 assert.equal(authenticateProcess(request,env,'operating').orphanSeatMap,true);
 assert.throws(()=>authenticateProcess(request,env,'handoff'));
 for(const bad of ['controller-orphan-seat-map-readonly;Stop-Process',
   'controller-orphan-seat-map-runnable']){
  const altered={...e,issue:{...e.issue,body:JSON.stringify({...body,probe:bad})}};
  assert.throws(()=>authenticateProcess(altered,env,'operating'));
 }
 const command={...e,issue:{...e.issue,body:JSON.stringify({...body,
  probe:'controller-orphan-seat-map-readonly',pid:1234})}};
 assert.throws(()=>authenticateProcess(command,env,'operating'));
});

test('fixed orphan owner CAS A allows only exact operating scope',()=>{
 const e=event('operating'),original=JSON.parse(e.issue.body);
 const req={...e,issue:{...e.issue,body:JSON.stringify({...original,
  probe:'controller-orphan-owner-cas-readonly'})}};
 assert.equal(authenticateProcess(req,env,'operating').orphanOwnerCas,true);
 assert.throws(()=>authenticateProcess(req,env,'handoff'));
 for(const bogus of ['controller-orphan-owner-cas-readonly;cmd',
  'controller-orphan-owner-cas-write']){
  const bad={...e,issue:{...e.issue,body:JSON.stringify({...original,probe:bogus})}};
  assert.throws(()=>authenticateProcess(bad,env,'operating'));
 }
 for(const extra of [{nonce:'private'},{path:'E:/data'},{pid:1234}]){
  const bad={...e,issue:{...e.issue,body:JSON.stringify({...original,
   ...extra,probe:'controller-orphan-owner-cas-readonly'})}};
  assert.throws(()=>authenticateProcess(bad,env,'operating'));
 }
});


test('orphan self-nonce A probe uses existing exact operating-only envelope',()=>{
 const old=event('operating');
 const raw=JSON.parse(old.issue.body);
 const make=(value,role='operating')=>({...event(role),issue:{
  ...event(role).issue,body:JSON.stringify({...raw,role,probe:value})}
 });
 const valid=make('controller-orphan-runner-self-nonce-readonly');
 const scope=authenticateProcess(valid,env,'operating');
 assert.equal(scope.orphanSelfNonce,true);
 assert.equal(scope.orphanOwnerCas,undefined);
 assert.equal(scope.orphanSeatMap,undefined);
 for(const altered of [
  make('controller-orphan-runner-self-nonce-readonly;cmd.exe'),
  make('controller-orphan-runner-self-nonce-readonly-test'),
  make('controller-orphan-runner-self-nonce-readonly','handoff'),
  {...valid,issue:{...valid.issue,body:JSON.stringify({
   ...JSON.parse(valid.issue.body),filename:'E:/other/owner.json'})}},
  {...valid,issue:{...valid.issue,body:JSON.stringify({
   ...JSON.parse(valid.issue.body),envOverride:'secret'})}}
 ]){
  assert.throws(()=>authenticateProcess(altered,env,
   JSON.parse(altered.issue.body).role));
 }
});

test('orphan self-nonce A TXT projection never serializes nonce/Owner PID/path/sha',()=>{
 const out=toText({
  schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
  role:'operating',runnerName:'zgmini-pc-02',
  runId:'45912345000',attempt:1,host:'PC',
  status:'PASS',code:'RUNNER_SELF_NONCE_EQUALS_ORIGINAL_OWNER_ONLY',
  observedAtUtc:'2026-11-27T01:08:00Z',
  orphanSelfNonce:{
   status:'OBSERVED',code:'RUNNER_SELF_NONCE_EQUALS_ORIGINAL_OWNER_ONLY',
   nonceInheritanceVerified:false,sixRunnerLineageVerified:false,
   adoptionAuthorized:false,effectAuthorized:false,
   nonce:'CRITICAL_PRIVATE_NONCE_SHOULD_NOT_PRINT',
   ownerPid:999999,
   privateRoot:'E:/ZGmini/automation/pc-control',
   hash:'a'.repeat(64)
  }
 });
 assert.match(out,/orphanSelfNonce=RUNNER_SELF_NONCE_EQUALS_ORIGINAL_OWNER_ONLY/);
 assert.match(out,/orphanSelfNonceObserved=true/);
 assert.match(out,/orphanSelfNonceInheritanceVerified=false/);
 assert.match(out,/orphanSelfNonceEffectAuthorized=false/);
 assert.doesNotMatch(out,/CRITICAL_PRIVATE_NONCE_SHOULD_NOT_PRINT|999999|E:\/ZGmini|a{64}/);
});


test('six-birth A observation remains one fixed owner-only operating probe',()=>{
 const e=event('operating'),request=JSON.parse(e.issue.body);
 const body={...request,probe:'controller-orphan-six-wmi-birth-readonly'};
 const make=(role,changes={})=>{const x=event(role);return {
  ...x,issue:{...x.issue,body:JSON.stringify({...body,role,...changes})}
 };};
 const good=make('operating');
 const v=authenticateProcess(good,env,'operating');
 assert.equal(v.orphanSixBirth,true);
 assert.equal(v.orphanSelfNonce,undefined);
 assert.equal(v.orphanOwnerCas,undefined);
 for(const x of [
  make('handoff'),make('operating',{ownerPid:111}),
  make('operating',{nonce:'SECRET'}),make('operating',{path:'E:/Other'}),
  make('operating',{originalSeatPins:[1,2,3,4,5,6]}),
  make('operating',{probe:'controller-orphan-six-wmi-birth-readonly;pwsh'}),
  make('operating',{probe:'controller-orphan-six-wmi-birth-test'})
 ])assert.throws(()=>authenticateProcess(x,env,JSON.parse(x.issue.body).role));
});

test('six-birth TXT result returns only age/stability counts, never original WMI identity',()=>{
 const x=toText({
  schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',role:'operating',
  requestId:'3ec94da3-1429-44a4-abcc-c72b4769f9dc',
  runId:'45900000000',attempt:1,host:'PC',runnerName:'zgmini-pc-05',
  status:'PASS',code:'ORPHAN_SIX_WMI_BIRTH_PREHEARTBEAT_TWO_OBSERVATIONS',
  orphanSixBirth:{
   status:'PASS',code:'ORPHAN_SIX_WMI_BIRTH_PREHEARTBEAT_TWO_OBSERVATIONS',
   allSixOlderThanOriginalHeartbeat:true,twoSnapshotSeatIdentityStable:true,
   privateOriginalLaunchProven:false,nonceInheritanceVerified:false,
   effectAuthorized:false,secretPid:88338,
   secretPath:'E:/SUPER_SECRET',secretNonce:'ORIGINAL_PRIVATE_NONCE'
  }
 });
 assert.match(x,/orphanSixBirthSixOlder=true/);
 assert.match(x,/orphanSixBirthDoubleWmiStable=true/);
 assert.match(x,/orphanSixBirthOriginalLaunchProven=false/);
 assert.match(x,/orphanSixBirthEffectAuthorized=false/);
 assert.doesNotMatch(x,/88338|SUPER_SECRET|ORIGINAL_PRIVATE_NONCE/);
});



test('#4834 fixed first-fail probe reads one exact local report and exports only allowlisted fields',()=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'p4834-readonly-')));
 try{
  fs.mkdirSync(path.join(root,'reports'),{recursive:true});
  const pointer={
   issueNumber:4834,
   report:{schema:'ZGMINI_PC_RESULT_V1',jobId:'run-46367002244-1-seat-1',
    requestId:null,operation:null,seat:1,status:'BLOCKED',
    code:'CONTROL_ISSUE_SCOPE_UNTRUSTED',
    lastPass:'EVENT_RECEIVED',firstFail:'EVENT_OR_REQUEST_VALIDATION',
    operationalWrites:0,providerCalls:0,d1Writes:0,
    secret:'NEVER_EXPORT',absolutePath:'E:/PRIVATE'}
  };
  fs.writeFileSync(path.join(root,'reports','46367002244-1-1.json'),
   JSON.stringify(pointer));
  const result=inspect4834FirstFailReadonly({filesystem:fs,controllerRoot:root});
  assert.equal(result.status,'READ_ONLY_OBSERVED');
  assert.equal(result.requestId,'pc-p4-core-status-20261130');
  assert.equal(result.issueNumber,4834);
  assert.equal(result.runId,46367002244);
  assert.equal(result.jobId,'run-46367002244-1-seat-1');
  assert.equal(result.controllerCode,'CONTROL_ISSUE_SCOPE_UNTRUSTED');
  assert.equal(result.firstFail,'EVENT_OR_REQUEST_VALIDATION');
  assert.equal(result.lastPass,'EVENT_RECEIVED');
  assert.equal(result.operationalWrites,0);
  assert.equal(result.executionRepeated,false);
  assert.equal('secret' in result,false);
  assert.equal('absolutePath' in result,false);
  assert.ok(Buffer.byteLength(JSON.stringify(result))<4096);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('#4834 fixed first-fail probe fails closed on wrong issue/job/status/firstFail',()=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'p4834-readonly-invalid-')));
 try{
  fs.mkdirSync(path.join(root,'reports'),{recursive:true});
  const file=path.join(root,'reports','46367002244-1-1.json');
  const base={issueNumber:4834,report:{schema:'ZGMINI_PC_RESULT_V1',
   jobId:'run-46367002244-1-seat-1',requestId:null,operation:null,
   status:'BLOCKED',code:'CONTROL_ISSUE_SCOPE_UNTRUSTED',
   firstFail:'EVENT_OR_REQUEST_VALIDATION',operationalWrites:0}};
  for(const bad of [
   {...base,issueNumber:4835},
   {...base,report:{...base.report,jobId:'run-1-1-seat-1'}},
   {...base,report:{...base.report,status:'PASS'}},
   {...base,report:{...base.report,firstFail:'SECRET_FIELD'}},
   {...base,report:{...base.report,code:'not-safe'}}
  ]){
   fs.writeFileSync(file,JSON.stringify(bad));
   const result=inspect4834FirstFailReadonly({filesystem:fs,controllerRoot:root});
   assert.equal(result.status,'STATE_UNKNOWN');
   assert.equal(result.controllerCode,null);
   assert.equal(result.firstFail,null);
   assert.ok(result.shapeChecks);
  }
  const mismatch={...base,report:{...base.report,status:'FAIL'}};
  fs.writeFileSync(file,JSON.stringify(mismatch));
  const statusMismatch=inspect4834FirstFailReadonly({filesystem:fs,controllerRoot:root});
  assert.equal(statusMismatch.shapeChecks.reportStatusBlocked,false);
  assert.equal(statusMismatch.shapeChecks.pointerIssueMatch,true);
  assert.equal(statusMismatch.shapeChecks.reportJobMatch,true);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('#4834 probe is fixed operating-only scope and rejects caller-selected paths or run IDs',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const good={...e,issue:{...e.issue,body:JSON.stringify({...raw,
  probe:'p4-core-status-first-fail-readonly'})}};
 const admitted=authenticateProcess(good,env,'operating');
 assert.equal(admitted.p04834FirstFail,true);
 assert.throws(()=>authenticateProcess(good,env,'handoff'));
 for(const extra of [
  {path:'E:/other.json'},
  {runId:46367002245},
  {issueNumber:4835},
  {probe:'p4-core-status-first-fail-readonly;cmd'}
 ]){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...raw,probe:'p4-core-status-first-fail-readonly',...extra})}},env,'operating'));
 }
});

test('shared recovery snapshot reads common evidence twice and skips inactive lease',async()=>{
 const {collectSharedRecoverySnapshot}=await import('../tools/pc-process-inventory-readonly.mjs');
 let reads=0,locks=0;
 const inactive=collectSharedRecoverySnapshot({lock:()=>{locks++;return {held:false};},read:()=>{reads++;throw Error('unexpected');}});
 assert.equal(reads,0);assert.equal(locks,1);
 assert.equal(inactive.c996LeaseCorrelation.status,'STATE_UNKNOWN');
 const bytes=Buffer.from('{}');
 const result=collectSharedRecoverySnapshot({
  lock:()=>{locks++;return {held:true,recoveryRequired:true,ownerPid:1};},
  stat:()=>({isFile:()=>true,isSymbolicLink:()=>false,size:bytes.length}),
  read:()=>{reads++;return Buffer.from(bytes);}
 });
 assert.equal(reads,10);assert.equal(locks,3);
 for(const row of Object.values(result))assert.equal(row.status,'STATE_UNKNOWN');
});
test('shared recovery snapshot rejects changed common bytes',async()=>{
 const {collectSharedRecoverySnapshot}=await import('../tools/pc-process-inventory-readonly.mjs');
 let n=0;
 const result=collectSharedRecoverySnapshot({
  lock:()=>({held:true,recoveryRequired:true,ownerPid:1}),
  stat:()=>({isFile:()=>true,isSymbolicLink:()=>false,size:1}),
  read:()=>Buffer.from(String(Math.floor(n++/5)))
 });
 for(const row of Object.values(result))assert.equal(row.unchangedAcrossReads,false);
});

test('shared recovery preserves legacy inactive and missing-file responses',async()=>{
 const m=await import('../tools/pc-process-inventory-readonly.mjs');
 for(const active of [false,true]){
  const deps={lock:()=>({held:active,recoveryRequired:active,ownerPid:1}),stat:()=>{throw Object.assign(Error('missing'),{code:'ENOENT'});}};
  const actual=m.collectSharedRecoverySnapshot(deps);
  assert.deepEqual(actual.c996LeaseCorrelation,m.inspect996LeaseCorrelation(deps));
  assert.deepEqual(actual.c1501LeaseCorrelation,m.inspect1501LeaseCorrelation(deps));
  assert.deepEqual(actual.c1841RecoveryCheckpoint,m.inspect1841LeaseCorrelation(deps));
 }
});

test('full maintenance remote status is explicit and operating-only',()=>{
 const e=event();const raw=JSON.parse(e.issue.body);raw.probe='maintenance-full-status-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').maintenanceFullStatus,true);
 assert.equal(authenticateProcess(event(),env,'operating').maintenanceFullStatus,undefined);
});

test('W03 financial evidence requires an explicit operating inventory probe',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='w03-paid-private-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').w03PaidPrivateReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').w03PaidPrivateReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'),/REQUEST_SCOPE_INVALID/);
});

test('HTTP32 checkpoint evidence is explicit and operating-only',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='http32-two-host-checkpoints-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').http32CheckpointsReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').http32CheckpointsReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'),/REQUEST_SCOPE_INVALID/);
});

test('MarketParquet task inspection is explicit and operating-only',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='marketparquet-task-source-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').marketTaskReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').marketTaskReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'),/REQUEST_SCOPE_INVALID/);
});

 test('HTTP provider status is explicit and operating-only',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='http-provider-status-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').httpProviderStatusReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').httpProviderStatusReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'),/REQUEST_SCOPE_INVALID/);
 });

test('historical backlog probe is explicit and operating-only',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='c1501-backlog-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').c1501BacklogReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').c1501BacklogReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'),/REQUEST_SCOPE_INVALID/);
});

test('Controller B receiver readback is explicit and operating-only',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='ci-controller-b-receiver-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').ciControllerBReceiverReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').ciControllerBReceiverReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'),/REQUEST_SCOPE_INVALID/);
});

test('historical recovery snapshot is explicit and operating-only',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='historical-recovery-snapshot-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').historicalRecoverySnapshotReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').historicalRecoverySnapshotReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'));
});


test('receiver projection preserves verified public source-only without claiming B readiness',()=>{
 const raw={maintenanceSourceSha:'a'.repeat(40),maintenanceFilesVerified:true,installLock:{held:false,recoveryRequired:false},receiverStatus:'PUBLIC_SOURCE_ONLY',maintenanceState:'SOURCE_ONLY_VERIFIED',automationState:'PARTIAL_OR_UNVERIFIED'};
 const observed=projectMaintenanceReceiverReadonly(raw);
 assert.equal(observed.status,'READ_ONLY_OBSERVED');
 assert.equal(observed.receiverStatus,'PUBLIC_SOURCE_ONLY');
 assert.equal(observed.maintenanceState,'SOURCE_ONLY_VERIFIED');
 assert.equal(observed.receiverFresh,true);
 assert.equal(observed.automationState,'PARTIAL_OR_UNVERIFIED');
 const stale=projectMaintenanceReceiverReadonly({...raw,maintenanceState:'UNVERIFIED'});
 assert.equal(stale.receiverFresh,false);
 assert.equal(stale.maintenanceState,'UNVERIFIED');
});

test('WP06 #5259 recovery observation admits only its exact operating probe and identity',async()=>{
 const {project5259MaintenanceStatus,assess5259OriginalLeaseLineage}=await import('../tools/pc-process-inventory-readonly.mjs');
 const e=event(),raw=JSON.parse(e.issue.body),probe='wp06-5259-maintenance-status-readonly';
 const request={...e,issue:{...e.issue,body:JSON.stringify({...raw,probe})}};
 assert.equal(authenticateProcess(request,env,'operating').wp065259MaintenanceStatus,true);
 assert.throws(()=>authenticateProcess(request,env,'handoff'));
 for(const altered of [{...raw,probe:probe+'-other'},{...raw,probe,path:'E:/private'},{...raw,probe,requestId:'not-a-uuid'}])
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,body:JSON.stringify(altered)}},env,'operating'));
 const requestId='pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f',target='86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d';
 const input={actualControllerSha:target,historicalRequest:{requestId,postIssueNumber:5262},recoveryEvidence:{requestId,postIssueNumber:5262},secret:'DO_NOT_PUBLISH'};
 const projected=project5259MaintenanceStatus(input);
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.operationalWrites,0);
 assert.equal(projected.recoveryEligible,false);
 assert.ok(!JSON.stringify(projected).includes('DO_NOT_PUBLISH'));
 assert.equal(project5259MaintenanceStatus({...input,actualControllerSha:'f'.repeat(40)}).status,'STATE_UNKNOWN');
 assert.equal(project5259MaintenanceStatus({...input,historicalRequest:{requestId,postIssueNumber:4942}}).status,'STATE_UNKNOWN');
 const owner={pid:123,nonce:'a'.repeat(36),at:'2026-12-01T18:48:00Z'};
 const marker={requestOwnerPid:123,nonce:owner.nonce,at:'2026-12-01T19:00:01Z'};
 const ledger={requestId,issueNumber:5259,postIssueNumber:5262,targetSha:target,status:'RECOVERY_REQUIRED',firstFail:'POSTCHECK_PENDING',updatedAt:'2026-12-01T19:00:00Z'};
 assert.equal(assess5259OriginalLeaseLineage(ledger,owner,marker).correlated,true);
 assert.equal(assess5259OriginalLeaseLineage({...ledger,issueNumber:4938},owner,marker).correlated,false);
 assert.equal(assess5259OriginalLeaseLineage(ledger,owner,{...marker,nonce:'b'.repeat(36)}).correlated,false);
});

test('WP06 #5259 backup verifies fixed snapshot bytes and fails closed on drift',async()=>{
 const {inspect5259SnapshotIntegrityReadonly}=await import('../tools/pc-process-inventory-readonly.mjs');
 const before='d3cdc35afaf0d741b51ff29e7890b2a2372372a6';
 const files=Object.fromEntries(['a','b','c','d','e'].map(n=>['controller/'+n+'.mjs',Buffer.from('fixture '+n)]));
 const manifest=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]));
 const host=Buffer.from(JSON.stringify({controllerSourceSha:before,controllerFiles:manifest}));
 const ledger=Buffer.from(JSON.stringify({installedShaBefore:before}));
 function reader({badFile=false,badPrevious=false,badLedger=false,badPath=false,missing=false}={}){
  const snapshot=badPath?Buffer.from(JSON.stringify({controllerSourceSha:before,controllerFiles:{...manifest,'../escape.mjs':'a'.repeat(64)}})):host;
  return (filename,options)=>{
   const normalized=filename.replaceAll('\\','/');
   assert.ok(normalized.includes('pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f'));
   assert.ok(options.verifiedRoot==='E:/ZGmini/automation/pc-control'||options.verifiedRoot==='E:/ZGmini/automation/pc-maintenance');
   if(normalized.endsWith('/snapshot/host.json'))return {ok:true,bytes:snapshot};
   if(normalized.endsWith('/previous-host.json'))return {ok:true,bytes:badPrevious?Buffer.from('drift'):snapshot};
   if(normalized.includes('/ledger/'))return {ok:true,bytes:badLedger?Buffer.from(JSON.stringify({installedShaBefore:'f'.repeat(40)})):ledger};
   const rel=normalized.split('/snapshot/')[1];
   assert.ok(Object.hasOwn(files,rel));
   if(missing&&rel==='controller/a.mjs')return {ok:false};
   return {ok:true,bytes:badFile&&rel==='controller/a.mjs'?Buffer.from('drift'):files[rel]};
  };
 }
 const good=inspect5259SnapshotIntegrityReadonly(reader());
 assert.equal(good.status,'READ_ONLY_OBSERVED');
 assert.equal(good.snapshotFilesVerified,true);
 assert.equal(good.snapshotFileCount,5);
 assert.equal(good.previousHostMatchesSnapshot,true);
 assert.equal(inspect5259SnapshotIntegrityReadonly(reader({badFile:true})).code,'WP06_5259_SNAPSHOT_FILE_HASH_MISMATCH');
 assert.equal(inspect5259SnapshotIntegrityReadonly(reader({missing:true})).status,'STATE_UNKNOWN');
 assert.equal(inspect5259SnapshotIntegrityReadonly(reader({badLedger:true})).code,'WP06_5259_SNAPSHOT_IDENTITY_DRIFT');
 assert.equal(inspect5259SnapshotIntegrityReadonly(reader({badPath:true})).code,'WP06_5259_SNAPSHOT_MANIFEST_INVALID');
 assert.equal(inspect5259SnapshotIntegrityReadonly(reader({badPrevious:true})).previousHostMatchesSnapshot,false);
});

// #5181: successful observation is not a claim that every provider is healthy.
import {classifyHttpProviderReadback} from '../tools/pc-process-inventory-readonly.mjs';
test('HTTP readback accepts complete roster PASS, preserves provider errors and rejects incomplete evidence',()=>{
 const roster={status:'PASS',http:{normal:28,failed:1,unknown:3,total:32}};
 const endpoints={status:'OBSERVED',endpointCoverageVerified:false};
 const result=classifyHttpProviderReadback(roster,endpoints);
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'HTTP_PROVIDER_STATUS_OBSERVED');
 assert.deepEqual(result.observedHttpHostRoster,roster);
 assert.deepEqual(result.targetEndpointStatus,endpoints);
 for(const [hostState,endpointState] of [['STATE_UNKNOWN','OBSERVED'],['OBSERVED','OBSERVED'],['PASS','STATE_UNKNOWN']]){
  const incomplete=classifyHttpProviderReadback({...roster,status:hostState},{...endpoints,status:endpointState});
  assert.equal(incomplete.status,'PARTIAL');
  assert.equal(incomplete.code,'HTTP_PROVIDER_STATUS_PARTIAL');
 }
});

// #5186: original receipt proof is fixed and returns only non-sensitive status.
import {project5186IndependentReceipt} from '../tools/pc-process-inventory-readonly.mjs';
test('5186 receipt proof admits only the fixed operating probe',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,probe:'independent-5186-receipt-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').independent5186ReceiptReadonly,true);
 const handoff=event('handoff');
 handoff.issue.body=JSON.stringify({...JSON.parse(handoff.issue.body),probe:'independent-5186-receipt-readonly'});
 assert.throws(()=>authenticateProcess(handoff,env,'handoff'));
 assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,body:JSON.stringify({...JSON.parse(scoped.issue.body),receiptPath:'arbitrary'})}},env,'operating'));
});
test('5186 receipt proof binds original bytes and terminal PASS without raw disclosure',()=>{
 const original='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-a2e51f90-6c34-4a82-9b17-3d05f82c614e","chatId":"provider-health-audit-20261202","operation":"source-inventory-runtime-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
 const receipt={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:5186,grade:'A',
  bodyDigest:createHash('sha256').update(original).digest('hex'),status:'PASS',
  code:'SOURCE_INVENTORY_STORED_READONLY',executionRoute:'INDEPENDENT_WATCHDOG',resumeAllowed:false,
  reportPublished:true,at:'2026-12-01T16:04:35Z',secret:'MUST_NOT_APPEAR'};
 const result=project5186IndependentReceipt(receipt);
 assert.equal(result.status,'PASS');
 assert.equal(result.requestIdentityVerified,true);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(result),/MUST_NOT_APPEAR|bodyDigest|SOURCE_INVENTORY_STORED_READONLY/);
 for(const change of [{issueNumber:5187},{bodyDigest:'0'.repeat(64)},{grade:'B'},{status:'RUNNING'},
  {status:'UNKNOWN'},{code:'OTHER'},{reportPublished:false},{resumeAllowed:true},{executionRoute:'OTHER'}]){
  assert.equal(project5186IndependentReceipt({...receipt,...change}).status,'STATE_UNKNOWN');
 }
});

// #5187 reuses the ACL-pinned reader, with a separate immutable request binding.
import {project5187IndependentReceipt} from '../tools/pc-process-inventory-readonly.mjs';
test('5187 fixed probe admits operating only and rejects arbitrary issue or path',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,probe:'independent-5187-receipt-readonly'})}};
 const admitted=authenticateProcess(scoped,env,'operating');
 assert.equal(admitted.independent5187ReceiptReadonly,true);
 assert.equal(admitted.independent5186ReceiptReadonly,undefined);
 const handoff=event('handoff');
 handoff.issue.body=JSON.stringify({...JSON.parse(handoff.issue.body),probe:'independent-5187-receipt-readonly'});
 assert.throws(()=>authenticateProcess(handoff,env,'handoff'));
 for(const extra of [{receiptPath:'arbitrary'},{originalIssueNumber:5186}]){
  assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,body:JSON.stringify({...JSON.parse(scoped.issue.body),...extra})}},env,'operating'));
 }
});
test('5187 terminal proof is case-bound and preserves 5186 separation',()=>{
 const original='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-b3f62a01-7d45-4b93-8c28-4e16a93d725f","chatId":"provider-health-audit-20261202","operation":"release-calendar-runtime-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
 const receipt={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:5187,grade:'A',
 bodyDigest:createHash('sha256').update(original).digest('hex'),status:'PASS',code:'RELEASE_CALENDAR_SOURCE_INVENTORY_READONLY',
 executionRoute:'INDEPENDENT_WATCHDOG',resumeAllowed:false,reportPublished:true,at:'2026-12-01T16:05:07Z',secret:'DO_NOT_RETURN'};
 const result=project5187IndependentReceipt(receipt);
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'INDEPENDENT_5187_RECEIPT_VERIFIED');
 assert.equal(result.originalIssueNumber,5187);
 assert.equal(result.requestIdentityVerified,true);
 assert.equal(result.terminalPassVerified,true);
 assert.equal(result.publicationVerified,true);
 assert.equal(result.executionAuthorized,false);
 assert.doesNotMatch(JSON.stringify(result),/DO_NOT_RETURN|bodyDigest|RELEASE_CALENDAR_SOURCE_INVENTORY_READONLY/);
 assert.equal(project5186IndependentReceipt(receipt).status,'STATE_UNKNOWN');
 for(const change of [{issueNumber:5186},{bodyDigest:'0'.repeat(64)},{grade:'B'},{status:'RUNNING'},{status:'UNKNOWN'},
 {code:'SOURCE_INVENTORY_STORED_READONLY'},{reportPublished:false},{resumeAllowed:true},{executionRoute:'OTHER'}]){
  assert.equal(project5187IndependentReceipt({...receipt,...change}).status,'STATE_UNKNOWN');
 }
});

import {project5188IndependentReceipt} from '../tools/pc-process-inventory-readonly.mjs';
test('5188 fixed policy receipt probe is operating-only and rejects arbitrary selection',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,probe:'independent-5188-receipt-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').independent5188ReceiptReadonly,true);
 const handoff=event('handoff');
 handoff.issue.body=JSON.stringify({...JSON.parse(handoff.issue.body),probe:'independent-5188-receipt-readonly'});
 assert.throws(()=>authenticateProcess(handoff,env,'handoff'));
 for(const extra of [{receiptPath:'arbitrary'},{originalIssueNumber:5187}]){
  assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,body:JSON.stringify({...JSON.parse(scoped.issue.body),...extra})}},env,'operating'));
 }
});
test('5188 verifies exact policy denial, not original operation success',()=>{
 const original='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-c4073b12-8e56-4ca4-9d39-5f27b04e836a","chatId":"provider-health-audit-20261202","operation":"alpaca-quota-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
 const receipt={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:5188,grade:'A',
 bodyDigest:createHash('sha256').update(original).digest('hex'),status:'BLOCKED',code:'PROVIDER_REMOVED_ALPACA_REQUEST_DENIED',
 executionRoute:'INDEPENDENT_WATCHDOG',resumeAllowed:false,reportPublished:true,at:'2026-12-01T16:05:15Z',secret:'DO_NOT_RETURN'};
 const result=project5188IndependentReceipt(receipt);
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'INDEPENDENT_5188_POLICY_DENIAL_VERIFIED');
 assert.equal(result.originalStatus,'BLOCKED');
 assert.equal(result.policyDenialVerified,true);
 assert.equal(result.terminalPassVerified,undefined);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(result),/DO_NOT_RETURN|bodyDigest|PROVIDER_REMOVED_ALPACA_REQUEST_DENIED/);
 assert.equal(project5187IndependentReceipt(receipt).status,'STATE_UNKNOWN');
 for(const change of [{issueNumber:5187},{bodyDigest:'0'.repeat(64)},{grade:'B'},{status:'PASS'},{status:'UNKNOWN'},
 {code:'CONTROLLER_TRANSITION_ACTIVE'},{reportPublished:false},{resumeAllowed:true},{executionRoute:'OTHER'}]){
  assert.equal(project5188IndependentReceipt({...receipt,...change}).status,'STATE_UNKNOWN');
 }
});

test('5188 historical local block requires original ledger correlation and never claims policy denial',()=>{
 const original='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-c4073b12-8e56-4ca4-9d39-5f27b04e836a","chatId":"provider-health-audit-20261202","operation":"alpaca-quota-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
 const request=JSON.parse(original),payloadSha=createHash('sha256').update(original).digest('hex');
 const receipt={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:5188,grade:'A',bodyDigest:payloadSha,
 status:'BLOCKED',code:'ALPACA_LEDGER_ABSENT',executionRoute:'INDEPENDENT_WATCHDOG',resumeAllowed:false,
 reportPublished:true,at:'2026-12-01T16:05:15Z'};
 const report={schema:'ZGMINI_PC_RESULT_V1',requestId:request.requestId,chatId:request.chatId,operation:request.operation,
 sourceRepository:request.sourceRepository,requestedSourceSha:request.sourceSha,sourceBranch:request.sourceBranch,
 controlRepository:'ansqhd5774-Choi/zgmini-pc-control',controlSourceSha:'a'.repeat(40),
 jobId:'run-905188-1-seat-3',status:'BLOCKED',code:receipt.code,operationalWrites:0,providerCalls:0,d1Writes:0,
 startedAt:'2026-12-01T16:04:08Z',finishedAt:'2026-12-01T16:05:14Z',secret:'DO_NOT_RETURN'};
 const ledger={payloadSha,report};
 assert.equal(project5188IndependentReceipt(receipt).status,'STATE_UNKNOWN');
 const result=project5188IndependentReceipt(receipt,ledger);
 assert.equal(result.status,'PASS');assert.equal(result.code,'INDEPENDENT_5188_HISTORICAL_BLOCK_VERIFIED');
 assert.equal(result.historicalClass,'LOCAL_LEDGER_ABSENT');assert.equal(result.historicalLedgerVerified,true);
 assert.equal(result.originalStatus,'BLOCKED');assert.equal(result.policyDenialVerified,false);
 assert.doesNotMatch(JSON.stringify(result),/DO_NOT_RETURN|ALPACA_LEDGER_ABSENT|payloadSha/);
 for(const change of [{requestId:'other'},{jobId:'run-905187-1-seat-3'},{code:'ALPACA_CLOCK_DRIFT'},
 {providerCalls:1},{controlSourceSha:null},{finishedAt:'2026-12-01T16:06:00Z'}]){
  assert.equal(project5188IndependentReceipt(receipt,{payloadSha,report:{...report,...change}}).status,'STATE_UNKNOWN');
 }
 assert.equal(project5188IndependentReceipt(receipt,{...ledger,payloadSha:'0'.repeat(64)}).status,'STATE_UNKNOWN');
 assert.equal(project5188IndependentReceipt({...receipt,at:'2026-12-01T16:46:00Z'},ledger).status,'STATE_UNKNOWN');
 assert.equal(project5188IndependentReceipt({...receipt,code:'UNRELATED_SECRET'},ledger).historicalClass,undefined);
});

import {project5189IndependentReceipt} from '../tools/pc-process-inventory-readonly.mjs';
test('5189 fixed receipt probe is operating only and rejects arbitrary selection',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,probe:'independent-5189-receipt-readonly'})}};
 assert.equal(authenticateProcess(scoped,env,'operating').independent5189ReceiptReadonly,true);
 const handoff=event('handoff');
 handoff.issue.body=JSON.stringify({...JSON.parse(handoff.issue.body),probe:'independent-5189-receipt-readonly'});
 assert.throws(()=>authenticateProcess(handoff,env,'handoff'));
 for(const extra of [{receiptPath:'arbitrary'},{originalIssueNumber:5188}]){
  assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,body:JSON.stringify({...JSON.parse(scoped.issue.body),...extra})}},env,'operating'));
 }
});
test('5189 exact original R6 receipt verifies terminal status only, not data completeness',()=>{
 const original='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-d5184c23-9f67-4db5-8e40-6a38c15f947b","chatId":"provider-health-audit-20261202","operation":"employment-r6-collection-evidence-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
 const receipt={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:5189,grade:'A',
 bodyDigest:createHash('sha256').update(original).digest('hex'),status:'PASS',code:'R6_DOL_BED_STORED_EVIDENCE_READONLY',
 executionRoute:'INDEPENDENT_WATCHDOG',resumeAllowed:false,reportPublished:true,at:'2026-12-01T16:05:44Z',secret:'DO_NOT_RETURN'};
 const result=project5189IndependentReceipt(receipt);
 assert.equal(result.status,'PASS');assert.equal(result.code,'INDEPENDENT_5189_RECEIPT_VERIFIED');
 assert.equal(result.originalIssueNumber,5189);assert.equal(result.requestIdentityVerified,true);
 assert.equal(result.terminalPassVerified,true);assert.equal(result.publicationVerified,true);
 assert.equal(result.executionAuthorized,false);assert.equal(result.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(result),/DO_NOT_RETURN|bodyDigest|R6_DOL_BED_STORED_EVIDENCE_READONLY/);
 assert.equal(project5187IndependentReceipt(receipt).status,'STATE_UNKNOWN');
 for(const change of [{issueNumber:5187},{bodyDigest:'0'.repeat(64)},{grade:'B'},{status:'BLOCKED'},{status:'UNKNOWN'},
 {code:'R6_EVIDENCE_QUERY_FAILED'},{reportPublished:false},{resumeAllowed:true},{executionRoute:'OTHER'}]){
  assert.equal(project5189IndependentReceipt({...receipt,...change}).status,'STATE_UNKNOWN');
 }
});

test('direct W06 current point uses exact owner operating probe and JSON/TXT only',()=>{
 const e=event(),raw=JSON.parse(e.issue.body),probe='w06-current-point-readonly';
 const request=(extra={})=>({...e,issue:{...e.issue,body:JSON.stringify({...raw,probe,...extra})}});
 const ctx=authenticateProcess(request(),env,'operating');
 assert.equal(ctx.w06CurrentPointReadonly,true);
 assert.equal(ctx.w06FixedReceiptReadonly,undefined);
 assert.throws(()=>authenticateProcess(request(),env,'handoff'));
 for(const extra of [{path:'arbitrary'},{probe:probe+';cmd'},{sql:'SELECT *'}])
  assert.throws(()=>authenticateProcess(request(extra),env,'operating'));
 const value={status:'STATE_UNKNOWN',code:'CNN_CURRENT_POINT_NOT_MATCHED',publicPoint:null};
 const result={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',w06CurrentPoint:value};
 assert.deepEqual(JSON.parse(serializeProcessResult(result)).w06CurrentPoint,value);
 assert.ok(toText(result).includes('w06CurrentPoint='+JSON.stringify(value)));
});

test('W06 exact public reference is optional and exclusively scoped to the operating current-point probe',()=>{
 const e=event(),raw=JSON.parse(e.issue.body),referencePoint={observedAt:'2026-12-02T17:56:30.000Z',score:32.7142857142857};
 const request=(extra={})=>({...e,issue:{...e.issue,body:JSON.stringify({...raw,probe:'w06-current-point-readonly',referencePoint,...extra})}});
 const ctx=authenticateProcess(request(),env,'operating');
 assert.deepEqual(ctx.w06ReferencePoint,referencePoint);
 assert.throws(()=>authenticateProcess(request(),env,'handoff'));
 for(const extra of [{probe:'w06-fixed-receipt-readonly'},{path:'x'},{referencePoint:{...referencePoint,sql:'x'}},{referencePoint:{...referencePoint,score:'32.7'}}])
  assert.throws(()=>authenticateProcess(request(extra),env,'operating'));
});

test('W01 public V2 probe is restricted to the existing exact operating Issue contract',()=>{
 const e=event(),raw=JSON.parse(e.issue.body),probe='w01-public-v2-readonly';
 const request=(extra={})=>({...e,issue:{...e.issue,body:JSON.stringify({...raw,probe,...extra})}});
 const ctx=authenticateProcess(request(),env,'operating');
 assert.equal(ctx.w01PublicV2Readonly,true);
 assert.equal(ctx.w06CurrentPointReadonly,undefined);
 assert.throws(()=>authenticateProcess(request(),env,'handoff'));
 for(const extra of [{path:'arbitrary'},{probe:probe+';cmd'},{sql:'SELECT *'},{referencePoint:{score:1}}])
  assert.throws(()=>authenticateProcess(request(extra),env,'operating'));
 const value={status:'STATE_UNKNOWN',code:'W01_PUBLIC_V2_NOT_OBSERVED',publicPoint:null};
 const result={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',w01PublicV2:value};
 assert.deepEqual(JSON.parse(serializeProcessResult(result)).w01PublicV2,value);
 assert.ok(toText(result).includes('w01PublicV2='+JSON.stringify(value)));
 assert.equal(toText({schema:result.schema}).includes('w01PublicV2='),false);
});

test('company source inventory is explicit operating-only and accepts no caller path',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='company-universe-sources-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').companyUniverseSourcesReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').companyUniverseSourcesReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'),/REQUEST_SCOPE_INVALID/);
 e.issue.body=JSON.stringify({...raw,path:'E:/unapproved'});
 assert.throws(()=>authenticateProcess(e,env,'operating'),/REQUEST_SCOPE_INVALID/);
});

test('SEC archive field audit is explicit operating-only',()=>{
 const e=event('operating');const raw=JSON.parse(e.issue.body);raw.probe='company-sec-archive-coverage-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').companySecArchiveCoverageReadonly,true);
 assert.equal(authenticateProcess(event('operating'),env,'operating').companySecArchiveCoverageReadonly,undefined);
 const h=event('handoff');const hr=JSON.parse(h.issue.body);hr.probe=raw.probe;h.issue.body=JSON.stringify(hr);
 assert.throws(()=>authenticateProcess(h,env,'handoff'),/REQUEST_SCOPE_INVALID/);
 e.issue.body=JSON.stringify({...raw,archive:'arbitrary.zip'});
 assert.throws(()=>authenticateProcess(e,env,'operating'),/REQUEST_SCOPE_INVALID/);
});
test('SEC archive audit counts zero, dated observations, and rejects corrupt entries',async()=>{
 const {inspectSecArchiveCoverage}=await import('../tools/company-sec-archive-coverage-readonly.mjs');
 const {crc32,deflateRawSync}=await import('node:zlib');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-sec-coverage-'));
 try{
  const dir=path.join(root,'pc-writer','manual-input','e1-r5','incoming');fs.mkdirSync(dir,{recursive:true});
  const zip=path.join(dir,'companyfacts.zip'),local=[],central=[];let off=0;
  const docs=[
   {cik:1,facts:{'us-gaap':{Assets:{units:{USD:[{val:0,end:'2026-09-30',filed:'2026-11-01'}]}},Revenues:{units:{USD:[{val:3,end:'2024-09-30',filed:'2024-11-01'},{val:5,end:'2026-09-30',filed:'2026-12-05'}]}}}}},
   {cik:2,facts:{'us-gaap':{Assets:{units:{shares:[{val:100,end:'2026-09-30',filed:'2026-11-01'}]}}},dei:{EntityCommonStockSharesOutstanding:{units:{shares:[{val:10,end:'2026-09-30',filed:'2026-11-01'}]}}}}},
   {cik:3,facts:{}}
  ];
  for(const doc of docs){
   const name=Buffer.from('CIK'+String(doc.cik).padStart(10,'0')+'.json'),raw=Buffer.from(JSON.stringify(doc)),packed=deflateRawSync(raw);
   const crc=doc.cik===3?(crc32(raw)^1)>>>0:crc32(raw);
   const h=Buffer.alloc(30),c=Buffer.alloc(46);h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(packed.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(name.length,26);
   c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(8,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(off,42);
   local.push(h,name,packed);central.push(c,name);off+=h.length+name.length+packed.length;
  }
  const cd=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(3,8);end.writeUInt16LE(3,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(off,16);
  fs.writeFileSync(zip,Buffer.concat([...local,cd,end]));
  const now=()=>Date.parse('2026-12-04T02:00:00Z');
  const result=inspectSecArchiveCoverage(root,{now});
  assert.equal(result.status,'PARTIAL');assert.equal(result.complete,true);assert.equal(result.archiveCiks,3);assert.equal(result.processed,3);assert.equal(result.validDocuments,2);assert.equal(result.invalidDocuments,1);
  assert.deepEqual(result.fields.assets,{historical:1,recentPeriod:1});assert.deepEqual(result.fields.revenue,{historical:1,recentPeriod:0});assert.deepEqual(result.fields.shares,{historical:1,recentPeriod:1});
  assert.equal(result.providerCalls,0);assert.equal(result.operationalWrites,0);assert.equal(result.d1Writes,0);
  let n=0;const partial=inspectSecArchiveCoverage(root,{now:()=>now()+n++*10,maxMs:15});assert.equal(partial.complete,false);assert.equal(partial.processed,1);assert.equal(partial.remaining,2);
  fs.writeFileSync(zip,'invalid');assert.equal(inspectSecArchiveCoverage(root,{now}).status,'STATE_UNKNOWN');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('pre-switch protection failure reports missing original baseline without inventing recovery authority',()=>{
 const id='pc-update-12345678-1234-4234-8234-123456789abc',prior='b'.repeat(40),target='a'.repeat(40),nonce='11111111-2222-3333-4444-555555555555';
 const original={actor:'ansqhd5774-Choi',issueNumber:300,issue:{requestId:id,operation:'controller-update',controlRepository:REPO,targetControllerSha:target},manifest:{installedSha:prior,targetSha:target}};
 const ledger={requestId:id,issueNumber:300,status:'RECOVERY_REQUIRED',phase:'RECOVERY_REQUIRED',code:'PROTECTED_STATE_DRIFT',firstFail:'DRAINED',installedShaBefore:prior,targetSha:target,updatedAt:'2026-12-02T12:00:01Z'};
 const values={ledger,owner:{pid:123,nonce,at:'2026-12-02T12:00:00Z'},marker:{requestOwnerPid:123,nonce,at:'2026-12-02T12:00:01Z'},backlog:{schema:'ZGMINI_PC_BACKLOG_V1',requestId:id},snapshot:{controllerSourceSha:prior},host:{controllerSourceSha:prior},protection:null};
 const key=p=>p.includes('/ledger/')?'ledger':p.includes('/backlog/')?'backlog':p.endsWith('/owner.json')?'owner':p.endsWith('/RECOVERY_REQUIRED.json')?'marker':p.endsWith('/PROTECTED_BEFORE.json')?'protection':p.endsWith('/snapshot/host.json')?'snapshot':'host';
 const run=({replace={},drift=null,alive=false,packageOverride=original}={})=>{
  const reads={};
  return inspectPreSwitchProtectionReadonly({requestId:id,original:packageOverride,ownerAliveProbe:()=>alive,protectedProbe:()=>({files:{'config.json':'b'.repeat(64)},tasks:{}}),readBytes:p=>{
   const k=key(p.replaceAll('\\','/'));reads[k]=(reads[k]??0)+1;
   const value=drift===k&&reads[k]>1?{changed:true}:Object.hasOwn(replace,k)?replace[k]:values[k];
   return value===null?{ok:false,reason:'MISSING'}:{ok:true,bytes:Buffer.from(JSON.stringify(value))};
  }});
 };
 const result=run();
 assert.equal(result.status,'OBSERVED');assert.equal(result.protection,'MISSING');
 assert.equal(result.protectionComparison,'UNVERIFIED');assert.equal(result.previousHostManifestMatches,true);
 assert.equal(result.leaseLineageCorrelated,true);assert.equal(result.ownerAlive,false);
 assert.equal(result.recoveryEligible,false);assert.equal(result.executionAuthorized,false);assert.equal(result.casDigests,null);
 const present=run({replace:{protection:{files:{'config.json':'a'.repeat(64)},tasks:{}}}});
 assert.equal(present.protectionComparison,'WRITER_CONFIG_ONLY');
 assert.equal(present.executionAuthorized,false);
 assert.equal(run({drift:'ledger'}).status,'UNVERIFIED');
 assert.equal(run({replace:{ledger:{...ledger,firstFail:'POSTCHECK_PENDING'}}}).status,'UNVERIFIED');
 assert.equal(run({packageOverride:{...original,actor:'other'}}).status,'UNVERIFIED');
 assert.equal(run({alive:true}).ownerAlive,true);
 assert.equal(run({replace:{marker:{...values.marker,nonce:'other'}}}).leaseLineageCorrelated,false);
 assert.equal(run({replace:{host:{controllerSourceSha:target}}}).previousHostManifestMatches,false);
});


test('successful historical baseline is a bounded comparison, not recovery evidence',()=>{
 const id='pc-update-12345678-1234-4234-8234-123456789abc',prior='b'.repeat(40),target='a'.repeat(40);
 const original={actor:'ansqhd5774-Choi',issueNumber:300,issue:{requestId:id,operation:'controller-update',controlRepository:REPO,targetControllerSha:target},manifest:{installedSha:prior,targetSha:target}};
 const baseline={files:{'config.json':'1'.repeat(64),'quota-runner.cmd':'2'.repeat(64)},tasks:{'ZGMINI-PC-Local-Core':'3'.repeat(64),'ZGMINI-PC-Local-Korea':'4'.repeat(64),'ZGMINI-PC-Iran-Progress-R13':'APPROVED_RETIRED_ABSENT'}};
 const ledger={requestId:id,issueNumber:300,status:'PASS',phase:'PASS',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',installedShaBefore:prior,targetSha:target,actualInstalledSha:target,protectedStateUnchanged:true,workflowEnabled:true,updatedAt:'2026-12-03T16:50:00Z'};
 const values={ledger,baseline,host:{controllerSourceSha:target}};
 const changed={...baseline,files:{...baseline.files,'config.json':'5'.repeat(64)}};
 const run=({replace={},current=changed,drift=null,packageOverride=original,changeCurrent=false}={})=>{
  const reads={};let probes=0;
  return inspectSuccessfulProtectionHistoryReadonly({requestId:id,original:packageOverride,
   protectedProbe:()=>changeCurrent&&++probes>1?baseline:current,
   readBytes:p=>{const k=p.endsWith('PROTECTED_BEFORE.json')?'baseline':p.endsWith('host.json')?'host':'ledger';
    reads[k]=(reads[k]??0)+1;const v=drift===k&&reads[k]>1?{changed:true}:Object.hasOwn(replace,k)?replace[k]:values[k];
    return v===null?{ok:false,reason:'MISSING'}:{ok:true,bytes:Buffer.from(JSON.stringify(v))};}});
 };
 const observed=run();
 assert.equal(observed.status,'OBSERVED');assert.equal(observed.comparison,'WRITER_CONFIG_ONLY');
 assert.deepEqual(observed.changedFiles,['config.json']);assert.deepEqual(observed.changedTasks,[]);
 assert.equal(observed.historicalOnly,true);assert.equal(observed.recoveryEligible,false);assert.equal(observed.executionAuthorized,false);assert.equal(observed.casDigests,null);
 assert.ok(!JSON.stringify(observed).includes('5'.repeat(64)));
 assert.equal(run({current:baseline}).comparison,'UNCHANGED');
 assert.equal(run({replace:{baseline:null}}).status,'UNVERIFIED');
 assert.equal(run({replace:{ledger:{...ledger,status:'RECOVERY_REQUIRED'}}}).status,'UNVERIFIED');
 assert.equal(run({replace:{host:{controllerSourceSha:prior}}}).status,'UNVERIFIED');
 assert.equal(run({drift:'baseline'}).status,'UNVERIFIED');
 assert.equal(run({changeCurrent:true}).status,'UNVERIFIED');
 assert.equal(run({packageOverride:{...original,actor:'other'}}).status,'UNVERIFIED');
});

test('exact #5667/#5666 read-only evidence distinguishes overlap from unrelated change',()=>{
 const original='pc-update-18830000-5665-4cf1-9a31-202612040001',writer='b5663000-1903-4e1f-9a60-202612040002';
 const effect='e52167986f1f724110b8808b2583ad6b6aa01cfa974f3920c7e45aad6c313812',manifest='310384cd0cb99d5b511486d6201fd6356f94688f9e978da162f1288ca5e757c8';
 const target='067bb3b9e080b71e3790f2da807cc03bed5d59fc',base='a'.repeat(40),candidate='34d507594c93385efb9409b474b5fddb038b23fb';
 const before=Buffer.from(JSON.stringify({source:base,keep:'private-fixture'})),current=Buffer.from(before.toString().replace(base,target));
 const phases=['CLAIMED','BACKED_UP','STAGED','TASK_PAUSED','SOURCE_SWITCHED','CONFIG_SWITCHED','CORE_RESUMED','FINALIZED'];
 const at=i=>new Date(Date.UTC(2026,11,3,20,10,0,i*1000)).toISOString();
 const journal=Buffer.from(phases.map((phase,i)=>JSON.stringify(i?{phase,at:at(i)}:{status:phase,at:at(i)})).join('\n')+'\n');
 const rows={
  ledger:{requestId:original,issueNumber:5667,status:'RECOVERY_REQUIRED',phase:'RECOVERY_REQUIRED',firstFail:'DRAINED',code:'PROTECTED_STATE_DRIFT',updatedAt:at(6)},
  backlog:{schema:'ZGMINI_PC_BACKLOG_V1',requestId:original,windows:[{pausedAt:at(3),resumedAt:null}]},
  claim:{schema:'ZGMINI_WRITER_SCOPED_EFFECT_CLAIM_V1',requestId:writer,effectSha256:effect},
  preimage:{requestId:writer,manifestSha256:manifest,head:base,originalConfigSha256:createHash('sha256').update(before).digest('hex')},
  provenance:{schema:'ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1',localOnly:true,mode:'LOCAL_OVERLAY',requestId:writer,manifestSha:manifest,baseHead:base,candidateSourceSha:candidate,preparedLocalSha:target,localRef:'refs/heads/writer-b/'+writer,changedPaths:['a','b','c','d','e']},
  journal,before,current};
 const run=(overrides={},drift=null)=>{
  const seen={};return inspect5667WriterOverlapReadonly({readBytes:file=>{
   const k=file.includes('/ledger/')||file.includes('\\ledger\\')?'ledger':file.includes('/backlog/')||file.includes('\\backlog\\')?'backlog':file.includes('effect-')?'claim':file.endsWith('journal.jsonl')?'journal':file.endsWith('preimage.json')?'preimage':file.endsWith('provenance.json')?'provenance':file.endsWith('config.original.bin')?'before':'current';
   seen[k]=(seen[k]??0)+1;const v=drift===k&&seen[k]>1?{changed:true}:Object.hasOwn(overrides,k)?overrides[k]:rows[k];
   return v===null?{ok:false,reason:'MISSING'}:{ok:true,bytes:Buffer.isBuffer(v)?v:Buffer.from(JSON.stringify(v))};
  }});
 };
 const ok=run();assert.equal(ok.status,'OBSERVED');assert.equal(ok.switchInsidePauseBeforeFailure,true);
 assert.equal(ok.currentMatchesAuthorizedSourceOnlyChange,true);assert.equal(ok.executionAuthorized,false);
 assert.equal(ok.originalMaintenanceBaselineReconstructed,false);assert.ok(!JSON.stringify(ok).includes('private-fixture'));
 assert.equal(run({backlog:{...rows.backlog,windows:[{pausedAt:at(6),resumedAt:null}]}}).switchInsidePauseBeforeFailure,false);
 assert.equal(run({current:Buffer.from(JSON.stringify({source:target,keep:'other'}))}).currentMatchesAuthorizedSourceOnlyChange,false);
 assert.equal(run({claim:{...rows.claim,requestId:'wrong'}}).status,'UNVERIFIED');
 assert.equal(run({before:null}).status,'UNVERIFIED');assert.equal(run({},'current').status,'UNVERIFIED');
});


import {project5667PreSwitchReadiness} from '../tools/pc-process-inventory-readonly.mjs';
test('pre-switch readiness publishes only a proof commitment, not raw CAS or authority',()=>{
 const keys=['ledger','owner','marker','backlog','host','snapshot','historicalProtection','writerProof','currentProtection','originalApproval'];
 const cas=Object.fromEntries(keys.map((k,i)=>[k,i.toString(16).repeat(64)]));
 const plan={schema:'ZGMINI_PC_PRE_SWITCH_INTAKE_PLAN_V1',requestId:'pc-update-18830000-5665-4cf1-9a31-202612040001',
  issueNumber:5667,executionAuthorized:false,originalBaselineMissing:true,originalBaselineReconstructed:false,cas};
 const project=()=>project5667PreSwitchReadiness({observe:()=>({}),plan:()=>plan});
 const r=project();
 assert.equal(r.status,'OBSERVED');assert.equal(r.executionAuthorized,false);
 assert.equal(r.proofCommitment,createHash('sha256').update(JSON.stringify(keys.map(k=>[k,cas[k]]))).digest('hex'));
 assert.equal(Object.hasOwn(r,'cas'),false);
 for(const v of Object.values(cas))assert.ok(!JSON.stringify(r).includes(v));
 const prior=r.proofCommitment;cas.host='f'.repeat(64);assert.notEqual(project().proofCommitment,prior);
 plan.executionAuthorized=true;assert.equal(project().status,'UNVERIFIED');
 plan.executionAuthorized=false;delete cas.owner;assert.equal(project().status,'UNVERIFIED');
});
test('pre-switch readiness rejects unavailable evidence and sanitizes unknown exceptions',()=>{
 const r=project5667PreSwitchReadiness({observe:()=>{throw Object.assign(Error('private detail'),{code:'PRE_SWITCH_WRITER_CHAIN_DISCONTINUITY'});}});
 assert.deepEqual(r,{status:'UNVERIFIED',code:'PRE_SWITCH_WRITER_CHAIN_DISCONTINUITY',executionAuthorized:false});
 assert.equal(project5667PreSwitchReadiness({observe:()=>{throw Error('private detail');}}).code,'PRE_SWITCH_EVIDENCE_UNVERIFIED');
});

import {inspectCompanyIdentityContextReadonly} from '../tools/pc-process-inventory-readonly.mjs';
test('company identity context uses existing operating inventory and no caller path',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped=x=>({...e,issue:{...e.issue,body:JSON.stringify(x)}});
 const body={...raw,probe:'company-identity-context-readonly'};
 assert.equal(authenticateProcess(scoped(body),env,'operating').companyIdentityContextReadonly,true);
 assert.throws(()=>authenticateProcess(scoped({...body,path:'E:/other'}),env,'operating'));
 assert.throws(()=>authenticateProcess(scoped({...body,role:'handoff'}),env,'handoff'));
});
test('SEC runner context reports only bounded local check results, not environment or raw errors',()=>{
 const local={ZGMINI_SEC_SHARED_GUARD_ENABLED:'true',ZGMINI_SEC_SHARED_STATE_ROOT:'E:/PRIVATE_ROOT',OTHER:'PRIVATE_TOKEN'};
 const x=inspectCompanyIdentityContextReadonly(local,input=>{
  assert.equal(input.base,'E:/ZGmini/data/pc-writer');
  assert.equal(input.workspace,'E:/ZGmini/automation/pc-watchdog/independent-cas-receipts');
  assert.equal(input.env.OTHER,undefined);
  throw Error('IDENTITY_COLLECTION_SEC_LEDGER_MISSING');
 });
 assert.deepEqual(x,{scope:'OPERATING_RUNNER_PROCESS_ONLY',contextCode:'IDENTITY_COLLECTION_SEC_LEDGER_MISSING',guardEnabled:true,sharedRootConfigured:true,watchdogEnvironmentVerified:false,writerEnvironmentVerified:false,providerCalls:0,operationalWrites:0,d1Writes:0});
 const y=inspectCompanyIdentityContextReadonly(local,()=>{throw Error('PRIVATE_ROOT PRIVATE_TOKEN')});
 assert.equal(y.contextCode,'IDENTITY_COLLECTION_EXISTING_CONTEXT_UNVERIFIED');
 assert.doesNotMatch(JSON.stringify([x,y]),/PRIVATE_/);
});

import {inspect5829RecoveryCheckpointReadonly} from '../tools/pc-process-inventory-readonly.mjs';
test('fixed 5829 checkpoint is operating-only and refuses caller paths',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 raw.probe='watchdog-5829-checkpoint-readonly';e.issue.body=JSON.stringify(raw);
 assert.equal(authenticateProcess(e,env,'operating').watchdog5829CheckpointReadonly,true);
 assert.throws(()=>authenticateProcess(e,env,'handoff'));
 raw.path='E:/private';e.issue.body=JSON.stringify(raw);
 assert.throws(()=>authenticateProcess(e,env,'operating'));
});
test('fixed 5829 checkpoint projects original identity, actual readiness and missing receipt separately',()=>{
 const tmp=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'5829-checkpoint-')));
 const root=path.join(tmp,'watchdog'),maintenance=path.join(tmp,'maintenance');
 const original='18830000-5801-4d04-8a01-202612040007',source='fb57b4637350388a367257a4531d6ba605cfd5de',req='pc-18830000-5827-4d04-8a01-202612040009';
 const put=(base,rel,v)=>{const file=path.join(base,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(v));return file};
 try{
  const j=put(root,'independent-cas-install-'+original+'.json',{schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:original,sourceSha:source,status:'STATE_UNKNOWN',stage:'NEW_ORIGIN_VERIFIED',code:'INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED'});
  const at=new Date(fs.statSync(j).birthtimeMs).toISOString(),now=Date.now();
  put(maintenance,'leases/controller-install/owner.json',{pid:10,nonce:'private-fixture',at});
  put(maintenance,'leases/controller-install/RECOVERY_REQUIRED.json',{requestOwnerPid:10,nonce:'private-fixture'});
  put(root,'receiver/owner.json',{pid:20,nonce:'private-owner'});
  put(root,'STATUS.json',{pid:20,state:'PAUSED',standbyReadyCount:2,standbyRole:'READY',secondStandbyRole:'READY',standbyPid:21,secondStandbyPid:22,at:new Date(now).toISOString()});
  put(root,'recovery-lane/requests/'+createHash('sha256').update(req).digest('hex')+'.json',{requestId:req,issueNumber:5829,status:'UNKNOWN'});
  const opts={root,maintenance,now,pidAlive:pid=>pid!==10};
  const before=inspect5829RecoveryCheckpointReadonly(opts);
  assert.equal(before.receiverRecord,'UNKNOWN');assert.equal(before.originalJournal,'BOUND_UNKNOWN');assert.equal(before.originalReconciliation,'ABSENT');
  assert.equal(before.bootstrapClaim,'ABSENT');assert.equal(before.preReconcileWorktree,'ABSENT');assert.equal(before.originalLeaseBound,true);assert.equal(before.leaseOwner,'DEAD');assert.equal(before.ready2Fresh,true);
  assert.equal(JSON.stringify(before).includes('private-'),false);
  put(root,'independent-cas-install-'+original+'.reconciled.json',{schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1',originalStatus:'STATE_UNKNOWN',at:new Date(now).toISOString(),requestId:original,sourceSha:source,status:'PASS',code:'INDEPENDENT_CAS_LATE_HEALTH_VERIFIED',stage:'HEALTHY_AFTER_RELEASE',leaseArchived:true,originalJournalPreserved:true,installReexecuted:false,rotationReexecuted:false});
  assert.equal(inspect5829RecoveryCheckpointReadonly(opts).originalReconciliation,'VERIFIED_PASS');
  assert.equal(inspect5829RecoveryCheckpointReadonly({...opts,now:now+30001}).ready2Fresh,false);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

test('fixed #6199 readonly probe admits only the exact operating inventory scope',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,
  probe:'watchdog-6199-refresh-outcome-readonly'})}};
 const admitted=authenticateProcess(scoped,env,'operating');
 assert.equal(admitted.watchdog6199OutcomeReadonly,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const probe of ['watchdog-6199-refresh-outcome-readonly;cmd',
  'watchdog-6199-refresh-outcome-readonly-other']){
  assert.throws(()=>authenticateProcess({...e,issue:{...e.issue,
   body:JSON.stringify({...raw,probe})}},env,'operating'));
 }
 const legacy6128=authenticateProcess({...e,issue:{...e.issue,
  body:JSON.stringify({...raw,probe:'watchdog-6128-refresh-cas-readonly'})}},env,'operating');
 assert.equal(legacy6128.watchdog6128RefreshCasReadonly,true);
 assert.equal(legacy6128.watchdog6199OutcomeReadonly,undefined);
 assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,
  body:JSON.stringify({...JSON.parse(scoped.issue.body),path:'E:/private'})}},env,'operating'));
});
test('fixed #6199 readonly projection does not infer a held lock from a recovery marker alone',()=>{
 const result=projectWatchdog6199OutcomeReadonly({
  ledgerFileState:'ABSENT',journalFileState:'ABSENT',
  receiverFileState:'ABSENT',lockOwnerFileState:'ABSENT',
  recoveryMarkerFileState:'READ',recoveryMarker:{requestOwnerPid:77,nonce:'non-public-owner-nonce'}
 });
 assert.equal(result.status,'READ_ONLY_OBSERVED');
 assert.equal(result.installLease.held,null);
 assert.equal(result.installLease.markerOwnerMatches,null);
 assert.equal(result.installLease.ownerBoundTo6199Request,false);
 assert.equal(result.automaticRetryAllowed,false);
});

test('fixed #6199 readonly projection binds the exact ledger, journal, Receiver and lease evidence',()=>{
 const requestId='61280000-0000-4000-8000-202612070001';
 const sourceSha='3fba859d360d46610337cd93a993d907a0e9d7ee';
 const manifestSha256='acd4f89000f218fc9beff6553afa13c8c4af5f7c837dee6654448e878b769f77';
 const body=JSON.stringify({schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',
  operation:'current-bundle-refresh',requestId,sourceSha,runnerName:'zgmini-pc-04',manifestSha256});
 const request={requestId,operation:'current-bundle-refresh',targetControllerSha:null,
  targetWatchdogSourceSha:sourceSha,watchdogManifestSha256:manifestSha256};
 const bodyDigest=createHash('sha256').update(body).digest('hex');
 const fingerprint=createHash('sha256').update(JSON.stringify(request)).digest('hex');
 assert.equal(bodyDigest,'9557feb413bfe45667dd0667b1c21a95dda85ccea2ce1102aa2bf189be03212b');
 assert.equal(fingerprint,'602f69fe9ac17dc74bee6a8b054b15960bb0f21dff2f4b95ed0bbb5ef4e9fc64');
 const result={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,
  targetControllerSha:null,targetWatchdogSourceSha:sourceSha,
  watchdogManifestSha256:manifestSha256,watchdogStage:null,
  automaticRetryAllowed:false,status:'UNKNOWN',
  code:'WATCHDOG_REFRESH_INSTALL_OUTCOME_UNKNOWN',lastPass:'NONE',
  firstFail:'WATCHDOG_REFRESH_INSTALL_OUTCOME_UNKNOWN',actualControllerSha:null,
  recoverySha:null,protectedStateUnchanged:null,workflowEnabled:null};
 const ledger={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',requestId,issueNumber:6199,
  actor:'ansqhd5774-Choi',bodyDigest,fingerprint,targetControllerSha:null,
  targetWatchdogSourceSha:sourceSha,watchdogManifestSha256:manifestSha256,
  status:'UNKNOWN',createdAt:'2026-12-06T15:10:03.289Z',completedAt:'2026-12-06T15:17:03.289Z',
  result,commentPosted:true,reportUploadStatus:'VERIFIED'};
 const projected=projectWatchdog6199OutcomeReadonly({
  ledgerFileState:'READ',ledger,journalFileState:'ABSENT',
  receiverFileState:'READ',receiverStatus:{status:'LISTENING',
   at:'2026-12-06T15:39:16.000Z',results:[{issueNumber:6199,requestId,
    status:'UNKNOWN',code:'WATCHDOG_REFRESH_INSTALL_OUTCOME_UNKNOWN',
    executionStarted:true}]},
  lockOwnerFileState:'READ',lockOwner:{pid:4321,nonce:'private-lock-nonce',
   at:'2026-12-06T15:10:04.000Z',bootAt:1796570000000},
  recoveryMarkerFileState:'READ',recoveryMarker:{requestOwnerPid:4321,
   nonce:'private-lock-nonce',at:'2026-12-06T15:10:04.100Z'},
  lockOwnerPidAlive:true
 });
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.maintenanceLedger.identityVerified,true);
 assert.equal(projected.maintenanceLedger.status,'UNKNOWN');
 assert.equal(projected.maintenanceLedger.resultCode,'WATCHDOG_REFRESH_INSTALL_OUTCOME_UNKNOWN');
 assert.equal(projected.maintenanceLedger.firstFail,'WATCHDOG_REFRESH_INSTALL_OUTCOME_UNKNOWN');
 assert.equal(projected.maintenanceLedger.reportUploadStatus,'VERIFIED');
 assert.equal(projected.installJournal.status,'ABSENT');
 assert.equal(projected.receiverPoll.requestResult.requestIdMatched,true);
 assert.equal(projected.receiverPoll.requestResult.executionStarted,true);
 assert.equal(projected.installLease.ownerPid,4321);
 assert.equal(projected.installLease.ownerPidAlive,true);
 assert.equal(projected.installLease.markerOwnerMatches,true);
 assert.equal(projected.installLease.ownerBoundTo6199Request,false);
 assert.equal(projected.installSuccessProven,false);
 assert.equal(projected.automaticRetryAllowed,false);
 assert.equal(projected.operationalWrites,0);
 assert.equal(JSON.stringify(projected).includes('private-lock-nonce'),false);
});
function fixedWatchdog6199Ledger({status='UNKNOWN',childProcess}={}){
 const requestId='61280000-0000-4000-8000-202612070001';
 const sourceSha='3fba859d360d46610337cd93a993d907a0e9d7ee';
 const manifestSha256='acd4f89000f218fc9beff6553afa13c8c4af5f7c837dee6654448e878b769f77';
 const body=JSON.stringify({schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',
  operation:'current-bundle-refresh',requestId,sourceSha,runnerName:'zgmini-pc-04',manifestSha256});
 const request={requestId,operation:'current-bundle-refresh',targetControllerSha:null,
  targetWatchdogSourceSha:sourceSha,watchdogManifestSha256:manifestSha256};
 const resultCode=status==='BLOCKED'?'WATCHDOG_REFRESH_CHILD_SPAWN_FAILED':
  'WATCHDOG_REFRESH_CHILD_EXITED_WITHOUT_JOURNAL';
 return {schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',requestId,issueNumber:6199,
  actor:'ansqhd5774-Choi',
  bodyDigest:createHash('sha256').update(body).digest('hex'),
  fingerprint:createHash('sha256').update(JSON.stringify(request)).digest('hex'),
  targetControllerSha:null,targetWatchdogSourceSha:sourceSha,
  watchdogManifestSha256:manifestSha256,status,
  createdAt:'2026-12-06T15:10:03.219Z',completedAt:'2026-12-06T15:10:57.652Z',
  result:{schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status,
   targetWatchdogSourceSha:sourceSha,watchdogManifestSha256:manifestSha256,code:resultCode},
  ...(childProcess===undefined?{}:{childProcess})};
}
const watchdog6199EmptyFiles={journalFileState:'ABSENT',receiverFileState:'ABSENT',
 lockOwnerFileState:'ABSENT',recoveryMarkerFileState:'ABSENT'};

test('fixed #6199 ledger distinguishes historical child lifecycle absence from an unrecorded execution',()=>{
 const ledger=fixedWatchdog6199Ledger();
 const projected=projectWatchdog6199OutcomeReadonly({
  ledgerFileState:'READ',ledger,...watchdog6199EmptyFiles});
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.maintenanceLedger.childProcess.evidenceState,'UNRECORDED');
 assert.equal(projected.maintenanceLedger.childProcess.state,null);
 assert.equal(projected.installSuccessProven,false);
 assert.equal(projected.automaticRetryAllowed,false);
});

test('fixed #6199 ledger projects only the exact bound child lifecycle fields',()=>{
 const childProcess={schema:'ZGMINI_WATCHDOG_CHILD_LIFECYCLE_V1',
  requestId:'61280000-0000-4000-8000-202612070001',issueNumber:6199,
  sourceSha:'3fba859d360d46610337cd93a993d907a0e9d7ee',
  manifestSha256:'acd4f89000f218fc9beff6553afa13c8c4af5f7c837dee6654448e878b769f77',
  state:'EXITED',pid:21008,startedAt:'2026-12-06T15:10:04.100Z',
  endedAt:'2026-12-06T15:10:57.500Z',reconciledAt:null,
  exitCode:17,signal:null,errorCode:null};
 const ledger=fixedWatchdog6199Ledger({childProcess});
 const projected=projectWatchdog6199OutcomeReadonly({
  ledgerFileState:'READ',ledger,...watchdog6199EmptyFiles});
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.deepEqual(projected.maintenanceLedger.childProcess,{
  evidenceState:'VERIFIED',state:'EXITED',pid:21008,
  startedAt:'2026-12-06T15:10:04.100Z',endedAt:'2026-12-06T15:10:57.500Z',
  reconciledAt:null,exitCode:17,signal:null,errorCode:null});
 assert.equal(JSON.stringify(projected).includes('commandLine'),false);
 assert.equal(projected.installSuccessProven,false);
 assert.equal(projected.automaticRetryAllowed,false);

 // A read-only post-restart process probe proves that the PID is no longer
 // alive, but it does not know the exact exit time. Do not fabricate endedAt.
 const unobserved={...childProcess,state:'EXITED_UNOBSERVED',endedAt:null,
  reconciledAt:'2026-12-06T15:11:01.000Z'};
 const reconciled=projectWatchdog6199OutcomeReadonly({
  ledgerFileState:'READ',ledger:fixedWatchdog6199Ledger({childProcess:unobserved}),
  ...watchdog6199EmptyFiles});
 assert.equal(reconciled.maintenanceLedger.childProcess.evidenceState,'VERIFIED');
 assert.equal(reconciled.maintenanceLedger.childProcess.state,'EXITED_UNOBSERVED');
 assert.equal(reconciled.maintenanceLedger.childProcess.endedAt,null);
 assert.equal(reconciled.maintenanceLedger.childProcess.reconciledAt,'2026-12-06T15:11:01.000Z');
});

test('fixed #6199 child lifecycle fails closed on identity, field and phase mismatch',()=>{
 const childProcess={schema:'ZGMINI_WATCHDOG_CHILD_LIFECYCLE_V1',
  requestId:'61280000-0000-4000-8000-202612070001',issueNumber:6199,
  sourceSha:'3fba859d360d46610337cd93a993d907a0e9d7ee',
  manifestSha256:'acd4f89000f218fc9beff6553afa13c8c4af5f7c837dee6654448e878b769f77',
  state:'EXITED',pid:21008,startedAt:'2026-12-06T15:10:04.100Z',
  endedAt:'2026-12-06T15:10:57.500Z',reconciledAt:null,
  exitCode:17,signal:null,errorCode:null};
 const ledger=fixedWatchdog6199Ledger();
 const base={ledgerFileState:'READ',ledger,...watchdog6199EmptyFiles};
 for(const bad of [
  {...childProcess,requestId:'other'},
  {...childProcess,issueNumber:6200},
  {...childProcess,sourceSha:'a'.repeat(40)},
  {...childProcess,manifestSha256:'b'.repeat(64)},
  {...childProcess,pid:0},
  {...childProcess,startedAt:'not-a-time'},
  {...childProcess,state:'SPAWNED',endedAt:'2026-12-06T15:10:57.500Z'},
  {...childProcess,state:'EXITED_UNOBSERVED',reconciledAt:null},
  {...childProcess,errorCode:'raw error text'},
  {...childProcess,rawStdout:'PRIVATE_RAW_OUTPUT'}
 ]){
  const projected=projectWatchdog6199OutcomeReadonly({
   ...base,ledger:{...ledger,childProcess:bad}});
  assert.equal(projected.status,'STATE_UNKNOWN');
  assert.equal(projected.code,'WATCHDOG_6199_CHILD_LIFECYCLE_UNVERIFIED');
  assert.equal(projected.maintenanceLedger.childProcess.evidenceState,'UNVERIFIED');
  assert.equal(projected.maintenanceLedger.childProcess.pid,null);
  assert.equal(JSON.stringify(projected).includes('PRIVATE_RAW_OUTPUT'),false);
 }
});

test('fixed #6199 spawn failure lifecycle is projected as failure evidence, not a successful installer result',()=>{
 const childProcess={schema:'ZGMINI_WATCHDOG_CHILD_LIFECYCLE_V1',
  requestId:'61280000-0000-4000-8000-202612070001',issueNumber:6199,
  sourceSha:'3fba859d360d46610337cd93a993d907a0e9d7ee',
  manifestSha256:'acd4f89000f218fc9beff6553afa13c8c4af5f7c837dee6654448e878b769f77',
  state:'SPAWN_FAILED',pid:null,startedAt:null,endedAt:'2026-12-06T15:10:04.400Z',
  reconciledAt:null,exitCode:null,signal:null,errorCode:'ENOENT'};
 const ledger=fixedWatchdog6199Ledger({status:'BLOCKED',childProcess});
 const projected=projectWatchdog6199OutcomeReadonly({
  ledgerFileState:'READ',ledger,...watchdog6199EmptyFiles});
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.maintenanceLedger.childProcess.evidenceState,'VERIFIED');
 assert.equal(projected.maintenanceLedger.childProcess.state,'SPAWN_FAILED');
 assert.equal(projected.maintenanceLedger.childProcess.errorCode,'ENOENT');
 assert.equal(projected.installSuccessProven,false);
});

test('fixed #6199 projection refuses a mismatched request ledger and only proves install from the exact terminal journal',()=>{
 const base={ledgerFileState:'ABSENT',journalFileState:'ABSENT',
  receiverFileState:'ABSENT',lockOwnerFileState:'ABSENT',recoveryMarkerFileState:'ABSENT'};
 const invalid=projectWatchdog6199OutcomeReadonly({...base,ledgerFileState:'READ',
  ledger:{schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',
   requestId:'61280000-0000-4000-8000-202612060001',issueNumber:6199}});
 assert.equal(invalid.status,'STATE_UNKNOWN');
 assert.equal(invalid.code,'WATCHDOG_6199_LEDGER_IDENTITY_INVALID');
 const journal={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',
  requestId:'61280000-0000-4000-8000-202612070001',
  sourceSha:'3fba859d360d46610337cd93a993d907a0e9d7ee',
  status:'PASS',code:'INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED',
  stage:'HEALTHY_AFTER_RELEASE',at:'2026-12-06T15:40:00.000Z'};
 const proven=projectWatchdog6199OutcomeReadonly({...base,journalFileState:'READ',journal});
 assert.equal(proven.status,'READ_ONLY_OBSERVED');
 assert.equal(proven.installJournal.status,'SUCCEEDED');
 assert.equal(proven.installSuccessProven,true);
 assert.equal(proven.automaticRetryAllowed,false);
});

test('market task readonly returns only exact legacy GMH fingerprint and task roster',async()=>{
 const fp={name:'ZGMINI-PC-GetMarketHistory-ETF',enabled:true,state:'Ready',xmlSha256:'a'.repeat(64),actionSha256:'b'.repeat(64),principalSha256:'c'.repeat(64),actionCount:1,triggerCount:3,runningInstances:0,sourceProcesses:0,lastRunTimeUtc:'2026-12-06T08:00:00Z',lastTaskResult:0};
 const result=await collectMarketTaskAndLegacyGmhReadonly({
  marketTask:()=>({status:'PASS',code:'MARKETPARQUET_TASK_SOURCE_FINGERPRINTED'}),
  serviceTask:async()=>({status:'PASS',snapshot:{taskStatus:'OK',taskFingerprintStatus:'OK',tasks:[{name:fp.name,state:'Ready'},{name:'ZGMINI-PC-Local-Core',state:'Running'}],taskFingerprints:[fp]}})
 });
 assert.equal(result.status,'PASS');
 assert.equal(result.legacyGmhTask.enabled,true);
 assert.equal(result.legacyGmhTask.runningInstances,0);
 assert.equal(result.legacyGmhTask.sourceProcesses,0);
 assert.equal(result.legacyGmhTask.actionSha256,'b'.repeat(64));
 assert.deepEqual(result.taskInventory.tasks.map(x=>x.name),[fp.name,'ZGMINI-PC-Local-Core']);
 assert.equal(result.providerCalls,0);assert.equal(result.taskChanges,0);
});
test('market task readonly does not promote missing fingerprint or task inventory',async()=>{
 const result=await collectMarketTaskAndLegacyGmhReadonly({
  marketTask:()=>({status:'PASS'}),
  serviceTask:async()=>({status:'STATE_UNKNOWN',snapshot:null})
 });
 assert.equal(result.status,'PARTIAL');
 assert.equal(result.legacyGmhTask.status,'UNVERIFIED');
 assert.equal(result.legacyGmhTask.xmlSha256,null);
});


test("fixed #6199 readonly projection accepts the installer's exact initial RUNNING journal shape",()=>{
 const requestId='61280000-0000-4000-8000-202612070001';
 const base={ledgerFileState:'ABSENT',journalFileState:'READ',
  receiverFileState:'ABSENT',lockOwnerFileState:'ABSENT',recoveryMarkerFileState:'ABSENT'};
 const initial={requestId,status:'RUNNING',stage:'CLAIMED'};
 const projected=projectWatchdog6199OutcomeReadonly({...base,journal:initial});
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.installJournal.status,'RUNNING');
 assert.equal(projected.installJournal.code,'INSTALLER_RUNNING');
 assert.equal(projected.installJournal.stage,'CLAIMED');
 assert.equal(projected.installJournal.at,null);
 assert.equal(projected.installSuccessProven,false);
 assert.equal(projected.automaticRetryAllowed,false);
});

test('fixed #6199 RUNNING journal validates identity, optional fields and actual installer phases',()=>{
 const requestId='61280000-0000-4000-8000-202612070001';
 const base={ledgerFileState:'ABSENT',journalFileState:'READ',
  receiverFileState:'ABSENT',lockOwnerFileState:'ABSENT',recoveryMarkerFileState:'ABSENT'};
 const laterRunning={requestId,status:'RUNNING',stage:'ROTATION_REQUESTED',
  schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',
  sourceSha:'3fba859d360d46610337cd93a993d907a0e9d7ee',
  code:'INSTALL_GUARDIAN_ROTATION_REQUESTED',at:'2026-12-06T15:12:00.000Z'};
 const projected=projectWatchdog6199OutcomeReadonly({...base,journal:laterRunning});
 assert.equal(projected.status,'READ_ONLY_OBSERVED');
 assert.equal(projected.installJournal.status,'RUNNING');
 assert.equal(projected.installJournal.code,'INSTALL_GUARDIAN_ROTATION_REQUESTED');
 assert.equal(projected.installJournal.stage,'ROTATION_REQUESTED');
 assert.equal(projected.installJournal.at,'2026-12-06T15:12:00.000Z');
 for(const journal of [
  {...laterRunning,stage:'EXECUTE_ARBITRARY_COMMAND'},
  {...laterRunning,requestId:'61280000-0000-4000-8000-202612060001'},
  {...laterRunning,sourceSha:'a'.repeat(40)},
  {...laterRunning,schema:'UNEXPECTED_SCHEMA'},
  {...laterRunning,at:'not-a-timestamp'}
 ]){
  const rejected=projectWatchdog6199OutcomeReadonly({...base,journal});
  assert.equal(rejected.status,'STATE_UNKNOWN');
  assert.equal(rejected.code,'WATCHDOG_6199_JOURNAL_IDENTITY_INVALID');
 }
});

test('fixed #6199 terminal journal still requires exact source, code, schema and timestamp',()=>{
 const base={ledgerFileState:'ABSENT',journalFileState:'READ',
  receiverFileState:'ABSENT',lockOwnerFileState:'ABSENT',recoveryMarkerFileState:'ABSENT'};
 const terminal={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',
  requestId:'61280000-0000-4000-8000-202612070001',
  sourceSha:'3fba859d360d46610337cd93a993d907a0e9d7ee',
  status:'PASS',code:'INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED',
  stage:'HEALTHY_AFTER_RELEASE',at:'2026-12-06T15:40:00.000Z'};
 const proven=projectWatchdog6199OutcomeReadonly({...base,journal:terminal});
 assert.equal(proven.installJournal.status,'SUCCEEDED');
 assert.equal(proven.installSuccessProven,true);
 for(const journal of [
  {...terminal,sourceSha:'a'.repeat(40)},
  {...terminal,code:'UNSAFE CODE'},
  {...terminal,schema:'UNEXPECTED_SCHEMA'},
  {...terminal,at:'invalid'}
 ]){
  const rejected=projectWatchdog6199OutcomeReadonly({...base,journal});
  assert.equal(rejected.status,'STATE_UNKNOWN');
 }
});

test('active Task action fingerprint probe is fixed, operating-only, and rejects caller-selected tasks',()=>{
 const e=event(),raw=JSON.parse(e.issue.body);
 const scoped={...e,issue:{...e.issue,body:JSON.stringify({...raw,
  probe:'active-task-action-fingerprints-readonly'})}};
 const admitted=authenticateProcess(scoped,env,'operating');
 assert.equal(admitted.activeTaskActionFingerprints,true);
 assert.throws(()=>authenticateProcess(scoped,env,'handoff'));
 for(const extra of [
  {taskName:'ZGMINI-PC-Local-Core'},
  {path:'E:/private/secret.mjs'},
  {command:'arbitrary.exe'},
  {probe:'active-task-action-fingerprints-readonly;cmd'}
 ]){
  assert.throws(()=>authenticateProcess({...scoped,issue:{...scoped.issue,
   body:JSON.stringify({...raw,probe:'active-task-action-fingerprints-readonly',...extra})}},env,'operating'));
 }
});

test('R3 existing watchdog A reports matching fixed recovery component hashes without changing legacy status',()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-r3-components-'));
 const hash=b=>createHash('sha256').update(b).digest('hex');
 try{
  const source='// watchdog fixture source',module='// recovery fixture source',verifier='// verifier fixture source';
  fs.writeFileSync(path.join(home,'runner-watchdog.mjs'),source);
  fs.writeFileSync(path.join(home,'independent-recovery-lane.mjs'),module);
  fs.writeFileSync(path.join(home,'public-controller-tree-readonly.mjs'),verifier);
  const manifest={sha256:hash(source),scope:'RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1',
   recoveryLane:{sha256:hash(module),runtimeVerifierSha256:hash(verifier)}};
  fs.writeFileSync(path.join(home,'INSTALL.json'),JSON.stringify(manifest));
  const result=inspectR3WatchdogPreimageReadonly({watchdogHome:home});
  assert.equal(result.status,'PASS');
  assert.deepEqual(result.recoveryComponents,{status:'MATCH',moduleSha256:hash(module),verifierSha256:hash(verifier)});
  assert.match(toText({watchdogR3Preimage:result}),new RegExp(hash(module)));
  fs.writeFileSync(path.join(home,'independent-recovery-lane.mjs'),module+' changed');
  const drift=inspectR3WatchdogPreimageReadonly({watchdogHome:home});
  assert.equal(drift.status,'PASS');assert.equal(drift.recoveryComponents.status,'UNVERIFIED');
  assert.equal(drift.recoveryComponents.moduleSha256,null);
  fs.rmSync(path.join(home,'public-controller-tree-readonly.mjs'));
  assert.equal(inspectR3WatchdogPreimageReadonly({watchdogHome:home}).status,'PASS');
 }finally{fs.rmSync(home,{recursive:true,force:true});}
});

import {inspect6622RecoveryCheckpointReadonly} from '../tools/pc-process-inventory-readonly.mjs';
test('6622 fixed readback distinguishes pre-claim absence from staged original without effect',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-6622-'));
 try{
  const target='88e589fa5ef5bbe89afeb98e5a1552972ed7e1e9',spec='fc81c9bf7f3497e5928b63ae273ae5ec8dccadc18e1d168f2d8a13151a95c97a';
  const claim=path.join(root,'recovery-lane-install','claim-'+target);
  const initial=inspect6622RecoveryCheckpointReadonly({root,maintenance:root});
  assert.equal(initial.claimDirectory,'ABSENT');assert.equal(initial.installResult,'ABSENT');
  fs.mkdirSync(claim,{recursive:true});
  fs.writeFileSync(path.join(claim,'result.json'),JSON.stringify({sourceSha:target,sourceMainSpecSha256:spec,status:'PREPARED',code:'RECOVERY_INSTALL_TEST_FAILURE',private:'DO_NOT_PUBLISH'}));
  const observed=inspect6622RecoveryCheckpointReadonly({root,maintenance:root});
  assert.equal(observed.installResult,'PREPARED');assert.equal(observed.installCode,'RECOVERY_INSTALL_TEST_FAILURE');
  assert.equal(observed.operationalWrites,0);assert.ok(!JSON.stringify(observed).includes('DO_NOT_PUBLISH'));
  fs.writeFileSync(path.join(claim,'result.json'),JSON.stringify({sourceSha:target,status:'PASS'}));
  assert.equal(inspect6622RecoveryCheckpointReadonly({root,maintenance:root}).installResult,'UNVERIFIED');
  const original=event('operating'),body=JSON.parse(original.issue.body);
  const requested={...original,issue:{...original.issue,body:JSON.stringify({...body,probe:'watchdog-6622-checkpoint-readonly'})}};
  assert.equal(authenticateProcess(requested,env,'operating').watchdog6622CheckpointReadonly,true);
  assert.throws(()=>authenticateProcess(requested,env,'handoff'));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

import {inspect6639RecoveryCheckpointReadonly} from '../tools/pc-process-inventory-readonly.mjs';
test('6639 fixed checkpoint reads only original staged installer diagnostic and rejects mismatched source',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-6639-'));
 try{
  const target='6ea859e219a6b4915cf3ee99c862eeb668513a50',request='pc-63900000-6637-4cde-8fab-202612100005';
  const stage=path.join(root,'recovery-lane','sources',request);
  fs.mkdirSync(path.join(stage,'tools'),{recursive:true});
  const initial=inspect6639RecoveryCheckpointReadonly({root,maintenance:root});
  assert.equal(initial.scope,'FIXED_6639_READ_ONLY');assert.equal(initial.installerDiagnostic.state,'ABSENT');
  fs.writeFileSync(path.join(stage,'tools','install-recovery-lane.mjs'),'different bytes');
  fs.writeFileSync(path.join(stage,'recovery-installer-exit.json'),JSON.stringify({schema:'ZGMINI_RECOVERY_INSTALL_EXIT_V1',sourceSha:target,stage:'OPERATOR_ANCESTRY',status:'AUTOMATION_BLOCKED',exitCode:2,code:'RECOVERY_INSTALL_OPERATOR_UNVERIFIED',at:new Date().toISOString(),private:'DO_NOT_PUBLISH'}));
  const observed=inspect6639RecoveryCheckpointReadonly({root,maintenance:root});
  assert.equal(observed.stagedInstaller,'MISMATCH');assert.equal(observed.installerDiagnostic.state,'UNVERIFIED');
  assert.ok(!JSON.stringify(observed).includes('DO_NOT_PUBLISH'));
  const original=event('operating'),body=JSON.parse(original.issue.body);
  const requested={...original,issue:{...original.issue,body:JSON.stringify({...body,probe:'watchdog-6639-checkpoint-readonly'})}};
  assert.equal(authenticateProcess(requested,env,'operating').watchdog6639CheckpointReadonly,true);
  assert.throws(()=>authenticateProcess(requested,env,'handoff'));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

import {inspect6649RecoveryCheckpointReadonly} from '../tools/pc-process-inventory-readonly.mjs';
test('6649 exact checkpoint reads original installer exit and leaves previous probes unchanged',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-6649-'));
 try{
  const request='pc-63900000-6648-4cde-8fab-202612100007';
  const stage=path.join(root,'recovery-lane','sources',request);
  fs.mkdirSync(path.join(stage,'tools'),{recursive:true});
  assert.equal(inspect6649RecoveryCheckpointReadonly({root,maintenance:root}).installerDiagnostic.state,'ABSENT');
  const source=fs.readFileSync(new URL('./fixtures/recovery-installer-6649.txt',import.meta.url));
  fs.writeFileSync(path.join(stage,'tools','install-recovery-lane.mjs'),source);
  fs.writeFileSync(path.join(stage,'recovery-installer-exit.json'),JSON.stringify({schema:'ZGMINI_RECOVERY_INSTALL_EXIT_V1',sourceSha:'66ce801245853f602ad33f12017b09d31baf77ae',stage:'OPERATOR_ANCESTRY',status:'AUTOMATION_BLOCKED',exitCode:2,code:'RECOVERY_INSTALL_AUTOMATIC_ORIGIN_UNVERIFIED',at:new Date().toISOString(),private:'DO_NOT_PUBLISH'}));
  const result=inspect6649RecoveryCheckpointReadonly({root,maintenance:root});
  assert.equal(result.scope,'FIXED_6649_READ_ONLY');
  assert.equal(result.stagedInstaller,'MATCH');
  assert.equal(result.installerDiagnostic.state,'VERIFIED');
  assert.equal(result.installerDiagnostic.code,'RECOVERY_INSTALL_AUTOMATIC_ORIGIN_UNVERIFIED');
  assert.ok(!JSON.stringify(result).includes('DO_NOT_PUBLISH'));
  const original=event('operating'),body=JSON.parse(original.issue.body);
  const requested={...original,issue:{...original.issue,body:JSON.stringify({...body,probe:'watchdog-6649-checkpoint-readonly'})}};
  assert.equal(authenticateProcess(requested,env,'operating').watchdog6649CheckpointReadonly,true);
  assert.throws(()=>authenticateProcess(requested,env,'handoff'));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

import {inspect6661RecoveryCheckpointReadonly} from '../tools/pc-process-inventory-readonly.mjs';
test('6661 original receipt is scoped to approved installer bytes, bounded errors and the exact operating probe',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-6661-'));
 try{
  const request='pc-63900000-6657-4cde-8fab-202612100009',target='61e773de508c39f85a9bd07b8e59c71eb01dece0';
  const stage=path.join(root,'recovery-lane','sources',request);
  fs.mkdirSync(path.join(stage,'tools'),{recursive:true});
  assert.equal(inspect6661RecoveryCheckpointReadonly({root,maintenance:root}).installerDiagnostic.state,'ABSENT');
  const bytes=fs.readFileSync(new URL('./fixtures/recovery-installer-6661.txt',import.meta.url));
  const file=path.join(stage,'tools','install-recovery-lane.mjs');
  fs.writeFileSync(file,bytes);
  fs.writeFileSync(path.join(stage,'recovery-installer-exit.json'),JSON.stringify({schema:'ZGMINI_RECOVERY_INSTALL_EXIT_V1',sourceSha:target,stage:'OPERATOR_ANCESTRY',status:'AUTOMATION_BLOCKED',exitCode:2,code:'RECOVERY_INSTALL_GH_USER_FAILED',childExitCode:1,at:new Date().toISOString(),private:'DO_NOT_PUBLISH'}));
  const result=inspect6661RecoveryCheckpointReadonly({root,maintenance:root});
  assert.equal(result.scope,'FIXED_6661_READ_ONLY');
  assert.equal(result.stagedInstaller,'MATCH');
  assert.deepEqual(result.installerDiagnostic,{state:'VERIFIED',stage:'OPERATOR_ANCESTRY',code:'RECOVERY_INSTALL_GH_USER_FAILED',exitCode:2,childExitCode:1});
  assert.ok(!JSON.stringify(result).includes('DO_NOT_PUBLISH'));
  fs.appendFileSync(file,'changed');
  assert.equal(inspect6661RecoveryCheckpointReadonly({root,maintenance:root}).installerDiagnostic.state,'UNVERIFIED');
  const original=event('operating'),body=JSON.parse(original.issue.body);
  const requested={...original,issue:{...original.issue,body:JSON.stringify({...body,probe:'watchdog-6661-checkpoint-readonly'})}};
  assert.equal(authenticateProcess(requested,env,'operating').watchdog6661CheckpointReadonly,true);
  assert.throws(()=>authenticateProcess(requested,env,'handoff'));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});


test('Growth public D1/API probe is a distinct fixed operating A scope',()=>{
 const e=event(),raw=JSON.parse(e.issue.body),probe='growth-public-v2-readonly';
 const request=(extra={})=>({...e,issue:{...e.issue,body:JSON.stringify({...raw,probe,...extra})}});
 const ctx=authenticateProcess(request(),env,'operating');
 assert.equal(ctx.growthPublicV2Readonly,true);
 assert.equal(ctx.w01PublicV2Readonly,undefined);
 assert.throws(()=>authenticateProcess(request(),env,'handoff'));
 for(const extra of [
  {path:'E:/private/secret'}, {sql:'SELECT *'}, {url:'https://attacker.invalid'},
  {table:'private_table'}, {probe:probe+';cmd'}
 ]) assert.throws(()=>authenticateProcess(request(extra),env,'operating'));
 const legacy=request({probe:'w01-public-v2-readonly'});
 assert.equal(authenticateProcess(legacy,env,'operating').w01PublicV2Readonly,true);
 assert.equal(authenticateProcess(legacy,env,'operating').growthPublicV2Readonly,undefined);
});

 test('8503 standby projection preserves unknown and bounded readiness',async()=>{
 const {projectStandbyReadiness}=await import('../tools/pc-process-inventory-readonly.mjs');
 assert.equal(projectStandbyReadiness(null).standbyReadyCount,null);
 const out=projectStandbyReadiness({fresh:true,processAlive:true,receiverPidMatches:true,standbyRole:'READY',secondStandbyRole:'READY',standbyReadyCount:2,standbyPairReadyAtObservation:true,standbyPid:123,nonce:'secret'});
 assert.equal(out.standbyReadyCount,2);assert.equal(out.standbyPairReadyAtObservation,true);
 assert.equal(Object.hasOwn(out,'standbyPid'),false);assert.equal(Object.hasOwn(out,'nonce'),false);
 assert.equal(projectStandbyReadiness({standbyReadyCount:3,standbyRole:'invalid'}).standbyReadyCount,null);
 assert.equal(projectStandbyReadiness({standbyReadyCount:0}).standbyReadyCount,0);
 });

test('8503 standby predicate projection preserves false and unknown without raw identifiers',async()=>{
 const {projectStandbyReadiness}=await import('../tools/pc-process-inventory-readonly.mjs');
 const p=projectStandbyReadiness({standbyPredicates:{firstAlive:false,secondAlive:true,firstPidValid:true,nonce:'secret',receiverIdentityMatches:'true'}}).standbyPredicates;
 assert.equal(p.firstAlive,false);assert.equal(p.secondAlive,true);assert.equal(p.receiverIdentityMatches,null);assert.equal(p.watchdogHealthy,null);assert.equal(Object.hasOwn(p,'nonce'),false);
});

test('8503 watchdog state and inhibition projection remains bounded',async()=>{
 const {projectStandbyReadiness}=await import('../tools/pc-process-inventory-readonly.mjs');
 const p=projectStandbyReadiness({state:'PAUSED',controllerDrain:true,watchdogPause:false,blockedCode:'BAD value'});
 assert.equal(p.state,'PAUSED');assert.equal(p.blockedCode,null);assert.equal(p.inhibitors.controllerDrain,true);assert.equal(p.inhibitors.watchdogPause,false);assert.equal(p.inhibitors.guardianStop,null);
 assert.equal(projectStandbyReadiness({state:'BLOCKED',blockedCode:'CONTROLLER_TRANSITION_ACTIVE'}).blockedCode,'CONTROLLER_TRANSITION_ACTIVE');
});

 test('8503 lease projection bounds identity and never exports raw identifiers',async()=>{
 const {projectStandbyReadiness}=await import('../tools/pc-process-inventory-readonly.mjs');
 const p=projectStandbyReadiness({leaseEvidence:{count:2,entries:[{identitySha256:'a'.repeat(64),processAlive:false,terminalMatch:true,pid:123,nonce:'secret'},{identitySha256:'raw-name'}]}});
 assert.deepEqual(p.leaseEvidence,{count:2,entries:[{identitySha256:'a'.repeat(64),processAlive:false,terminalMatch:true}]});
 });
