import {projectS64078BacklogReadonly,projectS6OnceJournalReadonly,s6OncePinnedApprovalCheckoutBytes,inspectS6OnceJournalReadonly} from '../controller/s6-journal-readonly.mjs';
export {projectS64078BacklogReadonly,projectS6OnceJournalReadonly,s6OncePinnedApprovalCheckoutBytes,inspectS6OnceJournalReadonly};
// Fixed one-shot Windows read-only process/operating-mode inventory.
// Never capture or publish process command lines, the full environment, secrets,
// user profiles, credentials or DB content. The sole fixed orphan self-nonce
// diagnostic performs an in-process equality comparison without returning either value.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {classifyRunnerExecutableProof} from './runner-watchdog.mjs';
import {parseOriginProof} from '../watchdog-b/activation-first-fail-readonly.mjs';
import {fileURLToPath} from 'node:url';
import {authenticate,validateSeat} from './pc-host-inventory-readonly.mjs';
import {uploadResultPairAtomic} from '../writer-config-b/result-pair-atomic.mjs';
import {collectAutomationStatus} from './automation-status.mjs';
import {installedControllerBPolicy} from './maintenance-contract.mjs';
import {inspectCiControllerBReceiptRootReadonly} from './ci-controller-b-receipt-root-readonly.mjs';
import {inspectCiControllerBActivationReadonly} from './ci-controller-b-activation-readonly.mjs';
import {inspectCiNativePublisherLocalReadonly} from './ci-native-publisher-local-readonly.mjs';
import {inspectReceiptCOperatorServiceReadonly,inspectReceiptCFixedPathsReadonly} from './ci-controller-b-c-operator-readonly.mjs';
import {inspectProviderActivity} from '../controller/provider-activity-runtime-readonly.mjs';
import {inspectHttp32TwoHostCheckpoints} from '../controller/http32-two-host-checkpoints-readonly.mjs';
import {inspectSidecarSourceGate} from '../controller/fear-greed-archive-readonly.mjs';
import {inspectCnnCurrentPointReadback,inspectCnnReferencePointReadback,validCnnReferencePoint} from '../controller/cnn-public-d1-api-readback-readonly.mjs';
import {inspectW01PublicReadback} from '../controller/writer-publication-evidence-readonly.mjs';
import {inspectBreadthPublicReadback} from '../controller/breadth-public-api-readback-readonly.mjs';
import {inspectGrowthPublicReadback} from '../controller/growth-public-d1-api-readback-readonly.mjs';
import {inspectCnnGitPredicatesReadonly} from '../controller/cnn-sidecar-git-predicates-readonly.mjs';
import {inspectSidecarBManifestPreimageReadonly,inspectSidecarBResourceFlagsReadonly,inspectSidecarBCoreReadinessReadonly} from '../sidecar-b/operating-probe.mjs';
import {maintenanceLockStatus} from './maintenance-lock.mjs';
import {collectControllerLedgerEvidence} from './shared-ops-controller-installation-state.mjs';
import {readMaintenanceRecoveryStatus,protectedSnapshot,backlogPauseWindows,loadApprovedPackage} from './update.mjs';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';
import {inspect7735StageContentReadonly} from './controller-7735-stage-content-readonly.mjs';
import {inspect7735BacklogBytesReadonly} from './controller-7735-backlog-byte-readonly.mjs';
import {inspect7735OriginalCasReadonly} from './controller-7735-original-cas-readonly.mjs';
import {REQUEST5667,observe5667PreSwitchWindows,plan5667PreSwitchIntakeRecovery} from './controller-intake-recovery.mjs';
import {trustedReceiptDirectory} from './independent-cas-watchdog-runtime.mjs';
import {createHash} from 'node:crypto';
import {R6_TARGET,R6_SOURCE_SHA256,R6_CONTROLLER_SHA,R6_CONTROLLER_FILES} from '../watchdog-b/standby-r6-contract.mjs';
import {inspectTask as inspectMarketParquetTask} from './marketparquet-task-source-readonly.mjs';
import {inspectServiceTaskInventoryReadonly} from '../controller/process-inventory-readonly.mjs';
import {inspectActiveTaskActionFingerprintsReadonly,ACTIVE_TASK_ACTIONS_PROBE} from '../controller/active-task-action-fingerprint-readonly.mjs';
import {inspectSecArchiveCoverage} from './company-sec-archive-coverage-readonly.mjs';
import {identityCollectionContext} from './independent-cas-operation-handlers.mjs';
import {inspectCompanyUniverseSources} from '../controller/company-universe-sources-readonly.mjs';
import {inspectW03PaidPrivateReadonly,inspectD05PaidThemeFinalOutputsReadonly,inspectD05ConfiguredRegistrationReadonly} from './w03-paid-private-readonly.mjs';
import {validateRunnerJobRefs,inspectRunnerJobHistory} from './runner-job-history-readonly.mjs';
import {inspectW06FixedReceiptsReadonly} from '../controller/w06-fixed-receipt-readonly.mjs';
import {inspectW06TaskCadenceReadonly,PROBE as W06_TASK_CADENCE_PROBE} from '../controller/w06-cnn-task-cadence-readonly.mjs';
import {inspectW043409SourcePreflightReadonly} from './w04-3409-source-preflight-readonly.mjs';
import {inspectOrphanSeatMapReadonly} from './supervisor-orphan-seat-readonly.mjs';
import {inspectOrphanConsoleCohortReadonly} from './supervisor-orphan-console-readonly.mjs';
import {inspectOrphanOwnerPreimageReadonly} from './supervisor-orphan-owner-preimage-readonly.mjs';
import {inspectOrphanRunnerSelfNonceReadonly} from './supervisor-orphan-runner-self-nonce-readonly.mjs';
import {inspectOrphanSixBirthBoundReadonly} from './supervisor-orphan-six-birth-bound-readonly.mjs';
import {inspectOrphanSixRunnerBinaryReadonly,ORPHAN_SIX_BINARY_PROBE} from './supervisor-orphan-six-runner-binary-readonly.mjs';
import {inspect3409ArchivedReceiptReadonly} from './w04-3409-archive-receipt-readonly.mjs';
import {inspect3516ArchivedReceiptReadonly} from './w04-3516-archive-receipt-readonly.mjs';
import {inspect3409OperatorFileSafetyReadonly} from './w04-3409-operator-file-safety-readonly.mjs';

export const TITLE='pc-process-inventory-readonly';
export const SCHEMA='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1';
export const ROLE_OPERATION='process-inventory-readonly';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const TARGET2960='pc-update-e8767e20-6bad-4418-97c6-561cf79a8213';
const PROBE2960='w05-2960-maintenance-status-readonly';
const TARGET3409='pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0';
const PROBE3409='w04-3409-maintenance-status-readonly';
const ER1_TARGET='pc-update-f4ad863b-608b-4c04-b23c-921a8b4823fe';
const ER1_PROBE='w04-3587-postcheck-link-readonly';
const ER1_CONTROLLER_SHA='502aac841475fa94b7cc9d56c028fd38b0554831';
const ER1_POSTCHECK_ISSUE=3590,ER1_POSTCHECK_RUN=45617472368,ER1_POSTCHECK_JOB=139216506442;
const TARGET3516='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1';
const PROBE3516='w04-3516-maintenance-status-readonly';
const MAINTENANCE_RECEIVER_PROBE='maintenance-receiver-readonly';
const WATCHDOG_6199_OUTCOME_PROBE='watchdog-6199-refresh-outcome-readonly';
export function isWatchdog6199TargetRunner(runnerName){return runnerName==='zgmini-pc-04';}
const WATCHDOG_6199_REQUEST='61280000-0000-4000-8000-202612070001';
const WATCHDOG_6199_ISSUE=6199;
const WATCHDOG_6199_SOURCE_SHA='3fba859d360d46610337cd93a993d907a0e9d7ee';
const WATCHDOG_6199_MANIFEST_SHA256='acd4f89000f218fc9beff6553afa13c8c4af5f7c837dee6654448e878b769f77';
const WATCHDOG_6199_BODY_SHA256='9557feb413bfe45667dd0667b1c21a95dda85ccea2ce1102aa2bf189be03212b';
const WATCHDOG_6199_FINGERPRINT='602f69fe9ac17dc74bee6a8b054b15960bb0f21dff2f4b95ed0bbb5ef4e9fc64';
const CONTROLLER3516='83679b013ac9a9820331d93311ec97e572b18e13';
const BEFORE3516='6b3c9c0ce77354d81babe4c9ea7785663c6c2cb4';
const TARGET4938='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
const PROBE4938='w04-4938-maintenance-status-readonly';
const PROBE5259='wp06-5259-maintenance-status-readonly';
const GENERIC_RECOVERY_CAS_PROBE='installed-recovery-cas-readonly';
const PROBE7716_DRAIN='controller-7716-drain-ledger-readonly';
const REQUEST7716_DRAIN='pc-update-77160000-0000-4000-8000-202612160001';
const REQUEST7716_SUCCESSOR='pc-update-77160000-0000-4000-8000-202612160002';
const validRecoveryCasId=id=>typeof id==='string'&&/^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id);
const TARGET5259='pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f';
const CONTROLLER5259='86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d';
const BEFORE5259='d3cdc35afaf0d741b51ff29e7890b2a2372372a6';
const CONTROLLER4938='0323d47515b6be1687f3b93084461bd095554320';
const BEFORE4938='15c109dcc2e64a9d2d443f50efc7fe4ce06ff807';
const POST4938=4942;
// #4834: one fixed local Controller report pointer. Never accept caller paths,
// arbitrary run IDs, or a request to execute/retry the original operation.
const CORE_STATUS_4834_RUN=46367002244;
const CORE_STATUS_4834_ATTEMPT=1;
const CORE_STATUS_4834_SEAT=1;
const CORE_STATUS_4834_JOB='run-46367002244-1-seat-1';
const CORE_STATUS_4834_REQUEST='pc-p4-core-status-20261130';
const PROBE4834='p4-core-status-first-fail-readonly';
const D05_WRITER_PROBE='d05-writer-checkpoint-readonly';
const D05_PRIVATE_RECEIPT_PROBE='d05-private-final-events-readonly';
const D05_THEME_PROBE='d05-theme-final-outputs-readonly';
const D05_REGISTERED_PROBE='d05-configured-registration-readonly';
const C3160_PROBE='c3160-rollback-cas-readonly';
const W05_2821_RECOVERY_PROBE='w05-2821-recovery-cas-readonly';
const WATCHDOG_6128_CAS_PROBE='watchdog-6128-refresh-cas-readonly';
const WATCHDOG_6128_CAS_REQUEST='61280000-0000-4000-8000-202612060004';
const WATCHDOG_6128_CAS_ISSUE=6180;
const WATCHDOG_6128_CAS_MANIFEST_SHA256='5508893fe6f4edc510d95b816c4009f50874eec80d9c9d98ff91b4017475fcfe';
const MAINTENANCE_6128_REQUEST='61280000-0000-4000-8000-202612060002';
const MAINTENANCE_6128_ISSUE=6175;
const MAINTENANCE_6128_SOURCE_SHA='3fba859d360d46610337cd93a993d907a0e9d7ee';
const MAINTENANCE_6128_MANIFEST_SHA256='86c7671ad4b969896787b6d909ff0064863cfc93463e421429391ddace581e89';
const MAINTENANCE_6128_BODY_SHA256='3c7c636c373e58d2a2f321b1d7e70a7bd6669493d5d1135d5fd5335c69dc4aa4';
const MAINTENANCE_6128_FINGERPRINT='b868468771bb5138b959cfc1f8327a9d15c43439d771baf813c17ca0ce8affd2';
const CNN_STATIC_GUARD_PROBE='cnn-sidecar-static-guard-readonly';
const CNN_GIT_PREDICATES_PROBE='cnn-sidecar-git-predicates-readonly';
const CNN_B_PINS_PROBE='cnn-sidecar-b-preimage-pins-readonly';
const CNN_B_RESOURCE_PROBE='cnn-sidecar-b-resource-readonly';
const CNN_B_CORE_PROBE='cnn-sidecar-b-core-readonly';
const W06_FIXED_TASK_PROBE=W06_TASK_CADENCE_PROBE;
const ACTIVE_TASK_ACTIONS_FIXED_PROBE=ACTIVE_TASK_ACTIONS_PROBE;
const MAX_BYTES=32768;
const R3_WATCHDOG_PREIMAGE_PROBE='controller-standby-watchdog-preimage-readonly';
const R3_WMI_PROBE='controller-standby-runner-wmi-readonly';
const ORPHAN_SEAT_MAP_PROBE='controller-orphan-seat-map-readonly';
const ORPHAN_CONSOLE_COHORT_PROBE='controller-orphan-console-cohort-readonly';
const ORPHAN_OWNER_CAS_PROBE='controller-orphan-owner-cas-readonly';
// Existing 2026-11-26T23:34:48Z operating #4171: historical old-owner
// raw bytes only. Read-only CAS pins, NEVER a new Owner B approval.
const ORPHAN_SELF_NONCE_PROBE='controller-orphan-runner-self-nonce-readonly';
const ORPHAN_SIX_WMI_BIRTH_PROBE='controller-orphan-six-wmi-birth-readonly';
const ORPHAN_SIX_RUNNER_BINARY_PROBE=ORPHAN_SIX_BINARY_PROBE;
const ORPHAN_SELF_NONCE_PREIMAGE=Object.freeze({
 ownerSha256:'4fd973b5db9a291a8fa7359e3dc65f32488fb5aa2039fd3d3f425004b5ff4dc3',
 hostSha256:'da40637d29d699891fb9199b5e35cc91fc9a2046bbb3257f48a59c231ad25588',
 heartbeatSha256:'fce43d7d5d89c03a316af098b9c3475000b94def65d803e8e10b7978f9fced7e'
});
const R4_RUNTIME_PROBE='controller-standby-r4-runtime-readonly';
const R5_RUNTIME_PROBE='controller-standby-r5-runtime-readonly';
const R6_RUNTIME_PROBE='controller-standby-r6-runtime-readonly';
const S6_PREIMAGE_PROBE='controller-s6-once-approval-preimage-readonly';
const S6_NEXT_PREIMAGE_PROBE='controller-s6-next-preimage-readonly';
const S6_PREDRAIN_INPUTS_PROBE='controller-s6-predrain-inputs-readonly';
const S6_JOURNAL_PROBE='controller-s6-once-journal-readonly';
const S6_RECEIVER_LEDGER_PROBE='controller-s6-once-receiver-ledger-readonly';
const S6_JOURNAL_REQUEST='pc-s6-d7c0a971-5219-4a3a-9dce-30b0543b0e72';
const S6_JOURNAL_APPROVAL_SHA='b8fed5bebec6a473730ed0b09ede5b5dc173db53af5cfc1e619e34a45bb8aefd';
// Second exact S6 B outcome (#4069) needs its own read-only local claim/phase.
// Reuse the original inspection contract; never accept an Issue-selected target.
const S6_CURRENT_JOURNAL_PROBE='controller-s6-4069-journal-readonly';
const S6_CURRENT_JOURNAL_REQUEST='pc-s6-63afb126-72dc-4ec5-a721-4819771fa9ee';
const S6_CURRENT_JOURNAL_APPROVAL_SHA='1fceeba061f7f8731811220b27cac245bd91d44e87d68935cd8475117f094141';
const S6_INSTALLED_MAINTAINER='05ef3bd6b5dc753c5abfbecccacc09375eb18d10';
// Both source IDs have identical authorized 7 runtime file bytes; the later
// 7-to-7 handoff changed CI B policy only. Never accept an arbitrary SHA.
const S6_CURRENT_MAINTAINER_SOURCES=new Set([
 '20a2939d419675ede3e8ab38a3ea3b70756981ac',
 '5a85f803fd9cb280561395f88a3544ee8e7d4660'
]);
const R4_GUARDIAN_ORIGIN_PROBE='controller-standby-r4-guardian-origin-readonly';
const CI_RECEIPT_ROOT_PROBE='ci-controller-b-receipt-root-readonly';
const CI_CONTROLLER_B_ACTIVATION_PROBE='ci-controller-b-activation-readonly';
const CI_NATIVE_PUBLISHER_LOCAL_PROBE='ci-native-publisher-local-readonly';
const CI_CONTROLLER_B_POLICY_CAS_PROBE='ci-controller-b-policy-cas-readonly';
// Existing A only: observe whether the same fixed WMI process-path query
// used by the candidate Watchdog can classify installed Runner executables.
// This single instant is NOT an owner/child-exit proof and cannot promote Standby.
export function classifyR3RunnerWmiRows(raw,{
 controllerRoot='E:/ZGmini/automation/pc-control',
 canonicalize=fs.realpathSync.native
}={}){
 const base={schema:'ZGMINI_R3_STANDBY_RUNNER_WMI_A_V1',
  evidence:'SINGLE_INSTANT_WMI_NOT_PROMOTION_AUTHORIZATION',
  promotionApproved:false,operationalWrites:0,providerCalls:0,d1Writes:0};
 const unknown=(code)=>({...base,status:'STATE_UNKNOWN',code,watchdogPromotionProof:'UNVERIFIED',
  controllerListenerCount:null,controllerWorkerCount:null,unknownPathCount:null,
  unknownListenerCount:null,unknownWorkerCount:null,
  missingWmiPathCount:null,nonAbsoluteWmiPathCount:null,
  canonicalizationFailedCount:null,
  unknownSession0Count:null,unknownServiceAncestorCount:null,
  unknownSession0ServiceAncestorCount:null,serviceObservationUnavailableCount:null});
 if(!raw||!Array.isArray(raw.rows)||raw.rows.length>256)
  return unknown('STANDBY_WMI_ROWS_UNVERIFIED');
 let root;
 try{root=path.win32.normalize(canonicalize(controllerRoot)).toLowerCase();}
 catch{return unknown('STANDBY_WMI_CONTROLLER_ROOT_UNVERIFIED');}
 if(!path.win32.isAbsolute(root)||!root.endsWith('\\')&&root.length<5)
  return unknown('STANDBY_WMI_CONTROLLER_ROOT_UNVERIFIED');
 const prefix=root.replace(/[\\]+$/,'')+'\\runners\\';
 const seen=new Set();let listeners=0,workers=0,unknownPaths=0;
 let unknownListenerCount=0,unknownWorkerCount=0;
 let missingWmiPathCount=0,nonAbsoluteWmiPathCount=0,canonicalizationFailedCount=0;
 let unknownSession0Count=0,unknownServiceAncestorCount=0;
 let unknownSession0ServiceAncestorCount=0,serviceObservationUnavailableCount=0;
 const uncertain=(name,kind,row)=>{
  const session0=row.sessionId===0,serviceAncestor=row.serviceAncestor===true;
  if(session0)unknownSession0Count++;
  if(serviceAncestor)unknownServiceAncestorCount++;
  if(session0&&serviceAncestor)unknownSession0ServiceAncestorCount++;
  if(row.serviceObservationAvailable!==true)serviceObservationUnavailableCount++;
  unknownPaths++;
  if(name==='runner.listener.exe')unknownListenerCount++;
  else unknownWorkerCount++;
  if(kind==='MISSING')missingWmiPathCount++;
  else if(kind==='NON_ABSOLUTE')nonAbsoluteWmiPathCount++;
  else canonicalizationFailedCount++;
 };
 for(const row of raw.rows){
  const name=typeof row?.name==='string'?row.name.toLowerCase():'';
  if(!Number.isSafeInteger(row?.pid)||row.pid<1||seen.has(row.pid)||
   !['runner.listener.exe','runner.worker.exe'].includes(name))
   return unknown('STANDBY_WMI_PROCESS_SHAPE_INVALID');
  seen.add(row.pid);
  if(typeof row.executablePath!=='string'||!row.executablePath){
   uncertain(name,'MISSING',row);continue;
  }
  if(!path.win32.isAbsolute(row.executablePath)){
   uncertain(name,'NON_ABSOLUTE',row);continue;
  }
  let exe;
  try{exe=path.win32.normalize(canonicalize(row.executablePath)).toLowerCase();}
  catch{uncertain(name,'CANONICALIZATION',row);continue;}
  if(!path.win32.isAbsolute(exe)){uncertain(name,'NON_ABSOLUTE',row);continue;}
  if(exe.startsWith(prefix)){
   if(name==='runner.listener.exe')listeners++;
   else workers++;
  }
 }
 // Compare the same sampled rows with the actual Watchdog classifier, not
 // a second WMI query or a duplicate service exception. Preserve raw R3 status.
 const watchdogPromotionProof=classifyRunnerExecutableProof(raw.rows,{controllerRoot,canonicalize});
 if(unknownPaths)return {...base,watchdogPromotionProof,status:'STATE_UNKNOWN',code:'STANDBY_WMI_EXECUTABLE_PATH_UNVERIFIED',
  controllerListenerCount:listeners,controllerWorkerCount:workers,unknownPathCount:unknownPaths,
  unknownListenerCount,unknownWorkerCount,missingWmiPathCount,
  nonAbsoluteWmiPathCount,canonicalizationFailedCount,
  unknownSession0Count,unknownServiceAncestorCount,
  unknownSession0ServiceAncestorCount,serviceObservationUnavailableCount};
 return {...base,watchdogPromotionProof,status:'PASS',code:'STANDBY_WMI_EXECUTABLE_PATHS_CLASSIFIED',
  controllerListenerCount:listeners,controllerWorkerCount:workers,unknownPathCount:0,
  unknownListenerCount:0,unknownWorkerCount:0,missingWmiPathCount:0,
  nonAbsoluteWmiPathCount:0,canonicalizationFailedCount:0,
  unknownSession0Count:0,unknownServiceAncestorCount:0,
  unknownSession0ServiceAncestorCount:0,serviceObservationUnavailableCount:0};
}
export function inspectR3RunnerWmiReadonly({
 run=spawnSync,filesystem=fs,env=process.env,
 controllerRoot='E:/ZGmini/automation/pc-control',
 canonicalize=fs.realpathSync.native
}={}){
 const unknown=(code)=>({schema:'ZGMINI_R3_STANDBY_RUNNER_WMI_A_V1',
  status:'STATE_UNKNOWN',code,promotionApproved:false,watchdogPromotionProof:'UNVERIFIED',
  evidence:'SINGLE_INSTANT_WMI_NOT_PROMOTION_AUTHORIZATION',
  controllerListenerCount:null,controllerWorkerCount:null,unknownPathCount:null,
  unknownListenerCount:null,unknownWorkerCount:null,missingWmiPathCount:null,
  nonAbsoluteWmiPathCount:null,canonicalizationFailedCount:null,
  unknownSession0Count:null,unknownServiceAncestorCount:null,
  unknownSession0ServiceAncestorCount:null,serviceObservationUnavailableCount:null,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 if(process.platform!=='win32'||typeof env.SystemRoot!=='string'||
   !/^[a-z]:[\\/]windows$/i.test(env.SystemRoot))
  return unknown('STANDBY_WMI_WINDOWS_SCOPE_UNVERIFIED');
 const ps=path.win32.join(env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 try{if(!filesystem.statSync(ps).isFile())return unknown('STANDBY_WMI_POWERSHELL_UNAVAILABLE');}
 catch{return unknown('STANDBY_WMI_POWERSHELL_UNAVAILABLE');}
 const cmd=[
  "$ErrorActionPreference='Stop'",
  "$all=@(Get-CimInstance -ClassName Win32_Process -ErrorAction Stop)",
  "if($all.Count -gt 4096){throw 'PROCESS_SCOPE_EXCEEDED'}",
  "$byPid=@{};foreach($p in $all){$byPid[[int]$p.ProcessId]=$p}",
  "$svc=@();$serviceObservationAvailable=$false",
  "try{$svc=@(Get-CimInstance -ClassName Win32_Service -Filter \"Name LIKE 'actions.runner.%'\" -ErrorAction Stop | Where-Object {$_.State -eq 'Running' -and [int]$_.ProcessId -gt 0});$serviceObservationAvailable=$true}catch{}",
  "$svcByPid=@{};foreach($sv in $svc){if([string]$sv.Name -match '(?i)^actions\\.runner\\.'){$svcByPid[[int]$sv.ProcessId]=$true}}",
  "$rows=@(foreach($p in $all | Where-Object {$_.Name -in @('Runner.Listener.exe','Runner.Worker.exe')}){$seen=@{};$parent=[int]$p.ParentProcessId;$serviceAncestor=$svcByPid.ContainsKey([int]$p.ProcessId);for($depth=0;$depth -lt 8 -and !$serviceAncestor;$depth++){if($parent -le 0 -or $seen.ContainsKey($parent)){break};$seen[$parent]=$true;if($svcByPid.ContainsKey($parent)){$serviceAncestor=$true;break};if(!$byPid.ContainsKey($parent)){break};$next=[int]$byPid[$parent].ParentProcessId;if($next -eq $parent){break};$parent=$next};$session=if($null -eq $p.SessionId){-1}else{[int]$p.SessionId};[pscustomobject]@{pid=[int]$p.ProcessId;name=[string]$p.Name;executablePath=[string]$p.ExecutablePath;sessionId=$session;serviceAncestor=$serviceAncestor;serviceObservationAvailable=$serviceObservationAvailable}})",
  "[pscustomobject]@{rows=$rows}|ConvertTo-Json -Compress -Depth 4"
 ].join(';');
 let result;
 try{result=run(ps,['-NoLogo','-NoProfile','-NonInteractive','-Command',cmd],
  {windowsHide:true,timeout:15000,maxBuffer:65536,encoding:'utf8',shell:false});}
 catch{return unknown('STANDBY_WMI_PROBE_UNAVAILABLE');}
 if(result.error||result.status!==0||typeof result.stdout!=='string'||
    Buffer.byteLength(result.stdout)>65536)
  return unknown('STANDBY_WMI_PROBE_UNAVAILABLE');
 try{return classifyR3RunnerWmiRows(JSON.parse(result.stdout.replace(/^\uFEFF/,'').trim()),
    {controllerRoot,canonicalize});}
 catch{return unknown('STANDBY_WMI_RESULT_UNVERIFIED');}
}

// One additional scope of the existing approved A inventory; no job,
// schedule, service or runtime source changes. No raw bytes or credentials
// are exported, and any read uncertainty stays explicitly unverified.
export function inspectR3WatchdogPreimageReadonly({
 filesystem=fs,watchdogHome='E:/ZGmini/automation/pc-watchdog'
}={}){
 const unknown=(code)=>({schema:'ZGMINI_R3_WATCHDOG_PREIMAGE_A_V1',
  status:'STATE_UNKNOWN',code,sourceSha256:null,manifestSha256:null,
  declaredSha256:null,scope:'UNVERIFIED',installedMatch:false,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 const root=path.resolve(watchdogHome);
 try{
  const dir=filesystem.lstatSync(root);
  if(!dir.isDirectory()||dir.isSymbolicLink())return unknown('WATCHDOG_PREIMAGE_ROOT_UNSAFE');
  const files=['runner-watchdog.mjs','INSTALL.json'];
  const readBytes=(name,max)=>{
   const filename=path.join(root,name),st=filesystem.lstatSync(filename);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||
     st.size<10||st.size>max)throw Error('WATCHDOG_PREIMAGE_UNSAFE_FILE');
   const bytes=filesystem.readFileSync(filename);
   if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)
    throw Error('WATCHDOG_PREIMAGE_CHANGED_DURING_READ');
   const after=filesystem.lstatSync(filename);
   if(after.size!==st.size||after.mtimeMs!==st.mtimeMs||
     after.ino!==st.ino)throw Error('WATCHDOG_PREIMAGE_CHANGED_DURING_READ');
   return bytes;
  };
  const source=readBytes(files[0],262144);
  const manifest=readBytes(files[1],16384);
  const sourceSha256=createHash('sha256').update(source).digest('hex');
  const manifestSha256=createHash('sha256').update(manifest).digest('hex');
  const installed=JSON.parse(manifest.toString('utf8'));
  const declaredSha256=/^[a-f0-9]{64}$/.test(installed?.sha256??'')?
    installed.sha256:null;
  const scope=['RUNNER_RECOVERY_ONLY','RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1']
   .includes(installed?.scope)?installed.scope:'UNVERIFIED';
  const installedMatch=declaredSha256!==null&&sourceSha256===declaredSha256&&
   scope!=='UNVERIFIED';
  // Supplemental component evidence does not change legacy A success semantics.
  // Fixed files only; never return manifest contents or credential material.
  let recoveryComponents={status:'UNVERIFIED',moduleSha256:null,verifierSha256:null};
  try{
   const moduleSha256=createHash('sha256').update(readBytes('independent-recovery-lane.mjs',1048576)).digest('hex');
   const verifierSha256=createHash('sha256').update(readBytes('public-controller-tree-readonly.mjs',1048576)).digest('hex');
   if(installedMatch&&installed.recoveryLane?.sha256===moduleSha256&&
      installed.recoveryLane?.runtimeVerifierSha256===verifierSha256&&
      readBytes('INSTALL.json',16384).equals(manifest)&&readBytes('runner-watchdog.mjs',262144).equals(source))
    recoveryComponents={status:'MATCH',moduleSha256,verifierSha256};
  }catch{/* supplemental absence never blocks the original watchdog A observation */}
  return {schema:'ZGMINI_R3_WATCHDOG_PREIMAGE_A_V1',
   status:installedMatch?'PASS':'STATE_UNKNOWN',
   code:installedMatch?'WATCHDOG_PREIMAGE_SOURCE_AND_MANIFEST_MATCH':
    'WATCHDOG_PREIMAGE_SOURCE_OR_SCOPE_UNVERIFIED',
   sourceSha256,manifestSha256,declaredSha256,scope,installedMatch,recoveryComponents,
   operationalWrites:0,providerCalls:0,d1Writes:0};
 }catch(error){return unknown(error.message==='WATCHDOG_PREIMAGE_CHANGED_DURING_READ'?
  'WATCHDOG_PREIMAGE_CHANGED_DURING_READ':'WATCHDOG_PREIMAGE_READ_UNVERIFIED');}
}
// Fixed operating A readback after the approved R4 two-file stage. It does
// not restart Watchdog, run providers, modify leases or claim failover success.
export function assessR4StandbyRuntimeSnapshot(snapshot,{
 now=Date.now(),pidAlive=pid=>{
  try{process.kill(pid,0);return true;}catch(e){return e?.code==='ESRCH'?false:null;}
 }
}={}){
 const proof={schema:'ZGMINI_R4_STANDBY_RUNTIME_A_V1',status:'STATE_UNKNOWN',
  code:'WATCHDOG_R4_RUNTIME_UNVERIFIED',installedMatch:false,
  controllerTargetMatch:false,naturalRestartObserved:false,
  statusFresh:false,watchdogOwnerVerified:false,standbyIpcReady:false,
  activeSupervisorVerified:false,failoverTested:false,promotionApproved:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
 const result=(code,patch={})=>({...proof,...patch,code});
 const x=snapshot??{},manifest=x.install,host=x.controllerHost,status=x.status,owner=x.owner;
 const installedMatch=manifest?.standby?.mode==='ACTIVE_1_STANDBY_1'&&
  manifest.standby.approved===true&&
  manifest.approvedTargetSourceSha==='f9c2760ae92ce98ca20784e4a26150edbd0e3578'&&
  manifest.sha256==='9150a024bcb979b69a9d908c75b8eb7cec6794d22506384a28b64a722074951b'&&
  x.sourceSha256===manifest.sha256&&
  manifest.scope==='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1';
 // The W06 selective Controller B #3788 changed only the preimage
 // approval helper, leaving the R4 standby/ownership executable set intact.
 // Accept that one attested successor, but never an arbitrary newer SHA.
 const w06ControllerFiles={
  'controller/common.mjs':'91e4ceb5d26412893cc047670a420338aa8ef293e95498f852ac0a2f5edd6cc6',
  'controller/engine.mjs':'6112b5a357d6ecba2ffb299857c2649ee51ca97e1e7755162efd69337976769f',
  'controller/operations.mjs':'d4a76910806cba861b3253f5fd24eccc8968fcbaa66133999483034b2f661cd3',
  'controller/entry.mjs':'407ea8693ab48a03b04ec77fe63f86d05537a37661b42c9ddcd55f5b36aa01d7',
  'controller/supervisor.mjs':'5ec0952872adcaa16eb14adec614f024bac7264deb5b59fb68b9080f0edb0344',
  'controller/standby.mjs':'e18c09b7e9b90fc483d5200e1e0c4741d2e4f93e049328566d710e37c21be7e7',
  'controller/preimage-manifest-contract.mjs':'c59d5d36f0024b7a4b1781ea6eef9351f6275db33c8799bec05bf99abebbfcc1'
 };
 const controllerTargetMatch=host?.controllerSourceSha===
  'b91340d5047daf753e1c17a5c966e4d2aecea586'||
  (host?.controllerSourceSha==='182bb46f2838306ba40d8b4ec32bac40ab75b69a'&&
   !!host.controllerFiles&&typeof host.controllerFiles==='object'&&
   !Array.isArray(host.controllerFiles)&&
   Object.entries(w06ControllerFiles).every(([name,digest])=>
    host.controllerFiles[name]===digest));
 if(!installedMatch||!controllerTargetMatch)
  return result('WATCHDOG_R4_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED',{
   installedMatch,controllerTargetMatch});
 const stageAt=Date.parse(manifest.upgradedAt),ownerAt=Date.parse(owner?.at),
  statusAt=Date.parse(status?.at);
 const validTime=Number.isFinite(now)&&Number.isFinite(stageAt)&&
  Number.isFinite(ownerAt)&&Number.isFinite(statusAt)&&
  stageAt<=now&&ownerAt<=now&&statusAt<=now&&statusAt>=ownerAt;
 const restarted=validTime&&ownerAt>=stageAt;
 const statusFresh=validTime&&now-statusAt>=0&&now-statusAt<=60000;
 const base={installedMatch:true,controllerTargetMatch:true,
  naturalRestartObserved:restarted,statusFresh};
 if(!restarted)return result('WATCHDOG_R4_NATURAL_RESTART_PENDING',base);
 if(!Number.isSafeInteger(owner?.pid)||owner.pid<=0||
   typeof owner.nonce!=='string'||owner.nonce.length<16||
   status?.pid!==owner.pid||pidAlive(owner.pid)!==true)
  return result('WATCHDOG_R4_PROCESS_OWNER_UNVERIFIED',base);
 const own={...base,watchdogOwnerVerified:true};
 if(!statusFresh||status.state!=='HEALTHY')
  return result('WATCHDOG_R4_HEALTH_STATUS_UNVERIFIED',own);
 if(!Number.isSafeInteger(status.supervisorPid)||status.supervisorPid<=0||
  status.supervisorPid===owner.pid||pidAlive(status.supervisorPid)!==true)
  return result('WATCHDOG_R4_ACTIVE_SUPERVISOR_UNVERIFIED',own);
 const active={...own,activeSupervisorVerified:true};
 if(status.standbyRole!=='READY'||!Number.isSafeInteger(status.standbyPid)||
  status.standbyPid<=0||status.standbyPid===owner.pid||
  status.standbyPid===status.supervisorPid||
  pidAlive(status.standbyPid)!==true)
  return result('WATCHDOG_R4_STANDBY_IPC_UNVERIFIED',active);
 return {...proof,...active,status:'PASS',
  code:'WATCHDOG_R4_ACTIVE_HEALTHY_STANDBY_IPC_READY',
  standbyIpcReady:true,failoverTested:false,promotionApproved:false};
}
export function inspectR4StandbyRuntimeReadonly({
 filesystem=fs,watchdogHome='E:/ZGmini/automation/pc-watchdog',
 controllerHome='E:/ZGmini/automation/pc-control',
 now=Date.now(),pidAlive
}={}){
 const unknown=code=>({schema:'ZGMINI_R4_STANDBY_RUNTIME_A_V1',
  status:'STATE_UNKNOWN',code,installedMatch:false,
  controllerTargetMatch:false,naturalRestartObserved:false,statusFresh:false,
  watchdogOwnerVerified:false,standbyIpcReady:false,
  activeSupervisorVerified:false,failoverTested:false,promotionApproved:false,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 try{
  const readFixed=(root,name,max)=>{
   const directory=path.resolve(root),dir=filesystem.lstatSync(directory);
   if(!dir.isDirectory()||dir.isSymbolicLink())throw Error('ROOT');
   const filename=path.join(directory,name),st=filesystem.lstatSync(filename);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||
    st.size<10||st.size>max)throw Error('FILE');
   const bytes=filesystem.readFileSync(filename);
   if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)throw Error('CHANGED');
   const after=filesystem.lstatSync(filename);
   if(after.ino!==st.ino||after.mtimeMs!==st.mtimeMs||
    after.size!==st.size)throw Error('CHANGED');
   return bytes;
  };
  const source=readFixed(watchdogHome,'runner-watchdog.mjs',262144),
   install=JSON.parse(readFixed(watchdogHome,'INSTALL.json',16384).toString('utf8')),
   owner=JSON.parse(readFixed(watchdogHome,'receiver/owner.json',16384).toString('utf8')),
   status=JSON.parse(readFixed(watchdogHome,'STATUS.json',16384).toString('utf8')),
   controllerHost=JSON.parse(readFixed(controllerHome,'host.json',32768).toString('utf8'));
  return assessR4StandbyRuntimeSnapshot({
   sourceSha256:createHash('sha256').update(source).digest('hex'),
   install,owner,status,controllerHost
  },{now,...(pidAlive?{pidAlive}:{})});
 }catch{return unknown('WATCHDOG_R4_RUNTIME_READ_UNVERIFIED');}
}


/** R5 two-passive runtime: fixed read-only bytes and live IPC proof. */
export function assessR5StandbyRuntimeSnapshot(snapshot,{
 now=Date.now(),pidAlive=pid=>{
  try{process.kill(pid,0);return true;}catch(e){return e?.code==='ESRCH'?false:null;}
 }
}={}){
 const proof={schema:'ZGMINI_R5_STANDBY_RUNTIME_A_V1',status:'STATE_UNKNOWN',
  code:'WATCHDOG_R5_RUNTIME_UNVERIFIED',installedMatch:false,
  controllerTargetMatch:false,naturalRestartObserved:false,
  statusFresh:false,watchdogOwnerVerified:false,firstStandbyIpcReady:false,
  secondStandbyIpcReady:false,standbyReadyCount:0,
  activeSupervisorVerified:false,failoverTested:false,promotionApproved:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
 const result=(code,patch={})=>({...proof,...patch,code});
 const x=snapshot??{},manifest=x.install,host=x.controllerHost,status=x.status,owner=x.owner;
 const installedMatch=manifest?.standby?.mode==='ACTIVE_1_STANDBY_2'&&
  manifest.standby.approved===true&&
  manifest.approvedTargetSourceSha==='45807c661ee7f5f11a20b5780e6fd31116b24f84'&&
  manifest.sha256==='9137447231d354d9999cdadbbb5b2a6dee7f0bf869df61881742902ac445128f'&&
  x.sourceSha256===manifest.sha256&&
  manifest.scope==='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1';
 // Read-only diagnosis accepts only verified installed Controller rosters.
 // R5 B's historical approval pin remains immutable in standby-r5-contract.mjs.
 const w06ControllerFiles={
  'controller/common.mjs':'91e4ceb5d26412893cc047670a420338aa8ef293e95498f852ac0a2f5edd6cc6',
  'controller/engine.mjs':'6112b5a357d6ecba2ffb299857c2649ee51ca97e1e7755162efd69337976769f',
  'controller/operations.mjs':'d4a76910806cba861b3253f5fd24eccc8968fcbaa66133999483034b2f661cd3',
  'controller/entry.mjs':'407ea8693ab48a03b04ec77fe63f86d05537a37661b42c9ddcd55f5b36aa01d7',
  'controller/supervisor.mjs':'5ec0952872adcaa16eb14adec614f024bac7264deb5b59fb68b9080f0edb0344',
  'controller/standby.mjs':'e18c09b7e9b90fc483d5200e1e0c4741d2e4f93e049328566d710e37c21be7e7',
  'controller/preimage-manifest-contract.mjs':'c59d5d36f0024b7a4b1781ea6eef9351f6275db33c8799bec05bf99abebbfcc1'
 };
 // #4036: the independently approved R2 Controller update replaced exactly
 // operations.mjs and added a private read-only module. Check every pinned
 // digest; no generic future Controller SHA, missing file or weakened IPC gate.
 const breadthR2ControllerFiles={
  ...w06ControllerFiles,
  'controller/operations.mjs':'bac7412c51c156d31b68f725f2532011cccf38359fe18e66a4d3851aa3a2b803',
  'controller/us-breadth-r2-private-readonly.mjs':'e5f1d87626c0fb192831f4fc76fc9e13931af6105a38e503f90f7e656d180fb1'
 };
 // Compare the untrusted source ID as a literal; never index an Object
 // with it (prototype keys such as "__proto__" must fail closed).
 const roster=host?.controllerSourceSha==='182bb46f2838306ba40d8b4ec32bac40ab75b69a'
  ?w06ControllerFiles
  :host?.controllerSourceSha==='3c7d4cfefacf072fd35cb19706b352c64c5e4fd2'
   ?breadthR2ControllerFiles:null;
 const controllerTargetMatch=!!roster&&
  !!host.controllerFiles&&typeof host.controllerFiles==='object'&&
  !Array.isArray(host.controllerFiles)&&
  Object.entries(roster).every(([name,digest])=>
   host.controllerFiles[name]===digest);
 if(!installedMatch||!controllerTargetMatch)
  return result('WATCHDOG_R5_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED',{
   installedMatch,controllerTargetMatch});
 const stageAt=Date.parse(manifest.upgradedAt),ownerAt=Date.parse(owner?.at),
  statusAt=Date.parse(status?.at);
 const validTime=Number.isFinite(now)&&Number.isFinite(stageAt)&&
  Number.isFinite(ownerAt)&&Number.isFinite(statusAt)&&
  stageAt<=now&&ownerAt<=now&&statusAt<=now&&statusAt>=ownerAt;
 const restarted=validTime&&ownerAt>=stageAt;
 const statusFresh=validTime&&now-statusAt>=0&&now-statusAt<=60000;
 const base={installedMatch:true,controllerTargetMatch:true,
  naturalRestartObserved:restarted,statusFresh};
 if(!restarted)return result('WATCHDOG_R5_NATURAL_RESTART_PENDING',base);
 if(!Number.isSafeInteger(owner?.pid)||owner.pid<=0||
   typeof owner.nonce!=='string'||owner.nonce.length<16||
   status?.pid!==owner.pid||pidAlive(owner.pid)!==true)
  return result('WATCHDOG_R5_PROCESS_OWNER_UNVERIFIED',base);
 // Fixed, non-sensitive state names from the installed R5 Watchdog only.
 // Emit this classification after verifying its live owner. Never publish a
 // raw, unrecognized state, PID, path, owner nonce or heartbeat timestamp.
 const knownStates=new Set([
  'HEALTHY','PAUSED','PAUSED_WORKFLOW','STARTING',
  'BLOCKED_LIVE_OR_UNKNOWN','BLOCKED_STANDBY_SETUP',
  'BLOCKED_STANDBY_PROMOTION_OUTCOME_UNKNOWN','BLOCKED_STANDBY_NOT_READY',
  'BLOCKED_OLD_RUNNER_CHILD_UNVERIFIED','BLOCKED_OLD_RUNNER_EXECUTABLE_UNVERIFIED',
  'BLOCKED_RESTART_LIMIT','BLOCKED_STANDBY_IPC_DELIVERY_UNKNOWN',
  'BLOCKED_SPAWN_ERROR','BLOCKED'
 ]);
 const watchdogHealthState=!statusFresh?'STALE_OR_UNVERIFIED':
  knownStates.has(status.state)?status.state:'UNRECOGNIZED';
 const own={...base,watchdogOwnerVerified:true,watchdogHealthState};
 if(!statusFresh||status.state!=='HEALTHY')
  return result('WATCHDOG_R5_HEALTH_STATUS_UNVERIFIED',own);
 if(!Number.isSafeInteger(status.supervisorPid)||status.supervisorPid<=0||
  status.supervisorPid===owner.pid||pidAlive(status.supervisorPid)!==true)
  return result('WATCHDOG_R5_ACTIVE_SUPERVISOR_UNVERIFIED',own);
 const active={...own,activeSupervisorVerified:true};
 if(status.standbyRole!=='READY'||!Number.isSafeInteger(status.standbyPid)||
  status.standbyPid<=0||status.standbyPid===owner.pid||
  status.standbyPid===status.supervisorPid||
  pidAlive(status.standbyPid)!==true)
  return result('WATCHDOG_R5_STANDBY_IPC_UNVERIFIED',active);
 const first={...active,firstStandbyIpcReady:true,standbyReadyCount:1};
 if(status.secondStandbyRole!=='READY'||!Number.isSafeInteger(status.secondStandbyPid)||
   status.secondStandbyPid<=0||status.standbyReadyCount!==2||
   new Set([owner.pid,status.supervisorPid,status.standbyPid,
     status.secondStandbyPid]).size!==4||
   pidAlive(status.secondStandbyPid)!==true)
  return result('WATCHDOG_R5_SECOND_STANDBY_IPC_UNVERIFIED',first);
 return {...proof,...first,status:'PASS',
  code:'WATCHDOG_R5_ACTIVE_HEALTHY_TWO_STANDBY_IPC_READY',
  secondStandbyIpcReady:true,standbyReadyCount:2,
  failoverTested:false,promotionApproved:false};
}
export function inspectR5StandbyRuntimeReadonly({
 filesystem=fs,watchdogHome='E:/ZGmini/automation/pc-watchdog',
 controllerHome='E:/ZGmini/automation/pc-control',
 now=Date.now(),pidAlive
}={}){
 const unknown=code=>({schema:'ZGMINI_R5_STANDBY_RUNTIME_A_V1',
  status:'STATE_UNKNOWN',code,installedMatch:false,
  controllerTargetMatch:false,naturalRestartObserved:false,statusFresh:false,
  watchdogOwnerVerified:false,firstStandbyIpcReady:false,
  secondStandbyIpcReady:false,standbyReadyCount:0,
  activeSupervisorVerified:false,failoverTested:false,promotionApproved:false,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 try{
  const readFixed=(root,name,max)=>{
   const directory=path.resolve(root),dir=filesystem.lstatSync(directory);
   if(!dir.isDirectory()||dir.isSymbolicLink())throw Error('ROOT');
   const filename=path.join(directory,name),st=filesystem.lstatSync(filename);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||
    st.size<10||st.size>max)throw Error('FILE');
   const bytes=filesystem.readFileSync(filename);
   if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)throw Error('CHANGED');
   const after=filesystem.lstatSync(filename);
   if(after.ino!==st.ino||after.mtimeMs!==st.mtimeMs||
    after.size!==st.size)throw Error('CHANGED');
   return bytes;
  };
  const source=readFixed(watchdogHome,'runner-watchdog.mjs',262144),
   install=JSON.parse(readFixed(watchdogHome,'INSTALL.json',16384).toString('utf8')),
   owner=JSON.parse(readFixed(watchdogHome,'receiver/owner.json',16384).toString('utf8')),
   status=JSON.parse(readFixed(watchdogHome,'STATUS.json',16384).toString('utf8')),
   controllerHost=JSON.parse(readFixed(controllerHome,'host.json',32768).toString('utf8'));
  return assessR5StandbyRuntimeSnapshot({
   sourceSha256:createHash('sha256').update(source).digest('hex'),
   install,owner,status,controllerHost
  },{now,...(pidAlive?{pidAlive}:{})});
 }catch{return unknown('WATCHDOG_R5_RUNTIME_READ_UNVERIFIED');}
}


// New R6 proof: on-disk STAGED is not a live/healthy new receiver.
export function assessR6StandbyRuntimeSnapshot(snapshot,{
 now=Date.now(),pidAlive=pid=>{
  try{process.kill(pid,0);return true;}catch(e){return e?.code==='ESRCH'?false:null;}
 }
}={}){
 const proof={schema:'ZGMINI_R6_STANDBY_RUNTIME_A_V1',status:'STATE_UNKNOWN',
  code:'WATCHDOG_R6_RUNTIME_UNVERIFIED',installedMatch:false,
  controllerTargetMatch:false,naturalRestartObserved:false,
  statusFresh:false,watchdogOwnerVerified:false,firstStandbyIpcReady:false,
  secondStandbyIpcReady:false,standbyReadyCount:0,
  activeSupervisorVerified:false,failoverTested:false,promotionApproved:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
 const result=(code,patch={})=>({...proof,...patch,code});
 const x=snapshot??{},manifest=x.install,host=x.controllerHost,status=x.status,owner=x.owner;
 const installedMatch=manifest?.standby?.mode==='ACTIVE_1_STANDBY_2'&&
  manifest.standby.approved===true&&
  manifest.approvedTargetSourceSha===R6_TARGET&&
  manifest.sha256===R6_SOURCE_SHA256&&
  x.sourceSha256===manifest.sha256&&
  manifest.scope==='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1';
 // Only exact approved Controller R2 eight-file roster is valid for R6.
 const controllerTargetMatch=host?.controllerSourceSha===R6_CONTROLLER_SHA&&
  !!host.controllerFiles&&typeof host.controllerFiles==='object'&&
  !Array.isArray(host.controllerFiles)&&
  Object.entries(R6_CONTROLLER_FILES).every(([name,digest])=>
   host.controllerFiles[name]===digest);
 if(!installedMatch||!controllerTargetMatch)
  return result('WATCHDOG_R6_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED',{
   installedMatch,controllerTargetMatch});
 const stageAt=Date.parse(manifest.upgradedAt),ownerAt=Date.parse(owner?.at),
  statusAt=Date.parse(status?.at);
 const validTime=Number.isFinite(now)&&Number.isFinite(stageAt)&&
  Number.isFinite(ownerAt)&&Number.isFinite(statusAt)&&
  stageAt<=now&&ownerAt<=now&&statusAt<=now&&statusAt>=ownerAt;
 const restarted=validTime&&ownerAt>=stageAt;
 const statusFresh=validTime&&now-statusAt>=0&&now-statusAt<=60000;
 const base={installedMatch:true,controllerTargetMatch:true,
  naturalRestartObserved:restarted,statusFresh};
 if(!restarted)return result('WATCHDOG_R6_NATURAL_RESTART_PENDING',base);
 if(!Number.isSafeInteger(owner?.pid)||owner.pid<=0||
   typeof owner.nonce!=='string'||owner.nonce.length<16||
   status?.pid!==owner.pid||pidAlive(owner.pid)!==true)
  return result('WATCHDOG_R6_PROCESS_OWNER_UNVERIFIED',base);
 // Fixed, non-sensitive state names from the installed R6 Watchdog only.
 // Emit this classification after verifying its live owner. Never publish a
 // raw, unrecognized state, PID, path, owner nonce or heartbeat timestamp.
 const knownStates=new Set([
  'HEALTHY','PAUSED','PAUSED_WORKFLOW','STARTING',
  'BLOCKED_LIVE_OR_UNKNOWN','BLOCKED_STANDBY_SETUP',
  'BLOCKED_STANDBY_PROMOTION_OUTCOME_UNKNOWN','BLOCKED_STANDBY_NOT_READY',
  'BLOCKED_OLD_RUNNER_CHILD_UNVERIFIED','BLOCKED_OLD_RUNNER_EXECUTABLE_UNVERIFIED',
  'BLOCKED_RESTART_LIMIT','BLOCKED_STANDBY_IPC_DELIVERY_UNKNOWN',
  'BLOCKED_SPAWN_ERROR','BLOCKED'
 ]);
 const watchdogHealthState=!statusFresh?'STALE_OR_UNVERIFIED':
  knownStates.has(status.state)?status.state:'UNRECOGNIZED';
 const own={...base,watchdogOwnerVerified:true,watchdogHealthState};
 if(!statusFresh||status.state!=='HEALTHY')
  return result('WATCHDOG_R6_HEALTH_STATUS_UNVERIFIED',own);
 if(!Number.isSafeInteger(status.supervisorPid)||status.supervisorPid<=0||
  status.supervisorPid===owner.pid||pidAlive(status.supervisorPid)!==true)
  return result('WATCHDOG_R6_ACTIVE_SUPERVISOR_UNVERIFIED',own);
 const active={...own,activeSupervisorVerified:true};
 if(status.standbyRole!=='READY'||!Number.isSafeInteger(status.standbyPid)||
  status.standbyPid<=0||status.standbyPid===owner.pid||
  status.standbyPid===status.supervisorPid||
  pidAlive(status.standbyPid)!==true)
  return result('WATCHDOG_R6_STANDBY_IPC_UNVERIFIED',active);
 const first={...active,firstStandbyIpcReady:true,standbyReadyCount:1};
 if(status.secondStandbyRole!=='READY'||!Number.isSafeInteger(status.secondStandbyPid)||
   status.secondStandbyPid<=0||status.standbyReadyCount!==2||
   new Set([owner.pid,status.supervisorPid,status.standbyPid,
     status.secondStandbyPid]).size!==4||
   pidAlive(status.secondStandbyPid)!==true)
  return result('WATCHDOG_R6_SECOND_STANDBY_IPC_UNVERIFIED',first);
 return {...proof,...first,status:'PASS',
  code:'WATCHDOG_R6_ACTIVE_HEALTHY_TWO_STANDBY_IPC_READY',
  secondStandbyIpcReady:true,standbyReadyCount:2,
  failoverTested:false,promotionApproved:false};
}
export function inspectR6StandbyRuntimeReadonly({
 filesystem=fs,watchdogHome='E:/ZGmini/automation/pc-watchdog',
 controllerHome='E:/ZGmini/automation/pc-control',
 now=Date.now(),pidAlive
}={}){
 const unknown=code=>({schema:'ZGMINI_R6_STANDBY_RUNTIME_A_V1',
  status:'STATE_UNKNOWN',code,installedMatch:false,
  controllerTargetMatch:false,naturalRestartObserved:false,statusFresh:false,
  watchdogOwnerVerified:false,firstStandbyIpcReady:false,
  secondStandbyIpcReady:false,standbyReadyCount:0,
  activeSupervisorVerified:false,failoverTested:false,promotionApproved:false,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 try{
  const readFixed=(root,name,max)=>{
   const directory=path.resolve(root),dir=filesystem.lstatSync(directory);
   if(!dir.isDirectory()||dir.isSymbolicLink())throw Error('ROOT');
   const filename=path.join(directory,name),st=filesystem.lstatSync(filename);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||
    st.size<10||st.size>max)throw Error('FILE');
   const bytes=filesystem.readFileSync(filename);
   if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)throw Error('CHANGED');
   const after=filesystem.lstatSync(filename);
   if(after.ino!==st.ino||after.mtimeMs!==st.mtimeMs||
    after.size!==st.size)throw Error('CHANGED');
   return bytes;
  };
  const source=readFixed(watchdogHome,'runner-watchdog.mjs',262144),
   install=JSON.parse(readFixed(watchdogHome,'INSTALL.json',16384).toString('utf8')),
   owner=JSON.parse(readFixed(watchdogHome,'receiver/owner.json',16384).toString('utf8')),
   status=JSON.parse(readFixed(watchdogHome,'STATUS.json',16384).toString('utf8')),
   controllerHost=JSON.parse(readFixed(controllerHome,'host.json',32768).toString('utf8'));
  return assessR6StandbyRuntimeSnapshot({
   sourceSha256:createHash('sha256').update(source).digest('hex'),
   install,owner,status,controllerHost
  },{now,...(pidAlive?{pidAlive}:{})});
 }catch{return unknown('WATCHDOG_R6_RUNTIME_READ_UNVERIFIED');}
}


// Exact read-only prerequisite for a potential *separately authorized* R4
// Guardian handoff. Reuse the historical WMI helper in PROBE mode only;
// never call ACTIVATE or release any lease from this A operation.
const GUARDIAN_R4_HELPER_SHA='ba4890ca8c8dd7ba4d885d88aff000443a58d1a8b1c9d01f386e10b3e0aa3bbe';
export function classifyR4GuardianOrigin({runtime,probeOutput,originOutput}={}){
 const base={schema:'ZGMINI_R4_GUARDIAN_ORIGIN_A_V1',
  status:'STATE_UNKNOWN',code:'WATCHDOG_R4_GUARDIAN_ORIGIN_UNVERIFIED',
  stageVerified:false,naturalRestartObserved:false,
  guardianProbePassed:false,originMismatches:[],
  activationApproved:false,activationExecuted:false,promotionApproved:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
 const out=(code,patch={})=>({...base,...patch,code});
 if(runtime?.installedMatch!==true||runtime?.controllerTargetMatch!==true)
  return out('WATCHDOG_R4_STAGE_OR_CONTROLLER_SOURCE_UNVERIFIED');
 const basis={stageVerified:true,naturalRestartObserved:runtime.naturalRestartObserved===true};
 if(basis.naturalRestartObserved)
  return {...out('WATCHDOG_R4_ALREADY_RESTARTED',basis),status:'READ_ONLY_OBSERVED'};
 let mismatches;
 try{mismatches=parseOriginProof(originOutput);}
 catch{return out('WATCHDOG_R4_GUARDIAN_ORIGIN_INVALID',basis);}
 const passed=String(probeOutput??'').trim()==='WATCHDOG_ROTATION_VERIFIED';
 if(passed&&mismatches.some(x=>x!=='COMMAND_EXACT'))
  return out('WATCHDOG_R4_GUARDIAN_PROOFS_CONFLICT',{
   ...basis,originMismatches:mismatches});
 return {...out(passed?'WATCHDOG_R4_GUARDIAN_WMI_PROBE_VERIFIED':
  'WATCHDOG_R4_GUARDIAN_WMI_PROBE_DENIED',{
  ...basis,guardianProbePassed:passed,originMismatches:mismatches}),
  status:'READ_ONLY_OBSERVED'};
}
export function inspectR4GuardianOriginReadonly({
 filesystem=fs,run=spawnSync,
 runtime=inspectR4StandbyRuntimeReadonly(),
 watchdogHome='E:/ZGmini/automation/pc-watchdog'
}={}){
 const unknown=code=>({...classifyR4GuardianOrigin(),code});
 if(runtime?.installedMatch!==true||runtime?.controllerTargetMatch!==true||
   runtime.naturalRestartObserved===true)
  return classifyR4GuardianOrigin({runtime});
 try{
  const ownerPath=path.join(watchdogHome,'receiver/owner.json');
  const st=filesystem.lstatSync(ownerPath);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size>2048||
     st.size<10)throw Error('OWNER');
  const owner=JSON.parse(filesystem.readFileSync(ownerPath,'utf8'));
  if(!Number.isSafeInteger(owner?.pid)||owner.pid<=0)
   throw Error('OWNER');
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../watchdog-b');
  const guardian=path.join(root,'guardian-rotate-r4-historical.vbs');
  const origin=path.join(root,'guardian-origin-readonly.vbs');
  if(createHash('sha256').update(filesystem.readFileSync(guardian)).digest('hex')!==
     GUARDIAN_R4_HELPER_SHA)
   return unknown('WATCHDOG_R4_GUARDIAN_HELPER_SOURCE_DRIFT');
  const invoke=args=>run('C:/Windows/System32/cscript.exe',
   ['//NoLogo',...args],{windowsHide:true,encoding:'utf8',
     timeout:15000,maxBuffer:2048});
  const evidence=invoke([origin,String(owner.pid)]);
  const proof=invoke([guardian,'PROBE',String(owner.pid)]);
  if(evidence?.error||proof?.error||evidence?.status!==0||
     typeof evidence.stdout!=='string'||typeof proof.stdout!=='string')
   return unknown('WATCHDOG_R4_GUARDIAN_WMI_UNAVAILABLE');
  return classifyR4GuardianOrigin({runtime,
   probeOutput:proof.stdout,originOutput:evidence.stdout});
 }catch{return unknown('WATCHDOG_R4_GUARDIAN_ORIGIN_READ_UNVERIFIED');}
}

const KNOWN_PROCESSES=new Set([
 'runner.listener.exe','runner.worker.exe','node.exe','wscript.exe','cscript.exe',
 'powershell.exe','pwsh.exe','cmd.exe','conhost.exe','git.exe','gh.exe','python.exe',
 'pythonw.exe','dism.exe','dismhost.exe','oscdimg.exe','wrangler.exe'
]);
const PS_SCRIPT=[
 "$ErrorActionPreference = 'Stop'",
 "$names = @('Runner.Listener.exe','Runner.Worker.exe','node.exe','wscript.exe','cscript.exe','powershell.exe','pwsh.exe','cmd.exe','conhost.exe','git.exe','gh.exe','python.exe','pythonw.exe','dism.exe','dismhost.exe','oscdimg.exe','wrangler.exe')",
 "$processes = @(Get-CimInstance -ClassName Win32_Process -ErrorAction Stop)",
 "$filtered = @($processes | Where-Object { $names -contains $_.Name })",
 "$counts = @($filtered | Group-Object Name | Sort-Object Name | ForEach-Object { [pscustomobject]@{name=[string]$_.Name;count=[int]$_.Count} })",
 "$selected = @($filtered | Sort-Object @{Expression={ if ($_.Name -match '(?i)^Runner\\.') {0} elseif ($_.Name -match '(?i)^(wscript|cscript)\\.exe$') {1} elseif ($_.Name -match '(?i)^node\\.exe$') {2} elseif ($_.Name -match '(?i)^(powershell|pwsh)\\.exe$') {3} elseif ($_.Name -match '(?i)^cmd\\.exe$') {4} else {5} }},Name,ProcessId | Select-Object -First 60 | ForEach-Object {",
 " [pscustomobject]@{name=[string]$_.Name;pid=[int]$_.ProcessId;ppid=[int]$_.ParentProcessId;session=[int]$_.SessionId;workingSetMiB=[int][math]::Floor(([double]$_.WorkingSetSize)/1048576);privateCommitMiB=[int][math]::Floor(([double]$_.PageFileUsage)/1024)}",
 "})",
 "$byPid=@{}; foreach($p in $processes){$byPid[[int]$p.ProcessId]=$p}",
 "$memoryRows=@(foreach($p in $processes){ $n=[string]$p.Name; $kind='OTHER_PROCESSES'; if($n -ieq 'Runner.Listener.exe'){$kind='RUNNER_LISTENER'} elseif($n -ieq 'Runner.Worker.exe'){$kind='RUNNER_WORKER'} elseif($n -ieq 'node.exe'){ $kind='NODE_NONRUNNER'; $parentId=[int]$p.ParentProcessId; for($depth=0;$depth -lt 12;$depth++){if(!$byPid.ContainsKey($parentId)){break}; $ancestor=$byPid[$parentId];if($ancestor.Name -in @('Runner.Listener.exe','Runner.Worker.exe')){$kind='NODE_RUNNER_DESCENDANT';break};$nextId=[int]$ancestor.ParentProcessId;if($nextId -eq $parentId){break};$parentId=$nextId} } elseif($n -in @('wscript.exe','cscript.exe','powershell.exe','pwsh.exe','cmd.exe','conhost.exe','git.exe','gh.exe','python.exe','pythonw.exe')){$kind='SUPPORT_PROCESSES'}; [pscustomobject]@{kind=$kind;name=$n;pid=[int]$p.ProcessId;ppid=[int]$p.ParentProcessId;session=$p.SessionId;workingSetMiB=[int][math]::Floor(([double]$p.WorkingSetSize)/1048576);privateCommitMiB=[int][math]::Floor(([double]$p.PageFileUsage)/1024);workingSetUnknown=($null -eq $p.WorkingSetSize);privateCommitUnknown=($null -eq $p.PageFileUsage)} })",
 "$memoryGroups=@($memoryRows | Group-Object kind | Sort-Object Name | ForEach-Object { $items=$_.Group; [pscustomobject]@{kind=[string]$_.Name;count=[int]$_.Count;workingSetMiB=[int]($items | Measure-Object workingSetMiB -Sum).Sum;privateCommitMiB=[int]($items | Measure-Object privateCommitMiB -Sum).Sum;zeroWorkingSetCount=@($items | Where-Object { $_.workingSetMiB -eq 0 }).Count;unknownWorkingSetCount=@($items | Where-Object { $_.workingSetUnknown }).Count;unknownPrivateCommitCount=@($items | Where-Object { $_.privateCommitUnknown }).Count} })",
 "$windowsSystemNames=@('System','Registry','Memory Compression','svchost.exe','smss.exe','csrss.exe','wininit.exe','winlogon.exe','services.exe','lsass.exe','fontdrvhost.exe','dwm.exe','explorer.exe','sihost.exe','SearchHost.exe','ShellExperienceHost.exe','RuntimeBroker.exe','audiodg.exe','taskhostw.exe','dllhost.exe','WUDFHost.exe','ctfmon.exe','ApplicationFrameHost.exe','SearchIndexer.exe','StartMenuExperienceHost.exe','Widgets.exe','MoUsoCoreWorker.exe')",
 "$browserNames=@('chrome.exe','msedge.exe','firefox.exe','brave.exe','opera.exe','vivaldi.exe','msedgewebview2.exe')",
 "$ideNames=@('Code.exe','Cursor.exe','Windsurf.exe','Codex.exe','devenv.exe','idea64.exe','pycharm64.exe','webstorm64.exe')",
 "$securityNames=@('MsMpEng.exe','SecurityHealthService.exe','SecurityHealthSystray.exe','Sense.exe')",
 "$collabNames=@('Teams.exe','ms-teams.exe','outlook.exe','WINWORD.EXE','EXCEL.EXE','POWERPNT.EXE','ONENOTE.EXE','Zoom.exe','slack.exe','Discord.exe')",
 "$otherRows=@($memoryRows | Where-Object { $_.kind -eq 'OTHER_PROCESSES' } | ForEach-Object { $k='UNCLASSIFIED_OTHER'; if($_.name -in $windowsSystemNames){$k='WINDOWS_CORE_UI'} elseif($_.name -in $browserNames){$k='BROWSER_WEBVIEW'} elseif($_.name -in $ideNames){$k='IDE_EDITOR'} elseif($_.name -in $securityNames){$k='SECURITY_TOOLS'} elseif($_.name -in $collabNames){$k='OFFICE_COLLAB'}; [pscustomobject]@{category=$k;pid=$_.pid;ppid=$_.ppid;session=$_.session;workingSetMiB=[int]$_.workingSetMiB;privateCommitMiB=[int]$_.privateCommitMiB} })",
 "$otherSubgroups=@($otherRows | Group-Object category | Sort-Object Name | ForEach-Object { $items=$_.Group; [pscustomobject]@{category=[string]$_.Name;count=[int]$_.Count;workingSetMiB=[int]($items | Measure-Object workingSetMiB -Sum).Sum;privateCommitMiB=[int]($items | Measure-Object privateCommitMiB -Sum).Sum} })",
 "$browserAttribution=@($processes | Where-Object { $_.Name -in $browserNames } | ForEach-Object { $parentId=[int]$_.ParentProcessId; $runnerChild=$false; for($depth=0;$depth -lt 12;$depth++){if(!$byPid.ContainsKey($parentId)){break}; $ancestor=$byPid[$parentId];if($ancestor.Name -in @('Runner.Listener.exe','Runner.Worker.exe')){$runnerChild=$true;break};$nextId=[int]$ancestor.ParentProcessId;if($nextId -eq $parentId){break};$parentId=$nextId}; $scope=if($runnerChild){'RUNNER_DESCENDANT'}elseif($null -eq $_.SessionId){'UNKNOWN_SESSION_NONRUNNER'}elseif([int]$_.SessionId -eq 0){'SESSION_ZERO_NONRUNNER'}else{'NONZERO_SESSION_NONRUNNER'}; [pscustomobject]@{class=$scope;workingSetMiB=[int][math]::Floor(([double]$_.WorkingSetSize)/1048576);privateCommitMiB=[int][math]::Floor(([double]$_.PageFileUsage)/1024)} } | Group-Object class | Sort-Object Name | ForEach-Object { $items=$_.Group; [pscustomobject]@{class=[string]$_.Name;count=[int]$_.Count;workingSetMiB=[int]($items | Measure-Object workingSetMiB -Sum).Sum;privateCommitMiB=[int]($items | Measure-Object privateCommitMiB -Sum).Sum} })",
 "$unclassifiedRows=@($otherRows | Where-Object { $_.category -eq 'UNCLASSIFIED_OTHER' } | ForEach-Object { $parentId=[int]$_.ppid; $runnerChild=$false; for($depth=0;$depth -lt 12;$depth++){if(!$byPid.ContainsKey($parentId)){break};$ancestor=$byPid[$parentId];if($ancestor.Name -in @('Runner.Listener.exe','Runner.Worker.exe')){$runnerChild=$true;break};$nextId=[int]$ancestor.ParentProcessId;if($nextId -eq $parentId){break};$parentId=$nextId}; $scope=if($runnerChild){'RUNNER_DESCENDANT'}elseif($null -eq $_.session){'UNKNOWN_SESSION_NONRUNNER'}elseif([int]$_.session -eq 0){'SESSION_ZERO_NONRUNNER'}else{'NONZERO_SESSION_NONRUNNER'};[pscustomobject]@{class=$scope;workingSetMiB=[int]$_.workingSetMiB;privateCommitMiB=[int]$_.privateCommitMiB} })",
 "$unclassifiedAttribution=@($unclassifiedRows | Group-Object class | Sort-Object Name | ForEach-Object { $items=$_.Group; [pscustomobject]@{class=[string]$_.Name;count=[int]$_.Count;workingSetMiB=[int]($items | Measure-Object workingSetMiB -Sum).Sum;privateCommitMiB=[int]($items | Measure-Object privateCommitMiB -Sum).Sum} })",
 "$otherTopMemory=@($otherRows | Sort-Object @{Expression='workingSetMiB';Descending=$true},@{Expression='privateCommitMiB';Descending=$true} | Select-Object -First 8 | ForEach-Object { [pscustomobject]@{category=$_.category;workingSetMiB=$_.workingSetMiB;privateCommitMiB=$_.privateCommitMiB} })",
 "$services=@()",
 "$serviceStatus='OK'",
 "try { $services=@(Get-CimInstance -ClassName Win32_Service -ErrorAction Stop | Where-Object { $_.Name -match '(?i)^(actions\\.runner\\.|zgmini)' } | Sort-Object Name | Select-Object -First 24 | ForEach-Object { [pscustomobject]@{ name=[string]$_.Name;state=[string]$_.State;startMode=[string]$_.StartMode } }) } catch { $serviceStatus='UNAVAILABLE' }",
 "$tasks=@()",
 "$taskStatus='OK'",
 "try { $tasks=@(Get-ScheduledTask -ErrorAction Stop | Where-Object { $_.TaskName -match '(?i)^ZGMINI[-_ ]' } | Sort-Object TaskName | Select-Object -First 48 | ForEach-Object { [pscustomobject]@{name=[string]$_.TaskName;state=[string]$_.State} }) } catch { $taskStatus='UNAVAILABLE' }",
 "$startup=@()",
 "$startupStatus='OK'",
 "try { $folder=Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\Startup'; if (Test-Path -LiteralPath $folder -PathType Container) { $startup=@(Get-ChildItem -LiteralPath $folder -File -ErrorAction Stop | Where-Object { $_.Name -match '(?i)^ZGMINI[-_. ]' } | Select-Object -First 24 | ForEach-Object { [string]$_.Name }) } } catch { $startupStatus='UNAVAILABLE' }",
 
 
 
 "$result=[ordered]@{schema='ZGMINI_PC_PROCESS_PROBE_V1';observedAtUtc=(Get-Date).ToUniversalTime().ToString('o');totalProcessCount=$processes.Count;selectedProcessCount=$filtered.Count;processCounts=@($counts);processes=@($selected);memoryGroups=@($memoryGroups);otherSubgroups=@($otherSubgroups);browserAttribution=@($browserAttribution);unclassifiedAttribution=@($unclassifiedAttribution);otherTopMemory=@($otherTopMemory);services=@($services);serviceStatus=$serviceStatus;tasks=@($tasks);taskStatus=$taskStatus;startup=@($startup);startupStatus=$startupStatus}",
 "$result | ConvertTo-Json -Compress -Depth 8"
].join('; ');

function fail(code){const err=new Error(code);err.code=code;throw err;}
function simple(s,max=100){return String(s??'').replace(/[^a-zA-Z0-9 ._()-]/g,'?').slice(0,max);}
function smallInt(v,limit=2147483647){return Number.isSafeInteger(v)&&v>=0&&v<=limit?v:null;}
function safeList(a,max){return Array.isArray(a)?a.slice(0,max):[];}
export function authenticateProcess(event,env,role){
 // Reuse exact event/actor/run provenance checks by validating a transformed
 // fixed schema: never accept extra or arbitrary command arguments.
 if(!['operating','handoff'].includes(role))fail('ROLE_INVALID');
 let raw;
 try{raw=JSON.parse(event?.issue?.body??'');}catch{fail('REQUEST_JSON_INVALID');}
 const keys=Object.keys(raw||{}).sort().join(',');
 const basic=keys==='operation,requestId,role,schema';
 const withJobs=keys==='operation,requestId,role,runnerJobRefs,schema';
 const withW05=keys==='operation,probe,requestId,role,schema';
 const withRecoveryCas=keys==='operation,probe,recoveryRequestId,requestId,role,schema'&&
  raw.probe===GENERIC_RECOVERY_CAS_PROBE&&validRecoveryCasId(raw.recoveryRequestId);
 const withW06Reference=keys==='operation,probe,referencePoint,requestId,role,schema'&&
  raw.probe==='w06-current-point-readonly'&&validCnnReferencePoint(raw.referencePoint);
  const isRecoverySnapshot=withW05&&raw.probe==='historical-recovery-snapshot-readonly';
  const isCiReceiver=withW05&&raw.probe==='ci-controller-b-receiver-readonly';
  const isBacklog=withW05&&raw.probe==='c1501-backlog-readonly';
  const isHttpProvider=withW05&&raw.probe==='http-provider-status-readonly';
  const is5186Receipt=withW05&&raw.probe==='independent-5186-receipt-readonly';
  const is5187Receipt=withW05&&raw.probe==='independent-5187-receipt-readonly';
  const is5188Receipt=withW05&&raw.probe==='independent-5188-receipt-readonly';
   const isW06FixedReceipt=withW05&&raw.probe==='w06-fixed-receipt-readonly';
   const isW06CurrentPoint=(withW05||withW06Reference)&&raw.probe==='w06-current-point-readonly';
   const isW01Public=withW05&&raw.probe==='w01-public-v2-readonly';
  const isBreadthPublic=withW05&&raw.probe==='breadth-public-date-readonly';
  const isGrowthPublic=withW05&&raw.probe==='growth-public-v2-readonly';
  const is5189Receipt=withW05&&raw.probe==='independent-5189-receipt-readonly';
  const isMarketTask=withW05&&raw.probe==='marketparquet-task-source-readonly';
  const isHttp32=withW05&&raw.probe==='http32-two-host-checkpoints-readonly';
  const isW03Private=withW05&&raw.probe==='w03-paid-private-readonly';
  const isCompanySources=withW05&&raw.probe==='company-universe-sources-readonly';
  const isCompanySecCoverage=withW05&&raw.probe==='company-sec-archive-coverage-readonly';
  const isCompanyIdentityContext=withW05&&raw.probe==='company-identity-context-readonly';
  const is5829Recovery=withW05&&raw.probe==='watchdog-5829-checkpoint-readonly';
  const is6622Recovery=withW05&&raw.probe==='watchdog-6622-checkpoint-readonly';
  const is6639Recovery=withW05&&raw.probe==='watchdog-6639-checkpoint-readonly';
  const is6649Recovery=withW05&&raw.probe==='watchdog-6649-checkpoint-readonly';
  const is6661Recovery=withW05&&raw.probe==='watchdog-6661-checkpoint-readonly';
  const isFullMaintenance=withW05&&raw.probe==='maintenance-full-status-readonly';
  const isOperator=withW05&&raw.probe==='w05-operator-topology-readonly';
  const is2960=withW05&&raw.probe===PROBE2960;
   const is3409=withW05&&raw.probe===PROBE3409;
   const isEr1Postcheck=withW05&&raw.probe===ER1_PROBE;
  const is3516=withW05&&raw.probe===PROBE3516;
  const is4938=withW05&&raw.probe===PROBE4938;
  const is5259=withW05&&raw.probe===PROBE5259;
  const is4834=withW05&&raw.probe===PROBE4834;
  const isMaintenanceReceiver=withW05&&raw.probe===MAINTENANCE_RECEIVER_PROBE;
  const isWatchdog6199Outcome=withW05&&raw.probe===WATCHDOG_6199_OUTCOME_PROBE;
  const isD05Writer=withW05&&raw.probe===D05_WRITER_PROBE;
  const isD05PrivateReceipt=withW05&&raw.probe===D05_PRIVATE_RECEIPT_PROBE;
  const isD05Theme=withW05&&raw.probe===D05_THEME_PROBE;
  const isD05Registration=withW05&&raw.probe===D05_REGISTERED_PROBE;
  const is3160=withW05&&raw.probe===C3160_PROBE;
   const isW052821Recovery=withW05&&raw.probe===W05_2821_RECOVERY_PROBE;
  const is6128WatchdogCas=withW05&&raw.probe===WATCHDOG_6128_CAS_PROBE;
   const isCnnStaticGuard=withW05&&raw.probe===CNN_STATIC_GUARD_PROBE;
  const isCnnGitPredicates=withW05&&raw.probe===CNN_GIT_PREDICATES_PROBE;
  const isCnnBPins=withW05&&raw.probe===CNN_B_PINS_PROBE;
  const isCnnBResources=withW05&&raw.probe===CNN_B_RESOURCE_PROBE;
  const isCnnBCore=withW05&&raw.probe===CNN_B_CORE_PROBE;
   const isW06Task=withW05&&raw.probe===W06_FIXED_TASK_PROBE;
 const isActiveTaskActions=withW05&&raw.probe===ACTIVE_TASK_ACTIONS_FIXED_PROBE;
  const isR3Watchdog=withW05&&raw.probe===R3_WATCHDOG_PREIMAGE_PROBE;
 const isR3Wmi=withW05&&raw.probe===R3_WMI_PROBE;
 const isOrphanSeatMap=withW05&&raw.probe===ORPHAN_SEAT_MAP_PROBE;
 const isOrphanConsoleCohort=withW05&&raw.probe===ORPHAN_CONSOLE_COHORT_PROBE;
 const isOrphanOwnerCas=withW05&&raw.probe===ORPHAN_OWNER_CAS_PROBE;
 const isOrphanSelfNonce=withW05&&raw.probe===ORPHAN_SELF_NONCE_PROBE;
 const isOrphanSixBirth=withW05&&raw.probe===ORPHAN_SIX_WMI_BIRTH_PROBE;
 const isOrphanSixBinary=withW05&&raw.probe===ORPHAN_SIX_RUNNER_BINARY_PROBE;
 const isR4Runtime=withW05&&raw.probe===R4_RUNTIME_PROBE;
 const isR5Runtime=withW05&&raw.probe===R5_RUNTIME_PROBE;
 const isR6Runtime=withW05&&raw.probe===R6_RUNTIME_PROBE;
 const isS6Preimage=withW05&&raw.probe===S6_PREIMAGE_PROBE;
 const isS6NextPreimage=withW05&&raw.probe===S6_NEXT_PREIMAGE_PROBE;
 const isS6Predrain=withW05&&raw.probe===S6_PREDRAIN_INPUTS_PROBE;
 const is7716Drain=withW05&&raw.probe===PROBE7716_DRAIN;
 const isS6Journal=withW05&&raw.probe===S6_JOURNAL_PROBE;
 const isS6CurrentJournal=withW05&&raw.probe===S6_CURRENT_JOURNAL_PROBE;
 const isS6ReceiverLedger=withW05&&raw.probe===S6_RECEIVER_LEDGER_PROBE;
 const isR4GuardianOrigin=withW05&&raw.probe===R4_GUARDIAN_ORIGIN_PROBE;
 const isCiReceiptRoot=withW05&&raw.probe===CI_RECEIPT_ROOT_PROBE;
 const isCiActivation=withW05&&raw.probe===CI_CONTROLLER_B_ACTIVATION_PROBE;
 const isCiNativeLocal=withW05&&raw.probe===CI_NATIVE_PUBLISHER_LOCAL_PROBE;
 const isCiPolicyCas=withW05&&raw.probe===CI_CONTROLLER_B_POLICY_CAS_PROBE;
 const allowedOperatingProbe=withRecoveryCas||isRecoverySnapshot||isCiReceiver||isBacklog||isHttpProvider||is5186Receipt||is5187Receipt||is5188Receipt||is5189Receipt||isW06FixedReceipt||isW06CurrentPoint||isW01Public||isMarketTask||isHttp32||isW03Private||isCompanySources||isCompanySecCoverage||isCompanyIdentityContext||is5829Recovery||is6622Recovery||is6639Recovery||is6649Recovery||is6661Recovery||isFullMaintenance||isOperator||is2960||is3409||isEr1Postcheck||is3516||is4938||is5259||is4834||
  isD05Writer||isD05PrivateReceipt||isD05Theme||isD05Registration||is3160||isW052821Recovery||
  isCnnStaticGuard||isCnnGitPredicates||isCnnBPins||isCnnBResources||
  isCnnBCore||isW06Task||isActiveTaskActions||is6128WatchdogCas||isR3Watchdog||isR3Wmi||isOrphanSeatMap||isOrphanConsoleCohort||isOrphanOwnerCas||isOrphanSelfNonce||isOrphanSixBirth||isOrphanSixBinary||isMaintenanceReceiver||isR4Runtime||isR5Runtime||isR6Runtime||isS6Preimage||isS6NextPreimage||isS6Predrain||is7716Drain||isS6Journal||isS6CurrentJournal||isS6ReceiverLedger||isR4GuardianOrigin||isCiPolicyCas||isWatchdog6199Outcome||isGrowthPublic||isBreadthPublic;
 const acceptedProbe=(role==='operating'&&allowedOperatingProbe)||
  (role==='handoff'&&(isCiReceiptRoot||isCiActivation||isCiNativeLocal));
 if(!raw||(!basic&&!withJobs&&!withW05&&!withW06Reference&&!withRecoveryCas)||
   raw.schema!==SCHEMA||raw.operation!==ROLE_OPERATION||raw.role!==role||
   (withJobs&&role!=='operating')||
   ((withW05||withW06Reference||withRecoveryCas)&&!acceptedProbe))
  fail('REQUEST_SCOPE_INVALID');
 // Reject caller UUID errors before converting into the fixed Host envelope.
 // Preserve all existing scope, actor and run provenance checks.
 if(typeof raw.requestId!=='string'||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(raw.requestId))
  fail('REQUEST_ID_INVALID');
 const runnerJobRefs=withJobs?validateRunnerJobRefs(raw.runnerJobRefs):null;
 const normalized=structuredClone(event);
 normalized.issue.title='pc-host-inventory-readonly';
 normalized.issue.body=JSON.stringify({schema:'ZGMINI_PC_HOST_INVENTORY_REQUEST_V1',
  operation:'host-inventory-readonly',requestId:raw.requestId,role});
 if(event.issue.title!==TITLE)fail('ISSUE_TITLE_INVALID');
 const verified=authenticate(normalized,env,role);
 return {...verified,...(runnerJobRefs?{runnerJobRefs}:{}),
  ...(withRecoveryCas?{genericRecoveryCasRequestId:raw.recoveryRequestId}:{}),
  ...(isFullMaintenance?{maintenanceFullStatus:true}:{}),
  ...(isW03Private?{w03PaidPrivateReadonly:true}:{}),
  ...(isCompanySources?{companyUniverseSourcesReadonly:true}:{}),
  ...(isCompanySecCoverage?{companySecArchiveCoverageReadonly:true}:{}),
  ...(isCompanyIdentityContext?{companyIdentityContextReadonly:true}:{}),
  ...(is5829Recovery?{watchdog5829CheckpointReadonly:true}:{}),
  ...(is6622Recovery?{watchdog6622CheckpointReadonly:true}:{}),
  ...(is6639Recovery?{watchdog6639CheckpointReadonly:true}:{}),
  ...(is6649Recovery?{watchdog6649CheckpointReadonly:true}:{}),
  ...(is6661Recovery?{watchdog6661CheckpointReadonly:true}:{}),
  ...(isHttp32?{http32CheckpointsReadonly:true}:{}),
  ...(isRecoverySnapshot?{historicalRecoverySnapshotReadonly:true}:{}),
  ...(isCiReceiver?{ciControllerBReceiverReadonly:true}:{}),
  ...(isBacklog?{c1501BacklogReadonly:true}:{}),
  ...(isHttpProvider?{httpProviderStatusReadonly:true}:{}),
  ...(is5186Receipt?{independent5186ReceiptReadonly:true}:{}),
  ...(is5187Receipt?{independent5187ReceiptReadonly:true}:{}),
  ...(is5188Receipt?{independent5188ReceiptReadonly:true}:{}),
   ...(isW06FixedReceipt?{w06FixedReceiptReadonly:true}:{}),
   ...(isW06CurrentPoint?{w06CurrentPointReadonly:true,...(withW06Reference?{w06ReferencePoint:raw.referencePoint}:{})}:{}),
  ...(isW01Public?{w01PublicV2Readonly:true}:{}),
  ...(isBreadthPublic?{breadthPublicDateReadonly:true}:{}),
   ...(isGrowthPublic?{growthPublicV2Readonly:true}:{}),
  ...(is5189Receipt?{independent5189ReceiptReadonly:true}:{}),
  ...(isMarketTask?{marketTaskReadonly:true}:{}),
  ...(isOperator?{w05OperatorTopology:true}:{}),
   ...(is2960?{w052960MaintenanceStatus:true}:{}),
    ...(is3409?{w043409MaintenanceStatus:true}:{}),
    ...(isEr1Postcheck?{w043587PostcheckLink:true}:{}),
   ...(is3516?{w043516MaintenanceStatus:true}:{}),
   ...(isMaintenanceReceiver?{maintenanceReceiverReadonly:true}:{}),
   ...(isWatchdog6199Outcome?{watchdog6199OutcomeReadonly:true}:{}),
   ...(is4938?{w04938MaintenanceStatus:true}:{}),
   ...(is5259?{wp065259MaintenanceStatus:true}:{}),
   ...(is4834?{p04834FirstFail:true}:{}),
   ...(isD05Writer?{d05WriterCheckpoint:true}:{}),
   ...(isD05PrivateReceipt?{d05PrivateFinalReceipt:true}:{}),
   ...(isD05Theme?{d05ThemeFinalOutputs:true}:{}),
   ...(isD05Registration?{d05ConfiguredRegistrations:true}:{}),
   ...(is3160?{c3160RecoveryCas:true}:{}),
    ...(isW052821Recovery?{w052821RecoveryCas:true}:{}),
   ...(is6128WatchdogCas?{watchdog6128RefreshCasReadonly:true}:{}),
   ...(isCnnStaticGuard?{cnnSidecarStaticGuard:true}:{}),
   ...(isCnnGitPredicates?{cnnSidecarGitPredicates:true}:{}),
   ...(isCnnBPins?{cnnSidecarBPreimagePins:true}:{}),
   ...(isCnnBResources?{cnnSidecarBResources:true}:{}),
   ...(isCnnBCore?{cnnSidecarBCore:true}:{}),
    ...(isW06Task?{w06TaskCadence:true}:{}),
   ...(isActiveTaskActions?{activeTaskActionFingerprints:true}:{}),
   ...(isR3Watchdog?{watchdogR3Preimage:true}:{}),
  ...(isR3Wmi?{standbyRunnerWmi:true}:{}),
   ...(isOrphanSeatMap?{orphanSeatMap:true}:{}),
   ...(isOrphanConsoleCohort?{orphanConsoleCohort:true}:{}),
   ...(isOrphanOwnerCas?{orphanOwnerCas:true}:{}),
   ...(isOrphanSelfNonce?{orphanSelfNonce:true}:{}),
   ...(isOrphanSixBirth?{orphanSixBirth:true}:{}),
   ...(isOrphanSixBinary?{orphanSixRunnerBinary:true}:{}),
  ...(isR4Runtime?{watchdogR4Runtime:true}:{}),
  ...(isR5Runtime?{watchdogR5Runtime:true}:{}),
  ...(isR6Runtime?{watchdogR6Runtime:true}:{}),
   ...(isS6Preimage?{s6ApprovalPreimage:true}:{}),
   ...(isS6NextPreimage?{s6NextPreimage:true}:{}),
   ...(isS6Predrain?{s6PredrainInputs:true}:{}),
   ...(is7716Drain?{w057716DrainReadonly:true}:{}),
   ...(isS6Journal?{s6OnceJournal:true}:{}),
   ...(isS6CurrentJournal?{s6CurrentJournal:true}:{}),
   ...(isS6ReceiverLedger?{s6ReceiverLedger:true}:{}),
  ...(isR4GuardianOrigin?{watchdogR4GuardianOrigin:true}:{}),
  ...(isCiReceiptRoot?{ciControllerBReceiptRoot:true}:{}),
  ...(isCiActivation?{ciControllerBActivation:true}:{}),
  ...(isCiNativeLocal?{ciNativePublisherLocal:true}:{}),
  ...(isCiPolicyCas?{ciControllerBPolicyCas:true}:{})};
}
export function sanitizeProbe(raw){
 if(!raw||raw.schema!=='ZGMINI_PC_PROCESS_PROBE_V1')fail('PROBE_SCHEMA_INVALID');
 const processes=safeList(raw.processes,60).map(p=>{
   const name=simple(p?.name,60);
   if(!KNOWN_PROCESSES.has(name.toLowerCase()))fail('PROBE_PROCESS_NOT_ALLOWLISTED');
   if(smallInt(p.pid)===null||smallInt(p.ppid)===null)fail('PROBE_PID_INVALID');
   return {name,pid:p.pid,ppid:p.ppid,session:smallInt(p.session,1000),
    workingSetMiB:smallInt(p.workingSetMiB,200000),
    privateCommitMiB:smallInt(p.privateCommitMiB,200000)};
 });
 const processCounts=safeList(raw.processCounts,24).map(p=>{
  const name=simple(p?.name,60);
  if(!KNOWN_PROCESSES.has(name.toLowerCase())||smallInt(p.count,100000)===null)
   fail('PROBE_PROCESS_COUNT_INVALID');
  return {name,count:p.count};
 });
 // Aggregates all processes without exporting private application names,
 // paths, command lines or an unbounded process list.
 const allowedKinds=new Set(['RUNNER_LISTENER','RUNNER_WORKER',
  'NODE_RUNNER_DESCENDANT','NODE_NONRUNNER','SUPPORT_PROCESSES','OTHER_PROCESSES']);
 const memoryGroups=safeList(raw.memoryGroups,6).map(g=>{
  if(!allowedKinds.has(g?.kind))fail('PROBE_MEMORY_GROUP_NOT_ALLOWLISTED');
  const row={kind:g.kind};
  for(const k of ['count','workingSetMiB','privateCommitMiB','zeroWorkingSetCount',
   'unknownWorkingSetCount','unknownPrivateCommitCount']){
    const v=smallInt(g?.[k],2000000);
    if(v===null)fail('PROBE_MEMORY_GROUP_VALUE_INVALID');
    row[k]=v;
  }
  if(row.zeroWorkingSetCount>row.count||row.unknownWorkingSetCount>row.count||
     row.unknownPrivateCommitCount>row.count)fail('PROBE_MEMORY_GROUP_COUNT_INVALID');
  return row;
 });
 if(new Set(memoryGroups.map(g=>g.kind)).size!==memoryGroups.length)
  fail('PROBE_MEMORY_GROUP_DUPLICATE');
 const counted=memoryGroups.reduce((acc,g)=>acc+g.count,0);
 const memoryGroupCoverage=memoryGroups.length===0?'UNAVAILABLE':
   counted===raw.totalProcessCount?'COUNT_COMPLETE':'COUNT_PARTIAL';

 // The original full CIM snapshot stays on the host. Export fixed broad
 // categories only, never arbitrary process names, commands, PIDs or paths.
 const categoryKinds=new Set(['WINDOWS_CORE_UI','BROWSER_WEBVIEW',
  'IDE_EDITOR','SECURITY_TOOLS','OFFICE_COLLAB','UNCLASSIFIED_OTHER']);
 const sanitizeOtherRow=(g,hasCount)=>{
  if(!categoryKinds.has(g?.category))fail('PROBE_OTHER_CATEGORY_NOT_ALLOWLISTED');
  const row={category:g.category};
  for(const k of hasCount?['count','workingSetMiB','privateCommitMiB']:
   ['workingSetMiB','privateCommitMiB']){
   const n=smallInt(g?.[k],2000000);
   if(n===null)fail('PROBE_OTHER_METRIC_INVALID');
   row[k]=n;
  }
  return row;
 };
 const otherSubgroups=safeList(raw.otherSubgroups,6).map(g=>sanitizeOtherRow(g,true));
 if(new Set(otherSubgroups.map(g=>g.category)).size!==otherSubgroups.length)
  fail('PROBE_OTHER_CATEGORY_DUPLICATE');
 const otherCount=memoryGroups.find(g=>g.kind==='OTHER_PROCESSES')?.count;
 const otherSubgroupCount=otherSubgroups.reduce((acc,g)=>acc+g.count,0);
 const otherSubgroupCoverage=otherSubgroups.length===0?'UNAVAILABLE':
  otherCount===otherSubgroupCount?'COUNT_COMPLETE':'COUNT_PARTIAL';
 // Aggregate only fixed browser session/Runner-ancestry classes; no process
 // names, PID, command lines, usernames or per-browser identifiers leave PC.
 const browserClasses=new Set(['RUNNER_DESCENDANT','SESSION_ZERO_NONRUNNER',
  'NONZERO_SESSION_NONRUNNER','UNKNOWN_SESSION_NONRUNNER']);
 const browserAttribution=raw.browserAttribution===undefined?[]:
  safeList(raw.browserAttribution,4).map(g=>{
   if(!browserClasses.has(g?.class))fail('PROBE_BROWSER_CLASS_DENIED');
   const row={class:g.class};
   for(const k of ['count','workingSetMiB','privateCommitMiB']){
    const value=smallInt(g?.[k],2000000);
    if(value===null)fail('PROBE_BROWSER_METRIC_INVALID');
    row[k]=value;
   }
   if(row.count===0)fail('PROBE_BROWSER_ZERO_GROUP');
   return row;
  });
 if(raw.browserAttribution!==undefined){
  if(!Array.isArray(raw.browserAttribution)||
   raw.browserAttribution.length>4||
   new Set(browserAttribution.map(g=>g.class)).size!==browserAttribution.length)
    fail('PROBE_BROWSER_GROUP_INVALID');
  const expected=otherSubgroups.find(g=>g.category==='BROWSER_WEBVIEW')??
   {count:0,workingSetMiB:0,privateCommitMiB:0};
  for(const key of ['count','workingSetMiB','privateCommitMiB'])
   if(browserAttribution.reduce((acc,g)=>acc+g[key],0)!==expected[key])
    fail('PROBE_BROWSER_TOTAL_MISMATCH');
 }
 const browserAttributionCoverage=raw.browserAttribution===undefined?
  'UNAVAILABLE':'COUNT_COMPLETE';
 // Attribution uses existing private PID/parent/session values on the PC;
 // only fixed group totals leave the host, never identities or command lines.
 const unclassifiedClasses=new Set(['RUNNER_DESCENDANT','SESSION_ZERO_NONRUNNER',
  'NONZERO_SESSION_NONRUNNER','UNKNOWN_SESSION_NONRUNNER']);
 const unclassifiedAttribution=raw.unclassifiedAttribution===undefined?[]:
  safeList(raw.unclassifiedAttribution,4).map(g=>{
   if(!unclassifiedClasses.has(g?.class))fail('PROBE_UNCLASSIFIED_CLASS_DENIED');
   const row={class:g.class};
   for(const k of ['count','workingSetMiB','privateCommitMiB']){
    const value=smallInt(g?.[k],2000000);
    if(value===null)fail('PROBE_UNCLASSIFIED_METRIC_INVALID');
    row[k]=value;
   }
   if(row.count===0)fail('PROBE_UNCLASSIFIED_ZERO_GROUP');
   return row;
  });
 if(raw.unclassifiedAttribution!==undefined){
  if(!Array.isArray(raw.unclassifiedAttribution)||
   raw.unclassifiedAttribution.length>4||
   new Set(unclassifiedAttribution.map(g=>g.class)).size!==unclassifiedAttribution.length)
    fail('PROBE_UNCLASSIFIED_GROUP_INVALID');
  const expected=otherSubgroups.find(g=>g.category==='UNCLASSIFIED_OTHER')??
   {count:0,workingSetMiB:0,privateCommitMiB:0};
  for(const key of ['count','workingSetMiB','privateCommitMiB'])
   if(unclassifiedAttribution.reduce((acc,g)=>acc+g[key],0)!==expected[key])
    fail('PROBE_UNCLASSIFIED_TOTAL_MISMATCH');
 }
 const unclassifiedAttributionCoverage=raw.unclassifiedAttribution===undefined?
  'UNAVAILABLE':'COUNT_COMPLETE';
 const otherTopMemory=safeList(raw.otherTopMemory,8).map(g=>sanitizeOtherRow(g,false));
 const services=safeList(raw.services,24).map(s=>{
  const name=simple(s?.name,110);
  if(!/^(actions\.runner\.|zgmini)/i.test(name))fail('PROBE_SERVICE_NOT_ALLOWLISTED');
  return {name,state:simple(s.state,32),startMode:simple(s.startMode,32)};
 });
 const tasks=safeList(raw.tasks,48).map(t=>{
  const name=simple(t?.name,110);
  if(!/^ZGMINI[-_ ]/i.test(name))fail('PROBE_TASK_NOT_ALLOWLISTED');
  return {name,state:simple(t.state,32)};
 });
 const startup=safeList(raw.startup,24).map(n=>{
   const name=simple(n,110);
   if(!/^ZGMINI[-_. ]/i.test(name))fail('PROBE_STARTUP_NOT_ALLOWLISTED');
   return name;
 });
 const mode=x=>x==='OK'?'OK':'UNAVAILABLE';
 return {observedAtUtc:/^\d{4}-\d\d-\d\dT/.test(raw.observedAtUtc||'')?
    String(raw.observedAtUtc).slice(0,32):null,
  totalProcessCount:smallInt(raw.totalProcessCount,100000),
  selectedProcessCount:smallInt(raw.selectedProcessCount,100000),
  processes,processCounts,memoryGroups,memoryGroupCoverage,
  otherSubgroups,otherSubgroupCoverage,browserAttribution,browserAttributionCoverage,
  unclassifiedAttribution,unclassifiedAttributionCoverage,otherTopMemory,
  services,serviceStatus:mode(raw.serviceStatus),
  tasks,taskStatus:mode(raw.taskStatus),startup,startupStatus:mode(raw.startupStatus),
  processListTruncated:smallInt(raw.selectedProcessCount,100000)>processes.length};
}

const SHA40=/^[a-f0-9]{40}$/;
const asSha=x=>typeof x==='string'&&SHA40.test(x)?x:null;
const asBool=x=>typeof x==='boolean'?x:null;
// Only fixed, bounded fields leave the operating PC. Never return a full
// owner/lease/claim object, source path, nonce, credential or environment.
const SIGNAL_KEYS=['controllerFilesVerified','supervisorAlive',
 'supervisorIdentityVerified','supervisorFresh','supervisorChildrenVerified',
 'runnerSetOnline','workflowActive'];
export function sanitizeRuntimeSignals(input){
 const result={};
 for(const k of SIGNAL_KEYS){
  const x=input?.[k];
  result[k]=typeof x==='boolean'?x:null;
 }
 return result;
}
// Exact six operating seats. Never publish raw runner objects, GitHub IDs,
// IP addresses, command lines, or arbitrary diagnostic strings.
const REQUIRED_OPERATING_RUNNERS=Array.from({length:6},(_,i)=>'zgmini-pc-0'+(i+1));
export function sanitizeDedicatedRunnerEvidence(raw){
 const diag=Array.isArray(raw?.diagnostics)?raw.diagnostics:[];
 const unavailable=diag.includes('RUNNERS_QUERY_UNAVAILABLE');
 const items=Array.isArray(raw?.runners)?raw.runners:null;
 const queryState=unavailable?'QUERY_UNAVAILABLE':items?'QUERY_RETURNED':'QUERY_UNVERIFIED';
 const failureReasons=new Set(['HTTP_403_FORBIDDEN','HTTP_401_UNAUTHORIZED',
  'HTTP_404_NOT_FOUND','HTTP_429_LIMITED','REQUEST_TIMEOUT','RUNNER_QUERY_ERROR_OTHER']);
 const queryFailureReason=unavailable&&failureReasons.has(raw?.runnerQueryError)
  ?raw.runnerQueryError:null;
 const rows=REQUIRED_OPERATING_RUNNERS.map(name=>{
  const matches=items?items.filter(x=>x?.name===name):[];
  const observed=matches.length===1?matches[0]:null;
  return {name,status:!items?'UNVERIFIED':matches.length===0?'MISSING':
   matches.length>1?'DUPLICATE':observed?.status==='online'?'online':
   observed?.status==='offline'?'offline':'UNVERIFIED',
   busy:observed&&typeof observed.busy==='boolean'?observed.busy:null};
 });
 const allSixOnline=queryState==='QUERY_RETURNED'&&
  rows.every(x=>x.status==='online');
 return {queryState,queryFailureReason,allSixOnline:queryState==='QUERY_RETURNED'?allSixOnline:null,
  returnedRowCount:items&&Number.isSafeInteger(items.length)?items.length:null,
  runners:rows,operationalWrites:0,providerCalls:0,d1Writes:0};
}

/**
 * Fixed minimal maintenance-receiver A receipt. It deliberately excludes the
 * full process snapshot and unrelated Controller diagnostics so the result
 * stays within the existing atomic 32 KiB JSON/TXT publisher contract.
 */
export function projectMaintenanceReceiverReadonly(raw){
 const observed=sanitizeMaintenanceStatus(raw);
 const receiverFresh=observed.maintenanceState==='HEALTHY'||
  observed.maintenanceState==='SOURCE_ONLY_VERIFIED';
 const complete=observed.status==='PASS'&&
  observed.maintenanceFilesVerified===true&&
  observed.maintenanceSourceSha!==null&&
  observed.installLockReadbackVerified===true&&
  observed.installLockHeld!==null&&
  observed.installLockRecoveryRequired!==null;
 return Object.freeze({
  schema:'ZGMINI_PC_MAINTENANCE_RECEIVER_READONLY_V1',
  status:complete?'READ_ONLY_OBSERVED':'STATE_UNKNOWN',
  code:complete?'MAINTENANCE_RECEIVER_STATE_OBSERVED':'MAINTENANCE_RECEIVER_STATE_UNVERIFIED',
  observedAtUtc:observed.observedAtUtc,
  maintenanceSourceSha:observed.maintenanceSourceSha,
  maintenanceFilesVerified:observed.maintenanceFilesVerified,
  receiverStatus:observed.receiverStatus,
  receiverFresh,
  maintenanceState:observed.maintenanceState,
  automationState:observed.automationState,
  runtimeState:observed.runtimeState,
  actualControllerSha:observed.actualControllerSha,
  controllerFilesVerified:observed.controllerFilesVerified,
  workflowState:observed.workflowState,
  installLockReadbackVerified:observed.installLockReadbackVerified,
  installLockHeld:observed.installLockHeld,
  installLockRecoveryRequired:observed.installLockRecoveryRequired,
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0
 });
}
// Project only bounded readiness evidence; never expose raw process identifiers.
export function projectStandbyReadiness(raw){
 const flag=v=>typeof v==='boolean'?v:null;
 const role=v=>['READY','STARTING','PROMOTING','UNVERIFIED'].includes(v)?v:null;
 return {state:['HEALTHY','PAUSED','BLOCKED','BLOCKED_LIVE_OR_UNKNOWN','RECOVER','RECOVERING','STARTING','STOPPED','IDLE'].includes(raw?.state)?raw.state:null,
  blockedCode:typeof raw?.blockedCode==='string'&&/^[A-Z_]{1,64}$/.test(raw.blockedCode)?raw.blockedCode:null,
  inhibitors:Object.fromEntries(['guardianStop','watchdogPause','controllerDrain','controllerInstallLease','otherControllerLeases'].map(key=>[key,flag(raw?.[key])])),
  leaseEvidence:raw?.leaseEvidence&&Number.isSafeInteger(raw.leaseEvidence.count)&&raw.leaseEvidence.count>=0&&Array.isArray(raw.leaseEvidence.entries)?{
   count:raw.leaseEvidence.count,entries:raw.leaseEvidence.entries.slice(0,32).filter(e=>typeof e?.identitySha256==='string'&&/^[a-f0-9]{64}$/.test(e.identitySha256)).map(e=>({identitySha256:e.identitySha256,processAlive:flag(e.processAlive),terminalMatch:flag(e.terminalMatch)}))
  }:null,
  fresh:flag(raw?.fresh),processAlive:flag(raw?.processAlive),
  receiverPidMatches:flag(raw?.receiverPidMatches),
  standbyRole:role(raw?.standbyRole),secondStandbyRole:role(raw?.secondStandbyRole),
  standbyReadyCount:Number.isInteger(raw?.standbyReadyCount)&&raw.standbyReadyCount>=0&&raw.standbyReadyCount<=2?raw.standbyReadyCount:null,
  standbyPairReadyAtObservation:flag(raw?.standbyPairReadyAtObservation),
  standbyPredicates:Object.fromEntries(['watchdogHealthy','statusFresh','watchdogAlive','receiverIdentityMatches',
   'firstRoleReady','secondRoleReady','countReady','firstPidValid','secondPidValid',
   'distinctStandbyPids','firstNotActive','secondNotActive','firstAlive','secondAlive']
   .map(key=>[key,flag(raw?.standbyPredicates?.[key])]))};
}
export function sanitizeMaintenanceStatus(raw){
 const diagnostics=Array.isArray(raw?.diagnostics)?raw.diagnostics:[];
 const lockKnown=Boolean(raw?.installLock&&typeof raw.installLock==='object'&&
  !diagnostics.includes('INSTALL_LEASE_UNAVAILABLE'));
 const sourceSha=asSha(raw?.maintenanceSourceSha);
 const sourceVerified=asBool(raw?.maintenanceFilesVerified);
 const held=lockKnown?asBool(raw.installLock.held):null;
 const recoveryRequired=lockKnown?asBool(raw.installLock.recoveryRequired):null;
 const observedAt=typeof raw?.observedAt==='string'&&
  /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}/.test(raw.observedAt)?
  raw.observedAt.slice(0,32):null;
 return {
  status:sourceSha&&sourceVerified===true&&held!==null&&
   recoveryRequired!==null?'PASS':'STATE_UNKNOWN',
  code:sourceSha?'MAINTENANCE_SOURCE_READONLY':'MAINTENANCE_SOURCE_UNVERIFIED',
  observedAtUtc:observedAt,maintenanceSourceSha:sourceSha,
  localRuntimeObservation:raw?.localRuntimeObservation==='OBSERVED'?'OBSERVED':'UNVERIFIED',
  integrityState:['NOT_CHECKED','VERIFIED','UNVERIFIED'].includes(raw?.integrityState)?raw.integrityState:'UNVERIFIED',
  maintenanceFilesVerified:sourceVerified,
  actualControllerSha:asSha(raw?.actualControllerSha),
  controllerFilesVerified:asBool(raw?.controllerFilesVerified),
  installLockReadbackVerified:lockKnown,
  installLockHeld:held,installLockRecoveryRequired:recoveryRequired,
  receiverStatus:['LISTENING','PUBLIC_SOURCE_ONLY'].includes(raw?.receiverStatus)?raw.receiverStatus:'UNVERIFIED',
  workflowState:['active','disabled_manually','disabled_inactivity'].includes(raw?.workflowState)
   ?raw.workflowState:'UNVERIFIED',
  // Existing collectAutomationStatus computes HEALTHY only when the actual
  // Controller file hashes, supervisor heartbeat, six dedicated Runner
  // children and PC Job state are all verified. Do not infer from Issue PASS.
  runtimeState:raw?.runtimeState==='HEALTHY'?'HEALTHY':'UNVERIFIED',
  maintenanceState:['HEALTHY','SOURCE_ONLY_VERIFIED'].includes(raw?.maintenanceState)?raw.maintenanceState:'UNVERIFIED',
  automationState:raw?.automationState==='HEALTHY'?'HEALTHY':'PARTIAL_OR_UNVERIFIED',
  runtimeSignals:sanitizeRuntimeSignals(raw?.runtimeSignals),
  standbyReadiness:projectStandbyReadiness(raw?.watchdog),
  dedicatedRunnerEvidence:sanitizeDedicatedRunnerEvidence(raw),
  operationalWrites:0,providerCalls:0,d1Writes:0
 };
}

/** Fixed #2960 request only. Never release leases, infer ownership or expose raw journal. */
function projectFixedMaintenanceStatus(raw,{requestId,schema,codePrefix}){
 const tok=v=>typeof v==='string'&&/^[A-Z0-9_]{1,96}$/.test(v)?v:null;
 const file=v=>['PRESENT','ABSENT','UNKNOWN','UNSAFE','UNVERIFIED'].includes(v)?v:'UNKNOWN';
 const num=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000?v:null;
 const flag=v=>typeof v==='boolean'?v:null;
 const h=raw?.historicalRequest?.requestId===requestId?raw.historicalRequest:null;
 const e=raw?.recoveryEvidence?.requestId===requestId?raw.recoveryEvidence:null;
 const b=e?.backlog,l=e?.installLease,good=Boolean(h&&e);
 return {schema,requestId,
  status:good?'READ_ONLY_OBSERVED':'STATE_UNKNOWN',
  code:good?codePrefix+'_STATUS_OBSERVED':codePrefix+'_EVIDENCE_INCOMPLETE',
  actualControllerSha:asSha(raw?.actualControllerSha),
  workflowState:['active','disabled_manually','disabled_inactivity'].includes(raw?.workflowState)?
   raw.workflowState:'UNVERIFIED',
  historicalRequest:h?{status:tok(h.status),code:tok(h.code),phase:tok(h.phase),
   lastPass:tok(h.lastPass),firstFail:tok(h.firstFail),
   updatedAt:typeof h.updatedAt==='string'&&Number.isFinite(Date.parse(h.updatedAt))?
    h.updatedAt.slice(0,40):null,
   postIssueNumber:num(h.postIssueNumber),executionState:tok(h.executionState)}:null,
  recoveryEvidence:e?{
   historicalStatus:tok(e.historicalStatus),historicalCode:tok(e.historicalCode),
   historicalPhase:tok(e.historicalPhase),
   installedReadbackCode:tok(e.installedReadbackCode),
   ledgerReadbackCode:tok(e.ledgerReadbackCode),
   lockReadbackCode:tok(e.lockReadbackCode),
   artifactReadbackCode:tok(e.artifactReadbackCode),
   leaseHeld:flag(e.leaseHeld),recoveryRequired:flag(e.recoveryRequired),
   postIssueNumber:num(e.postIssueNumber),
   backlog:b?{file:file(b.file),windows:num(b.windows),
    openWindows:num(b.openWindows),replayCount:num(b.replayCount)}:null,
   installLease:l?{directory:file(l.directory),ownerFile:file(l.ownerFile),
    recoveryMarker:file(l.recoveryMarker),ownerMarkerMatch:flag(l.ownerMarkerMatch)}:null}:null,
  leaseBoundToOriginalRequest:null,recoveryEligible:false,
  protectedStateUnchanged:null,operationalWrites:0,providerCalls:0,d1Writes:0};
}
export function project2960MaintenanceStatus(raw){
 return projectFixedMaintenanceStatus(raw,{requestId:TARGET2960,
  schema:'ZGMINI_W05_2960_MAINTENANCE_READONLY_V1',codePrefix:'W05_2960'});
}
export function project3409MaintenanceStatus(raw){
 return projectFixedMaintenanceStatus(raw,{requestId:TARGET3409,
  schema:'ZGMINI_W04_3409_MAINTENANCE_READONLY_V1',codePrefix:'W04_3409'});
}
// #3587 ER1: project exactly one historical local maintenance record.
// No request-controlled paths, raw ledger publication, mutation or new operation.
export function projectEr1PostcheckLinkReadonly(raw){
 const unknown=code=>({schema:'ZGMINI_ER1_POSTCHECK_LINK_READONLY_V1',
  requestId:ER1_TARGET,status:'STATE_UNKNOWN',code,reportedRunJobLinked:null,
  runId:null,jobId:null,postIssueNumber:null,reportedStatus:null,
  postSourceMetadataMatched:null,exactRunJobMatched:false,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 if(!raw||typeof raw!=='object'||Array.isArray(raw))
  return unknown('ER1_LEDGER_UNAVAILABLE');
 if(raw.requestId!==ER1_TARGET||raw.issueNumber!==3587||
  raw.targetSha!==ER1_CONTROLLER_SHA||raw.postIssueNumber!==ER1_POSTCHECK_ISSUE)
  return unknown('ER1_LEDGER_IDENTITY_UNVERIFIED');
 const link=raw.postcheckLink;
 if(!link||typeof link!=='object'||Array.isArray(link)||
  link.schema!=='ZGMINI_MAINTENANCE_POSTCHECK_LINK_V1'||
  link.requestId!==ER1_TARGET||link.issueNumber!==ER1_POSTCHECK_ISSUE)
  return unknown('ER1_POSTCHECK_LINK_IDENTITY_UNVERIFIED');
 const positive=n=>Number.isSafeInteger(n)&&n>0?n:null;
 const runId=positive(link.runId),jobId=positive(link.jobId);
 const reportedRunJobLinked=typeof link.reportedRunJobLinked==='boolean'?
  link.reportedRunJobLinked:null;
 const reportedStatus=['PASS','FAIL','BLOCKED'].includes(link.reportedStatus)?
  link.reportedStatus:null;
 const postSourceMetadataMatched=typeof link.postSourceVerified==='boolean'?
  link.postSourceVerified:null;
 const observedAtUtc=typeof link.observedAtUtc==='string'&&
  link.observedAtUtc.length<=40&&Number.isFinite(Date.parse(link.observedAtUtc))?
  link.observedAtUtc:null;
 const exactRunJobMatched=reportedRunJobLinked===true&&
  runId===ER1_POSTCHECK_RUN&&jobId===ER1_POSTCHECK_JOB&&
  reportedStatus==='PASS';
 return {schema:'ZGMINI_ER1_POSTCHECK_LINK_READONLY_V1',requestId:ER1_TARGET,
  status:exactRunJobMatched?'PASS':'PARTIAL',
  code:exactRunJobMatched?'ER1_LOCAL_RUN_JOB_LINK_MATCHED':'ER1_LOCAL_RUN_JOB_LINK_UNVERIFIED',
  postIssueNumber:ER1_POSTCHECK_ISSUE,reportedRunJobLinked,runId,jobId,
  reportedStatus,postSourceMetadataMatched,observedAtUtc,exactRunJobMatched,
  // The source SHA's existence in the claimed repository is NOT attested here.
  sourceCommitExistenceVerified:null,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}
function inspectEr1PostcheckLinkReadonly(){
 const root='E:/ZGmini/automation/pc-maintenance';
 const file=path.join(root,'ledger',ER1_TARGET+'.json');
 const observed=readFixedReadonlyBytes(file,
  {verifiedRoot:root,minBytes:1,maxBytes:131072});
 if(observed.ok!==true)return projectEr1PostcheckLinkReadonly(null);
 try{return projectEr1PostcheckLinkReadonly(JSON.parse(observed.bytes.toString('utf8')));}
 catch{return projectEr1PostcheckLinkReadonly(null);}
}

// Fixed #3516 recovery observation, never a substitute for the original postcheck.
// Identity mismatches leave a bounded STATE_UNKNOWN report rather than false PASS.
export function project3516MaintenanceStatus(raw){
 const out=projectFixedMaintenanceStatus(raw,{requestId:TARGET3516,
  schema:'ZGMINI_W04_3516_MAINTENANCE_READONLY_V1',codePrefix:'W04_3516'});
 if(out.status==='READ_ONLY_OBSERVED'&&
   (out.actualControllerSha!==CONTROLLER3516||
    out.historicalRequest?.postIssueNumber!==3519||
    out.recoveryEvidence?.postIssueNumber!==3519))
  return {...out,status:'STATE_UNKNOWN',code:'W04_3516_IDENTITY_UNVERIFIED'};
 return out;
}
export function project4938MaintenanceStatus(raw){
 const out=projectFixedMaintenanceStatus(raw,{requestId:TARGET4938,
  schema:'ZGMINI_W04_4938_MAINTENANCE_READONLY_V1',codePrefix:'W04_4938'});
 if(out.status==='READ_ONLY_OBSERVED'&&
  (out.actualControllerSha!==CONTROLLER4938||
   out.historicalRequest?.postIssueNumber!==POST4938||
   out.recoveryEvidence?.postIssueNumber!==POST4938))
  return {...out,status:'STATE_UNKNOWN',code:'W04_4938_IDENTITY_UNVERIFIED'};
 return out;
}
// Compare only the exact #2960 approved protected snapshot, never dump its
// file hashes, local paths, secrets or current operating configuration.
// Null means the baseline/current observation cannot be compared, not drift.
export function compare2960ProtectedBaseline(original,current){
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 if(!record(original)||!record(current)||!record(original.files)||
  !record(original.tasks)||!record(current.files)||!record(current.tasks))
  return null;
 return JSON.stringify(original)===JSON.stringify(current);
}
// Scope classification is NOT a Writer CAS approval. It only distinguishes
// a possible single Writer config SHA change from other protected-state drift.
export function classify2960ProtectionDifference(original,current){
 const same=compare2960ProtectedBaseline(original,current);
 if(same===null)return 'UNVERIFIED';
 if(same)return 'UNCHANGED';
 const before=original.files['config.json'],after=current.files['config.json'];
 if(typeof before==='string'&&typeof after==='string'&&
  /^[a-f0-9]{64}$/.test(before)&&/^[a-f0-9]{64}$/.test(after)&&before!==after){
  const candidate={...original,files:{...original.files,'config.json':after}};
  if(JSON.stringify(candidate)===JSON.stringify(current))return 'WRITER_CONFIG_ONLY';
 }
 return 'OTHER_PROTECTED_DRIFT';
}
function inspect2960ProtectedBaselineReadonly(){
 const unknown={unchanged:null,differenceClass:'UNVERIFIED'};
 const original=path.join('E:/ZGmini/automation/pc-control','backups',
  'controller-update-'+TARGET2960,'PROTECTED_BEFORE.json');
 try{
  const stat=fs.lstatSync(original);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size<=0||stat.size>65536)
   return unknown;
  const bytes=fs.readFileSync(original);
  if(bytes.length!==stat.size)return unknown;
  const baseline=JSON.parse(bytes.toString('utf8')),current=protectedSnapshot();
  return {unchanged:compare2960ProtectedBaseline(baseline,current),
   differenceClass:classify2960ProtectionDifference(baseline,current)};
 }catch{return unknown;}
}

// #2960's install owner does not store a requestId. Correlate the existing
// recovery marker with the exact original journal and its timestamp; this is
// not a release decision, nor proof of a completed original postcheck.
function assessFixedOriginalLeaseLineage(ledger,owner,marker,{requestId,issueNumber,postIssueNumber,targetSha=null}){
 const validOwner=Number.isSafeInteger(owner?.pid)&&owner.pid>0&&
  /^[a-f0-9-]{36}$/.test(owner?.nonce??'');
 const originalLedger=ledger?.requestId===requestId&&ledger.issueNumber===issueNumber&&
  ledger.status==='RECOVERY_REQUIRED'&&
  ledger.firstFail==='POSTCHECK_PENDING'&&ledger.postIssueNumber===postIssueNumber&&
  (targetSha===null||ledger.targetSha===targetSha);
 const ownerMarker=Boolean(validOwner&&marker?.requestOwnerPid===owner.pid&&
  marker?.nonce===owner.nonce);
 const changed=Date.parse(ledger?.updatedAt??'');
 const marked=Date.parse(marker?.at??'');
 const owned=Date.parse(owner?.at??'');
 const chronology=Number.isFinite(changed)&&Number.isFinite(marked)&&
  Number.isFinite(owned)&&owned<=marked&&
  Math.abs(changed-marked)<5000;
 return {originalLedgerMatches:originalLedger,ownerMarkerMatches:ownerMarker,
  recoveryTimelineMatches:chronology,
  correlated:originalLedger&&ownerMarker&&chronology};
}
export function assess2960OriginalLeaseLineage(ledger,owner,marker){
 return assessFixedOriginalLeaseLineage(ledger,owner,marker,{
  requestId:TARGET2960,issueNumber:2960,postIssueNumber:2965});
}
export function assess3409OriginalLeaseLineage(ledger,owner,marker){
 return assessFixedOriginalLeaseLineage(ledger,owner,marker,{
  requestId:TARGET3409,issueNumber:3409,postIssueNumber:3410,
  targetSha:'6b3c9c0ce77354d81babe4c9ea7785663c6c2cb4'});
}
export function assess3516OriginalLeaseLineage(ledger,owner,marker){
 return assessFixedOriginalLeaseLineage(ledger,owner,marker,{
  requestId:TARGET3516,issueNumber:3516,postIssueNumber:3519,
  targetSha:CONTROLLER3516});
}
export function assess4938OriginalLeaseLineage(ledger,owner,marker){
 return assessFixedOriginalLeaseLineage(ledger,owner,marker,{
  requestId:TARGET4938,issueNumber:4938,postIssueNumber:POST4938,
  targetSha:CONTROLLER4938});
}
/** Only exact #3409 intake pause windows; never raw backlog or credentials. */
export function project3409PauseWindows(backlog){
 if(backlog?.schema!=='ZGMINI_PC_BACKLOG_V1'||backlog.requestId!==TARGET3409)return null;
 try{return backlogPauseWindows(backlog).map(window=>({
  pausedAtUtc:new Date(Date.parse(window.pausedAt)).toISOString(),
  resumedAtUtc:window.resumedAt===null?null:
   new Date(Date.parse(window.resumedAt)).toISOString()
 }));}catch{return null;}
}
// CAS digests are for a separately approved independent recovery manifest.
// Only hashes/booleans leave the Windows host; neither lease identity values
// nor raw Writer configuration, snapshots, keys or Task XML are published.
function recoveryCasOwnerAlive(pid){
 if(!Number.isSafeInteger(pid)||pid<1)return null;
 try{process.kill(pid,0);return true;}catch(e){return e?.code==='ESRCH'?false:null;}
}
function inspectFixedRecoveryCasReadonly(requestId,assessLineage,expectedBeforeSha=null,include3409Windows=false,
 {readBytes=readFixedReadonlyBytes,ownerAliveProbe=recoveryCasOwnerAlive}={}){
 const unknown=code=>({status:'UNVERIFIED',code,leaseLineageCorrelated:null,
  ownerAlive:null,casDigests:null,recoveryEligible:false});
 const maintenance='E:/ZGmini/automation/pc-maintenance';
 const control='E:/ZGmini/automation/pc-control';
 const data='E:/ZGmini/data';
 const backup=path.join(control,'backups','controller-update-'+requestId);
 const specs={
  ledger:[path.join(maintenance,'ledger',requestId+'.json'),maintenance,131072],
  owner:[path.join(maintenance,'leases/controller-install/owner.json'),maintenance,4096],
  marker:[path.join(maintenance,'leases/controller-install/RECOVERY_REQUIRED.json'),maintenance,4096],
  backlog:[path.join(maintenance,'backlog',requestId+'.json'),maintenance,131072],
  snapshot:[path.join(backup,'snapshot/host.json'),control,65536],
  protection:[path.join(backup,'PROTECTED_BEFORE.json'),control,65536],
  writer:[path.join(data,'pc-writer/config.json'),data,131072]
 };
 const bytes={};
 for(const [key,[file,root,maxBytes]] of Object.entries(specs)){
  const v=readBytes(file,{verifiedRoot:root,minBytes:1,maxBytes});
  if(v.ok!==true)return unknown('FIXED_'+key.toUpperCase()+'_UNVERIFIED');
  bytes[key]=v.bytes;
 }
 let ledger,owner,marker,backlog;
 try{
  ledger=JSON.parse(bytes.ledger.toString('utf8'));
  owner=JSON.parse(bytes.owner.toString('utf8'));
  marker=JSON.parse(bytes.marker.toString('utf8'));
  backlog=JSON.parse(bytes.backlog.toString('utf8'));
 }catch{return unknown('RECOVERY_JSON_UNVERIFIED');}
 if(backlog?.requestId!==requestId||backlog?.schema!=='ZGMINI_PC_BACKLOG_V1')
  return unknown('RECOVERY_BACKLOG_IDENTITY_UNVERIFIED');
 if(expectedBeforeSha!==null){
   let savedHost;
   try{savedHost=JSON.parse(bytes.snapshot.toString('utf8'));}catch{return unknown('FIXED_SNAPSHOT_JSON_UNVERIFIED');}
   if(savedHost?.controllerSourceSha!==expectedBeforeSha)return unknown('FIXED_SNAPSHOT_SHA_UNVERIFIED');
  }
  const lineage=assessLineage(ledger,owner,marker);
 const ownerAlive=ownerAliveProbe(owner?.pid);
 const sha=value=>createHash('sha256').update(value).digest('hex');
 const casDigests=Object.fromEntries(Object.entries(bytes).map(
  ([key,value])=>[key+'Sha256',sha(value)]));
 return {status:lineage.correlated?'LINEAGE_CORRELATED':'LINEAGE_UNVERIFIED',
  code:lineage.correlated?'ORIGINAL_RECOVERY_TIMELINE_MATCH':
   'ORIGINAL_RECOVERY_TIMELINE_NOT_VERIFIED',
  leaseLineageCorrelated:lineage.correlated,
  originalLedgerMatches:lineage.originalLedgerMatches,
  ownerMarkerMatches:lineage.ownerMarkerMatches,
  recoveryTimelineMatches:lineage.recoveryTimelineMatches,
  ownerAlive,casDigests,
  ...(include3409Windows?{pauseWindows:project3409PauseWindows(backlog)}:{}),
  recoveryEligible:false};
}

// A pre-switch protected-state failure is not a completed installation.
// The existing read-only probe may observe its original artifacts, never
// authorize recovery, reconstruct missing protection, or return raw values.
export function inspectPreSwitchProtectionReadonly({requestId,original,readBytes,ownerAliveProbe,protectedProbe=protectedSnapshot}){
 const unknown=code=>({status:'UNVERIFIED',code,casDigests:null,recoveryEligible:false,executionAuthorized:false});
 const root='E:/ZGmini/automation/pc-maintenance',control='E:/ZGmini/automation/pc-control';
 const backup=path.join(control,'backups','controller-update-'+requestId);
 if(!validRecoveryCasId(requestId)||original?.actor!=='ansqhd5774-Choi'||original?.issue?.requestId!==requestId||
  original.issue.operation!=='controller-update'||original.issue.controlRepository!==REPO||
  original.issue.targetControllerSha!==original.manifest?.targetSha||
  !Number.isSafeInteger(original.issueNumber)||original.issueNumber<1||
  !/^[a-f0-9]{40}$/.test(original.manifest?.installedSha??'')||!/^[a-f0-9]{40}$/.test(original.manifest?.targetSha??''))
  return unknown('PRE_SWITCH_ORIGINAL_PACKAGE_UNVERIFIED');
 const specs={
  ledger:[path.join(root,'ledger',requestId+'.json'),root,131072],
  owner:[path.join(root,'leases/controller-install/owner.json'),root,4096],
  marker:[path.join(root,'leases/controller-install/RECOVERY_REQUIRED.json'),root,4096],
  backlog:[path.join(root,'backlog',requestId+'.json'),root,131072],
  snapshot:[path.join(backup,'snapshot/host.json'),control,65536],
  host:[path.join(control,'host.json'),control,65536],
  protection:[path.join(backup,'PROTECTED_BEFORE.json'),control,65536]
 };
 const capture=()=>Object.fromEntries(Object.entries(specs).map(([k,[file,verifiedRoot,maxBytes]])=>[k,readBytes(file,{verifiedRoot,minBytes:1,maxBytes})]));
 const parse=(rows,k)=>rows[k]?.ok===true&&Buffer.isBuffer(rows[k].bytes)?JSON.parse(rows[k].bytes.toString('utf8')):null;
 const stable=(a,b)=>Object.keys(specs).every(k=>a[k]?.ok===true?b[k]?.ok===true&&Buffer.isBuffer(a[k].bytes)&&Buffer.isBuffer(b[k].bytes)&&a[k].bytes.equals(b[k].bytes):b[k]?.ok===false&&a[k]?.reason===b[k].reason);
 try{
  const first=capture(),ledger=parse(first,'ledger');
  if(!ledger||ledger.requestId!==requestId||ledger.issueNumber!==original.issueNumber||
   ledger.status!=='RECOVERY_REQUIRED'||ledger.phase!=='RECOVERY_REQUIRED'||
   ledger.code!=='PROTECTED_STATE_DRIFT'||ledger.firstFail!=='DRAINED'||
   ledger.installedShaBefore!==original.manifest.installedSha||ledger.targetSha!==original.manifest.targetSha)
   return unknown('PRE_SWITCH_LEDGER_UNVERIFIED');
  const owner=parse(first,'owner'),marker=parse(first,'marker'),backlog=parse(first,'backlog');
  const snapshot=parse(first,'snapshot'),host=parse(first,'host');
  const ownerTime=Date.parse(owner?.at??''),markerTime=Date.parse(marker?.at??''),ledgerTime=Date.parse(ledger.updatedAt??'');
  const lineage=Boolean(Number.isSafeInteger(owner?.pid)&&owner.pid>0&&/^[a-f0-9-]{36}$/.test(owner.nonce??'')&&
   marker?.requestOwnerPid===owner.pid&&marker?.nonce===owner.nonce&&
   (owner.requestId===undefined||owner.requestId===requestId)&&(marker.requestId===undefined||marker.requestId===requestId)&&
   Number.isFinite(ownerTime)&&Number.isFinite(markerTime)&&Number.isFinite(ledgerTime)&&ownerTime<=markerTime&&Math.abs(markerTime-ledgerTime)<5000);
  const ownerAlive=lineage?ownerAliveProbe(owner.pid):null;
  const backlogIdentity=backlog?.schema==='ZGMINI_PC_BACKLOG_V1'&&backlog.requestId===requestId;
  const beforeSha=original.manifest.installedSha;
  const hostMatches=host?.controllerSourceSha===beforeSha&&snapshot?.controllerSourceSha===beforeSha&&first.host?.ok===true&&first.snapshot?.ok===true&&first.host.bytes.equals(first.snapshot.bytes);
  const protection=first.protection?.ok===true?'PRESENT':first.protection?.reason==='MISSING'?'MISSING':'UNVERIFIED';
  let protectionComparison='UNVERIFIED';
  if(protection==='PRESENT'){
   try{protectionComparison=classify2960ProtectionDifference(parse(first,'protection'),protectedProbe());}catch{}
  }
  const second=capture();
  if(!stable(first,second)||(lineage&&ownerAliveProbe(owner.pid)!==ownerAlive))return unknown('PRE_SWITCH_EVIDENCE_CHANGED');
  return {status:'OBSERVED',code:'PRE_SWITCH_PROTECTED_DRIFT_READONLY',requestId,issueNumber:original.issueNumber,
   firstFail:'DRAINED',protection,protectionComparison,leaseLineageCorrelated:lineage,ownerAlive,
   backlogIdentityVerified:backlogIdentity,previousHostManifestMatches:hostMatches,
   casDigests:null,recoveryEligible:false,executionAuthorized:false};
 }catch{return unknown('PRE_SWITCH_EVIDENCE_UNVERIFIED');}
}

// Compare a completed installation's own preserved baseline to the present.
 // This is historical evidence only, never the missing baseline of another request.
export function inspectSuccessfulProtectionHistoryReadonly({requestId,original,readBytes,protectedProbe=protectedSnapshot}){
 const unknown=code=>({status:'UNVERIFIED',code,casDigests:null,recoveryEligible:false,executionAuthorized:false});
 const root='E:/ZGmini/automation/pc-maintenance',control='E:/ZGmini/automation/pc-control';
 if(!validRecoveryCasId(requestId)||original?.actor!=='ansqhd5774-Choi'||
  original.issue?.requestId!==requestId||original.issue.operation!=='controller-update'||
  original.issue.controlRepository!==REPO||original.issue.targetControllerSha!==original.manifest?.targetSha||
  !Number.isSafeInteger(original.issueNumber)||original.issueNumber<1||
  !/^[a-f0-9]{40}$/.test(original.manifest?.installedSha??'')||
  !/^[a-f0-9]{40}$/.test(original.manifest?.targetSha??''))return unknown('HISTORICAL_PROTECTION_IDENTITY_UNVERIFIED');
 const backup=path.join(control,'backups','controller-update-'+requestId);
 const specs={ledger:[path.join(root,'ledger',requestId+'.json'),root,131072],
  baseline:[path.join(backup,'PROTECTED_BEFORE.json'),control,65536],
  host:[path.join(control,'host.json'),control,65536]};
 const capture=()=>Object.fromEntries(Object.entries(specs).map(([key,[file,verifiedRoot,maxBytes]])=>
  [key,readBytes(file,{verifiedRoot,minBytes:1,maxBytes})]));
 const parse=(rows,key)=>JSON.parse(rows[key].bytes.toString('utf8'));
 try{
  const first=capture();
  if(!Object.values(first).every(x=>x?.ok===true&&Buffer.isBuffer(x.bytes)))return unknown('HISTORICAL_PROTECTION_EVIDENCE_UNAVAILABLE');
  const ledger=parse(first,'ledger'),host=parse(first,'host'),baseline=parse(first,'baseline');
  if(ledger.requestId!==requestId||ledger.issueNumber!==original.issueNumber||
   ledger.status!=='PASS'||ledger.phase!=='PASS'||ledger.code!=='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'||
   ledger.installedShaBefore!==original.manifest.installedSha||ledger.targetSha!==original.manifest.targetSha||
   ledger.actualInstalledSha!==ledger.targetSha||ledger.protectedStateUnchanged!==true||ledger.workflowEnabled!==true||
   host.controllerSourceSha!==ledger.targetSha)return unknown('HISTORICAL_PROTECTION_LINEAGE_UNVERIFIED');
  const current=protectedProbe(),comparison=classify2960ProtectionDifference(baseline,current);
  if(comparison==='UNVERIFIED')return unknown('HISTORICAL_PROTECTION_COMPARISON_UNVERIFIED');
  const second=capture(),currentAgain=protectedProbe();
  if(!Object.keys(specs).every(key=>second[key]?.ok===true&&Buffer.isBuffer(second[key].bytes)&&first[key].bytes.equals(second[key].bytes))||
   JSON.stringify(current)!==JSON.stringify(currentAgain))return unknown('HISTORICAL_PROTECTION_EVIDENCE_CHANGED');
  const changedFiles=['config.json','quota-runner.cmd','run-local.cmd'].filter(key=>baseline.files[key]!==current.files[key]);
  const changedTasks=['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea','ZGMINI-PC-Iran-Progress-R13'].filter(key=>baseline.tasks[key]!==current.tasks[key]);
  return {status:'OBSERVED',code:'HISTORICAL_SUCCESS_PROTECTION_READONLY',requestId,issueNumber:original.issueNumber,
   baselineAt:ledger.updatedAt,comparison,changedFiles,changedTasks,historicalOnly:true,
   casDigests:null,recoveryEligible:false,executionAuthorized:false};
 }catch{return unknown('HISTORICAL_PROTECTION_EVIDENCE_UNVERIFIED');}
}

// Exact incident #5667/#5666: compare durable Writer source switch evidence
// with the original maintenance pause. No caller-selected paths or raw bytes.
export function inspect5667WriterOverlapReadonly({readBytes=readFixedReadonlyBytes}={}){
 const unknown=code=>({status:'UNVERIFIED',code,recoveryEligible:false,executionAuthorized:false});
 const original='pc-update-18830000-5665-4cf1-9a31-202612040001';
 const writer='b5663000-1903-4e1f-9a60-202612040002';
 const effect='e52167986f1f724110b8808b2583ad6b6aa01cfa974f3920c7e45aad6c313812';
 const manifest='310384cd0cb99d5b511486d6201fd6356f94688f9e978da162f1288ca5e757c8';
 const target='067bb3b9e080b71e3790f2da807cc03bed5d59fc';
 const candidate='34d507594c93385efb9409b474b5fddb038b23fb';
 const maintenance='E:/ZGmini/automation/pc-maintenance',root='E:/ZGmini/data/pc-writer';
 const dir=path.join(root,'writer-b-install-once',writer);
 const specs={ledger:[path.join(maintenance,'ledger',original+'.json'),maintenance,131072],
  backlog:[path.join(maintenance,'backlog',original+'.json'),maintenance,131072],
  claim:[path.join(root,'writer-b-install-once','effect-'+effect+'.json'),root,4096],
  journal:[path.join(dir,'journal.jsonl'),root,32768],
  preimage:[path.join(dir,'preimage.json'),root,65536],
  provenance:[path.join(dir,'provenance.json'),root,65536],
  before:[path.join(dir,'config.original.bin'),root,65536],
  current:[path.join(root,'config.json'),root,65536]};
 const capture=()=>Object.fromEntries(Object.entries(specs).map(([k,[file,verifiedRoot,maxBytes]])=>
  [k,readBytes(file,{verifiedRoot,minBytes:1,maxBytes})]));
 const parse=(rows,k)=>JSON.parse(rows[k].bytes.toString('utf8'));
 const time=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)?Date.parse(x):NaN;
 try{
  const first=capture();
  if(!Object.values(first).every(x=>x?.ok===true&&Buffer.isBuffer(x.bytes)))return unknown('OVERLAP_EVIDENCE_MISSING');
  const l=parse(first,'ledger'),b=parse(first,'backlog'),c=parse(first,'claim'),p=parse(first,'preimage'),v=parse(first,'provenance');
  if(l.requestId!==original||l.issueNumber!==5667||l.status!=='RECOVERY_REQUIRED'||l.phase!=='RECOVERY_REQUIRED'||
   l.firstFail!=='DRAINED'||l.code!=='PROTECTED_STATE_DRIFT'||b.schema!=='ZGMINI_PC_BACKLOG_V1'||b.requestId!==original||
   !Array.isArray(b.windows)||b.windows.length!==1||b.windows[0].resumedAt!==null||
   c.schema!=='ZGMINI_WRITER_SCOPED_EFFECT_CLAIM_V1'||c.requestId!==writer||c.effectSha256!==effect||
   p.requestId!==writer||p.manifestSha256!==manifest||
   v.schema!=='ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1'||v.localOnly!==true||v.mode!=='LOCAL_OVERLAY'||
   v.requestId!==writer||v.manifestSha!==manifest||v.baseHead!==p.head||
   v.candidateSourceSha!==candidate||v.preparedLocalSha!==target||
   v.localRef!=='refs/heads/writer-b/'+writer||v.changedPaths?.length!==5||
   !/^[a-f0-9]{40}$/.test(p.head??'')||p.head===target||
   createHash('sha256').update(first.before.bytes).digest('hex')!==p.originalConfigSha256)
   return unknown('OVERLAP_LINEAGE_UNVERIFIED');
  const raw=first.journal.bytes.toString('utf8');
  if(!raw.endsWith('\n'))return unknown('OVERLAP_JOURNAL_UNVERIFIED');
  const records=raw.trimEnd().split('\n').map(x=>JSON.parse(x));
  const phases=records.map(x=>x.phase??x.status),times=records.map(x=>time(x.at));
  const unique=phase=>phases.indexOf(phase)===phases.lastIndexOf(phase)&&phases.includes(phase);
  const order=['BACKED_UP','STAGED','TASK_PAUSED','SOURCE_SWITCHED','CONFIG_SWITCHED','CORE_RESUMED','FINALIZED'];
  if(records.length>64||records.length<7||phases[0]!=='CLAIMED'||phases.at(-1)!=='FINALIZED'||
   !times.every((x,i)=>Number.isFinite(x)&&(!i||x>=times[i-1]))||
   !order.every((x,i)=>unique(x)&&(!i||phases.indexOf(x)>phases.indexOf(order[i-1])))||
   phases.some(x=>/ROLLBACK|ROLLED_BACK|RECOVERY_REQUIRED/.test(x)))
   return unknown('OVERLAP_JOURNAL_UNVERIFIED');
  const paused=time(b.windows[0].pausedAt),failed=time(l.updatedAt),switched=times[phases.indexOf('CONFIG_SWITCHED')];
  if(!Number.isFinite(paused)||!Number.isFinite(failed)||paused>failed)return unknown('OVERLAP_TIME_UNVERIFIED');
  const before=first.before.bytes.toString('utf8'),current=first.current.bytes.toString('utf8');
  const matches=[...before.matchAll(/"source"\s*:\s*"([a-f0-9]{40})"/gi)];
  const base=JSON.parse(before),now=JSON.parse(current);
  if(matches.length!==1||matches[0][1]!==p.head||base.source!==p.head)
   return unknown('OVERLAP_CONFIG_PREIMAGE_UNVERIFIED');
  const m=matches[0],expected=Buffer.from(before.slice(0,m.index)+m[0].replace(p.head,target)+before.slice(m.index+m[0].length),'utf8');
  const sourceOnly=expected.equals(first.current.bytes)&&now.source===target&&
   JSON.stringify({...base,source:target})===JSON.stringify(now);
  const second=capture();
  if(!Object.keys(specs).every(k=>second[k]?.ok===true&&Buffer.isBuffer(second[k].bytes)&&first[k].bytes.equals(second[k].bytes)))
   return unknown('OVERLAP_EVIDENCE_CHANGED');
  return {status:'OBSERVED',code:'WRITER_CONFIG_SWITCH_OVERLAP_READONLY',writerIssue:5666,maintenanceIssue:5667,
   configSwitchedAt:records[phases.indexOf('CONFIG_SWITCHED')].at,pausedAt:b.windows[0].pausedAt,
   failureLedgerAt:l.updatedAt,switchInsidePauseBeforeFailure:switched>=paused&&switched<=failed,
   currentMatchesAuthorizedSourceOnlyChange:sourceOnly,writerFinalized:true,
   originalMaintenanceBaselineReconstructed:false,recoveryEligible:false,executionAuthorized:false};
 }catch{return unknown('OVERLAP_EVIDENCE_UNVERIFIED');}
}

// Opt-in current recovery evidence, using the same seven fixed-root reads.
// Original Owner package is independently authenticated. This projection
// never grants recovery eligibility and never publishes raw file contents.

// Current-state proof only. Existing inventory authentication is required;
// no operational effects or raw per-file hashes cross this result boundary.
export function project5667PreSwitchReadiness({observe=observe5667PreSwitchWindows,plan=plan5667PreSwitchIntakeRecovery}={}){
 try{
  const p=plan(observe());
  const keys=['ledger','owner','marker','backlog','host','snapshot','historicalProtection','writerProof','currentProtection','originalApproval'];
  if(p?.schema!=='ZGMINI_PC_PRE_SWITCH_INTAKE_PLAN_V1'||p.requestId!==REQUEST5667||
   p.issueNumber!==5667||p.executionAuthorized!==false||p.originalBaselineMissing!==true||
   p.originalBaselineReconstructed!==false||!keys.every(k=>/^[a-f0-9]{64}$/.test(p.cas?.[k]??''))||
   Object.keys(p.cas).length!==keys.length)
   return {status:'UNVERIFIED',code:'PRE_SWITCH_PLAN_PROJECTION_INVALID',executionAuthorized:false};
  return {status:'OBSERVED',code:'PRE_SWITCH_CURRENT_STATE_PROOF_VERIFIED',
   issueNumber:5667,writerIssues:[5635,5651,5654,5666],
   currentControllerAndBackupVerified:true,writerChainVerified:true,
   originalBaselineMissing:true,originalBaselineReconstructed:false,
   proofCommitment:createHash('sha256').update(JSON.stringify(keys.map(k=>[k,p.cas[k]]))).digest('hex'),
   executionAuthorized:false};
 }catch(e){
  const code=typeof e?.code==='string'&&/^PRE_SWITCH_[A-Z0-9_]{1,80}$/.test(e.code)?e.code:'PRE_SWITCH_EVIDENCE_UNVERIFIED';
  return {status:'UNVERIFIED',code,executionAuthorized:false};
 }
}

export function inspectGenericRecoveryCasReadonly(requestId,{
 readBytes=readFixedReadonlyBytes,loadPackage=loadApprovedPackage,
 ownerAliveProbe=recoveryCasOwnerAlive
}={}){
 const unknown=code=>({status:'UNVERIFIED',code,casDigests:null,
  recoveryEligible:false,executionAuthorized:false});
 if(!validRecoveryCasId(requestId))return unknown('GENERIC_RECOVERY_ID_INVALID');
 const root='E:/ZGmini/automation/pc-maintenance';
 const file=path.join(root,'approved',requestId+'.json');
 const readApproval=()=>readBytes(file,{verifiedRoot:root,minBytes:1,maxBytes:131072});
 try{
  const before=readApproval();
  if(before.ok!==true||!Buffer.isBuffer(before.bytes))
   return unknown('GENERIC_RECOVERY_ORIGINAL_PACKAGE_UNVERIFIED');
  const original=loadPackage(requestId,file,{recovery:true});
  const manifest=original?.manifest,issue=original?.issue;
  const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
  if(original?.actor!=='ansqhd5774-Choi'||!Number.isSafeInteger(original.issueNumber)||
    original.issueNumber<1||issue?.requestId!==requestId||
    issue.operation!=='controller-update'||issue.controlRepository!==REPO||
    !sha(manifest?.targetSha)||!sha(manifest?.installedSha)||
    issue.targetControllerSha!==manifest.targetSha)
   return unknown('GENERIC_RECOVERY_ORIGINAL_PACKAGE_UNVERIFIED');
  // Only the separately authenticated original request can enter this
  // diagnostic branch; the existing postcheck CAS authorization is unchanged.
  const rawLedger=readBytes(path.join(root,'ledger',requestId+'.json'),{verifiedRoot:root,minBytes:1,maxBytes:131072});
  if(rawLedger?.ok===true&&Buffer.isBuffer(rawLedger.bytes)){
   const firstLedger=JSON.parse(rawLedger.bytes.toString('utf8'));
   if(firstLedger?.status==='PASS'&&firstLedger?.phase==='PASS'){
    const evidence=inspectSuccessfulProtectionHistoryReadonly({requestId,original,readBytes});
    const after=readApproval();
    if(after?.ok!==true||!Buffer.isBuffer(after.bytes)||!before.bytes.equals(after.bytes))
     return unknown('GENERIC_RECOVERY_CAS_DRIFT');
    return evidence;
   }
   if(firstLedger?.code==='PROTECTED_STATE_DRIFT'&&firstLedger?.firstFail==='DRAINED'){
    const evidence=inspectPreSwitchProtectionReadonly({requestId,original,readBytes,ownerAliveProbe});
    const after=readApproval();
    if(after?.ok!==true||!Buffer.isBuffer(after.bytes)||!before.bytes.equals(after.bytes))
     return unknown('GENERIC_RECOVERY_CAS_DRIFT');
    return original.issueNumber===5667&&requestId==='pc-update-18830000-5665-4cf1-9a31-202612040001'&&evidence.status==='OBSERVED'?{...evidence,writerOverlap:inspect5667WriterOverlapReadonly({readBytes})}:evidence;
   }
  }
  let ledgerUpdatedAt=null,postIssueNumber=null;
  const assess=(ledger,owner,marker)=>{
   const fixed=assessFixedOriginalLeaseLineage(ledger,owner,marker,{
    requestId,issueNumber:original.issueNumber,postIssueNumber:ledger?.postIssueNumber,
    targetSha:manifest.targetSha});
   const strict=fixed.correlated===true&&
    ledger.phase==='RECOVERY_REQUIRED'&&ledger.code==='POSTCHECK_OUTCOME_UNKNOWN'&&
    ledger.installedShaBefore===manifest.installedSha&&
    Number.isSafeInteger(ledger.postIssueNumber)&&ledger.postIssueNumber>0&&
    ledger.postIssueNumber!==original.issueNumber&&
    (owner.requestId===undefined||owner.requestId===requestId)&&
    (marker.requestId===undefined||marker.requestId===requestId);
   if(strict){ledgerUpdatedAt=ledger.updatedAt;postIssueNumber=ledger.postIssueNumber;}
   return {...fixed,correlated:strict};
  };
  const observe=()=>inspectFixedRecoveryCasReadonly(requestId,assess,manifest.installedSha,false,
   {readBytes,ownerAliveProbe});
  const first=observe();
  if(first.status!=='LINEAGE_CORRELATED'||first.ownerAlive!==false)
   return unknown('GENERIC_RECOVERY_LINEAGE_OR_OWNER_UNVERIFIED');
  const second=observe(),after=readApproval();
  if(second.status!=='LINEAGE_CORRELATED'||second.ownerAlive!==false||
    after.ok!==true||!Buffer.isBuffer(after.bytes)||!before.bytes.equals(after.bytes)||
    JSON.stringify(first.casDigests)!==JSON.stringify(second.casDigests))
   return unknown('GENERIC_RECOVERY_CAS_DRIFT');
  return {status:'OBSERVED',code:'GENERIC_RECOVERY_CAS_OBSERVED_READONLY',
   requestId,issueNumber:original.issueNumber,targetControllerSha:manifest.targetSha,
   postIssueNumber,ledgerUpdatedAt,casDigests:second.casDigests,
   recoveryEligible:false,executionAuthorized:false};
 }catch{return unknown('GENERIC_RECOVERY_EVIDENCE_UNVERIFIED');}
}

function inspect2960RecoveryCasReadonly(){
 return inspectFixedRecoveryCasReadonly(TARGET2960,assess2960OriginalLeaseLineage);
}
function inspect3409RecoveryCasReadonly(){
 return inspectFixedRecoveryCasReadonly(TARGET3409,assess3409OriginalLeaseLineage,
  '3c20e036ffa56a9a9670916d68c30451d6a699bc',true);
}
function inspect3516RecoveryCasReadonly(){
 return inspectFixedRecoveryCasReadonly(TARGET3516,assess3516OriginalLeaseLineage,
  BEFORE3516);
}

/** Exact #2960 receipt only: skip 32-KiB general inventory payload. */
export function compact2960ProcessResult(base,status){
 return {...base,observedAtUtc:new Date().toISOString(),
  status:status?.status==='READ_ONLY_OBSERVED'?'PASS':'PARTIAL',
  code:status?.code??'W05_2960_EVIDENCE_INCOMPLETE',
  w052960MaintenanceStatus:status??project2960MaintenanceStatus(null)};
}
function inspect2960MaintenanceStatusReadonly(){
 try{
  const existing=project2960MaintenanceStatus(
   collectAutomationStatus(['--request-id',TARGET2960]));
  const protection=existing.status==='READ_ONLY_OBSERVED'?
   inspect2960ProtectedBaselineReadonly():
   {unchanged:null,differenceClass:'UNVERIFIED'};
  return {...existing,protectedStateUnchanged:protection.unchanged,
   protectedDifferenceClass:protection.differenceClass,
   recoveryCas:existing.status==='READ_ONLY_OBSERVED'?
    inspect2960RecoveryCasReadonly():null};
 }catch{return project2960MaintenanceStatus(null);}
}

/** Fixed #3409 receipt only: no dynamic path, request or recovery mutation. */
export function compact3409ProcessResult(base,status){
 return {...base,observedAtUtc:new Date().toISOString(),
  status:status?.status==='READ_ONLY_OBSERVED'?'PASS':'PARTIAL',
  code:status?.code??'W04_3409_EVIDENCE_INCOMPLETE',
  w043409MaintenanceStatus:status??project3409MaintenanceStatus(null)};
}
export function compact3516ProcessResult(base,status){
 return {...base,observedAtUtc:new Date().toISOString(),
  status:status?.status==='READ_ONLY_OBSERVED'?'PASS':'PARTIAL',
  code:status?.code??'W04_3516_EVIDENCE_INCOMPLETE',
  w043516MaintenanceStatus:status??project3516MaintenanceStatus(null)};
}
function inspect3409ProtectedBaselineReadonly(){
 const unknown={unchanged:null,differenceClass:'UNVERIFIED'};
 const control='E:/ZGmini/automation/pc-control';
 const file=path.join(control,'backups','controller-update-'+TARGET3409,'PROTECTED_BEFORE.json');
 try{
  const saved=readFixedReadonlyBytes(file,{verifiedRoot:control,minBytes:1,maxBytes:65536});
  if(saved.ok!==true)return unknown;
  const baseline=JSON.parse(saved.bytes.toString('utf8'));
  const current=protectedSnapshot();
  return {unchanged:compare2960ProtectedBaseline(baseline,current),
   differenceClass:classify2960ProtectionDifference(baseline,current)};
 }catch{return unknown;}
}
function inspect3409MaintenanceStatusReadonly(){
 try{
  const result=project3409MaintenanceStatus(
   collectAutomationStatus(['--request-id',TARGET3409]));
  // A completed original recovery may have archived its install lease;
  // never require that old lease to remain available for archive readback.
  const recoveryArchive=inspect3409ArchivedReceiptReadonly();
  const operatorFileSafety=inspect3409OperatorFileSafetyReadonly();
  if(result.status!=='READ_ONLY_OBSERVED')
   return {...result,recoveryArchive,operatorFileSafety};
  const protectedCheck=inspect3409ProtectedBaselineReadonly();
  return {...result,protectedStateUnchanged:protectedCheck.unchanged,
   protectedDifferenceClass:protectedCheck.differenceClass,
   recoveryCas:recoveryArchive.status==='ARCHIVE_VERIFIED'?null:
    inspect3409RecoveryCasReadonly(),
   recoveryArchive,operatorFileSafety,
   sourcePreflight:inspectW043409SourcePreflightReadonly()};
 }catch{return project3409MaintenanceStatus(null);}
}

// Installed-target and lease CAS only. No mutation or generic request path.

function inspectRecoverySnapshotIntegrityReadonly({requestId,expectedBeforeSha,codePrefix},readBytes=readFixedReadonlyBytes){
 const unknown={status:'STATE_UNKNOWN',code:codePrefix+'_SNAPSHOT_UNVERIFIED',
  snapshotHostMatchesLedger:null,snapshotFilesVerified:null,snapshotFileCount:null,
  previousHostMatchesSnapshot:null};
 const control='E:/ZGmini/automation/pc-control';
 const backup=path.join(control,'backups','controller-update-'+requestId);
 try{
  const snap=readBytes(path.join(backup,'snapshot/host.json'),
   {verifiedRoot:control,minBytes:1,maxBytes:65536});
  const previous=readBytes(path.join(backup,'previous-host.json'),
   {verifiedRoot:control,minBytes:1,maxBytes:65536});
  const ledger=readBytes(
   'E:/ZGmini/automation/pc-maintenance/ledger/'+requestId+'.json',
   {verifiedRoot:'E:/ZGmini/automation/pc-maintenance',minBytes:1,maxBytes:131072});
  if(!snap.ok||!previous.ok||!ledger.ok)return unknown;
  const host=JSON.parse(snap.bytes.toString('utf8'));
  const journal=JSON.parse(ledger.bytes.toString('utf8'));
  const files=host?.controllerFiles;
  if(host?.controllerSourceSha!==expectedBeforeSha||
    journal?.installedShaBefore!==expectedBeforeSha||
    !files||typeof files!=='object'||Array.isArray(files)||
    Object.keys(files).length<5||Object.keys(files).length>160)
   return {...unknown,code:codePrefix+'_SNAPSHOT_IDENTITY_DRIFT'};
  let verified=0;
  for(const [rel,sha] of Object.entries(files)){
   if(!/^(?:controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(rel)||
      !/^[a-f0-9]{64}$/.test(sha))
    return {...unknown,code:codePrefix+'_SNAPSHOT_MANIFEST_INVALID'};
   const file=readBytes(path.join(backup,'snapshot',rel),
    {verifiedRoot:control,minBytes:1,maxBytes:2097152});
   if(!file.ok||createHash('sha256').update(file.bytes).digest('hex')!==sha)
    return {...unknown,code:codePrefix+'_SNAPSHOT_FILE_HASH_MISMATCH'};
   verified++;
  }
  return {status:'READ_ONLY_OBSERVED',code:codePrefix+'_SNAPSHOT_BYTES_VERIFIED',
   snapshotHostMatchesLedger:true,snapshotFilesVerified:verified===Object.keys(files).length,
   snapshotFileCount:verified,
   previousHostMatchesSnapshot:previous.bytes.equals(snap.bytes),
   snapshotSourceSha:host.controllerSourceSha};
 }catch{return unknown;}
}
function inspect4938SnapshotIntegrityReadonly(){
 return inspectRecoverySnapshotIntegrityReadonly({requestId:TARGET4938,expectedBeforeSha:BEFORE4938,codePrefix:'W04_4938'});
}
export function inspect5259SnapshotIntegrityReadonly(readBytes=readFixedReadonlyBytes){
 return inspectRecoverySnapshotIntegrityReadonly({requestId:TARGET5259,expectedBeforeSha:BEFORE5259,codePrefix:'WP06_5259'},readBytes);
}
export function assess5259OriginalLeaseLineage(ledger,owner,marker){
 return assessFixedOriginalLeaseLineage(ledger,owner,marker,{
  requestId:TARGET5259,issueNumber:5259,postIssueNumber:5262,targetSha:CONTROLLER5259});
}
export function project5259MaintenanceStatus(raw){
 const out=projectFixedMaintenanceStatus(raw,{requestId:TARGET5259,
  schema:'ZGMINI_WP06_5259_MAINTENANCE_READONLY_V1',codePrefix:'WP06_5259'});
 if(out.status==='READ_ONLY_OBSERVED'&&
  (out.actualControllerSha!==CONTROLLER5259||out.historicalRequest?.postIssueNumber!==5262||
   out.recoveryEvidence?.postIssueNumber!==5262))
  return {...out,status:'STATE_UNKNOWN',code:'WP06_5259_IDENTITY_UNVERIFIED'};
 return out;
}
function inspect5259MaintenanceStatusReadonly(){
 try{
  const automation=collectAutomationStatus(['--request-id',TARGET5259]);
  const observed=project5259MaintenanceStatus(automation);
  const recoveryCas=inspectFixedRecoveryCasReadonly(TARGET5259,assess5259OriginalLeaseLineage,BEFORE5259);
  const backup=inspect5259SnapshotIntegrityReadonly();
  if(observed.status!=='READ_ONLY_OBSERVED')return {...observed,recoveryCas,backup};
  const control='E:/ZGmini/automation/pc-control';
  let unchanged=null,differenceClass='UNVERIFIED';
  try{
   const saved=readFixedReadonlyBytes(path.join(control,'backups','controller-update-'+TARGET5259,'PROTECTED_BEFORE.json'),{verifiedRoot:control,minBytes:1,maxBytes:65536});
   if(saved.ok===true){
    const baseline=JSON.parse(saved.bytes.toString('utf8')),current=protectedSnapshot();
    unchanged=compare2960ProtectedBaseline(baseline,current);
    differenceClass=classify2960ProtectionDifference(baseline,current);
   }
  }catch{}
  const supervisor=automation.supervisor??null;
  return {...observed,recoveryCas,backup,protectedStateUnchanged:unchanged,protectedDifferenceClass:differenceClass,
   runtime:{state:automation.runtimeState??'UNVERIFIED',
    maintenanceFilesVerified:automation.maintenanceFilesVerified===true,
    controllerFilesVerified:automation.runtimeSignals?.controllerFilesVerified===true,
    workflowState:automation.workflowState??'UNVERIFIED',
    supervisor:supervisor?{mode:supervisor.mode??null,identityVerified:supervisor.identityVerified===true,
     ownerProcessAlive:supervisor.ownerProcessAlive===true,heartbeatFresh:supervisor.heartbeatFresh===true,
     childrenVerified:supervisor.childrenVerified===true,childCount:supervisor.childCount??null}:null,
    runners:Array.isArray(automation.runners)?automation.runners.map(x=>({name:x.name,registration:x.registration,status:x.status,busy:x.busy})):null},
   backlogReconciled:observed.recoveryEvidence?.backlog?.file==='PRESENT'&&
    Number.isSafeInteger(observed.recoveryEvidence.backlog.windows)&&observed.recoveryEvidence.backlog.windows>0&&
    observed.recoveryEvidence.backlog.openWindows===0};
 }catch{return project5259MaintenanceStatus(null);}
}
function inspect4938MaintenanceStatusReadonly(){
 try{
  const automation=collectAutomationStatus(['--request-id',TARGET4938]);
  const observed=project4938MaintenanceStatus(automation);
  const recoveryCas=inspectFixedRecoveryCasReadonly(TARGET4938,
   assess4938OriginalLeaseLineage,BEFORE4938);
  const backup=inspect4938SnapshotIntegrityReadonly();
  if(observed.status!=='READ_ONLY_OBSERVED')
   return {...observed,recoveryCas,backup};
  const control='E:/ZGmini/automation/pc-control';
  const protectedFile=path.join(control,'backups',
   'controller-update-'+TARGET4938,'PROTECTED_BEFORE.json');
  let unchanged=null,differenceClass='UNVERIFIED';
  try{
   const saved=readFixedReadonlyBytes(protectedFile,
    {verifiedRoot:control,minBytes:1,maxBytes:65536});
   if(saved.ok===true){
    const baseline=JSON.parse(saved.bytes.toString('utf8'));
    const current=protectedSnapshot();
    unchanged=compare2960ProtectedBaseline(baseline,current);
    differenceClass=classify2960ProtectionDifference(baseline,current);
   }
  }catch{/* Missing or changed protection evidence remains unknown. */}
  const supervisor=automation.supervisor??null;
  return {...observed,
   protectedStateUnchanged:unchanged,
   protectedDifferenceClass:differenceClass,
   recoveryCas,backup,
   runtime:{
    state:automation.runtimeState??'UNVERIFIED',
    localControllerState:automation.localControllerState??'UNVERIFIED',
    maintenanceFilesVerified:automation.maintenanceFilesVerified===true,
    controllerFilesVerified:automation.runtimeSignals?.controllerFilesVerified===true,
    workflowState:automation.workflowState??'UNVERIFIED',
    supervisor:supervisor?{
     mode:supervisor.mode??null,
     identityVerified:supervisor.identityVerified===true,
     ownerProcessAlive:supervisor.ownerProcessAlive===true,
     heartbeatFresh:supervisor.heartbeatFresh===true,
     childrenVerified:supervisor.childrenVerified===true,
     childCount:supervisor.childCount??null
    }:null,
    runners:Array.isArray(automation.runners)?automation.runners.map(x=>({
     name:x.name,registration:x.registration,status:x.status,busy:x.busy,
     routeLabelState:x.routeLabelState,
     assignmentCandidateAtObservation:x.assignmentCandidateAtObservation
    })):null
   },
   backlogReconciled:observed.recoveryEvidence?.backlog?.file==='PRESENT'&&
    Number.isSafeInteger(observed.recoveryEvidence.backlog.windows)&&
    observed.recoveryEvidence.backlog.windows>0&&
    observed.recoveryEvidence.backlog.openWindows===0
  };
 }catch{return {...project4938MaintenanceStatus(null),
  recoveryCas:{status:'UNVERIFIED',code:'W04_4938_READBACK_FAILED',
   leaseLineageCorrelated:null,ownerAlive:null,casDigests:null,recoveryEligible:false},
  backup:inspect4938SnapshotIntegrityReadonly()};}
}
export function compact4938ProcessResult(base,status){
 return {...base,observedAtUtc:new Date().toISOString(),
  status:status?.status==='READ_ONLY_OBSERVED'?'PASS':'PARTIAL',
  code:status?.code??'W04_4938_EVIDENCE_INCOMPLETE',
  w04938MaintenanceStatus:status??project4938MaintenanceStatus(null)};
}

/**
 * Reads only the local Controller result pointer for the original #4834 run.
 * The file is fixed in code; no request field can choose a path or run.
 * Full report contents, filesystem paths, environment and worker output never
 * leave the operating PC. This is evidence retrieval only, not a retry.
 */
export function inspect4834FirstFailReadonly({
 filesystem=fs,controllerRoot='E:/ZGmini/automation/pc-control'
}={}){
 const unknown=(code,checks=null)=>({
  schema:'ZGMINI_P4834_FIRST_FAIL_READONLY_V1',
  requestId:CORE_STATUS_4834_REQUEST,issueNumber:4834,
  status:'STATE_UNKNOWN',code,runId:CORE_STATUS_4834_RUN,
  jobId:CORE_STATUS_4834_JOB,firstFail:null,controllerCode:null,
  lastPass:null,failureOperation:null,phase:null,mutationStarted:null,
  ...(checks?{shapeChecks:checks}:{}),
  operationalWrites:0,providerCalls:0,d1Writes:0
 });
 const allowedFirstFails=['EVENT_OR_REQUEST_VALIDATION','ENGINE_IMPORT',
  'HOST_MANIFEST_READ','REQUEST_RECEIVED','PROTECTED_STATE_SNAPSHOT',
  'CORE_STATE_READ','SUPERVISOR_OWNERSHIP','WORKER_EXECUTION',
  'ALLOWLISTED_WORKER_STARTED','OWN_WORKER_TIMEOUT','OWN_WORKER_TERMINATION',
  'ALLOWLISTED_OPERATION','WORKER_RESULT_PARSE','RESULT_FILE',
  'PROTECTED_STATE_POSTCHECK'];
 try{
  const root=path.resolve(controllerRoot);
  const file=path.join(root,'reports',
   `${CORE_STATUS_4834_RUN}-${CORE_STATUS_4834_ATTEMPT}-${CORE_STATUS_4834_SEAT}.json`);
  const read=readFixedReadonlyBytes(file,{fileSystem:filesystem,
   verifiedRoot:root,minBytes:2,maxBytes:16384});
  if(read.ok!==true)return unknown('P4834_LOCAL_REPORT_'+read.reason);
  const pointer=JSON.parse(read.bytes.toString('utf8'));
  const report=pointer?.report;
  const checks={
   pointerIssueMatch:pointer?.issueNumber===4834,
   reportWrapperPresent:!!report&&typeof report==='object'&&!Array.isArray(report),
   reportSchemaMatch:report?.schema==='ZGMINI_PC_RESULT_V1',
   reportJobMatch:report?.jobId===CORE_STATUS_4834_JOB,
   reportStatusBlocked:report?.status==='BLOCKED',
   reportFirstFailAllowed:allowedFirstFails.includes(report?.firstFail),
   reportCodeSafe:typeof report?.code==='string'&&/^[A-Z0-9_]{1,100}$/.test(report.code),
   requestIdCompatible:report?.requestId===null||report?.requestId===undefined||
    report?.requestId===CORE_STATUS_4834_REQUEST,
   operationCompatible:report?.operation===null||report?.operation===undefined||
    report?.operation==='core-status'
  };
  if(Object.values(checks).some(v=>!v))
   return unknown('P4834_LOCAL_REPORT_IDENTITY_OR_SHAPE_UNVERIFIED',checks);
  return {
   schema:'ZGMINI_P4834_FIRST_FAIL_READONLY_V1',
   requestId:CORE_STATUS_4834_REQUEST,issueNumber:4834,
   status:'READ_ONLY_OBSERVED',code:'P4834_INTERNAL_FAILURE_READ',
   runId:CORE_STATUS_4834_RUN,jobId:CORE_STATUS_4834_JOB,
   reportStatus:report.status,controllerCode:report.code,
   firstFail:report.firstFail,
   lastPass:['REQUEST_RECEIVED','EVENT_RECEIVED','PROTECTED_STATE_SNAPSHOT',
     'CORE_STATE_READ','ALLOWLISTED_WORKER_STARTED',
     'ALLOWLISTED_OPERATION_COMPLETED'].includes(report.lastPass)?report.lastPass:null,
   failureOperation:typeof report.failureOperation==='string'&&
     /^[A-Z_]{1,64}$/.test(report.failureOperation)?report.failureOperation:null,
   phase:['PREVALIDATION','EXECUTION','POSTCHECK'].includes(report.phase)?report.phase:null,
   mutationStarted:typeof report.mutationStarted==='boolean'?report.mutationStarted:null,
   operationalWrites:Number.isSafeInteger(report.operationalWrites)?report.operationalWrites:null,
   providerCalls:Number.isSafeInteger(report.providerCalls)?report.providerCalls:null,
   d1Writes:Number.isSafeInteger(report.d1Writes)?report.d1Writes:null,
   requestIdRecorded:report.requestId===CORE_STATUS_4834_REQUEST,
   operationRecorded:report.operation==='core-status',
   readOnly:true,executionRepeated:false
  };
 }catch{return unknown('P4834_LOCAL_REPORT_READ_UNVERIFIED');}
}

function inspect3516MaintenanceStatusReadonly(){
 try{
  const observed=project3516MaintenanceStatus(
   collectAutomationStatus(['--request-id',TARGET3516]));
  // Archive verification survives when the historical maintenance ledger is
  // no longer classified as active after a valid independent C reconciliation.
  const recoveryArchive=inspect3516ArchivedReceiptReadonly();
  if(observed.status!=='READ_ONLY_OBSERVED')return {...observed,recoveryArchive};
  const control='E:/ZGmini/automation/pc-control';
  const protectedFile=path.join(control,'backups',
   'controller-update-'+TARGET3516,'PROTECTED_BEFORE.json');
  let unchanged=null,differenceClass='UNVERIFIED';
  try{
   const saved=readFixedReadonlyBytes(protectedFile,
    {verifiedRoot:control,minBytes:1,maxBytes:65536});
   if(saved.ok===true){
    const baseline=JSON.parse(saved.bytes.toString('utf8'));
    const current=protectedSnapshot();
    unchanged=compare2960ProtectedBaseline(baseline,current);
    differenceClass=classify2960ProtectionDifference(baseline,current);
   }
  }catch{/* Absence remains unverified, not a permitted install. */}
  return {...observed,protectedStateUnchanged:unchanged,
   protectedDifferenceClass:differenceClass,
   recoveryCas:recoveryArchive.status==='ARCHIVE_VERIFIED'?null:
    inspect3516RecoveryCasReadonly(),recoveryArchive};
 }catch{return {...project3516MaintenanceStatus(null),
  recoveryArchive:inspect3516ArchivedReceiptReadonly()};}
}

const D05_STAGE_STATUSES=new Set(['LOCAL_STORED','UNCHANGED','PREVIOUS_RELEASE_PRESERVED',
 'READY','VERIFIED','BACKLOG','PENDING','FAILED','PARTIAL','UNPROVEN',
 'APPENDED_VERIFIED_LOCAL_ONLY','NOOP_SAME_EVENT']);
const D05_WRITER_MODES=new Set(['PUBLISH','DRY_RUN']);
const D05_WRITER_CODES=new Set(['VERIFIED','VERIFIED_WITH_GAPS','FAILED','DRY_RUN_PASS','DRY_RUN_PARTIAL']);
const safeD05Value=v=>typeof v==='string'&&D05_STAGE_STATUSES.has(v)?v:null;
const safeD05Iso=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(v)&&
 Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
const D05_TIMING_SCOPE='ATTEMPT_OUTPUT_CALLBACKS_ONLY_NOT_FULL_CORE_OR_WRITER';
const d05TimingInt=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const d05TimingStage=v=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,64}$/.test(v);
const D05_VISIBLE_TIMING_STAGES=new Set([
 'market','market-publication','composite-archive-local',
 'composite-observed-publication','us-breadth-calculation',
 'us-breadth-publication','korea-calculation','korea-publication',
 'rate-sentiment-calculation','rate-sentiment-publication',
 'api-connection-health-snapshot','market-calendar-er1-future',
 'market-calendar-r44-delta','market-calendar-taxonomy',
 'asset-r10-sidecars-publication','inflation-19-publication',
 'inflation-7-publication','cnn-observed-archive',
 'employment-r6-one-year-publication','arrows','feed-publication',
 'projection-publication','projection-build','w05-stored-sidecar',
 'other-stages',
]);
const d05VisibleTimingStage=v=>D05_VISIBLE_TIMING_STAGES.has(v)?v:'other-stages';
// Existing one-file D05 scope: emit bounded stage timings only, never raw
// feed keys, source inputs, file paths, credential values or report bodies.
export function projectD05WriterTiming(raw){
 if(raw===undefined||raw===null)return {status:'NOT_RECORDED'};
 const invalid=()=>({status:'UNVERIFIED'});
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.scope!==D05_TIMING_SCOPE||
  !d05TimingInt(raw.samples,20000)||!d05TimingInt(raw.totalMeasuredMs,1_728_000_000_000)||
  !Array.isArray(raw.slowest)||raw.slowest.length>12||
  !raw.byStage||typeof raw.byStage!=='object'||Array.isArray(raw.byStage))
  return invalid();
 const stages=Object.entries(raw.byStage);
 if(stages.length>33||stages.some(([name,v])=>!d05TimingStage(name)||
  !v||typeof v!=='object'||Array.isArray(v)||!d05TimingInt(v.samples,20000)||
  !d05TimingInt(v.totalMs,1_728_000_000_000)||!d05TimingInt(v.failed,20000)||
  v.failed>v.samples))return invalid();
 const slowest=raw.slowest.map(v=>v&&d05TimingStage(v.stage)&&
  d05TimingInt(v.elapsedMs,86_400_000)&&typeof v.success==='boolean'?
  {stage:d05VisibleTimingStage(v.stage),elapsedMs:v.elapsedMs,success:v.success}:null);
 if(slowest.includes(null)||slowest.length>raw.samples||
  stages.reduce((n,[,v])=>n+v.samples,0)!==raw.samples||
  stages.reduce((n,[,v])=>n+v.totalMs,0)!==raw.totalMeasuredMs)
  return invalid();
 return {status:'OBSERVED_LOCAL_CHECKPOINT',scope:D05_TIMING_SCOPE,
  samples:raw.samples,totalMeasuredMs:raw.totalMeasuredMs,
  byStage:stages.map(([stage,v])=>({stage:d05VisibleTimingStage(stage),samples:v.samples,
   totalMs:v.totalMs,failed:v.failed})).sort((a,b)=>b.totalMs-a.totalMs),
  slowest};
}
/** Fixed 1-file read only. Never include raw Writer report, inputs, paths or secrets. */
export function projectD05WriterCheckpoint(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {
  status:'STATE_UNKNOWN',code:'D05_WRITER_CHECKPOINT_INVALID',recoveryEligible:false};
 const at=safeD05Iso(raw.at),writerStatus=D05_WRITER_CODES.has(raw.status)?raw.status:null;
 const mode=D05_WRITER_MODES.has(raw.mode)?raw.mode:null;
 const market=safeD05Value(raw.market?.status);
 const archive=safeD05Value(raw.compositeObserved?.status);
 const lineage=safeD05Value(raw.d05PrivateLineageStatus);
 const writerSource=typeof raw.source==='string'&&/^[a-f0-9]{40}$/.test(raw.source)?raw.source:null;
 const dataComplete=Boolean(at&&mode&&writerStatus);
 return {status:dataComplete?'READ_ONLY_OBSERVED':'STATE_UNKNOWN',
  code:dataComplete?'D05_WRITER_CHECKPOINT_OBSERVED':'D05_WRITER_CHECKPOINT_FIELDS_UNVERIFIED',
  writerAt:at,writerMode:mode,writerStatus,writerSource,
  marketStage:market,compositeArchiveStage:archive,d05PrivateLineageStage:lineage,
  writerStageTiming:projectD05WriterTiming(raw.writerStageTiming),
  // Null means no stage was reported, not that a calculation failed.
  // Market reporting may advance to VERIFIED after publication; archive is the only fixed stage gate here.
  // This does not attest the exclusive Writer witness, output append, or full D05 input lineage.
  archiveAppendConditionMet:archive==='LOCAL_STORED',
  actualLineageAppendProven:lineage==='APPENDED_VERIFIED_LOCAL_ONLY',
  localArchiveNewEventProven:archive==='LOCAL_STORED',
  fullD05InputLineageVerified:false,publicD1Verified:false,
  recoveryEligible:false,providerCalls:0,d1Writes:0,operationalWrites:0};
}
export function inspectD05WriterCheckpointReadonly({
 fileSystem=fs,root='E:/ZGmini/data',
}={}){
 let trusted;
 try{trusted=fileSystem.realpathSync.native(root);}
 catch{return {status:'STATE_UNKNOWN',code:'D05_DATA_ROOT_UNAVAILABLE',
  recoveryEligible:false};}
 const file=path.join(root,'pc-writer','local-writer-last-run.json');
 const r=readFixedReadonlyBytes(file,{fileSystem,verifiedRoot:trusted,minBytes:2,maxBytes:131072});
 if(!r.ok)return {status:'STATE_UNKNOWN',code:'D05_WRITER_FILE_'+
  (['MISSING','UNREADABLE','CHANGED_DURING_READ','UNSAFE_FILE','SIZE_INVALID','SHORT_READ']
   .includes(r.reason)?r.reason:'UNVERIFIED'),recoveryEligible:false};
 try{return projectD05WriterCheckpoint(JSON.parse(r.bytes.toString('utf8')));}
 catch{return {status:'STATE_UNKNOWN',code:'D05_WRITER_JSON_INVALID',
  recoveryEligible:false};}
}

/**
 * D05 #3178: read ONLY the last local paid-theme run and its immutable private
 * final-calculation receipt. Never return scores, source records, paths or keys.
 * No provider calls, re-computation, database access or filesystem writes.
 */
export function inspectD05PrivateFinalReceiptReadonly({
 fileSystem=fs,root='E:/ZGmini/data',now=Date.now()
}={}){
 const pending=code=>({status:'PARTIAL',code,receiptMatched:false,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const SHA=/^[a-f0-9]{64}$/;
 const day=s=>typeof s==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(s)&&
  Number.isFinite(Date.parse(s+'T00:00:00Z'))&&
  new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 const iso=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&
  new Date(s).toISOString()===s&&Date.parse(s)<=now;
 let real;
 try{real=fileSystem.realpathSync.native(root);}
 catch{return pending('D05_PRIVATE_DATA_ROOT_UNAVAILABLE');}
 const run=readFixedReadonlyBytes(path.join(root,'pc-writer','marketparquet-paid','theme-last-run.json'),
  {fileSystem,verifiedRoot:real,minBytes:2,maxBytes:2097152});
 if(!run.ok)return pending('D05_PRIVATE_RUN_REPORT_'+run.reason);
 let report;
 try{report=JSON.parse(run.bytes.toString('utf8'));}
 catch{return pending('D05_PRIVATE_RUN_REPORT_INVALID');}
 const marker=report?.d05PrivateFinalOutputReadback;
 if(marker?.status!=='LOCAL_PRIVATE_FINAL_THEME_EVENTS_VERIFIED')
  return pending(marker?.status==='UNPROVEN_PRIVATE_FINAL_OUTPUT'?
   'D05_PRIVATE_OUTPUT_UNPROVEN':marker?.status==='NO_VERIFIED_PRIVATE_FINAL_OUTPUT'?
   'D05_PRIVATE_OUTPUT_NOT_VERIFIED':'D05_PRIVATE_RECEIPT_NOT_RECORDED');
 if(!SHA.test(marker.finalEventBodySha256??'')||
  !SHA.test(marker.privateBodySha256??'')||
  !iso(marker.calculatedAt)||!day(marker.confirmedObservationDate)||
  !Number.isSafeInteger(marker.scoreCount)||marker.scoreCount<1||marker.scoreCount>256||
  report.confirmedDate!==marker.confirmedObservationDate||
  report.privateStored?.status!=='PRIVATE_STORED_READBACK_VERIFIED'||
  report.privateStored?.bodySha256!==marker.privateBodySha256||
  report.privateStored?.count!==marker.scoreCount)
  return pending('D05_PRIVATE_RUN_RECEIPT_MISMATCH');
 const file=path.join(root,'pc-writer','marketparquet-paid','derived',
  'd05-private-final-theme-'+marker.finalEventBodySha256+'.json');
 const stored=readFixedReadonlyBytes(file,{fileSystem,verifiedRoot:real,
  minBytes:2,maxBytes:131072});
 if(!stored.ok)return pending('D05_PRIVATE_RECEIPT_FILE_'+stored.reason);
 if(digest(stored.bytes)!==marker.finalEventBodySha256)
  return pending('D05_PRIVATE_RECEIPT_HASH_MISMATCH');
 let parsed;
 try{parsed=JSON.parse(stored.bytes.toString('utf8'));}
 catch{return pending('D05_PRIVATE_RECEIPT_JSON_INVALID');}
 if(parsed?.schema!=='ZGMINI_D05_PRIVATE_THEME_FINAL_EVENTS_R1'||
  parsed.privateBodySha256!==marker.privateBodySha256||
  !SHA.test(parsed.sourceVersion??'')||!SHA.test(parsed.registrySha256??'')||
  parsed.calculatedAt!==marker.calculatedAt||
  parsed.confirmedObservationDate!==marker.confirmedObservationDate||
  !Array.isArray(parsed.events)||parsed.events.length!==marker.scoreCount||
  !parsed.events.every(e=>e&&typeof e.scoreId==='string'&&
   e.scoreId.startsWith('theme:')&&e.phase==='CONFIRMED'&&
   e.calculatedAt===marker.calculatedAt&&
   e.asOfDate===marker.confirmedObservationDate))
  return pending('D05_PRIVATE_RECEIPT_CONTENT_MISMATCH');
 return {status:'PASS',code:'D05_PRIVATE_FINAL_RECEIPT_READBACK_VERIFIED',
  calculatedAt:marker.calculatedAt,
  confirmedObservationDate:marker.confirmedObservationDate,
  scoreCount:marker.scoreCount,
  privateBodySha256:marker.privateBodySha256,
  finalEventBodySha256:marker.finalEventBodySha256,
  receiptMatched:true,localOnly:true,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}

export function compactD05WriterResult(base,status){
 return {...base,observedAtUtc:new Date().toISOString(),
  status:status?.status==='READ_ONLY_OBSERVED'?'PASS':'PARTIAL',
  code:status?.code??'D05_WRITER_CHECKPOINT_UNVERIFIED',
  d05WriterCheckpoint:status??{status:'STATE_UNKNOWN',
   code:'D05_WRITER_CHECKPOINT_UNVERIFIED',recoveryEligible:false}};
}

// Narrow existing operating-PC A probe for the exact prior installed-policy CAS.
// Returns only validated fixed identifiers and raw-manifest hash; never policy
// bytes, arbitrary filesystem paths, execution authority, or owner information.
export function inspectCiControllerBPolicyCasReadonly(filesystem=fs){
 const unavailable={schema:'ZGMINI_CI_CONTROLLER_B_POLICY_CAS_READONLY_V1',
  status:'STATE_UNKNOWN',code:'CI_POLICY_CAS_NOT_VERIFIED',policyCas:null,
  executionAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0};
 try{
  const fixed='E:/ZGmini/automation/pc-maintenance/MAINTENANCE_INSTALL.json';
  const stat=filesystem.lstatSync(fixed);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size<1||stat.size>131072)
   return unavailable;
  const bytes=filesystem.readFileSync(fixed);
  if(!Buffer.isBuffer(bytes)||bytes.length!==stat.size)return unavailable;
  const installed=JSON.parse(bytes.toString('utf8'));
  const policy=installedControllerBPolicy(installed);
  if(!policy)return unavailable;
  return {...unavailable,status:'PASS',code:'CI_POLICY_CAS_READONLY_OBSERVED',
   policyCas:{sourceSha:installed.sourceSha,
    installedManifestSha256:createHash('sha256').update(bytes).digest('hex'),
    workflowId:policy.workflowId,workflowBlobSha:policy.workflowBlobSha,
    fixedWorkflowPathVerified:true,enabledShapeVerified:true}};
 }catch{return unavailable;}
}

// Fixed existing install-root A readback. Never returns policy bytes, filesystem
// paths, owner identity, credentials or issuer authority. Only the independent
// maintenance handoff can install the actual receiver policy.
export function inspectCiControllerBReceiverReadOnly(filesystem=fs){
 // Preserve historical V2 verification and add a separate exact post-guard
 // install pin, without disclosing policy bytes or widening execution authority.
 const approvedSource='08c0df1c4315019d85502dca2b0e4fd980eef48a';
 const approvedWorkflowPin='d3c175329a7ac955f5b45ce2b13dad78ce272d9a';
 const receiptGuardSource='73f70de98b030d4bac0af48ac50023ec1bd7ce1f';
 const receiptGuardWorkflowPin='b568bbc5de05b2d6fff75419b88322b3e2de020c';
 const result=(policyState,manifestReadable,approvedV2PinMatches=null,approvedReceiptGuardPinMatches=null)=>({
  schema:'ZGMINI_CI_CONTROLLER_B_RECEIVER_READONLY_V1',
  policyState,manifestReadable,approvedV2PinMatches,approvedReceiptGuardPinMatches,
  executionAuthorized:false,
  installedSourceIntegrityAsserted:false,operationalWrites:0,providerCalls:0,d1Writes:0
 });
 try{
  const fixed='E:/ZGmini/automation/pc-maintenance/MAINTENANCE_INSTALL.json';
  const stat=filesystem.lstatSync(fixed);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size<1||stat.size>131072)
   return result('UNVERIFIED',false);
  const manifest=JSON.parse(filesystem.readFileSync(fixed,'utf8'));
  if(manifest?.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||
    !SHA40.test(manifest.sourceSha??'')||
    typeof manifest.files!=='object'||manifest.files===null||Array.isArray(manifest.files))
   return result('UNVERIFIED',false);
  if(!Object.hasOwn(manifest,'ciControllerBPolicy'))
   return result('ABSENT_IN_INSTALLED_MANIFEST',true);
  try{
   const policy=installedControllerBPolicy(manifest);
   if(!policy)return result('UNVERIFIED',true);
   return result('PRESENT_FORMAT_ONLY',true,
    manifest.sourceSha===approvedSource&&
    policy.workflowBlobSha===approvedWorkflowPin&&policy.workflowId===430972394,
    manifest.sourceSha===receiptGuardSource&&
    policy.workflowBlobSha===receiptGuardWorkflowPin&&policy.workflowId===430972394);
  }catch{return result('INVALID',true);}
 }catch{return result('UNVERIFIED',false);}
}

function collectMaintenanceStatusReadonly({localOnly=false}={}){
 try{return sanitizeMaintenanceStatus(collectAutomationStatus([],{localOnly}));}
 catch{return sanitizeMaintenanceStatus(null);}
}

// Use the raw automation observation for the one-time receiver projection.
// Feeding a previously sanitized report into sanitizeMaintenanceStatus again
// discards installLock and observedAt, yielding a false STATE_UNKNOWN.
export function collectMaintenanceReceiverReadonly(collectStatus=collectAutomationStatus){
 try{return projectMaintenanceReceiverReadonly(collectStatus([],{localOnly:false}));}
 catch{return projectMaintenanceReceiverReadonly(null);}
}


// Fixed #2505 installed-Controller recovery snapshot, using the existing
// independent operating-PC process-inventory route. Never reads raw data,
// exports owner/lease bytes, or grants any rollback/install authorization.
const C2505_ID='pc-update-8f413b02-4bb7-4d99-b71f-64d9c51a294a';
const C2505_TARGET='0f1effad0c58e8b7bd684aa638521180183ca902';
const C2505_PHASES=new Set(['RECEIVED','VALIDATED','STAGED','INTAKE_PAUSED',
 'DRAINED','BACKED_UP','SUPERVISOR_STOPPED','SWITCHED','RECONNECTED',
 'INTAKE_RESUMED','BACKLOG_RECONCILED','POSTCHECK_PENDING','RECOVERY_REQUIRED',
 'PASS','BLOCKED','ROLLED_BACK']);
const C2505_STATES=new Set(['PRESENT','ABSENT','UNKNOWN','UNSAFE','UNVERIFIED']);
const c2505Unknown=code=>({schema:'ZGMINI_C2505_RECOVERY_READONLY_V1',
 requestId:C2505_ID,status:'STATE_UNKNOWN',code,actualControllerSha:null,
 originalRequestRetried:false,recoveryEligible:false,installSuccessProven:false,
 operationalWrites:0,providerCalls:0,d1Writes:0});
const c2505State=x=>C2505_STATES.has(x)?x:'UNKNOWN';
const c2505Bool=x=>typeof x==='boolean'?x:null;
export function project2505RecoveryReadonly(raw){
 const ledger=raw?.ledger,a=raw?.artifacts;
 if(raw?.status!=='STATUS'||ledger?.requestId!==C2505_ID||
    ledger?.issueNumber!==2505||ledger?.targetSha!==C2505_TARGET)
  return c2505Unknown('C2505_LEDGER_IDENTITY_UNVERIFIED');
 if(a?.schema!=='ZGMINI_PC_UPDATE_ARTIFACT_READBACK_V1'||
    a.requestId!==C2505_ID)
  return c2505Unknown('C2505_ARTIFACT_IDENTITY_UNVERIFIED');
 const backup={};
 for(const key of ['backupRoot','stageRoot','snapshotRoot','stagedHost',
  'originalHost','protectedBefore','previousHost'])
  backup[key]=c2505State(a.artifacts?.[key]);
 const backlog={file:c2505State(a.backlog?.file),
  windows:Number.isSafeInteger(a.backlog?.windows)&&a.backlog.windows>=0&&
   a.backlog.windows<=64?a.backlog.windows:null,
  openWindows:Number.isSafeInteger(a.backlog?.openWindows)&&
   a.backlog.openWindows>=0&&a.backlog.openWindows<=64?a.backlog.openWindows:null,
  replayCount:Number.isSafeInteger(a.backlog?.replayCount)&&
   a.backlog.replayCount>=0&&a.backlog.replayCount<=10000?a.backlog.replayCount:null};
 const lease={directory:c2505State(a.lease?.directory),
  ownerFile:c2505State(a.lease?.ownerFile),
  recoveryMarker:c2505State(a.lease?.recoveryMarker),
  ownerMarkerMatch:c2505Bool(a.lease?.ownerMarkerMatch),
  held:c2505Bool(raw.installLock?.held),
  recoveryRequired:c2505Bool(raw.installLock?.recoveryRequired),
  // Matching owner/marker is NOT proof that this is #2505's own lease.
  ownerRequestIdentityVerified:null};
 const validStates=Object.values(backup).every(v=>v==='PRESENT'||v==='ABSENT')&&
  [backlog.file,lease.directory,lease.ownerFile,lease.recoveryMarker]
   .every(v=>v==='PRESENT'||v==='ABSENT');
 const countsValid=backlog.file!=='PRESENT'||backlog.windows!==null&&
  backlog.openWindows!==null&&backlog.replayCount!==null&&
  backlog.openWindows<=backlog.windows;
 const observed=raw.installedReadbackCode===null&&
  raw.ledgerReadbackCode===null&&raw.lockReadbackCode===null&&
  raw.artifactReadbackCode===null&&a.status==='OBSERVED'&&validStates&&
  countsValid&&lease.held!==null&&lease.recoveryRequired!==null&&
  (lease.recoveryMarker!=='PRESENT'||lease.ownerMarkerMatch===true);
 return {schema:'ZGMINI_C2505_RECOVERY_READONLY_V1',requestId:C2505_ID,
  status:observed?'READ_ONLY_OBSERVED':'STATE_UNKNOWN',
  code:observed?'C2505_FIXED_ARTIFACTS_OBSERVED':'C2505_FIXED_ARTIFACTS_UNVERIFIED',
  actualControllerSha:asSha(raw.actualControllerSha),
  expectedTargetSha:C2505_TARGET,
  ledgerStatus:C2505_PHASES.has(ledger.status)?ledger.status:null,
  ledgerPhase:C2505_PHASES.has(ledger.phase)?ledger.phase:null,
  ledgerFirstFail:C2505_PHASES.has(ledger.firstFail)?ledger.firstFail:null,
  postIssueNumber:ledger.postIssueNumber===2506?2506:null,
  ledgerWorkflowEnabled:c2505Bool(ledger.workflowEnabled),
  ledgerIntakePaused:c2505Bool(ledger.intakePaused),
  backup,backlog,lease,
  originalRequestRetried:false,recoveryEligible:false,installSuccessProven:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}
export function inspect2505RecoveryReadonly(
 read=()=>readMaintenanceRecoveryStatus(C2505_ID)){
 try{
  const first=project2505RecoveryReadonly(read());
  const second=project2505RecoveryReadonly(read());
  return JSON.stringify(first)===JSON.stringify(second)?second:
   c2505Unknown('C2505_DOUBLE_READ_CHANGED');
 }catch{return c2505Unknown('C2505_READBACK_FAILED');}
}

// Historical deep evidence is opt-in. It is deliberately excluded from the
// ordinary operating inventory so old maintenance requests cannot add file
// hashing and repeated readback to unrelated process observations.
export function collect2505HistoricalRecoveryReadonly({
 checkpoint=inspect2505RecoveryReadonly,
 byteProof=inspect2505RecoveryByteProof
}={}){
 const recovery=checkpoint();
 const proof=byteProof();
 const complete=recovery.status==='READ_ONLY_OBSERVED'&&
  proof.status==='READ_ONLY_OBSERVED';
 return {status:complete?'READ_ONLY_OBSERVED':'STATE_UNKNOWN',
  code:complete?'C2505_HISTORICAL_EVIDENCE_OBSERVED':
   'C2505_HISTORICAL_EVIDENCE_INCOMPLETE',
  c2505RecoveryCheckpoint:recovery,c2505ByteProof:proof,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}

// Exact #2505 Writer B source-only causal proof, without modifying files.
// Writer B #2497 source was installed before #2505; #2537 is the last
// verified later Writer B source. The official B adapter edits only "source".
const C2505_WRITER_BEFORE='7965b337cf69a6d48cb152b1594833d64266a677';
const C2505_WRITER_LAST='a96c35cbf43877e9f3f640e77c10dbe47ab5b067';
export function project2505WriterSourceOnlyDelta(raw,originalSha256){
 const result=(code,sourceMatched=null,reversesToOriginal=null)=>({
  code,sourceMatched,reversesToOriginal,
  safeToReplaceProtectedBefore:false,recoveryEligible:false});
 if(!Buffer.isBuffer(raw)||raw.length<1||raw.length>65536||
    typeof originalSha256!=='string'||!/^[a-f0-9]{64}$/.test(originalSha256))
  return result('C2505_WRITER_SOURCE_BYTES_UNVERIFIED');
 let config,text,matches;
 try{
  text=raw.toString('utf8');
  config=JSON.parse(text);
  matches=[...text.matchAll(/"source"\s*:\s*"([a-f0-9]{40})"/gi)];
 }catch{return result('C2505_WRITER_SOURCE_JSON_UNVERIFIED');}
 if(!config||Array.isArray(config)||typeof config!=='object'||
    matches.length!==1||matches[0][1]!==config.source)
  return result('C2505_WRITER_SOURCE_FIELD_AMBIGUOUS');
 if(config.source!==C2505_WRITER_LAST)
  return result('C2505_WRITER_SOURCE_NOT_LAST_RECEIPT',false,null);
 const m=matches[0],swapped=m[0].replace(C2505_WRITER_LAST,C2505_WRITER_BEFORE);
 if(swapped===m[0])return result('C2505_WRITER_SOURCE_REVERSE_INVALID',true,null);
 const reverse=text.slice(0,m.index)+swapped+text.slice(m.index+m[0].length);
 const reversed=createHash('sha256').update(Buffer.from(reverse,'utf8'))
  .digest('hex')===originalSha256;
 return result(reversed?'C2505_WRITER_SOURCE_ONLY_REVERSED_EXACT':
  'C2505_WRITER_SOURCE_ONLY_REVERSE_DIFFERS',true,reversed);
}

// #2505 deep byte evidence on the already approved independent read-only PC
// inventory. No process termination, lock release, GitHub writes or secret output.
export function inspect2505RecoveryByteProof({
 fileSystem=fs,
 maintenanceRoot='E:/ZGmini/automation/pc-maintenance',
 controlRoot='E:/ZGmini/automation/pc-control',
 writerDataRoot='E:/ZGmini/data/pc-writer',
 protectedProbe=protectedSnapshot,
 pidProbe=pid=>{try{process.kill(pid,0);return true;}catch(e){return e?.code==='ESRCH'?false:null;}}
}={}){
 const unknown=code=>({status:'STATE_UNKNOWN',code,
  snapshotFilesVerified:null,previousHostMatchesSnapshot:null,
  protectedBaselineMatchesCurrent:null,writerSourceOnlyDelta:null,
  protectedDifferenceScopes:null,
  protectedDifferenceClass:'UNVERIFIED',casDigests:null,
  writerConfigModifiedAtUtc:null,ownerMarkerMatches:null,
  ownerPidPresent:null,leaseTimelineAligned:null,currentTargetMatches:null,
  leaseBoundToOriginalRequest:null,recoveryEligible:false,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 const root=path.join(controlRoot,'backups','controller-update-'+C2505_ID);
 const fixed={
  ledger:path.join(maintenanceRoot,'ledger',C2505_ID+'.json'),
  owner:path.join(maintenanceRoot,'leases/controller-install/owner.json'),
  marker:path.join(maintenanceRoot,'leases/controller-install/RECOVERY_REQUIRED.json'),
  currentHost:path.join(controlRoot,'host.json'),
  snapshotHost:path.join(root,'snapshot/host.json'),
  previousHost:path.join(root,'previous-host.json'),
  protectedBefore:path.join(root,'PROTECTED_BEFORE.json'),
  backlog:path.join(maintenanceRoot,'backlog',C2505_ID+'.json'),
  writerConfig:path.join(writerDataRoot,'config.json')
 };
 const readFixed=(file,max=131072)=>{
  const st=fileSystem.lstatSync(file);
  if(!st.isFile()||st.isSymbolicLink()||st.size<=0||st.size>max)
   throw Error('FIXED_FILE_INVALID');
  const bytes=fileSystem.readFileSync(file);
  if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)throw Error('FIXED_BYTES_INVALID');
  return bytes;
 };
 try{
  const start=Object.fromEntries(Object.entries(fixed).map(([k,p])=>[k,readFixed(p)]));
  const parse=k=>JSON.parse(start[k].toString('utf8'));
  const ledger=parse('ledger'),owner=parse('owner'),marker=parse('marker');
  const nowHost=parse('currentHost'),savedHost=parse('snapshotHost');
  const baseline=parse('protectedBefore');
  const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
  const casDigests={ledgerSha256:sha256(start.ledger),
   ownerSha256:sha256(start.owner),markerSha256:sha256(start.marker),
   snapshotHostSha256:sha256(start.snapshotHost),
   protectedBeforeSha256:sha256(start.protectedBefore),
   backlogSha256:sha256(start.backlog),
   currentWriterConfigSha256:sha256(start.writerConfig)};
  const writerStat=fileSystem.lstatSync(fixed.writerConfig);
  const writerConfigModifiedAtUtc=Number.isFinite(writerStat.mtimeMs)?
   new Date(writerStat.mtimeMs).toISOString():null;
  const writerSourceOnlyDelta=project2505WriterSourceOnlyDelta(
   start.writerConfig,baseline?.files?.['config.json']);
  if(ledger.requestId!==C2505_ID||ledger.issueNumber!==2505||
    ledger.targetSha!==C2505_TARGET||ledger.firstFail!=='POSTCHECK_PENDING'||
    ledger.status!=='RECOVERY_REQUIRED')return unknown('C2505_ORIGINAL_LEDGER_UNVERIFIED');
  const files=savedHost.controllerFiles;
  if(savedHost.controllerSourceSha!==ledger.installedShaBefore||
    typeof files!=='object'||!files||Array.isArray(files)||
    Object.keys(files).length<5||Object.keys(files).length>160)
    return unknown('C2505_SNAPSHOT_MANIFEST_UNVERIFIED');
  let snapshotFilesVerified=true;
  for(const [rel,expected] of Object.entries(files)){
   if(!/^(?:controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(rel)||
      !/^[a-f0-9]{64}$/.test(expected)||
      createHash('sha256').update(readFixed(path.join(root,'snapshot',rel),2097152))
       .digest('hex')!==expected){snapshotFilesVerified=false;break;}
  }
  const previousHostMatchesSnapshot=start.previousHost.equals(start.snapshotHost);
  const ownerMarkerMatches=Number.isSafeInteger(owner.pid)&&owner.pid>0&&
   typeof owner.nonce==='string'&&/^[a-f0-9-]{36}$/i.test(owner.nonce)&&
   marker.requestOwnerPid===owner.pid&&marker.nonce===owner.nonce;
  const pidPresent=ownerMarkerMatches?pidProbe(owner.pid):null;
  const created=Date.parse(owner.at),updated=Date.parse(ledger.updatedAt),
   marked=Date.parse(marker.at);
  // Chronology is useful evidence only: owner/marker have no request ID.
  const leaseTimelineAligned=Number.isFinite(created)&&Number.isFinite(updated)&&
   Number.isFinite(marked)&&created<=updated&&updated<=marked&&marked-updated<=60000;
  let protectedBaselineMatchesCurrent=null,protectedDifferenceScopes=null;
  let protectedDifferenceClass='UNVERIFIED';
  try{
   const currentProtected=protectedProbe();
   protectedBaselineMatchesCurrent=JSON.stringify(currentProtected)===JSON.stringify(baseline);
   // The current protection snapshot and our pinned Writer byte hash must
   // refer to exactly the same observation. Otherwise fail closed.
   if(currentProtected?.files?.['config.json']!==casDigests.currentWriterConfigSha256)
    return unknown('C2505_WRITER_CONFIG_READBACK_DRIFT');
   // Only these six previously protected fixed names may be reported.
   // Do not disclose hashes, raw task XML, configured paths or arbitrary keys.
   const known=[
    ['files','config.json','WRITER_CONFIG'],
    ['files','quota-runner.cmd','WRITER_QUOTA_RUNNER'],
    ['files','run-local.cmd','WRITER_LOCAL_RUNNER'],
    ['tasks','ZGMINI-PC-Local-Core','LOCAL_CORE_TASK'],
    ['tasks','ZGMINI-PC-Local-Korea','LOCAL_KOREA_TASK'],
    ['tasks','ZGMINI-PC-Iran-Progress-R13','RETIRED_IRAN_TASK']
   ];
   const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
   if(!plain(baseline?.files)||!plain(baseline?.tasks)||
      !plain(currentProtected?.files)||!plain(currentProtected?.tasks)){
    protectedDifferenceClass='UNVERIFIED_STRUCTURE';
   }else{
    protectedDifferenceScopes=known.filter(([group,name])=>
     baseline[group][name]!==currentProtected[group][name]).map(([, ,label])=>label);
    const unexpected=Object.entries({files:new Set(known.filter(x=>x[0]==='files').map(x=>x[1])),
      tasks:new Set(known.filter(x=>x[0]==='tasks').map(x=>x[1]))}).some(([group,allowed])=>
       [...Object.keys(baseline[group]),...Object.keys(currentProtected[group])].some(k=>!allowed.has(k)));
    protectedDifferenceClass=unexpected?'UNVERIFIED_EXTRA_KEYS':
     protectedBaselineMatchesCurrent?'MATCHED':
     protectedDifferenceScopes.length?'KNOWN_SCOPES':'UNCLASSIFIED_DIFFERENCE';
   }
  }catch{/* Scheduler read unavailable, not drift */}
  const currentTargetMatches=nowHost.controllerSourceSha===C2505_TARGET;
  const stable=Object.entries(fixed).every(([k,p])=>readFixed(p).equals(start[k]));
  if(!stable||fileSystem.lstatSync(fixed.writerConfig).mtimeMs!==writerStat.mtimeMs)
   return unknown('C2505_PROOF_FILES_CHANGED');
  return {status:'READ_ONLY_OBSERVED',code:'C2505_BYTE_PROOF_OBSERVED',
   snapshotFilesVerified,previousHostMatchesSnapshot,
   protectedBaselineMatchesCurrent,protectedDifferenceScopes,
   protectedDifferenceClass,casDigests,writerConfigModifiedAtUtc,
   writerSourceOnlyDelta,
   ownerMarkerMatches,
   ownerPidPresent:typeof pidPresent==='boolean'?pidPresent:null,
   leaseTimelineAligned,currentTargetMatches,
   // Only the original B operator could attest exact request-owner lineage.
   leaseBoundToOriginalRequest:null,recoveryEligible:false,
   operationalWrites:0,providerCalls:0,d1Writes:0};
 }catch{return unknown('C2505_BYTE_PROOF_UNAVAILABLE');}
}

// A fixed historical Controller B failure: independently sample only local
// journal + staged/backlog/lease metadata through the existing A-grade PC
// process inventory. No new operation, receiver handoff, B effect or PC writes.
const C2094_ID='pc-update-dbed28c1-a59b-403b-84c6-8cf190930cb5';
const C2094_ISSUE=2094;
const C2094_BEFORE='f7f1559bc0ef15bb9b375982d048369c474c490f';
const C2094_TARGET='ead5d2d585ff2ce2a6df5f9b6cf720f65d90b49b';
const C2094_SAFE_STATES=new Set(['PRESENT','ABSENT','UNKNOWN','UNSAFE']);
const C2094_SAFE_PHASES=new Set(['RECEIVED','VALIDATED','STAGED','INTAKE_PAUSED',
 'DRAINED','BACKED_UP','SUPERVISOR_STOPPED','SWITCHED','RECONNECTED',
 'INTAKE_RESUMED','BACKLOG_RECONCILED','POSTCHECK_PENDING','PASS','BLOCKED',
 'ROLLED_BACK','RECOVERY_REQUIRED']);
const C2094_SAFE_CODES=new Set(['WORKFLOW_DISABLE_NOT_CONFIRMED',
 'WORKFLOW_ENABLE_NOT_CONFIRMED','BACKLOG_OR_RECOVERY_NOT_VERIFIED']);
const c2094Unknown=code=>({schema:'ZGMINI_C2094_STAGE_A_V1',
 status:'STATE_UNKNOWN',code,ledgerStatus:null,ledgerPhase:null,
 ledgerFirstFail:null,ledgerFailureOperation:null,
 backup:null,backlog:null,lease:null,actualControllerSha:null,
 restorationVerified:false,recoveryEligible:false,
 operationalWrites:0,providerCalls:0,d1Writes:0});
const stageState=v=>C2094_SAFE_STATES.has(v)?v:'UNKNOWN';
const goodInt=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:null;
export function summarize2094StageStatus(observed){
 if(observed?.status!=='STATUS'||observed.ledgerReadbackCode||
    observed.installedReadbackCode||observed.lockReadbackCode)
  return c2094Unknown('C2094_STATUS_READBACK_UNVERIFIED');
 const ledger=observed.ledger;
 if(ledger?.requestId!==C2094_ID||ledger?.issueNumber!==C2094_ISSUE
    ||ledger?.targetSha!==C2094_TARGET
    ||ledger?.installedShaBefore!==C2094_BEFORE)
  return c2094Unknown('C2094_LEDGER_IDENTITY_UNVERIFIED');
 const a=observed.artifacts;
 if(!a||a.schema!=='ZGMINI_PC_UPDATE_ARTIFACT_READBACK_V1'
    ||a.requestId!==C2094_ID)
  return c2094Unknown('C2094_ARTIFACT_READBACK_UNAVAILABLE');
 const aFiles=a.artifacts??{},b=a.backlog??{},l=a.lease??{};
 const backup={backupRoot:stageState(aFiles.backupRoot),
  stageRoot:stageState(aFiles.stageRoot),
  stagedHost:stageState(aFiles.stagedHost),
  snapshotRoot:stageState(aFiles.snapshotRoot),
  originalHost:stageState(aFiles.originalHost),
  protectedBefore:stageState(aFiles.protectedBefore),
  previousHost:stageState(aFiles.previousHost)};
 const backlog={file:stageState(b.file),windows:goodInt(b.windows,64),
  openWindows:goodInt(b.openWindows,64),replayCount:goodInt(b.replayCount,10000)};
 const lease={directory:stageState(l.directory),ownerFile:stageState(l.ownerFile),
  recoveryMarker:stageState(l.recoveryMarker),
  ownerMarkerMatch:typeof l.ownerMarkerMatch==='boolean'?l.ownerMarkerMatch:null,
  held:observed.installLock?.held===true?true:observed.installLock?.held===false?false:null};
 const verified=a.status==='OBSERVED'&&observed.artifactReadbackCode===null
  &&Object.values(backup).every(v=>!['UNKNOWN','UNSAFE'].includes(v))
  &&![backlog.file,lease.directory,lease.ownerFile,lease.recoveryMarker]
   .some(v=>['UNKNOWN','UNSAFE'].includes(v))
  &&(backlog.file!=='PRESENT'||backlog.windows!==null
    &&backlog.openWindows!==null&&backlog.replayCount!==null
    &&backlog.openWindows<=backlog.windows)
  &&lease.held!==null
  &&(lease.directory!=='PRESENT'||lease.ownerFile==='PRESENT')
  &&(lease.recoveryMarker!=='PRESENT'||lease.ownerMarkerMatch===true);
 return {schema:'ZGMINI_C2094_STAGE_A_V1',
  status:verified?'READ_ONLY_OBSERVED':'STATE_UNKNOWN',
  code:verified?'C2094_PINNED_ARTIFACTS_OBSERVED':'C2094_ARTIFACTS_UNVERIFIED',
  ledgerStatus:C2094_SAFE_PHASES.has(ledger.status)?ledger.status:null,
  ledgerPhase:C2094_SAFE_PHASES.has(ledger.phase)?ledger.phase:null,
  ledgerFirstFail:C2094_SAFE_PHASES.has(ledger.firstFail)?ledger.firstFail:null,
  ledgerFailureOperation:typeof ledger.failureOperation==='string'
   &&/^[a-zA-Z]{1,40}$/.test(ledger.failureOperation)?ledger.failureOperation:null,
  recordedCode:C2094_SAFE_CODES.has(ledger.code)?ledger.code:null,
  workflowEnabled:typeof ledger.workflowEnabled==='boolean'?ledger.workflowEnabled:null,
  backup,backlog,lease,
  actualControllerSha:observed.actualControllerSha===C2094_BEFORE?C2094_BEFORE:null,
  restorationVerified:false,recoveryEligible:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}
export function inspect2094StageReadonly(read=()=>readMaintenanceRecoveryStatus(C2094_ID)){
 try{
  const first=summarize2094StageStatus(read());
  const second=summarize2094StageStatus(read());
  return JSON.stringify(first)===JSON.stringify(second)?second
   :c2094Unknown('C2094_DOUBLE_READ_CHANGED');
 }catch{return c2094Unknown('C2094_STAGE_READ_FAILED');}
}

// Historical #2094 stage evidence is opt-in. The default inventory already
// observes current maintenance/lease health and must not repeat the full
// installed-manifest, ledger, lock and artifact readback for this old ID.
export function collect2094HistoricalStageReadonly(inspect=inspect2094StageReadonly){
 const stage=inspect();
 return {status:stage.status==='READ_ONLY_OBSERVED'?'PASS':'STATE_UNKNOWN',
  code:stage.code,c2094StageEvidence:stage,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}

const C996_ID='pc-update-0010b2cf-9bca-40cf-89c5-b750fa42b404';
const C996_TARGET='9db6fff689c488a59fe8771f013b7c5d3bafc0a8';
const C1501_ID='pc-update-95a0c24a-e0eb-4ad5-a250-559750f8450b';
const C1501_TARGET='b2ff49dd14a09ebeba482e2ae9a84530e00f094f';
const MAINTENANCE_ROOT='E:/ZGmini/automation/pc-maintenance';
const sha256=b=>createHash('sha256').update(b).digest('hex');
const c996Unknown=code=>({status:'STATE_UNKNOWN',code,
 ownerPid:null,ownerMarkerIdentityMatched:false,ledger996Matched:false,
 ledgerMarkerTimeMatched:false,unchangedAcrossReads:false,
 ownerSha256:null,markerSha256:null,ledgerSha256:null,
 operationalWrites:0,providerCalls:0,d1Writes:0});
// Return a bounded read-only correlation result. Neither the raw owner nonce,
// original ledger/body, absolute paths nor recovery marker is published.
export function classify996LeaseCorrelation({lockBefore,lockAfter,first,second}={},
 {requestId=C996_ID,issueNumber=996,targetSha=C996_TARGET}={}){
 if(lockBefore?.held!==true||lockBefore?.recoveryRequired!==true||
    lockAfter?.held!==true||lockAfter?.recoveryRequired!==true)
  return c996Unknown('C996_ACTIVE_RECOVERY_LEASE_NOT_VERIFIED');
 if(!first||!second||!['owner','marker','ledger'].every(k=>
    Buffer.isBuffer(first[k])&&Buffer.isBuffer(second[k])&&
    first[k].length>0&&first[k].length<=32768&&
    first[k].equals(second[k])))
  return c996Unknown('C996_ORIGINAL_SNAPSHOT_UNVERIFIED');
 let owner,marker,ledger;
 try{
  owner=JSON.parse(first.owner.toString('utf8'));
  marker=JSON.parse(first.marker.toString('utf8'));
  ledger=JSON.parse(first.ledger.toString('utf8'));
 }catch{return c996Unknown('C996_ORIGINAL_JSON_UNVERIFIED');}
 const pid=Number.isSafeInteger(owner?.pid)&&owner.pid>0?owner.pid:null;
 const nonceOk=typeof owner?.nonce==='string'&&
  /^[a-f0-9]{8}-[a-f0-9-]{27,}$/i.test(owner.nonce);
 const ownerMarkerIdentityMatched=Boolean(pid&&nonceOk&&marker?.nonce===owner.nonce&&
  marker?.requestOwnerPid===pid&&lockBefore.ownerPid===pid&&lockAfter.ownerPid===pid);
 const ledger996Matched=ledger?.requestId===requestId&&ledger?.issueNumber===issueNumber&&
  ledger?.targetSha===targetSha;
 const tLedger=Date.parse(ledger?.updatedAt??''),tMarker=Date.parse(marker?.at??''),
  tOwner=Date.parse(owner?.at??'');
 const ledgerMarkerTimeMatched=Number.isFinite(tLedger)&&
  Number.isFinite(tMarker)&&Number.isFinite(tOwner)&&
  Math.abs(tLedger-tMarker)<5000&&tOwner<=tMarker;
 const matched=ownerMarkerIdentityMatched&&ledger996Matched&&ledgerMarkerTimeMatched;
 return {status:matched?'CORRELATED':'STATE_UNKNOWN',
  code:matched?'C996_LEASE_IDENTITY_CORRELATED':'C996_LEASE_IDENTITY_UNPROVEN',
  ownerPid:ownerMarkerIdentityMatched?pid:null,
  ownerMarkerIdentityMatched,ledger996Matched,ledgerMarkerTimeMatched,
  unchangedAcrossReads:true,
  ownerSha256:sha256(first.owner),markerSha256:sha256(first.marker),
  ledgerSha256:sha256(first.ledger),
  operationalWrites:0,providerCalls:0,d1Writes:0};
}
export function inspect996LeaseCorrelation({
 read=fs.readFileSync,stat=fs.lstatSync,
 lock=()=>maintenanceLockStatus(MAINTENANCE_ROOT,'controller-install')}={}){
 try{
  const before=lock();
  if(before?.held!==true||before?.recoveryRequired!==true)
   return c996Unknown('C996_ACTIVE_RECOVERY_LEASE_NOT_VERIFIED');
  const fixed={
   owner:path.join(MAINTENANCE_ROOT,'leases/controller-install/owner.json'),
   marker:path.join(MAINTENANCE_ROOT,'leases/controller-install/RECOVERY_REQUIRED.json'),
   ledger:path.join(MAINTENANCE_ROOT,'ledger',C996_ID+'.json')
  };
  const snapshot=()=>Object.fromEntries(Object.entries(fixed).map(([k,f])=>{
   const st=stat(f);
   if(!st.isFile()||st.size<1||st.size>32768)
    throw Error('C996_FIXED_ORIGINAL_FILE_INVALID');
   return [k,read(f)];
  }));
  const first=snapshot(),second=snapshot(),after=lock();
  return classify996LeaseCorrelation({lockBefore:before,lockAfter:after,first,second});
 }catch{return c996Unknown('C996_ORIGINAL_FILES_UNAVAILABLE');}
}

// Fixed #1501 probe uses the same double-read, exact-identity and timestamp
// evidence as #996. This is an independent read-only comparison, not evidence
// that an old recovery issue remains the owner of a CURRENT lease.
const as1501=row=>{
 const {ledger996Matched,...rest}=row;
 return {...rest,code:rest.code.replace(/^C996_/,'C1501_'),
  ledger1501Matched:ledger996Matched};
};
export function classify1501LeaseCorrelation(snapshot){
 return as1501(classify996LeaseCorrelation(snapshot,
  {requestId:C1501_ID,issueNumber:1501,targetSha:C1501_TARGET}));
}
const SAFE_RECOVERY_PHASES=new Set([
 'RECEIVED','VALIDATED','STAGED','INTAKE_PAUSED','DRAINED','BACKED_UP',
 'SUPERVISOR_STOPPED','SWITCHED','RECONNECTED','INTAKE_RESUMED',
 'BACKLOG_RECONCILED','POSTCHECK_PENDING','PASS','BLOCKED','ROLLED_BACK',
 'RECOVERY_REQUIRED']);
const SAFE_RECOVERY_STATUS=new Set(['RUNNING','UNKNOWN','PASS','BLOCKED',
 'ROLLED_BACK','RECOVERY_REQUIRED']);
const safeOperation=s=>typeof s==='string'&&/^[a-zA-Z][a-zA-Z0-9]{0,63}$/.test(s)?s:null;
const safeFlag=x=>typeof x==='boolean'?x:null;
// A PID probe cannot prove process identity, because Windows can recycle PIDs.
// Never interpret a visible PID as ownership of the original maintenance lease.
function pidObservation(pid,signal=process.kill){
 if(!Number.isSafeInteger(pid)||pid<=0)return 'UNKNOWN';
 try{signal(pid,0);return 'PID_PRESENT_IDENTITY_UNVERIFIED';}
 catch(e){return e?.code==='ESRCH'?'PID_NOT_PRESENT':'UNKNOWN';}
}
export function classify1501RecoveryCheckpoint({lockBefore,lockAfter,first,second},
 {signal=process.kill,backupPresent=null,backlogPresent=null}={}){
 const correlation=classify1501LeaseCorrelation({lockBefore,lockAfter,first,second});
 const empty={...correlation,ledgerPhase:null,ledgerFirstFail:null,
  ledgerStatus:null,ledgerFailureOperation:null,ledgerIntakePaused:null,
  ledgerWorkflowEnabled:null,ownerPidObservation:'UNKNOWN',
  backupPresent:null,backlogPresent:null,eligibleForAutomaticRelease:false};
 if(correlation.status!=='CORRELATED')return empty;
 let ledger;
 try{ledger=JSON.parse(first.ledger.toString('utf8'));}catch{return empty;}
 return {...empty,
  ledgerPhase:SAFE_RECOVERY_PHASES.has(ledger.phase)?ledger.phase:null,
  ledgerFirstFail:SAFE_RECOVERY_PHASES.has(ledger.firstFail)?ledger.firstFail:null,
  ledgerStatus:SAFE_RECOVERY_STATUS.has(ledger.status)?ledger.status:null,
  ledgerFailureOperation:safeOperation(ledger.failureOperation),
  ledgerIntakePaused:safeFlag(ledger.intakePaused),
  ledgerWorkflowEnabled:safeFlag(ledger.workflowEnabled),
  ownerPidObservation:pidObservation(correlation.ownerPid,signal),
  backupPresent:safeFlag(backupPresent),backlogPresent:safeFlag(backlogPresent),
  eligibleForAutomaticRelease:false};
}
function fixedPathExists(p,stat=fs.lstatSync){
 try{stat(p);return true;}catch(e){return e?.code==='ENOENT'?false:null;}
}
export function inspect1501LeaseCorrelation({
 read=fs.readFileSync,stat=fs.lstatSync,
 lock=()=>maintenanceLockStatus(MAINTENANCE_ROOT,'controller-install'),
 signal=process.kill}={}){
 try{
  const before=lock();
  if(before?.held!==true||before?.recoveryRequired!==true)
   return as1501(c996Unknown('C996_ACTIVE_RECOVERY_LEASE_NOT_VERIFIED'));
  const fixed={
   owner:path.join(MAINTENANCE_ROOT,'leases/controller-install/owner.json'),
   marker:path.join(MAINTENANCE_ROOT,'leases/controller-install/RECOVERY_REQUIRED.json'),
   ledger:path.join(MAINTENANCE_ROOT,'ledger',C1501_ID+'.json')
  };
  const snapshot=()=>Object.fromEntries(Object.entries(fixed).map(([k,f])=>{
   const st=stat(f);
   if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>32768)
    throw Error('C1501_FIXED_ORIGINAL_FILE_INVALID');
   const bytes=read(f);
   if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)throw Error('C1501_FILE_READ_MISMATCH');
   return [k,bytes];
  }));
  const first=snapshot(),second=snapshot(),after=lock();
  const data=classify1501RecoveryCheckpoint({lockBefore:before,lockAfter:after,
   first,second},{
    signal,backupPresent:fixedPathExists(
     path.join('E:/ZGmini/automation/pc-control/backups','controller-update-'+C1501_ID),stat),
    backlogPresent:fixedPathExists(
     path.join(MAINTENANCE_ROOT,'backlog',C1501_ID+'.json'),stat)});
  return data;
 }catch{return as1501(c996Unknown('C996_ORIGINAL_FILES_UNAVAILABLE'));}
}

// #1841 partial Controller-switch recovery: exact immutable-intent evidence.
// Reuse the existing fixed Windows read-only inventory; never change a lease.
const C1841_ID='pc-update-7acb05d3-2860-4d19-8e30-55fe78892b12';
const C1841_TARGET='2f569c18e09a55e54e81052985a80f6a8765d680';
const as1841=row=>{
 const {ledger996Matched,...rest}=row;
 return {...rest,code:rest.code.replace(/^C996_/,'C1841_'),
  ledger1841Matched:ledger996Matched};
};
export function classify1841RecoveryCheckpoint(snapshot,
 {signal=process.kill,backupPresent=null,backlogPresent=null}={}){
 const correlated=as1841(classify996LeaseCorrelation(snapshot,
  {requestId:C1841_ID,issueNumber:1841,targetSha:C1841_TARGET}));
 const base={...correlated,ledgerPhase:null,ledgerFirstFail:null,
  ledgerStatus:null,ledgerFailureOperation:null,ledgerIntakePaused:null,
  ledgerWorkflowEnabled:null,ownerPidObservation:'UNKNOWN',
  backupPresent:null,backlogPresent:null,eligibleForAutomaticRelease:false};
 // An old original ledger is NOT proof that the CURRENT held lease belongs
 // to that request. Return its bounded phase separately from lease identity.
 if(correlated.ledger1841Matched!==true||correlated.unchangedAcrossReads!==true)
  return base;
 let ledger;try{ledger=JSON.parse(snapshot.first.ledger.toString('utf8'));}
 catch{return base;}
 return {...base,
  ledgerPhase:SAFE_RECOVERY_PHASES.has(ledger.phase)?ledger.phase:null,
  ledgerFirstFail:SAFE_RECOVERY_PHASES.has(ledger.firstFail)?ledger.firstFail:null,
  ledgerStatus:SAFE_RECOVERY_STATUS.has(ledger.status)?ledger.status:null,
  ledgerFailureOperation:safeOperation(ledger.failureOperation),
  ledgerIntakePaused:safeFlag(ledger.intakePaused),
  ledgerWorkflowEnabled:safeFlag(ledger.workflowEnabled),
  ownerPidObservation:correlated.status==='CORRELATED'
   ?pidObservation(correlated.ownerPid,signal):'UNKNOWN',
  backupPresent:safeFlag(backupPresent),backlogPresent:safeFlag(backlogPresent)};
}
export function inspect1841LeaseCorrelation({
 read=fs.readFileSync,stat=fs.lstatSync,
 lock=()=>maintenanceLockStatus(MAINTENANCE_ROOT,'controller-install'),
 signal=process.kill}={}){
 try{
  const before=lock();
  if(before?.held!==true||before?.recoveryRequired!==true)
   return classify1841RecoveryCheckpoint({lockBefore:before,lockAfter:before});
  const files={owner:path.join(MAINTENANCE_ROOT,'leases/controller-install/owner.json'),
   marker:path.join(MAINTENANCE_ROOT,'leases/controller-install/RECOVERY_REQUIRED.json'),
   ledger:path.join(MAINTENANCE_ROOT,'ledger',C1841_ID+'.json')};
  const snap=()=>Object.fromEntries(Object.entries(files).map(([key,file])=>{
   const st=stat(file);
   if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>32768)
    throw Error('C1841_FIXED_SOURCE_UNSAFE');
   const bytes=read(file);
   if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)
    throw Error('C1841_FILE_READ_MISMATCH');
   return [key,bytes];
  }));
  const first=snap(),second=snap(),after=lock();
  return classify1841RecoveryCheckpoint({lockBefore:before,lockAfter:after,first,second},{
   signal,backupPresent:fixedPathExists(
    path.join('E:/ZGmini/automation/pc-control/backups','controller-update-'+C1841_ID),stat),
   backlogPresent:fixedPathExists(
    path.join(MAINTENANCE_ROOT,'backlog',C1841_ID+'.json'),stat)});
 }catch{return as1841(c996Unknown('C996_ORIGINAL_FILES_UNAVAILABLE'));}
}
// Share only immutable byte samples within this observation, never across requests.
export function collectSharedRecoverySnapshot({
 read=fs.readFileSync,stat=fs.lstatSync,
 lock=()=>maintenanceLockStatus(MAINTENANCE_ROOT,'controller-install'),
 signal=process.kill}={}){
 const ids=[C996_ID,C1501_ID,C1841_ID];
 const dir=path.join(MAINTENANCE_ROOT,'leases/controller-install');
 const sample=()=>{
  const safeRead=file=>{
   try{
    const st=stat(file);
    if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>32768)return null;
    const bytes=read(file);
    return Buffer.isBuffer(bytes)&&bytes.length===st.size?bytes:null;
   }catch{return null;}
  };
  const owner=safeRead(path.join(dir,'owner.json'));
  const marker=safeRead(path.join(dir,'RECOVERY_REQUIRED.json'));
  return ids.map(id=>({owner,marker,ledger:safeRead(path.join(MAINTENANCE_ROOT,'ledger',id+'.json'))}));
 };
 let before=null,after=null,first=[],second=[];
 try{
  before=lock();
  if(before?.held===true&&before?.recoveryRequired===true){
   first=sample();second=sample();after=lock();
  }else after=before;
 }catch{after=null;}
 const snap=i=>({lockBefore:before,lockAfter:after,first:first[i],second:second[i]});
 const extras=id=>({signal,backupPresent:fixedPathExists(path.join('E:/ZGmini/automation/pc-control/backups','controller-update-'+id),stat),
  backlogPresent:fixedPathExists(path.join(MAINTENANCE_ROOT,'backlog',id+'.json'),stat)});
 const active=before?.held===true&&before?.recoveryRequired===true;
 const unavailable=i=>active&&(!first[i]||!second[i]||
  ['owner','marker','ledger'].some(k=>!first[i][k]||!second[i][k]));
 const missing=()=>c996Unknown('C996_ORIGINAL_FILES_UNAVAILABLE');
 const c996LeaseCorrelation=unavailable(0)?missing():classify996LeaseCorrelation(snap(0));
 const c1501LeaseCorrelation=!active?as1501(classify996LeaseCorrelation(snap(1))):
  unavailable(1)?as1501(missing()):classify1501RecoveryCheckpoint(snap(1),extras(C1501_ID));
 const c1841RecoveryCheckpoint=unavailable(2)?as1841(missing()):
  classify1841RecoveryCheckpoint(snap(2),active?extras(C1841_ID):{signal});
 return {c996LeaseCorrelation,c1501LeaseCorrelation,c1841RecoveryCheckpoint};
}
// Fixed W05 #2821 BACKED_UP incident: capture only exact recovery CAS
// digests and bounded booleans using the already-approved operating-PC A read.
// This is not approval, not an install, and never releases the install lease.
const W05_2821_ID='pc-update-c09a58ae-4d2d-4f70-ae66-aa64d976ee51';
const W05_2821_OLD='2f3ebcf3518a5e9b694bafbb7e6331840a6a4a25';
const W05_2821_TARGET='08f0b656faa9ad5c46a813a0cdda4b43107eefbd';
// Fixed local Windows checkout preflight for the already-approved #2821 rollback.
// Observes exact source bytes only; this is NOT independent operator identity,
// not six-Runner verification, and never starts recovery or changes a lease.
const W05_2821_SOURCE='fda563c93f4680709788ba782ad1918abf74ff2d';
const W05_2821_OWNER_SHA='eb6c203bef862af8f24e95c6dc5b0c890c33d14e2ebfdef6bfb43df3548c98a0';
const W05_2821_OWNER_PID=14356;
// A fixed, read-only chronology result cannot prove a live process owns an
// old lease. It can only refute identity when the PID began after owner.at.
export function classifyW052821OwnerPidChronology(cas,candidate){
 const unknown=code=>({status:'STATE_UNKNOWN',code,recoveryEligible:false});
 if(cas?.code!=='W05_2821_FIXED_RECOVERY_CAS'||
    cas?.firstFail!=='BACKED_UP'||cas?.ownerMarkerSame!==true||
    cas?.ownerPid!==W05_2821_OWNER_PID||
    cas?.digests?.ownerSha256!==W05_2821_OWNER_SHA)
   return unknown('W05_OWNER_LEASE_CAS_UNVERIFIED');
 const ownerTime=Date.parse(cas.ownerAtUtc??'');
 if(!Number.isFinite(ownerTime))return unknown('W05_OWNER_LEASE_TIME_UNVERIFIED');
 if(candidate?.pid!==W05_2821_OWNER_PID)
   return unknown('W05_OWNER_PROCESS_ID_UNVERIFIED');
 if(candidate.state==='NOT_PRESENT')
   return cas.ownerAlive===true?unknown('W05_OWNER_PID_SNAPSHOT_CHANGED'):
    {status:'READ_ONLY_OBSERVED',code:'W05_OWNER_PID_NOT_PRESENT',
     ownerAtUtc:new Date(ownerTime).toISOString(),recoveryEligible:false};
 if(candidate.state!=='OBSERVED')
   return unknown('W05_OWNER_PROCESS_START_UNVERIFIED');
 const processTime=Date.parse(candidate.startedAtUtc??'');
 if(!Number.isFinite(processTime))
   return unknown('W05_OWNER_PROCESS_START_UNVERIFIED');
 return {status:'READ_ONLY_OBSERVED',
  code:processTime>ownerTime+5000?'W05_OWNER_PID_REUSED_AFTER_LEASE':
   'W05_OWNER_PID_IDENTITY_UNVERIFIED',
  ownerAtUtc:new Date(ownerTime).toISOString(),
  processStartedAtUtc:new Date(processTime).toISOString(),
  recoveryEligible:false};
}

const W05_2821_ROLLBACK_FILES=[
 ['tools/controller-rollback-recovery.mjs','414064c4853d674b3aea078158342ad854722fb03864fa8fd214a2f974dcf677'],
 ['tools/update.mjs','8505e7e98bd95297944e57262fbfe510ffecccd9ec3d90e46c37265d7e09a8cc'],
 ['tools/maintenance-apply.mjs','39d35b0c2bb3516c7f15f0ad3a79bb90654557991d85c92b721773c87372f400'],
 ['tools/maintenance-contract.mjs','cdaf63cef96d872cccb2a2fc33cab37eba7d1a91301b7f382c338374e2bf335e'],
 ['tools/maintenance-lock.mjs','d53be9486c2c86c816969cc80a3f1c97623f2ee10aae6882ae9fc7ed4dc5fecd']
];
export function inspectW052821CheckoutReadonly({
 checkoutRoot='E:/ZGmini/projects/zgmini-pc-control',
 fileSystem=fs,expected=W05_2821_ROLLBACK_FILES
}={}){
 const exact=(rel,max)=>{
  const p=path.join(checkoutRoot,rel),st=fileSystem.lstatSync(p);
  if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>max)
   throw Error('UNSAFE_FILE');
  const bytes=fileSystem.readFileSync(p);
  if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)throw Error('FILE_CHANGED');
  return bytes;
 };
 try{
  // A junction is valid: follow only the fixed root, not untrusted inputs.
  if(!fileSystem.statSync(checkoutRoot).isDirectory())
   return 'W05_PROJECT_ROOT_UNAVAILABLE';
 }catch{return 'W05_PROJECT_ROOT_UNAVAILABLE';}
 let approval;
 try{
  approval=JSON.parse(exact(
   'approvals/maintenance-recoveries/'+W05_2821_ID+'.rollback.json',8192).toString('utf8'));
 }catch(e){return e?.code==='ENOENT'?
  'W05_APPROVAL_MISSING':'W05_APPROVAL_UNREADABLE';}
 if(approval.schema!=='ZGMINI_PC_ROLLBACK_APPROVAL_V1'||
    approval.approved!==true||approval.requestId!==W05_2821_ID||
    approval.sourceSha!==W05_2821_SOURCE||
    !Array.isArray(approval.files)||approval.files.length!==5||
    expected.length!==5||
    !expected.every(([rel,digest])=>approval.files.filter(f=>
     f.path===rel&&f.sha256===digest).length===1))
  return 'W05_CHECKOUT_APPROVAL_DRIFT';
 for(const [rel,digest] of expected){
  let bytes;
  try{bytes=exact(rel,2097152);}
  catch(e){return e?.code==='ENOENT'?
   'W05_SOURCE_MISSING':'W05_SOURCE_UNREADABLE';}
  if(createHash('sha256').update(bytes).digest('hex')!==digest)
   return 'W05_CHECKOUT_SOURCE_DRIFT';
 }
 return 'W05_CHECKOUT_BYTES_VERIFIED';
}

export function inspectW052821RecoveryCasReadonly({
 maintenanceRoot='E:/ZGmini/automation/pc-maintenance',
 controlRoot='E:/ZGmini/automation/pc-control',
 read=fs.readFileSync,stat=fs.lstatSync,protectedProbe=protectedSnapshot,
 lock=null,isAlive=pid=>{try{process.kill(pid,0);return true;}catch(e){
  return e?.code==='ESRCH'?false:null;}}
}={}){
 const unknown=code=>({status:'STATE_UNKNOWN',code,recoveryEligible:false,
  operationalWrites:0,providerCalls:0,d1Writes:0});
 const readExact=(file,cap=131072)=>{
  const st=stat(file);
  if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>cap)
   throw Error('W05_READONLY_FILE_UNSAFE');
  const bytes=read(file);
  if(!Buffer.isBuffer(bytes)||bytes.length!==st.size)
   throw Error('W05_READONLY_BYTES_CHANGED');
  return bytes;
 };
 try{
  const lockStatus=()=>typeof lock==='function'?lock():
   maintenanceLockStatus(maintenanceRoot,'controller-install');
  const before=lockStatus();
  if(before?.held!==true||before?.recoveryRequired!==true)
   return unknown('W05_2821_RECOVERY_LEASE_NOT_HELD');
  const backup=path.join(controlRoot,'backups','controller-update-'+W05_2821_ID);
  const fixed={
   ledger:path.join(maintenanceRoot,'ledger',W05_2821_ID+'.json'),
   owner:path.join(maintenanceRoot,'leases/controller-install/owner.json'),
   marker:path.join(maintenanceRoot,'leases/controller-install/RECOVERY_REQUIRED.json'),
   currentHost:path.join(controlRoot,'host.json'),
   snapshotHost:path.join(backup,'snapshot/host.json'),
   protection:path.join(backup,'PROTECTED_BEFORE.json')
  };
  const capture=()=>Object.fromEntries(Object.entries(fixed).map(
   ([k,p])=>[k,readExact(p)]));
  const first=capture(),second=capture(),after=lockStatus();
  if(Object.keys(first).some(k=>!first[k].equals(second[k]))||
    after?.held!==true||after?.recoveryRequired!==true)
   return unknown('W05_2821_RECOVERY_EVIDENCE_CHANGED');
  const ledger=JSON.parse(first.ledger.toString('utf8'));
  if(ledger.requestId!==W05_2821_ID||ledger.issueNumber!==2821||
     ledger.installedShaBefore!==W05_2821_OLD||
     ledger.targetSha!==W05_2821_TARGET)
   return unknown('W05_2821_ORIGINAL_LEDGER_IDENTITY_DRIFT');
  const owner=JSON.parse(first.owner.toString('utf8'));
  const marker=JSON.parse(first.marker.toString('utf8'));
  const host=JSON.parse(first.snapshotHost.toString('utf8'));
  const baseline=JSON.parse(first.protection.toString('utf8'));
  const files=host.controllerFiles;
  if(host.controllerSourceSha!==W05_2821_OLD||
     !files||typeof files!=='object'||Array.isArray(files)||
     Object.keys(files).length<1||Object.keys(files).length>160)
   return unknown('W05_2821_SNAPSHOT_MANIFEST_INVALID');
  let backupFilesVerified=true;
  for(const [rel,hash] of Object.entries(files)){
   if(!/^(?:controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(rel)||
      !/^[a-f0-9]{64}$/.test(hash)||
      createHash('sha256').update(
       readExact(path.join(backup,'snapshot',rel),2097152)).digest('hex')!==hash){
    backupFilesVerified=false;break;
   }
  }
  let protectionSame=null;
  try{protectionSame=JSON.stringify(protectedProbe())===JSON.stringify(baseline);}
  catch{/* Protection readback is unknown, never treated as equal. */}
  const ownerMarkerSame=Number.isSafeInteger(owner.pid)&&owner.pid>0&&
   /^[a-f0-9-]{36}$/i.test(owner.nonce??'')&&
   marker.requestOwnerPid===owner.pid&&marker.nonce===owner.nonce;
  const pidAlive=ownerMarkerSame?isAlive(owner.pid):null;
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  const digests={ledgerSha256:hash(first.ledger),ownerSha256:hash(first.owner),
   markerSha256:hash(first.marker),snapshotHostSha256:hash(first.snapshotHost),
   protectionSha256:hash(first.protection)};
  return {status:'READ_ONLY_OBSERVED',code:'W05_2821_FIXED_RECOVERY_CAS',
   phase:['BACKED_UP','RECOVERY_REQUIRED'].includes(ledger.phase)?ledger.phase:null,
   firstFail:ledger.firstFail==='BACKED_UP'?'BACKED_UP':null,
   ownerMarkerSame,ownerAlive:typeof pidAlive==='boolean'?pidAlive:null,
   ownerPid:ownerMarkerSame?owner.pid:null,
   ownerAtUtc:typeof owner.at==='string'&&Number.isFinite(Date.parse(owner.at))?
    new Date(owner.at).toISOString():null,
   hostSame:first.currentHost.equals(first.snapshotHost),
   backupFilesVerified,protectionSame,digests,
   
   // A matching owner nonce is not independent proof of install-request lineage.
   leaseBoundToRequest:null,recoveryEligible:false,
   operationalWrites:0,providerCalls:0,d1Writes:0};
 }catch{return unknown('W05_2821_RECOVERY_FILES_UNAVAILABLE');}
}

export function collectW052821RecoveryReadonly({
 recovery=inspectW052821RecoveryCasReadonly,
 checkout=inspectW052821CheckoutReadonly
}={}){
 const cas=recovery(),checkoutCode=checkout();
 return {status:cas.status==='READ_ONLY_OBSERVED'?'PASS':'STATE_UNKNOWN',
  code:cas.code,w052821RecoveryCas:cas,
  checkoutStatus:checkoutCode==='W05_CHECKOUT_BYTES_VERIFIED'?'PASS':'STATE_UNKNOWN',
  checkoutCode,operationalWrites:0,providerCalls:0,d1Writes:0};
}

// One fixed read-only capture for #3160 BACKED_UP. Never asserts rollback authority.
const C3160_ID='pc-update-56444e31-5488-48df-aea9-474d259cb198';
export function inspect3160RecoveryCasReadonly({
 maintenanceRoot='E:/ZGmini/automation/pc-maintenance',
 controlRoot='E:/ZGmini/automation/pc-control',
 read=fs.readFileSync,stat=fs.lstatSync,protectedProbe=protectedSnapshot,
 lock=()=>maintenanceLockStatus(maintenanceRoot,'controller-install'),
 pidProbe=pid=>{try{process.kill(pid,0);return true;}
  catch(e){return e?.code==='ESRCH'?false:null;}}
}={}){
 const unknown=code=>({requestId:C3160_ID,status:'STATE_UNKNOWN',code,
  recoveryEligible:false,operationalWrites:0,providerCalls:0,d1Writes:0});
 const exact=(p,cap=131072)=>{
  const st=stat(p);
  if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>cap)
   throw Error('C3160_FILE_UNSAFE');
  const b=read(p);
  if(!Buffer.isBuffer(b)||b.length!==st.size)throw Error('C3160_FILE_CHANGED');
  return b;
 };
 const hash=b=>createHash('sha256').update(b).digest('hex');
 try{
  const l1=lock();
  if(l1?.held!==true||l1?.recoveryRequired!==true)
   return unknown('C3160_INSTALL_LEASE_NOT_VERIFIED');
  const backup=path.join(controlRoot,'backups','controller-update-'+C3160_ID);
  const fixed={
   ledger:path.join(maintenanceRoot,'ledger',C3160_ID+'.json'),
   owner:path.join(maintenanceRoot,'leases/controller-install/owner.json'),
   marker:path.join(maintenanceRoot,'leases/controller-install/RECOVERY_REQUIRED.json'),
   currentHost:path.join(controlRoot,'host.json'),
   snapshotHost:path.join(backup,'snapshot/host.json'),
   protection:path.join(backup,'PROTECTED_BEFORE.json'),
   backlog:path.join(maintenanceRoot,'backlog',C3160_ID+'.json')
  };
  const capture=()=>Object.fromEntries(Object.entries(fixed).map(([k,p])=>[k,exact(p)]));
  const a=capture(),b=capture(),l2=lock();
  if(l2?.held!==true||l2?.recoveryRequired!==true||
   Object.keys(a).some(k=>!a[k].equals(b[k])))
   return unknown('C3160_ORIGINAL_CAS_CHANGED');
  const ledger=JSON.parse(a.ledger),owner=JSON.parse(a.owner),
   marker=JSON.parse(a.marker),snapshot=JSON.parse(a.snapshotHost),
   baseline=JSON.parse(a.protection),backlog=JSON.parse(a.backlog);
  if(ledger.requestId!==C3160_ID||ledger.issueNumber!==3160||
   ledger.installedShaBefore!=='4396d2bb326d86b8ce9e27c528519bf0090b8e9e'||
   ledger.targetSha!=='56a3d9d7420709714a45dac37aeab74d055f4265'||
   ledger.status!=='RECOVERY_REQUIRED'||ledger.firstFail!=='BACKED_UP')
   return unknown('C3160_LEDGER_IDENTITY_OR_PHASE_DRIFT');
  const files=snapshot.controllerFiles;
  if(snapshot.controllerSourceSha!==ledger.installedShaBefore||!files||
   typeof files!=='object'||Array.isArray(files)||
   Object.keys(files).length<1||Object.keys(files).length>160)
   return unknown('C3160_SNAPSHOT_HOST_INVALID');
  if(backlog.schema!=='ZGMINI_PC_BACKLOG_V1'||backlog.requestId!==C3160_ID||
   !Array.isArray(backlog.windows)||backlog.windows.length<1||
   backlog.windows.length>64||!backlog.replays||
   typeof backlog.replays!=='object'||Array.isArray(backlog.replays))
   return unknown('C3160_BACKLOG_INVALID');
  let backupFilesVerified=true,liveFilesVerified=true;
  for(const [p,d] of Object.entries(files)){
   if(!/^(?:controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)||
    !/^[a-f0-9]{64}$/.test(d))return unknown('C3160_SNAPSHOT_FILES_INVALID');
   const check=f=>{const x=exact(f,2097152),y=exact(f,2097152);
    return x.equals(y)&&hash(x)===d;};
   if(!check(path.join(backup,'snapshot',p)))backupFilesVerified=false;
   if(!check(path.join(controlRoot,p)))liveFilesVerified=false;
  }
  const ownerMarkerMatches=Number.isSafeInteger(owner.pid)&&owner.pid>0&&
   /^[a-f0-9-]{36}$/i.test(owner.nonce??'')&&
   marker.requestOwnerPid===owner.pid&&marker.nonce===owner.nonce;
  let protectionDifference='UNVERIFIED',writerConfigSha256=null;
  try{const live=protectedProbe();
   protectionDifference=classify2960ProtectionDifference(baseline,live);
   const h=live?.files?.['config.json'];
   writerConfigSha256=/^[a-f0-9]{64}$/.test(h??'')?h:null;
  }catch{}
  const pid=ownerMarkerMatches?pidProbe(owner.pid):null;
  return {requestId:C3160_ID,status:'READ_ONLY_OBSERVED',
   code:'C3160_EXACT_BACKED_UP_CAS',
   ledgerStatus:ledger.status,ledgerFirstFail:ledger.firstFail,
   ownerMarkerMatches,ownerPidObservation:pid===false?'PID_NOT_PRESENT':
    pid===true?'PID_PRESENT_IDENTITY_UNVERIFIED':'UNKNOWN',
   snapshotHostSameAsCurrent:a.snapshotHost.equals(a.currentHost),
   backupFilesVerified,liveFilesVerified,protectionDifference,writerConfigSha256,
   backlog:{windows:backlog.windows.length,
    openWindows:backlog.windows.filter(w=>w?.resumedAt===null).length,
    replayCount:Object.keys(backlog.replays).length},
   digests:{ledgerSha256:hash(a.ledger),ownerSha256:hash(a.owner),
    markerSha256:hash(a.marker),snapshotHostSha256:hash(a.snapshotHost),
    protectionSha256:hash(a.protection),backlogSha256:hash(a.backlog),
    currentHostSha256:hash(a.currentHost)},
   recoveryEligible:false,operationalWrites:0,providerCalls:0,d1Writes:0};
 }catch{return unknown('C3160_ORIGINAL_FILES_UNAVAILABLE');}
}

// Fixed #3160 ENOENT preflight: observe only approved non-secret file presence,
// checkout commit proof and recovery claim. Never call recovery, modify a lease,
// or infer that this Actions runner is an independent Windows operator.
export function inspect3160RollbackPreflightReadonly({
 checkoutRoot='E:/ZGmini/projects/zgmini-pc-control',
 maintenanceRoot='E:/ZGmini/automation/pc-maintenance',
 read=fs.readFileSync,stat=fs.lstatSync,list=fs.readdirSync,
 gitCheck=(cwd,rel)=>spawnSync('git',['show','HEAD:'+rel],{
  cwd,encoding:null,windowsHide:true,timeout:12000,maxBuffer:32768}),
 gitAvailable=()=>spawnSync('git',['--version'],{
  encoding:'utf8',windowsHide:true,timeout:8000,maxBuffer:1024})
}={}){
 const rel='approvals/maintenance-recoveries/'+C3160_ID+'.rollback.json';
 const states=['PRESENT','ABSENT','UNVERIFIED','UNSAFE'];
 const fixedFile=(p,cap=32768)=>{
  try{
   const st=stat(p);
   if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>cap)
    return {state:'UNSAFE',bytes:null};
   const a=read(p),b=read(p);
   if(!Buffer.isBuffer(a)||!Buffer.isBuffer(b)||a.length!==st.size||!a.equals(b))
    return {state:'UNVERIFIED',bytes:null};
   return {state:'PRESENT',bytes:a};
  }catch(e){return {state:e?.code==='ENOENT'?'ABSENT':'UNVERIFIED',bytes:null};}
 };
 const dirState=p=>{
  try{const x=stat(p);return x.isDirectory()&&!x.isSymbolicLink()?'PRESENT':'UNSAFE';}
  catch(e){return e?.code==='ENOENT'?'ABSENT':'UNVERIFIED';}
 };
 const approval=fixedFile(path.join(checkoutRoot,rel),8192);
 const approvedPackage=fixedFile(path.join(maintenanceRoot,'approved',C3160_ID+'.json'),131072);
 const claim=dirState(path.join(maintenanceRoot,'leases/controller-recovery'));
 let approvalIdentity='UNVERIFIED';
 if(approval.state==='ABSENT')approvalIdentity='MISSING';
 if(approval.bytes){
  try{
   const a=JSON.parse(approval.bytes.toString('utf8'));
   approvalIdentity=a.schema==='ZGMINI_PC_ROLLBACK_APPROVAL_V1'&&a.approved===true&&
    a.requestId===C3160_ID&&
    a.sourceSha==='a19ce199142d64b0aa6de800f1c2c6d9b07c141c'&&
    a.ledgerSha256==='9359ea893172168cc96c67990310f2b9f87141ea6765571abbdc8f73a3444c71'
    ?'EXPECTED_IDENTITY':'IDENTITY_DRIFT';
  }catch{approvalIdentity='INVALID_JSON';}
 }
 let gitAvailableState='UNVERIFIED',checkoutHeadApproval='UNVERIFIED';
 try{
  const g=gitAvailable();
  gitAvailableState=g?.error?.code==='ENOENT'?'ABSENT':
   g?.status===0?'AVAILABLE':'UNVERIFIED';
  if(gitAvailableState==='AVAILABLE'){
   const head=gitCheck(checkoutRoot,rel);
   checkoutHeadApproval=head?.status===0&&Buffer.isBuffer(head.stdout)?
    approval.bytes?.equals(head.stdout)===true?'MATCHES_LOCAL_APPROVAL':
     'HEAD_PRESENT_BUT_DIFFERS':
    head?.error?.code==='ENOENT'?'GIT_EXECUTABLE_ABSENT':
     'NOT_READABLE_FROM_HEAD';
  }
 }catch{}
 const tool=fixedFile(path.join(checkoutRoot,'tools/controller-rollback-recovery.mjs'),2097152);
 let toolHashMatch=null;
 if(tool.bytes)toolHashMatch=createHash('sha256').update(tool.bytes).digest('hex')===
  '414064c4853d674b3aea078158342ad854722fb03864fa8fd214a2f974dcf677';
 let recoveryRecordCount=null;
 try{
  const names=list(path.join(maintenanceRoot,'recovery'));
  if(Array.isArray(names)&&names.length<=3000)
   recoveryRecordCount=names.filter(x=>
    x.startsWith(C3160_ID+'-rollback-')&&
    /^[a-z0-9-]+\.json$/.test(x)).length;
 }catch{}
 const localApproval=states.includes(approval.state)?approval.state:'UNVERIFIED';
 const localApprovedPackage=states.includes(approvedPackage.state)?approvedPackage.state:'UNVERIFIED';
 return {schema:'ZGMINI_C3160_OPERATOR_PREFLIGHT_READONLY_V1',
  requestId:C3160_ID,status:'READ_ONLY_OBSERVED',
  localApproval,approvalIdentity,localApprovedPackage,
  gitAvailable:gitAvailableState,checkoutHeadApproval,
  localRecoveryTool:tool.state,localRecoveryToolShaVerified:toolHashMatch,
  recoveryClaim:claim,recoveryRecordCount,
  // No conclusion about human operator identity or safe rollback execution.
  recoveryEligible:false,operationalWrites:0,providerCalls:0,d1Writes:0};
}

// Fixed read-only HTTP request log projection. The source module is the
// already-tested Controller A adapter, loaded from the exact Git checkout.
// No caller input, secrets, URLs, query paths, or raw log lines are returned.
const HTTP_OBSERVATION_ROOT='E:/ZGmini/data';
const HOST=/^(?=.{4,180}$)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;
const HTTP_CODE=/^(?:[1-5][0-9]{2}|NETWORK_ERROR|PROVIDER_QUOTA_GUARD)$/;
const HOST_STATE=new Set(['normal','failed','unknown']);
const HOST_REASON=new Set([
 'NOT_REPEATED','ESTIMATED_CADENCE_OVERDUE','NO_VERIFIED_SCHEDULE_OVER_36H',
 'LAST_HTTP_ERROR','QUOTA_OR_UNCLASSIFIED','RECENT_2XX',
 'RECENT_2XX_CADENCE_UNVERIFIED','MONTHLY_BFS_2XX_IN_OBSERVED_WINDOW',
 'EVIDENCE_UNKNOWN']);
const safeIso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))
 ?new Date(v).toISOString():null;
const unknownHostEvidence=code=>({status:'STATE_UNKNOWN',code,
 source:'PC_COLLECTION_EVENTS_FETCH_WRAPPER',monitoredCount:null,
 rosterComplete:false,http:null,hosts:[],providerCalls:0,operationalWrites:0,d1Writes:0});
export function projectObservedProviderHosts(raw){
 if(!raw||raw.source!=='PC_COLLECTION_EVENTS_FETCH_WRAPPER'||
  raw.scope!=='FIXED_LOCAL_JSONL_ONLY'||
  !Number.isSafeInteger(raw.monitoredHostCount)||raw.monitoredHostCount<0||
  !Number.isSafeInteger(raw.monitoredHostsReturned)||
  raw.monitoredHostsReturned<0||raw.monitoredHostsReturned>64||
  !Array.isArray(raw.hosts)||raw.hosts.length>64)
  return unknownHostEvidence('OBSERVED_HOST_INPUT_INVALID');
 const rows=raw.hosts.filter(x=>x?.monitored===true);
 const seen=new Set(),hosts=[];
 for(const x of rows){
  if(!HOST.test(x.host??'')||seen.has(x.host)||
    !HOST_STATE.has(x.monitoringState)||!HOST_REASON.has(x.reason)||
    !x.lastRunStatuses||typeof x.lastRunStatuses!=='object'||
    Object.keys(x.lastRunStatuses).length>20||
    Object.entries(x.lastRunStatuses).some(([k,v])=>!HTTP_CODE.test(k)||
      !Number.isSafeInteger(v)||v<0)||
    (x.lastAttemptAt!==null&&!safeIso(x.lastAttemptAt))||
    (x.last2xxRunAt!==null&&!safeIso(x.last2xxRunAt)))
    return unknownHostEvidence('OBSERVED_HOST_ITEM_INVALID');
  seen.add(x.host);
  hosts.push({host:x.host,monitoringState:x.monitoringState,reason:x.reason,
   lastAttemptAt:safeIso(x.lastAttemptAt),last2xxRunAt:safeIso(x.last2xxRunAt),
   lastRunStatuses:Object.fromEntries(Object.entries(x.lastRunStatuses).sort())});
 }
 hosts.sort((a,b)=>a.host.localeCompare(b.host));
 // Omitted one-off hosts do not make the repeating cohort incomplete:
 // only omission of a monitored host prevents an exact monitored roster.
 const complete=rows.length===raw.monitoredHostsReturned&&
  rows.length===raw.monitoredHostCount;
 const counts={normal:hosts.filter(x=>x.monitoringState==='normal').length,
  failed:hosts.filter(x=>x.monitoringState==='failed').length,
  unknown:hosts.filter(x=>x.monitoringState==='unknown').length,total:hosts.length};
 const consistent=raw.http?.normal===counts.normal&&raw.http?.failed===counts.failed&&
  raw.http?.unknown===counts.unknown&&raw.http?.total===raw.monitoredHostCount;
 return {status:complete&&consistent&&raw.status==='PASS'?'PASS':'STATE_UNKNOWN',
  code:complete&&consistent?'OBSERVED_HTTP_COHORT_READBACK':'OBSERVED_HTTP_COHORT_PARTIAL',
  source:'PC_COLLECTION_EVENTS_FETCH_WRAPPER',
  scope:'OBSERVED_REPEATED_HTTP_HOSTS_NOT_APPROVED_API_ENDPOINTS',
  observedAt:safeIso(raw.now),windowDays:raw.windowDays===14?14:null,
  monitoredCount:raw.monitoredHostCount,rosterComplete:complete&&consistent,
  http:consistent?counts:null,hosts,
  sourceCoverage:raw.status==='PASS'?'PASS':'PARTIAL_OR_UNKNOWN',
  providerCalls:0,operationalWrites:0,d1Writes:0};
}
export function classifyHttpProviderReadback(observedHttpHostRoster,targetEndpointStatus){
 const observed=observedHttpHostRoster.status==='PASS'&&targetEndpointStatus.status==='OBSERVED';
 return {status:observed?'PASS':'PARTIAL',code:observed?'HTTP_PROVIDER_STATUS_OBSERVED':'HTTP_PROVIDER_STATUS_PARTIAL',observedHttpHostRoster,targetEndpointStatus};
}
// #5186: fixed, status-only verification of the original durable A receipt.
// Do not disclose receipt bytes, digests, paths, arbitrary codes or inventory data.
// Existing Windows ACL pin and filesystem access are mandatory; never change them.
const REQUEST5186='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-a2e51f90-6c34-4a82-9b17-3d05f82c614e","chatId":"provider-health-audit-20261202","operation":"source-inventory-runtime-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
const REQUEST5187='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-b3f62a01-7d45-4b93-8c28-4e16a93d725f","chatId":"provider-health-audit-20261202","operation":"release-calendar-runtime-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
// Closed internal case list; no user-controlled issue number, filename or digest.
const CASE5186=Object.freeze({issue:5186,request:REQUEST5186,code:'SOURCE_INVENTORY_STORED_READONLY'});
const CASE5187=Object.freeze({issue:5187,request:REQUEST5187,code:'RELEASE_CALENDAR_SOURCE_INVENTORY_READONLY'});
const REQUEST5188='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-c4073b12-8e56-4ca4-9d39-5f27b04e836a","chatId":"provider-health-audit-20261202","operation":"alpaca-quota-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
const CASE5188=Object.freeze({issue:5188,request:REQUEST5188,expectedStatus:'BLOCKED',code:'PROVIDER_REMOVED_ALPACA_REQUEST_DENIED'});
const REQUEST5189='{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-health-d5184c23-9f67-4db5-8e40-6a38c15f947b","chatId":"provider-health-audit-20261202","operation":"employment-r6-collection-evidence-readonly","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"d08933c466732867ebd81ac1929969366beb9133"}';
const CASE5189=Object.freeze({issue:5189,request:REQUEST5189,code:'R6_DOL_BED_STORED_EVIDENCE_READONLY'});
const receiptResult=(spec,status,suffix)=>({status,code:'INDEPENDENT_'+spec.issue+'_'+suffix,
 originalIssueNumber:spec.issue,executionAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0});
function projectFixedIndependentReceipt(raw,spec){
 const unknown=receiptResult(spec,'STATE_UNKNOWN','RECEIPT_UNVERIFIED');
 if(!raw||raw.schema!=='ZGMINI_INDEPENDENT_JOB_RECEIPT_V1'||raw.issueNumber!==spec.issue||
  raw.grade!=='A'||raw.bodyDigest!==createHash('sha256').update(spec.request).digest('hex')||
  raw.executionRoute!=='INDEPENDENT_WATCHDOG'||raw.resumeAllowed!==false||
  raw.reportPublished!==true||!safeIso(raw.at))return unknown;
 const expectedStatus=spec.expectedStatus??'PASS';
 if(raw.status!==expectedStatus||raw.code!==spec.code)
  return receiptResult(spec,'STATE_UNKNOWN',expectedStatus==='BLOCKED'?'POLICY_DENIAL_UNVERIFIED':'TERMINAL_PASS_UNVERIFIED');
 if(expectedStatus==='BLOCKED')return {...receiptResult(spec,'PASS','POLICY_DENIAL_VERIFIED'),
  requestIdentityVerified:true,originalStatus:'BLOCKED',policyDenialVerified:true,publicationVerified:true};
 return {...receiptResult(spec,'PASS','RECEIPT_VERIFIED'),
  requestIdentityVerified:true,terminalPassVerified:true,publicationVerified:true};
}
export function project5186IndependentReceipt(raw){return projectFixedIndependentReceipt(raw,CASE5186);}
export function project5187IndependentReceipt(raw){return projectFixedIndependentReceipt(raw,CASE5187);}
export function project5189IndependentReceipt(raw){return projectFixedIndependentReceipt(raw,CASE5189);}
// Historical classifications are fixed to the original read-only implementation.
const HISTORICAL5188_CLASSES=Object.freeze({
 ALPACA_BASE_UNAVAILABLE:'LOCAL_BASE_UNAVAILABLE',
 ALPACA_BASE_UNVERIFIED:'LOCAL_BASE_UNVERIFIED',
 ALPACA_LEDGER_ABSENT:'LOCAL_LEDGER_ABSENT',
 ALPACA_LEDGER_UNREADABLE:'LOCAL_LEDGER_UNREADABLE',
 ALPACA_LEDGER_UNSAFE_FILE:'LOCAL_LEDGER_UNSAFE',
 ALPACA_LEDGER_SIZE_INVALID:'LOCAL_LEDGER_INVALID',
 ALPACA_LEDGER_CHANGED_DURING_READ:'LOCAL_LEDGER_UNSTABLE',
 ALPACA_LEDGER_SHORT_READ:'LOCAL_LEDGER_UNSTABLE',
 ALPACA_LEDGER_INVALID:'LOCAL_LEDGER_INVALID',
 ALPACA_CLOCK_INVALID:'LOCAL_CLOCK_INVALID',
 ALPACA_CLOCK_DRIFT:'LOCAL_CLOCK_DRIFT'
});
export function project5188IndependentReceipt(raw,ledger=null){
 const proof=projectFixedIndependentReceipt(raw,CASE5188);
 if(proof.code!=='INDEPENDENT_5188_POLICY_DENIAL_UNVERIFIED')return proof;
 if(raw.status!=='BLOCKED'||Date.parse(raw.at)>=Date.parse('2026-12-01T16:45:52Z'))return proof;
 if(!Object.hasOwn(HISTORICAL5188_CLASSES,raw.code))return proof;
 const request=JSON.parse(REQUEST5188),report=ledger?.report;
 const bound=ledger?.payloadSha===createHash('sha256').update(REQUEST5188).digest('hex')&&
  report?.schema==='ZGMINI_PC_RESULT_V1'&&report.requestId===request.requestId&&report.chatId===request.chatId&&
  report.operation===request.operation&&report.sourceRepository===request.sourceRepository&&
  report.requestedSourceSha===request.sourceSha&&report.sourceBranch===request.sourceBranch&&
  report.controlRepository==='ansqhd5774-Choi/zgmini-pc-control'&&
  /^[a-f0-9]{40}$/.test(report.controlSourceSha??'')&&
  /^run-905188-1-seat-[1-6]$/.test(report.jobId??'')&&
  report.status===raw.status&&report.code===raw.code&&report.operationalWrites===0&&
  report.providerCalls===0&&report.d1Writes===0&&
  safeIso(report.startedAt)&&safeIso(report.finishedAt)&&
  Date.parse(report.startedAt)<=Date.parse(report.finishedAt)&&Date.parse(report.finishedAt)<=Date.parse(raw.at);
 if(!bound)return {...proof,requestIdentityVerified:true,originalStatus:'BLOCKED',publicationVerified:true,
  historicalClass:HISTORICAL5188_CLASSES[raw.code],historicalLedgerVerified:false};
 return {...receiptResult(CASE5188,'PASS','HISTORICAL_BLOCK_VERIFIED'),
  requestIdentityVerified:true,originalStatus:'BLOCKED',publicationVerified:true,
  historicalClass:HISTORICAL5188_CLASSES[raw.code],historicalLedgerVerified:true,
  historicalControlSourceSha:report.controlSourceSha,policyDenialVerified:false};
}
export function inspect5186IndependentReceiptReadonly(){return inspectFixedIndependentReceiptReadonly(CASE5186);}
export function inspect5187IndependentReceiptReadonly(){return inspectFixedIndependentReceiptReadonly(CASE5187);}
export function inspect5188IndependentReceiptReadonly(){return inspectFixedIndependentReceiptReadonly(CASE5188);}
export function inspect5189IndependentReceiptReadonly(){return inspectFixedIndependentReceiptReadonly(CASE5189);}
function inspectFixedIndependentReceiptReadonly(spec){
 const unknown=receiptResult(spec,'STATE_UNKNOWN','RECEIPT_UNVERIFIED');
 if(process.platform!=='win32')return unknown;
 try{
  const home=path.resolve('E:/ZGmini/automation/pc-watchdog');
  const canonical=p=>path.normalize(p).toLowerCase();
  for(let p=home;;){
   const st=fs.lstatSync(p);
   if(!st.isDirectory()||st.isSymbolicLink()||canonical(fs.realpathSync(p))!==canonical(p))return unknown;
   const parent=path.dirname(p);if(parent===p)break;p=parent;
  }
  const read=(file,root,maxBytes)=>{
   const before=fs.lstatSync(file);
   if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1)return null;
   const observed=readFixedReadonlyBytes(file,{verifiedRoot:root,minBytes:1,maxBytes});
   const after=fs.lstatSync(file);
   if(!observed.ok||!after.isFile()||after.isSymbolicLink()||after.nlink!==1||
    before.ino!==after.ino||before.dev!==after.dev||before.size!==after.size||
    before.mtimeMs!==after.mtimeMs||before.ctimeMs!==after.ctimeMs)return null;
   return observed.bytes;
  };
  const install=path.join(home,'INSTALL.json');
  const installed=read(install,home,131072);
  if(!installed)return unknown;
  const policy=JSON.parse(installed.toString('utf8')).independentCasPolicy;
  if(policy?.schema!=='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1'||
   policy.scope!=='INDEPENDENT_CAS_READONLY_V1'||policy.enabled!==true||
   policy.repository!=='ansqhd5774-Choi/zgmini-pc-control'||policy.repositoryId!==1442936296||
   policy.ownerId!==327938088||!/^[a-f0-9]{64}$/.test(policy.receiptPathAclSha256??''))return unknown;
  const root=path.resolve(trustedReceiptDirectory(policy));
  if(canonical(root)!==canonical(path.join(home,'independent-cas-receipts'))||
   canonical(fs.realpathSync(root))!==canonical(root))return unknown;
  const file=path.join(root,'independent-job-'+spec.issue+'.json');
  const first=read(file,root,16384),second=read(file,root,16384);
  const finalInstall=read(install,home,131072);
  if(!first||!second||!first.equals(second)||!finalInstall||!installed.equals(finalInstall)||
   path.resolve(trustedReceiptDirectory(policy))!==root)return unknown;
  const raw=JSON.parse(first.toString('utf8'));
  if(spec!==CASE5188)return projectFixedIndependentReceipt(raw,spec);
  const preliminary=project5188IndependentReceipt(raw);
  if(preliminary.historicalLedgerVerified!==false)return preliminary;
  // Read only the fixed original ledger through the same bounded reader.
  // Never follow aliases, and never publish ledger content.
  try{
   const control=path.resolve('E:/ZGmini/automation/pc-control'),ledgerRoot=path.join(control,'ledger');
   for(const dir of [control,ledgerRoot]){
    const st=fs.lstatSync(dir);
    if(!st.isDirectory()||st.isSymbolicLink()||canonical(fs.realpathSync(dir))!==canonical(dir))return preliminary;
   }
   const ledgerFile=path.join(ledgerRoot,JSON.parse(REQUEST5188).requestId+'.json');
   const a=read(ledgerFile,ledgerRoot,1048576),b=read(ledgerFile,ledgerRoot,1048576);
   const last=read(file,root,16384),lastInstall=read(install,home,131072);
   if(!a||!b||!a.equals(b)||!last||!last.equals(first)||!lastInstall||!lastInstall.equals(installed)||
    path.resolve(trustedReceiptDirectory(policy))!==root)return preliminary;
   return project5188IndependentReceipt(raw,JSON.parse(a.toString('utf8')));
  }catch{return preliminary;}
 }catch{return unknown;}
}


// Fixed #6128-only readback. Request IDs, issue numbers, paths and all expected
// digests are constants; callers cannot choose a file, identity or operation.
// This reader never dispatches an operation and never mutates the local receipt.
export function project6128RefreshReadback({casClaim=null,casResult=null,maintenanceLedger=null,
 installJournal=null,receiverStatus=null}={}){
 const safeCode=v=>typeof v==='string'&&/^[A-Z0-9_]{1,80}$/.test(v)?v:'UNVERIFIED';
 const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
 const casUnknown={status:'STATE_UNKNOWN',code:'CAS_TERMINAL_NOT_VERIFIED',
  claimState:'UNVERIFIED',observedAt:null,executionAuthorized:false};
 let watchdogCas=casUnknown;
 if(casClaim&&casClaim.schema==='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'&&
  casClaim.requestId===WATCHDOG_6128_CAS_REQUEST&&casClaim.issueNumber===WATCHDOG_6128_CAS_ISSUE&&
  casClaim.status==='RUNNING'&&casClaim.code==='REQUEST_CLAIMED'&&
  casClaim.executionAuthorized===false&&date(casClaim.at)){
  watchdogCas={status:'RUNNING',code:'REQUEST_CLAIMED',claimState:'CLAIMED',
   observedAt:date(casClaim.at),executionAuthorized:false};
  if(casResult&&casResult.schema==='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'&&
   casResult.requestId===WATCHDOG_6128_CAS_REQUEST&&casResult.issueNumber===WATCHDOG_6128_CAS_ISSUE&&
   ['PASS','UNKNOWN','BLOCKED'].includes(casResult.status)&&
   safeCode(casResult.code)!=='UNVERIFIED'&&casResult.executionAuthorized===false&&date(casResult.at)){
   const validPass=casResult.status!=='PASS'||casResult.code==='READONLY_CAS_OBSERVED';
   watchdogCas=validPass?{status:casResult.status,code:casResult.code,claimState:'CLAIMED',
    observedAt:date(casResult.at),executionAuthorized:false}:
    {...casUnknown,claimState:'CLAIMED',code:'CAS_PASS_CODE_MISMATCH'};
  }
 }else if(casClaim===null&&casResult===null){
  watchdogCas={status:'NOT_CLAIMED',code:'CAS_RECEIPT_ABSENT',claimState:'ABSENT',
   observedAt:null,executionAuthorized:false};
 }else{
  watchdogCas={...casUnknown,code:'CAS_RECEIPT_IDENTITY_OR_SHAPE_INVALID'};
 }
 let maintenanceRequest={status:'NOT_CLAIMED',code:'MAINTENANCE_LEDGER_ABSENT',
  progressReceiptStatus:'NOT_RECORDED',resultStatus:null,resultCode:null,
  watchdogStage:null,createdAt:null,completedAt:null};
 if(maintenanceLedger){
  const valid=maintenanceLedger.schema==='ZGMINI_PC_MAINTENANCE_LEDGER_V1'&&
   maintenanceLedger.requestId===MAINTENANCE_6128_REQUEST&&
   maintenanceLedger.issueNumber===MAINTENANCE_6128_ISSUE&&
   maintenanceLedger.actor==='ansqhd5774-Choi'&&
   maintenanceLedger.bodyDigest===MAINTENANCE_6128_BODY_SHA256&&
   maintenanceLedger.fingerprint===MAINTENANCE_6128_FINGERPRINT&&
   maintenanceLedger.targetControllerSha===null&&
   maintenanceLedger.targetWatchdogSourceSha===MAINTENANCE_6128_SOURCE_SHA&&
   maintenanceLedger.watchdogManifestSha256===MAINTENANCE_6128_MANIFEST_SHA256&&
   ['RUNNING','SUCCEEDED','FAILED','BLOCKED','UNKNOWN'].includes(maintenanceLedger.status)&&
   date(maintenanceLedger.createdAt);
  if(valid){
   const result=maintenanceLedger.result;
   const validRunning=maintenanceLedger.status==='RUNNING'&&result===null;
   const validTerminal=maintenanceLedger.status!=='RUNNING'&&result?.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&
    result.requestId===MAINTENANCE_6128_REQUEST&&result.status===maintenanceLedger.status&&
    result.targetWatchdogSourceSha===MAINTENANCE_6128_SOURCE_SHA&&
    result.watchdogManifestSha256===MAINTENANCE_6128_MANIFEST_SHA256&&
    safeCode(result.code)!=='UNVERIFIED';
   if(validRunning||validTerminal){
    maintenanceRequest={
     status:maintenanceLedger.status,code:validTerminal?safeCode(result.code):'REQUEST_CLAIMED',
     progressReceiptStatus:['POSTED','UNCONFIRMED'].includes(maintenanceLedger.progressReceiptStatus)?
      maintenanceLedger.progressReceiptStatus:'NOT_RECORDED',
     resultStatus:validTerminal?result.status:null,
     resultCode:validTerminal?safeCode(result.code):null,
     watchdogStage:validTerminal&&typeof result.watchdogStage==='string'&&
      /^[A-Z][A-Z0-9_]{0,79}$/.test(result.watchdogStage)?result.watchdogStage:null,
     createdAt:date(maintenanceLedger.createdAt),
     completedAt:validTerminal?date(maintenanceLedger.completedAt):null
    };
   }else maintenanceRequest={...maintenanceRequest,status:'STATE_UNKNOWN',code:'MAINTENANCE_LEDGER_RESULT_INVALID'};
  }else maintenanceRequest={...maintenanceRequest,status:'STATE_UNKNOWN',code:'MAINTENANCE_LEDGER_IDENTITY_INVALID'};
 }
 let installJournalState={status:'ABSENT',code:'INSTALL_JOURNAL_ABSENT',stage:null,at:null};
 if(installJournal){
  const valid=installJournal.requestId===MAINTENANCE_6128_REQUEST&&
   installJournal.sourceSha===MAINTENANCE_6128_SOURCE_SHA&&
   typeof installJournal.status==='string'&&safeCode(installJournal.code)!=='UNVERIFIED';
  if(valid&&installJournal.status==='RUNNING'){
   installJournalState={status:'RUNNING',code:safeCode(installJournal.code),stage:null,at:null};
  }else if(valid&&installJournal.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&
   ['PASS','ROLLED_BACK','STATE_UNKNOWN'].includes(installJournal.status)&&
   date(installJournal.at)&&typeof installJournal.stage==='string'&&
   /^[A-Z][A-Z0-9_]{0,79}$/.test(installJournal.stage)){
   const mapped=installJournal.status==='PASS'&&
    installJournal.code==='INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED'&&
    installJournal.stage==='HEALTHY_AFTER_RELEASE'?'SUCCEEDED':
    installJournal.status==='ROLLED_BACK'?'ROLLED_BACK':'UNKNOWN';
   installJournalState={status:mapped,code:safeCode(installJournal.code),
    stage:installJournal.stage,at:date(installJournal.at)};
  }else installJournalState={status:'STATE_UNKNOWN',code:'INSTALL_JOURNAL_IDENTITY_OR_SHAPE_INVALID',stage:null,at:null};
 }
 let receiverPoll={status:'UNAVAILABLE',code:'RECEIVER_STATUS_ABSENT',at:null,requestResult:null};
 if(receiverStatus){
  const at=date(receiverStatus.at);
  if(at&&typeof receiverStatus.status==='string'&&
   ['LISTENING','POLL_WAIT','PUBLIC_SOURCE_ONLY'].includes(receiverStatus.status)&&
   Array.isArray(receiverStatus.results)&&receiverStatus.results.length<=1000){
   const match=receiverStatus.results.filter(x=>x?.issueNumber===MAINTENANCE_6128_ISSUE);
   const r=match.length===1?match[0]:null;
   receiverPoll={status:receiverStatus.status,code:'RECEIVER_STATUS_READ',
    at,requestResult:r&&['RUNNING','QUEUED','BLOCKED','UNKNOWN','SUCCEEDED','FAILED'].includes(r.status)&&
     safeCode(r.code)!=='UNVERIFIED'?{status:r.status,code:safeCode(r.code),
      executionStarted:r.executionStarted===true?true:r.executionStarted===false?false:null}:null};
  }else receiverPoll={status:'STATE_UNKNOWN',code:'RECEIVER_STATUS_SHAPE_INVALID',at:null,requestResult:null};
 }
 return {schema:'ZGMINI_PC_6128_READONLY_RECEIPT_V1',status:'READ_ONLY_OBSERVED',
  code:'6128_FIXED_LOCAL_RECEIPTS_PROJECTED',watchdogCas,maintenanceRequest,
  installJournal:installJournalState,receiverPoll,
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0};
}
export function inspect6128RefreshReadbackReadonly({watchdogRoot='E:/ZGmini/automation/pc-watchdog',
 maintenanceRoot='E:/ZGmini/automation/pc-maintenance',io=fs}={}){
 const unknown=code=>({schema:'ZGMINI_PC_6128_READONLY_RECEIPT_V1',status:'STATE_UNKNOWN',code,
  watchdogCas:{status:'STATE_UNKNOWN',code:'UNVERIFIED',claimState:'UNVERIFIED',observedAt:null,executionAuthorized:false},
  maintenanceRequest:{status:'STATE_UNKNOWN',code:'UNVERIFIED',progressReceiptStatus:'UNVERIFIED'},
  installJournal:{status:'STATE_UNKNOWN',code:'UNVERIFIED',stage:null,at:null},
  receiverPoll:{status:'STATE_UNKNOWN',code:'UNVERIFIED',at:null,requestResult:null},
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0});
 if(process.platform!=='win32')return unknown('NOT_WINDOWS_HOST');
 try{
  const canonical=p=>path.normalize(p).toLowerCase();
  const verifyTree=root=>{
   const resolved=path.resolve(root);
   if(canonical(resolved)!==canonical(root))throw Error('ROOT_NOT_CANONICAL');
   for(let p=resolved;;p=path.dirname(p)){
    const st=io.lstatSync(p);
    if(!st.isDirectory()||st.isSymbolicLink()||canonical(io.realpathSync(p))!==canonical(p))
     throw Error('ROOT_PATH_UNTRUSTED');
    const parent=path.dirname(p);if(parent===p)break;
   }
   return resolved;
  };
  const safeRead=(file,root,maxBytes)=>{
   try{
    const before=io.lstatSync(file);
    if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||before.size<1||before.size>maxBytes)return {state:'UNVERIFIED',bytes:null};
    const observed=readFixedReadonlyBytes(file,{verifiedRoot:root,minBytes:1,maxBytes});
    const after=io.lstatSync(file);
    if(!observed.ok||!after.isFile()||after.isSymbolicLink()||after.nlink!==1||
     before.ino!==after.ino||before.dev!==after.dev||before.size!==after.size||
     before.mtimeMs!==after.mtimeMs||before.ctimeMs!==after.ctimeMs||observed.bytes.length!==before.size)
     return {state:'UNVERIFIED',bytes:null};
    return {state:'READ',bytes:observed.bytes};
   }catch(e){return {state:e?.code==='ENOENT'?'ABSENT':'UNVERIFIED',bytes:null};}
  };
  const stableRead=(file,root,maxBytes)=>{
   const one=safeRead(file,root,maxBytes),two=safeRead(file,root,maxBytes);
   if(one.state!==two.state)return {state:'UNVERIFIED',bytes:null};
   if(one.state!=='READ')return one;
   return one.bytes.equals(two.bytes)?one:{state:'UNVERIFIED',bytes:null};
  };
  const home=verifyTree(watchdogRoot),maintenance=verifyTree(maintenanceRoot);
  const watchInstallPath=path.join(home,'INSTALL.json');
  const watchInstall=stableRead(watchInstallPath,home,131072);
  if(watchInstall.state!=='READ')return unknown('WATCHDOG_INSTALL_MANIFEST_UNREADABLE');
  const watchManifest=JSON.parse(watchInstall.bytes.toString('utf8'));
  const policy=watchManifest?.independentCasPolicy;
  if(policy?.schema!=='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1'||policy.scope!=='INDEPENDENT_CAS_READONLY_V1'||
   policy.enabled!==true||policy.repository!=='ansqhd5774-Choi/zgmini-pc-control'||
   policy.repositoryId!==1442936296||policy.ownerId!==327938088||
   !/^[a-f0-9]{64}$/.test(policy.receiptPathAclSha256??''))return unknown('WATCHDOG_CAS_POLICY_UNVERIFIED');
  const receiptRoot=path.resolve(trustedReceiptDirectory(policy));
  if(canonical(receiptRoot)!==canonical(path.join(home,'independent-cas-receipts'))||
   canonical(io.realpathSync(receiptRoot))!==canonical(receiptRoot))return unknown('WATCHDOG_RECEIPT_ROOT_UNTRUSTED');
  const receiptRootStat=io.lstatSync(receiptRoot);
  if(!receiptRootStat.isDirectory()||receiptRootStat.isSymbolicLink())return unknown('WATCHDOG_RECEIPT_ROOT_UNTRUSTED');
  const casClaimPath=path.join(receiptRoot,WATCHDOG_6128_CAS_REQUEST+'.json');
  const casResultPath=path.join(receiptRoot,WATCHDOG_6128_CAS_REQUEST+'.result.json');
  const casClaimRead=stableRead(casClaimPath,receiptRoot,16384);
  const casResultRead=stableRead(casResultPath,receiptRoot,16384);
  const parseOptional=(v)=>v.state==='READ'?JSON.parse(v.bytes.toString('utf8')):null;
  const maintenanceManifestPath=path.join(maintenance,'MAINTENANCE_INSTALL.json');
  const maintenanceManifestRead=stableRead(maintenanceManifestPath,maintenance,131072);
  if(maintenanceManifestRead.state!=='READ'||
   createHash('sha256').update(maintenanceManifestRead.bytes).digest('hex')!==WATCHDOG_6128_CAS_MANIFEST_SHA256)
   return unknown('MAINTENANCE_MANIFEST_PIN_MISMATCH');
  const maintenanceManifest=JSON.parse(maintenanceManifestRead.bytes.toString('utf8'));
  if(maintenanceManifest?.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||
   maintenanceManifest.sourceSha!=='166b93e983d47fd8f3266b2a6bb4ea61ce43a7b3')
   return unknown('MAINTENANCE_MANIFEST_IDENTITY_MISMATCH');
  const ledgerName=createHash('sha256').update(MAINTENANCE_6128_REQUEST).digest('hex')+'.json';
  const ledgerPath=path.join(maintenance,'requests',ledgerName);
  const ledgerRoot=path.join(maintenance,'requests');
  const ledgerRootStatus=verifyTree(ledgerRoot);
  const ledgerRead=stableRead(ledgerPath,ledgerRootStatus,131072);
  const journalPath=path.join(home,'independent-cas-install-'+MAINTENANCE_6128_REQUEST+'.json');
  const journalRead=stableRead(journalPath,home,16384);
  const receiverStatusPath=path.join(maintenance,'RECEIVER_STATUS.json');
  const receiverRead=stableRead(receiverStatusPath,maintenance,262144);
  const finalWatchInstall=stableRead(watchInstallPath,home,131072);
  const finalMaintenanceManifest=stableRead(maintenanceManifestPath,maintenance,131072);
  const finalCasClaim=stableRead(casClaimPath,receiptRoot,16384);
  const finalCasResult=stableRead(casResultPath,receiptRoot,16384);
  if([casClaimRead,casResultRead,ledgerRead,journalRead,receiverRead].some(x=>x.state==='UNVERIFIED'))
   return unknown('FIXED_RECEIPT_FILE_UNVERIFIED');
  if(finalWatchInstall.state!=='READ'||!finalWatchInstall.bytes.equals(watchInstall.bytes)||
   finalMaintenanceManifest.state!=='READ'||!finalMaintenanceManifest.bytes.equals(maintenanceManifestRead.bytes)||
   finalCasClaim.state!==casClaimRead.state||(casClaimRead.state==='READ'&&!finalCasClaim.bytes.equals(casClaimRead.bytes))||
   finalCasResult.state!==casResultRead.state||(casResultRead.state==='READ'&&!finalCasResult.bytes.equals(casResultRead.bytes)))
   return unknown('FIXED_READBACK_CHANGED_DURING_OBSERVATION');
  const projected=project6128RefreshReadback({
   casClaim:parseOptional(casClaimRead),casResult:parseOptional(casResultRead),
   maintenanceLedger:parseOptional(ledgerRead),installJournal:parseOptional(journalRead),
   receiverStatus:parseOptional(receiverRead)
  });
  return projected;
 }catch(e){
  const code=e?.code??e?.message??'';
  return unknown(/^[A-Z0-9_]{1,80}$/.test(code)?'6128_READBACK_'+code:'6128_READBACK_UNVERIFIED');
 }
}

function readObservedProviderHosts(){
 try{return projectObservedProviderHosts(inspectProviderActivity(HTTP_OBSERVATION_ROOT));}
 catch{return unknownHostEvidence('HTTP_DIAGNOSTIC_READ_FAILED');}
}

// Read the ORIGINAL #1501 immutable-intent backlog only. Summary never
// contains request bodies, URL paths, owner nonces, or credentials.
const C1501_BACKLOG_FILE=path.join(MAINTENANCE_ROOT,'backlog',C1501_ID+'.json');
const BACKLOG_LIMIT=1024*1024;
const backlogUnknown=code=>({status:'STATE_UNKNOWN',code,
 schema:'ZGMINI_PC_BACKLOG_WINDOW_READONLY_V1',originalRequestIssue:1501,
 windowCount:null,openWindowCount:null,replayCount:null,
 windows:[],replays:[],rosterTruncated:false,
 stateHash:null,mutationAllowed:false,operationalWrites:0,providerCalls:0,d1Writes:0});
const validBacklogTime=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))
 ?new Date(s).toISOString():null;
export function classify1501BacklogBytes(first,second){
 if(!Buffer.isBuffer(first)||!Buffer.isBuffer(second)||first.length===0||
  first.length>BACKLOG_LIMIT||!first.equals(second))
  return backlogUnknown('C1501_BACKLOG_SNAPSHOT_CHANGED_OR_UNREADABLE');
 let v;try{v=JSON.parse(first.toString('utf8'));}catch{
  return backlogUnknown('C1501_BACKLOG_JSON_INVALID');}
 if(v?.schema!=='ZGMINI_PC_BACKLOG_V1')
  return backlogUnknown('C1501_BACKLOG_SCHEMA_INVALID');
 const raw=Array.isArray(v.windows)?v.windows:[{pausedAt:v.pausedAt,resumedAt:v.resumedAt}];
 if(raw.length<1||raw.length>8)
  return backlogUnknown('C1501_BACKLOG_WINDOWS_INVALID');
 const windows=[];
 for(let i=0;i<raw.length;i++){
  const pausedAt=validBacklogTime(raw[i]?.pausedAt);
  const resumedAt=raw[i]?.resumedAt==null?null:validBacklogTime(raw[i].resumedAt);
  if(!pausedAt||(raw[i]?.resumedAt!=null&&!resumedAt)||
   (resumedAt&&Date.parse(resumedAt)<Date.parse(pausedAt))||
   (i>0&&Date.parse(pausedAt)<Date.parse(windows.at(-1).pausedAt)))
   return backlogUnknown('C1501_BACKLOG_WINDOW_INVALID');
  windows.push({index:i+1,pausedAt,resumedAt});
 }
 const replays=v.replays??{};
 if(!replays||typeof replays!=='object'||Array.isArray(replays)||
   Object.keys(replays).length>2000)
  return backlogUnknown('C1501_BACKLOG_REPLAYS_INVALID');
 const permitted=new Set(['DONE','SKIPPED_RESULT_PRESENT','POSTING']);
 const rows=[];
 let done=0,skipped=0,posting=0,other=0;
 for(const [key,item] of Object.entries(replays)){
  if(!/^[1-9][0-9]{0,9}$/.test(key)||typeof item!=='object'||item===null||
   Array.isArray(item))return backlogUnknown('C1501_BACKLOG_REPLAY_ITEM_INVALID');
  const state=permitted.has(item.status)?item.status:'OTHER_UNVERIFIED';
  if(state==='DONE')done++;else if(state==='SKIPPED_RESULT_PRESENT')skipped++;
  else if(state==='POSTING')posting++;else other++;
  rows.push({issueNumber:Number(key),status:state});
 }
 rows.sort((a,b)=>a.issueNumber-b.issueNumber);
 const open=windows.filter(w=>w.resumedAt===null).length;
 return {schema:'ZGMINI_PC_BACKLOG_WINDOW_READONLY_V1',status:'PASS',
  code:'C1501_BACKLOG_WINDOW_READBACK_VERIFIED',originalRequestIssue:1501,
  stateHash:sha256(first),windowCount:windows.length,openWindowCount:open,
  windows,replayCount:rows.length,
  replayCounts:{done,skippedResultPresent:skipped,posting,otherUnverified:other},
  replays:rows.slice(0,32),rosterTruncated:rows.length>32,
  mutationAllowed:false,operationalWrites:0,providerCalls:0,d1Writes:0};
}
export function inspect1501BacklogReadonly({
 correlation=inspect1501LeaseCorrelation,correlationResult=null,
 stat=fs.lstatSync,read=fs.readFileSync}={}){
 const owner=correlationResult??correlation();
 if(owner?.status!=='CORRELATED')
  return backlogUnknown('C1501_BACKLOG_OWNER_UNVERIFIED');
 try{
  const dir=stat(path.dirname(C1501_BACKLOG_FILE));
  if(!dir.isDirectory()||dir.isSymbolicLink())
   return backlogUnknown('C1501_BACKLOG_UNSAFE_DIRECTORY');
  const item=stat(C1501_BACKLOG_FILE);
  if(!item.isFile()||item.isSymbolicLink()||
   item.size<=0||item.size>BACKLOG_LIMIT)
   return backlogUnknown('C1501_BACKLOG_UNSAFE_FILE');
  const first=read(C1501_BACKLOG_FILE),second=read(C1501_BACKLOG_FILE);
  if(!Buffer.isBuffer(first)||first.length!==item.size)
   return backlogUnknown('C1501_BACKLOG_READ_SIZE_DRIFT');
  return classify1501BacklogBytes(first,second);
 }catch{return backlogUnknown('C1501_BACKLOG_UNAVAILABLE');}
}

// Three exact observed HTTP hosts only; method/path remains one-way hashed.
// No full URL, credentials, paths, body, or other providers are published.
const FIXED_TARGET_HOSTS=['data.sec.gov','data.alpaca.markets','cdn.www.census.gov'];
const FIXED_ENDPOINT_LOG='E:/ZGmini/data/pc-writer/provider-endpoint-events.jsonl';
const FIXED_ENDPOINT_MAX_BYTES=8*1024*1024;
const FIXED_ENDPOINT_MAX_ROWS=16000;
const HASH32=/^[a-f0-9]{32}$/;
const ENDPOINT_STATUS=/^(?:[1-5][0-9]{2}|NETWORK_ERROR|PROVIDER_QUOTA_GUARD)$/;
const endpointUnknown=(code)=>({status:'STATE_UNKNOWN',code,
 scope:'FIXED_THREE_OBSERVED_HOSTS_ONLY',source:'PC_ENDPOINT_PATH_HASH_LOG',
 hosts:[],endpointCoverageVerified:false,providerCalls:0,operationalWrites:0,d1Writes:0});
export function projectTargetEndpointStatus(lines,now=Date.now(),{partialTail=false,rowsTruncated=false}={}){
 if(!Number.isSafeInteger(now)||now<0||!Array.isArray(lines)||lines.length>FIXED_ENDPOINT_MAX_ROWS)
  return endpointUnknown('ENDPOINT_INPUT_INVALID');
 const from=now-14*86400000;
 const matched=new Map(FIXED_TARGET_HOSTS.map(host=>[host,new Map()]));
 let invalid=0,seenEvents=0;
 for(const line of lines){
  if(typeof line!=='string'||line.length>200000){invalid++;continue;}
  if(!line.trim())continue;
  let record;try{record=JSON.parse(line);}catch{invalid++;continue;}
  const at=Date.parse(record?.at??'');
  if(!Number.isFinite(at)||at>now+60000){invalid++;continue;}
  if(at<from)continue;
  if(record.endpointPaths===null||typeof record.endpointPaths!=='object'||
    Array.isArray(record.endpointPaths)){invalid++;continue;}
  seenEvents++;
  for(const host of FIXED_TARGET_HOSTS){
   const routes=record.endpointPaths[host];
   if(routes===undefined)continue;
   if(!routes||typeof routes!=='object'||Array.isArray(routes)||
     Object.keys(routes).length>128){invalid++;continue;}
   const dest=matched.get(host);
   for(const [hash,row] of Object.entries(routes)){
    if(!HASH32.test(hash)||!row||!Number.isSafeInteger(row.requests)||
      row.requests<1||row.requests>50000||!row.statuses||
      typeof row.statuses!=='object'||Array.isArray(row.statuses)||
      Object.keys(row.statuses).length>20){invalid++;continue;}
    const statuses=Object.entries(row.statuses);
    if(!statuses.length||statuses.some(([k,v])=>!ENDPOINT_STATUS.test(k)||
      !Number.isSafeInteger(v)||v<0)||
      statuses.reduce((sum,[,v])=>sum+v,0)!==row.requests){invalid++;continue;}
    const old=dest.get(hash);
    const successful=statuses.some(([k,v])=>k.startsWith('2')&&v>0);
    const failed404=statuses.some(([k,v])=>k==='404'&&v>0);
    const merged={hash,lastAt:at,lastStatuses:Object.fromEntries(statuses),
      totalRequests:(old?.totalRequests??0)+row.requests,
      last2xxAt:successful?Math.max(old?.last2xxAt??0,at):(old?.last2xxAt??null),
      last404At:failed404?Math.max(old?.last404At??0,at):(old?.last404At??null)};
    if(old&&at<old.lastAt){
      merged.lastAt=old.lastAt;merged.lastStatuses=old.lastStatuses;
    }
    dest.set(hash,merged);
   }
  }
 }
 const hosts=FIXED_TARGET_HOSTS.map(host=>{
  const all=[...matched.get(host).values()].sort((a,b)=>a.hash.localeCompare(b.hash));
  const safe=all.slice(0,40);
  return {host,endpointCount:all.length,returnedCount:safe.length,
   truncated:all.length>40,
   endpointHashes:safe.map(row=>({hash:row.hash,
    lastAt:new Date(row.lastAt).toISOString(),
    lastStatuses:row.lastStatuses,totalRequests:row.totalRequests,
    last2xxAt:row.last2xxAt?new Date(row.last2xxAt).toISOString():null,
    last404At:row.last404At?new Date(row.last404At).toISOString():null}))};
 });
 const partial=partialTail||rowsTruncated||invalid>0||hosts.some(h=>h.truncated);
 const observed=hosts.some(h=>h.endpointCount>0);
 return {status:observed&&!partial?'OBSERVED':'STATE_UNKNOWN',
  code:!observed?'ENDPOINT_NO_OBSERVATIONS':partial?'ENDPOINT_PARTIAL':'ENDPOINT_HASH_STATUS_READBACK',
  scope:'FIXED_THREE_OBSERVED_HOSTS_ONLY',source:'PC_ENDPOINT_PATH_HASH_LOG',
  windowDays:14,seenEvents,invalidEvents:invalid,
  partialTail,rowsTruncated,
  endpointCoverageVerified:false,hosts,
  providerCalls:0,operationalWrites:0,d1Writes:0};
}
function readTargetEndpointStatus(){
 try{
  const root=path.dirname(FIXED_ENDPOINT_LOG);
  const d=fs.lstatSync(root),f=fs.lstatSync(FIXED_ENDPOINT_LOG);
  if(!d.isDirectory()||d.isSymbolicLink()||!f.isFile()||f.isSymbolicLink()||
    f.size<1)return endpointUnknown('ENDPOINT_LOG_UNAVAILABLE');
  const fd=fs.openSync(FIXED_ENDPOINT_LOG,'r');
  let buffer,partialTail=false,changed=false;
  try{
   const before=fs.fstatSync(fd),length=Math.min(before.size,FIXED_ENDPOINT_MAX_BYTES);
   partialTail=before.size>length;buffer=Buffer.alloc(length);
   let used=0;
   while(used<length){
    const n=fs.readSync(fd,buffer,used,length-used,before.size-length+used);
    if(n<=0)throw Error('SHORT_READ');
    used+=n;
   }
   const after=fs.fstatSync(fd);
   changed=before.size!==after.size||before.mtimeMs!==after.mtimeMs;
  }finally{fs.closeSync(fd);}
  if(changed)return endpointUnknown('ENDPOINT_LOG_CHANGED');
  let lines=buffer.toString('utf8').split('\n');
  if(partialTail)lines.shift();
  lines.pop();
  const rowsTruncated=lines.length>FIXED_ENDPOINT_MAX_ROWS;
  if(rowsTruncated)lines=lines.slice(-FIXED_ENDPOINT_MAX_ROWS);
  return projectTargetEndpointStatus(lines,Date.now(),{partialTail,rowsTruncated});
 }catch{return endpointUnknown('ENDPOINT_LOG_UNAVAILABLE');}
}


// Fixed W05 #2821 independent-operator ancestry *observation* through the
// existing operating-PC A runner. This never invokes OPERATOR authorization,
// emulates a login, changes the installed .vbs, or makes a recovery eligible.
// Only bounded process IDs and first failing check codes are exported.
const W05_OPERATOR_TOPOLOGY_PS=[
 "$ErrorActionPreference='Stop'",
 "$all=@(Get-CimInstance -ClassName Win32_Process -ErrorAction Stop)",
 "$by=@{};foreach($p in $all){$by[[int]$p.ProcessId]=$p}",
 "$candidates=@($all | Where-Object {($_.Name -eq 'powershell.exe' -or $_.Name -eq 'pwsh.exe') -and [int]$_.SessionId -gt 0} | Sort-Object ProcessId)",
 "$output=@()",
 "foreach($start in ($candidates | Select-Object -First 6)){",
 " $item=$start;$session=[int]$start.SessionId;$sidRef=$null;$childBorn=$null;$seen=@{};$reason='DEPTH_EXCEEDED'",
 " for($n=0;$n -lt 32;$n++){",
 "  $processId=[int]$item.ProcessId",
 "  if($processId -le 0 -or $seen.ContainsKey($processId)){$reason='INVALID_OR_CYCLIC_PID';break}",
 "  $seen[$processId]=$true",
 "  if([int]$item.SessionId -ne $session){$reason='SESSION_MISMATCH';break}",
 "  $exe=[string]$item.ExecutablePath",
 "  if([string]::IsNullOrWhiteSpace($exe)){$reason='EXECUTABLE_PATH_UNAVAILABLE';break}",
 "  $name=[System.IO.Path]::GetFileName($exe).ToLowerInvariant()",
 "  if($name -eq 'runner.listener.exe' -or $name -eq 'runner.worker.exe'){$reason='RUNNER_ANCESTRY';break}",
 "  if($null -eq $item.CreationDate){$reason='CREATION_TIME_UNAVAILABLE';break}",
 "  $born=[datetime]$item.CreationDate",
 "  if($null -ne $childBorn -and $born.ToUniversalTime() -gt $childBorn.ToUniversalTime()){$reason='PARENT_NEWER_THAN_CHILD';break}",
 "  $sid=$null",
 "  try{$owner=Invoke-CimMethod -InputObject $item -MethodName GetOwnerSid -ErrorAction Stop;if([int]$owner.ReturnValue -eq 0){$sid=[string]$owner.Sid}}catch{}",
 "  if([string]::IsNullOrWhiteSpace($sid)){$reason='SID_UNAVAILABLE';break}",
 "  if($null -eq $sidRef){$sidRef=$sid}elseif($sid -ne $sidRef){$reason='SID_MISMATCH';break}",
 "  if($name -eq 'explorer.exe'){$reason='EXPLORER_CHAIN_CANDIDATE';break}",
 "  $parentId=[int]$item.ParentProcessId",
 "  if($parentId -le 0 -or -not $by.ContainsKey($parentId)){$reason='PARENT_UNAVAILABLE';break}",
 "  $childBorn=$born;$item=$by[$parentId]",
 " }",
 " $output+=@{pid=[int]$start.ProcessId;reason=$reason}",
 "}",
 "@{schema='ZGMINI_W05_OPERATOR_TOPOLOGY_PROBE_V1';candidateTotal=[int]$candidates.Count;cases=@($output)} | ConvertTo-Json -Compress -Depth 4"
].join('; ');
const W05_OPERATOR_REASONS=new Set([
 'DEPTH_EXCEEDED','INVALID_OR_CYCLIC_PID','SESSION_MISMATCH',
 'EXECUTABLE_PATH_UNAVAILABLE','RUNNER_ANCESTRY',
 'CREATION_TIME_UNAVAILABLE','PARENT_NEWER_THAN_CHILD','SID_UNAVAILABLE',
 'SID_MISMATCH','EXPLORER_CHAIN_CANDIDATE','PARENT_UNAVAILABLE'
]);
export function sanitizeW05OperatorTopologyProbe(raw){
 if(raw?.schema!=='ZGMINI_W05_OPERATOR_TOPOLOGY_PROBE_V1'||
   !Number.isSafeInteger(raw.candidateTotal)||raw.candidateTotal<0||
   raw.candidateTotal>50000||!Array.isArray(raw.cases)||
   raw.cases.length>6||raw.cases.length>raw.candidateTotal||
   (raw.candidateTotal<=6&&raw.cases.length!==raw.candidateTotal))
  fail('W05_OPERATOR_PROBE_SCHEMA_INVALID');
 const seen=new Set(),cases=raw.cases.map(row=>{
  if(!row||Object.keys(row).sort().join(',')!=='pid,reason'||
    !Number.isSafeInteger(row.pid)||row.pid<=0||
    seen.has(row.pid)||!W05_OPERATOR_REASONS.has(row.reason))
   fail('W05_OPERATOR_PROBE_RESULT_INVALID');
  seen.add(row.pid);
  return {pid:row.pid,firstBoundary:row.reason};
 });
 return {status:cases.length?'PASS':'STATE_UNKNOWN',
   code:cases.length?'W05_OPERATOR_CANDIDATE_TOPOLOGY_COLLECTED':'W05_OPERATOR_NO_SHELL_CANDIDATES',
   candidateTotal:raw.candidateTotal,casesTruncated:raw.candidateTotal>6,
   cases,independentOperatorAttested:false,recoveryEligible:false};
}
export function collectW05OperatorTopology(ctx,env=process.env,{
 platform=os.platform,hostname=os.hostname,exists=fs.existsSync,spawn=spawnSync
}={}){
 const base={schema:'ZGMINI_W05_OPERATOR_TOPOLOGY_RESULT_V1',role:'operating',
  requestId:ctx.requestId,issueNumber:ctx.issueNumber,runId:ctx.runId,
  attempt:ctx.attempt,observedAtUtc:new Date().toISOString(),
  host:hostname().toUpperCase(),runnerName:String(env.RUNNER_NAME||''),
  independentOperatorAttested:false,recoveryEligible:false,
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0,
  commandLinesCaptured:false,ownerSidsCaptured:false};
 const seat=validateSeat('operating',base.host,base.runnerName,env.COMPUTERNAME);
 if(platform()!=='win32'||base.host!=='PC'||seat!=='MATCH')
  return {...base,status:'BLOCKED',code:platform()!=='win32'?'W05_WINDOWS_REQUIRED':
   seat==='MATCH'?'W05_OPERATING_PC_REQUIRED':seat};
 const powershell=path.win32.join(env.SystemRoot||'C:\\Windows',
   'System32\\WindowsPowerShell\\v1.0\\powershell.exe');
 if(!exists(powershell))return {...base,status:'STATE_UNKNOWN',code:'W05_POWERSHELL_UNAVAILABLE'};
 const encoded=Buffer.from(W05_OPERATOR_TOPOLOGY_PS,'utf16le').toString('base64');
 const proc=spawn(powershell,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',encoded],
  {encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:12288,shell:false,env:{...env}});
 if(proc.error||proc.status!==0)
  return {...base,status:'STATE_UNKNOWN',code:
   proc.error?.code==='ETIMEDOUT'?'W05_OPERATOR_WMI_TIMEOUT':'W05_OPERATOR_WMI_UNAVAILABLE'};
 try{
  const rows=sanitizeW05OperatorTopologyProbe(JSON.parse(proc.stdout.replace(/^\uFEFF/,'').trim()));
  return {...base,...rows};
 }catch{return {...base,status:'STATE_UNKNOWN',code:'W05_OPERATOR_WMI_REPORT_INVALID'};}
}
export function w05OperatorTopologyText(r){
 return ['schema='+r.schema,'requestId='+r.requestId,'runId='+r.runId,
  'attempt='+r.attempt,'role='+r.role,'host='+r.host,'runner='+r.runnerName,
  'status='+r.status,'code='+r.code,
  'candidateTotal='+(r.candidateTotal??'UNKNOWN'),
  ...(r.cases??[]).map(x=>'candidate.'+x.pid+'='+x.firstBoundary),
  'independentOperatorAttested=false','recoveryEligible=false',
  'operationalWrites=0','automaticRetries=0',''].join('\r\n');
}

// Reuse the reviewed Controller's bounded static inspection through this existing
// operating-PC read-only workflow. The installed Controller is not modified.
// Never return raw private Sidecar code, ledger failure messages, paths or hashes.
const CNN_SIDECAR_DATA_ROOT='E:/ZGmini/data';
const CNN_STATIC_FILES=new Set([
 'archive-run.mjs','run-original-then-archive.vbs',
 'archive-core-r10.mjs','verified-checks-r10.mjs']);
const CNN_STATIC_KINDS=new Set([
 'SOURCE_APPROVAL_REFERENCE','GIT_REFERENCE','CLEAN_TREE_REFERENCE',
 'ARCHIVE_LAUNCH_REFERENCE']);
const CNN_STATIC_CONCEPTS=new Set([
 'SOURCE','APPROVAL','APPROVED','CONFIG','GIT','HEAD','SHA','DIRTY',
 'BRANCH','MISMATCH','MISSING','UNAVAILABLE','DRIFT','REPO','PATH',
 'CHECKOUT','WORKTREE','ARCHIVE','LOCK','PERMISSION','CLEAN']);
export function projectCnnSidecarStaticGuard(raw){
 const rows=raw?.scriptStatus;
 const scriptPinsVerified=raw?.ledgerStatus==='READ'&&Array.isArray(rows)&&
  rows.length===CNN_STATIC_FILES.size&&
  new Set(rows.map(x=>x?.file)).size===CNN_STATIC_FILES.size&&
  rows.every(x=>CNN_STATIC_FILES.has(x?.file)&&x?.status==='MATCH'&&
   x?.modifiedAfterLedger===false);
 const validCandidates=Array.isArray(raw?.sourceGuardCandidates)&&
  raw.sourceGuardCandidates.length<=16&&raw.sourceGuardCandidates.every(x=>
   CNN_STATIC_FILES.has(x?.file)&&Number.isSafeInteger(x?.line)&&
   x.line>=1&&x.line<=10000&&CNN_STATIC_KINDS.has(x?.kind));
 const validOrigins=Array.isArray(raw?.ledgerOriginCandidates)&&
  raw.ledgerOriginCandidates.length<=4&&
  raw.ledgerOriginCandidates.every(name=>CNN_STATIC_FILES.has(name));
 const validReason=Array.isArray(raw?.reasonConcepts)&&
  raw.reasonConcepts.length<=12&&
  raw.reasonConcepts.every(v=>CNN_STATIC_CONCEPTS.has(v));
 const validSite=['NONE','UNIQUE','MULTIPLE','NOT_CHECKED'].includes(raw?.matchingErrorSite);
 const verified=scriptPinsVerified&&validCandidates&&validOrigins&&validReason&&validSite;
 return {schema:'ZGMINI_CNN_SIDECAR_STATIC_GUARD_READONLY_V1',
  status:verified?'PASS':'STATE_UNKNOWN',
  code:verified?'CNN_STATIC_GUARD_CANDIDATES_COLLECTED':'CNN_STATIC_GUARD_UNVERIFIED',
  evidence:'PINNED_STATIC_CANDIDATES_NOT_RUNTIME_CAUSAL_PROOF',
  scriptPinsVerified:Boolean(scriptPinsVerified),ledgerStatus:
   raw?.ledgerStatus==='READ'?'READ':'UNVERIFIED',
  matchingErrorSite:verified?raw.matchingErrorSite:'NOT_CHECKED',
  ledgerOriginCandidates:verified?[...new Set(raw.ledgerOriginCandidates)]:[],
  sourceGuardCandidates:verified?raw.sourceGuardCandidates.map(x=>
   ({file:x.file,line:x.line,kind:x.kind})):[],
  reasonConcepts:verified?[...new Set(raw.reasonConcepts)]:[],
  // Without a second verified ledger byte snapshot no temporal stability claim.
  sameLedgerSnapshotVerified:false,sidecarFailureResolved:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}


/**
 * Single-point operating Runner A observation for preparing the separate
 * Owner-approved S6 B manifest. This is NOT the independent maintainer's
 * s6-once-status: the B receiver must re-attest origin, all six Runner
 * seats idle, active intake, exact CAS and current installed bytes.
 * No subprocess stop, writes, keys, paths, environment or credentials.
 */
export function projectS6ApprovalPreimageReadonly(raw,{now=Date.now(),sourceVersion='ORIGINAL'}={}){
 const base={schema:'ZGMINI_S6_APPROVAL_PREIMAGE_A_V1',
  status:'STATE_UNKNOWN',code:'S6_APPROVAL_PREIMAGE_UNVERIFIED',
  independentOperatorAttested:false,bAuthorization:false,
  failoverTested:false,promotionApproved:false,operationalWrites:0,
  providerCalls:0,d1Writes:0};
 const sha40=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
 const sha64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const pid=x=>Number.isSafeInteger(x)&&x>0;
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const wd=raw?.wd,owner=raw?.owner,sup=raw?.supervisor;
 const at=Date.parse(wd?.at??'');
 const unknown=code=>({...base,code});
 if(!obj(raw)||!obj(wd)||!obj(owner)||!obj(sup))
  return unknown('S6_A_ROSTER_UNAVAILABLE');
 // The source version is selected only by the authenticated fixed A probe.
 const maintainerAllowed=sourceVersion==='CURRENT'?
  S6_CURRENT_MAINTAINER_SOURCES.has(raw.maintainerSourceSha):
  raw.maintainerSourceSha===S6_INSTALLED_MAINTAINER;
 if(!maintainerAllowed||raw.maintainerFilesVerified!==true)
  return unknown('S6_A_MAINTAINER_SOURCE_UNVERIFIED');
 if(raw.controllerFilesVerified!==true||!sha40(raw.controllerSha)||
    raw.installLockHeld!==false)
  return unknown('S6_A_CONTROLLER_OR_LEASE_UNVERIFIED');
 if(!sha64(raw.watchdogSourceSha256)||!sha64(raw.watchdogActualSha256)||
    raw.watchdogActualSha256!==raw.watchdogSourceSha256||
    raw.watchdogMode!=='ACTIVE_1_STANDBY_2'||raw.watchdogApproved!==true)
  return unknown('S6_A_WATCHDOG_SOURCE_UNVERIFIED');
 // Keep every original S6 safety condition; split only A error categories.
 if(wd.state!=='HEALTHY'||wd.standbyRole!=='READY'||
    wd.secondStandbyRole!=='READY'||wd.standbyReadyCount!==2)
  return unknown('S6_A_WATCHDOG_STANDBY_STATE_UNVERIFIED');
 if(!pid(wd.pid)||!pid(wd.standbyPid)||!pid(wd.secondStandbyPid)||
    !pid(raw.receiverPid)||wd.pid!==raw.receiverPid||
    new Set([wd.pid,wd.standbyPid,wd.secondStandbyPid]).size!==3)
  return unknown('S6_A_WATCHDOG_OWNER_IDENTITY_UNVERIFIED');
 if(!Number.isFinite(now)||!Number.isFinite(at)||now-at<0||now-at>=45000)
  return unknown('S6_A_WATCHDOG_HEARTBEAT_UNVERIFIED');
 if(!pid(owner.pid)||owner.pid!==sup.pid||
    !/^[a-f0-9-]{36}$/.test(owner.nonce??'')||
    sup.mode!=='LISTENING'||sup.sourceSha!==raw.controllerSha||
    !Array.isArray(sup.children)||sup.children.length!==6||
    !sha64(raw.ownerSha256))
  return unknown('S6_A_SUPERVISOR_OWNER_UNVERIFIED');
 if(!sha64(raw.protectedSha256))
  return unknown('S6_A_PROTECTED_SNAPSHOT_UNVERIFIED');
 return {...base,status:'PASS',code:'S6_APPROVAL_PREIMAGE_CANDIDATE_ONLY',
  observedAtUtc:new Date(now).toISOString(),
  sixIdleRunnersVerified:false,workflowActiveVerified:false,
  // Exact values are confined to the authenticated *private* A result JSON.
  // Never echo them in the public TXT summary or an Issue comment.
  s6Live:{installedControllerSha:raw.controllerSha,
   installedMaintainerSha:raw.maintainerSourceSha,
   watchdogSourceSha256:raw.watchdogSourceSha256,
   protectedSha256:raw.protectedSha256,
   ownerSha256:raw.ownerSha256,
   watchdogPid:wd.pid,standbyPids:[wd.standbyPid,wd.secondStandbyPid]}};
}
export function inspectS6ApprovalPreimageReadonly({
 io=fs,now=Date.now(),protect=protectedSnapshot,
 maintenance=collectMaintenanceStatusReadonly,sourceVersion='ORIGINAL'
}={}){
 const unknown=code=>({...projectS6ApprovalPreimageReadonly(null,{now}),
  ...(code?{code}: {})});
 let stage='MAINTENANCE_STATUS';
 try{
  const rd=(p,maxBytes=131072)=>{
   const st=io.lstatSync(p);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||
      st.size<=0||st.size>maxBytes)throw Error('S6_A_FILE_UNVERIFIED');
   return io.readFileSync(p);
  };
  const get=p=>JSON.parse(rd(p).toString('utf8'));
  const maint=maintenance();
  const maintRoot='E:/ZGmini/automation/pc-maintenance';
  const wdRoot='E:/ZGmini/automation/pc-watchdog';
  const ctl='E:/ZGmini/automation/pc-control';
  stage='WATCHDOG_INSTALL';
  const wdInstall=get(path.join(wdRoot,'INSTALL.json'));
  stage='WATCHDOG_STATUS';
  const wd=get(path.join(wdRoot,'STATUS.json'));
  stage='WATCHDOG_OWNER';
  const wdOwner=get(path.join(wdRoot,'receiver/owner.json'));
  stage='SUPERVISOR_OWNER';
  const ownerRaw=rd(path.join(ctl,'leases/supervisor/owner.json'));
  const owner=JSON.parse(ownerRaw.toString('utf8'));
  stage='SUPERVISOR_STATUS';
  const sup=get(path.join(ctl,'SUPERVISOR_STATUS.json'));
  stage='MAINTAINER_INSTALL';
  const maintInstall=get(path.join(maintRoot,'MAINTENANCE_INSTALL.json'));
  stage='MAINTAINER_FILES';
  const localFiles=Object.entries(maintInstall.files??{});
  if(localFiles.length!==7||localFiles.some(([rel,hash])=>
    !/^tools\/[a-z0-9.-]+$/.test(rel)||
    !/^[a-f0-9]{64}$/.test(hash)||
    // Existing 7-file maintainer contract admits source modules up to 2 MB;
    // update.mjs was 213203 bytes at approved source 05ef3bd, larger
    // than the 128 KiB bound intended only for small status JSON.
    createHash('sha256').update(rd(path.join(maintRoot,rel),2_000_000)).digest('hex')!==hash))
   return unknown('S6_A_MAINTAINER_FILES_UNVERIFIED');
  const sha=x=>createHash('sha256').update(x).digest('hex');
  stage='WATCHDOG_BYTES';
  const wdRaw=rd(path.join(wdRoot,'runner-watchdog.mjs'));
  stage='PROTECTED_SNAPSHOT';
  const protectedSha256=sha(JSON.stringify(protect()));
  return projectS6ApprovalPreimageReadonly({
   maintainerSourceSha:maintInstall.sourceSha,
   maintainerFilesVerified:maint.maintenanceFilesVerified===true,
   controllerFilesVerified:maint.runtimeSignals?.controllerFilesVerified===true,
   controllerSha:maint.actualControllerSha,
   installLockHeld:maint.installLockReadbackVerified===true?maint.installLockHeld:null,
   watchdogSourceSha256:wdInstall.sha256,
   watchdogActualSha256:sha(wdRaw),
   watchdogMode:wdInstall.standby?.mode,
   watchdogApproved:wdInstall.standby?.approved,
   wd,receiverPid:wdOwner.pid,owner,sup:undefined,
   supervisor:sup,ownerSha256:sha(ownerRaw),protectedSha256
  },{now,sourceVersion});
 }catch{return unknown('S6_A_'+stage+'_READ_UNVERIFIED');}
}


/**
 * Read-only reconciliation of the original #3947 receiver acceptance claim
 * with the separate one-shot effect claim. This fixed A diagnostic never
 * decides whether a new B attempt is authorized or safe to replay.
 */
export function projectS6ReceiverLedgerReadonly(receiver,port){
 const base={schema:'ZGMINI_S6_RECEIVER_LEDGER_A_V1',
  requestId:S6_JOURNAL_REQUEST,issueNumber:3947,status:'STATE_UNKNOWN',
  code:'S6_RECEIVER_LEDGER_UNVERIFIED',receiverClaimPresent:null,
  receiverResultStatus:null,receiverResultCode:null,
  receiverUploadVerified:null,portClaimPresent:null,
  portStatus:null,portCode:null,portOwnerByteMatch:null,
  historicalEffectEstablished:false,replayAuthorized:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
 const fail=code=>({...base,code});
 if(receiver===null)return fail('S6_RECEIVER_CLAIM_ABSENT_AT_OBSERVATION');
 if(!receiver||typeof receiver!=='object'||Array.isArray(receiver)
   ||receiver.schema!=='ZGMINI_PC_MAINTENANCE_LEDGER_V1'
   ||receiver.requestId!==S6_JOURNAL_REQUEST||receiver.issueNumber!==3947
   ||receiver.targetControllerSha!=='182bb46f2838306ba40d8b4ec32bac40ab75b69a'
   ||receiver.status!=='UNKNOWN'||receiver.result?.status!=='UNKNOWN'
   ||receiver.result?.requestId!==S6_JOURNAL_REQUEST
   ||receiver.result?.code!=='S6_ONCE_OUTCOME_UNKNOWN'
   ||receiver.result?.firstFail!=='S6_ONCE_OUTCOME_UNKNOWN'
   ||typeof receiver.fingerprint!=='string'
   ||!/^[a-f0-9]{64}$/.test(receiver.fingerprint)
   ||typeof receiver.bodyDigest!=='string'
   ||!/^[a-f0-9]{64}$/.test(receiver.bodyDigest)
   ||receiver.actor!=='ansqhd5774-Choi')
  return fail('S6_RECEIVER_LEDGER_IDENTITY_OR_RESULT_UNVERIFIED');
 if(!port||port.requestId!==S6_JOURNAL_REQUEST||
    port.status!=='READ_ONLY_OBSERVED'||
    port.code!=='S6_ONCE_CLAIM_ABSENT_AT_OBSERVATION'||
    port.claimPresent!==false||port.priorOwnerByteMatch!==true)
  return {...base,receiverClaimPresent:true,
   receiverResultStatus:'UNKNOWN',receiverResultCode:'S6_ONCE_OUTCOME_UNKNOWN',
   receiverUploadVerified:receiver.reportUploadStatus==='VERIFIED',
   portClaimPresent:port?.claimPresent===false?false:null,
   portStatus:port?.status==='READ_ONLY_OBSERVED'?port.status:null,
   portCode:'S6_PORT_JOURNAL_CORRELATION_UNVERIFIED',
   portOwnerByteMatch:port?.priorOwnerByteMatch===true?true:null,
   code:'S6_RECEIVER_PORT_CORRELATION_UNVERIFIED'};
 return {...base,status:'READ_ONLY_OBSERVED',
  code:'S6_RECEIVER_UNKNOWN_PORT_CLAIM_ABSENT_AT_OBSERVATION',
  receiverClaimPresent:true,receiverResultStatus:'UNKNOWN',
  receiverResultCode:'S6_ONCE_OUTCOME_UNKNOWN',
  receiverUploadVerified:receiver.reportUploadStatus==='VERIFIED',
  portClaimPresent:false,portStatus:'READ_ONLY_OBSERVED',
  portCode:'S6_ONCE_CLAIM_ABSENT_AT_OBSERVATION',
  portOwnerByteMatch:true};
}
export function inspectS6ReceiverLedgerReadonly({
 io=fs,maintenanceHome='E:/ZGmini/automation/pc-maintenance',
 inspectPort=()=>inspectS6OnceJournalReadonly()
}={}){
 const unknown=code=>projectS6ReceiverLedgerReadonly(null,null);
 try{
  const parent=path.join(maintenanceHome,'requests');
  for(const dir of [maintenanceHome,parent]){
   const st=io.lstatSync(dir);
   if(!st.isDirectory()||st.isSymbolicLink())return {
    ...unknown(),code:'S6_RECEIVER_DIRECTORY_UNVERIFIED'};
  }
  const name=createHash('sha256').update(S6_JOURNAL_REQUEST).digest('hex')+'.json';
  const filename=path.join(parent,name);
  let stat;
  try{stat=io.lstatSync(filename);}
  catch(e){
   if(e?.code==='ENOENT')return projectS6ReceiverLedgerReadonly(null,null);
   return {...unknown(),code:'S6_RECEIVER_CLAIM_READ_UNVERIFIED'};
  }
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1
    ||stat.size<1||stat.size>32768)
   return {...unknown(),code:'S6_RECEIVER_LEDGER_FILE_UNVERIFIED'};
  const buf=io.readFileSync(filename);
  if(!Buffer.isBuffer(buf)||buf.length!==stat.size)
   return {...unknown(),code:'S6_RECEIVER_LEDGER_BYTES_UNVERIFIED'};
  const receiver=JSON.parse(buf.toString('utf8'));
  const port=inspectPort();
  return projectS6ReceiverLedgerReadonly(receiver,port);
 }catch{
  return {...unknown(),code:'S6_RECEIVER_LEDGER_READ_UNVERIFIED'};
 }
}

/**
 * A-only bounded PRE_DRAIN input observation. Reuses precisely the maintainer
 * filter and pc-job state counters without importing the B coordinator.
 * Current counts are not historical evidence or permission to retry a B.
 */
const S6_PRE_DRAIN_STATUSES=Object.freeze(['in_progress','queued','waiting']);
const S6_REQUIRED_RUNNERS=Object.freeze(Array.from({length:6},(_,n)=>`zgmini-pc-0${n+1}`));
function projectS6RunnerInventory(response){
 if(!response||!Array.isArray(response.runners)||!Number.isSafeInteger(response.total_count)||
  response.total_count!==response.runners.length||response.total_count>100)return null;
 const output=[];
 for(const name of S6_REQUIRED_RUNNERS){
  const matches=response.runners.filter(row=>row?.name===name);
  if(matches.length!==1)return null;
  const row=matches[0];
  if(typeof row.busy!=='boolean'||!['online','offline'].includes(row.status))return null;
  output.push({name,status:row.status,busy:row.busy});
 }
 return output;
}
export function projectS6PreDrainInputsReadonly({
 relatedLeaseCount=null,workflowCounts=null,runnerInventory=null
}={},now=Date.now()){
 const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000;
 const leaseOk=valid(relatedLeaseCount)&&relatedLeaseCount<=10000;
 const counts=workflowCounts&&typeof workflowCounts==='object'&&!Array.isArray(workflowCounts)
  ?workflowCounts:{};
 const observedCounts=Object.fromEntries(S6_PRE_DRAIN_STATUSES.map(k=>[
  k,valid(counts[k])?counts[k]:null
 ]));
 const workflowOk=S6_PRE_DRAIN_STATUSES.every(k=>observedCounts[k]!==null);
 const count=workflowOk?S6_PRE_DRAIN_STATUSES.reduce((sum,k)=>sum+observedCounts[k],0):null;
 const runnerStates=projectS6RunnerInventory(runnerInventory);
 const runnerInventoryVerified=runnerStates!==null;
 const runnersOnline=runnerInventoryVerified&&runnerStates.every(x=>x.status==='online');
 const runnersIdle=runnerInventoryVerified&&runnerStates.every(x=>x.busy===false);
 const known=leaseOk&&workflowOk&&Number.isFinite(now);
 const status=known?'PASS':'STATE_UNKNOWN';
 const inputClear=known?relatedLeaseCount===0&&count===0:null;
 const fullClear=known&&runnerInventoryVerified
  ?inputClear&&runnersOnline&&runnersIdle:null;
 return {schema:'ZGMINI_S6_PRE_DRAIN_INPUTS_A_V1',status,
  code:known?'S6_PRE_DRAIN_INPUTS_OBSERVED_ONLY':
   !leaseOk?'S6_PRE_DRAIN_LEASE_COUNT_UNVERIFIED':
   'S6_PRE_DRAIN_WORKFLOW_COUNT_UNVERIFIED',
  observedAtUtc:Number.isFinite(now)?new Date(now).toISOString():null,
  relatedLeaseCount:leaseOk?relatedLeaseCount:null,
  relatedLeasesAbsent:leaseOk?relatedLeaseCount===0:null,
  workflowCounts:observedCounts,pendingWorkCount:count,
  inputClearAtObservation:inputClear,
  runnerInventoryVerified,runnerCount:runnerStates?.length??null,
  runnerStates,runnersOnline:runnerInventoryVerified?runnersOnline:null,
  runnersIdle:runnerInventoryVerified?runnersIdle:null,
  fullDrainClearAtObservation:fullClear,
  independentlyAttested:false,historicalBlockerIdentified:false,
  bAuthorization:false,replayAuthorized:false,failoverTested:false,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}
export function inspectS6PreDrainInputsReadonly({
 filesystem=fs,run=spawnSync,env=process.env,now=Date.now(),
 leaseRoot='E:/ZGmini/automation/pc-control/leases'
}={}){
 let relatedLeaseCount=null,workflowCounts={},runnerInventory=null;
 // Exactly the same lease names are excluded in the independent S6 B port.
 try{
  const stat=filesystem.lstatSync(leaseRoot);
  if(stat.isDirectory()&&!stat.isSymbolicLink()){
   const names=filesystem.readdirSync(leaseRoot);
   if(Array.isArray(names)&&names.length<=10000&&
     names.every(name=>typeof name==='string'&&name.length>=1&&name.length<=255))
    relatedLeaseCount=names.filter(x=>x!=='supervisor'&&
     !x.startsWith('supervisor.dead-')).length;
  }
 }catch{/* unknown is not zero; keep the other observation independent */}
 const token=env?.GITHUB_TOKEN;
 if(typeof token==='string'&&token.length>=8){
  // Only three literal read-only GitHub API GETs. Never accept a URL,
  // filename or runner command from an Issue and never expose stdout.
  for(const state of S6_PRE_DRAIN_STATUSES){
   const endpoint='repos/ansqhd5774-Choi/zgmini-pc-control/actions/workflows/'+
    'pc-job.yml/runs?status='+state+'&per_page=1';
   try{
    const result=run('C:/Program Files/GitHub CLI/gh.exe',
     ['api','-X','GET',endpoint],{encoding:'utf8',windowsHide:true,
      timeout:12000,maxBuffer:65536,env:{...env,GH_TOKEN:token}});
    if(result?.status!==0||result?.error||typeof result.stdout!=='string'||
      result.stdout.length<2||result.stdout.length>65536)continue;
    const data=JSON.parse(result.stdout);
    if(Number.isSafeInteger(data?.total_count)&&data.total_count>=0&&
       data.total_count<=100000&&Array.isArray(data.workflow_runs)&&
       data.workflow_runs.length<=1)workflowCounts[state]=data.total_count;
   }catch{/* workflow count is unknown on auth/host errors, never fabricate 0 */}
  }
  // One fixed, read-only runner inventory GET. Project only the six named
  // maintenance seats and only their Online/Offline + Busy booleans.
  try{
   const result=run('C:/Program Files/GitHub CLI/gh.exe',
    ['api','-X','GET','repos/ansqhd5774-Choi/zgmini-pc-control/actions/runners?per_page=100'],
    {encoding:'utf8',windowsHide:true,timeout:12000,maxBuffer:65536,env:{...env,GH_TOKEN:token}});
   if(result?.status===0&&!result?.error&&typeof result.stdout==='string'&&
    result.stdout.length>=2&&result.stdout.length<=65536){
    const data=JSON.parse(result.stdout);
    if(projectS6RunnerInventory(data)!==null)runnerInventory=data;
   }
  }catch{/* runner inventory is unknown on API/auth/schema errors */}
 }
 return projectS6PreDrainInputsReadonly({relatedLeaseCount,workflowCounts,runnerInventory},now);
}

// #5779: current Runner environment only; not an attestation of the
// separate Watchdog or scheduled Writer process. No environment value is returned.
export function inspectCompanyIdentityContextReadonly(env=process.env,check=identityCollectionContext){
 const allowed=new Set(['IDENTITY_COLLECTION_DATA_ROOT_UNVERIFIED','IDENTITY_COLLECTION_WORKSPACE_UNVERIFIED',
  'IDENTITY_COLLECTION_SEC_GUARD_UNVERIFIED','IDENTITY_COLLECTION_SEC_ROOT_UNVERIFIED',
  'IDENTITY_COLLECTION_SEC_LEDGER_MISSING','IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED']);
 const selected={ZGMINI_SEC_SHARED_GUARD_ENABLED:env.ZGMINI_SEC_SHARED_GUARD_ENABLED,
  ZGMINI_SEC_SHARED_STATE_ROOT:env.ZGMINI_SEC_SHARED_STATE_ROOT};
 let contextCode='IDENTITY_COLLECTION_CONTEXT_VERIFIED';
 try{check({base:'E:/ZGmini/data/pc-writer',workspace:'E:/ZGmini/automation/pc-watchdog/independent-cas-receipts',env:selected});}
 catch(e){contextCode=allowed.has(e?.message)?e.message:'IDENTITY_COLLECTION_EXISTING_CONTEXT_UNVERIFIED';}
 return {scope:'OPERATING_RUNNER_PROCESS_ONLY',contextCode,
  guardEnabled:selected.ZGMINI_SEC_SHARED_GUARD_ENABLED==='true',
  sharedRootConfigured:typeof selected.ZGMINI_SEC_SHARED_STATE_ROOT==='string'&&selected.ZGMINI_SEC_SHARED_STATE_ROOT.length>0,
  watchdogEnvironmentVerified:false,writerEnvironmentVerified:false,
  providerCalls:0,operationalWrites:0,d1Writes:0};
}
// Fixed historical recovery checkpoints only. Never reruns an installer or exposes raw records.
export function inspect6622RecoveryCheckpointReadonly(options={}){return inspectFixedRecoveryCheckpointReadonly(options,6622);}
export function inspect6639RecoveryCheckpointReadonly(options={}){return inspectFixedRecoveryCheckpointReadonly(options,6639);}
export function inspect6649RecoveryCheckpointReadonly(options={}){return inspectFixedRecoveryCheckpointReadonly(options,6649);}
export function inspect6661RecoveryCheckpointReadonly(options={}){return inspectFixedRecoveryCheckpointReadonly(options,6661);}
function inspectFixedRecoveryCheckpointReadonly({root='E:/ZGmini/automation/pc-watchdog',maintenance='E:/ZGmini/automation/pc-maintenance',io=fs,pidAlive=pid=>{try{process.kill(pid,0);return true}catch(e){return e.code==='ESRCH'?false:null}},now=Date.now()}={},issue){
 const current=issue===6661,latest=issue===6649,next=issue===6639||latest||current;
 const target=current?'61e773de508c39f85a9bd07b8e59c71eb01dece0':latest?'66ce801245853f602ad33f12017b09d31baf77ae':next?'6ea859e219a6b4915cf3ee99c862eeb668513a50':'88e589fa5ef5bbe89afeb98e5a1552972ed7e1e9';
 const request=current?'pc-63900000-6657-4cde-8fab-202612100009':latest?'pc-63900000-6648-4cde-8fab-202612100007':next?'pc-63900000-6637-4cde-8fab-202612100005':'pc-63900000-6621-4cde-8fab-202612100003';
 const spec=current?'69a8627f5c65bf90a5cdc917a38194fb0603c69460882e095b4f014499295eab':latest?'2f3202403c0ebd299d27d74f4cda47283ebbd7a32abbd4b9bbba585fc2c35edd':next?'1ae36ec86b0f9d713848ae1603e6b0434604ca767544f14a44c6e51d4490f124':'fc81c9bf7f3497e5928b63ae273ae5ec8dccadc18e1d168f2d8a13151a95c97a';
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const read=(file,parse=true)=>{
  try{
   const p=path.resolve(file),st=io.lstatSync(p);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<1||st.size>1048576)return {state:'UNVERIFIED'};
   for(let d=path.dirname(p);;d=path.dirname(d)){const a=io.lstatSync(d);if(!a.isDirectory()||a.isSymbolicLink())return {state:'UNVERIFIED'};if(path.dirname(d)===d)break;}
   const bytes=io.readFileSync(p),after=io.lstatSync(p);
   if(bytes.length!==st.size||after.ino!==st.ino||after.dev!==st.dev||after.mtimeMs!==st.mtimeMs||after.ctimeMs!==st.ctimeMs||after.size!==st.size)return {state:'UNVERIFIED'};
   return {state:'READ',digest:digest(bytes),value:parse?JSON.parse(bytes):null};
  }catch(e){return {state:e.code==='ENOENT'?'ABSENT':'UNVERIFIED'}}
 };
 const directory=p=>{try{const s=io.lstatSync(p);return s.isDirectory()&&!s.isSymbolicLink()?'PRESENT':'UNVERIFIED'}catch(e){return e.code==='ENOENT'?'ABSENT':'UNVERIFIED'}};
 const alive=x=>{try{return Number.isSafeInteger(x)&&x>0?pidAlive(x):null}catch{return null}};
 const area=path.join(root,'recovery-lane-install'),claim=path.join(area,'claim-'+target),base=path.join(root,'recovery-lane');
 const job=read(path.join(base,'requests',digest(request)+'.json'));
 const result=read(path.join(claim,'result.json')),complete=read(path.join(claim,'result.complete.json'));
 const installed=read(path.join(root,'INSTALL.json')),watch=read(path.join(root,'runner-watchdog.mjs'),false);
 const module=read(path.join(root,'independent-recovery-lane.mjs'),false),verifier=read(path.join(root,'public-controller-tree-readonly.mjs'),false);
 const owner=read(path.join(root,'receiver','owner.json')),status=read(path.join(root,'STATUS.json')),heartbeat=read(path.join(root,'INDEPENDENT_RECOVERY_STATUS.json'));
 const observer=read(path.join(root,'OBSERVER_RECOVERY_STATUS.json'));
 const active=read(path.join(area,'active','owner.json')),lease=read(path.join(maintenance,'leases','controller-install','owner.json')),recovery=read(path.join(maintenance,'leases','controller-recovery','owner.json'));
 const statusOf=(r,bound,allowed)=>r.state!=='READ'?r.state:bound&&allowed.includes(r.value?.status)?r.value.status:'UNVERIFIED';
 const bound=r=>r.value?.sourceSha===target&&r.value?.sourceMainSpecSha256===spec;
 const exactCode=r=>typeof r.value?.code==='string'&&/^RECOVERY_INSTALL_[A-Z0-9_]{1,70}$/.test(r.value.code)&&bound(r)?r.value.code:null;
 const fresh=r=>Number.isFinite(Date.parse(r.value?.at))&&Date.parse(r.value.at)<=now&&now-Date.parse(r.value.at)<60000;
 const ownerLive=alive(owner.value?.pid);
 const liveMatch=installed.state==='READ'&&watch.state==='READ'&&module.state==='READ'&&verifier.state==='READ'&&installed.value?.sha256===watch.digest&&installed.value?.recoveryLane?.sha256===module.digest&&installed.value?.recoveryLane?.runtimeVerifierSha256===verifier.digest;
 const targetLive=liveMatch&&installed.value.recoveryLane.sourceSha===target;
 const leaseState=(r)=>({state:r.state,ownerAlive:alive(r.value?.pid)});
 const stageDir=path.join(base,'sources',request);
 const exit=next?read(path.join(stageDir,'recovery-installer-exit.json')):{state:'ABSENT'};
 const stagedInstaller=next?read(path.join(stageDir,'tools','install-recovery-lane.mjs'),false):{state:'ABSENT'};
 const stages=new Set(['START','OPERATOR_ENVIRONMENT','MAIN_MANIFEST','SOURCE_INTEGRITY','INSTALLED_PREIMAGE','MAINTENANCE_INTEGRITY','OPERATOR_ANCESTRY','WATCHDOG_ORIGIN','INSTALL_LEASE','PROTECTION_AND_ACL','INSTALL_CLAIM','STAGE_FILES','EFFECT_CAS','FILE_REPLACEMENT','GUARDIAN_ACTIVATION']);
 const validExit=exit.state==='READ'&&exit.value?.schema==='ZGMINI_RECOVERY_INSTALL_EXIT_V1'&&exit.value.sourceSha===target&&stages.has(exit.value.stage)&&/^RECOVERY_INSTALL_[A-Z0-9_]{1,70}$/.test(exit.value.code??'')&&Number.isFinite(Date.parse(exit.value.at))&&((exit.value.status==='AUTOMATION_BLOCKED'&&exit.value.exitCode===2)||(exit.value.status==='RETURNED'&&exit.value.exitCode===0));
 const stagedMatch=stagedInstaller.state==='READ'&&stagedInstaller.digest===(current?'30a2fd807762b747d7c62570880e2dce20d14448580737e25756495d12f5a6bc':latest?'aa59f670ed8410223dd0bc7bdabdf2703ccf3d19e9d33964be1c7bbe05c72a91':'60fd55586d6f40a9af4f51614929e61b55f3ae7ffef9a4077dd42bfa0f0a0bb5');
 const installerDiagnostic=validExit&&stagedMatch?{state:'VERIFIED',stage:exit.value.stage,code:exit.value.code,exitCode:exit.value.exitCode,childExitCode:Number.isInteger(exit.value.childExitCode)&&exit.value.childExitCode>=0&&exit.value.childExitCode<=255?exit.value.childExitCode:null}:{state:exit.state==='READ'?'UNVERIFIED':exit.state};
 
 return {scope:current?'FIXED_6661_READ_ONLY':latest?'FIXED_6649_READ_ONLY':next?'FIXED_6639_READ_ONLY':'FIXED_6622_READ_ONLY',receiverRecord:statusOf(job,job.value?.requestId===request&&job.value?.issueNumber===issue&&job.value?.sourceSha===target,['RUNNING','UNKNOWN','PASS','BLOCKED']),
  ...(next?{stagedInstaller:stagedMatch?'MATCH':stagedInstaller.state==='READ'?'MISMATCH':stagedInstaller.state,installerDiagnostic}:{}),
  claimDirectory:directory(claim),installResult:statusOf(result,bound(result),['PREPARED','STAGED','PASS','ROLLED_BACK','RECOVERY_REQUIRED']),installCode:exactCode(result),
  completedResult:statusOf(complete,bound(complete),['PASS']),completedCode:exactCode(complete),
  backupFiles:['watchdog.before.mjs','install.before.json','module.before.mjs','verifier.before.mjs'].map(n=>read(path.join(claim,n),false).state),
  installedManifest:installed.digest==='ffa8f3ec74243f6a50b3018bac31367f780edef1a894a76ecafd57da3a47a468'?'ORIGINAL_PREIMAGE':targetLive?'TARGET_VERIFIED':installed.state==='READ'?'OTHER':'UNVERIFIED',
  componentHashesMatch:liveMatch,observerEnabled:targetLive&&installed.value.observerRecovery?.enabled===true&&installed.value.observerRecovery?.workflowId===420165650,
  runtimeOwnerLive:ownerLive,watchdogStatusFresh:ownerLive===true&&status.value?.pid===owner.value?.pid&&fresh(status),
  independentListening:ownerLive===true&&heartbeat.value?.watchdogPid===owner.value?.pid&&alive(heartbeat.value?.pid)===true&&heartbeat.value?.status==='LISTENING'&&fresh(heartbeat),
  independentTargetSource:heartbeat.value?.sourceSha===target,
  observerStatus:targetLive&&fresh(observer)&&['NO_ACTION','PENDING','ACCEPTED','TERMINAL','OUTCOME_UNKNOWN'].includes(observer.value?.status)?observer.value.status:null,
  observerCode:targetLive&&fresh(observer)&&/^OBSERVER_[A-Z0-9_]{1,70}$/.test(observer.value?.code??'')?observer.value.code:null,
  updateActive:{...leaseState(active),target:active.value?.sourceSha===target},controllerInstall:leaseState(lease),controllerRecovery:leaseState(recovery),
  operationalWrites:0,providerCalls:0,d1Writes:0};
}

// Fixed original #5829 checkpoints only. No caller paths, raw contents,
 // process environment, credentials, or effect/recovery invocation.
export function inspect5829RecoveryCheckpointReadonly({root='E:/ZGmini/automation/pc-watchdog',maintenance='E:/ZGmini/automation/pc-maintenance',io=fs,pidAlive=pid=>{try{process.kill(pid,0);return true}catch(e){return e.code==='ESRCH'?false:null}},now=Date.now()}={}){
 const target='ea5e6e24fc411959d58ba7d5b7c52ad095c6a8d2',original='18830000-5801-4d04-8a01-202612040007',originalSource='fb57b4637350388a367257a4531d6ba605cfd5de',request='pc-18830000-5827-4d04-8a01-202612040009';
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const read=(file,parse=true)=>{
  try{
   const p=path.resolve(file),st=io.lstatSync(p);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<1||st.size>1048576)return {state:'UNVERIFIED'};
   for(let d=path.dirname(p);;d=path.dirname(d)){const a=io.lstatSync(d);if(!a.isDirectory()||a.isSymbolicLink())return {state:'UNVERIFIED'};if(path.dirname(d)===d)break;}
   const bytes=io.readFileSync(p),after=io.lstatSync(p);
   if(bytes.length!==st.size||after.ino!==st.ino||after.dev!==st.dev||after.mtimeMs!==st.mtimeMs||after.ctimeMs!==st.ctimeMs||after.size!==st.size)return {state:'UNVERIFIED'};
   return {state:'READ',digest:digest(bytes),value:parse?JSON.parse(bytes):null,birthtimeMs:st.birthtimeMs};
  }catch(e){return {state:e.code==='ENOENT'?'ABSENT':'UNVERIFIED'}}
 };
 const existsDir=p=>{try{const st=io.lstatSync(path.resolve(p));return st.isDirectory()&&!st.isSymbolicLink()?'PRESENT':'UNVERIFIED'}catch(e){return e.code==='ENOENT'?'ABSENT':'UNVERIFIED'}};
 const area=path.join(root,'recovery-lane-install'),base=path.join(root,'recovery-lane'),journal=path.join(root,'independent-cas-install-'+original+'.json');
 const job=read(path.join(base,'requests',digest(request)+'.json')),claim=read(path.join(area,'claim-'+target,'result.json')),completed=read(path.join(area,'claim-'+target,'result.complete.json'));
 const j=read(journal),r=read(journal.replace(/\.json$/,'.reconciled.json')),install=read(path.join(root,'INSTALL.json')),status=read(path.join(root,'STATUS.json')),owner=read(path.join(root,'receiver/owner.json'));
 const worktree=path.join(area,'pre-reconcile-source-'+target),stageSource=read(path.join(worktree,'tools/independent-cas-install.mjs'),false);
 const lease=path.join(maintenance,'leases/controller-install'),archived=path.join(root,'backups','independent-cas-'+original,'completed-install-lease');
 const leaseOwner=read(path.join(lease,'owner.json')),marker=read(path.join(lease,'RECOVERY_REQUIRED.json'));
 const safeStatus=(x,allowed)=>x.state==='READ'?(allowed.includes(x.value?.status)?x.value.status:'UNVERIFIED'):x.state;
 const originalBound=j.value?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&j.value.requestId===original&&j.value?.sourceSha===originalSource&&j.value?.status==='STATE_UNKNOWN'&&j.value?.stage==='NEW_ORIGIN_VERIFIED'&&j.value?.code==='INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED';
 const recovered=originalBound&&r.value?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1'&&r.value.originalStatus==='STATE_UNKNOWN'&&Number.isFinite(Date.parse(r.value.at))&&r.value.requestId===original&&r.value?.sourceSha===originalSource&&r.value?.status==='PASS'&&r.value?.code==='INDEPENDENT_CAS_LATE_HEALTH_VERIFIED'&&r.value?.stage==='HEALTHY_AFTER_RELEASE'&&r.value?.leaseArchived===true&&r.value?.originalJournalPreserved===true&&r.value?.installReexecuted===false&&r.value?.rotationReexecuted===false;
 const current=status.value??{},o=owner.value??{},pids=[o.pid,current.standbyPid,current.secondStandbyPid],at=Date.parse(current.at);
 const alive=n=>{try{return Number.isSafeInteger(n)&&n>0?pidAlive(n):null}catch{return null}};
 const ready=current.pid===o.pid&&current.standbyReadyCount===2&&current.standbyRole==='READY'&&current.secondStandbyRole==='READY'&&new Set(pids).size===3&&pids.every(n=>alive(n)===true)&&Number.isFinite(at)&&at<=now&&now-at<30000;
 const leaseBound=leaseOwner.state==='READ'&&marker.state==='READ'&&typeof leaseOwner.value?.nonce==='string'&&leaseOwner.value.nonce.length>0&&leaseOwner.value.nonce===marker.value?.nonce&&leaseOwner.value.pid===marker.value?.requestOwnerPid&&Number.isFinite(Date.parse(leaseOwner.value.at))&&Math.abs(Date.parse(leaseOwner.value.at)-j.birthtimeMs)<5000;
 return {scope:'FIXED_5829_5804_READ_ONLY',receiverRecord:job.value?.requestId===request&&job.value?.issueNumber===5829?safeStatus(job,['RUNNING','UNKNOWN','PASS','BLOCKED']):job.state==='READ'?'UNVERIFIED':job.state,
  originalJournal:originalBound?'BOUND_UNKNOWN':j.state==='READ'?'UNVERIFIED':j.state,
  originalReconciliation:recovered?'VERIFIED_PASS':r.state==='READ'?'UNVERIFIED':r.state,
  bootstrapClaim:claim.value?.sourceSha===target?safeStatus(claim,['PREPARED','STAGED','PASS','ROLLED_BACK','RECOVERY_REQUIRED']):claim.state==='READ'?'UNVERIFIED':claim.state,
  bootstrapCompleted:completed.value?.sourceSha===target?safeStatus(completed,['PASS']):completed.state==='READ'?'UNVERIFIED':completed.state,
  preReconcileWorktree:existsDir(worktree),preReconcileSource:stageSource.state,
  liveManifest:install.digest==='8181a60bf3d65b479c57298d838d36742acf66062a17e8b7073002117b29b9d4'?'ORIGINAL_PREIMAGE':install.value?.recoveryLane?.sourceSha===target?'TARGET_RECOVERY_LANE':install.state==='READ'?'OTHER':'UNVERIFIED',
  liveLease:existsDir(lease),archivedLease:existsDir(archived),originalLeaseBound:leaseBound,
  leaseOwner:alive(leaseOwner.value?.pid)===false?'DEAD':alive(leaseOwner.value?.pid)===true?'ALIVE':'UNKNOWN',
  runtimeState:['PAUSED','HEALTHY','BLOCKED_STANDBY_SETUP','BLOCKED_STANDBY_NOT_READY'].includes(current.state)?current.state:'UNVERIFIED',
  standbyReadyCount:Number.isSafeInteger(current.standbyReadyCount)&&current.standbyReadyCount>=0&&current.standbyReadyCount<=2?current.standbyReadyCount:null,ready2Fresh:ready,
  operationalWrites:0,providerCalls:0,d1Writes:0};
}
export async function collectMarketTaskAndLegacyGmhReadonly({
 marketTask=inspectMarketParquetTask,
 serviceTask=inspectServiceTaskInventoryReadonly
}={}){
 const marketParquetTaskSource=marketTask();
 const observed=await serviceTask();
 const snapshot=observed?.snapshot;
 const fingerprint=snapshot?.taskFingerprints?.find(x=>x.name==='ZGMINI-PC-GetMarketHistory-ETF')??null;
 const task=snapshot?.tasks?.find(x=>x.name==='ZGMINI-PC-GetMarketHistory-ETF')??null;
 const verified=observed?.status==='PASS'&&snapshot?.taskFingerprintStatus==='OK'&&
  snapshot?.taskStatus==='OK'&&fingerprint!==null&&task!==null&&
  fingerprint.name===task.name&&fingerprint.state===task.state&&
  fingerprint.runningInstances>=0;
 return {status:verified?'PASS':'PARTIAL',
  code:verified?'MARKET_AND_GMH_TASKS_READONLY_FINGERPRINTED':'GMH_TASK_FINGERPRINT_UNVERIFIED',
  marketParquetTaskSource,
  legacyGmhTask:{status:verified?'READ_ONLY_FINGERPRINTED':'UNVERIFIED',
   taskState:task?.state??null,enabled:fingerprint?.enabled??null,
   xmlSha256:fingerprint?.xmlSha256??null,actionSha256:fingerprint?.actionSha256??null,
   actionCount:fingerprint?.actionCount??null,triggerCount:fingerprint?.triggerCount??null,
   principalSha256:fingerprint?.principalSha256??null,runningInstances:fingerprint?.runningInstances??null,sourceProcesses:fingerprint?.sourceProcesses??null,
   lastRunTimeUtc:fingerprint?.lastRunTimeUtc??null,lastTaskResult:fingerprint?.lastTaskResult??null},
  taskInventory:{status:snapshot?.taskStatus??'UNAVAILABLE',count:snapshot?.tasks?.length??null,
   tasks:Array.isArray(snapshot?.tasks)?snapshot.tasks.map(x=>({name:x.name,state:x.state})):[]},
  providerCalls:0,operationalWrites:0,d1Writes:0,taskChanges:0};
}


// Fixed #6199 local evidence readback. Strictly read-only: no request-controlled
// paths, lease release, apply/reconcile, or retry.
export function projectWatchdog6199OutcomeReadonly(raw){
 const state=v=>['READ','ABSENT','UNVERIFIED'].includes(v)?v:'UNVERIFIED';
 const stamp=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
 const code=v=>typeof v==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(v)?v:'UNVERIFIED';
 const unknown=reason=>({
  schema:'ZGMINI_WATCHDOG_6199_OUTCOME_READONLY_V1',requestId:WATCHDOG_6199_REQUEST,
  issueNumber:WATCHDOG_6199_ISSUE,status:'STATE_UNKNOWN',code:reason,
  files:{ledger:'UNVERIFIED',journal:'UNVERIFIED',receiverStatus:'UNVERIFIED',
   lockOwner:'UNVERIFIED',recoveryMarker:'UNVERIFIED'},
  maintenanceLedger:null,installJournal:null,receiverPoll:null,installLease:null,
  installSuccessProven:false,automaticRetryAllowed:false,
  operationalWrites:0,providerCalls:0,d1Writes:0
 });
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return unknown('WATCHDOG_6199_INPUT_UNVERIFIED');
 const files={ledger:state(raw.ledgerFileState),journal:state(raw.journalFileState),
  receiverStatus:state(raw.receiverFileState),lockOwner:state(raw.lockOwnerFileState),
  recoveryMarker:state(raw.recoveryMarkerFileState)};
 if(Object.values(files).some(x=>x==='UNVERIFIED'))return unknown('WATCHDOG_6199_FILE_READ_UNVERIFIED');
 const ledger=raw.ledger,journal=raw.journal,receiver=raw.receiverStatus,
  owner=raw.lockOwner,marker=raw.recoveryMarker;
 const emptyChildProcess={evidenceState:files.ledger==='READ'?'UNRECORDED':'NOT_AVAILABLE',
  state:null,pid:null,startedAt:null,endedAt:null,reconciledAt:null,
  exitCode:null,signal:null,errorCode:null};
 let childProcess={...emptyChildProcess};
 let maintenanceLedger={fileState:files.ledger,status:'ABSENT',identityVerified:false,
  createdAt:null,completedAt:null,resultStatus:null,resultCode:null,watchdogStage:null,
  lastPass:null,firstFail:null,commentPosted:null,reportUploadStatus:null,
  childProcess};
 if(files.ledger==='READ'){
  const identity=ledger?.schema==='ZGMINI_PC_MAINTENANCE_LEDGER_V1'&&
   ledger.requestId===WATCHDOG_6199_REQUEST&&ledger.issueNumber===WATCHDOG_6199_ISSUE&&
   ledger.actor==='ansqhd5774-Choi'&&ledger.bodyDigest===WATCHDOG_6199_BODY_SHA256&&
   ledger.fingerprint===WATCHDOG_6199_FINGERPRINT&&ledger.targetControllerSha===null&&
   ledger.targetWatchdogSourceSha===WATCHDOG_6199_SOURCE_SHA&&
   ledger.watchdogManifestSha256===WATCHDOG_6199_MANIFEST_SHA256&&
   ['RUNNING','SUCCEEDED','FAILED','BLOCKED','UNKNOWN'].includes(ledger.status)&&
   stamp(ledger.createdAt)!==null;
  if(!identity)return unknown('WATCHDOG_6199_LEDGER_IDENTITY_INVALID');
  const result=ledger.result;
  const running=ledger.status==='RUNNING'&&result===null;
  const terminal=ledger.status!=='RUNNING'&&
   result?.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&
   result.requestId===WATCHDOG_6199_REQUEST&&result.status===ledger.status&&
   result.targetWatchdogSourceSha===WATCHDOG_6199_SOURCE_SHA&&
   result.watchdogManifestSha256===WATCHDOG_6199_MANIFEST_SHA256&&
   code(result.code)!=='UNVERIFIED';
  if(!running&&!terminal)return unknown('WATCHDOG_6199_LEDGER_RESULT_INVALID');
  if(Object.hasOwn(ledger,'childProcess')){
   const child=ledger.childProcess;
   const expectedKeys='endedAt|errorCode|exitCode|issueNumber|manifestSha256|pid|reconciledAt|requestId|schema|signal|sourceSha|startedAt|state';
   const validStamp=value=>value===null||stamp(value)!==null;
   const validPid=value=>value===null||(Number.isSafeInteger(value)&&value>0&&value<=2147483647);
   const validExitCode=value=>value===null||Number.isSafeInteger(value);
   const validSignal=value=>value===null||(typeof value==='string'&&/^[A-Z0-9]+$/.test(value));
   const validError=value=>value===null||(typeof value==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(value));
   const validState=['STARTING','SPAWNED','EXITED','SPAWN_FAILED','EXITED_UNOBSERVED'].includes(child?.state);
   const identity=child?.schema==='ZGMINI_WATCHDOG_CHILD_LIFECYCLE_V1'&&
    child.requestId===WATCHDOG_6199_REQUEST&&child.issueNumber===WATCHDOG_6199_ISSUE&&
    child.sourceSha===WATCHDOG_6199_SOURCE_SHA&&child.manifestSha256===WATCHDOG_6199_MANIFEST_SHA256&&
    Object.keys(child).sort().join('|')===expectedKeys;
   const valuesValid=validState&&validPid(child?.pid)&&
    validStamp(child?.startedAt)&&validStamp(child?.endedAt)&&validStamp(child?.reconciledAt)&&
    validExitCode(child?.exitCode)&&validSignal(child?.signal)&&validError(child?.errorCode);
   const phaseValid=child!==null&&typeof child==='object'&&!Array.isArray(child)&&(
    child.state==='STARTING'?
     child.pid===null&&child.startedAt===null&&child.endedAt===null&&child.reconciledAt===null:
    child.state==='SPAWNED'?
     child.pid!==null&&child.startedAt!==null&&child.endedAt===null&&child.reconciledAt===null:
    child.state==='EXITED'?
     child.pid!==null&&child.startedAt!==null&&child.endedAt!==null&&child.reconciledAt===null:
    child.state==='SPAWN_FAILED'?
     child.pid===null&&child.startedAt===null&&child.endedAt!==null&&child.errorCode!==null:
    child.state==='EXITED_UNOBSERVED'?
     child.pid!==null&&child.startedAt!==null&&child.reconciledAt!==null:false);
   if(identity&&valuesValid&&phaseValid){
    childProcess={evidenceState:'VERIFIED',state:child.state,pid:child.pid,
     startedAt:child.startedAt===null?null:stamp(child.startedAt),
     endedAt:child.endedAt===null?null:stamp(child.endedAt),
     reconciledAt:child.reconciledAt===null?null:stamp(child.reconciledAt),
     exitCode:child.exitCode,signal:child.signal,errorCode:child.errorCode};
   }else childProcess={...emptyChildProcess,evidenceState:'UNVERIFIED'};
  }
  maintenanceLedger={
   fileState:'READ',status:ledger.status,identityVerified:true,
   createdAt:stamp(ledger.createdAt),completedAt:terminal?stamp(ledger.completedAt):null,
   resultStatus:terminal?result.status:null,resultCode:terminal?code(result.code):null,
   watchdogStage:terminal&&typeof result.watchdogStage==='string'&&
    /^[A-Z][A-Z0-9_]{0,79}$/.test(result.watchdogStage)?result.watchdogStage:null,
   lastPass:terminal?code(result.lastPass):null,firstFail:terminal?code(result.firstFail):null,
   commentPosted:typeof ledger.commentPosted==='boolean'?ledger.commentPosted:null,
   reportUploadStatus:['VERIFIED','PENDING','UNCONFIRMED','REPORT_UPLOAD_PENDING',
    'REPORT_UPLOAD_VERIFIED','REPORT_UPLOAD_UNCONFIRMED'].includes(ledger.reportUploadStatus)?
    ledger.reportUploadStatus:'UNVERIFIED',
   childProcess
  };
 }
 let installJournal={fileState:files.journal,status:'ABSENT',code:'INSTALL_JOURNAL_ABSENT',
  stage:null,at:null,identityVerified:false};
 if(files.journal==='READ'){
  const running=journal?.status==='RUNNING';
  const runningStages=['CLAIMED','BACKUP_VERIFIED','STAGED','ROTATION_REQUESTED',
   'NEW_ORIGIN_VERIFIED','READY2_AND_POSTCHECK_VERIFIED','HEALTHY_AFTER_RELEASE'];
  if(journal?.requestId!==WATCHDOG_6199_REQUEST||
    (running&&(
     (journal.schema!==undefined&&journal.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1')||
     (journal.sourceSha!==undefined&&journal.sourceSha!==WATCHDOG_6199_SOURCE_SHA)||
     (journal.code!==undefined&&code(journal.code)==='UNVERIFIED')||
     (journal.at!==undefined&&stamp(journal.at)===null)||
     !runningStages.includes(journal.stage)
    ))||
    (!running&&(
     journal.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'||
     journal.sourceSha!==WATCHDOG_6199_SOURCE_SHA||
     code(journal.code)==='UNVERIFIED'
    )))
   return unknown('WATCHDOG_6199_JOURNAL_IDENTITY_INVALID');
  if(running){
   installJournal={fileState:'READ',status:'RUNNING',
    code:journal.code===undefined?'INSTALLER_RUNNING':code(journal.code),
    stage:journal.stage,at:journal.at===undefined?null:stamp(journal.at),identityVerified:true};
  }else if(journal.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&
   journal.sourceSha===WATCHDOG_6199_SOURCE_SHA&&
   ['PASS','ROLLED_BACK','STATE_UNKNOWN'].includes(journal.status)&&
   stamp(journal.at)&&typeof journal.stage==='string'&&
   /^[A-Z][A-Z0-9_]{0,79}$/.test(journal.stage)){
   const mapped=journal.status==='PASS'&&
    journal.code==='INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED'&&
    journal.stage==='HEALTHY_AFTER_RELEASE'?'SUCCEEDED':
    journal.status==='ROLLED_BACK'?'FAILED':'UNKNOWN';
   installJournal={fileState:'READ',status:mapped,code:code(journal.code),
    stage:journal.stage,at:stamp(journal.at),identityVerified:true};
  }else return unknown('WATCHDOG_6199_JOURNAL_SHAPE_INVALID');
 }
 let receiverPoll={fileState:files.receiverStatus,status:'ABSENT',code:'RECEIVER_STATUS_ABSENT',
  at:null,requestResult:null};
 if(files.receiverStatus==='READ'){
  const at=stamp(receiver?.at);
  if(!at||!['LISTENING','POLL_WAIT','PUBLIC_SOURCE_ONLY'].includes(receiver.status)||
   !Array.isArray(receiver.results)||receiver.results.length>1000)
   return unknown('WATCHDOG_6199_RECEIVER_STATUS_INVALID');
  const matches=receiver.results.filter(x=>x?.issueNumber===WATCHDOG_6199_ISSUE);
  if(matches.length>1)return unknown('WATCHDOG_6199_RECEIVER_RESULT_AMBIGUOUS');
  const match=matches[0];
  receiverPoll={fileState:'READ',status:receiver.status,code:'RECEIVER_STATUS_READ',
   at,requestResult:match&&['RUNNING','QUEUED','BLOCKED','UNKNOWN','SUCCEEDED','FAILED'].includes(match.status)&&
    code(match.code)!=='UNVERIFIED'?{
     status:match.status,code:code(match.code),
     requestIdMatched:match.requestId===WATCHDOG_6199_REQUEST,
     executionStarted:typeof match.executionStarted==='boolean'?match.executionStarted:null
    }:null};
 }
 const positive=n=>Number.isSafeInteger(n)&&n>0&&n<=2147483647?n:null;
 const ownerPid=files.lockOwner==='READ'?positive(owner?.pid):null;
 const nonceValid=files.lockOwner==='READ'&&typeof owner?.nonce==='string'&&
  owner.nonce.length>=16&&owner.nonce.length<=128;
 const markerMatch=files.recoveryMarker==='READ'&&nonceValid&&
  marker?.requestOwnerPid===ownerPid&&marker?.nonce===owner.nonce;
 const markerOwnerMatches=files.recoveryMarker==='ABSENT'?null:
  files.recoveryMarker==='READ'&&files.lockOwner==='READ'?markerMatch:null;
 const held=files.lockOwner==='READ'?true:
  files.lockOwner==='ABSENT'&&files.recoveryMarker==='ABSENT'?false:null;
 const installLease={
  held,ownerFileState:files.lockOwner,recoveryMarkerState:files.recoveryMarker,
  ownerPid,ownerAt:files.lockOwner==='READ'?stamp(owner?.at):null,
  ownerBootAt:files.lockOwner==='READ'&&Number.isFinite(owner?.bootAt)&&owner.bootAt>0?
   owner.bootAt:null,
  ownerPidAlive:ownerPid&&typeof raw.lockOwnerPidAlive==='boolean'?
   raw.lockOwnerPidAlive:null,
  markerOwnerMatches,ownerBoundTo6199Request:false
 };
 const allKnown=Object.values(files).every(x=>x==='READ'||x==='ABSENT');
 const childLifecycleKnown=childProcess.evidenceState!=='UNVERIFIED';
 return {
  schema:'ZGMINI_WATCHDOG_6199_OUTCOME_READONLY_V1',requestId:WATCHDOG_6199_REQUEST,
  issueNumber:WATCHDOG_6199_ISSUE,
  status:allKnown&&childLifecycleKnown?'READ_ONLY_OBSERVED':'STATE_UNKNOWN',
  code:!allKnown?'WATCHDOG_6199_FILE_STATE_UNKNOWN':
   childLifecycleKnown?'WATCHDOG_6199_FIXED_LOCAL_EVIDENCE_OBSERVED':
    'WATCHDOG_6199_CHILD_LIFECYCLE_UNVERIFIED',
  files,maintenanceLedger,installJournal,receiverPoll,installLease,
  installSuccessProven:installJournal.status==='SUCCEEDED',
  automaticRetryAllowed:false,operationalWrites:0,providerCalls:0,d1Writes:0
 };
}
export function inspectWatchdog6199OutcomeReadonly({
 watchdogRoot='E:/ZGmini/automation/pc-watchdog',
 maintenanceRoot='E:/ZGmini/automation/pc-maintenance',io=fs,
 pidProbe=pid=>{try{process.kill(pid,0);return true;}catch(error){return error?.code==='ESRCH'?false:null;}}
}={}){
 const unknown=reason=>({
  schema:'ZGMINI_WATCHDOG_6199_OUTCOME_READONLY_V1',requestId:WATCHDOG_6199_REQUEST,
  issueNumber:WATCHDOG_6199_ISSUE,status:'STATE_UNKNOWN',code:reason,
  files:{ledger:'UNVERIFIED',journal:'UNVERIFIED',receiverStatus:'UNVERIFIED',
   lockOwner:'UNVERIFIED',recoveryMarker:'UNVERIFIED'},
  maintenanceLedger:null,installJournal:null,receiverPoll:null,installLease:null,
  installSuccessProven:false,automaticRetryAllowed:false,
  operationalWrites:0,providerCalls:0,d1Writes:0
 });
 if(process.platform!=='win32')return unknown('NOT_WINDOWS_HOST');
 try{
  const canonical=p=>path.normalize(p).toLowerCase();
  const verifyTree=root=>{
   const resolved=path.resolve(root);
   if(canonical(resolved)!==canonical(root))throw Error('ROOT_NOT_CANONICAL');
   for(let p=resolved;;p=path.dirname(p)){
    const st=io.lstatSync(p);
    if(!st.isDirectory()||st.isSymbolicLink()||canonical(io.realpathSync(p))!==canonical(p))
     throw Error('ROOT_PATH_UNTRUSTED');
    if(path.dirname(p)===p)break;
   }
   return resolved;
  };
  const readOne=(file,root,maxBytes)=>{
   try{
    const before=io.lstatSync(file);
    if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||
      !Number.isSafeInteger(before.size)||before.size<1||before.size>maxBytes)
     return {state:'UNVERIFIED',bytes:null};
    const observed=readFixedReadonlyBytes(file,{verifiedRoot:root,minBytes:1,maxBytes});
    const after=io.lstatSync(file);
    if(!observed.ok||!after.isFile()||after.isSymbolicLink()||after.nlink!==1||
      before.ino!==after.ino||before.dev!==after.dev||before.size!==after.size||
      before.mtimeMs!==after.mtimeMs||before.ctimeMs!==after.ctimeMs||
      observed.bytes.length!==before.size)
     return {state:'UNVERIFIED',bytes:null};
    return {state:'READ',bytes:observed.bytes};
   }catch(error){return {state:error?.code==='ENOENT'?'ABSENT':'UNVERIFIED',bytes:null};}
  };
  const stableRead=(file,root,maxBytes)=>{
   const first=readOne(file,root,maxBytes),second=readOne(file,root,maxBytes);
   if(first.state!==second.state)return {state:'UNVERIFIED',value:null};
   if(first.state!=='READ')return {state:first.state,value:null};
   if(!first.bytes.equals(second.bytes))return {state:'UNVERIFIED',value:null};
   try{return {state:'READ',value:JSON.parse(second.bytes.toString('utf8'))};}
   catch{return {state:'UNVERIFIED',value:null};}
  };
  const watchdog=verifyTree(watchdogRoot),maintenance=verifyTree(maintenanceRoot);
  const requestHash=createHash('sha256').update(WATCHDOG_6199_REQUEST).digest('hex');
  const requestsRoot=path.join(maintenance,'requests');
  verifyTree(requestsRoot);
  const ledger=stableRead(path.join(requestsRoot,requestHash+'.json'),requestsRoot,131072);
  const journal=stableRead(path.join(watchdog,'independent-cas-install-'+WATCHDOG_6199_REQUEST+'.json'),
   watchdog,16384);
  const receiver=stableRead(path.join(maintenance,'RECEIVER_STATUS.json'),maintenance,262144);
  const lockOwner=stableRead(path.join(maintenance,'leases','controller-install','owner.json'),
   maintenance,16384);
  const recoveryMarker=stableRead(path.join(maintenance,'leases','controller-install','RECOVERY_REQUIRED.json'),
   maintenance,16384);
  const ownerPid=Number.isSafeInteger(lockOwner.value?.pid)&&lockOwner.value.pid>0&&
   lockOwner.value.pid<=2147483647?lockOwner.value.pid:null;
  let lockOwnerPidAlive=null;
  if(lockOwner.state==='READ'&&ownerPid)try{lockOwnerPidAlive=pidProbe(ownerPid);}
   catch{lockOwnerPidAlive=null;}
  return projectWatchdog6199OutcomeReadonly({
   ledgerFileState:ledger.state,ledger:ledger.value,
   journalFileState:journal.state,journal:journal.value,
   receiverFileState:receiver.state,receiverStatus:receiver.value,
   lockOwnerFileState:lockOwner.state,lockOwner:lockOwner.value,
   recoveryMarkerFileState:recoveryMarker.state,recoveryMarker:recoveryMarker.value,
   lockOwnerPidAlive
  });
 }catch{return unknown('WATCHDOG_6199_READONLY_COLLECTION_FAILED');}
}

export function collect(role,ctx,env=process.env){
 const host=os.hostname().toUpperCase();
 const runnerName=String(env.RUNNER_NAME||'');
 const identity=validateSeat(role,host,runnerName,env.COMPUTERNAME);
 const base={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',role,
  requestId:ctx.requestId,issueNumber:ctx.issueNumber,runId:ctx.runId,
  attempt:ctx.attempt,observedAtUtc:new Date().toISOString(),
  host,runnerName,
  runnerLabel:role==='operating'?'zgmini-pc-control':'zgmini-handoff-ci-isolated',
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0,
  commandLinesCaptured:false,environmentValuesCaptured:false};
 if(identity!=='MATCH'||(role==='operating'&&host!=='PC')){
  return {...base,status:'BLOCKED',code:identity==='MATCH'?'HOST_NOT_CANONICAL':identity};
 }
 if(ctx.c2505HistoricalRecoveryReadonly===true){
  const historical=collect2505HistoricalRecoveryReadonly();
  return {...base,...historical};
 }
 if(ctx.c2094HistoricalStageReadonly===true){
  return {...base,...collect2094HistoricalStageReadonly()};
 }
 if(ctx.historicalRecoverySnapshotReadonly===true){
  const snapshot=collectSharedRecoverySnapshot();
  return {...base,status:'PARTIAL',code:'HISTORICAL_RECOVERY_SNAPSHOT_READBACK',...snapshot};
 }
 if(ctx.c1501BacklogReadonly===true){
  const c1501Backlog=inspect1501BacklogReadonly();
  return {...base,status:c1501Backlog.status==='STATE_UNKNOWN'?'PARTIAL':'PASS',code:c1501Backlog.code,c1501Backlog};
 }
 if(ctx.breadthPublicDateReadonly===true){
   return inspectBreadthPublicReadback().then(observed=>({...base,status:observed.status,code:observed.code,breadthPublicDate:observed}));
  }
  if(ctx.growthPublicV2Readonly===true){
  return inspectGrowthPublicReadback(CNN_SIDECAR_DATA_ROOT).then(observed=>
   ({...base,status:observed.status,code:observed.code,growthPublicV2:observed}));
 }
 if(ctx.w01PublicV2Readonly===true){
  return inspectW01PublicReadback(CNN_SIDECAR_DATA_ROOT).then(observed=>
   ({...base,status:observed.status,code:observed.code,w01PublicV2:observed}));
 }
 if(ctx.w06CurrentPointReadonly===true){
  return (ctx.w06ReferencePoint?inspectCnnReferencePointReadback(CNN_SIDECAR_DATA_ROOT,ctx.w06ReferencePoint):
   inspectCnnCurrentPointReadback(CNN_SIDECAR_DATA_ROOT)).then(observed=>
   ({...base,status:observed.status,code:observed.code,w06CurrentPoint:observed}));
 }
 if(ctx.w06FixedReceiptReadonly===true){
  const observed=inspectW06FixedReceiptsReadonly();
  return {...base,status:observed.status,code:observed.code,w06FixedReceipt:observed};
 }
 if(ctx.independent5189ReceiptReadonly===true){
  const observed=inspect5189IndependentReceiptReadonly();
  return {...base,status:observed.status,code:observed.code,independent5189Receipt:observed};
 }
 if(ctx.independent5188ReceiptReadonly===true){
  const observed=inspect5188IndependentReceiptReadonly();
  return {...base,status:observed.status,code:observed.code,independent5188Receipt:observed};
 }
 if(ctx.independent5187ReceiptReadonly===true){
  const observed=inspect5187IndependentReceiptReadonly();
  return {...base,status:observed.status,code:observed.code,independent5187Receipt:observed};
 }
 if(ctx.independent5186ReceiptReadonly===true){
  const observed=inspect5186IndependentReceiptReadonly();
  return {...base,status:observed.status,code:observed.code,independent5186Receipt:observed};
 }
 if(ctx.httpProviderStatusReadonly===true){
  const observedHttpHostRoster=readObservedProviderHosts();
  const targetEndpointStatus=readTargetEndpointStatus();
  return {...base,...classifyHttpProviderReadback(observedHttpHostRoster,targetEndpointStatus)};
 }
 if(ctx.activeTaskActionFingerprints===true){
  return inspectActiveTaskActionFingerprintsReadonly().then(observed=>
   ({...base,status:observed.status,code:observed.code,activeTaskActionFingerprints:observed}));
 }
 if(ctx.marketTaskReadonly===true){
  return collectMarketTaskAndLegacyGmhReadonly().then(observed=>({...base,...observed}));
 }
 if(ctx.http32CheckpointsReadonly===true){
  const http32TwoHostCheckpoints=inspectHttp32TwoHostCheckpoints();
  return {...base,status:http32TwoHostCheckpoints.status==='READ_ONLY_COLLECTED'?'PASS':'STATE_UNKNOWN',
   code:http32TwoHostCheckpoints.reason??'HTTP32_LOCAL_CHECKPOINTS_COLLECTED',http32TwoHostCheckpoints};
 }
 if(ctx.watchdog6199OutcomeReadonly===true){
  if(!isWatchdog6199TargetRunner(runnerName))
   return {...base,status:'BLOCKED',code:'WATCHDOG_6199_TARGET_RUNNER_MISMATCH'};
  const observed=inspectWatchdog6199OutcomeReadonly();
  return {...base,status:observed.status==='READ_ONLY_OBSERVED'?'PASS':'STATE_UNKNOWN',
   code:observed.code,watchdog6199Outcome:observed};
 }
 if(ctx.watchdog6128RefreshCasReadonly===true){
  const observed=inspect6128RefreshReadbackReadonly();
  return {...base,status:observed.status,code:observed.code,watchdog6128RefreshCas:observed};
 }
 if(ctx.watchdog6661CheckpointReadonly===true){
  return {...base,status:'PASS',code:'WATCHDOG_6661_CHECKPOINT_OBSERVED',watchdog6661Checkpoint:inspect6661RecoveryCheckpointReadonly()};
 }
 if(ctx.watchdog6649CheckpointReadonly===true){
  return {...base,status:'PASS',code:'WATCHDOG_6649_CHECKPOINT_OBSERVED',watchdog6649Checkpoint:inspect6649RecoveryCheckpointReadonly()};
 }
 if(ctx.watchdog6639CheckpointReadonly===true){
  return {...base,status:'PASS',code:'WATCHDOG_6639_CHECKPOINT_OBSERVED',watchdog6639Checkpoint:inspect6639RecoveryCheckpointReadonly()};
 }
 if(ctx.watchdog6622CheckpointReadonly===true){
  return {...base,status:'PASS',code:'WATCHDOG_6622_CHECKPOINT_OBSERVED',watchdog6622Checkpoint:inspect6622RecoveryCheckpointReadonly()};
 }
 if(ctx.watchdog5829CheckpointReadonly===true){
  return {...base,status:'PASS',code:'WATCHDOG_5829_CHECKPOINT_OBSERVED',watchdog5829Checkpoint:inspect5829RecoveryCheckpointReadonly()};
 }
 if(ctx.companyIdentityContextReadonly===true){
  return {...base,status:'PASS',code:'COMPANY_IDENTITY_RUNNER_CONTEXT_OBSERVED',companyIdentityContext:inspectCompanyIdentityContextReadonly(env)};
 }
 if(ctx.companySecArchiveCoverageReadonly===true){
  const {status,code,...coverage}=inspectSecArchiveCoverage('E:/ZGmini/data');
  return {...base,status,code,companySecArchiveCoverage:coverage};
 }
 if(ctx.companyUniverseSourcesReadonly===true){
  const {status,code,stockDaily,secArchive,secFacts,secSubmissions}=inspectCompanyUniverseSources('E:/ZGmini/data');
  // Explicit projection: dates, counts, fixed states only. No raw rows or paths.
  const states=new Set(['MISSING','UNSAFE','UNREADABLE','LIMIT_EXCEEDED','NO_RECEIPTS','RECEIPT_OR_FILE_UNVERIFIED','SHA_MISMATCH','UNREADABLE_OR_INVALID','LATEST_RAW_AND_PROJECTION_SHA_VERIFIED','CHANGED_DURING_READ','ZIP_LIST_UNVERIFIED','ZIP_MEMBER_NAMES_INVENTORIED_NOT_CONTENT_VALIDATED','INVENTORIED']);
  const count=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000?v:null;
  const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))?v:null;
  const project=(x,counts,dates=[])=>states.has(x?.state)?{state:x.state,...Object.fromEntries(counts.map(k=>[k,count(x[k])])),...Object.fromEntries(dates.map(k=>[k,day(x[k])]))}:null;
  return {...base,status,code,companyUniverseSources:{scope:'EXISTING_PRIVATE_SOURCE_AVAILABILITY_NOT_FINAL_UNIVERSE_COVERAGE',stockDaily:project(stockDaily,['receiptDates','rows','uniqueSymbols','duplicateSymbols','validPriceVolumeRows','invalidRows'],['firstDate','latestDate']),secArchive:project(secArchive,['uniqueCikEntries','duplicateCikEntries','otherEntries']),secFacts:project(secFacts,['fileCount']),secSubmissions:project(secSubmissions,['fileCount'])}};
 }
 if(ctx.w03PaidPrivateReadonly===true){
  const w03PaidPrivate=inspectW03PaidPrivateReadonly();
  return {...base,status:w03PaidPrivate.status,code:w03PaidPrivate.code,w03PaidPrivate};
 }
 if(ctx.maintenanceReceiverReadonly===true){
  const maintenanceReceiver=collectMaintenanceReceiverReadonly();
  return {...base,status:maintenanceReceiver.status==='READ_ONLY_OBSERVED'?'PASS':'STATE_UNKNOWN',
   code:maintenanceReceiver.code,maintenanceReceiver};
 }
 if(ctx.w06TaskCadence===true){
  const observed=inspectW06TaskCadenceReadonly();
  return {...base,status:observed.status,code:observed.code,w06TaskCadence:observed};
 }
 if(ctx.ciControllerBReceiverReadonly===true){
  const observed=inspectCiControllerBReceiverReadOnly();
  return {...base,status:observed.policyState==='PRESENT_FORMAT_ONLY'?'PASS':'PARTIAL',code:observed.policyState,ciControllerBReceiver:observed};
 }
 if(ctx.ciControllerBPolicyCas===true){
  const observed=inspectCiControllerBPolicyCasReadonly();
  return {...base,status:observed.status,code:observed.code,
   ciControllerBPolicyCas:observed};
 }
 if(ctx.ciNativePublisherLocal===true){
  const observed=inspectCiNativePublisherLocalReadonly({env});
  return {...base,status:observed.status,code:observed.code,
   ciNativePublisherLocal:observed};
 }
 if(ctx.ciControllerBActivation===true){
  const observed=inspectCiControllerBActivationReadonly({
   enabled:env.ZGMINI_CI_CONTROLLER_B_ENABLED,
   policy:env.ZGMINI_CI_CONTROLLER_B_POLICY});
  return {...base,status:observed.status,code:observed.code,
   ciControllerBActivation:observed};
 }
 if(ctx.ciControllerBReceiptRoot===true){
  const observed=inspectCiControllerBReceiptRootReadonly({
   root:env.ZGMINI_CI_CONTROLLER_B_RECEIPT_ROOT,
   volatileRoots:[env.RUNNER_TEMP,env.GITHUB_WORKSPACE,env.TEMP,env.TMP],
   filesystem:fs,platform:os.platform()});
  return {...base,status:observed.status,code:observed.code,
   ciControllerBReceiptRoot:observed,
   ciControllerBCOperatorPreflight:inspectReceiptCOperatorServiceReadonly(),
   ciControllerBCFixedPathPreflight:inspectReceiptCFixedPathsReadonly()};
 }
 if(ctx.watchdogR4GuardianOrigin===true){
  const proof=inspectR4GuardianOriginReadonly();
  return {...base,status:proof.status,code:proof.code,watchdogR4GuardianOrigin:proof};
 }
 if(ctx.s6ReceiverLedger===true){
  const evidence=inspectS6ReceiverLedgerReadonly();
  return {...base,status:evidence.status,code:evidence.code,
   s6ReceiverLedger:evidence};
 }
 if(ctx.s6OnceJournal===true){
  const evidence=inspectS6OnceJournalReadonly();
  return {...base,status:evidence.status,code:evidence.code,
   s6OnceJournal:evidence};
 }
 if(ctx.s6CurrentJournal===true){
   const evidence=inspectS6OnceJournalReadonly({scope:'CURRENT'});
   return {...base,status:evidence.status,code:evidence.code,
    s6CurrentJournal:evidence};
  }
  if(ctx.s6PredrainInputs===true){
  const proof=inspectS6PreDrainInputsReadonly({env});
  return {...base,status:proof.status,code:proof.code,s6PredrainInputs:proof};
 }
 if(ctx.s6NextPreimage===true){
  const evidence=inspectS6ApprovalPreimageReadonly({sourceVersion:'CURRENT'});
  return {...base,status:evidence.status,code:evidence.code,
   s6NextPreimage:evidence};
 }
 if(ctx.s6ApprovalPreimage===true){
  const evidence=inspectS6ApprovalPreimageReadonly();
  return {...base,status:evidence.status,code:evidence.code,
   s6ApprovalPreimage:evidence};
 }
 if(ctx.watchdogR6Runtime===true){
  const proof=inspectR6StandbyRuntimeReadonly();
  return {...base,status:proof.status,code:proof.code,watchdogR6Runtime:proof};
 }
 if(ctx.watchdogR5Runtime===true){
  const proof=inspectR5StandbyRuntimeReadonly();
  return {...base,status:proof.status,code:proof.code,watchdogR5Runtime:proof};
 }
 if(ctx.watchdogR4Runtime===true){
  const proof=inspectR4StandbyRuntimeReadonly();
  return {...base,status:proof.status,code:proof.code,watchdogR4Runtime:proof};
 }
 if(ctx.orphanSixRunnerBinary===true){
  const proof=inspectOrphanSixRunnerBinaryReadonly();
  return {...base,status:proof.status,code:proof.code,
   orphanSixRunnerBinary:proof};
 }
 if(ctx.orphanSixBirth===true){
  // Double same-host WMI birth observations only. No original launcher
  // handles, private nonce evidence, Controller B authority or writes.
  const proof=inspectOrphanSixBirthBoundReadonly({
   expected:ORPHAN_SELF_NONCE_PREIMAGE
  });
  return {...base,status:proof.status,code:proof.code,
   orphanSixBirth:proof};
 }
 if(ctx.orphanSelfNonce===true){
  // The operating A job reads only its own worker process nonce and the
  // three original pinned private files. A PASS is ONLY this single seat's
  // non-publishing read observation, not six-Listener ancestry or B authority.
  const proof=inspectOrphanRunnerSelfNonceReadonly({
   env,expected:ORPHAN_SELF_NONCE_PREIMAGE
  });
  return {...base,
   status:proof.status==='OBSERVED'?'PASS':'STATE_UNKNOWN',
   code:proof.code,orphanSelfNonce:proof};
 }
 if(ctx.orphanOwnerCas===true){
  const proof=inspectOrphanOwnerPreimageReadonly();
  return {...base,status:proof.status,code:proof.code,orphanOwnerCas:proof};
 }
 if(ctx.orphanSeatMap===true){
  const proof=inspectOrphanSeatMapReadonly();
  return {...base,status:proof.status,code:proof.code,orphanSeatMap:proof};
 }
 if(ctx.orphanConsoleCohort===true){
  const proof=inspectOrphanConsoleCohortReadonly();
  return {...base,status:proof.status,code:proof.code,orphanConsoleCohort:proof};
 }
 if(ctx.standbyRunnerWmi===true){
  const proof=inspectR3RunnerWmiReadonly();
  return {...base,status:proof.status,code:proof.code,standbyRunnerWmi:proof};
 }
 if(ctx.watchdogR3Preimage===true){
  const proof=inspectR3WatchdogPreimageReadonly();
  return {...base,status:proof.status,code:proof.code,watchdogR3Preimage:proof};
 }
 if(ctx.cnnSidecarBCore===true){
  const observed=inspectSidecarBCoreReadinessReadonly();
  return {...base,status:observed.status,code:observed.code,
   cnnSidecarBCore:observed};
 }
 if(ctx.cnnSidecarBResources===true){
  const observed=inspectSidecarBResourceFlagsReadonly();
  return {...base,status:observed.status,code:observed.code,
   cnnSidecarBResources:observed};
 }
 if(ctx.cnnSidecarBPreimagePins===true){
  const observed=inspectSidecarBManifestPreimageReadonly();
  return {...base,status:observed.status,code:observed.code,
   cnnSidecarBPreimagePins:observed};
 }
 if(ctx.cnnSidecarGitPredicates===true){
  const observed=inspectCnnGitPredicatesReadonly(CNN_SIDECAR_DATA_ROOT);
  return {...base,status:observed.status,code:observed.code,
   cnnSidecarGitPredicates:observed};
 }
 if(ctx.cnnSidecarStaticGuard===true){
   const observed=projectCnnSidecarStaticGuard(
    inspectSidecarSourceGate(CNN_SIDECAR_DATA_ROOT));
   return {...base,status:observed.status,code:observed.code,
    cnnSidecarStaticGuard:observed};
  }
  if(ctx.w052821RecoveryCas===true){
   return {...base,...collectW052821RecoveryReadonly()};
  }
  if(ctx.c3160RecoveryCas===true){
  const result=inspect3160RecoveryCasReadonly();
  const preflight=inspect3160RollbackPreflightReadonly();
  return {...base,c3160LocalPreflight:preflight,status:result.status==='READ_ONLY_OBSERVED'?'PASS':'PARTIAL',
   code:result.status==='READ_ONLY_OBSERVED'?'C3160_CAS_CAPTURED':'C3160_CAS_UNVERIFIED',
   c3160RecoveryCas:result,maintenance:collectMaintenanceStatusReadonly()};
 }
 if(ctx.w052960MaintenanceStatus===true)
  return compact2960ProcessResult(base,inspect2960MaintenanceStatusReadonly());
 if(ctx.w043409MaintenanceStatus===true)
  return compact3409ProcessResult(base,inspect3409MaintenanceStatusReadonly());
 if(ctx.w043587PostcheckLink===true){
  const observed=inspectEr1PostcheckLinkReadonly();
  return {...base,status:observed.status,code:observed.code,er1PostcheckLink:observed};
 }
 if(ctx.w043516MaintenanceStatus===true)
  return compact3516ProcessResult(base,inspect3516MaintenanceStatusReadonly());
 if(ctx.w057716DrainReadonly===true){
  const result=inspect7716DrainLedgerReadonly();
  return {...base,status:result.status==='OBSERVED'?'PASS':'PARTIAL',
   code:result.code,w057716DrainLedger:result};
 }
 if(ctx.genericRecoveryCasRequestId!==undefined){
  const evidence=inspectGenericRecoveryCasReadonly(ctx.genericRecoveryCasRequestId);
  if(ctx.genericRecoveryCasRequestId===REQUEST5667&&evidence.status==='OBSERVED'){
   const readiness=project5667PreSwitchReadiness();
   return {...base,status:readiness.status==='OBSERVED'?'PASS':'PARTIAL',
    code:readiness.code,genericRecoveryCas:{...evidence,currentStateProof:readiness}};
  }
  return {...base,status:evidence.status==='OBSERVED'?'PASS':'PARTIAL',
   code:evidence.code,genericRecoveryCas:evidence};
 }
 if(ctx.wp065259MaintenanceStatus===true){
  const status=inspect5259MaintenanceStatusReadonly();
  return {...base,observedAtUtc:new Date().toISOString(),status:status.status==='READ_ONLY_OBSERVED'&&status.recoveryCas?.status==='LINEAGE_CORRELATED'&&status.backup?.snapshotFilesVerified===true&&status.backup?.previousHostMatchesSnapshot===true?'PASS':'PARTIAL',code:status.code,wp065259MaintenanceStatus:status};
 }
 if(ctx.w04938MaintenanceStatus===true)
  return compact4938ProcessResult(base,inspect4938MaintenanceStatusReadonly());
 if(ctx.p04834FirstFail===true){
  const observed=inspect4834FirstFailReadonly();
  return {...base,status:observed.status==='READ_ONLY_OBSERVED'?'PASS':'PARTIAL',
   code:observed.code,p04834FirstFail:observed};
 }
 if(ctx.d05WriterCheckpoint===true)
  return compactD05WriterResult(base,inspectD05WriterCheckpointReadonly());
 if(ctx.d05PrivateFinalReceipt===true){
  const receipt=inspectD05PrivateFinalReceiptReadonly();
  return {...base,status:receipt.status,code:receipt.code,d05PrivateFinalReceipt:receipt};
 }
 if(ctx.d05ThemeFinalOutputs===true)
  return inspectD05PaidThemeFinalOutputsReadonly().then(result=>({...base,
   status:result.status,code:result.code,d05ThemeFinalOutputs:result}));
 if(ctx.d05ConfiguredRegistrations===true){
  const result=inspectD05ConfiguredRegistrationReadonly();
  return {...base,status:result.status,code:result.code,
   d05ConfiguredRegistrations:result};
 }
 const withMaintenance=role==='operating'?{...base,
  maintenance:collectMaintenanceStatusReadonly({localOnly:ctx.maintenanceFullStatus!==true}),
  ...(ctx.maintenanceFullStatus===true?{controllerLedgerObservation:collectControllerLedgerEvidence({io:fs,root:'E:/ZGmini/automation/pc-maintenance',join:path.join,readStatus:readMaintenanceRecoveryStatus})}:{}),
  ...(ctx.w052960MaintenanceStatus?{
   w052960MaintenanceStatus:inspect2960MaintenanceStatusReadonly()}:{}),
  
  ...(Array.isArray(ctx.runnerJobRefs)?
   {runnerJobHistory:inspectRunnerJobHistory(ctx.runnerJobRefs)}:{})}:base;
 const ps=path.win32.join(env.SystemRoot||'C:\\Windows',
  'System32\\WindowsPowerShell\\v1.0\\powershell.exe');
 if(os.platform()!=='win32'||!fs.existsSync(ps))
  return {...withMaintenance,status:'PARTIAL',code:'POWERSHELL_NOT_AVAILABLE'};
 const encoded=Buffer.from(PS_SCRIPT,'utf16le').toString('base64');
 const proc=spawnSync(ps,['-NoLogo','-NoProfile','-NonInteractive',
  '-EncodedCommand',encoded],{encoding:'utf8',windowsHide:true,timeout:45000,
  maxBuffer:MAX_BYTES,shell:false,env:{...env}});
 if(proc.error||proc.status!==0)
   return {...withMaintenance,status:'PARTIAL',code:proc.error?.code==='ETIMEDOUT'?
    'PROCESS_PROBE_TIMEOUT':'PROCESS_PROBE_UNAVAILABLE'};
 try{
  const parsed=JSON.parse(proc.stdout.replace(/^\uFEFF/,'').trim());
  const snapshot=sanitizeProbe(parsed);
  return {...withMaintenance,status:'PASS',code:'PROCESS_INVENTORY_COLLECTED',snapshot};
 }catch{return {...withMaintenance,status:'PARTIAL',code:'PROCESS_REPORT_INVALID'};}
}
// Preserve the complete approved evidence schema while staying inside the
// existing atomic result-pair 32 KiB limit. Never drop verification fields.
export function serializeProcessResult(result){return JSON.stringify(result)+'\n';}
export function toText(r){
 return ['schema='+r.schema,'requestId='+r.requestId,'role='+r.role,
  'runId='+r.runId,'attempt='+r.attempt,'host='+r.host,
  'runner='+r.runnerName,'status='+r.status,'code='+r.code,
  'observedAtUtc='+r.observedAtUtc,
  'totalProcessCount='+(r.snapshot?.totalProcessCount??'UNKNOWN'),
  'selectedProcessCount='+(r.snapshot?.selectedProcessCount??'UNKNOWN'),
  'memoryGroupCoverage='+(r.snapshot?.memoryGroupCoverage??'UNAVAILABLE'),
  'otherSubgroupCoverage='+(r.snapshot?.otherSubgroupCoverage??'UNAVAILABLE'),
  'maintenanceStatus='+(r.maintenance?.status??'NOT_APPLICABLE'),
  ...(r.watchdog6199Outcome?['watchdog6199Outcome='+JSON.stringify(r.watchdog6199Outcome)]:[]),
  ...(r.companyIdentityContext?['companyIdentityContext='+JSON.stringify(r.companyIdentityContext)]:[]),
  ...(r.watchdog6661Checkpoint?['watchdog6661Checkpoint='+JSON.stringify(r.watchdog6661Checkpoint)]:[]),
  ...(r.watchdog6649Checkpoint?['watchdog6649Checkpoint='+JSON.stringify(r.watchdog6649Checkpoint)]:[]),
  ...(r.watchdog6639Checkpoint?['watchdog6639Checkpoint='+JSON.stringify(r.watchdog6639Checkpoint)]:[]),
  ...(r.watchdog6622Checkpoint?['watchdog6622Checkpoint='+JSON.stringify(r.watchdog6622Checkpoint)]:[]),
  ...(r.watchdog5829Checkpoint?['watchdog5829Checkpoint='+JSON.stringify(r.watchdog5829Checkpoint)]:[]),
  ...(r.w06FixedReceipt?['w06FixedReceipt='+JSON.stringify(r.w06FixedReceipt)]:[]),
  ...(r.activeTaskActionFingerprints?['activeTaskActionFingerprints='+JSON.stringify(r.activeTaskActionFingerprints)]:[]),
  ...(r.w06CurrentPoint?['w06CurrentPoint='+JSON.stringify(r.w06CurrentPoint)]:[]),
  ...(r.w01PublicV2?['w01PublicV2='+JSON.stringify(r.w01PublicV2)]:[]),
  ...(r.growthPublicV2?['growthPublicV2='+JSON.stringify(r.growthPublicV2)]:[]),
  ...(r.s6PredrainInputs?[
   's6PredrainLeaseCount='+(r.s6PredrainInputs.relatedLeaseCount??'UNKNOWN'),
   's6PredrainPendingWorkCount='+(r.s6PredrainInputs.pendingWorkCount??'UNKNOWN'),
   's6PredrainInProgress='+(r.s6PredrainInputs.workflowCounts.in_progress??'UNKNOWN'),
   's6PredrainQueued='+(r.s6PredrainInputs.workflowCounts.queued??'UNKNOWN'),
   's6PredrainWaiting='+(r.s6PredrainInputs.workflowCounts.waiting??'UNKNOWN'),
   's6PredrainClear='+(r.s6PredrainInputs.inputClearAtObservation??'UNKNOWN')]:[]),
  ...(r.p04834FirstFail?[
   'p04834EvidenceStatus='+r.p04834FirstFail.status,
   'p04834ControllerCode='+(r.p04834FirstFail.controllerCode??'UNKNOWN'),
   'p04834FirstFail='+(r.p04834FirstFail.firstFail??'UNKNOWN'),
   'p04834LastPass='+(r.p04834FirstFail.lastPass??'UNKNOWN'),
   'p04834Phase='+(r.p04834FirstFail.phase??'UNKNOWN'),
   'p04834MutationStarted='+(r.p04834FirstFail.mutationStarted??'UNKNOWN')
  ]:[]),
  ...(r.w04938MaintenanceStatus?[
   'w04938Status='+r.w04938MaintenanceStatus.status,
   'w04938HistoricalPhase='+(r.w04938MaintenanceStatus.historicalRequest?.phase??'UNKNOWN'),
   'w04938LeaseHeld='+(r.w04938MaintenanceStatus.recoveryEvidence?.leaseHeld??'UNKNOWN'),
   'w04938RecoveryRequired='+(r.w04938MaintenanceStatus.recoveryEvidence?.recoveryRequired??'UNKNOWN'),
   'w04938LeaseLineage='+(r.w04938MaintenanceStatus.recoveryCas?.status??'UNVERIFIED'),
   'w04938OwnerAlive='+(r.w04938MaintenanceStatus.recoveryCas?.ownerAlive??'UNKNOWN'),
   'w04938ProtectedState='+(r.w04938MaintenanceStatus.protectedStateUnchanged??'UNVERIFIED'),
   'w04938Workflow='+(r.w04938MaintenanceStatus.runtime?.workflowState??'UNVERIFIED'),
   'w04938SupervisorChildrenVerified='+(r.w04938MaintenanceStatus.runtime?.supervisor?.childrenVerified??'UNKNOWN'),
   'w04938RunnerCount='+(r.w04938MaintenanceStatus.runtime?.runners?.length??'UNKNOWN'),
   'w04938SnapshotFilesVerified='+(r.w04938MaintenanceStatus.backup?.snapshotFilesVerified??'UNKNOWN')]:[]),
  ...(r.w043516MaintenanceStatus?[
   'w043516Status='+r.w043516MaintenanceStatus.status,
   'w043516HistoricalPhase='+(r.w043516MaintenanceStatus.historicalRequest?.phase??'UNKNOWN'),
   'w043516LeaseHeld='+(r.w043516MaintenanceStatus.recoveryEvidence?.leaseHeld??'UNKNOWN'),
   'w043516RecoveryRequired='+(r.w043516MaintenanceStatus.recoveryEvidence?.recoveryRequired??'UNKNOWN'),
   'w043516Protection='+(r.w043516MaintenanceStatus.protectedDifferenceClass??'UNVERIFIED'),
   'w043516LeaseCorrelation='+(r.w043516MaintenanceStatus.recoveryCas?.status??'UNVERIFIED'),
   'w043516RecoveryArchive='+(r.w043516MaintenanceStatus.recoveryArchive?.status??'UNVERIFIED'),
   'w043516ArchiveRecord='+(r.w043516MaintenanceStatus.recoveryArchive?.archiveRecordVerified??'UNVERIFIED')]:[]),
  ...(r.er1PostcheckLink?[
   'er1PostcheckLink='+r.er1PostcheckLink.code,
   'er1ReportedRunJobLinked='+(r.er1PostcheckLink.reportedRunJobLinked??'UNVERIFIED'),
   'er1ExactRunJobMatched='+r.er1PostcheckLink.exactRunJobMatched]:[]),
  ...(r.w043409MaintenanceStatus?[
   'w043409Status='+r.w043409MaintenanceStatus.status,
   'w043409HistoricalPhase='+(r.w043409MaintenanceStatus.historicalRequest?.phase??'UNKNOWN'),
   'w043409LeaseHeld='+(r.w043409MaintenanceStatus.recoveryEvidence?.leaseHeld??'UNKNOWN'),
   'w043409RecoveryRequired='+(r.w043409MaintenanceStatus.recoveryEvidence?.recoveryRequired??'UNKNOWN'),
   'w043409Protection='+(r.w043409MaintenanceStatus.protectedDifferenceClass??'UNVERIFIED'),
   'w043409LeaseCorrelation='+(r.w043409MaintenanceStatus.recoveryCas?.status??'UNVERIFIED'),
   'w043409PauseWindows='+(r.w043409MaintenanceStatus.recoveryCas?.pauseWindows?.length??'UNVERIFIED')]:[]),
  'c2505Recovery='+(r.c2505RecoveryCheckpoint?.status??'NOT_APPLICABLE'),
  'c2505RecoveryCode='+(r.c2505RecoveryCheckpoint?.code??'NOT_APPLICABLE'),
  'c2505ByteProof='+(r.c2505ByteProof?.status??'NOT_APPLICABLE'),
  'marketParquetTaskStatus='+(r.marketParquetTaskSource?.status??'NOT_APPLICABLE'),
  ...(r.companySecArchiveCoverage?['companySecArchiveCoverage='+JSON.stringify(r.companySecArchiveCoverage)]:[]),
  ...(r.companyUniverseSources?['companyUniverseSources='+JSON.stringify(r.companyUniverseSources)]:[]),
  'w03PaidPrivateStatus='+(r.w03PaidPrivate?.status??'NOT_APPLICABLE'),
  'w03PaidPrivateCode='+(r.w03PaidPrivate?.code??'NOT_APPLICABLE'),
  'w03PaidPrivatePoints='+(r.w03PaidPrivate?.historyPoints??'UNKNOWN'),
  ...(r.d05ThemeFinalOutputs?[
   'd05ThemeFinalOutputs='+r.d05ThemeFinalOutputs.code,
   'd05ThemeCount='+(r.d05ThemeFinalOutputs.distinctThemeCount??'UNKNOWN'),
   'd05DailyPoints='+(r.d05ThemeFinalOutputs.dailyFinalScorePoints??'UNKNOWN'),
   'd05LatestCalculatedAt='+(r.d05ThemeFinalOutputs.latestCalculatedAt??'UNKNOWN'),
   'd05CurrentReceiptMatched='+(r.d05ThemeFinalOutputs.currentReceiptMatched??'UNKNOWN'),
   'd05ArchiveScanComplete='+(r.d05ThemeFinalOutputs.archiveScanComplete??'UNKNOWN')]:[]),
  ...(r.d05PrivateFinalReceipt?[
   'd05PrivateReceipt='+r.d05PrivateFinalReceipt.code,
   'd05PrivateCalculatedAt='+(r.d05PrivateFinalReceipt.calculatedAt??'UNKNOWN'),
   'd05PrivateScoreCount='+(r.d05PrivateFinalReceipt.scoreCount??'UNKNOWN'),
   'd05PrivateReceiptSha='+(r.d05PrivateFinalReceipt.finalEventBodySha256??'UNKNOWN'),
   'd05PrivateReceiptMatched='+r.d05PrivateFinalReceipt.receiptMatched]:[]),
  ...(r.d05ConfiguredRegistrations?[
   'd05ConfiguredRegistry='+r.d05ConfiguredRegistrations.code,
   'd05ConfiguredDefinitionCount='+(r.d05ConfiguredRegistrations.registeredDefinitionCount??'UNKNOWN'),
   'd05ConfiguredInventoryHash='+(r.d05ConfiguredRegistrations.registryManifestSha256??'UNKNOWN')]:[]),
  ...(r.cnnSidecarGitPredicates?[
    'cnnSidecarGitPredicates='+r.cnnSidecarGitPredicates.code,
    'cnnHeadMatchesConfig='+r.cnnSidecarGitPredicates.gitHeadMatchesConfig,
    'cnnTrackedTreeClean='+r.cnnSidecarGitPredicates.trackedTreeClean,
    'cnnFailurePredicateResolved=false']:[]),
  ...(r.cnnSidecarStaticGuard?[
    'cnnSidecarStaticGuard='+r.cnnSidecarStaticGuard.code,
    'cnnSourceGuardCandidates='+r.cnnSidecarStaticGuard.sourceGuardCandidates.length,
    'cnnSidecarFailureResolved=false']:[]),
   ...(r.c3160RecoveryCas?[
   'c3160RecoveryCas='+r.c3160RecoveryCas.code,
   'c3160BacklogOpen='+(r.c3160RecoveryCas.backlog?.openWindows??'UNKNOWN')]:[]),
  ...(r.c3160LocalPreflight?[
   'c3160LocalApproval='+r.c3160LocalPreflight.localApproval,
   'c3160RecoveryClaim='+r.c3160LocalPreflight.recoveryClaim]:[]),
  ...(r.orphanSixRunnerBinary?[
   'orphanSixRunnerBinary='+r.orphanSixRunnerBinary.code,
   'orphanSixRunnerVersion='+(r.orphanSixRunnerBinary.version??'UNVERIFIED'),
   'orphanSixRunnerSameVersion='+r.orphanSixRunnerBinary.versionUniform,
   'orphanSixRunnerSameBinary='+r.orphanSixRunnerBinary.binaryUniform,
   'orphanSixRunnerGracefulStopProven=false',
   'orphanSixRunnerEffectAuthorized=false']:[]),
  ...(r.orphanSixBirth?[
   'orphanSixBirth='+r.orphanSixBirth.code,
   'orphanSixBirthSixOlder='+r.orphanSixBirth.allSixOlderThanOriginalHeartbeat,
   'orphanSixBirthDoubleWmiStable='+r.orphanSixBirth.twoSnapshotSeatIdentityStable,
   'orphanSixBirthOriginalLaunchProven=false',
   'orphanSixBirthNonceInheritanceVerified=false',
   'orphanSixBirthEffectAuthorized=false']:[]),
  ...(r.orphanSelfNonce?[
   'orphanSelfNonce='+r.orphanSelfNonce.code,
   'orphanSelfNonceObserved='+(r.orphanSelfNonce.status==='OBSERVED'),
   'orphanSelfNonceInheritanceVerified=false',
   'orphanSelfNonceEffectAuthorized=false']:[]),
  ...(r.orphanOwnerCas?[
   'orphanOwnerCas='+r.orphanOwnerCas.code,
   'orphanOldOwnerDead='+(r.orphanOwnerCas.oldOwnerDeadVerified??'UNKNOWN'),
   'orphanOwnerPreimageStable='+r.orphanOwnerCas.preimageStable,
   'orphanOwnerEffectAuthorized=false']:[]),
  ...(r.orphanConsoleCohort?[
   'orphanConsoleCohort='+r.orphanConsoleCohort.code,
   'orphanConsoleAttached='+(r.orphanConsoleCohort.consoleAttachedSeatCount??'UNKNOWN'),
   'orphanConsoleGroups='+(r.orphanConsoleCohort.distinctConsoleGroupCount??'UNKNOWN'),
   'orphanConsoleSignalEmitted=false',
   'orphanConsoleStopAuthorized=false']:[]),
  ...(r.orphanSeatMap?[
   'orphanSeatMap='+r.orphanSeatMap.code,
   'orphanControllerListenerCount='+(r.orphanSeatMap.controllerListenerCount??'UNKNOWN'),
   'orphanControllerWorkerCount='+(r.orphanSeatMap.controllerWorkerCount??'UNKNOWN'),
   'orphanRecoveryAuthorized=false']:[]),
  ...(r.standbyRunnerWmi?[
   'standbyRunnerWmi='+r.standbyRunnerWmi.code,
   'wmiWatchdogPromotionProof='+(r.standbyRunnerWmi.watchdogPromotionProof??'UNVERIFIED'),
   'wmiControllerListenerCount='+(r.standbyRunnerWmi.controllerListenerCount??'UNKNOWN'),
   'wmiControllerWorkerCount='+(r.standbyRunnerWmi.controllerWorkerCount??'UNKNOWN'),
   'wmiUnknownPathCount='+(r.standbyRunnerWmi.unknownPathCount??'UNKNOWN'),
   'wmiUnknownListenerCount='+(r.standbyRunnerWmi.unknownListenerCount??'UNKNOWN'),
   'wmiUnknownWorkerCount='+(r.standbyRunnerWmi.unknownWorkerCount??'UNKNOWN'),
   'wmiMissingPathCount='+(r.standbyRunnerWmi.missingWmiPathCount??'UNKNOWN'),
   'wmiNonAbsolutePathCount='+(r.standbyRunnerWmi.nonAbsoluteWmiPathCount??'UNKNOWN'),
   'wmiCanonicalizationFailedCount='+(r.standbyRunnerWmi.canonicalizationFailedCount??'UNKNOWN'),
   'wmiUnknownSession0Count='+(r.standbyRunnerWmi.unknownSession0Count??'UNKNOWN'),
   'wmiUnknownServiceAncestorCount='+(r.standbyRunnerWmi.unknownServiceAncestorCount??'UNKNOWN'),
   'wmiUnknownSession0ServiceAncestorCount='+(r.standbyRunnerWmi.unknownSession0ServiceAncestorCount??'UNKNOWN'),
   'wmiServiceObservationUnavailableCount='+(r.standbyRunnerWmi.serviceObservationUnavailableCount??'UNKNOWN'),
   'standbyPromotionApproved=false']:[]),
  ...(r.watchdogR4GuardianOrigin?[
   'watchdogR4GuardianOrigin='+r.watchdogR4GuardianOrigin.code,
   'guardianProbePassed='+r.watchdogR4GuardianOrigin.guardianProbePassed,
   'guardianOriginMismatchCodes='+r.watchdogR4GuardianOrigin.originMismatches.join(','),
   'guardianActivationExecuted=false']:[]),
  ...(r.s6OnceJournal?[
   's6OnceJournal='+r.s6OnceJournal.code,
   's6ClaimPresent='+r.s6OnceJournal.claimPresent,
   's6JournalPhase='+(r.s6OnceJournal.journalPhase??'UNVERIFIED'),
   's6BacklogState='+r.s6OnceJournal.backlogState,
   's6SuccessEstablished=false']:[]),
   ...(r.s6CurrentJournal?[
    's6CurrentJournal='+r.s6CurrentJournal.code,
    's6CurrentClaimPresent='+r.s6CurrentJournal.claimPresent,
    's6CurrentJournalPhase='+(r.s6CurrentJournal.journalPhase??'UNVERIFIED'),
    's6CurrentBacklogState='+r.s6CurrentJournal.backlogState,
    's6CurrentSuccessEstablished=false']:[]),
  ...(r.s6ApprovalPreimage?[
   's6ApprovalPreimage='+r.s6ApprovalPreimage.code,
   's6ApprovalCandidateOnly='+r.s6ApprovalPreimage.status,
   's6IndependentAttested=false','s6BEffectAuthorized=false']:[]),
  ...(r.watchdogR6Runtime?[
   'watchdogR6Runtime='+r.watchdogR6Runtime.code,
   'watchdogR6InstalledMatch='+r.watchdogR6Runtime.installedMatch,
   'watchdogR6NaturalRestart='+r.watchdogR6Runtime.naturalRestartObserved,
   'watchdogR6StatusFresh='+r.watchdogR6Runtime.statusFresh,
   'watchdogR6StandbyReadyCount='+r.watchdogR6Runtime.standbyReadyCount,
   'watchdogR6FailoverTested=false']:[]),
  ...(r.watchdogR5Runtime?[
   'watchdogR5Runtime='+r.watchdogR5Runtime.code,
   'watchdogR5InstalledMatch='+r.watchdogR5Runtime.installedMatch,
   'watchdogR5NaturalRestart='+r.watchdogR5Runtime.naturalRestartObserved,
   'watchdogR5StatusFresh='+r.watchdogR5Runtime.statusFresh,
   'watchdogR5StandbyReadyCount='+r.watchdogR5Runtime.standbyReadyCount,
   'watchdogR5FailoverTested=false']:[]),
  ...(r.watchdogR4Runtime?[
   'watchdogR4Runtime='+r.watchdogR4Runtime.code,
   'watchdogR4InstalledMatch='+r.watchdogR4Runtime.installedMatch,
   'watchdogR4NaturalRestart='+r.watchdogR4Runtime.naturalRestartObserved,
   'watchdogR4StatusFresh='+r.watchdogR4Runtime.statusFresh,
   'watchdogR4StandbyIpcReady='+r.watchdogR4Runtime.standbyIpcReady,
   'watchdogR4FailoverTested=false']:[]),
  ...(r.watchdogR3Preimage?[
   'watchdogR3Preimage='+r.watchdogR3Preimage.code,
   'watchdogSourceSha256='+(r.watchdogR3Preimage.sourceSha256??'UNKNOWN'),
   'watchdogManifestSha256='+(r.watchdogR3Preimage.manifestSha256??'UNKNOWN'),
   'watchdogSourceMatchesManifest='+r.watchdogR3Preimage.installedMatch,
   'watchdogRecoveryComponents='+(r.watchdogR3Preimage.recoveryComponents?.status??'UNVERIFIED'),
   'watchdogRecoveryModuleSha256='+(r.watchdogR3Preimage.recoveryComponents?.moduleSha256??'UNKNOWN'),
   'watchdogRuntimeVerifierSha256='+(r.watchdogR3Preimage.recoveryComponents?.verifierSha256??'UNKNOWN')
  ]:[]),
  ...(r.ciNativePublisherLocal?[
   'ciNativePublisherLocal='+r.ciNativePublisherLocal.code,
   'ciNativePolicyRootConfigured='+r.ciNativePublisherLocal.scopeRootConfigured,
   'ciNativeReceiptRootConfigured='+r.ciNativePublisherLocal.receiptRootConfigured,
   'ciNativeRootsIndependent='+r.ciNativePublisherLocal.independentRootsVerified,
   'ciNativeAPublisher='+r.ciNativePublisherLocal.publisherAOptIn,
   'ciNativeWriterBPublisher='+r.ciNativePublisherLocal.publisherWriterBOptIn,
   'ciNativeAExecution='+r.ciNativePublisherLocal.executionAOptIn,
   'ciNativeWriterBExecution='+r.ciNativePublisherLocal.executionWriterBOptIn,
   'ciNativeAScope='+r.ciNativePublisherLocal.effects.A_READONLY.code,
   'ciNativeWriterBScope='+r.ciNativePublisherLocal.effects.B_WRITER_SOURCE.code,
   'ciNativeIndependentReceiptVerified=false',
   'ciNativeExecutionAuthorized=false']:[]),
  ...(r.ciControllerBActivation?[
   'ciControllerBActivation='+r.ciControllerBActivation.code,
   'ciPublisherDisabled='+r.ciControllerBActivation.variableEnabledVerified,
   'ciBusinessPolicyConfigured='+r.ciControllerBActivation.policyConfigured,
   'ciBusinessPolicyFormatObserved='+r.ciControllerBActivation.policyShapeVerified,
   'ciActivationAuthorized=false']:[]),
  ...(r.ciControllerBReceiptRoot?[
   'ciReceiptRoot='+r.ciControllerBReceiptRoot.code,
   'ciReceiptRootConfigured='+r.ciControllerBReceiptRoot.configured,
   'ciReceiptRootReadable='+r.ciControllerBReceiptRoot.readable,
   'ciReceiptRootDurableAcrossRunsVerified=false']:[]),
  ...(r.ciControllerBCOperatorPreflight?[
   'ciReceiptCOperator='+r.ciControllerBCOperatorPreflight.code,
   'ciReceiptCAccountCandidate='+r.ciControllerBCOperatorPreflight.cAccountCandidate
  ]:[]),
  ...(r.ciControllerBCFixedPathPreflight?[
   'ciReceiptCFixedPath='+r.ciControllerBCFixedPathPreflight.code,
   'ciReceiptCParent='+r.ciControllerBCFixedPathPreflight.parent,
   'ciReceiptCRoot='+r.ciControllerBCFixedPathPreflight.receiptRoot,
   'ciReceiptCFixedTargetVacantObserved='+r.ciControllerBCFixedPathPreflight.fixedTargetVacantObserved
  ]:[]),
  'maintenanceSourceSha='+(r.maintenance?.maintenanceSourceSha??'UNKNOWN'),
  'installLockHeld='+(r.maintenance?.installLockHeld??'UNKNOWN'),
  'c2094StageEvidence='+(r.c2094StageEvidence?.status??'NOT_APPLICABLE'),
  'c2094StageCode='+(r.c2094StageEvidence?.code??'NOT_APPLICABLE'),
  'c996LeaseCorrelation='+(r.c996LeaseCorrelation?.status??'NOT_APPLICABLE'),
  'c996LeaseCorrelationCode='+(r.c996LeaseCorrelation?.code??'NOT_APPLICABLE'),
   'c1841RecoveryCheckpoint='+(r.c1841RecoveryCheckpoint?.status??'NOT_APPLICABLE'),
  'w05OwnerPidChronology='+(r.w05OwnerPidChronology?.code??'NOT_APPLICABLE'),
  ...(r.runnerJobHistory?.length?[
   'runnerJobHistoryCases='+r.runnerJobHistory.length,
   ...r.runnerJobHistory.map(j=>'runnerJob.'+j.runId+'='+
    j.classification+':exactReferences='+j.exactReferences)
  ]:[]),
  'operationalWrites=0','automaticRetries=0',''].join('\r\n');
}
// A successful evidence projection is not a successful maintenance effect.
export function processInventoryExitCode(result,ctx){
 if(result?.status==='PASS')return 0;
 const p=result?.watchdog6128RefreshCas;
 if(ctx?.watchdog6128RefreshCasReadonly===true&&result?.role==='operating'&&
    result.status==='READ_ONLY_OBSERVED'&&result.code==='6128_FIXED_LOCAL_RECEIPTS_PROJECTED'&&
    p?.schema==='ZGMINI_PC_6128_READONLY_RECEIPT_V1'&&p.status===result.status&&p.code===result.code&&
    p.operationalWrites===0&&p.providerCalls===0&&p.d1Writes===0&&p.automaticRetries===0&&
    [p.watchdogCas,p.maintenanceRequest,p.installJournal,p.receiverPoll].every(x=>x&&typeof x.status==='string'&&!['STATE_UNKNOWN','UNVERIFIED','UNKNOWN'].includes(x.status)))
  return 0;
 return 2;
}
async function main(){
 const env=process.env,role=process.argv[2];
 const event=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
 const ctx=authenticateProcess(event,env,role);
 const targeted=ctx.w05OperatorTopology===true;
 const result=await (targeted?collectW05OperatorTopology(ctx,env):collect(role,ctx,env));
 const stem=targeted?'results/w05-operator-topology-'+ctx.runId+'-'+ctx.attempt+'-'+role:
  'results/pc-process-inventory-'+ctx.runId+'-'+ctx.attempt+'-'+role;
 const outputs=[[stem+'.json',serializeProcessResult(result)],
  [stem+'.txt',targeted?w05OperatorTopologyText(result):toText(result)]];
 const headers={authorization:'Bearer '+env.GITHUB_TOKEN,accept:'application/vnd.github+json',
  'X-GitHub-Api-Version':'2022-11-28','content-type':'application/json'};
 let uploaded;
 try{
  uploaded=await uploadResultPairAtomic({outputs,headers,
   message:'results(ops): fixed process snapshot '+role+' '+ctx.runId});
 }catch(error){
  // Sanitized transport diagnosis only; the result pair is not declared
  // uploaded, and the original fail-closed behavior is preserved.
  if(error?.message==='CONFIG_B_PAIR_REMOTE_STOP'){
   console.error('PROCESS_RESULT_PAIR_REMOTE_STOP stage='+
    (typeof error.remoteStage==='string'&&/^(GET|POST)_[A-Z_]{2,40}$/.test(error.remoteStage)?
     error.remoteStage:'UNKNOWN')+' httpStatus='+
    (Number.isInteger(error.remoteStatus)?error.remoteStatus:'UNKNOWN'));
  }
  throw error;
 }
 if(uploaded.delivery!=='RESULT_PAIR_READBACK_VERIFIED')fail(uploaded.delivery);
 const ack=await fetch('https://api.github.com/repos/'+REPO+'/issues/'+ctx.issueNumber+'/comments',
  {method:'POST',headers,body:JSON.stringify({body:
   '<!-- zgmini-pc-process:'+ctx.runId+':'+role+' -->\n'+(targeted?'W05 operator topology ':'Process inventory ')+
    role+': '+result.status+' / '+result.code+'; exact result pair '+stem+
    '.json and '+stem+'.txt verified; operationalWrites=0; retries=0.'})});
 if(!ack.ok)fail('COMMENT_NOT_VERIFIED');
 console.log((targeted?'W05_OPERATOR_TOPOLOGY_VERIFIED':'PROCESS_INVENTORY_VERIFIED')+
  ' role='+role+' status='+result.status+' code='+result.code);
 const exitCode=processInventoryExitCode(result,ctx);
 if(exitCode!==0)process.exitCode=exitCode;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();


// Fixed #7716 one-shot observation. It never accepts caller-selected paths,
// recovers intake, deletes Claims, modifies supervisor or triggers installation.
export function project7716DrainLedgerReadonly({original,successor,updater}={}){
 const token=x=>typeof x==='string'&&/^[A-Z][A-Z0-9_]{0,95}$/.test(x)?x:null;
 const source=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:null;
 const a=source(original),b=source(successor),u=source(updater);
 const exact=a?.requestId===REQUEST7716_DRAIN&&a?.issueNumber===7726;
 const successorBound=b?.requestId===REQUEST7716_SUCCESSOR&&b?.issueNumber===7731;
 const report=x=>x?{
  status:token(x.status),code:token(x.result?.code??x.code),
  phase:token(x.phase??x.result?.phase),
  resultStatus:token(x.result?.status)
 }:null;
 const safeLedger=u?.requestId===REQUEST7716_DRAIN?{
  status:token(u.status),code:token(u.code),phase:token(u.phase),
  firstFail:token(u.firstFail),
  failureOperation:['waitForDrain','validate','pauseIntake','stage'].includes(u.failureOperation)?u.failureOperation:null,
  affectedScope:token(u.affectedScope),
  mutationStarted:typeof u.mutationStarted==='boolean'?u.mutationStarted:null,
  intakePaused:typeof u.intakePaused==='boolean'?u.intakePaused:null
 }:null;
 return Object.freeze({
  schema:'ZGMINI_7716_DRAIN_LEDGER_A_V1',
  status:exact&&safeLedger?'OBSERVED':'UNVERIFIED',
  code:exact&&safeLedger?'W05_7716_DRAIN_LEDGER_OBSERVED':'W05_7716_DRAIN_LEDGER_UNVERIFIED',
  originalReceiver:report(exact?a:null),successorReceiver:report(successorBound?b:null),originalUpdater:safeLedger,
  recoveryEligible:false,executionAuthorized:false,originalRequestRetried:false,
  operationalWrites:0,providerCalls:0,d1Writes:0
 });
}
export function inspect7716DrainLedgerReadonly({
 readBytes=readFixedReadonlyBytes,readRecovery=readMaintenanceRecoveryStatus,
 readStageContent=inspect7735StageContentReadonly,
 readBacklogContent=inspect7735BacklogBytesReadonly,
 readOriginalCas=inspect7735OriginalCasReadonly
}={}){
 const root='E:/ZGmini/automation/pc-maintenance';
 const read=relative=>{
  try{
   const p=path.win32.join(root,...relative.split('/'));
   const v=readBytes(p,{verifiedRoot:root,minBytes:2,maxBytes:131072});
   return v?.ok===true&&Buffer.isBuffer(v.bytes)?JSON.parse(v.bytes.toString('utf8')):null;
  }catch{return null;}
 };
 const key=x=>createHash('sha256').update(x).digest('hex');
 const base=project7716DrainLedgerReadonly({
  original:read('requests/'+key(REQUEST7716_DRAIN)+'.json'),
  successor:read('requests/'+key(REQUEST7716_SUCCESSOR)+'.json'),
  updater:read('ledger/'+REQUEST7716_DRAIN+'.json')
 });
 const recovery=id=>{
  try{return project7716RecoveryArtifactsReadonly(readRecovery(id));}
  catch{return project7716RecoveryArtifactsReadonly(null);}
 };
 const originalStageContent=readStageContent();
 const originalBacklogContent=readBacklogContent();
 const originalCasContent=readOriginalCas({backlogContent:originalBacklogContent});
 return Object.freeze({...base,
  originalArtifacts:recovery(REQUEST7716_DRAIN),
  successorArtifacts:recovery(REQUEST7716_SUCCESSOR),
  originalStageContent,originalBacklogContent,originalCasContent});

}


export function project7716RecoveryArtifactsReadonly(raw){
 const x=raw?.status==='STATUS'&&raw?.artifacts?.status==='OBSERVED'?raw:null;
 const validStatus=v=>['ABSENT','PRESENT'].includes(v)?v:'UNVERIFIED';
 const objects=['backupRoot','stageRoot','snapshotRoot','stagedHost',
  'originalHost','protectedBefore','previousHost'];
 const files=Object.fromEntries(objects.map(k=>[k,validStatus(x?.artifacts?.artifacts?.[k])]));
 const file=validStatus(x?.artifacts?.backlog?.file),
  lease=validStatus(x?.artifacts?.lease?.directory);
 const open=x&&Number.isSafeInteger(x.artifacts.backlog?.openWindows)&&
  x.artifacts.backlog.openWindows>=0&&x.artifacts.backlog.openWindows<=1000
  ?x.artifacts.backlog.openWindows:null;
 const clean=x!==null&&Object.values(files).every(v=>v==='ABSENT')&&
  file==='ABSENT'&&lease==='ABSENT';
 return Object.freeze({
  status:x?'OBSERVED':'UNVERIFIED',
  installedShaMatchesOriginal:x?.actualControllerSha==='0d335722bb1d86dafeea886ff951df2236ec5c2b',
  controlSensitiveClean:typeof x?.controlSensitiveClean==='boolean'?x.controlSensitiveClean:null,
  installLockHeld:typeof x?.installLock?.held==='boolean'?x.installLock.held:null,
  installLockRecoveryRequired:typeof x?.installLock?.recoveryRequired==='boolean'?x.installLock.recoveryRequired:null,
  artifacts:files,backlogFile:file,backlogOpenWindows:open,leaseDirectory:lease,
  noResidualArtifactsObserved:x?clean:null,
  executionAuthorized:false,recoveryEligible:false,
  operationalWrites:0
 });
}
