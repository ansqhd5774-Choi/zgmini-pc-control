// A/light: fixed, bounded pre-install byte evidence for already approved Writer B
// scopes. Neither the Issue nor the caller can supply paths or commands.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspectPcSource} from './pc-source-readonly.mjs';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {isSafePreimagePath,PREIMAGE_SOURCE_ROOT} from './preimage-manifest-contract.mjs';
import {deriveNativeAfterPreview} from './native-after-preview-readonly.mjs';
import {validateInsertions} from './insert-only-patch.mjs';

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
const safeOption=value=>value===true?'ENABLED':value===false?'DISABLED':
 value===undefined?'ABSENT':'UNRECOGNIZED';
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
   item.change==='M'&&item.nativeAfter&&Object.keys(item.nativeAfter).sort().join('|')==='candidateSha256|insertions'&&/^[0-9a-f]{64}$/.test(item.nativeAfter.candidateSha256??'')&&Array.isArray(item.nativeAfter.insertions);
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
   if(!/^[0-9a-f]{40}$/.test(candidateSourceSha??''))return {...result,status:'BLOCKED',code:'WRITER_NATIVE_AFTER_CANDIDATE_SOURCE_MISMATCH'};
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
