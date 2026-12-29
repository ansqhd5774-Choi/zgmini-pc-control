// Shared, source-only Writer B authorization and file-scope contract.
// This module never executes a shell, opens a PC file or applies a change.
import {createHash} from 'node:crypto';
import {validateInsertions} from './insert-only-patch.mjs';

export const OPERATION='pc-writer-source-install';
export const ISSUE_TITLE='pc-writer-source-install';
export const ISSUE_LABEL='pc-writer-b-install';
// Long-deadline labels must independently match the exact approved B manifest.
export const EXTENDED_DRAIN_LABEL='pc-writer-b-extended-drain-2400';
export const DRAIN_1200_LABEL='pc-writer-b-extended-drain-1200';
export const REQUEST_SCHEMA='ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1';
export const APPROVAL_SCHEMA='ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1';
export const CONTROL_REPO='ansqhd5774-Choi/zgmini-pc-control';
export const SOURCE_REPO='ansqhd5774-Choi/zgmini';
export const ACTOR='ansqhd5774-Choi';
export const SCOPE='PC_WRITER_APPROVED_FILE_OVERLAY_ONLY';

const SHA40=/^[0-9a-f]{40}$/i;
const SHA64=/^[0-9a-f]{64}$/i;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MANIFEST_PATH=/^approvals\/writer-updates\/[a-z0-9][a-z0-9._-]{0,95}\.json$/;
const RELATIVE=/^(?:scripts\/pc-writer|scripts\/research|lib|worker)\/(?:[a-z0-9][a-z0-9._-]*\/)*[a-z0-9][a-z0-9._-]*\.mjs$/i;
// Exactly two W06 TypeScript source dependencies. No generic .ts grant.
const CNN_TS_DEPENDENCIES=new Set([
 'worker/feed-collectors/fear-greed.ts',
 'worker/public-feed-collectors.ts',
]);
const FORBIDDEN_SEGMENTS=new Set(['.','..']);
// Process-local provenance seal: the transaction must not accept fabricated
// {registeredB:true,exactOneShot:true} flags from arbitrary caller JSON.
// A future trusted Windows B adapter must fetch approved manifest bytes from
// the pinned control source, authorize the Issue, and call the coordinator in
// the SAME Node process. This does not by itself install/register that adapter.
const VERIFIED_ISSUES=new WeakSet();
const REQUEST_KEYS=['schema','requestId','chatId','operation','controlRepository',
  'approvalManifestPath','approvalManifestSha256'];
const APPROVAL_KEYS=['schema','status','scope','sourceRepository','sourceBranch',
  'candidateSourceSha','baseHead','baseConfigSourceSha','sourceRoot','configPath',
  'coreTask','files','protectedFiles','runtimeDependencies',
  'runCount','allowProviderCalls','allowDbChanges',
  'allowD1Writes','allowTaskDefinitionChanges','allowOtherSourceChanges'];
const FILE_KEYS=['path','change','beforeSha256','afterSha256'];
const INSERT_FILE_KEYS=[...FILE_KEYS,'candidateSha256','insertions'];
const EFFECT_FILE_KEYS=['path','change','afterSha256'];
const INSERT_EFFECT_FILE_KEYS=[...EFFECT_FILE_KEYS,'candidateSha256','insertions'];
const PROTECTED_KEYS=['path','sha256'];
const RUNTIME_KEYS=['taskXmlSha256','consumers'];
const CONSUMER_KEYS=['id','kind','path','sha256','dependsOn'];
const RUNTIME_FILE=/^[CE]:\\ZGmini\\data\\pc-writer\\(?:[a-z0-9][a-z0-9._-]*\\){0,5}[a-z0-9][a-z0-9._-]*\.(?:vbs|cmd|mjs|json)$/i;
const ENTRYPOINTS=new Set(['scripts/pc-writer/run-local.mjs',
 'scripts/pc-writer/local-cycle.mjs']);

const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&
  keys.every(key=>Object.hasOwn(x,key));
const fail=code=>{throw Object.assign(new Error(code),{code});};
const need=(condition,code)=>{if(!condition)fail(code);};
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

// Additive compatibility: historical replacement effects keep their exact
// three-field shape and digest. Insert-only effects use the installer's
// existing representation; the original hash always comes from protected A.
export function isWriterPreparationFile(file){
 const insert=object(file)&&Object.hasOwn(file,'insertions');
 if(!exact(file,insert?INSERT_EFFECT_FILE_KEYS:EFFECT_FILE_KEYS)||
  !isScopedWriterPath(file.path)||!['M','A'].includes(file.change)||
  !(SHA64.test(file.afterSha256)||insert&&file.afterSha256===null))return false;
 if(insert){if(file.change!=='M'||!SHA64.test(file.candidateSha256))return false;validateInsertions(file.insertions,{filePath:file.path});}
 return true;
}
const insertionFields=file=>Object.hasOwn(file,'insertions')?{
 candidateSha256:file.candidateSha256,
 insertions:file.insertions.map(({anchor,position,text})=>({anchor,position,text})),
}:{};
function matchesEffectFile(file,effect){
 if(!isWriterPreparationFile(effect)||!exact(file,Object.hasOwn(effect,'insertions')?INSERT_FILE_KEYS:FILE_KEYS))return false;
 return file.path===effect.path&&file.change===effect.change&&
  (effect.afterSha256===null?SHA64.test(file.afterSha256):file.afterSha256===effect.afterSha256)&&
  (!Object.hasOwn(effect,'insertions')||file.candidateSha256===effect.candidateSha256&&
   JSON.stringify(insertionFields(file))===JSON.stringify(insertionFields(effect)));
}

// Explicit B approval opt-in only. The 360-second contract stays unchanged;
// a longer Core pause requires a NEW hash-bound approved manifest.
const RESERVED_CORE_DRAIN_WINDOWS_MS=Object.freeze({
 PAUSE_NEW_STARTS_DRAIN_360S_V1:360000,
 PAUSE_NEW_STARTS_DRAIN_1200S_V1:1200000,
 PAUSE_NEW_STARTS_DRAIN_2400S_V1:2400000,
});
export const approvedCoreDrainWindowMs=mode=>
 Object.hasOwn(RESERVED_CORE_DRAIN_WINDOWS_MS,mode)?
  RESERVED_CORE_DRAIN_WINDOWS_MS[mode]:null;

export function isScopedWriterPath(file){
 if(typeof file!=='string'||file.length>180||!(RELATIVE.test(file)||CNN_TS_DEPENDENCIES.has(file))||
    file.includes('\\')||file.includes('//'))return false;
 return file.split('/').every(seg=>!FORBIDDEN_SEGMENTS.has(seg)&&!seg.startsWith('.'));
}

export function validateWriterBManifest(manifest){
 const maintenance=Object.hasOwn(manifest??{},'coreMaintenance');
 need(exact(manifest,maintenance?[...APPROVAL_KEYS,'coreMaintenance']:APPROVAL_KEYS),
  'WRITER_B_MANIFEST_FIELDS_STOP');
 if(maintenance)need(approvedCoreDrainWindowMs(manifest.coreMaintenance)!==null&&
  SHA64.test(manifest.runtimeDependencies?.taskXmlSha256??''),
  'WRITER_B_MAINTENANCE_APPROVAL_STOP');
 need(manifest.schema===APPROVAL_SCHEMA&&manifest.status==='APPROVED_B'&&
   manifest.scope===SCOPE&&manifest.runCount===1&&
   manifest.sourceRepository===SOURCE_REPO&&
   /^[a-z0-9][a-z0-9._/-]{0,127}$/i.test(manifest.sourceBranch)&&
   !manifest.sourceBranch.includes('..')&&!manifest.sourceBranch.endsWith('/')&&
   SHA40.test(manifest.candidateSourceSha)&&SHA40.test(manifest.baseHead)&&
   manifest.baseHead===manifest.baseConfigSourceSha&&
   /^E:\\ZGmini\\projects\\[a-z0-9][a-z0-9._-]{0,79}(?:\\[a-z0-9][a-z0-9._-]{0,79}){0,2}$/i
     .test(manifest.sourceRoot)&&
   manifest.configPath==='E:\\ZGmini\\data\\pc-writer\\config.json'&&
   manifest.coreTask==='ZGMINI-PC-Local-Core',
   'WRITER_B_SOURCE_CONTRACT_STOP');
 for(const key of ['allowProviderCalls','allowDbChanges','allowD1Writes',
   'allowTaskDefinitionChanges','allowOtherSourceChanges'])
  need(manifest[key]===false,'WRITER_B_SIDE_EFFECT_SCOPE_STOP');
 need(Array.isArray(manifest.files)&&manifest.files.length>=1&&
   manifest.files.length<=32&&Array.isArray(manifest.protectedFiles)&&
   manifest.protectedFiles.length<=128,'WRITER_B_FILE_COUNT_STOP');
 const seen=new Set();
 for(const entry of manifest.files){
  const insertMode=Object.hasOwn(entry??{},'insertions');
  need((insertMode?exact(entry,INSERT_FILE_KEYS):exact(entry,FILE_KEYS))&&
    isScopedWriterPath(entry.path)&&
    (entry.change==='M'||entry.change==='A')&&SHA64.test(entry.afterSha256)&&
    (entry.change==='M'?SHA64.test(entry.beforeSha256):entry.beforeSha256===null),
    'WRITER_B_FILE_CONTRACT_STOP');
  if(insertMode){
   need(entry.change==='M'&&SHA64.test(entry.candidateSha256),
    'WRITER_B_INSERT_TARGET_SCOPE_STOP');
   validateInsertions(entry.insertions,{filePath:entry.path});
  }
  const norm=entry.path.toLowerCase();
  need(!seen.has(norm),'WRITER_B_FILE_DUPLICATE_STOP');seen.add(norm);
  need(entry.beforeSha256!==entry.afterSha256,'WRITER_B_NOOP_FILE_STOP');
 }
 for(const entry of manifest.protectedFiles){
  need(exact(entry,PROTECTED_KEYS)&&isScopedWriterPath(entry.path)&&
    SHA64.test(entry.sha256),'WRITER_B_PROTECTED_CONTRACT_STOP');
  const norm=entry.path.toLowerCase();
  need(!seen.has(norm),'WRITER_B_PROTECTED_OVERLAP_STOP');seen.add(norm);
 }
 // This is a bounded read-only attestation list, not a license to execute
 // launchers or inspect every file on the PC. The A inventory must enumerate
 // the actually affected VBS/CMD/Sidecar source consumers before approval.
 const deps=manifest.runtimeDependencies;
 need(exact(deps,RUNTIME_KEYS)&&
  (deps.taskXmlSha256===null||SHA64.test(deps.taskXmlSha256??''))&&
  Array.isArray(deps.consumers)&&deps.consumers.length<=24,
  'WRITER_B_RUNTIME_DEPENDENCIES_STOP');
 const declared=new Set();
 for(const entry of deps.consumers){
  need(exact(entry,CONSUMER_KEYS)&&
   /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(entry.id??'')&&
   (entry.kind==='LAUNCHER'||entry.kind==='SIDECAR_SOURCE')&&
   typeof entry.path==='string'&&entry.path.length<=240&&
   RUNTIME_FILE.test(entry.path)&&!entry.path.split('\\').some(x=>x==='..')&&
   SHA64.test(entry.sha256??'')&&Array.isArray(entry.dependsOn)&&
   entry.dependsOn.length>=1&&entry.dependsOn.length<=manifest.files.length&&
   entry.dependsOn.every(p=>manifest.files.some(file=>file.path===p))&&
   new Set(entry.dependsOn).size===entry.dependsOn.length,
   'WRITER_B_RUNTIME_CONSUMER_STOP');
  const id=entry.id.toLowerCase(),file=entry.path.toLowerCase();
  need(!declared.has(id)&&!declared.has(file),'WRITER_B_RUNTIME_DUPLICATE_STOP');
  declared.add(id);declared.add(file);
 }
 if(manifest.files.some(f=>ENTRYPOINTS.has(f.path.toLowerCase())))
  need(SHA64.test(deps.taskXmlSha256??'')&&deps.consumers.length>=1&&
   deps.consumers.some(x=>x.kind==='LAUNCHER'),
   'WRITER_B_ENTRYPOINT_CONSUMER_MISSING_STOP');
 return manifest;
}

// Shared syntax/hash/label validation; does not authenticate an Issue or seal it.
export function validateWriterBRequestManifest({body,labels,manifestBytes}){
 need(Array.isArray(labels)&&labels.some(x=>x?.name===ISSUE_LABEL),'WRITER_B_ISSUE_AUTH_STOP');
 let request;
 try{request=JSON.parse(body);}catch{fail('WRITER_B_ISSUE_JSON_STOP');}
 need(exact(request,REQUEST_KEYS)&&request.schema===REQUEST_SCHEMA&&
   UUID.test(request.requestId)&&UUID.test(request.chatId)&&
   request.operation===OPERATION&&request.controlRepository===CONTROL_REPO&&
   MANIFEST_PATH.test(request.approvalManifestPath)&&
   SHA64.test(request.approvalManifestSha256),
   'WRITER_B_REQUEST_CONTRACT_STOP');
 need(Buffer.isBuffer(manifestBytes)&&manifestBytes.length>200&&
   manifestBytes.length<=65536&&
   sha256(manifestBytes)===request.approvalManifestSha256,
   'WRITER_B_MANIFEST_HASH_STOP');
 let manifest;
 try{manifest=JSON.parse(manifestBytes.toString('utf8'));}
 catch{fail('WRITER_B_MANIFEST_JSON_STOP');}
 validateWriterBManifest(manifest);
 const issueExtended=labels.some(x=>x?.name===EXTENDED_DRAIN_LABEL);
 need(issueExtended===
   (manifest.coreMaintenance==='PAUSE_NEW_STARTS_DRAIN_2400S_V1'),
  'WRITER_B_EXTENDED_DRAIN_LABEL_STOP');
 const issue1200=labels.some(x=>x?.name===DRAIN_1200_LABEL);
 need(issue1200===
   (manifest.coreMaintenance==='PAUSE_NEW_STARTS_DRAIN_1200S_V1'),
  'WRITER_B_1200_DRAIN_LABEL_STOP');
 return {request,manifest};
}

// Preparation plans contain public candidate hashes only. They are never B grants.
export function validateWriterBPreparationEffect(effect,{request,issueNumber,scope}={}){
 need(exact(effect,['schema','status','sourceRepository','sourceBranch',
  'candidateSourceSha','preimageIssueNumber','preimageRequestId',
  'preimageManifestPath','preimageManifestSha256','preimageExecutionSha','files','protectedPaths'])&&
  effect.schema==='ZGMINI_WRITER_B_PREPARATION_EFFECT_V1'&&effect.status==='PREPARATION_ONLY'&&
  effect.sourceRepository===SOURCE_REPO&&effect.sourceRepository===request?.sourceRepository&&
  effect.sourceBranch===request.sourceBranch&&effect.candidateSourceSha===request.sourceSha&&
  effect.preimageIssueNumber===issueNumber&&Number.isSafeInteger(issueNumber)&&issueNumber>0&&
  effect.preimageRequestId===request.requestId&&effect.preimageManifestPath===request.preimageManifestPath&&
  effect.preimageManifestSha256===request.preimageManifestSha256&&SHA40.test(effect.preimageExecutionSha)&&
  scope?.manifestPath===request.preimageManifestPath&&scope.manifestSha256===request.preimageManifestSha256&&
  Array.isArray(effect.files)&&effect.files.length>=1&&effect.files.length<=32&&
  Array.isArray(scope.files)&&effect.files.length===scope.files.length&&
  Array.isArray(effect.protectedPaths)&&effect.protectedPaths.length<=128,
  'WRITER_B_PREPARATION_EFFECT_STOP');
 const target=new Map(scope.files.map(f=>[f.path,f.change])),seen=new Set();
 for(const f of effect.files){
  need(isWriterPreparationFile(f)&&
   ['M','A'].includes(f.change)&&target.get(f.path)===f.change&&
   !seen.has(f.path.toLowerCase()),'WRITER_B_PREPARATION_SCOPE_STOP');
  seen.add(f.path.toLowerCase());
 }
 for(const p of effect.protectedPaths){
  need(isScopedWriterPath(p)&&!seen.has(p.toLowerCase()),'WRITER_B_PREPARATION_SCOPE_STOP');
  seen.add(p.toLowerCase());
 }
 return effect;
}

// Pure preparation only: verify the exact saved scoped A evidence against the
// same candidate effect and fresh, trusted local observations. This does NOT
// authenticate an Issue, read a ledger path, or issue an installation grant.
// The caller must obtain request/effect from authenticated immutable sources
// and ledger/observed from the existing protected local execution environment.
export function validateWriterBPreimageReceiptIdentity({request,ledger,effect}={}){
 const report=ledger?.report,result=report?.result,scope=result?.scopedPreimage;
 need(exact(request,['schema','requestId','chatId','operation','sourceRepository',
  'sourceBranch','sourceSha','preimageManifestPath','preimageManifestSha256'])&&
  request.schema==='ZGMINI_PC_JOB_V1'&&/^[a-z0-9][a-z0-9-]{7,79}$/.test(request.requestId)&&
  request.operation==='writer-install-preimage-readonly'&&request.sourceRepository===SOURCE_REPO&&
  SHA40.test(request.sourceSha)&&
  /^approvals\/writer-preimage\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(request.preimageManifestPath)&&
  SHA64.test(request.preimageManifestSha256),'WRITER_B_PREIMAGE_REQUEST_STOP');
 need(ledger?.payloadSha===sha256(Buffer.from(JSON.stringify(request)))&&
  report?.schema==='ZGMINI_PC_RESULT_V1'&&report.requestId===request.requestId&&
  report.chatId===request.chatId&&report.controlRepository===CONTROL_REPO&&
  report.sourceRepository===SOURCE_REPO&&report.sourceBranch===request.sourceBranch&&
  report.requestedSourceSha===request.sourceSha&&report.operation===request.operation&&
  SHA40.test(report.actualExecutionSha??'')&&
  (effect?.preimageExecutionSha===undefined||effect.preimageExecutionSha===report.actualExecutionSha)&&report.status==='PASS'&&
  report.code==='WRITER_APPROVED_PREIMAGE_READONLY'&&report.protectedStateUnchanged===true&&
  report.operationalWrites===0&&report.providerCalls===0&&report.d1Writes===0&&
  result?.status==='PASS'&&result.code==='WRITER_APPROVED_PREIMAGE_READONLY'&&
  result.operationalWrites===0&&result.providerCalls===0&&result.d1Writes===0&&
  result.sqliteOpened===false&&scope?.manifestPath===request.preimageManifestPath&&
  scope.manifestSha256===request.preimageManifestSha256,
  'WRITER_B_PREIMAGE_RECEIPT_STOP');
 return {result,scope};
}
export function validateWriterBPreimageReceipt({request,ledger,effect}={}){
 const {result,scope}=validateWriterBPreimageReceiptIdentity({request,ledger,effect});
 need(effect?.candidateSourceSha===request.sourceSha&&
  effect.sourceBranch===request.sourceBranch&&
  effect.preimageRequestId===request.requestId&&Array.isArray(effect.files)&&
  effect.files.length>=1&&effect.files.length<=32&&
  Array.isArray(scope.files)&&scope.files.length===effect.files.length,
  'WRITER_B_PREIMAGE_EFFECT_STOP');
 const previous=new Map(),seen=new Set();
 for(const f of scope.files){
  need(object(f)&&isScopedWriterPath(f.path)&&
   !seen.has(f.path.toLowerCase()),'WRITER_B_PREIMAGE_FILESET_STOP');
  seen.add(f.path.toLowerCase());previous.set(f.path,f);
 }
 for(const f of effect.files){
  need(isWriterPreparationFile(f)&&
   ['M','A'].includes(f.change)&&previous.get(f.path)?.expectedEffect===f.change,
   'WRITER_B_PREIMAGE_FILESET_STOP');
 }
 return {result,previous};
}
// For an A issue that has not yet been administratively closed, require the
// original terminal local receipt, not a public summary or a reused report.
// This verifies evidence only; the independent B authorization and CAS remain.
export function assertCompletedOpenWriterA({request,ledger,effect}={}){
 validateWriterBPreimageReceipt({request,ledger,effect});
 const report=ledger.report;
 need(report.lastPass==='ALLOWLISTED_OPERATION_COMPLETED'&&report.firstFail===null&&
  report.exitCode===0&&typeof report.finishedAt==='string'&&
  Number.isFinite(Date.parse(report.finishedAt))&&
  SHA64.test(report.protectedBeforeSha256??'')&&
  report.protectedBeforeSha256===report.protectedAfterSha256&&report.reused!==true,
  'WRITER_B_PREPARATION_A_COMPLETION_UNVERIFIED_STOP');
}
// Narrow, process-local proof for commit-identity drift without any tree
// changes. No Issue field can request or supply this proof. The trusted
// Windows adapter reads immutable Git trees and the actual config bytes.
// An unknown or changed tree/config falls back to the original STOP.
const equivalentBaseObservations=new WeakMap();
export function attestEquivalentWriterBBase(result,observed,{currentConfigBytes,readTree}={}){
 if(!object(result)||!object(observed))return false;
 equivalentBaseObservations.delete(observed);
 if(result.coreTaskSourceLinked!==true||result.sourceIdentityConsistent!==true||
  !SHA40.test(result.sourceHead??'')||result.sourceHead!==result.approvedConfigSource||
  !SHA40.test(observed.head??'')||observed.head!==observed.configSource||
  observed.head===result.sourceHead||result.r6Config?.status!=='PASS'||
  !SHA64.test(result.r6Config.configSha256??'')||
  !Buffer.isBuffer(currentConfigBytes)||sha256(currentConfigBytes)!==observed.originalConfigSha256||
  typeof readTree!=='function')return false;
 try{
  const text=currentConfigBytes.toString('utf8');
  // Reject ambiguous encoding, duplicated source fields and semantic drift.
  if(!Buffer.from(text,'utf8').equals(currentConfigBytes))return false;
  const matches=[...text.matchAll(/"source"\s*:\s*"([a-f0-9]{40})"/gi)];
  if(matches.length!==1||matches[0][1]!==observed.head)return false;
  const match=matches[0];
  const original=Buffer.from(text.slice(0,match.index)+
   match[0].replace(observed.head,result.sourceHead)+text.slice(match.index+match[0].length));
  if(sha256(original)!==result.r6Config.configSha256||
   JSON.stringify({...JSON.parse(original.toString('utf8')),source:observed.head})!==JSON.stringify(JSON.parse(text)))return false;
  const oldTree=readTree(result.sourceHead),currentTree=readTree(observed.head);
  if(!SHA40.test(oldTree??'')||oldTree!==currentTree)return false;
  equivalentBaseObservations.set(observed,Object.freeze({result,oldHead:result.sourceHead,
   oldConfig:result.r6Config.configSha256,head:observed.head,config:observed.originalConfigSha256,
   root:observed.sourceRoot}));
  return true;
 }catch{return false;}
}
function hasEquivalentWriterBBase(result,observed){
 const p=equivalentBaseObservations.get(observed);
 return p?.result===result&&p.oldHead===result.sourceHead&&
  p.oldConfig===result.r6Config?.configSha256&&p.head===observed.head&&
  observed.configSource===p.head&&p.config===observed.originalConfigSha256&&p.root===observed.sourceRoot&&
  result.coreTaskSourceLinked===true&&result.sourceIdentityConsistent===true;
}
function requirePreparationBase(ok,check){
 if(!ok)throw Object.assign(new Error('WRITER_B_PREIMAGE_BASE_STOP'),{
  code:'WRITER_B_PREIMAGE_BASE_STOP',guardCheck:check});
}
// Base-only observation cannot bind files or authorize installation.
export function assertWriterBPreimageBase(result,observed){
 requirePreparationBase(object(result)&&object(observed),'BASE_OBJECT');
 requirePreparationBase(result.sourceRoot==='projects/zgmini-earnings-history-pc-release','BASE_RELATIVE_ROOT');
 requirePreparationBase(result.sourceRootAbsolute==='E:\\ZGmini\\projects\\zgmini-earnings-history-pc-release','BASE_ABSOLUTE_ROOT');
 requirePreparationBase(observed.sourceRoot===result.sourceRootAbsolute,'BASE_OBSERVED_ROOT');
 requirePreparationBase(SHA40.test(result.sourceHead??''),'BASE_HEAD_FORMAT');
 requirePreparationBase(result.sourceHead===result.approvedConfigSource,'BASE_ORIGINAL_SOURCE_PAIR');
 // Only an exact same-tree/source-only proof can reconcile the three
 // identities. All original scope, target bytes and final CAS remain.
 const equivalent=result.sourceHead!==observed.head&&hasEquivalentWriterBBase(result,observed);
 requirePreparationBase(result.sourceHead===observed.head||equivalent,'BASE_HEAD_DRIFT');
 requirePreparationBase(result.approvedConfigSource===observed.configSource||equivalent,'BASE_CONFIG_SOURCE_DRIFT');
 requirePreparationBase(result.r6Config?.status==='PASS','BASE_CONFIG_STATUS');
 requirePreparationBase(SHA64.test(result.r6Config.configSha256??''),'BASE_CONFIG_HASH_FORMAT');
 requirePreparationBase(result.r6Config.configSha256===observed.originalConfigSha256||equivalent,'BASE_CONFIG_HASH_DRIFT');
}

export function bindWriterBPreimage({request,ledger,effect,observed}={}){
 const {result,previous}=validateWriterBPreimageReceipt({request,ledger,effect});
 const seen=new Set();
 requirePreparationBase(object(observed)&&object(observed.beforeSha256),'BASE_FILE_MAP');
 requirePreparationBase(Object.keys(observed.beforeSha256).length===effect.files.length,'BASE_FILE_COUNT');
 requirePreparationBase(observed.targetPathsClean===true,'BASE_TARGET_CLEAN');
 assertWriterBPreimageBase(result,observed);
 seen.clear();
 const files=effect.files.map(f=>{
  need(isWriterPreparationFile(f)&&
   ['M','A'].includes(f.change)&&
   !seen.has(f.path.toLowerCase())&&Object.hasOwn(observed.beforeSha256,f.path),
   'WRITER_B_PREIMAGE_FILESET_STOP');
  seen.add(f.path.toLowerCase());
  const p=previous.get(f.path);
  need(p?.expectedEffect===f.change,'WRITER_B_PREIMAGE_FILESET_STOP');
  const before=f.change==='M'?p.sha256:null;
  need(f.change==='M'?
   p.exists===true&&p.state==='PRESENT'&&p.trackedDirty===false&&
    SHA64.test(before??''):
   p.exists===false&&p.state==='ABSENT'&&p.sha256===null&&
    p.existingAdditionCollision!==true,
   'WRITER_B_PREIMAGE_FILE_STATE_STOP');
  const after=f.afterSha256===null?observed.afterSha256?.[f.path]:f.afterSha256;
  need(SHA64.test(after??'')&&observed.beforeSha256[f.path]===before&&before!==after,
   'WRITER_B_PREIMAGE_FILE_DRIFT_STOP');
  const bound={path:f.path,change:f.change,beforeSha256:before,afterSha256:after,...insertionFields(f)};
  if(bound.insertions){for(const op of bound.insertions)Object.freeze(op);Object.freeze(bound.insertions);}
  return Object.freeze(bound);
 });
 return Object.freeze({sourceRoot:observed.sourceRoot,baseHead:observed.head,
  baseConfigSourceSha:observed.configSource,files:Object.freeze(files)});
}

// Validate a complete, independently prepared manifest against a previously
// bound effect. Local Task/dependency and protected-file hashes must already
// be present and are still verified by the existing Windows installer.
export function validateWriterBPreparedEffect(manifest,effect,binding){
 validateWriterBManifest(manifest);
 const boundFiles=binding?.files;
 need(manifest.sourceRoot===binding?.sourceRoot&&manifest.baseHead===binding.baseHead&&
  manifest.baseConfigSourceSha===binding.baseConfigSourceSha,'WRITER_B_PREPARED_BASE_STOP');
 need(effect?.candidateSourceSha===manifest.candidateSourceSha&&
  effect.sourceBranch===manifest.sourceBranch&&
  Array.isArray(effect.files)&&Array.isArray(boundFiles)&&
  effect.files.length===manifest.files.length&&boundFiles.length===manifest.files.length,
  'WRITER_B_PREPARED_EFFECT_STOP');
 const expected=new Map(effect.files.map(f=>[f.path,f]));
 const bound=new Map(boundFiles.map(f=>[f.path,f]));
 need(expected.size===manifest.files.length&&bound.size===manifest.files.length&&
  manifest.files.every(f=>{
   const e=expected.get(f.path),b=bound.get(f.path);
   return matchesEffectFile(f,e)&&matchesEffectFile(b,e)&&
    b.change===f.change&&b.beforeSha256===f.beforeSha256&&b.afterSha256===f.afterSha256;
  }),'WRITER_B_PREPARED_EFFECT_STOP');
 return manifest;
}

export function authorizeWriterBIssue({event,env,manifestBytes}){
 need(env?.GITHUB_REPOSITORY===CONTROL_REPO&&env?.GITHUB_EVENT_NAME==='issues'&&
   env.GITHUB_EVENT_ACTION==='opened'&&env.GITHUB_ACTOR===ACTOR&&
   env.GITHUB_RUN_ATTEMPT==='1'&&SHA40.test(env.GITHUB_SHA??'')&&
   event?.repository?.full_name===CONTROL_REPO&&event.repository.private===true&&
   event?.sender?.login===ACTOR&&event?.issue?.user?.login===ACTOR&&
   !event.issue.pull_request&&event.issue.title===ISSUE_TITLE&&
   event.issue.labels?.some(x=>x.name===ISSUE_LABEL)&&
   Number.isSafeInteger(event.issue.number)&&event.issue.number>0,
   'WRITER_B_ISSUE_AUTH_STOP');
 const {request,manifest}=validateWriterBRequestManifest({body:event.issue.body,labels:event.issue.labels,manifestBytes});
 return sealWriterBIssue(request,manifest,env.GITHUB_SHA,event.issue.number);
}

// Separate, local Owner transaction for the single already-approved four-file
// effect. It does not relax the existing Private Issue or Native proof gates.
export const SINGLE_PC_WRITER=Object.freeze({
 title:'pc-writer-single-pc-owner-once',label:'pc-writer-single-pc-owner-once',
 manifestPath:'approvals/writer-updates/us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json',
 manifestSha256:'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda',
 ownerId:327938088,repositoryId:1442936296,
});
function attestSinglePcWriterOwner({repository,issue,identity,controlSha}){
 const f=SINGLE_PC_WRITER;
 need(repository?.id===f.repositoryId&&repository.full_name===CONTROL_REPO&&
  repository.private===false&&repository.owner?.id===f.ownerId&&
  identity?.id===f.ownerId&&identity.login===ACTOR&&
  issue?.user?.id===f.ownerId&&issue.user.login===ACTOR&&
  issue.state==='open'&&!issue.pull_request&&issue.title===f.title&&
  Number.isSafeInteger(issue.number)&&issue.number>0&&SHA40.test(controlSha??'')&&
  issue.labels?.some(x=>x.name===f.label),'WRITER_B_SINGLE_PC_OWNER_STOP');
}
function isRetiredSinglePcRequest(id){
 return ['d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8',
  '310c8035-7cbb-4158-afde-f759a95c852b',
  'f89327a9-9e87-4f8a-ac8e-fca518148e7f'].includes(id);
}
export function authorizeSinglePcWriterOwner({repository,issue,identity,controlSha,manifestBytes}={}){
 const f=SINGLE_PC_WRITER;
 attestSinglePcWriterOwner({repository,issue,identity,controlSha});
 const {request,manifest}=validateWriterBRequestManifest({body:issue.body,
  labels:[...issue.labels,{name:ISSUE_LABEL}],manifestBytes});
 need(request.approvalManifestPath===f.manifestPath&&
  request.approvalManifestSha256===f.manifestSha256&&
  !isRetiredSinglePcRequest(request.requestId),
  'WRITER_B_SINGLE_PC_EFFECT_STOP');
 return sealWriterBIssue(request,manifest,controlSha,issue.number);
}

// This request is admitted ONLY by the existing authenticated local Owner CLI.
// The B Issue pins BOTH the reviewed public target effect and the complete
// private prepared manifest. A preparation receipt by itself is not a B grant.
// No new trust principal, Actions admission, remote receiver or policy grant.
export const SCOPED_LOCAL_WRITER_REQUEST_SCHEMA='ZGMINI_PC_WRITER_SCOPED_LOCAL_B_REQUEST_V1';
export function readScopedLocalWriterRequest({repository,issue,identity,controlSha}={}){
 attestSinglePcWriterOwner({repository,issue,identity,controlSha});
 let request;
 try{request=JSON.parse(issue.body);}catch{fail('WRITER_B_SCOPED_REQUEST_STOP');}
 need(exact(request,['schema','requestId','chatId','operation','controlRepository',
  'preimageIssueNumber','effectSha256','approvalManifestSha256'])&&
  request.schema===SCOPED_LOCAL_WRITER_REQUEST_SCHEMA&&UUID.test(request.requestId)&&
  UUID.test(request.chatId)&&request.operation===OPERATION&&request.controlRepository===CONTROL_REPO&&
  Number.isSafeInteger(request.preimageIssueNumber)&&request.preimageIssueNumber>0&&
  request.preimageIssueNumber!==issue.number&&
  SHA64.test(request.effectSha256)&&SHA64.test(request.approvalManifestSha256)&&
  !isRetiredSinglePcRequest(request.requestId)&&
  !issue.labels.some(x=>x.name===EXTENDED_DRAIN_LABEL||x.name===DRAIN_1200_LABEL),
  'WRITER_B_SCOPED_REQUEST_STOP');
 return request;
}
export function authorizeScopedLocalWriter({repository,issue,identity,controlSha,
 effectBytes,manifestBytes,aRequest,aScope}={}){
 const request=readScopedLocalWriterRequest({repository,issue,identity,controlSha});
 need(Buffer.isBuffer(effectBytes)&&effectBytes.length>0&&effectBytes.length<=65536&&
  sha256(effectBytes)===request.effectSha256&&
  Buffer.isBuffer(manifestBytes)&&manifestBytes.length>200&&manifestBytes.length<=65536&&
  sha256(manifestBytes)===request.approvalManifestSha256,
  'WRITER_B_SCOPED_BYTES_STOP');
 let effect,manifest;
 try{effect=JSON.parse(effectBytes.toString('utf8'));manifest=JSON.parse(manifestBytes.toString('utf8'));}
 catch{fail('WRITER_B_SCOPED_JSON_STOP');}
 validateWriterBPreparationEffect(effect,{request:aRequest,scope:aScope,issueNumber:request.preimageIssueNumber});
 validateWriterBManifest(manifest);
 const target=new Map(effect.files.map(f=>[f.path,f]));
 const protectedPaths=new Set(effect.protectedPaths);
 need(manifest.sourceRoot==='E:\\ZGmini\\projects\\zgmini-earnings-history-pc-release'&&
  manifest.sourceBranch===effect.sourceBranch&&manifest.candidateSourceSha===effect.candidateSourceSha&&
  !Object.hasOwn(manifest,'coreMaintenance')&&manifest.files.length===target.size&&
  manifest.files.every(f=>matchesEffectFile(f,target.get(f.path)))&&
  manifest.protectedFiles.length===protectedPaths.size&&
  manifest.protectedFiles.every(f=>protectedPaths.has(f.path))&&
  SHA64.test(manifest.runtimeDependencies.taskXmlSha256??''),
  'WRITER_B_SCOPED_EFFECT_STOP');
 // The manifest bytes are reconstructed from the protected A ledger and fresh
 // local observation by prepareScopedWriterBManifest, not read from an Issue.
 // Installer retains all existing live CAS/claim/backup/rollback checks.
 return sealWriterBIssue({...request,approvalManifestPath:null},manifest,controlSha,issue.number);
}

// Independent Receiver admission: an authenticated Owner B Issue pins the exact
// reviewed effect and original A request. The complete private manifest is
// constructed and validated against the actual local A ledger and live state.
// The installed Receiver must independently attest its origin before invoking
// this port. A PREPARATION_ONLY effect or A receipt alone is never authority.
export const INDEPENDENT_WRITER_REQUEST_SCHEMA='ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1';
export const INDEPENDENT_WRITER_REPLAN_SCHEMA='ZGMINI_PC_WRITER_INDEPENDENT_B_REPLAN_V1';
function parseIndependentWriterRequest({repository,issue,identity,controlSha}={},historical=false){
 const f=SINGLE_PC_WRITER;
 need(repository?.id===f.repositoryId&&repository.full_name===CONTROL_REPO&&
  repository.private===false&&repository.owner?.id===f.ownerId&&
  identity?.id===f.ownerId&&identity.login===ACTOR&&
  issue?.user?.id===f.ownerId&&issue.user.login===ACTOR&&
  (issue.state==='open'||(historical&&issue.state==='closed'))&&!issue.pull_request&&issue.title===ISSUE_TITLE&&
  Number.isSafeInteger(issue.number)&&issue.number>0&&SHA40.test(controlSha??'')&&
  Array.isArray(issue.labels)&&['pc-maintenance','pc-independent',ISSUE_LABEL]
    .every(label=>issue.labels.some(x=>x?.name===label)),
  'WRITER_B_INDEPENDENT_OWNER_STOP');
 let request;
 try{request=JSON.parse(issue.body);}catch{fail('WRITER_B_INDEPENDENT_REQUEST_STOP');}
 const replan=request?.schema===INDEPENDENT_WRITER_REPLAN_SCHEMA;
 need(exact(request,['schema','requestId','chatId','operation','controlRepository',
  'preimageIssueNumber','effectSha256',...(replan?['replanFromIssueNumber','replanFromRequestId']:[])])&&
  (replan||request.schema===INDEPENDENT_WRITER_REQUEST_SCHEMA)&&
  (!replan||(Number.isSafeInteger(request.replanFromIssueNumber)&&request.replanFromIssueNumber>0&&
   request.replanFromIssueNumber!==issue.number&&request.replanFromIssueNumber!==request.preimageIssueNumber&&
   UUID.test(request.replanFromRequestId)&&request.replanFromRequestId!==request.requestId))&&
  UUID.test(request.requestId)&&UUID.test(request.chatId)&&
  request.operation===OPERATION&&request.controlRepository===CONTROL_REPO&&
  Number.isSafeInteger(request.preimageIssueNumber)&&request.preimageIssueNumber>0&&
  request.preimageIssueNumber!==issue.number&&SHA64.test(request.effectSha256)&&
  !isRetiredSinglePcRequest(request.requestId)&&
  !issue.labels.some(x=>x.name===EXTENDED_DRAIN_LABEL||x.name===DRAIN_1200_LABEL),
  'WRITER_B_INDEPENDENT_REQUEST_STOP');
 return Object.freeze({...request});
}
// Historical evidence only: never use this reader to authorize execution.
export function readIndependentWriterEvidence(context){
 return Object.freeze({request:parseIndependentWriterRequest(context,true),executionAuthorized:false});
}
export function readIndependentWriterRequest(context){
 return parseIndependentWriterRequest(context,false);
}
export function authorizeIndependentScopedWriter({repository,issue,identity,controlSha,
 effectBytes,aRequest,aScope,ledger,observed,manifest,restoredWriterReplan}={}){
 const request=readIndependentWriterRequest({repository,issue,identity,controlSha});
 need(Buffer.isBuffer(effectBytes)&&effectBytes.length>0&&effectBytes.length<=65536&&
  sha256(effectBytes)===request.effectSha256,'WRITER_B_SCOPED_BYTES_STOP');
 let effect;
 try{effect=JSON.parse(effectBytes.toString('utf8'));}catch{fail('WRITER_B_SCOPED_JSON_STOP');}
 validateWriterBPreparationEffect(effect,{request:aRequest,scope:aScope,
  issueNumber:request.preimageIssueNumber});
 const binding=bindWriterBPreimage({request:aRequest,ledger,effect,observed});
 validateWriterBPreparedEffect(manifest,effect,binding);
 const protectedPaths=new Set(effect.protectedPaths);
 need(!Object.hasOwn(manifest,'coreMaintenance')&&
  manifest.protectedFiles.length===protectedPaths.size&&
  manifest.protectedFiles.every(f=>protectedPaths.has(f.path))&&
  SHA64.test(manifest.runtimeDependencies.taskXmlSha256??''),
  'WRITER_B_SCOPED_EFFECT_STOP');
 const manifestBytes=Buffer.from(JSON.stringify(manifest));
 need(manifestBytes.length<=65536,'WRITER_B_SCOPED_BYTES_STOP');
 const manifestSha256=sha256(manifestBytes);
 const replan=request.schema===INDEPENDENT_WRITER_REPLAN_SCHEMA;
 // Evidence is supplied only by the authenticated installed Receiver from
 // its canonical original Issue and protected terminal ledger. A new Issue
 // cannot supply this object or change the original manifest/effect.
 need(replan?(exact(restoredWriterReplan,['requestId','issueNumber','effectSha256','manifestSha256'])&&
  restoredWriterReplan.requestId===request.replanFromRequestId&&
  restoredWriterReplan.issueNumber===request.replanFromIssueNumber&&
  restoredWriterReplan.effectSha256===request.effectSha256&&
  restoredWriterReplan.manifestSha256===manifestSha256):restoredWriterReplan===undefined,
  'WRITER_B_REPLAN_ORIGINAL_EVIDENCE_STOP');
 return sealWriterBIssue({...request,approvalManifestPath:null,
  approvalManifestSha256:manifestSha256,expectedOriginalConfigSha256:observed.originalConfigSha256,
  ...(replan?{restoredRequestId:restoredWriterReplan.requestId}:{})},manifest,controlSha,issue.number);
}

// #5900: distinct initial release effect using the EXISTING authenticated
// independent Writer B envelope. Never interpret legacy file overlay approval
// as bootstrap authorization. Private manifest stays on the PC; reviewed
// effect pins only its digest. Fixed Receiver must read the protected A ledger,
// private prepared manifest, and fresh native observations before using this
// port. This is not a new operation or a Task/ACL mutation grant.
const CORE_BOOTSTRAP_SCOPE='PC_WRITER_INITIAL_RELEASE_REGISTRATION_ONLY';
const BOOTSTRAP_GRANTS=new WeakSet();
const BOOTSTRAP_FILES=['scripts/pc-writer/local-cycle.mjs','scripts/pc-writer/run-local.mjs','scripts/pc-writer/core-release-launcher.mjs','scripts/pc-writer/core-release-approval.mjs'];
export function authorizeIndependentCoreBootstrap({repository,issue,identity,controlSha,effectBytes,manifestBytes,aIssue,aRequest,aScope,ledger,observed}={}){
 const request=readIndependentWriterRequest({repository,issue,identity,controlSha});
 need(request.schema===INDEPENDENT_WRITER_REQUEST_SCHEMA&&Buffer.isBuffer(effectBytes)&&effectBytes.length>0&&effectBytes.length<=65536&&sha256(effectBytes)===request.effectSha256,'WRITER_BOOTSTRAP_EFFECT_BYTES_STOP');
 let effect,manifest,original;
 try{effect=JSON.parse(effectBytes.toString('utf8'));manifest=JSON.parse(manifestBytes.toString('utf8'));original=JSON.parse(aIssue.body);}
 catch{fail('WRITER_BOOTSTRAP_EFFECT_JSON_STOP');}
 need(exact(effect,['schema','status','scope','sourceRepository','sourceBranch','candidateSourceSha','preimageIssueNumber','preimageRequestId','preimageManifestPath','preimageManifestSha256','preimageExecutionSha','preparedManifestSha256'])&&
  effect.schema==='ZGMINI_WRITER_CORE_BOOTSTRAP_EFFECT_V1'&&effect.status==='PREPARATION_ONLY'&&effect.scope===CORE_BOOTSTRAP_SCOPE&&effect.sourceRepository===SOURCE_REPO&&effect.sourceBranch===aRequest?.sourceBranch&&effect.candidateSourceSha===aRequest?.sourceSha&&effect.preimageIssueNumber===request.preimageIssueNumber&&effect.preimageRequestId===aRequest?.requestId&&effect.preimageManifestPath===aRequest?.preimageManifestPath&&effect.preimageManifestSha256===aRequest?.preimageManifestSha256&&SHA40.test(effect.preimageExecutionSha)&&SHA64.test(effect.preparedManifestSha256),'WRITER_BOOTSTRAP_EFFECT_SCOPE_STOP');
 need(aIssue.number===request.preimageIssueNumber&&['open','closed'].includes(aIssue.state)&&!aIssue.pull_request&&aIssue.title==='pc-job'&&aIssue.user?.id===SINGLE_PC_WRITER.ownerId&&aIssue.user?.login===ACTOR&&aIssue.labels?.some(x=>x.name==='pc-job')&&JSON.stringify(original)===JSON.stringify(aRequest),'WRITER_BOOTSTRAP_A_ISSUE_STOP');
 const {result,scope}=validateWriterBPreimageReceiptIdentity({request:aRequest,ledger,effect});
 if(aIssue.state==='open'){
  const report=ledger.report;
  need(report.lastPass==='ALLOWLISTED_OPERATION_COMPLETED'&&report.firstFail===null&&report.exitCode===0&&typeof report.finishedAt==='string'&&Number.isFinite(Date.parse(report.finishedAt))&&SHA64.test(report.protectedBeforeSha256??'')&&report.protectedBeforeSha256===report.protectedAfterSha256&&report.reused!==true,'WRITER_B_PREPARATION_A_COMPLETION_UNVERIFIED_STOP');
 }
 need(Buffer.isBuffer(manifestBytes)&&manifestBytes.length>0&&manifestBytes.length<=65536&&sha256(manifestBytes)===effect.preparedManifestSha256,'WRITER_BOOTSTRAP_MANIFEST_BYTES_STOP');
 need(exact(manifest,['schema','scope','sourceRoot','initialSourceSha','initialTreeOid','configBeforeSha256','taskXmlSha256','launcherProofSha256','closureSha256','executionConfigSha256','sourceFiles','allowTaskDefinitionChanges','allowProviderCalls','allowDbChanges','allowD1Writes','allowOtherSourceChanges'])&&manifest.schema==='ZGMINI_WRITER_CORE_BOOTSTRAP_MANIFEST_V1'&&manifest.scope===CORE_BOOTSTRAP_SCOPE&&manifest.sourceRoot===result.sourceRootAbsolute&&SHA40.test(manifest.initialSourceSha)&&SHA40.test(manifest.initialTreeOid)&&['configBeforeSha256','taskXmlSha256','launcherProofSha256','closureSha256','executionConfigSha256'].every(k=>SHA64.test(manifest[k]))&&['allowTaskDefinitionChanges','allowProviderCalls','allowDbChanges','allowD1Writes','allowOtherSourceChanges'].every(k=>manifest[k]===false),'WRITER_BOOTSTRAP_MANIFEST_SCOPE_STOP');
 assertWriterBPreimageBase(result,observed);
 // Bootstrap cannot use a same-tree exception to register a different commit.
 need(manifest.initialSourceSha===result.sourceHead&&manifest.initialSourceSha===observed.head&&manifest.initialTreeOid===observed.treeOid&&manifest.configBeforeSha256===result.r6Config.configSha256&&manifest.configBeforeSha256===observed.originalConfigSha256&&manifest.taskXmlSha256===observed.originalTaskDefinitionSha256&&manifest.launcherProofSha256===observed.launcherProofSha256&&manifest.closureSha256===observed.closureSha256&&manifest.executionConfigSha256===observed.executionConfigSha256&&observed.targetPathsClean===true,'WRITER_BOOTSTRAP_PREIMAGE_DRIFT_STOP');
 need(aScope?.manifestPath===aRequest.preimageManifestPath&&aScope.manifestSha256===aRequest.preimageManifestSha256&&Array.isArray(aScope.files)&&Array.isArray(scope.files)&&Array.isArray(manifest.sourceFiles)&&aScope.files.length===BOOTSTRAP_FILES.length&&scope.files.length===BOOTSTRAP_FILES.length&&manifest.sourceFiles.length===BOOTSTRAP_FILES.length&&object(observed.beforeSha256)&&Object.keys(observed.beforeSha256).length===BOOTSTRAP_FILES.length,'WRITER_BOOTSTRAP_FILESET_STOP');
 for(const p of BOOTSTRAP_FILES){
  const approved=aScope.files.filter(x=>x.path===p),saved=scope.files.filter(x=>x.path===p),prepared=manifest.sourceFiles.filter(x=>x.path===p);
  need(approved.length===1&&approved[0].change==='M'&&saved.length===1&&saved[0].expectedEffect==='M'&&saved[0].exists===true&&saved[0].state==='PRESENT'&&saved[0].trackedDirty===false&&SHA64.test(saved[0].sha256)&&prepared.length===1&&exact(prepared[0],['path','sha256'])&&prepared[0].sha256===saved[0].sha256&&observed.beforeSha256[p]===saved[0].sha256,'WRITER_BOOTSTRAP_FILE_DRIFT_STOP');
 }
 for(const f of manifest.sourceFiles)Object.freeze(f);
 Object.freeze(manifest.sourceFiles);Object.freeze(manifest);
 const auth=Object.freeze({requestId:request.requestId,chatId:request.chatId,issueNumber:issue.number,controlSha,effectSha256:request.effectSha256,manifestSha256:effect.preparedManifestSha256,manifest});
 BOOTSTRAP_GRANTS.add(auth);return auth;
}
export function assertAuthenticatedCoreBootstrap(auth){
 need(object(auth)&&BOOTSTRAP_GRANTS.has(auth),'WRITER_BOOTSTRAP_UNVERIFIED_ISSUE_STOP');
 return auth;
}

function sealWriterBIssue(request,manifest,controlSha,issueNumber){
 for(const entry of manifest.files){
  if(Object.hasOwn(entry,'insertions')){
   for(const insertion of entry.insertions)Object.freeze(insertion);
   Object.freeze(entry.insertions);
  }
  Object.freeze(entry);
 }
 for(const entry of manifest.protectedFiles)Object.freeze(entry);
 for(const entry of manifest.runtimeDependencies.consumers){
  Object.freeze(entry.dependsOn);Object.freeze(entry);
 }
 Object.freeze(manifest.files);Object.freeze(manifest.protectedFiles);
 Object.freeze(manifest.runtimeDependencies.consumers);
 Object.freeze(manifest.runtimeDependencies);
 Object.freeze(manifest);
 const authorization=Object.freeze({requestId:request.requestId,chatId:request.chatId,
   manifest,manifestSha256:request.approvalManifestSha256,
   manifestPath:request.approvalManifestPath,controlSha,issueNumber,
   ...(request.effectSha256?{effectSha256:request.effectSha256}:{}),
   ...(request.restoredRequestId?{restoredRequestId:request.restoredRequestId}:{}),
   ...(request.expectedOriginalConfigSha256?{expectedOriginalConfigSha256:request.expectedOriginalConfigSha256}:{})});
 VERIFIED_ISSUES.add(authorization);
 return authorization;
}

// Independently attested CI-native Writer B grant. This is NOT an Owner Issue,
// and never grants Controller B, provider calls, DB writes or new task changes.
// The caller must obtain observation from observeNativeReceiver, and scope
// from readNativeScope on the PC in the SAME process before invoking this.
const VERIFIED_NATIVE=new WeakSet();
// A public Writer receiver cannot inherit a Private or Controller B grant.
export function authorizeWriterBNative({
 observation,scope,env,controlHead,adapterBytes,installedControllerSha,dispatchControlHead
}={}){
 const p=scope?.policy;
 need(observation?.state==='CONTRACT_MATCH_ONLY'&&
   observation.code==='CI_NATIVE_RECEIVER_INDEPENDENT_EVIDENCE_MATCH'&&
   observation.effectKey===sha256(Buffer.from(JSON.stringify([
    'B_WRITER_SOURCE',p?.businessApprovalSha256,p?.approvedRequestSha256
   ])))&&p?.effect==='B_WRITER_SOURCE'&&
   p.schema==='ZGMINI_CI_NATIVE_DISPATCH_V1'&&p.enabled===true&&
   p.nativeWriterBExecutionEnabled===true&&
   SHA40.test(p.nativeWriterBControlSha??'')&&
   SHA64.test(p.nativeWriterBAdapterSha256??'')&&
   SHA64.test(p.businessApprovalSha256??'')&&
   SHA64.test(p.approvedRequestSha256??''),
   'WRITER_B_NATIVE_INDEPENDENT_GRANT_STOP');
 need((p.repositoryVisibility===undefined||p.repositoryVisibility==='private'||
    (p.repositoryVisibility==='public'&&
     env?.ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED==='true'&&
     SHA40.test(p.installedControllerSha??'')&&
     SHA40.test(installedControllerSha??'')&&
     installedControllerSha===p.installedControllerSha))&&
   env?.GITHUB_REPOSITORY===CONTROL_REPO&&
   env.GITHUB_EVENT_NAME==='workflow_dispatch'&&
   env.GITHUB_ACTOR==='github-actions[bot]'&&
   env.GITHUB_REF==='refs/heads/main'&&
   env.GITHUB_RUN_ATTEMPT==='1'&&
   /^zgmini-pc-0[1-6]$/.test(env.RUNNER_NAME??'')&&
   /^[1-9][0-9]{0,18}$/.test(env.GITHUB_RUN_ID??'')&&
   SHA40.test(controlHead??'')&&
   (p.nativeWriterBControlMode===undefined?env.GITHUB_SHA===controlHead:
    p.repositoryVisibility==='public'&&p.nativeWriterBControlMode==='PINNED_CHECKOUT_V1'&&
    SHA40.test(dispatchControlHead??'')&&env.GITHUB_SHA===dispatchControlHead)&&
   // Pin the full reviewed control tree including all installer transitive files.
   controlHead===p.nativeWriterBControlSha&&
   Buffer.isBuffer(adapterBytes)&&sha256(adapterBytes)===p.nativeWriterBAdapterSha256,
   'WRITER_B_NATIVE_SOURCE_OR_HOST_STOP');
 need(Buffer.isBuffer(scope.requestBytes)&&
   Buffer.isBuffer(scope.approvalBytes)&&
   sha256(scope.requestBytes)===p.approvedRequestSha256&&
   sha256(scope.approvalBytes)===p.businessApprovalSha256,
   'WRITER_B_NATIVE_APPROVAL_BYTES_STOP');
 const raw=scope.requestBytes.toString('utf8');
 const parsed=JSON.parse(scope.approvalBytes.toString('utf8'));
 const labels=[{name:ISSUE_LABEL}];
 if(parsed.coreMaintenance==='PAUSE_NEW_STARTS_DRAIN_2400S_V1')
  labels.push({name:EXTENDED_DRAIN_LABEL});
 if(parsed.coreMaintenance==='PAUSE_NEW_STARTS_DRAIN_1200S_V1')
  labels.push({name:DRAIN_1200_LABEL});
 const {request,manifest}=validateWriterBRequestManifest({
  body:raw,labels,manifestBytes:scope.approvalBytes
 });
 // This first CI-native execution intentionally supports only default
 // short-window B; extended pause/Task changes need their own exact scope.
 need(!Object.hasOwn(manifest,'coreMaintenance'),
   'WRITER_B_NATIVE_MAINTENANCE_SCOPE_STOP');
 for(const f of manifest.files){
  if(Object.hasOwn(f,'insertions')){
   for(const x of f.insertions)Object.freeze(x);
   Object.freeze(f.insertions);
  }
  Object.freeze(f);
 }
 for(const f of manifest.protectedFiles)Object.freeze(f);
 for(const c of manifest.runtimeDependencies.consumers){
  Object.freeze(c.dependsOn);Object.freeze(c);
 }
 Object.freeze(manifest.files);Object.freeze(manifest.protectedFiles);
 Object.freeze(manifest.runtimeDependencies.consumers);
 Object.freeze(manifest.runtimeDependencies);
 Object.freeze(manifest);
 const authorization=Object.freeze({
  requestId:request.requestId,chatId:request.chatId,
  manifest,manifestSha256:request.approvalManifestSha256,
  manifestPath:request.approvalManifestPath,
  controlSha:controlHead,issueNumber:null
 });
 VERIFIED_NATIVE.add(authorization);
 return authorization;
}

export function assertAuthenticatedWriterBIssue(authorization){
 need(object(authorization)&&
   (VERIFIED_ISSUES.has(authorization)||VERIFIED_NATIVE.has(authorization)),
   'WRITER_B_UNVERIFIED_ISSUE_STOP');
 return authorization;
}

export function expectedFileMap(manifest){
 validateWriterBManifest(manifest);
 return Object.fromEntries(manifest.files.map(entry=>[entry.path,entry]));
}

