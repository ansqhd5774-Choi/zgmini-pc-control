import {nativeCoreForDataRoot,readNativeCoreSnapshotSync} from './core-native-readonly.mjs';
import {compareSelectedNativeReleaseReadonly} from './native-release-comparison-readonly.mjs';
import {projectComparisonReport} from './native-release-comparison-report.mjs';
import {inspectCorePublicationFailureReadonly} from './core-publication-failure-readonly.mjs';
import {coreSourceContextForDataRoot,coreRecordSourceBinding,publicTechnicalCode} from './core-source-context.mjs';
import {inspectW06FixedReceiptsReadonly} from './w06-fixed-receipt-readonly.mjs';
import {inspectProcessInventoryReadonly,inspectServiceTaskInventoryReadonly} from './process-inventory-readonly.mjs';
import {inspectClineCommunicationReadonly} from './cline-communication-readonly.mjs';
import {runClineFixedCommunication} from './cline-fixed-communication.mjs';
import {inspectPolicyCas} from './policy-cas-readonly.mjs';
import {inspectS64069ReconciliationReadonly} from './s6-journal-readonly.mjs';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {execFileSync,spawn,spawnSync} from 'node:child_process';import {TextDecoder} from 'node:util';import {need,digest,writeJson} from './common.mjs';
import {waitForMemoryAdmission} from './memory-admission.mjs';
import {inspectFearGreedArchive} from './fear-greed-archive-readonly.mjs';
import {inspectCnnPublicReadback} from './cnn-public-d1-api-readback-readonly.mjs';
import {inspectPcSource} from './pc-source-readonly.mjs';
import {inspectWriterInstallPreimage} from './writer-install-preimage-readonly.mjs';
import {inspectWriterPublicationEvidence} from './writer-publication-evidence-readonly.mjs';
import {inspectEmploymentR6D1Readback} from './employment-r6-d1-readback-readonly.mjs';
import {inspectMarketRegimeAnnualD1} from './market-regime-2525-annual-d1-readonly.mjs';
import {inspectR54PublicReadback} from './market-r54-d1-api-readback-readonly.mjs';
import {inspectW05FiveKeyD1ApiReadback} from './w05-five-key-d1-api-readback-readonly.mjs';
import {inspectIonqD1Readback} from './ionq-d1-readback-readonly.mjs';
import {inspectEarningsQfrSnapshot} from './earnings-qfr-snapshot-readonly.mjs';
import {inspectSecDirectoryD1Readback} from './sec-directory-d1-readback-readonly.mjs';
import {inspectConsumptionR5D1Api} from './consumption-r5-d1-api-readback-readonly.mjs';
import {inspectW05CloudflareActive} from './w05-cloudflare-deployment-readonly.mjs';
import {inspectW05BuildActiveParity} from './w05-build-active-version-parity.mjs';
import {inspectW05CloudflareRum} from './w05-cloudflare-rum-readonly.mjs';
import {inspectInflation7D1Readback} from './inflation7-d1-readback-readonly.mjs';
import {inspectInflation19D1Readback} from './inflation19-d1-readback-readonly.mjs';
import {inspectCoreRuntimeSource} from './core-runtime-source-readonly.mjs';
import {readLegacyCoreInvocationProof,projectLegacyCoreInvocationProof} from './legacy-core-invocation-readonly.mjs';
import {observeInflationCoreLock} from './inflation-core-lock-observation-readonly.mjs';
import {inspectInflationEvent129Once} from './inflation-event129-evidence-readonly.mjs';
import {inspectWriterB1063Recovery} from './writer-b-1063-recovery-readonly.mjs';
import {inspectSharedResourceReleaseReadonly} from './shared-resource-release-readonly.mjs';
import {inspectPcSourceOrigin} from './pc-source-origin-readonly.mjs';
import {inspectR54SixFileInventory} from './r54-sixfile-inventory-readonly.mjs';
import {inspectR54RuntimeBinding} from './r54-runtime-binding-readonly.mjs';
import {inspectR47TaskActionReadonly} from './theme-r47-task-action-readonly.mjs';
import {inspectR17Windows,R17_PATCH_TEXT} from './us-breadth-r17-preflight.mjs';
import {inspectUsBreadthR17Runtime} from './us-breadth-r17-runtime-readonly.mjs';
import {inspectUsBreadthR2PrivateReadonly} from './us-breadth-r2-private-readonly.mjs';
import {inspectR17PostCancel,ONE_SHOT_DIAGNOSTIC_ID} from './r17-268-postcancel-readonly.mjs';
import {inspectER1SavedInput} from './market-calendar-er1-saved-readonly.mjs';
import {inspectInflationCausalSaved} from './inflation-causal-saved-readonly.mjs';
import {inspectDeltaR44CheckpointEvidence} from './market-calendar-r44-runtime-readonly.mjs';
import {inspectR44ExistingInputAudit} from './market-calendar-r44-input-audit-readonly.mjs';
import {inspectR44ProductionReadonly} from './market-calendar-r44-production-readonly.mjs';
import {inspectER1NovemberAvailability} from './market-calendar-er1-nov30-availability-readonly.mjs';
import {inspectAssetR10Publication} from './asset-r10-publication-readonly.mjs';
import {inspectAssetR10SourceBytes} from './asset-r10-source-readonly.mjs';
import {inspectD05LineageReadonly,summarizeD05LineageOperation} from './d05-lineage-readonly.mjs';
import {inspectSectorR3DatedLedger} from './sector-r3-dated-ledger-readonly.mjs';
import {inspectSectorR3D1ApiReadback} from './sector-r3-d1-api-readback-readonly.mjs';
import {verifyRotationPublicApi} from './sector-rotation-r2-api-readonly.mjs';
import {inspectReleaseCalendarRuntime} from './release-calendar-runtime-readonly.mjs';
import {inspectSourceInventory} from './source-inventory-runtime-readonly.mjs';
import {inspectCompanyUniverseSources} from './company-universe-sources-readonly.mjs';
import {inspectProviderActivity} from './provider-activity-runtime-readonly.mjs';
import {inspectThemeL7RuntimeReadonly} from './theme-l7-runtime-readonly.mjs';
import {inspectNineR32RawCoverage} from './theme-nine-r32-raw-coverage-readonly.mjs';
import {inspectA401Private23} from './inflation-a401-private23-readonly.mjs';
import {inspectA407IntegrityReadonly} from './inflation-a407-integrity-readonly.mjs';
import {inspectInflation19RuntimeReadonly} from './inflation19-runtime-readonly.mjs';
import {inspectInflationR2LocalReadonly} from './inflation-r2-local-readonly.mjs';
import {inspectInflationR2D1Readback} from './inflation-r2-d1-readback-readonly.mjs';
import {inspectInflationCensusM3ArchivedHeaders} from './inflation-census-m3-archived-headers-readonly.mjs';
import {inspectInflationCandidatesRuntimeReadonly} from './inflation-candidates-runtime-readonly.mjs';
import {inspectEmploymentR6Candidate} from './employment-r6-candidate-readonly.mjs';
import {inspectEmploymentR6HostCas} from './employment-r6-host-cas-readonly.mjs';
import {inspectEmploymentR6WalMemoryPreflight} from './employment-r6-wal-memory-readonly.mjs';
import {inspectEmploymentR6CollectionEvidence,R6_READONLY_STAGES} from './employment-r6-collection-evidence-readonly.mjs';
import {inspectEmploymentR6RawRunLight} from './employment-r6-raw-run-attestation-readonly.mjs';
import {inspectBeaMfgArchiveReadonly} from './earnings-bea-mfg-archive-readonly.mjs';
import {inspectBeaUnitArchiveReadonly} from './earnings-bea-unit-archive-readonly.mjs';
import {inspectBeaNipaCaptureReadonly} from './earnings-bea-nipa-capture-readonly.mjs';
import {runW05ServiceStoredReadonly} from './w05-wpsfd42-service-readonly.mjs';
// Fixed Public A candidate: read-only, bounded, no dynamic paths or private output.
// A source PR or Workflow success does NOT install or authorize this operation.
const PINNED_CONTROLLER_EXECUTION_FILES=Object.freeze([
 'controller/common.mjs','controller/engine.mjs'
]);

// Return only fixed Controller execution-file hashes and their equality with
// the already trusted host.json pins. This does not read or return file text.
export function inspectPinnedControllerFileEvidence({
 filesystem=fs,controlRoot='E:/ZGmini/automation/pc-control',host=null
}={}){
 const files={};
 let complete=true;
 for(const relativePath of PINNED_CONTROLLER_EXECUTION_FILES){
  const pinnedSha256=host?.controllerFiles?.[relativePath];
  if(typeof pinnedSha256!=='string'||!/^[a-f0-9]{64}$/.test(pinnedSha256)){
   files[relativePath]={status:'PIN_UNAVAILABLE'};
   complete=false;
   continue;
  }
  const file=path.join(controlRoot,...relativePath.split('/'));
  try{
   const parent=filesystem.lstatSync(path.dirname(file));
   const before=filesystem.lstatSync(file);
   if(!parent.isDirectory()||parent.isSymbolicLink()||
      !before.isFile()||before.isSymbolicLink()||before.nlink!==1||
      !Number.isSafeInteger(before.size)||before.size<1||before.size>2_000_000){
    files[relativePath]={status:'FILE_UNSAFE'};
    complete=false;
    continue;
   }
   const bytes=filesystem.readFileSync(file);
   const length=Buffer.isBuffer(bytes)?bytes.length:
    typeof bytes==='string'?Buffer.byteLength(bytes):null;
   const after=filesystem.lstatSync(file);
   const stable=after.isFile()&&!after.isSymbolicLink()&&after.nlink===1&&
    after.size===before.size&&length===before.size&&
    after.mtimeMs===before.mtimeMs&&after.ino===before.ino&&after.dev===before.dev;
   if(!stable){
    files[relativePath]={status:'READBACK_CHANGED'};
    complete=false;
    continue;
   }
   const actualSha256=digest(bytes);
   const matchesPin=actualSha256===pinnedSha256;
   files[relativePath]={status:matchesPin?'VERIFIED':'PIN_MISMATCH',
    pinnedSha256,actualSha256,matchesPin};
   if(!matchesPin)complete=false;
  }catch{
   files[relativePath]={status:'READ_UNAVAILABLE'};
   complete=false;
  }
 }
 return {status:complete?'VERIFIED':'UNVERIFIED',files};
}

export function inspectControllerOperatingAuditReadonly({
 filesystem=fs,now=Date.now,pidAlive=pid=>{
  try{process.kill(pid,0);return true;}catch{return null;}
 },controlRoot='E:/ZGmini/automation/pc-control',
 watchdogRoot='E:/ZGmini/automation/pc-watchdog'
}={}){
 const safeRead=(file,maxBytes=131072)=>{
  try{
   const st=filesystem.lstatSync(file);
   if(!st.isFile()||st.isSymbolicLink()||st.size<2||st.size>maxBytes)return null;
   const obj=JSON.parse(filesystem.readFileSync(file,'utf8'));
   return obj&&typeof obj==='object'&&!Array.isArray(obj)?obj:null;
  }catch{return null;}
 };
 const pid=n=>Number.isSafeInteger(n)&&n>0?n:null;
 const iso=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)&&
  Number.isFinite(Date.parse(s))&&new Date(Date.parse(s)).toISOString()===s?Date.parse(s):null;
 const fresh=(s,limit)=>{
  const at=iso(s),clock=now();
  return at!==null&&Number.isFinite(clock)&&clock>=at&&clock-at<limit;
 };
 const alive=n=>pid(n)!==null&&pidAlive(n)===true;
 const wd=safeRead(path.join(watchdogRoot,'STATUS.json'),16384);
 const wdOwner=safeRead(path.join(watchdogRoot,'receiver','owner.json'),4096);
 // Publish only bounded lifecycle timestamps and identity agreement. Never
 // return the private PID, nonce, path, command line or raw owner record.
 const watchdogLeaseCreatedMs=iso(wdOwner?.at);
 const watchdogStatusMs=iso(wd?.at);
 const watchdogOwnerPid=pid(wdOwner?.pid);
 const watchdogStatusPid=pid(wd?.pid);
 const watchdogLeaseCreatedAt=watchdogLeaseCreatedMs===null?null:new Date(watchdogLeaseCreatedMs).toISOString();
 const watchdogStatusAt=watchdogStatusMs===null?null:new Date(watchdogStatusMs).toISOString();
 const watchdogLeasePidMatchesStatus=watchdogOwnerPid!==null&&watchdogStatusPid!==null&&
  watchdogOwnerPid===watchdogStatusPid;
 const watchdogLeaseOwnerAlive=watchdogOwnerPid===null?null:pidAlive(watchdogOwnerPid)===true;
 const supervisor=safeRead(path.join(controlRoot,'SUPERVISOR_STATUS.json'),32768);
 const supOwner=safeRead(path.join(controlRoot,'leases','supervisor','owner.json'),4096);
 const host=safeRead(path.join(controlRoot,'host.json'),32768);
 const controllerFileEvidence=inspectPinnedControllerFileEvidence({filesystem,controlRoot,host});
 const wdHealthy=wd?.state==='HEALTHY'&&fresh(wd?.at,120000)&&
  pid(wd?.pid)!==null&&wd.pid===wdOwner?.pid&&alive(wd.pid);
 const first=pid(wd?.standbyPid),second=pid(wd?.secondStandbyPid);
 const pairReady=wdHealthy&&wd.standbyRole==='READY'&&
  wd.secondStandbyRole==='READY'&&wd.standbyReadyCount===2&&
  first!==null&&second!==null&&first!==second&&
  first!==wd.pid&&second!==wd.pid&&alive(first)&&alive(second);
 const children=supervisor?.children;
 const supervisorReady=fresh(supervisor?.at,45000)&&
  typeof supOwner?.nonce==='string'&&supOwner.nonce.length>0&&
  pid(supervisor?.pid)!==null&&supervisor.pid===supOwner.pid&&
  alive(supervisor.pid)&&supervisor?.sourceSha===host?.controllerSourceSha&&
  /^[a-f0-9]{40}$/.test(host?.controllerSourceSha??'')&&
  supervisor.mode==='LISTENING'&&Array.isArray(children)&&children.length===6&&
  Array.from({length:6},(_,i)=>i+1).every(seat=>{
   const same=children.filter(c=>c?.seat===seat);
   return same.length===1&&same[0].alive===true&&alive(same[0].pid);
  })&&wd?.supervisorPid===supervisor.pid&&iso(wd?.heartbeatAt)!==null&&
  Math.abs(Date.parse(wd.heartbeatAt)-Date.parse(supervisor.at))<45000;
 const targets=[
  ['postcheck','pc-update-3f1c0413-37dd-4b44-900e-75c709d492ff-postcheck',
   'core-status','run-46051863226-1-seat-6'],
  ['smoke','pc-stage5-4263-recovery-smoke-20261128-01',
   'runner-smoke','run-46052065337-1-seat-6']
 ];
 const original={};
 for(const [key,requestId,operation,jobId] of targets){
  const ledger=safeRead(path.join(controlRoot,'ledger',requestId+'.json'));
  const report=ledger?.report;
  original[key]=Boolean(/^[a-f0-9]{64}$/.test(ledger?.payloadSha??'')&&
   report?.schema==='ZGMINI_PC_RESULT_V1'&&report.requestId===requestId&&
   report.operation===operation&&report.jobId===jobId&&report.seat===6&&
   report.status==='PASS'&&report.firstFail===null&&
   report.protectedStateUnchanged===true&&report.reused!==true&&
   /^[A-Z0-9_]{1,96}$/.test(report.code??'')&&
   report.actualExecutionSha==='555f95708984580cd7d5a0fd05a80b718e867710');
 }
 const complete=pairReady&&supervisorReady&&original.postcheck&&original.smoke;
 return {status:complete?'PASS':'STATE_UNKNOWN',
  code:complete?'OPERATING_AUDIT_READONLY_VERIFIED':'OPERATING_AUDIT_EVIDENCE_INCOMPLETE',
  evidenceScope:'FIXED_LOCAL_SNAPSHOT_NO_PUBLIC_RAW_LEDGER',
  watchdogReady:wdHealthy,standbyPairReady:pairReady,
  watchdogLeaseCreatedAt,watchdogStatusAt,watchdogLeasePidMatchesStatus,
  watchdogLeaseOwnerAlive,
  supervisorVerified:supervisorReady,
  localPostcheckLedgerVerified:original.postcheck,
  localRunnerSmokeLedgerVerified:original.smoke,
  controllerFileEvidence,
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
}
const activeTasks=['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'];
// Fixed, non-sensitive stage values for diagnosing a confirmed core-status Worker timeout.
// No raw checkpoint contents, machine paths, PIDs, or task XML leave the job workspace.
export const CORE_STATUS_STAGES=Object.freeze([
 'CORE_STATUS_ENTERED','CORE_LOCK_READ','CORE_CHECKPOINT_CYCLE',
 'CORE_CHECKPOINT_COLLECTION','CORE_CHECKPOINT_WRITER','CORE_CONFIG',
 'CORE_TASK_HASHES','CORE_STATUS_DONE'
]);
const retiredIranTask='ZGMINI-PC-Iran-Progress-R13';
const taskNotFound=text=>/cannot find the file|cannot find the specified|does not exist|지정.*(?:파일|작업|경로).*찾을 수 없|찾을 수 없.*(?:파일|작업|경로)/i.test(text);
const decodeTaskOutput=bytes=>new TextDecoder('euc-kr').decode(bytes);
export function attestRetiredIranAbsence({exact,inventory}){
 // Never treat a bare nonzero schtasks exit as evidence of absence:
 // access denial, scheduler failures, and name drift must remain blocking.
 need(exact&&!exact.error&&!exact.signal,'RETIRED_IRAN_QUERY_UNCERTAIN');
 need(exact.status!==0,'RETIRED_IRAN_UNEXPECTEDLY_ACTIVE');
 need(exact.status===1&&taskNotFound(decodeTaskOutput(exact.stderr??Buffer.alloc(0))),
  'RETIRED_IRAN_QUERY_UNCERTAIN');
 // Preserve the existing fail-closed code while distinguishing a failed
 // scheduler command from a successful command with an unparseable inventory.
 const inventoryError=probeReason=>Object.assign(
  new Error('RETIRED_IRAN_INVENTORY_UNAVAILABLE'),
  {code:'RETIRED_IRAN_INVENTORY_UNAVAILABLE',probeReason});
 if(!inventory||inventory.error||inventory.signal||inventory.status!==0)
  throw inventoryError('SCHTASKS_INVENTORY_COMMAND_FAILED');
 const names=decodeTaskOutput(inventory.stdout??Buffer.alloc(0)).split(/\r?\n/)
  .map(line=>line.match(/^\s*"([^"]+)"\s*,/)?.[1]??null).filter(Boolean);
 if(names.length===0)throw inventoryError('SCHTASKS_INVENTORY_EMPTY_PARSE');
 need(!names.some(name=>/ZGMINI-PC-Iran/i.test(name)),'RETIRED_IRAN_UNEXPECTEDLY_ACTIVE');
 return 'APPROVED_RETIRED_ABSENT';
}
export function nativeRetiredIranEvidence(){
 const schtasks=path.join(process.env.SystemRoot||'C:/Windows','System32','schtasks.exe');
 const opt={windowsHide:true,timeout:15000,maxBuffer:4000000};
 return attestRetiredIranAbsence({
  exact:spawnSync(schtasks,['/Query','/TN',retiredIranTask,'/XML'],opt),
  inventory:spawnSync(schtasks,['/Query','/FO','CSV','/NH'],opt)
 });
}
export function protectedState(dataRoot,{queryTask,includeWriterFiles=true,tasks=activeTasks}={}){
 const output={files:{},tasks:{}};
 if(includeWriterFiles)for(const name of ['config.json','quota-runner.cmd','run-local.cmd']){const f=path.join(dataRoot,'pc-writer',name);if(fs.existsSync(f))output.files[name]=digest(fs.readFileSync(f));}
 // Only allowlisted active Core/Korea tasks may be included in an operation-scoped
 // shared-state snapshot. The retired Iran task is intentionally absent and audited only by the
 // explicit Core-status operation, never as a global pre/post execution gate.
 if(queryTask){
  const allowed=new Set(activeTasks);
  for(const task of tasks){
   need(allowed.has(task),'PROTECTED_TASK_SCOPE_NOT_ALLOWED');
   output.tasks[task]=digest(queryTask(task));
  }
 }
 return output;
}
// Project only bounded, non-sensitive R6 status from existing Core/Writer ledgers.
const r6GroupNames=new Set([
 'DOL_UI_WEEKLY_CLAIMS','BLS_EMPLOYMENT_SITUATION','BLS_JOLTS',
 'BLS_ECI','BLS_STATE_MSA','BLS_BED',
]);
const r6Code=value=>typeof value==='string'&&/^[A-Z][A-Z0-9_]{0,99}$/.test(value)?value:null;
const r6Count=value=>Number.isSafeInteger(value)&&value>=0&&value<=100000?value:null;
const r6RowCount=value=>Number.isSafeInteger(value)&&value>=0&&value<=1_000_000?value:null;
const R6_ROW_CHANGE_KEYS=Object.freeze([
 'collectedRows','inserted','revised','noop','rejected','historyRowsAdded',
 'rawSnapshots','rawSnapshotNoops'
]);
const r6Time=value=>typeof value==='string'
 &&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
 &&Number.isFinite(Date.parse(value))
 &&new Date(value).toISOString()===value?value:null;
function r6CollectionProjection(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const rows=(items,planned)=>Array.isArray(items)?items.slice(0,12).flatMap(item=>{
  if(!item||!r6GroupNames.has(item.groupName))return [];
  const status=r6Code(item.status);
  if(!status)return [];
  return [{groupName:item.groupName,status,
   ...(r6Code(item.failureCode)?{failureCode:r6Code(item.failureCode)}:{}),
   ...(!planned&&r6Count(item.providerRequests)!==null?{providerRequests:item.providerRequests}:{}),
   ...(!planned?Object.fromEntries(R6_ROW_CHANGE_KEYS
    .filter(key=>r6RowCount(item[key])!==null).map(key=>[key,item[key]])):{}),
   ...(planned?{due:item.due===true,
    ...Object.fromEntries(['retryAt','releaseAt','collectAt']
     .map(key=>[key,r6Time(item[key])]).filter(([,value])=>value!==null))
   }: {})}];
 }).slice(0,6):[];
 const stored=raw.lastStoredDolRelease;
 const storedRelease=stored&&typeof stored==='object'&&!Array.isArray(stored)
  &&['SUCCESS','PARTIAL','FAIL'].includes(stored.status)
  &&r6Time(stored.completedAt)!==null
  ?{status:stored.status,completedAt:stored.completedAt,
    ...Object.fromEntries(R6_ROW_CHANGE_KEYS.filter(key=>r6RowCount(stored[key])!==null)
      .map(key=>[key,stored[key]]))}:null;
 return {status:r6Code(raw.status),code:r6Code(raw.code),
  providerRequests:r6Count(raw.providerRequests),
  groups:rows(raw.groups,false),plannedGroups:rows(raw.plannedGroups,true),
  ...(storedRelease?{lastStoredDolRelease:storedRelease}:{})};
}
const COLLECTION_REPORT_STATES=new Set([
 'COMPLETE','PARTIAL','FAILED','ERROR','SOURCE_FAILED','COLLECTION_OUTCOME_UNKNOWN'
]);
const COLLECTION_LANES=new Set(['core','korea','cnn-minute']);
const COLLECTION_JOBS=new Set([
 'public-feed','macroCredit','macro','rates','credit','supply','fundFlows',
 'bisDsr','bisTc','earnings','consumption','inflation','employment','growth'
]);
const COLLECTION_FEED_KEYS=new Set(['fear-greed','core-pce']);
const COLLECTION_FEED_STATES=new Set([
 'COMPLETE','PARTIAL','FAILED','SOURCE_FAILED','CACHED','COOLDOWN','SKIPPED'
]);
const COLLECTION_ERROR_NAMES=new Set([
 'Error','TypeError','SyntaxError','RangeError','TimeoutError','AbortError'
]);
const COLLECTION_ERROR_CODES=new Set([
 'ETIMEDOUT','ECONNRESET','ECONNREFUSED','ENOTFOUND','EAI_AGAIN',
 'SQLITE_BUSY','SQLITE_ERROR','ERR_SQLITE_ERROR','ERR_INVALID_ARG_TYPE',
 'ERR_OUT_OF_RANGE','LOCAL_PROVIDER_NETWORK_ERROR',
 'GROWTH_CENSUS_TRANSPORT_FAILED','GROWTH_CENSUS_HTTP_500',
 'GROWTH_CENSUS_HTTP_502','GROWTH_CENSUS_HTTP_503','GROWTH_CENSUS_HTTP_504'
]);
const collectionSafeState=value=>typeof value==='string'&&
 /^[A-Z][A-Z0-9_]{0,79}$/.test(value)&&
 !/(TOKEN|SECRET|PASSWORD|AUTH|URL|CREDENTIAL)/.test(value)?value:null;
const collectionCount=value=>Number.isSafeInteger(value)&&value>=0&&value<=100000?value:null;
const collectionHttpStatus=value=>Number.isInteger(value)&&value>=100&&value<=599?value:null;
function collectionFailureProjection(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const name=COLLECTION_ERROR_NAMES.has(raw.name)?raw.name:null;
 const code=COLLECTION_ERROR_CODES.has(raw.code)?raw.code:null;
 const location=raw.location&&typeof raw.location==='object'&&!Array.isArray(raw.location)
  ?raw.location:null;
 const moduleName=typeof location?.module==='string'&&
  /^(worker|lib|scripts\/pc-writer|scripts\/research)\/[A-Za-z0-9_./-]{1,180}\.(mjs|js|ts)$/.test(location.module)&&
  !location.module.includes('..')?location.module:null;
 const line=Number.isSafeInteger(location?.line)&&location.line>0&&location.line<=100000
  ?location.line:null;
 const column=Number.isSafeInteger(location?.column)&&location.column>0&&location.column<=100000
  ?location.column:null;
 const out={};
 if(name)out.name=name;
 if(code)out.code=code;
 if(moduleName&&line!==null&&column!==null)out.location={module:moduleName,line,column};
 return Object.keys(out).length?out:null;
}
function collectionSourceDiagnosticProjection(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 if(raw.provider==='BLS'){
  const out={provider:'BLS'};
  const attempts=Number.isSafeInteger(raw.attempts)&&raw.attempts>=0&&raw.attempts<=2
   ?raw.attempts:null;
  const httpStatus=collectionHttpStatus(raw.httpStatus);
  if(attempts!==null)out.attempts=attempts;
  if(httpStatus!==null)out.httpStatus=httpStatus;
  if(typeof raw.registered==='boolean')out.registered=raw.registered;
  return out;
 }
 if(raw.provider==='FRED'){
  const out={provider:'FRED'};
  for(const key of ['requested','ready']){
   const value=collectionCount(raw[key]);
   if(value!==null)out[key]=value;
  }
  if(Array.isArray(raw.missing))out.missingCount=Math.min(raw.missing.length,128);
  if(Array.isArray(raw.failed)){
   out.failed=raw.failed.slice(0,12).flatMap(item=>{
    if(!item||typeof item!=='object'||Array.isArray(item))return [];
    const entry={};
    const status=collectionSafeState(item.status);
    const networkCode=COLLECTION_ERROR_CODES.has(item.networkCode)?item.networkCode:null;
    const httpStatus=collectionHttpStatus(item.httpStatus);
    const requestCount=collectionCount(item.requestCount);
    const durationMs=collectionCount(item.durationMs);
    if(status)entry.status=status;
    if(httpStatus!==null)entry.httpStatus=httpStatus;
    if(networkCode)entry.networkCode=networkCode;
    if(requestCount!==null)entry.requestCount=requestCount;
    if(durationMs!==null)entry.durationMs=durationMs;
    return Object.keys(entry).length?[entry]:[];
   });
  }
  return out;
 }
 return null;
}
function collectionCheckpointProjection(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const out={status:COLLECTION_REPORT_STATES.has(raw.status)?raw.status:null};
 if(COLLECTION_LANES.has(raw.lane))out.lane=raw.lane;
 if(COLLECTION_JOBS.has(raw.job))out.job=raw.job;
 const attempted=collectionCount(raw.attempted);
 if(attempted!==null)out.attempted=attempted;
 const at=r6Time(raw.at);
 if(at)out.at=at;
 for(const key of ['reason','phase','sourceStatus']){
  const value=collectionSafeState(raw[key]);
  if(value)out[key]=value;
 }
 if(Array.isArray(raw.feeds)){
  out.feeds=raw.feeds.slice(0,6).flatMap(item=>{
   if(!item||typeof item!=='object'||Array.isArray(item)||
      !COLLECTION_FEED_KEYS.has(item.key)||!COLLECTION_FEED_STATES.has(item.status))return [];
   return [{key:item.key,status:item.status}];
  });
 }
 const failure=collectionFailureProjection(raw.failureDiagnostic);
 if(failure)out.failureDiagnostic=failure;
 const source=collectionSourceDiagnosticProjection(raw.sourceDiagnostic);
 if(source)out.sourceDiagnostic=source;
 const quota=raw.quota&&typeof raw.quota==='object'&&!Array.isArray(raw.quota)?raw.quota:null;
 if(quota){
  const projected={};
  if(quota.mode==='observe'||quota.mode==='enforce')projected.mode=quota.mode;
  for(const key of ['guarded','warnings']){
   const value=collectionCount(quota[key]);
   if(value!==null)projected[key]=value;
  }
  if(Object.keys(projected).length)out.quota=projected;
 }
 const providerDiagnosticWriteFailures=collectionCount(raw.providerDiagnosticWriteFailures);
 if(providerDiagnosticWriteFailures!==null)
  out.providerDiagnosticWriteFailures=providerDiagnosticWriteFailures;
 const sideLanes=[
  ['sectorFearGreedEtf',new Set(['COMPLETE','FAILED_PREVIOUS_DATA_PRESERVED',
   'FAILED_PREVIOUS_INPUTS_PRESERVED','RETIRED_LEGACY_ALPACA','SKIPPED_KOREA_LANE'])],
  ['releaseCalendar',new Set(['READY','COMPLETE','PARTIAL','FAILED_PRESERVE_EXISTING',
   'SKIPPED_KOREA_LANE','UNAVAILABLE'])],
  ['deltaScreener',new Set(['STORED','UNCHANGED','ALREADY_STORED',
   'FAILED_PREVIOUS_INPUT_PRESERVED','FAILED_PREVIOUS_INPUTS_PRESERVED',
   'SKIPPED_KOREA_LANE','UNAVAILABLE'])]
 ];
 for(const [key,allowed] of sideLanes){
  const value=raw[key];
  if(!value||typeof value!=='object'||Array.isArray(value))continue;
  const projected={};
  if(allowed.has(value.status))projected.status=value.status;
  const requests=collectionCount(value.providerRequests);
  if(requests!==null)projected.providerRequests=requests;
  const code=collectionSafeState(value.code);
  if(code)projected.code=code;
  if(Object.keys(projected).length)out[key]=projected;
 }
 return out;
}

function r6LocalResultReadback(root,checksum,asOfDate,sourceStoredAt){
 if(!/^[a-f0-9]{64}$/.test(checksum??''))return 'NO_HASH';
 const folder=path.join(root,'employment-r6-public-results');
 const file=path.join(folder,checksum+'.json');
 try{
  const dir=fs.lstatSync(folder),stat=fs.lstatSync(file);
  if(!dir.isDirectory()||dir.isSymbolicLink()||!stat.isFile()||stat.isSymbolicLink()
    ||stat.size<1||stat.size>8*1024*1024)return 'UNSAFE_OR_OVERSIZE';
  const body=JSON.parse(fs.readFileSync(file,'utf8'));
  if(digest(JSON.stringify(body))!==checksum)return 'HASH_MISMATCH';
  if(body?.kind!=='EMPLOYMENT_R6_ONE_YEAR_STORED_DISPLAY_R1'
    ||!Array.isArray(body?.indicators)||body.indicators.length!==29
    ||body.asOfDate!==asOfDate||body.sourceStoredAt!==sourceStoredAt)
    return 'METADATA_MISMATCH';
  // Model provenance is read exclusively from the same checksum-verified body.
  if(!/^EMP-R6-FORMULA-R(?:[0-9]{1,2}|2-CPS-2025-10)$/.test(body.methodologyVersion??'')
    ||!/^sha256:[a-f0-9]{64}$/.test(body.formulaHash??''))return 'MODEL_PROVENANCE_INVALID';
  return {status:'VERIFIED',methodologyVersion:body.methodologyVersion,
   formulaHash:body.formulaHash};
 }catch(error){return error?.code==='ENOENT'?'MISSING':'READ_FAILED';}
}
function r6PublicationProjection(report,root){
 const raw=report?.employmentR6OneYear;
 const failure=Array.isArray(report?.failures)
  ?report.failures.find(item=>item?.id==='employment-r6-one-year-publication'):null;
 if(!raw&&!failure)return null;
 const safeDate=typeof raw?.asOfDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.asOfDate)?raw.asOfDate:null;
 const sourceStoredAt=Number.isSafeInteger(raw?.sourceStoredAt)&&raw.sourceStoredAt>0?raw.sourceStoredAt:null;
 const projected={status:r6Code(raw?.status),failureCode:r6Code(failure?.reason),
  asOfDate:safeDate,sourceStoredAt,
  sourceFeatures:r6Count(raw?.sourceFeatures),
  chartReadyFeatures:r6Count(raw?.chartReadyFeatures),
  recentlyObservedFeatures:r6Count(raw?.recentlyObservedFeatures)};
 const localHash=typeof raw?.localResultHash==='string'&&/^[a-f0-9]{64}$/.test(raw.localResultHash)?raw.localResultHash:null;
 if(localHash!==null){
  projected.localResultHash=localHash;
  projected.localResultStored=typeof raw?.localResultStored==='boolean'?raw.localResultStored:null;
  const result=r6LocalResultReadback(root,localHash,safeDate,sourceStoredAt);
  projected.localResultReadback=typeof result==='string'?result:result.status;
  if(typeof result==='object'&&result?.status==='VERIFIED'){
   projected.methodologyVersion=result.methodologyVersion;
   projected.formulaHash=result.formulaHash;
  }
 }
 return projected;
}
export function readCore(dataRoot,{queryTask,retiredTaskEvidence=nativeRetiredIranEvidence,taskXmlHashes,onStage}={}){
 const stage=value=>{if(typeof onStage==='function')onStage(value);};
 stage('CORE_LOCK_READ');
 const root=path.join(dataRoot,'pc-writer'),out={lockPresent:fs.existsSync(path.join(root,'local-cycle.lock')),checkpoints:{},taskXmlHashes:{}};
 for(const [index,file] of ['local-cycle-last-run.json','local-collection-last-run.json','local-writer-last-run.json'].entries()){
  stage(['CORE_CHECKPOINT_CYCLE','CORE_CHECKPOINT_COLLECTION','CORE_CHECKPOINT_WRITER'][index]);
  const p=path.join(root,file);if(!fs.existsSync(p)){out.checkpoints[file]={exists:false};continue;}
  const s=fs.statSync(p);let data;try{data=JSON.parse(fs.readFileSync(p));}catch{data={};}
  out.checkpoints[file]={exists:true,modifiedAt:s.mtime.toISOString(),bytes:s.size,status:typeof data.status==='string'&&/^[A-Z0-9_:-]{1,80}$/.test(data.status)?data.status:null};
  if(file==='local-collection-last-run.json'){
   const collection=collectionCheckpointProjection(data);
   if(collection)out.checkpoints[file].collection=collection;
   const employmentR6=r6CollectionProjection(data.employmentR6Collection);
   if(employmentR6)out.checkpoints[file].employmentR6=employmentR6;
  }
  if(file==='local-writer-last-run.json'){
   const employmentR6=r6PublicationProjection(data,root);
   if(employmentR6)out.checkpoints[file].employmentR6=employmentR6;
  }
 }
 stage('CORE_CONFIG');
 const config=path.join(root,'config.json');if(fs.existsSync(config)){const c=JSON.parse(fs.readFileSync(config));const x=c.source;out.approvedSourceSha=[x?.sha,x?.commit,x?.commitSha,x,c.sourceSha].find(v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v))??null;}
 stage('CORE_TASK_HASHES');
 if(taskXmlHashes){
  // Reuse the fixed engine's active Core/Korea precheck observation.
  out.taskXmlHashes={...taskXmlHashes};
 }else if(queryTask){
  for(const task of activeTasks)out.taskXmlHashes[task]=digest(queryTask(task));
 }
 // The retired task is an explicit Core-status observation, not shared
 // protection state. Preserve the rest of the snapshot when this one check
 // is unavailable, and never convert unavailable evidence into absence.
 if(queryTask||taskXmlHashes){
  try{out.taskXmlHashes[retiredIranTask]=retiredTaskEvidence();
   if(out.taskXmlHashes[retiredIranTask]==='UNVERIFIED')out.retiredTaskObservation='UNVERIFIED';}
  catch{out.taskXmlHashes[retiredIranTask]='UNVERIFIED';out.retiredTaskObservation='UNVERIFIED';}
 }
 stage('CORE_STATUS_DONE');
 return out;
}
export function nativeTaskXml(task){return execFileSync(path.join(process.env.SystemRoot||'C:/Windows','System32','schtasks.exe'),['/Query','/TN',task,'/XML'],{windowsHide:true,timeout:12000,maxBuffer:262144});}
const CLINE_CHILD_FAILURE_CODES=new Set([
 'SDK_DIRECTORY_INVALID','SDK_FILE_SET_MISMATCH','SDK_FILE_INVALID',
 'SDK_HASH_MISMATCH','SDK_SOURCE_READ_FAILED','SDK_EXPORT_MISMATCH',
 'SDK_IMPORT_FAILED','SDK_INPUT_CHANGED','SDK_HOST_TELEMETRY_NOT_DISABLED',
 'SDK_LOAD_FAILED','SDK_GATEWAY_MISSING','SDK_MODEL_BINDING_MISSING',
 'SDK_AGENT_CONSTRUCTION_FAILED','SDK_RUN_FAILED','SDK_RUN_TIMEOUT','SDK_ABORT_UNCONFIRMED','SDK_ABORT_FAILED','SDK_ABORT_UNAVAILABLE','SDK_DEADLINE_CONFIG_INVALID',
 'SDK_RESULT_MISMATCH','SDK_EVALUATION_FAILED',
 'INVALID_ADAPTER_INPUT','INVALID_SOURCE_SNAPSHOT','INVALID_SOURCE_FILE',
 'PROMPT_SIZE_LIMIT','INPUT_READ_FAILED','INVALID_CHILD_ARGUMENTS',
 'CHILD_FAILED','OUTPUT_LIMIT',
 'CLINE_EXIT_NONZERO','CLINE_OUTPUT_LIMIT','CLINE_JSON_INVALID',
 'CLINE_EVENT_INVALID','CLINE_TOOL_EVENT','CLINE_RESULT_COUNT_INVALID',
 'CLINE_RESULT_MISMATCH','CLINE_PATCH_JSON_INVALID',
 'SDK_TRANSCRIPT_INVALID','SDK_TRANSCRIPT_MISMATCH',
 'INVALID_INPUT_ENVELOPE','INVALID_INPUT_JSON','INPUT_LIMIT'
]);

// Preserve only fixed, non-sensitive child diagnostics. Arbitrary child fields,
// stdout, paths, prompts and model output never cross the Controller boundary.
export function classifyDevelopmentChildFailure(child){
 if(child&&typeof child==='object'&&!Array.isArray(child)&&
    ['ADAPTER_REJECTED','FAILED','REJECTED'].includes(child.status)&&
    CLINE_CHILD_FAILURE_CODES.has(child.code))return child.code;
 return 'DEV_CHILD_RESULT_NOT_AUTHORIZED';
}

const CLINE_HOST_STAGES = new Set([
  'CHILD_INPUT_READ_STARTED',
  'CHILD_INPUT_READ_COMPLETED',
  'SDK_PIN_LOAD_STARTED',
  'SDK_PIN_LOAD_COMPLETED',
  'SDK_PIN_LOAD_FAILED',
  'SDK_INPUT_PREPARE_STARTED',
  'SDK_INPUT_PREPARE_COMPLETED',
  'SDK_RUN_ENTERED',
  'SDK_RUN_RETURNED',
  'SDK_INPUT_VALIDATION_STARTED',
  'SDK_INPUT_VALIDATION_COMPLETED',
  'SDK_PACKAGE_LOAD_STARTED',
  'SDK_PACKAGE_LOAD_COMPLETED',
  'SDK_PACKAGE_LOAD_FAILED',
  'SDK_GATEWAY_CREATE_STARTED',
  'SDK_GATEWAY_CREATE_COMPLETED',
  'SDK_GATEWAY_CREATE_FAILED',
  'SDK_MODEL_BINDING_COMPLETED',
  'SDK_MODEL_BINDING_FAILED',
  'SDK_AGENT_CONSTRUCTION_COMPLETED',
  'SDK_AGENT_CONSTRUCTION_FAILED',
  'SDK_AGENT_RUN_STARTED',
  'SDK_AGENT_RUN_COMPLETED',
  'SDK_AGENT_RUN_FAILED',
  'SDK_AGENT_ABORT_REQUESTED',
  'SDK_AGENT_ABORT_SETTLED',
  'SDK_AGENT_ABORT_UNCONFIRMED',
  'SDK_AGENT_ABORT_FAILED',
  'SDK_AGENT_ABORT_UNAVAILABLE',
  'SDK_RESULT_DECODED'
]);
export function developmentHostFailureEvidence(host){
 const code=publicTechnicalCode(host?.code);
 return {stage:'DEVELOPMENT_HOST',cause:{code:code??'UNVERIFIED',
  status:['FAILED','BLOCKED','REJECTED','STATE_UNKNOWN','COMPLETED'].includes(host?.status)?host.status:'UNKNOWN',
  exitCode:Number.isInteger(host?.exitCode)&&host.exitCode>=-2147483648&&host.exitCode<=2147483647?host.exitCode:null,
  ...(typeof host?.signal==='string'&&/^SIG[A-Z0-9]{1,16}$/.test(host.signal)?{signal:{code:host.signal}}:{}),
  ...(CLINE_HOST_STAGES.has(host?.lastStage)?{lastStage:host.lastStage}:{}),
  terminationVerified:host?.terminationVerified===true,cleanupFailed:host?.cleanupFailed===true},
  diagnosticComplete:code!==null};
}
export async function runOperation(request,context){
 const {workspace,dataRoot,policy,host,queryTask=nativeTaskXml,retiredTaskEvidence=nativeRetiredIranEvidence}=context;
 if(request.operation==='process-inventory-readonly'){const result=await inspectProcessInventoryReadonly(context.processInventoryOptions??{}),native=nativeCoreForDataRoot(dataRoot);return native&&native.mode!=='LEGACY'?{...result,nativeCore:native}:result;}
 if(request.operation==='process-service-task-inventory-readonly')return inspectServiceTaskInventoryReadonly(context.processInventoryOptions??{});
 if(request.operation==='cline-development-isolated-verify'){
  const {runIsolatedClineVerify}=await import('./cline-development-isolated-verify.mjs');
  const repoRoot=context.isolatedRepoRoot??workspace;
  return runIsolatedClineVerify({
   request:{
    schema:'ZGMINI_CLINE_ISOLATED_VERIFY_V1',
    requestId:request.requestId,
    sourceRepository:request.sourceRepository,
    sourceSha:request.sourceSha,
    targetBranch:request.sourceBranch,
    allowedFiles:request.allowedFiles,
    testFiles:request.testFiles,
    proposal:request.proposal
   },
   repoRoot,
   allowRemoteClone:context.isolatedRepoRoot==null&&!fs.existsSync(path.join(workspace,'.git')),
   ...(context.isolatedVerifyOptions??{})
  });
 }
 if(request.operation==='cline-development-isolated-publish'){
  const {runIsolatedClinePublish}=await import('./cline-development-isolated-publish.mjs');
  const repoRoot=context.isolatedRepoRoot??workspace;
  return runIsolatedClinePublish({
   request:{
    schema:'ZGMINI_CLINE_ISOLATED_PUBLISH_V1',
    requestId:request.requestId,
    sourceRepository:request.sourceRepository,
    sourceSha:request.sourceSha,
    targetBranch:request.sourceBranch,
    commitMessage:request.commitMessage,
    allowedFiles:request.allowedFiles,
    testFiles:request.testFiles,
    proposal:request.proposal
   },
   repoRoot,
   allowRemoteClone:context.isolatedRepoRoot==null&&!fs.existsSync(path.join(workspace,'.git')),
   ...(context.isolatedPublishOptions??{})
  });
 }
 if(request.operation==='cline-development-proposal'){
  const scope=context.approvedDevelopmentScope;
  const timing={};
  const hostTiming={};
  let phaseStart=process.hrtime.bigint();
  const markTiming=key=>{
   const now=process.hrtime.bigint();
   timing[key]=Number((now-phaseStart)/1000000n);
   phaseStart=now;
  };

  const blocked=code=>({
   status:'BLOCKED',
   code,
   operationalWrites:0,
   modelInferenceCalls:0,
   providerCalls:0,
   d1Writes:0,
   timing,
   hostTiming
  });

  if(scope?.status!=='PASS'||
     scope?.code!=='DEV_APPROVAL_MANIFEST_VERIFIED'){
   return blocked('DEV_APPROVAL_STAGE_UNVERIFIED');
  }

  const approved=scope.request;

  if(approved?.requestId!==request.requestId||
     approved.sourceRepository!==request.sourceRepository||
     approved.sourceSha!==request.sourceSha||
     approved.targetBranch!==request.sourceBranch||
     scope.provenance?.manifestSha256!==
       request.developmentManifestSha256){
   return blocked('DEV_WORKER_APPROVAL_BINDING_MISMATCH');
  }

  const {validateDevelopmentRequest}=await import(
   './cline-development-request-contract.mjs'
  );

  if(validateDevelopmentRequest(
   approved,scope.spec
  ).status!=='CONTRACT_VALID'){
   return blocked('DEV_WORKER_CONTRACT_REJECTED');
  }

   // R8: acquire only approved originals, invoke the fixed
  // development Host, and return a structured result.
  // The Child's real SDK authorization block remains intact.

  const {loadPinnedSdk}=await import(
   './cline-development-sdk-integrity.mjs'
  );

  markTiming('approvalMs');
  const sdk=await loadPinnedSdk();
  markTiming('sdkVerificationMs');

  if(sdk.status!=='PASS'){
   return blocked('DEV_SDK_INTEGRITY_FAILED');
  }

  const {acquireDevelopmentOriginals}=await import(
   './cline-development-source-reader.mjs'
  );

  const acquired=await acquireDevelopmentOriginals(
   approved,scope.spec
  );
  markTiming('sourceAcquisitionMs');

  if(acquired?.status!=='PASS'){
   const sourceCode=acquired?.code;

   return blocked(
    typeof sourceCode==='string'&&
    /^SOURCE_[A-Z0-9_]{1,80}$/.test(sourceCode)
     ?sourceCode:'DEV_SOURCE_ACQUISITION_FAILED'
   );
  }

  const {runDevelopmentHost}=await import(
   './cline-development-host.mjs'
  );

  const {bindApprovedDevelopmentInput}=await import('./cline-development-approved-input.mjs');
    const bound=bindApprovedDevelopmentInput(request,scope,acquired.originals);
    markTiming('inputBindingMs');
    if(bound.status!=='INPUT_BOUND'){
      return blocked('DEV_APPROVED_INPUT_BINDING_FAILED');
    }
    const hostResult=await runDevelopmentHost(
      bound.input,workspace,
      context.controllerDevelopmentExecution===true
    );
    markTiming('hostMs');
    for(const key of ['tempReadyMs','spawnReturnedMs','firstOutputMs',
     'exitObservedMs','closeObservedMs','hostFinishedMs']){
     const value=hostResult?.hostTiming?.[key];
     if(Number.isSafeInteger(value)&&value>=0)hostTiming[key]=value;
    }

  if(hostResult?.status==='STATE_UNKNOWN'){
   return {
    ...blocked('DEV_HOST_TERMINATION_UNVERIFIED'),
    ...developmentHostFailureEvidence(hostResult),
     modelInferenceCalls:null,
     providerCalls:null,
    status:'STATE_UNKNOWN',
    terminationVerified:false,
    hostPid:Number.isSafeInteger(hostResult.hostPid)&&
     hostResult.hostPid>0?hostResult.hostPid:null
   };
  }

  if(hostResult?.status!=='COMPLETED'||
     hostResult.terminationVerified!==true||
     hostResult.cleanupFailed===true){
   return {
    ...blocked('DEV_HOST_EXECUTION_FAILED'),
    ...developmentHostFailureEvidence(hostResult),
     modelInferenceCalls:null,
     providerCalls:null,
    terminationVerified:
     hostResult?.terminationVerified===true
   };
  }

  let child;

  try{
   child=JSON.parse(hostResult.stdout);
  }catch{
   return {
    ...blocked('DEV_CHILD_RESULT_INVALID'),
     modelInferenceCalls:null,
     providerCalls:null,
    terminationVerified:true
   };
  }

  // Do not publish child stdout, source bytes, instructions,
  // or patch contents in the Controller result.
  if(child?.status==='BLOCKED'&&
     child.code==='APPROVAL_BINDING_NOT_READY'){
   return {
    ...blocked('APPROVAL_BINDING_NOT_READY'),
    terminationVerified:true,
    sourceVerified:true
   };
  }

  if(child?.status==='ADAPTER_PROPOSAL_VALID'){
    const {validateDevelopmentResult,describeDevelopmentResultStages}=await import(
     './cline-development-result-contract.mjs'
    );

    const checked=validateDevelopmentResult(
     bound.input,child
    );
    markTiming('resultValidationMs');

    if(checked.status!=='RESULT_VALID'){
     return {
      ...blocked('DEV_CHILD_RESULT_VALIDATION_FAILED'),
      modelInferenceCalls:null,
      providerCalls:null,
      terminationVerified:true,
      sourceVerified:true
     };
    }

    if(context.controllerDevelopmentExecution!==true){
      return {
       ...blocked('DEV_RESULT_AUTHORITY_UNVERIFIED'),
       modelInferenceCalls:null,
       providerCalls:null,
       terminationVerified:true,
       sourceVerified:true
      };
     }

     const {storeDevelopmentProposal}=await import(
      './cline-development-proposal-store.mjs'
     );

     const stored=storeDevelopmentProposal(
      workspace,bound.input,child
     );
     markTiming('proposalStorageMs');

     if(stored.status!=='PROPOSAL_STORED'){
      return {
       ...blocked(stored.code),
       modelInferenceCalls:null,
       providerCalls:null,
       terminationVerified:true,
       sourceVerified:true,
       proposalValidated:true
      };
     }

     return {
      status:'PASS',
      code:'DEV_PROPOSAL_LOCAL_VERIFIED',
      operationalWrites:0,
      d1Writes:0,
      modelInferenceCalls:null,
      providerCalls:null,
      agentIterations:checked.agentIterations,
      provider:checked.provider,
      model:checked.model,
      durationMs:checked.durationMs,
      timing,
      hostTiming,
      terminationVerified:true,
      sourceVerified:true,
      proposalValidated:true,
      proposalOnly:true,
      developmentStages:describeDevelopmentResultStages(checked),
      proposal:stored
     };
   }

   const childFailure=classifyDevelopmentChildFailure(child);

  return {
    ...blocked(childFailure),
    modelInferenceCalls:null,
    providerCalls:null,
    terminationVerified:true
  };
 }

 if(request.operation==='cline-communication-readonly')return inspectClineCommunicationReadonly(context.clineCommunicationOptions??{});
 if(request.operation==='cline-fixed-communication')return runClineFixedCommunication(context.clineFixedCommunicationOptions??{});
 if(request.operation==='controller-operating-audit-readonly')return inspectControllerOperatingAuditReadonly();
 if(request.operation==='w06-fixed-receipt-readonly')return inspectW06FixedReceiptsReadonly();
 if(request.operation==='ci-controller-b-policy-cas-readonly')return inspectPolicyCas();
 if(request.operation==='controller-s6-4069-journal-readonly')return inspectS64069ReconciliationReadonly();
 if(request.operation==='runner-smoke')return {status:'PASS',code:'RUNNER_COMMAND_EXECUTED',seat:context.seat,resource:{totalMiB:Math.floor(os.totalmem()/1048576),freeMiB:Math.floor(os.freemem()/1048576)},execution: 'CMD_TO_PINNED_NODE',providerCalls:0,d1Writes:0};
 if(request.operation==='core-publication-failure-readonly')return inspectCorePublicationFailureReadonly(dataRoot,{request});
 if(request.operation==='core-status'){
  // Only the fixed engine's missing pre-snapshot activates this scope. The
  // outer result must remain STATE_UNKNOWN; local Core evidence is still useful.
  const partial=context.skipProtectedTaskObservation===true&&policy.mutationsEnabled===false;
  // This marker is scoped to the existing private, per-request Worker workspace.
  // Best-effort diagnostic writes must never turn a successful read into a failure.
  const onStage=stage=>{
   if(typeof workspace!=='string'||!CORE_STATUS_STAGES.includes(stage))return;
   try{writeJson(path.join(workspace,'core-status-readonly-stage.json'),{stage});}catch{}
  };
  onStage('CORE_STATUS_ENTERED');
  const retiredProbe=Object.hasOwn(context,'retiredTaskHash')?
   ()=>context.retiredTaskHash:retiredTaskEvidence;
  const options=partial?{onStage}:context.protectedTaskHashes?
   {taskXmlHashes:context.protectedTaskHashes,retiredTaskEvidence:retiredProbe,onStage}:
   {queryTask,retiredTaskEvidence:retiredProbe,onStage};
  const core=readCore(dataRoot,options);
   const sourceContext=coreSourceContextForDataRoot(dataRoot),native=sourceContext?.nativeCore;if(native&&native.mode!=='LEGACY'){core.nativeCore=native;core.legacyApprovedSourceSha=core.approvedSourceSha;core.selectedSourceSha=native.selected?.sourceSha??null;core.approvedSourceSha=native.active?.verified?native.active.sourceSha:native.selected?.sourceSha??core.approvedSourceSha;core.approvalScope=native.active?.verified?'EXECUTING_NATIVE_RELEASE':'SELECTED_RELEASE';}
   const breadthSource=coreRecordSourceBinding(sourceContext,core.approvedSourceSha);
   core.usBreadthR2={...inspectUsBreadthR2PrivateReadonly(dataRoot,{approvedSourceSha:breadthSource.sourceSha}),sourceScope:breadthSource.scope};
   const taskObservationUnverified=partial||core.retiredTaskObservation==='UNVERIFIED';
   return {status:taskObservationUnverified?'STATE_UNKNOWN':'PASS',
   code:taskObservationUnverified?'CORE_READONLY_TASK_OBSERVATION_UNVERIFIED':'CORE_READONLY_DIAGNOSIS',core,
   ...(taskObservationUnverified?{taskObservation:'UNVERIFIED'}:{}),
   providerCalls:0,d1Writes:0,sqliteOpened:false};
 }
 if(request.operation==='d05-lineage-readonly'){
  const source=coreSourceContextForDataRoot(dataRoot),native=source&&source.mode!=='LEGACY';
  const sha=Object.hasOwn(context,'d05ApprovedSourceSha')?context.d05ApprovedSourceSha:native?source.recordSource?.sourceSha??null:readCore(dataRoot).approvedSourceSha;
  const lineage=inspectD05LineageReadonly(dataRoot,{approvedSourceSha:sha});
  return summarizeD05LineageOperation({...lineage,approvedSourceScope:native?source.recordSource?.scope??'NATIVE_UNVERIFIED':'LEGACY_CONFIG',sourceIdentityVerified:native?!!source.recordSource:null});
 }
 if(request.operation==='sector-r3-dated-ledger-readonly')return inspectSectorR3DatedLedger(dataRoot);
 if(request.operation==='sector-r3-d1-api-readback-readonly')return inspectSectorR3D1ApiReadback(dataRoot);
 if(request.operation==='sector-rotation-r2-api-readonly')return verifyRotationPublicApi();
 if(request.operation==='core-runtime-source-readonly')return inspectCoreRuntimeSource();
 if(request.operation==='legacy-core-invocation-proof-readonly')
  return projectLegacyCoreInvocationProof(readLegacyCoreInvocationProof());
  if(request.operation==='core-native-release-preimage-readonly'){
   const snapshot=readNativeCoreSnapshotSync();
   const evidence=snapshot?.selectedManifestPreimage;
   return evidence&&['PASS','STATE_UNKNOWN'].includes(evidence.status)?evidence:{
    status:'STATE_UNKNOWN',code:'NATIVE_CORE_SELECTED_MANIFEST_PREIMAGE_UNAVAILABLE',
    manifestInventoryVerified:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
  }
  if(request.operation==='core-native-8653-effect-readonly'){
   const {decodeIndependentWriterApprovalBlob,projectApprovedCoreFileEvidence}=await import('./core-8653-effect-readonly.mjs');
   const relative='approvals/writer-effects/korea-kofia-migration-2535-20261225.json';
   const approvedEffectSha256='9a331403e5b3c343af2586ffb398a5e6360dc4ee572246f5ee2ff7ece1d080b4';
   const candidateSourceSha='757f9176e7a60b9f11ba014ff7fe4e257f1d1ea7';
   const installedCoreSha='7557450c7e22b6e688bd81d5430446a1855a248a';
   need(request.sourceRepository==='ansqhd5774-Choi/zgmini'&&request.sourceSha===candidateSourceSha,'CORE_8653_SCOPE_INVALID');
   const token=process.env.GITHUB_TOKEN||process.env.GH_TOKEN;
   need(token,'CORE_8653_AUTH_UNAVAILABLE');
   const res=await fetch('https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/contents/'+relative+'?ref=main',{headers:{accept:'application/vnd.github+json','user-agent':'zgmini-pc-control',authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
   need(res.ok,'CORE_8653_APPROVAL_UNAVAILABLE');
   const effectBytes=decodeIndependentWriterApprovalBlob(await res.json(),relative);
   return projectApprovedCoreFileEvidence({effectBytes,approvedEffectSha256,installedCoreSha,candidateSourceSha});
  }
  if(request.operation==='native-8917-private-evidence-readonly'){
   need(request.sourceRepository==='ansqhd5774-Choi/zgmini'&&request.sourceBranch==='main'&&request.sourceSha==='956fed4d3e3804f229c5a82374e6fdd582cc0ab5','NATIVE_8917_SCOPE_INVALID');
   const {deliverFixed8917Evidence}=await import('./native-8917-private-delivery.mjs');
   return await deliverFixed8917Evidence();
  }
  if(request.operation==='native-2782-private-evidence-readonly'){
   need(request.sourceRepository==='ansqhd5774-Choi/zgmini'&&request.sourceBranch==='main'&&request.sourceSha==='956fed4d3e3804f229c5a82374e6fdd582cc0ab5','NATIVE_2782_SCOPE_INVALID');
   const {collectFixed2782Evidence}=await import('./native-2782-evidence-readonly.mjs');
   collectFixed2782Evidence();
   return {status:'PASS',code:'NATIVE_2782_EVIDENCE_VERIFIED',releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
  }
  if(request.operation==='core-native-files-readonly'){
   const {inspectNativeCoreFiles}=await import('./native-core-files-readonly.mjs');
   return inspectNativeCoreFiles({approvedPreimageScope:context.approvedPreimageScope});
  }
  if(request.operation==='core-native-release-comparison-readonly'){
   const comparison=await compareSelectedNativeReleaseReadonly({sourceSha:request.sourceSha,token:process.env.GITHUB_TOKEN||process.env.GH_TOKEN||undefined});
   return comparison.status==='PASS'?projectComparisonReport(comparison):comparison;
  }
 if(request.operation==='inflation-core-lock-observation-readonly')
  return observeInflationCoreLock({queryTask});
 if(request.operation==='inflation-event129-evidence-readonly')
  return inspectInflationEvent129Once();
 if(request.operation==='shared-resource-release-readonly')return inspectSharedResourceReleaseReadonly({dataRoot,queryTask});
  if(request.operation==='writer-b-1063-recovery-readonly')return inspectWriterB1063Recovery();
 if(request.operation==='fear-greed-archive-status')return inspectFearGreedArchive(dataRoot,{queryTask});
 if(request.operation==='cnn-public-d1-api-readback-readonly')return await inspectCnnPublicReadback(dataRoot);
 // Retain the operation ID for historical compatibility, but deny new execution.
 if(request.operation==='alpaca-quota-readonly')return {status:'BLOCKED',code:'PROVIDER_REMOVED_ALPACA_REQUEST_DENIED',operationalWrites:0,providerCalls:0,d1Writes:0};
 if(request.operation==='pc-source-preflight'){const native=nativeCoreForDataRoot(dataRoot);if(native?.selected?.status==='VERIFIED')return {status:native.status,code:native.status==='PASS'?'PC_NATIVE_SOURCE_PREFLIGHT_VERIFIED':'PC_NATIVE_SOURCE_OBSERVATION_PARTIAL',evidenceLevel:'NATIVE_MANIFEST_TASK_AND_PROCESS',runtimeSourceVerified:native.active?.verified===true,sourceResolved:true,sourceHead:native.active?.sourceSha??native.selected.sourceSha,configApprovedSha:native.active?.sourceSha??native.selected.sourceSha,legacyConfigApprovedSha:native.legacySourceSha,nativeCore:native,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};return inspectPcSource({dataRoot,coreTaskXml:queryTask('ZGMINI-PC-Local-Core')});}
 if(request.operation==='writer-install-preimage-readonly')return inspectWriterInstallPreimage(dataRoot,{coreTaskXml:queryTask('ZGMINI-PC-Local-Core'),approvedPreimageScope:context.approvedPreimageScope,candidateSourceSha:request.sourceSha});
 if(request.operation==='writer-publication-evidence-readonly')return inspectWriterPublicationEvidence(dataRoot);
 if(request.operation==='employment-r6-d1-readback-readonly')return inspectEmploymentR6D1Readback(dataRoot);
 if(request.operation==='market-regime-2525-annual-d1-readonly')return await inspectMarketRegimeAnnualD1(dataRoot);
 if(request.operation==='market-r54-d1-api-readback-readonly')return inspectR54PublicReadback(dataRoot);
 if(request.operation==='w05-five-key-d1-api-readback-readonly')return await inspectW05FiveKeyD1ApiReadback(dataRoot);
 if(request.operation==='ionq-d1-readback-readonly')return await inspectIonqD1Readback(dataRoot);
 if(request.operation==='earnings-qfr-d1-snapshot-readonly')return await inspectEarningsQfrSnapshot(dataRoot);
 if(request.operation==='sec-native-ten-file-preflight-readonly')return await inspectSecDirectoryD1Readback(dataRoot,{preflightOnly:true});
 if(request.operation==='sec-directory-d1-readback-readonly')return await inspectSecDirectoryD1Readback(dataRoot);
 if(request.operation==='public-market-spec-readback-readonly'){
  const {inspectStagedPublicReadback}=await import('./public-readback-stage.mjs');
  return inspectStagedPublicReadback({request,dataRoot,eventSha:context.approvedPublicReadback?.eventSha,stage:context.approvedPublicReadback?.stage});
 }
 if(request.operation==='consumption-r5-d1-api-readback-readonly')return await inspectConsumptionR5D1Api(dataRoot);
 if(request.operation==='w05-cloudflare-deployment-readonly')return await inspectW05CloudflareActive(dataRoot);
 if(request.operation==='w05-cloudflare-build-active-parity-readonly')return await inspectW05BuildActiveParity(dataRoot,request.sourceSha);
 if(request.operation==='w05-cloudflare-rum-readonly')return await inspectW05CloudflareRum(dataRoot);
 if(request.operation==='inflation7-d1-readback-readonly')return inspectInflation7D1Readback(dataRoot);
 if(request.operation==='inflation19-d1-readback-readonly')return inspectInflation19D1Readback(dataRoot);
 if(request.operation==='r17-268-postcancel-readonly'){
  if(request.requestId!==ONE_SHOT_DIAGNOSTIC_ID)return {status:'BLOCKED',code:'R17_268_ONE_SHOT_REQUEST_ID_STOP',providerCalls:0,d1Writes:0,operationalWrites:0};
  let coreTaskXml=null,sourceTrace=null,protectedStateSha256=null;
  try{coreTaskXml=queryTask('ZGMINI-PC-Local-Core');}catch{}
  if(coreTaskXml)try{sourceTrace=inspectPcSource({dataRoot,coreTaskXml});}catch{}
  try{protectedStateSha256=digest(JSON.stringify(protectedState(dataRoot,{queryTask:task=>task==='ZGMINI-PC-Local-Core'&&coreTaskXml!==null?coreTaskXml:queryTask(task)})));}catch{}
  return inspectR17PostCancel(dataRoot,{coreTaskXml,sourceTrace,patchText:R17_PATCH_TEXT,protectedStateSha256});
 }
 if(request.operation==='us-breadth-r17-preflight')return inspectR17Windows();
 if(request.operation==='us-breadth-r17-runtime-readonly')return inspectUsBreadthR17Runtime(dataRoot);
 if(request.operation==='pc-source-origin-readonly')return inspectPcSourceOrigin({dataRoot});
 if(request.operation==='r54-sixfile-inventory-readonly')return inspectR54SixFileInventory(dataRoot);
 if(request.operation==='r54-runtime-binding-readonly')return inspectR54RuntimeBinding({queryTask});
 if(request.operation==='r47-task-action-readonly')return inspectR47TaskActionReadonly();
 if(request.operation==='release-calendar-runtime-readonly'){
  let coreTaskXml=null;try{coreTaskXml=queryTask('ZGMINI-PC-Local-Core');}catch{}
  return inspectReleaseCalendarRuntime(dataRoot,{coreTaskXml});
 }
 if(request.operation==='company-universe-sources-readonly')return inspectCompanyUniverseSources(dataRoot);
 if(request.operation==='source-inventory-runtime-readonly')return inspectSourceInventory(dataRoot);
 if(request.operation==='fsc-2535-private-ledger-recovery'){
  const {readVerifiedFscLedger,readVerifiedFsc8667,readVerifiedFsc8722,selectFscRecoveryTarget}=await import('./fsc-2535-private-ledger-recovery.mjs');
  const target=selectFscRecoveryTarget(request);
  if(target==='8722')readVerifiedFsc8722('E:/ZGmini/automation/pc-control');
  else if(target==='8667')readVerifiedFsc8667('E:/ZGmini/automation/pc-control');
  else readVerifiedFscLedger('E:/ZGmini/automation/pc-control');
  return {status:'PASS',code:'FSC_LEDGER_VERIFIED',operationalWrites:0,providerCalls:0,d1Writes:0};
 }
 if(request.operation==='fsc-2535-isolated-probe'){
  const {runApprovedFscProbe}=await import('./fsc-2535-probe-runner.mjs');
  return runApprovedFscProbe({sourceSha:request.sourceSha,date:request.fscDate,...(request.fscHistory===undefined?{}:{history:request.fscHistory})},{host,workspace,dataRoot});
 }
 if(request.operation==='provider-activity-runtime-readonly')return inspectProviderActivity(dataRoot);
 if(request.operation==='market-calendar-r44-runtime-readonly')return inspectDeltaR44CheckpointEvidence(dataRoot);
 if(request.operation==='market-calendar-r44-input-audit-readonly')return inspectR44ExistingInputAudit(dataRoot);
 if(request.operation==='market-calendar-r44-production-readonly')return inspectR44ProductionReadonly();
 if(request.operation==='market-calendar-er1-saved-status')return inspectER1SavedInput(dataRoot);
 if(request.operation==='inflation-causal-saved-status')return inspectInflationCausalSaved(dataRoot);
 if(request.operation==='market-calendar-er1-nov30-availability')return inspectER1NovemberAvailability(dataRoot);
 if(request.operation==='asset-r10-publication-status')return inspectAssetR10Publication(dataRoot);
 if(request.operation==='asset-r10-source-readonly')return inspectAssetR10SourceBytes(dataRoot,{coreTaskXml:queryTask('ZGMINI-PC-Local-Core')});
 if(request.operation==='employment-r6-host-cas-readonly')return inspectEmploymentR6HostCas({host});
 if(request.operation==='employment-r6-wal-memory-preflight')return inspectEmploymentR6WalMemoryPreflight({host});
 if(request.operation==='employment-r6-collection-evidence-readonly')return inspectEmploymentR6CollectionEvidence(dataRoot,{
  // Stage marker contains only a literal phase and remains in the isolated job workspace.
  onStage:stage=>{
   if(typeof workspace!=='string'||!R6_READONLY_STAGES.includes(stage))return;
   writeJson(path.join(workspace,'employment-r6-readonly-stage.json'),{stage});
  },
 });
 if(request.operation==='employment-r6-raw-run-attestation-readonly')return inspectEmploymentR6RawRunLight(dataRoot);
 if(request.operation==='earnings-bea-mfg-archive-readonly')return inspectBeaMfgArchiveReadonly(dataRoot);
 if(request.operation==='earnings-bea-unit-archive-readonly')return inspectBeaUnitArchiveReadonly(dataRoot);
 if(request.operation==='earnings-bea-nipa-capture-readonly')return inspectBeaNipaCaptureReadonly(dataRoot);
 if(request.operation==='w05-wpsfd42-service-readonly')return await runW05ServiceStoredReadonly({request,host,dataRoot,workspace});
 if(/^commodities-2727-isolated-probe-(?:0[0-9]|1[012])$/.test(request.operation)){
  const {runApprovedCommoditiesFred}=await import('./commodities-2727-fred-runner.mjs');
  return await runApprovedCommoditiesFred({sourceSha:request.sourceSha,partition:Number(request.operation.slice(-2))},{host,workspace,dataRoot});
 }
 if(request.operation==='core8-2490-isolated-probe'){
  const {runApprovedCore8Probe}=await import('./core8-2490-probe-runner.mjs');
  return await runApprovedCore8Probe({sourceSha:request.sourceSha},{host,workspace,dataRoot});
 }
 if(request.operation==='employment-r6-candidate-stage-readonly'){
  // Admission already passed; a momentary RAM dip before the R6 worker
  // must use the same bounded policy recheck, not an immediate one-shot denial.
  const minimumFreeMiB=policy.operations[request.operation].minimumFreeMiB??policy.minimumFreeMiBForHeavy;
  const memoryRecheck=await waitForMemoryAdmission({minimumFreeMiB,timeoutMs:0,intervalMs:1500});
  if(!memoryRecheck.admitted)return {status:'BLOCKED',code:'RESOURCE_WAIT_MEMORY',
    candidateExecuted:false,sqliteOpened:false,providerCalls:0,d1Writes:0,memoryRecheck};
  return inspectEmploymentR6Candidate(request,{host,workspace});
 }
 if(request.operation==='core-conflict-proof'){
  const isolated=path.join(workspace,'core-fixture');fs.mkdirSync(path.join(isolated,'pc-writer'),{recursive:true});
  const f=path.join(isolated,'pc-writer','local-cycle.lock');fs.writeFileSync(f,'fixture-owner');
  const before=digest(fs.readFileSync(f));const blocked=readCore(isolated).lockPresent;need(blocked,'CORE_FIXTURE_NOT_DETECTED');need(before===digest(fs.readFileSync(f)),'CORE_FIXTURE_CHANGED');
  return {status:'PASS',code:'CORE_WRITE_GATE_BLOCKED_WITHOUT_LOCK_CHANGE',scope:'ISOLATED_FIXTURE',realCoreLockObserved:fs.existsSync(path.join(dataRoot,'pc-writer/local-cycle.lock')),mutationsEnabled:false};
 }
 if(request.operation==='isolation-proof'){
  const p=path.join(workspace,'isolation.json');writeJson(p,{requestId:request.requestId,seat:context.seat});
  await new Promise(r=>setTimeout(r,15000));need(JSON.parse(fs.readFileSync(p)).requestId===request.requestId,'ISOLATION_FILE_COLLISION');
  return {status:'PASS',code:'ISOLATED_WORKSPACE_VERIFIED',workspaceId:context.workspaceId,seat:context.seat,requestId:request.requestId};
 }
 if(request.operation==='failure-proof')throw Object.assign(new Error('CONTROLLED_FIXTURE_FAILURE'),{code:'CONTROLLED_FIXTURE_FAILURE'});
 if(request.operation==='timeout-proof'){await new Promise(r=>setTimeout(r,60000));return {status:'FAIL',code:'TIMEOUT_GUARD_NOT_APPLIED'};}
 if(request.operation==='source-audit'){
  const res=await fetch('https://api.github.com/repos/'+request.sourceRepository+'/commits/'+request.sourceSha,{headers:{accept:'application/vnd.github+json','user-agent':'zgmini-pc-control'},signal:AbortSignal.timeout(20000)});
  need(res.ok,'SOURCE_COMMIT_LOOKUP_FAILED');const data=await res.json();need(data.sha===request.sourceSha,'SOURCE_SHA_MISMATCH');
  const ref=await fetch('https://api.github.com/repos/'+request.sourceRepository+'/commits/'+encodeURIComponent(request.sourceBranch),{headers:{accept:'application/vnd.github+json','user-agent':'zgmini-pc-control'},signal:AbortSignal.timeout(20000)});need(ref.ok,'SOURCE_BRANCH_LOOKUP_FAILED');need((await ref.json()).sha===request.sourceSha,'SOURCE_BRANCH_HEAD_CHANGED');
  return {status:'PASS',code:'SOURCE_COMMIT_READONLY_VERIFIED',sourceSha:data.sha,changedFileCount:data.files?.length??null,executedCandidateCode:false};
 }
 if(request.operation==='theme-l7-runtime-readonly')return inspectThemeL7RuntimeReadonly({dataRoot,queryTask});
 if(request.operation==='theme-nine-r32-raw-coverage-readonly'){
  // Recheck after the engine's admission without reducing the RAM minimum.
  // A brief dip uses the same bounded common admission instead of one-shot rejection.
  const minimumFreeMiB=policy.operations[request.operation].minimumFreeMiB;
  const memoryRecheck=await waitForMemoryAdmission({minimumFreeMiB,timeoutMs:0,intervalMs:1500});
  if(!memoryRecheck.admitted)return {status:'BLOCKED',code:'RESOURCE_WAIT_MEMORY',candidateExecuted:false,
   memoryRecheck,providerCalls:0,sqliteOpened:false,operationalWrites:0,d1Writes:0};
  const audit=inspectNineR32RawCoverage(dataRoot);
  return audit.status==='PARTIAL'?{...audit,status:'BLOCKED',coverageStatus:'PARTIAL'}:audit;
 }
 if(request.operation==='inflation-a401-private23-readonly')return inspectA401Private23(request,context);
 if(request.operation==='inflation-a407-integrity-readonly')return inspectA407IntegrityReadonly(request,context);
 if(request.operation==='inflation19-runtime-readonly')return inspectInflation19RuntimeReadonly(dataRoot);
 if(request.operation==='inflation-r2-local-readonly')return inspectInflationR2LocalReadonly(dataRoot);
 if(request.operation==='inflation-r2-d1-readback-readonly')return inspectInflationR2D1Readback(dataRoot);
 if(request.operation==='inflation-census-m3-archive-headers-readonly')return inspectInflationCensusM3ArchivedHeaders(dataRoot);
 if(request.operation==='inflation-candidates-runtime-readonly')return inspectInflationCandidatesRuntimeReadonly(dataRoot);
 if(request.operation==='theme-platform-shadow-readonly'){
  try{return await runApprovedShadowReadOnly({request,host,dataRoot});}
  catch(error){
   // A source not yet registered by the regular B host admission is a
   // technical prerequisite, not a source-integrity execution failure.
   if(error?.code==='SHADOW_SOURCE_NOT_APPROVED')return {
    status:'BLOCKED',code:'SHADOW_SOURCE_NOT_APPROVED',actualExecutionSha:null,
    requestedSourceSha:request.sourceSha,candidateExecuted:false,
    providerCalls:0,d1Writes:0,schedulerWrites:0};
   throw error;
  }
 }
 if(request.operation==='theme-common-tests'){
  const approved=host.approvedSources?.[request.sourceSha];need(approved,'SOURCE_NOT_APPROVED_FOR_EXECUTION');need(approved.branch===request.sourceBranch,'APPROVED_SOURCE_BRANCH_MISMATCH');
  if(os.freemem()/1048576<(policy.operations[request.operation].minimumFreeMiB??policy.minimumFreeMiBForHeavy))return {status:'BLOCKED',code:'RESOURCE_WAIT_MEMORY',retry:'RESUME_WITH_NEW_REQUEST_WHEN_RESOURCE_CHANGES',candidateExecuted:false};
  const manifest=JSON.parse(fs.readFileSync(path.join(approved.root,'manifest.json')));need(digest(JSON.stringify(manifest.files))===approved.manifestSha256,'APPROVED_MANIFEST_DRIFT');
  const source=path.join(workspace,'source');fs.mkdirSync(source);
  for(const [relative,sha] of Object.entries(manifest.files)){const bytes=fs.readFileSync(path.join(approved.root,'source',relative));need(digest(bytes)===sha,'APPROVED_SOURCE_FILE_DRIFT');const dest=path.join(source,relative);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes,{flag:'wx'});}
  const tmp=path.join(workspace,'tmp'),home=path.join(workspace,'home');fs.mkdirSync(tmp);fs.mkdirSync(home);
  const env={SystemRoot:process.env.SystemRoot,ComSpec:process.env.ComSpec,PATH:path.dirname(process.execPath),TEMP:tmp,TMP:tmp,USERPROFILE:home,HOME:home,CI:'true',ZGMINI_DATA_ROOT:path.join(tmp,'fixture-data')};
  const args=['--max-old-space-size=128','--test','--test-concurrency=1',...approved.tests];
  const run=await new Promise(resolve=>{const child=spawn(process.execPath,args,{cwd:source,env,windowsHide:true,stdio:['ignore','pipe','pipe']});let text='',truncated=false;
   const add=b=>{if(text.length<131072)text+=b.toString();else truncated=true;};child.stdout.on('data',add);child.stderr.on('data',add);child.on('error',()=>resolve({code:-1,text:'',truncated}));child.on('exit',code=>resolve({code,text,truncated}));});
  const stats=run.text.split(/\r?\n/).filter(x=>/^.?\s*(tests|pass|fail|cancelled|skipped|todo) \d+$/.test(x)).slice(-8);
  return {status:run.code===0?'PASS':'FAIL',code:run.code===0?'APPROVED_TESTS_PASS':'APPROVED_TESTS_FAILED',exitCode:run.code,statistics:stats,actualExecutionSha:request.sourceSha,truncated:run.truncated,providerCalls:0,d1Writes:0};
 }
 throw Object.assign(new Error('OPERATION_NOT_ALLOWED'),{code:'OPERATION_NOT_ALLOWED'});
}



// Candidate A-grade operation. Requires a separately B-approved immutable
// source bundle; never downloads or dynamically selects executable code.

const SHADOW_BRANCH='codex/theme-fear-greed-integration-20261025';
const SHADOW_ENTRY='scripts/pc-writer/theme-config-tool.mjs';
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const sha=digest;

function safeRegular(file,root){
 const real=fs.realpathSync(file);
 need(real.startsWith(root+path.sep),'SHADOW_BUNDLE_PATH_ESCAPE');
 need(fs.statSync(real).isFile()&&!fs.lstatSync(file).isSymbolicLink(),
  'SHADOW_BUNDLE_NOT_REGULAR');
 return fs.readFileSync(real);
}

function verifyApprovedShadowBundle({request,host}){
 need(request?.sourceRepository==='ansqhd5774-Choi/zgmini',
  'SHADOW_REPOSITORY_DENIED');
 need(request.sourceBranch===SHADOW_BRANCH,'SHADOW_BRANCH_DENIED');
 need(SHA40.test(request.sourceSha??''),'SHADOW_SHA_INVALID');
 const approved=host?.approvedSources?.[request.sourceSha];
 need(approved?.branch===SHADOW_BRANCH&&approved?.entrypoint===SHADOW_ENTRY,
  'SHADOW_SOURCE_NOT_APPROVED');
 need(SHA64.test(approved.manifestSha256??''),'SHADOW_MANIFEST_SHA_INVALID');
 need(path.isAbsolute(approved.root??''),'SHADOW_ROOT_NOT_ABSOLUTE');
 const root=fs.realpathSync(approved.root);
 need(fs.statSync(root).isDirectory(),'SHADOW_ROOT_NOT_DIRECTORY');
 const manifestBytes=safeRegular(path.join(root,'manifest.json'),root);
 need(sha(manifestBytes)===approved.manifestSha256,'SHADOW_MANIFEST_DRIFT');
 let manifest;
 try{manifest=JSON.parse(manifestBytes.toString('utf8'));}
 catch{need(false,'SHADOW_MANIFEST_INVALID');}
 need(manifest.sourceSha===request.sourceSha&&
  manifest.sourceBranch===SHADOW_BRANCH&&
  manifest.entrypoint===SHADOW_ENTRY,'SHADOW_MANIFEST_IDENTITY');
 const files=manifest.files;
 need(files&&typeof files==='object'&&!Array.isArray(files)&&
  Object.keys(files).length>0&&Object.keys(files).length<=300,
  'SHADOW_MANIFEST_FILES_INVALID');
 need(Object.hasOwn(files,SHADOW_ENTRY),'SHADOW_ENTRY_MISSING');
 const sourceRoot=fs.realpathSync(path.join(root,'source'));
 need(sourceRoot.startsWith(root+path.sep),'SHADOW_SOURCE_ROOT_ESCAPE');
 for(const [rel,expected] of Object.entries(files)){
  need(typeof rel==='string'&&rel.length<=240&&
   (/^(scripts\/pc-writer|worker|config|docs|examples)\/[A-Za-z0-9_.\/-]+$/.test(rel)||
    /^vendor\/hyparquet-1\.31\.2\/[A-Za-z0-9_.\/-]+$/.test(rel)||
    rel==='package.json')&&
   !rel.split('/').includes('..')&&SHA64.test(expected),
   'SHADOW_MANIFEST_FILE_PATH_INVALID');
  const file=path.resolve(sourceRoot,...rel.split('/'));
  need(sha(safeRegular(file,sourceRoot))===expected,'SHADOW_SOURCE_FILE_DRIFT');
 }
 // A verified manifest is insufficient if unlisted .mjs files remain beside
 // approved modules: Node could import those through relative resolution.
 const listed=new Set(Object.keys(files));
 const discovered=new Set();
 const pending=[{dir:sourceRoot,prefix:''}];
 while(pending.length){
  const {dir,prefix}=pending.pop();
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const rel=prefix?prefix+'/'+entry.name:entry.name;
   const file=path.join(dir,entry.name);
   need(!fs.lstatSync(file).isSymbolicLink(),
    'SHADOW_SOURCE_UNLISTED_OR_LINKED');
   if(entry.isDirectory())pending.push({dir:file,prefix:rel});
   else{
    need(entry.isFile()&&listed.has(rel),
     'SHADOW_SOURCE_UNLISTED_OR_LINKED');
    discovered.add(rel);
   }
   need(discovered.size+pending.length<=600,
    'SHADOW_SOURCE_INVENTORY_UNBOUNDED');
  }
 }
 need(discovered.size===listed.size,'SHADOW_SOURCE_MANIFEST_INCOMPLETE');
 return {sourceRoot,entrypoint:path.join(sourceRoot,...SHADOW_ENTRY.split('/')),
  sourceSha:request.sourceSha,verifiedFileCount:Object.keys(files).length};
}

function interpretShadowOutcome({exitCode,stdout='',stderr=''}){
 need(typeof stdout==='string'&&typeof stderr==='string'&&
  Buffer.byteLength(stdout)<=2_000_000&&Buffer.byteLength(stderr)<=2_000_000,
  'SHADOW_OUTPUT_BOUNDS');
 let result;
 try{result=JSON.parse(stdout.trim()||stderr.trim());}
 catch{need(false,'SHADOW_OUTPUT_JSON_INVALID');}
 need(result&&typeof result==='object','SHADOW_OUTPUT_INVALID');
 // The CLI writes STOP JSON to stderr and exits 2 when source data is missing.
 // Return a short public code, never the underlying stdout/stderr or raw data.
 if(result.status==='STOP'){
  need(result.d1Writes===0&&result.schedulerWrites===0,
   'SHADOW_READONLY_CONTRACT_NOT_PROVEN');
  const reason=typeof result.reason==='string'&&
   /^[A-Z][A-Z0-9_]{2,99}$/.test(result.reason)?result.reason:'SHADOW_SOURCE_STOP';
  return {status:'BLOCKED',code:reason,executionMode:'APPROVED_READONLY_SHADOW',
   providerCalls:0,d1Writes:0,schedulerWrites:0,
   checkpointPersistence:'TRANSIENT_MEMORY_ONLY'};
 }
 need(result.providerCalls===0&&result.d1Writes===0&&
  result.schedulerWrites===0&&result.publicConnection==='NOT_ACTIVATED'&&
  result.checkpointPersistence==='TRANSIENT_MEMORY_ONLY',
  'SHADOW_READONLY_CONTRACT_NOT_PROVEN');
 need(Array.isArray(result.publicTargetIds)&&new Set(result.publicTargetIds).size===result.publicTargetIds.length&&
  result.publicTargetIds.length>=10,'SHADOW_PUBLIC_TARGETS_UNDER_MINIMUM');
 const c=result.coverage?.public;
 need(c&&[c.themes,c.expectedPhases,c.complete,c.blocked,c.pending].every(n=>
  Number.isSafeInteger(n)&&n>=0)&&c.themes===result.publicTargetIds.length&&
  c.expectedPhases===2*c.themes&&c.complete+c.blocked+c.pending===c.expectedPhases,
  'SHADOW_PUBLIC_COVERAGE_INVALID');
 // Private configuration replay is diagnostic only. A private provisional
 // adapter can exit 2 while every public phase has genuinely completed.
 const p=result.coverage?.private;
 const privateValid=p&&Number.isSafeInteger(p.themes)&&p.themes>=0&&
  p.expectedPhases===2*p.themes&&
  [p.complete,p.blocked,p.pending].every(n=>Number.isSafeInteger(n)&&n>=0)&&
  p.complete+p.blocked+p.pending===p.expectedPhases&&
  ['COMPLETE','PARTIAL','RUNNING','INCOMPLETE','NOT_APPLICABLE'].includes(p.status);
 const privateCoverage=privateValid?{status:p.status,themes:p.themes,
  expectedPhases:p.expectedPhases,complete:p.complete,blocked:p.blocked,
  pending:p.pending}:null;
 need(privateValid,'SHADOW_PRIVATE_COVERAGE_INVALID');
 const publicComplete=c.status==='COMPLETE'&&
  c.complete===c.expectedPhases&&c.blocked===0&&c.pending===0;
 const normalExit=exitCode===0&&result.status==='COMPLETE'&&
  ['COMPLETE','NOT_APPLICABLE'].includes(privateCoverage.status)&&
  privateCoverage.blocked===0&&privateCoverage.pending===0;
 const privateOnlyPartial=exitCode===2&&result.status==='PARTIAL'&&
  privateCoverage?.status==='PARTIAL'&&privateCoverage.blocked>0;
 const complete=publicComplete&&(normalExit||privateOnlyPartial);
 // Only bounded, enumerated phase diagnostics leave the Controller. Never
 // return source results, stdout/stderr, error messages or checkpoint data.
 const safe=(value,re,fallback)=>typeof value==='string'&&re.test(value)?value:fallback;
 const phaseRows=Array.isArray(result.results)?result.results.slice(0,64).map(row=>({
  id:safe(row?.id,/^[a-z0-9][a-z0-9-]{0,79}$/,'REDACTED'),
  kind:['confirmed','provisional'].includes(row?.kind)?row.kind:'REDACTED',
  status:['COMPLETE','BLOCKED'].includes(row?.status)?row.status:'UNKNOWN',
  stage:safe(row?.stage,/^[a-z][a-z0-9-]{0,39}$/,null),
  code:safe(row?.code,/^[A-Z][A-Z0-9_]{0,99}$/,null)
 })):[];
 // The shared Controller's idempotent replay accepts only PASS/FAIL/BLOCKED/
 // STATE_UNKNOWN. Keep partial coverage explicit without persisting a status
 // that cannot be returned for the same requestId on a later readback.
 return {status:complete?'PASS':'BLOCKED',replayStatus:complete?'COMPLETE':'PARTIAL',
  code:complete?'SHADOW_PUBLIC_REPLAY_COMPLETE':'SHADOW_PUBLIC_REPLAY_REVIEW',
  executionMode:'APPROVED_READONLY_SHADOW',
  publicTargetCount:c.themes,publicPhases:c.expectedPhases,
  publicComplete:c.complete,publicBlocked:c.blocked,publicPending:c.pending,
  publicCoverageStatus:publicComplete?'COMPLETE':'PARTIAL',
  privateCoverage,privateCoverageStatus:privateCoverage?.status??'UNKNOWN',
  phaseRows,phaseRowsTruncated:Array.isArray(result.results)&&result.results.length>64,
  sourceMode:['EXISTING_LOCAL_SAVED_ONLY','SAVED_PLUS_PUBLIC_API_AND_D1_READS',
   'CUSTOM_ADAPTER_UNVERIFIED'].includes(result.sourceMode)?result.sourceMode:null,
  d1Reads:Number.isSafeInteger(result.d1Reads)&&result.d1Reads>=0?result.d1Reads:null,
  publicApiReads:Number.isSafeInteger(result.publicApiReads)&&result.publicApiReads>=0?
   result.publicApiReads:null,
  providerCalls:0,d1Writes:0,schedulerWrites:0,
  checkpointPersistence:'TRANSIENT_MEMORY_ONLY'};
}

async function runApprovedShadowReadOnly({request,host,dataRoot,
 // The parent Controller worker has a 240s deadline. Leave 30s for cleanup,
 // protected-state postchecks, and the result upload on a slow Windows PC.
 timeoutMs=210000,spawnImpl=spawn}={}){
 const bundle=verifyApprovedShadowBundle({request,host});
 need(typeof dataRoot==='string'&&path.isAbsolute(dataRoot),
  'SHADOW_DATA_ROOT_INVALID');
 const dataReal=fs.realpathSync(dataRoot);
 need(fs.statSync(dataReal).isDirectory(),'SHADOW_DATA_ROOT_NOT_DIRECTORY');
 const env={SystemRoot:process.env.SystemRoot,ComSpec:process.env.ComSpec,
  PATH:path.dirname(process.execPath),USERPROFILE:process.env.USERPROFILE,
  APPDATA:process.env.APPDATA,CLOUDFLARE_API_TOKEN:process.env.CLOUDFLARE_API_TOKEN,
  TEMP:process.env.TEMP,TMP:process.env.TMP,
  ZGMINI_DATA_ROOT:dataReal};
 const launched=await new Promise(resolve=>{
  const child=spawnImpl(process.execPath,
   ['--max-old-space-size=384',bundle.entrypoint,'--platform-shadow'],
   {cwd:bundle.sourceRoot,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  let stdout='',stderr='',overflow=false,timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;child.kill();},timeoutMs);
  child.stdout.on('data',b=>{
   if(Buffer.byteLength(stdout)+b.length>2_000_000){overflow=true;child.kill();}
   else stdout+=b.toString('utf8');
  });
  child.stderr.on('data',b=>{
   if(Buffer.byteLength(stderr)+b.length>2_000_000){overflow=true;child.kill();}
   else stderr+=b.toString('utf8');
  });
  child.on('error',()=>{clearTimeout(timer);resolve({exitCode:-1,stdout:'',stderr:'',overflow,timedOut});});
  child.on('close',code=>{clearTimeout(timer);
   resolve({exitCode:code,stdout,stderr,overflow,timedOut});});
 });
 need(!launched.timedOut,'SHADOW_RUNTIME_TIMEOUT');
 need(!launched.overflow,'SHADOW_RUNTIME_OUTPUT_OVERFLOW');
 const outcome=interpretShadowOutcome(launched);
 return {...outcome,actualExecutionSha:bundle.sourceSha,
  requestedSourceSha:request.sourceSha,candidateExecuted:true,
  approvedFileCount:bundle.verifiedFileCount};
}

// Controller-only asynchronous probes; retain synchronous installer APIs.
function schedulerProbeAsync(args,{timeout,maxBuffer}){
 return new Promise(resolve=>{
  const child=spawn(path.join(process.env.SystemRoot||'C:/Windows','System32','schtasks.exe'),args,{windowsHide:true,stdio:['ignore','pipe','pipe']});
  const chunks=[],stderrChunks=[];let size=0,stderrSize=0,error;
  const stop=reason=>{error??=new Error(reason);try{child.kill();}catch{}};
  const timer=setTimeout(()=>stop('SCHTASKS_TIMEOUT'),timeout);
  child.stdout.on('data',chunk=>{size+=chunk.length;if(size>maxBuffer)stop('SCHTASKS_MAX_BUFFER');else chunks.push(chunk);});
  child.stderr.on('data',chunk=>{stderrSize+=chunk.length;if(stderrSize>maxBuffer)stop('SCHTASKS_MAX_BUFFER');else stderrChunks.push(chunk);});
  child.on('error',e=>{error=e;});
  child.once('close',(status,signal)=>{clearTimeout(timer);resolve({status,signal,error,stdout:Buffer.concat(chunks),stderr:Buffer.concat(stderrChunks)});});
 });
}
export async function nativeTaskXmlAsync(task){
 const r=await schedulerProbeAsync(['/Query','/TN',task,'/XML'],{timeout:12000,maxBuffer:262144});
 if(r.error||r.signal||r.status!==0)throw r.error??new Error('SCHTASKS_QUERY_FAILED');
 return r.stdout;
}
export async function nativeRetiredIranEvidenceAsync(probe=schedulerProbeAsync){
 const opt={timeout:15000,maxBuffer:4000000};
 const exact=await probe(['/Query','/TN',retiredIranTask,'/XML'],opt);
 // Inventory cannot change the outcome when exact lookup is active or uncertain.
 if(!exact||exact.error||exact.signal||exact.status!==1||!taskNotFound(decodeTaskOutput(exact.stderr??Buffer.alloc(0))))
  return attestRetiredIranAbsence({exact});
 return attestRetiredIranAbsence({exact,inventory:await probe(['/Query','/FO','CSV','/NH'],opt)});
}
export async function protectedStateAsync(dataRoot,{queryTask,includeWriterFiles=true,tasks=activeTasks}={}){
 const output=protectedState(dataRoot,{includeWriterFiles,tasks});
 if(queryTask)for(const task of tasks){
  need(activeTasks.includes(task),'PROTECTED_TASK_SCOPE_NOT_ALLOWED');
  output.tasks[task]=digest(await queryTask(task));
 }
 return output;
}
