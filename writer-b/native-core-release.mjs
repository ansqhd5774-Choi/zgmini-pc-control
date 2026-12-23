// Fixed-PC native release coordinator; reuses the existing Writer mutex,
// exact effect claim, journal, overlay builder and independent Owner identity.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readScopedLocalWriterRequest,readIndependentWriterRequest,sha256,isScopedWriterPath,validateWriterBPreimageReceiptIdentity,validateWriterBPreparationEffect} from './contract.mjs';
import {acquireInstallLock,claimScopedWriterEffect,createInstallJournal,releaseInstallClaim} from '../r17-writer-b/r17-b-claim.mjs';
import {materializeInitialPinnedWorktree,materializePinnedWorktree} from './release-worktree.mjs';
import {commitApprovedWriterBOverlay} from './git-stage.mjs';
import {isolatedGitEnvironment} from './git-environment.mjs';
import {atomicBytes} from './config-source-cas.mjs';
import {materializeApprovedWriterFile,validateInsertions} from './insert-only-patch.mjs';
import {assertNativeAfterPreviewEvidence} from './native-after-preview-contract.mjs';
import {verifyWriterBImportAvailability} from './import-availability.mjs';
import {nativeCoreDependencyFiles} from './native-core-dependencies.mjs';
import {readWindowsCoreLauncherHandoff,readNativeCoreTaskBytes} from './windows-adapter.mjs';
import {decodeTaskXmlBytes} from './windows-guards.mjs';
const HOME='E:/ZGmini/data/pc-writer',LEGACY='E:/ZGmini/projects/zgmini-earnings-history-pc-release',PARENT='E:/ZGmini/projects/core-releases';
const ENTRY=HOME+'/core-release-entry.mjs',JOURNALS=HOME+'/writer-b-install-once',LOCK=HOME+'/writer-source-install.lock';
const need=(ok,c)=>{if(!ok)throw Object.assign(Error(c),{code:c});};
const same=(a,b)=>path.resolve(a).toLowerCase()===path.resolve(b).toLowerCase();
// Task cadence belongs to the observed scheduler policy, not executable
// identity. GUI save may also insert the display-only RegistrationInfo Author.
// Preserve all other registration values and every executable/security byte.
// Never edit the Task, its Principal/UserId, actions or execution policy.
export function sameNativeTaskExceptCadence(before,after){
 try{
  const mask=bytes=>{
   if(!Buffer.isBuffer(bytes)||bytes.length<64||bytes.length>131072)return null;
   let text=decodeTaskXmlBytes(bytes);
   const infos=[...text.matchAll(/<RegistrationInfo>([\s\S]*?)<\/RegistrationInfo>/g)];
   if(infos.length>1)return null;
   if(infos.length===1){
    const info=infos[0],children=[...info[1].matchAll(/<([A-Za-z][A-Za-z0-9]*)>[^<]*<\/\1>/g)];
    const known=new Set(['Date','Author','Version','Description','Documentation','URI','SecurityDescriptor','Source']);
    if(children.some(c=>!known.has(c[1]))||new Set(children.map(c=>c[1])).size!==children.length||
     info[1].replace(/<([A-Za-z][A-Za-z0-9]*)>[^<]*<\/\1>/g,'').trim()!=='')return null;
    const canonical='<RegistrationInfo>'+children.filter(c=>c[1]!=='Author').map(c=>c[0]).join('')+'</RegistrationInfo>';
    text=text.slice(0,info.index)+canonical+text.slice(info.index+info[0].length);
   }
   const triggers=[...text.matchAll(/<Triggers>[\s\S]*?<\/Triggers>/g)];
   if(triggers.length!==1)return null;
   const matches=[...text.matchAll(/(<Repetition>\s*<Interval>)(P[0-9DTHMS.]+)(<\/Interval>)/g)];
   if(matches.length!==1)return null;
   const m=matches[0],trigger=triggers[0],start=m.index+m[1].length;
   if(m[2].length>64||m.index<trigger.index||m.index+m[0].length>trigger.index+trigger[0].length)return null;
   return text.slice(0,start)+'__OBSERVED_REPETITION_INTERVAL__'+text.slice(start+m[2].length);
  };
  const a=mask(before),b=mask(after);return a!==null&&a===b;
 }catch{return false;}
}
export function bindNativeTaskSnapshot({binding,baselineTaskBytes,taskBytes}){
 const current=sha256(taskBytes);
 if(current===binding.taskSha256)return binding;
 need(sha256(baselineTaskBytes)===binding.taskSha256&&sameNativeTaskExceptCadence(baselineTaskBytes,taskBytes),'WRITER_NATIVE_LAUNCHER_DRIFT_STOP');
 return {...binding,taskSha256:current};
}
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const own=fileURLToPath(import.meta.url),seals=new WeakMap();
const objectHash=x=>sha256(Buffer.from(JSON.stringify(x)));
function seal(auth){seals.set(auth,{request:objectHash(auth.request),effect:objectHash(auth.effect),plan:objectHash(auth.plan),bytes:sha256(auth.planBytes)});return auth;}
let hooks=null;
function emptyHooks(){if(!hooks)hooks=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-core-hooks-'));need(!fs.lstatSync(hooks).isSymbolicLink()&&same(fs.realpathSync.native(hooks),hooks)&&fs.readdirSync(hooks).length===0,'WRITER_NATIVE_HOOKS_STOP');return hooks;}
const identity=c=>sha256(Buffer.from(JSON.stringify(Object.fromEntries(['account','core','history','collectionTarget'].map(k=>[k,c[k]??null])))));
function assertRootsProtected(){const code="$ErrorActionPreference='Stop';$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;$ok=$true;$mask=[int]([Security.AccessControl.FileSystemRights]::Write -bor [Security.AccessControl.FileSystemRights]::Delete -bor [Security.AccessControl.FileSystemRights]::DeleteSubdirectoriesAndFiles -bor [Security.AccessControl.FileSystemRights]::ChangePermissions -bor [Security.AccessControl.FileSystemRights]::TakeOwnership);foreach($p in @('E:\\ZGmini\\data\\pc-writer','E:\\ZGmini\\projects','E:\\ZGmini\\projects\\core-releases')){if(!(Test-Path -LiteralPath $p)){continue};$a=[System.IO.Directory]::GetAccessControl($p);if($a.GetOwner([Security.Principal.SecurityIdentifier]).Value -notin @($sid,'S-1-5-18')){$ok=$false};foreach($r in $a.Access){if($r.AccessControlType -eq 'Allow' -and (([int]$r.FileSystemRights -band $mask) -ne 0) -and $r.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -notin @($sid,'S-1-5-18')){$ok=$false}}};if($ok){'OWNER_SYSTEM_ONLY'}else{'UNVERIFIED'}";need(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],{windowsHide:true,encoding:'utf8',timeout:15000}).trim()==='OWNER_SYSTEM_ONLY','WRITER_NATIVE_DIRECTORY_ACL_STOP');}
function gitRaw(cwd,args,{stdin,env={}}={}){return execFileSync('git',['-c','maintenance.auto=false','-c','gc.auto=0','-c','fetch.writeCommitGraph=false','-c','core.autocrlf=false','-c','core.fsmonitor=false','-c','core.hooksPath='+emptyHooks(),...args],{cwd,input:stdin,env:{...isolatedGitEnvironment(process.env),...env},windowsHide:true,maxBuffer:64*1024*1024,timeout:120000});}
const git=(cwd,...args)=>gitRaw(cwd,args).toString('utf8').trim();
const gitLive=(...args)=>git(LEGACY,...args);
function fileHash(file){const h=createHash('sha256'),b=Buffer.allocUnsafe(256*1024),fd=fs.openSync(file,'r');try{for(;;){const n=fs.readSync(fd,b,0,b.length,null);if(!n)break;h.update(b.subarray(0,n));}return h.digest('hex');}finally{fs.closeSync(fd);}}
const fileStamp=file=>{const s=fs.statSync(file,{bigint:true});return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].map(String).join(':');};
function fixed(file,root){const s=fs.lstatSync(file),rel=path.relative(root,file),modules=rel.startsWith('node_modules'+path.sep)?fs.realpathSync.native(path.join(root,'node_modules')):null,expected=modules?path.join(modules,rel.slice(('node_modules'+path.sep).length)):file;need(!modules||path.resolve(modules).toLowerCase().startsWith(path.resolve('E:/ZGmini/projects').toLowerCase()+path.sep),'WRITER_NATIVE_DEPENDENCY_ROOT_STOP');need(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&same(fs.realpathSync.native(file),expected)&&path.resolve(file).toLowerCase().startsWith(path.resolve(root).toLowerCase()+path.sep),'WRITER_NATIVE_FILE_IDENTITY_STOP');return s;}
function inventory(root,files,previous=[]){const cached=new Map(previous.map(f=>[f.path,f]));return files.sort().map(p=>{const file=path.join(root,p),s=fixed(file,root),stamp=fileStamp(file),old=cached.get(p);return {path:p,size:s.size,stamp,sha256:old?.stamp===stamp&&old.size===s.size?old.sha256:fileHash(file)};});}
function packageFiles(root){const files=[];const visit=rel=>{for(const e of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){if(['.bin','.cache','.mf','.vite','.vite-temp','.wrangler'].includes(e.name))continue;const p=rel+'/'+e.name;need(!e.isSymbolicLink(),'WRITER_NATIVE_PACKAGE_LINK_STOP');if(e.isDirectory())visit(p);else if(e.isFile())files.push(p);need(files.length<=100000,'WRITER_NATIVE_INVENTORY_LIMIT_STOP');}};visit('node_modules');return files;}
function readSelector(s){need(s&&/^[a-f0-9-]{36}$/.test(s.requestId??'')&&/^[a-f0-9]{40}$/.test(s.source??'')&&/^[a-f0-9]{64}$/.test(s.manifestSha256??''),'WRITER_NATIVE_SELECTOR_STOP');const f=JOURNALS+'/'+s.requestId+'/core-runtime.json';fixed(f,JOURNALS);const b=fs.readFileSync(f),m=JSON.parse(b);need(sha256(b)===s.manifestSha256&&m.schema==='ZGMINI_NATIVE_CORE_RELEASE_V1'&&m.source===s.source&&same(m.root,PARENT+'/'+s.source),'WRITER_NATIVE_SELECTOR_MANIFEST_STOP');return m;}
export function canonicalNativeSourceBytes(bytes,blobOid){
 const normalized=Buffer.from(bytes.toString('latin1').replaceAll('\r\n','\n'),'latin1');
 need(createHash('sha1').update(Buffer.from('blob '+normalized.length+'\0')).update(normalized).digest('hex')===blobOid,'WRITER_NATIVE_CANONICAL_SOURCE_STOP');return normalized;
}
function bindCanonicalSource(root,files){
 const byPath=new Map(files.map(f=>[f.path,f]));
 for(const row of gitRaw(root,['ls-files','--stage','--eol','-z']).toString('utf8').split('\0').filter(Boolean)){
  const [stage,eol,p]=row.split('\t');if(!/\bi\/lf\s+w\/crlf\b/.test(eol)||/eol=crlf/.test(eol))continue;
  const f=byPath.get(p),oid=stage.split(' ')[1];need(f,'WRITER_NATIVE_CANONICAL_SCOPE_STOP');const b=canonicalNativeSourceBytes(fs.readFileSync(path.join(root,p)),oid);f.stagedSize=b.length;f.stagedSha256=sha256(b);
 }
 return files;
}
export function validateNativeCoreEffect(e){
 need(e&&e.schema==='ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1'&&['BOOTSTRAP','ACTIVATE','UPGRADE_ENTRY','RESTORE','RESTORE_LEGACY'].includes(e.mode)&&e.sourceRepository==='ansqhd5774-Choi/zgmini'&&/^[a-f0-9]{40}$/.test(e.candidateSourceSha??'')&&Array.isArray(e.files)&&e.files.length<=32&&new Set(e.files.map(f=>f.path)).size===e.files.length&&Number.isSafeInteger(e.preimageIssueNumber)&&e.preimageIssueNumber>0&&/^[a-z0-9][a-z0-9-]{7,79}$/.test(e.preimageRequestId??'')&&/^approvals\/writer-preimage\/[a-z0-9-]+\.json$/.test(e.preimageManifestPath??'')&&/^[a-f0-9]{64}$/.test(e.preimageManifestSha256??'')&&/^[a-f0-9]{40}$/.test(e.preimageExecutionSha??''),'WRITER_NATIVE_EFFECT_STOP');
 need(['ACTIVATE','UPGRADE_ENTRY'].includes(e.mode)?e.files.length>0:e.mode==='BOOTSTRAP'||e.files.length===0,'WRITER_NATIVE_EFFECT_STOP');
 if(e.mode==='UPGRADE_ENTRY')need(e.files.length===1&&e.files[0].path==='scripts/pc-writer/core-release-native.mjs'&&e.files[0].change==='M'&&!e.files[0].insertions&&!e.files[0].candidateSha256,'WRITER_NATIVE_ENTRY_UPGRADE_SCOPE_STOP');
 for(const f of e.files){const allowed=['path','change','afterSha256',...(f.insertions?['insertions']:[]),...(f.candidateSha256?['candidateSha256']:[])];need(isScopedWriterPath(f.path)&&['M','A'].includes(f.change)&&/^[a-f0-9]{64}$/.test(f.afterSha256??'')&&Object.keys(f).length===allowed.length&&allowed.every(k=>Object.hasOwn(f,k))&&(!f.candidateSha256||/^[a-f0-9]{64}$/.test(f.candidateSha256)),'WRITER_NATIVE_FILE_SCOPE_STOP');if(f.insertions)validateInsertions(f.insertions,{filePath:f.path});}
 const keys=['schema','mode','sourceRepository','candidateSourceSha','preimageIssueNumber','preimageRequestId','preimageManifestPath','preimageManifestSha256','preimageExecutionSha','files',...(e.mode==='RESTORE'?['restoreRequestId']:[])];
 need(Object.keys(e).length===keys.length&&keys.every(k=>Object.hasOwn(e,k)),'WRITER_NATIVE_EFFECT_FIELDS_STOP');if(e.mode==='RESTORE')need(/^[a-f0-9-]{36}$/.test(e.restoreRequestId??''),'WRITER_NATIVE_RESTORE_SCOPE_STOP');return e;
}
export function nativeSelectionRecord(selector,requestId){need(/^[a-f0-9-]{36}$/.test(requestId??'')&&selector&&/^[a-f0-9]{40}$/.test(selector.source??''),'WRITER_NATIVE_SELECTION_STOP');return {...selector,activationId:requestId};}
export function restoreNativeEntryUpgrade({configBefore,configAfter,entryBefore,entryBeforeSha256,entryAfterSha256,readConfig,readEntry,writeConfig,writeEntry}){
 need(Buffer.isBuffer(configBefore)&&Buffer.isBuffer(entryBefore)&&entryBefore.length>0&&sha256(entryBefore)===entryBeforeSha256&&/^[a-f0-9]{64}$/.test(entryAfterSha256??''),'WRITER_NATIVE_ENTRY_ROLLBACK_INPUT_STOP');
 const config=readConfig(),entry=readEntry();
 need(config.equals(configBefore)||Buffer.isBuffer(configAfter)&&config.equals(configAfter),'WRITER_NATIVE_ENTRY_ROLLBACK_CONFIG_DRIFT');
 need(entry.equals(entryBefore)||sha256(entry)===entryAfterSha256,'WRITER_NATIVE_ENTRY_ROLLBACK_BYTES_DRIFT');
 if(!config.equals(configBefore)){writeConfig(configBefore);need(readConfig().equals(configBefore),'WRITER_NATIVE_ENTRY_ROLLBACK_CONFIG_READBACK');}
 if(!entry.equals(entryBefore)){writeEntry(entryBefore);need(readEntry().equals(entryBefore),'WRITER_NATIVE_ENTRY_ROLLBACK_BYTES_READBACK');}
 need(readConfig().equals(configBefore)&&readEntry().equals(entryBefore),'WRITER_NATIVE_ENTRY_ROLLBACK_FINAL_READBACK');
 return {status:'ROLLBACK_VERIFIED'};
}
export function assertNativeBootstrapPreimage(effect,plan,ledger){
 if(effect.mode!=='BOOTSTRAP')return;
 const r=ledger?.report?.result,previous=new Map((r?.scopedPreimage?.files??[]).map(f=>[f.path,f]));
 need(r?.sourceHead===plan.source&&r?.r6Config?.configSha256===plan.configBeforeSha256&&plan.overlay.every(f=>{const a=previous.get(f.path);return a?.expectedEffect===f.change&&(f.change==='A'?a.exists===false&&a.sha256===null:a.exists===true&&a.sha256===f.beforeSha256);}), 'WRITER_NATIVE_BOOTSTRAP_A_DRIFT_STOP');
}
export function prepareNativeCoreRelease({effect,ledger,candidateRoot}){
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC','WRITER_NATIVE_HOST_STOP');validateNativeCoreEffect(effect);
 assertRootsProtected();
 const config=fs.readFileSync(HOME+'/config.json'),cfg=JSON.parse(config),prior=cfg.coreRelease?readSelector(cfg.coreRelease):null;
 need(cfg.enabled===true&&cfg.collectionTarget==='pc'&&/^[a-f0-9]{40}$/.test(cfg.source??''),'WRITER_NATIVE_CONFIG_STOP');
 need(effect.mode==='BOOTSTRAP'?!prior:effect.mode==='RESTORE'?true:!!prior,'WRITER_NATIVE_MODE_STOP');
 const restoreSelector=effect.mode==='RESTORE'?(()=>{const f=JOURNALS+'/'+effect.restoreRequestId+'/core-runtime.json';fixed(f,JOURNALS);const b=fs.readFileSync(f),r=JSON.parse(b);need(r.requestId===effect.restoreRequestId,'WRITER_NATIVE_RESTORE_SCOPE_STOP');return {source:r.source,requestId:r.requestId,manifestSha256:sha256(b)};})():null;
 const installed=cfg.coreReleaseInstall?readSelector(cfg.coreReleaseInstall):prior??(restoreSelector?readSelector(restoreSelector):null);
 const root=prior?.root??LEGACY,source=prior?.source??cfg.source;
 need(git(root,'rev-parse','HEAD')===source&&same(fs.realpathSync.native(root),root)&&!fs.lstatSync(root).isSymbolicLink(),'WRITER_NATIVE_SOURCE_STOP');
 need(git(candidateRoot,'rev-parse','HEAD')===effect.candidateSourceSha,'WRITER_NATIVE_CANDIDATE_STOP');
 const nativeFile='scripts/pc-writer/core-release-native.mjs';if(!effect.files.some(f=>f.path===nativeFile))fixed(path.join(root,nativeFile),root);
 const sourceFiles=gitRaw(root,['ls-files','-z']).toString('utf8').split('\0').filter(Boolean);
 
 const afterFiles=new Map(),beforeFiles=new Map();
 const overlay=effect.files.map(f=>{const p=path.join(candidateRoot,f.path);fixed(p,candidateRoot);const target=path.join(root,f.path);need(f.change==='M'?fs.existsSync(target):!fs.existsSync(target),'WRITER_NATIVE_TARGET_STATE_STOP');const before=f.change==='M'?fs.readFileSync(target):null,entry={...f,beforeSha256:before?sha256(before):null};const after=materializeApprovedWriterFile(entry,fs.readFileSync(p),before);afterFiles.set(f.path,after);if(before)beforeFiles.set(f.path,before);need(!/\b(?:CREATE\s+TABLE|ALTER\s+TABLE|PRAGMA\s+user_version)\b/i.test(after.toString())||before&&after.equals(before),'WRITER_NATIVE_DATA_CONTRACT_CHANGE_USE_MAINTENANCE');return entry;});
 const dependencies=nativeCoreDependencyFiles(root,afterFiles),files=bindCanonicalSource(root,inventory(root,[...sourceFiles,...dependencies.files],prior?.files??[]));
 if(afterFiles.size)verifyWriterBImportAvailability({afterFiles,beforeFiles,existing:rel=>{try{const file=path.join(root,rel),stat=fixed(file,root);if(stat.size<=0||stat.size>2_000_000)return {available:false,reason:'SIZE'};return {available:true,bytes:fs.readFileSync(file)};}catch{return {available:false,reason:'NOT_FOUND'};}}});
 const task=readNativeCoreTaskBytes(),handoff=installed?null:readWindowsCoreLauncherHandoff({result:ledger.report.result});
 let binding=installed?.launcherBinding??{taskSha256:sha256(task),leaf:handoff.downstreamPath,beforeSha256:handoff.beforeSha256,afterSha256:handoff.afterSha256};
 if(installed&&sha256(task)!==binding.taskSha256){
  const baseline=JOURNALS+'/'+installed.requestId+'/task.original.xml';fixed(baseline,JOURNALS);
  binding=bindNativeTaskSnapshot({binding,baselineTaskBytes:fs.readFileSync(baseline),taskBytes:task});
 }
 need(sha256(task)===binding.taskSha256&&fileHash(binding.leaf)===(installed?binding.afterSha256:binding.beforeSha256),'WRITER_NATIVE_LAUNCHER_DRIFT_STOP');
 if(installed)need(fileHash(ENTRY)===installed.nativeEntrySha256,'WRITER_NATIVE_ENTRY_DRIFT_STOP');
 const plan={schema:'ZGMINI_NATIVE_CORE_PLAN_V1',effectSha256:sha256(Buffer.from(JSON.stringify(effect))),operatorSha256:fileHash(own),source,tree:git(root,'rev-parse','HEAD^{tree}'),root,dependencyRoot:fs.realpathSync.native(path.join(root,'node_modules')),candidateRoot:fs.realpathSync.native(candidateRoot),configBeforeSha256:sha256(config),executionConfigSha256:identity(cfg),mode:effect.mode,overlay,files,launcherBinding:binding,nativeEntrySha256:['BOOTSTRAP','UPGRADE_ENTRY'].includes(effect.mode)?(afterFiles.has(nativeFile)?sha256(afterFiles.get(nativeFile)):fileHash(path.join(root,nativeFile))):installed.nativeEntrySha256,nativeEntryBeforeSha256:installed?.nativeEntrySha256??null,nodeSha256:fileHash('E:/ZGmini/runtime/node.exe'),previousSelector:cfg.coreRelease??null,...(restoreSelector?{restoreSelector}:{}),...(handoff?{handoffBase64:handoff.replacement.toString('base64')}:{} )};
 assertNativeBootstrapPreimage(effect,plan,ledger);
 const bytes=Buffer.from(JSON.stringify(plan)),hash=sha256(bytes),dir=path.join(os.tmpdir(),'zgmini-native-core-plans');fs.mkdirSync(dir,{recursive:true});const f=path.join(dir,hash+'.json');if(!fs.existsSync(f))fs.writeFileSync(f,bytes,{flag:'wx'});else need(fs.readFileSync(f).equals(bytes),'WRITER_NATIVE_PLAN_COLLISION_STOP');
 return {plan,bytes,hash,summary:{status:'PREPARED_NOT_AUTHORIZED',mode:effect.mode,manifestSha256:hash,source,sourceFiles:sourceFiles.length,packageFiles:files.length-sourceFiles.length,operationalWrites:0}};
}
export function authorizeNativeCoreRelease({context,effectBytes,planBytes,aRequest,ledger}){
 const q=readScopedLocalWriterRequest(context);need(sha256(effectBytes)===q.effectSha256&&sha256(planBytes)===q.approvalManifestSha256,'WRITER_NATIVE_AUTH_BYTES_STOP');
 const effect=validateNativeCoreEffect(JSON.parse(effectBytes)),plan=JSON.parse(planBytes);
 validateWriterBPreimageReceiptIdentity({request:aRequest,ledger,effect:{preimageExecutionSha:effect.preimageExecutionSha}});
 if(effect.mode==='BOOTSTRAP')need(ledger.report.result.sourceHead===plan.source&&ledger.report.result.r6Config.configSha256===plan.configBeforeSha256,'WRITER_NATIVE_BOOTSTRAP_A_DRIFT_STOP');
 need(effect.candidateSourceSha===aRequest.sourceSha&&effect.preimageIssueNumber===q.preimageIssueNumber&&effect.preimageRequestId===aRequest.requestId&&effect.preimageManifestPath===aRequest.preimageManifestPath&&effect.preimageManifestSha256===aRequest.preimageManifestSha256&&plan.schema==='ZGMINI_NATIVE_CORE_PLAN_V1'&&plan.operatorSha256===fileHash(own)&&plan.effectSha256===sha256(Buffer.from(JSON.stringify(effect)))&&plan.mode===effect.mode&&plan.overlay.length===effect.files.length&&plan.overlay.every((f,i)=>f.path===effect.files[i].path&&f.afterSha256===effect.files[i].afterSha256),'WRITER_NATIVE_AUTH_SCOPE_STOP');
 const auth=Object.freeze({request:q,effect,plan,planBytes});return seal(auth);
}
export function executeNativeCoreRelease(auth,{onInstallStart=()=>{}}={}){
 need(seals.has(auth),'WRITER_NATIVE_AUTH_REQUIRED');const {request:q,effect,plan}=auth,s=seals.get(auth);need(s.request===objectHash(q)&&s.effect===objectHash(effect)&&s.plan===objectHash(plan)&&s.bytes===sha256(auth.planBytes),'WRITER_NATIVE_AUTH_MUTATED_STOP');
 const before=()=>{need(same(fs.realpathSync.native(path.join(plan.root,'node_modules')),plan.dependencyRoot),'WRITER_NATIVE_DEPENDENCY_ROOT_DRIFT_STOP');need(sha256(fs.readFileSync(HOME+'/config.json'))===plan.configBeforeSha256&&git(plan.root,'rev-parse','HEAD')===plan.source&&sha256(readNativeCoreTaskBytes())===plan.launcherBinding.taskSha256,'WRITER_NATIVE_PREIMAGE_DRIFT_STOP');};
 const cfg=json(HOME+'/config.json'),selected=cfg.coreRelease?readSelector(cfg.coreRelease):null;
 need(same(plan.root,selected?.root??LEGACY)&&plan.source===(selected?.source??cfg.source)&&plan.executionConfigSha256===identity(cfg),'WRITER_NATIVE_CURRENT_SELECTOR_STOP');
 before();assertRootsProtected();need(!fs.existsSync('E:/ZGmini/automation/pc-maintenance/leases/controller-install'),'WRITER_NATIVE_CONTROLLER_INSTALL_ACTIVE');
 const held=acquireInstallLock({journalRoot:JOURNALS,requestId:q.requestId,sharedLock:LOCK});let retain=false,claimed=false,dir,append,afterConfig=null,operationalMutation=false,originalConfig=null;
 try{
  before();claimScopedWriterEffect({journalRoot:JOURNALS,requestId:q.requestId,sharedLock:LOCK,fd:held.fd,effectSha256:q.effectSha256});
  const journal=createInstallJournal({journalRoot:JOURNALS,requestId:q.requestId,sharedLock:LOCK,fd:held.fd});dir=journal.journalDir;claimed=true;onInstallStart();
  append=(phase,extra={})=>{const fd=fs.openSync(journal.journalFile,'a');try{fs.writeSync(fd,JSON.stringify({phase,at:new Date().toISOString(),...extra})+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}};
  const original=fs.readFileSync(HOME+'/config.json');originalConfig=original;fs.writeFileSync(dir+'/config.original.bin',original,{flag:'wx'});fs.writeFileSync(dir+'/native-plan.json',auth.planBytes,{flag:'wx'});fs.writeFileSync(dir+'/task.original.xml',readNativeCoreTaskBytes(),{flag:'wx'});append('BACKED_UP');
  for(const f of plan.files){const p=path.join(plan.root,f.path);need(fixed(p,plan.root).size===f.size&&fileHash(p)===f.sha256,'WRITER_NATIVE_INPUT_DRIFT_STOP');}
  need(fileHash('E:/ZGmini/runtime/node.exe')===plan.nodeSha256,'WRITER_NATIVE_NODE_DRIFT_STOP');
  let selector;
  if(effect.mode==='RESTORE_LEGACY'){selector=null;append('LEGACY_FALLBACK_VERIFIED');}
  else if(effect.mode==='RESTORE'){selector=plan.restoreSelector;readSelector(selector);append('RESTORE_TARGET_VERIFIED');}
  else{
   if(!fs.existsSync(PARENT))fs.mkdirSync(PARENT);need(same(fs.realpathSync.native(PARENT),PARENT)&&!fs.lstatSync(PARENT).isSymbolicLink(),'WRITER_NATIVE_RELEASE_PARENT_STOP');
   let target=plan.source,tree=plan.tree,prepared=null,stage=null;
   if(plan.overlay.length){
    stage=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-native-core-stage-'));git(stage,'init','-q');
    const objectPath=git(plan.root,'rev-parse','--path-format=absolute','--git-path','objects');fs.writeFileSync(stage+'/.git/objects/info/alternates',fs.realpathSync.native(objectPath).replaceAll('\\','/')+'\n');git(stage,'read-tree',plan.source);
    const overlay=new Map(plan.overlay.map(f=>[f.path,materializeApprovedWriterFile(f,fs.readFileSync(path.join(plan.candidateRoot,f.path)),f.change==='M'?fs.readFileSync(path.join(plan.root,f.path)):null)]));
    const result=commitApprovedWriterBOverlay({stage,base:plan.source,manifestFiles:plan.overlay,overlay,requestRef:'refs/heads/writer-b/'+q.requestId,run:git,runRaw:gitRaw});target=result.sha;tree=result.tree??git(stage,'rev-parse',target+'^{tree}');
    prepared={...result,preparedTreeOid:tree};append('NATIVE_RELEASE_PREPARED');
   }
   const deps=plan.files.filter(f=>f.path.startsWith('node_modules/'));
   const depManifest={schema:'ZGMINI_CORE_RELEASE_DEPENDENCIES_V1',sourceSha:plan.source,releaseSha:target,lockfileSha256:(plan.files.find(f=>f.path==='package-lock.json').stagedSha256??plan.files.find(f=>f.path==='package-lock.json').sha256),sourceLockfileSha256:plan.files.find(f=>f.path==='package-lock.json').sha256,files:deps,entrypoints:deps.filter(f=>f.path.endsWith('/wrangler/bin/wrangler.js')).map(f=>f.path)};
   need(depManifest.entrypoints.length>0,'WRITER_NATIVE_DEPENDENCY_ENTRY_STOP');const depBytes=Buffer.from(JSON.stringify(depManifest));
   const runtimeDependencies={manifestBytes:depBytes,manifestSha256:sha256(depBytes)};
   if(prepared)materializePinnedWorktree({source:plan.root,repositoryRoot:LEGACY,releaseParent:PARENT,stage,prepared,manifestFiles:plan.overlay,git,gitLive,journal:append,runtimeDependencies});
   else materializeInitialPinnedWorktree({source:LEGACY,releaseParent:PARENT,initial:{sourceSha:target,treeOid:tree},manifestFiles:[{path:'scripts/pc-writer/core-release-native.mjs',afterSha256:plan.files.find(f=>f.path==='scripts/pc-writer/core-release-native.mjs').sha256}],git,gitLive,journal:append,runtimeDependencies});
   const root=PARENT+'/'+target;
   // ACTIVATE uses the existing overlay commit; only the approved file inventory changes.
   const hashes=new Map(plan.overlay.map(f=>[f.path,f]));const files=plan.files.filter(f=>!hashes.has(f.path)).map(f=>({path:f.path,size:f.stagedSize??f.size,sha256:f.stagedSha256??f.sha256})).concat(plan.overlay.map(f=>({path:f.path,size:fs.statSync(path.join(root,f.path)).size,sha256:f.afterSha256}))).sort((a,b)=>a.path.localeCompare(b.path));
   for(const f of files){const p=path.join(root,f.path);need(fixed(p,root).size===f.size&&fileHash(p)===f.sha256,'WRITER_NATIVE_STAGED_BYTES_STOP');f.stamp=fileStamp(p);}
   const m={schema:'ZGMINI_NATIVE_CORE_RELEASE_V1',requestId:q.requestId,source:target,root,tree,files,closureSha256:sha256(Buffer.from(JSON.stringify(files))),executionConfigSha256:plan.executionConfigSha256,nativeEntrySha256:plan.nativeEntrySha256,nodeSha256:plan.nodeSha256,nodeStamp:fileStamp('E:/ZGmini/runtime/node.exe'),nodeVersion:process.version,launcherBinding:plan.launcherBinding,previousSelector:plan.previousSelector};const bytes=Buffer.from(JSON.stringify(m));fs.writeFileSync(dir+'/core-runtime.json',bytes,{flag:'wx'});selector={source:target,requestId:q.requestId,manifestSha256:sha256(bytes)};
   if(['BOOTSTRAP','UPGRADE_ENTRY'].includes(effect.mode)){
    need(plan.nativeEntryBeforeSha256?fs.existsSync(ENTRY)&&fileHash(ENTRY)===plan.nativeEntryBeforeSha256:!fs.existsSync(ENTRY),'WRITER_NATIVE_ENTRY_PREIMAGE_STOP');
    const entryBytes=fs.readFileSync(root+'/scripts/pc-writer/core-release-native.mjs');need(sha256(entryBytes)===plan.nativeEntrySha256,'WRITER_NATIVE_ENTRY_BYTES_STOP');
    if(plan.nativeEntryBeforeSha256){
     fs.writeFileSync(dir+'/entry.original.bin',fs.readFileSync(ENTRY),{flag:'wx'});
     if(effect.mode==='UPGRADE_ENTRY')for(const name of ['entry.original.bin','config.original.bin']){const fd=fs.openSync(dir+'/'+name,'r+');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
     operationalMutation=true;atomicBytes(ENTRY,entryBytes,q.requestId);
    }
    else{operationalMutation=true;fs.writeFileSync(ENTRY,entryBytes,{flag:'wx'});}
    if(effect.mode==='BOOTSTRAP'){
    fs.writeFileSync(dir+'/launcher.original.bin',fs.readFileSync(plan.launcherBinding.leaf),{flag:'wx'});before();
    if(plan.handoffBase64){need(fileHash(plan.launcherBinding.leaf)===plan.launcherBinding.beforeSha256,'WRITER_NATIVE_LAUNCHER_DRIFT_STOP');atomicBytes(plan.launcherBinding.leaf,Buffer.from(plan.handoffBase64,'base64'),q.requestId);}
    else need(fileHash(plan.launcherBinding.leaf)===plan.launcherBinding.afterSha256,'WRITER_NATIVE_LAUNCHER_DRIFT_STOP');
    append('NATIVE_LAUNCHER_PROVISIONED');
    }else append('NATIVE_STABLE_ENTRY_UPGRADED');
   }
  }
  before();need(fileHash(plan.launcherBinding.leaf)===plan.launcherBinding.afterSha256&&fileHash(ENTRY)===plan.nativeEntrySha256,'WRITER_NATIVE_LAUNCHER_READBACK_STOP');
  assertRootsProtected();need(!fs.existsSync('E:/ZGmini/automation/pc-maintenance/leases/controller-install'),'WRITER_NATIVE_CONTROLLER_INSTALL_ACTIVE');
  const next={...JSON.parse(original)};if(selector)next.coreRelease=nativeSelectionRecord(selector,q.requestId);else delete next.coreRelease;
  if(['BOOTSTRAP','UPGRADE_ENTRY'].includes(effect.mode))next.coreReleaseInstall=selector;
  afterConfig=Buffer.from(JSON.stringify(next));append('NATIVE_ACTIVATION_INTENT',{beforeSha256:sha256(original),afterSha256:sha256(afterConfig),selector:next.coreRelease??null});operationalMutation=true;atomicBytes(HOME+'/config.json',afterConfig,q.requestId);append('FINALIZED');
  return {status:'WRITER_NATIVE_CORE_REGISTERED',requestId:q.requestId,source:selector?.source??cfg.source,manifestSha256:selector?.manifestSha256??sha256(auth.planBytes),mode:effect.mode,taskDefinitionUnchanged:true,operationalRuntimeVerified:false};
 }catch(e){
  if(claimed&&effect.mode==='UPGRADE_ENTRY'&&operationalMutation){
   try{
    restoreNativeEntryUpgrade({configBefore:originalConfig,configAfter:afterConfig,entryBefore:fs.readFileSync(dir+'/entry.original.bin'),entryBeforeSha256:plan.nativeEntryBeforeSha256,entryAfterSha256:plan.nativeEntrySha256,
     readConfig:()=>fs.readFileSync(HOME+'/config.json'),readEntry:()=>fs.readFileSync(ENTRY),
     writeConfig:b=>atomicBytes(HOME+'/config.json',b,q.requestId+'-rollback-config'),writeEntry:b=>atomicBytes(ENTRY,b,q.requestId+'-rollback-entry')});
    before();append('NATIVE_ENTRY_ROLLBACK_VERIFIED',{code:e.code??'WRITER_NATIVE_UNEXPECTED'});retain=false;
    return {status:'WRITER_B_ROLLED_BACK',code:e.code??'WRITER_NATIVE_UNEXPECTED',requestId:q.requestId,operationalRuntimeVerified:false};
   }catch{retain=true;try{append('RECOVERY_REQUIRED');}catch{}
    return {status:'WRITER_B_RECOVERY_REQUIRED',code:'WRITER_NATIVE_ENTRY_ROLLBACK_UNVERIFIED',requestId:q.requestId,operationalRuntimeVerified:false};}
  }
  // No source or running process is switched. Preserve uncertain journal and pin.
  if(claimed){retain=true;try{if(operationalMutation)append('RECOVERY_REQUIRED');else{before();append('NATIVE_STOP_ORIGINAL_CONFIG_VERIFIED',{code:e.code??'WRITER_NATIVE_UNEXPECTED'});retain=false;}}catch{retain=true;}}
  if(claimed)return {status:retain?'WRITER_B_RECOVERY_REQUIRED':'WRITER_B_PREFLIGHT_STOP',code:e.code??'WRITER_NATIVE_UNEXPECTED',requestId:q.requestId,operationalRuntimeVerified:false};
  throw e;
 }finally{releaseInstallClaim({fd:held.fd,sharedLock:LOCK,requestId:q.requestId,retain});}
}
export function hasNativeCoreRegistration(){if(!fs.existsSync(HOME+'/config.json'))return false;const c=json(HOME+'/config.json');if(!c.coreRelease)return false;readSelector(c.coreRelease);return true;}
export function authorizeIndependentNativeWriter({context,effectBytes,aRequest,aScope,ledger,candidateRoot}){
 const request=readIndependentWriterRequest(context);need(sha256(effectBytes)===request.effectSha256,'WRITER_B_SCOPED_BYTES_STOP');
 const effect=validateNativeCoreEffect(JSON.parse(effectBytes));validateWriterBPreimageReceiptIdentity({request:aRequest,ledger,effect:{preimageExecutionSha:effect.preimageExecutionSha}});
 need(effect.preimageIssueNumber===request.preimageIssueNumber&&effect.preimageRequestId===aRequest.requestId&&effect.preimageManifestPath===aRequest.preimageManifestPath&&effect.preimageManifestSha256===aRequest.preimageManifestSha256&&effect.candidateSourceSha===aRequest.sourceSha&&effect.files.every(f=>aScope.files.some(a=>a.path===f.path)),'WRITER_NATIVE_INDEPENDENT_SCOPE_STOP');
 if(effect.mode==='BOOTSTRAP')need(!hasNativeCoreRegistration(),'WRITER_NATIVE_ALREADY_REGISTERED');else if(effect.mode!=='RESTORE')need(hasNativeCoreRegistration(),'WRITER_NATIVE_REGISTRATION_REQUIRED');
 const prepared=prepareNativeCoreRelease({effect,ledger,candidateRoot});
 if(effect.files.some(f=>Object.hasOwn(f,'insertions')))assertNativeAfterPreviewEvidence({effect,aScope,ledger,plan:prepared.plan});
 const auth=Object.freeze({request,effect,plan:prepared.plan,planBytes:prepared.bytes});return seal(auth);
}

