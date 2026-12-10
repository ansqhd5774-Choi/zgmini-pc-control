// Independent Windows B bootstrap. Touches only Watchdog source/manifest and
// recovery module. Legacy interrupted leases remain untouched; an explicitly
// bound Watchdog CAS transaction may be finalized by its original verifier
// before any update bytes are written.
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
// Optional, fixed Observer effect. No new requirement for existing update manifests.
export function observerRecoveryInstallFields(before,spec){
 if(!Object.hasOwn(spec,'observerRecovery'))return {};
 const p=spec.observerRecovery;
 need(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===2&&
  Object.hasOwn(p,'enabled')&&typeof p.enabled==='boolean'&&p.workflowId===420165650,
  'RECOVERY_INSTALL_OBSERVER_SCOPE_INVALID');
 return {observerRecovery:{enabled:p.enabled,workflowId:420165650}};
}
export function verifyBootstrapLease({lease,marker,ledger,ownerAlive,expected,digests}){
 return ownerAlive===false&&lease?.pid===marker?.requestOwnerPid&&lease?.nonce===marker?.nonce&&
  ledger?.requestId===expected?.requestId&&ledger?.status==='RECOVERY_REQUIRED'&&
  ['ownerSha256','markerSha256','ledgerSha256'].every(k=>digests?.[k]===expected?.[k]);
}
// The fixed nonempty archive is the cross-finalizer exclusion. A second
// finalizer must observe the exact old owner, never move a successor.
export function archiveRecoveryLaneUpdate(area,raw){
 const owner=JSON.parse(raw);
 need(Number.isSafeInteger(owner.pid)&&owner.pid>0&&/^[a-f0-9]{40}$/.test(owner.sourceSha??'')&&
  /^[a-f0-9-]{36}$/.test(owner.nonce??''),'RECOVERY_INSTALL_CLAIM_CHANGED');
 const active=path.join(area,'active'),archived=path.join(area,'recovery-released-'+owner.nonce);
 direct(area,true);
 const verify=dir=>{
  direct(dir,true);const file=path.join(dir,'owner.json');direct(file);
  need(fs.readdirSync(dir).length===1&&fs.readFileSync(file).equals(raw),'RECOVERY_INSTALL_CLAIM_CHANGED');
 };
 if(fs.existsSync(archived)){verify(archived);return;}
 verify(active);
 try{fs.renameSync(active,archived);}catch(e){if(!fs.existsSync(archived))throw e;}
 verify(archived);
}
// The activation has already been proven and its terminal receipt stored.
// A release error is independent evidence, not an activation failure.
export function finishRecoveryInstall(result,release){
 need(result?.status==='PASS','RECOVERY_INSTALL_TERMINAL_REQUIRED');
 try{release();return {...result,watchdogTransitionRelease:'VERIFIED'};}
 catch{return {...result,watchdogTransitionRelease:'UNVERIFIED',watchdogTransitionReleaseCode:'RECOVERY_INSTALL_CLAIM_RELEASE_UNVERIFIED'};}
}
// Complete receipts are published as a nonempty directory. Unlike a file
// rename on Windows, directory rename cannot replace a competing destination.
// The legacy flat receipt remains read-only and is never overwritten.
export function preserveResumedRecoveryResult(file,result){
 need(result?.status==='PASS'&&result.code==='RECOVERY_INSTALL_STAGED_ACTIVATION_RESUMED','RECOVERY_INSTALL_TERMINAL_REQUIRED');
 const dir=file.replace(/\.json$/,''),published=path.join(dir,'receipt.json');
 need(dir!==file,'RECOVERY_INSTALL_RESUME_RECEIPT_DRIFT');
 const validate=existing=>{
  const keys=['schema','sourceSha','sourceMainSpecSha256','oldPid','maintenanceManifestSha256','protectionSha256'];
  need(existing.status==='PASS'&&keys.every(k=>existing[k]===result[k])&&
   ((existing.code==='RECOVERY_INSTALL_COMPLETED_STATE_VERIFIED_AFTER_INTERRUPTION'&&
     (!Object.hasOwn(existing,'newPid')||existing.newPid===result.newPid))||
    (existing.code===result.code&&existing.newPid===result.newPid&&existing.reinstalled===false)),
   'RECOVERY_INSTALL_RESUME_RECEIPT_DRIFT');
  return existing;
 };
 const observed=()=>{
  let legacy=null,current=null;
  if(!absentEntry(file)){direct(file);legacy=validate(read(file));}
  if(!absentEntry(dir)){direct(dir,true);direct(published);need(fs.readdirSync(dir).length===1,'RECOVERY_INSTALL_RESUME_RECEIPT_DRIFT');current=validate(read(published));}
  return current??legacy;
 };
 const prior=observed();if(prior)return prior;
 const prepared=dir+'.prepared-'+randomUUID();fs.mkdirSync(prepared);
 const fd=fs.openSync(path.join(prepared,'receipt.json'),'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(result,null,2)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 const concurrent=observed();if(concurrent)return concurrent;
 try{fs.renameSync(prepared,dir);}catch(e){if(absentEntry(dir))throw e;}
 const saved=observed();need(saved,'RECOVERY_INSTALL_RESUME_RECEIPT_DRIFT');return saved;
}
// The original installer alone owns its mutable stage journal. A crash
// during a new write must leave the last complete journal readable.
export function writeRecoveryInstallJournal(file,value){
 const temp=file+'.prepared-'+randomUUID(),fd=fs.openSync(temp,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(value,null,2)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 fs.renameSync(temp,file);
}
// One explicit resume signal attempt per original retained transaction.
// An uncertain attempt remains consumed; never replay a rotation.
export function reserveRecoveryResumeAttempt(claim,ownerRaw){
 direct(claim,true);
 const dir=path.join(claim,'resume-attempt'),prepared=dir+'.prepared-'+randomUUID();
 const proof={schema:'ZGMINI_RECOVERY_RESUME_ATTEMPT_V1',ownerSha256:sha(ownerRaw),pid:process.pid,nonce:randomUUID()};
 need(absentEntry(dir),'RECOVERY_INSTALL_RESUME_ATTEMPT_CONSUMED');
 fs.mkdirSync(prepared);
 const fd=fs.openSync(path.join(prepared,'receipt.json'),'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(proof)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 need(absentEntry(dir),'RECOVERY_INSTALL_RESUME_ATTEMPT_CONSUMED');
 try{fs.renameSync(prepared,dir);}catch(e){if(!absentEntry(dir))need(false,'RECOVERY_INSTALL_RESUME_ATTEMPT_CONSUMED');throw e;}
 direct(path.join(dir,'receipt.json'));need(JSON.stringify(read(path.join(dir,'receipt.json')))===JSON.stringify(proof),'RECOVERY_INSTALL_RESUME_OWNER_CHANGED');
 return proof;
}
export function acquireRecoveryLaneUpdate(area,source,binding=null){
 direct(area,true);
 const active=path.join(area,'active'),nonce=randomUUID();
 const prepared=path.join(area,'.active-prepared-'+nonce);
 const ownerFile=path.join(active,'owner.json');
 const ownerBytes=Buffer.from(JSON.stringify({pid:process.pid,nonce,sourceSha:source,
  ...(binding?{schema:'ZGMINI_RECOVERY_TRANSITION_V1',approvalSha256:binding.approvalSha256,
   watchdogPid:binding.watchdogPid,watchdogNonce:binding.watchdogNonce,
   maintenanceManifestSha256:binding.maintenanceManifestSha256}: {})})+'\n');
 const absent=file=>{try{fs.lstatSync(file);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}};
 const busy=()=>{throw Object.assign(Error('Recovery install transition already held'),{code:'EEXIST',transitionBusy:true});};
 if(!absent(active))busy();
 fs.mkdirSync(prepared);
 const stagedOwner=path.join(prepared,'owner.json');
 const fd=fs.openSync(stagedOwner,'wx');
 try{fs.writeFileSync(fd,ownerBytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 direct(stagedOwner);need(fs.readFileSync(stagedOwner).equals(ownerBytes),'RECOVERY_INSTALL_CLAIM_CHANGED');
 // Operating installer is Windows-only: rename cannot replace an existing
 // directory, including a legacy empty active. Prepared directories are inert.
 if(!absent(active))busy();
 try{fs.renameSync(prepared,active);}catch(e){if(!absent(active))busy();throw e;}
 let released=false;
 const assertOwned=()=>{
  need(!released,'RECOVERY_INSTALL_CLAIM_CHANGED');
  direct(ownerFile);need(fs.readdirSync(active).length===1&&fs.readFileSync(ownerFile).equals(ownerBytes),'RECOVERY_INSTALL_CLAIM_CHANGED');
  return true;
 };
 assertOwned();
 const release=()=>{
  assertOwned();archiveRecoveryLaneUpdate(area,ownerBytes);released=true;
 };
 release.assertOwned=assertOwned;
 return release;
}
// Only contention on the fixed shared name is an admission rejection.
// An unrelated EEXIST (e.g. staging collision) is not a BUSY proof.
export function acquireRecoveryInstallAdmission(area,source,acquire=acquireRecoveryLaneUpdate,binding=null){
 try{return acquire(area,source,binding);}
 catch(e){
  if(e?.code==='EEXIST'&&e.transitionBusy===true)
   throw Object.assign(Error('RECOVERY_INSTALL_TRANSITION_BUSY'),{code:'RECOVERY_INSTALL_TRANSITION_BUSY'});
  throw e;
 }
}
// A dead PID alone is insufficient. Only a new-format owner, exact ordinary
// approval, absent single-use effect claim and independently checked preimage
// permit retirement. Legacy owners and special recovery approvals stay retained.
export function verifyRecoveryPreclaim({owner,spec,approvalSha256,ownerAlive,claimAbsent,leaseAbsent,rotationAbsent,preimageVerified}={}){
 return owner?.schema==='ZGMINI_RECOVERY_TRANSITION_V1'&&
  Number.isSafeInteger(owner.pid)&&owner.pid>0&&/^[a-f0-9-]{36}$/.test(owner.nonce??'')&&
  /^[a-f0-9]{40}$/.test(owner.sourceSha??'')&&/^[a-f0-9]{64}$/.test(approvalSha256??'')&&
  owner.approvalSha256===approvalSha256&&Number.isSafeInteger(owner.watchdogPid)&&owner.watchdogPid>0&&
  typeof owner.watchdogNonce==='string'&&owner.watchdogNonce.length>0&&
  /^[a-f0-9]{64}$/.test(owner.maintenanceManifestSha256??'')&&
  spec?.schema==='ZGMINI_RECOVERY_LANE_INSTALL_V1'&&spec.operation==='WATCHDOG_RECOVERY_LANE_ONLY'&&
  spec.sourceSha===owner.sourceSha&&spec.interruptedInstall===null&&!Object.hasOwn(spec,'preReconcile')&&
  ownerAlive===false&&claimAbsent===true&&leaseAbsent===true&&rotationAbsent===true&&preimageVerified===true;
}
function absentEntry(file){
 try{fs.lstatSync(file);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}
}
export function recoveryPreclaimConsumed(area,source){
 return !absentEntry(path.join(area,'no-effect-'+source));
}
// Publish an immutable consumption proof before dropping the active name.
// On Windows a directory rename never replaces even an empty destination.
export function preserveRecoveryPreclaimConsumption(area,ownerRaw,verify){
 const owner=JSON.parse(ownerRaw);
 need(/^[a-f0-9]{40}$/.test(owner.sourceSha??'')&&verify()===true,'RECOVERY_INSTALL_PRECLAIM_UNVERIFIED');
 const dest=path.join(area,'no-effect-'+owner.sourceSha),file=path.join(dest,'receipt.json');
 const proof=Buffer.from(JSON.stringify({schema:'ZGMINI_RECOVERY_PRECLAIM_CONSUMED_V1',sourceSha:owner.sourceSha,
  approvalSha256:owner.approvalSha256,ownerSha256:sha(ownerRaw)})+'\n');
 const check=()=>{direct(dest,true);direct(file);need(fs.readdirSync(dest).length===1&&fs.readFileSync(file).equals(proof),'RECOVERY_INSTALL_PRECLAIM_RECEIPT_DRIFT');};
 if(absentEntry(dest)){
  const stage=path.join(area,'.no-effect-prepared-'+randomUUID());fs.mkdirSync(stage);
  const fd=fs.openSync(path.join(stage,'receipt.json'),'wx');
  try{fs.writeFileSync(fd,proof);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  need(verify()===true,'RECOVERY_INSTALL_PRECLAIM_UNVERIFIED');
  if(absentEntry(dest)){try{fs.renameSync(stage,dest);}catch(e){if(absentEntry(dest))throw e;}}
 }
 check();need(verify()===true,'RECOVERY_INSTALL_PRECLAIM_UNVERIFIED');
 return JSON.parse(proof);
}
export async function reconcileRecoveryPreclaim(source,approvalDigest){
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&
  /^[a-f0-9]{40}$/.test(source??'')&&/^[a-f0-9]{64}$/.test(approvalDigest??''),'RECOVERY_INSTALL_OPERATOR_REQUIRED');
 const rel='approvals/recovery-lanes/'+source+'.json',raw=git(['show','HEAD:'+rel]),spec=JSON.parse(raw);
 need(sha(raw)===approvalDigest,'RECOVERY_INSTALL_PRECLAIM_APPROVAL_DRIFT');
 const remote=recoveryInstallerAuthenticatedRead('REPO',['repos/'+repository]);
 const viewer=recoveryInstallerAuthenticatedRead('USER',['user']);
 need(remote.id===1442936296&&remote.full_name===repository&&remote.owner?.id===327938088&&
  viewer.id===327938088&&viewer.login==='ansqhd5774-Choi','RECOVERY_INSTALL_PRECLAIM_ORIGIN_UNVERIFIED');
 const approved=JSON.parse(cmd('C:/Program Files/GitHub CLI/gh.exe',['api','repos/'+repository+'/contents/'+rel+'?ref=main']));
 need(approved.type==='file'&&Buffer.from(approved.content??'','base64').equals(raw),'RECOVERY_INSTALL_PRECLAIM_APPROVAL_DRIFT');
 git(['merge-base','--is-ancestor',source,'HEAD']);
 // The recovery operator must execute the exact approved installer closure.
 for(const f of files){direct(path.join(repo,f));need(sha(git(['show',source+':'+f]))===spec.files?.[f]&&
  sha(fs.readFileSync(path.join(repo,f)))===spec.files[f],'RECOVERY_INSTALL_SOURCE_DRIFT');}
 need(recoveryInstallerWmiRead(['//NoLogo',maintenance+'/tools/maintenance-ancestry.vbs','OPERATOR',String(process.pid),'0'])==='INDEPENDENT_OPERATOR','RECOVERY_INSTALL_OPERATOR_UNVERIFIED');
 const area=home+'/recovery-lane-install',active=area+'/active',ownerFile=active+'/owner.json';
 direct(ownerFile);const ownerRaw=fs.readFileSync(ownerFile),owner=JSON.parse(ownerRaw);
 const matches=(file,digest)=>{if(digest===null)return absentEntry(file);direct(file);return /^[a-f0-9]{64}$/.test(digest??'')&&sha(fs.readFileSync(file))===digest;};
 const verify=()=>{
  direct(ownerFile);
  if(!fs.readFileSync(ownerFile).equals(ownerRaw)||fs.readdirSync(active).length!==1||
   !absentEntry(home+'/PAUSE')||!absentEntry(home+'/GUARDIAN_STOP.txt'))return false;
  const claimAbsent=absentEntry(area+'/claim-'+source),leaseAbsent=absentEntry(maintenance+'/leases/controller-install')&&absentEntry(maintenance+'/leases/controller-recovery');
  const rotationAbsent=absentEntry(home+'/RECOVERY_LANE_ROTATE.json');
  if(!verifyRecoveryPreclaim({owner,spec,approvalSha256:approvalDigest,ownerAlive:alive(owner.pid),claimAbsent,leaseAbsent,rotationAbsent,preimageVerified:true}))return false;
  const manifestFile=home+'/INSTALL.json',watch=home+'/runner-watchdog.mjs',maintenanceFile=maintenance+'/MAINTENANCE_INSTALL.json';
  if(!matches(manifestFile,spec.installedManifestSha256)||!matches(watch,spec.installedWatchdogSha256)||
   !matches(home+'/independent-recovery-lane.mjs',spec.installedRecoveryModuleSha256)||
   !matches(home+'/public-controller-tree-readonly.mjs',spec.installedVerifierSha256)||
   !matches(maintenanceFile,owner.maintenanceManifestSha256))return false;
  const installed=read(manifestFile),current=read(home+'/receiver/owner.json'),status=read(home+'/STATUS.json');
  if(installed.sha256!==spec.installedWatchdogSha256||installed.recoveryLane?.sourceSha===source||
   current.pid!==owner.watchdogPid||current.nonce!==owner.watchdogNonce||!alive(current.pid)||
   status.pid!==current.pid||status.state!=='HEALTHY'||Date.now()-Date.parse(status.at)<0||!(Date.now()-Date.parse(status.at)<45000))return false;
  if(recoveryInstallerWmiRead(['//NoLogo',path.join(repo,'watchdog-b/guardian-rotate.vbs'),'ATTEST',String(current.pid)])!=='WATCHDOG_RUNTIME_ATTESTED')return false;
  const fresh=read(home+'/receiver/owner.json');
  return fresh.pid===current.pid&&fresh.nonce===current.nonce&&alive(fresh.pid)&&matches(manifestFile,spec.installedManifestSha256)&&
   matches(watch,spec.installedWatchdogSha256)&&matches(home+'/independent-recovery-lane.mjs',spec.installedRecoveryModuleSha256)&&
   matches(home+'/public-controller-tree-readonly.mjs',spec.installedVerifierSha256)&&matches(maintenanceFile,owner.maintenanceManifestSha256)&&
   absentEntry(area+'/claim-'+source)&&absentEntry(maintenance+'/leases/controller-install')&&absentEntry(maintenance+'/leases/controller-recovery')&&
   absentEntry(home+'/RECOVERY_LANE_ROTATE.json')&&fs.readFileSync(ownerFile).equals(ownerRaw)&&alive(owner.pid)===false;
 };
 const proof=preserveRecoveryPreclaimConsumption(area,ownerRaw,verify);
 archiveRecoveryLaneUpdate(area,ownerRaw);
 return {...proof,status:'PASS',code:'RECOVERY_INSTALL_PRECLAIM_ARCHIVED',runtimeFileEffectStarted:false,installReexecuted:false,rotationReexecuted:false};
}
// Track only successful replacements made by this installer. A failed
// prewrite check must never restore a foreign manifest. Exact full-set CAS
// before each replace/rollback is a defense in depth, not a substitute for
// cross-installer exclusion (separate transition ownership is #6705).
export function createRecoveryFileTransaction(entries,{guard=()=>true,archiveDir}={}){
 const states=new Map();
 let attempted=false;
 for(const e of entries){
  need(e&&typeof e.file==='string'&&!states.has(e.file)&&
   (e.before===null||Buffer.isBuffer(e.before))&&Buffer.isBuffer(e.after),'RECOVERY_INSTALL_TRANSACTION_INVALID');
  states.set(e.file,{before:e.before===null?null:Buffer.from(e.before),after:Buffer.from(e.after),written:false});
 }
 const current=file=>{
  try{fs.lstatSync(file);}catch(e){if(e.code!=='ENOENT')throw e;direct(path.dirname(file),true);return null;}
  direct(file);return fs.readFileSync(file);
 };
 const equal=(a,b)=>a===null||b===null?a===b:a.equals(b);
 const expected=state=>state.written?state.after:state.before;
 const assertExpected=()=>{
  need(guard()===true,'RECOVERY_INSTALL_TRANSACTION_OWNER_DRIFT');
  for(const [file,state] of states)need(equal(current(file),expected(state)),'RECOVERY_INSTALL_TRANSACTION_FILE_DRIFT');
 };
 return {
  get attempted(){return attempted;},
  get writtenCount(){return [...states.values()].filter(s=>s.written).length;},
  replace(file,staged){
   const state=states.get(file);need(state&&!state.written,'RECOVERY_INSTALL_TRANSACTION_INVALID');
   assertExpected();direct(staged);
   need(fs.readFileSync(staged).equals(state.after),'RECOVERY_INSTALL_TRANSACTION_STAGE_DRIFT');
   if(equal(state.before,state.after)){fs.unlinkSync(staged);return;}
   // A failed rename is not automatically proof of no effect.
   attempted=true;fs.renameSync(staged,file);state.written=true;
  },
  rollback(){
   const written=[...states.entries()].filter(([,s])=>s.written);
   if(written.length===0)return false;
   // No partial restore if any original or own postimage already drifted.
   assertExpected();
   for(const [file,state] of written.reverse()){
    assertExpected();
    if(state.before===null){
     direct(archiveDir,true);
     const retired=path.join(archiveDir,'unused-'+randomUUID()+'-'+path.basename(file));
     need(!fs.existsSync(retired),'RECOVERY_INSTALL_TRANSACTION_ARCHIVE_CONFLICT');
     fs.renameSync(file,retired);
    }else{
     const staged=file+'.rollback-'+randomUUID();
     fs.copyFileSync(file,staged,fs.constants.COPYFILE_EXCL);
     fs.writeFileSync(staged,state.before);
     need(fs.readFileSync(staged).equals(state.before),'RECOVERY_INSTALL_TRANSACTION_STAGE_DRIFT');
     assertExpected();
     fs.renameSync(staged,file);
    }
    state.written=false;
   }
   assertExpected();return true;
  }
 };
}
export function verifyStagedRecoveryActivation({result,source,specDigest,installed,watchDigest,workerDigest,verifierDigest,
 maintenanceDigest,protectionDigest,active,activeAlive,owner}){
 return result?.status==='STAGED'&&result.sourceSha===source&&result.sourceMainSpecSha256===specDigest&&
  installed?.recoveryLane?.sourceSha===source&&installed.sha256===watchDigest&&
  installed.recoveryLane.sha256===workerDigest&&installed.recoveryLane.runtimeVerifierSha256===verifierDigest&&
  result.maintenanceManifestSha256===maintenanceDigest&&result.protectionSha256===protectionDigest&&
  active?.sourceSha===source&&activeAlive===false&&owner?.pid===result.oldPid;
}
// Resume only the missing activation of an exactly staged transaction. Never
// reinstall, reuse a consumed effect, remove a lease, or stop another process.
export async function resumeRecoveryActivation(source){
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&
  /^[a-f0-9]{40}$/.test(source??''),'RECOVERY_INSTALL_OPERATOR_REQUIRED');
 const rel='approvals/recovery-lanes/'+source+'.json',raw=git(['show','HEAD:'+rel]),spec=JSON.parse(raw);
 const remote=JSON.parse(cmd('gh',['api','repos/'+repository+'/contents/'+rel+'?ref=main']));
 need(Buffer.from(remote.content??'','base64').equals(raw)&&spec.sourceSha===source&&
  spec.schema==='ZGMINI_RECOVERY_LANE_INSTALL_V1'&&spec.operation==='WATCHDOG_RECOVERY_LANE_ONLY',
  'RECOVERY_INSTALL_RESUME_MAIN_SPEC_DRIFT');
 const area=home+'/recovery-lane-install',claim=area+'/claim-'+source;
 for(const p of [home+'/INSTALL.json',home+'/runner-watchdog.mjs',home+'/independent-recovery-lane.mjs',
  home+'/public-controller-tree-readonly.mjs',claim+'/result.json',area+'/active/owner.json'])direct(p);
 const result=read(claim+'/result.json'),installedRaw=fs.readFileSync(home+'/INSTALL.json'),installed=JSON.parse(installedRaw),
  activeRaw=fs.readFileSync(area+'/active/owner.json'),active=JSON.parse(activeRaw),owner=read(home+'/receiver/owner.json');
 const {protection}=await import('./install-runner-watchdog.mjs');
 need(verifyStagedRecoveryActivation({result,source,specDigest:sha(raw),installed,
  watchDigest:sha(fs.readFileSync(home+'/runner-watchdog.mjs')),workerDigest:sha(fs.readFileSync(home+'/independent-recovery-lane.mjs')),
  verifierDigest:sha(fs.readFileSync(home+'/public-controller-tree-readonly.mjs')),
  maintenanceDigest:sha(fs.readFileSync(maintenance+'/MAINTENANCE_INSTALL.json')),
  protectionDigest:sha(JSON.stringify(protection())),active,activeAlive:alive(active.pid),owner})&&
  spec.files['tools/runner-watchdog.mjs']===installed.sha256&&spec.files['tools/independent-recovery-lane.mjs']===installed.recoveryLane.sha256&&
  spec.files['tools/public-controller-tree-readonly.mjs']===installed.recoveryLane.runtimeVerifierSha256&&
  sha(fs.readFileSync(claim+'/install.before.json'))===spec.installedManifestSha256&&
  sha(fs.readFileSync(claim+'/watchdog.before.mjs'))===spec.installedWatchdogSha256,
  'RECOVERY_INSTALL_RESUME_STAGED_STATE_UNVERIFIED');
 need(!fs.existsSync(home+'/PAUSE')&&!fs.existsSync(home+'/GUARDIAN_STOP.txt')&&
  !fs.existsSync(maintenance+'/leases/controller-install')&&!fs.existsSync(maintenance+'/leases/controller-recovery'),
  'RECOVERY_INSTALL_RESUME_ACTIVE_EFFECT');
 need(cmd('cscript.exe',['//NoLogo',maintenance+'/tools/maintenance-ancestry.vbs','OPERATOR',String(process.pid),'0']).trim()==='INDEPENDENT_OPERATOR'&&
  cmd('cscript.exe',['//NoLogo',path.join(repo,'watchdog-b/guardian-rotate.vbs'),'ATTEST',String(owner.pid)]).trim()==='WATCHDOG_RUNTIME_ATTESTED',
  'RECOVERY_INSTALL_RESUME_ORIGIN_UNVERIFIED');
 reserveRecoveryResumeAttempt(claim,activeRaw);
 const fresh=read(home+'/receiver/owner.json');need(fresh.pid===owner.pid&&fresh.nonce===owner.nonce&&alive(active.pid)===false&&
  fs.readFileSync(area+'/active/owner.json').equals(activeRaw),
  'RECOVERY_INSTALL_RESUME_OWNER_CHANGED');
 fs.writeFileSync(home+'/RECOVERY_LANE_ROTATE.json',JSON.stringify({pid:owner.pid,nonce:owner.nonce,installerPid:process.pid,sourceSha:source})+'\n',{flag:'wx'});
 for(let n=0;n<75;n++){
  await new Promise(resolve=>setTimeout(resolve,1000));
  const current=read(home+'/receiver/owner.json'),status=read(home+'/INDEPENDENT_RECOVERY_STATUS.json');
  if(current.pid!==owner.pid&&alive(current.pid)&&status.watchdogPid===current.pid&&status.sourceSha===source&&
   status.status==='LISTENING'&&Number.isSafeInteger(status.pid)&&alive(status.pid)&&Date.now()-Date.parse(status.at)<45000){
   // No second activation or file replacement. Preserve the original
   // STAGED journal and recheck the approved postimage before finalizing.
   const health=read(home+'/STATUS.json');
   need(health.pid===current.pid&&Date.now()-Date.parse(health.at)<45000&&
    fs.readFileSync(home+'/INSTALL.json').equals(installedRaw)&&
    sha(fs.readFileSync(home+'/runner-watchdog.mjs'))===installed.sha256&&
    sha(fs.readFileSync(home+'/independent-recovery-lane.mjs'))===installed.recoveryLane.sha256&&
    sha(fs.readFileSync(home+'/public-controller-tree-readonly.mjs'))===installed.recoveryLane.runtimeVerifierSha256&&
    sha(fs.readFileSync(maintenance+'/MAINTENANCE_INSTALL.json'))===result.maintenanceManifestSha256&&
    sha(JSON.stringify(protection()))===result.protectionSha256&&
    !fs.existsSync(maintenance+'/leases/controller-install')&&!fs.existsSync(maintenance+'/leases/controller-recovery'),
    'RECOVERY_INSTALL_RESUME_POSTCHECK_DRIFT');
   const terminal={...result,status:'PASS',code:'RECOVERY_INSTALL_STAGED_ACTIVATION_RESUMED',sourceSha:source,oldPid:owner.pid,newPid:current.pid,reinstalled:false};
   const saved=preserveResumedRecoveryResult(claim+'/result.complete.json',terminal);
   return finishRecoveryInstall(saved,()=>{
    need(alive(active.pid)===false,'RECOVERY_INSTALL_CLAIM_CHANGED');archiveRecoveryLaneUpdate(area,activeRaw);
   });
  }
 }
 throw Object.assign(Error(),{code:'RECOVERY_INSTALL_RESUME_ACTIVATION_UNKNOWN'});
}
// Optional, explicitly bound pre-finalization in the existing recovery-lane
// update contract. Old manifests (including legacy controller leases) retain
// their exact behavior. Never update the Watchdog manifest before this step.
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const digest=/^[a-f0-9]{64}$/;
const commit=/^[a-f0-9]{40}$/;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function validatePreReconcileBinding(spec,issue,approval,manifestDigest){
 const r=spec?.preReconcile;
 if(spec?.interruptedInstall!==null||!exact(r,['issueNumber','requestId','sourceSha','manifestSha256'])||
  !Number.isSafeInteger(r.issueNumber)||r.issueNumber<1||!uuid.test(r.requestId??'')||!commit.test(r.sourceSha??'')||!digest.test(r.manifestSha256??''))return null;
 if(issue?.number!==r.issueNumber||issue.state!=='open'||issue.pull_request||issue.title!=='pc-watchdog-current-refresh'||
  issue.user?.id!==327938088||issue.user.login!=='ansqhd5774-Choi'||!['pc-maintenance','pc-independent'].every(n=>issue.labels?.some(x=>x.name===n))||
  typeof issue.body!=='string'||Buffer.byteLength(issue.body)>2048)return null;
 let b;try{b=JSON.parse(issue.body);}catch{return null;}
 if(!exact(b,['schema','operation','requestId','sourceSha','runnerName','manifestSha256'])||
  b.schema!=='ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1'||b.operation!=='current-bundle-refresh'||
  b.requestId!==r.requestId||b.sourceSha!==r.sourceSha||b.manifestSha256!==r.manifestSha256||manifestDigest!==r.manifestSha256||
  approval?.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_V1'||approval.mode!=='REFRESH_19_TO_19_CAS'||
  approval.requestId!==r.requestId||approval.sourceSha!==r.sourceSha||approval.expectedRunnerName!==b.runnerName||
  !/^zgmini-pc-0[1-6]$/.test(b.runnerName??''))return null;
 return Object.freeze({...r});
}
export function verifiedPreReconcileReceipt(r,v){
 return v?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1'&&v.requestId===r.requestId&&v.sourceSha===r.sourceSha&&
  v.status==='PASS'&&v.code==='INDEPENDENT_CAS_LATE_HEALTH_VERIFIED'&&v.stage==='HEALTHY_AFTER_RELEASE'&&v.originalStatus==='STATE_UNKNOWN'&&
  v.installReexecuted===false&&v.rotationReexecuted===false&&v.originalJournalPreserved===true&&v.leaseArchived===true&&Number.isFinite(Date.parse(v.at));
}
export async function finalizeBeforeRecoveryLaneUpdate(spec,p){
 if(!Object.hasOwn(spec,'preReconcile'))return null;
 const r=validatePreReconcileBinding(spec,await p.issue(spec.preReconcile?.issueNumber),await p.approval(),await p.manifestDigest());
 need(r,'RECOVERY_INSTALL_PRE_RECONCILE_BINDING_UNVERIFIED');
 const prior=await p.receipt(r);
 if(prior){
  need(verifiedPreReconcileReceipt(r,prior)&&await p.leaseAbsent()===true,'RECOVERY_INSTALL_PRE_RECONCILE_RECEIPT_UNVERIFIED');
  try{await p.publish(r,prior);}catch{/* Completion is durable; new receiver retries delivery. */}return prior;
 }
 await p.stage(r);
 // A revoked/changed original request never authorizes the finalizer.
 const fresh=validatePreReconcileBinding(spec,await p.issue(r.issueNumber),await p.approval(),await p.manifestDigest());
 need(fresh&&JSON.stringify(fresh)===JSON.stringify(r),'RECOVERY_INSTALL_PRE_RECONCILE_REQUEST_CHANGED');
 await p.execute(r);
 const saved=await p.receipt(r);
 need(verifiedPreReconcileReceipt(r,saved)&&await p.leaseAbsent()===true,'RECOVERY_INSTALL_PRE_RECONCILE_OUTCOME_UNVERIFIED');
 try{await p.publish(r,saved);}catch{/* Never repeat finalization for a failed comment. */}return saved;
}
async function preReconcileOriginal(spec,source,installedRaw,old){
 const r=spec.preReconcile;
 need(r&&uuid.test(r.requestId??'')&&commit.test(r.sourceSha??'')&&digest.test(r.manifestSha256??'')&&
  Number.isSafeInteger(r.issueNumber)&&r.issueNumber>0,'RECOVERY_INSTALL_PRE_RECONCILE_BINDING_UNVERIFIED');
 const control='E:/ZGmini/automation/pc-control',lease=maintenance+'/leases/controller-install';
 const original='approvals/independent-cas-activations/'+r.requestId+'.json';
 // Source commit, not moving Main, supplies the full dependency closure and
 // original approval. The current authenticated Main copy must match too.
 const raw=git(['show',source+':'+original]);
 const remote=()=>JSON.parse(cmd('gh',['api','repos/'+repository+'/contents/'+original+'?ref=main']));
 const api=route=>JSON.parse(cmd('gh',['api','repos/'+repository+'/'+route]));
 const viewer=JSON.parse(cmd('gh',['api','user'])),canonical=JSON.parse(cmd('gh',['api','repos/'+repository]));
 need(viewer.id===327938088&&viewer.login==='ansqhd5774-Choi'&&canonical.id===1442936296&&canonical.full_name===repository&&canonical.owner?.id===327938088,'RECOVERY_INSTALL_PRE_RECONCILE_OWNER_UNVERIFIED');
 const assertUnchanged=()=>{
  need(!fs.existsSync(home+'/PAUSE')&&!fs.existsSync(home+'/GUARDIAN_STOP.txt')&&!fs.existsSync(control+'/DRAIN')&&
   !fs.existsSync(maintenance+'/leases/controller-recovery')&&fs.readFileSync(home+'/INSTALL.json').equals(installedRaw)&&
   fs.readFileSync(home+'/runner-watchdog.mjs').equals(old),'RECOVERY_INSTALL_PRE_RECONCILE_PREIMAGE_DRIFT');
 };
 const journal=home+'/independent-cas-install-'+r.requestId+'.json',receipt=journal.replace(/\.json$/,'.reconciled.json');
 const area=home+'/recovery-lane-install';fs.mkdirSync(area,{recursive:true});direct(area,true);
 const checkout=path.join(area,'pre-reconcile-source-'+source);
 const receiptRead=()=>{
  if(!fs.existsSync(receipt))return null;
  direct(receipt);direct(journal);
  const j=read(journal);
  need(j.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&j.requestId===r.requestId&&j.sourceSha===r.sourceSha&&j.status==='STATE_UNKNOWN'&&j.stage==='NEW_ORIGIN_VERIFIED'&&j.code==='INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED','RECOVERY_INSTALL_PRE_RECONCILE_JOURNAL_UNVERIFIED');
  return read(receipt);
 };
 return finalizeBeforeRecoveryLaneUpdate(spec,{
  issue:issueNumber=>api('issues/'+issueNumber),
  approval:()=>{const f=remote(),bytes=Buffer.from(f.content??'','base64');need(f.type==='file'&&bytes.equals(raw),'RECOVERY_INSTALL_PRE_RECONCILE_MANIFEST_DRIFT');return JSON.parse(raw);},
  manifestDigest:()=>sha(raw),receipt:receiptRead,leaseAbsent:()=>!fs.existsSync(lease),
  stage:()=>{
   assertUnchanged();
   if(!fs.existsSync(checkout))cmd('git',['worktree','add','--detach',checkout,source],{cwd:repo,timeout:120000});
   direct(checkout,true);
   need(cmd('git',['rev-parse','HEAD'],{cwd:checkout}).trim()===source&&
    cmd('git',['status','--porcelain','--untracked-files=all'],{cwd:checkout}).trim()===''&&
    sha(fs.readFileSync(path.join(checkout,original)))===r.manifestSha256,'RECOVERY_INSTALL_PRE_RECONCILE_CHECKOUT_UNVERIFIED');
   direct(path.join(checkout,'tools/independent-cas-install.mjs'));
  },
  execute:()=>{
   assertUnchanged();
   const installer=path.join(checkout,'tools/independent-cas-install.mjs');
   // Fixed command; no free-form shell or new install/rotation invocation.
   try{cmd('E:/ZGmini/runtime/node.exe',[installer,'--reconcile-auto',r.requestId,r.manifestSha256],{cwd:checkout,timeout:120000});}
   catch(e){if(!fs.existsSync(receipt))throw Object.assign(Error('RECOVERY_INSTALL_PRE_RECONCILE_OUTCOME_UNVERIFIED'),{code:'RECOVERY_INSTALL_PRE_RECONCILE_OUTCOME_UNVERIFIED'});}
  },
  publish:(_r,v)=>{
   // Only the saved immutable original result leaves this process.
   const marker='<!-- independent-watchdog-cas-reconcile:'+r.requestId+' -->';
   const comments=JSON.parse(cmd('gh',['api','--paginate','--slurp','repos/'+repository+'/issues/'+r.issueNumber+'/comments?per_page=100'])).flat();
   if(comments.some(x=>x.user?.id===327938088&&x.body?.startsWith(marker)))return;
   const result={requestId:r.requestId,sourceSha:r.sourceSha,status:v.status,code:v.code,stage:v.stage,originalStatus:v.originalStatus,leaseArchived:true,originalJournalPreserved:true,installReexecuted:false,rotationReexecuted:false};
   cmd('gh',['api','repos/'+repository+'/issues/'+r.issueNumber+'/comments','--method','POST','-f','body='+marker+'\nWATCHDOG_RECONCILIATION: '+JSON.stringify(result)]);
  }
 });
}
// A staged automatic update must be bound to the existing authenticated
// receiver request. Manual execution keeps the original OPERATOR contract.
export function recoveryInstallerOriginMode(repoDir,homeDir){
 const relative=path.relative(path.resolve(homeDir,'recovery-lane','sources'),path.resolve(repoDir));
 if(/^pc-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(relative))return {mode:'WATCHDOG',requestId:relative};
 return {mode:'OPERATOR'};
}
export function verifyAutomaticRecoveryRequest({requestId,record,issue,source,manifestSha256}){
 if(!record||!issue||issue.title!=='pc-recovery-lane-update'||issue.state!=='open'||issue.pull_request||
    issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||!issue.labels?.some(l=>l.name==='pc-maintenance')||
    !Number.isSafeInteger(issue.number)||typeof issue.body!=='string'||Buffer.byteLength(issue.body)>2048)return false;
 let r;try{r=JSON.parse(issue.body);}catch{return false;}
 return !!r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===6&&
  r.schema==='ZGMINI_RECOVERY_LANE_UPDATE_REQUEST_V1'&&r.operation==='recovery-lane-update'&&r.requestId===requestId&&
  r.controlRepository===repository&&r.sourceSha===source&&r.manifestSha256===manifestSha256&&
  record.schema==='ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1'&&record.operation===r.operation&&record.requestId===requestId&&
  record.sourceSha===source&&record.issueNumber===issue.number&&record.bodyDigest===sha(issue.body)&&
  record.status==='RUNNING'&&record.code==='RECOVERY_LANE_UPDATE_CLAIMED';
}
// Use the same absolute CLI and inherited authentication environment as the
// installed independent recovery transport. Never expose raw child output.
export function recoveryInstallerAuthenticatedRead(kind,args,execute=cmd){
 const codes={ISSUE:'RECOVERY_INSTALL_GH_ISSUE_FAILED',USER:'RECOVERY_INSTALL_GH_USER_FAILED',REPO:'RECOVERY_INSTALL_GH_REPO_FAILED'};
 need(Object.hasOwn(codes,kind),'RECOVERY_INSTALL_API_KIND_INVALID');
 try{
  return JSON.parse(execute('C:/Program Files/GitHub CLI/gh.exe',['api',...args],
   {timeout:60000,maxBuffer:6000000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}}));
 }catch(e){
  throw Object.assign(Error(codes[kind]),{code:codes[kind],...(Number.isInteger(e?.status)?{status:e.status}:{})});
 }
}
export function recoveryInstallerWmiRead(args,execute=cmd){
 try{return execute('cscript.exe',args).trim();}
 catch(e){throw Object.assign(Error('RECOVERY_INSTALL_WMI_FAILED'),{code:'RECOVERY_INSTALL_WMI_FAILED',...(Number.isInteger(e?.status)?{status:e.status}:{})});}
}
// A first poll can legitimately claim an approved update before LISTENING
// has ever been published. State alone is not process identity: all exact
// parent, source, freshness and subsequent live WMI checks remain mandatory.
export function verifyRecoveryWorkerBinding({heartbeat,workerPid,watchdogPid,sourceSha,now=Date.now()}){
 need(heartbeat&&typeof heartbeat==='object'&&!Array.isArray(heartbeat),'RECOVERY_INSTALL_WORKER_HEARTBEAT_INVALID');
 need(Number.isSafeInteger(workerPid)&&workerPid>0&&heartbeat.pid===workerPid,'RECOVERY_INSTALL_WORKER_PID_MISMATCH');
 need(Number.isSafeInteger(watchdogPid)&&watchdogPid>0&&heartbeat.watchdogPid===watchdogPid,'RECOVERY_INSTALL_WATCHDOG_PID_MISMATCH');
 need(typeof sourceSha==='string'&&/^[a-f0-9]{40}$/.test(sourceSha)&&heartbeat.sourceSha===sourceSha,'RECOVERY_INSTALL_WORKER_SOURCE_MISMATCH');
 const age=now-Date.parse(heartbeat.at);
 need(Number.isFinite(age)&&age>=0&&age<60000,'RECOVERY_INSTALL_WORKER_HEARTBEAT_STALE');
 // New receivers report binding only after the original assertBound passes.
 // Preserve the Main legacy first-poll contract for upgrading old receivers.
 const stateVerified=Object.hasOwn(heartbeat,'bindingStatus')?
  heartbeat.bindingStatus==='BOUND'&&heartbeat.phase==='POLLING'&&['STARTING','LISTENING','UNKNOWN'].includes(heartbeat.status):
  heartbeat.status==='LISTENING'||(heartbeat.status==='STARTING'&&heartbeat.phase==='POLLING');
 need(stateVerified,'RECOVERY_INSTALL_WORKER_STATE_UNVERIFIED');
}
function attestAutomaticRecoveryInstaller({origin,source,raw,before,spec,owner,helper}){
 const requestFile=path.join(home,'recovery-lane','requests',sha(origin.requestId)+'.json');
 direct(requestFile);const record=read(requestFile);
 need(Number.isSafeInteger(record.issueNumber)&&record.issueNumber>0,'RECOVERY_INSTALL_REQUEST_UNVERIFIED');
 const issue=recoveryInstallerAuthenticatedRead('ISSUE',['repos/'+repository+'/issues/'+record.issueNumber]);
 const user=recoveryInstallerAuthenticatedRead('USER',['user']);
 const repositoryInfo=recoveryInstallerAuthenticatedRead('REPO',['repos/'+repository]);
 need(user.id===327938088&&user.login==='ansqhd5774-Choi'&&repositoryInfo.id===1442936296&&repositoryInfo.owner?.id===327938088&&
  verifyAutomaticRecoveryRequest({requestId:origin.requestId,record,issue,source,manifestSha256:sha(raw)}),
  'RECOVERY_INSTALL_REQUEST_UNVERIFIED');
 const worker=path.join(home,'independent-recovery-lane.mjs');
 direct(worker);
 need(sha(fs.readFileSync(worker))===before.recoveryLane?.sha256&&before.recoveryLane.sha256===spec.installedRecoveryModuleSha256,
  'RECOVERY_INSTALL_MODULE_PREIMAGE_DRIFT');
 const heartbeatFile=path.join(home,'INDEPENDENT_RECOVERY_STATUS.json');
 direct(heartbeatFile);const heartbeat=read(heartbeatFile);
 verifyRecoveryWorkerBinding({heartbeat,workerPid:process.ppid,watchdogPid:owner.pid,sourceSha:before.recoveryLane.sourceSha});
 need(recoveryInstallerWmiRead(['//NoLogo',helper,'ATTEST_INSTALLER',String(owner.pid),String(process.pid),
  String(process.ppid),origin.requestId,source])==='WATCHDOG_INSTALLER_ATTESTED','RECOVERY_INSTALL_AUTOMATIC_ORIGIN_UNVERIFIED');
}
export async function install(source,{onStage=()=>{}}={}){
 onStage('OPERATOR_ENVIRONMENT');
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'RECOVERY_INSTALL_OPERATOR_REQUIRED');
 need(/^[a-f0-9]{40}$/.test(source??''),'RECOVERY_INSTALL_SOURCE_INVALID');
 onStage('MAIN_MANIFEST');
 const rel='approvals/recovery-lanes/'+source+'.json',raw=git(['show','HEAD:'+rel]),spec=JSON.parse(raw);
 const remote=JSON.parse(cmd('gh',['api','repos/'+repository+'/contents/'+rel+'?ref=main']));
 need(Buffer.from(remote.content??'','base64').equals(raw),'RECOVERY_INSTALL_MAIN_SPEC_DRIFT');
 need(spec.schema==='ZGMINI_RECOVERY_LANE_INSTALL_V1'&&spec.sourceSha===source&&
  spec.operation==='WATCHDOG_RECOVERY_LANE_ONLY'&&spec.files&&Object.keys(spec.files).length===files.length,
  'RECOVERY_INSTALL_SPEC_INVALID');
 onStage('SOURCE_INTEGRITY');
 git(['merge-base','--is-ancestor',source,'HEAD']);
 for(const f of files){direct(path.join(repo,f));need(sha(git(['show',source+':'+f]))===spec.files[f]&&sha(fs.readFileSync(path.join(repo,f)))===spec.files[f],'RECOVERY_INSTALL_SOURCE_DRIFT');}
 onStage('INSTALLED_PREIMAGE');
 direct(home,true);direct(maintenance,true);
 const installedFile=home+'/INSTALL.json',watch=home+'/runner-watchdog.mjs',worker=home+'/independent-recovery-lane.mjs';
 direct(installedFile);direct(watch);
 need(!fs.existsSync(home+'/PAUSE')&&!fs.existsSync(home+'/GUARDIAN_STOP.txt'),'RECOVERY_INSTALL_EXPLICIT_STOP');
 const installedRaw=fs.readFileSync(installedFile),before=JSON.parse(installedRaw),old=fs.readFileSync(watch);
 const observerFields=observerRecoveryInstallFields(before,spec);
 need(sha(installedRaw)===spec.installedManifestSha256&&sha(old)===spec.installedWatchdogSha256&&sha(old)===before.sha256,'RECOVERY_INSTALL_PREIMAGE_DRIFT');
 onStage('MAINTENANCE_INTEGRITY');
 for(const [p,h] of Object.entries(read(maintenance+'/MAINTENANCE_INSTALL.json').files)){
  direct(path.join(maintenance,p));need(sha(fs.readFileSync(path.join(maintenance,p)))===h,'RECOVERY_INSTALL_MAINTENANCE_DRIFT');
 }
 onStage('OPERATOR_ANCESTRY');
 const owner=read(home+'/receiver/owner.json'),helper=path.join(repo,'watchdog-b/guardian-rotate.vbs');
 const origin=recoveryInstallerOriginMode(repo,home);
 if(origin.mode==='WATCHDOG')attestAutomaticRecoveryInstaller({origin,source,raw,before,spec,owner,helper});
 else need(cmd('cscript.exe',['//NoLogo',maintenance+'/tools/maintenance-ancestry.vbs','OPERATOR',String(process.pid),'0']).trim()==='INDEPENDENT_OPERATOR','RECOVERY_INSTALL_OPERATOR_UNVERIFIED');
 onStage('WATCHDOG_ORIGIN');
 const cooperative=before.recoveryLane?.cooperativeRotation===true;
 need(alive(owner.pid)&&cmd('cscript.exe',['//NoLogo',helper,cooperative?'ATTEST':'PROBE',String(owner.pid)]).trim()===(cooperative?'WATCHDOG_RUNTIME_ATTESTED':'WATCHDOG_ROTATION_VERIFIED'),
  'RECOVERY_INSTALL_WATCHDOG_ORIGIN_UNVERIFIED');
 onStage('INSTALL_LEASE');
 const leaseDir=maintenance+'/leases/controller-install';
 // The original finalizer must succeed against the unmodified Watchdog
 // manifest before the update is allowed to stage any replacement bytes.
 let priorReconciliation=null;
 if(Object.hasOwn(spec,'preReconcile')){
  direct(worker);direct(home+'/public-controller-tree-readonly.mjs');
  need(!fs.existsSync(home+'/recovery-lane-install/active')&&spec.interruptedInstall===null&&before.recoveryLane?.sha256===spec.installedRecoveryModuleSha256&&
   before.recoveryLane?.runtimeVerifierSha256===spec.installedVerifierSha256&&
   sha(fs.readFileSync(worker))===spec.installedRecoveryModuleSha256&&
   sha(fs.readFileSync(home+'/public-controller-tree-readonly.mjs'))===spec.installedVerifierSha256,'RECOVERY_INSTALL_PRE_RECONCILE_PREIMAGE_DRIFT');
  priorReconciliation=await preReconcileOriginal(spec,source,installedRaw,old);
  need(priorReconciliation&&!fs.existsSync(leaseDir)&&fs.readFileSync(installedFile).equals(installedRaw)&&fs.readFileSync(watch).equals(old)&&
   read(home+'/receiver/owner.json').nonce===owner.nonce,'RECOVERY_INSTALL_PRE_RECONCILE_POSTCHECK_DRIFT');
 }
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
 // Reserve before the single-use target claim and before staging files.
 // The explicitly approved historical preReconcile is kept separate above.
 const area=home+'/recovery-lane-install';fs.mkdirSync(area,{recursive:true});direct(area,true);
 onStage('TRANSITION_ADMISSION');
 need(!recoveryPreclaimConsumed(area,source),'RECOVERY_INSTALL_PRECLAIM_CONSUMED');
 const release=acquireRecoveryInstallAdmission(area,source,acquireRecoveryLaneUpdate,{
  approvalSha256:sha(raw),watchdogPid:owner.pid,watchdogNonce:owner.nonce,
  maintenanceManifestSha256:sha(fs.readFileSync(maintenance+'/MAINTENANCE_INSTALL.json'))});
 let effectHandlerEntered=false;
 try{
 release.assertOwned();
 need(!recoveryPreclaimConsumed(area,source),'RECOVERY_INSTALL_PRECLAIM_CONSUMED');
 need(fs.readFileSync(installedFile).equals(installedRaw)&&fs.readFileSync(watch).equals(old)&&
  read(home+'/receiver/owner.json').nonce===owner.nonce,'RECOVERY_INSTALL_PREWRITE_CAS_DRIFT');
 need(leaseCas(),'RECOVERY_INSTALL_LIVE_OR_CHANGED_INSTALL');
 onStage('PROTECTION_AND_ACL');
 const {protection}=await import('./install-runner-watchdog.mjs');
 const protectedBefore=protection(),sourceAcl=acl(watch),manifestAcl=acl(installedFile);
 onStage('INSTALL_CLAIM');
 release.assertOwned();
 const claim=area+'/claim-'+source;fs.mkdirSync(claim); // Exclusive, durable B effect claim.
 const record={schema:'ZGMINI_RECOVERY_LANE_INSTALL_RESULT_V1',sourceSha:source,status:'PREPARED',at:new Date().toISOString(),oldPid:owner.pid,
  controllerChanged:false,receiverChanged:false,coreDbD1Writes:0,interruptedLeaseReleased:priorReconciliation!==null,
  ...(priorReconciliation?{preReconciledRequestId:priorReconciliation.requestId,preReconciliationCode:priorReconciliation.code}:{}),
  sourceMainSpecSha256:sha(raw),protectionSha256:sha(JSON.stringify(protectedBefore)),
  maintenanceManifestSha256:sha(fs.readFileSync(maintenance+'/MAINTENANCE_INSTALL.json'))};
 const save=v=>writeRecoveryInstallJournal(claim+'/result.json',{...record,...v});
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
 onStage('STAGE_FILES');
 const watchStage=home+'/watchdog-'+randomUUID()+'.staged',manifestStage=home+'/install-'+randomUUID()+'.staged',workerStage=home+'/recovery-'+randomUUID()+'.staged';
 const verifierStage=home+'/verifier-'+randomUUID()+'.staged';
 fs.copyFileSync(watch,watchStage);fs.copyFileSync(installedFile,manifestStage);
 if(oldWorker)fs.copyFileSync(worker,workerStage);
 else fs.writeFileSync(workerStage,'',{flag:'wx'});
 fs.writeFileSync(workerStage,git(['show',source+':tools/independent-recovery-lane.mjs']));
 fs.writeFileSync(watchStage,git(['show',source+':tools/runner-watchdog.mjs']));
 const next={...before,...observerFields,sha256:spec.files['tools/runner-watchdog.mjs'],approvedTargetSourceSha:source,upgradedAt:new Date().toISOString(),
  recoveryLane:{schema:'ZGMINI_INDEPENDENT_RECOVERY_LANE_V1',sourceSha:source,sha256:spec.files['tools/independent-recovery-lane.mjs'],
   runtimeVerifierSha256:spec.files['tools/public-controller-tree-readonly.mjs'],cooperativeRotation:true}};
 fs.writeFileSync(manifestStage,JSON.stringify(next,null,2)+'\n');
 if(oldVerifier)fs.copyFileSync(verifier,verifierStage);else fs.writeFileSync(verifierStage,'',{flag:'wx'});
 fs.writeFileSync(verifierStage,git(['show',source+':tools/public-controller-tree-readonly.mjs']));
 const destinations=[
  {file:worker,before:oldWorker,after:fs.readFileSync(workerStage),staged:workerStage},
  {file:verifier,before:oldVerifier,after:fs.readFileSync(verifierStage),staged:verifierStage},
  {file:watch,before:old,after:fs.readFileSync(watchStage),staged:watchStage},
  {file:installedFile,before:installedRaw,after:Buffer.from(JSON.stringify(next,null,2)+'\n'),staged:manifestStage}
 ];
 need(sha(destinations[0].after)===next.recoveryLane.sha256&&sha(destinations[1].after)===next.recoveryLane.runtimeVerifierSha256&&
  sha(destinations[2].after)===next.sha256&&fs.readFileSync(manifestStage).equals(destinations[3].after),'RECOVERY_INSTALL_STAGED_BYTES_DRIFT');
 const ownTransition=()=>alive(owner.pid)&&read(home+'/receiver/owner.json').nonce===owner.nonce&&leaseCas();
 const transaction=createRecoveryFileTransaction(destinations,{archiveDir:claim,guard:()=>release.assertOwned()&&ownTransition()});
 need(acl(watchStage)===sourceAcl&&acl(manifestStage)===manifestAcl,'RECOVERY_INSTALL_STAGED_ACL_DRIFT');
 need(fs.readFileSync(installedFile).equals(installedRaw)&&sha(fs.readFileSync(watch))===before.sha256&&
  read(home+'/receiver/owner.json').nonce===owner.nonce&&leaseCas()&&JSON.stringify(protection())===JSON.stringify(protectedBefore),
  'RECOVERY_INSTALL_FINAL_CAS_DRIFT');
 onStage('EFFECT_CAS');
 release.assertOwned();
 // The reservation remains owned across all effects and terminal checks.
 let activationSignalled=false;
 effectHandlerEntered=true;
 try{
  need(fs.readFileSync(installedFile).equals(installedRaw)&&sha(fs.readFileSync(watch))===before.sha256&&
   (!oldWorker||sha(fs.readFileSync(worker))===spec.installedRecoveryModuleSha256)&&leaseCas(),
   'RECOVERY_INSTALL_PREWRITE_CAS_DRIFT');
  onStage('FILE_REPLACEMENT');
  for(const d of destinations)transaction.replace(d.file,d.staged);
  save({status:'STAGED'});
  need(sha(fs.readFileSync(watch))===next.sha256&&sha(fs.readFileSync(worker))===next.recoveryLane.sha256&&sha(fs.readFileSync(verifier))===next.recoveryLane.runtimeVerifierSha256&&
   acl(watch)===sourceAcl&&acl(installedFile)===manifestAcl&&leaseCas()&&
   JSON.stringify(protection())===JSON.stringify(protectedBefore),'RECOVERY_INSTALL_POSTWRITE_DRIFT');
  // A timeout here is already an uncertain signal: do not roll back bytes a
  // restarted Guardian may be executing. The durable staged record is retained.
  onStage('GUARDIAN_ACTIVATION');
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
    save(result);return finishRecoveryInstall(result,release);
   }
  }
  throw Object.assign(Error(),{code:'RECOVERY_INSTALL_ACTIVATION_OUTCOME_UNKNOWN'});
 }catch(e){
  let rolledBack=false,rollbackCode=null;
  // A prewrite rejection has no runtime-file effect. Do not inspect a foreign
  // postimage as if it were ours, and never enter rollback in this case.
  const noFileEffect=!activationSignalled&&!transaction.attempted;
  if(!noFileEffect&&!activationSignalled){
   try{
    if(ownTransition()&&acl(watch)===sourceAcl&&acl(installedFile)===manifestAcl&&
     JSON.stringify(protection())===JSON.stringify(protectedBefore)){
     rolledBack=transaction.rollback()&&acl(watch)===sourceAcl&&acl(installedFile)===manifestAcl;
    }
   }catch(rollbackError){
    rollbackCode=/^RECOVERY_INSTALL_[A-Z0-9_]{1,70}$/.test(rollbackError?.code??'')?
     rollbackError.code:'RECOVERY_INSTALL_ROLLBACK_UNVERIFIED';
   }
  }
  save({status:noFileEffect?'NO_RUNTIME_FILE_EFFECT':rolledBack?'ROLLED_BACK':'RECOVERY_REQUIRED',
   code:e.code??'RECOVERY_INSTALL_OUTCOME_UNKNOWN',runtimeFileEffectStarted:transaction.attempted,
   remainingOwnedReplacements:transaction.writtenCount,...(rollbackCode?{rollbackCode}:{})});
  if(noFileEffect||rolledBack)release();throw e;
 }
 }finally{
  // Preparation never enters runtime replacement. Preserve any single-use
  // target claim already created, but release our scoped reservation.
  if(!effectHandlerEntered)release();
 }
}
// The staged installer owns this independent diagnostic receipt; it survives
// worker exit and does not depend on stdout, inherited handles or a new runner.
// Only fixed stage and error codes leave the exception boundary.
export function projectRecoveryInstallerExit({source,stage,error}){
 const knownCode=typeof error?.code==='string'&&/^RECOVERY_INSTALL_[A-Z0-9_]{1,70}$/.test(error.code);
 const systemCodes=new Set(['ENOENT','EACCES','EPERM','EEXIST','EBUSY','ETIMEDOUT','ENOSPC']);
 return {schema:'ZGMINI_RECOVERY_INSTALL_EXIT_V1',sourceSha:source,stage,
  status:error?'AUTOMATION_BLOCKED':'RETURNED',exitCode:error?2:0,
  code:error?(knownCode?error.code:systemCodes.has(error.code)?'RECOVERY_INSTALL_SYSTEM_'+error.code:
   Number.isInteger(error.status)?'RECOVERY_INSTALL_CHILD_EXIT_NONZERO':'RECOVERY_INSTALL_UNVERIFIED'):'RECOVERY_INSTALL_RETURNED',
  ...(error&&Number.isInteger(error.status)&&error.status>=0&&error.status<=255?{childExitCode:error.status}:{}),
  at:new Date().toISOString()};
}
function preserveInstallerExit(receipt){
 // Only the authenticated request's fixed staged source directory may receive
 // diagnostics. Failure to write diagnostics never changes the effect outcome.
 try{
  const base=path.dirname(repo),fixed=path.resolve(home,'recovery-lane','sources');
  if(path.resolve(base)!==fixed||!/^pc-[a-f0-9-]{36}$/.test(path.basename(repo))||
     !/^[a-f0-9]{40}$/.test(receipt.sourceSha??''))return;
  direct(repo,true);
  const file=path.join(repo,'recovery-installer-exit.json');
  const fd=fs.openSync(file,'wx',0o600);
  try{fs.writeFileSync(fd,JSON.stringify(receipt)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 }catch{/* preserve original outcome; no overwrite or retry */}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const resume=process.argv[2]==='--resume-activation'&&process.argv.length===4;
 const reconcile=process.argv[2]==='--reconcile-preclaim'&&process.argv.length===5;
 let stage=reconcile?'RECONCILE_PRECLAIM':resume?'RESUME_ACTIVATION':'START';
 const source=resume||reconcile?process.argv[3]:process.argv[2];
 try{
  const result=await (reconcile?reconcileRecoveryPreclaim(source,process.argv[4]):resume?resumeRecoveryActivation(source):install(source,{onStage:s=>{stage=s;}}));
  if(!resume&&!reconcile)preserveInstallerExit(projectRecoveryInstallerExit({source,stage}));
  console.log(JSON.stringify(result));
 }catch(e){
  const receipt=projectRecoveryInstallerExit({source,stage,error:e});
  if(!resume&&!reconcile)preserveInstallerExit(receipt);
  console.log(JSON.stringify({status:receipt.status,code:receipt.code,stage:receipt.stage}));process.exitCode=2;
 }
}
