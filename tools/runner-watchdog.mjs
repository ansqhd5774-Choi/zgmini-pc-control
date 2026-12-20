import * as nodeModule from 'node:module';
// Independent recovery and explicitly installed registered A/B/C execution.
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync,execFile,spawn} from 'node:child_process';
import os from 'node:os';
import {pathToFileURL} from 'node:url';

const control='E:/ZGmini/automation/pc-control';
const maintenance='E:/ZGmini/automation/pc-maintenance';
const home='E:/ZGmini/automation/pc-watchdog';
const gh='C:/Program Files/GitHub CLI/gh.exe';
const node='E:/ZGmini/runtime/node.exe';
const repo='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi',OWNER_ID=327938088,REPO_ID=1442936296;
const isolatedSourceRoot=path.join(os.tmpdir(),'zgmini-watchdog-handoff-checkouts');
const handoffApprovedFiles=Object.freeze([
 'tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
 'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs',
 'tools/update.mjs','tools/maintenance-ancestry.vbs',
 'tools/source-bundle-register.mjs','tools/bootstrap-maintenance.mjs',
 'tools/handoff-maintenance.mjs',
]);
const handoffTitle='pc-maintenance-handoff';
const handoffSchema='ZGMINI_MAINTENANCE_HANDOFF_REQUEST_V1';
const handoffScope='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1';
const sha40=/^[a-f0-9]{40}$/,sha64=/^[a-f0-9]{64}$/;
const requestIdPattern=/^pc-handoff-[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const strictKeys=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  &&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const code=x=>{throw Object.assign(Error(x),{code:x});};
const safeCode=x=>/^[A-Z][A-Z0-9_]{2,100}$/.test(String(x??''))?String(x):'HANDOFF_UNCLASSIFIED';

const sha=b=>createHash('sha256').update(b).digest('hex');
export const independentCasBundleFiles=Object.freeze([
 'tools/independent-cas-bundle-verifier.mjs',
 'tools/independent-cas-contract.mjs',
 'tools/independent-cas-installed-bytes.mjs',
 'tools/independent-cas-projection.mjs',
 'tools/independent-cas-operation-router.mjs',
 'tools/independent-cas-operation-executor.mjs',
 'tools/independent-cas-operation-handlers.mjs',
 'tools/independent-cas-watchdog-runtime.mjs',
 'tools/independent-cas-intake.mjs',
 'tools/independent-cas-watchdog-adapter.mjs',
 'tools/independent-cas-receipt-store.mjs',
 'tools/independent-cas-local-observation.mjs',
 'tools/independent-cas-readonly-dispatch.mjs',
 'tools/independent-controller-b-observation.mjs',
 'tools/independent-cas-writer-observation.mjs',
 'tools/independent-writer/writer-install-preimage-readonly.mjs',
 'tools/independent-writer/pc-source-readonly.mjs',
 'tools/independent-writer/fixed-readonly-bytes.mjs',
 'tools/independent-writer/preimage-manifest-contract.mjs'
]);
// The watchdog itself is hash-pinned by INSTALL.json. Verify every module
// before loading any CAS dependency so unverified top-level code cannot run.
function directWindowsDirectoryChain(directory,io){
 const win=path.win32,normalized=win.normalize(directory),volume=win.parse(normalized).root;
 if(!volume)return false;
 let cursor=volume;
 const rootStat=io.lstatSync(cursor);
 if(!rootStat.isDirectory()||rootStat.isSymbolicLink())return false;
 const relative=win.relative(volume,normalized);
 for(const part of relative.split(win.sep).filter(Boolean)){
  cursor=win.join(cursor,part);
  const st=io.lstatSync(cursor);
  if(!st.isDirectory()||st.isSymbolicLink())return false;
 }
 return true;
}
export function verifyIndependentCasBundleBeforeImport(policy,io=fs){
 try{
  if(policy?.schema!=='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1'||
     policy.scope!=='INDEPENDENT_CAS_READONLY_V1'||policy.enabled!==true||
     policy.repository!==repo||policy.repositoryId!==1442936296||policy.ownerId!==327938088||
     Object.keys(policy).length!==9||
     !['schema','scope','enabled','repository','repositoryId','ownerId','bundleManifest','bundleManifestSha256','receiptPathAclSha256'].every(k=>Object.hasOwn(policy,k))||
     !policy.bundleManifest||typeof policy.bundleManifest!=='object'||Array.isArray(policy.bundleManifest)||
     Object.keys(policy.bundleManifest).length!==2||
     !Object.hasOwn(policy.bundleManifest,'schema')||!Object.hasOwn(policy.bundleManifest,'files')||
     !Array.isArray(policy.bundleManifest.files)||
     policy.bundleManifest.schema!=='ZGMINI_INDEPENDENT_CAS_BUNDLE_V1'||
     policy.bundleManifest.files.length!==independentCasBundleFiles.length||
     !sha64.test(policy.bundleManifestSha256??'')||!sha64.test(policy.receiptPathAclSha256??''))return false;
  if(sha(Buffer.from(JSON.stringify(policy.bundleManifest)))!==policy.bundleManifestSha256)return false;
  const expected=new Map(independentCasBundleFiles.map(x=>[x,null]));
  for(let index=0;index<independentCasBundleFiles.length;index++){
   const entry=policy.bundleManifest.files[index];
   if(!entry||typeof entry!=='object'||Array.isArray(entry)||Object.keys(entry).length!==2||
      !Object.hasOwn(entry,'path')||!Object.hasOwn(entry,'sha256')||
      entry.path!==independentCasBundleFiles[index]||!sha64.test(entry.sha256??''))return false;
   expected.set(entry.path,entry.sha256);
  }
  if(!directWindowsDirectoryChain(control,io))return false;
  for(const [relative,digest] of expected){
   if(!digest||!directWindowsDirectoryChain(control,io))return false;
   const target=path.join(control,relative),rel=path.relative(control,target);
   if(path.isAbsolute(rel)||rel==='..'||rel.startsWith('..'+path.sep))return false;
   const parts=rel.split(path.sep);let cursor=control;
   for(let i=0;i<parts.length;i++){
    cursor=path.join(cursor,parts[i]);
    const st=io.lstatSync(cursor);
    if(st.isSymbolicLink()||(i<parts.length-1?!st.isDirectory():!st.isFile()||st.nlink!==1))return false;
   }
   const before=io.lstatSync(target),bytes=io.readFileSync(target),after=io.lstatSync(target);
   if(!directWindowsDirectoryChain(control,io)||!after.isFile()||after.isSymbolicLink()||
      after.nlink!==1||before.size!==after.size||before.mtimeMs!==after.mtimeMs||
      before.ctimeMs!==after.ctimeMs||before.ino!==after.ino||before.dev!==after.dev||
      bytes.length!==before.size||bytes.length!==after.size||sha(bytes)!==digest)return false;
  }
  return true;
 }catch{return false;}
}
// #8072 Separate authentication dependency manifest; never changes CAS admission.
const sharedOpsAuthFiles=Object.freeze(['tools/shared-ops-watchdog-health.mjs','tools/shared-ops-install-approval.mjs','tools/shared-ops-approved-source.mjs','tools/shared-ops-approved-source-readers.mjs','tools/shared-ops-ledger-backed-installation-collector.mjs','tools/shared-ops-official-result-reader.mjs','tools/shared-ops-writer-a-bundle-verifier.mjs','tools/shared-ops-installation-ledger-selector.mjs','tools/shared-ops-installation-result-provider.mjs','tools/shared-ops-retained-result-reader.mjs','tools/shared-ops-independent-receipt-reader.mjs','tools/shared-ops-operation-evidence-reader.mjs','tools/shared-ops-maintenance-result-reader.mjs','tools/shared-ops-general-paged-result-reader.mjs','tools/shared-ops-maintenance-comment-reader.mjs','tools/shared-ops-installation-collector.mjs','tools/monitor-repository-reader.mjs','tools/shared-ops-maintenance-origin.mjs','tools/shared-ops-maintenance-delivery.mjs','controller/report-upload-verified.mjs']);
const sharedOpsAuthFilesV2=Object.freeze([...sharedOpsAuthFiles,...["tools/shared-ops-watchdog-publisher.mjs","tools/shared-ops-integrated-collector.mjs","tools/shared-ops-publisher.mjs","tools/shared-ops-official-result-locator.mjs","tools/shared-ops-official-results.mjs","tools/shared-ops-comparison-collector.mjs","tools/shared-ops-resource-collector.mjs","tools/shared-ops-controller-inventory-reader.mjs","tools/shared-ops-controller-inventory-locator.mjs","tools/shared-ops-snapshot.mjs","tools/shared-ops-comparison.mjs"]]);
const sharedOpsAuthFilesV3=Object.freeze([...sharedOpsAuthFilesV2,'tools/shared-ops-controller-installation-state.mjs','tools/shared-ops-independent-ledger-adapter.mjs','tools/shared-ops-independent-ledger-auth.mjs','tools/maintenance-contract.mjs','tools/source-bundle-register.mjs']);
function sharedOpsFilesForManifest(manifest){
 return manifest?.schema==='ZGMINI_SHARED_OPS_AUTH_V1'?sharedOpsAuthFiles:manifest?.schema==='ZGMINI_SHARED_OPS_AUTH_V2'?sharedOpsAuthFilesV2:manifest?.schema==='ZGMINI_SHARED_OPS_AUTH_V3'?sharedOpsAuthFilesV3:null;
}
export function verifySharedOpsAuthBeforeImport(installed,io=fs){
 try{
  const manifest=installed?.sharedOpsAuthManifest,digest=installed?.sharedOpsAuthManifestSha256;
  const authFiles=sharedOpsFilesForManifest(manifest);
  if(!authFiles||!manifest||typeof manifest!=='object'||Array.isArray(manifest)||Object.keys(manifest).length!==2||
     !Array.isArray(manifest.files)||
     manifest.files.length!==authFiles.length||!sha64.test(digest??'')||
     sha(Buffer.from(JSON.stringify(manifest)))!==digest)return false;
  for(let i=0;i<authFiles.length;i++){
   const entry=manifest.files[i],relative=authFiles[i];
   if(!entry||typeof entry!=='object'||Array.isArray(entry)||Object.keys(entry).length!==2||
      !Object.hasOwn(entry,'path')||!Object.hasOwn(entry,'sha256')||entry.path!==relative||
      !sha64.test(entry.sha256??''))return false;
   const target=path.join(control,relative);
   if(!directWindowsDirectoryChain(path.dirname(target),io))return false;
   const a=io.lstatSync(target);
   if(!a.isFile()||a.isSymbolicLink()||a.nlink!==1||!Number.isSafeInteger(a.size)||a.size<1||a.size>4194304)return false;
   const bytes=io.readFileSync(target),z=io.lstatSync(target);
   if(!directWindowsDirectoryChain(path.dirname(target),io)||!z.isFile()||z.isSymbolicLink()||z.nlink!==1||
      ['size','mtimeMs','ctimeMs','ino','dev'].some(k=>a[k]!==z[k])||
      bytes.length!==a.size||sha(bytes)!==entry.sha256)return false;
  }
  return true;
 }catch{return false;}
}
// Load only from the installed owner process and a stable pinned generation.
// Conservative read-only DACL inspection. No ACL mutation or access grants.
export function readSharedOpsAuthAcl({run=execFileSync,additionalPaths=[],manifest}={}){
 try{
  const authFiles=manifest===undefined?sharedOpsAuthFiles:sharedOpsFilesForManifest(manifest);if(!authFiles)return null;
  const paths=['E:/','E:/ZGmini','E:/ZGmini/automation',control,control+'/tools',home,home+'/receiver',home+'/receiver/owner.json',home+'/INSTALL.json',home+'/runner-watchdog.mjs',...authFiles.map(p=>control+'/'+p),control+'/watchdog-b',control+'/watchdog-b/guardian-rotate.vbs',home+'/STATUS.json'];
  if(!Array.isArray(additionalPaths)||additionalPaths.length>110)return null;
  for(const file of additionalPaths){
   const normalized=file.replaceAll('\\','/');
   if(!/^[a-zA-Z0-9_./:-]+$/.test(normalized)||!([control,maintenance].some(root=>normalized.startsWith(root+'/')))||normalized.split('/').some(x=>x==='..'||x==='.'))return null;
   for(let q=normalized;q!=='E:/';q=path.win32.dirname(q).replaceAll('\\','/')){
    if(!paths.includes(q))paths.push(q);
   }
  }
  const script=String.raw`$ErrorActionPreference='Stop'
$trusted=@('S-1-5-18','S-1-5-32-544',[Security.Principal.WindowsIdentity]::GetCurrent().User.Value)
$paths=@(`+paths.map(p=>"'"+p+"'").join(',')+String.raw`)
$rows=@(foreach($p in $paths){
 $item=Get-Item -LiteralPath $p -Force
 if(($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw 'REPARSE'}
 $acl=Get-Acl -LiteralPath $p
 $raw=[Security.AccessControl.RawSecurityDescriptor]::new($acl.GetSecurityDescriptorBinaryForm(),0)
 if($null -eq $raw.DiscretionaryAcl -or $trusted -notcontains $raw.Owner.Value){throw 'UNTRUSTED_OWNER_OR_DACL'}
 foreach($ace in $raw.DiscretionaryAcl){
  if($ace -isnot [Security.AccessControl.CommonAce] -or $ace.IsCallback){throw 'UNSUPPORTED_ACE'}
  if($ace.AceQualifier -eq [Security.AccessControl.AceQualifier]::AccessAllowed -and $trusted -notcontains $ace.SecurityIdentifier.Value){
   if(($ace.AccessMask -band 0x500D0156) -ne 0 -or ($ace.AccessMask -band [int]::MinValue) -ne 0){throw 'UNTRUSTED_WRITE_ACE'}
  }elseif($ace.AceQualifier -ne [Security.AccessControl.AceQualifier]::AccessAllowed -and $ace.AceQualifier -ne [Security.AccessControl.AceQualifier]::AccessDenied){throw 'UNSUPPORTED_ACE'}
 }
 [pscustomobject]@{path=$p;sddl=$raw.GetSddlForm([Security.AccessControl.AccessControlSections]::All)}
})
ConvertTo-Json -InputObject $rows -Compress`;
  const raw=run('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:262144,stdio:['ignore','pipe','ignore']});
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length!==paths.length||rows.some((row,i)=>row?.path!==paths[i]||typeof row.sddl!=='string'||!row.sddl.length))return null;
  return sha(Buffer.from(JSON.stringify(rows)));
 }catch{return null;}
}
export function createSharedAuthGenerationGuard(){
 let generation=null,poisoned=false;
 return Object.freeze({
  admit(next){if(poisoned)return false;if(typeof next!=='string'||!next||(generation!==null&&generation!==next)){poisoned=true;return false;}generation=next;return true;},
  reject(){if(generation!==null)poisoned=true;return null;},
  poison(){poisoned=true;return null;},
  async complete(pending){try{const value=await pending;return poisoned?null:value;}catch{poisoned=true;return null;}},
  get poisoned(){return poisoned;}
 });
}
const sharedAuthGuard=createSharedAuthGenerationGuard();
let sharedAuthModules=null;
export function createSharedOpsPinnedModuleResolver(sources){
 if(typeof nodeModule.registerHooks!=='function')throw Error('SHARED_AUTH_IMPORT_HOOK_UNAVAILABLE');
 const urls=new Map(),visiting=new Set(),allowed=new Set();
 nodeModule.registerHooks({resolve(specifier,context,next){
  if(!allowed.has(context.parentURL))return next(specifier,context);
  if(nodeModule.isBuiltin(specifier)&&specifier.startsWith('node:'))return next(specifier,context);
  if(allowed.has(specifier))return {url:specifier,shortCircuit:true};
  throw Error('SHARED_AUTH_IMPORT_UNSUPPORTED');
 }});
 const pinnedUrl=rel=>{
  if(urls.has(rel))return urls.get(rel);
  if(!sources.has(rel)||visiting.has(rel))throw Error('SHARED_AUTH_IMPORT_CLOSURE');
  visiting.add(rel);
  const source=sources.get(rel).replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"]+)\2/g,(all,prefix,quote,spec)=>{
   if(spec.startsWith('node:'))return all;
   if(!spec.startsWith('./')&&!spec.startsWith('../'))throw Error('SHARED_AUTH_IMPORT_UNSUPPORTED');
   const target=path.posix.normalize(path.posix.join(path.posix.dirname(rel),spec));
   return prefix+quote+pinnedUrl(target)+quote;
  });
  visiting.delete(rel);
  const url='data:text/javascript;base64,'+Buffer.from(source).toString('base64');
  urls.set(rel,url);allowed.add(url);return url;
 };
 return pinnedUrl;
}
export async function loadProtectedSharedOpsAuth(){
 try{
  if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)return null;
  const entry=path.join(home,'runner-watchdog.mjs'),manifest=path.join(home,'INSTALL.json');
  if(import.meta.url!==pathToFileURL(entry).href)return null;
  const stable=(file,max)=>{
   if(!directWindowsDirectoryChain(path.dirname(file),fs))throw Error('SHARED_AUTH_PATH');
   const a=fs.lstatSync(file);
   if(!a.isFile()||a.isSymbolicLink()||a.nlink!==1||a.size<1||a.size>max)throw Error('SHARED_AUTH_FILE');
   const bytes=fs.readFileSync(file),z=fs.lstatSync(file);
   if(!directWindowsDirectoryChain(path.dirname(file),fs)||!z.isFile()||z.isSymbolicLink()||z.nlink!==1||bytes.length!==a.size||['size','mtimeMs','ctimeMs','ino','dev'].some(k=>a[k]!==z[k]))throw Error('SHARED_AUTH_DRIFT');
   return bytes;
  };
  const reject=()=>sharedAuthGuard.reject();
  if(sharedAuthGuard.poisoned)return null;
  const bytes=stable(manifest,131072),installed=JSON.parse(bytes);
  const authFiles=sharedOpsFilesForManifest(installed.sharedOpsAuthManifest);if(!authFiles)return reject();
  const acl=readSharedOpsAuthAcl({manifest:installed.sharedOpsAuthManifest});if(!acl)return reject();
  const verified=()=>readSharedOpsAuthAcl({manifest:installed.sharedOpsAuthManifest})===acl&&stable(manifest,131072).equals(bytes)&&sha(stable(entry,4194304))===installed.sha256&&verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy)&&verifySharedOpsAuthBeforeImport(installed);
  if(!verified())return reject();
  const owner=JSON.parse(stable(path.join(home,'receiver/owner.json'),131072));
  if(owner.pid!==process.pid||typeof owner.nonce!=='string'||!owner.nonce)return reject();
  if(sharedAuthGuard.poisoned)return null;
  const generation=sha(bytes)+':'+owner.nonce+':'+acl;
  if(!sharedAuthGuard.admit(generation))return null;
  // Import the verified bytes, not a mutable filesystem URL. Only the two
  // fixed relative imports in the reader are rewritten to pinned data URLs.
  if(!sharedAuthModules){
   const sources=new Map();
   for(const pin of installed.sharedOpsAuthManifest.files){
    const raw=stable(path.join(control,pin.path),4194304);
    if(sha(raw)!==pin.sha256){return sharedAuthGuard.poison();}
    sources.set(pin.path,raw.toString('utf8'));
   }
   // Include the existing CAS closure when a collector imports its verifier.
   for(const pin of installed.independentCasPolicy.bundleManifest.files){
    const raw=stable(path.join(control,pin.path),4194304);
    if(sha(raw)!==pin.sha256)throw Error('SHARED_AUTH_CAS_DRIFT');
    sources.set(pin.path,raw.toString('utf8'));
   }
   const pinnedUrl=createSharedOpsPinnedModuleResolver(sources);
   const reader=pinnedUrl(sharedOpsAuthFiles[3]),approval=pinnedUrl(sharedOpsAuthFiles[1]),collector=pinnedUrl(sharedOpsAuthFiles[4]),official=pinnedUrl(sharedOpsAuthFiles[5]);
   for(const rel of authFiles)pinnedUrl(rel);
   const writerRuntime=pinnedUrl('tools/independent-cas-watchdog-runtime.mjs');
   if(!verified())throw Error('SHARED_AUTH_GENERATION_DRIFT');
   sharedAuthModules=Promise.all([import(reader),import(approval),import(collector),import(official),import(pinnedUrl('tools/shared-ops-installation-result-provider.mjs')),import(pinnedUrl('tools/shared-ops-maintenance-origin.mjs')),import(pinnedUrl('tools/shared-ops-maintenance-delivery.mjs')),import(writerRuntime),(authFiles===sharedOpsAuthFilesV2||authFiles===sharedOpsAuthFilesV3)?import(pinnedUrl('tools/shared-ops-watchdog-publisher.mjs')):Promise.resolve(null),import(pinnedUrl('tools/monitor-repository-reader.mjs')),authFiles===sharedOpsAuthFilesV3?import(pinnedUrl('tools/shared-ops-controller-installation-state.mjs')):Promise.resolve(null)]).then(([reader,approval,collector,official,provider,origin,delivery,runtime,publisher,repositoryReader,historical])=>Object.freeze({createHistorical4330ReadOnlyControllerReader:historical?.createHistorical4330ReadOnlyControllerReader??null,readGenerationAcl:additionalPaths=>readSharedOpsAuthAcl({manifest:installed.sharedOpsAuthManifest,additionalPaths}),createWatchdogSharedOpsPublisher:publisher?.createWatchdogSharedOpsPublisher??null,createRepositoryReader:repositoryReader.createRepositoryReader,createOfficialWriterExecutionReader:publisher?.createOfficialWriterExecutionReader??null,createOfficialWriterExecutionLocator:publisher?.createOfficialWriterExecutionLocator??null,createProtectedApprovedSourceVerifier:reader.createProtectedApprovedSourceVerifier,createInstallApprovalContract:approval.createInstallApprovalContract,createLedgerBackedInstallationCollector:collector.createLedgerBackedInstallationCollector,createOfficialResultReader:official.createOfficialResultReader,createControllerInstallationVerifier:provider.createControllerInstallationVerifier,createInstallationPublicationPolicy:provider.createInstallationPublicationPolicy,createMaintenanceOriginReader:origin.createMaintenanceOriginReader,createMaintenanceDeliveryReader:delivery.createMaintenanceDeliveryReader,loadVerifiedControllerNormalizer:delivery.loadVerifiedControllerNormalizer,readWriterBundleLedgerCandidate:runtime.readWriterBundleLedgerCandidate,readAuthenticatedWriterBundleReceiptReadonly:runtime.readAuthenticatedWriterBundleReceiptReadonly}));

  }
  const module=await sharedAuthGuard.complete(sharedAuthModules);
  if(!module)return null;
  if(!verified()||(authFiles===sharedOpsAuthFilesV3&&typeof module.createHistorical4330ReadOnlyControllerReader!=='function')||((authFiles===sharedOpsAuthFilesV2||authFiles===sharedOpsAuthFilesV3)&&typeof module.createWatchdogSharedOpsPublisher!=='function')||typeof module.createProtectedApprovedSourceVerifier!=='function'||typeof module.createInstallApprovalContract!=='function'){return sharedAuthGuard.poison();}
  const current=JSON.parse(stable(path.join(home,'receiver/owner.json'),131072));
  if(current.pid!==owner.pid||current.nonce!==owner.nonce){return sharedAuthGuard.poison();}
  return sharedAuthGuard.poisoned?null:module;
 }catch{return sharedAuthGuard.poison();}
}
// Fixed-path Controller readback. ACL and source provenance must both be
// established by the existing protected owner; local self-reported hashes alone
// are not an authentication authority.
// GitHub source bytes are independently verified; installation approval remains
// bound to the authenticated Maintenance result and its protected ledger.
export function verifyControllerGitHubSource(sourceSha,files,{run=execFileSync}={}){
 try{
  if(!/^[a-f0-9]{40}$/.test(sourceSha)||!files||Object.keys(files).length<5)return false;
  const api=route=>JSON.parse(run(gh,['api','--method','GET','repos/'+repo+route],{encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:8388608}));
  const identity=api('');if(identity.id!==1442936296||identity.owner?.id!==327938088||identity.full_name!==repo||identity.default_branch!=='main')return false;
  const main=api('/git/ref/heads/main').object?.sha;
  if(!/^[a-f0-9]{40}$/.test(main??''))return false;
  if(main!==sourceSha){const c=api('/compare/'+sourceSha+'...'+main);if(c.status!=='ahead'||c.merge_base_commit?.sha!==sourceSha)return false;}
  for(const [rel,expected] of Object.entries(files)){
   if(!/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(rel)||!/^[a-f0-9]{64}$/.test(expected))return false;
   const x=api('/contents/'+rel+'?ref='+sourceSha);
   if(x.type!=='file'||x.path!==rel||x.encoding!=='base64'||typeof x.content!=='string'||!Number.isSafeInteger(x.size)||x.size<1||x.size>4194304)return false;
   const raw=Buffer.from(x.content,'base64');
   if(raw.length!==x.size||sha(raw)!==expected||createHash('sha1').update('blob '+raw.length).update(Buffer.from([0])).update(raw).digest('hex')!==x.sha)return false;
  }
  return api('/git/ref/heads/main').object?.sha===main;
 }catch{return false;}
}
const maintenanceRuntimeFiles=Object.freeze(['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs','tools/maintenance-agent.mjs','tools/maintenance-lock.mjs','tools/update.mjs','tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs']);
export function verifyMaintenanceHandoffSource(installed,record,{run=execFileSync}={}){
 try{
  const target=installed?.sourceSha,prior=record?.installedShaBefore;
  if(!/^[a-f0-9]{40}$/.test(target??'')||!/^[a-f0-9]{40}$/.test(prior??'')||target===prior||record.schema!=='ZGMINI_MAINTENANCE_HANDOFF_RESULT_V1'||record.targetSha!==target||record.status!=='PASS'||record.code!=='STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED')return false;
  const api=route=>JSON.parse(run(gh,['api','--method','GET','repos/'+repo+route],{encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:8388608}));
  const identity=api('');if(identity.id!==1442936296||identity.owner?.id!==327938088||identity.full_name!==repo||identity.default_branch!=='main')return false;
  const main=api('/git/ref/heads/main').object?.sha;
  if(!/^[a-f0-9]{40}$/.test(main??''))return false;
  if(main!==target){const c=api('/compare/'+target+'...'+main);if(c.status!=='ahead'||c.merge_base_commit?.sha!==target)return false;}
  const read=(rel,ref)=>{
   const x=api('/contents/'+rel+'?ref='+ref);
   if(x.type!=='file'||x.path!==rel||x.encoding!=='base64'||typeof x.content!=='string'||!Number.isSafeInteger(x.size)||x.size<1||x.size>4194304)throw Error('MAINTENANCE_SOURCE');
   const raw=Buffer.from(x.content,'base64');
   if(raw.length!==x.size||createHash('sha1').update('blob '+raw.length).update(Buffer.from([0])).update(raw).digest('hex')!==x.sha)throw Error('MAINTENANCE_BLOB');
   return raw;
  };
  const rel='approvals/maintenance-handoffs/'+target+'.json',raw=read(rel,main),a=JSON.parse(raw);
  if(a.targetSha!==target||a.installedSha!==prior||!['STOPPED_RECEIVER_IN_PLACE_ONLY','COOPERATIVE_OR_STOPPED_RECEIVER_IN_PLACE'].includes(a.scope)||!((a.schema==='ZGMINI_MAINTENANCE_HANDOFF_V1'&&a.transition===undefined)||(a.schema==='ZGMINI_MAINTENANCE_HANDOFF_V2'&&a.transition==='SEVEN_TO_SEVEN')))return false;
  const paths=[...maintenanceRuntimeFiles,'tools/bootstrap-maintenance.mjs','tools/handoff-maintenance.mjs'];
  if(Object.keys(a.files??{}).length!==paths.length||Object.keys(installed.files??{}).length!==maintenanceRuntimeFiles.length)return false;
  for(const p of paths){if(!/^[a-f0-9]{64}$/.test(a.files[p]??'')||sha(read(p,target))!==a.files[p]||(maintenanceRuntimeFiles.includes(p)&&installed.files[p]!==a.files[p]))return false;}
  return read(rel,main).equals(raw)&&api('/git/ref/heads/main').object?.sha===main;
 }catch{return false;}
}
export function createControllerProtectedReadback({verifyProtectedPaths,verifyApprovedControllerSource}={}){
 if(typeof verifyProtectedPaths!=='function'||typeof verifyApprovedControllerSource!=='function')throw Error('CONTROLLER_PROVENANCE_REQUIRED');
 const fixed=(file)=>{
  if(!directWindowsDirectoryChain(path.dirname(file),fs))throw Error('CONTROLLER_PATH');
  const a=fs.lstatSync(file);
  if(!a.isFile()||a.isSymbolicLink()||a.nlink!==1||a.size<1||a.size>4194304)throw Error('CONTROLLER_FILE');
  const raw=fs.readFileSync(file),z=fs.lstatSync(file);
  if(!directWindowsDirectoryChain(path.dirname(file),fs)||!z.isFile()||z.isSymbolicLink()||z.nlink!==1||raw.length!==a.size||['dev','ino','size','mtimeMs','ctimeMs'].some(k=>a[k]!==z[k]))throw Error('CONTROLLER_DRIFT');
  return raw;
 };
 const guard=async(paths,fn)=>{
  if(!await loadProtectedSharedOpsAuth())return null;
  const acl=await verifyProtectedPaths(paths);
  if(!/^[a-f0-9]{64}$/.test(acl??''))return null;
  const value=await fn();
  return await verifyProtectedPaths(paths)===acl&&await loadProtectedSharedOpsAuth()?value:null;
 };
 return Object.freeze({
  async readProtectedGeneration(candidate){
   try{
    const id=candidate?.requestId;
    if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]{7,79}$/.test(id))return null;
    const manifest=path.join(maintenance,'MAINTENANCE_INSTALL.json'),ledger=path.join(maintenance,'requests',sha(Buffer.from(id))+'.json');
    const initial=fixed(manifest),m=JSON.parse(initial);
    if(m.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||!/^[a-f0-9]{40}$/.test(m.sourceSha??''))return null;
    const record=path.join(maintenance,'handoff-'+m.sourceSha+'.json');
    const paths=[manifest,ledger,record,...maintenanceRuntimeFiles.map(p=>path.join(maintenance,p))];
    return await guard(paths,async()=>{
     const acl=await verifyProtectedPaths(paths),bytes=paths.map(fixed);
     if(!/^[a-f0-9]{64}$/.test(acl??'')||!bytes[0].equals(initial)||sha(bytes[1])!==candidate.requestLedgerSha256)return null;
     const files=Object.fromEntries(maintenanceRuntimeFiles.map((p,i)=>[p,bytes[i+3]]));
     if(!maintenanceRuntimeFiles.every(p=>sha(files[p])===m.files?.[p])||!verifyMaintenanceHandoffSource(m,JSON.parse(bytes[2])))return null;
     if(!paths.every((p,i)=>fixed(p).equals(bytes[i]))||await verifyProtectedPaths(paths)!==acl)return null;
     return {authenticated:true,approvalVerified:true,aclSha256:acl,manifestBytes:bytes[0],ledgerBytes:bytes[1],files};
    });
   }catch{return null;}
  },
  async readControllerReceipt(candidate){
   try{
    if(!Number.isSafeInteger(candidate?.issueNumber)||candidate.issueNumber<1)return null;
    const file=path.join(home,'independent-cas-receipts','independent-job-'+candidate.issueNumber+'.json');
    const installed=JSON.parse(fixed(path.join(home,'INSTALL.json')));
    const expected=installed.independentCasPolicy?.receiptPathAclSha256;
    if(!/^[a-f0-9]{64}$/.test(expected??''))return null;
    if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return null;
    const runtime=await import(pathToFileURL(path.join(control,'tools/independent-cas-watchdog-runtime.mjs')).href);
    if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy)||runtime.readTrustedReceiptAclDigest()!==expected)return null;
    const raw=fixed(file),v=JSON.parse(raw);
    if(raw.length>16384||v.schema!=='ZGMINI_INDEPENDENT_JOB_RECEIPT_V1'||v.grade!=='B'||v.status!=='SUCCEEDED'||v.issueNumber!==candidate.issueNumber||v.maintenanceRequestId!==candidate.requestId||v.bodyDigest!==candidate.bodyDigest||v.resumeAllowed===true)return null;
    if(!fixed(file).equals(raw)||runtime.readTrustedReceiptAclDigest()!==expected||!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return null;
    return {receiptSha256:sha(raw),bytes:raw};
   }catch{return null;}
  },
  async selectControllerRequestCandidate(){
   try{
    const dir=path.join(maintenance,'ledger'),requestDir=path.join(maintenance,'requests'),hostFile=path.join(control,'host.json');
    return await guard([dir,requestDir,hostFile],async()=>{
     const initial=fixed(hostFile),host=JSON.parse(initial),names=fs.readdirSync(dir).sort();
     if(names.length>10000||!/^([a-f0-9]{40})$/.test(host.controllerSourceSha??''))return null;
     const matches=[];
     for(const name of names){
      if(!/^(?:pc-update-)?[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.json$/.test(name))continue;
      const file=path.join(dir,name),id=name.slice(0,-5);
      const candidate=await guard([file],()=>{const raw=fixed(file),v=JSON.parse(raw);return v.requestId===id&&v.schema==='ZGMINI_PC_UPDATE_RESULT_V1'&&v.status==='PASS'&&v.phase==='PASS'&&v.actualInstalledSha===host.controllerSourceSha&&v.targetSha===host.controllerSourceSha&&v.postcheck?.status==='PASS'&&v.postcheck.actualExecutionSha===host.controllerSourceSha?{id,hash:sha(raw)}:null;});
      if(candidate)matches.push(candidate);
     }
     if(matches.length!==1)return null;
     const {id,hash}=matches[0],file=path.join(requestDir,sha(Buffer.from(id))+'.json');
     const q=await guard([file],()=>{const raw=fixed(file),v=JSON.parse(raw);if(v.requestId!==id||!Number.isSafeInteger(v.issueNumber)||v.issueNumber<1||v.reportUploadStatus!=='VERIFIED'||!/^[a-f0-9]{64}$/.test(v.bodyDigest??'')||typeof v.fingerprint!=='string')return null;return {requestId:id,issueNumber:v.issueNumber,bodyDigest:v.bodyDigest,requestLedgerSha256:sha(raw),installationLedgerSha256:hash,installedSha:host.controllerSourceSha};});
     if(!q||!fixed(hostFile).equals(initial)||JSON.stringify(fs.readdirSync(dir).sort())!==JSON.stringify(names))return null;
     return q;
    });
   }catch{return null;}
  },
  async readHistorical4330OriginalEvidence({requestId,issueNumber,observation}={}){
   try{
    const id='pc-update-85808c18-7e84-4483-aff8-ad38ff8e5dd3',target='66b8a66c6112441576917e0ac9fbe4d39cbd5eea';
    if(requestId!==id||issueNumber!==4330||observation?.requestId!==id||observation.issueNumber!==4330||observation.targetSha!==target)return null;
    const journal='E:/ZGmini/automation/pc-maintenance/operator-public-b-'+target+'.json';
    const paths=[journal,path.join(maintenance,'ledger',id+'.json'),path.join(control,'ledger',id+'-postcheck.json')];
    return await guard(paths,async()=>{
     const acl=await verifyProtectedPaths(paths);
     if(!/^[a-f0-9]{64}$/.test(acl??''))return null;
     const raw=paths.map(fixed);
     if(raw.some(b=>b.length>262144)||raw[2].length>131072||sha(raw[0])!==observation.operatorSha256||sha(raw[1])!==observation.executionSha256)return null;
     const [o,e]=raw.map(b=>JSON.parse(b));
     if(o.schema!=='ZGMINI_PUBLIC_B_OPERATOR_ONCE_V1'||o.phase!=='FINAL_RESULT'||o.status!=='PASS'||o.code!=='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'||e.schema!=='ZGMINI_PC_UPDATE_RESULT_V1'||e.phase!=='PASS'||e.status!=='PASS'||e.postIssueNumber!==4331||[o,e].some(v=>v.requestId!==id||v.issueNumber!==4330||v.targetSha!==target||v.actualInstalledSha!==target))return null;
     if(!paths.every((p,i)=>fixed(p).equals(raw[i]))||await verifyProtectedPaths(paths)!==acl)return null;
     return {authenticated:true,source:'PROTECTED_ORIGINAL_LEDGER_READBACK',postcheckLedgerSha256:sha(raw[2]),operatorReceipt:{authenticated:true,source:'AUTHENTICATED_LOCAL_LEDGER',path:journal,issueNumber:4330,requestId:id,sourceRevision:'991884dc12f96ed6e6bbf737539608d9ed0f87e4',sha256:sha(raw[0]),observedAt:new Date().toISOString()}};
    });
   }catch{return null;}
  },
  async readAuthenticatedMaintenanceLedger(id){
   try{
    if(!/^(?:pc-update-)?[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id))return null;
    const file=path.join(maintenance,'ledger',id+'.json');
    return await guard([file],()=>{const raw=fixed(file),v=JSON.parse(raw);return v.requestId===id&&fixed(file).equals(raw)?{...v,evidenceSha256:sha(raw)}:null;});
   }catch{return null;}
  },
  async readAuthenticatedControllerHost(){
   try{
    const files=['host.json','SUPERVISOR_STATUS.json','leases/supervisor/owner.json'].map(p=>path.join(control,p));
    const initial=fixed(files[0]),h=JSON.parse(initial),entries=Object.entries(h.controllerFiles??{});
    if(!/^[a-f0-9]{40}$/.test(h.controllerSourceSha??'')||entries.length<5||entries.length>100||entries.some(([p,v])=>!/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)||!/^[a-f0-9]{64}$/.test(v)))return null;
    const paths=[...files,...entries.map(([p])=>path.join(control,p))];
    return await guard(paths,async()=>{
     const raw=files.map(fixed),status=JSON.parse(raw[1]),owner=JSON.parse(raw[2]);
     if(!raw[0].equals(initial)||!owner.nonce||owner.pid!==status.pid||alive(owner.pid)!==true||status.sourceSha!==h.controllerSourceSha||status.mode!=='LISTENING'||status.children?.length!==6||new Set(status.children.map(c=>c.pid)).size!==6||!Array.from({length:6},(_,i)=>i+1).every(seat=>status.children.filter(c=>c.seat===seat&&c.alive===true&&alive(c.pid)===true).length===1))return null;
     if(!entries.every(([p,v])=>sha(fixed(path.join(control,p)))===v)||await verifyApprovedControllerSource(h.controllerSourceSha,Object.fromEntries(entries))!==true)return null;
     const age=Date.now()-Date.parse(status.at);if(!Number.isFinite(age)||age<0||age>=45000||!files.every((p,i)=>fixed(p).equals(raw[i]))||!entries.every(([p,v])=>sha(fixed(path.join(control,p)))===v))return null;
     return {repository:repo,actualControllerSha:h.controllerSourceSha,supervisorIdentityVerified:true,supervisorFresh:true,supervisorChildrenVerified:true,controllerFilesVerified:true,observedAt:new Date().toISOString(),evidenceSha256:sha(Buffer.concat(raw))};
    });
   }catch{return null;}
  }
 });
}
// Owner-local entry; no polling or publication is enabled by this factory.
export async function createProtectedWatchdogInstallationCollector(options={}){
 const auth=await loadProtectedSharedOpsAuth();
 if(!auth)throw Error('PROTECTED_SHARED_AUTH_UNVERIFIED');
 const {token,repositories,fetchImpl,authorities={},ledgerAuthority,publicRepositories,now,maxAgeMs,writerExecutionLocators={}}=options;
 if(writerExecutionLocators===null||typeof writerExecutionLocators!=='object'||Array.isArray(writerExecutionLocators)||Object.entries(writerExecutionLocators).some(([c,f])=>!['WriterA','WriterB'].includes(c)||typeof f!=='function'))throw Error('PROTECTED_WRITER_LOCATOR_POLICY');
 if(ledgerAuthority)for(const key of ['readLedger','authenticateLedger','verifyCurrentInstallation'])if(typeof ledgerAuthority[key]!=='function')throw Error('OPERATING_LEDGER_AUTHORITY_REQUIRED');
 const receipts=createProtectedWriterBundleReceiptAuthority(),current=createProtectedCurrentWriterBundleAuthority();
 // A missing external authority never becomes an authenticated projection.
 const writerCandidate=async()=>{
  const installed=read(path.join(home,'INSTALL.json'));
  if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return null;
  const q=auth.readWriterBundleLedgerCandidate({installed});
  if(!q)return null;
  const proof=await receipts.readAuthenticatedWriterBundleReceipt({issueNumber:q.issueNumber,requestId:q.requestId,expectedReceiptSha256:q.receiptSha256,expectedRequestBodySha256:q.requestBodySha256});
  return proof?.status==='EXISTING'&&proof.receiptSha256===q.receiptSha256?q:null;
 };
 const readWriterLedger=async()=>{
  const q=await writerCandidate();if(!q)return null;
  return {component:'WriterA',complete:true,observedAt:new Date().toISOString(),evidenceSha256:sha(Buffer.from(JSON.stringify(q))),entries:[{current:true,scope:'WATCHDOG_CAS_BUNDLE',recordSha256:q.receiptSha256,request:q}]};
 };
 const authenticateWriterLedger=async raw=>{
  if(!raw||raw.component!=='WriterA'||raw.entries?.length!==1)return null;
  const q=await writerCandidate();
  if(!q||JSON.stringify(q)!==JSON.stringify(raw.entries[0].request)||raw.evidenceSha256!==sha(Buffer.from(JSON.stringify(q))))return null;
  return {component:'WriterA',complete:true,observedAt:new Date().toISOString(),evidenceSha256:raw.evidenceSha256,entries:[{current:true,scope:'WATCHDOG_CAS_BUNDLE',recordSha256:q.receiptSha256,request:q}]};
 };
 const guard=async fn=>{if(await loadProtectedSharedOpsAuth()!==auth)throw Error('SHARED_AUTH_GENERATION_DRIFT');const result=await fn();if(await loadProtectedSharedOpsAuth()!==auth)throw Error('SHARED_AUTH_GENERATION_DRIFT');return result;};
 // Optional owner-supplied original receipt locators. No default or discovery
 // fallback: absent authority keeps Writer A/B UNKNOWN.
 const writerExecutionProviders={};
 if(typeof auth.createOfficialWriterExecutionLocator==='function'||Object.keys(writerExecutionLocators).length){
  if(typeof auth.createRepositoryReader!=='function'||typeof auth.createOfficialWriterExecutionReader!=='function')throw Error('PROTECTED_WRITER_READER_UNAVAILABLE');
  const allowed=(repositories??[]).filter(p=>p.private===false&&p.id===REPO_ID&&publicRepositories?.includes(p.name));
  if(!allowed.some(p=>p.name===repo))throw Error('PROTECTED_WRITER_REPOSITORY_POLICY');
  const writerReader=auth.createRepositoryReader({token,repositories:allowed,fetchImpl});
  for(const component of ['WriterA','WriterB']){
   const locate=writerExecutionLocators[component]??(typeof auth.createOfficialWriterExecutionLocator==='function'?auth.createOfficialWriterExecutionLocator({reader:writerReader,component}):null);
   if(typeof locate!=='function')continue;
   const original=auth.createOfficialWriterExecutionReader({reader:writerReader,component,locate:input=>guard(()=>locate(input))});
   writerExecutionProviders[component]=input=>guard(()=>original(input));
  }
 }

 const controllerReadback=createControllerProtectedReadback({verifyProtectedPaths:paths=>auth.readGenerationAcl(paths),verifyApprovedControllerSource:verifyControllerGitHubSource});
 const policy=auth.createInstallationPublicationPolicy({publicRepositories:publicRepositories?.filter(name=>repositories?.some(p=>p.name===name&&p.private===false&&p.id===REPO_ID))});
 const authorizePublication=e=>guard(async()=>policy(e));
 const controllerVerifier=auth.createControllerInstallationVerifier({...controllerReadback,authorizePublication});
 const delivery=auth.createMaintenanceDeliveryReader({readProtectedGeneration:q=>guard(()=>controllerReadback.readProtectedGeneration(q)),loadVerifiedNormalizer:auth.loadVerifiedControllerNormalizer});
 const origin=auth.createMaintenanceOriginReader({token,repositories,fetchImpl,readAuthenticatedDelivery:delivery});
 const verifyControllerMaintenanceOrigin=async binding=>{
  const candidate=await controllerReadback.selectControllerRequestCandidate();
  if(!candidate||candidate.issueNumber!==binding.issueNumber||candidate.requestId!==binding.requestId)return false;
  const receipt=await controllerReadback.readControllerReceipt(candidate);
  if(!receipt||receipt.receiptSha256!==binding.receiptSha256)return false;
  const result=await origin.read(candidate);
  return !!result&&result.repository===binding.repository&&result.revision===binding.revision&&result.resultSha256===binding.resultSha256&&result.continuation===binding.continuation&&result.ledgerSha256===candidate.requestLedgerSha256&&JSON.stringify(await controllerReadback.selectControllerRequestCandidate())===JSON.stringify(candidate);
 };
 const controllerLedger=async()=>{
  const candidate=await controllerReadback.selectControllerRequestCandidate();
  if(!candidate)return null;
  const receipt=await controllerReadback.readControllerReceipt(candidate);
  if(!receipt)return null;
  const result=await origin.read(candidate);
  if(!result||result.ledgerSha256!==candidate.requestLedgerSha256)return null;
  const again=await controllerReadback.selectControllerRequestCandidate();
  const receiptAgain=await controllerReadback.readControllerReceipt(candidate);
  if(JSON.stringify(again)!==JSON.stringify(candidate)||receiptAgain?.receiptSha256!==receipt.receiptSha256)return null;
  const request={route:'INDEPENDENT_B',issueNumber:candidate.issueNumber,receiptSha256:receipt.receiptSha256,revision:result.revision,resultSha256:result.resultSha256,continuation:result.continuation};
  const evidenceSha256=sha(Buffer.from(JSON.stringify({candidate,request})));
  return {component:'Controller',complete:true,observedAt:new Date().toISOString(),evidenceSha256,entries:[{current:true,scope:'CONTROLLER_INSTALLATION',recordSha256:candidate.requestLedgerSha256,request}]};
 };
 const authenticateControllerLedger=async raw=>{
  const current=await controllerLedger();
  if(!current||!raw||raw.component!=='Controller'||raw.complete!==true||raw.evidenceSha256!==current.evidenceSha256||JSON.stringify(raw.entries)!==JSON.stringify(current.entries))return null;
  return current;
 };
 const controllerReceipt=async binding=>{
  const candidate=await controllerReadback.selectControllerRequestCandidate();
  if(!candidate||binding.repository!==repo||binding.issueNumber!==candidate.issueNumber)return null;
  const receipt=await controllerReadback.readControllerReceipt(candidate);
  if(!receipt||JSON.stringify(await controllerReadback.selectControllerRequestCandidate())!==JSON.stringify(candidate))return null;
  return {candidate,receipt};
 };
 const controllerEvidence=async binding=>{
  if(!await verifyControllerMaintenanceOrigin(binding))return null;
  const candidate=await controllerReadback.selectControllerRequestCandidate();
  if(!candidate||candidate.requestId!==binding.requestId||candidate.issueNumber!==binding.issueNumber)return null;
  const ledger=await controllerReadback.readAuthenticatedMaintenanceLedger(candidate.requestId);
  if(ledger?.schema!=='ZGMINI_PC_UPDATE_RESULT_V1'||ledger.evidenceSha256!==candidate.installationLedgerSha256||ledger.status!=='PASS'||ledger.phase!=='PASS'||ledger.code!=='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'||ledger.targetSha!==candidate.installedSha||ledger.actualInstalledSha!==candidate.installedSha||ledger.postcheck?.status!=='PASS'||ledger.postcheck.actualExecutionSha!==candidate.installedSha)return null;
  const host=await controllerReadback.readAuthenticatedControllerHost();
  if(host?.actualControllerSha!==candidate.installedSha||host.supervisorIdentityVerified!==true||host.supervisorFresh!==true||host.supervisorChildrenVerified!==true||host.controllerFilesVerified!==true)return null;
  if(!await verifyControllerMaintenanceOrigin(binding)||JSON.stringify(await controllerReadback.selectControllerRequestCandidate())!==JSON.stringify(candidate))return null;
  const last=await controllerReadback.readAuthenticatedMaintenanceLedger(candidate.requestId);
  if(JSON.stringify(last)!==JSON.stringify(ledger))return null;
  return {authenticated:true,requestId:candidate.requestId,resultSha256:binding.resultSha256,evidenceSha256:ledger.evidenceSha256};
 };
 const denyOrigin=async()=>false;
 const missingReceipt=async()=>null;
 const legacyAuthorities={verifyRetainedOrigin:denyOrigin,verifyEvidenceOrigin:denyOrigin,readProtectedReceipt:missingReceipt,verifyReceiptOrigin:denyOrigin,verifyMaintenanceOrigin:denyOrigin,verifyMaintenanceEvidenceCompleteness:missingReceipt,readPostcheck:missingReceipt,...authorities};
 const controllerOfficialReader=auth.createOfficialResultReader({token,repositories,fetchImpl,authorities:{...legacyAuthorities,
  readProtectedReceipt:binding=>guard(async()=>{const x=await controllerReceipt(binding);return x&&binding.filename==='independent-job-'+binding.issueNumber+'.json'?x.receipt.bytes:null;}),
  verifyReceiptOrigin:binding=>guard(async()=>{const x=await controllerReceipt(binding);return !!x&&binding.grade==='B'&&binding.bodyDigest===x.candidate.bodyDigest&&binding.expectedSha256===x.receipt.receiptSha256;}),
  verifyMaintenanceOrigin:binding=>guard(()=>verifyControllerMaintenanceOrigin(binding)),
  verifyMaintenanceEvidenceCompleteness:(binding,result)=>guard(async()=>{const x=await controllerEvidence(binding);return x&&result?.requestId===x.requestId&&result.status==='SUCCEEDED'?{...x,status:'COMPLETE'}:null;}),
  readPostcheck:binding=>guard(async()=>{const x=await controllerEvidence(binding);return x?{...x,status:'PASS'}:null;}),
  readAuthenticatedWriterBundleReceipt:q=>guard(()=>receipts.readAuthenticatedWriterBundleReceipt(q))}});
 const officialReader=auth.createOfficialResultReader({token,repositories,fetchImpl,authorities:{...legacyAuthorities,readAuthenticatedWriterBundleReceipt:q=>guard(()=>receipts.readAuthenticatedWriterBundleReceipt(q))}});
 return auth.createLedgerBackedInstallationCollector({officialReader,controllerOfficialReader,ledgerAuthority:{readLedger:c=>guard(()=>c==='WriterA'?readWriterLedger():c==='Controller'?controllerLedger():ledgerAuthority?.readLedger(c)??null),authenticateLedger:(c,raw)=>guard(()=>c==='WriterA'?authenticateWriterLedger(raw):c==='Controller'?authenticateControllerLedger(raw):ledgerAuthority?.authenticateLedger(c,raw)??null),verifyCurrentInstallation:(c,raw)=>guard(()=>c==='Controller'?(controllerVerifier?controllerVerifier(raw):null):ledgerAuthority?.verifyCurrentInstallation(c,raw)??null),readAuthenticatedCurrentBundle:raw=>guard(()=>current.readAuthenticatedCurrentBundle(raw))},publicRepositories,now,maxAgeMs,authorizePublication,writerExecutionProviders});
}
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
// Current installation bytes are not proof of a live process or an approved
// Git source. The protected owner must supply independent provenance.
export function createProtectedCurrentWriterBundleAuthority(){
 const receipts=createProtectedWriterBundleReceiptAuthority();
 return Object.freeze({async readAuthenticatedCurrentBundle(raw){
  try{
   const q=raw?.request;
   if(q?.route!=='INDEPENDENT_CAS_WRITER_A'||q.operation!=='writer-bundle-refresh-preimage-readonly')return null;
   const receiptInput={issueNumber:q.issueNumber,requestId:q.requestId,expectedReceiptSha256:q.receiptSha256,expectedRequestBodySha256:q.requestBodySha256};
   const first=await receipts.readAuthenticatedWriterBundleReceipt(receiptInput);
   if(first?.status!=='EXISTING'||first.receiptSha256!==q.receiptSha256)return null;
   const authModule=await loadProtectedSharedOpsAuth();
   if(!authModule)return null;
   const installed=read(path.join(home,'INSTALL.json'));
   if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy)||!verifySharedOpsAuthBeforeImport(installed))return null;
   const runtime=await import(pathToFileURL(path.join(control,'tools/independent-cas-watchdog-runtime.mjs')).href);
   const writer=await import(pathToFileURL(path.join(control,'tools/independent-cas-writer-observation.mjs')).href);
   const policy=installed.independentCasPolicy;
   const observe=()=>writer.observeIndependentWriterBundleRefresh({policy,readAcl:()=>{runtime.trustedReceiptDirectory(policy);return runtime.readTrustedReceiptAclDigest();}});
   const a=observe();
   if(a.status!=='PASS'||!writer.validWriterBundleRefreshObservation(a.observation)||JSON.stringify(a.observation)!==JSON.stringify(first.receipt.observation))return null;
   const binding=Object.freeze({repository:repo,sourceSha:a.observation.approvedTargetSourceSha,installManifestSha256:a.observation.installManifestSha256,bundleManifestSha256:a.observation.bundleManifestSha256,watchdogSourceSha256:a.observation.watchdogSourceSha256});
   const approvalModule=authModule;
   if(await loadProtectedSharedOpsAuth()!==authModule)return null;
   const {validateInstallApproval}=approvalModule.createInstallApprovalContract({need:(ok,code)=>{if(!ok)throw Error(code);},independentControllerEnabled:runtime.independentControllerEnabled,independentCasFiles:independentCasBundleFiles,validIndependentRuntimeManifestPins:runtime.validIndependentRuntimeManifestPins});
   const {verifyApprovedSource,verifyCurrentHost}=authModule.createProtectedApprovedSourceVerifier({validateInstallApproval,independentCasFiles:independentCasBundleFiles,readProtectedAcl:()=>authModule.readGenerationAcl([])});
   if(await verifyApprovedSource(binding)!==true||await verifyCurrentHost(binding)!==true)return null;
   if(await loadProtectedSharedOpsAuth()!==authModule)return null;
   const last=await receipts.readAuthenticatedWriterBundleReceipt(receiptInput),z=observe();
   if(last?.status!=='EXISTING'||last.receiptSha256!==first.receiptSha256||z.status!=='PASS'||JSON.stringify(z.observation)!==JSON.stringify(a.observation))return null;
   const evidence={repository:repo,issueNumber:q.issueNumber,requestId:q.requestId,requestBodySha256:q.requestBodySha256,receiptSha256:q.receiptSha256,observation:z.observation,observedAt:new Date().toISOString(),sourceBindingVerified:true,currentHostVerified:true,protectedOriginVerified:true,operationalWrites:0};
   return {...evidence,evidenceSha256:sha(Buffer.from(JSON.stringify(evidence)))};
  }catch{return null;}
 }});
}

// Owner-local receipt authority. No polling, claim, publication or install.
// Only the installed Watchdog module may construct this production port.
export function createProtectedWriterBundleReceiptAuthority(){
 const denied=()=>({status:'BLOCKED',code:'WRITER_RECEIPT_RUNTIME_UNVERIFIED',executionAuthorized:false});
 const stable=(file,max)=>{
  if(!directWindowsDirectoryChain(home,fs))throw Error('WATCHDOG_PATH_UNVERIFIED');
  const a=fs.lstatSync(file);
  if(!a.isFile()||a.isSymbolicLink()||a.nlink!==1||a.size<1||a.size>max)throw Error('WATCHDOG_FILE_UNVERIFIED');
  const bytes=fs.readFileSync(file),z=fs.lstatSync(file);
  if(!directWindowsDirectoryChain(home,fs)||!z.isFile()||z.isSymbolicLink()||z.nlink!==1||bytes.length!==a.size||['size','mtimeMs','ctimeMs','ino','dev'].some(k=>a[k]!==z[k]))throw Error('WATCHDOG_FILE_CHANGED');
  return bytes;
 };
 return Object.freeze({async readAuthenticatedWriterBundleReceipt(q){
  try{
   if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)return denied();
   const entry=path.join(home,'runner-watchdog.mjs');
   if(import.meta.url!==pathToFileURL(entry).href)return denied();
   const manifest=path.join(home,'INSTALL.json'),bytes=stable(manifest,131072),installed=JSON.parse(bytes.toString('utf8'));
   if(sha(stable(entry,4194304))!==installed.sha256||!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return denied();
   const runtime=await loadProtectedSharedOpsAuth();
   if(typeof runtime?.readAuthenticatedWriterBundleReceiptReadonly!=='function')return denied();
   const result=runtime.readAuthenticatedWriterBundleReceiptReadonly({installed,issueNumber:q?.issueNumber,requestId:q?.requestId,expectedReceiptSha256:q?.expectedReceiptSha256,expectedRequestBodySha256:q?.expectedRequestBodySha256});
   if(!stable(manifest,131072).equals(bytes)||sha(stable(entry,4194304))!==installed.sha256||!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return denied();
   return result;
  }catch{return denied();}
 }});
}

const write=(p,x)=>{const tmp=p+'.'+randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(x,null,2)+'\n',{flag:'wx'});fs.renameSync(tmp,p);};
// Deterministic single choice: an unresolved promotion blocks BOTH candidates.
// The second candidate is a passive fallback, never an additional elector.
// A promotion attempt is not a completed switchover. If its exact IPC
// child has exited, a new candidate may be considered only after proving
// there is no live Supervisor owner or old six-seat Runner process.
export function canReconcileExitedPendingPromotion({
 pending,owner,heartbeat,runnerExecutableProof,pidAlive=alive
}={}){
 return pending?.promoting===true&&
  Number.isSafeInteger(pending?.child?.pid)&&pending.child.pid>0&&
  pidAlive(pending.child.pid)===false&&owner===null&&
  provenOldRunnerExit({owner,heartbeat,pidAlive})===true&&
  runnerExecutableProof==='NO_CONTROLLER_RUNNER_PROCESS';
}

export function selectStandbyCandidate(primary,secondary,{
 dual=false,promotionPending=null
}={}){
 if(promotionPending)return null;
 for(const candidate of dual?[primary,secondary]:[primary]){
  if(candidate?.ready===true&&candidate.promoting===false&&
    Number.isSafeInteger(candidate.child?.pid)&&candidate.child.pid>0)
   return candidate;
 }
 return null;
}
export function alive(pid){if(!Number.isSafeInteger(pid)||pid<=0)return null;try{process.kill(pid,0);return true;}catch(e){return e.code==='ESRCH'?false:null;}}
export function decide({paused,owner,live,heartbeat,now=Date.now()}){
 if(paused)return 'PAUSED';
 if(owner&&live!==false){
  // Reject future, malformed, and stale heartbeat timestamps. An unknown
  // live Supervisor is never terminated or force-recovered by this decision.
  const age=typeof heartbeat==='string'&&Number.isFinite(now)?now-Date.parse(heartbeat):NaN;
  return live===true&&Number.isFinite(age)&&age>=0&&age<45000?
   'HEALTHY':'BLOCKED_LIVE_OR_UNKNOWN';
 }
 return 'RECOVER';
}
// A stale or partial heartbeat is not a complete inventory of children.
// A crashed Supervisor can leave Runner.Listeners alive after its own PID dies.
// Standby promotion is allowed only if the last exact six-seat inventory is
// present, tied to the old owner, and every recorded child is proven exited.
// Other active Workers remain protected by their existing request/seat leases.
export function provenOldRunnerExit({owner,heartbeat,pidAlive=alive}={}){
 // A lease may be absent after a clean Supervisor exit. In that case the
 // previous heartbeat PID itself must be proven dead; a missing heartbeat
 // or a recycled/live PID is never a clean-start witness.
 const oldPid=owner?.pid??heartbeat?.pid;
 if(!Number.isSafeInteger(oldPid)||oldPid<=0||
   heartbeat?.pid!==oldPid||!Array.isArray(heartbeat.children)||
   heartbeat.children.length!==6||
   (owner==null&&pidAlive(oldPid)!==false))return false;
 const seen=new Set(),pids=new Set();
 for(const child of heartbeat.children){
  if(!Number.isSafeInteger(child?.seat)||child.seat<1||child.seat>6||
    seen.has(child.seat)||!Number.isSafeInteger(child.pid)||child.pid<=0||
    pids.has(child.pid)||pidAlive(child.pid)!==false)return false;
  seen.add(child.seat);pids.add(child.pid);
 }
 return seen.size===6;
}
// A prior boot cannot retain its process tree. Still require a dead recorded
// owner/children AND the separate complete WMI executable proof at admission.
// Missing/partial same-boot records and recycled live PIDs do not qualify.
export function provenPriorBootRunnerExit({owner,heartbeat,bootStartedAt,now=Date.now(),pidAlive=alive}={}){
 const at=Date.parse(owner?.at),beat=Date.parse(heartbeat?.at);
 if(!owner||!Number.isSafeInteger(owner.pid)||owner.pid<=0||
   !/^[a-f0-9-]{36}$/i.test(owner.nonce??'')||heartbeat?.pid!==owner.pid||
   !Number.isFinite(bootStartedAt)||bootStartedAt<=0||bootStartedAt>now||
   !Number.isFinite(at)||!Number.isFinite(beat)||at>beat||
   beat>=bootStartedAt-1000||!Number.isFinite(owner.bootAt)||
   owner.bootAt>at||owner.bootAt>=bootStartedAt-1000||
   pidAlive(owner.pid)!==false||!Array.isArray(heartbeat.children)||
   heartbeat.children.length>6)return false;
 const seats=new Set(),pids=new Set([owner.pid]);
 for(const child of heartbeat.children){
  if(!Number.isInteger(child?.seat)||child.seat<1||child.seat>6||
    seats.has(child.seat)||!Number.isSafeInteger(child.pid)||child.pid<=0||
    pids.has(child.pid)||pidAlive(child.pid)!==false)return false;
  seats.add(child.seat);pids.add(child.pid);
 }
 return true;
}
export function readWindowsBootStartedAt({run=execFileSync,platform=process.platform}={}){
 if(platform!=='win32')return null;
 try{
  const text=run('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',
   ['-NoLogo','-NoProfile','-NonInteractive','-Command',
    "$ErrorActionPreference='Stop';(Get-CimInstance Win32_OperatingSystem -ErrorAction Stop).LastBootUpTime.ToUniversalTime().ToString('o')"],
   {windowsHide:true,timeout:15000,maxBuffer:1024,encoding:'utf8'});
  const n=Date.parse(text.trim());return Number.isFinite(n)?n:null;
 }catch{return null;}
}

// Same registered-tree verifier as the independent recovery lane. A historical
// peer manifest pin must not permanently reject an approved Controller update.
export async function verifyRunnerStartController({installed,root=control,io=fs,
 helper=path.join(home,'public-controller-tree-readonly.mjs'),
 loadHelper=p=>import(pathToFileURL(p).href),
 readJson=route=>JSON.parse(execFileSync(gh,['api','repos/'+repo+'/'+route],
  {windowsHide:true,timeout:20000,maxBuffer:2*1024*1024,encoding:'utf8'}))}={}){
 const stop=code=>{throw Object.assign(Error(code),{code});};
 const direct=file=>{
  for(let dir=path.dirname(file);;dir=path.dirname(dir)){
   const st=io.lstatSync(dir);if(!st.isDirectory()||st.isSymbolicLink())stop('RUNNER_START_PATH_ALIAS');
   if(path.dirname(dir)===dir)break;
  }
  const st=io.lstatSync(file);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)stop('RUNNER_START_PATH_ALIAS');
  return io.readFileSync(file);
 };
 const file=path.join(root,'host.json'),bytes=direct(file),host=JSON.parse(bytes);
 if(host.schema!=='ZGMINI_PC_HOST_V1'||!sha40.test(host.controllerSourceSha??'')||
   !host.controllerFiles||typeof host.controllerFiles!=='object'||Array.isArray(host.controllerFiles)||
   !Object.keys(host.controllerFiles).length)stop('RUNNER_START_HOST_INVALID');
 for(const [rel,digest]of Object.entries(host.controllerFiles)){
  if(!/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(rel)||
    !sha64.test(digest??'')||sha(direct(path.join(root,rel)))!==digest)stop('CONTROLLER_HASH_MISMATCH');
 }
 const pin=installed?.externalRuntimeManifestPins?.controller;
 let proof='EXISTING_PIN_VERIFIED';
 if(pin?.schema!==host.schema||pin.sourceSha!==host.controllerSourceSha||pin.sha256!==sha(bytes)){
  const digest=installed?.recoveryLane?.runtimeVerifierSha256;
  if(!sha64.test(digest??'')||sha(direct(helper))!==digest)stop('RUNNER_START_VERIFIER_DRIFT');
  const verifier=await loadHelper(helper);
  const result=await verifier.verifyRegisteredPublicAController({host,
   readLocal:rel=>direct(path.join(root,rel)),readJson});
  if(result?.status!=='PASS'||result.controllerSourceSha!==host.controllerSourceSha)
   stop('RUNNER_START_CONTROLLER_NOT_REGISTERED');
  proof='REGISTERED_SOURCE_VERIFIED';
 }
 if(!bytes.equals(direct(file)))stop('RUNNER_START_MANIFEST_CHANGED');
 return {status:'PASS',code:proof,controllerSourceSha:host.controllerSourceSha,
  manifestSha256:sha(bytes),operationalWrites:0};
}
export function acquireRunnerStartAdmission({root=home,pidAlive=alive}={}){
 const directory=path.join(root,'runner-start-admission');
 if(fs.existsSync(directory)){
  const st=fs.lstatSync(directory);
  if(!st.isDirectory()||st.isSymbolicLink())throw Error('RUNNER_START_ADMISSION_UNTRUSTED');
  const file=path.join(directory,'owner.json'),stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size>1024)
   throw Error('RUNNER_START_ADMISSION_UNTRUSTED');
  const owner=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!Number.isSafeInteger(owner?.pid)||owner.pid<=0||!/^[a-f0-9-]{36}$/i.test(owner.nonce??''))
   throw Error('RUNNER_START_ADMISSION_UNTRUSTED');
  if(pidAlive(owner.pid)!==false)throw Error('RUNNER_START_IN_PROGRESS');
  archiveDeadLease(directory,pidAlive);
 }
 try{fs.mkdirSync(directory);}catch(e){if(e.code==='EEXIST')throw Error('RUNNER_START_IN_PROGRESS');throw e;}
 const file=path.join(directory,'owner.json'),bytes=Buffer.from(JSON.stringify({pid:process.pid,nonce:randomUUID(),at:new Date().toISOString()}));
 fs.writeFileSync(file,bytes,{flag:'wx'});
 return ()=>{if(!fs.readFileSync(file).equals(bytes))throw Error('RUNNER_START_ADMISSION_CHANGED');fs.unlinkSync(file);fs.rmdirSync(directory);};
}
export async function prepareRunnerSupervisorStart({installed,root=control,watchdogRoot=home}={}){
 const proof=await verifyRunnerStartController({installed,root});
 for(const marker of [path.join(watchdogRoot,'PAUSE'),path.join(watchdogRoot,'GUARDIAN_STOP.txt'),
  path.join(root,'DRAIN'),path.join(maintenance,'leases/controller-install')])
  if(fs.existsSync(marker))throw Error('RUNNER_START_PAUSE_OR_RECOVERY_ACTIVE');
 if(fs.readdirSync(path.join(root,'leases')).some(name=>name!=='supervisor'&&!name.startsWith('supervisor.dead-')))
  throw Error('RUNNER_START_ACTIVE_JOB_LEASE');
 const ownerFile=path.join(root,'leases/supervisor/owner.json');
 const heartbeatFile=path.join(root,'SUPERVISOR_STATUS.json');
 const owner=fs.existsSync(ownerFile)?read(ownerFile):null;
 const heartbeat=fs.existsSync(heartbeatFile)?read(heartbeatFile):null;
 if(owner&&alive(owner.pid)!==false){
  if(alive(owner.pid)===true&&heartbeat?.pid===owner.pid&&
    heartbeat.sourceSha===proof.controllerSourceSha&&Date.now()-Date.parse(heartbeat.at)>=0&&
    Date.now()-Date.parse(heartbeat.at)<45000)return {...proof,code:'RUNNER_SUPERVISOR_ALREADY_RUNNING',startNeeded:false};
  throw Error('RUNNER_START_OWNER_LIVE_OR_UNKNOWN');
 }
 if(!verifiedColdStandbyStart({owner,heartbeat})&&!provenOldRunnerExit({owner,heartbeat})&&
   !provenPriorBootRunnerExit({owner,heartbeat,bootStartedAt:readWindowsBootStartedAt()}))
  throw Error('RUNNER_START_OLD_OWNER_EXIT_UNVERIFIED');
 const processProof=scanControllerRunnersReadOnly({controllerRoot:root});
 if(processProof!=='NO_CONTROLLER_RUNNER_PROCESS')throw Error(processProof==='ACTIVE_RUNNER_PROCESS'?
  'RUNNER_START_EXISTING_RUNNER_ACTIVE':'RUNNER_START_PROCESS_INVENTORY_UNVERIFIED');
 return {...proof,startNeeded:true,owner,heartbeat,processProof};
}
export async function startVerifiedRunnerSupervisor({installed,root=control,watchdogRoot=home}={}){
 const release=acquireRunnerStartAdmission({root:watchdogRoot});
 try{
  const proof=await prepareRunnerSupervisorStart({installed,root,watchdogRoot});
  if(!proof.startNeeded)return proof;
  const ownerFile=path.join(root,'leases/supervisor/owner.json');
  const current=fs.existsSync(ownerFile)?read(ownerFile):null;
  if(JSON.stringify(current)!==JSON.stringify(proof.owner)||
    sha(fs.readFileSync(path.join(root,'host.json')))!==proof.manifestSha256)
   throw Error('RUNNER_START_PREIMAGE_CHANGED');
  const archived=archiveDeadLease(path.join(root,'leases/supervisor'));
  const out=fs.openSync(path.join(watchdogRoot,'SUPERVISOR_OUTPUT.log'),'a');
  try{
   const child=spawn(node,[path.join(root,'controller/supervisor.mjs')],
    {cwd:root,windowsHide:true,detached:true,stdio:['ignore',out,out]});
   await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});child.unref();
   return {status:'STARTING',code:'VERIFIED_RUNNER_SUPERVISOR_START_REQUESTED',
    controllerSourceSha:proof.controllerSourceSha,supervisorPid:child.pid,archivedPriorLease:archived!==null};
  }finally{fs.closeSync(out);}
 }finally{release();}
}
// The Supervisor's six child PIDs can be cmd.exe wrappers, not the actual
// Runner.Listener/Worker executables. Dead wrappers alone do not prove the
// child process tree was stopped. This bounded, read-only WMI result is a
// SECOND required proof. Never publish raw executable paths or process ids.
export function classifyRunnerExecutableProof(rows,{controllerRoot=control,
 canonicalize=fs.realpathSync.native}={}){
 if(!Array.isArray(rows)||rows.length>256)return 'UNVERIFIED';
 let realRoot;
 try{realRoot=path.win32.normalize(canonicalize(controllerRoot)).toLowerCase();}
 catch{return 'UNVERIFIED';}
 if(!path.win32.isAbsolute(realRoot))return 'UNVERIFIED';
 const prefix=realRoot.replace(/[\\]+$/,'')+'\\runners\\';
 const seen=new Set();let serviceExceptions=0;
 for(const row of rows){
  if(!row||typeof row!=='object'||!Number.isSafeInteger(row.pid)||
    row.pid<=0||seen.has(row.pid)||!/^runner\.(listener|worker)\.exe$/i.test(row.name??''))
    return 'UNVERIFIED';
  seen.add(row.pid);
  // Only a registered running actions.runner service's own session-0 Listener
  // may lack ExecutablePath. An unbound/extra Listener always blocks promotion.
  if(row.executablePath===''&&/^runner\.listener\.exe$/i.test(row.name)&&
    row.sessionId===0&&row.serviceObservationAvailable===true&&
    row.serviceAncestor===true){
   if(++serviceExceptions>1)return 'UNVERIFIED';
   continue;
  }
  if(typeof row.executablePath!=='string'||!path.win32.isAbsolute(row.executablePath))
   return 'UNVERIFIED';
  let realFile;
  try{realFile=path.win32.normalize(canonicalize(row.executablePath)).toLowerCase();}
  catch{return 'UNVERIFIED';}
  if(!path.win32.isAbsolute(realFile))return 'UNVERIFIED';
  if(realFile.startsWith(prefix))return 'ACTIVE_RUNNER_PROCESS';
 }
 return 'NO_CONTROLLER_RUNNER_PROCESS';
}
// Fixed Windows-only observation. Uses the same WMI API as the existing
// process inventory. No command lines, environment variables, or identities
// leave this function. Query failures conservatively block only promotion.
export function scanControllerRunnersReadOnly({run=execFileSync,systemRoot=process.env.SystemRoot,
 controllerRoot=control,canonicalize=fs.realpathSync.native}={}){
 if(process.platform!=='win32'||typeof systemRoot!=='string'||
   !/^[a-z]:\\windows$/i.test(systemRoot))return 'UNVERIFIED';
 const ps=path.win32.join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const script=[
  "$ErrorActionPreference='Stop'",
  "$all=@(Get-CimInstance -ClassName Win32_Process -ErrorAction Stop)",
  "if($all.Count -gt 4096){throw 'PROCESS_SCOPE_EXCEEDED'}",
  "$byPid=@{};foreach($p in $all){$byPid[[int]$p.ProcessId]=$p}",
  "$svc=@();$serviceObservationAvailable=$false",
  "try{$svc=@(Get-CimInstance -ClassName Win32_Service -Filter \"Name LIKE 'actions.runner.%'\" -ErrorAction Stop | Where-Object {$_.State -eq 'Running' -and [int]$_.ProcessId -gt 0});$serviceObservationAvailable=$true}catch{}",
  "$svcByPid=@{};foreach($sv in $svc){if([string]$sv.Name -match '(?i)^actions\\.runner\\.'){$svcByPid[[int]$sv.ProcessId]=$true}}",
  "$items=@(foreach($p in @($all | Where-Object {$_.Name -in @('Runner.Listener.exe','Runner.Worker.exe')})){$seen=@{};$parent=[int]$p.ParentProcessId;$serviceAncestor=$svcByPid.ContainsKey([int]$p.ProcessId);for($depth=0;$depth -lt 8 -and !$serviceAncestor;$depth++){if($parent -le 0 -or $seen.ContainsKey($parent)){break};$seen[$parent]=$true;if($svcByPid.ContainsKey($parent)){$serviceAncestor=$true;break};if(!$byPid.ContainsKey($parent)){break};$next=[int]$byPid[$parent].ParentProcessId;if($next -eq $parent){break};$parent=$next};$session=if($null -eq $p.SessionId){-1}else{[int]$p.SessionId};[pscustomobject]@{pid=[int]$p.ProcessId;name=[string]$p.Name;executablePath=[string]$p.ExecutablePath;sessionId=$session;serviceAncestor=$serviceAncestor;serviceObservationAvailable=$serviceObservationAvailable}})",
  "[pscustomobject]@{rows=$items} | ConvertTo-Json -Depth 4 -Compress"
 ].join(';');
 try{
  const out=run(ps,['-NoLogo','-NoProfile','-NonInteractive','-Command',script],
   {windowsHide:true,timeout:15000,maxBuffer:65536,encoding:'utf8'});
  if(typeof out!=='string'||Buffer.byteLength(out)>65536)return 'UNVERIFIED';
  const parsed=JSON.parse(out);
  return classifyRunnerExecutableProof(parsed?.rows,{controllerRoot,canonicalize});
 }catch{return 'UNVERIFIED';}
}

// An initial installation has no previous Supervisor and no heartbeat.
// This is different from a malformed/missing owner *with a prior heartbeat*.
// WMI executable absence and the real atomic Supervisor lease are separate
// mandatory checks before any candidate may start new Runner listeners.
export function verifiedColdStandbyStart({owner,heartbeat}={}){
 return owner===null&&heartbeat===null;
}
export function archiveDeadLease(directory,isAlive=alive,destination=null){
 if(!fs.existsSync(directory))return null;
 const original=fs.readFileSync(path.join(directory,'owner.json'));
 const owner=JSON.parse(original);
 if(isAlive(owner.pid)!==false)throw Error('LEASE_OWNER_NOT_PROVEN_DEAD');
 if(!original.equals(fs.readFileSync(path.join(directory,'owner.json'))))throw Error('LEASE_OWNER_CHANGED');
 const archived=destination??directory+'.dead-'+Date.now()+'-'+randomUUID();
 fs.renameSync(directory,archived); // Preserve evidence; never delete a lock.
 return archived;
}

// Observer-only decision; no I/O, no shared runner state or execution authority.
// A delayed schedule and a missing schedule are not distinguishable immediately.
export function decideObserverRecovery({now,workflow,inventory,claim}={}){
 const unknown=reason=>({action:'NONE',reason});
 const period=900000,offset=540000,grace=1800000;
 if(!Number.isSafeInteger(now)||now<grace+period)return unknown('CLOCK_UNVERIFIED');
 if(workflow?.id!==420165650||workflow?.path!=='.github/workflows/agent-handoff-proactive-diagnostics.yml')
  return unknown('WORKFLOW_IDENTITY_UNVERIFIED');
 if(workflow.state!=='active')return unknown('WORKFLOW_INACTIVE');
 if(!inventory||inventory.complete!==true||!Array.isArray(inventory.runs)||
    !Number.isSafeInteger(inventory.observedAt)||inventory.observedAt>now||
    now-inventory.observedAt>60000)return unknown('INVENTORY_UNVERIFIED');
 const slot=Math.floor((now-grace-offset)/period)*period+offset;
 if(!Number.isSafeInteger(inventory.coveredSince)||inventory.coveredSince>slot)
  return unknown('INVENTORY_UNVERIFIED');
 const ids=new Set();
 let recent=false;
 for(const run of inventory.runs){
  const at=Date.parse(run?.created_at);
  if(!Number.isSafeInteger(run?.id)||run.id<1||ids.has(run.id)||
     run.workflow_id!==workflow.id||run.head_branch!=='main'||
     !Number.isFinite(at)||at>inventory.observedAt||
     typeof run.event!=='string'||typeof run.status!=='string')
   return unknown('INVENTORY_UNVERIFIED');
  ids.add(run.id);
  if(run.status!=='completed')return unknown('ACTIVE_OR_UNKNOWN_RUN');
  if(at>=slot&&(run.event==='schedule'||run.event==='workflow_dispatch')&&run.conclusion==='success')
   recent=true;
  // A new scheduled/dispatch run, even failed or skipped, is not a missing event.
  if(at>=slot&&(run.event==='schedule'||run.event==='workflow_dispatch'))
   recent=true;
 }
 if(recent)return unknown('RUN_ALREADY_OBSERVED');
 // Durable receipt ownership/reconciliation must be verified by an adapter.
 if(claim?.verified!==true||!['CLEAR','PENDING','UNKNOWN','COMPLETE'].includes(claim.state))
  return unknown('CLAIM_UNVERIFIED');
 if(claim.state!=='CLEAR')return unknown('RECOVERY_ALREADY_RECORDED');
 return {action:'CANDIDATE_ONLY',reason:'SCHEDULE_GAP',slot};
}


// Observer receipts are independent of PC job/maintenance claims. An ambiguous
// response retains the intent across slots and restarts; never replay a POST.
// The caller must supply a protected existing directory, a single watchdog
// owner and verified read/write capability. This adapter is not installed or
// wired to a timer by this source change.
class ObserverDispatchNotSent extends Error {
 constructor(){super('OBSERVER_PREFLIGHT_EXPIRED');}
}
export function createObserverRecoveryJournal(directory){
 const pending=path.join(directory,'observer-recovery-pending.json');
 function exclusive(file,value){
  const fd=fs.openSync(file,'wx',0o600);
  try{fs.writeFileSync(fd,JSON.stringify(value)+'\n');fs.fsyncSync(fd);}
  finally{fs.closeSync(fd);}
 }
 function readPending(){
  try{
   const st=fs.lstatSync(pending);
   if(!st.isFile()||st.isSymbolicLink())throw Error('OBSERVER_JOURNAL_INVALID');
   const v=JSON.parse(fs.readFileSync(pending,'utf8'));
   if(v.schema!=='ZGMINI_OBSERVER_RECOVERY_V1'||!Number.isSafeInteger(v.slot)||
      !Number.isSafeInteger(v.requestedAt)||typeof v.requestId!=='string')
    throw Error('OBSERVER_JOURNAL_INVALID');
   return v;
  }catch(e){if(e.code==='ENOENT')return null;throw e;}
 }
 const resultFile=v=>path.join(directory,'observer-recovery-'+v.slot+'.json');
 return {
  read:readPending,
  claim(slot,now){
   if(!Number.isSafeInteger(slot)||!Number.isSafeInteger(now)||slot>now)throw Error('OBSERVER_SLOT_INVALID');
   const v={schema:'ZGMINI_OBSERVER_RECOVERY_V1',slot,requestedAt:now,requestId:randomUUID()};
   if(fs.existsSync(resultFile(v)))return null;
   try{exclusive(pending,v);}catch(e){if(e.code==='EEXIST')return null;throw e;}
   return v;
  },
  retireNotSent(v){
   if(readPending()?.requestId!==v.requestId||this.accepted(v))throw Error('OBSERVER_CLAIM_CHANGED');
   const file=path.join(directory,'observer-recovery-not-sent-'+v.requestId+'.json');
   exclusive(file,{...v,code:'OBSERVER_PREFLIGHT_EXPIRED'});
   fs.unlinkSync(pending);
  },
  recordAccepted(v,runId){
   if(!Number.isSafeInteger(runId)||runId<1)throw Error('OBSERVER_RUN_ID_INVALID');
   if(readPending()?.requestId!==v.requestId)throw Error('OBSERVER_CLAIM_CHANGED');
   exclusive(resultFile(v),{...v,runId});
  },
  accepted(v){
   try{
    const file=resultFile(v),st=fs.lstatSync(file);
    if(!st.isFile()||st.isSymbolicLink())throw Error('OBSERVER_RECEIPT_INVALID');
    const r=JSON.parse(fs.readFileSync(file,'utf8'));
    if(r.requestId!==v.requestId||r.slot!==v.slot||!Number.isSafeInteger(r.runId)||r.runId<1)
     throw Error('OBSERVER_RECEIPT_INVALID');
    return r;
   }catch(e){if(e.code==='ENOENT')return null;throw e;}
  },
  finish(v,run){
   const r=this.accepted(v);
   if(!r||readPending()?.requestId!==v.requestId||run?.id!==r.runId||
      run.workflow_id!==420165650||run.head_branch!=='main'||run.event!=='workflow_dispatch'||
      run.actor?.id!==OWNER_ID||run.actor?.login!==OWNER||run.status!=='completed'||
      !Number.isFinite(Date.parse(run.created_at))||Date.parse(run.created_at)<v.requestedAt-60000)
    return false;
   // A separate immutable receipt preserves the actual conclusion, even failure.
   const done=path.join(directory,'observer-recovery-terminal-'+v.slot+'.json');
   try{exclusive(done,{...r,conclusion:run.conclusion??null});}
   catch(e){if(e.code!=='EEXIST')throw e;
    const old=JSON.parse(fs.readFileSync(done,'utf8'));
    if(old.requestId!==r.requestId||old.runId!==r.runId||old.conclusion!==(run.conclusion??null))throw e;
   }
   // Only the verified single Watchdog owner may retire its matching intent.
   if(readPending()?.requestId!==v.requestId)throw Error('OBSERVER_CLAIM_CHANGED');
   fs.unlinkSync(pending);return true;
  }
 };
}

// Correlation is a dedicated dispatch input rendered by the fixed workflow
// as its run title. Time, actor or a single nearby run alone is not evidence.
export function matchObserverRecoveryRun(intent,inventory){
 if(inventory?.complete!==true||!Array.isArray(inventory.runs)||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(intent?.requestId??'')||
    !Number.isSafeInteger(intent.requestedAt))return null;
 const title='ZGMINI Observer recovery '+intent.requestId;
 const candidates=inventory.runs.filter(r=>r?.display_title===title);
 if(candidates.length!==1)return null;
 const r=candidates[0];
 if(!Number.isSafeInteger(r.id)||r.id<1||r.workflow_id!==420165650||
    r.head_branch!=='main'||r.event!=='workflow_dispatch'||
    r.actor?.id!==OWNER_ID||r.actor?.login!==OWNER||
    !Number.isFinite(Date.parse(r.created_at))||Date.parse(r.created_at)<intent.requestedAt-60000)
  return null;
 return r;
}

export async function recoverObserverOnce({snapshot,journal,io}){
 try{
  const pending=journal.read();
  if(pending){
   let receipt=journal.accepted(pending);
   if(!receipt){
    if(typeof io.readRecoveryRuns!=='function')return {status:'OUTCOME_UNKNOWN',code:'OBSERVER_NO_REPLAY'};
    const matched=matchObserverRecoveryRun(pending,await io.readRecoveryRuns(pending));
    if(!matched)return {status:'OUTCOME_UNKNOWN',code:'OBSERVER_NO_REPLAY'};
    journal.recordAccepted(pending,matched.id);
    receipt=journal.accepted(pending);
   }
   const run=await io.readRun(receipt.runId);
   return journal.finish(pending,run)?
    {status:'TERMINAL',runId:receipt.runId,conclusion:run.conclusion??null}:
    {status:'PENDING',runId:receipt.runId};
  }
  const decision=decideObserverRecovery(snapshot);
  if(decision.action!=='CANDIDATE_ONLY')return {status:'NO_ACTION',code:decision.reason};
  // This is an explicit adapter contract, not permission inferred from a GET.
  const auth=await io.authorization();
  if(auth?.verified!==true||auth.actionsWrite!==true||auth.ownerId!==OWNER_ID||
     auth.ownerLogin!==OWNER||auth.repositoryId!==REPO_ID)
   return {status:'NO_ACTION',code:'OBSERVER_AUTH_UNVERIFIED'};
  const fresh=await io.readSnapshot();
  const next=decideObserverRecovery(fresh);
  if(next.action!=='CANDIDATE_ONLY'||next.slot!==decision.slot)
   return {status:'NO_ACTION',code:'OBSERVER_SNAPSHOT_CHANGED'};
  // All remote preflight checks finish BEFORE the durable effect intent.
  // A preflight failure is not an ambiguous POST and must not poison the journal.
  if(typeof io.prepareDispatch==='function'){
   const prepared=await io.prepareDispatch();
   if(prepared?.ready!==true)return {status:'NO_ACTION',code:prepared?.code==='OBSERVER_ACTIVE_OR_UNKNOWN'?'OBSERVER_ACTIVE_OR_UNKNOWN':'OBSERVER_PREFLIGHT_UNVERIFIED'};
  }
  const last=typeof io.prepareDispatch==='function'?await io.readSnapshot():fresh;
  const finalDecision=decideObserverRecovery(last);
  if(finalDecision.action!=='CANDIDATE_ONLY'||finalDecision.slot!==next.slot)
   return {status:'NO_ACTION',code:'OBSERVER_SNAPSHOT_CHANGED'};
  const intent=journal.claim(next.slot,last.now);
  if(!intent)return {status:'NO_ACTION',code:'OBSERVER_ALREADY_CLAIMED'};
  try{
   const response=await io.dispatch({workflowId:420165650,ref:'main',requestId:intent.requestId});
   journal.recordAccepted(intent,response?.workflow_run_id);
   return {status:'ACCEPTED',runId:response.workflow_run_id};
  }catch(e){
   if(e instanceof ObserverDispatchNotSent){
    journal.retireNotSent(intent);
    return {status:'NO_ACTION',code:'OBSERVER_PREFLIGHT_EXPIRED'};
   }
   return {status:'OUTCOME_UNKNOWN',code:'OBSERVER_NO_REPLAY'};
  }
 }catch{
  return {status:'NO_ACTION',code:'OBSERVER_ADAPTER_UNVERIFIED'};
 }
}


// Fixed GitHub CLI adapter: never accepts a caller-supplied endpoint or token.
// OAuth/classic scope evidence is read from headers in memory, never logged.
// Other token types remain unsupported until their existing Actions grant can
// be verified without changing authentication. No calls are made on import.
export function createObserverGithubIo({run=handoffGhRead,clock=Date.now,journal}={}){
 const base='repos/'+repo,flow=base+'/actions/workflows/420165650';
 const args=['api','--hostname','github.com','-H','Accept: application/vnd.github+json','-H','X-GitHub-Api-Version: 2026-03-10'];
 const get=async endpoint=>JSON.parse(await run([...args,'--method','GET',endpoint]));
 let preparedUntil=0;
 const invalid=()=>({verified:false,actionsWrite:false});
 async function authorization(){
  try{
   const raw=await run([...args,'--method','GET','--include','user']);
   const split=/\r?\n\r?\n/.exec(raw);
   if(!split)return invalid();
   const head=raw.slice(0,split.index),body=JSON.parse(raw.slice(split.index+split[0].length));
   if(!/^HTTP\/\S+ 200(?:\s|$)/.test(head)||body.id!==OWNER_ID||body.login!==OWNER)return invalid();
   const scope=head.match(/^x-oauth-scopes:\s*([^\r\n]*)/im);
   if(!scope||!scope[1].split(',').map(x=>x.trim()).includes('repo'))return invalid();
   const repository=await get(base);
   if(repository.id!==REPO_ID||repository.full_name!==repo||repository.owner?.id!==OWNER_ID||
      repository.owner?.login!==OWNER||repository.default_branch!=='main'||
      repository.permissions?.push!==true)return invalid();
   return {verified:true,actionsWrite:true,ownerId:body.id,ownerLogin:body.login,repositoryId:repository.id};
  }catch{return invalid();}
 }
 // A bounded query with stable counts; no partial page is accepted as proof of absence.
 async function list(since,status){
  const observedAt=clock(),ids=new Set(),runs=[];
  const filter=status?'&status='+status:'&created='+encodeURIComponent('>='+new Date(since).toISOString());
  let expected=null;
  for(let page=1;page<=4;page++){
   const data=await get(flow+'/runs?branch=main&per_page=100&page='+page+filter);
   if(!Number.isSafeInteger(data.total_count)||data.total_count<0||data.total_count>400||
      !Array.isArray(data.workflow_runs)||data.workflow_runs.length>100||
      (expected!==null&&expected!==data.total_count))return {complete:false,runs:[]};
   expected=data.total_count;
   for(const r of data.workflow_runs){
    if(!Number.isSafeInteger(r?.id)||r.id<1||ids.has(r.id)||r.workflow_id!==420165650||
       r.head_branch!=='main')return {complete:false,runs:[]};
    ids.add(r.id);runs.push(r);
   }
   if(runs.length===expected)return {complete:true,runs,observedAt,coveredSince:since};
   if(runs.length>expected||data.workflow_runs.length!==100)return {complete:false,runs:[]};
  }
  return {complete:false,runs:[]};
 }
 async function readSnapshot(){
  const now=clock(),workflow=await get(flow),inventory=await list(now-86400000);
  const claim={verified:true,state:journal.read()?'PENDING':'CLEAR'};
  return {now:clock(),workflow,inventory,claim};
 }
 return {authorization,readSnapshot,
  readRecoveryRuns:intent=>list(intent.requestedAt-60000),
  readRun:id=>{
   if(!Number.isSafeInteger(id)||id<1)throw Error('OBSERVER_RUN_ID_INVALID');
   return get(base+'/actions/runs/'+id);
  },
  async prepareDispatch(){
   preparedUntil=0;
   try{
    if(!(await authorization()).verified)return {ready:false,code:'OBSERVER_AUTH_UNVERIFIED'};
    for(const status of ['queued','in_progress','waiting','requested','pending']){
     const active=await list(0,status);
     if(!active.complete||active.runs.length)return {ready:false,code:'OBSERVER_ACTIVE_OR_UNKNOWN'};
    }
    preparedUntil=clock()+60000;
    return {ready:true};
   }catch{return {ready:false,code:'OBSERVER_PREFLIGHT_UNVERIFIED'};}
  },
  async dispatch(input){
   if(input?.workflowId!==420165650||input.ref!=='main'||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.requestId??''))
    throw Error('OBSERVER_DISPATCH_INPUT_INVALID');
   // Consume an in-memory preparation exactly once; no extra remote preflight
   // after journal claim. The durable intent remains on any ambiguous POST.
   if(preparedUntil===0||clock()>preparedUntil)throw new ObserverDispatchNotSent();
   preparedUntil=0;
   return JSON.parse(await run([...args,'--method','POST',flow+'/dispatches',
    '-f','ref=main','-f','inputs[recovery_request_id]='+input.requestId]));
  }
 };
}

function workflowActive(){return JSON.parse(execFileSync(gh,['api','repos/ansqhd5774-Choi/zgmini-pc-control/actions/workflows/pc-job.yml'],{encoding:'utf8',windowsHide:true,timeout:20000})).state==='active';}
function verifyController(){
 const host=read(path.join(control,'host.json'));
 for(const [rel,hash] of Object.entries(host.controllerFiles)){
  const p=path.resolve(control,rel);
  if(!p.startsWith(path.resolve(control)+path.sep)||sha(fs.readFileSync(p))!==hash)throw Error('CONTROLLER_HASH_MISMATCH');
 }
 return host.controllerSourceSha;
}
// A signed-looking Issue body alone is NEVER authority. The authenticated GitHub
// author, existing label, immutable raw approval bytes, and installed source
// must match. This admits only a fixed local Windows operator, not commands.
export function validateHandoffIntent(issue,body,approval,installed,rawDigest){
 const keys=['schema','requestId','operation','targetSha','approvalManifestSha256'];
 if(!strictKeys(body,keys)||body.schema!==handoffSchema
   ||body.operation!=='maintenance-handoff'
   ||!requestIdPattern.test(body.requestId??'')
   ||!sha40.test(body.targetSha??'')
   ||!sha64.test(body.approvalManifestSha256??''))code('HANDOFF_REQUEST_CONTRACT_INVALID');
 const labels=issue?.labels;
 if(issue?.title!==handoffTitle||issue?.state!=='OPEN'
   ||issue?.author?.login!=='ansqhd5774-Choi'
   ||!Array.isArray(labels)||!labels.some(label=>label?.name==='pc-maintenance'))
   code('HANDOFF_REQUEST_ACTOR_OR_LABEL_DENIED');
 if(!approval||approval.schema!=='ZGMINI_MAINTENANCE_HANDOFF_V2'
   ||approval.transition!=='SEVEN_TO_SEVEN'
   ||approval.scope!=='COOPERATIVE_OR_STOPPED_RECEIVER_IN_PLACE'
   ||approval.targetSha!==body.targetSha
   ||approval.installedSha!==installed?.sourceSha
   ||!sha64.test(rawDigest??'')
   ||body.approvalManifestSha256!==rawDigest)
   code('HANDOFF_SPEC_BYTES_OR_SOURCE_MISMATCH');
 return Object.freeze({requestId:body.requestId,targetSha:body.targetSha});
}
function ghRead(args){
 return execFileSync(gh,args,{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1000000});
}
// Handoff network I/O must not stall the independent watchdog heartbeat.
export function handoffGhRead(args,run=execFile){
 return new Promise((resolve,reject)=>{
  run(gh,args,{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1000000},
   (error,stdout)=>error?reject(error):resolve(stdout));
 });
}
function git(cwd,args){
 return execFileSync('git',args,{cwd,encoding:args[0]==='show'?null:'utf8',
  windowsHide:true,timeout:30000,maxBuffer:3000000,
  env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}});
}
export function validateHandoffStaging(issue,body){
 if(issue?.title!==handoffTitle||issue?.state!=='OPEN'
  ||issue?.author?.login!=='ansqhd5774-Choi'
  ||!Array.isArray(issue.labels)||!issue.labels.some(x=>x?.name==='pc-maintenance')
  ||!strictKeys(body,['schema','requestId','operation','targetSha','approvalManifestSha256'])
  ||body.schema!==handoffSchema||body.operation!=='maintenance-handoff'
  ||!requestIdPattern.test(body.requestId??'')
  ||!sha40.test(body.targetSha??'')||!sha64.test(body.approvalManifestSha256??''))
  code('HANDOFF_SOURCE_STAGING_REQUEST_DENIED');
 return Object.freeze({requestId:body.requestId,targetSha:body.targetSha});
}
// Repost only an authenticated existing receipt; never rerun handoff.
export function validateExistingHandoffReceipt(issue,body,receipt,issueNumber){
 const admitted=validateHandoffStaging(issue,body);
 if(!Number.isSafeInteger(issueNumber)||issueNumber<1
   ||issue?.number!==issueNumber
   ||receipt?.schema!=='ZGMINI_WATCHDOG_HANDOFF_RECEIPT_V1'
   ||receipt.requestId!==admitted.requestId
   ||receipt.issueNumber!==issueNumber
   ||receipt.targetSha!==admitted.targetSha
   ||!['RUNNING','PASS','BLOCKED','RECOVERY_REQUIRED',
       'AUTOMATION_BLOCKED','STATE_UNKNOWN'].includes(receipt.status)
   ||(receipt.status!=='RUNNING'
       &&(typeof receipt.code!=='string'||safeCode(receipt.code)!==receipt.code))
   ||(receipt.status==='PASS'
       &&receipt.code!=='STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED'))
   code('HANDOFF_LEDGER_REQUEST_DRIFT');
 return admitted;
}
// Current polling health is not an installation receipt. A capped or malformed
// inventory cannot prove an empty queue. Preserve the existing effect admission.
export function handoffPollEmptyStatus(listed){
 if(!Array.isArray(listed)||listed.length>=1000)
  return {status:'UNKNOWN',code:'HANDOFF_QUEUE_COVERAGE_UNVERIFIED'};
 const seen=new Set();
 for(const item of listed){
  if(!Number.isSafeInteger(item?.number)||item.number<1||seen.has(item.number)||
     typeof item.title!=='string'||!item.title||item.title===handoffTitle)
   return {status:'UNKNOWN',code:'HANDOFF_QUEUE_COVERAGE_UNVERIFIED'};
  seen.add(item.number);
 }
 return {status:'IDLE',code:'HANDOFF_NO_REQUEST'};
}
export function handoffPollReceiptStatus(receipt){
 const status=receipt?.status==='PASS'?'PROCESSED':
  ['BLOCKED','RECOVERY_REQUIRED','AUTOMATION_BLOCKED'].includes(receipt?.status)?'BLOCKED':'UNKNOWN';
 return {status,code:safeCode(receipt?.code)};
}
// Only proven terminal receipts may be skipped. Unknown outcomes and
// multiple new write intents still block the handoff lane.
export async function selectHandoffIntent(intents,inspect){
 if(!Array.isArray(intents)||intents.length>16)code('HANDOFF_QUEUE_UNVERIFIED');
 const seen=new Set(),pending=[];
 for(const item of intents){
  const n=item?.number;
  if(!Number.isSafeInteger(n)||n<1||seen.has(n))code('HANDOFF_QUEUE_UNVERIFIED');
  seen.add(n);
  const state=await inspect(n);
  if(state==='PASS'||state==='SOURCE_STAGING_FAILED')continue;
  if(state!=='NEW')code('HANDOFF_QUEUE_UNVERIFIED');
  pending.push(n);
 }
 if(pending.length>1)code('HANDOFF_MULTIPLE_OR_INVALID_INTENTS');
 return pending[0]??null;
}
export function verifyHandoffIsolatedSource({
 checkout, approval, approvalBytes, body, installed, gitRun=git,
 readBytes=p=>fs.readFileSync(p)
}){
 const admitted=validateHandoffIntent({
  title:handoffTitle,state:'OPEN',author:{login:'ansqhd5774-Choi'},
  labels:[{name:'pc-maintenance'}],
 },body,approval,installed,sha(approvalBytes));
 if(!checkout||!path.isAbsolute(checkout))
  code('HANDOFF_SOURCE_ISOLATED_PATH_INVALID');
 if(String(gitRun(checkout,['branch','--show-current'])).trim()!=='main')
  code('HANDOFF_SOURCE_ISOLATED_NOT_MAIN');
 try{gitRun(checkout,['merge-base','--is-ancestor',admitted.targetSha,'HEAD']);}
 catch{code('HANDOFF_SOURCE_ISOLATED_ANCESTRY_DENIED');}
 const origin=String(gitRun(checkout,['remote','get-url','origin'])).trim();
 if(!['https://github.com/'+repo+'.git','https://github.com/'+repo,
       'git@github.com:'+repo+'.git','git@github.com:'+repo].includes(origin))
  code('HANDOFF_SOURCE_ISOLATED_ORIGIN_DENIED');
 const refs=[...handoffApprovedFiles,'approvals/maintenance-handoffs/'+admitted.targetSha+'.json'];
 if(String(gitRun(checkout,['status','--porcelain','--',...refs])).trim()!=='')
  code('HANDOFF_SOURCE_ISOLATED_DIRTY');
 if(!approval.files||Object.keys(approval.files).length!==handoffApprovedFiles.length
   ||!handoffApprovedFiles.every(rel=>sha64.test(approval.files[rel]??'')))
  code('HANDOFF_SOURCE_ISOLATED_FILE_PLAN_DENIED');
 for(const rel of handoffApprovedFiles){
  const filename=path.join(checkout,rel),stat=fs.lstatSync(filename);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1
    ||stat.size>2_000_000||stat.size<1
    ||sha(readBytes(filename))!==approval.files[rel])
   code('HANDOFF_SOURCE_ISOLATED_HASH_DENIED');
  if(sha(gitRun(checkout,['show',admitted.targetSha+':'+rel]))
    !==approval.files[rel])
   code('HANDOFF_SOURCE_ISOLATED_TARGET_HASH_DENIED');
 }
 return {admitted,script:path.join(checkout,'tools/handoff-maintenance.mjs'),cwd:checkout};
}
async function createHandoffSourceCheckout(requestId){
 const dir=isolatedSourceRoot;
 if(fs.existsSync(dir)){
  const stat=fs.lstatSync(dir);
  if(!stat.isDirectory()||stat.isSymbolicLink())
   code('HANDOFF_SOURCE_ISOLATED_ROOT_ALIAS');
 }else fs.mkdirSync(dir,{recursive:true});
 const checkout=path.join(dir,requestId);
 if(fs.existsSync(checkout))code('HANDOFF_SOURCE_ISOLATED_REUSED');
 const result=await new Promise((resolve,reject)=>{
  // Exact trusted private repo, isolated temp destination, new checkout.
  // Neither E:/ZGmini/projects nor the installed Controller/Receiver is changed.
  const env={...process.env,GIT_TERMINAL_PROMPT:'0',GIT_CONFIG_COUNT:'1',
   GIT_CONFIG_KEY_0:'core.autocrlf',GIT_CONFIG_VALUE_0:'false'};
  execFile(gh,['repo','clone',repo,checkout,'--','--single-branch','--branch','main'],
   {cwd:dir,env,windowsHide:true,timeout:120000,maxBuffer:250000},
   error=>error?reject(Object.assign(Error('HANDOFF_SOURCE_CLONE_FAILED'),
     {code:'HANDOFF_SOURCE_CLONE_FAILED'})):resolve(true));
 });
 if(result!==true)code('HANDOFF_SOURCE_CLONE_FAILED');
 const check=fs.lstatSync(checkout);
 if(!check.isDirectory()||check.isSymbolicLink())code('HANDOFF_SOURCE_ISOLATED_PATH_ALIAS');
 const gitDir=fs.lstatSync(path.join(checkout,'.git'));
 if(!gitDir.isDirectory()||gitDir.isSymbolicLink())
  code('HANDOFF_SOURCE_ISOLATED_GIT_ALIAS');
 return checkout;
}
async function prepareHandoff(issue,body){
 const checkout=await createHandoffSourceCheckout(body.requestId);
 const approvalFile=path.join(checkout,'approvals/maintenance-handoffs',
  body.targetSha+'.json');
 const metadata=fs.lstatSync(approvalFile);
 if(!metadata.isFile()||metadata.isSymbolicLink()||metadata.nlink!==1
   ||metadata.size>16000||metadata.size<10)
  code('HANDOFF_SOURCE_APPROVAL_PATH_DENIED');
 const approvalBytes=fs.readFileSync(approvalFile);
 const approval=JSON.parse(approvalBytes.toString('utf8'));
 const installed=read(path.join(maintenance,'MAINTENANCE_INSTALL.json'));
 const plan=verifyHandoffIsolatedSource({
  checkout,approval,approvalBytes,body,installed});
 if(fs.existsSync(path.join(maintenance,'leases/controller-install')))
  code('HANDOFF_OPERATOR_INSTALL_LEASE_BUSY');
 return plan;
}
// A child's printed PASS is insufficient: require the independent local
// install ledger and installed receiver source to agree with the exact target.
export function verifyHandoffPass({report,ledger,installed,targetSha,exitCode}){
 if(report?.status!=='PASS'||exitCode!==0
   ||ledger?.schema!=='ZGMINI_MAINTENANCE_HANDOFF_RESULT_V1'
   ||ledger.status!=='PASS'||ledger.targetSha!==targetSha
   ||ledger.code!=='STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED'
   ||!Number.isSafeInteger(ledger.receiverPid)||ledger.receiverPid<=0
   ||installed?.sourceSha!==targetSha)
   code('HANDOFF_PASS_RUNTIME_READBACK_MISMATCH');
 return true;
}
async function postHandoffReceipt(issueNumber,receipt){
 const marker='zgmini-handoff-once:'+receipt.requestId;
 // A lost acknowledgement is reconciled before posting; never re-execute.
 const prior=JSON.parse(await handoffGhRead(['issue','view',String(issueNumber),'--repo',repo,'--json','comments']));
 if(prior.comments?.some(c=>String(c.body??'').includes(marker)))return;
 const body=['<!-- '+marker+' -->',
   'ZGMINI independent Windows handoff result',
   'requestId='+receipt.requestId,
   'targetSha='+receipt.targetSha,
   'status='+receipt.status,
   'code='+safeCode(receipt.code)].join('\n');
 await handoffGhRead(['issue','comment',String(issueNumber),'--repo',repo,'--body',body]);
}
const installedRecoveryTitle='pc-independent-installed-recovery';
const installedRecoverySchema='ZGMINI_INDEPENDENT_INSTALLED_RECOVERY_REQUEST_V1';
const installedRecoveryRequestId=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const installedRecoveryId='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
const installedRecoveryApprovalSha='7cb6fbfec29f80c805cbe1b617820e0a0324f6ed60f94cc1f92f091263dfc9fd';
const installedRecoveryPacketBlob='49c3f9f08a52bcd1330dad732ba99a8d9ba672d3';
const installedRecoveryTarget='0323d47515b6be1687f3b93084461bd095554320';
const installedRecoverySource='e8e11fcc8c3a22d24eb5972e0b5246533c8c733f';
const installedRecoveryPacket='E:/ZGmini/projects/zgmini-pc-control/tools/operator-packets/w04-4938-recovery-once.mjs';
export function validateInstalledRecoveryIntent(issue,body,approvalSha=installedRecoveryApprovalSha){
 if(issue?.title!==installedRecoveryTitle||issue?.state!=='open'||
  issue?.user?.id!==OWNER_ID||issue?.user?.login!==OWNER||
  !Array.isArray(issue.labels)||!issue.labels.some(x=>x?.name==='pc-maintenance')||
  !strictKeys(body,['schema','operation','requestId','recoveryRequestId','approvalManifestSha256'])||
  body.schema!==installedRecoverySchema||body.operation!=='controller-installed-recovery'||
  !installedRecoveryRequestId.test(body.requestId??'')||
  body.recoveryRequestId!==installedRecoveryId||
  body.approvalManifestSha256!==approvalSha)return null;
 return Object.freeze({requestId:body.requestId,recoveryRequestId:body.recoveryRequestId,
  approvalManifestSha256:body.approvalManifestSha256});
}
export function validateInstalledRecoveryManifest(a,rawSha){
 if(rawSha!==installedRecoveryApprovalSha||a?.schema!=='ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V1'||
  a.approved!==true||a.operation!=='RECONCILE_INSTALLED'||
  a.requestId!==installedRecoveryId||a.issueNumber!==4938||
  a.sourceSha!==installedRecoverySource||a.targetControllerSha!==installedRecoveryTarget||
  a.approvedCurrentWriterConfigSha256!==a.casDigests?.writerSha256||
  !Array.isArray(a.files)||a.files.length!==4||
  !['tools/maintenance-recovery.mjs','tools/update.mjs','tools/maintenance-contract.mjs',
   'controller/fixed-readonly-bytes.mjs'].every(p=>a.files.filter(x=>x?.path===p&&sha64.test(x?.sha256??'')).length===1)||
  !a.casDigests||Object.keys(a.casDigests).length!==7||
  !['ledgerSha256','ownerSha256','markerSha256','backlogSha256','snapshotSha256',
   'protectionSha256','writerSha256'].every(k=>sha64.test(a.casDigests[k]??''))||
  a.proof?.issueNumber!==4997||a.proof?.runId!==46531761749||
  a.proof?.jobId!==142247229981||a.proof?.runnerName!=='zgmini-pc-06'||
  a.proof?.resultSha256!=='dddc18894360624c325609de89ef0e5079a9896aba3867d62f523f9ed4ae51db')
  return false;
 return true;
}
export function classifyInstalledRecoveryClaim(existing,requestId,issueNumber){
 if(!existing)return {action:'CLAIM_NEW',executionAllowed:true};
 if(existing?.schema!=='ZGMINI_WATCHDOG_INSTALLED_RECOVERY_V1'||
  existing.requestId!==requestId||existing.issueNumber!==issueNumber||
  existing.recoveryRequestId!==installedRecoveryId||
  !['RUNNING','UNKNOWN','RECOVERED_INSTALLED_STATE','BLOCKED_OR_OUTCOME_UNKNOWN'].includes(existing.status))
  return {action:'BLOCKED',executionAllowed:false,code:'INSTALLED_RECOVERY_CLAIM_IDENTITY_MISMATCH'};
 if(existing.status==='RECOVERED_INSTALLED_STATE')
  return {action:'REUSE_TERMINAL',executionAllowed:false,code:'INSTALLED_RECOVERY_ALREADY_COMPLETE'};
 return {action:'RECONCILE_ONLY',executionAllowed:false,code:'INSTALLED_RECOVERY_PRIOR_ATTEMPT_NO_REEXECUTE'};
}
export function validateInstalledRecoveryReport(text){
 if(typeof text!=='string'||text.length>16384)return {status:'UNKNOWN',code:'RECOVERY_REPORT_INVALID'};
 const lines=new Set(text.split(/\r?\n/));
 if(lines.has('STATUS=RECOVERED_INSTALLED_STATE')&&
  lines.has('CODE=INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN')&&
  lines.has('ORIGINAL_LEASE_ARCHIVED=true')&&lines.has('ARCHIVE_BYTES_READBACK=PASS')&&
  lines.has('RECOVERY_RESULT_RECORD_VERIFIED=true')&&lines.has('DB_D1_WRITES=0'))
  return {status:'RECOVERED_INSTALLED_STATE',code:'INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN'};
 if(lines.has('STATUS=BLOCKED_OR_OUTCOME_UNKNOWN'))
  return {status:'BLOCKED_OR_OUTCOME_UNKNOWN',code:'OPERATOR_PACKET_NO_AUTOMATIC_RETRY'};
 return {status:'UNKNOWN',code:'RECOVERY_REPORT_NOT_TERMINAL'};
}

export function validateInstalledRecoveryCompletion({record,ownerBytes,markerBytes,approval,originalLeaseExists}={}){
 if(!record||record.status!=='RECOVERED_INSTALLED_STATE'||
  record.code!=='INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN'||
  record.requestId!==installedRecoveryId||record.sourceSha!==installedRecoverySource||
  record.installedSha!==installedRecoveryTarget||record.leaseArchived!==true||
  record.historicalPostcheck!=='OUTCOME_UNKNOWN'||record.historicalLedgerPreserved!==true||
  record.originalRequestRetried!==false||record.controllerChanged!==false||
  record.writerChanged!==false||record.workflowChanged!==false||record.dbD1Writes!==0||
  originalLeaseExists!==false||!approval?.casDigests||!Buffer.isBuffer(ownerBytes)||
  !Buffer.isBuffer(markerBytes))return false;
 return createHash('sha256').update(ownerBytes).digest('hex')===approval.casDigests.ownerSha256&&
  createHash('sha256').update(markerBytes).digest('hex')===approval.casDigests.markerSha256;
}
// Read-only status projection: never expose approval material or grant authority.
export async function main(){
 const installed=read(path.join(home,'INSTALL.json'));
 const bootStartedAt=readWindowsBootStartedAt();
 if(sha(fs.readFileSync(new URL(import.meta.url)))!==installed.sha256)throw Error('WATCHDOG_SOURCE_DRIFT');
 fs.mkdirSync(home,{recursive:true});
 const lease=path.join(home,'receiver');
 if(fs.existsSync(lease)){
  const prior=read(path.join(lease,'owner.json'));
  if(alive(prior.pid)!==false){process.exitCode=10;return;}
  archiveDeadLease(lease);
 }
 fs.mkdirSync(lease);
 const nonce=randomUUID();
 write(path.join(lease,'owner.json'),{pid:process.pid,nonce,at:new Date().toISOString()});
 const rotationRequested=()=>installed.recoveryLane?.cooperativeRotation===true&&fs.existsSync(path.join(home,'RECOVERY_LANE_ROTATE.json'));
 let history=fs.existsSync(path.join(home,'RESTART_HISTORY.json'))?read(path.join(home,'RESTART_HISTORY.json')):[];
 let healthySince=null;
 // The second passive candidate is opt-in via a distinct, future approved
 // INSTALL.json generation. Existing R4 ACTIVE_1_STANDBY_1 is unchanged.
 const standby2Mode=installed.standby?.mode==='ACTIVE_1_STANDBY_2'&&
  installed.standby?.approved===true;
 const standbyMode=installed.standby?.approved===true&&
  (installed.standby?.mode==='ACTIVE_1_STANDBY_1'||standby2Mode);
 let standby=null,secondStandby=null,standbyStarts=[],secondStandbyStarts=[];
 let promotionPending=null;
 const status=(state,extra={})=>write(path.join(home,'STATUS.json'),{
  at:new Date().toISOString(),pid:process.pid,state,
  ...(standbyMode?{
   standbyRole:standby?.ready?'READY':standby?.promoting?'PROMOTING':
    standby?'STARTING':'UNVERIFIED',standbyPid:standby?.child?.pid??null,
   ...(standby2Mode?{
    secondStandbyRole:secondStandby?.ready?'READY':secondStandby?.promoting?
     'PROMOTING':secondStandby?'STARTING':'UNVERIFIED',
    secondStandbyPid:secondStandby?.child?.pid??null,
    standbyReadyCount:Number(standby?.ready===true)+Number(secondStandby?.ready===true)
   }:{})
  }:{}),
  ...extra});
 function ensureStandby(){
  if(!standbyMode||promotionPending||rotationRequested())return;
  // One Watchdog owns BOTH children. Every slot has its own 3/hour restart
  // budget; the existing single-Standby slot retains its old ceiling.
  for(const slot of (standby2Mode?[1,2]:[1])){
   if(slot===1?standby:secondStandby)continue;
   const recent=(slot===1?standbyStarts:secondStandbyStarts)
    .filter(t=>Date.now()-t<3600000);
   if(slot===1)standbyStarts=recent;else secondStandbyStarts=recent;
   if(recent.length>=3)continue;
   try{
    const host=read(path.join(control,'host.json'));
    if(!/^[a-f0-9]{64}$/.test(host.controllerFiles?.['controller/standby.mjs']??''))
     throw Error('STANDBY_SOURCE_NOT_ATTESTED');
    const sourceSha=verifyController();
    const child=spawn(node,[path.join(control,'controller/standby.mjs')],{
     cwd:control,windowsHide:true,stdio:['ignore','ignore','ignore','ipc'],
     env:{...process.env,ZGMINI_WATCHDOG_NONCE:nonce,
      ZGMINI_WATCHDOG_PID:String(process.pid)}
    });
    recent.push(Date.now());
    const current={child,ready:false,promoting:false,sourceSha,slot};
    if(slot===1)standby=current;else secondStandby=current;
    const currentSlot=()=>slot===1?standby:secondStandby;
    child.on('message',message=>{
     if(currentSlot()!==current)return;
     if(message?.type==='READY'&&message.pid===child.pid&&
       message.sourceSha===sourceSha)current.ready=true;
     if(message?.type==='PROMOTION_ATTEMPTED'&&message.pid===child.pid)
      current.promoting=true;
     if(message?.type==='PROMOTION_BLOCKED'||message?.type==='PROMOTION_FAILED'){
      current.ready=false;current.error=message.code??'STANDBY_PROMOTION_UNVERIFIED';
     }
    });
    child.once('exit',()=>{
     if(currentSlot()===current){
      if(slot===1)standby=null;else secondStandby=null;
     }
    });
    child.once('error',()=>{
     if(currentSlot()===current){
      if(slot===1)standby=null;else secondStandby=null;
     }
    });
   }catch{status('BLOCKED_STANDBY_SETUP');}
  }
 }
 let tickActive=false;
 async function tick(){
  if(tickActive)return;tickActive=true;let releaseStart=null;
  try{
   const ownerFile=path.join(control,'leases/supervisor/owner.json');
   const owner=fs.existsSync(ownerFile)?read(ownerFile):null;
   const hb=fs.existsSync(path.join(control,'SUPERVISOR_STATUS.json'))?read(path.join(control,'SUPERVISOR_STATUS.json')):null;
   const paused=fs.existsSync(path.join(home,'PAUSE'))||fs.existsSync(path.join(control,'DRAIN'))
    ||fs.existsSync(path.join(maintenance,'leases/controller-install'))
    ||fs.readdirSync(path.join(control,'leases')).some(x=>x!=='supervisor'&&!x.startsWith('supervisor.dead-'));
   const state=decide({paused,owner,live:owner?alive(owner.pid):false,heartbeat:hb?.pid===owner?.pid?hb?.at:null});
   if(state==='HEALTHY'){
    // A single pending promotion must be confirmed by the *real* Supervisor
    // lease and fresh heartbeat before either standby slot can rearm.
    if(standbyMode&&promotionPending){
     if(promotionPending.child.pid!==owner.pid){
      // Existing Active is objectively healthy. Never degrade its public
      // Watchdog health just because our passive promotion remains uncertain.
      status(state,{supervisorPid:owner.pid,heartbeatAt:hb.at,
       standbyPromotionStatus:'UNVERIFIED_OWNER_MISMATCH'});return;
     }
     if(promotionPending.slot===2)secondStandby=null;
     else standby=null;
     promotionPending=null;
    }
    healthySince??=Date.now();
    if(Date.now()-healthySince>600000&&history.length){history=[];write(path.join(home,'RESTART_HISTORY.json'),history);}
    status(state,{supervisorPid:owner.pid,heartbeatAt:hb.at});return;
   }
   healthySince=null;
   if(state!=='RECOVER'){status(state,{supervisorPid:owner?.pid??null,heartbeatAt:hb?.at??null});return;}
   // No fallback while an earlier promotion has an unknown outcome.
   if(standbyMode&&promotionPending){
    const pending=promotionPending;
    // Failed IPC promotion can leave an exited primary in memory while the
    // secondary remains READY. Never clear this fence just because a status
    // field is empty or one PID has disappeared.
    const safe=canReconcileExitedPendingPromotion({
     pending,owner,heartbeat:hb,runnerExecutableProof:scanControllerRunnersReadOnly()
    });
    if(!safe){
     status('BLOCKED_STANDBY_PROMOTION_OUTCOME_UNKNOWN');return;
    }
    // This is not approval to force-promote anything. Existing selection,
    // six-child proof, WMI checks and atomic Supervisor lease still apply.
    if(pending.slot===1&&standby===pending)standby=null;
    if(pending.slot===2&&secondStandby===pending)secondStandby=null;
    promotionPending=null;
   }
   const candidate=standbyMode?selectStandbyCandidate(standby,secondStandby,
    {dual:standby2Mode,promotionPending}):null;
   if(standbyMode&&!candidate){
    status('BLOCKED_STANDBY_NOT_READY');return;
   }
   if(standbyMode&&!verifiedColdStandbyStart({owner,heartbeat:hb})&&
     !provenOldRunnerExit({owner,heartbeat:hb})&&
     !provenPriorBootRunnerExit({owner,heartbeat:hb,bootStartedAt})){
    // A partial/ambiguous past owner needs full six-seat exit evidence.
    // A verified first start (no owner AND no historical heartbeat) is
    // handled separately, still requiring the independent WMI check below.
    status('BLOCKED_OLD_RUNNER_CHILD_UNVERIFIED');return;
   }
   if(standbyMode&&scanControllerRunnersReadOnly()!=='NO_CONTROLLER_RUNNER_PROCESS'){
    // A dead cmd.exe launcher does not prove its Runner.Listener.exe exited.
    // Unknown WMI process attribution must not create a second Runner owner.
    status('BLOCKED_OLD_RUNNER_EXECUTABLE_UNVERIFIED');return;
   }
   if(!workflowActive()){status('PAUSED_WORKFLOW');return;}
   history=history.filter(x=>Date.now()-x<3600000);
   if(history.length>=3){status('BLOCKED_RESTART_LIMIT');return;}
   const sourceSha=(await verifyRunnerStartController({installed})).controllerSourceSha;
   releaseStart=acquireRunnerStartAdmission();
   const ownerNow=fs.existsSync(ownerFile)?read(ownerFile):null;
   if(JSON.stringify(ownerNow)!==JSON.stringify(owner))throw Error('RUNNER_START_PREIMAGE_CHANGED');
   // Recheck update and owner immediately before recovery; no process is killed.
   if(fs.existsSync(path.join(maintenance,'leases/controller-install'))){status('PAUSED');return;}
   fs.mkdirSync(path.join(home,'archives'),{recursive:true});
   const archived=archiveDeadLease(path.join(control,'leases/supervisor'),alive,path.join(home,'archives','supervisor-'+Date.now()+'-'+randomUUID()));
   history.push(Date.now());write(path.join(home,'RESTART_HISTORY.json'),history);
   if(standbyMode){
    candidate.promoting=true;candidate.ready=false;
    promotionPending=candidate;
    try{
     candidate.child.send({type:'PROMOTE',oldChildrenStopped:true},error=>{
      if(error)status('BLOCKED_STANDBY_IPC_DELIVERY_UNKNOWN');
     });
    }catch{status('BLOCKED_STANDBY_IPC_DELIVERY_UNKNOWN');return;}
    // No active/pass claim until the next tick verifies real owner+heartbeat.
    status('STARTING',{standbyPid:candidate.child.pid,sourceSha,archivedLease:archived});
    return;
   }
   const out=fs.openSync(path.join(home,'SUPERVISOR_OUTPUT.log'),'a');
   try{
    const child=spawn(node,[path.join(control,'controller/supervisor.mjs')],{cwd:control,windowsHide:true,detached:true,stdio:['ignore',out,out],env:{...process.env}});
    child.once('error',()=>status('BLOCKED_SPAWN_ERROR'));
    child.unref();status('STARTING',{supervisorPid:child.pid??null,sourceSha,archivedLease:archived});
   }finally{fs.closeSync(out);}
  }catch(e){status('BLOCKED',{code:/^[A-Z_]+$/.test(e.message)?e.message:'WATCHDOG_CHECK_FAILED'});}
  finally{try{releaseStart?.();}finally{tickActive=false;}}
 }
 // This optional capability is activated only by a separately verified,
 // approved watchdog install; historical RUNNER_RECOVERY_ONLY installations
 // stay unchanged even if a checkout file is updated.
 let handoffActive=false;
 async function pollHandoff(){
  if(handoffActive||rotationRequested()||installed.scope!==handoffScope)return;
  if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)return;
  handoffActive=true;
  let issueNumber=null,receiptFile=null,phase='PRECHECK';
  // Best effort only: observation failure must not alter admission or replay effects.
  const pollStatus=(status,code)=>{
   try{write(path.join(home,'HANDOFF_POLL_STATUS.json'),{
    schema:'ZGMINI_HANDOFF_POLL_STATUS_V1',at:new Date().toISOString(),status,code,phase,issueNumber});}
   catch{/* Missing/stale health will be visible in the monitor. */}
  };
  const receiptStatus=receipt=>{const r=handoffPollReceiptStatus(receipt);pollStatus(r.status,r.code);};
  try{
   // Paused/active Controller transitions are never used as a handoff window.
   if(fs.existsSync(path.join(home,'PAUSE'))||fs.existsSync(path.join(control,'DRAIN'))
     ||fs.existsSync(path.join(maintenance,'leases/controller-install'))){
    pollStatus('WAITING','HANDOFF_TRANSITION_DEFERRED');return;
   }
   phase='QUEUE_READ';
   const raw=await handoffGhRead(['issue','list','--repo',repo,'--label','pc-maintenance',
     '--state','open','--limit','1000','--json','number,title']);
   phase='QUEUE_PARSE';
   const listed=JSON.parse(raw);
   if(!Array.isArray(listed))code('HANDOFF_ISSUE_LIST_INVALID');
   const intents=listed.filter(q=>q?.title===handoffTitle);
   if(!intents.length){const r=handoffPollEmptyStatus(listed);pollStatus(r.status,r.code);return;}
   phase='QUEUE_SELECT';
   // Avoid extra network reads for the normal single-intent path.
   if(intents.length===1&&Number.isSafeInteger(intents[0].number)){
    issueNumber=intents[0].number;
   }else{
    issueNumber=await selectHandoffIntent(intents,async n=>{
     const q=JSON.parse(await handoffGhRead(['issue','view',String(n),'--repo',repo,
       '--json','number,title,state,author,labels,body']));
     const body=JSON.parse(q.body??'');
     const admitted=validateHandoffStaging(q,body);
     if(q.number!==n)code('HANDOFF_QUEUE_UNVERIFIED');
     const file=path.join(home,'handoff-attempts',admitted.requestId+'.json');
     if(!fs.existsSync(file))return 'NEW';
     const receipt=read(file);
     validateExistingHandoffReceipt(q,body,receipt,n);
     if(receipt.status==='PASS')return 'PASS';
     if(receipt.status==='BLOCKED'&&receipt.phase==='SOURCE_STAGING_FAILED')
      return 'SOURCE_STAGING_FAILED';
     return 'UNVERIFIED';
    });
    if(issueNumber===null){pollStatus('PROCESSED','HANDOFF_NO_NEW_INTENT');return;}
   }
   phase='ISSUE_READ';
   const issue=JSON.parse(await handoffGhRead(['issue','view',String(issueNumber),'--repo',repo,
     '--json','number,title,state,author,labels,body']));
   phase='REQUEST_VALIDATE';
   let body;
   try{body=JSON.parse(issue.body??'');}
   catch{code('HANDOFF_SOURCE_STAGING_REQUEST_DENIED');}
   const admitted=validateHandoffStaging(issue,body);
   const dir=path.join(home,'handoff-attempts');fs.mkdirSync(dir,{recursive:true});
   receiptFile=path.join(dir,admitted.requestId+'.json');
   if(fs.existsSync(receiptFile)){
    const receipt=read(receiptFile);
    // Re-authenticate receipt identity; never repeat installation.
    validateExistingHandoffReceipt(issue,body,receipt,issueNumber);
    if(receipt.status==='RUNNING'){
     // After this watchdog process restarted, the old child may still be
     // running. Never retry or assert failure; preserve and report unknown.
     const unknown={...receipt,status:'STATE_UNKNOWN',
       code:'HANDOFF_INTERRUPTED_RECONCILE',at:new Date().toISOString()};
     write(receiptFile,unknown);
     phase='RESULT_DELIVERY';
     await postHandoffReceipt(issueNumber,unknown);
     receiptStatus(unknown);return;
    }
    phase='RESULT_DELIVERY';
    if(receipt.status&&receipt.code)await postHandoffReceipt(issueNumber,receipt);
    receiptStatus(receipt);return;
   }
   const initial={schema:'ZGMINI_WATCHDOG_HANDOFF_RECEIPT_V1',
     requestId:admitted.requestId,issueNumber,targetSha:admitted.targetSha,
     status:'RUNNING',phase:'SOURCE_PREPARING',at:new Date().toISOString()};
   // Durable one-use claim BEFORE temporary source preparation. A clone
   // failure is terminal BLOCKED; no automatic retries, force pulls or resets.
   fs.writeFileSync(receiptFile,JSON.stringify(initial)+'\n',{flag:'wx',mode:0o600});
   let plan;
   phase='SOURCE_PREPARE';pollStatus('RUNNING','HANDOFF_SOURCE_PREPARING');
   try{plan=await prepareHandoff(issue,body);}
   catch(e){
    const failed={...initial,status:'BLOCKED',phase:'SOURCE_STAGING_FAILED',
      code:safeCode(e?.code??e?.message),at:new Date().toISOString()};
    write(receiptFile,failed);
    phase='RESULT_DELIVERY';
    await postHandoffReceipt(issueNumber,failed);
    receiptStatus(failed);return;
   }
   write(receiptFile,{...initial,phase:'OPERATOR_INVOCATION'});
   phase='OPERATOR_INVOCATION';pollStatus('RUNNING','HANDOFF_OPERATOR_RUNNING');
   const result=await new Promise(resolve=>{
    const child=spawn(node,[plan.script,'--source-sha',plan.admitted.targetSha],
      {cwd:plan.cwd,windowsHide:true,stdio:['ignore','pipe','pipe']});
    let output='',limit=false;
    child.stdout.on('data',b=>{if(output.length+String(b).length>16384)limit=true;
      else output+=String(b);});
    child.stderr.on('data',()=>{}); // No operator stderr or secrets in GitHub.
    child.on('error',()=>resolve({status:'STATE_UNKNOWN',code:'HANDOFF_SPAWN_UNCERTAIN'}));
    child.on('close',(exitCode,signal)=>{
     if(limit)return resolve({status:'STATE_UNKNOWN',code:'HANDOFF_OUTPUT_LIMIT_EXCEEDED'});
     if(signal)return resolve({status:'STATE_UNKNOWN',code:'HANDOFF_CHILD_SIGNAL_EXIT'});
     try{
      const lines=output.trim().split(/\r?\n/),json=JSON.parse(lines[lines.length-1]);
      if(json.targetSha!==plan.admitted.targetSha)
        return resolve({status:'STATE_UNKNOWN',code:'HANDOFF_RESULT_TARGET_MISMATCH'});
      if(!['PASS','BLOCKED','RECOVERY_REQUIRED','AUTOMATION_BLOCKED'].includes(json.status))
        return resolve({status:'STATE_UNKNOWN',code:'HANDOFF_RESULT_STATUS_INVALID'});
      if(json.status==='PASS'){
       try{
        verifyHandoffPass({report:json,
         ledger:read(path.join(maintenance,'handoff-'+plan.admitted.targetSha+'.json')),
         installed:read(path.join(maintenance,'MAINTENANCE_INSTALL.json')),
         targetSha:plan.admitted.targetSha,exitCode});
       }catch{return resolve({status:'STATE_UNKNOWN',code:'HANDOFF_PASS_RUNTIME_READBACK_MISMATCH'});}
      }
      return resolve({status:json.status,code:safeCode(json.code??'HANDOFF_UNKNOWN')});
     }catch{return resolve({status:'STATE_UNKNOWN',code:'HANDOFF_RESULT_JSON_INVALID'});}
    });
   });
   const receipt={...initial,phase:'OPERATOR_INVOCATION',...result,at:new Date().toISOString()};
   write(receiptFile,receipt);
   phase='RESULT_DELIVERY';
   await postHandoffReceipt(issueNumber,receipt);
   receiptStatus(receipt);
  }catch(error){
   const c=safeCode(error?.code??error?.message);
   pollStatus('BLOCKED',c==='HANDOFF_UNCLASSIFIED'?'HANDOFF_'+phase+'_FAILED':c);
   write(path.join(home,'HANDOFF_STATUS.json'),{at:new Date().toISOString(),
     status:'BLOCKED',code:c,issueNumber});
  }finally{handoffActive=false;}
 }
 let installedRecoveryPolling=false;
function inspectInstalledRecoveryCompletion(approval){
 const root=path.join(maintenance,'recovery');
 try{
  const rootStat=fs.lstatSync(root);
  if(!rootStat.isDirectory()||rootStat.isSymbolicLink())return null;
  const matches=fs.readdirSync(root).filter(name=>name.startsWith(installedRecoveryId+'-installed-')&&name.endsWith('.complete.json'));
  if(matches.length!==1)return null;
  const recordPath=path.join(root,matches[0]),recordStat=fs.lstatSync(recordPath);
  if(!recordStat.isFile()||recordStat.isSymbolicLink()||recordStat.nlink!==1||recordStat.size<1||recordStat.size>32768)return null;
  const record=JSON.parse(fs.readFileSync(recordPath,'utf8'));
  const stem=matches[0].slice(0,-'.complete.json'.length),archive=path.join(root,stem+'.lease');
  const archiveStat=fs.lstatSync(archive);
  if(!archiveStat.isDirectory()||archiveStat.isSymbolicLink())return null;
  const ownerPath=path.join(archive,'owner.json'),markerPath=path.join(archive,'RECOVERY_REQUIRED.json');
  const ownerStat=fs.lstatSync(ownerPath),markerStat=fs.lstatSync(markerPath);
  if(!ownerStat.isFile()||ownerStat.isSymbolicLink()||ownerStat.nlink!==1||ownerStat.size>4096||
   !markerStat.isFile()||markerStat.isSymbolicLink()||markerStat.nlink!==1||markerStat.size>4096)return null;
  const ownerBytes=fs.readFileSync(ownerPath),markerBytes=fs.readFileSync(markerPath);
  const originalLeaseExists=fs.existsSync(path.join(maintenance,'leases/controller-install'));
  return validateInstalledRecoveryCompletion({record,ownerBytes,markerBytes,approval,originalLeaseExists})?record:null;
 }catch{return null;}
}

async function installedRecoveryGhJson(args,read=handoffGhRead){
 let raw;
 try{
  raw=await read(['api',...args]);
 }catch(error){
  if(args[0]==='graphql')throw error;
  code('INSTALLED_RECOVERY_GITHUB_READ_FAILED');
 }
 try{
  return JSON.parse(raw);
 }catch{
  code('INSTALLED_RECOVERY_GITHUB_JSON_INVALID');
 }
}


async function readInstalledRecoveryRestIssues(){

 const pages=[];
 let complete=false;

 for(let page=1;page<=10;page++){
  const items=await installedRecoveryGhJson([
   'repos/'+repo+'/issues?state=open&per_page=100&page='+page
  ]);

  if(!Array.isArray(items)||items.length>100)
   code('INSTALLED_RECOVERY_ISSUE_INVENTORY_INVALID');

  pages.push(items);

  if(items.length<100){
   complete=true;
   break;
  }
 }

 if(!complete)
  code('INSTALLED_RECOVERY_PAGE_LIMIT_REACHED');

 const rows=pages.flat().filter(
  x=>x?.title===installedRecoveryTitle&&!x.pull_request
 );

 if(rows.length>1)
  code('INSTALLED_RECOVERY_MULTIPLE_REQUESTS');

 if(!rows.length)return [];

 const viewer=await installedRecoveryGhJson(['user']);
 const repository=await installedRecoveryGhJson(['repos/'+repo]);

 if(viewer?.id!==OWNER_ID||viewer?.login!==OWNER||
  repository?.id!==REPO_ID||
  repository?.full_name!==repo||
  repository?.owner?.id!==OWNER_ID||
  repository?.private!==false)
  code('INSTALLED_RECOVERY_GITHUB_IDENTITY_MISMATCH');

 return rows;
}
let installedRecoveryRetryAt=0;
let installedRecoveryRetryDelay=60000;
async function readInstalledRecoveryIssues(readGraphqlFullInventoryAsync,now=Date.now,wait=ms=>new Promise(r=>setTimeout(r,ms))){
 if(now()<installedRecoveryRetryAt)code('INSTALLED_RECOVERY_GITHUB_RATE_LIMIT');
 let inventory;
 for(let attempt=0;attempt<3;attempt++){
  try{
   inventory=await readGraphqlFullInventoryAsync(args=>installedRecoveryGhJson(args));
   break;
  }catch(error){
   const reason=error?.code;
   if(reason==='CONTROLLER_DISCOVERY_RATE_LIMIT'){
    const reset=Date.parse(error.resetAt??'');
    installedRecoveryRetryAt=Math.max(now()+installedRecoveryRetryDelay,Number.isFinite(reset)?reset+1000:0);
    installedRecoveryRetryDelay=Math.min(installedRecoveryRetryDelay*2,900000);
    code('INSTALLED_RECOVERY_GITHUB_RATE_LIMIT');
   }
   if(reason==='CONTROLLER_DISCOVERY_TRANSPORT_UNAVAILABLE')return readInstalledRecoveryRestIssues();
   if(reason==='GITHUB_READER_IDENTITY_MISMATCH')code('INSTALLED_RECOVERY_GITHUB_IDENTITY_MISMATCH');
   if(reason==='GITHUB_ISSUE_INVENTORY_INCOMPLETE'){
    if(attempt<2){await wait(1500);continue;}
    code('INSTALLED_RECOVERY_ISSUE_INVENTORY_INVALID');
   }
   code('INSTALLED_RECOVERY_GITHUB_READ_FAILED');
  }
 }
 installedRecoveryRetryDelay=60000;
 installedRecoveryRetryAt=inventory.remaining===0?Math.max(now()+1000,Date.parse(inventory.resetAt)+1000):0;
 const rows=inventory.issues.filter(x=>x?.title===installedRecoveryTitle&&!x.pull_request);
 if(rows.length>1)code('INSTALLED_RECOVERY_MULTIPLE_REQUESTS');
 return rows;
}
function safeInstalledRecoveryDirectory(directory){
 const root=path.resolve(home),target=path.resolve(directory),relative=path.relative(root,target);
 if(path.isAbsolute(relative)||relative==='..'||relative.startsWith('..'+path.sep))return false;
 let current=root;
 try{
  const r=fs.lstatSync(current);if(!r.isDirectory()||r.isSymbolicLink())return false;
  for(const part of relative.split(path.sep).filter(Boolean)){
   current=path.join(current,part);
   const st=fs.lstatSync(current);
   if(!st.isDirectory()||st.isSymbolicLink())return false;
  }
  return true;
 }catch{return false;}
}
async function postInstalledRecoveryReceipt(issueNumber,requestId,result){
 const marker='zgmini-independent-installed-recovery:'+requestId;
 const prior=JSON.parse(await handoffGhRead(['issue','view',String(issueNumber),'--repo',repo,'--json','comments']));
 if(prior.comments?.some(c=>String(c.body??'').includes(marker)))return 'EXISTING';
 const body=['<!-- '+marker+' -->','Independent Watchdog installed recovery result',
  'requestId='+requestId,'status='+result.status,'code='+safeCode(result.code),
  'originalRequestId='+installedRecoveryId,'historicalPostcheck=OUTCOME_UNKNOWN',
  'automaticRetry=false'].join('\n');
 await handoffGhRead(['issue','comment',String(issueNumber),'--repo',repo,'--body',body]);
 return 'POSTED';
}
async function pollIndependentInstalledRecovery(){
 if(installedRecoveryPolling||rotationRequested()||installed.scope!==handoffScope||
  installed.independentCasPolicy?.scope!=='INDEPENDENT_CAS_READONLY_V1')return;
 installedRecoveryPolling=true;
 const claimDir=path.join(home,'independent-cas-receipts');
 let issueNumber=null,claimFile=null;
 try{
  if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)return;
  if(fs.existsSync(path.join(home,'PAUSE'))||fs.existsSync(path.join(control,'DRAIN')))return;
  const policy=installed.independentCasPolicy;
  if(!verifyIndependentCasBundleBeforeImport(policy))code('INSTALLED_RECOVERY_WATCHDOG_BUNDLE_UNVERIFIED');
  if(!safeInstalledRecoveryDirectory(claimDir))code('INSTALLED_RECOVERY_RECEIPT_DIRECTORY_UNTRUSTED');
  const {trustedReceiptDirectory,readGraphqlFullInventoryAsync}=await import(pathToFileURL(path.join(control,
   'tools/independent-cas-watchdog-runtime.mjs')).href);
  if(path.resolve(trustedReceiptDirectory(policy))!==path.resolve(claimDir))
   code('INSTALLED_RECOVERY_RECEIPT_ACL_UNVERIFIED');
  const rows=await readInstalledRecoveryIssues(readGraphqlFullInventoryAsync);
  if(!rows.length){
   write(path.join(home,'INSTALLED_RECOVERY_STATUS.json'),{
    at:new Date().toISOString(),
    status:'IDLE',
    code:'NO_INSTALLED_RECOVERY_REQUEST',
    identityVerified:false,
    issueNumber:null,
    executionRetried:false
   });
   return;
  }
  const issue=rows[0];issueNumber=issue.number;
  if(issue.user?.id!==OWNER_ID||issue.user?.login!==OWNER||issue.state!=='open'||
   !Array.isArray(issue.labels)||!issue.labels.some(x=>x?.name==='pc-maintenance'))
   code('INSTALLED_RECOVERY_ISSUE_IDENTITY_INVALID');
  let body;try{body=JSON.parse(issue.body??'');}catch{code('INSTALLED_RECOVERY_REQUEST_INVALID');}
  const request=validateInstalledRecoveryIntent(issue,body);
  if(!request)code('INSTALLED_RECOVERY_REQUEST_REJECTED');
  const manifestPath='approvals/maintenance-recoveries/'+installedRecoveryId+'.installed.json';
  const manifestResponse=await installedRecoveryGhJson(['repos/'+repo+'/contents/'+manifestPath+'?ref=main']);
  if(manifestResponse?.type!=='file'||manifestResponse.encoding!=='base64'||
    typeof manifestResponse.content!=='string')code('INSTALLED_RECOVERY_MANIFEST_REMOTE_UNAVAILABLE');
  const raw=Buffer.from(manifestResponse.content.replace(/\s/g,''),'base64');
  const rawSha=createHash('sha256').update(raw).digest('hex');
  let approval;try{approval=JSON.parse(raw.toString('utf8'));}catch{code('INSTALLED_RECOVERY_MANIFEST_INVALID');}
  if(!validateInstalledRecoveryManifest(approval,rawSha))code('INSTALLED_RECOVERY_MANIFEST_NOT_APPROVED');
  claimFile=path.join(claimDir,request.requestId+'.installed-recovery.json');
  if(fs.existsSync(claimFile)){
   const claimStat=fs.lstatSync(claimFile);
   if(!claimStat.isFile()||claimStat.isSymbolicLink()||claimStat.nlink!==1||claimStat.size<1||claimStat.size>16384)
    code('INSTALLED_RECOVERY_CLAIM_FILE_UNTRUSTED');
   const existing=read(claimFile),decision=classifyInstalledRecoveryClaim(existing,request.requestId,issueNumber);
   if(decision.action==='BLOCKED')code(decision.code);
   if(decision.action==='REUSE_TERMINAL'){
    await postInstalledRecoveryReceipt(issueNumber,request.requestId,existing);return;
   }
   const report=path.join(process.env.TEMP??'','ZGMINI_W04_4938_RECOVERY_ONCE_V1.txt');
   let reportText='';
   if(fs.existsSync(report)){const rs=fs.lstatSync(report);if(!rs.isFile()||rs.isSymbolicLink()||rs.nlink!==1||rs.size>16384)code('INSTALLED_RECOVERY_REPORT_FILE_UNTRUSTED');reportText=fs.readFileSync(report,'utf8');}
   const archiveResult=inspectInstalledRecoveryCompletion(approval);
   const observed=archiveResult?{status:'RECOVERED_INSTALLED_STATE',code:'INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN'}:validateInstalledRecoveryReport(reportText);
   if(observed.status==='RECOVERED_INSTALLED_STATE'||observed.status==='BLOCKED_OR_OUTCOME_UNKNOWN'){
    const terminal={...existing,status:observed.status,code:observed.code,
     reportVerified:observed.status==='RECOVERED_INSTALLED_STATE',at:new Date().toISOString()};
    const temp=claimFile+'.tmp';fs.writeFileSync(temp,JSON.stringify(terminal)+'\\n',{flag:'wx',mode:0o600});fs.renameSync(temp,claimFile);
    await postInstalledRecoveryReceipt(issueNumber,request.requestId,terminal);
   }
   return;
  }
  const packetStat=fs.lstatSync(installedRecoveryPacket);
  if(!packetStat.isFile()||packetStat.isSymbolicLink()||packetStat.nlink!==1||
   packetStat.size<1||packetStat.size>262144)code('INSTALLED_RECOVERY_PACKET_UNSAFE');
  const packetBytes=fs.readFileSync(installedRecoveryPacket);
  const gitBlob=createHash('sha1').update(Buffer.from('blob '+packetBytes.length+'\0')).update(packetBytes).digest('hex');
  if(gitBlob!==installedRecoveryPacketBlob)code('INSTALLED_RECOVERY_PACKET_SOURCE_DRIFT');
  const before={schema:'ZGMINI_WATCHDOG_INSTALLED_RECOVERY_V1',requestId:request.requestId,
   issueNumber,recoveryRequestId:installedRecoveryId,approvalManifestSha256:rawSha,
   status:'RUNNING',phase:'OPERATOR_PACKET_STARTED',at:new Date().toISOString()};
  fs.writeFileSync(claimFile,JSON.stringify(before)+'\\n',{flag:'wx',mode:0o600});
  const childResult=await new Promise(resolve=>{
   const child=spawn(node,[installedRecoveryPacket,'--once'],{cwd:'E:/ZGmini/projects/zgmini-pc-control',
    windowsHide:true,stdio:['ignore','pipe','ignore']});
   let output='',overflow=false;
   child.stdout.on('data',chunk=>{if(output.length+chunk.length>16384)overflow=true;else output+=chunk.toString('utf8');});
   child.once('error',()=>resolve({status:'UNKNOWN',code:'INSTALLED_RECOVERY_CHILD_START_UNKNOWN'}));
   child.once('close',exitCode=>{
    if(overflow||exitCode!==0)return resolve({status:'UNKNOWN',code:'INSTALLED_RECOVERY_CHILD_OUTCOME_UNKNOWN'});
    try{const value=JSON.parse(output.trim().split(/\r?\n/).at(-1));
     if(value.status!=='RECOVERED_INSTALLED_STATE'||value.code!=='OPERATOR_ARCHIVE_READBACK_VERIFIED')
      return resolve({status:'UNKNOWN',code:'INSTALLED_RECOVERY_CHILD_RESULT_INVALID'});
     const reportFile=path.join(process.env.TEMP??'','ZGMINI_W04_4938_RECOVERY_ONCE_V1.txt');
     const reportStat=fs.lstatSync(reportFile);
     if(!reportStat.isFile()||reportStat.isSymbolicLink()||reportStat.nlink!==1||reportStat.size>16384)
      return resolve({status:'UNKNOWN',code:'INSTALLED_RECOVERY_REPORT_FILE_UNTRUSTED'});
     const report=validateInstalledRecoveryReport(fs.readFileSync(reportFile,'utf8'));
     const archiveResult=inspectInstalledRecoveryCompletion(approval);
     if(report.status!=='RECOVERED_INSTALLED_STATE'||!archiveResult)return resolve({status:'UNKNOWN',code:'INSTALLED_RECOVERY_ARCHIVE_READBACK_MISSING'});
     resolve({status:'RECOVERED_INSTALLED_STATE',code:'INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN'});
    }catch{resolve({status:'UNKNOWN',code:'INSTALLED_RECOVERY_RESULT_UNVERIFIED'});}
   });
  });
  const terminal={...before,status:childResult.status,code:childResult.code,
   reportVerified:childResult.status==='RECOVERED_INSTALLED_STATE',at:new Date().toISOString()};
  const temp=claimFile+'.tmp';fs.writeFileSync(temp,JSON.stringify(terminal)+'\\n',{flag:'wx',mode:0o600});fs.renameSync(temp,claimFile);
  if(childResult.status!=='UNKNOWN')await postInstalledRecoveryReceipt(issueNumber,request.requestId,terminal);
 }catch(error){
  try{write(path.join(home,'INSTALLED_RECOVERY_STATUS.json'),{
   at:new Date().toISOString(),status:'BLOCKED',code:safeCode(error?.code??error?.message),
   issueNumber,executionRetried:false
  });}catch{}
 }finally{installedRecoveryPolling=false;}
}

let independentCasPolling=false;
 async function pollIndependentCas(){
  if(independentCasPolling||rotationRequested()||installed.independentCasPolicy?.scope!=='INDEPENDENT_CAS_READONLY_V1')return;
  independentCasPolling=true;
  try{
   const policy=installed.independentCasPolicy;
   if(!verifyIndependentCasBundleBeforeImport(policy)){
    write(path.join(home,'INDEPENDENT_CAS_STATUS.json'),{
     at:new Date().toISOString(),status:'BLOCKED',
     code:'INDEPENDENT_CAS_BUNDLE_UNVERIFIED',executionAuthorized:false
    });
    return;
   }
   const {pollIndependentCasReadOnly,publishIndependentWriterReceipt}=await import(pathToFileURL(path.join(control,'tools/independent-cas-watchdog-runtime.mjs')).href);
   const result=await pollIndependentCasReadOnly({installed,isAlive:alive});
   // Batch polling already publishes each terminal Writer receipt. Do not
   // call the single-receipt publisher on a batch envelope or hide its results.
   const batch=Array.isArray(result.results);
   const reportTransfer=batch?'BATCH_HANDLED':await publishIndependentWriterReceipt(result);
   write(path.join(home,'INDEPENDENT_CAS_STATUS.json'),{
    at:new Date().toISOString(),status:result.status,code:result.code,
    executionAuthorized:false,issueNumber:result.issueNumber??null,
    requestId:result.requestId??null,reportTransfer,
    recoveryPlan:result.recoveryPlan??null,incident:result.incident??null,
    ...(batch?{
     requestResults:result.results.map(x=>({issueNumber:x.issueNumber??null,
      status:x.status,code:x.code??null,requestId:x.requestId??null})),
     rejectedRequests:result.rejected??[],
     counts:result.counts??null,
     publications:result.publications??[],
     incidents:result.incidents??[]
    }:{})
   });
  }catch{
   write(path.join(home,'INDEPENDENT_CAS_STATUS.json'),{
    at:new Date().toISOString(),status:'UNKNOWN',
    code:'INDEPENDENT_CAS_POLL_FAILED',executionAuthorized:false
   });
  }finally{independentCasPolling=false;}
 }
 let independentJobPolling=false;
 async function pollIndependentJobs(){
  if(independentJobPolling||rotationRequested()||installed.independentControllerPolicy?.enabled!==true)return;
  independentJobPolling=true;
  try{
   if(!verifyIndependentCasBundleBeforeImport(installed.independentCasPolicy))return;
   const {pollIndependentController}=await import(pathToFileURL(path.join(control,'tools/independent-cas-watchdog-runtime.mjs')).href);
   let runtimePolicy=installed;
   if(installed.recoveryLane){
    try{
     const file=path.join(home,'independent-recovery-lane.mjs');
     const s=fs.lstatSync(file);
     if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||sha(fs.readFileSync(file))!==installed.recoveryLane.sha256)
      throw Error('RECOVERY_LANE_SOURCE_DRIFT');
     const {resolveRecoveryRuntimePolicy}=await import(pathToFileURL(file).href);
     runtimePolicy=await resolveRecoveryRuntimePolicy(installed);
    }catch{/* Keep exact prior pins; do not suppress unrelated Watchdog lanes. */}
   }
   const result=await pollIndependentController({installed:runtimePolicy});
   write(path.join(home,'INDEPENDENT_CONTROLLER_STATUS.json'),{
    at:new Date().toISOString(),status:result.status,code:result.code,
    issueNumber:result.issueNumber??null,grade:result.grade??null,
    ...(result.isolatedIssues?.length?{isolatedIssues:result.isolatedIssues}:{}),
    executionRoute:'INDEPENDENT_WATCHDOG',supportedGrades:['A','B','C']});
  }catch{write(path.join(home,'INDEPENDENT_CONTROLLER_STATUS.json'),{
   at:new Date().toISOString(),status:'UNKNOWN',code:'INDEPENDENT_CONTROLLER_POLL_FAILED'});}
  finally{independentJobPolling=false;}
 }
 // This lane is rooted in the Watchdog installation, not Controller bundles,
 // maintenance admission versions or the controller-install exclusion lease.
 let recoveryChild=null,recoveryFailures=0,nextRecoveryStart=0;
 function ensureRecoveryLane(){
  if(recoveryChild||!installed.recoveryLane||rotationRequested()||Date.now()<nextRecoveryStart)return;
  try{
   const p=installed.recoveryLane,file=path.join(home,'independent-recovery-lane.mjs');
   if(p.schema!=='ZGMINI_INDEPENDENT_RECOVERY_LANE_V1'||
    !/^[a-f0-9]{40}$/.test(p.sourceSha??'')||!/^[a-f0-9]{64}$/.test(p.sha256??''))
    throw Error('RECOVERY_LANE_POLICY_UNVERIFIED');
   const stat=fs.lstatSync(file);
   if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||sha(fs.readFileSync(file))!==p.sha256)
    throw Error('RECOVERY_LANE_SOURCE_DRIFT');
   const child=spawn(node,[file,'--poll'],{cwd:home,windowsHide:true,stdio:['ignore','ignore','ignore','ipc']});
   recoveryChild=child;
   child.on('message',message=>{
    if(message?.type==='RECOVERY_LANE_READY'&&message.pid===child.pid&&message.sourceSha===p.sourceSha)recoveryFailures=0;
   });
   child.on('exit',()=>{
    if(recoveryChild===child)recoveryChild=null;
    nextRecoveryStart=Date.now()+Math.min(60000,1000*2**Math.min(++recoveryFailures,6));
   });
   child.on('error',()=>{if(recoveryChild===child)recoveryChild=null;nextRecoveryStart=Date.now()+30000;});
   child.send({type:'START_RECOVERY_LANE',watchdogPid:process.pid,nonce,sourceSha:p.sourceSha});
  }catch(error){
   write(path.join(home,'INDEPENDENT_RECOVERY_STATUS.json'),{
    at:new Date().toISOString(),status:'UNKNOWN',code:/^[A-Z0-9_]+$/.test(error?.message??'')?error.message:'INDEPENDENT_RECOVERY_LANE_START_FAILED'});
   nextRecoveryStart=Date.now()+30000;
  }
 }
 function rotateRecoveryWatchdog(){
  if(!rotationRequested()||handoffActive||independentJobPolling||independentCasPolling||installedRecoveryPolling)return;
  try{
   const file=path.join(home,'RECOVERY_LANE_ROTATE.json'),request=read(file),current=read(path.join(home,'INSTALL.json'));
   if(request.pid!==process.pid||request.nonce!==nonce||!Number.isSafeInteger(request.installerPid)||alive(request.installerPid)!==true||
    current.recoveryLane?.sourceSha!==request.sourceSha||sha(fs.readFileSync(path.join(home,'runner-watchdog.mjs')))!==current.sha256||
    sha(fs.readFileSync(path.join(home,'independent-recovery-lane.mjs')))!==current.recoveryLane.sha256)return;
   const activeRecovery=path.join(maintenance,'leases/controller-recovery/owner.json');
   if(fs.existsSync(activeRecovery)&&alive(read(activeRecovery).pid)!==false)return;
   fs.renameSync(file,path.join(home,'archives','recovery-rotation-'+Date.now()+'-'+randomUUID()+'.json'));
   process.exit(10); // Existing Guardian treats cooperative rotation as non-failure.
  }catch{/* Unknown marker never grants a stop or permission change. */}
 }
 ensureRecoveryLane();setInterval(ensureRecoveryLane,5000);setInterval(rotateRecoveryWatchdog,1000);
 ensureStandby();await tick();setInterval(()=>{ensureStandby();void tick();},15000);
 void pollHandoff();setInterval(()=>{void pollHandoff();},60000);
 void pollIndependentJobs();setInterval(()=>{void pollIndependentJobs();},15000);
 void pollIndependentCas();setInterval(()=>{void pollIndependentCas();},60000);
 // Observer has its own in-flight guard and status file. No shared admission
 // predicate, lock, rotation wait or retry budget is changed. Installed
 // policy must explicitly enable the fixed recovery effect; legacy installs
 // retain their existing behavior.
 let observerPolling=false,observerNextAt=0;
 async function pollObserver(){
  if(observerPolling||rotationRequested()||installed.observerRecovery?.enabled!==true||
     installed.observerRecovery?.workflowId!==420165650||Date.now()<observerNextAt)return;
  observerPolling=true;
  observerNextAt=Date.now()+300000;
  try{
   const journal=createObserverRecoveryJournal(home);
   const io=createObserverGithubIo({journal});
   // Reconcile existing durable requests before acquiring a fresh inventory.
   const snapshot=journal.read()?undefined:await io.readSnapshot();
   const result=await recoverObserverOnce({snapshot,journal,io});
   write(path.join(home,'OBSERVER_RECOVERY_STATUS.json'),{at:new Date().toISOString(),...result});
  }catch{
   try{write(path.join(home,'OBSERVER_RECOVERY_STATUS.json'),{at:new Date().toISOString(),status:'NO_ACTION',code:'OBSERVER_POLL_UNVERIFIED'});}catch{}
  }finally{observerPolling=false;}
 }
 void pollIndependentInstalledRecovery();void pollObserver();
 setInterval(()=>{void pollIndependentInstalledRecovery();void pollObserver();},60000);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{process.exitCode=1;});
