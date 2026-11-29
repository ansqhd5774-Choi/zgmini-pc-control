// Independent, fixed-scope, read-only Windows preflight for the approved #4764 handoff.
// This tool MUST NOT stop/start receivers, acquire/release leases, write host files,
// mutate Git state, call GitHub APIs, or authorize an installation.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT='E:/ZGmini/automation/pc-maintenance';
const TARGET='3bef39966e43994152950dd821c24871cd83a1bc';
const INSTALLED='e588d2f42e49d5cad734ce6137ada510387810d4';
const PRIOR_WORKFLOW='096ed86c8ce75bc5a3a71d638ea57606d6b1d820';
const NEXT_WORKFLOW='de8959f3bca02f50da5d1459290d21410bac1f5d';
const RUNTIME=Object.freeze([
 'tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
 'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs',
 'tools/update.mjs','tools/maintenance-ancestry.vbs',
 'tools/source-bundle-register.mjs',
]);
const SOURCE=Object.freeze([...RUNTIME,'tools/bootstrap-maintenance.mjs','tools/handoff-maintenance.mjs']);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const exactKeys=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)
 &&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));

function directFile(filepath,io){
 const absolute=path.resolve(filepath),root=path.parse(absolute).root;
 if(!absolute||absolute===root)return false;
 let current=root;
 for(const part of path.relative(root,absolute).split(path.sep).filter(Boolean)){
  current=path.join(current,part);const stat=io.lstatSync(current);
  if(current===absolute){
   if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)return false;
  }else if(!stat.isDirectory()||stat.isSymbolicLink())return false;
 }
 return true;
}
function directDirectory(dir,io){
 const absolute=path.resolve(dir),root=path.parse(absolute).root;
 if(!absolute||absolute===root)return false;
 let current=root;
 for(const part of path.relative(root,absolute).split(path.sep).filter(Boolean)){
  current=path.join(current,part);const stat=io.lstatSync(current);
  if(!stat.isDirectory()||stat.isSymbolicLink())return false;
 }
 return true;
}
function defaultAlive(pid){
 try{process.kill(pid,0);return true;}catch(e){return e?.code==='ESRCH'?false:null;}
}
function defaultCapture(script,pid){
 return execFileSync('C:/Windows/System32/cscript.exe',
  ['//NoLogo',script,'CAPTURE',String(pid)],
  {encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:4096});
}
function approvedSource(repoRoot,io,git){
 const file=path.join(repoRoot,'approvals/maintenance-handoffs',TARGET+'.json');
 if(!directFile(file,io))return null;
 const approval=JSON.parse(io.readFileSync(file,'utf8'));
 if(approval.schema!=='ZGMINI_MAINTENANCE_HANDOFF_V2'||approval.approved!==true
  ||approval.installedSha!==INSTALLED||approval.targetSha!==TARGET
  ||approval.transition!=='SEVEN_TO_SEVEN'||approval.scope!=='COOPERATIVE_OR_STOPPED_RECEIVER_IN_PLACE'
  ||approval.ciControllerBPolicy?.workflowBlobSha!==NEXT_WORKFLOW
  ||approval.ciControllerBPolicy?.installedSha!=='66b8a66c6112441576917e0ac9fbe4d39cbd5eea'
  ||approval.ciControllerBPolicy?.targetSha!=='15c109dcc2e64a9d2d443f50efc7fe4ce06ff807'
  ||approval.ciControllerBPolicy?.manifestSha256!=='8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a'
  ||!exactKeys(approval.files,SOURCE))return null;
 for(const rel of SOURCE){
  const local=path.join(repoRoot,rel);
  if(!directFile(local,io)||sha(io.readFileSync(local))!==approval.files[rel])return null;
  const trusted=git(['show',TARGET+':'+rel]);
  if(sha(trusted)!==approval.files[rel])return null;
 }
 return approval;
}

export function inspectMaintenancePreflight({
 root=ROOT,repoRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url))),
 appData=process.env.APPDATA,platform=process.platform,env=process.env,
 io=fs,alive=defaultAlive,capture=defaultCapture,git=args=>execFileSync('git',args,{
  cwd:repoRoot,windowsHide:true,timeout:15000,maxBuffer:2_000_000,
  env:{...env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}}),
}={}){
 const checks={platform:'UNKNOWN',source:'UNKNOWN',manifest:'UNKNOWN',runtimeFiles:'UNKNOWN',
  startup:'UNKNOWN',receiver:'UNKNOWN',leases:'UNKNOWN',recovery:'UNKNOWN',backup:'UNKNOWN',
  acl:'NOT_POLICY_VERIFIED'};
 const unknown=code=>({schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',
  status:'STATE_UNKNOWN',code,executionAuthorized:false,operationalWrites:0,checks});
 try{
  if(platform!=='win32'||env.GITHUB_ACTIONS||env.RUNNER_NAME)return unknown('OPERATOR_WINDOWS_CONTEXT_REQUIRED');
  checks.platform='PASS';
  if(!directDirectory(repoRoot,io)||!directDirectory(root,io))return unknown('TRUSTED_PATH_NOT_DIRECT');
  const approval=approvedSource(repoRoot,io,git);
  if(!approval)return unknown('APPROVED_SOURCE_CAS_NOT_VERIFIED');
  checks.source='PASS';
  const status=git(['status','--porcelain','--',...SOURCE,
   'approvals/maintenance-handoffs/'+TARGET+'.json']).toString().trim();
  if(status)return unknown('APPROVED_CHECKOUT_SCOPE_DIRTY');
  if(git(['branch','--show-current']).toString().trim()!=='main')return unknown('APPROVED_CHECKOUT_MAIN_REQUIRED');
  git(['merge-base','--is-ancestor',TARGET,'HEAD']);
  const manifestPath=path.join(root,'MAINTENANCE_INSTALL.json');
  if(!directFile(manifestPath,io))return unknown('INSTALL_MANIFEST_NOT_DIRECT');
  const manifestBytes=io.readFileSync(manifestPath);
  if(manifestBytes.length<1||manifestBytes.length>131072)return unknown('INSTALL_MANIFEST_SIZE_INVALID');
  const manifest=JSON.parse(manifestBytes.toString('utf8'));
  if(manifest.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||manifest.sourceSha!==INSTALLED
   ||!exactKeys(manifest.files,RUNTIME)||!manifest.capabilities?.cooperativeStop
   ||manifest.ciControllerBPolicy?.schema!=='ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2'
   ||manifest.ciControllerBPolicy?.enabled!==true
   ||manifest.ciControllerBPolicy?.workflowBlobSha!==PRIOR_WORKFLOW
   ||manifest.ciControllerBPolicy?.workflowId!==430972394
   ||manifest.ciControllerBPolicy?.workflowPath!=='.github/workflows/ci-approval-controller-b.yml'
   ||manifest.ciControllerBPolicy?.repositoryVisibility!=='public'
   ||manifest.ciControllerBPolicy?.installedSha!=='66b8a66c6112441576917e0ac9fbe4d39cbd5eea'
   ||manifest.ciControllerBPolicy?.targetSha!=='15c109dcc2e64a9d2d443f50efc7fe4ce06ff807'
   ||manifest.ciControllerBPolicy?.manifestSha256!=='8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a')
   return unknown('INSTALLED_MANIFEST_BASELINE_MISMATCH');
  checks.manifest='PASS';
  const runtimeHashes={};
  for(const rel of RUNTIME){
   const file=path.join(root,rel);
   if(!directFile(file,io))return unknown('RUNTIME_FILE_NOT_DIRECT');
   const digest=sha(io.readFileSync(file));
   if(digest!==manifest.files[rel])return unknown('RUNTIME_FILE_HASH_MISMATCH');
   runtimeHashes[rel]=digest;
  }
  checks.runtimeFiles='PASS';
  const startup=path.join(appData??'','Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs');
  if(!appData||!directFile(startup,io))return unknown('STARTUP_FILE_NOT_DIRECT');
  const startupBytes=io.readFileSync(startup),startupSha256=sha(startupBytes);
  if(startupSha256!==manifest.startupSha256)return unknown('STARTUP_HASH_MISMATCH');
  checks.startup='PASS';
  const ownerPath=path.join(root,'leases/receiver/owner.json');
  if(!directFile(ownerPath,io))return unknown('RECEIVER_OWNER_NOT_DIRECT');
  const owner=JSON.parse(io.readFileSync(ownerPath,'utf8'));
  if(!Number.isSafeInteger(owner.pid)||owner.pid<=0||!/^[0-9a-f-]{36}$/.test(owner.nonce??''))
   return unknown('RECEIVER_OWNER_INVALID');
  const proofPath=path.join(root,'receivers',owner.nonce+'.json');
  if(!directFile(proofPath,io))return unknown('RECEIVER_PROOF_NOT_DIRECT');
  const proof=JSON.parse(io.readFileSync(proofPath,'utf8'));
  if(proof.schema!=='ZGMINI_PC_RECEIVER_ORIGIN_V1'||proof.pid!==owner.pid
   ||proof.nonce!==owner.nonce||proof.bootAt!==owner.bootAt
   ||proof.sourceSha!==INSTALLED||proof.startupSha256!==startupSha256
   ||!/^[0-9]{14}\.[0-9]{6}[+-][0-9]{3}$/.test(proof.created??'')
   ||!/^[0-9]{1,9}$/.test(String(proof.session??''))||!/^S-1-[0-9-]{4,100}$/.test(proof.sid??''))
   return unknown('RECEIVER_ORIGIN_PROOF_INVALID');
  if(alive(owner.pid)!==true)return unknown('RECEIVER_PROCESS_NOT_LIVE');
  const captureText=capture(path.join(root,'tools/maintenance-ancestry.vbs'),owner.pid);
  if(typeof captureText!=='string'||captureText.trim()!=='ATTESTED|'+proof.created+'|'+proof.session+'|'+proof.sid)
   return unknown('RECEIVER_ORIGIN_CAPTURE_MISMATCH');
  checks.receiver='PASS';
  const receiverLease=path.join(root,'leases/receiver');
  if(!directDirectory(receiverLease,io))return unknown('RECEIVER_LEASE_NOT_DIRECT');
  const installLease=path.join(root,'leases/controller-install');
  if(io.existsSync(installLease))return unknown('CONTROLLER_INSTALL_LEASE_PRESENT');
  checks.leases='PASS';
  if(io.existsSync(path.join(receiverLease,'RECOVERY_REQUIRED.json'))
   ||io.existsSync(path.join(root,'HANDOFF_RECEIVER_PROBE_GUARD.json')))
   return unknown('RECOVERY_MARKER_PRESENT');
  const handoffs=io.readdirSync(root).filter(n=>/^handoff-[a-f0-9]{40}\.json$/.test(n));
  for(const name of handoffs){
   const record=JSON.parse(io.readFileSync(path.join(root,name),'utf8'));
   if(!['PASS','BLOCKED','ROLLED_BACK'].includes(record.status))return unknown('UNFINISHED_HANDOFF_PRESENT');
  }
  checks.recovery='PASS';
  const backups=path.join(root,'backups');
  if(!directDirectory(backups,io))return unknown('BACKUP_ROOT_NOT_DIRECT');
  checks.backup='READY_FOR_BYTE_VERIFIED_SNAPSHOT';
  // No ACL baseline is included in the approved handoff. Do not infer a PASS.
  return {schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',status:'STATE_UNKNOWN',
   code:'ACL_POLICY_BASELINE_NOT_APPROVED',executionAuthorized:false,operationalWrites:0,
   checks,observed:{installedSourceSha:manifest.sourceSha,
    manifestSha256:sha(manifestBytes),runtimeHashes,startupSha256,
    workflowId:manifest.ciControllerBPolicy.workflowId,
    workflowBlobSha:manifest.ciControllerBPolicy.workflowBlobSha,
    receiverOrigin:'ATTESTED',receiverHealth:'LIVE',controllerInstallLease:'ABSENT',
    recoveryMarkers:'ABSENT',backupRoot:'DIRECT'},
   next:'OBTAIN_AN_EXACT_APPROVED_ACL_BASELINE_BEFORE_HANDOFF'};
 }catch(error){
  const code=/^[A-Z][A-Z0-9_]{2,100}$/.test(error?.code??'')?error.code:'PREFLIGHT_READ_FAILED';
  return unknown(code);
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const result=inspectMaintenancePreflight();
  process.stdout.write(JSON.stringify(result)+'\n');
  if(result.status!=='PASS')process.exitCode=2;
 }catch{process.stdout.write(JSON.stringify({schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',
  status:'STATE_UNKNOWN',code:'PREFLIGHT_READ_FAILED',executionAuthorized:false,operationalWrites:0})+'\n');process.exitCode=2;}
}
