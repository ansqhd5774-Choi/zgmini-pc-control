// #7735 fixed Windows Desktop Owner archive executor.
// This is the single bridge between the reviewed reservation, fixed archive IO,
// and journaled transaction. It accepts no caller-selected path, ID, PID, SHA,
// command, or Issue body. It never installs a Controller or removes an Effect Claim.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {
 verifyRecoveryOperator,readMaintenanceRecoveryStatus,protectedSnapshot
} from './update.mjs';
import {verifyMaintenanceManifest} from './maintenance-recovery.mjs';
import {inspect7735StageContentReadonly} from './controller-7735-stage-content-readonly.mjs';
import {inspect7735BacklogBytesReadonly} from './controller-7735-backlog-byte-readonly.mjs';
import {inspect7735OriginalCasReadonly} from './controller-7735-original-cas-readonly.mjs';
import {prepare7735ArchivePlan,coordinate7735ArchivePlan} from './controller-7735-archive-transaction.mjs';
import {create7735FixedArchiveIo,inspect7735FixedArchiveReadback} from './controller-7735-fixed-archive-io.mjs';
import {create7735OwnerReservation} from './controller-7735-owner-reservation.mjs';
import {create7735SharedOwnerLease} from './controller-7735-shared-owner-lease.mjs';

const ID='pc-update-77160000-0000-4000-8000-202612160001';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi';
const ISSUE=7726;
const OLD='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const TARGET='9e5e8f419a95cc72c088cf48ff709626cca69e6c';
const MANIFEST_SHA='c5d9dd551fc98674129645d4447e48cedd952eb5e89dfb57f7c33e10c9ccd858';
const APPROVAL_PATH='approvals/controller-archive/'+ID+'.json';
const ROOT='E:/ZGmini/automation';
const CONTROL=path.win32.join(ROOT,'pc-control');
const MAINT=path.win32.join(ROOT,'pc-maintenance');
const BACKUP=path.win32.join(CONTROL,'backups','controller-update-'+ID);
const STAGE=path.win32.join(BACKUP,'stage');
const BACKLOG=path.win32.join(MAINT,'backlog',ID+'.json');
const RECOVERY=path.win32.join(MAINT,'recovery');
const ARCHIVED_BACKUP=path.win32.join(RECOVERY,'7735-'+ID+'-original-backup');
const ARCHIVED_BACKLOG=path.win32.join(RECOVERY,'7735-'+ID+'-original-backlog.json');
const RESERVATION=path.win32.join(MAINT,'leases','controller-recovery');
const GIT='git';
const GH='C:/Program Files/GitHub CLI/gh.exe';
const REPO_ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const SHA=/^[a-f0-9]{64}$/;
export function isExactMainCheckout({branch,head,remote}={}){
 return (branch==='main'||branch==='')&&/^[a-f0-9]{40}$/.test(head??'')&&head===remote;
}
export function is7735ReleasedOwnerPhase(phase){
 return phase==='RELEASED'||phase==='JOURNAL_COMPLETE';
}
const fail=code=>Object.freeze({schema:'ZGMINI_7735_OWNER_ARCHIVE_EXECUTION_V1',
 status:'BLOCKED',code,requestId:ID,issueNumber:ISSUE,
 archiveAuthorized:false,executionAuthorized:false,controllerInstalled:false,
 effectClaimRemoved:false,originalRequestRetried:false,operationalWrites:0});
const digest=b=>createHash('sha256').update(b).digest('hex');
const need=(v,code)=>{if(!v)throw Object.assign(Error(code),{code});};
const safeCode=e=>/^[A-Z][A-Z0-9_]{0,95}$/.test(e?.code??'')?e.code:'OWNER_ARCHIVE_UNVERIFIED';
const json=b=>JSON.parse(b.toString('utf8'));
const ghJson=route=>JSON.parse(execFileSync(GH,['api','repos/'+REPO+'/'+route],{
 encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:4*1024*1024}));
const localPath=(root,rel)=>path.win32.join(root,...rel.split('/'));
const fixedFile=(file,max=4*1024*1024)=>{
 const before=fs.lstatSync(file);
 need(before.isFile()&&!before.isSymbolicLink()&&before.nlink===1&&
  before.size>0&&before.size<=max,'OWNER_ARCHIVE_FILE_UNSAFE');
 const bytes=fs.readFileSync(file);
 const after=fs.lstatSync(file);
 need(Buffer.isBuffer(bytes)&&bytes.length===before.size&&
  after.isFile()&&!after.isSymbolicLink()&&after.nlink===1&&
  after.dev===before.dev&&after.ino===before.ino&&
  after.size===before.size&&after.mtimeMs===before.mtimeMs&&
  after.ctimeMs===before.ctimeMs,'OWNER_ARCHIVE_FILE_DRIFT');
 return bytes;
};
const safeExists=file=>{
 try{const st=fs.lstatSync(file);return {exists:true,stat:st};}
 catch(e){if(e?.code==='ENOENT')return {exists:false,stat:null};throw Object.assign(Error('OWNER_ARCHIVE_PATH_UNVERIFIED'),{code:'OWNER_ARCHIVE_PATH_UNVERIFIED'});}
};
function verifyDesktop(){
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC'&&
  !process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&!process.env.GITHUB_RUN_ID,
  'ARCHIVE_DESKTOP_OWNER_ONLY');
 verifyDesktopOwner();
}
function verifyGitHubIdentity(){
 const user=JSON.parse(execFileSync(GH,['api','user'],{
  encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1024*1024}));
 const repository=JSON.parse(execFileSync(GH,['api','repos/'+REPO],{
  encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1024*1024}));
 need(user?.login===OWNER&&user?.id===327938088&&
  repository?.full_name===REPO&&repository?.id===1442936296&&
  repository?.owner?.id===327938088&&!repository?.private,
  'ARCHIVE_GITHUB_OWNER_IDENTITY_UNVERIFIED');
 return true;
}
function verifyDesktopOwner(){
 const proof=verifyRecoveryOperator(0,{sourceDesktopAncestry:true});
 need(proof===undefined||proof===true,'ARCHIVE_OWNER_ATTESTATION_DENIED');
}
function verifyCheckout(){
 verifyGitHubIdentity();
 const branch=execFileSync(GIT,['-C',REPO_ROOT,'branch','--show-current'],{encoding:'utf8'}).trim();
 const head=execFileSync(GIT,['-C',REPO_ROOT,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const remote=ghJson('commits/main').sha;
 need(isExactMainCheckout({branch,head,remote}),
  'ARCHIVE_SOURCE_NOT_EXACT_MAIN');
 const paths=[
  'tools/update.mjs','tools/maintenance-recovery.mjs',
  'tools/controller-7735-owner-prepare-readonly.mjs',
  'tools/controller-7735-original-cas-readonly.mjs',
  'tools/controller-7735-stage-content-readonly.mjs',
  'tools/controller-7735-backlog-byte-readonly.mjs',
  'tools/controller-7735-stage-archive-preflight.mjs',
  'tools/controller-7735-archive-transaction.mjs',
  'tools/controller-7735-fixed-archive-io.mjs',
  'tools/controller-7735-owner-reservation.mjs',
  'tools/controller-7735-owner-archive-executor.mjs',
  APPROVAL_PATH
 ];
 const dirty=execFileSync(GIT,['-C',REPO_ROOT,'status','--porcelain','--untracked-files=all','--',...paths],
  {encoding:'utf8',windowsHide:true});
 need(dirty.trim()==='','ARCHIVE_SOURCE_CHECKOUT_DIRTY');
 return head;
}
function loadApproval(){
 const bytes=fixedFile(path.join(REPO_ROOT,...APPROVAL_PATH.split('/')),65536);
 need(digest(bytes)===MANIFEST_SHA,'ARCHIVE_APPROVAL_BYTES_CHANGED');
 const remote=execFileSync(GIT,['-C',REPO_ROOT,'show','HEAD:'+APPROVAL_PATH],{
  encoding:'buffer',windowsHide:true,maxBuffer:65536});
 need(Buffer.isBuffer(remote)&&remote.equals(bytes),'ARCHIVE_APPROVAL_MAIN_BLOB_MISMATCH');
 const approval=json(bytes);
 need(approval.schema==='ZGMINI_7735_ARCHIVE_APPROVAL_V1'&&
  approval.requestId===ID&&approval.sourceBranch==='main'&&
  approval.singleUse===true&&approval.preserveOriginalBytes===true&&
  approval.allowControllerInstall===false&&approval.allowClaimDeletion===false&&
  approval.allowOtherTaskChanges===false&&
  approval.archiveScope==='FIXED_BACKUP_AND_BACKLOG_ONLY'&&
  approval.originalIssueNumber===ISSUE&&approval.originalInstalledSha===OLD&&
  approval.targetControllerSha===TARGET&&
  approval.originalManifestSha256==='93cfc22e4bc7685045854a4b501361bdd602da4c231d2d44c62490bab111a2d2'&&
  approval.stageTreeSha256==='8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04'&&
  approval.stageHostSha256==='a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e'&&
  approval.backlogSha256==='1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9'&&
  approval.effectClaimSha256==='ef8e0a727da0a4afa4d8eac1b74af5dd2cc8eabd2dac857574383721a51aea0b',
  'ARCHIVE_APPROVAL_SCOPE_MISMATCH');
 return {bytes,approval};
}
function verifyOriginalIssue(packageData){
 const issue=ghJson('issues/'+ISSUE);
 need(issue.number===ISSUE&&issue.state==='open'&&issue.title==='pc-controller-update'&&
  issue.user?.login===OWNER&&issue.user?.id===327938088&&!issue.pull_request&&
  issue.body===JSON.stringify(packageData.issue)&&
  issue.labels?.some(x=>x.name==='pc-maintenance'),
  'ARCHIVE_ORIGINAL_ISSUE_IDENTITY_MISMATCH');
 return true;
}
function verifyInstalledController(){
 const hostBytes=fixedFile(path.win32.join(CONTROL,'host.json'),262144);
 const host=json(hostBytes);
 need(host?.controllerSourceSha===OLD&&host.controllerFiles&&
  typeof host.controllerFiles==='object'&&!Array.isArray(host.controllerFiles),
  'ARCHIVE_INSTALLED_HOST_MISMATCH');
 const rows=Object.entries(host.controllerFiles).sort(([a],[b])=>a.localeCompare(b));
 need(rows.length>=2&&rows.length<=200,'ARCHIVE_INSTALLED_FILE_COUNT');
 for(const [rel,expected] of rows){
  need(/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(rel)&&SHA.test(expected),
   'ARCHIVE_INSTALLED_FILE_SCOPE');
  const bytes=fixedFile(localPath(CONTROL,rel),4*1024*1024);
  need(digest(bytes)===expected,'ARCHIVE_INSTALLED_FILE_DRIFT');
 }
 return {host,hostSha256:digest(hostBytes),fileCount:rows.length};
}
function verifyMaintenance(){
 const installed=json(fixedFile(path.win32.join(MAINT,'MAINTENANCE_INSTALL.json'),131072));
 need(verifyMaintenanceManifest(installed,MAINT),'ARCHIVE_MAINTENANCE_SOURCE_DRIFT');
 return true;
}
function verifySupervisor(){
 const owner=json(fixedFile(path.win32.join(CONTROL,'leases','supervisor','owner.json'),16384));
 const status=json(fixedFile(path.win32.join(CONTROL,'SUPERVISOR_STATUS.json'),65536));
 need(Number.isSafeInteger(owner.pid)&&owner.pid>0&&owner.pid===status.pid&&
  /^[0-9a-f-]{36}$/.test(owner.nonce??'')&&
  Math.abs(owner.bootAt-(Date.now()-os.uptime()*1000))<10000&&
  Number.isFinite(Date.parse(status.at))&&Date.now()-Date.parse(status.at)<45000&&
  status.mode==='LISTENING'&&Array.isArray(status.children)&&status.children.length===6,
  'ARCHIVE_SUPERVISOR_IDENTITY_UNVERIFIED');
 try{process.kill(owner.pid,0);}catch{need(false,'ARCHIVE_SUPERVISOR_NOT_ALIVE');}
 return true;
}
function verifyWorkflow(){
 const workflow=ghJson('actions/workflows/pc-job.yml');
 need(workflow.state==='active','ARCHIVE_INTAKE_NOT_ACTIVE');
 return true;
}
function stageProof(backlogProof,cas){
 const backup=safeExists(BACKUP);
 need(backup.exists&&backup.stat.isDirectory()&&!backup.stat.isSymbolicLink(),
  'ARCHIVE_ORIGINAL_BACKUP_MISSING');
 const backupNames=fs.readdirSync(BACKUP).sort();
 need(JSON.stringify(backupNames)===JSON.stringify(['stage']),
  'ARCHIVE_BACKUP_SCOPE_DRIFT');
 const stageStat=safeExists(STAGE);
 need(stageStat.exists&&stageStat.stat.isDirectory()&&!stageStat.stat.isSymbolicLink(),
  'ARCHIVE_ORIGINAL_STAGE_MISSING');
 const stageNames=fs.readdirSync(STAGE).sort();
 need(JSON.stringify(stageNames)===JSON.stringify(['config','controller','host.json']),
  'ARCHIVE_STAGE_LAYOUT');
 const ctlDir=path.win32.join(STAGE,'controller'),cfgDir=path.win32.join(STAGE,'config');
 for(const p of [ctlDir,cfgDir]){
  const st=fs.lstatSync(p);need(st.isDirectory()&&!st.isSymbolicLink(),'ARCHIVE_STAGE_DIRECTORY_UNSAFE');
 }
 const ctlNames=fs.readdirSync(ctlDir).sort();
 need(ctlNames.length===139&&ctlNames.every(n=>/^[a-z0-9-]+\.mjs$/.test(n)),
  'ARCHIVE_STAGE_FILE_SCOPE');
 need(JSON.stringify(fs.readdirSync(cfgDir).sort())===JSON.stringify(['operations.json']),
  'ARCHIVE_STAGE_CONFIG_SCOPE');
 const rows=[],files=[];let total=0;
 for(const rel of [...ctlNames.map(n=>'controller/'+n),'config/operations.json'].sort()){
  const bytes=fixedFile(localPath(STAGE,rel),4*1024*1024);
  total+=bytes.length;need(total<=16777216,'ARCHIVE_STAGE_BYTES_BOUNDS');
  const sha=digest(bytes);rows.push({path:rel,sha256:sha});
  files.push({path:rel,sha256:sha,exactPinnedBytes:true,safeFile:true,nonHardlinked:true});
 }
 const hostBytes=fixedFile(path.win32.join(STAGE,'host.json'),262144),host=json(hostBytes);
 need(host?.controllerSourceSha===TARGET&&host.controllerFiles&&
  typeof host.controllerFiles==='object'&&!Array.isArray(host.controllerFiles)&&
  Object.keys(host.controllerFiles).length===140&&
  rows.every(x=>host.controllerFiles[x.path]===x.sha256),
  'ARCHIVE_STAGE_HOST_MANIFEST_UNVERIFIED');
 const treeSha=digest(Buffer.from(JSON.stringify(rows))),hostSha=digest(hostBytes);
 need(treeSha==='8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04'&&
  hostSha==='a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e',
  'ARCHIVE_STAGE_PIN_CHANGED');
 need(backlogProof?.status==='OBSERVED'&&backlogProof.backlogSha256==='1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9'&&
  backlogProof.closedWindows===1&&backlogProof.replayCount===0&&
  cas?.backlog?.status==='OBSERVED'&&cas.backlog.sha256===backlogProof.backlogSha256,
  'ARCHIVE_STAGE_BACKLOG_CAS_UNVERIFIED');
 return {files,exactRequestNamespace:true,noSymlinksOrReparsePoints:true,
  onlyAllowlistedFiles:true,stageHostVerified:true,originalBacklogBytesVerified:true,
  originalManifestSha256:cas.approvedPackage.manifestSha256,
  originalStageTreeDigest:treeSha,originalStageHostDigest:hostSha,
  originalBacklogSha256:backlogProof.backlogSha256,
  originalBacklogClosed:true,originalBacklogReplayCount:0};
}
function statusEvidence({ownerLockHeld=false,protectionBaseline}={}){
 const sourceHead=verifyCheckout();
 const recovery=readMaintenanceRecoveryStatus(ID);
 need(recovery?.status==='STATUS'&&!recovery.installedReadbackCode&&
  !recovery.ledgerReadbackCode&&!recovery.lockReadbackCode&&!recovery.artifactReadbackCode,
  'ARCHIVE_RECOVERY_STATUS_UNVERIFIED');
 const stage=inspect7735StageContentReadonly();
 const backlog=inspect7735BacklogBytesReadonly();
 const cas=inspect7735OriginalCasReadonly();
 const installed=verifyInstalledController();
 const maintenanceVerified=verifyMaintenance();
 const supervisorVerified=verifySupervisor();
 const workflowState=verifyWorkflow()?'active':'unknown';
 const packageBytes=fixedFile(path.win32.join(MAINT,'approved',ID+'.json'),262144);
 const packageData=json(packageBytes);
 need(packageData.actor===OWNER&&packageData.issueNumber===ISSUE&&
  packageData.issue?.requestId===ID&&digest(Buffer.from(packageData.manifestRawBase64,'base64'))===
   packageData.issue.approvalManifestSha256,
  'ARCHIVE_ORIGINAL_PACKAGE_UNVERIFIED');
 const issueAuthentic=verifyOriginalIssue(packageData);
 const stageDetails=stage.status==='OBSERVED'?stageProof(backlog,cas):null;
 const protection=protectedSnapshot();
 const protectedSha=digest(Buffer.from(JSON.stringify(protection)));
 const protectedMatches=protectionBaseline?
  JSON.stringify(protection)===JSON.stringify(protectionBaseline):true;
 const lockRecovery=fs.existsSync(path.win32.join(RESERVATION,'RECOVERY_REQUIRED.json'));
 const approval=loadApproval().approval;
 const dynamicApproval={...approval,protectedSnapshotSha256:protectedSha};
 const original={requestId:ID,issueNumber:ISSUE,ledger:{
  requestId:recovery.ledger?.requestId,status:recovery.ledger?.status,
  phase:recovery.ledger?.phase,code:recovery.ledger?.code,
  firstFail:recovery.ledger?.firstFail,failureOperation:recovery.ledger?.failureOperation,
  affectedScope:recovery.ledger?.affectedScope,mutationStarted:recovery.ledger?.mutationStarted,
  intakePaused:recovery.ledger?.intakePaused,workflowEnabled:workflowState==='active',
  installedShaBefore:recovery.ledger?.installedShaBefore??OLD,
  actualInstalledSha:recovery.ledger?.actualInstalledSha??recovery.actualControllerSha,
  targetSha:recovery.ledger?.targetSha??TARGET
 },artifacts:recovery.artifacts};
 const local={installedSha:recovery.actualControllerSha,
  controllerFilesVerified:installed.host.controllerSourceSha===OLD,
  protectedStateUnchanged:protectedMatches,
  supervisorIdentityVerified:supervisorVerified,
  maintenanceFilesVerified:maintenanceVerified,sourceClean:/^[a-f0-9]{40}$/.test(sourceHead),
  workflowState,installLockHeld:recovery.installLock?.held===true,
  ownerReservationHeld:ownerLockHeld,installLockRecoveryRequired:
   recovery.installLock?.recoveryRequired===true||lockRecovery};
 let originalOwnerAlive=null;
 if(recovery.installLock?.held===false||
  (ownerLockHeld===true&&recovery.installLock?.ownerPid===process.pid))originalOwnerAlive=false;
 else if(recovery.installLock?.held===true&&Number.isSafeInteger(recovery.installLock.ownerPid)){
  try{process.kill(recovery.installLock.ownerPid,0);originalOwnerAlive=true;}
  catch(error){originalOwnerAlive=error?.code==='ESRCH'?false:null;}
 }
 const runner={originalOwnerAlive,
  controllerInstallerActive:recovery.installLock?.held===true&&
   !(ownerLockHeld===true&&recovery.installLock?.ownerPid===process.pid),
  originalRequestReplaying:recovery.ledger?.status==='RUNNING',
  effectClaimMatchesOriginal:cas?.status==='OBSERVED'&&cas.effectClaim?.status==='MATCHED'};
 const stageInput=stageDetails??{files:[],exactRequestNamespace:false,
  noSymlinksOrReparsePoints:false,onlyAllowlistedFiles:false,stageHostVerified:false,
  originalBacklogBytesVerified:false};
 const snapshot={original,local,approval:{
  requestId:ID,targetSha:TARGET,originalPackageAuthentic:cas?.approvedPackage?.status==='MATCHED',
  originalIssueAuthentic:issueAuthentic,originalManifestSha256:cas?.approvedPackage?.manifestSha256,
  expectedStageTreeSha256:stage?.stageTreeSha256,
  expectedStageHostSha256:stage?.stageHostSha256,expectedFileCount:stage?.stageFileCount,
  expectedBacklogSha256:backlog?.backlogSha256,
  effectClaimSha256:cas?.effectClaim?.sha256,
  protectedSnapshotSha256:protectedSha
 },stage:stageInput,runner};
 return {snapshot,recovery,stage,backlog,cas,installed,protection,approval:dynamicApproval,
  packageData,issueAuthentic};
}
function expectedArchiveState(phase){
 const stage=['POST_STAGE','JOURNAL_STAGE_ARCHIVED','PRE_BACKLOG','BACKLOG_RENAME',
  'POST_BACKLOG','JOURNAL_BACKLOG_ARCHIVED','JOURNAL_COMPLETE','FINAL','RELEASED'].includes(phase);
 const backlog=['POST_BACKLOG','JOURNAL_BACKLOG_ARCHIVED','JOURNAL_COMPLETE','FINAL','RELEASED'].includes(phase);
 return {stage,backlog};
}
function hashPathStable(file,max=262144){
 const first=fixedFile(file,max),second=fixedFile(file,max);
 need(first.equals(second),'ARCHIVE_CAS_FILE_CHANGED');
 return digest(first);
}
export function project7735OwnerArchiveResult(result){
 return Object.freeze({schema:'ZGMINI_7735_OWNER_ARCHIVE_EXECUTION_V1',
  status:result?.status==='PASS'?'PASS':'BLOCKED',
  code:result?.code??'OWNER_ARCHIVE_UNVERIFIED',requestId:ID,issueNumber:ISSUE,
  stageArchived:result?.status==='PASS',backlogArchived:result?.status==='PASS',
  controllerInstalled:false,effectClaimRemoved:false,originalRequestRetried:false,
  workerVersionAttested:false,operationalWrites:result?.status==='PASS'?12:0,
  providerCalls:0,d1Writes:0});
}
export async function execute7735OwnerArchive({
 platform=process.platform,host=os.hostname(),environment=process.env
}={}){
 // Operator proof is the first operation. No GitHub/local evidence is read before it.
 if(platform!=='win32'||String(host).toUpperCase()!=='PC'||
  environment?.GITHUB_ACTIONS||environment?.RUNNER_NAME||environment?.GITHUB_RUN_ID)
  return fail('ARCHIVE_DESKTOP_OWNER_ONLY');
 try{verifyDesktopOwner();}
 catch{return fail('ARCHIVE_OWNER_ATTESTATION_UNVERIFIED');}
 try{
  const sourceSha=verifyCheckout();
  const {approval:staticApproval}=loadApproval();
  let protectionBaseline=null,baselineCaptured=false,reservation=null,sharedLease=null,archiveIo=null,initialCas=null;
  const initial=statusEvidence({ownerLockHeld:false});
  protectionBaseline=initial.protection;baselineCaptured=true;initialCas=initial.cas;
  need(initial.snapshot.original.requestId===ID&&
   initial.cas.status==='OBSERVED'&&
   initial.cas.approvedPackage.manifestSha256===staticApproval.originalManifestSha256&&
   initial.cas.effectClaim.sha256===staticApproval.effectClaimSha256&&
   initial.cas.requestLedger.status==='MATCHED'&&
   initial.cas.host.status==='MATCHED'&&
   initial.snapshot.local.installedSha===OLD,
   'ARCHIVE_INITIAL_CAS_UNVERIFIED');
  const plan=prepare7735ArchivePlan(initial.snapshot);
  if(plan.status!=='EVIDENCE_READY')return fail(plan.code);
  const dynamicApproval=initial.approval;
  const verifyApproval=x=>{
   const staticKeys=Object.keys(staticApproval);
   return staticKeys.every(k=>x?.[k]===staticApproval[k])&&
    SHA.test(x?.protectedSnapshotSha256??'')&&
    x.protectedSnapshotSha256===digest(Buffer.from(JSON.stringify(protectionBaseline)));
  };
  const verifyLiveCas=phase=>{
   try{
    verifyDesktopOwner();
    need(verifyCheckout()===sourceSha,'ARCHIVE_SOURCE_HEAD_CHANGED');
    need(verifyApproval(dynamicApproval),'ARCHIVE_APPROVAL_READBACK_CHANGED');
    const currentProtection=protectedSnapshot();
    need(JSON.stringify(currentProtection)===JSON.stringify(protectionBaseline),
     'ARCHIVE_PROTECTED_STATE_CHANGED');
    const status=readMaintenanceRecoveryStatus(ID);
    need(status?.status==='STATUS'&&!status.installedReadbackCode&&
     !status.ledgerReadbackCode&&!status.lockReadbackCode&&!status.artifactReadbackCode&&
     status.actualControllerSha===OLD&&
     status.installLock?.held===!(phase==='ADMISSION'||is7735ReleasedOwnerPhase(phase))&&
     status.installLock?.recoveryRequired===false&&
     ((phase==='ADMISSION'||is7735ReleasedOwnerPhase(phase))||
      status.installLock?.ownerPid===process.pid)&&
     status.ledger?.requestId===ID&&status.ledger?.status==='BLOCKED'&&
     status.ledger?.phase==='BLOCKED'&&status.ledger?.code==='DRAIN_WAIT_TIMEOUT'&&
     status.ledger?.failureOperation==='waitForDrain'&&
     status.ledger?.intakePaused===false,
     'ARCHIVE_ORIGINAL_LEDGER_OR_INSTALL_DRIFT');
    need(verifyInstalledController().host.controllerSourceSha===OLD&&
     verifyMaintenance()&&verifySupervisor()&&verifyWorkflow(),
     'ARCHIVE_RUNTIME_PROTECTION_UNVERIFIED');
    verifyOriginalIssue(initial.packageData);
    const casRoot=path.win32.join(MAINT,'requests');
    const idHash=digest(Buffer.from(ID));
    need(hashPathStable(path.win32.join(MAINT,'approved',ID+'.json'))===initial.cas.approvedPackage.sha256&&
     hashPathStable(path.win32.join(casRoot,idHash+'.json'))===initial.cas.requestLedger.sha256&&
     hashPathStable(path.win32.join(casRoot,'effect-'+initial.cas.effectClaim.effectKeySha256+'.json'))===initial.cas.effectClaim.sha256&&
     hashPathStable(path.win32.join(CONTROL,'host.json'))===initial.cas.host.sha256,
     'ARCHIVE_ORIGINAL_EFFECT_CAS_CHANGED');
    const lockPath=safeExists(RESERVATION);
    const lockOwned=reservation?.isHeld?.()===true;
    const admission=phase==='ADMISSION',released=is7735ReleasedOwnerPhase(phase);
    if(admission)need(!lockPath.exists&&!lockOwned,
      'ARCHIVE_RESERVATION_ALREADY_PRESENT');
    else need(lockPath.exists&&lockOwned,'ARCHIVE_RECOVERY_RESERVATION_NOT_OWNED');
    if(admission||released){
     need(status.installLock?.held===false&&
      status.installLock?.recoveryRequired===false,
      'ARCHIVE_INSTALL_LEASE_STATE_UNEXPECTED');
    }else{
     need(reservation?.isHeld?.()===true&&
      status.installLock?.held===true&&
      status.installLock?.ownerPid===process.pid&&
      status.installLock?.recoveryRequired===false,
      'ARCHIVE_SHARED_INSTALL_LEASE_NOT_OWNED');
    }
    const states=expectedArchiveState(phase);
    const backupState=safeExists(BACKUP),archiveBackupState=safeExists(ARCHIVED_BACKUP);
    const backlogState=safeExists(BACKLOG),archiveBacklogState=safeExists(ARCHIVED_BACKLOG);
    if(states.stage){
     need(!backupState.exists&&archiveBackupState.exists&&
      archiveBackupState.stat.isDirectory()&&!archiveBackupState.stat.isSymbolicLink(),
      'ARCHIVE_STAGE_SOURCE_OR_DESTINATION_DRIFT');
    }else need(backupState.exists&&!archiveBackupState.exists,
      'ARCHIVE_STAGE_SOURCE_OR_DESTINATION_DRIFT');
    if(states.backlog){
     need(!backlogState.exists&&archiveBacklogState.exists&&
      archiveBacklogState.stat.isFile()&&!archiveBacklogState.stat.isSymbolicLink(),
      'ARCHIVE_BACKLOG_SOURCE_OR_DESTINATION_DRIFT');
    }else need(backlogState.exists&&!archiveBacklogState.exists,
      'ARCHIVE_BACKLOG_SOURCE_OR_DESTINATION_DRIFT');
    const archived=inspect7735FixedArchiveReadback();
    if(states.stage)need(archived.stage?.status==='OBSERVED'&&
      archived.stage.treeSha256===staticApproval.stageTreeSha256&&
      archived.stage.hostSha256===staticApproval.stageHostSha256,
      'ARCHIVE_STAGE_ARCHIVE_READBACK_UNVERIFIED');
    if(states.backlog)need(archived.backlog?.status==='OBSERVED'&&
      archived.backlog.sha256===staticApproval.backlogSha256,
      'ARCHIVE_BACKLOG_ARCHIVE_READBACK_UNVERIFIED');
    return true;
   }catch{return false;}
  };
  const readVerifiedEvidence=()=>{
   const current=statusEvidence({ownerLockHeld:false,protectionBaseline});
   return {
    stage:current.stage,
    backlog:current.backlog,
    originalCas:current.cas,
    protectedSnapshot:{status:'VERIFIED',
     sha256:digest(Buffer.from(JSON.stringify(protectionBaseline)))},
    originalController:{status:'VERIFIED',sourceSha:current.recovery.actualControllerSha},
    reader:{trustedSourceShaVerified:verifyCheckout()===sourceSha}
   };
  };
  reservation=create7735OwnerReservation({approval:dynamicApproval,
   verifyApproval,readVerifiedEvidence,verifyLiveCas});
  sharedLease=create7735SharedOwnerLease({reservation});
  archiveIo=create7735FixedArchiveIo({assertOwnerCas:phase=>reservation.ownerCas(phase)});
  const ports={
   observe:async()=>statusEvidence({ownerLockHeld:reservation.isHeld(),
    protectionBaseline}).snapshot,
   acquire:async()=>sharedLease.acquire(),
   assertOwned:async()=>sharedLease.assertOwned(),
   journal:async phase=>reservation.journal(phase),
   archiveStage:p=>archiveIo.archiveStage(p),
   archiveBacklog:p=>archiveIo.archiveBacklog(p),
   verifyPost:async()=>{
    need(verifyLiveCas('FINAL'),'ARCHIVE_FINAL_LIVE_CAS_UNVERIFIED');
    const status=readMaintenanceRecoveryStatus(ID);
    const artifacts=status.artifacts;
    const archived=inspect7735FixedArchiveReadback();
    const installed=verifyInstalledController();
    const protectedUnchanged=JSON.stringify(protectedSnapshot())===JSON.stringify(protectionBaseline);
    const unchanged=hashPathStable(path.win32.join(MAINT,'approved',ID+'.json'))===initial.cas.approvedPackage.sha256&&
     hashPathStable(path.win32.join(MAINT,'requests',digest(Buffer.from(ID))+'.json'))===initial.cas.requestLedger.sha256&&
     hashPathStable(path.win32.join(MAINT,'requests','effect-'+initial.cas.effectClaim.effectKeySha256+'.json'))===initial.cas.effectClaim.sha256;
    return {
     originalArtifacts:{status:artifacts.status,artifacts:artifacts.artifacts,
      backlog:artifacts.backlog,lease:artifacts.lease},
     originalStageAbsent:!safeExists(BACKUP).exists,
     originalBackupRootAbsent:!safeExists(BACKUP).exists,
     originalBacklogAbsent:!safeExists(BACKLOG).exists,
     archivedStageAndHostVerified:archived.stage?.status==='OBSERVED'&&
      archived.stage.treeSha256===staticApproval.stageTreeSha256&&
      archived.stage.hostSha256===staticApproval.stageHostSha256,
     archivedBacklogVerified:archived.backlog?.status==='OBSERVED'&&
      archived.backlog.sha256===staticApproval.backlogSha256,
     installedControllerUnchanged:installed.host.controllerSourceSha===OLD,
     protectedStateUnchanged:protectedUnchanged,
     originalLedgerUnchanged:unchanged&&status.ledger?.status==='BLOCKED'&&status.ledger?.requestId===ID,
     effectClaimUnchanged:unchanged,
     intakeActive:verifyWorkflow(),
     installLeaseOwned:status.installLock?.held===true&&
      status.installLock?.ownerPid===process.pid&&status.installLock?.recoveryRequired===false
    };
   },
   release:async options=>sharedLease.release(options),
   verifyReleased:async()=>{
    need(verifyLiveCas('RELEASED'),'ARCHIVE_RELEASE_LIVE_CAS_UNVERIFIED');
    const status=readMaintenanceRecoveryStatus(ID),artifacts=status.artifacts;
    const archived=inspect7735FixedArchiveReadback();
    const unchanged=hashPathStable(path.win32.join(MAINT,'approved',ID+'.json'))===initial.cas.approvedPackage.sha256&&
     hashPathStable(path.win32.join(MAINT,'requests',digest(Buffer.from(ID))+'.json'))===initial.cas.requestLedger.sha256&&
     hashPathStable(path.win32.join(MAINT,'requests','effect-'+initial.cas.effectClaim.effectKeySha256+'.json'))===initial.cas.effectClaim.sha256;
    return {
     installLockHeld:status.installLock?.held===true,
     installLockRecoveryRequired:status.installLock?.recoveryRequired===true,
     originalArtifacts:{status:artifacts.status,artifacts:artifacts.artifacts,
      backlog:artifacts.backlog,lease:artifacts.lease},
     archivedStageAndHostVerified:archived.stage?.status==='OBSERVED'&&
      archived.stage.treeSha256===staticApproval.stageTreeSha256&&
      archived.stage.hostSha256===staticApproval.stageHostSha256,
     archivedBacklogVerified:archived.backlog?.status==='OBSERVED'&&
      archived.backlog.sha256===staticApproval.backlogSha256,
     installedControllerUnchanged:verifyInstalledController().host.controllerSourceSha===OLD,
     protectedStateUnchanged:JSON.stringify(protectedSnapshot())===JSON.stringify(protectionBaseline),
     originalLedgerUnchanged:unchanged&&status.ledger?.status==='BLOCKED'&&status.ledger?.requestId===ID,
     effectClaimUnchanged:unchanged,
     intakeActive:verifyWorkflow(),
     ownerRecoveryReservationRetained:reservation.isHeld()===true
    };
   }
  };
  const result=await coordinate7735ArchivePlan(plan,ports);
  return project7735OwnerArchiveResult(result);
 }catch(error){return fail(safeCode(error));}
}
export async function prepare7735OwnerArchive({
 platform=process.platform,host=os.hostname(),environment=process.env
}={}){
 if(platform!=='win32'||String(host).toUpperCase()!=='PC'||
  environment?.GITHUB_ACTIONS||environment?.RUNNER_NAME||environment?.GITHUB_RUN_ID)
  return fail('ARCHIVE_DESKTOP_OWNER_ONLY');
 try{verifyDesktopOwner();}
 catch{return fail('ARCHIVE_OWNER_ATTESTATION_UNVERIFIED');}
 try{
  const sourceSha=verifyCheckout();
  const initial=statusEvidence({ownerLockHeld:false});
  need(verifyCheckout()===sourceSha,'ARCHIVE_SOURCE_HEAD_CHANGED');
  const plan=prepare7735ArchivePlan(initial.snapshot);
  if(plan.status!=='EVIDENCE_READY')return fail(plan.code);
  return Object.freeze({schema:'ZGMINI_7735_OWNER_ARCHIVE_PREPARE_V1',
   status:plan.status,code:plan.code,requestId:ID,issueNumber:ISSUE,
   stageFileCount:initial.stage.stageFileCount,
   originalEffectClaimMatched:initial.cas.effectClaim.status==='MATCHED',
   archiveAuthorized:false,executeAuthorized:false,operationalWrites:0});
 }catch(error){return fail(safeCode(error));}
}
export async function main(args=process.argv.slice(2)){
 if(args.length!==1||!['--prepare','--execute'].includes(args[0]))
  return fail('ARCHIVE_FIXED_FLAG_REQUIRED');
 return args[0]==='--prepare'?prepare7735OwnerArchive():execute7735OwnerArchive();
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().then(x=>{console.log(JSON.stringify(x));if(x.status!=='PASS'&&x.status!=='EVIDENCE_READY')process.exitCode=1;})
 .catch(e=>{console.log(JSON.stringify(fail(safeCode(e))));process.exitCode=1;});
