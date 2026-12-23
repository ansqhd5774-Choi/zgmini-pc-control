// Pure projection of independently collected local evidence. Not a host reader.
import {validateRequest,assessResult} from './independent-cas-contract.mjs';

// This operation is registered on the authenticated PC Job lane only.
// Independent A/B has no approved public-readback registry and fails closed.
const projectPublicReadbackEvidence=null;

// One technical-evidence contract for PC Job and independent A/B. This is not
// a projection of raw data, configuration, command lines or exception messages.
export function publicTechnicalCode(value){
 return typeof value==='string'&&/^[A-Z][A-Z0-9_]{0,99}$/.test(value)&&
  !/(?:DO_NOT_PUBLISH|CANARY)|^(?:SECRET|TOKEN|PASSWORD|API_KEY|AUTHORIZATION|PRIVATE_KEY)_/.test(value)?value:null;
}
const secretKey=key=>/(?:secret|token|password|credential|authorization|cookie|api.?key|private.?key)/i.test(key);
const hashKey=key=>/(?:sha(?:1|256)?|hash|digest|oid)$/i.test(key);
const enumKey=key=>/^(?:schema|kind|status|code|reason|lastPass|firstFail|guardCheck|preimageCheck|evidenceLevel|mode|phase|stage|state|sourceKind|source|expectedEffect|fileState|reportUploadStatus|reportUploadCode|commentUploadStatus|commentUploadCode|workflowState|operationalRecovery|writerStatus|coreReleaseMode|hashRepresentation|filesHashRepresentation|lastStage)$/i.test(key);
const numericKey=key=>/(?:count|bytes|size|length|offset|index|attempt|seat|pid|exit|ms|samples|streak|writes|calls|instances|processes|lines|insertions|version|seconds|minutes|files|state|^at$|AtMs$)/i.test(key)||key==='totalMiB'||key==='freeMiB';
const identifierKey=key=>/^(?:requestId|chatId|jobId|runId|nativeRunId|coreCycleId|activationId|operation|id|scope|sourceRepository|controlRepository|repository|sourceBranch|preimageRequestId)$/i.test(key);
const pathKey=key=>/(?:path|file|module|manifestPath)$/i.test(key);
const relative=value=>typeof value==='string'&&value.length<=240&&/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(value)&&!value.split('/').some(p=>p==='.'||p==='..');
const privateField=key=>secretKey(key)||/^(?:config|rawConfig|environment|env|raw|command|commandLine|stdout|stderr|message|stack|error|args|headers|sourceRootAbsolute)$/i.test(key);
const CORE_BINDING_FIELDS=Object.freeze([
 'laneCore','cycleIdMatches','checkoutSourceMatches','releaseSchemaMatches',
 'nativeOriginVerified','releaseSourceMatches','nativeRunIdMatches','lineageVerified',
 'lineageCycleIdMatches','collectionCycleIdMatches','writerCycleIdMatches','writerSourceMatches'
]);
function projectCoreBindingEvidence(value,pointer,missing){
 if(!value||typeof value!=='object'||Array.isArray(value)){
  missing.push(pointer);return undefined;
 }
 const out={};let valid=true;
 for(const group of ['cycle','completed']){
  const row=value[group];
  if(!row||typeof row!=='object'||Array.isArray(row)){
   missing.push(pointer+'/'+group);valid=false;continue;
  }
  const keys=Object.keys(row);
  for(const key of keys)if(!CORE_BINDING_FIELDS.includes(key)){
   missing.push(pointer+'/'+group+'/UNAPPROVED_FIELD');valid=false;
  }
  const projected={};
  for(const key of CORE_BINDING_FIELDS){
   if(typeof row[key]!=='boolean'){
    missing.push(pointer+'/'+group+'/'+key);valid=false;
   }else projected[key]=row[key];
  }
  out[group]=projected;
 }
 for(const key of Object.keys(value))if(!['cycle','completed'].includes(key)){
  missing.push(pointer+'/UNAPPROVED_FIELD');valid=false;
 }
 return valid?out:undefined;
}
export function projectTechnicalEvidence(value,projectPublicReadbackResult=projectPublicReadbackEvidence){
 const missing=[],omitted=[];let nodes=0;
 const walk=(v,key,pointer,depth)=>{
  if(++nodes>100000||depth>40){missing.push(pointer);return undefined;}
  if(privateField(key)){omitted.push(pointer);return undefined;}
  // Only fixed Core/Korea scheduler hashes; never expose XML or arbitrary task names.
  if(pointer==='/core/taskXmlHashes'){
   if(!v||typeof v!=='object'||Array.isArray(v)){missing.push(pointer);return undefined;}
   const out={};
   for(const name of ['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea']){
    const hash=v[name];
    if(Object.hasOwn(v,name)&&typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash))out[name]=hash;
    else missing.push(pointer+'/'+name);
   }
   for(const name of Object.keys(v))if(!Object.hasOwn(out,name))omitted.push(pointer);
   return out;
  }
  if(v?.schema==='ZGMINI_PUBLIC_READBACK_RESULT_V1'){
   const projected=typeof projectPublicReadbackResult==='function'?projectPublicReadbackResult(v):null;
   if(projected)return projected;
   missing.push(pointer+'/publicReadback');return undefined;
  }
  // Only the fixed shared-resource failure verdict may return a bounded diagnostic.
  if(key==='diagnosticCode'){
   if(pointer==='/diagnosticCode'&&value?.status==='STATE_UNKNOWN'&&
      value?.code==='SHARED_RESOURCE_READONLY_PROBE_UNAVAILABLE'&&
      ["WINDOWS_TASK_REQUIRED","DATA_ROOT_UNVERIFIED","WRITER_ROOT_UNVERIFIED","CONFIG_UNVERIFIED","CONFIG_READ_DRIFT","CONFIG_SOURCE_UNVERIFIED","TASK_XML_UNVERIFIED","TASK_PROBE_UNAVAILABLE","TASK_PROBE_FAILED","NATIVE_SOURCE_UNVERIFIED","UNCLASSIFIED_PROBE_FAILURE"].includes(v))return v;
   omitted.push(pointer);return undefined;
  }
  if(v===null)return null;
  if(Array.isArray(v))return v.map((x,i)=>walk(x,key,pointer+'/'+i,depth+1)).filter(x=>x!==undefined);
  if(v&&typeof v==='object'){
   const out={};for(const [k,x]of Object.entries(v)){
    if(['__proto__','constructor','prototype'].includes(k)||!relative(k)){omitted.push(pointer);continue;}
    if(k==='bindingEvidence'){
     const projected=projectCoreBindingEvidence(x,pointer+'/'+k,missing);
     if(projected!==undefined)out[k]=projected;
     continue;
    }
    const y=walk(x,k,pointer+'/'+k,depth+1);if(y!==undefined)out[k]=y;
   }return out;
  }
  // Narrow public consumption evidence only, with finite bounded scores.
  if(/^\/publicConsumptionEvidence\/(?:publishedScore|lastPointScore)$/.test(pointer))
   return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100?v:(missing.push(pointer),undefined);
  if(pointer==='/publicConsumptionEvidence/methodologyVersion'||pointer==='/publicConsumptionEvidence/historyMode'){
   if((pointer.endsWith('/methodologyVersion')&&v==='CONSUMPTION_R65')||
      (pointer.endsWith('/historyMode')&&v==='STORED_DAILY_R65'))return v;
   missing.push(pointer);return undefined;
  }
  // Exact local CNN current-feed fields needed by fear-greed-archive-status.
  // Keep this scoped to one fixed evidence path; never broaden generic status,
  // score, or storedAt disclosure for unrelated operations.
  if(pointer==='/local/currentPublic/status')
   return v==='verified'?v:(missing.push(pointer),undefined);
  if(pointer==='/local/currentPublic/score')
   return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100?v:(missing.push(pointer),undefined);
  if(pointer==='/local/currentPublic/storedAt')
   return Number.isSafeInteger(v)&&v>0?v:(missing.push(pointer),undefined);
  // Only V3 Archive's self-reported terminal state is exposed, at this fixed
  // diagnostic path. It remains an unauthenticated ledger claim, never execution proof.
  if(/^\/archiveTrace\/sidecar\/candidates\/\d+\/reportedStatus$/.test(pointer)){
   const allowed=['BLOCKED','LOCAL_STORED','LOCAL_STORED_REMOTE_FAILED','SKIPPED_ACTIVE_CYCLE'];
   return typeof v==='string'&&allowed.includes(v)?v:(missing.push(pointer),undefined);
  }
  // Explicitly expose only the bounded name/state fields of the fixed
  // service/task inventory. Generic identifiers and free-form strings remain
  // redacted; this lets the owner verify retired-task absence without exposing
  // actions, arguments, command lines, credentials, or arbitrary scheduler data.
  const pointerParts=pointer.split('/');
  const inventoryGroup=pointerParts[2],inventoryIndex=pointerParts[3],inventoryField=pointerParts[4];
  const inventoryIndexValid=/^[0-9]+$/.test(inventoryIndex??'');
  if(pointerParts.length===5&&pointerParts[1]==='snapshot'&&inventoryGroup==='services'&&inventoryIndexValid&&inventoryField==='name')
   return typeof v==='string'&&/^[a-z0-9_.-]{1,120}$/i.test(v)?v:(missing.push(pointer),undefined);
  if(pointerParts.length===5&&pointerParts[1]==='snapshot'&&inventoryGroup==='tasks'&&inventoryIndexValid&&inventoryField==='name')
   return typeof v==='string'&&/^ZGMINI[-_ ][a-z0-9_. -]{1,120}$/i.test(v)?v:(missing.push(pointer),undefined);
  if(pointerParts.length===5&&pointerParts[1]==='snapshot'&&['services','tasks'].includes(inventoryGroup)&&inventoryIndexValid&&inventoryField==='state'){
   const allowed=inventoryGroup==='services'
    ?['Running','Stopped','Start Pending','Stop Pending','Paused','Unknown']
    :['Ready','Running','Disabled','Queued','Unknown'];
   return typeof v==='string'&&allowed.includes(v)?v:(missing.push(pointer),undefined);
  }
  // Process inventory names are a fixed executable allowlist, never arbitrary host strings.
  if(pointerParts.length===5&&pointerParts[1]==='snapshot'&&inventoryIndexValid&&inventoryField==='name'&&['processCounts','processes'].includes(inventoryGroup)){
   const allowed=['Runner.Listener.exe','Runner.Worker.exe','node.exe','wscript.exe','cscript.exe','powershell.exe','pwsh.exe','cmd.exe','conhost.exe','git.exe','gh.exe','python.exe','pythonw.exe','dism.exe','dismhost.exe','oscdimg.exe','wrangler.exe'];
   return typeof v==='string'&&allowed.includes(v)?v:(missing.push(pointer),undefined);
  }
  // Only the single fixed retired-task fingerprint is eligible for name/state disclosure.
  if(pointerParts.length===5&&pointerParts[1]==='snapshot'&&inventoryIndexValid&&inventoryGroup==='taskFingerprints'&&inventoryField==='name')
   return v==='ZGMINI-PC-GetMarketHistory-ETF'?v:(missing.push(pointer),undefined);
  if(pointerParts.length===5&&pointerParts[1]==='snapshot'&&inventoryIndexValid&&inventoryGroup==='taskFingerprints'&&inventoryField==='state'){
   const allowed=['Ready','Running','Disabled','Queued','Unknown'];
   return typeof v==='string'&&allowed.includes(v)?v:(missing.push(pointer),undefined);
  }
  // Provider activity is a fixed local JSONL projection. Preserve only validated
  // public DNS hostnames, fixed response-code keys and bounded counters; never
  // pass through URLs, paths, request payloads or arbitrary host labels.
  const providerParts=pointer.split('/');
  const providerIndexValid=/^[0-9]+$/.test(providerParts[2]??'');
  const providerHost=v=>typeof v==='string'&&/^(?=.{4,180}$)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(v)&&
   !/(?:^|\.)(?:localhost|local|internal|test|invalid)$/i.test(v)&&
   !/^\d+(?:\.\d+){3}$/.test(v);
  const providerCount=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000000;
  const providerBuckets=['ok2xx','client4xx','server5xx','networkError','quotaGuard','other'];
  const providerCodes=/^(?:[1-5][0-9]{2}|NETWORK_ERROR|PROVIDER_QUOTA_GUARD)$/;
  if(providerParts.length===4&&providerParts[1]==='hosts'&&providerIndexValid&&providerParts[3]==='host')
   return providerHost(v)?v:(missing.push(pointer),undefined);
  if(providerParts.length===4&&providerParts[1]==='hosts'&&providerIndexValid&&providerParts[3]==='monitoringState'){
   const allowed=['normal','failed','unknown'];
   return typeof v==='string'&&allowed.includes(v)?v:(missing.push(pointer),undefined);
  }
  if(providerParts.length===4&&providerParts[1]==='hosts'&&providerIndexValid&&providerParts[3]==='lastOutcome'){
   const allowed=['success','failure','mixed'];
   return typeof v==='string'&&allowed.includes(v)?v:(missing.push(pointer),undefined);
  }
  if(providerParts.length===4&&providerParts[1]==='hosts'&&providerIndexValid&&providerParts[3]==='lastRunRequests')
   return providerCount(v)?v:(missing.push(pointer),undefined);
  if(providerParts.length===5&&providerParts[1]==='hosts'&&providerIndexValid&&
     ['statusCounts','lastRunResponses'].includes(providerParts[3])){
   return providerBuckets.includes(providerParts[4])&&providerCount(v)?v:(missing.push(pointer),undefined);
  }
  if(providerParts.length===5&&providerParts[1]==='hosts'&&providerIndexValid&&providerParts[3]==='lastRunStatuses'){
   return providerCodes.test(providerParts[4])&&providerCount(v)?v:(missing.push(pointer),undefined);
  }
  if(providerParts.length===3&&providerParts[1]==='http'){
   const allowed=['normal','failed','unknown','total'];
   return allowed.includes(providerParts[2])&&providerCount(v)?v:(missing.push(pointer),undefined);
  }
  if(['/hostsReturned','/omittedHosts'].includes(pointer))
   return providerCount(v)?v:(missing.push(pointer),undefined);
  if(typeof v==='boolean')return v;
  if(typeof v==='number'&&Number.isFinite(v)&&numericKey(key))return v;
  if(typeof v==='string'){
   if(/^(?:gh[pousr]_|github_pat_|sk-|gsk_|AIza|Bearer\s)/.test(v)){omitted.push(pointer);return undefined;}
   if(key==='markerPrefix'&&/^zgmini-operation-evidence:[1-9][0-9]*:[a-f0-9]{64}:$/.test(v))return v;
   if(/^(?:source|head|sourceHead|approvedConfigSource|checkpointSource)$/i.test(key)&&/^[a-f0-9]{40}$/.test(v))return v;
   if(hashKey(key)||key.includes('/')){if(/^(?:[a-f0-9]{40}|[a-f0-9]{64}|sha1:[a-f0-9]{40}|sha256:[a-f0-9]{64})$/.test(v))return v;if(hashKey(key)){missing.push(pointer);return undefined;}}
   if(key==='stage'){
    if(publicTechnicalCode(v))return v;
    if(typeof v==='string'&&v.length<=100&&/^[a-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*(?::[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*)?$/.test(v))return v;
    missing.push(pointer);return undefined;
   }
   if(enumKey(key)){const code=publicTechnicalCode(v);if(code)return code;missing.push(pointer);return undefined;}
   if(identifierKey(key)&&v.length<=160&&/^[A-Za-z0-9][A-Za-z0-9_./-]*$/.test(v)&&!v.includes('..'))return v;
   if(pathKey(key)&&relative(v))return v;
   if(/(?:At|Date|Time|^at$|observedAt|startedAt|finishedAt)$/i.test(key)&&v.length<=32&&/^\d{4}-\d{2}-\d{2}(?:T.*Z)?$/.test(v)&&Number.isFinite(Date.parse(v)))return v;
  }
  omitted.push(pointer);return undefined;
 };
 const result=walk(value,'','',0);
 // Only the fixed isolated verification result schema may expose these stages.
 if(value?.schema==='ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1'){
  const stages={proposal:['VERIFIED','UNVERIFIED'],apply:['VERIFIED_ISOLATED','NOT_EXECUTED'],test:['PASS','FAIL','FAILED','NOT_EXECUTED'],commitOrPr:['NOT_EXECUTED'],deployment:['NOT_EXECUTED']};
  const branch=value.targetBranch;
  if(typeof branch==='string'&&relative(branch)&&branch.length<=160&&!branch.includes('..')&&!branch.endsWith('.lock'))result.targetBranch=branch;
  else if(branch!==null||value.status==='PASS')missing.push('/targetBranch');
  result.developmentStages={};
  for(const [k,allowed] of Object.entries(stages)){
   const v=value.developmentStages?.[k];
   if(allowed.includes(v))result.developmentStages[k]=v;
   else missing.push('/developmentStages/'+k);
  }
  if(value.status==='PASS'){
   for(const k of ['requestId','sourceSha','targetBranch','cleanupVerified','operationalWrites','providerCalls','d1Writes'])
    if(result[k]===undefined||result[k]===null)missing.push('/'+k);
   if(result.testResult?.status!=='PASS')missing.push('/testResult/status');
   if(result.testResult?.executed!==true)missing.push('/testResult/executed');
  }
 }
 // Only the fixed isolated publish result schema may expose branch push stages and commit SHA.
 if(value?.schema==='ZGMINI_CLINE_ISOLATED_PUBLISH_RESULT_V1'){
  const stages={proposal:['VERIFIED','UNVERIFIED'],apply:['VERIFIED_ISOLATED','NOT_EXECUTED'],test:['PASS','FAIL','FAILED','NOT_EXECUTED'],commitOrPr:['BRANCH_PUSHED','PUSH_FAILED','NOT_EXECUTED'],deployment:['NOT_EXECUTED']};
  const branch=value.targetBranch;
  if(typeof branch==='string'&&relative(branch)&&branch.length<=160&&!branch.includes('..')&&!branch.endsWith('.lock'))result.targetBranch=branch;
  else if(branch!==null||value.status==='PASS')missing.push('/targetBranch');
  if(typeof value.commitSha==='string'&&/^[a-f0-9]{40}$/.test(value.commitSha))result.commitSha=value.commitSha;
  else if(value.commitSha===null)result.commitSha=null;
  else missing.push('/commitSha');
  if(typeof value.pushed==='boolean')result.pushed=value.pushed;
  else missing.push('/pushed');
  result.developmentStages={};
  for(const [k,allowed] of Object.entries(stages)){
   const v=value.developmentStages?.[k];
   if(allowed.includes(v))result.developmentStages[k]=v;
   else missing.push('/developmentStages/'+k);
  }
  if(value.status==='PASS'){
   for(const k of ['requestId','sourceSha','targetBranch','commitSha','pushed','cleanupVerified','operationalWrites','providerCalls','d1Writes'])
    if(result[k]===undefined||result[k]===null)missing.push('/'+k);
   if(typeof result.commitSha!=='string'||!/^[a-f0-9]{40}$/.test(result.commitSha))missing.push('/commitSha');
   if(result.pushed!==true)missing.push('/pushed');
   if(result.developmentStages.commitOrPr!=='BRANCH_PUSHED')missing.push('/developmentStages/commitOrPr');
   if(result.testResult?.status!=='PASS')missing.push('/testResult/status');
   if(result.testResult?.executed!==true)missing.push('/testResult/executed');
  }
 }
 if(value?.scopedPreimage){
  const s=value.scopedPreimage;
  if(!/^[a-f0-9]{64}$/.test(s.manifestSha256??''))missing.push('/scopedPreimage/manifestSha256');
  if(!Array.isArray(s.files)||s.files.length===0)missing.push('/scopedPreimage/files');
  for(const [i,f]of (s.files??[]).entries()){
   if(!['PRESENT','ABSENT'].includes(f.state))missing.push('/scopedPreimage/files/'+i+'/state');
   if(f.state==='PRESENT'&&!/^[a-f0-9]{64}$/.test(f.sha256??''))missing.push('/scopedPreimage/files/'+i+'/sha256');
   if(f.nativeAfter)for(const k of ['nativeSourceSha','nativeManifestSha256','beforeSha256','candidateSha256','afterSha256'])
    if(!new RegExp('^[a-f0-9]{'+(k==='nativeSourceSha'?40:64)+'}$').test(f.nativeAfter[k]??''))missing.push('/scopedPreimage/files/'+i+'/nativeAfter/'+k);
  }
 }
 const transportStatus=missing.length?'INCOMPLETE':'COMPLETE';
 const genericFailureCodes=new Set(['RESEARCH_FUNCTION_FAILED','RESEARCH_OUTCOME_UNVERIFIED','RESEARCH_PREPARATION_FAILED','RESEARCH_LAUNCH_UNVERIFIED','ERROR','FAILED','UNKNOWN']);
 const isFailure=['FAIL','FAILED','UNKNOWN','STATE_UNKNOWN','BLOCKED'].includes(value?.status);
 let diagnosticStatus='NOT_APPLICABLE',diagnosticMissingFields=[],diagnosticMissingReason=null;
 if(isFailure&&genericFailureCodes.has(value?.code)){
  const hasConcreteDiagnostic=Boolean(
   (typeof value?.diagnosticCode==='string'&&value.diagnosticCode.length>0)||
   (typeof value?.researchSummary?.diagnosticCode==='string'&&value.researchSummary.diagnosticCode.length>0)||
   (typeof value?.errorClass==='string'&&value.errorClass.length>0)||
   (typeof value?.researchSummary?.errorClass==='string'&&value.researchSummary.errorClass.length>0)||
   (value?.childExit&&typeof value.childExit==='object')||
   (typeof value?.cause?.code==='string'&&value.cause.code.length>0&&value.cause.code!=='UNVERIFIED')
  );
  if(!hasConcreteDiagnostic){
   diagnosticStatus='INCOMPLETE';
   diagnosticMissingReason='FAILURE_DIAGNOSTIC_MISSING';
   diagnosticMissingFields=['/diagnosticCode'];
   if(!(typeof value?.stage==='string'&&value.stage.length>0)&&!(typeof value?.researchSummary?.stage==='string'&&value.researchSummary.stage.length>0))diagnosticMissingFields.push('/stage');
  }else diagnosticStatus='COMPLETE';
 }else if(isFailure)diagnosticStatus='COMPLETE';
 return {value:result??null,returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',
  status:transportStatus,transportStatus,diagnosticStatus,diagnosticMissingFields,diagnosticMissingReason,
  missingFields:[...new Set(missing)],protectedFieldCount:omitted.length,executionStatusUnchanged:true}};
}
export function normalizeTechnicalEnvelope(evidence){
 const out=projectTechnicalEvidence(evidence?.value),prior=evidence?.returnContract;
 if(prior?.schema==='ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1'&&prior.status==='INCOMPLETE'){
  out.returnContract.status='INCOMPLETE';
  out.returnContract.transportStatus='INCOMPLETE';
  const fields=Array.isArray(prior.missingFields)?prior.missingFields.filter(x=>typeof x==='string'&&x.length<=512&&/^\/[A-Za-z0-9_.\/-]*$/.test(x)):[];
  out.returnContract.missingFields=[...new Set([...out.returnContract.missingFields,...fields])];
 }
 if(prior?.schema==='ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1'&&prior.diagnosticStatus==='INCOMPLETE'){
  out.returnContract.diagnosticStatus='INCOMPLETE';
  const dFields=Array.isArray(prior.diagnosticMissingFields)?prior.diagnosticMissingFields.filter(x=>typeof x==='string'&&x.length<=512&&/^\/[A-Za-z0-9_.\/-]*$/.test(x)):[];
  out.returnContract.diagnosticMissingFields=[...new Set([...out.returnContract.diagnosticMissingFields,...dFields])];
  if(!out.returnContract.diagnosticMissingReason&&typeof prior.diagnosticMissingReason==='string'&&/^[A-Z][A-Z0-9_]{2,79}$/.test(prior.diagnosticMissingReason))out.returnContract.diagnosticMissingReason=prior.diagnosticMissingReason;
 }
 return out;
}
export function projectIndependentCas(request, identity, evidence, nowMs) {
  if (!validateRequest(request,identity) || identity.readerVerified !== true)
    return {status:'UNKNOWN',code:'IDENTITY_UNVERIFIED',executionAuthorized:false};
  const e=evidence;
  if (!e || !Number.isSafeInteger(e.observedAtMs))
    return {status:'UNKNOWN',code:'EVIDENCE_UNAVAILABLE',executionAuthorized:false};
  const result={
    schema:'ZGMINI_INDEPENDENT_CAS_RESULT_V1',requestId:request.requestId,
    observedAtMs:e.observedAtMs,
    manifestMatches:e.manifestSha256===request.expectedManifestSha256,
    runtimeMatches:e.maintenanceFilesVerified===true,
    startupMatches:e.startupHashVerified===true,
    receiverVerified:e.receiverIdentityVerified===true && e.receiverFresh===true &&
      (e.receiverListening===true || e.receiverSourceOnly===true),
    leaseClear:e.installLock?.held===false,
    recoveryClear:e.installLock?.recoveryRequired===false && e.unfinishedRecoveryMarkersAbsent===true,
    operationalWrites:0
  };
  return assessResult(request,result,{...identity,nowMs});
}
