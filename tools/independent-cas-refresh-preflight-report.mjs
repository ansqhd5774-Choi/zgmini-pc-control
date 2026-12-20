// Delivers only the sanitized read-only 16-module preimage. No host writes.
import fs from 'node:fs';
import {sharedOpsAuthFiles,sharedOpsAuthFilesV2,sharedOpsAuthFilesV3} from './shared-ops-install-approval.mjs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {validateInstallApproval,installSourceFiles,independentCasTransitionMarkers,currentWriterCasFiles} from './independent-cas-install.mjs';
import {validIndependentRuntimeManifestPins} from './independent-cas-watchdog-runtime.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const v1='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',v2='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2',v3='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V3';
const authPaths=schema=>schema===v3?sharedOpsAuthFilesV3:schema===v2?sharedOpsAuthFilesV2:sharedOpsAuthFiles;
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi';
const OWNER_ID=327938088;
const gh=process.platform==='win32'?'C:/Program Files/GitHub CLI/gh.exe':'gh';
const hash=b=>createHash('sha256').update(b).digest('hex');
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const allowedOperatingRunner=name=>typeof name==='string'&&/^zgmini-pc-0[1-6]$/.test(name);
const fail=c=>{throw Object.assign(Error(c),{code:c});};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
function ghRun(args){
 return execFileSync(gh,args,{encoding:'utf8',windowsHide:true,timeout:30000,
  maxBuffer:1000000,env:{...process.env,GH_TOKEN:process.env.GITHUB_TOKEN}});
}
export function validTaskProtectionObservation(v){
 const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 if(v?.status==='UNAVAILABLE')return exact(v,['status']);
 if(!exact(v,['status','tasks'])||v.status!=='OBSERVED'||!exact(v.tasks,['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea']))return false;
 return Object.entries(v.tasks).every(([task,t])=>exact(t,['historicalSha256','currentSha256','approvedHistoricalSha256','approvedCurrentSha256'])&&hex(t.historicalSha256)&&hex(t.currentSha256)&&(task==='ZGMINI-PC-Local-Core'?hex(t.approvedHistoricalSha256)&&hex(t.approvedCurrentSha256):t.approvedHistoricalSha256===null&&t.approvedCurrentSha256===null));
}
export function validateEvent(event){
 // The prior read-only preflight and workflow job gate already validate the
 // immutable run, owner, repository, workflow ref, and operating Runner.
 // This receipt step revalidates event identity, not transient runner env.
 if(event?.action!=='opened'||event.repository?.full_name!==REPO||
  event.repository?.id!==1442936296||event.repository?.owner?.id!==OWNER_ID||
  event.repository?.private!==false||event.sender?.login!==OWNER||event.sender?.id!==OWNER_ID||
  event.issue?.user?.login!==OWNER||event.issue?.user?.id!==OWNER_ID||
  event.issue?.title!=='pc-independent-cas-refresh-preimage'||event.issue?.pull_request!=null||
  !Array.isArray(event.issue.labels)||!event.issue.labels.some(x=>x?.name==='pc-maintenance'))
  fail('REFRESH_PREFLIGHT_EVENT_DENIED');
 const raw=event.issue.body;
 if(typeof raw!=='string'||raw.length>1024)fail('REFRESH_PREFLIGHT_REQUEST_INVALID');
 let request;try{request=JSON.parse(raw);}catch{fail('REFRESH_PREFLIGHT_REQUEST_INVALID');}
 const hasTarget=Object.hasOwn(request??{},'targetRequestId');
 if(raw!==JSON.stringify(request)||!exact(request,hasTarget?['schema','operation','requestId','targetRequestId']:['schema','operation','requestId'])||
  (![v1,v2,v3].includes(request.schema)||(request.schema!==v1&&(hasTarget||request.operation!=='current-bundle-refresh-preimage-readonly')))||
  !['writer-bundle-refresh-preimage-readonly','current-bundle-refresh-preimage-readonly','independent-cas-read-only-observation'].includes(request.operation)||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89a-f0-9][a-f0-9]{3}-[a-f0-9]{12}$/.test(request.requestId??'')||
  (hasTarget&&(request.operation!=='independent-cas-read-only-observation'||
   !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(request.targetRequestId??'')))||
  !Number.isSafeInteger(event.issue.number)||event.issue.number<1)
  fail('REFRESH_PREFLIGHT_REQUEST_INVALID');
 return request;
}
// Fixed non-secret hashes only; neither this observation nor absent
// transition markers proves the absence of every active claim.
export function validMaintenancePreimage(value,pins){
 if(value?.status==='UNVERIFIED')return exact(value,['status']);
 const runtime=['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs',
  'maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs'].map(n=>'tools/'+n);
 const allowed=new Set(independentCasTransitionMarkers.map(x=>x.id));
 return !!(exact(value,['status','sourceSha','manifestSha256','startupSha256','runtimeSha256','activeMarkers'])&&
  value.status==='VERIFIED'&&/^[a-f0-9]{40}$/.test(value.sourceSha??'')&&
  value.sourceSha===pins?.maintenance?.sourceSha&&/^[a-f0-9]{64}$/.test(value.manifestSha256??'')&&
  value.manifestSha256===pins?.maintenance?.sha256&&/^[a-f0-9]{64}$/.test(value.startupSha256??'')&&
  exact(value.runtimeSha256,runtime)&&runtime.every(k=>typeof value.runtimeSha256[k]==='string'&&/^[a-f0-9]{64}$/.test(value.runtimeSha256[k]))&&
  Array.isArray(value.activeMarkers)&&value.activeMarkers.length<=allowed.size&&
  new Set(value.activeMarkers).size===value.activeMarkers.length&&value.activeMarkers.every(k=>allowed.has(k)));
}
export function validateResult(result,request,event){
 if(request?.operation==='independent-cas-read-only-observation'){
  const keys=['schema','status','observationOnly','executionAuthorized','installationAuthorized',
   'activeMarkers','controllerInstallLease','files','checks','expectedRunnerName','preflightRequestId','preflightIssueNumber','controllerRecovery',
   ...(request?.targetRequestId?['targetInstallEvidence']:[]),...(Object.hasOwn(result??{},'watchdogRuntime')?['watchdogRuntime']:[]),...(Object.hasOwn(result??{},'taskProtection')?['taskProtection']:[])];
  const markerIds=new Set(independentCasTransitionMarkers.map(x=>x.id));
  const lease=result?.controllerInstallLease;
  const fileSafe=value=>value&&(
   (value.status==='READ'&&exact(value,['status','sha256','size'])&&
    /^[a-f0-9]{64}$/.test(value.sha256??'')&&Number.isSafeInteger(value.size)&&value.size>0&&value.size<=1048576)||
   (value.status==='UNAVAILABLE'&&exact(value,['status','code'])&&/^[A-Z][A-Z0-9_]{2,100}$/.test(value.code??'')));
  const files=result?.files,checks=result?.checks;
  const checkKeys=['manifestReadable','watchdogReadable','startupReadable','bundleReadable',
   'watchdogMatchesManifest','startupMatchesManifest','bundleMatchesManifest','receiptAclMatchesManifest'];
  const recovery=result?.controllerRecovery;
  const recoveryKeys=['schema','requestId','issueNumber','status','targetControllerSha','actualControllerSha','observationCode',
   'originalLedger','lease','backlog','snapshot','protectedBefore','currentHost','maintenance','workflow',
   'runners','supervisor','facts','operationalWrites','providerCalls','d1Writes','executionAuthorized','installationAuthorized'];
  const sha40=value=>value===null||/^[a-f0-9]{40}$/.test(value??'');
  const sha64=value=>value===null||/^[a-f0-9]{64}$/.test(value??'');
  const ledger=recovery?.originalLedger,leaseEvidence=recovery?.lease,backlog=recovery?.backlog,
   snapshot=recovery?.snapshot,protectedBefore=recovery?.protectedBefore,currentHost=recovery?.currentHost,
   maintenance=recovery?.maintenance,workflow=recovery?.workflow,runners=recovery?.runners,facts=recovery?.facts;
  const recoveryFactKeys=['originalIdentity','originalPostcheckUnknown','controllerAtTarget',
   'currentControllerBytesVerified','maintenanceBytesVerified','ownerDead','ownerMarkerCorrelated',
   'recoveryMarkerPresent','backlogReadable','snapshotReadable','protectedBeforeReadable',
   'protectedStateUnchanged','workflowEnabled','sixRunnerSetVerified','sixRunnersIdle','noOtherControllerLeases','supervisorVerified'];
  const recoveryChecks={
   shape:exact(recovery,recoveryKeys),
   identity:recovery?.schema==='ZGMINI_INSTALLED_CONTROLLER_RECOVERY_READONLY_V1'&&
    recovery.requestId==='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6'&&recovery.issueNumber===4938&&
    ['COMPLETE','INCOMPLETE','RECOVERED_INSTALLED_STATE'].includes(recovery.status)&&
    recovery.targetControllerSha==='0323d47515b6be1687f3b93084461bd095554320'&&sha40(recovery.actualControllerSha)&&
    (recovery.observationCode===null||/^RECOVERY_[A-Z0-9_]{1,80}$/.test(recovery.observationCode??'')),
   ledger:exact(ledger,['sha256','status','code','firstFail','installedShaBefore','targetSha','postIssueNumber'])&&
    sha64(ledger?.sha256)&&['RECOVERY_REQUIRED','UNAVAILABLE'].includes(ledger?.status)&&
    (ledger?.code===null||/^[A-Z0-9_]{1,80}$/.test(ledger?.code??''))&&
    (ledger?.firstFail===null||/^[A-Z0-9_]{1,80}$/.test(ledger?.firstFail??''))&&
    sha40(ledger?.installedShaBefore)&&sha40(ledger?.targetSha)&&
    (ledger?.postIssueNumber===null||Number.isSafeInteger(ledger?.postIssueNumber)),
   lease:exact(leaseEvidence,['state','ownerProcess','ownerSha256','markerSha256','ownerMarkerCorrelated'])&&
    ['HELD','UNVERIFIED','ABSENT'].includes(leaseEvidence?.state)&&['ALIVE','DEAD','UNKNOWN'].includes(leaseEvidence?.ownerProcess)&&
    sha64(leaseEvidence?.ownerSha256)&&sha64(leaseEvidence?.markerSha256)&&typeof leaseEvidence?.ownerMarkerCorrelated==='boolean',
   backlog:exact(backlog,['status','sha256','windowCount','openWindows','replayCount'])&&
    ['READ','UNAVAILABLE'].includes(backlog?.status)&&sha64(backlog?.sha256)&&
    [backlog?.windowCount,backlog?.openWindows,backlog?.replayCount].every(x=>x===null||Number.isSafeInteger(x)&&x>=0),
   snapshot:exact(snapshot,['status','sha256','controllerSourceSha','matchesInstalledBefore'])&&
    ['READ','UNAVAILABLE'].includes(snapshot?.status)&&sha64(snapshot?.sha256)&&sha40(snapshot?.controllerSourceSha)&&
    typeof snapshot?.matchesInstalledBefore==='boolean',
   protectedBefore:exact(protectedBefore,['status','sha256','currentComparison','unchanged'])&&
    ['READ','UNAVAILABLE'].includes(protectedBefore?.status)&&sha64(protectedBefore?.sha256)&&
    /^[A-Z0-9_]{2,100}$/.test(protectedBefore?.currentComparison??'')&&typeof protectedBefore?.unchanged==='boolean',
   currentHost:exact(currentHost,['status','sha256','controllerSourceSha','controllerFilesVerified'])&&
    ['READ','UNAVAILABLE'].includes(currentHost?.status)&&sha64(currentHost?.sha256)&&
    sha40(currentHost?.controllerSourceSha)&&typeof currentHost?.controllerFilesVerified==='boolean',
   maintenance:exact(maintenance,['verified'])&&typeof maintenance?.verified==='boolean',
   workflow:exact(workflow,['state'])&&['active','disabled','unknown'].includes(workflow?.state),
   runners:exact(runners,['setVerified','idle','otherControllerLeaseCount'])&&
    typeof runners?.setVerified==='boolean'&&typeof runners?.idle==='boolean'&&
    (runners?.otherControllerLeaseCount===null||Number.isSafeInteger(runners?.otherControllerLeaseCount)&&runners.otherControllerLeaseCount>=0),
   supervisor:exact(recovery?.supervisor,['evidenceAvailable','runtimeState','ownerProcessAlive','identityVerified','heartbeatFresh','childrenVerified','childCount','mode'])&&
    typeof recovery?.supervisor?.evidenceAvailable==='boolean'&&['HEALTHY','UNVERIFIED'].includes(recovery?.supervisor?.runtimeState)&&
    [recovery?.supervisor?.ownerProcessAlive,recovery?.supervisor?.identityVerified,recovery?.supervisor?.heartbeatFresh,recovery?.supervisor?.childrenVerified].every(x=>x===null||typeof x==='boolean')&&
    (recovery?.supervisor?.childCount===null||Number.isSafeInteger(recovery?.supervisor?.childCount)&&recovery?.supervisor?.childCount>=0&&recovery?.supervisor?.childCount<=6)&&
    ['LISTENING','UNKNOWN'].includes(recovery?.supervisor?.mode),
   facts:exact(facts,recoveryFactKeys)&&recoveryFactKeys.every(k=>typeof facts[k]==='boolean'),
   authorization:recovery?.operationalWrites===0&&recovery?.providerCalls===0&&recovery?.d1Writes===0&&
    recovery?.executionAuthorized===false&&recovery?.installationAuthorized===false
  };
  const failedRecoveryCheck=Object.entries(recoveryChecks).find(([,ok])=>!ok)?.[0];
  if(failedRecoveryCheck)fail('READ_ONLY_CONTROLLER_RECOVERY_'+failedRecoveryCheck.toUpperCase()+'_INVALID');
  if(request?.targetRequestId){
   const e=result?.targetInstallEvidence;
   const validFileStatus=v=>['READ','ABSENT','UNAVAILABLE'].includes(v?.status);
   const validLease=v=>exact(v,['directory','owner','marker','ownerMarkerCorrelated','ownerProcess'])&&
    ['PRESENT','ABSENT','UNAVAILABLE'].includes(v.directory)&&
    ['READ','ABSENT','UNAVAILABLE'].includes(v.owner)&&['READ','ABSENT','UNAVAILABLE'].includes(v.marker)&&
    typeof v.ownerMarkerCorrelated==='boolean'&&['ALIVE','DEAD','UNKNOWN'].includes(v.ownerProcess);
   if(!exact(e,['schema','requestId','journal','snapshot','backup','lease','admission','observationOnly','executionAuthorized','installationAuthorized'])||
    e.schema!=='ZGMINI_TARGET_INSTALL_EVIDENCE_READONLY_V1'||e.requestId!==request.targetRequestId||
    e.observationOnly!==true||e.executionAuthorized!==false||e.installationAuthorized!==false||
    !exact(e.journal,['status','sha256','identityMatched','record'])||!validFileStatus(e.journal)||
    !(e.journal.sha256===null||/^[a-f0-9]{64}$/.test(e.journal.sha256))||
    typeof e.journal.identityMatched!=='boolean'||
    !(e.journal.record===null||exact(e.journal.record,['status','stage','code','sourceSha','at']))||
    !exact(e.snapshot,['status','sha256','identityMatched','sourceSha','preimageSourceMatches','preimageManifestMatches','bundleExpectedCount','bundleReadCount','bundleMatchCount'])||
    !validFileStatus(e.snapshot)||!(e.snapshot.sha256===null||/^[a-f0-9]{64}$/.test(e.snapshot.sha256))||
    typeof e.snapshot.identityMatched!=='boolean'||!(e.snapshot.sourceSha===null||/^[a-f0-9]{40}$/.test(e.snapshot.sourceSha))||
    ![e.snapshot.preimageSourceMatches,e.snapshot.preimageManifestMatches].every(x=>x===null||typeof x==='boolean')||
    ![e.snapshot.bundleExpectedCount,e.snapshot.bundleReadCount,e.snapshot.bundleMatchCount].every(x=>x===null||Number.isSafeInteger(x)&&x>=0&&x<=19)||
    !exact(e.backup,['directory','watchdog','manifest','bundle'])||
    !['PRESENT','ABSENT','UNAVAILABLE'].includes(e.backup.directory)||
    !['READ','ABSENT','UNAVAILABLE'].includes(e.backup.watchdog)||!['READ','ABSENT','UNAVAILABLE'].includes(e.backup.manifest)||
    !e.backup.bundle||typeof e.backup.bundle!=='object'||Array.isArray(e.backup.bundle)||
    Object.keys(e.backup.bundle).length!==independentCasFiles.length||
    !independentCasFiles.every(p=>Object.hasOwn(e.backup.bundle,p)&&validFileStatus(e.backup.bundle[p])&&
     (e.backup.bundle[p].sha256===undefined||/^[a-f0-9]{64}$/.test(e.backup.bundle[p].sha256))&&
     (e.backup.bundle[p].matchesPreimage===undefined||typeof e.backup.bundle[p].matchesPreimage==='boolean'))||
    !exact(e.lease,['current','archived'])||!validLease(e.lease.current)||!validLease(e.lease.archived)||
    !exact(e.admission,['directory','ownerStatus','ownerSha256','requestId','targetMatches','pidState'])||
    !['PRESENT','ABSENT','UNAVAILABLE'].includes(e.admission.directory)||
    !['READ','ABSENT','UNAVAILABLE'].includes(e.admission.ownerStatus)||
    !(e.admission.ownerSha256===null||/^[a-f0-9]{64}$/.test(e.admission.ownerSha256))||
    !['ALIVE','DEAD','UNKNOWN'].includes(e.admission.pidState)||
    !(e.admission.requestId===null?e.admission.targetMatches===null&&e.admission.pidState==='UNKNOWN':
      /^[a-f0-9-]{36}$/.test(e.admission.requestId)&&e.admission.directory==='PRESENT'&&e.admission.ownerStatus==='READ'&&
      /^[a-f0-9]{64}$/.test(e.admission.ownerSha256??'')&&e.admission.targetMatches===(e.admission.requestId===request.targetRequestId))||
    result.expectedRunnerName!=='zgmini-pc-04')
    fail('TARGET_INSTALL_EVIDENCE_INVALID');
  }
  if(!exact(result,keys))fail('READ_ONLY_OBSERVATION_ENVELOPE_SHAPE_INVALID');
  if(Object.hasOwn(result,'taskProtection')&&(!request.targetRequestId||!validTaskProtectionObservation(result.taskProtection)))fail('READ_ONLY_OBSERVATION_TASK_PROTECTION_INVALID');
  if(Object.hasOwn(result,'watchdogRuntime')){
   const w=result.watchdogRuntime;
   if(!exact(w,['status','nodeVersion','registerHooksAvailable','ownerVerified','installedBytesVerified','installedWatchdogSha256','evidenceScope'])||
    w.evidenceScope!=='FIXED_EXECUTABLE_PROBE_NOT_IN_PROCESS'||
    !(w.status==='UNKNOWN'?w.nodeVersion===null&&w.registerHooksAvailable===null&&w.ownerVerified===false&&w.installedBytesVerified===false&&w.installedWatchdogSha256===null:
    ['COMPATIBLE','INCOMPATIBLE'].includes(w.status)&&/^v[0-9]+\.[0-9]+\.[0-9]+$/.test(w.nodeVersion??'')&&w.registerHooksAvailable===(w.status==='COMPATIBLE')&&w.ownerVerified===true&&w.installedBytesVerified===true&&/^[a-f0-9]{64}$/.test(w.installedWatchdogSha256??'')&&w.installedWatchdogSha256===result.files?.watchdog?.sha256))
    fail('READ_ONLY_OBSERVATION_RUNTIME_INVALID');
  }
  if(result.schema!=='ZGMINI_INDEPENDENT_CAS_READ_ONLY_OBSERVATION_V1'||
   !['COMPLETE','INCOMPLETE'].includes(result.status))
   fail('READ_ONLY_OBSERVATION_IDENTITY_INVALID');
  if(result.observationOnly!==true||result.executionAuthorized!==false||result.installationAuthorized!==false)
   fail('READ_ONLY_OBSERVATION_AUTHORITY_INVALID');
  if(!Array.isArray(result.activeMarkers)||result.activeMarkers.length>7||
   new Set(result.activeMarkers).size!==result.activeMarkers.length||
   !result.activeMarkers.every(x=>markerIds.has(x)))
   fail('READ_ONLY_OBSERVATION_MARKERS_INVALID');
  if(!lease||!exact(lease,['state','ownerProcess','recoveryMarker'])||
   !['ABSENT','HELD','OWNER_UNVERIFIED','UNVERIFIED'].includes(lease.state)||
   !['ALIVE','DEAD','UNKNOWN'].includes(lease.ownerProcess)||
   !['PRESENT','ABSENT','UNKNOWN'].includes(lease.recoveryMarker))
   fail('READ_ONLY_OBSERVATION_LEASE_INVALID');
  if(!files||!exact(files,['manifest','watchdog','startup','bundle','receiptAcl'])||
   !fileSafe(files.manifest)||!fileSafe(files.watchdog)||!fileSafe(files.startup))
   fail('READ_ONLY_OBSERVATION_FILES_INVALID');
  if(!files.bundle||typeof files.bundle!=='object'||Array.isArray(files.bundle)||
   ![currentWriterCasFiles,independentCasFiles].some(known=>Object.keys(files.bundle).length===known.length&&known.every(p=>Object.hasOwn(files.bundle,p)&&fileSafe(files.bundle[p]))))
   fail('READ_ONLY_OBSERVATION_BUNDLE_INVALID');
  if(!((files.receiptAcl?.status==='OBSERVED'&&exact(files.receiptAcl,['status','sha256'])&&
    /^[a-f0-9]{64}$/.test(files.receiptAcl.sha256??''))||
    (files.receiptAcl?.status==='UNAVAILABLE'&&exact(files.receiptAcl,['status']))))
   fail('READ_ONLY_OBSERVATION_ACL_INVALID');
  if(!checks||!exact(checks,checkKeys)||!checkKeys.every(k=>typeof checks[k]==='boolean'))
   fail('READ_ONLY_OBSERVATION_CHECKS_INVALID');
  if((result.status==='COMPLETE')!==checkKeys.every(k=>checks[k]))
   fail('READ_ONLY_OBSERVATION_COMPLETENESS_INVALID');
  if(!allowedOperatingRunner(result.expectedRunnerName)||
   result.preflightRequestId!==request.requestId||result.preflightIssueNumber!==event.issue.number)
   fail('READ_ONLY_OBSERVATION_PROVENANCE_INVALID');
  return result;
 }
 const keys=['status','mode','receiptPathAclSha256','preimageManifestSha256','preimageSourceSha256',
  'preimageBundleManifestSha256','preimageBundleFiles','installedModuleCount','expectedRunnerName',
  'preflightRequestId','preflightIssueNumber','sourceSha','expectedNewModules','newModulePresent','aclWrites','externalRuntimeManifestPins'];
 const current=request?.operation==='current-bundle-refresh-preimage-readonly';
 if(current)keys.push('maintenancePreimage','sharedOpsAuthPreimageFiles');
 const prior=current?independentCasFiles:currentWriterCasFiles;
 const expectedMode=current?'REFRESH_19_TO_19_CAS':'UPGRADE_16_TO_19_CAS_WITH_WRITER_A';
 if(!['writer-bundle-refresh-preimage-readonly','current-bundle-refresh-preimage-readonly'].includes(request?.operation)||
  !exact(result,keys)||result.status!=='UPGRADE_PREPARED'||result.mode!==expectedMode||
  result.installedModuleCount!==prior.length||!allowedOperatingRunner(result.expectedRunnerName)||
  result.preflightRequestId!==request.requestId||result.preflightIssueNumber!==event.issue.number||
  !Array.isArray(result.expectedNewModules)||JSON.stringify(result.expectedNewModules)!==JSON.stringify(independentCasFiles.filter(p=>!prior.includes(p)))||
  result.newModulePresent!==false||result.aclWrites!==0||
  !/^[a-f0-9]{64}$/.test(result.receiptPathAclSha256??'')||
  !/^[a-f0-9]{64}$/.test(result.preimageManifestSha256??'')||
  !/^[a-f0-9]{64}$/.test(result.preimageSourceSha256??'')||
  !/^[a-f0-9]{64}$/.test(result.preimageBundleManifestSha256??'')||
  !/^[a-f0-9]{40}$/.test(result.sourceSha??'')||
  !result.preimageBundleFiles||typeof result.preimageBundleFiles!=='object'||
  Array.isArray(result.preimageBundleFiles)||Object.keys(result.preimageBundleFiles).length!==prior.length||
  !prior.every(p=>/^[a-f0-9]{64}$/.test(result.preimageBundleFiles[p]??''))||
  !validIndependentRuntimeManifestPins(result.externalRuntimeManifestPins)||
  (current&&(!validMaintenancePreimage(result.maintenancePreimage,result.externalRuntimeManifestPins)||!validSharedOpsAuthPreimage(result.sharedOpsAuthPreimageFiles,request.schema))))
  fail('REFRESH_PREFLIGHT_RESULT_INVALID');
 return result;
}
export function validSharedOpsAuthPreimage(pins,schema=v1){
 const paths=authPaths(schema);
 return [v1,v2,v3].includes(schema)&&!!exact(pins,paths)&&paths.every(p=>typeof pins[p]==='string'&&/^[a-f0-9]{64}$/.test(pins[p])||pins[p]===null&&!p.startsWith('controller/'));
}
export function collectPreflightSourceHashes(checked,readSource){
 const current=checked.mode==='REFRESH_19_TO_19_CAS';
 const paths=authPaths(checked.schema);
 if(current&&!validSharedOpsAuthPreimage(checked.sharedOpsAuthPreimageFiles,checked.schema))fail('REFRESH_PREFLIGHT_RESULT_INVALID');
 const files=current?[...new Set([...installSourceFiles,...paths])]:installSourceFiles.filter(p=>!sharedOpsAuthFiles.includes(p));
 const hashes=Object.fromEntries(files.map(rel=>{const bytes=readSource(checked.sourceSha,rel);if(!Buffer.isBuffer(bytes))fail('REFRESH_PREFLIGHT_SOURCE_BYTES_INVALID');return [rel,hash(bytes)];}));
 if(current&&paths.some(p=>p.startsWith('controller/')&&hashes[p]!==checked.sharedOpsAuthPreimageFiles[p]))fail('REFRESH_PREFLIGHT_CONTROLLER_SOURCE_DRIFT');
 return hashes;
}
// Pure evidence binding for the existing owner approval file; never grants approval.
export function bindProtectedAuthApprovalEvidence({receipt,approval,expectedPreflightRequestId,expectedPreflightIssueNumber,readSource,validateApproval}={}){
 const deny=()=>fail('REFRESH_APPROVAL_EVIDENCE_INVALID');
 if(![v1,v2,v3].includes(receipt?.schema)||receipt.status!=='PASS'||receipt.mode!=='REFRESH_19_TO_19_CAS'||receipt.executionAuthorized!==false||receipt.installationAuthorized!==false||!expectedPreflightRequestId||receipt.requestId!==expectedPreflightRequestId||!Number.isSafeInteger(expectedPreflightIssueNumber)||expectedPreflightIssueNumber<1||receipt.issueNumber!==expectedPreflightIssueNumber||approval?.mode!==receipt.mode||approval.sourceSha!==receipt.sourceSha||approval.expectedRunnerName!==receipt.runnerName||typeof validateApproval!=='function'||typeof readSource!=='function')deny();
 for(const k of ['preimageManifestSha256','preimageSourceSha256','preimageBundleManifestSha256','receiptPathAclSha256','preimageBundleFiles','externalRuntimeManifestPins'])
  if(receipt[k]===undefined||JSON.stringify(approval[k])!==JSON.stringify(receipt[k]))deny();
 const files=collectPreflightSourceHashes(receipt,readSource);
 if(!exact(receipt.sourceFileHashes,Object.keys(files))||!Object.keys(files).every(p=>receipt.sourceFileHashes[p]===files[p]))deny();
 if(approval.files!==undefined&&(!exact(approval.files,Object.keys(files))||!Object.keys(files).every(p=>approval.files[p]===files[p])))deny();
 if(approval.sharedOpsAuthPreimageFiles!==undefined&&(!validSharedOpsAuthPreimage(approval.sharedOpsAuthPreimageFiles,receipt.schema)||!authPaths(receipt.schema).every(p=>approval.sharedOpsAuthPreimageFiles[p]===receipt.sharedOpsAuthPreimageFiles[p])))deny();
 const candidate={...approval,files,sharedOpsAuthPreimageFiles:{...receipt.sharedOpsAuthPreimageFiles}};
 validateApproval(candidate);
 const bytes=Buffer.from(JSON.stringify(candidate,null,2)+'\n','utf8');
 return {candidate,bytes,manifestSha256:hash(bytes),executionAuthorized:false,installationAuthorized:false};
}
export function classifyPreflightOutcome({jobResult,checkoutOutcome,preflightOutcome,payload}={}){
 const safeCode=/^[A-Z0-9_]{1,80}$/;
 if(jobResult==='success'&&payload?.status==='UPGRADE_PREPARED')
  return Object.freeze({status:'PASS',code:'PREIMAGE_VERIFIED'});
 if(jobResult==='success'&&payload?.schema==='ZGMINI_INDEPENDENT_CAS_READ_ONLY_OBSERVATION_V1'&&
  ['COMPLETE','INCOMPLETE'].includes(payload.status))
  return Object.freeze({status:'OBSERVED',code:payload.status==='COMPLETE'
   ?'READ_ONLY_OBSERVATION_COMPLETE':'READ_ONLY_OBSERVATION_INCOMPLETE'});
 if(preflightOutcome==='failure'&&payload?.status==='BLOCKED'&&safeCode.test(payload.code??'')){
  const allowed=new Set(independentCasTransitionMarkers.map(x=>x.id));
  const a=Array.isArray(payload.activeMarkers)&&payload.activeMarkers.length<=7&&
   new Set(payload.activeMarkers).size===payload.activeMarkers.length&&payload.activeMarkers.every(x=>allowed.has(x))
   ?Object.freeze([...payload.activeMarkers]):undefined;
  let lease;
  const c=payload.controllerInstallLease;
  if(c&&['HELD','OWNER_UNVERIFIED','UNVERIFIED'].includes(c.state)&&
   ['ALIVE','DEAD','UNKNOWN'].includes(c.ownerProcess)&&['PRESENT','ABSENT','UNKNOWN'].includes(c.recoveryMarker))
   lease=Object.freeze({state:c.state,ownerProcess:c.ownerProcess,recoveryMarker:c.recoveryMarker});
  return Object.freeze({status:'FAILED',code:payload.code,...(a?{activeMarkers:a}:{}),...(lease?{controllerInstallLease:lease}:{})});
 }
 if(jobResult==='skipped')
  return Object.freeze({status:'UNKNOWN',code:'PREFLIGHT_JOB_SKIPPED'});
 if(checkoutOutcome==='failure')
  return Object.freeze({status:'UNKNOWN',code:'SOURCE_CHECKOUT_FAILED'});
 if(preflightOutcome==='skipped')
  return Object.freeze({status:'UNKNOWN',code:'PREFLIGHT_NOT_EXECUTED'});
 if(jobResult==='cancelled')
  return Object.freeze({status:'UNKNOWN',code:'PREFLIGHT_INTERRUPTED'});
 if(!payload)
  return Object.freeze({status:'UNKNOWN',code:'PREFLIGHT_RESULT_MISSING'});
 return Object.freeze({status:'UNKNOWN',code:'PREFLIGHT_RESULT_UNCONFIRMED'});
}
export async function postOnceOrReconcile({findExisting,post}={}){
 if(typeof findExisting!=='function'||typeof post!=='function')fail('REFRESH_PREFLIGHT_DELIVERY_CONTRACT_INVALID');
 if(await findExisting())return 'EXISTING';
 try{await post();return 'POSTED';}
 catch(error){
  if(await findExisting())return 'RECONCILED';
  throw error;
 }
}
async function main(){
 if(!process.env.GITHUB_TOKEN||!process.env.GITHUB_EVENT_PATH||!process.env.RUNNER_TEMP)
  fail('REFRESH_PREFLIGHT_DELIVERY_ENV_DENIED');
 const event=read(process.env.GITHUB_EVENT_PATH),request=validateEvent(event);
 const file=path.join(process.env.RUNNER_TEMP,'independent-cas-refresh-preflight.json');
 let payload=null;try{payload=read(file);}catch{}
 const outcome=classifyPreflightOutcome({
  jobResult:process.env.PREFLIGHT_JOB_RESULT,
  checkoutOutcome:process.env.PREFLIGHT_CHECKOUT_OUTCOME,
  preflightOutcome:process.env.PREFLIGHT_STEP_OUTCOME,
  payload
 });
 const marker='<!-- independent-cas-refresh-preflight:'+request.requestId+' -->';
 let safe,body;
 if(outcome.status==='OBSERVED'){
  const checked=validateResult(payload,request,event);
  safe={
   schema:'ZGMINI_INDEPENDENT_CAS_READ_ONLY_OBSERVATION_V1',
   requestId:request.requestId,issueNumber:event.issue.number,status:checked.status,
   runnerName:checked.expectedRunnerName,observationOnly:true,
   runId:process.env.GITHUB_RUN_ID,sourceSha:process.env.GITHUB_SHA,
   activeMarkers:checked.activeMarkers,controllerInstallLease:checked.controllerInstallLease,
   files:checked.files,checks:checked.checks,controllerRecovery:checked.controllerRecovery,
   ...(request.targetRequestId?{targetInstallEvidence:checked.targetInstallEvidence}:{}),
   ...(checked.watchdogRuntime?{watchdogRuntime:checked.watchdogRuntime}:{}),
   ...(checked.taskProtection?{taskProtection:checked.taskProtection}:{}),
   executionAuthorized:false,installationAuthorized:false
  };
  body=[marker,'Independent operational Runner read-only observation — '+checked.status,
   'This receipt contains diagnostic observations only. It grants no installation, execution, or Writer authorization.',
   JSON.stringify(safe,null,2)].join(String.fromCharCode(10));
 }else if(outcome.status==='PASS'){
  const checked=validateResult(payload,request,event);
  const repoRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const head=execFileSync('git',['rev-parse','HEAD'],{cwd:repoRoot,encoding:'utf8',
   windowsHide:true,timeout:15000}).trim();
  if(head!==checked.sourceSha)fail('REFRESH_PREFLIGHT_SOURCE_HEAD_CHANGED');
  const sourceFileHashes=collectPreflightSourceHashes({...checked,schema:request.schema},(sha,rel)=>execFileSync('git',['show',sha+':'+rel],{cwd:repoRoot,windowsHide:true,timeout:30000,maxBuffer:8*1024*1024}));
  safe={
   schema:request.schema,
   requestId:request.requestId,issueNumber:event.issue.number,status:'PASS',
   mode:checked.mode,runnerName:checked.expectedRunnerName,sourceSha:checked.sourceSha,
   preimageManifestSha256:checked.preimageManifestSha256,
   preimageSourceSha256:checked.preimageSourceSha256,
   preimageBundleManifestSha256:checked.preimageBundleManifestSha256,
   receiptPathAclSha256:checked.receiptPathAclSha256,
   preimageBundleFiles:checked.preimageBundleFiles,sourceFileHashes,
   installedModuleCount:checked.installedModuleCount,expectedNewModules:checked.expectedNewModules,newModulePresent:false,aclWrites:0,
   externalRuntimeManifestPins:checked.externalRuntimeManifestPins,
   ...(request.operation==='current-bundle-refresh-preimage-readonly'?{maintenancePreimage:checked.maintenancePreimage,sharedOpsAuthPreimageFiles:checked.sharedOpsAuthPreimageFiles}:{}),
   executionAuthorized:false,installationAuthorized:false
  };
  body=[marker,'Independent operational Runner '+checked.mode+' CAS preflight — READ ONLY',
   'This receipt grants no install or Writer authorization.','```json',JSON.stringify(safe,null,2),'```'].join(String.fromCharCode(10));
 }else{
  safe={schema:request.schema,
   requestId:request.requestId,issueNumber:event.issue.number,status:outcome.status,
   code:outcome.code,...(outcome.activeMarkers?{activeMarkers:outcome.activeMarkers}:{}),...(outcome.controllerInstallLease?{controllerInstallLease:outcome.controllerInstallLease}:{}),preflightJobResult:process.env.PREFLIGHT_JOB_RESULT??'unknown',
   checkoutOutcome:process.env.PREFLIGHT_CHECKOUT_OUTCOME??'unknown',
   preflightOutcome:process.env.PREFLIGHT_STEP_OUTCOME??'unknown',
   retryAuthorized:false,executionAuthorized:false,installationAuthorized:false};
  body=[marker,'Independent operational Runner 16-module refresh preflight — '+outcome.status,
   outcome.status==='FAILED'?'The read-only preflight failed. Do not rerun this request. Inspect the code and create a new Owner request only after the cause is corrected.':
    'The read-only preflight result could not be confirmed. No PASS is asserted. Do not assume the local state was checked.',
   'This record grants no install or Writer authorization.','```json',JSON.stringify(safe,null,2),'```'].join(String.fromCharCode(10));
 }
 // One terminal marker per request. If a post response is ambiguous, reread
 // comments once; never blindly retry a write that may already have succeeded.
 const delivery=await postOnceOrReconcile({
  findExisting:()=>{
   const prior=JSON.parse(ghRun(['issue','view',String(event.issue.number),'--repo',REPO,'--json','comments']));
   return prior.comments?.some(c=>typeof c.body==='string'&&c.body.includes(marker))===true;
  },
  post:()=>ghRun(['issue','comment',String(event.issue.number),'--repo',REPO,'--body',body])
 });
 if(delivery==='EXISTING'||delivery==='RECONCILED'){
  console.log(JSON.stringify({status:delivery,requestId:request.requestId}));return;
 }
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
  '### Read-only 16-module preimage '+outcome.status+'\n\n'+JSON.stringify(safe,null,2)+'\n');
 console.log(JSON.stringify({status:outcome.status==='PASS'?'RECEIPT_POSTED':outcome.status,requestId:request.requestId}));
}

// Owner-side candidate preparation only. No approval publication or host writes.
export function prepareApprovalCandidateCommand(args,{readJson,readSource,validateApproval=validateInstallApproval}={}){
 if(!Array.isArray(args)||args.length!==5||args[0]!=='--prepare-approval-candidate'||typeof readJson!=='function'||typeof readSource!=='function')fail('REFRESH_APPROVAL_COMMAND_INVALID');
 const [,receiptPath,approvalPath,expectedPreflightRequestId,issue]=args;
 if(!receiptPath||!approvalPath||! /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(expectedPreflightRequestId)||! /^[1-9][0-9]*$/.test(issue))fail('REFRESH_APPROVAL_COMMAND_INVALID');
 const receipt=readJson(receiptPath),approval=readJson(approvalPath);
 return bindProtectedAuthApprovalEvidence({receipt,approval,expectedPreflightRequestId,expectedPreflightIssueNumber:Number(issue),readSource,validateApproval});
}
// Authenticate the existing hosted receipt, not a caller-supplied JSON file.
export function authenticateApprovalReceipt({issue,comment,run,jobs,requestId,issueNumber,commentId,runId,receiptSha256}){
 const deny=()=>fail('REFRESH_APPROVAL_RECEIPT_UNVERIFIED');
 const owner=u=>u?.id===OWNER_ID&&u.login===OWNER;
 const marker='<!-- independent-cas-refresh-preflight:'+requestId+' -->';
 if(issue?.number!==issueNumber||!owner(issue.user)||issue.title!=='pc-independent-cas-refresh-preimage'||issue.pull_request!=null||!issue.labels?.some(x=>x.name==='pc-maintenance'))deny();
 let request;try{request=JSON.parse(issue.body);}catch{deny();}
 if(!exact(request,['schema','operation','requestId'])||issue.body!==JSON.stringify(request)||![v1,v2,v3].includes(request.schema)||request.operation!=='current-bundle-refresh-preimage-readonly'||request.requestId!==requestId)deny();
 if(comment?.id!==commentId||comment.user?.id!==41898282||comment.user?.login!=='github-actions[bot]'||comment.issue_url!=='https://api.github.com/repos/'+REPO+'/issues/'+issueNumber||comment.created_at!==comment.updated_at||typeof comment.body!=='string'||!comment.body.startsWith(marker+'\n')||hash(Buffer.from(comment.body))!==receiptSha256)deny();
 if(run?.id!==runId||run.repository?.id!==1442936296||run.head_repository?.id!==1442936296||!owner(run.actor)||run.event!=='issues'||run.run_attempt!==1||run.head_branch!=='main'||run.path!=='.github/workflows/pc-independent-cas-refresh-preflight.yml'||run.status!=='completed'||run.conclusion!=='success')deny();
 const started=Date.parse(run.created_at),posted=Date.parse(comment.created_at),ended=Date.parse(run.updated_at),opened=Date.parse(issue.created_at);
 if(![started,posted,ended,opened].every(Number.isFinite)||started<opened||started-opened>300000||posted<started||posted>ended||!Number.isFinite(Date.parse(issue.updated_at))||Date.parse(issue.updated_at)<posted)deny();
 const readJobs=jobs?.filter(j=>j.name==='refresh-preimage-readonly')??[],deliveryJobs=jobs?.filter(j=>j.name==='deliver-readonly-receipt')??[];
 if(readJobs.length!==1||deliveryJobs.length!==1||readJobs[0].runner_name!=='zgmini-pc-04'||![...readJobs,...deliveryJobs].every(j=>j.run_id===runId&&j.conclusion==='success'))deny();
 const delivery=deliveryJobs[0],ds=Date.parse(delivery.started_at),de=Date.parse(delivery.completed_at);
 if(!Number.isFinite(ds)||!Number.isFinite(de)||posted<ds||posted>de)deny();
 const blocks=comment.body.match(/\x60\x60\x60json\n([\s\S]*?)\n\x60\x60\x60/g);
 if(blocks?.length!==1)deny();
 let receipt;try{receipt=JSON.parse(blocks[0].slice(8,-4));}catch{deny();}
 if(receipt.schema!==request.schema||receipt.sourceSha!==run.head_sha||receipt.requestId!==requestId||receipt.issueNumber!==issueNumber||receipt.runnerName!==readJobs[0].runner_name)deny();
 return receipt;
}
async function runEntry(){
 if(process.argv[2]==='--prepare-authenticated-approval-candidate'){
  const [, , ,approvalPath,requestId,issueRaw,commentRaw,runRaw,receiptSha256]=process.argv;
  if(process.argv.length!==9||!approvalPath||! /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestId)||![issueRaw,commentRaw,runRaw].every(v=>/^[1-9][0-9]*$/.test(v)&&Number.isSafeInteger(Number(v)))||! /^[a-f0-9]{64}$/.test(receiptSha256))fail('REFRESH_APPROVAL_COMMAND_INVALID');
  const api=rel=>JSON.parse(ghRun(['api','repos/'+REPO+'/'+rel]));
  const issueNumber=Number(issueRaw),commentId=Number(commentRaw),runId=Number(runRaw);
  const issue=api('issues/'+issueNumber),comment=api('issues/comments/'+commentId),run=api('actions/runs/'+runId),page=api('actions/runs/'+runId+'/jobs?per_page=100');
  if(page.total_count!==page.jobs?.length)fail('REFRESH_APPROVAL_RECEIPT_UNVERIFIED');
  const receipt=authenticateApprovalReceipt({issue,comment,run,jobs:page.jobs,requestId,issueNumber,commentId,runId,receiptSha256});
  const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const out=bindProtectedAuthApprovalEvidence({receipt,approval:read(approvalPath),expectedPreflightRequestId:requestId,expectedPreflightIssueNumber:issueNumber,validateApproval:validateInstallApproval,readSource:(sha,rel)=>execFileSync('git',['show',sha+':'+rel],{cwd:root,windowsHide:true,timeout:30000,maxBuffer:8*1024*1024})});
  console.log(JSON.stringify({status:'CANDIDATE_PREPARED',receiptAuthenticated:true,commentId,runId,receiptSha256,requestId:out.candidate.requestId,sourceSha:out.candidate.sourceSha,manifestSha256:out.manifestSha256,candidateBase64:out.bytes.toString('base64'),executionAuthorized:false,installationAuthorized:false}));return;
 }
 if(process.argv[2]!=='--prepare-approval-candidate')return main();
 const repoRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
 const out=prepareApprovalCandidateCommand(process.argv.slice(2),{readJson:read,readSource:(sha,rel)=>{
  if(!/^[a-f0-9]{40}$/.test(sha??''))fail('REFRESH_APPROVAL_SOURCE_INVALID');
  return execFileSync('git',['show',sha+':'+rel],{cwd:repoRoot,windowsHide:true,timeout:30000,maxBuffer:8*1024*1024});
 }});
 // stdout is an envelope, not an install approval file. Exact candidate bytes
 // are carried separately so the owner can review and register them explicitly.
 console.log(JSON.stringify({status:'CANDIDATE_PREPARED',receiptAuthenticated:false,requestId:out.candidate.requestId,sourceSha:out.candidate.sourceSha,manifestSha256:out.manifestSha256,candidateBase64:out.bytes.toString('base64'),executionAuthorized:false,installationAuthorized:false}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
 runEntry().catch(e=>{console.log(JSON.stringify({status:'BLOCKED',code:/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'REFRESH_PREFLIGHT_REPORT_FAILED'}));process.exitCode=1;});
