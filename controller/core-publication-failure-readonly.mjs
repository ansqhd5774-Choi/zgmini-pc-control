import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {nativeCoreForDataRoot} from './core-native-readonly.mjs';

const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const FILES=Object.freeze({
 cycle:'local-cycle-last-run.json',
 completed:'local-core-completed-last-run.json',
 writer:'local-writer-last-run.json',
});
const WRITER_STATUSES=new Set(['VERIFIED','VERIFIED_WITH_GAPS','FAILED','DRY_RUN_PASS','DRY_RUN_PARTIAL']);
const CYCLE_STATUSES=new Set(['COMPLETE','COMPLETE_WITH_COLLECTION_GAPS','PUBLICATION_NOT_VERIFIED']);
const AUX_STATUSES=new Set(['COMPLETE','FAILED_PREVIOUS_INPUTS_PRESERVED','SKIPPED_KOREA_LANE','NOT_APPLICABLE','UNKNOWN']);
const PROGRESS_REASONS=new Set(['AUXILIARY_INPUTS_UNCHANGED','CHECKPOINT_UNAVAILABLE_OR_EARLY_NOT_VERIFIED','AUXILIARY_INPUTS_CHANGED']);
const FAILURE_IDS=new Set([
 'market','korea-calculation','us-breadth-calculation','composite-observed-publication',
 'market-publication','us-breadth-publication','projection-publication:health',
 'projection-publication:earnings','projection-publication:inflation',
 'projection-publication:employment','projection-publication:assetBubble',
 'asset-r10-sidecars-publication','inflation-19-publication','inflation-7-publication',
 'w05-stored-sidecar-publication','ionq-publication','ionq-history-publication',
 'ionq-supplemental-publication','rate-sentiment-publication','korea-publication',
 'cnn-current-publication','cnn-observed-archive-publication',
 'employment-r6-one-year-publication','company-rpo-publication',
 'company-directory-publication','api-connection-health-snapshot',
 'market-calendar-er1-future','market-calendar-r44-delta',
 'market-calendar-taxonomy','market-calendar-sec-taxonomy',
 'earnings-r5-reference-display'
]);
const FAILURE_CODES=new Set([
 'LOCAL_PUBLICATION_NOT_APPROVED','LOCAL_PUBLICATION_SOURCE_MISMATCH',
 'LOCAL_PUBLICATION_SOURCE_DIRTY','LOCAL_SEED_INCOMPLETE',
 'D1_WRITE_FAILED','D1_READBACK_FAILED','D1_READBACK_MISMATCH',
 'D1_READBACK_UNVERIFIED','D1_RESPONSE_INVALID','D1_HTTP_ERROR',
 'OUTPUT_VALIDATION_FAILED','PROJECTION_NOT_READY','PROJECTION_SOURCE_MISSING',
 'PROJECTION_SOURCE_STALE','PROJECTION_BUILD_FAILED','PROJECTION_PUBLICATION_FAILED',
 'MARKET_PUBLICATION_FAILED','MARKET_NOT_READY','MARKET_SOURCE_UNVERIFIED',
 'PUBLICATION_COMPATIBILITY_BLOCKED','PUBLICATION_SOURCE_NOT_APPROVED',
 'PUBLICATION_READBACK_FAILED','PUBLICATION_BODY_MISMATCH',
 'PUBLICATION_LEDGER_WRITE_FAILED','LOCAL_WRITER_FAILED',
 'LOCAL_PUBLICATION_FAILED','LOCAL_D1_CLIENT_FAILED','LOCAL_DATABASE_UNAVAILABLE',
 'EARNINGS_R5_REFERENCE_INPUT_UNVERIFIED','EARNINGS_R5_REFERENCE_CACHE_UNAVAILABLE',
 'EARNINGS_REFERENCE_CACHE_INVALID','EARNINGS_CURRENT_NOT_VERIFIED'
]);
const effects={operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
const unknown=(code,details=null)=>({status:'STATE_UNKNOWN',code,...(details?{bindingEvidence:details}:{}),...effects});
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const safeTime=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&
 new Date(Date.parse(value)).toISOString()===value?value:null;
const safeExit=value=>Number.isInteger(value)&&value>=-1&&value<=255?value:null;
const safeEnum=(value,set)=>typeof value==='string'&&set.has(value)?value:null;

function readFixedJson(dataRoot,name,fileSystem,maxBytes=8*1024*1024){
 const file=path.join(dataRoot,'pc-writer',name);
 let verifiedRoot;
 try{
  const realpath=fileSystem.realpathSync.native??fileSystem.realpathSync;
  verifiedRoot=realpath(dataRoot);
 }catch{return {ok:false,reason:'UNSAFE_FILE'};}
 const result=readFixedReadonlyBytes(file,{verifiedRoot,fileSystem,minBytes:2,maxBytes});
 if(!result.ok)return {ok:false,reason:result.reason};
 let value;
 try{value=JSON.parse(result.bytes.toString('utf8'));}
 catch{return {ok:false,reason:'INVALID_JSON'};}
 if(!value||typeof value!=='object'||Array.isArray(value))return {ok:false,reason:'INVALID_OBJECT'};
 let stat;
 try{stat=fileSystem.lstatSync(file);}
 catch{return {ok:false,reason:'UNREADABLE'};}
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size!==result.bytes.length)
  return {ok:false,reason:'FILE_CHANGED'};
 return {ok:true,value,meta:{bytes:result.bytes.length,sha256:digest(result.bytes),
  modifiedAt:Number.isFinite(stat.mtimeMs)?new Date(stat.mtimeMs).toISOString():null}};
}
function digestUnknownCode(value){
 if(typeof value!=='string'||value.length>120||!/^[A-Z0-9_]{1,120}$/.test(value))return null;
 return createHash('sha256').update(value,'utf8').digest('hex');
}
function projectFailure(item){
 const rawId=typeof item?.id==='string'?item.id:null;
 const id=rawId&&rawId.length<=96&&/^[a-z][a-z0-9:-]{1,95}$/.test(rawId)?
  rawId:FAILURE_IDS.has(rawId)?rawId:'UNCLASSIFIED_STAGE';
 const raw=typeof item?.reason==='string'?item.reason:
  typeof item?.code==='string'?item.code:null;
 const code=raw&&FAILURE_CODES.has(raw)?raw:'UNCLASSIFIED_FAILURE';
 const out={id,code};
 if(code==='UNCLASSIFIED_FAILURE'){
  const hash=digestUnknownCode(raw);
  if(hash)out.failureTokenSha256=hash;
  else if(typeof raw==='string'&&raw.length<=2048)
   out.failureReasonSha256=createHash('sha256').update(raw,'utf8').digest('hex');
 }
 return out;
}
function coreNativeIdentityEvidence(native,request){
 const selected=native?.selected,completed=native?.completed,active=native?.active;
 const activeVerified=active?.verified===true;
 const activeMatches=activeVerified?
  active.sourceSha===selected?.sourceSha&&active.manifestSha256===selected?.manifestSha256:
  active?.status==='IDLE'&&active.verified===false&&native?.selectedDiffersFromActive===false;
 return {
  nativeModeMatches:native?.mode==='NATIVE',
  selectedStatusVerified:selected?.status==='VERIFIED',
  activeIdentityMatches:activeMatches,
  selectedSourceMatchesExpected:selected?.sourceSha===request.expectedNativeSourceSha,
  selectedSourceShaValid:SHA40.test(selected?.sourceSha??''),
  selectedManifestShaValid:SHA64.test(selected?.manifestSha256??''),
  completedStatusVerified:completed?.status==='VERIFIED',
  completedLineageVerified:completed?.lineageVerified===true,
  completedSourceMatchesSelected:completed?.sourceSha===selected?.sourceSha,
  completedManifestMatchesSelected:completed?.manifestSha256===selected?.manifestSha256,
  completedCycleMatchesRequest:completed?.coreCycleId===request.coreCycleId,
  completedNativeRunIdValid:UUID.test(completed?.nativeRunId??''),
 };
}
function validCoreIdentity(native,request){
 return Object.values(coreNativeIdentityEvidence(native,request)).every(Boolean);
}
function coreRecordBindingEvidence(record,request,native){
 const run=record?.coreReleaseExecution;
 const lineage=record?.coreResultLineage;
 return {
  laneCore:record?.lane==='core',
  cycleIdMatches:record?.coreCycleId===request.coreCycleId,
  checkoutSourceMatches:record?.coreCheckoutSourceSha===request.expectedNativeSourceSha,
  releaseSchemaMatches:run?.schema==='ZGMINI_CORE_RELEASE_EXECUTION_V1',
  nativeOriginVerified:run?.nativeOriginVerified===true,
  releaseSourceMatches:run?.coreRelease?.source===request.expectedNativeSourceSha,
  nativeRunIdMatches:run?.runId===native.completed.nativeRunId,
  lineageVerified:lineage?.status==='VERIFIED',
  lineageCycleIdMatches:lineage?.coreCycleId===request.coreCycleId,
  collectionCycleIdMatches:lineage?.collection?.coreCycleId===request.coreCycleId,
  writerCycleIdMatches:lineage?.writer?.coreCycleId===request.coreCycleId,
  writerSourceMatches:lineage?.writer?.source===request.expectedNativeSourceSha,
 };
}
function sameCoreRecord(record,request,native){
 return Object.values(coreRecordBindingEvidence(record,request,native)).every(Boolean);
}

const WRITER_CHILD_STATES=new Set(['READY','UNAVAILABLE','OVERSIZED','INVALID']);
function projectWriterChildError(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 if(typeof value.reason==='string'&&FAILURE_CODES.has(value.reason))return {code:value.reason};
 if(SHA64.test(value.reasonSha256??''))return {code:'UNCLASSIFIED_FAILURE',tokenSha256:value.reasonSha256};
 return {code:'UNCLASSIFIED_FAILURE'};
}
function projectWriterChildFailure(item){
 if(item?.reason==='UNCLASSIFIED_FAILURE'&&SHA64.test(item.reasonSha256??'')){
  const rawId=typeof item.id==='string'?item.id:'';
  const id=rawId.length<=96&&/^[a-z][a-z0-9:-]{1,95}$/.test(rawId)?rawId:'UNCLASSIFIED_STAGE';
  return {id,code:'UNCLASSIFIED_FAILURE',failureTokenSha256:item.reasonSha256};
 }
 return projectFailure(item);
}
function projectWriterChildOutcome(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||
  value.schema!=='CORE_WRITER_CHILD_OUTCOME_V1')return null;
 const receiptState=safeEnum(value.receiptState,WRITER_CHILD_STATES);
 const coreCycleMatches=value.coreCycleMatches===true;
 const sourceMatches=value.sourceMatches===true;
 const bound=coreCycleMatches&&sourceMatches;
 const failureCount=Number.isSafeInteger(value.failureCount)&&value.failureCount>=0&&value.failureCount<=10000?
  value.failureCount:null;
 const failures=bound&&receiptState==='READY'&&Array.isArray(value.failures)?
  value.failures.slice(0,16).map(projectWriterChildFailure):[];
 return {
  receiptState:receiptState??'INVALID',
  processExitCode:safeExit(value.processExitCode),
  processSignal:typeof value.processSignal==='string'&&/^SIG[A-Z0-9]{1,12}$/.test(value.processSignal)?value.processSignal:null,
  processError:projectWriterChildError(value.processError),
  receiptStatus:safeEnum(value.receiptStatus,WRITER_STATUSES),
  receiptError:projectWriterChildError(value.receiptError),
  coreCycleMatches,sourceMatches,bound,
  failureCount:bound?failureCount:null,
  failures,
  failuresTruncated:bound&&value.failuresTruncated===true,
  stdoutSha256:SHA64.test(value.stdoutSha256??'')?value.stdoutSha256:null,
 };
}
export function inspectCorePublicationFailureReadonly(dataRoot,{
 request,nativeCore=null,readNative=()=>nativeCoreForDataRoot(dataRoot),
 fileSystem=fs,
}={}){
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot)||
  !request||!UUID.test(request.coreCycleId??'')||
  !SHA40.test(request.expectedNativeSourceSha??''))
  return unknown('CORE_PUBLICATION_REQUEST_INVALID');
 let native;
 try{native=nativeCore??readNative();}catch{return unknown('CORE_PUBLICATION_NATIVE_IDENTITY_UNAVAILABLE');}
 if(!validCoreIdentity(native,request))
  return unknown('CORE_PUBLICATION_NATIVE_IDENTITY_MISMATCH',{
   native:coreNativeIdentityEvidence(native,request),
  });
 const cycle=readFixedJson(dataRoot,FILES.cycle,fileSystem);
 const completed=readFixedJson(dataRoot,FILES.completed,fileSystem);
 const writer=readFixedJson(dataRoot,FILES.writer,fileSystem);
 for(const item of [cycle,completed]){
  if(!item.ok)return unknown('CORE_PUBLICATION_'+item.reason);
 }
 const latestCycle=cycle.value,done=completed.value;
 const latestLane=safeEnum(latestCycle.lane,new Set(['core','korea']));
 if(!latestLane)return unknown('CORE_PUBLICATION_LATEST_LANE_UNKNOWN');
 const c=latestLane==='core'?latestCycle:done;
 const cycleEvidence=coreRecordBindingEvidence(c,request,native);
 const completedEvidence=coreRecordBindingEvidence(done,request,native);
 if(!sameCoreRecord(done,request,native)||
  (latestLane==='core'&&!sameCoreRecord(latestCycle,request,native)))
  return unknown('CORE_PUBLICATION_CYCLE_BINDING_MISMATCH',{
   cycle:latestLane==='core'?cycleEvidence:coreRecordBindingEvidence(latestCycle,request,native),
   completed:completedEvidence,
  });
 const start=safeTime(c.coreCycleStartedAt),end=safeTime(c.at);
 const lineageWriter=c.coreResultLineage?.writer;
 if(!lineageWriter||lineageWriter.coreCycleId!==request.coreCycleId||
  lineageWriter.source!==request.expectedNativeSourceSha||
  !safeTime(lineageWriter.at)||!WRITER_STATUSES.has(lineageWriter.status)||
  lineageWriter.mode!=='PUBLISH')
  return unknown('WRITER_RECEIPT_NOT_CORE_BOUND');
 const latestWriter=writer.ok?writer.value:null;
 const latestWriterMatches=Boolean(latestWriter&&
  latestWriter.coreCycleId===request.coreCycleId&&
  latestWriter.source===request.expectedNativeSourceSha&&
  latestWriter.at===lineageWriter.at&&latestWriter.status===lineageWriter.status&&
  latestWriter.mode===lineageWriter.mode);
 let w,writerReceipt;
 if(latestWriterMatches){
  w=latestWriter;
  writerReceipt={source:'LATEST_WRITER_RECEIPT',bytes:writer.meta.bytes,sha256:writer.meta.sha256};
 }else{
  const outcomes=[c.progressive?.finalWriterOutcome,c.progressive?.earlyWriterOutcome];
  const embedded=outcomes.find(value=>value?.schema==='CORE_WRITER_CHILD_OUTCOME_V1'&&
   value.receiptState==='READY'&&value.coreCycleMatches===true&&
   value.sourceMatches===true&&value.receiptStatus===lineageWriter.status);
  if(!embedded)return unknown('WRITER_RECEIPT_NOT_CORE_BOUND');
  w={coreCycleId:request.coreCycleId,source:request.expectedNativeSourceSha,
   at:lineageWriter.at,mode:lineageWriter.mode,status:lineageWriter.status,
   failures:Array.isArray(embedded.failures)?embedded.failures.map(item=>({
    id:item.id,reason:item.code??item.reason
   })):[],error:embedded.receiptError?.code??null};
  writerReceipt={source:'COMPLETED_CORE_CHILD_OUTCOME',bytes:null,
   sha256:SHA64.test(embedded.stdoutSha256??'')?embedded.stdoutSha256:null};
 }
 const writerAt=safeTime(w.at);
 if(!start||!end||!writerAt||Date.parse(start)>Date.parse(end)||
  Date.parse(writerAt)<Date.parse(start)||Date.parse(writerAt)>Date.parse(end)||
  w.source!==request.expectedNativeSourceSha||lineageWriter.source!==w.source||
  lineageWriter.at!==w.at||lineageWriter.status!==w.status||
  !WRITER_STATUSES.has(w.status)||w.mode!=='PUBLISH')
  return unknown('CORE_PUBLICATION_WRITER_BINDING_MISMATCH');
 if(done.coreCycleId!==c.coreCycleId||done.at!==c.at||
  done.coreResultLineage?.writer?.at!==w.at||
  done.coreResultLineage?.writer?.source!==w.source)
  return unknown('CORE_PUBLICATION_COMPLETION_RECEIPT_MISMATCH');
 if(!CYCLE_STATUSES.has(c.status)||!Number.isInteger(c.collectionExit)||
  !Number.isInteger(c.publicationExit)||c.progressive?.enabled!==true||
  !safeEnum(c.progressive?.auxiliaryStatus,AUX_STATUSES)||
  !safeEnum(c.progressive?.reason,PROGRESS_REASONS))
  return unknown('CORE_PUBLICATION_PROGRESSIVE_RECEIPT_INCOMPLETE');
 const failures=Array.isArray(w.failures)?w.failures.slice(0,64).map(projectFailure):[];
 const failureCount=Array.isArray(w.failures)?w.failures.length:0;
 const result={
  status:c.publicationExit===0&&w.status==='VERIFIED'&&failureCount===0?'PASS':'PARTIAL',
  code:c.publicationExit===0&&w.status==='VERIFIED'&&failureCount===0?
   'CORE_PUBLICATION_CYCLE_VERIFIED':'CORE_PUBLICATION_FAILURE_STAGE_OBSERVED',
  sourceSha:native.selected.sourceSha,manifestSha256:native.selected.manifestSha256,
  coreCycleId:c.coreCycleId,nativeRunId:native.completed.nativeRunId,
  latestLane,
  cycle:{status:c.status,collectionStatus:safeEnum(c.collectionStatus,new Set(['COMPLETE','PARTIAL','FAILED'])),
   collectionExit:safeExit(c.collectionExit),publicationExit:safeExit(c.publicationExit),
   at:end,startedAt:start},
  progressive:{enabled:true,earlyExit:safeExit(c.progressive.earlyExit),
   auxiliaryStatus:c.progressive.auxiliaryStatus,finalSkipped:c.progressive.finalSkipped===true,
   reason:c.progressive.reason,
   stageTiming:c.progressive.stageTiming&&typeof c.progressive.stageTiming==='object'?{
    totalMs:Number.isSafeInteger(c.progressive.stageTiming.totalMs)&&c.progressive.stageTiming.totalMs>=0?c.progressive.stageTiming.totalMs:null,
    earlyPublicationMs:Number.isSafeInteger(c.progressive.stageTiming.earlyPublicationMs)&&c.progressive.stageTiming.earlyPublicationMs>=0?c.progressive.stageTiming.earlyPublicationMs:null,
    auxiliaryMs:Number.isSafeInteger(c.progressive.stageTiming.auxiliaryMs)&&c.progressive.stageTiming.auxiliaryMs>=0?c.progressive.stageTiming.auxiliaryMs:null,
    checkpointMs:Number.isSafeInteger(c.progressive.stageTiming.checkpointMs)&&c.progressive.stageTiming.checkpointMs>=0?c.progressive.stageTiming.checkpointMs:null,
    finalPublicationMs:Number.isSafeInteger(c.progressive.stageTiming.finalPublicationMs)&&c.progressive.stageTiming.finalPublicationMs>=0?c.progressive.stageTiming.finalPublicationMs:null,
   }:null,
   earlyWriterOutcome:projectWriterChildOutcome(c.progressive.earlyWriterOutcome),
   finalWriterOutcome:projectWriterChildOutcome(c.progressive.finalWriterOutcome)},
  writer:{status:w.status,mode:w.mode,at:writerAt,error:typeof w.error==='string'&&FAILURE_CODES.has(w.error)?w.error:null,
   failureCount,failures:failures.slice(0,16),failuresTruncated:failureCount>16,
   receipt:writerReceipt},
  receipts:{
   cycle:{source:latestLane==='core'?'LATEST_CORE_CYCLE':'COMPLETED_CORE_RECEIPT',bytes:latestLane==='core'?cycle.meta.bytes:completed.meta.bytes,sha256:latestLane==='core'?cycle.meta.sha256:completed.meta.sha256,modifiedAt:latestLane==='core'?cycle.meta.modifiedAt:completed.meta.modifiedAt},
   completed:{bytes:completed.meta.bytes,sha256:completed.meta.sha256,modifiedAt:completed.meta.modifiedAt},
  },
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false,
 };
 if(typeof w.error==='string'&&!FAILURE_CODES.has(w.error)){
  result.writer.error='UNCLASSIFIED_FAILURE';
  const hash=digestUnknownCode(w.error);
  if(hash)result.writer.errorTokenSha256=hash;
 }
 if(failureCount===0&&c.publicationExit!==0){
  result.primaryFailure={id:'UNCLASSIFIED_STAGE',code:'UNCLASSIFIED_FAILURE'};
 }
 else if(failures.length){
  result.primaryFailure=failures[0];
 }
 if(Buffer.byteLength(JSON.stringify(result),'utf8')>16384)
  return unknown('CORE_PUBLICATION_REPORT_TOO_LARGE');
 return result;
}
