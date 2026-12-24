// Owner-invoked Windows operator transaction. No Actions, generic commands,
// task/ACL changes, Controller replacement, or request replay.
import fs from 'node:fs';
import {sharedOpsAuthFiles,sharedOpsAuthFilesV2,sharedOpsPublisherAuthFiles,planSharedOpsAuthInstall as planV1,verifySharedOpsAuthRecovery as recoverV1,planSharedOpsAuthExpansion,verifySharedOpsAuthExpansionRecovery} from './shared-ops-install-approval.mjs';
const expansionRequested=a=>sharedOpsPublisherAuthFiles.some(p=>Object.hasOwn(a?.files??{},p));
const planSharedOpsAuthInstall=args=>expansionRequested(args.approval)?planSharedOpsAuthExpansion(args):planV1(args);
const verifySharedOpsAuthRecovery=args=>args.plan?.manifest?.schema==='ZGMINI_SHARED_OPS_AUTH_V2'?verifySharedOpsAuthExpansionRecovery(args):recoverV1(args);

import path from 'node:path';
import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validateRemoteRefreshBinding} from './independent-cas-remote-refresh-contract.mjs';
import {independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {independentControllerPolicy,independentControllerEnabled,independentRuntimeManifestPinSchema,validIndependentRuntimeManifestPins,readTrustedReceiptAclDigest} from './independent-cas-watchdog-runtime.mjs';
import {maintenanceLockStatus} from './maintenance-lock.mjs';
import {protection} from './install-runner-watchdog.mjs';
import {requireCurrentProtection} from '../watchdog-b/upgrade.mjs';
import {observeInstalledControllerRecovery4938} from './maintenance-recovery.mjs';
import {inspectInstalledBytes} from './independent-cas-installed-bytes.mjs';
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
export function readCurrentRefreshTaskPreimages(runGit=git){
 const approval=JSON.parse(runGit(['show','HEAD:approvals/independent-cas-task-preimages/8503-20261224.json']).toString('utf8'));
 const pins=approval.approvedTaskPreimages;
 const tasks=['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'];
 need(approval.mode==='REFRESH_19_TO_19_CAS'&&pins&&Object.keys(pins).length===2&&tasks.every(task=>{const t=pins[task];return t&&Object.keys(t).length===2&&['historicalSha256','currentSha256'].every(k=>typeof t[k]==='string'&&/^[a-f0-9]{64}$/.test(t[k]));}),'INSTALL_TASK_PREIMAGE_INVALID');
 return pins;
}


 // Batch tree lookup; retain per-file canonical working-tree hash and raw source SHA256.
export function verifyApprovedSourceFiles(approval,runGit){
 const entries=Object.entries(approval.files);
 const tree=runGit(['ls-tree','-r','-z',approval.sourceSha,'--',...entries.map(([rel])=>rel)]).toString('utf8');
 const blobs=new Map();
 for(const row of tree.split('\0').filter(Boolean)){
  const match=/^100(?:644|755) blob ([a-f0-9]{40})\t([^\r\n]+)$/.exec(row);
  need(match&&!blobs.has(match[2]),'INSTALL_SOURCE_HASH_MISMATCH');
  blobs.set(match[2],match[1]);
 }
 need(blobs.size===entries.length,'INSTALL_SOURCE_HASH_MISMATCH');
 for(const [rel,digest] of entries){
  need(blobs.has(rel)&&hash(runGit(['show',approval.sourceSha+':'+rel]))===digest&&
   runGit(['hash-object','--path='+rel,rel]).toString().trim()===blobs.get(rel),'INSTALL_SOURCE_HASH_MISMATCH');
 }
}

const alive=pid=>{try{process.kill(pid,0);return true;}catch(e){return e.code==='ESRCH'?false:null;}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export function direct(p,directory=false){
 const s=fs.lstatSync(p);need(!s.isSymbolicLink()&&(directory?s.isDirectory():s.isFile()&&s.nlink===1),'INSTALL_PATH_ALIAS');
 for(let q=path.dirname(p);;q=path.dirname(q)){const s=fs.lstatSync(q);need(s.isDirectory()&&!s.isSymbolicLink(),'INSTALL_PARENT_ALIAS');if(path.dirname(q)===q)break;}
}
export function readProtectedAuthDigest(root,rel){
  const file=path.join(root,rel);direct(path.dirname(file),true);
  try{fs.lstatSync(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  direct(file);const first=fs.lstatSync(file),bytes=fs.readFileSync(file),last=fs.lstatSync(file);
  need(first.size===last.size&&first.mtimeMs===last.mtimeMs&&first.ctimeMs===last.ctimeMs&&first.ino===last.ino&&first.dev===last.dev&&bytes.length===last.size,'INSTALL_SHARED_AUTH_READ_DRIFT');
  return hash(bytes);
}
export function collectSharedOpsAuthPreimage(root,installed,readDigest=rel=>readProtectedAuthDigest(root,rel),{expand=false}={}){
 const authFiles=expand?sharedOpsAuthFilesV2:sharedOpsAuthFiles;
 const prior=installed?.sharedOpsAuthManifest;
 const priorPaths=prior?.schema==='ZGMINI_SHARED_OPS_AUTH_V2'&&expand?sharedOpsAuthFilesV2:prior?.schema==='ZGMINI_SHARED_OPS_AUTH_V1'?sharedOpsAuthFiles:null;
 const pins=Object.fromEntries(authFiles.map(rel=>[rel,readDigest(rel)]));
 if(prior!==undefined||installed?.sharedOpsAuthManifestSha256!==undefined){
  need(priorPaths&&Object.keys(prior).length===2&&Array.isArray(prior.files)&&prior.files.length===priorPaths.length&&hash(JSON.stringify(prior))===installed.sharedOpsAuthManifestSha256,'INSTALL_SHARED_AUTH_PREIMAGE_INVALID');
  need(prior.files.every((e,i)=>e&&Object.keys(e).length===2&&e.path===priorPaths[i]&&e.sha256===pins[e.path]&&/^[a-f0-9]{64}$/.test(e.sha256)),'INSTALL_SHARED_AUTH_PREIMAGE_INVALID');
 }
 need(authFiles.every(rel=>(pins[rel]===null||/^[a-f0-9]{64}$/.test(pins[rel]??''))&&(!rel.startsWith('controller/')||pins[rel]!==null)),'INSTALL_SHARED_AUTH_PREIMAGE_INVALID');
 need(authFiles.every(rel=>readDigest(rel)===pins[rel]),'INSTALL_SHARED_AUTH_READ_DRIFT');
 return pins;
}
export function preflightStage(code,run){
 try{return run();}catch(error){
  if(typeof error?.code==='string'&&/^(INSTALL|WATCHDOG|OBSERVATION)_[A-Z0-9_]+$/.test(error.code))throw error;
  fail(code);
 }
}
function witness(mode,pid){
 const out=execFileSync('C:/Windows/System32/cscript.exe',['//Nologo',path.join(repo,'watchdog-b/guardian-rotate.vbs'),mode,String(pid)],{encoding:'utf8',windowsHide:true,timeout:60000});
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
 activeMarkers=[],controllerInstallLease={},files={},checks={},controllerRecovery=null,targetInstallEvidence=null,watchdogRuntime=null,taskProtection=null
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
 const complete=Object.keys(safeChecks).length>0&&Object.values(safeChecks).every(Boolean);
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
  ...(controllerRecovery?{controllerRecovery}: {}),
  ...(watchdogRuntime?{watchdogRuntime}:{}),
  ...(taskProtection?{taskProtection}:{}),
  ...(targetInstallEvidence?{targetInstallEvidence}: {})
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
export function runtimeReady(owner,status,probe=alive,now=Date.now()){
 const age=now-Date.parse(status?.at);
 return Number.isSafeInteger(owner?.pid)&&owner.pid>0&&status?.state==='HEALTHY'&&
  status.pid===owner.pid&&probe(owner.pid)===true&&age>=0&&age<60000&&status.standbyReadyCount===2;
}
async function waitForRuntimeReady({readOwner=()=>load(home+'/receiver/owner.json'),readStatus=()=>load(home+'/STATUS.json'),probe=alive,clock=Date.now,pause=wait}={}){
 const owner=readOwner(),deadline=clock()+60000;
 for(let attempt=0;attempt<=12;attempt++){
  need(findActiveIndependentCasTransitionMarkers().length===0,'INSTALL_TRANSITION_OR_RECOVERY_ACTIVE');
  const current=readOwner();
  need(current.pid===owner.pid&&typeof owner.nonce==='string'&&owner.nonce.length>0&&current.nonce===owner.nonce&&probe(owner.pid)===true,'INSTALL_RUNTIME_UNVERIFIED');
  if(runtimeReady(current,readStatus(),probe,clock()))return;
  if(attempt===12||clock()>=deadline)break;
  await pause(Math.min(5000,Math.max(0,deadline-clock())));
 }
 fail('INSTALL_RUNTIME_UNVERIFIED');
}
function ready(approvedTaskPreimages){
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
 need(runtimeReady(owner,status),'INSTALL_RUNTIME_UNVERIFIED');
 preflightStage('INSTALL_GUARDIAN_PROBE_FAILED',()=>witness('PROBE',owner.pid));
 const protectedState=preflightStage('INSTALL_PROTECTION_QUERY_FAILED',()=>protection());requireCurrentProtection({historical:load(home+'/PROTECTION_BEFORE.json'),current:protectedState,approvedTaskPreimages});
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

export function summarizeExternalRuntimeManifestPins({controllerBytes,maintenanceBytes}={}){
 need(Buffer.isBuffer(controllerBytes)&&Buffer.isBuffer(maintenanceBytes),'INSTALL_EXTERNAL_RUNTIME_BYTES_INVALID');
 let controller,maintenanceManifest;
 try{controller=JSON.parse(controllerBytes.toString('utf8'));maintenanceManifest=JSON.parse(maintenanceBytes.toString('utf8'));}
 catch{fail('INSTALL_EXTERNAL_RUNTIME_MANIFEST_INVALID');}
 need(controller?.schema==='ZGMINI_PC_HOST_V1'&&/^[a-f0-9]{40}$/.test(controller.controllerSourceSha??''),'INSTALL_CONTROLLER_MANIFEST_IDENTITY_INVALID');
 need(maintenanceManifest?.schema==='ZGMINI_PC_MAINTENANCE_INSTALL_V1'&&/^[a-f0-9]{40}$/.test(maintenanceManifest.sourceSha??''),'INSTALL_MAINTENANCE_MANIFEST_IDENTITY_INVALID');
 return {schema:independentRuntimeManifestPinSchema,
  controller:{schema:controller.schema,sourceSha:controller.controllerSourceSha,sha256:hash(controllerBytes)},
  maintenance:{schema:maintenanceManifest.schema,sourceSha:maintenanceManifest.sourceSha,sha256:hash(maintenanceBytes)}};
}
function readExternalRuntimeManifestPins(){
 const controller=inspectReadOnlyFile(control+'/host.json');
 const maintenanceManifest=inspectReadOnlyFile(maint+'/MAINTENANCE_INSTALL.json');
 need(controller.status==='READ'&&maintenanceManifest.status==='READ','INSTALL_EXTERNAL_RUNTIME_MANIFEST_UNAVAILABLE');
 return summarizeExternalRuntimeManifestPins({controllerBytes:controller.bytes,maintenanceBytes:maintenanceManifest.bytes});
}
// Current refresh preflight executes from the event-pinned checkout, not the
// installed Watchdog. This is evidence only and never a claim inventory or
// an installation grant. A failed observation does not invalidate unrelated
// Watchdog bundle preimage evidence.
export function assertCurrentRefreshExternalPins(approval,readPins=readExternalRuntimeManifestPins){
 // Restrict the in-lease comparison to the current ABC refresh.
 if(approval?.mode!=='REFRESH_19_TO_19_CAS'||!Object.hasOwn(approval,'independentControllerPolicy'))return;
 need(JSON.stringify(readPins())===JSON.stringify(approval.externalRuntimeManifestPins),
  'INSTALL_EXTERNAL_RUNTIME_PREWRITE_MISMATCH');
}
function observeMaintenanceTransitionMarkers(){
 return independentCasTransitionMarkers.filter(({file})=>{
  try{fs.lstatSync(file);return true;}catch(error){if(error?.code==='ENOENT')return false;throw error;}
 }).map(({id})=>id);
}
export function collectMaintenancePreimage({pins,
 inspect=()=>inspectInstalledBytes({root:maint,startup:path.join(process.env.APPDATA??'',
  'Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs'),includeRuntimeHashes:true}),
 readPins=readExternalRuntimeManifestPins,readMarkers=observeMaintenanceTransitionMarkers}={}){
 const unavailable=()=>({status:'UNVERIFIED'});
 try{
  const before=readMarkers(),first=inspect(),second=inspect(),after=readMarkers(),latest=readPins();
  if(first.maintenanceFilesVerified!==true||first.startupHashVerified!==true||
     !first.runtimeSha256||JSON.stringify(first)!==JSON.stringify(second)||
     JSON.stringify(before)!==JSON.stringify(after)||
     first.sourceSha!==pins?.maintenance?.sourceSha||first.manifestSha256!==pins?.maintenance?.sha256||
     JSON.stringify(pins)!==JSON.stringify(latest))return unavailable();
  return {status:'VERIFIED',sourceSha:first.sourceSha,manifestSha256:first.manifestSha256,
   startupSha256:first.startupSha256,runtimeSha256:first.runtimeSha256,activeMarkers:before};
 }catch{return unavailable();}
}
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
export function installedObservationFiles(manifest){
 const paths=manifest?.independentCasPolicy?.bundleManifest?.files?.map(x=>x?.path);
 for(const known of [currentWriterCasFiles,independentCasFiles])
  if(Array.isArray(paths)&&JSON.stringify(paths)===JSON.stringify(known))return known;
 return currentWriterCasFiles;
}
// Only the existing ATTEST mode is invoked; no rotation or install authority.
export function observeWatchdogRuntimeCompatibility({snapshot,probe}={}){
 const unknown=()=>({status:'UNKNOWN',nodeVersion:null,registerHooksAvailable:null,ownerVerified:false,installedBytesVerified:false,installedWatchdogSha256:null,evidenceScope:'FIXED_EXECUTABLE_PROBE_NOT_IN_PROCESS'});
 try{
  const before=snapshot();
  if(!before||before.ownerVerified!==true||before.installedBytesVerified!==true||!(/^[a-f0-9]{64}$/.test(before.watchdogSha256??'')))return unknown();
  const value=probe();
  const after=snapshot();
  if(JSON.stringify(before)!==JSON.stringify(after)||!/^v[0-9]+\.[0-9]+\.[0-9]+$/.test(value?.nodeVersion??'')||typeof value.registerHooksAvailable!=='boolean')return unknown();
  return {status:value.registerHooksAvailable?'COMPATIBLE':'INCOMPATIBLE',nodeVersion:value.nodeVersion,registerHooksAvailable:value.registerHooksAvailable,ownerVerified:true,installedBytesVerified:true,installedWatchdogSha256:before.watchdogSha256,evidenceScope:'FIXED_EXECUTABLE_PROBE_NOT_IN_PROCESS'};
 }catch{return unknown();}
}
function observeFixedWatchdogRuntime(){
 const binary='E:/ZGmini/runtime/node.exe';
 const snapshot=()=>{
  const owner=inspectReadOnlyFile(home+'/receiver/owner.json'),manifest=inspectReadOnlyFile(install),watchdog=inspectReadOnlyFile(script);
  need([owner,manifest,watchdog].every(x=>x.status==='READ'),'OBSERVATION_RUNTIME_UNAVAILABLE');
  const o=JSON.parse(owner.bytes),m=JSON.parse(manifest.bytes);
  need(Number.isSafeInteger(o.pid)&&o.pid>0&&typeof o.nonce==='string'&&o.nonce.length>0&&alive(o.pid)===true&&m.sha256===watchdog.sha256,'OBSERVATION_RUNTIME_UNVERIFIED');
  witness('ATTEST',o.pid);
  const query="$ErrorActionPreference='Stop';$p=Get-CimInstance Win32_Process -Filter 'ProcessId = "+o.pid+"';if(@($p).Count -ne 1){throw 'identity'};[Console]::WriteLine($p.CreationDate.ToUniversalTime().ToString('o'))";
  const born=execFileSync('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',query],{encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:4096}).trim();
  need(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{7}Z$/.test(born),'OBSERVATION_RUNTIME_IDENTITY_INVALID');
  direct(binary);const st=fs.lstatSync(binary);
  need(st.size>0&&st.size<=256*1024*1024&&st.mtimeMs<=Date.parse(born)&&st.ctimeMs<=Date.parse(born),'OBSERVATION_RUNTIME_BINARY_CHANGED');
  const digest=readProtectedAuthDigest(path.dirname(binary),path.basename(binary));
  return {ownerVerified:true,installedBytesVerified:true,watchdogSha256:watchdog.sha256,ownerDigest:owner.sha256,manifestDigest:manifest.sha256,born,binaryDigest:digest,binaryIdentity:[st.dev,st.ino,st.size,st.mtimeMs,st.ctimeMs]};
 };
 return observeWatchdogRuntimeCompatibility({snapshot,probe:()=>JSON.parse(execFileSync(binary,['-e',"console.log(JSON.stringify({nodeVersion:process.version,registerHooksAvailable:typeof require('node:module').registerHooks==='function'}))"],{encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:4096,env:{SystemRoot:process.env.SystemRoot??'C:/Windows'}}))});
}
export function observeTaskProtection(historical,current,approved){
 const tasks=['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'];
 const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
 const result={};
 for(const task of tasks){
  const h=historical?.[task],c=current?.[task],a=approved?.[task];
  need(hex(h)&&hex(c),'INSTALL_TASK_PREIMAGE_INVALID');
  result[task]={historicalSha256:h,currentSha256:c,approvedHistoricalSha256:hex(a?.historicalSha256)?a.historicalSha256:null,approvedCurrentSha256:hex(a?.currentSha256)?a.currentSha256:null};
 }
 return {status:'OBSERVED',tasks:result};
}
function readTaskProtectionObservation(){
 try{
  direct(home+'/PROTECTION_BEFORE.json');
  return observeTaskProtection(load(home+'/PROTECTION_BEFORE.json'),protection(),readCurrentRefreshTaskPreimages());
 }catch{return {status:'UNAVAILABLE'};}
}
async function observeReadOnly(targetRequestId=null){
 const activeMarkers=findActiveIndependentCasTransitionMarkers();
 const controllerInstallLease=observeControllerInstallLeaseReadOnly();
 const manifestFile=inspectReadOnlyFile(install);
 const watchdogFile=inspectReadOnlyFile(script);
 const startupFile=inspectReadOnlyFile(startup);
 let manifest=null;
 if(manifestFile.status==='READ'){
  try{manifest=JSON.parse(manifestFile.bytes.toString('utf8'));}catch{}
 }
 const observedFiles=installedObservationFiles(manifest);
 const bundleFiles=Object.fromEntries(observedFiles.map(rel=>[rel,inspectReadOnlyFile(path.join(control,rel))]));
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
  bundleMatchesManifest:!!manifest&&!!bundleHashes&&validateInstalledBundlePreimage(manifest,bundleHashes,observedFiles,false),
  receiptAclMatchesManifest:acl?.status==='OBSERVED'&&!!manifest&&
   acl.sha256===manifest.independentCasPolicy?.receiptPathAclSha256
 };
 let controllerRecovery;
 try{controllerRecovery=await observeInstalledControllerRecovery4938();}
 catch(error){controllerRecovery={schema:'ZGMINI_INSTALLED_CONTROLLER_RECOVERY_READONLY_V1',
  requestId:'pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6',issueNumber:4938,
  status:'INCOMPLETE',targetControllerSha:'0323d47515b6be1687f3b93084461bd095554320',
  actualControllerSha:null,observationCode:/^RECOVERY_[A-Z0-9_]{1,80}$/.test(error?.code??'')
   ?error.code:'RECOVERY_OBSERVATION_FAILED',
  originalLedger:{sha256:null,status:'UNAVAILABLE',code:null,firstFail:null,installedShaBefore:null,targetSha:null,postIssueNumber:null},
  lease:{state:'HELD',ownerProcess:'UNKNOWN',ownerSha256:null,markerSha256:null,ownerMarkerCorrelated:false},
  backlog:{status:'UNAVAILABLE',sha256:null,windowCount:null,openWindows:null,replayCount:null},
  snapshot:{status:'UNAVAILABLE',sha256:null,controllerSourceSha:null,matchesInstalledBefore:false},
  protectedBefore:{status:'UNAVAILABLE',sha256:null,currentComparison:'RECOVERY_CURRENT_PROTECTION_UNAVAILABLE',unchanged:false},
  currentHost:{status:'UNAVAILABLE',sha256:null,controllerSourceSha:null,controllerFilesVerified:false},
  maintenance:{verified:false},workflow:{state:'unknown'},
  runners:{setVerified:false,idle:false,otherControllerLeaseCount:null},
  supervisor:{evidenceAvailable:false,runtimeState:'UNVERIFIED',ownerProcessAlive:null,
   identityVerified:null,heartbeatFresh:null,childrenVerified:null,childCount:null,mode:'UNKNOWN'},
  facts:{originalIdentity:false,originalPostcheckUnknown:false,controllerAtTarget:false,
   currentControllerBytesVerified:false,maintenanceBytesVerified:false,ownerDead:false,
   ownerMarkerCorrelated:false,recoveryMarkerPresent:false,backlogReadable:false,
   snapshotReadable:false,protectedBeforeReadable:false,protectedStateUnchanged:false,
   workflowEnabled:false,sixRunnerSetVerified:false,sixRunnersIdle:false,
   noOtherControllerLeases:false,supervisorVerified:false},
  operationalWrites:0,providerCalls:0,d1Writes:0,executionAuthorized:false,installationAuthorized:false};}
 return summarizeIndependentCasReadOnlyObservation({
  activeMarkers,controllerInstallLease,controllerRecovery,watchdogRuntime:observeFixedWatchdogRuntime(),
  ...(targetRequestId?{targetInstallEvidence:observeTargetInstallEvidence(targetRequestId),taskProtection:readTaskProtectionObservation()}:{}),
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
export function isValidTargetInstallSha(value){
 return typeof value==='string'&&/^[a-f0-9]{40}$/.test(value);
}
// Inspect one exact prior install transaction without replaying it. All paths are
// derived from the validated UUID and fixed operational roots; only bounded
// hashes and identity fields cross the receipt boundary.
function targetReadOnlyFile(file){
 const value=inspectReadOnlyFile(file);
 return value.status==='READ'?{status:'READ',sha256:value.sha256,size:value.size,bytes:value.bytes}:
  {status:value.code==='FILE_NOT_FOUND'?'ABSENT':'UNAVAILABLE',...(value.code&&value.code!=='FILE_NOT_FOUND'?{code:value.code}:{})};
}
function targetDirectoryStatus(directory){
 try{direct(directory,true);return 'PRESENT';}
 catch(error){return error?.code==='ENOENT'?'ABSENT':'UNAVAILABLE';}
}
function targetLeaseEvidence(directory){
 const state=targetDirectoryStatus(directory);
 if(state!=='PRESENT')return {directory:state,owner:'UNAVAILABLE',marker:'UNAVAILABLE',
  ownerMarkerCorrelated:false,ownerProcess:'UNKNOWN'};
 const ownerFile=targetReadOnlyFile(path.join(directory,'owner.json'));
 const markerFile=targetReadOnlyFile(path.join(directory,'RECOVERY_REQUIRED.json'));
 let owner=null,marker=null;
 try{if(ownerFile.status==='READ')owner=JSON.parse(ownerFile.bytes.toString('utf8'));}catch{}
 try{if(markerFile.status==='READ')marker=JSON.parse(markerFile.bytes.toString('utf8'));}catch{}
 const correlated=!!owner&&!!marker&&Number.isSafeInteger(owner.pid)&&owner.pid>0&&
  typeof owner.nonce==='string'&&owner.nonce.length>0&&owner.nonce===marker.nonce&&
  marker.requestOwnerPid===owner.pid;
 const aliveState=owner&&Number.isSafeInteger(owner.pid)?alive(owner.pid):null;
 return {directory:state,owner:ownerFile.status,marker:markerFile.status,
  ownerMarkerCorrelated:correlated,ownerProcess:aliveState===true?'ALIVE':aliveState===false?'DEAD':'UNKNOWN'};
}
export function summarizeAdmissionObservation(directory,file,requestId,probe){
 const base={directory,ownerStatus:file.status,ownerSha256:file.sha256??null,requestId:null,targetMatches:null,pidState:'UNKNOWN'};
 if(directory!=='PRESENT'||file.status!=='READ')return base;
 let o;try{o=JSON.parse(file.bytes.toString('utf8'));}catch{return base;}
 if(o?.schema!=='ZGMINI_WATCHDOG_CAS_TRANSITION_V1'||!/^[a-f0-9-]{36}$/.test(o.requestId??'')||
  !Number.isSafeInteger(o.pid)||o.pid<=0||!/^[a-f0-9]{40}$/.test(o.targetSourceSha??'')||!/^[a-f0-9]{64}$/.test(o.approvalSha256??''))return base;
 let state=null;try{state=probe(o.pid);}catch{}
 return {...base,requestId:o.requestId,targetMatches:o.requestId===requestId,pidState:state===true?'ALIVE':state===false?'DEAD':'UNKNOWN'};
}
export function observeTargetInstallEvidence(requestId){
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestId??''))
  throw coded('TARGET_INSTALL_OBSERVATION_REQUEST_INVALID');
 const backup=path.join(home,'backups','independent-cas-'+requestId);
 const journalFile=targetReadOnlyFile(path.join(home,'independent-cas-install-'+requestId+'.json'));
 const snapshotFile=targetReadOnlyFile(path.join(backup,'SNAPSHOT.json'));
 const backupDirectory=targetDirectoryStatus(backup);
 let journal=null,snapshot=null;
 try{if(journalFile.status==='READ')journal=JSON.parse(journalFile.bytes.toString('utf8'));}catch{}
 try{if(snapshotFile.status==='READ')snapshot=JSON.parse(snapshotFile.bytes.toString('utf8'));}catch{}
 const approval=snapshot?.approval;
 const snapshotIdentityMatched=!!approval&&approval.requestId===requestId&&
  approval.mode==='REFRESH_19_TO_19_CAS'&&isValidTargetInstallSha(approval.sourceSha)&&
  /^[a-f0-9]{64}$/.test(approval.preimageSourceSha256??'')&&
  /^[a-f0-9]{64}$/.test(approval.preimageManifestSha256??'')&&
  approval.preimageBundleFiles&&typeof approval.preimageBundleFiles==='object'&&
  !Array.isArray(approval.preimageBundleFiles)&&
  Object.keys(approval.preimageBundleFiles).length===independentCasFiles.length&&
  independentCasFiles.every(p=>/^[a-f0-9]{64}$/.test(approval.preimageBundleFiles[p]??''));
 const journalIdentityMatched=!!journal&&journal.requestId===requestId&&
  ['RUNNING','PASS','ROLLED_BACK','STATE_UNKNOWN'].includes(journal.status)&&
  typeof journal.stage==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(journal.stage)&&
  (journal.sourceSha===undefined||isValidTargetInstallSha(journal.sourceSha));
 const journalProjection=journalIdentityMatched?{
  status:journal.status,stage:journal.stage,
  code:typeof journal.code==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(journal.code)?journal.code:null,
  sourceSha:isValidTargetInstallSha(journal.sourceSha)?journal.sourceSha:null,
  at:typeof journal.at==='string'&&Number.isFinite(Date.parse(journal.at))?new Date(Date.parse(journal.at)).toISOString():null
 }:null;
 const backupWatchdog=targetReadOnlyFile(path.join(backup,'runner-watchdog.mjs'));
 const backupManifest=targetReadOnlyFile(path.join(backup,'INSTALL.json'));
 const bundle=Object.fromEntries(independentCasFiles.map(rel=>{
  const file=targetReadOnlyFile(path.join(backup,'bundle',rel));
  const expected=approval?.preimageBundleFiles?.[rel];
  return [rel,{status:file.status,...(file.sha256?{sha256:file.sha256,size:file.size,
   matchesPreimage:typeof expected==='string'&&file.sha256===expected}:{})}];
 }));
 const bundleReadCount=Object.values(bundle).filter(x=>x.status==='READ').length;
 const bundleMatchCount=Object.values(bundle).filter(x=>x.matchesPreimage===true).length;
 const currentLease=targetLeaseEvidence(path.join(maint,'leases','controller-install'));
 const archivedLease=targetLeaseEvidence(path.join(backup,'completed-install-lease'));
 const snapshotProjection={
  status:snapshotFile.status,sha256:snapshotFile.sha256??null,
  identityMatched:snapshotIdentityMatched,
  sourceSha:isValidTargetInstallSha(approval?.sourceSha)?approval.sourceSha:null,
  preimageSourceMatches:backupWatchdog.status==='READ'&&snapshotIdentityMatched?
   backupWatchdog.sha256===approval.preimageSourceSha256:null,
  preimageManifestMatches:backupManifest.status==='READ'&&snapshotIdentityMatched?
   backupManifest.sha256===approval.preimageManifestSha256:null,
  bundleExpectedCount:snapshotIdentityMatched?independentCasFiles.length:null,
  bundleReadCount,bundleMatchCount
 };
 return {
  schema:'ZGMINI_TARGET_INSTALL_EVIDENCE_READONLY_V1',requestId,
  journal:{status:journalFile.status,sha256:journalFile.sha256??null,
   identityMatched:journalIdentityMatched,record:journalProjection},
  snapshot:snapshotProjection,
  backup:{directory:backupDirectory,watchdog:backupWatchdog.status,
   manifest:backupManifest.status,bundle},
  lease:{current:currentLease,archived:archivedLease},
  admission:summarizeAdmissionObservation(targetDirectoryStatus(path.join(home,'recovery-lane-install','active')),targetReadOnlyFile(path.join(home,'recovery-lane-install','active','owner.json')),requestId,alive),
  observationOnly:true,executionAuthorized:false,installationAuthorized:false
 };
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
export function deploymentAdditions(installedPaths,targetPaths=independentCasFiles){
 const installed=new Set(installedPaths);
 return targetPaths.filter(p=>!installed.has(p));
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
 for(const rel of deploymentAdditions(files)){
  try{fs.lstatSync(path.join(control,rel));newModuleExists=true;}
  catch(e){if(e?.code!=='ENOENT')fail('UPGRADE_NEW_MODULE_STATE_UNKNOWN');}
 }
 need(validateInstalledBundlePreimage(manifest,actual,files,newModuleExists),'UPGRADE_PREIMAGE_BUNDLE_MISMATCH');
 return {manifestSha256:manifest.independentCasPolicy.bundleManifestSha256,files:actual};
}
export const installSourceFiles=Object.freeze([...independentCasFiles,'tools/runner-watchdog.mjs','tools/independent-cas-install.mjs','tools/independent-cas-remote-refresh-contract.mjs','watchdog-b/guardian-rotate.vbs',
 'tools/maintenance-lock.mjs','tools/install-runner-watchdog.mjs','watchdog-b/upgrade.mjs','watchdog-b/contract.mjs',
 'watchdog-b/standby-r4-contract.mjs','watchdog-b/standby-r5-contract.mjs','watchdog-b/standby-r6-contract.mjs','tools/independent-cas-refresh-preflight-report.mjs','.github/workflows/pc-independent-cas-refresh-preflight.yml']);

export function validateRefreshPreflightEvent({event,env}={}){
 try{
  if(!env||env.GITHUB_ACTIONS!=='true'||env.GITHUB_EVENT_NAME!=='issues'||
   env.GITHUB_EVENT_ACTION!=='opened'||env.GITHUB_RUN_ATTEMPT!=='1'||
   env.GITHUB_REPOSITORY!=='ansqhd5774-Choi/zgmini-pc-control'||
   env.GITHUB_ACTOR!=='ansqhd5774-Choi'||env.GITHUB_ACTOR_ID!=='327938088'||
   env.GITHUB_WORKFLOW_REF!=='ansqhd5774-Choi/zgmini-pc-control/.github/workflows/pc-independent-cas-refresh-preflight.yml@refs/heads/main'||
   env.RUNNER_OS!=='Windows'||env.RUNNER_ARCH!=='X64'||
   !/^zgmini-pc-0[1-6]$/.test(env.RUNNER_NAME??''))return null;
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
  const hasTarget=Object.prototype.hasOwnProperty.call(request??{},'targetRequestId');
  const expand=request?.schema==='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2';
  const expectedKeys=hasTarget?'operation,requestId,schema,targetRequestId':'operation,requestId,schema';
  const validRequestId=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
  if(raw!==JSON.stringify(request)||Object.keys(request??{}).sort().join(',')!==expectedKeys||
   (!expand&&request.schema!=='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1')||(expand&&(hasTarget||request.operation!=='current-bundle-refresh-preimage-readonly'))||
   !['writer-bundle-refresh-preimage-readonly','current-bundle-refresh-preimage-readonly','independent-cas-read-only-observation'].includes(request.operation)||
   !validRequestId(request.requestId)||
   (hasTarget&&(request.operation!=='independent-cas-read-only-observation'||!validRequestId(request.targetRequestId))))return null;
  return Object.freeze({operation:request.operation,requestId:request.requestId,issueNumber:event.issue.number,runnerName:env.RUNNER_NAME,...(expand?{expand:true}:{}),...(hasTarget?{targetRequestId:request.targetRequestId}:{})});
 }catch{return null;}
}
export function validateInstallApproval(a){
 need(a?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_V1'&&a.scope===(independentControllerEnabled(a)?'OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION':'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION'),'INSTALL_EXECUTION_SPEC_INVALID');
 need(a.mode===undefined||['UPGRADE_10_TO_11','UPGRADE_11_TO_16_WRITER_A','UPGRADE_16_TO_16_WRITER_A','UPGRADE_16_TO_19_CAS_WITH_WRITER_A','REFRESH_19_TO_19_CAS'].includes(a.mode),'INSTALL_MODE_INVALID');
 const prior=a.mode==='REFRESH_19_TO_19_CAS'?independentCasFiles:
  a.mode==='UPGRADE_11_TO_16_WRITER_A'?priorWriterCasFiles:
  ['UPGRADE_16_TO_16_WRITER_A','UPGRADE_16_TO_19_CAS_WITH_WRITER_A'].includes(a.mode)?currentWriterCasFiles:legacyIndependentCasFiles;
 need(/^[a-f0-9]{40}$/.test(a.sourceSha??'')&&/^[a-f0-9]{64}$/.test(a.preimageManifestSha256??'')&&/^[a-f0-9]{64}$/.test(a.preimageSourceSha256??'')&&/^[a-f0-9]{64}$/.test(a.receiptPathAclSha256??''),'INSTALL_APPROVAL_INVALID');
 need(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(a.requestId??''),'INSTALL_REQUEST_INVALID');
 if(a.mode!==undefined){
  need(/^[a-f0-9]{64}$/.test(a.preimageBundleManifestSha256??'')&&
   a.preimageBundleFiles&&typeof a.preimageBundleFiles==='object'&&!Array.isArray(a.preimageBundleFiles)&&
   Object.keys(a.preimageBundleFiles).length===prior.length&&
   prior.every(p=>/^[a-f0-9]{64}$/.test(a.preimageBundleFiles[p]??'')),
   'INSTALL_UPGRADE_PREIMAGE_INVALID');
 }else need(a.preimageBundleManifestSha256===undefined&&a.preimageBundleFiles===undefined,'INSTALL_INITIAL_PREIMAGE_UNEXPECTED');
 if(a.approvedTaskPreimages!==undefined){
  const pins=a.approvedTaskPreimages;
  const tasks=['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'];
  need(a.mode==='REFRESH_19_TO_19_CAS'&&pins&&Object.hasOwn(pins,tasks[0])&&Object.keys(pins).every(k=>tasks.includes(k)),'INSTALL_TASK_PREIMAGE_INVALID');
  for(const t of Object.values(pins))need(t&&Object.keys(t).length===2&&['historicalSha256','currentSha256'].every(k=>typeof t[k]==='string'&&/^[a-f0-9]{64}$/.test(t[k])),'INSTALL_TASK_PREIMAGE_INVALID');
 }
 const authRequested=sharedOpsAuthFiles.some(p=>Object.hasOwn(a.files??{},p));
 const authFiles=expansionRequested(a)?sharedOpsAuthFilesV2:sharedOpsAuthFiles;
 const expected=authRequested?[...installSourceFiles,...authFiles]:installSourceFiles;
 const pins=a.sharedOpsAuthPreimageFiles;
 need(authRequested? a.mode==='REFRESH_19_TO_19_CAS'&&pins&&typeof pins==='object'&&!Array.isArray(pins)&&Object.keys(pins).length===authFiles.length&&authFiles.every(p=>Object.hasOwn(pins,p)&&(pins[p]===null||/^[a-f0-9]{64}$/.test(pins[p]??''))):pins===undefined,'INSTALL_SHARED_AUTH_APPROVAL_INVALID');
 need(a.files&&Object.keys(a.files).length===expected.length&&expected.every(p=>/^[a-f0-9]{64}$/.test(a.files[p]??'')),'INSTALL_FILE_SET_INVALID');
 if(Object.hasOwn(a,'independentControllerPolicy')){
  need(independentControllerEnabled(a),'INSTALL_EXECUTION_POLICY_INVALID');
  need(validIndependentRuntimeManifestPins(a.externalRuntimeManifestPins),'INSTALL_EXTERNAL_RUNTIME_PINS_INVALID');
 }else need(a.externalRuntimeManifestPins===undefined,'INSTALL_EXTERNAL_RUNTIME_PINS_UNEXPECTED');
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
 return [pid,status?.standbyPid,status?.secondStandbyPid].every(n=>Number.isSafeInteger(n)&&n>0)&&status?.pid===pid&&status.state===(underLease?'PAUSED':'HEALTHY')&&
  status.standbyReadyCount===2&&status.standbyRole==='READY'&&status.secondStandbyRole==='READY'&&
  status.standbyPid!==status.secondStandbyPid&&status.standbyPid!==pid&&status.secondStandbyPid!==pid&&
  isAlive(pid)===true&&isAlive(status.standbyPid)===true&&isAlive(status.secondStandbyPid)===true&&
  Number.isFinite(Date.parse(status.at))&&now>=Date.parse(status.at)&&now-Date.parse(status.at)<30000;
}
export function validateLateInstallRecovery({approval,journal,snapshot,lease,marker,leaseOwnerAlive,owner,status,underLease=true,isAlive=alive,now=Date.now()}){
 return journal?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&journal.requestId===approval.requestId&&journal.sourceSha===approval.sourceSha&&
  journal.status==='STATE_UNKNOWN'&&journal.stage==='NEW_ORIGIN_VERIFIED'&&journal.code==='INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED'&&
  JSON.stringify(snapshot?.approval)===JSON.stringify(approval)&&leaseOwnerAlive===false&&Number.isSafeInteger(lease?.pid)&&lease.pid>0&&
  typeof lease.nonce==='string'&&lease.nonce.length>0&&lease.nonce===marker?.nonce&&marker.requestOwnerPid===lease.pid&&
  Number.isSafeInteger(snapshot.oldOwner?.pid)&&snapshot.oldOwner.pid>0&&typeof snapshot.oldOwner.nonce==='string'&&snapshot.oldOwner.nonce.length>0&&
  typeof owner?.nonce==='string'&&owner.nonce.length>0&&owner?.pid!==snapshot.oldOwner?.pid&&owner.nonce!==snapshot.oldOwner.nonce&&
  activationReady(status,owner?.pid,underLease,isAlive,now);
}
// Complete only post-activation verification; never repeat install or rotation.
export function validateWriterConfigSuccessor({requestId,before,current,expectedBefore,preimage,provenance,receipt,head,finalizedAt,installAt}){
 const stop='INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED';
 need(/^[a-f0-9-]{36}$/.test(requestId??'')&&hash(before)===expectedBefore&&preimage?.requestId===requestId&&preimage.originalConfigSha256===expectedBefore,stop);
 need(receipt?.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&receipt.requestId===requestId&&receipt.status==='SUCCEEDED'&&receipt.code==='WRITER_B_INSTALLED_VERIFIED',stop);
 need(provenance?.schema==='ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1'&&provenance.requestId===requestId&&provenance.baseHead===preimage.head&&provenance.manifestSha===preimage.manifestSha256&&receipt.writerManifestSha256===preimage.manifestSha256&&receipt.writerSourceSha===head&&head===provenance.preparedLocalSha&&/^[a-f0-9]{40}$/.test(head??''),stop);
 need(Number.isFinite(Date.parse(finalizedAt))&&Date.parse(finalizedAt)>Date.parse(installAt),stop);
 // A legacy source-only receipt must never authorize a versioned generation.
 need(!Object.hasOwn(JSON.parse(before.toString('utf8')),'sourceActivation')&&!Object.hasOwn(JSON.parse(current.toString('utf8')),'sourceActivation'),stop);
 const text=before.toString('utf8'),matches=[...text.matchAll(/"source"\s*:\s*"([a-f0-9]{40})"/gi)];
 need(matches.length===1&&matches[0][1]===preimage.head,stop);
 const match=matches[0],swapped=Buffer.from(text.slice(0,match.index)+match[0].replace(preimage.head,head)+text.slice(match.index+match[0].length));
 need(swapped.equals(current)&&JSON.stringify({...JSON.parse(text),source:head})===JSON.stringify(JSON.parse(current)),stop);
 return {requestId,manifestSha256:receipt.writerManifestSha256,beforeSha256:expectedBefore,afterSha256:hash(current),sourceSha:head};
}
// Versioned effect readback contract. Only a distinct, authenticated terminal
// receipt can select this path. Bootstrap (legacy -> versioned), Task changes,
// uncertain/partial effects and changes to other protected state are excluded.
// The future versioned receiver must emit this exact receipt from its verified
// effect, never from a caller assertion. No operational authority is created here.
export function validateVersionedWriterConfigSuccessor({requestId,before,current,expectedBefore,preimage,provenanceBytes,journalBytes,receipt,release,installAt}){
 const stop='INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED';
 try{
  const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v),digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  need(/^[a-f0-9-]{36}$/.test(requestId??'')&&Buffer.isBuffer(before)&&Buffer.isBuffer(current)&&Buffer.isBuffer(provenanceBytes)&&Buffer.isBuffer(journalBytes)&&digest(expectedBefore)&&hash(before)===expectedBefore,stop);
  need(receipt?.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&receipt.requestId===requestId&&receipt.status==='SUCCEEDED'&&receipt.code==='WRITER_RELEASE_ACTIVATED_VERIFIED'&&digest(receipt.writerManifestSha256)&&sha(receipt.writerSourceSha)&&digest(receipt.writerActivationJournalSha256)&&hash(journalBytes)===receipt.writerActivationJournalSha256,stop);
  need(preimage?.requestId===requestId&&preimage.originalConfigSha256===expectedBefore&&preimage.manifestSha256===receipt.writerManifestSha256&&sha(preimage.head),stop);
  const provenance=JSON.parse(provenanceBytes.toString('utf8')),text=journalBytes.toString('utf8');
  need(text.endsWith('\n'),stop);
  const rows=text.trimEnd().split('\n').map(x=>JSON.parse(x));
  const prefix=['CLAIMED','CLAIMED','BACKED_UP','STAGED','RELEASE_FETCH_INTENT','RELEASE_FETCHED','RELEASE_SOURCE_STAGED','RELEASE_ACTIVATION_INTENT','FINALIZED'];
  need(rows.length===prefix.length&&rows.every((row,i)=>(i===0?row.status:row.phase)===prefix[i]),stop);
  const final=rows.at(-1),intent=rows.at(-2).intent,head=receipt.writerSourceSha;
  need(final.outcome===receipt.code&&final.provenanceSha256===hash(provenanceBytes)&&Number.isFinite(Date.parse(final.at))&&Date.parse(final.at)>Date.parse(installAt),stop);
  need(provenance.schema==='ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1'&&provenance.mode==='LOCAL_OVERLAY'&&provenance.localOnly===true&&provenance.requestId===requestId&&provenance.baseHead===preimage.head&&provenance.manifestSha===receipt.writerManifestSha256&&provenance.preparedLocalSha===head&&sha(provenance.preparedTreeOid)&&provenance.localRef==='refs/heads/writer-b/'+requestId,stop);
  // release is a readback from the protected local checkout, not a path input.
  // The caller verifies common Git directory, detached HEAD, tree and ref.
  need(typeof final.releaseRoot==='string'&&release?.root===final.releaseRoot&&release.head===head&&release.treeOid===provenance.preparedTreeOid&&release.refHead===head&&release.detached===true&&release.commonDirectoryVerified===true&&release.clean===true,stop);
  // Keep the existing 32-file installer source pin contract. Reconstruct only
  // these two exact byte replacements; regression tests use the actual CAS
  // builder as the positive producer and reject any other config change.
  const raw=before.toString('utf8'),prior=JSON.parse(raw);
  const from=preimage.head,previousReceiptSha256=prior.sourceActivation;
  need(prior.source===from&&from!==head&&digest(previousReceiptSha256),stop);
  const sources=[...raw.matchAll(/"source"\s*:\s*"([a-f0-9]{40})"/gi)],activations=[...raw.matchAll(/"sourceActivation"\s*:\s*"([a-f0-9]{64})"/g)];
  need(sources.length===1&&sources[0][1]===from&&activations.length===1&&activations[0][1]===previousReceiptSha256,stop);
  const expectedIntent={schema:'ZGMINI_WRITER_RELEASE_ACTIVATION_V1',requestId,manifestSha256:receipt.writerManifestSha256,previousReceiptSha256,from,to:head,configBeforeSha256:expectedBefore};
  const receiptSha256=hash(Buffer.from(JSON.stringify(expectedIntent)+'\n','utf8'));
  let expected=raw;
  for(const {m,replacement} of [{m:sources[0],replacement:head},{m:activations[0],replacement:receiptSha256}].sort((x,y)=>y.m.index-x.m.index)){
   expected=expected.slice(0,m.index)+m[0].replace(m[1],replacement)+expected.slice(m.index+m[0].length);
  }
  need(Buffer.from(expected,'utf8').equals(current)&&JSON.stringify({...prior,source:head,sourceActivation:receiptSha256})===JSON.stringify(JSON.parse(current)),stop);
  need(JSON.stringify(intent)===JSON.stringify({...expectedIntent,receiptSha256,configAfterSha256:hash(current)})&&final.activationReceiptSha256===receiptSha256,stop);
  return {requestId,manifestSha256:receipt.writerManifestSha256,beforeSha256:expectedBefore,afterSha256:hash(current),sourceSha:head};
 }catch{fail(stop);}
}
function readVersionedSuccessorRelease(journalBytes,receipt){
 const stop='INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED';
 // Authenticate bytes before interpreting their path. This result is obtained
 // from the existing authenticated maintenance result store, not an Issue.
 need(receipt?.code==='WRITER_RELEASE_ACTIVATED_VERIFIED'&&/^[a-f0-9]{40}$/.test(receipt.writerSourceSha??'')&&hash(journalBytes)===receipt.writerActivationJournalSha256,stop);
 const final=JSON.parse(journalBytes.toString('utf8').trimEnd().split('\n').at(-1));
 const root=final.releaseRoot;
 need(process.platform==='win32'&&typeof root==='string'&&/^E:\\ZGmini\\projects\\[a-z0-9][a-z0-9._-]{0,79}(?:\\[a-z0-9][a-z0-9._-]{0,79}){0,1}\\[a-f0-9]{40}$/i.test(root)&&path.win32.basename(root).toLowerCase()===receipt.writerSourceSha,stop);
 direct(root,true);
 const eq=(a,b)=>path.win32.normalize(a).toLowerCase()===path.win32.normalize(b).toLowerCase();
 need(eq(fs.realpathSync.native(root),root),stop);
 const stable='E:/ZGmini/projects/zgmini-earnings-history-pc-release';
 direct(stable,true);
 const run=(cwd,...args)=>execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false',...args],{cwd,encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:65536}).trim();
 const common=cwd=>fs.realpathSync.native(run(cwd,'rev-parse','--path-format=absolute','--git-common-dir'));
 return {root,head:run(root,'rev-parse','HEAD'),treeOid:run(root,'rev-parse','HEAD^{tree}'),refHead:run(stable,'rev-parse','--verify','refs/heads/writer-b/'+receipt.requestId),detached:run(root,'rev-parse','--abbrev-ref','HEAD')==='HEAD',commonDirectoryVerified:eq(common(root),common(stable)),clean:run(root,'status','--porcelain','--untracked-files=all')===''};
}

function writerConfigSuccessorEvidence(snapshot,writerId,installAt){
 const root='E:/ZGmini/data/pc-writer/writer-b-install-once/'+writerId,config='E:/ZGmini/data/pc-writer/config.json';
 const read=name=>{const p=path.join(root,name);direct(p);return fs.readFileSync(p);};
 direct(config);
 const receipt=JSON.parse(source('HEAD','results/maintenance-'+writerId+'.json'));
 const journalBytes=read('journal.jsonl');
 if(receipt.code==='WRITER_RELEASE_ACTIVATED_VERIFIED'){
  need(/^[a-f0-9-]{36}$/.test(writerId)&&receipt.requestId===writerId,'INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED');
  const release=readVersionedSuccessorRelease(journalBytes,receipt);
  return validateVersionedWriterConfigSuccessor({requestId:writerId,before:read('config.original.bin'),current:fs.readFileSync(config),expectedBefore:snapshot.protectedState[config],preimage:JSON.parse(read('preimage.json')),provenanceBytes:read('provenance.json'),journalBytes,receipt,release,installAt});
 }
 const journal=journalBytes.toString('utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x));
 need(journal.at(-1)?.phase==='FINALIZED','INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED');
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:'E:/ZGmini/projects/zgmini-earnings-history-pc-release',encoding:'utf8',windowsHide:true}).trim();
 return validateWriterConfigSuccessor({requestId:writerId,before:read('config.original.bin'),current:fs.readFileSync(config),expectedBefore:snapshot.protectedState[config],preimage:JSON.parse(read('preimage.json')),provenance:JSON.parse(read('provenance.json')),receipt,head,finalizedAt:journal.at(-1).at,installAt});
}
// Automatic reconciliation selects only a uniquely verified, already finalized
// Writer successor. Never infer lineage from the latest commit or timestamp.
export function selectVerifiedWriterSuccessor(ids,verify){
 const accepted=[];
 for(const id of ids){try{const proof=verify(id);if(proof?.requestId===id)accepted.push(proof);}catch{}}
 need(accepted.length===1,'INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED');
 return accepted[0];
}
function automaticWriterSuccessor(snapshot,original){
 const dir='E:/ZGmini/data/pc-writer/writer-b-install-once';direct(dir,true);
 const ids=fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory()&&!e.isSymbolicLink()&&/^[a-f0-9-]{36}$/.test(e.name)).map(e=>e.name);
 need(ids.length<=10000,'INSTALL_RECOVERY_WRITER_SUCCESSOR_UNVERIFIED');
 return selectVerifiedWriterSuccessor(ids,id=>writerConfigSuccessorEvidence(snapshot,id,original.at));
}
function assertRecoveryNotStopped(){
 need(!fs.existsSync(home+'/PAUSE')&&!fs.existsSync(home+'/GUARDIAN_STOP.txt')&&!fs.existsSync(control+'/DRAIN'),'INSTALL_RECOVERY_EXPLICIT_STOP');
}
export function validateReconciledInstallReceipt(r,original,approval){
 return r?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1'&&r.requestId===approval.requestId&&r.sourceSha===approval.sourceSha&&
  r.status==='PASS'&&r.code==='INDEPENDENT_CAS_LATE_HEALTH_VERIFIED'&&r.stage==='HEALTHY_AFTER_RELEASE'&&
  original?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&original.requestId===approval.requestId&&original.sourceSha===approval.sourceSha&&
  original.status==='STATE_UNKNOWN'&&original.stage==='NEW_ORIGIN_VERIFIED'&&original.code==='INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED'&&r.originalStatus===original.status&&r.installReexecuted===false&&r.rotationReexecuted===false&&
  r.originalJournalPreserved===true&&r.leaseArchived===true&&Number.isFinite(Date.parse(r.at));
}
export function verifyLateSharedAuthEvidence({approval,installed,prior,snapshot,readDigest,readBackupDigest,hash}){
 try{
  const requested=sharedOpsAuthFiles.some(p=>Object.hasOwn(approval.files??{},p));
  if(!requested)return installed.sharedOpsAuthManifest===undefined&&installed.sharedOpsAuthManifestSha256===undefined&&prior.sharedOpsAuthManifest===undefined&&prior.sharedOpsAuthManifestSha256===undefined&&snapshot.sharedOpsAuthPlan===undefined;
  const plan=planSharedOpsAuthInstall({approval,installed:prior,readDigest:readBackupDigest,hash});
  return JSON.stringify(snapshot.sharedOpsAuthPlan)===JSON.stringify(plan)&&
   JSON.stringify(snapshot.sharedOpsAuthPreimage)===JSON.stringify(prior.sharedOpsAuthManifest??null)&&
   JSON.stringify(installed.sharedOpsAuthManifest)===JSON.stringify(plan.manifest)&&installed.sharedOpsAuthManifestSha256===plan.manifestSha256&&
   verifySharedOpsAuthRecovery({plan,readDigest,readBackupDigest,phase:'POSTIMAGE'});
 }catch{return false;}
}
async function reconcileLateInstall(id,writerSuccessor=null,options={}){
 return executeLateInstallRecovery(id,writerSuccessor,options,{repo,home,maint,control,install,script,fs,direct,load,alive,activationReady,validateInstallApproval,assertRecoveryNotStopped,assertCurrentRefreshExternalPins,protection,automaticWriterSuccessor,writerConfigSuccessorEvidence,readTrustedReceiptAclDigest,witness,wait,pid:process.pid,now:()=>new Date().toISOString()});
}
export async function executeLateInstallRecovery(id,writerSuccessor,{automatic=false,manifestSha256=null}={},environment){
 const {repo,home,maint,control,install,script,fs,direct,load,alive,activationReady,validateInstallApproval,assertRecoveryNotStopped,assertCurrentRefreshExternalPins,protection,automaticWriterSuccessor,writerConfigSuccessorEvidence,readTrustedReceiptAclDigest,witness,wait,pid,now}=environment;
 const approvalFile=path.join(repo,'approvals/independent-cas-activations',id+'.json');direct(approvalFile);
 const raw=fs.readFileSync(approvalFile);
 if(automatic){need(/^[a-f0-9]{64}$/.test(manifestSha256??'')&&hash(raw)===manifestSha256,'INSTALL_RECOVERY_MANIFEST_PIN_UNVERIFIED');}
 const a=validateInstallApproval(JSON.parse(raw));
 need(a.requestId===id&&a.mode==='REFRESH_19_TO_19_CAS','INSTALL_RECOVERY_REQUEST_INVALID');
 const journal=home+'/independent-cas-install-'+id+'.json',backup=home+'/backups/independent-cas-'+id;
 const resultFile=journal.replace(/\.json$/,'.reconciled.json'),archive=backup+'/completed-install-lease';
 const existing=fs.existsSync(resultFile);
 assertRecoveryNotStopped();
 for(const p of [journal,backup+'/SNAPSHOT.json',install,script])direct(p);
 const snapshot=load(backup+'/SNAPSHOT.json'),journalBytes=fs.readFileSync(journal),original=JSON.parse(journalBytes);
 const manifestBytes=fs.readFileSync(install),m=JSON.parse(manifestBytes);
 const verifyBytes=()=>{
  need(fs.readFileSync(journal).equals(journalBytes),'INSTALL_RECOVERY_JOURNAL_CHANGED');
  need(fs.readFileSync(install).equals(manifestBytes)&&m.approvedTargetSourceSha===a.sourceSha&&m.sha256===a.files['tools/runner-watchdog.mjs'],'INSTALL_RECOVERY_MANIFEST_MISMATCH');
  const expected={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasFiles.map(p=>({path:p,sha256:a.files[p]}))};
  need(JSON.stringify(m.independentCasPolicy.bundleManifest)===JSON.stringify(expected)&&m.independentCasPolicy.bundleManifestSha256===hash(JSON.stringify(expected))&&m.independentCasPolicy.receiptPathAclSha256===a.receiptPathAclSha256,'INSTALL_RECOVERY_BUNDLE_MISMATCH');
  need(JSON.stringify(m.independentControllerPolicy)===JSON.stringify(a.independentControllerPolicy)&&JSON.stringify(m.externalRuntimeManifestPins)===JSON.stringify(a.externalRuntimeManifestPins),'INSTALL_RECOVERY_POLICY_MISMATCH');
  for(const p of independentCasFiles){direct(path.join(control,p));need(hash(fs.readFileSync(path.join(control,p)))===a.files[p],'INSTALL_RECOVERY_BYTES_MISMATCH');}
  need(hash(fs.readFileSync(script))===a.files['tools/runner-watchdog.mjs'],'INSTALL_RECOVERY_BYTES_MISMATCH');
  const priorFile=path.join(backup,'INSTALL.json');direct(priorFile);
  const priorBytes=fs.readFileSync(priorFile);
  need(hash(priorBytes)===a.preimageManifestSha256,'INSTALL_RECOVERY_AUTH_PREIMAGE_MISMATCH');
  const digestAt=(root,rel)=>{
   const file=path.join(root,rel);
   try{fs.lstatSync(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}
   direct(file);return hash(fs.readFileSync(file));
  };
  need(verifyLateSharedAuthEvidence({approval:a,installed:m,prior:JSON.parse(priorBytes),snapshot,readDigest:rel=>digestAt(control,rel),readBackupDigest:rel=>digestAt(path.join(backup,'shared-auth'),rel),hash}),'INSTALL_RECOVERY_SHARED_AUTH_UNVERIFIED');

 };
 if(existing){
  direct(resultFile);const receiptBytes=fs.readFileSync(resultFile),r=JSON.parse(receiptBytes);
  need(validateReconciledInstallReceipt(r,original,a)&&JSON.stringify(snapshot.approval)===JSON.stringify(a),'INSTALL_RECOVERY_OUTCOME_UNVERIFIED');
  need(!fs.existsSync(maint+'/leases/controller-install'),'INSTALL_RECOVERY_NEW_LEASE_PRESENT');
  direct(archive,true);direct(archive+'/owner.json');direct(archive+'/RECOVERY_REQUIRED.json');
  const lease=load(archive+'/owner.json'),marker=load(archive+'/RECOVERY_REQUIRED.json');
  need(Number.isSafeInteger(lease.pid)&&lease.pid>0&&typeof lease.nonce==='string'&&lease.nonce.length>0&&lease.nonce===marker.nonce&&marker.requestOwnerPid===lease.pid&&Math.abs(Date.parse(lease.at)-fs.statSync(journal).birthtimeMs)<5000,'INSTALL_RECOVERY_LEASE_BINDING_UNVERIFIED');
  verifyBytes();assertCurrentRefreshExternalPins(a);
  need(readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256,'INSTALL_RECOVERY_PROTECTION_DRIFT');
  need(fs.readFileSync(resultFile).equals(receiptBytes)&&!fs.existsSync(maint+'/leases/controller-install'),'INSTALL_RECOVERY_OUTCOME_UNVERIFIED');return r;
 }
 const owner=load(home+'/receiver/owner.json');
 const leaseDir=maint+'/leases/controller-install',archived=fs.existsSync(archive);
 need(!archived||!fs.existsSync(leaseDir),'INSTALL_RECOVERY_NEW_LEASE_PRESENT');
 const evidenceDir=archived?archive:leaseDir;direct(evidenceDir,true);
 const ownerFile=evidenceDir+'/owner.json',markerFile=evidenceDir+'/RECOVERY_REQUIRED.json';direct(ownerFile);direct(markerFile);
 const ownerBytes=fs.readFileSync(ownerFile),markerBytes=fs.readFileSync(markerFile),lease=JSON.parse(ownerBytes),marker=JSON.parse(markerBytes);
 need(validateLateInstallRecovery({approval:a,journal:original,snapshot,lease,marker,leaseOwnerAlive:alive(lease.pid),owner,status:load(home+'/STATUS.json'),underLease:!archived,isAlive:alive}),'INSTALL_LATE_RECOVERY_UNVERIFIED');
 // Bind this dead lease to the exact install journal, not a later transaction.
 need(Math.abs(Date.parse(lease.at)-fs.statSync(journal).birthtimeMs)<5000,'INSTALL_RECOVERY_LEASE_BINDING_UNVERIFIED');
 let successorEvidence=null;
 const verify=()=>{
  assertRecoveryNotStopped();
  verifyBytes();
  assertCurrentRefreshExternalPins(a);
  const expectedProtection={...snapshot.protectedState};
  if(automatic&&!writerSuccessor){
   const currentProtection=protection(),config='E:/ZGmini/data/pc-writer/config.json';
   // Any non-Writer drift is still a hard stop. Exact unchanged state needs
   // no successor scan. Only a validated source-only change can be admitted.
   need(JSON.stringify({...currentProtection,[config]:expectedProtection[config]})===JSON.stringify(expectedProtection),'INSTALL_RECOVERY_PROTECTION_DRIFT');
   if(currentProtection[config]!==expectedProtection[config])writerSuccessor=automaticWriterSuccessor(snapshot,original).requestId;
  }
  if(writerSuccessor){successorEvidence=writerConfigSuccessorEvidence(snapshot,writerSuccessor,original.at);expectedProtection['E:/ZGmini/data/pc-writer/config.json']=successorEvidence.afterSha256;}
  need(readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256&&JSON.stringify(protection())===JSON.stringify(expectedProtection),'INSTALL_RECOVERY_PROTECTION_DRIFT');
  const current=load(home+'/receiver/owner.json');need(current.pid===owner.pid&&current.nonce===owner.nonce,'INSTALL_RECOVERY_OWNER_CHANGED');witness('ATTEST',owner.pid);
 };
 verify();assertRecoveryNotStopped();need(alive(lease.pid)===false&&fs.readFileSync(ownerFile).equals(ownerBytes)&&fs.readFileSync(markerFile).equals(markerBytes),'INSTALL_RECOVERY_LEASE_CHANGED');
 if(!archived){need(!fs.existsSync(archive)&&activationReady(load(home+'/STATUS.json'),owner.pid,true),'INSTALL_RECOVERY_LEASE_CHANGED');fs.renameSync(leaseDir,archive);}
 need(fs.readFileSync(archive+'/owner.json').equals(ownerBytes)&&fs.readFileSync(archive+'/RECOVERY_REQUIRED.json').equals(markerBytes),'INSTALL_RECOVERY_ARCHIVE_MISMATCH');
 for(let i=0;i<35;i++){
  if(activationReady(load(home+'/STATUS.json'),owner.pid,false)){
   need(!fs.existsSync(leaseDir),'INSTALL_RECOVERY_NEW_LEASE_PRESENT');
   verify();need(!fs.existsSync(leaseDir)&&activationReady(load(home+'/STATUS.json'),owner.pid,false),'INSTALL_RECOVERY_POSTRELEASE_HEALTH_UNVERIFIED');const result={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1',requestId:id,status:'PASS',code:'INDEPENDENT_CAS_LATE_HEALTH_VERIFIED',sourceSha:a.sourceSha,originalStatus:original.status,stage:'HEALTHY_AFTER_RELEASE',installReexecuted:false,rotationReexecuted:false,originalJournalPreserved:true,leaseArchived:true,at:now()};
   if(successorEvidence)result.writerConfigSuccessor=successorEvidence;
   // Immutable, atomic terminal publication; a competing reconciler may have
   // already published the same bound result. Never overwrite it.
   const tmp=resultFile+'.'+pid+'.tmp';
   const fd=fs.openSync(tmp,'wx');try{fs.writeFileSync(fd,JSON.stringify(result,null,2)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
   try{fs.linkSync(tmp,resultFile);}
   catch(e){if(e.code!=='EEXIST')throw e;}
   finally{fs.unlinkSync(tmp);}
   direct(resultFile);const saved=load(resultFile);need(validateReconciledInstallReceipt(saved,original,a),'INSTALL_RECOVERY_OUTCOME_UNVERIFIED');return saved;
  }await wait(1000);
 }
 fail('INSTALL_RECOVERY_POSTRELEASE_HEALTH_UNVERIFIED');
}
// Share the recovery installer's existing atomic active directory, not the
// Controller-wide installation lease. The CAS owner intentionally has no
// sourceSha field: older recovery receivers must never reconcile this claim
// as a recovery-lane update, even for the same target commit.
// Uncertain effects retain the claim. No elapsed-time or dead-PID takeover.
// Fixed nonce destination is also the cross-finalizer exclusion: once the
// nonempty directory is archived, a later rename cannot replace it. Never
// delete the archive or move an unrelated new active owner.
export function archiveWatchdogCasTransition(root,raw){
 const owner=JSON.parse(raw);
 need(owner.schema==='ZGMINI_WATCHDOG_CAS_TRANSITION_V1'&&/^[a-f0-9-]{36}$/.test(owner.nonce??''),'INSTALL_WATCHDOG_TRANSITION_BINDING_INVALID');
 const area=path.join(root,'recovery-lane-install'),active=path.join(area,'active');
 const archived=path.join(area,'cas-released-'+owner.nonce),saved=path.join(archived,'owner.json');
 direct(area,true);
 const verifyArchive=()=>{
  direct(archived,true);direct(saved);
  need(fs.readdirSync(archived).length===1&&fs.readFileSync(saved).equals(raw),'INSTALL_WATCHDOG_TRANSITION_ARCHIVE_DRIFT');
  return true;
 };
 if(fs.existsSync(archived))return verifyArchive();
 direct(active,true);direct(path.join(active,'owner.json'));
 need(fs.readdirSync(active).length===1&&fs.readFileSync(path.join(active,'owner.json')).equals(raw),'INSTALL_WATCHDOG_TRANSITION_OWNER_CHANGED');
 try{fs.renameSync(active,archived);}
 catch(e){if(!fs.existsSync(archived))throw e;}
 return verifyArchive();
}
// The operating entry point is Windows-only. On Windows a directory rename
// cannot replace an existing directory, even an empty legacy claim. Publish
// a fully written nonempty directory in one rename, never mkdir(active)
// followed by a separate owner write. The initial absence check additionally
// protects a pre-existing empty legacy directory in hosted POSIX source tests;
// POSIX replacement of an empty directory is not an operating guarantee.
export function publishPreparedCasClaim(parent,name,ownerBytes,nonce){
 need(['active','controller-install'].includes(name)&&/^[a-f0-9-]{36}$/.test(nonce??'')&&Buffer.isBuffer(ownerBytes),
  'INSTALL_WATCHDOG_TRANSITION_BINDING_INVALID');
 direct(parent,true);
 const target=path.join(parent,name),stage=path.join(parent,'.'+name+'-prepared-'+nonce);
 const absent=file=>{try{fs.lstatSync(file);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}};
 const busy=()=>fail(name==='active'?'INSTALL_WATCHDOG_TRANSITION_BUSY':'MAINTENANCE_LOCK_BUSY_OR_RECOVERY_REQUIRED');
 if(!absent(target))busy();
 fs.mkdirSync(stage);
 const stagedOwner=path.join(stage,'owner.json');
 const fd=fs.openSync(stagedOwner,'wx');
 try{fs.writeFileSync(fd,ownerBytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 direct(stagedOwner);need(fs.readFileSync(stagedOwner).equals(ownerBytes),'INSTALL_WATCHDOG_TRANSITION_OWNER_CHANGED');
 // A crash before this rename leaves only an inert prepared directory.
 // Never delete an unverified or foreign staging directory on failure.
 if(!absent(target))busy();
 try{fs.renameSync(stage,target);}
 catch(e){if(!absent(target))busy();throw e;}
 direct(path.join(target,'owner.json'));
 need(fs.readFileSync(path.join(target,'owner.json')).equals(ownerBytes),'INSTALL_WATCHDOG_TRANSITION_OWNER_CHANGED');
 return target;
}
// Only this CAS installer uses a bound lease. The existing Maintenance
// receiver, controller-update lease implementation and all consumers of the
// fixed controller-install name keep their original contracts.
export function acquireBoundCasMaintenanceLease(root,{requestId,sourceSha,transitionOwnerSha256,approvalSha256}={}){
 need(/^[a-f0-9-]{36}$/.test(requestId??'')&&/^[a-f0-9]{40}$/.test(sourceSha??'')&&
  /^[a-f0-9]{64}$/.test(transitionOwnerSha256??'')&&/^[a-f0-9]{64}$/.test(approvalSha256??''),'INSTALL_CAS_LEASE_BINDING_INVALID');
 direct(root,true);
 const parent=path.join(root,'leases');
 try{fs.mkdirSync(parent);}catch(e){if(e.code!=='EEXIST')throw e;}
 direct(parent,true);
 const owner={pid:process.pid,nonce:randomUUID(),bootAt:Date.now()-os.uptime()*1000,at:new Date().toISOString(),
  schema:'ZGMINI_CAS_BOUND_MAINTENANCE_LEASE_V1',requestId,sourceSha,transitionOwnerSha256,approvalSha256};
 const raw=Buffer.from(JSON.stringify(owner)+'\n');
 const dir=publishPreparedCasClaim(parent,'controller-install',raw,owner.nonce);
 let released=false;
 const assertOwned=()=>{
  need(!released,'MAINTENANCE_LOCK_ALREADY_RELEASED');direct(path.join(dir,'owner.json'));
  need(fs.readFileSync(path.join(dir,'owner.json')).equals(raw),'MAINTENANCE_LOCK_OWNER_CHANGED');
 };
 return {owner,release(){
  if(released)return;
  assertOwned();archiveBoundCasMaintenanceLease(root,raw);released=true;
 },holdForRecovery(){
  assertOwned();fs.writeFileSync(path.join(dir,'RECOVERY_REQUIRED.json'),
   JSON.stringify({requestOwnerPid:owner.pid,nonce:owner.nonce,at:new Date().toISOString(),next:'INSPECT_INSTALL_SHA_PROCESS_AND_LEDGER'})+'\n',{flag:'wx'});
 }};
}
export function archiveBoundCasMaintenanceLease(root,raw){
 const owner=JSON.parse(raw),parent=path.join(root,'leases'),active=path.join(parent,'controller-install');
 need(owner.schema==='ZGMINI_CAS_BOUND_MAINTENANCE_LEASE_V1'&&/^[a-f0-9-]{36}$/.test(owner.nonce??''),'INSTALL_CAS_LEASE_BINDING_INVALID');
 direct(parent,true);
 const archive=path.join(parent,'controller-install.cas-released-'+owner.nonce),saved=path.join(archive,'owner.json');
 const verify=()=>{direct(archive,true);direct(saved);need(fs.readdirSync(archive).length===1&&fs.readFileSync(saved).equals(raw),'INSTALL_CAS_LEASE_ARCHIVE_DRIFT');return true;};
 if(fs.existsSync(archive))return verify();
 direct(active,true);direct(path.join(active,'owner.json'));
 need(fs.readdirSync(active).length===1&&fs.readFileSync(path.join(active,'owner.json')).equals(raw),'INSTALL_CAS_LEASE_OWNER_OR_MARKER_CHANGED');
 try{fs.renameSync(active,archive);}catch(e){if(!fs.existsSync(archive))throw e;}
 return verify();
}
export function verifyCasPreclaimLease({lease,transitionOwner,transitionOwnerSha256,approval,approvalSha256,ownerAlive,journalAbsent,backupAbsent,markerAbsent,preimageVerified}={}){
 return lease?.schema==='ZGMINI_CAS_BOUND_MAINTENANCE_LEASE_V1'&&transitionOwner?.schema==='ZGMINI_WATCHDOG_CAS_TRANSITION_V1'&&
  Number.isSafeInteger(lease.pid)&&lease.pid>0&&lease.pid===transitionOwner.pid&&ownerAlive===false&&
  /^[a-f0-9-]{36}$/.test(lease.nonce??'')&&Number.isFinite(Date.parse(lease.at))&&Number.isFinite(Date.parse(transitionOwner.at))&&
  Date.parse(lease.at)>=Date.parse(transitionOwner.at)&&lease.requestId===approval?.requestId&&transitionOwner.requestId===approval?.requestId&&
  lease.sourceSha===approval?.sourceSha&&transitionOwner.targetSourceSha===approval?.sourceSha&&
  lease.transitionOwnerSha256===transitionOwnerSha256&&/^[a-f0-9]{64}$/.test(transitionOwnerSha256??'')&&
  lease.approvalSha256===approvalSha256&&transitionOwner.approvalSha256===approvalSha256&&/^[a-f0-9]{64}$/.test(approvalSha256??'')&&
  journalAbsent===true&&backupAbsent===true&&markerAbsent===true&&preimageVerified===true;
}
export function acquireWatchdogCasTransition(root,{requestId,targetSourceSha,approvalSha256}={}){
 need(/^[a-f0-9-]{36}$/.test(requestId??'')&&/^[a-f0-9]{40}$/.test(targetSourceSha??'')&&
  /^[a-f0-9]{64}$/.test(approvalSha256??''),'INSTALL_WATCHDOG_TRANSITION_BINDING_INVALID');
 need(path.isAbsolute(root),'INSTALL_WATCHDOG_TRANSITION_ROOT_INVALID');
 // Require the actual fixed directory, not an alias, before creating a claim.
 for(let p=path.resolve(root);;p=path.dirname(p)){
  direct(p,true);if(path.dirname(p)===p)break;
 }
 const area=path.join(root,'recovery-lane-install');
 try{fs.mkdirSync(area);}catch(e){if(e.code!=='EEXIST')throw e;}
 direct(area,true);
 const active=path.join(area,'active'),ownerFile=path.join(active,'owner.json');
 const owner={schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_V1',pid:process.pid,nonce:randomUUID(),
  requestId,targetSourceSha,approvalSha256,at:new Date().toISOString()};
 const raw=Buffer.from(JSON.stringify(owner)+'\n');
 publishPreparedCasClaim(area,'active',raw,owner.nonce);
 let released=false;
 const assertOwned=()=>{
  need(!released,'INSTALL_WATCHDOG_TRANSITION_ALREADY_RELEASED');
  direct(area,true);direct(active,true);direct(ownerFile);
  need(fs.readFileSync(ownerFile).equals(raw),'INSTALL_WATCHDOG_TRANSITION_OWNER_CHANGED');
  return true;
 };
 return {assertOwned,ownerSha256:hash(raw),release(){
  assertOwned();
  archiveWatchdogCasTransition(root,raw);released=true;
 }};
}

// Terminal install evidence is independent of releasing the transition name.
// A failure to archive the claim cannot turn a verified install into an
// unknown effect, or re-enter rollback. The original journal is untouched.
export function finishWatchdogCasTransition(result,transition){
 need(result?.status==='PASS'||result?.status==='ROLLED_BACK','INSTALL_WATCHDOG_TRANSITION_TERMINAL_REQUIRED');
 try{transition.release();return {...result,watchdogTransitionRelease:'VERIFIED'};}
 catch{return {...result,watchdogTransitionRelease:'UNVERIFIED',watchdogTransitionReleaseCode:'INSTALL_WATCHDOG_TRANSITION_RELEASE_UNVERIFIED'};}
}
// Release only a completed admission fence, never replay an old install or
// relabel its historical UNKNOWN result. A fresh Main-approved successor pins
// the exact old records AND the current protected state after lawful updates.
export function canArchivePriorAdmission({owner,journal,checkpoint,prior,successor,
 ownerSha256,snapshotSha256,oldOwnerDead,mainApprovalVerified,currentPreimageVerified,
 originalSnapshotVerified,bundleVerified,guardianVerified,protectedStateVerified,leaseAbsent}={}){
 const p=successor?.admissionPredecessor;
 return Boolean(p?.scope==='ARCHIVE_COMPLETED_PRIOR_ADMISSION_ONLY'&&
  owner?.schema==='ZGMINI_WATCHDOG_CAS_TRANSITION_V1'&&
  prior?.mode==='REFRESH_19_TO_19_CAS'&&successor?.mode==='REFRESH_19_TO_19_CAS'&&
  successor.requestId!==owner.requestId&&p.requestId===owner.requestId&&prior.requestId===owner.requestId&&
  owner.targetSourceSha===prior.sourceSha&&owner.approvalSha256===p.approvalSha256&&
  p.ownerSha256===ownerSha256&&
  journal?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&
  journal.requestId===owner.requestId&&journal.sourceSha===owner.targetSourceSha&&
  journal.status==='STATE_UNKNOWN'&&journal.stage==='READY2_AND_POSTCHECK_VERIFIED'&&
  journal.code==='INSTALL_POSTRELEASE_HEALTH_UNVERIFIED'&&
  checkpoint?.schema==='ZGMINI_WATCHDOG_CAS_POSTCHECK_V1'&&
  checkpoint.requestId===owner.requestId&&checkpoint.sourceSha===owner.targetSourceSha&&
  checkpoint.transitionOwnerSha256===ownerSha256&&checkpoint.snapshotSha256===snapshotSha256&&
  checkpoint.manifestSha256===successor.preimageManifestSha256&&
  [oldOwnerDead,mainApprovalVerified,currentPreimageVerified,originalSnapshotVerified,
   bundleVerified,guardianVerified,protectedStateVerified,leaseAbsent].every(v=>v===true));
}
export function canonicalAdmissionSpecBytes(localBytes,mainBytes){
 need(Buffer.isBuffer(localBytes)&&Buffer.isBuffer(mainBytes)&&
  localBytes.toString('utf8').replace(/\r\n/g,'\n')===mainBytes.toString('utf8').replace(/\r\n/g,'\n'),
  'INSTALL_ADMISSION_CHECKOUT_SPEC_DRIFT');
 return mainBytes;
}
export function verifyPriorAdmissionAuth({approval,installed,snapshot,backup,control}){
 try{
  const priorFile=path.join(backup,'INSTALL.json');direct(priorFile);
  const bytes=fs.readFileSync(priorFile);
  if(hash(bytes)!==approval.preimageManifestSha256)return false;
  const digestAt=(root,rel)=>{
   const file=path.join(root,rel);
   try{fs.lstatSync(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}
   direct(file);return hash(fs.readFileSync(file));
  };
  return verifyLateSharedAuthEvidence({approval,installed,prior:JSON.parse(bytes),snapshot,
   readDigest:rel=>digestAt(control,rel),readBackupDigest:rel=>digestAt(path.join(backup,'shared-auth'),rel),hash});
 }catch{return false;}
}
async function archiveCompletedPriorAdmission(id){
 const file=path.join(repo,'approvals/independent-cas-activations',id+'.json');direct(file);
 const bytes=canonicalAdmissionSpecBytes(fs.readFileSync(file),
  git(['show','refs/remotes/origin/main:approvals/independent-cas-activations/'+id+'.json']));
 const a=validateInstallApproval(JSON.parse(bytes));
 need(a.requestId===id,
  'INSTALL_ADMISSION_SUCCESSOR_NOT_ON_MAIN');
 const p=a.admissionPredecessor;
 need(p?.scope==='ARCHIVE_COMPLETED_PRIOR_ADMISSION_ONLY'&&/^[a-f0-9-]{36}$/.test(p.requestId??''),
  'INSTALL_ADMISSION_PREDECESSOR_INVALID');
 const receiptFile=path.join(home,'recovery-lane-install/admission-release-'+id+'.json');
 if(fs.existsSync(receiptFile)){
  direct(receiptFile);const saved=load(receiptFile);
  need(saved.code==='PRIOR_COMPLETED_ADMISSION_ARCHIVED'&&saved.requestId===id&&
   saved.priorRequestId===p.requestId&&saved.approvalSha256===hash(bytes)&&saved.ownerSha256===p.ownerSha256,
   'INSTALL_ADMISSION_RECEIPT_DRIFT');return saved;
 }
 const ownerFile=path.join(home,'recovery-lane-install/active/owner.json');direct(ownerFile);
 const raw=fs.readFileSync(ownerFile),owner=JSON.parse(raw);
 const oldFile=path.join(repo,'approvals/independent-cas-activations',p.requestId+'.json');direct(oldFile);
 const oldBytes=canonicalAdmissionSpecBytes(fs.readFileSync(oldFile),
  git(['show','refs/remotes/origin/main:approvals/independent-cas-activations/'+p.requestId+'.json']));
 const prior=validateInstallApproval(JSON.parse(oldBytes));
 const base=path.join(home,'backups/independent-cas-'+p.requestId);
 const snapshotFile=path.join(base,'SNAPSHOT.json'),checkpointFile=path.join(base,'POSTCHECK.json');
 const journalFile=path.join(home,'independent-cas-install-'+p.requestId+'.json');
 for(const name of [snapshotFile,checkpointFile,journalFile])direct(name);
 const snapshotBytes=fs.readFileSync(snapshotFile),checkpointBytes=fs.readFileSync(checkpointFile),journalBytes=fs.readFileSync(journalFile);
 need(hash(oldBytes)===p.approvalSha256&&hash(journalBytes)===p.journalSha256&&
  hash(checkpointBytes)===p.checkpointSha256&&hash(snapshotBytes)===p.snapshotSha256,
  'INSTALL_ADMISSION_ORIGINAL_RECORD_DRIFT');
 const snapshot=JSON.parse(snapshotBytes),checkpoint=JSON.parse(checkpointBytes),journal=JSON.parse(journalBytes);
 const verify=()=>{
  const state=ready(a.approvedTaskPreimages),bundle=readInstalledBundlePreimage(state.m,independentCasFiles);
  assertCurrentRefreshExternalPins(a);
  const leaseAbsent=!fs.existsSync(maint+'/leases/controller-install')&&!fs.existsSync(maint+'/leases/controller-recovery');
  need(!fs.existsSync(home+'/independent-cas-install-'+id+'.json')&&!fs.existsSync(home+'/backups/independent-cas-'+id),
   'INSTALL_ADMISSION_SUCCESSOR_ALREADY_STARTED');
  return canArchivePriorAdmission({owner,journal,checkpoint,prior,successor:a,ownerSha256:hash(raw),snapshotSha256:hash(snapshotBytes),
   oldOwnerDead:alive(owner.pid)===false,mainApprovalVerified:true,
   currentPreimageVerified:state.manifestSha256===a.preimageManifestSha256&&state.sourceSha256===a.preimageSourceSha256&&
    state.m.approvedTargetSourceSha===prior.sourceSha&&state.sourceSha256===prior.files['tools/runner-watchdog.mjs'],
   originalSnapshotVerified:JSON.stringify(snapshot.approval)===JSON.stringify(prior),
   bundleVerified:bundle.manifestSha256===a.preimageBundleManifestSha256&&independentCasFiles.every(rel=>
    bundle.files[rel]===a.preimageBundleFiles[rel]&&bundle.files[rel]===prior.files[rel]),
   guardianVerified:true,protectedStateVerified:hash(JSON.stringify(state.protectedState))===p.currentProtectionSha256&&
    verifyPriorAdmissionAuth({approval:prior,installed:state.m,snapshot,backup:base,control}),
   leaseAbsent});
 };
 need(verify()&&fs.readFileSync(ownerFile).equals(raw)&&verify(),'INSTALL_ADMISSION_RELEASE_UNVERIFIED');
 // The retained old admission fence still excludes every competing installer.
 // Archive it only after a second complete read; retain all original journals.
 need(fs.readFileSync(ownerFile).equals(raw)&&fs.readFileSync(journalFile).equals(journalBytes)&&
  fs.readFileSync(checkpointFile).equals(checkpointBytes)&&fs.readFileSync(snapshotFile).equals(snapshotBytes),
  'INSTALL_ADMISSION_ORIGINAL_RECORD_DRIFT');
 archiveWatchdogCasTransition(home,raw);
 const result={status:'PASS',code:'PRIOR_COMPLETED_ADMISSION_ARCHIVED',requestId:id,priorRequestId:p.requestId,
  approvalSha256:hash(bytes),ownerSha256:p.ownerSha256,
  originalJournalPreserved:true,installationReexecuted:false,rotationReexecuted:false,at:new Date().toISOString()};
 fs.writeFileSync(receiptFile,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 return result;
}
// A durable checkpoint is written only after the exact in-lease file,
// protection, external-pin and READY2 checks, before releasing the lease.
// Its current postimage and origin must still be independently verified.
export function verifyCasPostreleaseCheckpoint({checkpoint,ownerSha256,approval,journal,manifestSha256,snapshotSha256,currentOwner}={}){
 return checkpoint?.schema==='ZGMINI_WATCHDOG_CAS_POSTCHECK_V1'&&
  checkpoint.requestId===approval?.requestId&&checkpoint.sourceSha===approval?.sourceSha&&
  /^[a-f0-9]{64}$/.test(ownerSha256??'')&&checkpoint.transitionOwnerSha256===ownerSha256&&
  /^[a-f0-9]{64}$/.test(manifestSha256??'')&&checkpoint.manifestSha256===manifestSha256&&
  /^[a-f0-9]{64}$/.test(snapshotSha256??'')&&checkpoint.snapshotSha256===snapshotSha256&&
  Number.isSafeInteger(currentOwner?.pid)&&currentOwner.pid>0&&typeof currentOwner.nonce==='string'&&currentOwner.nonce.length>0&&
  checkpoint.newPid===currentOwner.pid&&checkpoint.newNonce===currentOwner.nonce&&
  Number.isFinite(Date.parse(checkpoint.at))&&Number.isFinite(Date.parse(journal?.at))&&
  Date.parse(checkpoint.at)<=Date.parse(journal.at)&&
  journal?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&
  journal.requestId===approval.requestId&&journal.sourceSha===approval.sourceSha&&
  journal.stage==='READY2_AND_POSTCHECK_VERIFIED'&&
  ((journal.status==='RUNNING'&&journal.code==='INSTALL_POSTCHECK_VERIFIED_BEFORE_RELEASE')||
   (journal.status==='STATE_UNKNOWN'&&journal.code==='INSTALL_POSTRELEASE_HEALTH_UNVERIFIED'));
}
export function selectWatchdogCasTransitionRecovery({owner,approval,approvalSha256,ownerAlive,leaseAbsent,journal,backupAbsent,preimageVerified,postimageVerified,reconciled,checkpointVerified}={}){
 if(owner?.schema!=='ZGMINI_WATCHDOG_CAS_TRANSITION_V1'||Object.hasOwn(owner,'sourceSha')||
  !Number.isSafeInteger(owner.pid)||owner.pid<=0||!(/^[a-f0-9-]{36}$/.test(owner.nonce??''))||
  !Number.isFinite(Date.parse(owner.at))||ownerAlive!==false||leaseAbsent!==true||
  owner.requestId!==approval?.requestId||owner.targetSourceSha!==approval?.sourceSha||
  owner.approvalSha256!==approvalSha256||!(/^[a-f0-9]{64}$/.test(approvalSha256??'')))return null;
 if(journal===null&&backupAbsent===true&&preimageVerified===true)return 'PRECLAIM_NO_EFFECT';
 if(journal?.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'||journal.requestId!==owner.requestId||
  journal.sourceSha!==owner.targetSourceSha||!Number.isFinite(Date.parse(journal.at))||
  Date.parse(journal.at)<Date.parse(owner.at))return null;
 if(journal.status==='PASS'&&journal.stage==='HEALTHY_AFTER_RELEASE'&&
  journal.code==='INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED'&&postimageVerified===true)return 'TERMINAL_PASS';
 if(journal.status==='ROLLED_BACK'&&preimageVerified===true)return 'TERMINAL_ROLLBACK';
 if(journal.status==='STATE_UNKNOWN'&&journal.stage==='NEW_ORIGIN_VERIFIED'&&
  validateReconciledInstallReceipt(reconciled,journal,approval)&&postimageVerified===true)return 'RECONCILED_PASS';
 if(journal.stage==='READY2_AND_POSTCHECK_VERIFIED'&&['RUNNING','STATE_UNKNOWN'].includes(journal.status)&&
  checkpointVerified===true&&postimageVerified===true)return 'POSTRELEASE_READBACK';
 // A released maintenance lease alone is never sufficient.
 return null;
}
// Explicit, approved operator reconciliation for current 19-to-19 refreshes.
// All other unknown/legacy states remain retained for their original recovery
// route. No runtime replacement, rotation, Controller lease removal or replay.
export function publishReady2RecoveryProof(backup,proof){
 const missing=file=>{try{fs.lstatSync(file);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}};
 direct(backup,true);
  const proofDir=path.join(backup,'READY2-RECOVERY'),proofFile=path.join(proofDir,'proof.json');
  const bytes=Buffer.from(JSON.stringify(proof)+'\n');
  if(missing(proofDir)){
   const stage=proofDir+'.'+randomUUID()+'.prepared';
   fs.mkdirSync(stage);
   const staged=path.join(stage,'proof.json'),fd=fs.openSync(staged,'wx');
   try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
   direct(staged);need(fs.readFileSync(staged).equals(bytes),'INSTALL_READY2_PROOF_DRIFT');
   if(missing(proofDir)){
    try{fs.renameSync(stage,proofDir);}catch(e){if(missing(proofDir))throw e;}
   }
  }
  direct(proofDir,true);direct(proofFile);
  need(fs.readdirSync(proofDir).length===1&&fs.readFileSync(proofFile).equals(bytes),'INSTALL_READY2_PROOF_DRIFT');
}
async function reconcileWatchdogCasTransition(id,approvalDigest,{automaticReady2=false}={}){
 const approvalFile=path.join(repo,'approvals/independent-cas-activations',id+'.json');
 direct(approvalFile);const rawApproval=fs.readFileSync(approvalFile),a=validateInstallApproval(JSON.parse(rawApproval));
 need(hash(rawApproval)===approvalDigest&&a.requestId===id&&a.mode==='REFRESH_19_TO_19_CAS','INSTALL_WATCHDOG_TRANSITION_APPROVAL_UNVERIFIED');
 git(['merge-base','--is-ancestor',a.sourceSha,'HEAD']);
 const area=path.join(home,'recovery-lane-install'),active=path.join(area,'active'),ownerFile=path.join(active,'owner.json');
 direct(ownerFile);const raw=fs.readFileSync(ownerFile),owner=JSON.parse(raw);
 const journalFile=path.join(home,'independent-cas-install-'+id+'.json'),backup=path.join(home,'backups','independent-cas-'+id);
 const reconciledFile=journalFile.replace(/\.json$/,'.reconciled.json');
 const optionalBytes=file=>{
  try{fs.lstatSync(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  direct(file);return fs.readFileSync(file);
 };
 const absent=file=>{try{fs.lstatSync(file);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}};
 const checkpointFile=path.join(backup,'POSTCHECK.json');
 const journalBytes=optionalBytes(journalFile),reconciledBytes=optionalBytes(reconciledFile),checkpointBytes=optionalBytes(checkpointFile);
 const checkpoint=checkpointBytes?JSON.parse(checkpointBytes):null;
 let checkpointVerified=false;
 const journal=journalBytes?JSON.parse(journalBytes):null,reconciled=reconciledBytes?JSON.parse(reconciledBytes):null;
 const digestAt=(root,rel)=>{
  const file=path.join(root,rel);
  try{fs.lstatSync(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  direct(file);return hash(fs.readFileSync(file));
 };
 const authRequested=sharedOpsAuthFiles.some(p=>Object.hasOwn(a.files,p));
 const authPreimage=m=>{
  if(!authRequested)return m.sharedOpsAuthManifest===undefined&&m.sharedOpsAuthManifestSha256===undefined;
  try{
   const plan=planSharedOpsAuthInstall({approval:a,installed:m,readDigest:rel=>digestAt(control,rel),hash});
   if(journal?.status==='ROLLED_BACK'){
    const snapshot=load(path.join(backup,'SNAPSHOT.json'));
    return JSON.stringify(snapshot.sharedOpsAuthPlan)===JSON.stringify(plan)&&verifySharedOpsAuthRecovery({plan,readDigest:rel=>digestAt(control,rel),readBackupDigest:rel=>digestAt(path.join(backup,'shared-auth'),rel),phase:'PREIMAGE'});
   }
   return true;
  }catch{return false;}
 };
 const maintenanceLease=maint+'/leases/controller-install',maintenanceOwner=maintenanceLease+'/owner.json';
 const leaseAbsent=()=>absent(maintenanceLease)&&absent(maint+'/leases/controller-recovery');
 // A new-format exact lease may be archived only before any effect journal
 // or backup exists, with the same full preimage and process binding.
 if(automaticReady2)need(journal?.status==='STATE_UNKNOWN'&&journal.stage==='READY2_AND_POSTCHECK_VERIFIED'&&journal.code==='INSTALL_POSTRELEASE_HEALTH_UNVERIFIED'&&leaseAbsent(),'INSTALL_READY2_AUTO_SCOPE_INVALID');
 if(!absent(maintenanceLease)&&journal===null){
  const leaseRaw=optionalBytes(maintenanceOwner);need(leaseRaw,'INSTALL_CAS_PRECLAIM_LEASE_UNVERIFIED');
  const lease=JSON.parse(leaseRaw),marker=maintenanceLease+'/RECOVERY_REQUIRED.json';
  const preclaimVerify=()=>{
   assertRecoveryNotStopped();
   need(absent(maint+'/leases/controller-recovery')&&findActiveIndependentCasTransitionMarkers().every(x=>x==='CONTROLLER_INSTALL_LEASE'),
    'INSTALL_CAS_PRECLAIM_LEASE_UNVERIFIED');
   need(fs.readFileSync(ownerFile).equals(raw)&&fs.readFileSync(maintenanceOwner).equals(leaseRaw)&&
    fs.readdirSync(maintenanceLease).length===1,'INSTALL_CAS_PRECLAIM_LEASE_UNVERIFIED');
   const state=readRefreshPreimage(),bundle=readInstalledBundlePreimage(state.m,independentCasFiles);
   const current=load(home+'/receiver/owner.json'),status=load(home+'/STATUS.json');
   need(activationReady(status,current.pid,true)||activationReady(status,current.pid,false),'INSTALL_CAS_PRECLAIM_RUNTIME_UNVERIFIED');
   witness('ATTEST',current.pid);
   requireCurrentProtection({historical:load(home+'/PROTECTION_BEFORE.json'),current:protection(),approvedTaskPreimages:a.approvedTaskPreimages});
   assertCurrentRefreshExternalPins(a);
   const fresh=load(home+'/receiver/owner.json');
   const preimageVerified=authPreimage(state.m)&&state.manifestSha256===a.preimageManifestSha256&&state.sourceSha256===a.preimageSourceSha256&&
    bundle.manifestSha256===a.preimageBundleManifestSha256&&samePinnedFiles(bundle.files,a.preimageBundleFiles,independentCasFiles)&&
    readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256&&fresh.pid===current.pid&&fresh.nonce===current.nonce&&
    readRefreshPreimage().manifestSha256===state.manifestSha256;
   return verifyCasPreclaimLease({lease,transitionOwner:owner,transitionOwnerSha256:hash(raw),approval:a,approvalSha256:approvalDigest,
    ownerAlive:alive(owner.pid),journalAbsent:absent(journalFile),backupAbsent:absent(backup),markerAbsent:absent(marker),preimageVerified});
  };
  need(preclaimVerify()&&preclaimVerify(),'INSTALL_CAS_PRECLAIM_LEASE_UNVERIFIED');
  const consumed=path.join(area,'cas-preclaim-'+id+'.json'),proof=Buffer.from(JSON.stringify({
   schema:'ZGMINI_CAS_PRECLAIM_CONSUMED_V1',requestId:id,sourceSha:a.sourceSha,approvalSha256:approvalDigest,
   transitionOwnerSha256:hash(raw),maintenanceOwnerSha256:hash(leaseRaw)})+'\n');
  if(!fs.existsSync(consumed)){const fd=fs.openSync(consumed,'wx');try{fs.writeFileSync(fd,proof);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
  direct(consumed);need(fs.readFileSync(consumed).equals(proof)&&preclaimVerify(),'INSTALL_CAS_PRECLAIM_RECEIPT_DRIFT');
  archiveBoundCasMaintenanceLease(maint,leaseRaw);
  // Keep the scoped transition until the original Watchdog is healthy again.
  for(let i=0;i<35;i++){
   const current=load(home+'/receiver/owner.json');
   if(leaseAbsent()&&activationReady(load(home+'/STATUS.json'),current.pid,false))break;
   await wait(1000);
  }
 }
 const preimage=()=>{
  const state=ready(a.approvedTaskPreimages);
  const bundle=readInstalledBundlePreimage(state.m,independentCasFiles);
  return authPreimage(state.m)&&state.manifestSha256===a.preimageManifestSha256&&state.sourceSha256===a.preimageSourceSha256&&
   bundle.manifestSha256===a.preimageBundleManifestSha256&&samePinnedFiles(bundle.files,a.preimageBundleFiles,independentCasFiles)&&
   readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256;
 };
 const postimage=()=>{
  assertRecoveryNotStopped();
  const snapshotFile=path.join(backup,'SNAPSHOT.json');direct(snapshotFile);
  const snapshot=load(snapshotFile),state=readRefreshPreimage(),m=state.m;
  if(authRequested){
   const priorFile=path.join(backup,'INSTALL.json');direct(priorFile);const bytes=fs.readFileSync(priorFile);
   if(hash(bytes)!==a.preimageManifestSha256||!verifyLateSharedAuthEvidence({approval:a,installed:m,prior:JSON.parse(bytes),snapshot,readDigest:rel=>digestAt(control,rel),readBackupDigest:rel=>digestAt(path.join(backup,'shared-auth'),rel),hash}))return false;
  }else if(!authPreimage(m))return false;
  if(JSON.stringify(snapshot.approval)!==JSON.stringify(a)||m.approvedTargetSourceSha!==a.sourceSha||
   state.sourceSha256!==a.files['tools/runner-watchdog.mjs'])return false;
  const bundle=readInstalledBundlePreimage(m,independentCasFiles);
  const expected={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasFiles.map(p=>({path:p,sha256:a.files[p]}))};
  if(!samePinnedFiles(bundle.files,Object.fromEntries(expected.files.map(x=>[x.path,x.sha256])),independentCasFiles)||
   bundle.manifestSha256!==hash(JSON.stringify(expected))||JSON.stringify(m.independentCasPolicy.bundleManifest)!==JSON.stringify(expected)||
   m.independentCasPolicy.receiptPathAclSha256!==a.receiptPathAclSha256||
   JSON.stringify(m.independentControllerPolicy)!==JSON.stringify(a.independentControllerPolicy)||
   JSON.stringify(m.externalRuntimeManifestPins)!==JSON.stringify(a.externalRuntimeManifestPins))return false;
  const expectedProtection={...snapshot.protectedState};
  if(reconciled?.writerConfigSuccessor){
   const proof=writerConfigSuccessorEvidence(snapshot,reconciled.writerConfigSuccessor.requestId,journal.at);
   if(JSON.stringify(proof)!==JSON.stringify(reconciled.writerConfigSuccessor))return false;
   expectedProtection['E:/ZGmini/data/pc-writer/config.json']=proof.afterSha256;
  }
  if(readTrustedReceiptAclDigest().sha256!==a.receiptPathAclSha256||JSON.stringify(protection())!==JSON.stringify(expectedProtection))return false;
  const current=load(home+'/receiver/owner.json');
  if(!snapshot.oldOwner?.nonce||current.pid===snapshot.oldOwner.pid||current.nonce===snapshot.oldOwner.nonce||
   !activationReady(load(home+'/STATUS.json'),current.pid,false))return false;
  witness('ATTEST',current.pid);assertCurrentRefreshExternalPins(a);
  checkpointVerified=verifyCasPostreleaseCheckpoint({checkpoint,ownerSha256:hash(raw),approval:a,journal,
   manifestSha256:state.manifestSha256,snapshotSha256:hash(fs.readFileSync(snapshotFile)),currentOwner:current});
  const fresh=load(home+'/receiver/owner.json');
  return fresh.pid===current.pid&&fresh.nonce===current.nonce&&activationReady(load(home+'/STATUS.json'),fresh.pid,false)&&
   readRefreshPreimage().manifestSha256===state.manifestSha256;
 };
 const verify=()=>{
  need(fs.readFileSync(ownerFile).equals(raw)&&alive(owner.pid)===false&&leaseAbsent(),'INSTALL_WATCHDOG_TRANSITION_RECOVERY_UNVERIFIED');
  const equal=(x,y)=>x===null||y===null?x===y:x.equals(y);
  need(equal(optionalBytes(journalFile),journalBytes)&&equal(optionalBytes(reconciledFile),reconciledBytes)&&
   equal(optionalBytes(checkpointFile),checkpointBytes),'INSTALL_WATCHDOG_TRANSITION_JOURNAL_DRIFT');
  const preimageVerified=(journal===null||journal.status==='ROLLED_BACK')&&preimage();
  checkpointVerified=false;
  const postimageVerified=['PASS','STATE_UNKNOWN','RUNNING'].includes(journal?.status)&&postimage();
  return selectWatchdogCasTransitionRecovery({owner,approval:a,approvalSha256:approvalDigest,ownerAlive:alive(owner.pid),
   leaseAbsent:leaseAbsent(),journal,backupAbsent:absent(backup),preimageVerified,postimageVerified,reconciled,checkpointVerified});
 };
 const mode=verify();need(mode&&verify()===mode,'INSTALL_WATCHDOG_TRANSITION_RECOVERY_UNVERIFIED');
 if(automaticReady2)need(mode==='POSTRELEASE_READBACK','INSTALL_READY2_AUTO_SCOPE_INVALID');
 if(mode==='PRECLAIM_NO_EFFECT'){
  // Mark the original request consumed before freeing the shared resource.
  // An existing bound lease receipt is preserved; this second proof is
  // independent of the lease and covers the no-lease crash path too.
  const consumed=path.join(area,'cas-no-effect-'+id+'.json'),proof=Buffer.from(JSON.stringify({
   schema:'ZGMINI_CAS_NO_EFFECT_V1',requestId:id,sourceSha:a.sourceSha,approvalSha256:approvalDigest,transitionOwnerSha256:hash(raw)})+'\n');
  if(!fs.existsSync(consumed)){const fd=fs.openSync(consumed,'wx');try{fs.writeFileSync(fd,proof);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
  direct(consumed);need(fs.readFileSync(consumed).equals(proof)&&verify()===mode,'INSTALL_CAS_PRECLAIM_RECEIPT_DRIFT');
 }
 if(automaticReady2){
  const proof={schema:'ZGMINI_READY2_RECOVERY_PROOF_V1',requestId:id,sourceSha:a.sourceSha,approvalSha256:approvalDigest,ownerSha256:hash(raw),ownerNonce:owner.nonce,journalSha256:hash(journalBytes),checkpointSha256:hash(checkpointBytes),mode,at:checkpoint.at};
  publishReady2RecoveryProof(backup,proof);
  need(verify()===mode,'INSTALL_READY2_PROOF_DRIFT');
 }
 archiveWatchdogCasTransition(home,raw);
 return {schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_RECOVERY_V1',status:'PASS',code:'INSTALL_WATCHDOG_TRANSITION_ARCHIVED',
  requestId:id,sourceSha:a.sourceSha,mode,ownerSha256:hash(raw),originalJournalPreserved:true,
  installReexecuted:false,rotationReexecuted:false,at:new Date().toISOString()};
}
// Shared file effects; the production entry retains all host and lease checks.
export function backupProtectedAuthFiles({authPlan,readAuthDigest,authBackupDigest,verifyAuth,control,backup,io=fs,checkPath=direct}){
  if(authPlan){
   for(const e of authPlan.entries){
    need(readAuthDigest(e.path)===e.before,'INSTALL_SHARED_AUTH_BACKUP_DRIFT');
    if(e.before===null)continue;
    const bytes=io.readFileSync(path.join(control,e.path)),target=path.join(backup,'shared-auth',e.path);
    need(hash(bytes)===e.before,'INSTALL_SHARED_AUTH_BACKUP_DRIFT');
    io.mkdirSync(path.dirname(target),{recursive:true});checkPath(path.dirname(target),true);
    io.writeFileSync(target,bytes,{flag:'wx'});
    need(authBackupDigest(e.path)===e.before,'INSTALL_SHARED_AUTH_BACKUP_MISMATCH');
   }
   need(verifyAuth('PREIMAGE'),'INSTALL_SHARED_AUTH_PREIMAGE_DRIFT');
  }

}
export function stageCasDestination({d,tmp,previousBytes,transition,written,io=fs}){
 let createdTemp=false;
   try{
    if(previousBytes!==null){
     io.copyFileSync(d.file,tmp,io.constants.COPYFILE_EXCL);createdTemp=true;
     need(io.readFileSync(tmp).equals(previousBytes),'INSTALL_TEMP_PREIMAGE_COPY_MISMATCH');
    }else{io.writeFileSync(tmp,'',{flag:'wx'});createdTemp=true;}
    io.writeFileSync(tmp,d.bytes);
    need(hash(io.readFileSync(tmp))===hash(d.bytes),'INSTALL_STAGED_BYTES_MISMATCH');
    transition.assertOwned();
    io.renameSync(tmp,d.file);createdTemp=false;
    written.push({...d,previousBytes});
   }catch(e){
    if(createdTemp){try{const ts=io.lstatSync(tmp);if(ts.isFile()&&!ts.isSymbolicLink()&&ts.nlink===1)io.unlinkSync(tmp);}catch(cleanup){if(cleanup?.code!=='ENOENT')throw cleanup;}}
    throw e;
   }
}
export function rollbackCasDestinations({written,transition,requestId,io=fs}){
   for(const d of written.reverse()){
    transition.assertOwned();
    need(io.readFileSync(d.file).equals(d.bytes),'INSTALL_ROLLBACK_CAS_MISMATCH');
    if(d.previousBytes){
     const rollbackTmp=d.file+'.'+requestId+'.rollback.tmp';
     io.writeFileSync(rollbackTmp,d.previousBytes,{flag:'wx'});
     need(io.readFileSync(rollbackTmp).equals(d.previousBytes),'INSTALL_ROLLBACK_STAGE_MISMATCH');
     io.renameSync(rollbackTmp,d.file);
     need(io.readFileSync(d.file).equals(d.previousBytes),'INSTALL_ROLLBACK_VERIFY_MISMATCH');
    }else io.unlinkSync(d.file);
   }

}

export async function main(args=process.argv.slice(2),candidateEvidence={}){
 const operatorSession=process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME;
 let preflightContext=null;
 if(process.platform==='win32'&&args.length===1&&['--prepare-writer-refresh','--prepare-current-refresh','--observe'].includes(args[0])&&process.env.GITHUB_ACTIONS==='true'){
  try{preflightContext=validateRefreshPreflightEvent({event:load(process.env.GITHUB_EVENT_PATH),env:process.env});}catch{}
 }
 need(process.platform==='win32'&&(operatorSession||preflightContext!==null),'INSTALL_OPERATOR_ONLY');
 need(git(['remote','get-url','origin']).toString().trim().replace(/\.git$/,'')==='https://github.com/ansqhd5774-Choi/zgmini-pc-control','INSTALL_REPO_MISMATCH');
 if(operatorSession&&args.length===2&&args[0]==='--reconcile-prior-admission'&&/^[a-f0-9-]{36}$/.test(args[1]))
  return archiveCompletedPriorAdmission(args[1]);
 if(operatorSession&&args.length===3&&args[0]==='--reconcile-ready2-auto'&&/^[a-f0-9-]{36}$/.test(args[1])&&/^[a-f0-9]{64}$/.test(args[2]))return reconcileWatchdogCasTransition(args[1],args[2],{automaticReady2:true});
 if(operatorSession&&args.length===3&&args[0]==='--reconcile-transition'&&/^[a-f0-9-]{36}$/.test(args[1])&&/^[a-f0-9]{64}$/.test(args[2]))return reconcileWatchdogCasTransition(args[1],args[2]);
 if(operatorSession&&args.length===3&&args[0]==='--reconcile-auto'&&/^[a-f0-9-]{36}$/.test(args[1])&&/^[a-f0-9]{64}$/.test(args[2]))return reconcileLateInstall(args[1],null,{automatic:true,manifestSha256:args[2]});
 if(operatorSession&&args.length===2&&args[0]==='--reconcile'&&/^[a-f0-9-]{36}$/.test(args[1]))return reconcileLateInstall(args[1]);
 if(operatorSession&&args.length===4&&args[0]==='--reconcile'&&args[2]==='--writer-successor'&&[args[1],args[3]].every(x=>/^[a-f0-9-]{36}$/.test(x)))return reconcileLateInstall(args[1],args[3]);
 if(args.length===1&&args[0]==='--observe'){
  need(operatorSession||preflightContext?.operation==='independent-cas-read-only-observation','INSTALL_OPERATOR_ONLY');
  const observation=await observeReadOnly(preflightContext?.targetRequestId??null);
  return preflightContext?{...observation,expectedRunnerName:preflightContext.runnerName,
   preflightRequestId:preflightContext.requestId,preflightIssueNumber:preflightContext.issueNumber}:observation;
 }
 if(args.length===1&&args[0]==='--prepare-writer-refresh')
  need(operatorSession||preflightContext?.operation==='writer-bundle-refresh-preimage-readonly','INSTALL_OPERATOR_ONLY');
 if(args.length===1&&args[0]==='--prepare-current-refresh')
  need(operatorSession||preflightContext?.operation==='current-bundle-refresh-preimage-readonly','INSTALL_OPERATOR_ONLY');
 if(args.length===1&&args[0]==='--prepare'){
  const state=ready();
  for(const p of [control+'/tools',receipts]){if(!fs.existsSync(p))fs.mkdirSync(p);direct(p,true);}
  const acl=readTrustedReceiptAclDigest();need(acl.status==='OBSERVED','INSTALL_ACL_UNAVAILABLE');
  return {status:'PREPARED',receiptPathAclSha256:acl.sha256,preimageManifestSha256:state.manifestSha256,preimageSourceSha256:state.sourceSha256,externalRuntimeManifestPins:readExternalRuntimeManifestPins(),receiptDirectoryPrepared:true,aclWrites:0};
 }
 if(args.length===1&&['--prepare-upgrade','--prepare-writer-upgrade','--prepare-writer-refresh','--prepare-current-refresh'].includes(args[0])){
  const writer=args[0]==='--prepare-writer-upgrade';
  const refresh=args[0]==='--prepare-writer-refresh',current=args[0]==='--prepare-current-refresh';
  const files=current?independentCasFiles:refresh?currentWriterCasFiles:writer?priorWriterCasFiles:legacyIndependentCasFiles;
  if(current)await waitForRuntimeReady();
  const approvedTaskPreimages=current?preflightStage('INSTALL_TASK_PREIMAGE_READ_FAILED',()=>readCurrentRefreshTaskPreimages()):undefined;
  const state=current?ready(approvedTaskPreimages):refresh?readRefreshPreimage():ready(),preimage=preflightStage('INSTALL_BUNDLE_PREIMAGE_READ_FAILED',()=>readInstalledBundlePreimage(state.m,files));
  const acl=readTrustedReceiptAclDigest();need(acl.status==='OBSERVED'&&acl.sha256===state.m.independentCasPolicy.receiptPathAclSha256,'INSTALL_ACL_PIN_MISMATCH');
  if(refresh||current){
   const finalState=readRefreshPreimage();
   need(finalState.manifestSha256===state.manifestSha256&&finalState.sourceSha256===state.sourceSha256,'INSTALL_PREIMAGE_DRIFT');
  }
  const externalRuntimeManifestPins=readExternalRuntimeManifestPins();
  const maintenancePreimage=current?collectMaintenancePreimage({pins:externalRuntimeManifestPins}):undefined;
  const sharedOpsAuthPreimageFiles=current?collectSharedOpsAuthPreimage(control,state.m,undefined,{expand:preflightContext?.expand===true}):undefined;
  if(current){const finalState=readRefreshPreimage();need(finalState.manifestSha256===state.manifestSha256&&finalState.sourceSha256===state.sourceSha256,'INSTALL_PREIMAGE_DRIFT');}
  return {status:'UPGRADE_PREPARED',mode:current?'REFRESH_19_TO_19_CAS':refresh?'UPGRADE_16_TO_19_CAS_WITH_WRITER_A':writer?'UPGRADE_11_TO_16_WRITER_A':'UPGRADE_10_TO_11',
   receiptPathAclSha256:acl.sha256,
   preimageManifestSha256:state.manifestSha256,preimageSourceSha256:state.sourceSha256,
   preimageBundleManifestSha256:preimage.manifestSha256,preimageBundleFiles:preimage.files,
   externalRuntimeManifestPins,
   ...(current?{maintenancePreimage,sharedOpsAuthPreimageFiles}:{}),
   installedModuleCount:files.length,
   expectedRunnerName:preflightContext?.runnerName??null,
   preflightRequestId:preflightContext?.requestId??null,
   preflightIssueNumber:preflightContext?.issueNumber??null,
   sourceSha:git(['rev-parse','HEAD']).toString().trim(),
   expectedNewModules:current?[]:refresh||writer?deploymentAdditions(files):['tools/independent-controller-b-observation.mjs'],
   newModulePresent:false,aclWrites:0};
 }
 need(args.length===2&&args[0]==='--apply'&&/^[a-f0-9-]{36}$/.test(args[1]),'INSTALL_ARGS_DENIED');
 const manifestFile=path.join(repo,'approvals/independent-cas-activations',args[1]+'.json');
 const remotePin=process.env.ZGMINI_WATCHDOG_REFRESH_MANIFEST_SHA256;
 if(remotePin!==undefined)direct(manifestFile);
 const manifestBytes=fs.readFileSync(manifestFile);
 if(remotePin!==undefined)need(/^[a-f0-9]{64}$/.test(remotePin)&&hash(manifestBytes)===remotePin,
  'INSTALL_REMOTE_MANIFEST_HASH_MISMATCH');
 const a=validateInstallApproval(JSON.parse(manifestBytes.toString('utf8')));
 need(a.requestId===args[1],'INSTALL_REQUEST_MISMATCH');
 git(['merge-base','--is-ancestor',a.sourceSha,'HEAD']);
 verifyApprovedSourceFiles(a,git);
 if(a.mode==='REFRESH_19_TO_19_CAS')await waitForRuntimeReady();
 const before=ready(a.approvedTaskPreimages);direct(receipts,true);direct(control+'/tools',true);
 const liveExternalRuntimePins=readExternalRuntimeManifestPins();
 if(Object.hasOwn(a,'independentControllerPolicy'))need(JSON.stringify(liveExternalRuntimePins)===JSON.stringify(a.externalRuntimeManifestPins),'INSTALL_EXTERNAL_RUNTIME_PREIMAGE_MISMATCH');
 const upgrading=a.mode!==undefined,writer=a.mode==='UPGRADE_11_TO_16_WRITER_A',
  writerRefresh=['UPGRADE_16_TO_16_WRITER_A','UPGRADE_16_TO_19_CAS_WITH_WRITER_A'].includes(a.mode),
  currentRefresh=a.mode==='REFRESH_19_TO_19_CAS';
 need(!upgrading||writer||writerRefresh||currentRefresh||independentCasFiles.length===11,'INSTALL_RETIRED_UPGRADE_SOURCE');
 const prior=currentRefresh?independentCasFiles:writerRefresh?currentWriterCasFiles:writer?priorWriterCasFiles:legacyIndependentCasFiles;
 const upgradePreimage=upgrading?readInstalledBundlePreimage(before.m,prior):null;
 if(upgrading)need(upgradePreimage.manifestSha256===a.preimageBundleManifestSha256&&
  samePinnedFiles(upgradePreimage.files,a.preimageBundleFiles,prior),'INSTALL_UPGRADE_PREIMAGE_CAS_MISMATCH');
 need(hash(fs.readFileSync(install))===a.preimageManifestSha256&&before.m.sha256===a.preimageSourceSha256,'INSTALL_CAS_MISMATCH');
 need(readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256,'INSTALL_ACL_PIN_MISMATCH');
 const bundleManifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasFiles.map(p=>({path:p,sha256:a.files[p]}))};
 const policy={schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,ownerId:327938088,bundleManifest,bundleManifestSha256:hash(JSON.stringify(bundleManifest)),receiptPathAclSha256:a.receiptPathAclSha256};
 if(Object.hasOwn(a,'independentControllerPolicy'))need(independentControllerEnabled(a),'INSTALL_EXECUTION_POLICY_INVALID');
 const authRequested=sharedOpsAuthFiles.some(p=>Object.hasOwn(a.files,p));
 need(authRequested||before.m.sharedOpsAuthManifest===undefined&&before.m.sharedOpsAuthManifestSha256===undefined,'INSTALL_SHARED_AUTH_DOWNGRADE_DENIED');
 const readAuthDigest=rel=>readProtectedAuthDigest(control,rel);
 const authPlan=authRequested?planSharedOpsAuthInstall({approval:a,installed:before.m,readDigest:readAuthDigest,hash}):null;
 const next={...before.m,...(authPlan?{sharedOpsAuthManifest:authPlan.manifest,sharedOpsAuthManifestSha256:authPlan.manifestSha256}:{}),...(a.independentControllerPolicy?{independentControllerPolicy,externalRuntimeManifestPins:a.externalRuntimeManifestPins}:{}),sha256:a.files['tools/runner-watchdog.mjs'],approvedTargetSourceSha:a.sourceSha,upgradedAt:new Date().toISOString(),independentCasPolicy:policy};
 const destinations=independentCasFiles.map(rel=>({rel,file:path.join(control,rel),bytes:source(a.sourceSha,rel)}));
 destinations.push({rel:'watchdog/runner-watchdog.mjs',file:script,bytes:source(a.sourceSha,'tools/runner-watchdog.mjs')},{rel:'watchdog/INSTALL.json',file:install,bytes:Buffer.from(JSON.stringify(next,null,2)+'\n')});
 // Existing ten-module files may be replaced only after exact preimage CAS.
 if(!upgrading)for(const d of destinations.slice(0,-2))need(!fs.existsSync(d.file),'INSTALL_BUNDLE_ALREADY_EXISTS');
 else for(const d of destinations.slice(0,-2)){
  if(prior.includes(d.rel))need(fs.existsSync(d.file)&&hash(fs.readFileSync(d.file))===upgradePreimage.files[d.rel],'INSTALL_UPGRADE_FILE_DRIFT');
  else need(!fs.existsSync(d.file),'INSTALL_UPGRADE_NEW_MODULE_ALREADY_EXISTS');
 }
 const authBackupDigest=rel=>{
  const file=path.join(backup,'shared-auth',rel);
  try{fs.lstatSync(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}
  direct(file);return hash(fs.readFileSync(file));
 };
 const verifyAuth=phase=>!authPlan||verifySharedOpsAuthRecovery({plan:authPlan,readDigest:readAuthDigest,readBackupDigest:authBackupDigest,phase});
 const authEntries=new Map(authPlan?.entries.map(e=>[e.path,e])??[]);
 // Protected auth activation uses the existing CAS and late recovery contracts.
 need(!authPlan||currentRefresh,'INSTALL_SHARED_AUTH_MODE_INVALID');
 const journal=home+'/independent-cas-install-'+a.requestId+'.json',backup=home+'/backups/independent-cas-'+a.requestId;
 need(!fs.existsSync(journal)&&!fs.existsSync(backup)&&!fs.existsSync(home+'/recovery-lane-install/cas-preclaim-'+a.requestId+'.json')&&
  !fs.existsSync(home+'/recovery-lane-install/cas-no-effect-'+a.requestId+'.json'),'INSTALL_REQUEST_CONSUMED');
 // Existing recovery installers already contend on this same atomic name.
 // Acquire before the existing Controller lease and before any effect claim.
 const transition=acquireWatchdogCasTransition(home,{requestId:a.requestId,targetSourceSha:a.sourceSha,approvalSha256:hash(manifestBytes)});
 let lock;
 try{
  transition.assertOwned();
  need(hash(fs.readFileSync(install))===a.preimageManifestSha256&&hash(fs.readFileSync(script))===a.preimageSourceSha256,'INSTALL_CAS_MISMATCH');
  lock=acquireBoundCasMaintenanceLease(maint,{requestId:a.requestId,sourceSha:a.sourceSha,transitionOwnerSha256:transition.ownerSha256,approvalSha256:hash(manifestBytes)});
 }catch(e){
  // Only known pre-effect rejections permit releasing the outer claim.
  // An uncertain lease publication must retain the transition for readback.
  if(['INSTALL_CAS_MISMATCH','MAINTENANCE_LOCK_BUSY_OR_RECOVERY_REQUIRED'].includes(e?.code))transition.release();
  throw e;
 }
 let stage='CLAIMED',rotated=false,lockReleased=false;
 const written=[];
 const record=(status,code)=>{const result={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:a.requestId,status,code,stage,sourceSha:a.sourceSha,at:new Date().toISOString()};fs.writeFileSync(journal,JSON.stringify(result,null,2)+'\n');return result;};
 try{
  transition.assertOwned();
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
  backupProtectedAuthFiles({authPlan,readAuthDigest,authBackupDigest,verifyAuth,control,backup});
  fs.writeFileSync(backup+'/SNAPSHOT.json',JSON.stringify({approval:a,protectedState:before.protectedState,oldOwner:before.owner,...(authPlan?{sharedOpsAuthPlan:authPlan,sharedOpsAuthPreimage:before.m.sharedOpsAuthManifest??null}:{})},null,2)+'\n',{flag:'wx'});
  stage='BACKUP_VERIFIED';
  assertCurrentRefreshExternalPins(a);
  need(hash(fs.readFileSync(install))===a.preimageManifestSha256&&hash(fs.readFileSync(script))===a.preimageSourceSha256&&readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256,'INSTALL_PREWRITE_CAS_MISMATCH');
  if(upgrading){const latest=readInstalledBundlePreimage(load(install),prior);need(latest.manifestSha256===a.preimageBundleManifestSha256&&samePinnedFiles(latest.files,a.preimageBundleFiles,prior),'INSTALL_PREWRITE_BUNDLE_CAS_MISMATCH');}
  need(verifyAuth('PREIMAGE'),'INSTALL_SHARED_AUTH_PREWRITE_DRIFT');
  if(authPlan)destinations.splice(destinations.length-2,0,...authPlan.entries.map(e=>({rel:e.path,file:path.join(control,e.path),bytes:source(a.sourceSha,e.path)})));
  for(const d of destinations){
   transition.assertOwned();
   const authEntry=authEntries.get(d.rel);
   if(authEntry){
    need(readAuthDigest(d.rel)===authEntry.before&&hash(d.bytes)===authEntry.after,'INSTALL_SHARED_AUTH_DESTINATION_DRIFT');
    if(authEntry.action==='KEEP')continue;
   }
   // The only added directory is the fixed, hash-pinned read-only snapshot.
   if(d.rel.startsWith('tools/independent-writer/')){
    const dir=path.join(control,'tools/independent-writer');
    if(!fs.existsSync(dir))fs.mkdirSync(dir);direct(dir,true);
   }
   const tmp=d.file+'.'+a.requestId+'.tmp';
   let previousBytes=null,st=null;
   try{st=fs.lstatSync(d.file);}catch(e){if(e?.code!=='ENOENT')throw e;}
   if(st){
    need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1,'INSTALL_DESTINATION_UNTRUSTED');
    previousBytes=fs.readFileSync(d.file);
    if(d.file===script)need(hash(previousBytes)===a.preimageSourceSha256,'INSTALL_DESTINATION_CAS_MISMATCH');
    else if(d.file===install)need(hash(previousBytes)===a.preimageManifestSha256,'INSTALL_DESTINATION_CAS_MISMATCH');
    else if(authEntry)need(hash(previousBytes)===authEntry.before,'INSTALL_SHARED_AUTH_DESTINATION_DRIFT');
    else if(upgrading&&prior.includes(d.rel))
     need(hash(previousBytes)===a.preimageBundleFiles[d.rel],'INSTALL_DESTINATION_CAS_MISMATCH');
    else fail(upgrading?'INSTALL_UPGRADE_NEW_MODULE_ALREADY_EXISTS':'INSTALL_BUNDLE_ALREADY_EXISTS');
   }else need(authEntry?authEntry.before===null:!upgrading||!prior.includes(d.rel),'INSTALL_UPGRADE_PREIMAGE_MISSING');
   // Same verified bytes need no replacement in a 19-to-19 refresh.
   // Postcheck still covers the complete 19-file manifest and Watchdog.
   if(currentRefresh&&previousBytes!==null&&previousBytes.equals(d.bytes))continue;
   stageCasDestination({d,tmp,previousBytes,transition,written});
  }
  need(verifyAuth('POSTIMAGE'),'INSTALL_SHARED_AUTH_POSTIMAGE_DRIFT');
  stage='STAGED';
  need(JSON.stringify(protection())===JSON.stringify(before.protectedState),'INSTALL_PROTECTION_DRIFT');
  transition.assertOwned();witness('PROBE',before.owner.pid);
  // Exactly one bounded, already existing Guardian-owned process rotation.
  rotated=true;stage='ROTATION_REQUESTED';record('RUNNING','INSTALL_GUARDIAN_ROTATION_REQUESTED');
  transition.assertOwned();witness('ACTIVATE',before.owner.pid);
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
     need(verifyAuth('POSTIMAGE'),'INSTALL_SHARED_AUTH_POSTCHECK_DRIFT');
     assertCurrentRefreshExternalPins(a);
      stage='READY2_AND_POSTCHECK_VERIFIED';
     transition.assertOwned();
     const checkpoint={schema:'ZGMINI_WATCHDOG_CAS_POSTCHECK_V1',requestId:a.requestId,sourceSha:a.sourceSha,
      transitionOwnerSha256:transition.ownerSha256,manifestSha256:hash(fs.readFileSync(install)),
      snapshotSha256:hash(fs.readFileSync(backup+'/SNAPSHOT.json')),newPid:owner.pid,newNonce:owner.nonce,at:new Date().toISOString()};
     const checkpointFile=backup+'/POSTCHECK.json',checkpointBytes=Buffer.from(JSON.stringify(checkpoint)+'\n');
     const checkpointFd=fs.openSync(checkpointFile,'wx');
     try{fs.writeFileSync(checkpointFd,checkpointBytes);fs.fsyncSync(checkpointFd);}finally{fs.closeSync(checkpointFd);}
     need(fs.readFileSync(checkpointFile).equals(checkpointBytes),'INSTALL_POSTCHECK_CHECKPOINT_DRIFT');
     record('RUNNING','INSTALL_POSTCHECK_VERIFIED_BEFORE_RELEASE');
     transition.assertOwned();lock.release();lockReleased=true;
     for(let k=0;k<35;k++){
      const live=load(home+'/STATUS.json'),current=load(home+'/receiver/owner.json');
      need(current.pid===owner.pid&&current.nonce===owner.nonce,'INSTALL_POSTRELEASE_OWNER_CHANGED');
      if(activationReady(live,owner.pid,false)){
       witness('ATTEST',owner.pid);
       need(readTrustedReceiptAclDigest().sha256===a.receiptPathAclSha256&&JSON.stringify(protection())===JSON.stringify(before.protectedState),'INSTALL_POSTRELEASE_DRIFT');
       for(const d of destinations){direct(d.file);need(fs.readFileSync(d.file).equals(d.bytes),'INSTALL_POSTRELEASE_BYTES_MISMATCH');}
       need(verifyAuth('POSTIMAGE'),'INSTALL_SHARED_AUTH_POSTRELEASE_DRIFT');
       transition.assertOwned();
       stage='HEALTHY_AFTER_RELEASE';const result=record('PASS','INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED');
       return finishWatchdogCasTransition(result,transition);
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
   transition.assertOwned();
   rollbackCasDestinations({written,transition,requestId:a.requestId});
   if(authPlan&&stage!=='CLAIMED')need(verifyAuth('PREIMAGE'),'INSTALL_SHARED_AUTH_ROLLBACK_UNVERIFIED');
   lock.release();const result=record('ROLLED_BACK',e.code??'INSTALL_PREACTIVATION_FAILED');return finishWatchdogCasTransition(result,transition);
  }
  if(!lockReleased)lock.holdForRecovery();
  return record('STATE_UNKNOWN',e.code??'INSTALL_ACTIVATION_UNVERIFIED');
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const r=await main();console.log(JSON.stringify(r));if(!['PASS','PREPARED','UPGRADE_PREPARED','COMPLETE','INCOMPLETE'].includes(r.status))process.exitCode=1;}
 catch(e){console.log(JSON.stringify({status:'BLOCKED',code:e.code??'INSTALL_ENVIRONMENT_ERROR',...(Array.isArray(e.details?.activeMarkers)?{activeMarkers:e.details.activeMarkers}:{}),...(e.details?.controllerInstallLease?{controllerInstallLease:e.details.controllerInstallLease}:{})}));process.exitCode=1;}
}
