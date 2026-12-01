// Fixed-root operator recovery. Does not install, kill, delete leases or retry.
// First supported write: archive a dead pre-validation install lease whose
// original Controller is byte-verified and whose update never staged or paused.
import fs from 'node:fs';
import {classify5259InstalledRecoveryReadiness} from '../controller/installed-recovery-readiness-5259.mjs';
import {maintenanceLockStatus} from './maintenance-lock.mjs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const control='E:/ZGmini/automation/pc-control',root='E:/ZGmini/automation/pc-maintenance';
const repo=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const repository='ansqhd5774-Choi/zgmini-pc-control',gh='C:/Program Files/GitHub CLI/gh.exe';
const digest=b=>createHash('sha256').update(b).digest('hex');
export function verifyMaintenanceManifest(installed,rootDir,readBytes=fs.readFileSync){
 // Verified final pre-upgrade Windows six-file source (464 POSTFF V2).
 // A newer source must carry its seventh runtime module, even if its manifest
 // falsely shrinks to six internally consistent file hashes.
 const legacySixSource='4f076a0228f8ba9598e85b7d0f64f161b6b7c8a4';
 const original=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
  'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs',
  'tools/update.mjs','tools/maintenance-ancestry.vbs'];
 const next=[...original,'tools/source-bundle-register.mjs'];
 const files=installed?.files;
 if(installed?.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'
  ||!files||typeof files!=='object'||Array.isArray(files))return false;
 const keys=Object.keys(files),expected=keys.length===6&&installed.sourceSha===legacySixSource
  ?original:keys.length===7&&/^[a-f0-9]{40}$/.test(installed.sourceSha??'')?next:null;
 if(!expected||!keys.every(p=>expected.includes(p)))return false;
 return expected.every(p=>/^[a-f0-9]{64}$/.test(files[p]??'')
  &&digest(readBytes(path.join(rootDir,p)))===files[p]);
}
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
// Operator-only, bounded evidence labels: never return raw paths, source bytes,
// Git/GitHub stderr or credentials when an inspect step fails.
export function inspectEvidenceFile(file,label,readFile=fs.readFileSync){
 need(/^[A-Z][A-Z0-9_]+$/.test(label),'RECOVERY_INVALID_EVIDENCE_LABEL');
 let bytes;
 try{bytes=readFile(file);}catch(e){
  need(false,label+(e?.code==='ENOENT'?'_MISSING':'_UNREADABLE'));
 }
 let value;
 try{value=JSON.parse(bytes);}catch{need(false,label+'_INVALID_JSON');}
 need(value!==null&&typeof value==='object'&&!Array.isArray(value),label+'_INVALID_JSON');
 return {bytes,value};
}
const inspectStep=(label,fn)=>{try{return fn();}catch(e){
 if(typeof e?.code==='string'&&/^(RECOVERY_|ROLLBACK_)[A-Z0-9_]+$/.test(e.code))throw e;
 need(false,label);
}};
const alive=pid=>{try{process.kill(pid,0);return true;}catch(e){return e.code==='ESRCH'?false:null;}};
const put=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n',{flag:'wx',mode:0o600});
const github=route=>inspectStep('RECOVERY_GITHUB_QUERY_UNAVAILABLE',()=>JSON.parse(execFileSync(gh,['api',`repos/${repository}/${route}`],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:3e6})));

export function classifyRecovery(s){
 const checks={
  REQUEST_IDENTITY:s.identityVerified===true,
  DEAD_INSTALL_OWNER:s.ownerAlive===false,
  PREVALIDATION_ONLY:s.ledger?.status==='RECOVERY_REQUIRED'&&s.ledger?.firstFail==='RECEIVED'
    &&s.ledger?.phase==='RECOVERY_REQUIRED'&&!s.ledger?.postIssueNumber,
  ORIGINAL_BYTES:s.controllerVerified===true&&s.actualSha===s.ledger?.installedShaBefore,
  NO_UPDATE_ARTIFACTS:s.backupExists===false&&s.backlogExists===false,
  // Historical prevalidation must not have paused intake; current workflow
  // activation is independently checked by Watchdog before any restart.
  NO_PAUSE:s.ledger?.intakePaused===false&&s.ledger?.workflowEnabled===true,
  // The untouched archive does not stop or replace Runner processes.
  // Keep local lease exclusion because releasing the install lease can resume Watchdog.
  NO_OTHER_CONTROL_LEASES:s.otherLeaseCount===0,
  MAINTAINER_BYTES:s.maintenanceVerified===true,
 };
 const failed=Object.keys(checks).filter(k=>!checks[k]);
 return {status:failed.length?'RECOVERY_REQUIRED':'ABORT_UNTOUCHED_ELIGIBLE',
  code:failed[0]??'PREVALIDATION_ABORT_VERIFIED',checks,
  next:failed.length?'RECONCILE_FAILED_CHECKS_NO_INSTALL_OR_LOCK_CHANGE':'ARCHIVE_DEAD_LEASE_PRESERVE_ORIGINAL_REQUEST'};
}

export function archiveUntouched({root:base,requestId,ownerBytes,markerBytes,ledgerBytes,observe,isAlive=alive}){
 const dir=path.join(base,'leases/controller-install');
 const claim=path.join(base,'leases/controller-recovery');
 fs.mkdirSync(claim); // Separate atomic single-recovery reservation.
 const claimFile=path.join(claim,'owner.json'),claimNonce=randomUUID();
 // If this write fails the empty claim remains fail-closed for inspection.
 put(claimFile,{pid:process.pid,nonce:claimNonce,requestId,at:new Date().toISOString()});
 let keep=false;
 try{
  const current=()=>{
   need(fs.readFileSync(path.join(dir,'owner.json')).equals(ownerBytes)&&
    fs.readFileSync(path.join(dir,'RECOVERY_REQUIRED.json')).equals(markerBytes)&&
    fs.readFileSync(path.join(base,'ledger',requestId+'.json')).equals(ledgerBytes),'RECOVERY_EVIDENCE_CHANGED');
   need(isAlive(JSON.parse(ownerBytes).pid)===false,'RECOVERY_OWNER_NOT_DEAD');
  };
  current();
  const state=observe();need(classifyRecovery(state).status==='ABORT_UNTOUCHED_ELIGIBLE','RECOVERY_NOT_ELIGIBLE');
  const out=path.join(base,'recovery');fs.mkdirSync(out,{recursive:true});
  const id=requestId+'-'+randomUUID(),record=path.join(out,id+'.json');
  const archive=path.join(out,id+'.lease');
  const result={schema:'ZGMINI_PC_RECOVERY_RESULT_V1',requestId,status:'PREPARED',
   code:'PREVALIDATION_ABORT_PREPARED',actualControllerSha:state.actualSha,
   originalLedgerSha256:digest(ledgerBytes),ownerSha256:digest(ownerBytes),markerSha256:digest(markerBytes),
   archiveName:path.basename(archive),at:new Date().toISOString(),controllerChanged:false,
   originalRequestRetried:false,coreDbD1Writes:0};
  put(record,result);
  current();
  // Preserve the whole lease and original request. No unlink of recovery marker.
  fs.renameSync(dir,archive);keep=true;
  const complete={...result,status:'ABORTED_UNTOUCHED',code:'DEAD_PREVALIDATION_LEASE_ARCHIVED',
   next:'VERIFY_EXISTING_WATCHDOG_AND_SUPERVISOR_THEN_FIX_PREFLIGHT_BEFORE_NEW_APPROVED_REQUEST'};
  put(path.join(out,id+'.complete.json'),complete);
  keep=false;return complete;
 }finally{if(!keep){need(json(claimFile).nonce===claimNonce,'RECOVERY_CLAIM_CHANGED');fs.unlinkSync(claimFile);fs.rmdirSync(claim);}}
}

export function verifyOperatingRunners(rows){
 const names=Array.from({length:6},(_,i)=>'zgmini-pc-0'+(i+1));
 if(!Array.isArray(rows))return {runnerSetVerified:false,runnersIdle:false};
 const operating=rows.filter(x=>names.includes(x?.name));
 return {runnerSetVerified:operating.length===6&&names.every(n=>operating.filter(x=>x.name===n&&x.status==='online').length===1),
  runnersIdle:operating.length===6&&operating.every(x=>x.busy===false)};
}

// A GitHub runner-list 403 is an unknown observation, not proof of offline
// runners. Preserve read-only ledger diagnostics; roster availability is not local lease exclusion.
export function inspectOperatingRunners(query){
 let result;
 try{result=query();}catch{return {
  ...verifyOperatingRunners(null),runnerQueryStatus:'UNAVAILABLE'};}
 if(!Array.isArray(result?.runners))return {
  ...verifyOperatingRunners(null),runnerQueryStatus:'UNVERIFIED'};
 return {...verifyOperatingRunners(result.runners),runnerQueryStatus:'VERIFIED'};
}


const REC4938='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
const TARGET4938='0323d47515b6be1687f3b93084461bd095554320';

/**
 * Fixed, read-only evidence projection for the already-installed #4938 update.
 * It never authorizes, archives, unlocks, rolls back, retries or installs.
 * All paths are constants derived from the original request ID.
 */
// Remote workflow observation must not discard local recovery evidence.
export function inspectWorkflowState(query){
 try{
  const state=query()?.state;
  return ['active','disabled_manually','disabled_inactivity'].includes(state)?state:null;
 }catch{return null;}
}

export function verifyObservedSupervisor(status){
 const s=status?.supervisor;
 return s?.ownerProcessAlive===true&&s.identityVerified===true&&
  s.heartbeatFresh===true&&s.childrenVerified===true&&s.mode==='LISTENING';
}

export function readCompletedRecovery4938({base=root,controlRoot=control,approval=null,io=fs}={}){
 try{
  const direct=(file,directory=false)=>{let x=path.resolve(file);for(;;){const st=io.lstatSync(x);if(st.isSymbolicLink()||(x===path.resolve(file)?directory?!st.isDirectory():!st.isFile()||st.nlink!==1:!st.isDirectory()))throw Error('UNTRUSTED_ARCHIVE');const parent=path.dirname(x);if(parent===x)break;x=parent;}};
  const bytes=file=>{direct(file);const st=io.lstatSync(file);if(st.size<1||st.size>131072)throw Error('ARCHIVE_SIZE');return io.readFileSync(file);};
  const recovery=path.join(base,'recovery');direct(recovery,true);
  const matches=io.readdirSync(recovery).filter(n=>n.startsWith(REC4938+'-installed-')&&n.endsWith('.complete.json'));
  if(matches.length!==1||io.existsSync(path.join(base,'leases/controller-install')))return null;
  const complete=JSON.parse(bytes(path.join(recovery,matches[0]))),stem=matches[0].slice(0,-'.complete.json'.length);
  const archive=path.join(recovery,stem+'.lease');direct(archive,true);
  const ownerBytes=bytes(path.join(archive,'owner.json')),markerBytes=bytes(path.join(archive,'RECOVERY_REQUIRED.json'));
  const approved=approval??JSON.parse(bytes(path.join(repo,'approvals/maintenance-recoveries',REC4938+'.installed.json')));
  const casKeys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256','snapshotSha256','protectionSha256','writerSha256'];
  if(Object.keys(approved.casDigests??{}).length!==casKeys.length||!casKeys.every(k=>/^[a-f0-9]{64}$/.test(approved.casDigests[k]??''))||approved.approved!==true||complete.schema!=='ZGMINI_PC_INSTALLED_RECOVERY_RESULT_V1'||
   JSON.stringify(Object.entries(complete.casDigests??{}).sort())!==JSON.stringify(Object.entries(approved.casDigests??{}).sort())||
   !(approved.operation==='RECONCILE_INSTALLED'&&approved.requestId===REC4938&&approved.issueNumber===4938&&
    complete.requestId===REC4938&&complete.installedSha===TARGET4938&&approved.targetControllerSha===TARGET4938&&
    /^[a-f0-9]{40}$/.test(approved.sourceSha??'')&&complete.sourceSha===approved.sourceSha&&
    complete.status==='RECOVERED_INSTALLED_STATE'&&complete.code==='INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN'&&
    complete.leaseArchived===true&&complete.historicalPostcheck==='OUTCOME_UNKNOWN'&&complete.historicalLedgerPreserved===true&&
    complete.originalRequestRetried===false&&complete.controllerChanged===false&&complete.writerChanged===false&&complete.workflowChanged===false&&complete.dbD1Writes===0&&
    digest(ownerBytes)===approved.casDigests.ownerSha256&&digest(markerBytes)===approved.casDigests.markerSha256))return null;
  const historical={ledger:path.join(base,'ledger',REC4938+'.json'),backlog:path.join(base,'backlog',REC4938+'.json'),snapshot:path.join(controlRoot,'backups/controller-update-'+REC4938,'snapshot/host.json'),protection:path.join(controlRoot,'backups/controller-update-'+REC4938,'PROTECTED_BEFORE.json')};
  const files=Object.fromEntries(Object.entries(historical).map(([name,p])=>[name,bytes(p)]));
  if(Object.entries(files).some(([name,b])=>digest(b)!==approved.casDigests[name==='protection'?'protectionSha256':name+'Sha256']))return null;
  return {complete,files,ownerSha256:digest(ownerBytes),markerSha256:digest(markerBytes)};
 }catch{return null;}
}
export function recovered4938Projection(evidence,{host=null,hostSha256=null}={}){
 const {files}=evidence,ledger=JSON.parse(files.ledger),backlog=JSON.parse(files.backlog),snapshot=JSON.parse(files.snapshot);
 const factNames=['originalIdentity','originalPostcheckUnknown','controllerAtTarget','currentControllerBytesVerified','maintenanceBytesVerified','ownerDead','ownerMarkerCorrelated','recoveryMarkerPresent','backlogReadable','snapshotReadable','protectedBeforeReadable','protectedStateUnchanged','workflowEnabled','sixRunnerSetVerified','sixRunnersIdle','noOtherControllerLeases','supervisorVerified'];
 const facts=Object.fromEntries(factNames.map(k=>[k,false]));Object.assign(facts,{originalIdentity:true,originalPostcheckUnknown:true,ownerDead:true,ownerMarkerCorrelated:true,backlogReadable:true,snapshotReadable:true,protectedBeforeReadable:true,noOtherControllerLeases:true});
 return {schema:'ZGMINI_INSTALLED_CONTROLLER_RECOVERY_READONLY_V1',requestId:REC4938,issueNumber:4938,status:'RECOVERED_INSTALLED_STATE',targetControllerSha:TARGET4938,actualControllerSha:host?.controllerSourceSha??null,observationCode:'RECOVERY_COMPLETION_ARCHIVE_VERIFIED',
 originalLedger:{sha256:digest(files.ledger),status:ledger.status,code:ledger.code,firstFail:ledger.firstFail,installedShaBefore:ledger.installedShaBefore,targetSha:ledger.targetSha,postIssueNumber:ledger.postIssueNumber??null},
 lease:{state:'ABSENT',ownerProcess:'DEAD',ownerSha256:evidence.ownerSha256,markerSha256:evidence.markerSha256,ownerMarkerCorrelated:true},
 backlog:{status:'READ',sha256:digest(files.backlog),windowCount:backlog.windows?.length??null,openWindows:backlog.windows?.filter(x=>!x.resumedAt).length??null,replayCount:backlog.replays?Object.keys(backlog.replays).length:null},
 snapshot:{status:'READ',sha256:digest(files.snapshot),controllerSourceSha:snapshot.controllerSourceSha??null,matchesInstalledBefore:snapshot.controllerSourceSha===ledger.installedShaBefore},
 protectedBefore:{status:'READ',sha256:digest(files.protection),currentComparison:'RECOVERY_HISTORICAL_COMPLETION_VERIFIED',unchanged:false},
 currentHost:{status:host?'READ':'UNAVAILABLE',sha256:hostSha256,controllerSourceSha:host?.controllerSourceSha??null,controllerFilesVerified:false},maintenance:{verified:false},workflow:{state:'unknown'},runners:{setVerified:false,idle:false,otherControllerLeaseCount:0},
 supervisor:{evidenceAvailable:false,runtimeState:'UNVERIFIED',ownerProcessAlive:null,identityVerified:null,heartbeatFresh:null,childrenVerified:null,childCount:null,mode:'UNKNOWN'},facts,operationalWrites:0,providerCalls:0,d1Writes:0,executionAuthorized:false,installationAuthorized:false};
}
export async function observeInstalledControllerRecovery4938(){
 const completed=readCompletedRecovery4938();
 if(completed){let host=null,hostSha256=null;try{const b=fs.readFileSync(path.join(control,'host.json'));host=JSON.parse(b);hostSha256=digest(b);}catch{}return recovered4938Projection(completed,{host,hostSha256});}

 const before=observe(REC4938),state=before.state;
 const {readFixedReadonlyBytes}=await import('../controller/fixed-readonly-bytes.mjs');
 const {collectAutomationStatus}=await import('./automation-status.mjs');
 let supervisorStatus=null;
 try{supervisorStatus=collectAutomationStatus(['--request-id',REC4938]);}catch{}
 const {protectedSnapshot}=await import('./update.mjs');
 const {selectPreservedRecoveryProtection}=await import('./maintenance-contract.mjs');
 const read=(file,verifiedRoot,maxBytes)=>{
  const value=readFixedReadonlyBytes(file,{verifiedRoot,minBytes:1,maxBytes});
  return value?.ok===true?{status:'READ',bytes:value.bytes,sha256:digest(value.bytes)}:
   {status:'UNAVAILABLE',code:'RECOVERY_EVIDENCE_UNREADABLE'};
 };
 const decode=(item)=>{
  if(item.status!=='READ')return null;
  try{const value=JSON.parse(item.bytes.toString('utf8'));
   return value&&typeof value==='object'&&!Array.isArray(value)?value:null;
  }catch{return null;}
 };
 const files={
  ledger:read(path.join(root,'ledger',REC4938+'.json'),root,131072),
  backlog:read(path.join(root,'backlog',REC4938+'.json'),root,131072),
  snapshot:read(path.join(control,'backups/controller-update-'+REC4938,'snapshot/host.json'),control,65536),
  protection:read(path.join(control,'backups/controller-update-'+REC4938,'PROTECTED_BEFORE.json'),control,65536),
  host:read(path.join(control,'host.json'),control,65536)
 };
 const ledger=decode(files.ledger),backlog=decode(files.backlog),
  snapshot=decode(files.snapshot),host=decode(files.host),baseline=decode(files.protection);
 let currentProtection=null,protectionDecision={allowed:false,code:'RECOVERY_CURRENT_PROTECTION_UNAVAILABLE'};
 try{
  currentProtection=protectedSnapshot();
  if(baseline)protectionDecision=selectPreservedRecoveryProtection(baseline,currentProtection);
 }catch{}
 const openWindows=Array.isArray(backlog?.windows)
  ?backlog.windows.filter(w=>w&&typeof w==='object'&&(!w.resumedAt||!Number.isFinite(Date.parse(w.resumedAt)))).length:null;
 const replayCount=backlog?.replays&&typeof backlog.replays==='object'&&!Array.isArray(backlog.replays)
  ?Object.keys(backlog.replays).length:null;
 const snapshotControllerSha=typeof snapshot?.controllerSourceSha==='string'
  ?snapshot.controllerSourceSha:null;
 const facts={
  originalIdentity:state.identityVerified===true&&ledger?.requestId===REC4938&&
   ledger?.issueNumber===4938&&ledger?.targetSha===TARGET4938,
  originalPostcheckUnknown:ledger?.status==='RECOVERY_REQUIRED'&&
   ledger?.code==='POSTCHECK_OUTCOME_UNKNOWN'&&ledger?.firstFail==='POSTCHECK_PENDING'&&
   ledger?.phase==='RECOVERY_REQUIRED',
  controllerAtTarget:state.actualSha===TARGET4938&&host?.controllerSourceSha===TARGET4938,
  currentControllerBytesVerified:state.controllerVerified===true,
  maintenanceBytesVerified:state.maintenanceVerified===true,
  ownerDead:state.ownerAlive===false,
  ownerMarkerCorrelated:state.identityVerified===true,
  recoveryMarkerPresent:Buffer.isBuffer(before.markerBytes),
  backlogReadable:files.backlog.status==='READ'&&backlog?.schema==='ZGMINI_PC_BACKLOG_V1'&&backlog?.requestId===REC4938,
  snapshotReadable:files.snapshot.status==='READ'&&snapshotControllerSha===ledger?.installedShaBefore,
  protectedBeforeReadable:files.protection.status==='READ'&&baseline!==null,
  protectedStateUnchanged:protectionDecision.allowed===true&&
   protectionDecision.code==='RECOVERY_ORIGINAL_PROTECTION_UNCHANGED',
  workflowEnabled:state.workflow==='active',
  sixRunnerSetVerified:state.runnerSetVerified===true,
  sixRunnersIdle:state.runnersIdle===true,
  noOtherControllerLeases:state.otherLeaseCount===0,
  supervisorVerified:verifyObservedSupervisor(supervisorStatus)
 };
 const readComplete=Object.values(files).every(x=>x.status==='READ')&&
  ledger!==null&&backlog!==null&&snapshot!==null&&baseline!==null&&host!==null&&
  currentProtection!==null&&supervisorStatus!==null;
 return Object.freeze({
  schema:'ZGMINI_INSTALLED_CONTROLLER_RECOVERY_READONLY_V1',
  requestId:REC4938,issueNumber:4938,status:readComplete?'COMPLETE':'INCOMPLETE',
  targetControllerSha:TARGET4938,actualControllerSha:state.actualSha??null,observationCode:null,
  originalLedger:{status:ledger?.status??'UNAVAILABLE',code:ledger?.code??null,
   firstFail:ledger?.firstFail??null,installedShaBefore:ledger?.installedShaBefore??null,
   targetSha:ledger?.targetSha??null,postIssueNumber:ledger?.postIssueNumber??null},
  lease:{state:'HELD',ownerProcess:state.ownerAlive===false?'DEAD':state.ownerAlive===true?'ALIVE':'UNKNOWN',
   ownerMarkerCorrelated:state.identityVerified===true},
  backlog:{status:files.backlog.status,sha256:files.backlog.sha256??null,
   windowCount:Array.isArray(backlog?.windows)?backlog.windows.length:null,
   openWindows,replayCount},
  snapshot:{status:files.snapshot.status,sha256:files.snapshot.sha256??null,
   controllerSourceSha:snapshotControllerSha,
   matchesInstalledBefore:snapshotControllerSha!==null&&snapshotControllerSha===ledger?.installedShaBefore},
  protectedBefore:{status:files.protection.status,sha256:files.protection.sha256??null,
   currentComparison:protectionDecision.code,
   unchanged:protectionDecision.allowed===true&&protectionDecision.code==='RECOVERY_ORIGINAL_PROTECTION_UNCHANGED'},
  currentHost:{status:files.host.status,sha256:files.host.sha256??null,
   controllerSourceSha:host?.controllerSourceSha??null,controllerFilesVerified:state.controllerVerified===true},
  maintenance:{verified:state.maintenanceVerified===true},
  workflow:{state:state.workflow==='active'?'active':state.workflow==='disabled_manually'||state.workflow==='disabled_inactivity'?'disabled':'unknown'},
  runners:{setVerified:state.runnerSetVerified===true,idle:state.runnersIdle===true,
   otherControllerLeaseCount:Number.isSafeInteger(state.otherLeaseCount)?state.otherLeaseCount:null},
  supervisor:{
   evidenceAvailable:supervisorStatus!==null,
   runtimeState:['HEALTHY','UNVERIFIED'].includes(supervisorStatus?.runtimeState)?supervisorStatus.runtimeState:'UNVERIFIED',
   ownerProcessAlive:typeof supervisorStatus?.supervisor?.ownerProcessAlive==='boolean'?supervisorStatus.supervisor.ownerProcessAlive:null,
   identityVerified:typeof supervisorStatus?.supervisor?.identityVerified==='boolean'?supervisorStatus.supervisor.identityVerified:null,
   heartbeatFresh:typeof supervisorStatus?.supervisor?.heartbeatFresh==='boolean'?supervisorStatus.supervisor.heartbeatFresh:null,
   childrenVerified:typeof supervisorStatus?.supervisor?.childrenVerified==='boolean'?supervisorStatus.supervisor.childrenVerified:null,
   childCount:Number.isSafeInteger(supervisorStatus?.supervisor?.childCount)?supervisorStatus.supervisor.childCount:null,
   mode:supervisorStatus?.supervisor?.mode==='LISTENING'?'LISTENING':'UNKNOWN'
  },
  facts,
  operationalWrites:0,providerCalls:0,d1Writes:0,
  executionAuthorized:false,installationAuthorized:false
 });
}

function observe(requestId){
 const ledgerFile=path.join(root,'ledger',requestId+'.json');
 const {bytes:ledgerBytes,value:ledger}=inspectEvidenceFile(ledgerFile,'RECOVERY_REQUEST_LEDGER');
 const dir=path.join(root,'leases/controller-install');
 const {bytes:ownerBytes,value:owner}=inspectEvidenceFile(path.join(dir,'owner.json'),'RECOVERY_INSTALL_OWNER');
 const {bytes:markerBytes,value:marker}=inspectEvidenceFile(path.join(dir,'RECOVERY_REQUIRED.json'),'RECOVERY_INSTALL_MARKER');
 const host=inspectEvidenceFile(path.join(control,'host.json'),'RECOVERY_CONTROLLER_HOST').value;
 const validFile=p=>/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p);
 const controllerVerified=/^[a-f0-9]{40}$/.test(host.controllerSourceSha??'')&&Object.keys(host.controllerFiles??{}).length>=5&&
  Object.entries(host.controllerFiles).every(([p,h])=>validFile(p)&&/^[a-f0-9]{64}$/.test(h)&&inspectStep('RECOVERY_CONTROLLER_FILES_UNREADABLE',()=>digest(fs.readFileSync(path.join(control,p)))===h));
 const installed=inspectEvidenceFile(path.join(root,'MAINTENANCE_INSTALL.json'),'RECOVERY_MAINTENANCE_MANIFEST').value;
 const maintenanceVerified=inspectStep('RECOVERY_MAINTENANCE_FILES_UNREADABLE',()=>verifyMaintenanceManifest(installed,root));
 const issue=github('issues/'+ledger.issueNumber);let body;try{body=JSON.parse(issue.body);}catch{}
 const identityVerified=ledger.requestId===requestId&&Number.isSafeInteger(owner.pid)&&owner.pid>0&&
  /^[0-9a-f-]{36}$/.test(owner.nonce??'')&&marker.nonce===owner.nonce&&marker.requestOwnerPid===owner.pid&&
  Number.isFinite(Date.parse(ledger.updatedAt))&&Number.isFinite(Date.parse(marker.at))&&
  Math.abs(Date.parse(marker.at)-Date.parse(ledger.updatedAt))<5000&&
  Number.isFinite(Date.parse(owner.at))&&Date.parse(owner.at)<=Date.parse(marker.at)&&
  issue.user?.login==='ansqhd5774-Choi'&&issue.title==='pc-controller-update'&&
  body?.requestId===requestId&&body?.targetControllerSha===ledger.targetSha;
 const operatingRunners=inspectOperatingRunners(()=>github('actions/runners?per_page=100'));
 const installLock=maintenanceLockStatus(root,'controller-install');
 const state={ledger,identityVerified,ownerAlive:alive(owner.pid),installLockHeld:installLock.held===true,actualSha:host.controllerSourceSha,controllerVerified,
  maintenanceVerified,backupExists:fs.existsSync(path.join(control,'backups','controller-update-'+requestId)),
  backlogExists:fs.existsSync(path.join(root,'backlog',requestId+'.json')),
  workflow:inspectWorkflowState(()=>github('actions/workflows/pc-job.yml')),
  ...operatingRunners,
  otherLeaseCount:inspectStep('RECOVERY_CONTROL_LEASES_UNREADABLE',()=>fs.readdirSync(path.join(control,'leases')).filter(x=>x!=='supervisor'&&!x.startsWith('supervisor.dead-')).length)};
 return {state,ownerBytes,markerBytes,ledgerBytes};
}


// Reconcile prior installed-state archive receipts without repeating the
// irreversible rename. Only fixed-root, requestId-derived paths are read.
// A PREPARED transaction is not a completed recovery and is never retried.
export function inspectInstalledRecoveryArchive(requestId,{
 base=root,io=fs
}={}){
 const fail=code=>Object.freeze({status:'RECOVERY_REQUIRED',code,
  requestId,leaseArchived:null,intakeResumed:null,changed:false});
 if(typeof requestId!=='string'||
    !/^pc-update-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(requestId))
  return fail('RECOVERY_REQUEST_ID_INVALID');
 const safe=(file,directory=false)=>{
  const stat=io.lstatSync(file);
  need(!stat.isSymbolicLink()&&
    (directory?stat.isDirectory():stat.isFile()&&stat.nlink===1),
    'RECOVERY_ARCHIVE_FILE_UNSAFE');
 };
 const read=(file)=>{
  safe(file);
  const stat=io.lstatSync(file);
  need(stat.size>0&&stat.size<=131072,'RECOVERY_ARCHIVE_FILE_SIZE');
  return io.readFileSync(file);
 };
 try{
  const recovery=path.join(base,'recovery');
  if(io.existsSync(path.join(base,'leases/controller-install')))
   return fail('RECOVERY_INSTALL_LEASE_STILL_PRESENT');
  if(!io.existsSync(recovery))return fail('RECOVERY_ARCHIVE_NOT_FOUND');
  safe(recovery,true);
  const names=io.readdirSync(recovery).filter(n=>n.startsWith(requestId+'-installed-')&&
   /\\.(?:json|complete\\.json|lease)$/.test(n));
  const candidates=[...new Set(names.map(n=>n.replace(/(?:\\.complete)?\\.json$|\\.lease$/,'')))];
  if(candidates.length!==1)return fail(candidates.length?'RECOVERY_ARCHIVE_AMBIGUOUS':'RECOVERY_ARCHIVE_NOT_FOUND');
  const stem=candidates[0];
  if(!new RegExp('^'+requestId+'-installed-[0-9a-f-]{36}
// POSTCHECK_OUTCOME_UNKNOWN after a new Controller is serving verified A jobs.
// Preserve the original update journal as UNKNOWN: never report a postcheck
// that never ran, never reinstall, and never silently unlock a lease.
const REC2960='pc-update-e8767e20-6bad-4418-97c6-561cf79a8213';
const TARGET2960='b9a423cf38d0967d6ed336912a66433f79502d3d';
const proof2960={issueNumber:2982,runId:45186420113,jobId:137733094098,
 runnerName:'zgmini-pc-04',resultPath:'results/45186420113-1-seat-4.json'};
const REC3409='pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0';
const TARGET3409='6b3c9c0ce77354d81babe4c9ea7785663c6c2cb4';
const proof3409={issueNumber:3438,runId:45457196689,jobId:138669741465,
 runnerName:'zgmini-pc-03',resultPath:'results/45457196689-1-seat-3.json'};
const REC3516='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1';
const BEFORE4938='15c109dcc2e64a9d2d443f50efc7fe4ce06ff807';
const proof4938={issueNumber:4997,runId:46531761749,jobId:142247229981,
 runnerName:'zgmini-pc-06',
 resultPath:'results/pc-process-inventory-46531761749-1-operating.json',
 resultSha256:'dddc18894360624c325609de89ef0e5079a9896aba3867d62f523f9ed4ae51db'};
const TARGET3516='83679b013ac9a9820331d93311ec97e572b18e13';
const proof3516={issueNumber:3528,runId:45579963186,jobId:139087219551,
 runnerName:'zgmini-pc-03',
 resultPath:'results/pc-process-inventory-45579963186-1-operating.json'};
// Exact, fixed historical contracts only. This table grants no execution
// right: the independent Windows operator, committed approved manifest, live
// seven-file CAS, protected baseline and A receipt checks remain mandatory.
const REC5259='pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f';
const proof5259=Object.freeze({issueNumber:5304,runId:46742643757,jobId:142983674824,
 runnerName:'zgmini-pc-06',resultPath:'results/pc-process-inventory-46742643757-1-operating.json'});
export function fixedInstalledRecoveryCase(id){
 if(id===REC5259)return Object.freeze({issueNumber:5259,postIssueNumber:5262,
  targetSha:'86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d',postSourceBranch:'main',
  postSourceSha:'728ec29988eb9da58ee232b8d800fc37bf075809',proofSourceBranch:'main',
  proofSourceSha:'3239385baa93f8e9e35d367c55d1bf913e2b2e48',proof:proof5259,
  proofMode:'EXACT_WP06_5259_OPERATING_INVENTORY',allowUnchangedBaseline:true});
 if(id===REC2960)return Object.freeze({issueNumber:2960,postIssueNumber:2965,
  targetSha:TARGET2960,postSourceBranch:'main',
  postSourceSha:'2b69dcbc7ade75815e0c152fd0e2112ddaa5b333',
  proofSourceBranch:'main',
  proofSourceSha:'2b69dcbc7ade75815e0c152fd0e2112ddaa5b333',
  proof:proof2960,allowUnchangedBaseline:false});
 if(id===REC3409)return Object.freeze({issueNumber:3409,postIssueNumber:3410,
  targetSha:TARGET3409,postSourceBranch:'codex/employment-1y-reader-r1',
  postSourceSha:'50769db23ac6a5f55203855f5231d12dc0595bb4',
  proofSourceBranch:'main',
  proofSourceSha:'8410a857d2d8cd47beae811152a676c6eee07a75',
  proof:proof3409,allowUnchangedBaseline:true});
 // #3516 original postcheck remains UNKNOWN; a separately approved installed
 // reconciliation may instead pin the independent Windows #3528 A inventory.
 if(id===REC3516)return Object.freeze({issueNumber:3516,postIssueNumber:3519,
  targetSha:TARGET3516,postSourceBranch:'main',
  postSourceSha:'b6049aac81b3442a58b08050ee138921f87a09e6',
  proofSourceBranch:'main',
  proofSourceSha:'8bd11c9a396e19e7881ce7d21cd52c3cb520f6e2',
  proof:proof3516,proofMode:'EXACT_W04_3516_OPERATING_INVENTORY',
  allowUnchangedBaseline:true});
 if(id===REC4938)return Object.freeze({issueNumber:4938,postIssueNumber:4942,
  targetSha:TARGET4938,postSourceBranch:'main',
  postSourceSha:'728ec29988eb9da58ee232b8d800fc37bf075809',
  proofSourceBranch:'main',
  proofSourceSha:'24ca81484d621a8b0be17d91418c9668b4cae977',
  proof:proof4938,proofMode:'EXACT_W04_4938_OPERATING_INVENTORY',
  allowUnchangedBaseline:true});
 return null;
}
// #3409's original recovery approval and its Writer preimage remain immutable.
const W04_3409_ORIGINAL_SOURCE='fcb098d20fb9a6c48f371786c69f7f1fdf5bc34a';
const W04_3409_POST_WRITER_APPROVAL='approvals/maintenance-recoveries/'+REC3409+'.post-writer.json';
const W04_3409_ORIGINAL_APPROVAL='approvals/maintenance-recoveries/'+REC3409+'.installed.json';
const W04_WRITER_B_APPROVAL='approvals/writer-updates/w04-eta538-scheduled-release-safe-drain-pending-20261125.json';
const W04_WRITER_B_RECEIPT='results/writer-b-source-install-821f15bd-9709-45bf-b7e3-8b2ce33ae978.json';
const W04_WRITER_B_ID='821f15bd-9709-45bf-b7e3-8b2ce33ae978';
const W04_WRITER_B_SHA='d8ac245003e7b8e006c2345382d5c639c6d5f18b';
const W04_WRITER_B_MANIFEST_SHA='4102978f3c365d43bf0126f5eae6b885bec0ff523b8558a97345c5bcadb5eea0';
const W04_WRITER_B_RUN=45467625998;

// The earlier, immutable V1 approval must remain binding for 6/7 CAS files.
// Only the already approved W04 Writer B config.source transition may differ.
export function validateW043409PostWriterBridge({
 approval,oldApprovalRaw,writerManifestRaw,writerReceiptRaw,writerIssue,writerBytes
}) {
 const old=JSON.parse(oldApprovalRaw), writer=JSON.parse(writerManifestRaw);
 const receipt=JSON.parse(writerReceiptRaw), current=JSON.parse(writerBytes);
 const expectedKeys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
  'snapshotSha256','protectionSha256','writerSha256'];
 need(approval?.schema==='ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2'&&
  approval.approved===true&&approval.operation==='RECONCILE_INSTALLED'&&
  approval.requestId===REC3409&&approval.issueNumber===3409&&
  /^[a-f0-9]{40}$/.test(approval.sourceSha??'')&&
  approval.sourceSha!==W04_3409_ORIGINAL_SOURCE&&
  approval.targetControllerSha===TARGET3409&&
  old?.schema==='ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V1'&&
  old.approved===true&&old.operation==='RECONCILE_INSTALLED'&&
  old.requestId===REC3409&&old.sourceSha===W04_3409_ORIGINAL_SOURCE&&
  old.targetControllerSha===TARGET3409&&
  approval.previousRecoveryApprovalSha256===digest(oldApprovalRaw)&&
  JSON.stringify(approval.proof)===JSON.stringify(old.proof),
  'W04_POSTWRITER_ORIGINAL_APPROVAL_DRIFT');
 need(approval.casDigests&&old.casDigests&&
  Object.keys(approval.casDigests).length===7&&
  expectedKeys.every(k=>/^[a-f0-9]{64}$/.test(approval.casDigests[k]??''))&&
  expectedKeys.filter(k=>k!=='writerSha256').every(k=>
   approval.casDigests[k]===old.casDigests[k])&&
  approval.casDigests.writerSha256!==old.casDigests.writerSha256&&
  old.approvedCurrentWriterConfigSha256===old.casDigests.writerSha256&&
  approval.approvedCurrentWriterConfigSha256===approval.casDigests.writerSha256&&
  approval.casDigests.writerSha256===digest(writerBytes),
  'W04_POSTWRITER_CAS_SCOPE_CHANGED');
 let issueBody;try{issueBody=JSON.parse(writerIssue?.body);}catch{}
 need(writerIssue?.number===3461&&writerIssue?.title==='pc-writer-source-install'&&
  writerIssue?.user?.login==='ansqhd5774-Choi'&&
  writerIssue?.labels?.some(l=>l.name==='pc-writer-b-install')&&
  issueBody?.schema==='ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1'&&
  issueBody.requestId===W04_WRITER_B_ID&&
  issueBody.operation==='pc-writer-source-install'&&
  issueBody.controlRepository===repository&&
  issueBody.approvalManifestPath===W04_WRITER_B_APPROVAL&&
  issueBody.approvalManifestSha256===W04_WRITER_B_MANIFEST_SHA&&
  digest(writerManifestRaw)===W04_WRITER_B_MANIFEST_SHA&&
  writer.schema==='ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1'&&
  writer.status==='APPROVED_B'&&
  writer.scope==='PC_WRITER_APPROVED_FILE_OVERLAY_ONLY'&&
  writer.configPath==='E:\\ZGmini\\data\\pc-writer\\config.json'&&
  writer.baseConfigSourceSha===writer.baseHead&&
  receipt.schema==='ZGMINI_PC_WRITER_SOURCE_B_RESULT_V1'&&
  receipt.requestId===W04_WRITER_B_ID&&
  receipt.runId===String(W04_WRITER_B_RUN)&&
  receipt.status==='WRITER_B_INSTALLED_VERIFIED'&&
  receipt.code==='WRITER_B_INSTALL_VERIFIED'&&
  receipt.mode==='LOCAL_OVERLAY'&&receipt.localOnly===true&&
  receipt.candidateSourceSha===writer.candidateSourceSha&&
  receipt.manifestSha256===W04_WRITER_B_MANIFEST_SHA&&
  receipt.sourceSha===W04_WRITER_B_SHA&&
  current?.source===W04_WRITER_B_SHA&&
  Array.isArray(receipt.changedPaths)&&
  receipt.changedPaths.length===writer.files.length&&
  writer.files.every(f=>receipt.changedPaths.includes(f.path))&&
  approval.writerBReceiptSha256===digest(writerReceiptRaw),
  'W04_POSTWRITER_B_AUTHORIZATION_UNVERIFIED');
 return true;
}

// #2960 remains unchanged. #3409 may preserve an independently approved
// Writer-only transition ONLY after verifying the original B installation.
export function permittedInstalledRecoveryProtection(fixed,choice,writerBVerified=false){
 return choice?.allowed===true&&(
  fixed?.allowUnchangedBaseline===true?
   choice.code==='RECOVERY_ORIGINAL_PROTECTION_UNCHANGED'||
    (writerBVerified===true&&choice.preservedWriterConfig===true):
   fixed?.allowUnchangedBaseline===false&&choice.preservedWriterConfig===true);
}
// Event numbers are not recovery authority. The original immutable B package,
// on-PC ledger and lease evidence must establish one identical operation.
// This is a fail-closed, side-effect-free classifier for both registered and
// previously unseen requestIds; it must never infer installation success.
export function classifyInstalledRecoveryLineage({
 requestId,originalPackage,ledger,owner,marker,actualControllerSha,
 controllerBytesVerified=false,backupVerified=false,protectedStateVerified=false,
 supervisorVerified=false,intakeVerified=false,noConflictingLease=false,
 ownerAlive=null,casVerified=false
}={}){
 const sha=/^[a-f0-9]{40}$/;
 const validId=typeof requestId==='string'&&/^pc-update-[0-9a-f-]{36}$/.test(requestId);
 const target=originalPackage?.manifest?.targetSha;
 const identity=validId&&originalPackage?.issue?.requestId===requestId&&
  ledger?.requestId===requestId&&
  originalPackage?.manifest?.targetSha===ledger?.targetSha&&sha.test(target??'')&&
  Number.isSafeInteger(ledger?.issueNumber)&&ledger.issueNumber>0;
 const linked=identity&&
  Number.isSafeInteger(owner?.pid)&&owner.pid>0&&
  typeof owner?.nonce==='string'&&/^[0-9a-f-]{36}$/.test(owner.nonce)&&
  marker?.requestOwnerPid===owner.pid&&marker?.nonce===owner.nonce&&
  (owner.requestId===undefined||owner.requestId===requestId)&&
  (marker.requestId===undefined||marker.requestId===requestId);
 const unknownPostcheck=ledger?.status==='RECOVERY_REQUIRED'&&
  ledger.phase==='RECOVERY_REQUIRED'&&ledger.firstFail==='POSTCHECK_PENDING'&&
  ledger.code==='POSTCHECK_OUTCOME_UNKNOWN';
 const checks={
  ORIGINAL_REQUEST_AND_LEDGER:identity===true,
  OWNER_MARKER_LINEAGE:linked===true,
  POSTCHECK_UNKNOWN:unknownPostcheck===true,
  INSTALL_OWNER_TERMINATED:ownerAlive===false,
  TARGET_CONTROLLER_BYTES:controllerBytesVerified===true&&
   sha.test(actualControllerSha??'')&&actualControllerSha===target,
  BACKUP_VERIFIED:backupVerified===true,
  PROTECTED_STATE_VERIFIED:protectedStateVerified===true,
  SUPERVISOR_VERIFIED:supervisorVerified===true,
  INTAKE_ACTIVE:intakeVerified===true,
  NO_CONFLICTING_LEASE:noConflictingLease===true,
  SOURCE_AND_CAS:casVerified===true
 };
 const failed=Object.keys(checks).filter(key=>checks[key]!==true);
 const targetMismatch=identity===true&&controllerBytesVerified===true&&
  actualControllerSha!==target;
 return Object.freeze({
  status:targetMismatch?'ROLLBACK_ASSESSMENT_REQUIRED':
   failed.length?'RECOVERY_REQUIRED':'ORIGINAL_LINEAGE_VERIFIED_READONLY',
  code:targetMismatch?'CONTROLLER_TARGET_MISMATCH':
   failed[0]??'ORIGINAL_INSTALL_LINEAGE_VERIFIED',
  checks,failed,targetControllerSha:identity?target:null,
  originalLedgerPreserved:true,originalPostcheckVerified:false,
  recoveryAuthorized:false,operationalWrites:0
 });
}

export function classifyInstalledReconciliationProof(proof){
 const checks={
  ORIGINAL_LEDGER:proof?.originalLedger===true,
  EXACT_OWNER_AND_DEAD:proof?.ownerAndMarker===true&&proof?.ownerDead===true,
  CURRENT_TARGET_BYTES:proof?.controllerVerified===true,
  MAINTAINER_BYTES:proof?.maintenanceVerified===true,
  ACTIVE_WORKFLOW:proof?.workflowActive===true,
  BACKLOG_RECONCILED:proof?.backlogReconciled===true,
  CURRENT_SUPERVISOR:proof?.supervisorVerified===true,
  CURRENT_PROTECTION:proof?.protectedWriterPreserved===true,
  EXACT_SOURCE_AND_CAS:proof?.sourceAndCasVerified===true,
  CURRENT_A_SUCCESS:proof?.currentAReceiptVerified===true,
  INDEPENDENT_OPERATOR:proof?.operatorVerified===true,
 };
 const first=Object.keys(checks).find(k=>!checks[k]);
 return {status:first?'RECOVERY_REQUIRED':'INSTALLED_RECONCILIATION_ELIGIBLE',
  code:first??'INSTALLED_RECONCILIATION_PREFLIGHT_VERIFIED',checks,
  originalPostcheckVerified:false,originalLedgerPreserved:true};
}
function verifyInstalledRecoverySupervisor(targetSha){
 const owner=json(path.join(control,'leases/supervisor/owner.json'));
 const status=json(path.join(control,'SUPERVISOR_STATUS.json'));
 const time=Date.parse(status?.at??'');
 if(owner?.pid!==status?.pid||!Number.isSafeInteger(owner?.pid)||
  owner.pid<=0||status?.sourceSha!==targetSha||
  status?.mode!=='LISTENING'||!Array.isArray(status?.children)||
  status.children.length!==6||!Number.isFinite(time)||
  Date.now()-time<0||Date.now()-time>=45000)return false;
 if(alive(owner.pid)!==true)return false;
 return status.children.every(child=>child?.alive===true&&
  Number.isSafeInteger(child.pid)&&child.pid>0&&alive(child.pid)===true);
}
// Exact #3516 exception requires independent host source/lease evidence from
// the operating PC. It is NOT the missing original #3519 core-status receipt.
// This classifier alone grants no recovery right or permission to archive.
export function verify3516IndependentOperatingA({receipt,issue,run,job,cas,ledger,
 targetSha,postIssueNumber,proofSourceSha,proofCase}={}){
 if(!receipt||!issue||!run||!job||!cas||!ledger||!proofCase)return false;
 let body;try{body=JSON.parse(issue.body);}catch{return false;}
 const observed=receipt.w043516MaintenanceStatus;
 const lineage=observed?.recoveryCas;
 const expectedCas=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
  'snapshotSha256','protectionSha256','writerSha256'];
 const steps=job.steps?.filter(s=>
  s.name==='Collect read-only runtime process snapshot on existing operating PC');
 return issue.number===3528&&issue.user?.login==='ansqhd5774-Choi'&&
  issue.title==='pc-process-inventory-readonly'&&
  body?.schema==='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'&&
  body.operation==='process-inventory-readonly'&&body.role==='operating'&&
  body.probe==='w04-3516-maintenance-status-readonly'&&
  body.requestId==='f4c7a6a2-5c62-4f1e-973b-4aba72ca8589'&&
  receipt.requestId===body.requestId&&
  run.id===proofCase.runId&&run.event==='issues'&&
  run.head_sha===proofSourceSha&&run.status==='completed'&&
  run.conclusion==='success'&&job.id===proofCase.jobId&&
  job.run_id===run.id&&job.name==='operating-process-snapshot'&&
  job.runner_name===proofCase.runnerName&&
  job.status==='completed'&&job.conclusion==='success'&&
  Array.isArray(steps)&&steps.length===1&&steps[0].conclusion==='success'&&
  receipt.schema==='ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1'&&
  receipt.issueNumber===proofCase.issueNumber&&
  receipt.runId===String(proofCase.runId)&&receipt.attempt==='1'&&
  receipt.host==='PC'&&receipt.role==='operating'&&
  receipt.runnerName===proofCase.runnerName&&
  receipt.runnerLabel==='zgmini-pc-control'&&
  receipt.status==='PASS'&&receipt.code==='W04_3516_STATUS_OBSERVED'&&
  receipt.operationalWrites===0&&receipt.providerCalls===0&&
  receipt.d1Writes===0&&receipt.automaticRetries===0&&
  observed?.schema==='ZGMINI_W04_3516_MAINTENANCE_READONLY_V1'&&
  observed.requestId==='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1'&&
  observed.status==='READ_ONLY_OBSERVED'&&
  observed.actualControllerSha===targetSha&&
  observed.workflowState==='active'&&
  observed.historicalRequest?.status==='RECOVERY_REQUIRED'&&
  observed.historicalRequest?.code==='POSTCHECK_OUTCOME_UNKNOWN'&&
  observed.historicalRequest?.firstFail==='POSTCHECK_PENDING'&&
  observed.historicalRequest?.postIssueNumber===postIssueNumber&&
  observed.recoveryEvidence?.leaseHeld===true&&
  observed.recoveryEvidence?.recoveryRequired===true&&
  observed.recoveryEvidence?.postIssueNumber===postIssueNumber&&
  observed.protectedStateUnchanged===true&&
  observed.protectedDifferenceClass==='UNCHANGED'&&
  lineage?.status==='LINEAGE_CORRELATED'&&
  lineage.leaseLineageCorrelated===true&&
  lineage.ownerAlive===false&&lineage.originalLedgerMatches===true&&
  lineage.ownerMarkerMatches===true&&lineage.recoveryTimelineMatches===true&&
  lineage.recoveryEligible===false&&
  Object.keys(cas).length===expectedCas.length&&
  Object.keys(lineage.casDigests??{}).length===expectedCas.length&&
  expectedCas.every(key=>/^[a-f0-9]{64}$/.test(cas[key]??'')&&
   lineage.casDigests[key]===cas[key])&&
  Number.isFinite(Date.parse(receipt.observedAtUtc))&&
  Number.isFinite(Date.parse(ledger.updatedAt))&&
  Date.parse(receipt.observedAtUtc)>Date.parse(ledger.updatedAt);
}

// #4938 original #4942 postcheck remains UNKNOWN (its public receipt was
// SUMMARY_ONLY). The only separate current-state proof admitted here is the
// exact owner-authenticated operating A observation pinned above. This does
// not rewrite the historical postcheck or grant authority by itself.
export function verify4938IndependentOperatingA({receipt,issue,run,job,cas,ledger,
 targetSha,postIssueNumber,proofSourceSha,proofCase}={}){
 if(!receipt||!issue||!run||!job||!cas||!ledger||!proofCase)return false;
 let body;try{body=JSON.parse(issue.body);}catch{return false;}
 const observed=receipt.w04938MaintenanceStatus;
 const lineage=observed?.recoveryCas;
 const expectedCas=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
  'snapshotSha256','protectionSha256','writerSha256'];
 const steps=job.steps?.filter(s=>
  s.name==='Collect read-only runtime process snapshot on existing operating PC');
 const runners=observed?.runtime?.runners;
 const runnerNames=Array.from({length:6},(_,i)=>'zgmini-pc-0'+(i+1));
 const runnerSet=Array.isArray(runners)&&runners.length===6&&
  runnerNames.every(name=>runners.filter(x=>x?.name===name&&
   x.registration==='SINGLE'&&x.status==='online'&&
   x.routeLabelState==='MATCHED'&&typeof x.busy==='boolean').length===1)&&
  runners.filter(x=>x.busy===true).length===1&&
  runners.find(x=>x.name==='zgmini-pc-06')?.busy===true&&
  runners.filter(x=>x.name!=='zgmini-pc-06').every(x=>x.busy===false);
 return issue.number===4997&&issue.title==='pc-process-inventory-readonly'&&
  issue.user?.login==='ansqhd5774-Choi'&&
  body?.schema==='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'&&
  body.operation==='process-inventory-readonly'&&body.role==='operating'&&
  body.probe==='w04-4938-maintenance-status-readonly'&&
  body.requestId==='5a9e4f83-1c72-4d0e-8b15-6f20d4a7c931'&&
  receipt.requestId===body.requestId&&receipt.issueNumber===proofCase.issueNumber&&
  run.id===proofCase.runId&&run.event==='issues'&&
  run.head_sha===proofSourceSha&&run.status==='completed'&&run.conclusion==='success'&&
  job.id===proofCase.jobId&&job.run_id===run.id&&
  job.name==='operating-process-snapshot'&&job.runner_name===proofCase.runnerName&&
  job.status==='completed'&&job.conclusion==='success'&&
  Array.isArray(steps)&&steps.length===1&&steps[0].conclusion==='success'&&
  receipt.schema==='ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1'&&
  receipt.runId===String(proofCase.runId)&&receipt.attempt==='1'&&
  receipt.host==='PC'&&receipt.role==='operating'&&
  receipt.runnerName===proofCase.runnerName&&
  receipt.runnerLabel==='zgmini-pc-control'&&
  receipt.status==='PASS'&&receipt.code==='W04_4938_STATUS_OBSERVED'&&
  receipt.operationalWrites===0&&receipt.providerCalls===0&&
  receipt.d1Writes===0&&receipt.automaticRetries===0&&
  observed?.schema==='ZGMINI_W04_4938_MAINTENANCE_READONLY_V1'&&
  observed.requestId===REC4938&&observed.status==='READ_ONLY_OBSERVED'&&
  observed.actualControllerSha===targetSha&&observed.workflowState==='active'&&
  observed.historicalRequest?.status==='RECOVERY_REQUIRED'&&
  observed.historicalRequest?.code==='POSTCHECK_OUTCOME_UNKNOWN'&&
  observed.historicalRequest?.phase==='RECOVERY_REQUIRED'&&
  observed.historicalRequest?.firstFail==='POSTCHECK_PENDING'&&
  observed.historicalRequest?.postIssueNumber===postIssueNumber&&
  observed.recoveryEvidence?.leaseHeld===true&&
  observed.recoveryEvidence?.recoveryRequired===true&&
  observed.recoveryEvidence?.postIssueNumber===postIssueNumber&&
  observed.recoveryEvidence?.backlog?.file==='PRESENT'&&
  observed.recoveryEvidence?.backlog?.windows===1&&
  observed.recoveryEvidence?.backlog?.openWindows===0&&
  observed.recoveryEvidence?.backlog?.replayCount===0&&
  observed.recoveryEvidence?.installLease?.directory==='PRESENT'&&
  observed.recoveryEvidence?.installLease?.ownerFile==='PRESENT'&&
  observed.recoveryEvidence?.installLease?.recoveryMarker==='PRESENT'&&
  observed.recoveryEvidence?.installLease?.ownerMarkerMatch===true&&
  observed.protectedStateUnchanged===true&&
  observed.protectedDifferenceClass==='UNCHANGED'&&
  lineage?.status==='LINEAGE_CORRELATED'&&
  lineage.leaseLineageCorrelated===true&&lineage.ownerAlive===false&&
  lineage.originalLedgerMatches===true&&lineage.ownerMarkerMatches===true&&
  lineage.recoveryTimelineMatches===true&&lineage.recoveryEligible===false&&
  Object.keys(cas).length===expectedCas.length&&
  Object.keys(lineage.casDigests??{}).length===expectedCas.length&&
  expectedCas.every(key=>/^[a-f0-9]{64}$/.test(cas[key]??'')&&
   lineage.casDigests[key]===cas[key])&&
  observed.backup?.status==='READ_ONLY_OBSERVED'&&
  observed.backup?.snapshotHostMatchesLedger===true&&
  observed.backup?.snapshotFilesVerified===true&&
  observed.backup?.snapshotFileCount===84&&
  observed.backup?.previousHostMatchesSnapshot===true&&
  observed.backup?.snapshotSourceSha===BEFORE4938&&
  observed.runtime?.state==='HEALTHY'&&
  observed.runtime?.localControllerState==='HEALTHY'&&
  observed.runtime?.maintenanceFilesVerified===true&&
  observed.runtime?.controllerFilesVerified===true&&
  observed.runtime?.workflowState==='active'&&
  observed.runtime?.supervisor?.mode==='LISTENING'&&
  observed.runtime?.supervisor?.identityVerified===true&&
  observed.runtime?.supervisor?.ownerProcessAlive===true&&
  observed.runtime?.supervisor?.heartbeatFresh===true&&
  observed.runtime?.supervisor?.childrenVerified===true&&
  observed.runtime?.supervisor?.childCount===6&&runnerSet&&
  observed.backlogReconciled===true&&
  Number.isFinite(Date.parse(receipt.observedAtUtc))&&
  Number.isFinite(Date.parse(ledger.updatedAt))&&
  Date.parse(receipt.observedAtUtc)>Date.parse(ledger.updatedAt);
}

// Exact current-state proof is separate from the failed original postcheck.
// The classifier remains diagnostic; live operator, source CAS and archive
// transaction below are still required before any lease effect.
export function verify5259IndependentOperatingA({receipt,issue,run,job,cas,ledger,postcheckRuns}={}){
 const fixed=fixedInstalledRecoveryCase(REC5259);
 let body;try{body=JSON.parse(issue?.body);}catch{return false;}
 const steps=job?.steps?.filter(s=>s.name==='Collect read-only runtime process snapshot on existing operating PC');
 if(issue?.number!==5304||issue?.user?.login!=='ansqhd5774-Choi'||issue?.user?.id!==327938088||
  issue?.title!=='pc-process-inventory-readonly'||
  body?.schema!=='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'||
  body.operation!=='process-inventory-readonly'||body.role!=='operating'||
  body.probe!=='wp06-5259-maintenance-status-readonly'||body.requestId!==receipt?.requestId||
  run?.id!==fixed.proof.runId||run.event!=='issues'||run.head_sha!==fixed.proofSourceSha||
  run.status!=='completed'||run.conclusion!=='success'||
  job?.id!==fixed.proof.jobId||job.run_id!==run.id||job.name!=='operating-process-snapshot'||
  job.runner_name!==fixed.proof.runnerName||job.status!=='completed'||job.conclusion!=='success'||
  steps?.length!==1||steps[0].conclusion!=='success'||
  receipt.runnerName!==fixed.proof.runnerName||receipt.attempt!=='1'||
  !Number.isFinite(Date.parse(receipt.observedAtUtc))||
  !(Date.parse(receipt.observedAtUtc)>Date.parse(ledger?.updatedAt)))return false;
 const observed=receipt.wp065259MaintenanceStatus?.recoveryCas?.casDigests;
 const keys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256','snapshotSha256','protectionSha256','writerSha256'];
 if(Object.keys(cas??{}).length!==7||!keys.every(k=>/^[a-f0-9]{64}$/.test(cas[k]??'')&&cas[k]===observed?.[k]))return false;
 const readiness=classify5259InstalledRecoveryReadiness({receipt,postcheckRuns,registeredCase:fixed,
  approvedManifest:{approved:true,requestId:REC5259,issueNumber:5259,targetControllerSha:fixed.targetSha,
   originalPostcheckVerified:false,sevenFileCasVerified:true},
  independentOperator:{verified:true,requestId:REC5259,source:'independent-operating-controller'}});
 return readiness.missing.length===0;
}
function verify5259Backup(){
 const base=path.join(control,'backups/controller-update-'+REC5259),snapshot=path.join(base,'snapshot');
 const host=json(path.join(snapshot,'host.json'));
 if(host.controllerSourceSha!=='d3cdc35afaf0d741b51ff29e7890b2a2372372a6'||
  Object.keys(host.controllerFiles??{}).length!==84)return false;
 return Object.entries(host.controllerFiles).every(([p,h])=>
  /^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)&&
  digest(fs.readFileSync(path.join(snapshot,p)))===h);
}
function observe5259Postchecks(){
 return [46720103119,46720104382].map(id=>{
  const run=github('actions/runs/'+id),jobs=github('actions/runs/'+id+'/jobs');
  const job=jobs.jobs?.find(j=>j.name==='public-approved-a');
  const steps=job?.steps??[];
  return {id:run.id,conclusion:run.conclusion,
   firstGuard:steps.find(s=>/Verify pinned installed Public A Controller before all host actions/.test(s.name))?.conclusion,
   execute:steps.find(s=>s.name==='Execute fixed host allowlist entry')?.conclusion,
   upload:steps.find(s=>/Upload sanitized TXT JSON and issue result/.test(s.name))?.conclusion};
 });
}

export function installedRecoveryProofScopeMatches(proofCase,fixedProof){
 if(!proofCase||!fixedProof)return false;
 const {resultSha256:pinnedResultSha,...identity}=proofCase;
 return Object.keys(identity).length+1===Object.keys(fixedProof).length&&
  Object.keys(identity).every(k=>fixedProof[k]===identity[k])&&
  /^[a-f0-9]{64}$/.test(fixedProof.resultSha256??'')&&
  (pinnedResultSha===undefined||fixedProof.resultSha256===pinnedResultSha);
}

async function reconcileInstalledRecoveryFixed({id,source,g,before,inspectOnly=false}){
 const fixed=fixedInstalledRecoveryCase(id);
 need(fixed!==null,'INSTALLED_RECOVERY_SCOPE_NOT_ALLOWED');
 const targetSha=fixed.targetSha,proofCase=fixed.proof;
 const {verifyRecoveryOperator,protectedSnapshot,loadApprovedPackage}=await import('./update.mjs');
 const {selectPreservedRecoveryProtection}=await import('./maintenance-contract.mjs');
 const {readFixedReadonlyBytes}=await import('../controller/fixed-readonly-bytes.mjs');
 const postWriterRequested=id===REC3409&&source!==W04_3409_ORIGINAL_SOURCE;
 const rel=postWriterRequested?W04_3409_POST_WRITER_APPROVAL:
  'approvals/maintenance-recoveries/'+id+'.installed.json';
 const raw=inspectStep('INSTALLED_RECOVERY_APPROVAL_MISSING',()=>fs.readFileSync(path.join(repo,rel)));
 need(digest(raw)===digest(g(['show','HEAD:'+rel],'INSTALLED_RECOVERY_APPROVAL_NOT_COMMITTED')),
  'INSTALLED_RECOVERY_APPROVAL_DRIFT');
 let approval;try{approval=JSON.parse(raw);}catch{need(false,'INSTALLED_RECOVERY_APPROVAL_INVALID');}
 const exactPaths=['tools/maintenance-recovery.mjs','tools/update.mjs',
  'tools/maintenance-contract.mjs','controller/fixed-readonly-bytes.mjs',
  ...(id===REC5259?['controller/installed-recovery-readiness-5259.mjs','tools/maintenance-ancestry.vbs']:[])];
 need(approval?.schema===(postWriterRequested?
  'ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2':
  'ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V1')&&
  approval.approved===true&&approval.operation==='RECONCILE_INSTALLED'&&
  approval.requestId===id&&approval.issueNumber===fixed.issueNumber&&
  approval.sourceSha===source&&approval.targetControllerSha===targetSha&&
  /^[a-f0-9]{64}$/.test(approval.approvedCurrentWriterConfigSha256??'')&&
  Array.isArray(approval.files)&&approval.files.length===exactPaths.length&&
  exactPaths.every(p=>approval.files.filter(x=>x?.path===p).length===1),
  'INSTALLED_RECOVERY_APPROVAL_SCOPE_INVALID');
 for(const file of approval.files){
  need(exactPaths.includes(file.path)&&/^[a-f0-9]{64}$/.test(file.sha256??'')&&
   digest(g(['show',source+':'+file.path],'INSTALLED_RECOVERY_SOURCE_UNAVAILABLE'))===file.sha256&&
   digest(fs.readFileSync(path.join(repo,file.path)))===file.sha256,
   'INSTALLED_RECOVERY_SOURCE_DRIFT');
 }
 const fileSpecs={
  ledger:[path.join(root,'ledger',id+'.json'),root,131072],
  owner:[path.join(root,'leases/controller-install/owner.json'),root,4096],
  marker:[path.join(root,'leases/controller-install/RECOVERY_REQUIRED.json'),root,4096],
  backlog:[path.join(root,'backlog',id+'.json'),root,131072],
  snapshot:[path.join(control,'backups/controller-update-'+id,'snapshot/host.json'),control,65536],
  protection:[path.join(control,'backups/controller-update-'+id,'PROTECTED_BEFORE.json'),control,65536],
  writer:['E:/ZGmini/data/pc-writer/config.json','E:/ZGmini/data',131072],
 };
 const bytes={};
 const take=()=>{
  const result={};
  for(const [k,[file,verifiedRoot,maxBytes]] of Object.entries(fileSpecs)){
   const part=readFixedReadonlyBytes(file,{verifiedRoot,minBytes:1,maxBytes});
   need(part?.ok===true,'INSTALLED_RECOVERY_'+k.toUpperCase()+'_UNVERIFIED');
   result[k]=part.bytes;
  }
  return result;
 };
 Object.assign(bytes,take());
 const cas=Object.fromEntries(Object.entries(bytes).map(([k,b])=>[k+'Sha256',digest(b)]));
 need(approval.casDigests&&Object.keys(approval.casDigests).length===7&&
  Object.keys(cas).every(k=>approval.casDigests[k]===cas[k])&&
  approval.approvedCurrentWriterConfigSha256===cas.writerSha256,
  'INSTALLED_RECOVERY_CAS_CHANGED');
 let postWriterVerified=false;
 if(postWriterRequested){
  const readPinned=rel=>{
   // Evidence is a historical Git object, not an executable local file.
   // Windows checkout may CRLF-convert writer-updates/results JSON while
   // the pinned SHA256 authorizes the exact committed LF bytes.
   const bytes=g(['show','HEAD:'+rel],'W04_POSTWRITER_EVIDENCE_NOT_COMMITTED');
   if(rel===W04_3409_ORIGINAL_APPROVAL){
    const local=inspectStep('W04_POSTWRITER_ORIGINAL_APPROVAL_MISSING',
     ()=>fs.readFileSync(path.join(repo,rel)));
    need(digest(local)===digest(bytes),'W04_POSTWRITER_ORIGINAL_APPROVAL_DRIFT');
   }
   return bytes;
  };
  postWriterVerified=validateW043409PostWriterBridge({
   approval,
   oldApprovalRaw:readPinned(W04_3409_ORIGINAL_APPROVAL),
   writerManifestRaw:readPinned(W04_WRITER_B_APPROVAL),
   writerReceiptRaw:readPinned(W04_WRITER_B_RECEIPT),
   writerIssue:github('issues/3461'),
   writerBytes:bytes.writer
  });
 }

 // The prior B scope and its original postcheck source are authoritative;
 // a successful independent A result cannot redefine that approved contract.
 const originalPackage=loadApprovedPackage(id,path.join(root,'approved',id+'.json'),
  {recovery:true});
 need(originalPackage.issue.requestId===id&&
  originalPackage.manifest.targetSha===targetSha&&
  originalPackage.manifest.postOperation==='core-status'&&
  originalPackage.manifest.postSourceBranch===fixed.postSourceBranch&&
  originalPackage.manifest.postSourceSha===fixed.postSourceSha,
  'INSTALLED_RECOVERY_ORIGINAL_APPROVAL_UNVERIFIED');
 const ledger=JSON.parse(bytes.ledger),owner=JSON.parse(bytes.owner);
 const marker=JSON.parse(bytes.marker),backlog=JSON.parse(bytes.backlog);
 const baseline=JSON.parse(bytes.protection);
 const original=ledger.requestId===id&&ledger.issueNumber===fixed.issueNumber&&
  ledger.status==='RECOVERY_REQUIRED'&&ledger.phase==='RECOVERY_REQUIRED'&&
  ledger.firstFail==='POSTCHECK_PENDING'&&
  ledger.code==='POSTCHECK_OUTCOME_UNKNOWN'&&ledger.postIssueNumber===fixed.postIssueNumber&&
  ledger.targetSha===targetSha;
 const chronology=Number.isFinite(Date.parse(ledger.updatedAt))&&
  Number.isFinite(Date.parse(marker.at))&&
  Number.isFinite(Date.parse(owner.at))&&
  Date.parse(owner.at)<=Date.parse(marker.at)&&
  Math.abs(Date.parse(marker.at)-Date.parse(ledger.updatedAt))<5000;
 const ownerMatch=Number.isSafeInteger(owner.pid)&&owner.pid>0&&
  /^[0-9a-f-]{36}$/.test(owner.nonce??'')&&
  owner.pid===marker.requestOwnerPid&&owner.nonce===marker.nonce&&chronology;
 const pending=Array.isArray(backlog.windows)&&backlog.windows.length>=1&&
  backlog.windows.every(w=>typeof w.pausedAt==='string'&&
   typeof w.resumedAt==='string'&&Number.isFinite(Date.parse(w.resumedAt))&&
   Date.parse(w.resumedAt)>=Date.parse(w.pausedAt))&&
  backlog.schema==='ZGMINI_PC_BACKLOG_V1'&&backlog.requestId===id&&
  backlog.replays!==null&&typeof backlog.replays==='object'&&
  !Array.isArray(backlog.replays)&&Object.values(backlog.replays).every(
   item=>['DONE','SKIPPED_RESULT_PRESENT'].includes(item?.status));
 const protectedChoice=selectPreservedRecoveryProtection(baseline,
  protectedSnapshot(),{approvedCurrentWriterConfigSha256:approval.approvedCurrentWriterConfigSha256});
 const post=github('issues/'+fixed.postIssueNumber);
 let postBody;try{postBody=JSON.parse(post.body);}catch{}
 const postExact=post.number===fixed.postIssueNumber&&post.title==='PC Update '+id+' postcheck'&&
  post.user?.login==='ansqhd5774-Choi'&&
  post.labels?.some(l=>l.name==='pc-job')&&
  postBody?.schema==='ZGMINI_PC_JOB_V1'&&
  postBody.requestId===id+'-postcheck'&&
  postBody.operation==='core-status'&&
  postBody.sourceRepository==='ansqhd5774-Choi/zgmini'&&
  postBody.sourceBranch===fixed.postSourceBranch&&
  postBody.sourceSha===fixed.postSourceSha;
 const fixedProof=approval.proof;
 need(installedRecoveryProofScopeMatches(proofCase,fixedProof),
  'INSTALLED_RECOVERY_A_PROOF_SCOPE_INVALID');
 // resultSha256 is an additional pinned field, not a selectable path.
 const rcpt=g(['show','HEAD:'+proofCase.resultPath],'INSTALLED_RECOVERY_A_RESULT_MISSING');
 need(digest(rcpt)===fixedProof.resultSha256,'INSTALLED_RECOVERY_A_RESULT_DRIFT');
 const receipt=JSON.parse(rcpt);
 // Original postcheck (#3410/#2965) and the later successful independent A
 // are different requests. Pin and verify both; never equate their source SHAs.
 const evidenceIssue=github('issues/'+proofCase.issueNumber);
 let evidenceBody;try{evidenceBody=JSON.parse(evidenceIssue.body);}catch{}
 const inventory3516=fixed.proofMode==='EXACT_W04_3516_OPERATING_INVENTORY';
 const inventory4938=fixed.proofMode==='EXACT_W04_4938_OPERATING_INVENTORY';
 const inventory5259=fixed.proofMode==='EXACT_WP06_5259_OPERATING_INVENTORY';
 const run=github('actions/runs/'+proofCase.runId);
 const job=github('actions/jobs/'+proofCase.jobId);
 const oldStep=job.steps?.filter(s=>s.name==='Execute fixed host allowlist entry');
 const coreIssueExact=evidenceIssue.number===proofCase.issueNumber&&
  evidenceIssue.title==='pc-job'&&
  evidenceIssue.user?.login==='ansqhd5774-Choi'&&
  evidenceIssue.labels?.some(l=>l.name==='pc-job')&&
  evidenceBody?.schema==='ZGMINI_PC_JOB_V1'&&
  evidenceBody.operation==='core-status'&&
  evidenceBody.sourceRepository==='ansqhd5774-Choi/zgmini'&&
  evidenceBody.sourceBranch===fixed.proofSourceBranch&&
  evidenceBody.sourceSha===fixed.proofSourceSha&&
  evidenceBody.requestId===receipt.requestId;
 const oldCoreSuccess=!inventory3516&&coreIssueExact&&
  run?.id===proofCase.runId&&run.event==='issues'&&
  run.status==='completed'&&run.conclusion==='success'&&
  job?.id===proofCase.jobId&&job.run_id===run.id&&
  job.runner_name===proofCase.runnerName&&job.name==='approved-pc-job'&&
  job.status==='completed'&&job.conclusion==='success'&&
  Array.isArray(oldStep)&&oldStep.length===1&&
  oldStep[0].conclusion==='success'&&
  receipt.schema==='ZGMINI_PC_RESULT_V1'&&receipt.status==='PASS'&&
  receipt.code==='CORE_READONLY_DIAGNOSIS'&&receipt.operation==='core-status'&&
  receipt.sourceRepository==='ansqhd5774-Choi/zgmini'&&
  receipt.requestedSourceSha===fixed.proofSourceSha&&
  receipt.sourceBranch===fixed.proofSourceBranch&&
  receipt.actualExecutionSha===targetSha&&
  receipt.protectedStateUnchanged===true&&receipt.providerCalls===0&&
  receipt.d1Writes===0&&receipt.sqliteOpened===false&&
  Number.isFinite(Date.parse(receipt.finishedAt))&&
  Date.parse(receipt.finishedAt)>Date.parse(ledger.updatedAt);
 const newInventorySuccess=inventory3516&&
  verify3516IndependentOperatingA({
   receipt,issue:evidenceIssue,run,job,cas,ledger,targetSha,
   postIssueNumber:fixed.postIssueNumber,
   proofSourceSha:fixed.proofSourceSha,proofCase});
 const new4938InventorySuccess=inventory4938&&
  verify4938IndependentOperatingA({receipt,issue:evidenceIssue,run,job,cas,ledger,
   targetSha,postIssueNumber:fixed.postIssueNumber,
   proofSourceSha:fixed.proofSourceSha,proofCase});
 const new5259InventorySuccess=inventory5259&&verify5259Backup()&&
  verify5259IndependentOperatingA({receipt,issue:evidenceIssue,run,job,cas,ledger,postcheckRuns:observe5259Postchecks()});
 const success=postExact&&(inventory5259?new5259InventorySuccess:inventory3516?newInventorySuccess:
  inventory4938?new4938InventorySuccess:oldCoreSuccess);
 // Existing maintainer source/issue/Controller path already validated by
 // the original independent inspection; never infer six Runner API states
 // from a 403 or substitute new A success for the missing #2965 result.
 verifyRecoveryOperator(0,{sourceDesktopAncestry:id===REC5259});
 const proof={
  originalLedger:original&&before.state.identityVerified===true,
  ownerAndMarker:ownerMatch&&before.state.identityVerified===true&&
   before.ownerBytes.equals(bytes.owner)&&before.markerBytes.equals(bytes.marker),
  ownerDead:before.state.ownerAlive===false&&alive(owner.pid)===false,
  controllerVerified:before.state.controllerVerified===true&&
   before.state.actualSha===targetSha,
  maintenanceVerified:before.state.maintenanceVerified===true,
  workflowActive:before.state.workflow==='active',
  backlogReconciled:pending,
  supervisorVerified:verifyInstalledRecoverySupervisor(targetSha),
  protectedWriterPreserved:permittedInstalledRecoveryProtection(fixed,protectedChoice,postWriterVerified),
  sourceAndCasVerified:true,currentAReceiptVerified:success,
  operatorVerified:true
 };
 const verdict=classifyInstalledReconciliationProof(proof);
 need(verdict.status==='INSTALLED_RECONCILIATION_ELIGIBLE',verdict.code);
 if(inspectOnly)return {schema:'ZGMINI_PC_INSTALLED_RECOVERY_INSPECT_V1',requestId:id,sourceSha:source,...verdict,changed:false,next:'EXACT_APPROVED_RECONCILIATION_ONLY'};
 const claim=path.join(root,'leases/controller-recovery');
 const leaseDir=path.join(root,'leases/controller-install');
 const leaseStat=fs.lstatSync(leaseDir);
 need(leaseStat.isDirectory()&&!leaseStat.isSymbolicLink(),
  'INSTALLED_RECOVERY_LEASE_DIRECTORY_UNSAFE');
 need(!fs.existsSync(claim),'INSTALLED_RECOVERY_OTHER_CLAIM_ACTIVE');
 fs.mkdirSync(claim);
 const nonce=randomUUID(),claimFile=path.join(claim,'owner.json');
 let retain=true;
 fs.writeFileSync(claimFile,JSON.stringify({pid:process.pid,nonce,requestId:id})+'\n',
  {flag:'wx',mode:0o600});
 const recoveryDir=path.join(root,'recovery');
 fs.mkdirSync(recoveryDir,{recursive:true});
 const recoveryStat=fs.lstatSync(recoveryDir);
 need(recoveryStat.isDirectory()&&!recoveryStat.isSymbolicLink(),
  'INSTALLED_RECOVERY_ARCHIVE_DIRECTORY_UNSAFE');
 const stem=id+'-installed-'+nonce,record=path.join(recoveryDir,stem+'.json');
 const archive=path.join(recoveryDir,stem+'.lease');
 const prepared={schema:'ZGMINI_PC_INSTALLED_RECOVERY_RESULT_V1',
  requestId:id,status:'PREPARED',code:'INSTALLED_RECOVERY_ARCHIVE_PREPARED',
  historicalPostcheck:'OUTCOME_UNKNOWN',historicalLedgerPreserved:true,
  installedSha:targetSha,sourceSha:source,originalRequestRetried:false,
  runnerApiSetVerified:false,controllerChanged:false,workflowChanged:false,
  writerChanged:false,dbD1Writes:0,casDigests:cas};
 try{
  const now=take();
  need(Object.keys(now).every(k=>bytes[k].equals(now[k]))&&
   before.state.ownerAlive===false&&alive(owner.pid)===false&&
   verifyInstalledRecoverySupervisor(targetSha)&&
   (id!==REC5259||verify5259Backup())&&
   permittedInstalledRecoveryProtection(fixed,
    selectPreservedRecoveryProtection(baseline,protectedSnapshot(),
     {approvedCurrentWriterConfigSha256:approval.approvedCurrentWriterConfigSha256}),
    postWriterVerified),
   'INSTALLED_RECOVERY_PREARCHIVE_CAS_DRIFT');
  // A fresh independent runtime+workflow readback is required at the exact
  // archive boundary. The seven-file CAS alone cannot prove live Controller
  // files or the GitHub intake did not change since initial inspection.
  const live=observe(id);
  need(live.state.identityVerified===true&&
   live.state.controllerVerified===true&&
   live.state.actualSha===targetSha&&
   live.state.maintenanceVerified===true&&
   live.state.ownerAlive===false&&
   live.state.workflow==='active'&&
   live.ledgerBytes.equals(bytes.ledger)&&
   live.ownerBytes.equals(bytes.owner)&&
   live.markerBytes.equals(bytes.marker),
   'INSTALLED_RECOVERY_FINAL_RUNTIME_DRIFT');
  // Commit the audit record first: a crash here leaves an inspectable claim,
  // not a synthetic success. The original ledger is never changed.
  fs.writeFileSync(record,JSON.stringify(prepared,null,2)+'\n',
   {flag:'wx',mode:0o600});
  fs.renameSync(leaseDir,archive);
  need(fs.readFileSync(path.join(archive,'owner.json')).equals(bytes.owner)&&
   fs.readFileSync(path.join(archive,'RECOVERY_REQUIRED.json')).equals(bytes.marker)&&
   !fs.existsSync(path.join(root,'leases/controller-install')),
   'INSTALLED_RECOVERY_ARCHIVE_READBACK_FAILED');
  const result={...prepared,status:'RECOVERED_INSTALLED_STATE',
   code:'INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN',
   leaseArchived:true,archivedAt:new Date().toISOString()};
  fs.writeFileSync(path.join(recoveryDir,stem+'.complete.json'),
   JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});
  retain=false;
  return result;
 }finally{
  if(!retain){
   need(json(claimFile).nonce===nonce,'INSTALLED_RECOVERY_CLAIM_CHANGED');
   fs.unlinkSync(claimFile);fs.rmdirSync(claim);
  }
 }
}
export function main(args=process.argv.slice(2)){
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'RECOVERY_OPERATOR_WINDOWS_REQUIRED');
 need(args.length===5&&['inspect','inspect-installed','abort-untouched','reconcile-installed'].includes(args[0])&&args[1]==='--request-id'&&args[3]==='--source-sha', 'RECOVERY_USAGE');
 const [mode,,id,,source]=args;
 need(/^pc-[a-z0-9-]{8,76}$/.test(id)&&/^[a-f0-9]{40}$/.test(source),'RECOVERY_IDENTITY_FORMAT');
 const g=(args,label)=>inspectStep(label,()=>execFileSync('git',args,{cwd:repo,windowsHide:true,maxBuffer:4e6}));
 g(['merge-base','--is-ancestor',source,'HEAD'],'RECOVERY_SOURCE_ANCESTRY_UNVERIFIED');
 const pinned=g(['show',source+':tools/maintenance-recovery.mjs'],'RECOVERY_PINNED_TOOL_UNAVAILABLE');
 const toolBytes=inspectStep('RECOVERY_EXECUTABLE_UNREADABLE',()=>fs.readFileSync(fileURLToPath(import.meta.url)));
 need(digest(pinned)===digest(toolBytes),'RECOVERY_SOURCE_DRIFT');
 if(!fs.existsSync(path.join(root,'leases/controller-install'))){
  const result={schema:'ZGMINI_PC_RECOVERY_RESULT_V1',requestId:id,sourceSha:source,
   status:'NO_ACTIVE_INSTALL_LEASE',code:'REUSE_EXISTING_RECOVERY_EVIDENCE',changed:false,
   next:'CHECK_ORIGINAL_ISSUE_AND_ARCHIVE_RESULT_NOT_A_NEW_RECOVERY_OR_UPDATE_PASS'};
  if(mode==='inspect')return result;
  need(false,'RECOVERY_ALREADY_RELEASED_NO_RETRY');
 }
 const before=observe(id);
 if(['reconcile-installed','inspect-installed'].includes(mode))return reconcileInstalledRecoveryFixed({id,source,g,before,inspectOnly:mode==='inspect-installed'});
 const decision=classifyRecovery(before.state);
 let result={schema:'ZGMINI_PC_RECOVERY_RESULT_V1',requestId:id,sourceSha:source,...decision,
  actualControllerSha:before.state.actualSha,operationalWrites:0};
 if(mode==='abort-untouched'){
  need(decision.status==='ABORT_UNTOUCHED_ELIGIBLE','RECOVERY_NOT_ELIGIBLE');
  const rel='approvals/maintenance-recoveries/'+id+'.json';
  const raw=inspectStep('RECOVERY_APPROVAL_UNREADABLE',()=>fs.readFileSync(path.join(repo,rel)));
  need(digest(g(['show','HEAD:'+rel],'RECOVERY_APPROVAL_SOURCE_UNAVAILABLE'))===digest(raw),'RECOVERY_APPROVAL_UNCOMMITTED');
  const approval=inspectStep('RECOVERY_APPROVAL_INVALID_JSON',()=>JSON.parse(raw));
  need(approval.schema==='ZGMINI_PC_RECOVERY_APPROVAL_V1'&&approval.approved===true&&
   approval.operation==='ABORT_UNTOUCHED'&&approval.requestId===id&&approval.sourceSha===source&&
   approval.issueNumber===before.state.ledger.issueNumber&&approval.installedSha===before.state.actualSha&&
   approval.toolSha256===digest(pinned)&&approval.ledgerSha256===digest(before.ledgerBytes)&&
   approval.ownerSha256===digest(before.ownerBytes)&&approval.markerSha256===digest(before.markerBytes),
   'RECOVERY_APPROVAL_MISMATCH');
  result={...archiveUntouched({root,requestId:id,...before,observe:()=>observe(id).state}),sourceSha:source};
 }
 // Automatic result upload; never repeat a recovery because upload failed.
 if(mode==='abort-untouched'){
  const out=path.join(root,'recovery',id+'-'+randomUUID()+'.txt');
  fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  try{execFileSync(gh,['issue','comment',String(before.state.ledger.issueNumber),'--repo',repository,'--body-file',out],{windowsHide:true,timeout:30000,stdio:'pipe'});result.reportUpload='VERIFIED';}
  catch{result.reportUpload='PENDING';}
 }
 return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(await main()));}catch(e){console.log(JSON.stringify({status:'AUTOMATION_BLOCKED',code:/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'RECOVERY_INSPECTION_FAILED',changed:null,next:'INSPECT_ORIGINAL_LEASE_RECOVERY_CLAIM_AND_COMPLETION_RECORD_BEFORE_RETRY'}));process.exitCode=2;}
}
).test(stem))
   return fail('RECOVERY_ARCHIVE_NAME_UNVERIFIED');
  const prepared=JSON.parse(read(path.join(recovery,stem+'.json')));
  const archive=path.join(recovery,stem+'.lease');
  safe(archive,true);
  const owner=read(path.join(archive,'owner.json'));
  const marker=read(path.join(archive,'RECOVERY_REQUIRED.json'));
  const ledger=read(path.join(base,'ledger',requestId+'.json'));
  const cas=prepared.casDigests;
  if(prepared.schema!=='ZGMINI_PC_INSTALLED_RECOVERY_RESULT_V1'||
   prepared.status!=='PREPARED'||prepared.requestId!==requestId||
   prepared.historicalPostcheck!=='OUTCOME_UNKNOWN'||
   prepared.originalRequestRetried!==false||
   prepared.historicalLedgerPreserved!==true||
   !/^[a-f0-9]{40}$/.test(prepared.installedSha??'')||
   Object.keys(cas??{}).length!==7||
   cas.ownerSha256!==digest(owner)||cas.markerSha256!==digest(marker)||
   cas.ledgerSha256!==digest(ledger))
    return fail('RECOVERY_ARCHIVE_EVIDENCE_MISMATCH');
  const completeFile=path.join(recovery,stem+'.complete.json');
  if(!io.existsSync(completeFile))
   return Object.freeze({status:'ARCHIVE_PREPARED_COMPLETION_UNVERIFIED',
    code:'RECOVERY_COMPLETE_RECORD_MISSING',requestId,leaseArchived:true,
    intakeResumed:null,changed:false,originalLedgerPreserved:true,
    next:'RECONCILE_ORIGINAL_PREPARED_TRANSACTION_NO_REEXECUTION'});
  const completed=JSON.parse(read(completeFile));
  if(completed.schema!==prepared.schema||
   completed.status!=='RECOVERED_INSTALLED_STATE'||
   completed.requestId!==requestId||completed.installedSha!==prepared.installedSha||
   completed.leaseArchived!==true||completed.originalRequestRetried!==false||
   completed.historicalLedgerPreserved!==true||
   JSON.stringify(completed.casDigests)!==JSON.stringify(cas))
    return fail('RECOVERY_COMPLETION_EVIDENCE_MISMATCH');
  return Object.freeze({status:'RECOVERED_INSTALLED_STATE',
   code:'ALREADY_ARCHIVED_COMPLETION_VERIFIED',requestId,
   leaseArchived:true,intakeResumed:null,changed:false,
   originalLedgerPreserved:true,originalPostcheckVerified:false,
   next:'NO_REPLAY_CHECK_CURRENT_INTAKE_INDEPENDENTLY'});
 }catch{return fail('RECOVERY_ARCHIVE_UNVERIFIED');}
}

// Separate approved installed-state reconciliation, for a historical
// POSTCHECK_OUTCOME_UNKNOWN after a new Controller is serving verified A jobs.
// Preserve the original update journal as UNKNOWN: never report a postcheck
// that never ran, never reinstall, and never silently unlock a lease.
const REC2960='pc-update-e8767e20-6bad-4418-97c6-561cf79a8213';
const TARGET2960='b9a423cf38d0967d6ed336912a66433f79502d3d';
const proof2960={issueNumber:2982,runId:45186420113,jobId:137733094098,
 runnerName:'zgmini-pc-04',resultPath:'results/45186420113-1-seat-4.json'};
const REC3409='pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0';
const TARGET3409='6b3c9c0ce77354d81babe4c9ea7785663c6c2cb4';
const proof3409={issueNumber:3438,runId:45457196689,jobId:138669741465,
 runnerName:'zgmini-pc-03',resultPath:'results/45457196689-1-seat-3.json'};
const REC3516='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1';
const BEFORE4938='15c109dcc2e64a9d2d443f50efc7fe4ce06ff807';
const proof4938={issueNumber:4997,runId:46531761749,jobId:142247229981,
 runnerName:'zgmini-pc-06',
 resultPath:'results/pc-process-inventory-46531761749-1-operating.json',
 resultSha256:'dddc18894360624c325609de89ef0e5079a9896aba3867d62f523f9ed4ae51db'};
const TARGET3516='83679b013ac9a9820331d93311ec97e572b18e13';
const proof3516={issueNumber:3528,runId:45579963186,jobId:139087219551,
 runnerName:'zgmini-pc-03',
 resultPath:'results/pc-process-inventory-45579963186-1-operating.json'};
// Exact, fixed historical contracts only. This table grants no execution
// right: the independent Windows operator, committed approved manifest, live
// seven-file CAS, protected baseline and A receipt checks remain mandatory.
const REC5259='pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f';
const proof5259=Object.freeze({issueNumber:5304,runId:46742643757,jobId:142983674824,
 runnerName:'zgmini-pc-06',resultPath:'results/pc-process-inventory-46742643757-1-operating.json'});
export function fixedInstalledRecoveryCase(id){
 if(id===REC5259)return Object.freeze({issueNumber:5259,postIssueNumber:5262,
  targetSha:'86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d',postSourceBranch:'main',
  postSourceSha:'728ec29988eb9da58ee232b8d800fc37bf075809',proofSourceBranch:'main',
  proofSourceSha:'3239385baa93f8e9e35d367c55d1bf913e2b2e48',proof:proof5259,
  proofMode:'EXACT_WP06_5259_OPERATING_INVENTORY',allowUnchangedBaseline:true});
 if(id===REC2960)return Object.freeze({issueNumber:2960,postIssueNumber:2965,
  targetSha:TARGET2960,postSourceBranch:'main',
  postSourceSha:'2b69dcbc7ade75815e0c152fd0e2112ddaa5b333',
  proofSourceBranch:'main',
  proofSourceSha:'2b69dcbc7ade75815e0c152fd0e2112ddaa5b333',
  proof:proof2960,allowUnchangedBaseline:false});
 if(id===REC3409)return Object.freeze({issueNumber:3409,postIssueNumber:3410,
  targetSha:TARGET3409,postSourceBranch:'codex/employment-1y-reader-r1',
  postSourceSha:'50769db23ac6a5f55203855f5231d12dc0595bb4',
  proofSourceBranch:'main',
  proofSourceSha:'8410a857d2d8cd47beae811152a676c6eee07a75',
  proof:proof3409,allowUnchangedBaseline:true});
 // #3516 original postcheck remains UNKNOWN; a separately approved installed
 // reconciliation may instead pin the independent Windows #3528 A inventory.
 if(id===REC3516)return Object.freeze({issueNumber:3516,postIssueNumber:3519,
  targetSha:TARGET3516,postSourceBranch:'main',
  postSourceSha:'b6049aac81b3442a58b08050ee138921f87a09e6',
  proofSourceBranch:'main',
  proofSourceSha:'8bd11c9a396e19e7881ce7d21cd52c3cb520f6e2',
  proof:proof3516,proofMode:'EXACT_W04_3516_OPERATING_INVENTORY',
  allowUnchangedBaseline:true});
 if(id===REC4938)return Object.freeze({issueNumber:4938,postIssueNumber:4942,
  targetSha:TARGET4938,postSourceBranch:'main',
  postSourceSha:'728ec29988eb9da58ee232b8d800fc37bf075809',
  proofSourceBranch:'main',
  proofSourceSha:'24ca81484d621a8b0be17d91418c9668b4cae977',
  proof:proof4938,proofMode:'EXACT_W04_4938_OPERATING_INVENTORY',
  allowUnchangedBaseline:true});
 return null;
}
// #3409's original recovery approval and its Writer preimage remain immutable.
const W04_3409_ORIGINAL_SOURCE='fcb098d20fb9a6c48f371786c69f7f1fdf5bc34a';
const W04_3409_POST_WRITER_APPROVAL='approvals/maintenance-recoveries/'+REC3409+'.post-writer.json';
const W04_3409_ORIGINAL_APPROVAL='approvals/maintenance-recoveries/'+REC3409+'.installed.json';
const W04_WRITER_B_APPROVAL='approvals/writer-updates/w04-eta538-scheduled-release-safe-drain-pending-20261125.json';
const W04_WRITER_B_RECEIPT='results/writer-b-source-install-821f15bd-9709-45bf-b7e3-8b2ce33ae978.json';
const W04_WRITER_B_ID='821f15bd-9709-45bf-b7e3-8b2ce33ae978';
const W04_WRITER_B_SHA='d8ac245003e7b8e006c2345382d5c639c6d5f18b';
const W04_WRITER_B_MANIFEST_SHA='4102978f3c365d43bf0126f5eae6b885bec0ff523b8558a97345c5bcadb5eea0';
const W04_WRITER_B_RUN=45467625998;

// The earlier, immutable V1 approval must remain binding for 6/7 CAS files.
// Only the already approved W04 Writer B config.source transition may differ.
export function validateW043409PostWriterBridge({
 approval,oldApprovalRaw,writerManifestRaw,writerReceiptRaw,writerIssue,writerBytes
}) {
 const old=JSON.parse(oldApprovalRaw), writer=JSON.parse(writerManifestRaw);
 const receipt=JSON.parse(writerReceiptRaw), current=JSON.parse(writerBytes);
 const expectedKeys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
  'snapshotSha256','protectionSha256','writerSha256'];
 need(approval?.schema==='ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2'&&
  approval.approved===true&&approval.operation==='RECONCILE_INSTALLED'&&
  approval.requestId===REC3409&&approval.issueNumber===3409&&
  /^[a-f0-9]{40}$/.test(approval.sourceSha??'')&&
  approval.sourceSha!==W04_3409_ORIGINAL_SOURCE&&
  approval.targetControllerSha===TARGET3409&&
  old?.schema==='ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V1'&&
  old.approved===true&&old.operation==='RECONCILE_INSTALLED'&&
  old.requestId===REC3409&&old.sourceSha===W04_3409_ORIGINAL_SOURCE&&
  old.targetControllerSha===TARGET3409&&
  approval.previousRecoveryApprovalSha256===digest(oldApprovalRaw)&&
  JSON.stringify(approval.proof)===JSON.stringify(old.proof),
  'W04_POSTWRITER_ORIGINAL_APPROVAL_DRIFT');
 need(approval.casDigests&&old.casDigests&&
  Object.keys(approval.casDigests).length===7&&
  expectedKeys.every(k=>/^[a-f0-9]{64}$/.test(approval.casDigests[k]??''))&&
  expectedKeys.filter(k=>k!=='writerSha256').every(k=>
   approval.casDigests[k]===old.casDigests[k])&&
  approval.casDigests.writerSha256!==old.casDigests.writerSha256&&
  old.approvedCurrentWriterConfigSha256===old.casDigests.writerSha256&&
  approval.approvedCurrentWriterConfigSha256===approval.casDigests.writerSha256&&
  approval.casDigests.writerSha256===digest(writerBytes),
  'W04_POSTWRITER_CAS_SCOPE_CHANGED');
 let issueBody;try{issueBody=JSON.parse(writerIssue?.body);}catch{}
 need(writerIssue?.number===3461&&writerIssue?.title==='pc-writer-source-install'&&
  writerIssue?.user?.login==='ansqhd5774-Choi'&&
  writerIssue?.labels?.some(l=>l.name==='pc-writer-b-install')&&
  issueBody?.schema==='ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1'&&
  issueBody.requestId===W04_WRITER_B_ID&&
  issueBody.operation==='pc-writer-source-install'&&
  issueBody.controlRepository===repository&&
  issueBody.approvalManifestPath===W04_WRITER_B_APPROVAL&&
  issueBody.approvalManifestSha256===W04_WRITER_B_MANIFEST_SHA&&
  digest(writerManifestRaw)===W04_WRITER_B_MANIFEST_SHA&&
  writer.schema==='ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1'&&
  writer.status==='APPROVED_B'&&
  writer.scope==='PC_WRITER_APPROVED_FILE_OVERLAY_ONLY'&&
  writer.configPath==='E:\\ZGmini\\data\\pc-writer\\config.json'&&
  writer.baseConfigSourceSha===writer.baseHead&&
  receipt.schema==='ZGMINI_PC_WRITER_SOURCE_B_RESULT_V1'&&
  receipt.requestId===W04_WRITER_B_ID&&
  receipt.runId===String(W04_WRITER_B_RUN)&&
  receipt.status==='WRITER_B_INSTALLED_VERIFIED'&&
  receipt.code==='WRITER_B_INSTALL_VERIFIED'&&
  receipt.mode==='LOCAL_OVERLAY'&&receipt.localOnly===true&&
  receipt.candidateSourceSha===writer.candidateSourceSha&&
  receipt.manifestSha256===W04_WRITER_B_MANIFEST_SHA&&
  receipt.sourceSha===W04_WRITER_B_SHA&&
  current?.source===W04_WRITER_B_SHA&&
  Array.isArray(receipt.changedPaths)&&
  receipt.changedPaths.length===writer.files.length&&
  writer.files.every(f=>receipt.changedPaths.includes(f.path))&&
  approval.writerBReceiptSha256===digest(writerReceiptRaw),
  'W04_POSTWRITER_B_AUTHORIZATION_UNVERIFIED');
 return true;
}

// #2960 remains unchanged. #3409 may preserve an independently approved
// Writer-only transition ONLY after verifying the original B installation.
export function permittedInstalledRecoveryProtection(fixed,choice,writerBVerified=false){
 return choice?.allowed===true&&(
  fixed?.allowUnchangedBaseline===true?
   choice.code==='RECOVERY_ORIGINAL_PROTECTION_UNCHANGED'||
    (writerBVerified===true&&choice.preservedWriterConfig===true):
   fixed?.allowUnchangedBaseline===false&&choice.preservedWriterConfig===true);
}
// Event numbers are not recovery authority. The original immutable B package,
// on-PC ledger and lease evidence must establish one identical operation.
// This is a fail-closed, side-effect-free classifier for both registered and
// previously unseen requestIds; it must never infer installation success.
export function classifyInstalledRecoveryLineage({
 requestId,originalPackage,ledger,owner,marker,actualControllerSha,
 controllerBytesVerified=false,backupVerified=false,protectedStateVerified=false,
 supervisorVerified=false,intakeVerified=false,noConflictingLease=false,
 ownerAlive=null,casVerified=false
}={}){
 const sha=/^[a-f0-9]{40}$/;
 const validId=typeof requestId==='string'&&/^pc-update-[0-9a-f-]{36}$/.test(requestId);
 const target=originalPackage?.manifest?.targetSha;
 const identity=validId&&originalPackage?.issue?.requestId===requestId&&
  ledger?.requestId===requestId&&
  originalPackage?.manifest?.targetSha===ledger?.targetSha&&sha.test(target??'')&&
  Number.isSafeInteger(ledger?.issueNumber)&&ledger.issueNumber>0;
 const linked=identity&&
  Number.isSafeInteger(owner?.pid)&&owner.pid>0&&
  typeof owner?.nonce==='string'&&/^[0-9a-f-]{36}$/.test(owner.nonce)&&
  marker?.requestOwnerPid===owner.pid&&marker?.nonce===owner.nonce&&
  (owner.requestId===undefined||owner.requestId===requestId)&&
  (marker.requestId===undefined||marker.requestId===requestId);
 const unknownPostcheck=ledger?.status==='RECOVERY_REQUIRED'&&
  ledger.phase==='RECOVERY_REQUIRED'&&ledger.firstFail==='POSTCHECK_PENDING'&&
  ledger.code==='POSTCHECK_OUTCOME_UNKNOWN';
 const checks={
  ORIGINAL_REQUEST_AND_LEDGER:identity===true,
  OWNER_MARKER_LINEAGE:linked===true,
  POSTCHECK_UNKNOWN:unknownPostcheck===true,
  INSTALL_OWNER_TERMINATED:ownerAlive===false,
  TARGET_CONTROLLER_BYTES:controllerBytesVerified===true&&
   sha.test(actualControllerSha??'')&&actualControllerSha===target,
  BACKUP_VERIFIED:backupVerified===true,
  PROTECTED_STATE_VERIFIED:protectedStateVerified===true,
  SUPERVISOR_VERIFIED:supervisorVerified===true,
  INTAKE_ACTIVE:intakeVerified===true,
  NO_CONFLICTING_LEASE:noConflictingLease===true,
  SOURCE_AND_CAS:casVerified===true
 };
 const failed=Object.keys(checks).filter(key=>checks[key]!==true);
 const targetMismatch=identity===true&&controllerBytesVerified===true&&
  actualControllerSha!==target;
 return Object.freeze({
  status:targetMismatch?'ROLLBACK_ASSESSMENT_REQUIRED':
   failed.length?'RECOVERY_REQUIRED':'ORIGINAL_LINEAGE_VERIFIED_READONLY',
  code:targetMismatch?'CONTROLLER_TARGET_MISMATCH':
   failed[0]??'ORIGINAL_INSTALL_LINEAGE_VERIFIED',
  checks,failed,targetControllerSha:identity?target:null,
  originalLedgerPreserved:true,originalPostcheckVerified:false,
  recoveryAuthorized:false,operationalWrites:0
 });
}

export function classifyInstalledReconciliationProof(proof){
 const checks={
  ORIGINAL_LEDGER:proof?.originalLedger===true,
  EXACT_OWNER_AND_DEAD:proof?.ownerAndMarker===true&&proof?.ownerDead===true,
  CURRENT_TARGET_BYTES:proof?.controllerVerified===true,
  MAINTAINER_BYTES:proof?.maintenanceVerified===true,
  ACTIVE_WORKFLOW:proof?.workflowActive===true,
  BACKLOG_RECONCILED:proof?.backlogReconciled===true,
  CURRENT_SUPERVISOR:proof?.supervisorVerified===true,
  CURRENT_PROTECTION:proof?.protectedWriterPreserved===true,
  EXACT_SOURCE_AND_CAS:proof?.sourceAndCasVerified===true,
  CURRENT_A_SUCCESS:proof?.currentAReceiptVerified===true,
  INDEPENDENT_OPERATOR:proof?.operatorVerified===true,
 };
 const first=Object.keys(checks).find(k=>!checks[k]);
 return {status:first?'RECOVERY_REQUIRED':'INSTALLED_RECONCILIATION_ELIGIBLE',
  code:first??'INSTALLED_RECONCILIATION_PREFLIGHT_VERIFIED',checks,
  originalPostcheckVerified:false,originalLedgerPreserved:true};
}
function verifyInstalledRecoverySupervisor(targetSha){
 const owner=json(path.join(control,'leases/supervisor/owner.json'));
 const status=json(path.join(control,'SUPERVISOR_STATUS.json'));
 const time=Date.parse(status?.at??'');
 if(owner?.pid!==status?.pid||!Number.isSafeInteger(owner?.pid)||
  owner.pid<=0||status?.sourceSha!==targetSha||
  status?.mode!=='LISTENING'||!Array.isArray(status?.children)||
  status.children.length!==6||!Number.isFinite(time)||
  Date.now()-time<0||Date.now()-time>=45000)return false;
 if(alive(owner.pid)!==true)return false;
 return status.children.every(child=>child?.alive===true&&
  Number.isSafeInteger(child.pid)&&child.pid>0&&alive(child.pid)===true);
}
// Exact #3516 exception requires independent host source/lease evidence from
// the operating PC. It is NOT the missing original #3519 core-status receipt.
// This classifier alone grants no recovery right or permission to archive.
export function verify3516IndependentOperatingA({receipt,issue,run,job,cas,ledger,
 targetSha,postIssueNumber,proofSourceSha,proofCase}={}){
 if(!receipt||!issue||!run||!job||!cas||!ledger||!proofCase)return false;
 let body;try{body=JSON.parse(issue.body);}catch{return false;}
 const observed=receipt.w043516MaintenanceStatus;
 const lineage=observed?.recoveryCas;
 const expectedCas=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
  'snapshotSha256','protectionSha256','writerSha256'];
 const steps=job.steps?.filter(s=>
  s.name==='Collect read-only runtime process snapshot on existing operating PC');
 return issue.number===3528&&issue.user?.login==='ansqhd5774-Choi'&&
  issue.title==='pc-process-inventory-readonly'&&
  body?.schema==='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'&&
  body.operation==='process-inventory-readonly'&&body.role==='operating'&&
  body.probe==='w04-3516-maintenance-status-readonly'&&
  body.requestId==='f4c7a6a2-5c62-4f1e-973b-4aba72ca8589'&&
  receipt.requestId===body.requestId&&
  run.id===proofCase.runId&&run.event==='issues'&&
  run.head_sha===proofSourceSha&&run.status==='completed'&&
  run.conclusion==='success'&&job.id===proofCase.jobId&&
  job.run_id===run.id&&job.name==='operating-process-snapshot'&&
  job.runner_name===proofCase.runnerName&&
  job.status==='completed'&&job.conclusion==='success'&&
  Array.isArray(steps)&&steps.length===1&&steps[0].conclusion==='success'&&
  receipt.schema==='ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1'&&
  receipt.issueNumber===proofCase.issueNumber&&
  receipt.runId===String(proofCase.runId)&&receipt.attempt==='1'&&
  receipt.host==='PC'&&receipt.role==='operating'&&
  receipt.runnerName===proofCase.runnerName&&
  receipt.runnerLabel==='zgmini-pc-control'&&
  receipt.status==='PASS'&&receipt.code==='W04_3516_STATUS_OBSERVED'&&
  receipt.operationalWrites===0&&receipt.providerCalls===0&&
  receipt.d1Writes===0&&receipt.automaticRetries===0&&
  observed?.schema==='ZGMINI_W04_3516_MAINTENANCE_READONLY_V1'&&
  observed.requestId==='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1'&&
  observed.status==='READ_ONLY_OBSERVED'&&
  observed.actualControllerSha===targetSha&&
  observed.workflowState==='active'&&
  observed.historicalRequest?.status==='RECOVERY_REQUIRED'&&
  observed.historicalRequest?.code==='POSTCHECK_OUTCOME_UNKNOWN'&&
  observed.historicalRequest?.firstFail==='POSTCHECK_PENDING'&&
  observed.historicalRequest?.postIssueNumber===postIssueNumber&&
  observed.recoveryEvidence?.leaseHeld===true&&
  observed.recoveryEvidence?.recoveryRequired===true&&
  observed.recoveryEvidence?.postIssueNumber===postIssueNumber&&
  observed.protectedStateUnchanged===true&&
  observed.protectedDifferenceClass==='UNCHANGED'&&
  lineage?.status==='LINEAGE_CORRELATED'&&
  lineage.leaseLineageCorrelated===true&&
  lineage.ownerAlive===false&&lineage.originalLedgerMatches===true&&
  lineage.ownerMarkerMatches===true&&lineage.recoveryTimelineMatches===true&&
  lineage.recoveryEligible===false&&
  Object.keys(cas).length===expectedCas.length&&
  Object.keys(lineage.casDigests??{}).length===expectedCas.length&&
  expectedCas.every(key=>/^[a-f0-9]{64}$/.test(cas[key]??'')&&
   lineage.casDigests[key]===cas[key])&&
  Number.isFinite(Date.parse(receipt.observedAtUtc))&&
  Number.isFinite(Date.parse(ledger.updatedAt))&&
  Date.parse(receipt.observedAtUtc)>Date.parse(ledger.updatedAt);
}

// #4938 original #4942 postcheck remains UNKNOWN (its public receipt was
// SUMMARY_ONLY). The only separate current-state proof admitted here is the
// exact owner-authenticated operating A observation pinned above. This does
// not rewrite the historical postcheck or grant authority by itself.
export function verify4938IndependentOperatingA({receipt,issue,run,job,cas,ledger,
 targetSha,postIssueNumber,proofSourceSha,proofCase}={}){
 if(!receipt||!issue||!run||!job||!cas||!ledger||!proofCase)return false;
 let body;try{body=JSON.parse(issue.body);}catch{return false;}
 const observed=receipt.w04938MaintenanceStatus;
 const lineage=observed?.recoveryCas;
 const expectedCas=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
  'snapshotSha256','protectionSha256','writerSha256'];
 const steps=job.steps?.filter(s=>
  s.name==='Collect read-only runtime process snapshot on existing operating PC');
 const runners=observed?.runtime?.runners;
 const runnerNames=Array.from({length:6},(_,i)=>'zgmini-pc-0'+(i+1));
 const runnerSet=Array.isArray(runners)&&runners.length===6&&
  runnerNames.every(name=>runners.filter(x=>x?.name===name&&
   x.registration==='SINGLE'&&x.status==='online'&&
   x.routeLabelState==='MATCHED'&&typeof x.busy==='boolean').length===1)&&
  runners.filter(x=>x.busy===true).length===1&&
  runners.find(x=>x.name==='zgmini-pc-06')?.busy===true&&
  runners.filter(x=>x.name!=='zgmini-pc-06').every(x=>x.busy===false);
 return issue.number===4997&&issue.title==='pc-process-inventory-readonly'&&
  issue.user?.login==='ansqhd5774-Choi'&&
  body?.schema==='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'&&
  body.operation==='process-inventory-readonly'&&body.role==='operating'&&
  body.probe==='w04-4938-maintenance-status-readonly'&&
  body.requestId==='5a9e4f83-1c72-4d0e-8b15-6f20d4a7c931'&&
  receipt.requestId===body.requestId&&receipt.issueNumber===proofCase.issueNumber&&
  run.id===proofCase.runId&&run.event==='issues'&&
  run.head_sha===proofSourceSha&&run.status==='completed'&&run.conclusion==='success'&&
  job.id===proofCase.jobId&&job.run_id===run.id&&
  job.name==='operating-process-snapshot'&&job.runner_name===proofCase.runnerName&&
  job.status==='completed'&&job.conclusion==='success'&&
  Array.isArray(steps)&&steps.length===1&&steps[0].conclusion==='success'&&
  receipt.schema==='ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1'&&
  receipt.runId===String(proofCase.runId)&&receipt.attempt==='1'&&
  receipt.host==='PC'&&receipt.role==='operating'&&
  receipt.runnerName===proofCase.runnerName&&
  receipt.runnerLabel==='zgmini-pc-control'&&
  receipt.status==='PASS'&&receipt.code==='W04_4938_STATUS_OBSERVED'&&
  receipt.operationalWrites===0&&receipt.providerCalls===0&&
  receipt.d1Writes===0&&receipt.automaticRetries===0&&
  observed?.schema==='ZGMINI_W04_4938_MAINTENANCE_READONLY_V1'&&
  observed.requestId===REC4938&&observed.status==='READ_ONLY_OBSERVED'&&
  observed.actualControllerSha===targetSha&&observed.workflowState==='active'&&
  observed.historicalRequest?.status==='RECOVERY_REQUIRED'&&
  observed.historicalRequest?.code==='POSTCHECK_OUTCOME_UNKNOWN'&&
  observed.historicalRequest?.phase==='RECOVERY_REQUIRED'&&
  observed.historicalRequest?.firstFail==='POSTCHECK_PENDING'&&
  observed.historicalRequest?.postIssueNumber===postIssueNumber&&
  observed.recoveryEvidence?.leaseHeld===true&&
  observed.recoveryEvidence?.recoveryRequired===true&&
  observed.recoveryEvidence?.postIssueNumber===postIssueNumber&&
  observed.recoveryEvidence?.backlog?.file==='PRESENT'&&
  observed.recoveryEvidence?.backlog?.windows===1&&
  observed.recoveryEvidence?.backlog?.openWindows===0&&
  observed.recoveryEvidence?.backlog?.replayCount===0&&
  observed.recoveryEvidence?.installLease?.directory==='PRESENT'&&
  observed.recoveryEvidence?.installLease?.ownerFile==='PRESENT'&&
  observed.recoveryEvidence?.installLease?.recoveryMarker==='PRESENT'&&
  observed.recoveryEvidence?.installLease?.ownerMarkerMatch===true&&
  observed.protectedStateUnchanged===true&&
  observed.protectedDifferenceClass==='UNCHANGED'&&
  lineage?.status==='LINEAGE_CORRELATED'&&
  lineage.leaseLineageCorrelated===true&&lineage.ownerAlive===false&&
  lineage.originalLedgerMatches===true&&lineage.ownerMarkerMatches===true&&
  lineage.recoveryTimelineMatches===true&&lineage.recoveryEligible===false&&
  Object.keys(cas).length===expectedCas.length&&
  Object.keys(lineage.casDigests??{}).length===expectedCas.length&&
  expectedCas.every(key=>/^[a-f0-9]{64}$/.test(cas[key]??'')&&
   lineage.casDigests[key]===cas[key])&&
  observed.backup?.status==='READ_ONLY_OBSERVED'&&
  observed.backup?.snapshotHostMatchesLedger===true&&
  observed.backup?.snapshotFilesVerified===true&&
  observed.backup?.snapshotFileCount===84&&
  observed.backup?.previousHostMatchesSnapshot===true&&
  observed.backup?.snapshotSourceSha===BEFORE4938&&
  observed.runtime?.state==='HEALTHY'&&
  observed.runtime?.localControllerState==='HEALTHY'&&
  observed.runtime?.maintenanceFilesVerified===true&&
  observed.runtime?.controllerFilesVerified===true&&
  observed.runtime?.workflowState==='active'&&
  observed.runtime?.supervisor?.mode==='LISTENING'&&
  observed.runtime?.supervisor?.identityVerified===true&&
  observed.runtime?.supervisor?.ownerProcessAlive===true&&
  observed.runtime?.supervisor?.heartbeatFresh===true&&
  observed.runtime?.supervisor?.childrenVerified===true&&
  observed.runtime?.supervisor?.childCount===6&&runnerSet&&
  observed.backlogReconciled===true&&
  Number.isFinite(Date.parse(receipt.observedAtUtc))&&
  Number.isFinite(Date.parse(ledger.updatedAt))&&
  Date.parse(receipt.observedAtUtc)>Date.parse(ledger.updatedAt);
}

// Exact current-state proof is separate from the failed original postcheck.
// The classifier remains diagnostic; live operator, source CAS and archive
// transaction below are still required before any lease effect.
export function verify5259IndependentOperatingA({receipt,issue,run,job,cas,ledger,postcheckRuns}={}){
 const fixed=fixedInstalledRecoveryCase(REC5259);
 let body;try{body=JSON.parse(issue?.body);}catch{return false;}
 const steps=job?.steps?.filter(s=>s.name==='Collect read-only runtime process snapshot on existing operating PC');
 if(issue?.number!==5304||issue?.user?.login!=='ansqhd5774-Choi'||issue?.user?.id!==327938088||
  issue?.title!=='pc-process-inventory-readonly'||
  body?.schema!=='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'||
  body.operation!=='process-inventory-readonly'||body.role!=='operating'||
  body.probe!=='wp06-5259-maintenance-status-readonly'||body.requestId!==receipt?.requestId||
  run?.id!==fixed.proof.runId||run.event!=='issues'||run.head_sha!==fixed.proofSourceSha||
  run.status!=='completed'||run.conclusion!=='success'||
  job?.id!==fixed.proof.jobId||job.run_id!==run.id||job.name!=='operating-process-snapshot'||
  job.runner_name!==fixed.proof.runnerName||job.status!=='completed'||job.conclusion!=='success'||
  steps?.length!==1||steps[0].conclusion!=='success'||
  receipt.runnerName!==fixed.proof.runnerName||receipt.attempt!=='1'||
  !Number.isFinite(Date.parse(receipt.observedAtUtc))||
  !(Date.parse(receipt.observedAtUtc)>Date.parse(ledger?.updatedAt)))return false;
 const observed=receipt.wp065259MaintenanceStatus?.recoveryCas?.casDigests;
 const keys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256','snapshotSha256','protectionSha256','writerSha256'];
 if(Object.keys(cas??{}).length!==7||!keys.every(k=>/^[a-f0-9]{64}$/.test(cas[k]??'')&&cas[k]===observed?.[k]))return false;
 const readiness=classify5259InstalledRecoveryReadiness({receipt,postcheckRuns,registeredCase:fixed,
  approvedManifest:{approved:true,requestId:REC5259,issueNumber:5259,targetControllerSha:fixed.targetSha,
   originalPostcheckVerified:false,sevenFileCasVerified:true},
  independentOperator:{verified:true,requestId:REC5259,source:'independent-operating-controller'}});
 return readiness.missing.length===0;
}
function verify5259Backup(){
 const base=path.join(control,'backups/controller-update-'+REC5259),snapshot=path.join(base,'snapshot');
 const host=json(path.join(snapshot,'host.json'));
 if(host.controllerSourceSha!=='d3cdc35afaf0d741b51ff29e7890b2a2372372a6'||
  Object.keys(host.controllerFiles??{}).length!==84)return false;
 return Object.entries(host.controllerFiles).every(([p,h])=>
  /^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)&&
  digest(fs.readFileSync(path.join(snapshot,p)))===h);
}
function observe5259Postchecks(){
 return [46720103119,46720104382].map(id=>{
  const run=github('actions/runs/'+id),jobs=github('actions/runs/'+id+'/jobs');
  const job=jobs.jobs?.find(j=>j.name==='public-approved-a');
  const steps=job?.steps??[];
  return {id:run.id,conclusion:run.conclusion,
   firstGuard:steps.find(s=>/Verify pinned installed Public A Controller before all host actions/.test(s.name))?.conclusion,
   execute:steps.find(s=>s.name==='Execute fixed host allowlist entry')?.conclusion,
   upload:steps.find(s=>/Upload sanitized TXT JSON and issue result/.test(s.name))?.conclusion};
 });
}

export function installedRecoveryProofScopeMatches(proofCase,fixedProof){
 if(!proofCase||!fixedProof)return false;
 const {resultSha256:pinnedResultSha,...identity}=proofCase;
 return Object.keys(identity).length+1===Object.keys(fixedProof).length&&
  Object.keys(identity).every(k=>fixedProof[k]===identity[k])&&
  /^[a-f0-9]{64}$/.test(fixedProof.resultSha256??'')&&
  (pinnedResultSha===undefined||fixedProof.resultSha256===pinnedResultSha);
}

async function reconcileInstalledRecoveryFixed({id,source,g,before,inspectOnly=false}){
 const fixed=fixedInstalledRecoveryCase(id);
 need(fixed!==null,'INSTALLED_RECOVERY_SCOPE_NOT_ALLOWED');
 const targetSha=fixed.targetSha,proofCase=fixed.proof;
 const {verifyRecoveryOperator,protectedSnapshot,loadApprovedPackage}=await import('./update.mjs');
 const {selectPreservedRecoveryProtection}=await import('./maintenance-contract.mjs');
 const {readFixedReadonlyBytes}=await import('../controller/fixed-readonly-bytes.mjs');
 const postWriterRequested=id===REC3409&&source!==W04_3409_ORIGINAL_SOURCE;
 const rel=postWriterRequested?W04_3409_POST_WRITER_APPROVAL:
  'approvals/maintenance-recoveries/'+id+'.installed.json';
 const raw=inspectStep('INSTALLED_RECOVERY_APPROVAL_MISSING',()=>fs.readFileSync(path.join(repo,rel)));
 need(digest(raw)===digest(g(['show','HEAD:'+rel],'INSTALLED_RECOVERY_APPROVAL_NOT_COMMITTED')),
  'INSTALLED_RECOVERY_APPROVAL_DRIFT');
 let approval;try{approval=JSON.parse(raw);}catch{need(false,'INSTALLED_RECOVERY_APPROVAL_INVALID');}
 const exactPaths=['tools/maintenance-recovery.mjs','tools/update.mjs',
  'tools/maintenance-contract.mjs','controller/fixed-readonly-bytes.mjs',
  ...(id===REC5259?['controller/installed-recovery-readiness-5259.mjs','tools/maintenance-ancestry.vbs']:[])];
 need(approval?.schema===(postWriterRequested?
  'ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2':
  'ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V1')&&
  approval.approved===true&&approval.operation==='RECONCILE_INSTALLED'&&
  approval.requestId===id&&approval.issueNumber===fixed.issueNumber&&
  approval.sourceSha===source&&approval.targetControllerSha===targetSha&&
  /^[a-f0-9]{64}$/.test(approval.approvedCurrentWriterConfigSha256??'')&&
  Array.isArray(approval.files)&&approval.files.length===exactPaths.length&&
  exactPaths.every(p=>approval.files.filter(x=>x?.path===p).length===1),
  'INSTALLED_RECOVERY_APPROVAL_SCOPE_INVALID');
 for(const file of approval.files){
  need(exactPaths.includes(file.path)&&/^[a-f0-9]{64}$/.test(file.sha256??'')&&
   digest(g(['show',source+':'+file.path],'INSTALLED_RECOVERY_SOURCE_UNAVAILABLE'))===file.sha256&&
   digest(fs.readFileSync(path.join(repo,file.path)))===file.sha256,
   'INSTALLED_RECOVERY_SOURCE_DRIFT');
 }
 const fileSpecs={
  ledger:[path.join(root,'ledger',id+'.json'),root,131072],
  owner:[path.join(root,'leases/controller-install/owner.json'),root,4096],
  marker:[path.join(root,'leases/controller-install/RECOVERY_REQUIRED.json'),root,4096],
  backlog:[path.join(root,'backlog',id+'.json'),root,131072],
  snapshot:[path.join(control,'backups/controller-update-'+id,'snapshot/host.json'),control,65536],
  protection:[path.join(control,'backups/controller-update-'+id,'PROTECTED_BEFORE.json'),control,65536],
  writer:['E:/ZGmini/data/pc-writer/config.json','E:/ZGmini/data',131072],
 };
 const bytes={};
 const take=()=>{
  const result={};
  for(const [k,[file,verifiedRoot,maxBytes]] of Object.entries(fileSpecs)){
   const part=readFixedReadonlyBytes(file,{verifiedRoot,minBytes:1,maxBytes});
   need(part?.ok===true,'INSTALLED_RECOVERY_'+k.toUpperCase()+'_UNVERIFIED');
   result[k]=part.bytes;
  }
  return result;
 };
 Object.assign(bytes,take());
 const cas=Object.fromEntries(Object.entries(bytes).map(([k,b])=>[k+'Sha256',digest(b)]));
 need(approval.casDigests&&Object.keys(approval.casDigests).length===7&&
  Object.keys(cas).every(k=>approval.casDigests[k]===cas[k])&&
  approval.approvedCurrentWriterConfigSha256===cas.writerSha256,
  'INSTALLED_RECOVERY_CAS_CHANGED');
 let postWriterVerified=false;
 if(postWriterRequested){
  const readPinned=rel=>{
   // Evidence is a historical Git object, not an executable local file.
   // Windows checkout may CRLF-convert writer-updates/results JSON while
   // the pinned SHA256 authorizes the exact committed LF bytes.
   const bytes=g(['show','HEAD:'+rel],'W04_POSTWRITER_EVIDENCE_NOT_COMMITTED');
   if(rel===W04_3409_ORIGINAL_APPROVAL){
    const local=inspectStep('W04_POSTWRITER_ORIGINAL_APPROVAL_MISSING',
     ()=>fs.readFileSync(path.join(repo,rel)));
    need(digest(local)===digest(bytes),'W04_POSTWRITER_ORIGINAL_APPROVAL_DRIFT');
   }
   return bytes;
  };
  postWriterVerified=validateW043409PostWriterBridge({
   approval,
   oldApprovalRaw:readPinned(W04_3409_ORIGINAL_APPROVAL),
   writerManifestRaw:readPinned(W04_WRITER_B_APPROVAL),
   writerReceiptRaw:readPinned(W04_WRITER_B_RECEIPT),
   writerIssue:github('issues/3461'),
   writerBytes:bytes.writer
  });
 }

 // The prior B scope and its original postcheck source are authoritative;
 // a successful independent A result cannot redefine that approved contract.
 const originalPackage=loadApprovedPackage(id,path.join(root,'approved',id+'.json'),
  {recovery:true});
 need(originalPackage.issue.requestId===id&&
  originalPackage.manifest.targetSha===targetSha&&
  originalPackage.manifest.postOperation==='core-status'&&
  originalPackage.manifest.postSourceBranch===fixed.postSourceBranch&&
  originalPackage.manifest.postSourceSha===fixed.postSourceSha,
  'INSTALLED_RECOVERY_ORIGINAL_APPROVAL_UNVERIFIED');
 const ledger=JSON.parse(bytes.ledger),owner=JSON.parse(bytes.owner);
 const marker=JSON.parse(bytes.marker),backlog=JSON.parse(bytes.backlog);
 const baseline=JSON.parse(bytes.protection);
 const original=ledger.requestId===id&&ledger.issueNumber===fixed.issueNumber&&
  ledger.status==='RECOVERY_REQUIRED'&&ledger.phase==='RECOVERY_REQUIRED'&&
  ledger.firstFail==='POSTCHECK_PENDING'&&
  ledger.code==='POSTCHECK_OUTCOME_UNKNOWN'&&ledger.postIssueNumber===fixed.postIssueNumber&&
  ledger.targetSha===targetSha;
 const chronology=Number.isFinite(Date.parse(ledger.updatedAt))&&
  Number.isFinite(Date.parse(marker.at))&&
  Number.isFinite(Date.parse(owner.at))&&
  Date.parse(owner.at)<=Date.parse(marker.at)&&
  Math.abs(Date.parse(marker.at)-Date.parse(ledger.updatedAt))<5000;
 const ownerMatch=Number.isSafeInteger(owner.pid)&&owner.pid>0&&
  /^[0-9a-f-]{36}$/.test(owner.nonce??'')&&
  owner.pid===marker.requestOwnerPid&&owner.nonce===marker.nonce&&chronology;
 const pending=Array.isArray(backlog.windows)&&backlog.windows.length>=1&&
  backlog.windows.every(w=>typeof w.pausedAt==='string'&&
   typeof w.resumedAt==='string'&&Number.isFinite(Date.parse(w.resumedAt))&&
   Date.parse(w.resumedAt)>=Date.parse(w.pausedAt))&&
  backlog.schema==='ZGMINI_PC_BACKLOG_V1'&&backlog.requestId===id&&
  backlog.replays!==null&&typeof backlog.replays==='object'&&
  !Array.isArray(backlog.replays)&&Object.values(backlog.replays).every(
   item=>['DONE','SKIPPED_RESULT_PRESENT'].includes(item?.status));
 const protectedChoice=selectPreservedRecoveryProtection(baseline,
  protectedSnapshot(),{approvedCurrentWriterConfigSha256:approval.approvedCurrentWriterConfigSha256});
 const post=github('issues/'+fixed.postIssueNumber);
 let postBody;try{postBody=JSON.parse(post.body);}catch{}
 const postExact=post.number===fixed.postIssueNumber&&post.title==='PC Update '+id+' postcheck'&&
  post.user?.login==='ansqhd5774-Choi'&&
  post.labels?.some(l=>l.name==='pc-job')&&
  postBody?.schema==='ZGMINI_PC_JOB_V1'&&
  postBody.requestId===id+'-postcheck'&&
  postBody.operation==='core-status'&&
  postBody.sourceRepository==='ansqhd5774-Choi/zgmini'&&
  postBody.sourceBranch===fixed.postSourceBranch&&
  postBody.sourceSha===fixed.postSourceSha;
 const fixedProof=approval.proof;
 need(installedRecoveryProofScopeMatches(proofCase,fixedProof),
  'INSTALLED_RECOVERY_A_PROOF_SCOPE_INVALID');
 // resultSha256 is an additional pinned field, not a selectable path.
 const rcpt=g(['show','HEAD:'+proofCase.resultPath],'INSTALLED_RECOVERY_A_RESULT_MISSING');
 need(digest(rcpt)===fixedProof.resultSha256,'INSTALLED_RECOVERY_A_RESULT_DRIFT');
 const receipt=JSON.parse(rcpt);
 // Original postcheck (#3410/#2965) and the later successful independent A
 // are different requests. Pin and verify both; never equate their source SHAs.
 const evidenceIssue=github('issues/'+proofCase.issueNumber);
 let evidenceBody;try{evidenceBody=JSON.parse(evidenceIssue.body);}catch{}
 const inventory3516=fixed.proofMode==='EXACT_W04_3516_OPERATING_INVENTORY';
 const inventory4938=fixed.proofMode==='EXACT_W04_4938_OPERATING_INVENTORY';
 const inventory5259=fixed.proofMode==='EXACT_WP06_5259_OPERATING_INVENTORY';
 const run=github('actions/runs/'+proofCase.runId);
 const job=github('actions/jobs/'+proofCase.jobId);
 const oldStep=job.steps?.filter(s=>s.name==='Execute fixed host allowlist entry');
 const coreIssueExact=evidenceIssue.number===proofCase.issueNumber&&
  evidenceIssue.title==='pc-job'&&
  evidenceIssue.user?.login==='ansqhd5774-Choi'&&
  evidenceIssue.labels?.some(l=>l.name==='pc-job')&&
  evidenceBody?.schema==='ZGMINI_PC_JOB_V1'&&
  evidenceBody.operation==='core-status'&&
  evidenceBody.sourceRepository==='ansqhd5774-Choi/zgmini'&&
  evidenceBody.sourceBranch===fixed.proofSourceBranch&&
  evidenceBody.sourceSha===fixed.proofSourceSha&&
  evidenceBody.requestId===receipt.requestId;
 const oldCoreSuccess=!inventory3516&&coreIssueExact&&
  run?.id===proofCase.runId&&run.event==='issues'&&
  run.status==='completed'&&run.conclusion==='success'&&
  job?.id===proofCase.jobId&&job.run_id===run.id&&
  job.runner_name===proofCase.runnerName&&job.name==='approved-pc-job'&&
  job.status==='completed'&&job.conclusion==='success'&&
  Array.isArray(oldStep)&&oldStep.length===1&&
  oldStep[0].conclusion==='success'&&
  receipt.schema==='ZGMINI_PC_RESULT_V1'&&receipt.status==='PASS'&&
  receipt.code==='CORE_READONLY_DIAGNOSIS'&&receipt.operation==='core-status'&&
  receipt.sourceRepository==='ansqhd5774-Choi/zgmini'&&
  receipt.requestedSourceSha===fixed.proofSourceSha&&
  receipt.sourceBranch===fixed.proofSourceBranch&&
  receipt.actualExecutionSha===targetSha&&
  receipt.protectedStateUnchanged===true&&receipt.providerCalls===0&&
  receipt.d1Writes===0&&receipt.sqliteOpened===false&&
  Number.isFinite(Date.parse(receipt.finishedAt))&&
  Date.parse(receipt.finishedAt)>Date.parse(ledger.updatedAt);
 const newInventorySuccess=inventory3516&&
  verify3516IndependentOperatingA({
   receipt,issue:evidenceIssue,run,job,cas,ledger,targetSha,
   postIssueNumber:fixed.postIssueNumber,
   proofSourceSha:fixed.proofSourceSha,proofCase});
 const new4938InventorySuccess=inventory4938&&
  verify4938IndependentOperatingA({receipt,issue:evidenceIssue,run,job,cas,ledger,
   targetSha,postIssueNumber:fixed.postIssueNumber,
   proofSourceSha:fixed.proofSourceSha,proofCase});
 const new5259InventorySuccess=inventory5259&&verify5259Backup()&&
  verify5259IndependentOperatingA({receipt,issue:evidenceIssue,run,job,cas,ledger,postcheckRuns:observe5259Postchecks()});
 const success=postExact&&(inventory5259?new5259InventorySuccess:inventory3516?newInventorySuccess:
  inventory4938?new4938InventorySuccess:oldCoreSuccess);
 // Existing maintainer source/issue/Controller path already validated by
 // the original independent inspection; never infer six Runner API states
 // from a 403 or substitute new A success for the missing #2965 result.
 verifyRecoveryOperator(0,{sourceDesktopAncestry:id===REC5259});
 const proof={
  originalLedger:original&&before.state.identityVerified===true,
  ownerAndMarker:ownerMatch&&before.state.identityVerified===true&&
   before.ownerBytes.equals(bytes.owner)&&before.markerBytes.equals(bytes.marker),
  ownerDead:before.state.ownerAlive===false&&alive(owner.pid)===false,
  controllerVerified:before.state.controllerVerified===true&&
   before.state.actualSha===targetSha,
  maintenanceVerified:before.state.maintenanceVerified===true,
  workflowActive:before.state.workflow==='active',
  backlogReconciled:pending,
  supervisorVerified:verifyInstalledRecoverySupervisor(targetSha),
  protectedWriterPreserved:permittedInstalledRecoveryProtection(fixed,protectedChoice,postWriterVerified),
  sourceAndCasVerified:true,currentAReceiptVerified:success,
  operatorVerified:true
 };
 const verdict=classifyInstalledReconciliationProof(proof);
 need(verdict.status==='INSTALLED_RECONCILIATION_ELIGIBLE',verdict.code);
 if(inspectOnly)return {schema:'ZGMINI_PC_INSTALLED_RECOVERY_INSPECT_V1',requestId:id,sourceSha:source,...verdict,changed:false,next:'EXACT_APPROVED_RECONCILIATION_ONLY'};
 const claim=path.join(root,'leases/controller-recovery');
 const leaseDir=path.join(root,'leases/controller-install');
 const leaseStat=fs.lstatSync(leaseDir);
 need(leaseStat.isDirectory()&&!leaseStat.isSymbolicLink(),
  'INSTALLED_RECOVERY_LEASE_DIRECTORY_UNSAFE');
 need(!fs.existsSync(claim),'INSTALLED_RECOVERY_OTHER_CLAIM_ACTIVE');
 fs.mkdirSync(claim);
 const nonce=randomUUID(),claimFile=path.join(claim,'owner.json');
 let retain=true;
 fs.writeFileSync(claimFile,JSON.stringify({pid:process.pid,nonce,requestId:id})+'\n',
  {flag:'wx',mode:0o600});
 const recoveryDir=path.join(root,'recovery');
 fs.mkdirSync(recoveryDir,{recursive:true});
 const recoveryStat=fs.lstatSync(recoveryDir);
 need(recoveryStat.isDirectory()&&!recoveryStat.isSymbolicLink(),
  'INSTALLED_RECOVERY_ARCHIVE_DIRECTORY_UNSAFE');
 const stem=id+'-installed-'+nonce,record=path.join(recoveryDir,stem+'.json');
 const archive=path.join(recoveryDir,stem+'.lease');
 const prepared={schema:'ZGMINI_PC_INSTALLED_RECOVERY_RESULT_V1',
  requestId:id,status:'PREPARED',code:'INSTALLED_RECOVERY_ARCHIVE_PREPARED',
  historicalPostcheck:'OUTCOME_UNKNOWN',historicalLedgerPreserved:true,
  installedSha:targetSha,sourceSha:source,originalRequestRetried:false,
  runnerApiSetVerified:false,controllerChanged:false,workflowChanged:false,
  writerChanged:false,dbD1Writes:0,casDigests:cas};
 try{
  const now=take();
  need(Object.keys(now).every(k=>bytes[k].equals(now[k]))&&
   before.state.ownerAlive===false&&alive(owner.pid)===false&&
   verifyInstalledRecoverySupervisor(targetSha)&&
   (id!==REC5259||verify5259Backup())&&
   permittedInstalledRecoveryProtection(fixed,
    selectPreservedRecoveryProtection(baseline,protectedSnapshot(),
     {approvedCurrentWriterConfigSha256:approval.approvedCurrentWriterConfigSha256}),
    postWriterVerified),
   'INSTALLED_RECOVERY_PREARCHIVE_CAS_DRIFT');
  // A fresh independent runtime+workflow readback is required at the exact
  // archive boundary. The seven-file CAS alone cannot prove live Controller
  // files or the GitHub intake did not change since initial inspection.
  const live=observe(id);
  need(live.state.identityVerified===true&&
   live.state.controllerVerified===true&&
   live.state.actualSha===targetSha&&
   live.state.maintenanceVerified===true&&
   live.state.ownerAlive===false&&
   live.state.workflow==='active'&&
   live.ledgerBytes.equals(bytes.ledger)&&
   live.ownerBytes.equals(bytes.owner)&&
   live.markerBytes.equals(bytes.marker),
   'INSTALLED_RECOVERY_FINAL_RUNTIME_DRIFT');
  // Commit the audit record first: a crash here leaves an inspectable claim,
  // not a synthetic success. The original ledger is never changed.
  fs.writeFileSync(record,JSON.stringify(prepared,null,2)+'\n',
   {flag:'wx',mode:0o600});
  fs.renameSync(leaseDir,archive);
  need(fs.readFileSync(path.join(archive,'owner.json')).equals(bytes.owner)&&
   fs.readFileSync(path.join(archive,'RECOVERY_REQUIRED.json')).equals(bytes.marker)&&
   !fs.existsSync(path.join(root,'leases/controller-install')),
   'INSTALLED_RECOVERY_ARCHIVE_READBACK_FAILED');
  const result={...prepared,status:'RECOVERED_INSTALLED_STATE',
   code:'INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN',
   leaseArchived:true,archivedAt:new Date().toISOString()};
  fs.writeFileSync(path.join(recoveryDir,stem+'.complete.json'),
   JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});
  retain=false;
  return result;
 }finally{
  if(!retain){
   need(json(claimFile).nonce===nonce,'INSTALLED_RECOVERY_CLAIM_CHANGED');
   fs.unlinkSync(claimFile);fs.rmdirSync(claim);
  }
 }
}
export function main(args=process.argv.slice(2)){
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'RECOVERY_OPERATOR_WINDOWS_REQUIRED');
 need(args.length===5&&['inspect','inspect-installed','abort-untouched','reconcile-installed'].includes(args[0])&&args[1]==='--request-id'&&args[3]==='--source-sha', 'RECOVERY_USAGE');
 const [mode,,id,,source]=args;
 need(/^pc-[a-z0-9-]{8,76}$/.test(id)&&/^[a-f0-9]{40}$/.test(source),'RECOVERY_IDENTITY_FORMAT');
 const g=(args,label)=>inspectStep(label,()=>execFileSync('git',args,{cwd:repo,windowsHide:true,maxBuffer:4e6}));
 g(['merge-base','--is-ancestor',source,'HEAD'],'RECOVERY_SOURCE_ANCESTRY_UNVERIFIED');
 const pinned=g(['show',source+':tools/maintenance-recovery.mjs'],'RECOVERY_PINNED_TOOL_UNAVAILABLE');
 const toolBytes=inspectStep('RECOVERY_EXECUTABLE_UNREADABLE',()=>fs.readFileSync(fileURLToPath(import.meta.url)));
 need(digest(pinned)===digest(toolBytes),'RECOVERY_SOURCE_DRIFT');
 if(!fs.existsSync(path.join(root,'leases/controller-install'))){
  const result={schema:'ZGMINI_PC_RECOVERY_RESULT_V1',requestId:id,sourceSha:source,
   status:'NO_ACTIVE_INSTALL_LEASE',code:'REUSE_EXISTING_RECOVERY_EVIDENCE',changed:false,
   next:'CHECK_ORIGINAL_ISSUE_AND_ARCHIVE_RESULT_NOT_A_NEW_RECOVERY_OR_UPDATE_PASS'};
  if(mode==='inspect')return result;
  need(false,'RECOVERY_ALREADY_RELEASED_NO_RETRY');
 }
 const before=observe(id);
 if(['reconcile-installed','inspect-installed'].includes(mode))return reconcileInstalledRecoveryFixed({id,source,g,before,inspectOnly:mode==='inspect-installed'});
 const decision=classifyRecovery(before.state);
 let result={schema:'ZGMINI_PC_RECOVERY_RESULT_V1',requestId:id,sourceSha:source,...decision,
  actualControllerSha:before.state.actualSha,operationalWrites:0};
 if(mode==='abort-untouched'){
  need(decision.status==='ABORT_UNTOUCHED_ELIGIBLE','RECOVERY_NOT_ELIGIBLE');
  const rel='approvals/maintenance-recoveries/'+id+'.json';
  const raw=inspectStep('RECOVERY_APPROVAL_UNREADABLE',()=>fs.readFileSync(path.join(repo,rel)));
  need(digest(g(['show','HEAD:'+rel],'RECOVERY_APPROVAL_SOURCE_UNAVAILABLE'))===digest(raw),'RECOVERY_APPROVAL_UNCOMMITTED');
  const approval=inspectStep('RECOVERY_APPROVAL_INVALID_JSON',()=>JSON.parse(raw));
  need(approval.schema==='ZGMINI_PC_RECOVERY_APPROVAL_V1'&&approval.approved===true&&
   approval.operation==='ABORT_UNTOUCHED'&&approval.requestId===id&&approval.sourceSha===source&&
   approval.issueNumber===before.state.ledger.issueNumber&&approval.installedSha===before.state.actualSha&&
   approval.toolSha256===digest(pinned)&&approval.ledgerSha256===digest(before.ledgerBytes)&&
   approval.ownerSha256===digest(before.ownerBytes)&&approval.markerSha256===digest(before.markerBytes),
   'RECOVERY_APPROVAL_MISMATCH');
  result={...archiveUntouched({root,requestId:id,...before,observe:()=>observe(id).state}),sourceSha:source};
 }
 // Automatic result upload; never repeat a recovery because upload failed.
 if(mode==='abort-untouched'){
  const out=path.join(root,'recovery',id+'-'+randomUUID()+'.txt');
  fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  try{execFileSync(gh,['issue','comment',String(before.state.ledger.issueNumber),'--repo',repository,'--body-file',out],{windowsHide:true,timeout:30000,stdio:'pipe'});result.reportUpload='VERIFIED';}
  catch{result.reportUpload='PENDING';}
 }
 return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(await main()));}catch(e){console.log(JSON.stringify({status:'AUTOMATION_BLOCKED',code:/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'RECOVERY_INSPECTION_FAILED',changed:null,next:'INSPECT_ORIGINAL_LEASE_RECOVERY_CLAIM_AND_COMPLETION_RECORD_BEFORE_RETRY'}));process.exitCode=2;}
}
