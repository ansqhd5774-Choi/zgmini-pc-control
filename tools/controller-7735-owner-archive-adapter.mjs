// #7735 fixed Windows Owner archive adapter.
// The only supported source files are the exact original #7726 Stage and Backlog.
// The operation is a same-volume rename into a fixed recovery archive; it does
// not delete files, remove the original Effect Claim, install Controller code,
// stop Runners/Supervisor, replay the original request, or alter product data.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {
 verifyRecoveryOperator,readMaintenanceRecoveryStatus,protectedSnapshot
} from './update.mjs';
import {acquireMaintenanceLock,maintenanceLockStatus} from './maintenance-lock.mjs';
import {inspect7735StageArchiveEvidence} from './controller-7735-stage-content-readonly.mjs';
import {inspect7735BacklogBytesReadonly,project7735BacklogBytes}
 from './controller-7735-backlog-byte-readonly.mjs';
import {inspect7735OriginalCasReadonly} from './controller-7735-original-cas-readonly.mjs';
import {prepare7735ArchivePlan,coordinate7735ArchivePlan}
 from './controller-7735-archive-transaction.mjs';

const ID='pc-update-77160000-0000-4000-8000-202612160001';
const ISSUE=7726;
const BEFORE='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const TARGET='9e5e8f419a95cc72c088cf48ff709626cca69e6c';
const APPROVAL_SHA='a0f4edafda1b10db0e374f05d669162507d7237e88dc24414b16213af69352df';
const APPROVAL_REL='approvals/controller-archives/'+ID+'.json';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const CONTROL='E:/ZGmini/automation/pc-control';
const MAINT='E:/ZGmini/automation/pc-maintenance';
const CHECKOUT='E:/ZGmini/projects/zgmini-pc-control';
const BACKUP=path.win32.join(CONTROL,'backups','controller-update-'+ID);
const STAGE=path.win32.join(BACKUP,'stage');
const BACKLOG=path.win32.join(MAINT,'backlog',ID+'.json');
// The archive is deliberately outside backups/controller-update-<id> so the
// original BackupRoot can be moved atomically and be truly ABSENT for successor admission.
const ARCHIVE=path.win32.join(CONTROL,'recovery-archives',ID,'drain-archive-v1');
const ARCHIVE_BACKUP=path.win32.join(ARCHIVE,'backup-root');
const ARCHIVE_STAGE=path.win32.join(ARCHIVE_BACKUP,'stage');
const ARCHIVE_BACKLOG=path.win32.join(ARCHIVE,'backlog.json');
const JOURNAL=path.win32.join(ARCHIVE,'transaction.jsonl');
const APPROVAL_FILE=path.win32.join(CHECKOUT,...APPROVAL_REL.split('/'));
const GIT='C:/Program Files/Git/cmd/git.exe';
const GH='C:/Program Files/GitHub CLI/gh.exe';
const SHA=/^[a-f0-9]{64}$/;
const SHA40=/^[a-f0-9]{40}$/;
const fail=(code,counts=null)=>Object.freeze({schema:'ZGMINI_7735_OWNER_ARCHIVE_ADAPTER_V1',
 status:'BLOCKED',code,originalRequestId:ID,
 archiveAuthorized:false,executeAuthorized:false,
 operationalWrites:counts?counts.renames+counts.journalRecords:0,
 archiveMoves:counts?.renames??0,journalRecords:counts?.journalRecords??0,
 reconciliationRequired:counts?counts.renames>0||counts.journalRecords>0:false,
 originalRequestRetried:false});
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
const codeOf=e=>/^[A-Z][A-Z0-9_]{0,95}$/.test(e?.code??'')?e.code:'OWNER_ARCHIVE_UNVERIFIED';

function sameStat(a,b){
 return a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&
  a.mtimeMs===b.mtimeMs&&a.ctimeMs===b.ctimeMs&&a.nlink===b.nlink;
}
function pathParts(root,file){
 const base=path.win32.resolve(root),target=path.win32.resolve(file);
 const rel=path.win32.relative(base,target);
 need(rel!==''&&!path.win32.isAbsolute(rel)&&rel!=='..'&&
  !rel.startsWith('..\\'),'ARCHIVE_PATH_OUTSIDE_FIXED_ROOT');
 return rel.split(path.win32.sep).filter(Boolean);
}
function stableBytes(file,root,maxBytes=2*1024*1024){
 const parts=pathParts(root,file);
 let current=path.win32.resolve(root);
 let before=null;
 for(let i=0;i<parts.length;i++){
  current=path.win32.join(current,parts[i]);
  const st=fs.lstatSync(current);
  need(!st.isSymbolicLink(),'ARCHIVE_REPARSE_POINT_DENIED');
  if(i<parts.length-1)need(st.isDirectory(),'ARCHIVE_PARENT_NOT_DIRECTORY');
  else{
   need(st.isFile()&&st.nlink===1&&st.size>=1&&st.size<=maxBytes,
    'ARCHIVE_FILE_TYPE_OR_SIZE_INVALID');
   before=st;
  }
 }
 const real=fs.realpathSync.native(file);
 const baseReal=fs.realpathSync.native(root);
 need(real.toLowerCase().startsWith(baseReal.toLowerCase()+path.win32.sep.toLowerCase()),
  'ARCHIVE_REALPATH_OUTSIDE_ROOT');
 const bytes=fs.readFileSync(real);
 const after=fs.lstatSync(real);
 need(Buffer.isBuffer(bytes)&&bytes.length===before.size&&sameStat(before,after),
  'ARCHIVE_FILE_CHANGED_DURING_READ');
 return bytes;
}
function safeDirectory(dir,root){
 pathParts(root,dir);
 const st=fs.lstatSync(dir);
 need(st.isDirectory()&&!st.isSymbolicLink(),'ARCHIVE_DIRECTORY_UNSAFE');
 const real=fs.realpathSync.native(dir),base=fs.realpathSync.native(root);
 need(real.toLowerCase().startsWith(base.toLowerCase()+path.win32.sep.toLowerCase()),
  'ARCHIVE_DIRECTORY_REALPATH_UNSAFE');
 return fs.readdirSync(dir);
}
function ensureSafeDirectoryTree(dir,root){
 const parts=pathParts(root,dir);
 let current=path.win32.resolve(root);
 for(const part of parts){
  current=path.win32.join(current,part);
  try{safeDirectory(current,root);}
  catch(error){
   if(error?.code!=='ENOENT')throw error;
   fs.mkdirSync(current,{recursive:false});
   safeDirectory(current,root);
  }
 }
}
function inspectStageAt(root){
 safeDirectory(root,CONTROL);
 const top=safeDirectory(root,CONTROL).sort();
 need(JSON.stringify(top)===JSON.stringify(['config','controller','host.json']),
  'ARCHIVE_STAGE_LAYOUT_INVALID');
 const controllerDir=path.win32.join(root,'controller');
 const configDir=path.win32.join(root,'config');
 const controllers=safeDirectory(controllerDir,CONTROL).sort();
 const configs=safeDirectory(configDir,CONTROL).sort();
 need(controllers.length>=1&&controllers.length<=160&&
  controllers.every(n=>/^[a-z0-9-]+\.mjs$/.test(n))&&
  JSON.stringify(configs)===JSON.stringify(['operations.json']),
  'ARCHIVE_STAGE_LAYOUT_INVALID');
 const rels=[...controllers.map(n=>'controller/'+n),'config/operations.json'].sort();
 const rows=[];let total=0;
 for(const rel of rels){
  const bytes=stableBytes(path.win32.join(root,...rel.split('/')),CONTROL);
  total+=bytes.length;need(total<=16*1024*1024,'ARCHIVE_STAGE_SIZE_LIMIT');
  rows.push({path:rel,sha256:digest(bytes)});
 }
 const hostBytes=stableBytes(path.win32.join(root,'host.json'),CONTROL,262144);
 const host=JSON.parse(hostBytes.toString('utf8'));
 const hashes=host?.controllerFiles;
 need(host?.controllerSourceSha===TARGET&&hashes&&
  typeof hashes==='object'&&!Array.isArray(hashes)&&
  Object.keys(hashes).length===rows.length&&
  rows.every(r=>hashes[r.path]===r.sha256),'ARCHIVE_STAGE_HOST_MISMATCH');
 return {rows,hostBytes,hostSha256:digest(hostBytes),
  treeSha256:digest(Buffer.from(JSON.stringify(rows)))};
}
function stableJson(file,root,maxBytes=262144){
 const bytes=stableBytes(file,root,maxBytes);
 const value=JSON.parse(bytes.toString('utf8'));
 need(value&&typeof value==='object'&&!Array.isArray(value),'ARCHIVE_JSON_INVALID');
 return {bytes,value,sha256:digest(bytes)};
}
function approvalManifest(){
 const {bytes,value,sha256}=stableJson(APPROVAL_FILE,CHECKOUT,16384);
 need(sha256===APPROVAL_SHA,'ARCHIVE_APPROVAL_SOURCE_PIN_MISMATCH');
 need(value.schema==='ZGMINI_PC_CONTROLLER_ARCHIVE_APPROVAL_V1'&&
  value.approved===true&&value.operation==='ARCHIVE_BLOCKED_CONTROLLER_DRAIN_STAGE_BACKLOG'&&
  value.requestId===ID&&value.issueNumber===ISSUE&&
  value.installedControllerSha===BEFORE&&value.targetControllerSha===TARGET&&
  value.originalPackageSha256==='8f0f6d557876b075a87a97d7c8e7e7bd7775fc506c8f62e8c487156ea852bb3c'&&
  value.originalManifestSha256==='93cfc22e4bc7685045854a4b501361bdd602da4c231d2d44c62490bab111a2d2'&&
  value.originalRequestLedgerSha256==='bc91f6507ee84417c79a58334b12d83dfec644db704c46f493b1823dbfee5339'&&
  value.originalEffectClaimSha256==='ef8e0a727da0a4afa4d8eac1b74af5dd2cc8eabd2dac857574383721a51aea0b'&&
  value.originalEffectKeySha256==='8dcca03fdd52af7f8416ac3cba5b6cfc64b5fd7065966fa3ffe3b506975b8008'&&
  value.originalHostMetadataSha256==='4cb5e2458a0fd8204e729dd815f25041331ca2c170b22c1f406e1e2b43dd07a0'&&
  value.expectedStageFileCount===140&&
  value.expectedStageTreeSha256==='8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04'&&
  value.expectedStageHostSha256==='a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e'&&
  value.expectedBacklogSha256==='1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9'&&
  value.archiveDirectory==='drain-archive-v1','ARCHIVE_APPROVAL_CONTRACT_INVALID');
 return {bytes,value,sha256};
}
function git(args,encoding='utf8'){
 return execFileSync(GIT,['-C',CHECKOUT,...args],{
  windowsHide:true,shell:false,encoding,timeout:20000,maxBuffer:2_000_000,
  env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}
 });
}
function ghJson(route){
 return JSON.parse(execFileSync(GH,['api','repos/'+REPO+'/'+route],{
  windowsHide:true,shell:false,encoding:'utf8',timeout:30000,maxBuffer:2_000_000
 }));
}
function workflowState(){
 const response=ghJson('actions/workflows/pc-job.yml');
 return response?.state==='active'?'active':response?.state??'unknown';
}
function sourceCheckoutClean(){
 const head=git(['rev-parse','HEAD']).trim();
 need(SHA40.test(head),'ARCHIVE_SOURCE_HEAD_UNVERIFIED');
 const main=ghJson('commits/main');
 need(main?.sha===head,'ARCHIVE_SOURCE_NOT_CURRENT_MAIN');
 const approvalFromHead=git(['show','HEAD:'+APPROVAL_REL],null);
 need(approvalFromHead.equals(fs.readFileSync(APPROVAL_FILE)),'ARCHIVE_APPROVAL_HEAD_DRIFT');
 // Only paths consumed by the archive executor are relevant; unrelated local
 // notes/docs do not block the fixed effect.
 const status=git(['status','--porcelain','--untracked-files=all','--',
  'tools/controller-7735-owner-archive-adapter.mjs',
  'tools/controller-7735-archive-transaction.mjs',
  'tools/controller-7735-stage-archive-preflight.mjs',
  'tools/controller-7735-stage-content-readonly.mjs',
  'tools/controller-7735-backlog-byte-readonly.mjs',
  'tools/controller-7735-original-cas-readonly.mjs',
  'approvals/controller-archives/'+ID+'.json',
  '.github/workflows/intake-focused-regression.yml']).trim();
 return status==='';
}
function verifiedProtectedSnapshot(){
 const value=protectedSnapshot();
 const files=value?.files,tasks=value?.tasks;
 need(files&&typeof files==='object'&&!Array.isArray(files)&&
  ['config.json','quota-runner.cmd','run-local.cmd'].every(k=>SHA.test(files[k]??'')),
  'ARCHIVE_PROTECTED_WRITER_STATE_UNVERIFIED');
 need(tasks&&typeof tasks==='object'&&
  SHA.test(tasks['ZGMINI-PC-Local-Core']??'')&&
  SHA.test(tasks['ZGMINI-PC-Local-Korea']??'')&&
  tasks['ZGMINI-PC-Iran-Progress-R13']==='APPROVED_RETIRED_ABSENT',
  'ARCHIVE_PROTECTED_TASK_STATE_UNVERIFIED');
 return value;
}
function supervisorIdentityVerified(){
 const owner=stableJson(path.win32.join(CONTROL,'leases','supervisor','owner.json'),CONTROL,32768).value;
 const status=stableJson(path.win32.join(CONTROL,'SUPERVISOR_STATUS.json'),CONTROL,65536).value;
 if(!Number.isSafeInteger(owner.pid)||owner.pid<=0||owner.pid!==status.pid||
  !/^[0-9a-f-]{36}$/i.test(owner.nonce??'')||
  !Number.isFinite(owner.bootAt)||
  Math.abs(owner.bootAt-(Date.now()-os.uptime()*1000))>=10000||
  !Number.isFinite(Date.parse(status.at))||Date.now()-Date.parse(status.at)>=45000||
  status.mode!=='LISTENING'||!Array.isArray(status.children)||status.children.length!==6)
  return false;
 try{process.kill(owner.pid,0);return true;}catch(e){return e?.code==='EPERM';}
}
function installedControllerVerified(recovery){
 if(recovery?.actualControllerSha!==BEFORE)return false;
 const host=stableJson(path.win32.join(CONTROL,'host.json'),CONTROL,262144).value;
 const files=host?.controllerFiles;
 if(host?.controllerSourceSha!==BEFORE||!files||typeof files!=='object'||
  Array.isArray(files)||Object.keys(files).length<1)return false;
 for(const [rel,expected] of Object.entries(files)){
  if(!/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(rel)||
   !SHA.test(expected??''))return false;
  const bytes=stableBytes(path.win32.join(CONTROL,...rel.split('/')),CONTROL);
  if(digest(bytes)!==expected)return false;
 }
 return true;
}
function originalIssueVerified(approval){
 const repo=ghJson('repos/'+REPO);
 need(repo?.id===1442936296&&repo?.owner?.id===327938088&&
  repo?.full_name===REPO&&repo?.private===false,'ARCHIVE_CONTROL_REPOSITORY_UNVERIFIED');
 const pkg=stableJson(path.win32.join(MAINT,'approved',ID+'.json'),MAINT,262144).value;
 const request=pkg?.issue;
 const row=ghJson('issues/'+ISSUE);
 return pkg?.actor==='ansqhd5774-Choi'&&pkg?.issueNumber===ISSUE&&
  request?.schema==='ZGMINI_PC_MAINTENANCE_REQUEST_V1'&&
  request.requestId===ID&&request.operation==='controller-update'&&
  request.controlRepository===REPO&&request.targetControllerSha===TARGET&&
  request.approvalManifestSha256===approval.originalManifestSha256&&
  row?.number===ISSUE&&row?.state==='open'&&row?.title==='pc-controller-update'&&
  row?.user?.login==='ansqhd5774-Choi'&&row?.user?.id===327938088&&
  row?.body===JSON.stringify(request)&&Array.isArray(row.labels)&&
  row.labels.some(x=>x.name==='pc-maintenance')&&
  row.labels.some(x=>x.name==='pc-independent');
}
function exactCas(cas,approval){
 return cas?.schema==='ZGMINI_7735_ORIGINAL_CAS_CONTENT_A_V1'&&
  cas.status==='OBSERVED'&&
  cas.code==='ORIGINAL_B_EFFECT_AND_BACKLOG_BYTES_READONLY_VERIFIED'&&
  cas.approvedPackage?.status==='MATCHED'&&
  cas.approvedPackage.sha256===approval.originalPackageSha256&&
  cas.approvedPackage.manifestSha256===approval.originalManifestSha256&&
  cas.approvedPackage.allowFileCount===3&&
  cas.requestLedger?.status==='MATCHED'&&cas.requestLedger.issueNumber===ISSUE&&
  cas.requestLedger.terminalStatus==='BLOCKED'&&
  cas.requestLedger.sha256===approval.originalRequestLedgerSha256&&
  cas.effectClaim?.status==='MATCHED'&&
  cas.effectClaim.sha256===approval.originalEffectClaimSha256&&
  cas.effectClaim.effectKeySha256===approval.originalEffectKeySha256&&
  cas.host?.status==='MATCHED'&&
  cas.host.hostMetadataMatchesOriginal===true&&
  cas.host.sha256===approval.originalHostMetadataSha256&&
  cas.successor?.requestLedger==='ABSENT'&&cas.successor?.effectClaim==='ABSENT'&&
  cas.archiveAuthorized===false&&cas.executionAuthorized===false&&
  cas.recoveryEligible===false&&cas.operationalWrites===0&&
  cas.providerCalls===0&&cas.d1Writes===0;
}
function archivedBacklogProof(){
 const bytes=stableBytes(ARCHIVE_BACKLOG,CONTROL,131072);
 return project7735BacklogBytes(bytes);
}
function archivedEvidence(approval){
 const backupEntries=safeDirectory(ARCHIVE_BACKUP,CONTROL).sort();
 need(JSON.stringify(backupEntries)===JSON.stringify(['stage']),
  'ARCHIVE_BACKUP_LAYOUT_INVALID');
 const stage=inspectStageAt(ARCHIVE_STAGE);
 need(stage.rows.length===approval.expectedStageFileCount&&
  stage.treeSha256===approval.expectedStageTreeSha256&&
  stage.hostSha256===approval.expectedStageHostSha256,
  'ARCHIVE_STAGE_BYTES_MISMATCH');
 const backlog=archivedBacklogProof();
 need(backlog.status==='OBSERVED'&&backlog.backlogSha256===approval.expectedBacklogSha256&&
  backlog.closedWindows===1&&backlog.replayCount===0,
  'ARCHIVE_BACKLOG_BYTES_MISMATCH');
 return {stage,backlog};
}
function readLedgerView(){
 const result=readMaintenanceRecoveryStatus(ID);
 return {result,ledgerDigest:digest(Buffer.from(JSON.stringify(result.ledger??null)))};
}
function assertOriginalLedgerStill(pinned){
 const current=readLedgerView();
 need(current.ledgerDigest===pinned,'ARCHIVE_ORIGINAL_LEDGER_CHANGED');
 return current.result;
}
function fixedPathsAbsent(){
 const artifacts=readMaintenanceRecoveryStatus(ID).artifacts;
 const states=artifacts?.artifacts;
 return artifacts?.status==='OBSERVED'&&
  ['backupRoot','stageRoot','snapshotRoot','stagedHost','originalHost',
   'protectedBefore','previousHost'].every(k=>states?.[k]==='ABSENT')&&
  artifacts.backlog?.file==='ABSENT'&&
  artifacts.lease?.directory==='ABSENT';
}
function makeArchivePorts({approval,approvalSha,effects={renames:0,journalRecords:0}}){
 let lock=null,initialProtection=null,originalLedgerDigest=null;
 const isLockOwned=()=>{
  if(!lock)return false;
  try{
   const leaseDir=path.win32.join(MAINT,'leases','controller-install');
   const leaseEntries=safeDirectory(leaseDir,MAINT).sort();
   if(JSON.stringify(leaseEntries)!==JSON.stringify(['owner.json']))return false;
   const record=stableJson(path.win32.join(leaseDir,'owner.json'),MAINT,32768).value;
   const state=maintenanceLockStatus(MAINT,'controller-install');
   return state.held===true&&state.recoveryRequired===false&&
    record.pid===lock.owner.pid&&record.nonce===lock.owner.nonce&&
    record.purpose==='controller-update'&&lock.owner.purpose==='controller-update';
  }catch{return false;}
 };
 const readSnapshot=()=>{
  verifyRecoveryOperator(0,{sourceDesktopAncestry:true});
  const recovery=readMaintenanceRecoveryStatus(ID);
  const stage=inspect7735StageArchiveEvidence();
  const backlog=inspect7735BacklogBytesReadonly();
  const cas=inspect7735OriginalCasReadonly();
  const issueVerified=originalIssueVerified(approval);
  const protection=verifiedProtectedSnapshot();
  if(initialProtection===null)initialProtection=JSON.stringify(protection);
  const protectionSame=JSON.stringify(protection)===initialProtection;
  const controllerVerified=installedControllerVerified(recovery);
  const supervisorVerified=supervisorIdentityVerified();
  const lockState=maintenanceLockStatus(MAINT,'controller-install');
  const owned=isLockOwned();
  const sourceClean=sourceCheckoutClean()&&!fs.existsSync(ARCHIVE);
  const workflow=workflowState();
  const ledger=recovery?.ledger;
  const artifacts=recovery?.artifacts;
  const originalTerminal=ledger?.requestId===ID&&ledger?.status==='BLOCKED'&&
   ledger?.phase==='BLOCKED'&&ledger?.code==='DRAIN_WAIT_TIMEOUT'&&
   ledger?.failureOperation==='waitForDrain'&&
   artifacts?.lease?.directory===(owned?'PRESENT':'ABSENT');
  const snapshot={
   original:{requestId:ID,issueNumber:ISSUE,ledger,
    artifacts:artifacts?{...artifacts,lease:{...artifacts.lease}}:null},
   local:{installedSha:recovery?.actualControllerSha,
    controllerFilesVerified:controllerVerified,
    protectedStateUnchanged:protectionSame,
    supervisorIdentityVerified:supervisorVerified,
    maintenanceFilesVerified:true,sourceClean,
    workflowState:workflow,
    installLockHeld:lockState.held,
    installLockRecoveryRequired:lockState.recoveryRequired,
    installLockOwnerVerified:owned},
   runner:{originalOwnerAlive:originalTerminal&&(!lockState.held||owned)?false:true,
    controllerInstallerActive:lockState.held&&!owned,
    originalRequestReplaying:!(originalTerminal&&!lockState.recoveryRequired),
    effectClaimMatchesOriginal:cas?.effectClaim?.status==='MATCHED'},
   approval:{requestId:ID,targetSha:TARGET,
    originalPackageAuthentic:exactCas(cas,approval),
    originalIssueAuthentic:issueVerified,
    originalManifestSha256:cas?.approvedPackage?.manifestSha256,
    expectedStageTreeSha256:approval.expectedStageTreeSha256,
    expectedStageHostSha256:approval.expectedStageHostSha256,
    expectedBacklogSha256:approval.expectedBacklogSha256,
    expectedFileCount:approval.expectedStageFileCount},
   stage:{files:stage?.files,
    exactRequestNamespace:stage?.status==='OBSERVED',
    noSymlinksOrReparsePoints:stage?.status==='OBSERVED',
    onlyAllowlistedFiles:stage?.status==='OBSERVED',
    stageHostVerified:stage?.sourcePinned===true,
    originalBacklogBytesVerified:backlog?.status==='OBSERVED',
    originalBacklogSha256:backlog?.backlogSha256,
    originalBacklogClosed:backlog?.status==='OBSERVED'&&backlog.closedWindows===1,
    originalBacklogReplayCount:backlog?.replayCount,
    originalStageTreeDigest:stage?.stageTreeSha256,
    originalStageHostDigest:stage?.stageHostSha256,
    originalManifestSha256:cas?.approvedPackage?.manifestSha256}
  };
  if(originalLedgerDigest===null)originalLedgerDigest=digest(Buffer.from(JSON.stringify(ledger??null)));
  return snapshot;
 };
 const ports={
  observe:async()=>readSnapshot(),
  acquire:async()=>{
   need(!lock,'ARCHIVE_LOCK_ALREADY_ACQUIRED');
   lock=acquireMaintenanceLock(MAINT,'controller-install',{purpose:'controller-update'});
   need(isLockOwned(),'ARCHIVE_OWNER_LOCK_READBACK_FAILED');
  },
  assertOwned:async()=>isLockOwned(),
  journal:async step=>{
   need(lock&&isLockOwned(),'ARCHIVE_JOURNAL_OWNER_MISSING');
   need(['PREPARED','STAGE_ARCHIVED','BACKLOG_ARCHIVED','COMPLETE'].includes(step),
    'ARCHIVE_JOURNAL_STEP_INVALID');
   const existed=fs.existsSync(JOURNAL);
   if(!existed)ensureSafeDirectoryTree(ARCHIVE,CONTROL);
   else safeDirectory(ARCHIVE,CONTROL);
   if(existed){
    const st=fs.lstatSync(JOURNAL);
    need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<65536,
     'ARCHIVE_JOURNAL_UNSAFE');
   }else need(step==='PREPARED','ARCHIVE_JOURNAL_START_INVALID');
   const row=JSON.stringify({schema:'ZGMINI_7735_ARCHIVE_JOURNAL_V1',
    requestId:ID,step,approvalSha256:approvalSha,pinned:planPins(approval),
    at:new Date().toISOString()})+'\n';
   const fd=fs.openSync(JOURNAL,existed?'a':'wx',0o600);
   try{fs.writeFileSync(fd,row,'utf8');fs.fsyncSync(fd);effects.journalRecords++;}finally{fs.closeSync(fd);}
  },
  archiveStage:async pinned=>{
   need(lock&&isLockOwned(),'ARCHIVE_STAGE_OWNER_MISSING');
   need(pinned.stageTree===approval.expectedStageTreeSha256&&
    pinned.stageHost===approval.expectedStageHostSha256,'ARCHIVE_STAGE_PLAN_MISMATCH');
   safeDirectory(ARCHIVE,CONTROL);
   need(!fs.existsSync(ARCHIVE_BACKUP),'ARCHIVE_STAGE_TARGET_EXISTS');
   const backupEntries=safeDirectory(BACKUP,CONTROL).sort();
   need(JSON.stringify(backupEntries)===JSON.stringify(['stage']),
    'ARCHIVE_ORIGINAL_BACKUP_LAYOUT_INVALID');
   const source=inspectStageAt(STAGE);
   need(source.treeSha256===pinned.stageTree&&
    source.hostSha256===pinned.stageHost,'ARCHIVE_STAGE_SOURCE_CHANGED');
   // Move the entire original BackupRoot, not just its stage child. This leaves
   // no empty BackupRoot that could suppress the original B successor.
   fs.renameSync(BACKUP,ARCHIVE_BACKUP);
   effects.renames++;
   need(!fs.existsSync(BACKUP),'ARCHIVE_ORIGINAL_BACKUP_ROOT_STILL_PRESENT');
   const archivedLayout=safeDirectory(ARCHIVE_BACKUP,CONTROL).sort();
   need(JSON.stringify(archivedLayout)===JSON.stringify(['stage']),
    'ARCHIVE_BACKUP_LAYOUT_MISMATCH');
   const target=inspectStageAt(ARCHIVE_STAGE);
   return {sourceAbsent:true,originalBackupRootAbsent:!fs.existsSync(BACKUP),
    archiveByteVerified:target.treeSha256===pinned.stageTree&&
     target.hostSha256===pinned.stageHost,
    archiveTreeSha256:target.treeSha256,archiveHostSha256:target.hostSha256};
  },
  archiveBacklog:async pinned=>{
   need(lock&&isLockOwned(),'ARCHIVE_BACKLOG_OWNER_MISSING');
   need(pinned.backlog===approval.expectedBacklogSha256,'ARCHIVE_BACKLOG_PLAN_MISMATCH');
   need(!fs.existsSync(ARCHIVE_BACKLOG),'ARCHIVE_BACKLOG_TARGET_EXISTS');
   const source=stableBytes(BACKLOG,MAINT,131072);
   need(digest(source)===pinned.backlog,'ARCHIVE_BACKLOG_SOURCE_CHANGED');
   fs.renameSync(BACKLOG,ARCHIVE_BACKLOG);
   effects.renames++;
   need(!fs.existsSync(BACKLOG),'ARCHIVE_BACKLOG_SOURCE_STILL_PRESENT');
   const target=stableBytes(ARCHIVE_BACKLOG,CONTROL,131072);
   return {sourceAbsent:true,archiveByteVerified:digest(target)===pinned.backlog,
    archiveSha256:digest(target)};
  },
  verifyPost:async pinned=>{
   need(lock&&isLockOwned(),'ARCHIVE_POST_OWNER_LOCK_MISSING');
   const archived=archivedEvidence(approval);
   const recovery=readMaintenanceRecoveryStatus(ID);
   const cas=inspect7735OriginalCasReadonly({backlogContent:archived.backlog});
   const casSame=exactCas(cas,approval);
   const protectedSame=JSON.stringify(verifiedProtectedSnapshot())===initialProtection;
   const ledgerSame=digest(Buffer.from(JSON.stringify(recovery.ledger??null)))===originalLedgerDigest;
   const installedSame=installedControllerVerified(recovery);
   const workflow=workflowState();
   return {
    originalArtifacts:recovery.artifacts,
    originalStageAbsent:!fs.existsSync(STAGE),
    originalBackupRootAbsent:!fs.existsSync(BACKUP),
    originalBacklogAbsent:!fs.existsSync(BACKLOG),
    archivedStageAndHostVerified:archived.stage.treeSha256===pinned.stageTree&&
     archived.stage.hostSha256===pinned.stageHost,
    archivedBacklogVerified:archived.backlog.backlogSha256===pinned.backlog,
    installedControllerUnchanged:installedSame&&recovery.actualControllerSha===BEFORE,
    protectedStateUnchanged:protectedSame,
    originalLedgerUnchanged:ledgerSame&&casSame&&
     cas.requestLedger?.sha256===approval.originalRequestLedgerSha256,
    effectClaimUnchanged:cas.effectClaim?.status==='MATCHED'&&
     cas.effectClaim.sha256===approval.originalEffectClaimSha256&&
     cas.effectClaim.effectKeySha256===approval.originalEffectKeySha256,
    intakeActive:workflow==='active',
    ownerLockStillHeld:isLockOwned()
   };
  },
  release:async({retain})=>{
   if(!lock&&retain){
    // Post-release CAS drift may need a new recovery barrier. Create it only
    // when the fixed install lease is still absent; never steal a foreign lock.
    lock=acquireMaintenanceLock(MAINT,'controller-install',{purpose:'controller-update'});
    lock.holdForRecovery();
    return;
   }
   if(!lock)return;
   need(isLockOwned(),'ARCHIVE_RELEASE_OWNER_DRIFT');
   if(retain)lock.holdForRecovery();
   else lock.release();
   if(!retain)lock=null;
  },
  verifyReleased:async pinned=>{
   need(!maintenanceLockStatus(MAINT,'controller-install').held,
    'ARCHIVE_OWNER_LOCK_STILL_HELD');
   const archived=archivedEvidence(approval);
   const recovery=readMaintenanceRecoveryStatus(ID);
   const cas=inspect7735OriginalCasReadonly({backlogContent:archived.backlog});
   const casSame=exactCas(cas,approval);
   const protectionSame=JSON.stringify(verifiedProtectedSnapshot())===initialProtection;
   const ledgerSame=digest(Buffer.from(JSON.stringify(recovery.ledger??null)))===originalLedgerDigest;
   const installedSame=installedControllerVerified(recovery)&&recovery.actualControllerSha===BEFORE;
   const workflow=workflowState();
   return {
    originalArtifacts:recovery.artifacts,
    installLeaseAbsent:maintenanceLockStatus(MAINT,'controller-install').held===false,
    installedControllerUnchanged:installedSame,
    protectedStateUnchanged:protectionSame,
    originalLedgerUnchanged:ledgerSame&&casSame&&
     cas.requestLedger?.sha256===approval.originalRequestLedgerSha256,
    effectClaimUnchanged:casSame&&cas.effectClaim?.sha256===approval.originalEffectClaimSha256&&
     cas.effectClaim?.effectKeySha256===approval.originalEffectKeySha256,
    archivedStageAndHostVerified:archived.stage.treeSha256===pinned.stageTree&&
     archived.stage.hostSha256===pinned.stageHost,
    archivedBacklogVerified:archived.backlog.backlogSha256===pinned.backlog,
    intakeActive:workflow==='active'
   };
  }
 };
 return {ports,effects};
}
function planPins(approval){
 return {stageTree:approval.expectedStageTreeSha256,
  stageHost:approval.expectedStageHostSha256,
  originalManifest:approval.originalManifestSha256,
  backlog:approval.expectedBacklogSha256};
}
function authorizeOwnerEnvironment(){
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC'&&
  !process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&!process.env.GITHUB_RUN_ID,
  'OWNER_ARCHIVE_WINDOWS_DESKTOP_REQUIRED');
 verifyRecoveryOperator(0,{sourceDesktopAncestry:true});
}
export async function inspect7735OwnerArchive({verifyOwner=authorizeOwnerEnvironment}={}){
 try{
  authorizeOwnerEnvironment();
  if(verifyOwner!==authorizeOwnerEnvironment)verifyOwner();
  const {value:approval,sha256:approvalSha}=approvalManifest();
  const {ports}=makeArchivePorts({approval,approvalSha});
  const snapshot=await ports.observe();
  const plan=prepare7735ArchivePlan(snapshot);
  return Object.freeze({schema:'ZGMINI_7735_OWNER_ARCHIVE_PREPARE_V1',
   status:plan.status,code:plan.code??'OWNER_ARCHIVE_PREPARE_BLOCKED',
   originalRequestId:ID,stagePinned:plan.status==='EVIDENCE_READY',
   backlogPinned:plan.status==='EVIDENCE_READY',
   originalEffectClaimPinned:snapshot.runner.effectClaimMatchesOriginal===true&&
    snapshot.approval.originalPackageAuthentic===true,
   archiveAuthorized:false,executeAuthorized:false,operationalWrites:0});
 }catch(error){return fail(codeOf(error));}
}
export async function execute7735OwnerArchive({verifyOwner=authorizeOwnerEnvironment}={}){
 authorizeOwnerEnvironment();
 if(verifyOwner!==authorizeOwnerEnvironment)verifyOwner();
 const {value:approval,sha256:approvalSha}=approvalManifest();
 const effects={renames:0,journalRecords:0};
 const {ports}=makeArchivePorts({approval,approvalSha,effects});
 try{
  const snapshot=await ports.observe();
  const plan=prepare7735ArchivePlan(snapshot);
  need(plan.status==='EVIDENCE_READY'&&plan.executeAuthorized===false&&
   plan.operationalWrites===0,'ARCHIVE_PREPARE_NOT_ELIGIBLE');
  const result=await coordinate7735ArchivePlan(plan,ports);
  return Object.freeze({...result,operationalWrites:effects.renames+effects.journalRecords,
   archiveMoves:effects.renames,journalRecords:effects.journalRecords,
   reconciliationRequired:false,originalRequestRetried:false});
 }catch(error){return fail(codeOf(error),effects);}
}
export async function main(args=process.argv.slice(2)){
 if(args.length!==1||!['--prepare','--execute'].includes(args[0]))
  return fail('OWNER_ARCHIVE_FIXED_FLAGS_ONLY');
 if(args[0]==='--prepare')return inspect7735OwnerArchive();
 return execute7735OwnerArchive().catch(error=>fail(codeOf(error)));
}
if(process.argv[1]&&path.win32.resolve(process.argv[1])===
 path.win32.resolve('E:/ZGmini/projects/zgmini-pc-control/tools/controller-7735-owner-archive-adapter.mjs')){
 main().then(result=>process.stdout.write(JSON.stringify(result)+'\n'))
  .catch(()=>{process.stdout.write(JSON.stringify(fail('OWNER_ARCHIVE_UNVERIFIED'))+'\n');process.exitCode=1;});
}
