// Independent Windows B bootstrap. Touches only Watchdog source/manifest and
// recovery module; never borrows or removes the interrupted installation lease.
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const home='E:/ZGmini/automation/pc-watchdog',maintenance='E:/ZGmini/automation/pc-maintenance';
const repository='ansqhd5774-Choi/zgmini-pc-control';
const repo=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};
const read=p=>JSON.parse(fs.readFileSync(p));
const alive=p=>{try{process.kill(p,0);return true;}catch(e){if(e.code==='ESRCH')return false;throw e;}};
const cmd=(bin,args,options={})=>execFileSync(bin,args,{windowsHide:true,encoding:'utf8',maxBuffer:4000000,timeout:30000,...options});
const git=args=>cmd('git',args,{cwd:repo,encoding:null});
const files=['tools/runner-watchdog.mjs','tools/independent-recovery-lane.mjs','tools/install-recovery-lane.mjs','tools/install-runner-watchdog.mjs','tools/public-controller-tree-readonly.mjs','watchdog-b/guardian-rotate.vbs'];
function direct(p,isDir=false){
 for(let q=path.resolve(p);;q=path.dirname(q)){
  const s=fs.lstatSync(q);need(!s.isSymbolicLink()&&(q===path.resolve(p)&&!isDir?s.isFile()&&s.nlink===1:s.isDirectory()),'RECOVERY_INSTALL_PATH_UNSAFE');
  if(path.dirname(q)===q)break;
 }
}
// PowerShell 7 callers export a PSModulePath incompatible with Windows PowerShell 5.
// Scope the builtin-module path to this read-only child, never change machine policy.
const acl=p=>cmd('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; (Get-Acl -LiteralPath '"+p+"').Sddl"],
 {env:{...process.env,PSModulePath:path.join(process.env.SystemRoot??'C:/Windows','System32/WindowsPowerShell/v1.0/Modules')}}).trim();
export function verifyBootstrapLease({lease,marker,ledger,ownerAlive,expected,digests}){
 return ownerAlive===false&&lease?.pid===marker?.requestOwnerPid&&lease?.nonce===marker?.nonce&&
  ledger?.requestId===expected?.requestId&&ledger?.status==='RECOVERY_REQUIRED'&&
  ['ownerSha256','markerSha256','ledgerSha256'].every(k=>digests?.[k]===expected?.[k]);
}
export function acquireRecoveryLaneUpdate(area,source){
 const active=path.join(area,'active');fs.mkdirSync(active);
 const nonce=randomUUID();fs.writeFileSync(active+'/owner.json',JSON.stringify({pid:process.pid,nonce,sourceSha:source})+'\n',{flag:'wx'});
 return ()=>{
  need(read(active+'/owner.json').nonce===nonce,'RECOVERY_INSTALL_CLAIM_CHANGED');
  fs.unlinkSync(active+'/owner.json');fs.rmdirSync(active);
 };
}
export async function install(source){
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'RECOVERY_INSTALL_OPERATOR_REQUIRED');
 need(/^[a-f0-9]{40}$/.test(source??''),'RECOVERY_INSTALL_SOURCE_INVALID');
 const rel='approvals/recovery-lanes/'+source+'.json',raw=git(['show','HEAD:'+rel]),spec=JSON.parse(raw);
 const remote=JSON.parse(cmd('gh',['api','repos/'+repository+'/contents/'+rel+'?ref=main']));
 need(Buffer.from(remote.content??'','base64').equals(raw),'RECOVERY_INSTALL_MAIN_SPEC_DRIFT');
 need(spec.schema==='ZGMINI_RECOVERY_LANE_INSTALL_V1'&&spec.sourceSha===source&&
  spec.operation==='WATCHDOG_RECOVERY_LANE_ONLY'&&spec.files&&Object.keys(spec.files).length===files.length,
  'RECOVERY_INSTALL_SPEC_INVALID');
 git(['merge-base','--is-ancestor',source,'HEAD']);
 for(const f of files){direct(path.join(repo,f));need(sha(git(['show',source+':'+f]))===spec.files[f]&&sha(fs.readFileSync(path.join(repo,f)))===spec.files[f],'RECOVERY_INSTALL_SOURCE_DRIFT');}
 direct(home,true);direct(maintenance,true);
 const installedFile=home+'/INSTALL.json',watch=home+'/runner-watchdog.mjs',worker=home+'/independent-recovery-lane.mjs';
 direct(installedFile);direct(watch);
 need(!fs.existsSync(home+'/PAUSE')&&!fs.existsSync(home+'/GUARDIAN_STOP.txt'),'RECOVERY_INSTALL_EXPLICIT_STOP');
 const installedRaw=fs.readFileSync(installedFile),before=JSON.parse(installedRaw),old=fs.readFileSync(watch);
 need(sha(installedRaw)===spec.installedManifestSha256&&sha(old)===spec.installedWatchdogSha256&&sha(old)===before.sha256,'RECOVERY_INSTALL_PREIMAGE_DRIFT');
 for(const [p,h] of Object.entries(read(maintenance+'/MAINTENANCE_INSTALL.json').files)){
  direct(path.join(maintenance,p));need(sha(fs.readFileSync(path.join(maintenance,p)))===h,'RECOVERY_INSTALL_MAINTENANCE_DRIFT');
 }
 need(cmd('cscript.exe',['//NoLogo',maintenance+'/tools/maintenance-ancestry.vbs','OPERATOR',String(process.pid),'0']).trim()==='INDEPENDENT_OPERATOR','RECOVERY_INSTALL_OPERATOR_UNVERIFIED');
 const owner=read(home+'/receiver/owner.json'),helper=path.join(repo,'watchdog-b/guardian-rotate.vbs');
 const cooperative=before.recoveryLane?.cooperativeRotation===true;
 need(alive(owner.pid)&&cmd('cscript.exe',['//NoLogo',helper,cooperative?'ATTEST':'PROBE',String(owner.pid)]).trim()===(cooperative?'WATCHDOG_RUNTIME_ATTESTED':'WATCHDOG_ROTATION_VERIFIED'),
  'RECOVERY_INSTALL_WATCHDOG_ORIGIN_UNVERIFIED');
 const leaseDir=maintenance+'/leases/controller-install';
 function leaseCas(){
  if(!fs.existsSync(leaseDir))return spec.interruptedInstall===null;
  const ownerBytes=fs.readFileSync(leaseDir+'/owner.json'),markerBytes=fs.readFileSync(leaseDir+'/RECOVERY_REQUIRED.json');
  const expected=spec.interruptedInstall;
  need(expected&&/^pc-update-[a-f0-9-]{36}$/.test(expected.requestId),'RECOVERY_INSTALL_LEASE_SPEC_MISSING');
  const ledgerBytes=fs.readFileSync(maintenance+'/ledger/'+expected.requestId+'.json');
  const lease=JSON.parse(ownerBytes);
  return verifyBootstrapLease({lease,marker:JSON.parse(markerBytes),ledger:JSON.parse(ledgerBytes),ownerAlive:alive(lease.pid),expected,
   digests:{ownerSha256:sha(ownerBytes),markerSha256:sha(markerBytes),ledgerSha256:sha(ledgerBytes)}});
 }
 need(leaseCas(),'RECOVERY_INSTALL_LIVE_OR_CHANGED_INSTALL');
 const {protection}=await import('./install-runner-watchdog.mjs');
 const protectedBefore=protection(),sourceAcl=acl(watch),manifestAcl=acl(installedFile);
 const area=home+'/recovery-lane-install';fs.mkdirSync(area,{recursive:true});direct(area,true);
 const claim=area+'/claim-'+source;fs.mkdirSync(claim); // Exclusive, durable B effect claim.
 const record={schema:'ZGMINI_RECOVERY_LANE_INSTALL_RESULT_V1',sourceSha:source,status:'PREPARED',at:new Date().toISOString(),oldPid:owner.pid,
  controllerChanged:false,receiverChanged:false,coreDbD1Writes:0,interruptedLeaseReleased:false,
  sourceMainSpecSha256:sha(raw),protectionSha256:sha(JSON.stringify(protectedBefore)),
  maintenanceManifestSha256:sha(fs.readFileSync(maintenance+'/MAINTENANCE_INSTALL.json'))};
 const save=v=>fs.writeFileSync(claim+'/result.json',JSON.stringify({...record,...v},null,2)+'\n');
 save({});
 fs.writeFileSync(claim+'/watchdog.before.mjs',old,{flag:'wx'});
 fs.writeFileSync(claim+'/install.before.json',installedRaw,{flag:'wx'});
 const oldWorker=fs.existsSync(worker)?fs.readFileSync(worker):null;
 need(oldWorker?sha(oldWorker)===spec.installedRecoveryModuleSha256&&sha(oldWorker)===before.recoveryLane?.sha256:
  spec.installedRecoveryModuleSha256===null,'RECOVERY_INSTALL_MODULE_PREIMAGE_DRIFT');
 if(oldWorker){direct(worker);fs.writeFileSync(claim+'/module.before.mjs',oldWorker,{flag:'wx'});}
 const verifier=home+'/public-controller-tree-readonly.mjs',oldVerifier=fs.existsSync(verifier)?fs.readFileSync(verifier):null;
 need(oldVerifier?sha(oldVerifier)===spec.installedVerifierSha256&&sha(oldVerifier)===before.recoveryLane?.runtimeVerifierSha256:
  spec.installedVerifierSha256===null,'RECOVERY_INSTALL_VERIFIER_PREIMAGE_DRIFT');
 if(oldVerifier){direct(verifier);fs.writeFileSync(claim+'/verifier.before.mjs',oldVerifier,{flag:'wx'});}
 const activeRecovery=maintenance+'/leases/controller-recovery/owner.json';
 need(!fs.existsSync(activeRecovery)||alive(read(activeRecovery).pid)===false,'RECOVERY_INSTALL_RECOVERY_EFFECT_RUNNING');
 const watchStage=home+'/watchdog-'+randomUUID()+'.staged',manifestStage=home+'/install-'+randomUUID()+'.staged',workerStage=home+'/recovery-'+randomUUID()+'.staged';
 fs.copyFileSync(watch,watchStage);fs.copyFileSync(installedFile,manifestStage);
 if(oldWorker)fs.copyFileSync(worker,workerStage);
 else fs.writeFileSync(workerStage,'',{flag:'wx'});
 fs.writeFileSync(workerStage,git(['show',source+':tools/independent-recovery-lane.mjs']));
 fs.writeFileSync(watchStage,git(['show',source+':tools/runner-watchdog.mjs']));
 const next={...before,sha256:spec.files['tools/runner-watchdog.mjs'],approvedTargetSourceSha:source,upgradedAt:new Date().toISOString(),
  recoveryLane:{schema:'ZGMINI_INDEPENDENT_RECOVERY_LANE_V1',sourceSha:source,sha256:spec.files['tools/independent-recovery-lane.mjs'],
   runtimeVerifierSha256:spec.files['tools/public-controller-tree-readonly.mjs'],cooperativeRotation:true}};
 fs.writeFileSync(manifestStage,JSON.stringify(next,null,2)+'\n');
 need(acl(watchStage)===sourceAcl&&acl(manifestStage)===manifestAcl,'RECOVERY_INSTALL_STAGED_ACL_DRIFT');
 need(fs.readFileSync(installedFile).equals(installedRaw)&&sha(fs.readFileSync(watch))===before.sha256&&
  read(home+'/receiver/owner.json').nonce===owner.nonce&&leaseCas()&&JSON.stringify(protection())===JSON.stringify(protectedBefore),
  'RECOVERY_INSTALL_FINAL_CAS_DRIFT');
 const release=acquireRecoveryLaneUpdate(area,source); // Serialize different revisions too.
 // A second prewrite CAS closes the window while acquiring the shared update lane.
 let activationSignalled=false;
 try{
  need(fs.readFileSync(installedFile).equals(installedRaw)&&sha(fs.readFileSync(watch))===before.sha256&&
   (!oldWorker||sha(fs.readFileSync(worker))===spec.installedRecoveryModuleSha256)&&leaseCas(),
   'RECOVERY_INSTALL_PREWRITE_CAS_DRIFT');
  fs.renameSync(workerStage,worker);
  const verifierStage=home+'/verifier-'+randomUUID()+'.staged';
  if(oldVerifier)fs.copyFileSync(verifier,verifierStage);else fs.writeFileSync(verifierStage,'',{flag:'wx'});
  fs.writeFileSync(verifierStage,git(['show',source+':tools/public-controller-tree-readonly.mjs']));fs.renameSync(verifierStage,verifier);
  fs.renameSync(watchStage,watch);fs.renameSync(manifestStage,installedFile);
  save({status:'STAGED'});
  need(sha(fs.readFileSync(watch))===next.sha256&&sha(fs.readFileSync(worker))===next.recoveryLane.sha256&&sha(fs.readFileSync(verifier))===next.recoveryLane.runtimeVerifierSha256&&
   acl(watch)===sourceAcl&&acl(installedFile)===manifestAcl&&leaseCas()&&
   JSON.stringify(protection())===JSON.stringify(protectedBefore),'RECOVERY_INSTALL_POSTWRITE_DRIFT');
  // A timeout here is already an uncertain signal: do not roll back bytes a
  // restarted Guardian may be executing. The durable staged record is retained.
  activationSignalled=true;
  if(cooperative)fs.writeFileSync(home+'/RECOVERY_LANE_ROTATE.json',JSON.stringify({pid:owner.pid,nonce:owner.nonce,installerPid:process.pid,sourceSha:source})+'\n',{flag:'wx'});
  else need(cmd('cscript.exe',['//NoLogo',helper,'ACTIVATE',String(owner.pid)]).trim()==='WATCHDOG_ROTATION_SIGNALLED','RECOVERY_INSTALL_ACTIVATION_UNKNOWN');
  for(let i=0;i<75;i++){
   await new Promise(resolve=>setTimeout(resolve,1000));
   const current=read(home+'/receiver/owner.json'),status=read(home+'/STATUS.json');
   if(current.pid!==owner.pid&&alive(current.pid)&&status.pid===current.pid&&Date.now()-Date.parse(status.at)<45000&&
    fs.existsSync(home+'/INDEPENDENT_RECOVERY_STATUS.json')&&
    read(home+'/INDEPENDENT_RECOVERY_STATUS.json').watchdogPid===current.pid&&
    Number.isSafeInteger(read(home+'/INDEPENDENT_RECOVERY_STATUS.json').pid)&&alive(read(home+'/INDEPENDENT_RECOVERY_STATUS.json').pid)&&
    read(home+'/INDEPENDENT_RECOVERY_STATUS.json').sourceSha===source&&
    read(home+'/INDEPENDENT_RECOVERY_STATUS.json').status==='LISTENING'&&
    Date.now()-Date.parse(read(home+'/INDEPENDENT_RECOVERY_STATUS.json').at)<45000){
    const result={...record,status:'PASS',code:'INDEPENDENT_RECOVERY_LANE_INSTALLED_AND_LISTENING',newPid:current.pid};
    save(result);release();return result;
   }
  }
  throw Object.assign(Error(),{code:'RECOVERY_INSTALL_ACTIVATION_OUTCOME_UNKNOWN'});
 }catch(e){
  let rolledBack=false;
  if(!activationSignalled&&alive(owner.pid)&&read(home+'/receiver/owner.json').nonce===owner.nonce&&
   [before.sha256,next.sha256].includes(sha(fs.readFileSync(watch)))){
   const backWatch=home+'/rollback-'+randomUUID()+'.mjs',backInstall=home+'/rollback-'+randomUUID()+'.json';
   fs.copyFileSync(watch,backWatch);fs.copyFileSync(installedFile,backInstall);
   fs.writeFileSync(backWatch,old);fs.writeFileSync(backInstall,installedRaw);
   fs.renameSync(backWatch,watch);fs.renameSync(backInstall,installedFile);
   if(fs.existsSync(worker)&&sha(fs.readFileSync(worker))===next.recoveryLane.sha256){
    fs.renameSync(worker,claim+'/unused-recovery-module.mjs');
    if(oldWorker)fs.writeFileSync(worker,oldWorker,{flag:'wx'});
   }
   if(fs.existsSync(verifier)&&sha(fs.readFileSync(verifier))===next.recoveryLane.runtimeVerifierSha256){
    fs.renameSync(verifier,claim+'/unused-runtime-verifier.mjs');
    if(oldVerifier)fs.writeFileSync(verifier,oldVerifier,{flag:'wx'});
   }
   rolledBack=sha(fs.readFileSync(watch))===before.sha256&&fs.readFileSync(installedFile).equals(installedRaw)&&
    acl(watch)===sourceAcl&&acl(installedFile)===manifestAcl;
  }
  save({status:rolledBack?'ROLLED_BACK':'RECOVERY_REQUIRED',code:e.code??'RECOVERY_INSTALL_OUTCOME_UNKNOWN'});
  if(rolledBack)release();throw e;
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(await install(process.argv[2])));}catch(e){console.log(JSON.stringify({status:'AUTOMATION_BLOCKED',code:/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'RECOVERY_INSTALL_UNVERIFIED'}));process.exitCode=2;}
}
