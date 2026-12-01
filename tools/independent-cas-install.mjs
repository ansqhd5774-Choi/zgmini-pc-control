// Owner-invoked Windows operator transaction. No Actions, generic commands,
// task/ACL changes, Controller replacement, or request replay.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validateRemoteRefreshBinding} from './independent-cas-remote-refresh-contract.mjs';
import {independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {readTrustedReceiptAclDigest} from './independent-cas-watchdog-runtime.mjs';
import {acquireMaintenanceLock,maintenanceLockStatus} from './maintenance-lock.mjs';
import {protection} from './install-runner-watchdog.mjs';
import {requireCurrentProtection} from '../watchdog-b/upgrade.mjs';
import {observeInstalledControllerRecovery4938} from './maintenance-recovery.mjs';
import {standingPolicyDigest,candidateSchema,candidateRepository,candidateRepositoryId,requiredCandidateWorkflows} from './independent-cas-candidate.mjs';
import {classifyStandingPolicyChange,installSourceFiles} from './independent-cas-standing-policy.mjs';
import {candidatePreflightRequestId,standingPolicyApprovalPrefix} from './independent-cas-candidate-preflight-gate.mjs';
const repo=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const home='E:/ZGmini/automation/pc-watchdog',control='E:/ZGmini/automation/pc-control';
const maint='E:/ZGmini/automation/pc-maintenance',receipts=home+'/independent-cas-receipts';
const script=home+'/runner-watchdog.mjs',install=home+'/INSTALL.json';
const startup=path.join(process.env.APPDATA??'','Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_CONTROL.vbs');
const hash=b=>createHash('sha256').update(b).digest('hex');
const load=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const fail=(c,details)=>{throw Object.assign(Error(c),{code:c,...(details?{details}:{})});};
const need=(x,c)=>{if(!x)fail(c);};
const git=(args)=>execFileSync('git',args,{cwd:repo,windowsHide:true,maxBuffer:4*1024*1024});
const source=(sha,rel)=>git(['show',sha+':'+rel]);
const alive=pid=>{try{process.kill(pid,0);return true;}catch(e){return e.code==='ESRCH'?false:null;}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function direct(p,directory=false){
 const s=fs.lstatSync(p);need(!s.isSymbolicLink()&&(directory?s.isDirectory():s.isFile()&&s.nlink===1),'INSTALL_PATH_ALIAS');
 for(let q=path.dirname(p);;q=path.dirname(q)){const s=fs.lstatSync(q);need(s.isDirectory()&&!s.isSymbolicLink(),'INSTALL_PARENT_ALIAS');if(path.dirname(q)===q)break;}
}
function witness(mode,pid){
 const out=execFileSync('C:/Windows/System32/cscript.exe',['//Nologo',path.join(repo,'watchdog-b/guardian-rotate.vbs'),mode,String(pid)],{encoding:'utf8',windowsHide:true,timeout:15000});
 need(out.trim()==={PROBE:'WATCHDOG_ROTATION_VERIFIED',ATTEST:'WATCHDOG_RUNTIME_ATTESTED',ACTIVATE:'WATCHDOG_ROTATION_SIGNALLED'}[mode],'INSTALL_GUARDIAN_UNVERIFIED');
}
export const independentCasTransitionMarkers=Object.freeze([
 ['PAUSE',home+'/PAUSE'],
 ['GUARDIAN_STOP',home+'/GUARDIAN_STOP.txt'],
 ['DRAIN',control+'/DRAIN'],
 ['CONTROLLER_INSTALL_LEASE',maint+'/leases/controller-install'],
 ['RECOVERY_REQUIRED',maint+'/RECOVERY_REQUIRED.json'],
 ['MAINTENANCE_RECOVERY_REQUIRED',maint+'/MAINTENANCE_RECOVERY_REQUIRED.json'],
 ['HANDOFF_RECEIVER_PROBE_GUARD',maint+'/HANDOFF_RECEIVER_PROBE_GUARD.json']
].map(([id,file])=>Object.freeze({id,file})));
export function findActiveIndependentCasTransitionMarkers(exists=fs.existsSync){
 return independentCasTransitionMarkers.filter(marker=>exists(marker.file)).map(marker=>marker.id);
}
export function summarizeReadyPreimageDigests(manifestBytes,watchdogBytes,manifest){
 need(Buffer.isBuffer(manifestBytes)&&Buffer.isBuffer(watchdogBytes),'INSTALL_PREIMAGE_BYTES_INVALID');
 const sourceSha256=hash(watchdogBytes);
 need(sourceSha256===manifest?.sha256,'INSTALL_PREIMAGE_DRIFT');
 return {manifestSha256:hash(manifestBytes),sourceSha256};
}
export function summarizeControllerInstallLease({held,ownerPid,recoveryRequired,ownerAlive}={}){
 if(held!==true)return Object.freeze({state:'UNVERIFIED',ownerProcess:'UNKNOWN',recoveryMarker:'UNKNOWN'});
 return Object.freeze({
  state:Number.isSafeInteger(ownerPid)&&ownerPid>0?'HELD':'OWNER_UNVERIFIED',
  ownerProcess:ownerAlive===true?'ALIVE':ownerAlive===false?'DEAD':'UNKNOWN',
  recoveryMarker:recoveryRequired===true?'PRESENT':recoveryRequired===false?'ABSENT':'UNKNOWN'
 });
}
function observeControllerInstallLease(){
 const dir=maint+'/leases/controller-install';
 direct(dir,true);direct(dir+'/owner.json');
 const state=maintenanceLockStatus(maint,'controller-install');
 return summarizeControllerInstallLease({...state,ownerAlive:Number.isSafeInteger(state.ownerPid)?alive(state.ownerPid):null});
}

function observeControllerInstallLeaseReadOnly(){
 const dir=maint+'/leases/controller-install';
 try{
  if(!fs.existsSync(dir))return {state:'ABSENT',ownerProcess:'UNKNOWN',recoveryMarker:'ABSENT'};
  direct(dir,true);
  direct(dir+'/owner.json');
  const state=maintenanceLockStatus(maint,'controller-install');
  if(state.held!==true)return {state:'ABSENT',ownerProcess:'UNKNOWN',recoveryMarker:'ABSENT'};
  return summarizeControllerInstallLease({...state,ownerAlive:Number.isSafeInteger(state.ownerPid)?alive(state.ownerPid):null});
 }catch{
  return {state:'UNVERIFIED',ownerProcess:'UNKNOWN',recoveryMarker:'UNKNOWN'};
 }
}
export function summarizeIndependentCasReadOnlyObservation({
 activeMarkers=[],controllerInstallLease={},files={},checks={},controllerRecovery=null
}={}){
 const allowedMarkers=new Set(independentCasTransitionMarkers.map(x=>x.id));
 const markers=Array.isArray(activeMarkers)?[...new Set(activeMarkers.filter(x=>allowedMarkers.has(x)))]:[];
 const leaseStates={
  state:['ABSENT','HELD','OWNER_UNVERIFIED','UNVERIFIED'].includes(controllerInstallLease?.state)?controllerInstallLease.state:'UNVERIFIED',
  ownerProcess:['ALIVE','DEAD','UNKNOWN'].includes(controllerInstallLease?.ownerProcess)?controllerInstallLease.ownerProcess:'UNKNOWN',
  recoveryMarker:['PRESENT','ABSENT','UNKNOWN'].includes(controllerInstallLease?.recoveryMarker)?controllerInstallLease.recoveryMarker:'UNKNOWN'
 };
 const safeChecks=checks&&typeof checks==='object'&&!Array.isArray(checks)
  ?Object.fromEntries(Object.entries(checks).filter(([,value])=>typeof value==='boolean')):{};
 const complete=Object.keys(safeChecks).length>0&&Object.values(safeChecks).every(Boolean)&&
  (!controllerRecovery||controllerRecovery.status==='COMPLETE');
 return Object.freeze({
  schema:'ZGMINI_INDEPENDENT_CAS_READ_ONLY_OBSERVATION_V1',
  status:complete?'COMPLETE':'INCOMPLETE',
  observationOnly:true,
  executionAuthorized:false,
  installationAuthorized:false,
  activeMarkers:markers,
  controllerInstallLease:leaseStates,
  files:files&&typeof files==='object'&&!Array.isArray(files)?files:{},
  checks:safeChecks,
  ...(controllerRecovery?{controllerRecovery}: {})
 });
}
// Refresh preparation is evidence collection, not installation authorization.
function readRefreshPreimage(){
 for(const p of [home,control,maint])direct(p,true);
 const manifest=inspectReadOnlyFile(install),watchdog=inspectReadOnlyFile(script),startupFile=inspectReadOnlyFile(startup);
 need([manifest,watchdog,startupFile].every(file=>file.status==='READ'),'INSTALL_PREIMAGE_DRIFT');
 const m=JSON.parse(manifest.bytes.toString('utf8'));
 need(m.scope==='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1'&&m.standby?.mode==='ACTIVE_1_STANDBY_2'&&m.standby.approved===true,'INSTALL_SCOPE_MISMATCH');
 need(watchdog.sha256===m.sha256&&startupFile.sha256===m.startupSha256,'INSTALL_PREIMAGE_DRIFT');
 return {m,manifestSha256:manifest.sha256,sourceSha256:watchdog.sha256};
}
function ready(){
 const activeMarkers=findActiveIndependentCasTransitionMarkers();
 if(activeMarkers.length){
  let controllerInstallLease;
  if(activeMarkers.includes('CONTROLLER_INSTALL_LEASE')){
   try{controllerInstallLease=observeControllerInstallLease();}
   catch{controllerInstallLease={state:'UNVERIFIED',ownerProcess:'UNKNOWN',recoveryMarker:'UNKNOWN'};}
  }
  fail('INSTALL_TRANSITION_OR_RECOVERY_ACTIVE',{activeMarkers,...(controllerInstallLease?{controllerInstallLease}:{})});
 }
 for(const p of [home,control,maint])direct(p,true);
 direct(script);direct(install);direct(startup);
 const manifestBytes=fs.readFileSync(install),m=JSON.parse(manifestBytes.toString('utf8'));
 const watchdogBytes=fs.readFileSync(script),preimageDigests=summarizeReadyPreimageDigests(manifestBytes,watchdogBytes,m);
 const owner=load(home+'/receiver/owner.json'),status=load(home+'/STATUS.json');
 need(m.scope==='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1'&&m.standby?.mode==='ACTIVE_1_STANDBY_2'&&m.standby.approved===true,'INSTALL_SCOPE_MISMATCH');
 need(hash(fs.readFileSync(startup))===m.startupSha256,'INSTALL_PREIMAGE_DRIFT');
 need(status.state==='HEALTHY'&&status.pid===owner.pid&&alive(owner.pid)===true&&Date.now()-Date.parse(status.at)>=0&&Date.now()-Date.parse(status.at)<60000&&status.standbyReadyCount===2,'INSTALL_RUNTIME_UNVERIFIED');
 witness('PROBE',owner.pid);
 const protectedState=protection();requireCurrentProtection({historical:load(home+'/PROTECTION_BEFORE.json'),current:protectedState});
 return {m,owner,protectedState,...preimageDigests};
}
// Historical preimages are immutable inventories, not slices of the next release.
export const legacyIndependentCasFiles=Object.freeze([
 'tools/independent-cas-bundle-verifier.mjs',
 'tools/independent-cas-contract.mjs',
 'tools/independent-cas-installed-bytes.mjs',
 'tools/independent-cas-projection.mjs',
 'tools/independent-cas-watchdog-runtime.mjs',
 'tools/independent-cas-intake.mjs',
 'tools/independent-cas-watchdog-adapter.mjs',
 'tools/independent-cas-receipt-store.mjs',
 'tools/independent-cas-local-observation.mjs',
 'tools/independent-cas-readonly-dispatch.mjs'
]);
export const priorWriterCasFiles=Object.freeze([
 ...legacyIndependentCasFiles,'tools/independent-controller-b-observation.mjs'
]);
// V1 refresh receipts describe the historical 16-file installed generation.
export const currentWriterCasFiles=Object.freeze([
 ...priorWriterCasFiles,
 'tools/independent-cas-writer-observation.mjs',
 'tools/independent-writer/writer-install-preimage-readonly.mjs',
 'tools/independent-writer/pc-source-readonly.mjs',
 'tools/independent-writer/fixed-readonly-bytes.mjs',
 'tools/independent-writer/preimage-manifest-contract.mjs'
]);

function inspectReadOnlyFile(file){
 try{
  direct(file);
  const before=fs.lstatSync(file);
  need(before.isFile()&&!before.isSymbolicLink()&&before.nlink===1&&before.size>0&&before.size<=1048576,
   'OBSERVATION_FILE_UNTRUSTED');
  const bytes=fs.readFileSync(file),after=fs.lstatSync(file);
  direct(file);
  need(Buffer.isBuffer(bytes)&&bytes.length===before.size&&after.isFile()&&!after.isSymbolicLink()&&
   after.nlink===1&&after.size===before.size&&after.mtimeMs===before.mtimeMs&&
   after.ctimeMs===before.ctimeMs&&after.ino===before.ino&&after.dev===before.dev,
   'OBSERVATION_FILE_CHANGED_DURING_READ');
  return {status:'READ',sha256:hash(bytes),size:bytes.length,bytes};
 }catch(error){
  const code=error?.code==='ENOENT'?'FILE_NOT_FOUND':
   /^[A-Z][A-Z0-9_]{2,100}$/.test(error?.code??'')?error.code:'OBSERVATION_READ_FAILED';
  return {status:'UNAVAILABLE',code};
 }
}
function publicReadOnlyFile(file){
 return file?.status==='READ'?{status:'READ',sha256:file.sha256,size:file.size}:
  {status:'UNAVAILABLE',code:file?.code??'OBSERVATION_READ_FAILED'};
}
async function observeReadOnly(){
 const activeMarkers=findActiveIndependentCasTransitionMarkers();
 const controllerInstallLease=observeControllerInstallLeaseReadOnly();
 const manifestFile=inspectReadOnlyFile(install);
 const watchdogFile=inspectReadOnlyFile(script);
 const startupFile=inspectReadOnlyFile(startup);
 const bundleFiles=Object.fromEntries(currentWriterCasFiles.map(rel=>
  [rel,inspectReadOnlyFile(path.join(control,rel))]));
 let manifest=null;
 if(manifestFile.status==='READ'){
  try{manifest=JSON.parse(manifestFile.bytes.toString('utf8'));}catch{}
 }
 const bundleReadable=Object.values(bundleFiles).every(x=>x.status==='READ');
 const bundleHashes=bundleReadable?Object.fromEntries(Object.entries(bundleFiles).map(([rel,x])=>[rel,x.sha256])):null;
 let acl={status:'UNAVAILABLE'};
 try{acl=readTrustedReceiptAclDigest();}catch{}
 const checks={
  manifestReadable:manifestFile.status==='READ'&&manifest!==null,
  watchdogReadable:watchdogFile.status==='READ',
  startupReadable:startupFile.status==='READ',
  bundleReadable,
  watchdogMatchesManifest:!!manifest&&watchdogFile.status==='READ'&&manifest.sha256===watchdogFile.sha256,
  startupMatchesManifest:!!manifest&&startupFile.status==='READ'&&manifest.startupSha256===startupFile.sha256,
  bundleMatchesManifest:!!manifest&&!!bundleHashes&&validateSixteenModuleRefreshPreimage(manifest,bundleHashes,false),
  receiptAclMatchesManifest:acl?.status==='OBSERVED'&&!!manifest&&
   acl.sha256===manifest.independentCasPolicy?.receiptPathAclSha256
 };
 let controllerRecovery;
 try{controllerRecovery=await observeInstalledControllerRecovery4938();}
 catch{controllerRecovery={schema:'ZGMINI_INSTALLED_CONTROLLER_RECOVERY_READONLY_V1',
  requestId:'pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6',issueNumber:4938,
  status:'INCOMPLETE',targetControllerSha:'0323d47515b6be1687f3b93084461bd095554320',
  actualControllerSha:null,
  originalLedger:{status:'UNAVAILABLE',code:null,firstFail:null,installedShaBefore:null,targetSha:null,postIssueNumber:null},
  lease:{state:'HELD',ownerProcess:'UNKNOWN',ownerMarkerCorrelated:false},
  backlog:{status:'UNAVAILABLE',sha256:null,windowCount:null,openWindows:null,replayCount:null},
  snapshot:{status:'UNAVAILABLE',sha256:null,controllerSourceSha:null,matchesInstalledBefore:false},
  protectedBefore:{status:'UNAVAILABLE',sha256:null,currentComparison:'RECOVERY_CURRENT_PROTECTION_UNAVAILABLE',unchanged:false},
  currentHost:{status:'UNAVAILABLE',sha256:null,controllerSourceSha:null,controllerFilesVerified:false},
  maintenance:{verified:false},workflow:{state:'UNKNOWN'},
  runners:{setVerified:false,idle:false,otherControllerLeaseCount:null},
  facts:{originalIdentity:false,originalPostcheckUnknown:false,controllerAtTarget:false,
   currentControllerBytesVerified:false,maintenanceBytesVerified:false,ownerDead:false,
   ownerMarkerCorrelated:false,recoveryMarkerPresent:false,backlogReadable:false,
   snapshotReadable:false,protectedBeforeReadable:false,protectedStateUnchanged:false,
   workflowEnabled:false,sixRunnerSetVerified:false,sixRunnersIdle:false,noOtherControllerLeases:false},
  operationalWrites:0,providerCalls:0,d1Writes:0,executionAuthorized:false,installationAuthorized:false};}
 return summarizeIndependentCasReadOnlyObservation({
  activeMarkers,controllerInstallLease,controllerRecovery,
  files:{
   manifest:publicReadOnlyFile(manifestFile),
   watchdog:publicReadOnlyFile(watchdogFile),
   startup:publicReadOnlyFile(startupFile),
   bundle:Object.fromEntries(Object.entries(bundleFiles).map(([rel,file])=>[rel,publicReadOnlyFile(file)])),
   receiptAcl:acl?.status==='OBSERVED'&&/^[a-f0-9]{64}$/.test(acl.sha256??'')
    ?{status:'OBSERVED',sha256:acl.sha256}:{status:'UNAVAILABLE'}
  },
  checks
 });
}
export function validateInstalledBundlePreimage(manifest,actualFiles,files,newModuleExists=false){
 if(!Array.isArray(files)||files.length===0)return false;
 const p=manifest?.independentCasPolicy,b=p?.bundleManifest;
 const policyKeys=['schema','scope','enabled','repository','repositoryId','ownerId','bundleManifest','bundleManifestSha256','receiptPathAclSha256'];
 if(newModuleExists!==false||!p||Object.keys(p).length!==policyKeys.length||!policyKeys.every(k=>Object.hasOwn(p,k))||
  p?.schema!=='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1'||
  p.scope!=='INDEPENDENT_CAS_READONLY_V1'||p.enabled!==true||
  p.repository!=='ansqhd5774-Choi/zgmini-pc-control'||p.repositoryId!==1442936296||p.ownerId!==327938088||
  !b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==2||
  b.schema!=='ZGMINI_INDEPENDENT_CAS_BUNDLE_V1'||!Array.isArray(b.files)||
  b.files.length!==files.length||
  !/^[a-f0-9]{64}$/.test(p.bundleManifestSha256??'')||
  hash(Buffer.from(JSON.stringify(b)))!==p.bundleManifestSha256||
  !/^[a-f0-9]{64}$/.test(p.receiptPathAclSha256??'')||
  !actualFiles||typeof actualFiles!=='object'||Array.isArray(actualFiles)||
  Object.keys(actualFiles).length!==files.length)return false;
 for(let i=0;i<files.length;i++){
  const rel=files[i],entry=b.files[i];
  if(!entry||typeof entry!=='object'||Array.isArray(entry)||Object.keys(entry).length!==2||
    entry.path!==rel||!/^[a-f0-9]{64}$/.test(entry.sha256??'')||actualFiles[rel]!==entry.sha256)return false;
 }
 return true;
}
export function validateTenModuleUpgradePreimage(manifest,actualFiles,newModuleExists=false,writer=false){
 return validateInstalledBundlePreimage(manifest,actualFiles,
  writer?priorWriterCasFiles:legacyIndependentCasFiles,newModuleExists);
}
export function validateSixteenModuleRefreshPreimage(manifest,actualFiles,newModuleExists=false){
 return validateInstalledBundlePreimage(manifest,actualFiles,currentWriterCasFiles,newModuleExists);
}
function samePinnedFiles(actual,expected,files=legacyIndependentCasFiles){
 return !!actual&&!!expected&&typeof actual==='object'&&typeof expected==='object'&&
  !Array.isArray(actual)&&!Array.isArray(expected)&&
  files.every(rel=>actual[rel]===expected[rel])&&
  Object.keys(actual).length===files.length&&
  Object.keys(expected).length===files.length;
}
function readInstalledBundlePreimage(manifest,files){
 need(Array.isArray(files)&&files.length>0,'UPGRADE_FILE_SET_INVALID');
 const actual={};
 for(const rel of files){
  const file=path.join(control,rel);direct(file);const before=fs.lstatSync(file);
  need(before.isFile()&&!before.isSymbolicLink()&&before.nlink===1&&before.size>0&&before.size<=1048576,'UPGRADE_PREIMAGE_FILE_UNTRUSTED');
  const bytes=fs.readFileSync(file),after=fs.lstatSync(file);direct(file);
  need(Buffer.isBuffer(bytes)&&bytes.length===before.size&&after.isFile()&&!after.isSymbolicLink()&&
   after.nlink===1&&after.size===before.size&&after.mtimeMs===before.mtimeMs&&
   after.ctimeMs===before.ctimeMs&&after.ino===before.ino&&after.dev===before.dev,
   'UPGRADE_PREIMAGE_FILE_CHANGED_DURING_READ');
  actual[rel]=hash(bytes);
 }
 let newModuleExists=false;
 for(const rel of independentCasFiles.filter(p=>!files.includes(p))){
  try{fs.lstatSync(path.join(control,rel));newModuleExists=true;}
  catch(e){if(e?.code!=='ENOENT')fail('UPGRADE_NEW_MODULE_STATE_UNKNOWN');}
 }
 need(validateInstalledBundlePreimage(manifest,actual,files,newModuleExists),'UPGRADE_PREIMAGE_BUNDLE_MISMATCH');
 return {manifestSha256:manifest.independentCasPolicy.bundleManifestSha256,files:actual};
}
export {installSourceFiles};

export function validateRefreshPreflightEvent({event,env}={}){
 try{
  if(!env||env.GITHUB_ACTIONS!=='true'||env.GITHUB_EVENT_NAME!=='issues'||
   env.GITHUB_EVENT_ACTION!=='opened'||env.GITHUB_RUN_ATTEMPT!=='1'||
   env.GITHUB_REPOSITORY!=='ansqhd5774-Choi/zgmini-pc-control'||
   env.GITHUB_ACTOR!=='ansqhd5774-Choi'||env.GITHUB_ACTOR_ID!=='327938088'||
   env.GITHUB_WORKFLOW_REF!=='ansqhd5774-Choi/zgmini-pc-control/.github/workflows/pc-independent-cas-refresh-preflight.yml@refs/heads/main'||
   env.RUNNER_OS!=='Windows'||env.RUNNER_ARCH!=='X64'||
   env.RUNNER_NAME!=='zgmini-pc-06')return null;
  if(event?.action!=='opened'||event?.repository?.full_name!=='ansqhd5774-Choi/zgmini-pc-control'||
   event.repository.id!==1442936296||event.repository.owner?.id!==327938088||
   event.repository.private!==false||event.sender?.login!=='ansqhd5774-Choi'||
   event.sender?.id!==327938088||event.issue?.user?.login!=='ansqhd5774-Choi'||
   event.issue?.user?.id!==327938088||event.issue?.title!=='pc-independent-cas-refresh-preimage'||
   event.issue?.pull_request!=null||!Array.isArray(event.issue?.labels)||
   !event.issue.labels.some(x=>x?.name==='pc-maintenance'))return null;
  const raw=event.issue.body;
  if(typeof raw!=='string'||raw.length>1024)return null;
  const request=JSON.parse(raw);
  if(raw!==JSON.stringify(request)||Object.keys(request).length!==3||
   !['schema','operation','requestId'].every(k=>Object.hasOwn(request,k))||
   request.schema!=='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1'||
   !['writer-bundle-refresh-preimage-readonly','independent-cas-read-only-observation'].includes(request.operation)||
   !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89a-f0-9][a-f0-9]{3}-[a-f0-9]{12}$/.test(request.requestId??''))return null;
  return Object.freeze({operation:request.operation,requestId:request.requestId,issueNumber:event.issue.number,runnerName:env.RUNNER_NAME});
 }catch{return null;}
}
export function validateCandidateRefreshPreflightEvent({event,env,candidate,approvalComment,now=Date.now()}={}){
 try{
  const w=event?.workflow_run;
  if(!env||env.GITHUB_ACTIONS!=='true'||env.GITHUB_EVENT_NAME!=='workflow_run'||env.GITHUB_RUN_ATTEMPT!=='1'||
   env.GITHUB_REPOSITORY!=='ansqhd5774-Choi/zgmini-pc-control'||env.GITHUB_REF!=='refs/heads/main'||
   env.GITHUB_WORKFLOW_REF!=='ansqhd5774-Choi/zgmini-pc-control/.github/workflows/independent-cas-main-candidate-preflight.yml@refs/heads/main'||
   env.RUNNER_OS!=='Windows'||env.RUNNER_ARCH!=='X64'||!/^zgmini-pc-0[1-6]$/.test(env.RUNNER_NAME??''))return null;
  if(event?.action!=='completed'||event.repository?.full_name!=='ansqhd5774-Choi/zgmini-pc-control'||
   event.repository.id!==1442936296||event.repository.owner?.id!==327938088||event.repository.private!==false||
   w?.name!=='Independent CAS Main Candidate Publisher'||w?.event!=='workflow_run'||w?.head_branch!=='main'||
   w?.status!=='completed'||w?.conclusion!=='success'||w?.repository?.id!==1442936296||
   w?.head_repository?.id!==1442936296||!/^[a-f0-9]{40}$/.test(w?.head_sha??''))return null;
  if(!candidate||candidate.schema!==candidateSchema||candidate.repository!==candidateRepository||
   candidate.repositoryId!==candidateRepositoryId||candidate.mainCommitSha!==w.head_sha||
   candidate.policySchema!=='ZGMINI_INDEPENDENT_CAS_STANDING_POLICY_V1'||candidate.policyVersion!==1||
   candidate.policyDigest!==standingPolicyDigest()||candidate.classification!=='WITHIN_STANDING_POLICY_SCOPE'||
   candidate.classificationReason!=='FIXED_RUNTIME_BUNDLE_PATHS_ONLY'||candidate.approvalState!=='NOT_APPROVED'||
   candidate.executionAuthorized!==false||candidate.installationAuthorized!==false||candidate.candidateOnly!==true||
   !Array.isArray(candidate.changedPaths)||!Array.isArray(candidate.runtimePaths)||!Array.isArray(candidate.requiredCi)||
   candidate.requiredCi.length!==requiredCandidateWorkflows.length||
   !candidate.requiredCi.every((ci,i)=>ci?.name===requiredCandidateWorkflows[i]&&Number.isSafeInteger(ci.runId)&&ci.runId>0&&Number.isSafeInteger(ci.runAttempt)&&ci.runAttempt>0))return null;
  const classified=classifyStandingPolicyChange(candidate.changedPaths);
  if(classified.classification!=='WITHIN_STANDING_POLICY_SCOPE'||
   JSON.stringify(classified.runtimePaths)!==JSON.stringify(candidate.runtimePaths)||
   candidate.protectedPaths?.length!==0||candidate.outOfScopePaths?.length!==0)return null;
  const expected=createHash('sha256').update(String(candidateRepositoryId)+':'+candidate.mainCommitSha+':'+candidate.policyDigest).digest('hex');
  if(candidate.candidateId!==expected)return null;
  if(!approvalComment||approvalComment.issue_url!=='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751'||
   approvalComment.user?.login!=='ansqhd5774-Choi'||approvalComment.user?.id!==327938088||
   approvalComment.body!==standingPolicyApprovalPrefix+candidate.policyDigest||!Number.isSafeInteger(approvalComment.id)||
   !Number.isFinite(Date.parse(approvalComment.created_at))||Date.parse(approvalComment.created_at)>now)return null;
  const requestId=candidatePreflightRequestId(candidate.candidateId);if(!requestId)return null;
  return Object.freeze({candidateId:candidate.candidateId,requestId,issueNumber:4751,
   runnerName:env.RUNNER_NAME,sourceSha:candidate.mainCommitSha,approvalCommentId:approvalComment.id});
 }catch{return null;}
}


export function validateInstallApproval(a){
 need(a?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_V1'&&a.approved===true&&a.scope==='OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION','INSTALL_APPROVAL_REQUIRED');
 need(a.mode===undefined||['UPGRADE_10_TO_11','UPGRADE_11_TO_16_WRITER_A','UPGRADE_16_TO_16_WRITER_A'].includes(a.mode),'INSTALL_MODE_INVALID');
 const prior=a.mode==='UPGRADE_11_TO_16_WRITER_A'?priorWriterCasFiles:
  a.mode==='UPGRADE_16_TO_16_WRITER_A'?currentWriterCasFiles:legacyIndependentCasFiles;
 need(/^[a-f0-9]{40}$/.test(a.sourceSha??'')&&/^[a-f0-9]{64}$/.test(a.preimageManifestSha256??'')&&/^[a-f0-9]{64}$/.test(a.preimageSourceSha256??'')&&/^[a-f0-9]{64}$/.test(a.receiptPathAclSha256??''),'INSTALL_APPROVAL_INVALID');
 need(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(a.requestId??''),'INSTALL_REQUEST_INVALID');
 if(a.mode!==undefined){
  need(/^[a-f0-9]{64}$/.test(a.preimageBundleManifestSha256??'')&&
   a.preimageBundleFiles&&typeof a.preimageBundleFiles==='object'&&!Array.isArray(a.preimageBundleFiles)&&
   Object.keys(a.preimageBundleFiles).length===prior.length&&
   prior.every(p=>/^[a-f0-9]{64}$/.test(a.preimageBundleFiles[p]??'')),
   'INSTALL_UPGRADE_PREIMAGE_INVALID');
 }else need(a.preimageBundleManifestSha256===undefined&&a.preimageBundleFiles===undefined,'INSTALL_INITIAL_PREIMAGE_UNEXPECTED');
 const expected=installSourceFiles;
 need(a.files&&Object.keys(a.files).length===expected.length&&expected.every(p=>/^[a-f0-9]{64}$/.test(a.files[p]??'')),'INSTALL_FILE_SET_INVALID');
 return a;
}
// Validate both existing installation approval and remote request binding; no execution side effects.
export function validateRemoteRefreshApproval(context){
 const approval=validateInstallApproval(context?.approval);
 const binding=validateRemoteRefreshBinding({...context,approval});
 need(binding!==null,'INSTALL_REMOTE_REFRESH_BINDING_DENIED');
 return binding;
}
export function activationReady(status,pid,underLease,isAlive=alive,now=Date.now()){
 return status?.pid===pid&&status.state===(underLease?'PAUSED':'HEALTHY')&&
  status.standbyReadyCount===2&&status.standbyRole==='READY'&&status.secondStandbyRole==='READY'&&
  status.standbyPid!==status.secondStandbyPid&&status.standbyPid!==pid&&status.secondStandbyPid!==pid&&
  isAlive(pid)===true&&isAlive(status.standbyPid)===true&&isAlive(status.secondStandbyPid)===true&&
  Number.isFinite(Date.parse(status.at))&&now>=Date.parse(status.at)&&now-Date.parse(status.at)<30000;
}
export async function main(args=process.argv.slice(2),candidateEvidence={}){
 const operatorSession=process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME;
 let preflightContext=null,candidatePreflightContext=null;
 if(process.platform==='win32'&&args.length===1&&['--prepare-writer-refresh','--observe'].includes(args[0])&&process.env.GITHUB_ACTIONS==='true'){
  try{preflightContext=validateRefreshPreflightEvent({event:load(process.env.GITHUB_EVENT_PATH),env:process.env});}catch{}
  if(args[0]==='--prepare-writer-refresh'){
   try{candidatePreflightContext=validateCandidateRefreshPreflightEvent({event:load(process.env.GITHUB_EVENT_PATH),env:process.env,candidate:candidateEvidence.candidate,approvalComment:candidateEvidence.approvalComment});}catch{}
  }
 }
 need(process.platform==='win32'&&(operatorSession||preflightContext!==null||candidatePreflightContext!==null),'INSTALL_OPERATOR_ONLY');
 need(git(['remote','get-url','origin']).toString().trim().replace(/\.git$/,'')==='https://github.com/ansqhd5774-Choi/zgmini-pc-control','INSTALL_REPO_MISMATCH');
 if(args.length===1&&args[0]==='--observe'){
  need(operatorSession||preflightContext?.operation==='independent-cas-read-only-observation','INSTALL_OPERATOR_ONLY');
  const observation=await observeReadOnly();
  return preflightContext?{...observation,expectedRunnerName:preflightContext.runnerName,
   preflightRequestId:preflightContext.requestId,preflightIssueNumber:preflightContext.issueNumber}:observation;
 }
 if(args.length===1&&args[0]==='--prepare-writer-refresh')
  need(operatorSession||preflightContext?.operation==='writer-bundle-refresh-preimage-readonly'||candidatePreflightContext!==null,'INSTALL_OPERATOR_ONLY');
 if(args.length===1&&args[0]==='--prepare'){
  const state=ready();
  for(const p of [control+'/tools',receipts]){if(!fs.existsSync(p))fs.mkdirSync(p);direct(p,true);}
  const acl=readTrustedReceiptAclDigest();need(acl.status==='OBSERVED','INSTALL_ACL_UNAVAILABLE');
  return {status:'PREPARED',receiptPathAclSha256:acl.sha256,preimageManifestSha256:state.manifestSha256,preimageSourceSha256:state.sourceSha256,receiptDirectoryPrepared:true,aclWrites:0};
 }
 if(args.length===1&&['--prepare-upgrade','--prepare-writer-upgrade','--prepare-writer-refresh'].includes(args[0])){
  const writer=args[0]==='--prepare-writer-upgrade';
  const refresh=args[0]==='--prepare-writer-refresh';
  const files=refresh?currentWriterCasFiles:writer?priorWriterCasFiles:legacyIndependentCasFiles;
  const state=refresh?readRefreshPreimage():ready(),preimage=readInstalledBundlePreimage(state.m,files);
  const acl=readTrustedReceiptAclDigest();need(acl.status==='OBSERVED'&&acl.sha256===state.m.independentCasPolicy.receiptPathAclSha256,'INSTALL_ACL_PIN_MISMATCH');
  if(refresh){
   const finalState=readRefreshPreimage();
   need(finalState.manifestSha256===state.manifestSha256&&finalState.sourceSha256===state.sourceSha256,'INSTALL_PREIMAGE_DRIFT');
  }
  return {status:'UPGRADE_PREPARED',mode:refresh?'UPGRADE_16_TO_16_WRITER_A':writer?'UPGRADE_11_TO_16_WRITER_A':'UPGRADE_10_TO_11',
   receiptPathAclSha256:acl.sha256,
   preimageManifestSha256:state.manifestSha256,preimageSourceSha256:state.sourceSha256,
   preimageBundleManifestSha256:preimage.manifestSha256,preimageBundleFiles:preimage.files,
   installedModuleCount:files.length,
   expectedRunnerName:preflightContext?.runnerName??candidatePreflightContext?.runnerName??null,
   preflightRequestId:preflightContext?.requestId??candidatePreflightContext?.requestId??null,
   preflightIssueNumber:preflightContext?.issueNumber??candidatePreflightContext?.issueNumber??null,
   sourceSha:git(['rev-parse','HEAD']).toString().trim(),
   expectedNewModules:refresh?[]:writer?independentCasFiles.slice(11):['tools/independent-controller-b-observation.mjs'],
   newModulePresent:false,aclWrites:0};
 }
 need(args.length===2&&args[0]==='--apply'&&/^[a-f0-9-]{36}$/.test(args[1]),'INSTALL_ARGS_DENIED');
 const a=validateInstallApproval(load(path.join(repo,'approvals/independent-cas-activations',args[1]+'.json')));
 need(a.requestId===args[1],'INSTALL_REQUEST_MISMATCH');
 git(['merge-base','--is-ancestor',a.sourceSha,'HEAD']);
 for(const [rel,digest] of Object.entries(a.files))need(hash(source(a.sourceSha,rel))===digest&&git(['hash-object','--path='+rel,rel]).toString().trim()===git(['rev-parse',a.sourceSha+':'+rel]).toString().trim(),'INSTALL_SOURCE_HASH_MISMATCH');
 const before=ready();direct(receipts,true);direct(control+'/tools',true);
 const upgrading=a.mode!==undefined,writer=a.mode==='UPGRADE_11_TO_16_WRITER_A',
  writerRefresh=a.mode==='UPGRADE_16_TO_16_WRITER_A';
 need(!upgrading||writer||writerRefresh||independentCasFiles.length===11,'INSTALL_RETIRED_UPGRADE_SOURCE');
 const prior=writerRefresh?currentWriterCasFiles:writer?priorWriterCasFiles:legacyIndependentCasFiles;
 const upgradePreimage=upgrading?readInstalledBundlePreimage(before.m,prior):null;
 if(upgrading)need(upgradePreimage.manifestSha256===a.preimageBundleManifestSha256&&
  samePinnedFiles(upgradePreimage.files,a.preimageBundleFiles,prior),'INSTALL_UPGRADE_PREIMAGE_CAS_MISMATCH');
 need(hash(fs.readFileSync(install))===a.preimageManifestSha256&&before.m.sha256===a.preimageSourceSha256,'INSTALL_CAS_MISMATCH');
 need(readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256,'INSTALL_ACL_PIN_MISMATCH');
 const bundleManifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasFiles.map(p=>({path:p,sha256:a.files[p]}))};
 const policy={schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,ownerId:327938088,bundleManifest,bundleManifestSha256:hash(JSON.stringify(bundleManifest)),receiptPathAclSha256:a.receiptPathAclSha256};
 const next={...before.m,sha256:a.files['tools/runner-watchdog.mjs'],approvedTargetSourceSha:a.sourceSha,upgradedAt:new Date().toISOString(),independentCasPolicy:policy};
 const destinations=independentCasFiles.map(rel=>({rel,file:path.join(control,rel),bytes:source(a.sourceSha,rel)}));
 destinations.push({rel:'watchdog/runner-watchdog.mjs',file:script,bytes:source(a.sourceSha,'tools/runner-watchdog.mjs')},{rel:'watchdog/INSTALL.json',file:install,bytes:Buffer.from(JSON.stringify(next,null,2)+'\n')});
 // Existing ten-module files may be replaced only after exact preimage CAS.
 if(!upgrading)for(const d of destinations.slice(0,-2))need(!fs.existsSync(d.file),'INSTALL_BUNDLE_ALREADY_EXISTS');
 else for(const d of destinations.slice(0,-2)){
  if(prior.includes(d.rel))need(fs.existsSync(d.file)&&hash(fs.readFileSync(d.file))===upgradePreimage.files[d.rel],'INSTALL_UPGRADE_FILE_DRIFT');
  else need(!fs.existsSync(d.file),'INSTALL_UPGRADE_NEW_MODULE_ALREADY_EXISTS');
 }
 const journal=home+'/independent-cas-install-'+a.requestId+'.json',backup=home+'/backups/independent-cas-'+a.requestId;
 need(!fs.existsSync(journal)&&!fs.existsSync(backup),'INSTALL_REQUEST_CONSUMED');
 const lock=acquireMaintenanceLock(maint,'controller-install');
 let stage='CLAIMED',rotated=false,lockReleased=false;
 const written=[];
 const record=(status,code)=>{const result={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:a.requestId,status,code,stage,sourceSha:a.sourceSha,at:new Date().toISOString()};fs.writeFileSync(journal,JSON.stringify(result,null,2)+'\n');return result;};
 try{
  fs.writeFileSync(journal,JSON.stringify({requestId:a.requestId,status:'RUNNING',stage})+'\n',{flag:'wx'});
  fs.mkdirSync(backup);
  for(const p of [script,install]){
   const b=fs.readFileSync(p),target=path.join(backup,path.basename(p));
   const expected=p===script?a.preimageSourceSha256:a.preimageManifestSha256;
   need(hash(b)===expected,'INSTALL_BACKUP_PREIMAGE_MISMATCH');
   fs.writeFileSync(target,b,{flag:'wx'});
   const saved=fs.readFileSync(target);
   need(saved.equals(b)&&hash(saved)===expected,'INSTALL_BACKUP_MISMATCH');
  }
  if(upgrading)for(const rel of prior){
   const b=fs.readFileSync(path.join(control,rel)),target=path.join(backup,'bundle',rel);
   need(hash(b)===a.preimageBundleFiles[rel],'INSTALL_BUNDLE_BACKUP_PREIMAGE_MISMATCH');
   fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,b,{flag:'wx'});
   const saved=fs.readFileSync(target);
   need(saved.equals(b)&&hash(saved)===a.preimageBundleFiles[rel],'INSTALL_BUNDLE_BACKUP_MISMATCH');
  }
  fs.writeFileSync(backup+'/SNAPSHOT.json',JSON.stringify({approval:a,protectedState:before.protectedState,oldOwner:before.owner},null,2)+'\n',{flag:'wx'});
  stage='BACKUP_VERIFIED';
  need(hash(fs.readFileSync(install))===a.preimageManifestSha256&&hash(fs.readFileSync(script))===a.preimageSourceSha256&&readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256,'INSTALL_PREWRITE_CAS_MISMATCH');
  if(upgrading){const latest=readInstalledBundlePreimage(load(install),prior);need(latest.manifestSha256===a.preimageBundleManifestSha256&&samePinnedFiles(latest.files,a.preimageBundleFiles,prior),'INSTALL_PREWRITE_BUNDLE_CAS_MISMATCH');}
  for(const d of destinations){
   // The only added directory is the fixed, hash-pinned read-only snapshot.
   if(d.rel.startsWith('tools/independent-writer/')){
    const dir=path.join(control,'tools/independent-writer');
    if(!fs.existsSync(dir))fs.mkdirSync(dir);direct(dir,true);
   }
   const tmp=d.file+'.'+a.requestId+'.tmp';
   let previousBytes=null,createdTemp=false,st=null;
   try{st=fs.lstatSync(d.file);}catch(e){if(e?.code!=='ENOENT')throw e;}
   if(st){
    need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1,'INSTALL_DESTINATION_UNTRUSTED');
    previousBytes=fs.readFileSync(d.file);
    if(d.file===script)need(hash(previousBytes)===a.preimageSourceSha256,'INSTALL_DESTINATION_CAS_MISMATCH');
    else if(d.file===install)need(hash(previousBytes)===a.preimageManifestSha256,'INSTALL_DESTINATION_CAS_MISMATCH');
    else if(upgrading&&prior.includes(d.rel))
     need(hash(previousBytes)===a.preimageBundleFiles[d.rel],'INSTALL_DESTINATION_CAS_MISMATCH');
    else fail(upgrading?'INSTALL_UPGRADE_NEW_MODULE_ALREADY_EXISTS':'INSTALL_BUNDLE_ALREADY_EXISTS');
   }else need(!upgrading||!prior.includes(d.rel),'INSTALL_UPGRADE_PREIMAGE_MISSING');
   try{
    if(previousBytes!==null){
     fs.copyFileSync(d.file,tmp,fs.constants.COPYFILE_EXCL);createdTemp=true;
     need(fs.readFileSync(tmp).equals(previousBytes),'INSTALL_TEMP_PREIMAGE_COPY_MISMATCH');
    }else{fs.writeFileSync(tmp,'',{flag:'wx'});createdTemp=true;}
    fs.writeFileSync(tmp,d.bytes);
    need(hash(fs.readFileSync(tmp))===hash(d.bytes),'INSTALL_STAGED_BYTES_MISMATCH');
    fs.renameSync(tmp,d.file);createdTemp=false;
    written.push({...d,previousBytes});
   }catch(e){
    if(createdTemp){try{const ts=fs.lstatSync(tmp);if(ts.isFile()&&!ts.isSymbolicLink()&&ts.nlink===1)fs.unlinkSync(tmp);}catch(cleanup){if(cleanup?.code!=='ENOENT')throw cleanup;}}
    throw e;
   }
  }
  stage='STAGED';
  need(JSON.stringify(protection())===JSON.stringify(before.protectedState),'INSTALL_PROTECTION_DRIFT');
  witness('PROBE',before.owner.pid);
  // Exactly one bounded, already existing Guardian-owned process rotation.
  rotated=true;stage='ROTATION_REQUESTED';record('RUNNING','INSTALL_GUARDIAN_ROTATION_REQUESTED');
  witness('ACTIVATE',before.owner.pid);
  for(let i=0;i<55;i++){
   await wait(1000);
   let owner;try{owner=load(home+'/receiver/owner.json');}catch{continue;}
   if(owner.pid===before.owner.pid||owner.nonce===before.owner.nonce||alive(owner.pid)!==true)continue;
   witness('ATTEST',owner.pid);stage='NEW_ORIGIN_VERIFIED';
   for(let j=0;j<35;j++){
    const status=load(home+'/STATUS.json');
    if(activationReady(status,owner.pid,true)){
     need(readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256&&JSON.stringify(protection())===JSON.stringify(before.protectedState),'INSTALL_POSTCHECK_DRIFT');
     for(const d of destinations){direct(d.file);need(fs.readFileSync(d.file).equals(d.bytes),'INSTALL_POSTCHECK_BYTES_MISMATCH');}
     stage='READY2_AND_POSTCHECK_VERIFIED';
     lock.release();lockReleased=true;
     for(let k=0;k<35;k++){
      const live=load(home+'/STATUS.json'),current=load(home+'/receiver/owner.json');
      need(current.pid===owner.pid&&current.nonce===owner.nonce,'INSTALL_POSTRELEASE_OWNER_CHANGED');
      if(activationReady(live,owner.pid,false)){
       witness('ATTEST',owner.pid);
       need(readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256&&JSON.stringify(protection())===JSON.stringify(before.protectedState),'INSTALL_POSTRELEASE_DRIFT');
       for(const d of destinations){direct(d.file);need(fs.readFileSync(d.file).equals(d.bytes),'INSTALL_POSTRELEASE_BYTES_MISMATCH');}
       stage='HEALTHY_AFTER_RELEASE';return record('PASS','INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED');
      }
      await wait(1000);
     }
     fail('INSTALL_POSTRELEASE_HEALTH_UNVERIFIED');
    }
    await wait(1000);
   }
   fail('INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED');
  }
  fail('INSTALL_NEW_ORIGIN_UNVERIFIED');
 }catch(e){
  if(!rotated){
   for(const d of written.reverse()){
    need(fs.readFileSync(d.file).equals(d.bytes),'INSTALL_ROLLBACK_CAS_MISMATCH');
    if(d.previousBytes){
     const rollbackTmp=d.file+'.'+a.requestId+'.rollback.tmp';
     fs.writeFileSync(rollbackTmp,d.previousBytes,{flag:'wx'});
     need(fs.readFileSync(rollbackTmp).equals(d.previousBytes),'INSTALL_ROLLBACK_STAGE_MISMATCH');
     fs.renameSync(rollbackTmp,d.file);
     need(fs.readFileSync(d.file).equals(d.previousBytes),'INSTALL_ROLLBACK_VERIFY_MISMATCH');
    }else fs.unlinkSync(d.file);
   }
   lock.release();return record('ROLLED_BACK',e.code??'INSTALL_PREACTIVATION_FAILED');
  }
  if(!lockReleased)lock.holdForRecovery();
  return record('STATE_UNKNOWN',e.code??'INSTALL_ACTIVATION_UNVERIFIED');
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const r=await main();console.log(JSON.stringify(r));if(!['PASS','PREPARED','UPGRADE_PREPARED','COMPLETE','INCOMPLETE'].includes(r.status))process.exitCode=1;}
 catch(e){console.log(JSON.stringify({status:'BLOCKED',code:e.code??'INSTALL_ENVIRONMENT_ERROR',...(Array.isArray(e.details?.activeMarkers)?{activeMarkers:e.details.activeMarkers}:{}),...(e.details?.controllerInstallLease?{controllerInstallLease:e.details.controllerInstallLease}:{})}));process.exitCode=1;}
}
