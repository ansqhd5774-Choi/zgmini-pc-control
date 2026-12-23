#!/usr/bin/env node
// Source-only generic Writer B Windows adapter. NOT a pc-job operation,
// Controller maintenance command, scheduled job or authorization shortcut.
// This file must pass the approved owner Issue / manifest SHA checks before
// it can access the operational checkout. No deployment occurs on PR creation.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {isolatedGitEnvironment} from './git-environment.mjs';
import {atomicBytes,replaceConfigOnly,compareAndSwapWriterConfigSource} from './config-source-cas.mjs';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {sha256,approvedCoreDrainWindowMs,bindWriterBPreimage,assertWriterBPreimageBase,attestEquivalentWriterBBase,validateWriterBPreimageReceipt,validateWriterBPreparedEffect,validateWriterBPreparationEffect,APPROVAL_SCHEMA,SCOPE,SOURCE_REPO} from './contract.mjs';
import {assertAuthenticatedCoreBootstrap} from './contract.mjs';
import {materializeInitialPinnedWorktree,verifyInitialReleaseBytes} from './release-worktree.mjs';
import {applyAuthenticatedReleaseBootstrap} from './release-activation-journal.mjs';
import {materializeApprovedWriterFile,materializePreparedWriterFile} from './insert-only-patch.mjs';
import {verifyWriterBImportAvailability,prepareWriterBImportReferences} from './import-availability.mjs';
import {approvalPathFromIssue,verifyReadOnlyPreflight} from './preflight.mjs';
import {performWriterBInstall,verifyWriterBPreimage,verifyWriterBCandidate} from './installer.mjs';
import {commitApprovedWriterBOverlay,verifyOverlayBaseModes,verifyOverlayFilters} from './git-stage.mjs';
import {buildLocalOverlayProvenance,
 writeImmutableLocalProvenance} from './provenance.mjs';
import {snapshotUnrelatedDirty} from './unrelated-snapshot.mjs';
import {decodeTaskXmlBytes,coreQuietFromProbe,
 coreReadyForMaintenance,coreMaintenanceWindowBlockCode,inhibitCoreStarts,
 attestTaskFirstHopLauncher,restoreCoreAfterSourcePair} from './windows-guards.mjs';
import {awaitNaturalCoreIdle,assertInstantCoreIdle,
 MAX_POST_PREPARE_IDLE_WAIT_MS} from './core-idle-window.mjs';
import {prepareTaskConsumers,verifyPreparationTaskReference,prepareCoreLauncherHandoff} from './preparation-task-evidence.mjs';
import {sameTaskDefinitionExceptSettingsEnabled} from '../r17-writer-b/r17-b-xml.mjs';
import {acquireInstallLock,createInstallJournal,releaseInstallClaim,claimScopedWriterEffect,claimRestoredScopedWriterEffect} from '../r17-writer-b/r17-b-claim.mjs';

const ROOT=path.dirname(fileURLToPath(import.meta.url));
const PROBE=path.join(ROOT,'..','r17-writer-b','r17-b-windows-probe.js');
const SHARED_LOCK=String.raw`E:\ZGmini\data\pc-writer\writer-source-install.lock`;
const CORE_CYCLE_LOCK=String.raw`E:\ZGmini\data\pc-writer\local-cycle.lock`;
const JOURNALS=String.raw`E:\ZGmini\data\pc-writer\writer-b-install-once`;
const WRITER_DATA_ROOT=String.raw`E:\ZGmini\data\pc-writer`;
const SHA40=/^[0-9a-f]{40}$/i;
const BINARY=Object.freeze({
 git:[String.raw`C:\Program Files\Git\cmd\git.exe`,
      String.raw`C:\Program Files\Git\bin\git.exe`].find(p=>fs.existsSync(p)),
 schtasks:path.join(process.env.SystemRoot??String.raw`C:\Windows`,'System32','schtasks.exe'),
 cscript:path.join(process.env.SystemRoot??String.raw`C:\Windows`,'System32','cscript.exe'),
});
const stop=code=>{throw Object.assign(new Error(code),{code});};
const need=(ok,code)=>{if(!ok)stop(code);};
const now=()=>new Date().toISOString();

function exec(name,args,{cwd,stdin,env={}}={}){
 need(Object.hasOwn(BINARY,name)&&typeof BINARY[name]==='string'&&
   fs.existsSync(BINARY[name]),'WRITER_B_EXECUTABLE_SCOPE_STOP');
 const out=spawnSync(BINARY[name],args,{cwd,windowsHide:true,shell:false,
  input:stdin,encoding:null,maxBuffer:4_000_000,timeout:45_000,
  env:name==='git'?isolatedGitEnvironment(process.env,env):{...process.env,...env}});
 need(out.status===0&&!out.error,'WRITER_B_EXECUTION_FAILED_STOP');
 return out.stdout;
}
const git=(dir,...args)=>exec('git',['-C',dir,'-c','core.fsmonitor=false',...args])
  .toString('utf8').trim();
const gitRaw=(dir,args,options={})=>exec('git',
  ['-C',dir,'-c','core.fsmonitor=false',...args],options);
let emptyHooks=null;
function gitLive(...args){
 need(emptyHooks&&fs.readdirSync(emptyHooks).length===0,
  'WRITER_B_EMPTY_HOOK_SCOPE_STOP');
 return exec('git',['-c',`core.hooksPath=${emptyHooks}`,
  '-c','core.fsmonitor=false',...args]).toString('utf8').trim();
}
function rawSafe(file,root){
 const stat=fs.lstatSync(file);
 need(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=2_000_000,
  'WRITER_B_REGULAR_FILE_STOP');
 const parent=fs.realpathSync.native(root).toLowerCase()+path.sep;
 need(fs.realpathSync.native(file).toLowerCase().startsWith(parent),
  'WRITER_B_REALPATH_SCOPE_STOP');
 return fs.readFileSync(file);
}
function scoped(root,relative){return path.join(root,...relative.split('/'));}
function fixedTaskXml(task){
 const raw=exec('schtasks',['/Query','/TN',task,'/XML']);
 const xml=decodeTaskXmlBytes(raw);
 return {raw,xml,normalized:sameTaskDefinitionExceptSettingsEnabled(xml)};
}
function taskProbe(){
 const out=exec('cscript',['//NoLogo',PROBE]);let x;
 try{x=JSON.parse(out.toString('utf8').trim());}catch{stop('WRITER_B_TASK_PROBE_JSON_STOP');}
 need(x?.ok===true&&typeof x.enabled==='boolean'&&
  Number.isInteger(x.state)&&Number.isInteger(x.instances)&&x.instances>=0&&
  Number.isInteger(x.relatedProcesses)&&x.relatedProcesses>=0&&
  Number.isInteger(x.unknownProcessLines)&&x.unknownProcessLines>=0,
  'WRITER_B_TASK_PROBE_STOP');
 return x;
}
function taskQuiet(task){return coreQuietFromProbe(task,fs.existsSync(CORE_CYCLE_LOCK));}
function readConfig(file){
 const raw=rawSafe(file,path.dirname(file));let json;
 try{json=JSON.parse(raw.toString('utf8'));}catch{stop('WRITER_B_CONFIG_JSON_STOP');}
 need(json&&typeof json==='object'&&SHA40.test(json.source??''),
  'WRITER_B_CONFIG_SOURCE_STOP');return {raw,json};
}
function durableBackup(file,bytes){
 const raw=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes,'utf8');
 const fd=fs.openSync(file,'wx');
 try{fs.writeFileSync(fd,raw);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 need(fs.readFileSync(file).equals(raw),'WRITER_B_BACKUP_READBACK_STOP');
}

function statusSnapshot(root,manifest){
 const raw=gitRaw(root,['status','--porcelain=v1','-z','--untracked-files=all']);
 return snapshotUnrelatedDirty({sourceRoot:root,statusBytes:raw,manifest});
}
function sameUnrelated(root,manifest,saved){
 const current=statusSnapshot(root,manifest);
 need(current.porcelainSha256===saved.porcelainSha256&&
  JSON.stringify(current.evidence)===JSON.stringify(saved.evidence),
  'WRITER_B_UNRELATED_DIRTY_DRIFT_STOP');
}

function approvedRuntimeConsumerBytes(file){
 const stat=fs.lstatSync(file);
 need(stat.isFile()&&!stat.isSymbolicLink()&&
  stat.size>0&&stat.size<=131072,
  'WRITER_B_RUNTIME_FILE_SHAPE_STOP');
 // C: compatibility junction is acceptable ONLY when its native target
 // resolves inside the existing E: Writer data root.
 const root=fs.realpathSync.native(WRITER_DATA_ROOT).toLowerCase()+path.sep;
 need(fs.realpathSync.native(file).toLowerCase().startsWith(root),
  'WRITER_B_RUNTIME_FILE_REALPATH_STOP');
 return fs.readFileSync(file);
}
function approvedRuntimeConsumerHash(file){return sha256(approvedRuntimeConsumerBytes(file));}

function readCandidateInputs(m,candidateRoot){
   const candidateHead=git(candidateRoot,'rev-parse','HEAD');
   need(candidateHead===m.candidateSourceSha,
    'WRITER_B_CANDIDATE_HEAD_DRIFT_STOP');
   const candidateStatus=git(candidateRoot,'status','--porcelain=v1','--untracked-files=all');
   need(candidateStatus==='',
    'WRITER_B_CANDIDATE_WORKTREE_DIRTY_STOP');
   const inputs=new Map(m.files.map(file=>[file.path,
    rawSafe(scoped(candidateRoot,file.path),candidateRoot)]));
   const hashes=Object.fromEntries([...inputs].map(([name,bytes])=>
    [name,sha256(bytes)]));
   return {inputs,snapshot:{sourceSha:m.candidateSourceSha,clean:true,sha256:hashes}};
}
function existingImportProbe(source){
 const sourceReal=fs.realpathSync.native(source).toLowerCase()+path.sep;
 return relative=>{
    const file=scoped(source,relative);
    let stat;
    try{stat=fs.lstatSync(file);}
    catch(error){return {available:false,reason:error?.code==='ENOENT'?'NOT_FOUND':'READ_ERROR'};}
    if(stat.isSymbolicLink())return {available:false,reason:'SYMLINK'};
    if(!stat.isFile())return {available:false,reason:'NOT_FILE'};
    if(stat.size<=0||stat.size>2_000_000)return {available:false,reason:'SIZE'};
    let real;
    try{real=fs.realpathSync.native(file).toLowerCase();}
    catch{return {available:false,reason:'READ_ERROR'};}
    if(!real.startsWith(sourceReal))return {available:false,reason:'OUTSIDE_ROOT'};
    try{return {available:true,bytes:rawSafe(file,source)};}catch{return {available:false,reason:'READ_ERROR'};}
 };
}
function readCandidateSnapshot(m,candidateRoot,preparedReferences=null){
 const source=m.sourceRoot;
 const sourceRaw=file=>rawSafe(scoped(source,file),source);
 const {inputs,snapshot}=readCandidateInputs(m,candidateRoot);
 verifyWriterBCandidate(m,snapshot);
   // Probe only literal relative imports in exact approved AFTER bytes, not
   // arbitrary candidate files. Missing dependencies fail before request
   // claim, backup, Task disable or operational source modifications.
   const beforeFiles=new Map(m.files.filter(file=>file.change==='M')
    .map(file=>[file.path,sourceRaw(file.path)]));
   const after=new Map(m.files.map(file=>[file.path,
    materializeApprovedWriterFile(file,inputs.get(file.path),
     Object.hasOwn(file,'insertions')?beforeFiles.get(file.path):null)]));
   verifyWriterBImportAvailability({afterFiles:after,beforeFiles,existing:existingImportProbe(source),preparedReferences});
   return snapshot;
}


// Diagnostics are observations, never an authorization or a replacement
// for the existing binding/manifest/preimage/candidate checks.
const preparationGroups=['ORIGINAL','TASK','CANDIDATE','IMPORT'];
const diagnosticCode=e=>e?.code==='ENOENT'?'WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP':
 ['EACCES','EPERM'].includes(e?.code)?'WRITER_B_SINGLE_PC_REQUIRED_FILE_ACCESS_STOP':
 typeof e?.code==='string'&&/^WRITER_B_[A-Z0-9_]{1,90}$/.test(e.code)?e.code:
 'WRITER_B_SINGLE_PC_UNEXPECTED_STOP';
export function safePreparationDiagnostics(error){
 const d=error?.preparationDiagnostics;
 if(!Array.isArray(d)||d.length!==4||d.some((x,i)=>x?.group!==preparationGroups[i]||
  !['PASS','BLOCKED','UNVERIFIED','PARTIAL'].includes(x.state)||
  !Number.isSafeInteger(x.failed)||x.failed<0||x.failed>160||
  !Number.isSafeInteger(x.unverified)||x.unverified<0||x.unverified>160||
  !Array.isArray(x.codes)||x.codes.length>8||x.codes.some(c=>typeof c!=='string'||!/^WRITER_B_[A-Z0-9_]{1,90}$/.test(c))))return null;
 return d.map(({group,state,failed,unverified,codes})=>({group,state,failed,unverified,codes:[...codes]}));
}
export function collectScopedPreparationDiagnostics({files,protectedPaths,previous,readOriginal,probeAddition,readProtected,readTask,readCandidate,existing}){
 const groups=preparationGroups.map(group=>({group,state:'PASS',failed:0,unverified:0,codes:[]}));
 const errors=[],beforeFiles=new Map(),beforeSha256={},protectedFiles=[];
 const fail=(i,error)=>{
  const d=groups[i],code=diagnosticCode(error);d.failed++;
  if(d.codes.length<8&&!d.codes.includes(code))d.codes.push(code);
  errors.push({i,error,code});
 };
 const unknown=(i,n=1)=>{groups[i].unverified+=n;};
 for(const f of files){
  try{
   const p=previous.get(f.path);
   if(f.change==='M'){
    const raw=readOriginal(f.path);
    need(p?.exists===true&&p.state==='PRESENT'&&p.trackedDirty===false&&/^[a-f0-9]{64}$/i.test(p.sha256??''),'WRITER_B_PREIMAGE_FILE_STATE_STOP');
    const rawSha=sha256(raw);
    need(rawSha===p.sha256&&p.sha256!==f.afterSha256,'WRITER_B_PREIMAGE_FILE_DRIFT_STOP');
    beforeFiles.set(f.path,raw);beforeSha256[f.path]=rawSha;
   }else{
    need(probeAddition(f.path)===null,'WRITER_B_ADD_CONFLICT_STOP');
    need(p?.exists===false&&p.state==='ABSENT'&&p.sha256===null&&p.existingAdditionCollision!==true,'WRITER_B_PREIMAGE_FILE_STATE_STOP');
    beforeSha256[f.path]=null;
   }
  }catch(e){fail(0,e);}
 }
 for(const p of protectedPaths){
  try{protectedFiles.push({path:p,sha256:sha256(readProtected(p))});}catch(e){fail(0,e);}
 }
 let task,candidate,preparedReferences=null;const afterSha256={};
 try{task=readTask();}catch(e){fail(1,e);}
 try{candidate=readCandidate();}catch(e){fail(2,e);}
 if(candidate){
  const afterFiles=new Map(),verifiedBefore=new Map();
  const approvedPaths=new Set(files.map(f=>f.path.toLowerCase()));
  for(const f of files){
   try{
    const bytes=candidate.inputs.get(f.path);
    if(f.change==='M'&&!beforeFiles.has(f.path)){unknown(3);continue;}
    const before=f.change==='M'?beforeFiles.get(f.path):null;
    const entry={...f,beforeSha256:f.change==='M'?previous.get(f.path).sha256:null};
    const after=materializePreparedWriterFile(entry,bytes,Object.hasOwn(f,'insertions')?before:null);
    afterFiles.set(f.path,after);
    afterSha256[f.path]=sha256(after);
    if(f.change==='M')verifiedBefore.set(f.path,beforeFiles.get(f.path));
   }catch(e){fail(2,e);unknown(3);}
  }
  if(afterFiles.size){
   try{
    // Reuse only immutable literal parsing; never cache live import availability.
    preparedReferences=prepareWriterBImportReferences(afterFiles);
    verifyWriterBImportAvailability({afterFiles,beforeFiles:verifiedBefore,preparedReferences,existing:ref=>{
    // A reference to an approved but excluded file is not an external
    // missing dependency. Its source already has a recorded failure or
    // unverified state; this diagnostic-only result cannot grant PASS.
    if(approvedPaths.has(ref.toLowerCase()))return true;
    return existing(ref);
   }});}catch(e){fail(3,e);}
  }
 }else unknown(3,files.length);
 for(const d of groups)d.state=d.failed?'BLOCKED':d.unverified?'UNVERIFIED':'PASS';
 if(errors.length){
  const first=errors[0];const e=Object.assign(new Error(first.code),{code:first.code,preparationDiagnostics:groups});
  // Preserve the existing bounded import diagnostic only when it is the primary failure.
  if(first.i===3){for(const k of ['diagnostic','diagnostics','diagnosticsOmitted'])if(Object.hasOwn(first.error,k))e[k]=first.error[k];}
  const importFailure=errors.find(x=>x.i===3&&x.code==='WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP');
  if(importFailure)e.importFailure=importFailure.error;
  throw e;
 }
 return {beforeSha256,afterSha256,protectedFiles,task,candidate,preparedReferences};
}

// Read-only preparation in the existing authenticated local Owner environment.
// No installation authorization is manufactured here; the existing Installer
// remains the only mutation transaction and requires its own genuine seal.
export function prepareScopedWriterBManifest(input){return prepareScopedWriterBValidated(input).manifest;}
function readScopedWriterBBase({request,ledger,effect,scope,issueNumber},checkTargets){
 validateWriterBPreparationEffect(effect,{request,scope,issueNumber});
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC',
  'WRITER_B_PREPARATION_HOST_STOP');
 const source=String.raw`E:\ZGmini\projects\zgmini-earnings-history-pc-release`;
 const configPath=path.join(WRITER_DATA_ROOT,'config.json'),coreTask='ZGMINI-PC-Local-Core';
 need(fs.lstatSync(source).isDirectory()&&!fs.lstatSync(source).isSymbolicLink()&&
  fs.realpathSync.native(source).toLowerCase()===source.toLowerCase(),
  'WRITER_B_SOURCE_ROOT_REPARSE_STOP');
 const {result,previous}=validateWriterBPreimageReceipt({request,ledger,effect});
 const config=readConfig(configPath);
 const shape={files:effect.files,protectedFiles:effect.protectedPaths.map(p=>({path:p}))};
 if(checkTargets)statusSnapshot(source,shape);
 const observed={sourceRoot:source,head:git(source,'rev-parse','HEAD'),
  configSource:config.json.source,originalConfigSha256:sha256(config.raw),targetPathsClean:checkTargets};
 // No new Git calls on the ordinary matching base. A mismatch can reuse
 // the old A only when every tracked byte/mode is identical and reversing
 // the source pointer reproduces the exact old config digest.
 if(result.sourceHead!==observed.head)
  attestEquivalentWriterBBase(result,observed,{currentConfigBytes:config.raw,
   readTree:head=>git(source,'rev-parse','--verify',head+'^{tree}')});
 assertWriterBPreimageBase(result,observed);
 return {result,previous,source,configPath,coreTask,observed};
}

// Read-only fast refusal before candidate checkout; no lock, Claim or grant.
export function assertScopedWriterBBaseBeforeCandidate(input){
 readScopedWriterBBase(input,false);
}

export function prepareScopedWriterBValidated({request,ledger,effect,scope,issueNumber,candidateRoot}){
 const {result,previous,source,configPath,coreTask,observed}=readScopedWriterBBase(
  {request,ledger,effect,scope,issueNumber},true);
 const entrypoints=effect.files.filter(f=>['scripts/pc-writer/run-local.mjs',
  'scripts/pc-writer/local-cycle.mjs'].includes(f.path.toLowerCase())).map(f=>f.path);
 const diagnostics=collectScopedPreparationDiagnostics({files:effect.files,protectedPaths:effect.protectedPaths,previous,
  readOriginal:p=>rawSafe(scoped(source,p),source),
  probeAddition:p=>{try{fs.lstatSync(scoped(source,p));return 'EXISTS';}catch(e){if(e.code==='ENOENT')return null;throw e;}},
  readProtected:p=>rawSafe(scoped(source,p),source),
  readTask:()=>{
   const xml=fixedTaskXml(coreTask);
   const {consumers}=prepareTaskConsumers({result,entrypoints,taskXml:xml.xml,taskXmlBytes:xml.raw,observed,
    readConsumer:approvedRuntimeConsumerBytes,realpath:fs.realpathSync.native,
    loadReference:reference=>verifyPreparationTaskReference(gitRaw(path.dirname(ROOT),['show','HEAD:'+reference.path]),reference)});
   return {xml,consumers};
  },
  readCandidate:()=>readCandidateInputs(effect,candidateRoot),existing:existingImportProbe(source)});
 observed.beforeSha256=diagnostics.beforeSha256;
 observed.afterSha256=diagnostics.afterSha256;
 const binding=bindWriterBPreimage({request,ledger,effect,observed});
 const {xml,consumers}=diagnostics.task;
 const manifest={schema:APPROVAL_SCHEMA,status:'APPROVED_B',scope:SCOPE,
  sourceRepository:SOURCE_REPO,sourceBranch:effect.sourceBranch,candidateSourceSha:effect.candidateSourceSha,
  baseHead:binding.baseHead,baseConfigSourceSha:binding.baseConfigSourceSha,sourceRoot:source,
  configPath,coreTask,files:binding.files.map(f=>({...f})),
  protectedFiles:diagnostics.protectedFiles,
  runtimeDependencies:{taskXmlSha256:sha256(xml.raw),consumers},
  runCount:1,allowProviderCalls:false,allowDbChanges:false,allowD1Writes:false,
  allowTaskDefinitionChanges:false,allowOtherSourceChanges:false};
 validateWriterBPreparedEffect(manifest,effect,binding);
 attestTaskFirstHopLauncher({taskXml:xml.xml,manifest,realpath:fs.realpathSync.native});
 verifyWriterBPreimage(manifest,{...observed,configPath,coreTask,
  originalTaskDefinitionSha256:sha256(xml.raw),originalBranch:git(source,'branch','--show-current'),
  coreTaskEnabled:taskProbe().enabled,
  protectedSha256:Object.fromEntries(manifest.protectedFiles.map(f=>[f.path,f.sha256])),
  runtimeConsumerSha256:Object.fromEntries(consumers.map(f=>[f.path,f.sha256]))});
 verifyWriterBCandidate(manifest,diagnostics.candidate.snapshot);
 // Existing full check remains authoritative; diagnostics cannot grant PASS.
 verifyWriterBCandidate(manifest,readCandidateSnapshot(manifest,candidateRoot,diagnostics.preparedReferences));
 return {manifest,observed,preparedReferences:diagnostics.preparedReferences};
}

// Writer already owns its existing exclusive mutex before this read. The
// Controller claims its own existing lease before checking that same mutex.
// Unknown lease initialization is a scoped preclaim refusal, not a retry.
export function assertControllerProtectionAvailable({leaseDir='E:/ZGmini/automation/pc-maintenance/leases/controller-install',io=fs,isAlive=pid=>{
 try{process.kill(pid,0);return true;}catch(error){return error?.code==='ESRCH'?false:null;}
}}={}){
 let stat;
 try{stat=io.lstatSync(leaseDir);}catch(error){if(error?.code==='ENOENT')return;throw error;}
 need(stat.isDirectory()&&!stat.isSymbolicLink(),'WRITER_B_CONTROLLER_PROTECTION_BUSY_STOP');
 let owner;
 try{owner=JSON.parse(io.readFileSync(path.join(leaseDir,'owner.json'),'utf8'));}
 catch{stop('WRITER_B_CONTROLLER_PROTECTION_BUSY_STOP');}
 need(Number.isSafeInteger(owner?.pid)&&owner.pid>0&&typeof owner.nonce==='string',
  'WRITER_B_CONTROLLER_PROTECTION_BUSY_STOP');
 // Unrelated existing operations do not share this new coordination scope.
 if(owner.purpose!=='controller-update')return;
 // A terminal retained Controller lease is not an active protected mutation.
 // Recovery itself must still verify fresh evidence under its own contract.
 let marker;
 try{marker=JSON.parse(io.readFileSync(path.join(leaseDir,'RECOVERY_REQUIRED.json'),'utf8'));}catch{}
 if(marker?.nonce===owner.nonce&&marker.requestOwnerPid===owner.pid&&isAlive(owner.pid)===false)return;
 stop('WRITER_B_CONTROLLER_PROTECTION_BUSY_STOP');
}

export function makeWindowsBAdapter(auth,{candidateRoot,controlRoot,preparedReferences:priorReferences=null}){
 const m=auth.manifest;
 const source=m.sourceRoot;
 const task=m.coreTask;
 let fd=null,originalConfig=null,originalXml=null,dirty=null,prepared=null;
 let before=null,preparedReferences=priorReferences;
 const journalDir=path.join(JOURNALS,auth.requestId);
 const journalFile=path.join(journalDir,'journal.jsonl');
 const journal=(phase)=>{
  if(!fs.existsSync(journalFile))return;
  const f=fs.openSync(journalFile,'a');
  try{fs.writeSync(f,JSON.stringify({phase,at:now()})+'\n');fs.fsyncSync(f);}
  finally{fs.closeSync(f);}
 };
 const sourceRaw=file=>rawSafe(scoped(source,file),source);
 const sourceHash=file=>sha256(sourceRaw(file));
 const runtimeConsumerSha256=()=>Object.fromEntries(
  m.runtimeDependencies.consumers.map(entry=>[entry.path,
   approvedRuntimeConsumerHash(entry.path)]));
 const assertRuntimeConsumers=()=>{
  for(const entry of m.runtimeDependencies.consumers)
   need(approvedRuntimeConsumerHash(entry.path)===entry.sha256,
    'WRITER_B_RUNTIME_CONSUMER_DRIFT_STOP');
 };
 const assertBase=()=>{
  need(git(source,'rev-parse','HEAD')===m.baseHead&&
   git(source,'branch','--show-current')===before.originalBranch&&
   readConfig(m.configPath).raw.equals(originalConfig),
   'WRITER_B_BASE_CONCURRENT_DRIFT_STOP');
  sameUnrelated(source,m,dirty);
  assertRuntimeConsumers();
  for(const file of m.files){
   const target=scoped(source,file.path);
   if(file.change==='A')need(!fs.existsSync(target),'WRITER_B_ADD_CONFLICT_STOP');
   else need(sourceHash(file.path)===file.beforeSha256,
    'WRITER_B_SOURCE_CONCURRENT_DRIFT_STOP');
  }
 };
 const io={
  async acquireSharedWriterLock(requestId){
   need(requestId===auth.requestId,'WRITER_B_REQUEST_ID_STOP');
   fd=acquireInstallLock({journalRoot:JOURNALS,requestId,
    sharedLock:SHARED_LOCK}).fd;
  },
  async readPcPreimage(){
   assertControllerProtectionAvailable();
   need(fs.lstatSync(source).isDirectory()&&
    !fs.lstatSync(source).isSymbolicLink(),
    'WRITER_B_SOURCE_ROOT_REPARSE_STOP');
   const head=git(source,'rev-parse','HEAD');
   const branch=git(source,'branch','--show-current');
   originalConfig=readConfig(m.configPath).raw;
   need(!JSON.parse(originalConfig).coreRelease,'WRITER_B_NATIVE_RELEASE_ROUTE_REQUIRED');
   need(!auth.expectedOriginalConfigSha256||sha256(originalConfig)===auth.expectedOriginalConfigSha256,
    'WRITER_B_PREIMAGE_CONFIG_DRIFT_STOP');
   originalXml=fixedTaskXml(task);
   const firstHop=attestTaskFirstHopLauncher({taskXml:originalXml.xml,
    manifest:m,realpath:fs.realpathSync.native});
   dirty=statusSnapshot(source,m);
   const t=taskProbe();
   before={sourceRoot:source,configPath:m.configPath,coreTask:task,
    head,configSource:JSON.parse(originalConfig.toString('utf8')).source,
    originalConfigSha256:sha256(originalConfig),
    originalTaskDefinitionSha256:sha256(originalXml.raw),
    originalBranch:branch,coreTaskEnabled:t.enabled,targetPathsClean:true,
    runtimeConsumerSha256:runtimeConsumerSha256(),
    firstHopEvidence:{code:firstHop.code,
     runtimeChainVerified:false,consumerId:firstHop.consumerId??null},
    beforeSha256:Object.fromEntries(m.files.map(f=>[f.path,
     f.change==='A'?(fs.existsSync(scoped(source,f.path))?'EXISTS':null):sourceHash(f.path)])),
    protectedSha256:Object.fromEntries(m.protectedFiles.map(f=>[f.path,sourceHash(f.path)])),
   };
   return before;
  },
  // Early immutable-candidate refusal before any idle wait or shared lock.
  // Fresh under-lock bytes and operational imports are still mandatory.
  async readCandidateBeforeLock(){
   const {inputs,snapshot}=readCandidateInputs(m,candidateRoot);
   verifyWriterBCandidate(m,snapshot);
   // Full replacement AFTER bytes are immutable under their approved hash.
   // Insert-only AFTER bytes depend on the fresh operational preimage.
   if(preparedReferences===null)preparedReferences=prepareWriterBImportReferences(new Map(m.files
    .filter(f=>!Object.hasOwn(f,'insertions')).map(f=>[f.path,inputs.get(f.path)])));
   return snapshot;
  },
  async readCandidate(){
   // Retain fresh HEAD/clean/hash, original parsing and dependency probes
   // under the shared lock. Reuse only pure parsing of identical AFTER bytes.
   return readCandidateSnapshot(m,candidateRoot,preparedReferences);
  },
  async claimRequest(requestId){
   need(requestId===auth.requestId&&fd!==null,'WRITER_B_CLAIM_LOCK_STOP');
   if(auth.restoredRequestId)claimRestoredScopedWriterEffect({journalRoot:JOURNALS,
    requestId,sharedLock:SHARED_LOCK,fd,effectSha256:auth.effectSha256,
    restoredRequestId:auth.restoredRequestId});
   else if(auth.effectSha256)claimScopedWriterEffect({journalRoot:JOURNALS,
    requestId,sharedLock:SHARED_LOCK,fd,effectSha256:auth.effectSha256});
   const claim=createInstallJournal({journalRoot:JOURNALS,
    requestId,sharedLock:SHARED_LOCK,fd});
   emptyHooks=claim.hooksDir;journal('CLAIMED');
  },
  async backupOriginal(snapshot){
   need(snapshot===before&&originalConfig&&originalXml,
    'WRITER_B_BACKUP_SOURCE_STOP');
   durableBackup(path.join(journalDir,'config.original.bin'),originalConfig);
   durableBackup(path.join(journalDir,'task.original.xml'),originalXml.raw);
   for(const file of m.files.filter(f=>f.change==='M')){
    const basename=file.path.replaceAll('/','__');
    durableBackup(path.join(journalDir,`${basename}.original.bin`),sourceRaw(file.path));
   }
   durableBackup(path.join(journalDir,'preimage.json'),
    JSON.stringify({head:before.head,branch:before.originalBranch,
     requestId:auth.requestId,manifestSha256:auth.manifestSha256,
     coreMaintenance:m.coreMaintenance??'NATURAL_IDLE',
     originalConfigSha256:before.originalConfigSha256,
     originalTaskDefinitionSha256:before.originalTaskDefinitionSha256,
     beforeSha256:before.beforeSha256,protectedSha256:before.protectedSha256}));
   journal('BACKED_UP');
  },
  async prepareIsolatedCommit(){
   assertBase();
   const stage=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-writer-b-'));
   git(stage,'init','-q');
   const sourceObjects=git(source,'rev-parse','--git-path','objects');
   const objects=fs.realpathSync.native(path.isAbsolute(sourceObjects)?
    sourceObjects:path.resolve(source,sourceObjects));
   need(fs.statSync(objects).isDirectory(),'WRITER_B_GIT_OBJECT_STORE_STOP');
   fs.writeFileSync(path.join(stage,'.git','objects','info','alternates'),
    objects.replaceAll('\\','/')+'\n',{flag:'wx'});
   git(stage,'read-tree',m.baseHead);
   verifyOverlayBaseModes({source,base:m.baseHead,manifestFiles:m.files,runRaw:gitRaw});
   const overlay=new Map();
   for(const file of m.files){
    overlay.set(file.path,materializeApprovedWriterFile(file,
     rawSafe(scoped(candidateRoot,file.path),candidateRoot),
     Object.hasOwn(file,'insertions')?sourceRaw(file.path):null));
   }
   const sourceRef=`refs/heads/writer-b/${auth.requestId}`;
   const result=commitApprovedWriterBOverlay({stage,base:m.baseHead,
    manifestFiles:m.files,overlay,requestRef:sourceRef,run:git,runRaw:gitRaw});
   const provenance=buildLocalOverlayProvenance({auth,prepared:result,
    baseTreeOid:git(stage,'rev-parse',`${m.baseHead}^{tree}`),
    preparedTreeOid:git(stage,'rev-parse',`${result.sha}^{tree}`)});
   const digest=writeImmutableLocalProvenance({
    file:path.join(journalDir,'provenance.json'),bytes:provenance.bytes});
   need(digest===provenance.sha256,
    'WRITER_B_LOCAL_PROVENANCE_DIGEST_STOP');
   prepared={...result,stage,branch:`writer-b/${auth.requestId}`,
    baseTreeOid:provenance.record.baseTreeOid,
    preparedTreeOid:provenance.record.preparedTreeOid,
    provenanceSha256:digest,mode:'LOCAL_OVERLAY',localOnly:true};
   journal('STAGED');
   return prepared;
  },
  async observeCoreIdleBeforeLock(windowMs){
   // Observation only: no shared lock, journal, Task or operational source
   // mutation. Preserve the existing fast refusal for known consumed/busy
   // requests; acquisition still performs the authoritative atomic checks.
   need(fd===null,'WRITER_B_PRECLAIM_OBSERVATION_LOCK_HELD_STOP');
   if(fs.existsSync(journalDir))stop('R17_B_REQUEST_ALREADY_CLAIMED_STOP');
   if(fs.existsSync(SHARED_LOCK))stop('R17_B_SHARED_INSTALL_BUSY_NOOP_STOP');
   await awaitNaturalCoreIdle({
    sample:()=>({probe:taskProbe(),lock:fs.existsSync(CORE_CYCLE_LOCK)}),
    wait:delay,clock:Date.now,isReady:coreReadyForMaintenance,
    blockCode:coreMaintenanceWindowBlockCode,
   },{windowMs});
  },
  async assertCoreIdleBeforeClaim(){
   need(fd!==null,'WRITER_B_CLAIM_LOCK_STOP');
   const probe=taskProbe();
   assertInstantCoreIdle(probe,fs.existsSync(CORE_CYCLE_LOCK),coreMaintenanceWindowBlockCode);
  },
  async waitForCoreIdleWindow(phase='PRECLAIM'){
   need(phase==='PRECLAIM'||phase==='POST_PREPARE',
    'WRITER_B_CORE_IDLE_PHASE_STOP');
   // Existing Core continues unmodified until two natural idle snapshots.
   await awaitNaturalCoreIdle({
    sample:()=>({probe:taskProbe(),lock:fs.existsSync(CORE_CYCLE_LOCK)}),
    wait:delay,clock:Date.now,
    isReady:coreReadyForMaintenance,
    blockCode:coreMaintenanceWindowBlockCode,
   },phase==='POST_PREPARE'?{windowMs:MAX_POST_PREPARE_IDLE_WAIT_MS}:undefined);
   journal(phase==='POST_PREPARE'?'CORE_POST_PREPARE_IDLE':'CORE_PREPAUSE_IDLE');
  },
  async pauseCore(){
   inhibitCoreStarts({assertBase,
    definitionMatches:()=>fixedTaskXml(task).normalized===originalXml.normalized,
    probe:taskProbe,cycleLockExists:()=>fs.existsSync(CORE_CYCLE_LOCK),journal,
    disable:()=>exec('schtasks',['/Change','/TN',task,'/Disable']),
   },{reserved:approvedCoreDrainWindowMs(m.coreMaintenance)!==null});
  },
  async waitForCoreDrain(){
   let consecutive=0;const until=Date.now()+
    (approvedCoreDrainWindowMs(m.coreMaintenance)??90000);
   while(Date.now()<until){
    consecutive=taskQuiet(taskProbe())?consecutive+1:0;
    if(consecutive>=2){journal('CORE_DRAINED');return;}
    await delay(1500);
   }
   stop('WRITER_B_CORE_NATURAL_DRAIN_TIMEOUT_STOP');
  },
  async assertCoreQuiet(){
   need(taskQuiet(taskProbe())&&
    fixedTaskXml(task).normalized===originalXml.normalized,
    'WRITER_B_CORE_QUIET_STOP');
  },
  async switchPreparedSource(artifact){
   need(artifact===prepared&&
    git(prepared.stage,'rev-parse','--verify',prepared.sourceRef)===prepared.sha,
    'WRITER_B_PREPARED_REF_DRIFT_STOP');
   assertBase();
   await io.assertCoreQuiet();
   verifyOverlayFilters({source,manifestFiles:m.files,runRaw:gitRaw});
   const localRef=`refs/heads/${prepared.branch}`;
   need(git(source,'show-ref','--heads').split(/\r?\n/).every(line=>
    !line.endsWith(' '+localRef)),'WRITER_B_REF_COLLISION_STOP');
   gitLive('-C',source,'fetch','--no-tags','--no-write-fetch-head',
    prepared.stage,`${prepared.sourceRef}:${localRef}`);
   need(git(source,'rev-parse','--verify',localRef)===prepared.sha,
    'WRITER_B_LIVE_FETCH_READBACK_STOP');
   gitLive('-C',source,'switch',prepared.branch);
   journal('SOURCE_SWITCHED');
  },
  async assertWriterSource(artifact){
   need(artifact===prepared&&git(source,'rev-parse','HEAD')===prepared.sha&&
    git(source,'branch','--show-current')===prepared.branch,
    'WRITER_B_LIVE_SOURCE_SHA_STOP');
   for(const file of m.files)need(sourceHash(file.path)===file.afterSha256,
    'WRITER_B_LIVE_TARGET_SHA_STOP');
   for(const file of m.protectedFiles)need(sourceHash(file.path)===file.sha256,
    'WRITER_B_LIVE_PROTECTED_SHA_STOP');
   sameUnrelated(source,m,dirty);
   assertRuntimeConsumers();
  },
  async changeConfigSource(from,to){
   need(from===m.baseHead&&to===prepared?.sha,
    'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP');
   compareAndSwapWriterConfigSource(m.configPath,originalConfig,from,to,auth.requestId);
   journal('CONFIG_SWITCHED');
  },
  async assertConfigSource(target){
   need(readConfig(m.configPath).json.source===target,
    'WRITER_B_CONFIG_TARGET_SHA_STOP');
  },
  async restoreCore(){
   return restoreCoreAfterSourcePair({
    definitionMatches:()=>fixedTaskXml(task).normalized===originalXml.normalized,
    readSourcePair:()=>({head:git(source,'rev-parse','HEAD'),
     configSource:readConfig(m.configPath).json.source}),
    baseHead:m.baseHead,preparedSha:prepared?.sha,probe:taskProbe,
    cycleLockExists:()=>fs.existsSync(CORE_CYCLE_LOCK),
    clock:()=>performance.now(),wait:delay,
    enable:()=>exec('schtasks',['/Change','/TN',task,'/Enable']),journal,
   },{reserved:approvedCoreDrainWindowMs(m.coreMaintenance)!==null});
  },
  async verifyCoreDefinitionUnchanged(){
   need(taskProbe().enabled&&
    fixedTaskXml(task).normalized===originalXml.normalized,
    'WRITER_B_TASK_DEFINITION_DRIFT_STOP');
  },
  async prepareRollback(before,artifact){
   need(artifact===prepared,'WRITER_B_ROLLBACK_PREPARED_IDENTITY_STOP');
   const assertOwned=()=>{
    const head=git(source,'rev-parse','HEAD');
    const branch=git(source,'branch','--show-current');
    need((head===m.baseHead&&branch===before.originalBranch)||
      (head===prepared.sha&&branch===prepared.branch),
      'WRITER_B_ROLLBACK_SOURCE_EXTERNAL_DRIFT_STOP');
    const config=fs.readFileSync(m.configPath);
    need(config.equals(originalConfig)||
      config.equals(replaceConfigOnly(originalConfig,m.baseHead,prepared.sha)),
      'WRITER_B_CONFIG_ROLLBACK_DRIFT_STOP');
    sameUnrelated(source,m,dirty);
   };
   assertOwned();
   need(fixedTaskXml(task).normalized===originalXml.normalized,
    'WRITER_B_CORE_PREPAUSE_TASK_XML_DRIFT_STOP');
   if(!taskProbe().enabled)return; // Already paused by this exact owned transaction.
   if(approvedCoreDrainWindowMs(m.coreMaintenance)===null)
    await io.waitForCoreIdleWindow();
   inhibitCoreStarts({assertBase:assertOwned,
    definitionMatches:()=>fixedTaskXml(task).normalized===originalXml.normalized,
    probe:taskProbe,cycleLockExists:()=>fs.existsSync(CORE_CYCLE_LOCK),journal,
    disable:()=>exec('schtasks',['/Change','/TN',task,'/Disable']),
   },{reserved:approvedCoreDrainWindowMs(m.coreMaintenance)!==null});
   journal('ROLLBACK_CORE_PAUSED');
  },
  async restoreOriginalConfig(){
   const current=fs.readFileSync(m.configPath);
   if(current.equals(originalConfig))return;
   need(prepared&&current.equals(replaceConfigOnly(originalConfig,m.baseHead,prepared.sha)),
    'WRITER_B_CONFIG_ROLLBACK_DRIFT_STOP');
   atomicBytes(m.configPath,originalConfig,auth.requestId+'-rollback');
   journal('CONFIG_ROLLED_BACK');
  },
  async restoreOriginalSource(){
   const head=git(source,'rev-parse','HEAD'),branch=git(source,'branch','--show-current');
   if(head===m.baseHead&&branch===before.originalBranch)return;
   need(prepared&&head===prepared.sha&&branch===prepared.branch&&
    taskQuiet(taskProbe()),'WRITER_B_SOURCE_ROLLBACK_DRIFT_STOP');
   gitLive('-C',source,'switch',before.originalBranch);
   journal('SOURCE_ROLLED_BACK');
  },
  async verifyOriginalState(){
   need(git(source,'rev-parse','HEAD')===m.baseHead&&
    git(source,'branch','--show-current')===before.originalBranch&&
    fs.readFileSync(m.configPath).equals(originalConfig)&&
    fixedTaskXml(task).normalized===originalXml.normalized&&taskProbe().enabled,
    'WRITER_B_ORIGINAL_STATE_STOP');
   for(const file of m.files){
    if(file.change==='A')need(!fs.existsSync(scoped(source,file.path)),
     'WRITER_B_ROLLBACK_ADDED_FILE_STOP');
    else need(sourceHash(file.path)===file.beforeSha256,
     'WRITER_B_ROLLBACK_TARGET_SHA_STOP');
   }
   for(const file of m.protectedFiles)need(sourceHash(file.path)===file.sha256,
    'WRITER_B_ROLLBACK_PROTECTED_SHA_STOP');
   sameUnrelated(source,m,dirty);
   assertRuntimeConsumers();
  },
  async releaseSharedWriterLock({requestId,retain}){
   need(requestId===auth.requestId&&fd!==null,'WRITER_B_LOCK_OWNER_STOP');
   journal(retain?'RECOVERY_REQUIRED':'FINALIZED');
   releaseInstallClaim({fd,sharedLock:SHARED_LOCK,requestId,retain});
   fd=null;
  },
 };
 return io;
}

// Read-only native preparation for the existing Task's downstream handoff.
// Only an authenticated receiver may pass its protected A result. No file,
// Task, permission or configuration changes are performed here.
export function readWindowsCoreLauncherHandoff({result}={}){
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC','WRITER_BOOTSTRAP_WINDOWS_HOST_STOP');
 const source='E:\\ZGmini\\projects\\zgmini-earnings-history-pc-release';
 const cfg=readConfig(path.join(WRITER_DATA_ROOT,'config.json'));
 const observed={sourceRoot:source,head:git(source,'rev-parse','HEAD'),configSource:cfg.json.source,originalConfigSha256:sha256(cfg.raw)};
 assertWriterBPreimageBase(result,observed);
 const xml=fixedTaskXml('ZGMINI-PC-Local-Core');
 return prepareCoreLauncherHandoff({result,observed,taskXml:xml.xml,taskXmlBytes:xml.raw,
  readConsumer:approvedRuntimeConsumerBytes,realpath:fs.realpathSync.native,
  loadReference:reference=>verifyPreparationTaskReference(gitRaw(path.dirname(ROOT),['show','HEAD:'+reference.path]),reference)});
}
export function readNativeCoreTaskBytes(){
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC','WRITER_BOOTSTRAP_WINDOWS_HOST_STOP');
 return fixedTaskXml('ZGMINI-PC-Local-Core').raw;
}

// Fixed Windows initial-registration transaction. Not registered in the
// production receiver yet. A genuine bootstrap grant and the installed native
// proof producer are required; legacy overlay authority cannot enter here.
// Do not use a preparation-only or source-staged receipt as runtime success.
export function performWindowsCoreBootstrap(auth,{manifestBytes,runtimeDependencies,readNativeProof}={}){
 assertAuthenticatedCoreBootstrap(auth);
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC','WRITER_BOOTSTRAP_WINDOWS_HOST_STOP');
 const m=auth.manifest,source=String.raw`E:\ZGmini\projects\zgmini-earnings-history-pc-release`,
  releaseParent=String.raw`E:\ZGmini\projects\core-releases`,
  configPath=path.join(WRITER_DATA_ROOT,'config.json'),task='ZGMINI-PC-Local-Core';
 need(m.sourceRoot===source&&Buffer.isBuffer(manifestBytes)&&sha256(manifestBytes)===auth.manifestSha256&&typeof readNativeProof==='function','WRITER_BOOTSTRAP_NATIVE_SCOPE_STOP');
 // The complete approved closure and the exact package inventory are distinct
 // evidence. The native proof producer must verify both; bytes copied into a
 // worktree do not prove a complete or immutable execution closure.
 need(runtimeDependencies===null||runtimeDependencies&&Buffer.isBuffer(runtimeDependencies.manifestBytes)&&sha256(runtimeDependencies.manifestBytes)===runtimeDependencies.manifestSha256,'WRITER_BOOTSTRAP_DEPENDENCY_BYTES_STOP');
 const dependencyManifestSha256=runtimeDependencies===null?null:runtimeDependencies.manifestSha256;
 const releaseRoot=path.join(releaseParent,m.initialSourceSha);
 const fields={requestId:auth.requestId,manifestSha256:auth.manifestSha256,source:m.initialSourceSha,treeOid:m.initialTreeOid,configBeforeSha256:m.configBeforeSha256,taskXmlSha256:m.taskXmlSha256,launcherProofSha256:m.launcherProofSha256,closureSha256:m.closureSha256,executionConfigSha256:m.executionConfigSha256,dependencyManifestSha256,releaseRoot};
 const original=()=>{
  need(fs.lstatSync(source).isDirectory()&&!fs.lstatSync(source).isSymbolicLink()&&fs.realpathSync.native(source).toLowerCase()===source.toLowerCase(),'WRITER_B_SOURCE_ROOT_REPARSE_STOP');
  const config=readConfig(configPath),xml=fixedTaskXml(task);
  need(config.json.enabled===true&&config.json.collectionTarget==='pc'&&!Object.hasOwn(config.json,'sourceActivation')&&config.json.source===m.initialSourceSha&&sha256(config.raw)===m.configBeforeSha256,'WRITER_BOOTSTRAP_PREIMAGE_STOP');
  need(sha256(xml.raw)===m.taskXmlSha256&&git(source,'rev-parse','HEAD')===m.initialSourceSha&&git(source,'rev-parse','HEAD^{tree}')===m.initialTreeOid&&git(source,'--no-optional-locks','status','--porcelain','--untracked-files=all')==='','WRITER_BOOTSTRAP_PREIMAGE_DRIFT_STOP');
  for(const f of m.sourceFiles)need(sha256(rawSafe(scoped(source,f.path),source))===f.sha256,'WRITER_BOOTSTRAP_FILE_DRIFT_STOP');
  return {config:config.raw,xml:xml.raw};
 };
 const proof=phase=>{
  const v=readNativeProof({phase,requestId:auth.requestId,releaseRoot});
  need(v?.authorizedNow===true&&v.scopeVerified===true&&v.launcherInstalledVerified===true&&v.taskBindingVerified===true&&v.releaseParentProtected===true&&Object.entries(fields).every(([k,x])=>v[k]===x),'WRITER_BOOTSTRAP_NATIVE_PROOF_UNVERIFIED');
  if(phase==='STAGED'){
   need(v.releaseClosureVerified===true,'WRITER_BOOTSTRAP_NATIVE_PROOF_UNVERIFIED');
   verifyInitialReleaseBytes({releaseParent,initial:{sourceSha:m.initialSourceSha},manifestFiles:m.sourceFiles.map(f=>({path:f.path,afterSha256:f.sha256}))});
  }
  return v;
 };
 // Before taking the shared Writer lock, refuse an unavailable launcher or
 // protected release root. No pause, Task definition, or source switch.
 original();proof('BEFORE_STAGE');
 need(fs.lstatSync(releaseParent).isDirectory()&&!fs.lstatSync(releaseParent).isSymbolicLink()&&fs.realpathSync.native(releaseParent).toLowerCase()===releaseParent.toLowerCase(),'WRITER_RELEASE_ROOT_STOP');
 let lock=null,claimed=false,claimAttempted=false,retain=false,journalFile=null,result=null;
 const journal=(phase,extra={})=>{
  need(journalFile!==null,'WRITER_BOOTSTRAP_JOURNAL_SCOPE_STOP');
  const fd=fs.openSync(journalFile,'a');
  try{const line=Buffer.from(JSON.stringify({phase,at:now(),...extra})+'\n');need(fs.writeSync(fd,line)===line.length,'WRITER_BOOTSTRAP_JOURNAL_WRITE_STOP');fs.fsyncSync(fd);}
  finally{fs.closeSync(fd);}
 };
 try{
  lock=acquireInstallLock({journalRoot:JOURNALS,requestId:auth.requestId,sharedLock:SHARED_LOCK});
  assertControllerProtectionAvailable();
  const saved=original();proof('BEFORE_STAGE');
  claimAttempted=true;
  claimScopedWriterEffect({journalRoot:JOURNALS,requestId:auth.requestId,sharedLock:SHARED_LOCK,fd:lock.fd,effectSha256:auth.effectSha256});
  const claim=createInstallJournal({journalRoot:JOURNALS,requestId:auth.requestId,sharedLock:SHARED_LOCK,fd:lock.fd});
  claimed=true;journalFile=claim.journalFile;emptyHooks=claim.hooksDir;journal('CLAIMED');
  durableBackup(path.join(claim.journalDir,'config.original.bin'),saved.config);
  durableBackup(path.join(claim.journalDir,'task.original.xml'),saved.xml);
  durableBackup(path.join(claim.journalDir,'bootstrap.manifest.json'),manifestBytes);
  journal('BACKED_UP');
  const staged=materializeInitialPinnedWorktree({source,releaseParent,initial:{sourceSha:m.initialSourceSha,treeOid:m.initialTreeOid},manifestFiles:m.sourceFiles.map(f=>({path:f.path,afterSha256:f.sha256})),git,gitLive,journal,runtimeDependencies});
  need(staged.canonicalRoot.toLowerCase()===releaseRoot.toLowerCase()&&staged.sourceSha===m.initialSourceSha&&staged.treeOid===m.initialTreeOid,'WRITER_BOOTSTRAP_RELEASE_DRIFT_STOP');
  const transition=applyAuthenticatedReleaseBootstrap({auth,journalRoot:JOURNALS,sharedLock:SHARED_LOCK,fd:lock.fd,configPath,expected:saved.config,readNativeProof:()=>{
   original();return proof('STAGED');
  }});
  need(transition.observation==='AFTER_CONFIG_OBSERVED','WRITER_BOOTSTRAP_CONFIG_READBACK_STOP');
  // This receipt attests the exact configuration registration only. It does
  // not claim that the next scheduled execution or publication succeeded.
  journal('FINALIZED',{outcome:'WRITER_BOOTSTRAP_CONFIG_REGISTERED_READBACK_ONLY',receiptSha256:transition.receiptSha256});
  result={status:'WRITER_BOOTSTRAP_CONFIG_REGISTERED_READBACK_ONLY',requestId:auth.requestId,sourceSha:m.initialSourceSha,manifestSha256:auth.manifestSha256,receiptSha256:transition.receiptSha256,runtimeVerified:false};
 }catch(error){
  const code=/^WRITER_[A-Z0-9_]+$|^R17_B_[A-Z0-9_]+$/.test(error?.code??'')?error.code:'WRITER_BOOTSTRAP_UNEXPECTED_STOP';
  if(claimAttempted){
   // An exact duplicate refusal did not consume a new effect. Other partial
   // claims are uncertain until the original and retained journal are proven.
   retain=code!=='WRITER_B_DUPLICATE_EFFECT_STOP';
   if(claimed){
    try{original();journal('BOOTSTRAP_STOP_ORIGINAL_VERIFIED',{code});retain=false;}
    catch{retain=true;try{journal('RECOVERY_REQUIRED',{code});}catch{}}
   }
  }
  result={status:retain?'WRITER_BOOTSTRAP_RECOVERY_REQUIRED':claimed?'WRITER_BOOTSTRAP_STOP_ORIGINAL_VERIFIED':'WRITER_BOOTSTRAP_PREFLIGHT_STOP',code,requestId:auth.requestId,runtimeVerified:false};
 }finally{
  if(lock){
   try{releaseInstallClaim({fd:lock.fd,sharedLock:SHARED_LOCK,requestId:auth.requestId,retain});}
   catch{result={status:'WRITER_BOOTSTRAP_RECOVERY_REQUIRED',code:'WRITER_BOOTSTRAP_LOCK_FINALIZE_STOP',requestId:auth.requestId,runtimeVerified:false};}
  }
  if(claimed)emptyHooks=null;
 }
 return result;
}

async function main(){
 need(process.platform==='win32','WRITER_B_WINDOWS_HOST_STOP');
 const workspace=process.env.GITHUB_WORKSPACE;
 need(typeof workspace==='string'&&workspace.length>0,
  'WRITER_B_WORKSPACE_STOP');
 const controlRoot=path.join(workspace,'writer-b-control');
 const candidateRoot=path.join(workspace,'writer-b-candidate');
 const head=git(controlRoot,'rev-parse','HEAD');
 const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 const relative=approvalPathFromIssue(event);
 const approvalRoot=path.join(controlRoot,'approvals','writer-updates');
 need(fs.lstatSync(approvalRoot).isDirectory()&&
  !fs.lstatSync(approvalRoot).isSymbolicLink()&&
  fs.realpathSync.native(approvalRoot).toLowerCase().startsWith(
   fs.realpathSync.native(controlRoot).toLowerCase()+path.sep),
  'WRITER_B_APPROVAL_DIRECTORY_SCOPE_STOP');
 const target=scoped(controlRoot,relative);
 const bytes=rawSafe(target,approvalRoot);
 const auth=verifyReadOnlyPreflight({event,env:process.env,
  manifestBytes:bytes,controlHead:head});
 need(git(candidateRoot,'rev-parse','HEAD')===auth.manifest.candidateSourceSha,
  'WRITER_B_EXACT_CANDIDATE_SHA_STOP');
 const result=await performWriterBInstall(auth,
  makeWindowsBAdapter(auth,{candidateRoot,controlRoot}));
 process.stdout.write(JSON.stringify(result)+'\n');
 if(result.status!=='WRITER_B_INSTALLED_VERIFIED')process.exitCode=1;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{await main();}catch(error){
  process.stdout.write(JSON.stringify({status:'WRITER_B_SETUP_STOP',
   code:/^WRITER_B_[A-Z0-9_]+$/.test(error?.code??'')?error.code:
    'WRITER_B_SETUP_UNEXPECTED_STOP'})+'\n');
  process.exitCode=1;
 }
}

