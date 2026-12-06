// Shared read-only source roles. Callers cannot supply an executable or root.
// A selected release is not evidence that its process is running.
import path from 'node:path';
import {readNativeCoreSnapshotSync} from './core-native-readonly.mjs';
const SHA=/^[a-f0-9]{40}$/;
const norm=p=>path.win32.normalize(p).toLowerCase();
export function classifyCoreSourceContext(snapshot){
 const n=snapshot?.nativeCore;
 if(n?.mode==='LEGACY')return {mode:'LEGACY',status:'LEGACY',nativeCore:n};
 const identities=snapshot?.identities??{};
 const identity=(role,scope)=>{
  const sourceSha=role?.sourceSha,i=identities[sourceSha];
  if(!SHA.test(sourceSha??'')||role?.status!=='VERIFIED'||i?.status!=='VERIFIED'||i.sourceSha!==sourceSha||i.manifestSha256!==role.manifestSha256)return null;
  return {...i,scope,root:'E:/ZGmini/projects/core-releases/'+sourceSha};
 };
 const selected=identity(n?.selected,'SELECTED_NATIVE_RELEASE');
 const active=n?.active?.verified===true?identity(n.active,'EXECUTING_NATIVE_RELEASE'):null;
 const completed=n?.completed?.lineageVerified===true?identity(n.completed,'COMPLETED_NATIVE_RELEASE'):null;
 const nativeCurrent=n?.mode==='NATIVE';
 return {mode:nativeCurrent?'NATIVE':n?.mode==='LEGACY_WITH_NATIVE_HISTORY'?'LEGACY':'UNKNOWN',
  status:selected||active||completed?'VERIFIED':'UNVERIFIED',selected,active,completed,
  operational:nativeCurrent?active??selected:null,recordSource:nativeCurrent?active??completed??selected:null,
  identities,nativeCore:n??null};
}
export function coreSourceContextForDataRoot(dataRoot,{snapshot=readNativeCoreSnapshotSync}={}){
 if(typeof dataRoot!=='string'||norm(dataRoot)!==norm('E:/ZGmini/data')||process.platform!=='win32')return null;
 return classifyCoreSourceContext(snapshot());
}
export function nativeOwnerObservation(context){
 if(!context||context.mode==='LEGACY')return null;
 const n=context.nativeCore,a=n?.active,verified=!!context.active&&a?.verified===true;
 return {status:verified?'PASS':'STATE_UNKNOWN',code:verified?'CORE_NATIVE_TASK_LINKED_LOCK_OWNER_VERIFIED':'CORE_NATIVE_LOCK_OWNER_UNVERIFIED',
  runtimeSourceVerified:verified,runningTaskInstances:verified?1:0,
  sourceIdentity:context.active??null,
  lockOwner:{status:verified?'VERIFIED_ACTIVE_CORE':'UNVERIFIED',...(verified?{pid:a.pid,createdAtMs:a.createdAtMs}:{})},
  authorizesB:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
}
export function coreRecordSourceBinding(context,legacySourceSha=null){
 if(!context||context.mode==='LEGACY')return {sourceSha:SHA.test(legacySourceSha??'')?legacySourceSha:null,scope:'LEGACY_CONFIG',verified:null};
 const i=context.recordSource;
 return {sourceSha:i?.sourceSha??null,scope:i?.scope??'NATIVE_UNVERIFIED',verified:!!i};
}

export function projectCoreSourcePublicSummary(v){
 if(!v||!['PASS','STATE_UNKNOWN'].includes(v.status)||!['NATIVE','LEGACY_WITH_NATIVE_HISTORY'].includes(v.mode))return null;
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)?x:null,hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)?x:null,uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x)?x:null;
 const count=x=>Number.isSafeInteger(x)&&x>=0?x:null,stamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?new Date(x).toISOString():null,code=x=>typeof x==='string'&&/^NATIVE_CORE_[A-Z0-9_]{1,70}$/.test(x)?x:null;
 const states=new Set(['VERIFIED','UNVERIFIED','IDLE','OTHER_LANE','COMPLETE','COMPLETE_WITH_COLLECTION_GAPS','PUBLICATION_NOT_VERIFIED','VERIFIED_WITH_GAPS','FAILED','FAIL','ERROR','PARTIAL','RUNNING']);const status=x=>states.has(x)?x:null;
 const selected=v.selected?.status==='VERIFIED'&&sha(v.selected.sourceSha)&&hash(v.selected.manifestSha256)?{status:'VERIFIED',sourceSha:v.selected.sourceSha,manifestSha256:v.selected.manifestSha256,taskDefinitionSha256:hash(v.selected.taskDefinitionSha256),requestId:uuid(v.selected.requestId),activationId:uuid(v.selected.activationId)}:null;
 const a=v.active,active=a?{status:status(a.status),verified:a.status==='VERIFIED'&&a.verified===true&&!!sha(a.sourceSha)&&!!hash(a.manifestSha256)&&count(a.pid)>0&&count(a.createdAtMs)>0&&!!uuid(a.nativeRunId)&&a.taskOriginVerified===true,sourceSha:sha(a.sourceSha),manifestSha256:hash(a.manifestSha256),pid:count(a.pid),createdAtMs:count(a.createdAtMs),nativeRunId:uuid(a.nativeRunId),taskOriginVerified:a.taskOriginVerified===true}:null;
 const c=v.completed,completed=c?{status:status(c.status),code:code(c.code),lineageVerified:c.status==='VERIFIED'&&c.lineageVerified===true&&!!sha(c.sourceSha)&&!!uuid(c.coreCycleId)&&!!uuid(c.nativeRunId),sourceSha:sha(c.sourceSha),manifestSha256:hash(c.manifestSha256),coreCycleId:uuid(c.coreCycleId),nativeRunId:uuid(c.nativeRunId),pid:count(c.pid),createdAtMs:count(c.createdAtMs),startedAt:stamp(c.startedAt),finalReportAt:stamp(c.finalReportAt),processExitAt:null,processExitTimeVerified:false,collectionStatus:status(c.collectionStatus),writerStatus:status(c.writerStatus),cycleStatus:status(c.cycleStatus),collectionExit:count(c.collectionExit),publicationExit:count(c.publicationExit),allBusinessDataVerified:c.allBusinessDataVerified===true&&c.collectionStatus==='COMPLETE'&&c.writerStatus==='VERIFIED'&&c.cycleStatus==='COMPLETE'&&c.collectionExit===0&&c.publicationExit===0}:null;
 return {status:v.status,mode:v.mode,code:code(v.code),legacySourceSha:sha(v.legacySourceSha),selected,active,selectedDiffersFromActive:!!selected&&active?.verified===true&&selected.sourceSha!==active.sourceSha,completed,policyEnabled:v.policyEnabled===true,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
}
