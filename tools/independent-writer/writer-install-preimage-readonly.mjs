// A/light: fixed, bounded pre-install byte evidence for already approved Writer B
// scopes. Neither the Issue nor the caller can supply paths or commands.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {TextDecoder} from 'node:util';
import {inspectPcSource} from './pc-source-readonly.mjs';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {isSafePreimagePath,PREIMAGE_SOURCE_ROOT} from './preimage-manifest-contract.mjs';

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const SHA40=/^[0-9a-f]{40}$/i;
const MAX_BYTES=2_000_000;
const CHECKOUT='projects/zgmini-earnings-history-pc-release';
export const CALENDAR_PREIMAGE_FILES=Object.freeze([
 'lib/market-calendar-company-ko.mjs',
 'lib/market-calendar-issuer-alias-coverage.mjs',
 'scripts/pc-writer/market-calendar-er1-auto-output.mjs',
]);
export const EMPLOYMENT_R6_PREIMAGE_FILES=Object.freeze([
 'lib/market-score/employment-r4-bed-provider.mjs',
 'lib/market-score/employment-r4-shadow-store.mjs',
 'lib/market-score/employment-r6-collector.mjs',
 'lib/market-score/employment-r6-contract.mjs',
 'lib/market-score/employment-r6-feature-engine.mjs',
 'lib/market-score/employment-r6-observation-reader.mjs',
 'lib/market-score/employment-r6-provider.mjs',
 'lib/market-score/employment-r6-scheduler.mjs',
 'lib/market-score/employment-r6-store.mjs',
 'scripts/pc-writer/collect-local.mjs',
 'scripts/pc-writer/run-local.mjs',
 'lib/market-score/employment-r6-one-year-read-model.mjs',
 'lib/market-score/employment-r6-window.mjs',
 'scripts/pc-writer/employment-r6-auto-collection.mjs',
 'scripts/pc-writer/employment-r6-auto-publication.mjs',
 'scripts/pc-writer/employment-r6-candidate-locator.mjs',
 'scripts/pc-writer/employment-r6-one-year-stage.mjs',
 'scripts/pc-writer/employment-r6-pit-coverage.mjs',
 'worker/employment-r6-public-display.mjs',
]);
const sourceState=(value)=>typeof value==='string'&&SHA40.test(value)?value.toLowerCase():null;
const empty=(path,expectedEffect)=>({path,expectedEffect,exists:null,sha256:null,
  state:'NOT_OBSERVED',trackedDirty:null});
const inside=(root,file)=>{const rel=path.relative(root,file);
 return rel!==''&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel);};
const nativePatchStop=code=>{throw Object.assign(new Error(code),{code});};
const nativePatchNeed=(ok,code)=>{if(!ok)nativePatchStop(code);};
const nativePatchSha256=x=>createHash('sha256').update(x).digest('hex');
// Fixed selectors for PC Core only. They match syntax, never arbitrary values,
// and still require the exact 64-hex PC preimage + approved after SHA at B.
const NATIVE_PATCH_SEC_CORE_PATH='scripts/pc-writer/collect-local.mjs';
const NATIVE_PATCH_SEC_CORE_SELECTORS=Object.freeze({
 '@zgmini:sec-core:entry':/^\s*(?:export\s+)?(?:default\s+)?async\s+function\s+collectLocal\s*\(/,
 '@zgmini:sec-core:quota':/^\s*(?:const|let)\s+quota\s*=\s*createQuotaFetch\s*\(/
});
export function insertionAnchorIndices(lines,anchor,{filePath=null}={}){
 if(typeof anchor!=='string'||!Array.isArray(lines))
  nativePatchStop('WRITER_B_INSERT_CONTRACT_STOP');
 if(anchor.startsWith('@zgmini:sec-core:')){
  nativePatchNeed(Object.hasOwn(NATIVE_PATCH_SEC_CORE_SELECTORS,anchor),'WRITER_B_INSERT_SELECTOR_UNKNOWN_STOP');
  nativePatchNeed(filePath===NATIVE_PATCH_SEC_CORE_PATH,'WRITER_B_INSERT_SELECTOR_TARGET_STOP');
  const pattern=NATIVE_PATCH_SEC_CORE_SELECTORS[anchor];
  return lines.flatMap((line,index)=>pattern.test(line)?[index]:[]);
 }
 return lines.flatMap((line,index)=>line===anchor?[index]:[]);
}
const nativePatchKeys=(obj,list)=>obj!==null&&typeof obj==='object'&&
 !Array.isArray(obj)&&Object.keys(obj).length===list.length&&
 list.every(k=>Object.hasOwn(obj,k));

// Exact-line replacement is an explicit, narrowly scoped overlay effect.
// The older insertion-only preview contract continues to reject it.
const EXACT_REPLACE_PATHS=new Set(['scripts/pc-writer/local-cycle.mjs','scripts/pc-writer/run-local.mjs']);
export function validateInsertions(insertions,{filePath=null}={}){
 nativePatchNeed(Array.isArray(insertions)&&insertions.length>=1&&insertions.length<=16,
  'WRITER_B_INSERT_COUNT_STOP');
 let total=0;
 const seen=new Set();
 for(const op of insertions){
  nativePatchNeed(nativePatchKeys(op,['anchor','position','text'])&&
   (['before','after'].includes(op.position)||
    op.position==='replace-exact'&&EXACT_REPLACE_PATHS.has(filePath))&&
   typeof op.anchor==='string'&&op.anchor.length>=8&&op.anchor.length<=500&&
   !/[\r\n\0]/.test(op.anchor)&&
   typeof op.text==='string'&&op.text.length>=2&&op.text.length<=4096&&
   op.text.endsWith('\n')&&!op.text.includes('\r')&&!op.text.includes('\0'),
   'WRITER_B_INSERT_CONTRACT_STOP');
  if(op.position==='replace-exact'){
   nativePatchNeed(!op.anchor.startsWith('@zgmini:')&&op.text.slice(0,-1)!==op.anchor,'WRITER_B_EXACT_REPLACE_CONTRACT_STOP');
  }
  if(op.anchor.startsWith('@zgmini:sec-core:'))
   nativePatchNeed(Object.hasOwn(NATIVE_PATCH_SEC_CORE_SELECTORS,op.anchor),'WRITER_B_INSERT_SELECTOR_UNKNOWN_STOP');
  total+=Buffer.byteLength(op.anchor)+Buffer.byteLength(op.text);
  nativePatchNeed(total<=12000,'WRITER_B_INSERT_BYTES_STOP');
  nativePatchNeed(!seen.has(op.anchor),'WRITER_B_INSERT_DUPLICATE_ANCHOR_STOP');
  seen.add(op.anchor);
 }
 return insertions;
}

export function applyApprovedInsertions(original,insertions,{filePath=null}={}){
 nativePatchNeed(Buffer.isBuffer(original)&&original.length>=1&&original.length<=2_000_000,
  'WRITER_B_INSERT_PREIMAGE_BYTES_STOP');
 validateInsertions(insertions,{filePath});
 let source;
 try{source=new TextDecoder('utf-8',{fatal:true}).decode(original);}
 catch{nativePatchStop('WRITER_B_INSERT_PREIMAGE_UTF8_STOP');}
 nativePatchNeed(!source.includes('\0'),'WRITER_B_INSERT_PREIMAGE_UTF8_STOP');
 const crlf=source.includes('\r\n');
 nativePatchNeed(!crlf||!source.replaceAll('\r\n','').includes('\r'),
  'WRITER_B_INSERT_MIXED_NEWLINE_STOP');
 nativePatchNeed(crlf||!source.includes('\r'),'WRITER_B_INSERT_MIXED_NEWLINE_STOP');
 const newline=crlf?'\r\n':'\n';
 const lines=source.split(newline);
 const prepared=[];
 const positions=new Set();
 for(const op of insertions){
  const matches=insertionAnchorIndices(lines,op.anchor,{filePath});
  nativePatchNeed(matches.length===1,'WRITER_B_INSERT_ANCHOR_MATCH_STOP');
  const index=matches[0];
  // Windows PC source may legitimately omit its terminal newline. Inserting
  // after its final unterminated line would change that original line, so
  // reject only that placement rather than blocking the whole source.
  nativePatchNeed(source.endsWith(newline)||op.position!=='after'||index<lines.length-1,
   'WRITER_B_INSERT_UNTERMINATED_EOF_APPEND_STOP');
  nativePatchNeed(!positions.has(index),'WRITER_B_INSERT_ANCHOR_OVERLAP_STOP');
  positions.add(index);
  prepared.push({anchorIndex:index,index:index+(op.position==='after'?1:0),
   remove:op.position==='replace-exact'?1:0,text:op.text.slice(0,-1).split('\n')});
 }
 // Splice from the bottom so original line offsets never drift.
 // Preserve legacy insertion-only ordering; mixed edits use original anchors.
 const replaced=prepared.some(op=>op.remove===1);
 prepared.sort((a,b)=>replaced?b.anchorIndex-a.anchorIndex:b.index-a.index);
 for(const op of prepared)lines.splice(op.index,op.remove,...op.text);
 const patched=Buffer.from(lines.join(newline),'utf8');
 nativePatchNeed((replaced?!patched.equals(original):patched.length>original.length)&&patched.length>=1&&patched.length<=2_000_000,
  'WRITER_B_INSERT_RESULT_BYTES_STOP');
 return patched;
}


const nativeAfterSha256=b=>createHash('sha256').update(b).digest('hex');
const SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9-]{36}$/;
const safeRel=p=>typeof p==='string'&&/^(?:lib|worker|scripts\/pc-writer)\/[A-Za-z0-9][A-Za-z0-9_./-]{0,150}\.mjs$/.test(p)&&!p.split('/').some(x=>!x||x==='.'||x==='..');
const nativeAfterInside=(root,file)=>{const rel=path.relative(root,file);return rel!==''&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel);};
const nativeAfterFailure=code=>({status:'STATE_UNKNOWN',code,nativeAfter:[],providerCalls:0,d1Writes:0,operationalWrites:0});
function nativeAfterRead(file,root,{fileSystem=fs,maxBytes=2_000_000,minBytes=1}={}){
 const r=readFixedReadonlyBytes(file,{fileSystem,verifiedRoot:root,minBytes,maxBytes});
 if(!r.ok)throw Error('NATIVE_AFTER_'+r.reason);
 return r.bytes;
}
function nativeAfterStamp(file,fileSystem=fs){
 const x=fileSystem.lstatSync(file);
 if(!x.isFile()||x.isSymbolicLink()||x.nlink!==1)throw Error('NATIVE_AFTER_FILE_IDENTITY_STOP');
 return [x.dev,x.ino,x.size,x.mtimeMs,x.ctimeMs].join(':');
}
function nativeAfterGitHead(root,runGit){
 const v=runGit(root,['rev-parse','HEAD']);
 if(typeof v!=='string'||!SHA40.test(v.trim()))throw Error('NATIVE_AFTER_GIT_HEAD_STOP');
 return v.trim();
}
export function deriveNativeAfterPreview({dataRoot,candidateRoot,candidateSourceSha,files,fileSystem=fs,strictWindowsRoots=true,runGit=(cwd,args)=>execFileSync('git',['-c','maintenance.auto=false','-c','gc.auto=0','-c','core.fsmonitor=false',...args],{cwd,encoding:'utf8',windowsHide:true,timeout:30000})}={}){
 try{
  if((strictWindowsRoots&&process.platform!=='win32')||!path.isAbsolute(dataRoot??'')||!path.isAbsolute(candidateRoot??'')||!SHA40.test(candidateSourceSha??'')||!Array.isArray(files)||files.length<1||files.length>32)return nativeAfterFailure('NATIVE_AFTER_ARGUMENTS_STOP');
  const data=fileSystem.realpathSync.native(dataRoot),base=path.dirname(data);
  if(path.basename(data).toLowerCase()!=='data'||path.basename(base).toLowerCase()!=='zgmini'||(strictWindowsRoots&&path.parse(base).root.toLowerCase()!=='e:\\'))return nativeAfterFailure('NATIVE_AFTER_DATA_ROOT_STOP');
  const candidate=fileSystem.realpathSync.native(candidateRoot);
  const expectedCandidate=path.resolve(base,'projects','zgmini-earnings-history-pc-release');
  if(candidate.toLowerCase()!==expectedCandidate.toLowerCase()||
   !nativeAfterInside(base,candidate)||fileSystem.lstatSync(candidate).isSymbolicLink()||
   !fileSystem.lstatSync(candidate).isDirectory())return nativeAfterFailure('NATIVE_AFTER_CANDIDATE_ROOT_STOP');
  if(nativeAfterGitHead(candidate,runGit)!==candidateSourceSha)
   return nativeAfterFailure('NATIVE_AFTER_CANDIDATE_HEAD_STOP');
  if(runGit(candidate,['status','--porcelain','--untracked-files=all']).trim()!=='')
   return nativeAfterFailure('NATIVE_AFTER_CANDIDATE_DIRTY_STOP');
  const configPath=path.join(data,'pc-writer','config.json');
  const configBytes=nativeAfterRead(configPath,data,{fileSystem,maxBytes:131072,minBytes:2}),config=JSON.parse(configBytes.toString('utf8'));
  const selector=config?.coreRelease;
  if(!selector||!UUID.test(selector.requestId??'')||!SHA40.test(selector.source??'')||!SHA64.test(selector.manifestSha256??''))return nativeAfterFailure('NATIVE_AFTER_NATIVE_SELECTOR_MISSING');
  const parent=path.join(base,'projects','core-releases');
  const expectedRoot=path.join(parent,selector.source),root=fileSystem.realpathSync.native(expectedRoot);
  if(root.toLowerCase()!==path.resolve(expectedRoot).toLowerCase()||!nativeAfterInside(parent,root)||fileSystem.lstatSync(root).isSymbolicLink()||!fileSystem.lstatSync(root).isDirectory())return nativeAfterFailure('NATIVE_AFTER_NATIVE_ROOT_STOP');
  if(nativeAfterGitHead(root,runGit)!==selector.source)return nativeAfterFailure('NATIVE_AFTER_NATIVE_HEAD_DRIFT');
  const journalRoot=path.join(data,'pc-writer','writer-b-install-once'),manifestPath=path.join(journalRoot,selector.requestId,'core-runtime.json');
  const manifestBytes=nativeAfterRead(manifestPath,journalRoot,{fileSystem,maxBytes:32*1024*1024,minBytes:100});
  if(nativeAfterSha256(manifestBytes)!==selector.manifestSha256)return nativeAfterFailure('NATIVE_AFTER_NATIVE_MANIFEST_SHA_STOP');
  const manifest=JSON.parse(manifestBytes.toString('utf8'));
  if(manifest.schema!=='ZGMINI_NATIVE_CORE_RELEASE_V1'||manifest.source!==selector.source||path.resolve(manifest.root).toLowerCase()!==path.resolve(root).toLowerCase()||!Array.isArray(manifest.files))return nativeAfterFailure('NATIVE_AFTER_NATIVE_MANIFEST_IDENTITY_STOP');
  const out=[];
  for(const f of files){
   if(!f||!safeRel(f.path)||f.change!=='M'||!f.nativeAfter||Object.keys(f).sort().join('|')!=='change|nativeAfter|path')return nativeAfterFailure('NATIVE_AFTER_SCOPE_STOP');
   const patch=f.nativeAfter;
   if(!patch||Object.keys(patch).sort().join('|')!=='insertions'||!Array.isArray(patch.insertions))return nativeAfterFailure('NATIVE_AFTER_PATCH_SCOPE_STOP');
   validateInsertions(patch.insertions,{filePath:f.path});
   const nativeFile=path.join(root,...f.path.split('/')),candidateFile=path.join(candidate,...f.path.split('/'));
   const nativeStamp=nativeAfterStamp(nativeFile,fileSystem),candidateStamp=nativeAfterStamp(candidateFile,fileSystem);
   const nativeBytes=nativeAfterRead(nativeFile,root,{fileSystem}),candidateBytes=nativeAfterRead(candidateFile,candidate,{fileSystem});
   const manifestFile=manifest.files.find(x=>x.path===f.path);
   if(!manifestFile||!SHA64.test(manifestFile.sha256??'')||manifestFile.sha256!==nativeAfterSha256(nativeBytes))return nativeAfterFailure('NATIVE_AFTER_MANIFEST_FILE_DRIFT');
   const beforeSha256=nativeAfterSha256(nativeBytes),candidateSha256=nativeAfterSha256(candidateBytes);
   const nativeText=new TextDecoder('utf-8',{fatal:true}).decode(nativeBytes);
   const newline=nativeText.includes('\r\n')?'\r\n':'\n';
   for(const op of patch.insertions){
    const approvedBlock=op.text.slice(0,-1).split('\n').join(newline);
    if(approvedBlock&&nativeText.includes(approvedBlock))return nativeAfterFailure('NATIVE_AFTER_PATCH_ALREADY_PRESENT');
   }
   const after=applyApprovedInsertions(nativeBytes,patch.insertions,{filePath:f.path}),afterSha256=nativeAfterSha256(after);
   if(nativeAfterStamp(nativeFile,fileSystem)!==nativeStamp||nativeAfterStamp(candidateFile,fileSystem)!==candidateStamp)return nativeAfterFailure('NATIVE_AFTER_FILE_CHANGED_DURING_READ');
   out.push({path:f.path,nativeSourceSha:selector.source,nativeManifestSha256:selector.manifestSha256,beforeSha256,candidateSha256,afterSha256,insertions:patch.insertions.length});
  }
  const freshConfig=nativeAfterRead(configPath,data,{fileSystem,maxBytes:131072,minBytes:2});
  const freshManifest=nativeAfterRead(manifestPath,journalRoot,{fileSystem,maxBytes:32*1024*1024,minBytes:100});
  if(!freshConfig.equals(configBytes)||!freshManifest.equals(manifestBytes)||nativeAfterGitHead(root,runGit)!==selector.source||nativeAfterGitHead(candidate,runGit)!==candidateSourceSha||runGit(candidate,['status','--porcelain','--untracked-files=all']).trim()!=='')return nativeAfterFailure('NATIVE_AFTER_PIN_CHANGED_DURING_READ');
  return {status:'PASS',code:'NATIVE_AFTER_HASH_DERIVED_READONLY',nativeSourceSha:selector.source,nativeManifestSha256:selector.manifestSha256,candidateSourceSha,nativeAfter:out,providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false};
 }catch(e){return nativeAfterFailure(typeof e?.message==='string'&&/^NATIVE_AFTER_[A-Z0-9_]+$/.test(e.message)?e.message:'NATIVE_AFTER_READONLY_UNVERIFIED');}
}

const safeOption=value=>value===true?'ENABLED':value===false?'DISABLED':
 value===undefined?'ABSENT':'UNRECOGNIZED';
export function validateNativeAfterIntent(value,{filePath}={}){
 if(!value||typeof value!=='object'||Array.isArray(value)||
   Object.keys(value).sort().join('|')!=='insertions'||!Array.isArray(value.insertions))
  return false;
 try{validateInsertions(value.insertions,{filePath});return true;}catch{return false;}
}

const approvedScope=value=>{
 if(value===null||value===undefined)return null;
 if(value?.scope!=='APPROVED_MANIFEST'||value.sourceRoot!==PREIMAGE_SOURCE_ROOT||
   typeof value.manifestPath!=='string'||
   !/^approvals\/writer-preimage\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(value.manifestPath)||
   !/^[0-9a-f]{64}$/.test(value.manifestSha256??'')||
   !Array.isArray(value.files)||value.files.length<1||value.files.length>32)
   return false;
 const seen=new Set();
 for(const item of value.files){
  const normal=item&&Object.keys(item).sort().join('|')==='change|path';
  const native=item&&Object.keys(item).sort().join('|')==='change|nativeAfter|path'&&
   item.change==='M'&&validateNativeAfterIntent(item.nativeAfter,{filePath:item.path});
  if(!(normal||native)||!isSafePreimagePath(item.path)||!['M','A'].includes(item.change)||seen.has(item.path.toLowerCase()))return false;
  if(native){try{validateInsertions(item.nativeAfter.insertions,{filePath:item.path});}catch{return false;}}
  seen.add(item.path.toLowerCase());
 }
 return value;
};

/** Return only the two public opt-in states; never return the rest of config. */
export function readR6OptInStatus(dataRoot,{fileSystem=fs}={}){
 const states={employmentR6AutoCollection:'UNKNOWN',
  employmentR6OneYearAutoPublication:'UNKNOWN'};
 const bytes=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','config.json'),
  {fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131_072});
 if(!bytes.ok)return {status:'STATE_UNKNOWN',keys:states,configSha256:null,reason:bytes.reason};
 try{
  const config=JSON.parse(bytes.bytes.toString('utf8'));
  if(!config||typeof config!=='object'||Array.isArray(config))
   return {status:'STATE_UNKNOWN',keys:states,configSha256:null,reason:'CONFIG_INVALID'};
  return {status:'PASS',configSha256:sha256(bytes.bytes),keys:{
   employmentR6AutoCollection:safeOption(config.employmentR6AutoCollection),
   employmentR6OneYearAutoPublication:safeOption(config.employmentR6OneYearAutoPublication),
  },reason:null};
 }catch{return {status:'STATE_UNKNOWN',keys:states,configSha256:null,reason:'CONFIG_INVALID'};}
}

/** The caller may inject fixture dependencies, but never a file list. */
export function inspectWriterInstallPreimage(dataRoot,{coreTaskXml,
 fileSystem=fs,inspectSource=inspectPcSource,strictPlatform=true,
 approvedPreimageScope=null,candidateSourceSha=null}={}){
 const scope=approvedScope(approvedPreimageScope);
 const result={status:'STATE_UNKNOWN',code:'WRITER_PREIMAGE_SOURCE_UNVERIFIED',
  observedAt:new Date().toISOString(),
  evidenceLevel:'FIXED_CHECKOUT_NOT_LIVE_CORE_PROCESS',runtimeSourceVerified:false,
  sourceRoot:null,sourceRootAbsolute:null,sourceHead:null,
  approvedConfigSource:null,checkpointSource:null,
  sourceIdentityConsistent:false,coreTaskSourceLinked:false,
  taskLaunchers:[],
  r6Config:{status:'STATE_UNKNOWN',configSha256:null,
   keys:{employmentR6AutoCollection:'UNKNOWN',
   employmentR6OneYearAutoPublication:'UNKNOWN'}},
  calendar:CALENDAR_PREIMAGE_FILES.map(p=>empty(p,p===CALENDAR_PREIMAGE_FILES[2]?'M':'A')),
  employmentR6:EMPLOYMENT_R6_PREIMAGE_FILES.map((p,i)=>empty(p,i<11?'M':'A')),
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
 if(scope===false)return {...result,status:'BLOCKED',code:'WRITER_PREIMAGE_SCOPE_UNAPPROVED'};
 if(scope){result.scopedPreimage={manifestPath:scope.manifestPath,
  manifestSha256:scope.manifestSha256,files:scope.files.map(x=>empty(x.path,x.change))};}
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot)||
    (strictPlatform&&process.platform!=='win32'))return result;
 let data,base;
 try{
  data=fileSystem.realpathSync.native(dataRoot);
  base=path.dirname(data);
  if(path.basename(data).toLowerCase()!=='data'||
     path.basename(base).toLowerCase()!=='zgmini'||
     (strictPlatform&&path.parse(base).root.toLowerCase()!=='e:\\'))return result;
 }catch{return result;}
 result.r6Config=readR6OptInStatus(data,{fileSystem});
 let trace;
 // The approved scoped response uses identity, launcher, Git dirty and
 // checkpoint fields, not the full-source module inventories. Keep legacy
 // fixed-22 and ordinary full diagnostics unchanged.
 try{trace=inspectSource({dataRoot:data,coreTaskXml,...(scope?{includeInventory:false}:{})});}
 catch{return {...result,code:'WRITER_PREIMAGE_TASK_TRACE_UNAVAILABLE'};}
 result.taskLaunchers=(trace?.tracedLaunchers??[])
  .filter(x=>typeof x?.path==='string'&&/^[a-z0-9._\/-]{1,180}$/i.test(x.path)&&
   /^[0-9a-f]{64}$/i.test(x.sha256??''))
  .slice(0,8).map(x=>({path:x.path,sha256:x.sha256}));
 const direct=trace?.sourceResolved===true&&sourceState(trace?.sourceHead);
 const historical=trace?.historicalCheckoutCandidate;
 const candidate=direct?{
   relative:trace.sourceRoot,head:trace.sourceHead,clean:Array.isArray(trace.trackedDirty)&&
    trace.trackedDirty.length===0&&trace.trackedDirtyTruncated!==true,
   dirtyPaths:Array.isArray(trace.trackedDirty)?trace.trackedDirty:[],
   dirtyComplete:trace.trackedDirtyTruncated!==true,
   type:'TASK_STATIC_CHAIN',
  }:historical?.gitVerified===true&&sourceState(historical.head)?{
   relative:historical.sourceRoot,head:historical.head,
   clean:historical.trackedDirty===false,dirtyPaths:[],
   dirtyComplete:historical.trackedDirty===false,type:'HISTORICAL_CHECKOUT',
  }:null;
 if(!candidate||candidate.relative!==CHECKOUT){
  // Safe, bounded outcome only: no Git stderr, command line, paths outside
  // the fixed checkout, credential, or source contents may be returned.
  const checkoutFailureReason=trace?.sourceResolved===true?
   trace.sourceRoot!==CHECKOUT?'TASK_CHAIN_CHECKOUT_MISMATCH':'TASK_CHAIN_HEAD_UNVERIFIED':
   !historical?'HISTORICAL_CHECKOUT_NOT_DISCOVERED':
   historical.sourceRoot!==CHECKOUT?'HISTORICAL_CHECKOUT_MISMATCH':
   historical.gitVerified!==true?'HISTORICAL_GIT_UNVERIFIED':
   !sourceState(historical.head)?'HISTORICAL_HEAD_UNVERIFIED':
   'CHECKOUT_CANDIDATE_UNVERIFIED';
  return {...result,code:'WRITER_PREIMAGE_CHECKOUT_NOT_CORROBORATED',checkoutFailureReason};
 }
 const candidatePath=path.resolve(base,...CHECKOUT.split('/'));
 let source;
 try{
  source=fileSystem.realpathSync.native(candidatePath);
  if(!inside(base,source)||!fileSystem.lstatSync(source).isDirectory()||
     fileSystem.lstatSync(source).isSymbolicLink())throw Error('INVALID');
 }catch{return {...result,code:'WRITER_PREIMAGE_CHECKOUT_PATH_UNVERIFIED'};}
 const configSource=sourceState(trace?.configApprovedSha);
 const checkpointSource=sourceState(trace?.lastWriterEvidence?.sourceHead);
 result.sourceRoot=CHECKOUT;result.sourceRootAbsolute=source;
 result.sourceHead=sourceState(candidate.head);
 result.approvedConfigSource=configSource;result.checkpointSource=checkpointSource;
 result.coreTaskSourceLinked=!!direct;
 result.sourceIdentityConsistent=Boolean(candidate.clean&&configSource===result.sourceHead&&
  checkpointSource===result.sourceHead&&trace?.lastWriterEvidence?.status==='VERIFIED');
  function filesFor(filenames,isModified){
  return filenames.map((relative,index)=>{
   const expectedEffect=isModified(relative,index)?'M':'A';
   const item={...empty(relative,expectedEffect),
    gitTracked:'UNKNOWN',existingAdditionCollision:false};
   const filename=path.join(source,...relative.split('/'));
   const read=readFixedReadonlyBytes(filename,{fileSystem,verifiedRoot:source,
    maxBytes:MAX_BYTES});
   if(!read.ok){item.state=read.reason==='MISSING'?'ABSENT':read.reason;
    item.exists=read.reason==='MISSING'?false:null;return item;}
   item.state='PRESENT';item.exists=true;item.sha256=sha256(read.bytes);
   if(candidate.dirtyComplete&&expectedEffect==='M')
    item.trackedDirty=candidate.dirtyPaths.includes(relative);
   if(expectedEffect==='A')item.existingAdditionCollision=true;
   return item;
  });
 }
 if(scope){
  // Scoped requests read only the approved manifest's bounded paths. Existing
  // seven-field requests keep the exact historical 22-path result unchanged.
  result.scopedPreimage.files=filesFor(scope.files.map(x=>x.path),(_,i)=>
   scope.files[i].change==='M');
  const nativeTargets=scope.files.filter(x=>x.nativeAfter);
  if(nativeTargets.length){
   if(!/^[0-9a-f]{40}$/.test(candidateSourceSha??'')||
      candidateSourceSha!==result.sourceHead||candidate?.clean!==true)
    return {...result,status:'BLOCKED',code:'WRITER_NATIVE_AFTER_CANDIDATE_SOURCE_MISMATCH'};
   const preview=deriveNativeAfterPreview({dataRoot:data,candidateRoot:source,
    candidateSourceSha,files:nativeTargets,fileSystem});
   result.scopedPreimage.nativeAfterStatus={status:preview.status,code:preview.code,
    nativeSourceSha:preview.nativeSourceSha??null,nativeManifestSha256:preview.nativeManifestSha256??null,candidateSourceSha:preview.candidateSourceSha??null};
   if(preview.status!=='PASS')return {...result,status:'BLOCKED',code:'WRITER_NATIVE_AFTER_PREVIEW_UNVERIFIED'};
   for(const item of preview.nativeAfter){
    const target=result.scopedPreimage.files.find(x=>x.path===item.path);
    if(target)target.nativeAfter=item;
   }
  }
 }else{
  result.calendar=filesFor(CALENDAR_PREIMAGE_FILES,(_,i)=>i===2);
  result.employmentR6=filesFor(EMPLOYMENT_R6_PREIMAGE_FILES,(_,i)=>i<11);
 }
 result.status='PASS';result.code=scope?'WRITER_APPROVED_PREIMAGE_READONLY':'WRITER_FIXED_PREIMAGE_READONLY';
 return result;
}
