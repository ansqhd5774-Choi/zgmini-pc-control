// Fixed read-only Native observer. No Issue paths/commands, DB or provider calls.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {projectVerifiedReleaseInventory} from './native-release-inventory-readonly.mjs';
const HOME='E:/ZGmini/data/pc-writer',PROJECTS='E:/ZGmini/projects',NODE='E:/ZGmini/runtime/node.exe',ENTRY=HOME+'/core-release-entry.mjs';
const own=fileURLToPath(import.meta.url),SHA=/^[a-f0-9]{40}$/,HASH=/^[a-f0-9]{64}$/,UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const proofNames=['core-cycle-id.mjs','core-origin-runtime.mjs','core-origin-wmi.mjs'];
const identityNames=['local-cycle.mjs','collect-local.mjs','run-local.mjs','collection-events.mjs',...proofNames];
const observedSourceFiles=['lib/diagnostic-layer/asset-bubble-r10-raw-evidence-r1.mjs','worker/asset-bubble-r10-raw-r1.mjs','lib/release-calendar.mjs','scripts/pc-writer/release-calendar.mjs','scripts/pc-writer/earnings-api-local.mjs'];
export const CORE_2258_NATIVE_PREIMAGE_PATHS=Object.freeze([
 'lib/market-score/earnings-e1-r5-cfo-survey-r1.mjs',
 'lib/market-score/earnings-e1-r5-fiscal-inputs.mjs',
 'lib/market-score/earnings-e1-r5-fiscal-reuse-2258.mjs',
 'lib/market-score/earnings-e1-r5-forward-r2.mjs',
 'lib/market-score/earnings-e1-r5-guidance-native-2258.mjs',
 'lib/market-score/earnings-e1-r5-input-contract.mjs',
 'lib/market-score/earnings-e1-r5-observation-series.mjs',
 'lib/market-score/earnings-e1-r5-production-domain.mjs',
 'lib/market-score/earnings-e1-r5-raw.mjs',
 'lib/market-score/earnings-e1-r5-reference-history.mjs',
 'lib/market-score/earnings-e1-r5-trend.mjs',
 'lib/market-score/earnings-e1-r5-guidance-r2.mjs',
 'lib/market-score/earnings-e1-r5.mjs',
 'scripts/pc-writer/core-release-native.mjs',
 'scripts/pc-writer/earnings-r5-guidance-reuse-2258.mjs',
 'scripts/pc-writer/earnings-r5-production-cycle-r1.mjs',
 'scripts/pc-writer/earnings-r5-production-forward.mjs',
 'scripts/pc-writer/earnings-r5-production-source-helpers.mjs',
 'scripts/pc-writer/earnings-r5-reference-cache-store.mjs',
 'scripts/pc-writer/earnings-r5-reference-cache.mjs',
 'scripts/pc-writer/earnings-r5-reference-corpus.mjs',
 'scripts/pc-writer/earnings-r5-reference-cycle-2258.mjs',
 'scripts/pc-writer/earnings-r5-reference-executor-2258.mjs',
 'scripts/pc-writer/earnings-r5-reference-forward-2258.mjs',
 'scripts/pc-writer/earnings-r5-reference-identity-2258.mjs',
 'scripts/pc-writer/earnings-r5-reference-native-supervisor-2258.mjs',
 'scripts/pc-writer/earnings-r5-reference-refresh-2258.mjs',
 'scripts/pc-writer/earnings-r5-reference-research-2258.mjs',
 'scripts/pc-writer/earnings-r5-sec-history-backfill.mjs',
 'scripts/pc-writer/earnings-r5-sec-history-backfill-r3.mjs',
 'scripts/pc-writer/earnings-r5-forward-prospective-cycle-r1.mjs',
]);
export function projectCore2258ManifestPreimage({manifest,descriptor,verifiedManifestSha256=null,completeManifestVerified=false,lstat=fs.lstatSync}={}){
 const unknown=code=>({status:'STATE_UNKNOWN',code,manifestInventoryVerified:false,
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false});
 if(completeManifestVerified!==true)return unknown('NATIVE_CORE_MANIFEST_FULL_VERIFICATION_MISSING');
 if(!HASH.test(verifiedManifestSha256??'')||verifiedManifestSha256!==descriptor?.manifestSha256)
  return unknown('NATIVE_CORE_MANIFEST_VERIFIED_DIGEST_MISMATCH');
 if(!manifest||manifest.schema!=='ZGMINI_NATIVE_CORE_RELEASE_V1'||
  !SHA.test(manifest.source??'')||!UUID.test(manifest.requestId??'')||
  descriptor?.source!==manifest.source||descriptor?.requestId!==manifest.requestId||
  !HASH.test(descriptor?.manifestSha256??'')||!HASH.test(manifest.closureSha256??'')||
  norm(manifest.root)!==norm(PROJECTS+'/core-releases/'+manifest.source)||
  !manifest.launcherBinding||!HASH.test(manifest.launcherBinding.taskSha256??'')||
  !Array.isArray(manifest.files)||manifest.files.length<1||manifest.files.length>100000)
  return unknown('NATIVE_CORE_MANIFEST_IDENTITY_INVALID');
 const matches=new Map();
 for(const item of manifest.files){
  if(!item||typeof item.path!=='string')return unknown('NATIVE_CORE_MANIFEST_ENTRY_INVALID');
  if(CORE_2258_NATIVE_PREIMAGE_PATHS.includes(item.path)){
   const rows=matches.get(item.path)??[];rows.push(item);matches.set(item.path,rows);
  }
 }
 const files=[];
 for(const relative of CORE_2258_NATIVE_PREIMAGE_PATHS){
  const rows=matches.get(relative)??[];
  if(rows.length>1)return unknown('NATIVE_CORE_MANIFEST_TARGET_DUPLICATE');
  if(rows.length===1){
   const item=rows[0];
   if(!HASH.test(item.sha256??'')||!Number.isSafeInteger(item.size)||item.size<1)
    return unknown('NATIVE_CORE_MANIFEST_TARGET_ENTRY_INVALID');
   files.push({path:relative,state:'PRESENT',sha256:item.sha256,size:item.size});
   continue;
  }
  const target=path.win32.join(manifest.root,...relative.split('/'));
  try{
   const stat=lstat(target);
   if(stat)return unknown('NATIVE_CORE_MANIFEST_UNPINNED_TARGET_PRESENT');
  }catch(error){
   if(error?.code!=='ENOENT')return unknown('NATIVE_CORE_MANIFEST_TARGET_ABSENCE_UNVERIFIED');
  }
  files.push({path:relative,state:'ABSENT'});
 }
 const result={status:'PASS',code:'NATIVE_CORE_MANIFEST_PREIMAGE_VERIFIED',
  sourceSha:manifest.source,requestId:descriptor.requestId,
  manifestSha256:descriptor.manifestSha256,closureSha256:manifest.closureSha256,
  taskDefinitionSha256:manifest.launcherBinding.taskSha256,
  manifestFileCount:manifest.files.length,manifestInventoryVerified:true,files,
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
 if(Buffer.byteLength(JSON.stringify(result),'utf8')>8192)
  return unknown('NATIVE_CORE_MANIFEST_PREIMAGE_REPORT_TOO_LARGE');
 return result;
}
const digest=b=>createHash('sha256').update(b).digest('hex'),norm=p=>path.win32.normalize(p).toLowerCase();
const need=(x,c)=>{if(!x)throw Object.assign(Error(c),{code:c});};
const effects={operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
const unavailable=code=>({status:'STATE_UNKNOWN',code,...effects});
const safeStatus=x=>typeof x==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(x)?x:null;
const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?x:null;
function bytes(file,max=2_000_000,root=HOME){const r=readFixedReadonlyBytes(file,{verifiedRoot:root,minBytes:2,maxBytes:max});need(r.ok,'NATIVE_CORE_FIXED_FILE_UNVERIFIED');return r.bytes;}
function optional(file,max){try{return bytes(file,max)}catch(e){if(!fs.existsSync(file))return null;throw e;}}
function descriptor(d){need(d&&SHA.test(d.source??'')&&UUID.test(d.requestId??'')&&HASH.test(d.manifestSha256??''),'NATIVE_CORE_DESCRIPTOR_INVALID');return d;}
function manifest(d){descriptor(d);const raw=bytes(HOME+'/writer-b-install-once/'+d.requestId+'/core-runtime.json',32*1024*1024),m=JSON.parse(raw);need(digest(raw)===d.manifestSha256&&m.schema==='ZGMINI_NATIVE_CORE_RELEASE_V1'&&m.requestId===d.requestId&&m.source===d.source&&norm(m.root)===norm(PROJECTS+'/core-releases/'+d.source),'NATIVE_CORE_MANIFEST_INVALID');return m;}
function committedSelection(d){const id=d.activationId??d.requestId;need(UUID.test(id),'NATIVE_CORE_SELECTION_INVALID');const rows=bytes(HOME+'/writer-b-install-once/'+id+'/journal.jsonl',128*1024).toString('utf8').trim().split('\n').map(JSON.parse),intent=rows.findLastIndex(r=>r.phase==='NATIVE_ACTIVATION_INTENT');need(intent>=0&&rows.slice(intent+1).some(r=>r.phase==='FINALIZED')&&!rows.slice(intent+1).some(r=>r.phase==='RECOVERY_REQUIRED'),'NATIVE_CORE_SELECTION_NOT_COMMITTED');const s=rows[intent].selector;need(s?.source===d.source&&s.requestId===d.requestId&&s.manifestSha256===d.manifestSha256&&(d.activationId===undefined||s.activationId===d.activationId),'NATIVE_CORE_SELECTION_JOURNAL_MISMATCH');}
function rootsProtected(){const script="$ErrorActionPreference='Stop';$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;$mask=[int]([Security.AccessControl.FileSystemRights]::Write -bor [Security.AccessControl.FileSystemRights]::Delete -bor [Security.AccessControl.FileSystemRights]::DeleteSubdirectoriesAndFiles -bor [Security.AccessControl.FileSystemRights]::ChangePermissions -bor [Security.AccessControl.FileSystemRights]::TakeOwnership);foreach($p in @('E:\\ZGmini\\data\\pc-writer','E:\\ZGmini\\projects\\core-releases')){$a=[System.IO.Directory]::GetAccessControl($p);if($a.GetOwner([Security.Principal.SecurityIdentifier]).Value -notin @($sid,'S-1-5-18')){throw 'OWNER'};foreach($r in $a.Access){if($r.AccessControlType -eq 'Allow' -and (([int]$r.FileSystemRights -band $mask) -ne 0) -and $r.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -notin @($sid,'S-1-5-18')){throw 'ACL'}}};'VERIFIED'";need(execFileSync('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,encoding:'utf8',timeout:10000,stdio:['ignore','pipe','ignore']}).trim()==='VERIFIED','NATIVE_CORE_ROOT_PROTECTION_UNVERIFIED');}
// Authenticate the original installation and the currently committed selection separately.
// A changed cadence must be the only decoded XML difference and must match the selected manifest.
export function assertNativeTaskBinding({original,selected,baselineTaskBytes,taskBytes,leafBytes}){
 need(original&&HASH.test(original.taskSha256??'')&&HASH.test(original.afterSha256??'')&&typeof original.leaf==='string','NATIVE_CORE_TASK_BINDING_INVALID');
 need(digest(leafBytes)===original.afterSha256,'NATIVE_CORE_LAUNCHER_LEAF_CHANGED');
 const current=digest(taskBytes);
 if(selected){
  const bindingComparison={launcherLeafMatches:selected.leaf===original.leaf,launcherDigestMatches:selected.afterSha256===original.afterSha256,selectedTaskDigestMatches:selected.taskSha256===current};
  if(!Object.values(bindingComparison).every(Boolean)){
   const e=Object.assign(new Error('NATIVE_CORE_SELECTED_TASK_BINDING_CHANGED'),{code:'NATIVE_CORE_SELECTED_TASK_BINDING_CHANGED',bindingComparison});
   throw e;
  }
 }
 if(current===original.taskSha256)return;
 need(selected&&Buffer.isBuffer(baselineTaskBytes)&&digest(baselineTaskBytes)===original.taskSha256,'NATIVE_CORE_TASK_BASELINE_UNVERIFIED');
 const mask=raw=>{
  if(!Buffer.isBuffer(raw)||raw.length<64||raw.length>131072)return null;
  let xml;
  if(raw[0]===255&&raw[1]===254){if((raw.length-2)%2)return null;xml=raw.subarray(2).toString('utf16le');}
  else if(raw[0]===60&&raw[1]===0){if(raw.length%2)return null;xml=raw.toString('utf16le');}
  else if(raw[0]===254&&raw[1]===255)return null;
  else {const b=raw[0]===239&&raw[1]===187&&raw[2]===191?raw.subarray(3):raw;xml=b.toString('utf8');if(!Buffer.from(xml,'utf8').equals(b))return null;}
  if(!/^\s*<\?xml|^\s*<Task\b/.test(xml))return null;
  const infos=[...xml.matchAll(/<RegistrationInfo>([\s\S]*?)<\/RegistrationInfo>/g)];
  if(infos.length>1)return null;
  if(infos.length===1){
   const info=infos[0],children=[...info[1].matchAll(/<([A-Za-z][A-Za-z0-9]*)>[^<]*<\/\1>/g)];
   const known=new Set(['Date','Author','Version','Description','Documentation','URI','SecurityDescriptor','Source']);
   if(children.some(c=>!known.has(c[1]))||new Set(children.map(c=>c[1])).size!==children.length||
    info[1].replace(/<([A-Za-z][A-Za-z0-9]*)>[^<]*<\/\1>/g,'').trim()!=='')return null;
   const canonical='<RegistrationInfo>'+children.filter(c=>c[1]!=='Author').map(c=>c[0]).join('')+'</RegistrationInfo>';
   xml=xml.slice(0,info.index)+canonical+xml.slice(info.index+info[0].length);
  }
  const triggers=[...xml.matchAll(/<Triggers>[\s\S]*?<\/Triggers>/g)],matches=[...xml.matchAll(/(<Repetition>\s*<Interval>)(P[0-9DTHMS.]+)(<\/Interval>)/g)];
  if(triggers.length!==1||matches.length!==1)return null;
  const m=matches[0],t=triggers[0],i=m.index+m[1].length;
  if(m[2].length>64||m.index<t.index||m.index+m[0].length>t.index+t[0].length)return null;
  return xml.slice(0,i)+'__OBSERVED_REPETITION_INTERVAL__'+xml.slice(i+m[2].length);
 };
 const before=mask(baselineTaskBytes),after=mask(taskBytes);
 need(before!==null&&before===after,'NATIVE_CORE_TASK_NON_CADENCE_DRIFT');
}
export function classifyNativeCompleted(cycle,identity){
 const fail=code=>({status:'UNVERIFIED',code,lineageVerified:false,allBusinessDataVerified:false,processExitTimeVerified:false});
 const pin=cycle?.coreReleaseExecution,link=cycle?.coreResultLineage,id=cycle?.coreCycleId;
 if(pin?.schema!=='ZGMINI_CORE_RELEASE_EXECUTION_V1'||identity?.status!=='VERIFIED'||!UUID.test(id??'')||!UUID.test(pin.runId??'')||pin.nativeOriginVerified!==true||cycle.lane!=='core')return fail('NATIVE_CORE_COMPLETED_ORIGIN_UNVERIFIED');
 if(cycle.coreCheckoutSourceSha!==identity.sourceSha||pin.coreRelease?.source!==identity.sourceSha||link?.status!=='VERIFIED'||link.coreCycleId!==id||link.collection?.coreCycleId!==id||link.writer?.coreCycleId!==id||link.writer?.source!==identity.sourceSha)return fail('NATIVE_CORE_COMPLETED_CYCLE_SOURCE_MISMATCH');
 if(!Number.isSafeInteger(pin.pid)||!Number.isSafeInteger(pin.launcherPid)||cycle.coreProcessPid!==pin.pid||cycle.coreParentPid!==pin.launcherPid||!Number.isSafeInteger(cycle.coreNodeCreatedAtMs)||!Number.isSafeInteger(pin.createdAtMs)||Math.abs(cycle.coreNodeCreatedAtMs-pin.createdAtMs)>1000||cycle.coreOriginEvidence!=='TASK_ENGINE_WMI_CAPTURED_AT_START'||cycle.coreOriginCode!=='CORE_TASK_ENGINE_CAPTURED_AT_START')return fail('NATIVE_CORE_COMPLETED_PROCESS_MISMATCH');
 const start=Date.parse(cycle.coreCycleStartedAt),end=Date.parse(cycle.at),ca=Date.parse(link.collection.at),wa=Date.parse(link.writer.at);
 if(![start,end,ca,wa].every(Number.isFinite)||start>end||ca<start||wa<ca||wa>end||Math.abs(start-pin.createdAtMs)>30000)return fail('NATIVE_CORE_COMPLETED_TIME_MISMATCH');
 const files=new Map(identity.files.map(f=>[f.path,f.sha256]));if(files.get('scripts/pc-writer/local-cycle.mjs')!==cycle.coreEntrypointSha256||proofNames.some(n=>files.get('scripts/pc-writer/'+n)!==cycle.coreProofFileSha256?.[n]))return fail('NATIVE_CORE_COMPLETED_PRODUCER_MISMATCH');
 return {status:'VERIFIED',code:'NATIVE_CORE_COMPLETED_LINEAGE_VERIFIED',lineageVerified:true,sourceSha:identity.sourceSha,manifestSha256:identity.manifestSha256,coreCycleId:id,nativeRunId:pin.runId,pid:pin.pid,createdAtMs:pin.createdAtMs,startedAt:cycle.coreCycleStartedAt,finalReportAt:cycle.at,processExitAt:null,processExitTimeVerified:false,collectionStatus:safeStatus(link.collection.status),writerStatus:safeStatus(link.writer.status),cycleStatus:safeStatus(cycle.status),collectionExit:cycle.collectionExit,publicationExit:cycle.publicationExit,allBusinessDataVerified:link.allBusinessDataVerified===true&&cycle.collectionExit===0&&cycle.publicationExit===0};
}
export async function inspectNativeCoreReadonly({includeInventory=false}={}){
 if(process.platform!=='win32')return {nativeCore:unavailable('NATIVE_CORE_WINDOWS_REQUIRED'),identities:{}};
 try{
  const configBytes=bytes(HOME+'/config.json',65536),cfg=JSON.parse(configBytes),lockBytes=optional(HOME+'/local-cycle.lock',8192),lock=lockBytes?JSON.parse(lockBytes):null,completedBytes=optional(HOME+'/local-core-completed-last-run.json',2_000_000),completed=completedBytes?JSON.parse(completedBytes):null;
  if(!cfg.coreRelease&&!cfg.coreReleaseInstall&&!lock?.coreRelease)return {nativeCore:{status:'PASS',mode:'LEGACY',code:'NATIVE_CORE_NOT_SELECTED',...effects},identities:{}};
  rootsProtected();const install=descriptor(cfg.coreReleaseInstall??cfg.coreRelease),im=manifest(install);committedSelection(install);
  const queryTask=()=>execFileSync('C:/Windows/System32/schtasks.exe',['/Query','/TN','ZGMINI-PC-Local-Core','/XML'],{windowsHide:true,encoding:null,timeout:10000,maxBuffer:131072,stdio:['ignore','pipe','ignore']});
  const taskBytes=queryTask(),selectedManifest=cfg.coreRelease?manifest(cfg.coreRelease):null;
  if(cfg.coreRelease)committedSelection(cfg.coreRelease);
  const baselineTaskBytes=digest(taskBytes)===im.launcherBinding?.taskSha256?null:bytes(HOME+'/writer-b-install-once/'+install.requestId+'/task.original.xml',131072);
  const leafBytes=bytes(im.launcherBinding.leaf,131072);
  assertNativeTaskBinding({original:im.launcherBinding,selected:selectedManifest?.launcherBinding,baselineTaskBytes,taskBytes,leafBytes});
  const entry=bytes(ENTRY,128*1024);need(HASH.test(im.nativeEntrySha256??'')&&digest(entry)===im.nativeEntrySha256,'NATIVE_CORE_KERNEL_BYTES_MISMATCH');
  const git='C:/Program Files/Git/cmd/git.exe',blob=execFileSync(git,['--no-optional-locks','-C',im.root,'cat-file','blob',im.source+':scripts/pc-writer/core-release-native.mjs'],{windowsHide:true,timeout:5000,maxBuffer:128*1024,stdio:['ignore','pipe','ignore']});need(digest(blob)===digest(entry),'NATIVE_CORE_KERNEL_GIT_MISMATCH');
  const kernel=await import(pathToFileURL(ENTRY).href+'#'+digest(entry));kernel.assertNativeRootAcl();
  const identities={},manifests=new Map();let selectedReleaseInventory=null;const identify=d=>{descriptor(d);committedSelection(d);const key=d.source+':'+d.manifestSha256;if(manifests.has(key))return manifests.get(key);const m=kernel.readNativeRelease(d,{verifyFiles:true});need(kernel.coreConfigIdentity(cfg)===m.executionConfigSha256&&process.version===m.nodeVersion,'NATIVE_CORE_LIVE_BINDING_CHANGED');const stamp=(()=>{const s=fs.statSync(NODE,{bigint:true});return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].map(String).join(':')})();need(stamp===m.nodeStamp,'NATIVE_CORE_NODE_IDENTITY_CHANGED');const selectedFiles=identityNames.map(n=>{const p='scripts/pc-writer/'+n,f=m.files.find(f=>f.path===p);need(f,'NATIVE_CORE_PRODUCER_FILE_MISSING');return {path:p,sha256:f.sha256}});const manifestPreimage=projectCore2258ManifestPreimage({manifest:m,descriptor:d,verifiedManifestSha256:d.manifestSha256,completeManifestVerified:true});
   if(includeInventory&&cfg.coreRelease&&d.source===cfg.coreRelease.source&&d.requestId===cfg.coreRelease.requestId&&d.manifestSha256===cfg.coreRelease.manifestSha256){
    selectedReleaseInventory=projectVerifiedReleaseInventory({manifest:m,descriptor:d,
     verifiedManifestSha256:d.manifestSha256,completeManifestVerified:true});
   }
   const identity={status:'VERIFIED',sourceSha:m.source,approvedSourceSha:m.source,manifestSha256:d.manifestSha256,taskDefinitionSha256:m.launcherBinding.taskSha256,approvalKind:'NATIVE_EXECUTION_MANIFEST',files:selectedFiles,manifestPreimage};for(const p of observedSourceFiles){const f=m.files.find(f=>f.path===p);if(f)identity.files.push({path:p,sha256:f.sha256});}identities[m.source]=identity;manifests.set(key,identity);return identity;};
  const selected=cfg.coreRelease?identify(cfg.coreRelease):null;
  const selectedManifestPreimage=selected?.manifestPreimage??{status:'STATE_UNKNOWN',code:'NATIVE_CORE_SELECTED_MANIFEST_NOT_AVAILABLE',manifestInventoryVerified:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
  let activeIdentity=null,activeError=null;try{if(lock?.coreRelease)activeIdentity=identify(lock.coreRelease)}catch(e){activeError=e.code??'NATIVE_CORE_ACTIVE_MANIFEST_UNVERIFIED';}
  let completedResult={status:'UNVERIFIED',code:'NATIVE_CORE_COMPLETED_RECEIPT_NOT_AVAILABLE',lineageVerified:false,allBusinessDataVerified:false};if(completed)try{const i=identify(completed.coreReleaseExecution?.coreRelease);completedResult=classifyNativeCompleted(completed,i)}catch(e){completedResult={...completedResult,code:e.code??'NATIVE_CORE_COMPLETED_MANIFEST_UNVERIFIED'};}
  const {inspectCoreRuntimeSource}=await import('./core-runtime-source-readonly.mjs');const runtime=inspectCoreRuntimeSource({sourceIdentity:root=>identities[path.win32.basename(root)]??{status:'UNVERIFIED',code:'NATIVE_CORE_EXECUTION_MANIFEST_UNAVAILABLE'}});
  let active={status:lock?.coreRelease?'UNVERIFIED':lock?'OTHER_LANE':'IDLE',verified:false,code:activeError??runtime.code};
  if(lock?.coreRelease&&activeIdentity&&runtime.status==='PASS'&&runtime.lockOwner?.status==='VERIFIED_ACTIVE_CORE'&&runtime.sourceIdentity?.sourceSha===lock.coreRelease.source)active={status:'VERIFIED',verified:true,sourceSha:lock.coreRelease.source,manifestSha256:lock.coreRelease.manifestSha256,pid:lock.pid,createdAtMs:lock.createdAtMs,nativeRunId:lock.runId,taskOriginVerified:true};
  need(digest(bytes(ENTRY,128*1024))===digest(entry),'NATIVE_CORE_KERNEL_CHANGED_DURING_READ');need(bytes(im.launcherBinding.leaf,131072).equals(leafBytes),'NATIVE_CORE_LAUNCHER_LEAF_CHANGED');need(queryTask().equals(taskBytes),'NATIVE_CORE_TASK_CHANGED_DURING_READ');if(baselineTaskBytes)need(bytes(HOME+'/writer-b-install-once/'+install.requestId+'/task.original.xml',131072).equals(baselineTaskBytes),'NATIVE_CORE_TASK_BASELINE_CHANGED_DURING_READ');
  need(bytes(HOME+'/config.json',65536).equals(configBytes),'NATIVE_CORE_CONFIG_CHANGED_DURING_READ');const afterLock=optional(HOME+'/local-cycle.lock',8192);need((!lockBytes&&!afterLock)||lockBytes&&afterLock&&lockBytes.equals(afterLock),'NATIVE_CORE_OWNER_CHANGED_DURING_READ');if(completedBytes)need(bytes(HOME+'/local-core-completed-last-run.json',2_000_000).equals(completedBytes),'NATIVE_CORE_COMPLETED_CHANGED_DURING_READ');
  return {nativeCore:{status:active.status==='UNVERIFIED'?'STATE_UNKNOWN':'PASS',code:active.status==='UNVERIFIED'?'NATIVE_CORE_ACTIVE_UNVERIFIED':'NATIVE_CORE_OBSERVED',mode:cfg.coreRelease?'NATIVE':'LEGACY_WITH_NATIVE_HISTORY',legacySourceSha:SHA.test(cfg.source??'')?cfg.source:null,selected:selected?{status:'VERIFIED',sourceSha:selected.sourceSha,manifestSha256:selected.manifestSha256,taskDefinitionSha256:selected.taskDefinitionSha256,requestId:cfg.coreRelease.requestId,activationId:cfg.coreRelease.activationId}:null,active,selectedDiffersFromActive:!!selected&&active.verified&&selected.sourceSha!==active.sourceSha,completed:completedResult,policyEnabled:cfg.enabled===true,...effects},identities,selectedManifestPreimage,...(includeInventory?{selectedReleaseInventory:selectedReleaseInventory??unavailable('NATIVE_CORE_SELECTED_INVENTORY_UNAVAILABLE')}:{})};
 }catch(e){const nativeCore=unavailable(/^NATIVE_CORE_[A-Z0-9_]+$/.test(e.code??'')?e.code:'NATIVE_CORE_OBSERVATION_UNAVAILABLE');if(e.code==='NATIVE_CORE_SELECTED_TASK_BINDING_CHANGED'&&e.bindingComparison){const b=e.bindingComparison;nativeCore.bindingComparison={launcherLeafMatches:b.launcherLeafMatches===true,launcherDigestMatches:b.launcherDigestMatches===true,selectedTaskDigestMatches:b.selectedTaskDigestMatches===true};}return {nativeCore,identities:{}};}
}
export function readNativeCoreSnapshotSync({includeInventory=false}={}){
 try{const env={...process.env};for(const k of Object.keys(env))if(k.startsWith('GIT_')||['NODE_OPTIONS','NODE_PATH'].includes(k))delete env[k];env.PATH='C:\\Program Files\\Git\\cmd;C:\\Windows\\System32;C:\\Windows\\System32\\WindowsPowerShell\\v1.0;E:\\ZGmini\\runtime';const r=spawnSync(NODE,[own,includeInventory?'--snapshot-inventory':'--snapshot'],{windowsHide:true,encoding:'utf8',timeout:35000,maxBuffer:includeInventory?18*1024*1024:2*1024*1024,env,stdio:['ignore','pipe','ignore']});need(r.status===0&&!r.error,'NATIVE_CORE_READER_UNAVAILABLE');return JSON.parse(r.stdout);}catch(e){return {nativeCore:unavailable(e.code??'NATIVE_CORE_READER_UNAVAILABLE'),identities:{}};}
}
export function readNativeSourceIdentitySync(root){const sha=path.win32.basename(root);if(!SHA.test(sha)||norm(root)!==norm(PROJECTS+'/core-releases/'+sha))return {status:'UNVERIFIED',code:'NATIVE_CORE_SOURCE_PATH_INVALID'};return readNativeCoreSnapshotSync().identities?.[sha]??{status:'UNVERIFIED',code:'NATIVE_CORE_SOURCE_IDENTITY_UNVERIFIED'};}
export function nativeCoreForDataRoot(dataRoot){return typeof dataRoot==='string'&&process.platform==='win32'&&norm(dataRoot)===norm('E:/ZGmini/data')?readNativeCoreSnapshotSync().nativeCore:null;}
// One fixed CLI scope, never an Issue-supplied path or command.
if(process.argv[1]&&norm(process.argv[1])===norm(own)&&['--snapshot','--snapshot-inventory'].includes(process.argv.slice(2).join(' ')))inspectNativeCoreReadonly({includeInventory:process.argv[2]==='--snapshot-inventory'}).then(r=>console.log(JSON.stringify(r))).catch(()=>{console.log(JSON.stringify({nativeCore:unavailable('NATIVE_CORE_OBSERVATION_UNAVAILABLE'),identities:{}}));process.exitCode=1;});

const HISTORICAL_2782=Object.freeze({source:'730aae2c51883ee28057cd67f7599ec10f725817',requestId:'bd3676e7-881d-463d-8fff-d5baf0a46023',manifestSha256:'d45f3eee74782e02b724899a0aa60d2b21507b2bafedce6e7dab483c400c27d6'});
// Historical identity is not a live execution authorization. No caller-supplied descriptor.
export async function inspectHistorical2782Readonly(){
 if(process.platform!=='win32')return {nativeCore:unavailable('NATIVE_CORE_WINDOWS_REQUIRED')};
 try{
  rootsProtected();
  const d=HISTORICAL_2782;
  manifest(d);committedSelection(d);
  const cfg=JSON.parse(bytes(HOME+'/config.json',65536));
  const install=descriptor(cfg.coreReleaseInstall??cfg.coreRelease),im=manifest(install);
  committedSelection(install);
  const entry=bytes(ENTRY,128*1024);
  need(HASH.test(im.nativeEntrySha256??'')&&digest(entry)===im.nativeEntrySha256,'NATIVE_CORE_KERNEL_BYTES_MISMATCH');
  const blob=execFileSync('C:/Program Files/Git/cmd/git.exe',['--no-optional-locks','-C',im.root,'cat-file','blob',im.source+':scripts/pc-writer/core-release-native.mjs'],{windowsHide:true,timeout:5000,maxBuffer:128*1024,stdio:['ignore','pipe','ignore']});
  need(digest(blob)===digest(entry),'NATIVE_CORE_KERNEL_GIT_MISMATCH');
  const kernel=await import(pathToFileURL(ENTRY).href+'#'+digest(entry));kernel.assertNativeRootAcl();
  const m=kernel.readNativeRelease(d,{verifyFiles:true});
  const inventory=projectVerifiedReleaseInventory({manifest:m,descriptor:d,verifiedManifestSha256:d.manifestSha256,completeManifestVerified:true});
  need(inventory.status==='PASS','NATIVE_CORE_HISTORICAL_INVENTORY_UNVERIFIED');
  manifest(d);committedSelection(d);
  need(bytes(ENTRY,128*1024).equals(entry),'NATIVE_CORE_KERNEL_CHANGED_DURING_READ');
  return {nativeCore:{status:'PASS',historical:{status:'VERIFIED',sourceSha:d.source,manifestSha256:d.manifestSha256,requestId:d.requestId}},historicalReleaseInventory:inventory};
 }catch{return {nativeCore:unavailable('NATIVE_CORE_HISTORICAL_UNVERIFIED')};}
}
export function readHistorical2782SnapshotSync(){
 try{
  const env={...process.env};for(const k of Object.keys(env))if(k.startsWith('GIT_')||['NODE_OPTIONS','NODE_PATH'].includes(k))delete env[k];
  env.PATH='C:\\Program Files\\Git\\cmd;C:\\Windows\\System32;C:\\Windows\\System32\\WindowsPowerShell\\v1.0;E:\\ZGmini\\runtime';
  const r=spawnSync(NODE,[own,'--historical-2782'],{windowsHide:true,encoding:'utf8',timeout:35000,maxBuffer:18*1024*1024,env,stdio:['ignore','pipe','ignore']});
  need(r.status===0&&!r.error,'NATIVE_CORE_READER_UNAVAILABLE');return JSON.parse(r.stdout);
 }catch{return {nativeCore:unavailable('NATIVE_CORE_HISTORICAL_UNVERIFIED')};}
}
if(process.argv[1]&&norm(process.argv[1])===norm(own)&&process.argv.slice(2).join(' ')==='--historical-2782')inspectHistorical2782Readonly().then(r=>console.log(JSON.stringify(r))).catch(()=>{process.exitCode=1;});
