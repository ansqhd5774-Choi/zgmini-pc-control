import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {digest,need,validateRequest,writeJson,exclusive,errorCode,assertSupervisorOwner,assertIndependentWatchdogOwner,commonProtectionTasks} from './common.mjs';import {protectedStateAsync,nativeTaskXmlAsync,nativeRetiredIranEvidenceAsync,
 CORE_STATUS_STAGES} from './operations.mjs';
import {memoryAdmissionMinimum,waitForMemoryAdmission} from './memory-admission.mjs';
import {R6_READONLY_STAGES} from './employment-r6-collection-evidence-readonly.mjs';
const worker=fileURLToPath(new URL('./worker.mjs',import.meta.url));
// Installed policy grade A with mutations disabled identifies the fixed A path.
// A operations may perform bounded, fixed D1/API reads under their own contracts;
// this label does not claim zero external/database reads or authorize any writes.
// The caller cannot select or expand this class in the Issue payload.
const unavailableProtection=e=>['RETIRED_IRAN_INVENTORY_UNAVAILABLE',
 'PROTECTED_TASK_XML_QUERY_FAILED'].includes(errorCode(e));
// Read a tiny private Workspace marker only after a known Worker timeout.
 // Never elevate the result to PASS or accept arbitrary paths/stage names.
function readFixedStage(workspace,filename,allowedStages){
 try{
  const marker=path.join(workspace,filename);
  const stat=fs.lstatSync(marker);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size<2||stat.size>128)return null;
  const body=JSON.parse(fs.readFileSync(marker,'utf8'));
  return body&&typeof body==='object'&&!Array.isArray(body)&&
   Object.keys(body).length===1&&allowedStages.includes(body.stage)?body.stage:null;
 }catch{return null;}
}
export const readFixedR6Stage=workspace=>
 readFixedStage(workspace,'employment-r6-readonly-stage.json',R6_READONLY_STAGES);
export const readFixedCoreStatusStage=workspace=>
 readFixedStage(workspace,'core-status-readonly-stage.json',CORE_STATUS_STAGES);
function noteUnavailableProtection(report,error,phase){
 report[phase==='PRECHECK'?'protectionPrecheckCode':'protectionPostcheckCode']=errorCode(error);
 if(phase==='POSTCHECK')report.postcheckFailureCode=errorCode(error);
 if(['SCHTASKS_INVENTORY_COMMAND_FAILED','SCHTASKS_INVENTORY_EMPTY_PARSE'].includes(error?.probeReason))
  report.protectedProbeReason=error.probeReason;
}
async function readApprovedSourceSha(dataRoot){
 const file=path.join(dataRoot,'pc-writer','config.json');
 let bytes;try{bytes=await fs.promises.readFile(file);}catch(error){if(error.code==='ENOENT')return null;throw error;}
 const c=JSON.parse(bytes),x=c.source;
 return [x?.sha,x?.commit,x?.commitSha,x,c.sourceSha].find(v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v))??null;
}
export const independentExecutionVersion=1;

// Only the fixed development operation may propagate
// a nested Host termination recovery requirement.
export function developmentTerminationUncertain(
 operation,result
){
 return operation==='cline-development-proposal'&&
  result?.status==='STATE_UNKNOWN'&&
  result?.code==='DEV_HOST_TERMINATION_UNVERIFIED'&&
  result?.terminationVerified===false;
}
// Fixed post-worker boundary; no request-controlled transport or destination.
export async function finalize2782WorkerDelivery(request,childResult,report,deliver){
 if(request.operation!=='native-2782-private-evidence-readonly')return;
 if(childResult.timedOut||childResult.terminationUnknown)return;
 if(childResult.code!==0||(report.status==='PASS'&&report.code!=='NATIVE_2782_EVIDENCE_VERIFIED')){
  Object.assign(report,{status:'FAIL',code:'NATIVE_2782_WORKER_UNVERIFIED',result:{status:'FAIL',code:'NATIVE_2782_WORKER_UNVERIFIED'},lastPass:'ALLOWLISTED_WORKER_STARTED',firstFail:'ALLOWLISTED_OPERATION'});
  return;
 }
 if(report.status==='STATE_UNKNOWN'&&report.code==='NATIVE_2782_PRIVATE_DELIVERY_STOP'&&report.result?.status===report.status&&report.result?.code===report.code&&['NATIVE_SNAPSHOT_UNVERIFIED','NATIVE_PATH_UNVERIFIED','NATIVE_FILE_READ_UNVERIFIED','NATIVE_INVENTORY_SHA256_UNVERIFIED','NATIVE_DOUBLE_READ_UNVERIFIED'].includes(report.result.failedStage)){
  report.result={status:report.status,code:report.code,failedStage:report.result.failedStage,releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};return;
 }
 if(report.status!=='PASS')return;
 let delivery;
 try{delivery=await deliver();}catch{delivery=null;}
 if(!delivery||!((delivery.status==='PASS'&&delivery.code==='NATIVE_2782_PRIVATE_EVIDENCE_DELIVERED')||(delivery.status==='STATE_UNKNOWN'&&delivery.code==='NATIVE_2782_PRIVATE_DELIVERY_STOP'))){
  delivery={status:'STATE_UNKNOWN',code:'NATIVE_2782_PRIVATE_DELIVERY_STOP',failedStage:'COLLECT_NATIVE_EVIDENCE',releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
 }
 Object.assign(report,{status:delivery.status,code:delivery.code,result:delivery,lastPass:delivery.status==='PASS'?'ALLOWLISTED_OPERATION_COMPLETED':'ALLOWLISTED_WORKER_STARTED',firstFail:delivery.status==='PASS'?null:'NATIVE_2782_PRIVATE_DELIVERY'});
}

export async function executeJob(raw,{root,policy,host,seat,runId,attempt=1,queryTask=nativeTaskXmlAsync,retiredTaskEvidence=nativeRetiredIranEvidenceAsync,fixture=false,terminateTree=null,terminationGraceMs=5000,fixtureFreeMiB=null,fixtureMemoryWaitMs=20,fixtureMemoryPollMs=2,approvedPreimageScope=null,approvedDevelopmentScope=null,approvedPublicReadback=null,independentAuthority=null}={}){
 need(Number.isInteger(seat)&&seat>=1&&seat<=policy.seats,'SEAT_NOT_ALLOWED');need(/^\d{1,20}$/.test(String(runId)),'RUN_ID');
 const workspaceId=`run-${runId}-${attempt}-seat-${seat}`,workspace=path.join(root,'jobs',workspaceId);fs.mkdirSync(workspace,{recursive:true});
 const start=Date.now(),report={schema:'ZGMINI_PC_RESULT_V1',jobId:workspaceId,requestId:typeof raw?.requestId==='string'&&/^[a-z0-9-]{8,80}$/.test(raw.requestId)?raw.requestId:null,startedAt:new Date(start).toISOString(),controlRepository:policy.controlRepository,controlSourceSha:host.controllerSourceSha,sourceRepository:policy.sourceRepository,requestedSourceSha:/^[a-f0-9]{40}$/.test(raw?.sourceSha??'')?raw.sourceSha:null,sourceBranch:typeof raw?.sourceBranch==='string'&&/^[a-zA-Z0-9_./-]{1,160}$/.test(raw.sourceBranch)?raw.sourceBranch:null,operation:Object.hasOwn(policy.operations,raw?.operation)?raw.operation:'NOT_ALLOWED',seat,status:'BLOCKED',code:'PREFLIGHT_NOT_COMPLETED',lastPass:'REQUEST_RECEIVED',firstFail:null,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,controlWorkspaceWrites:true};
 let releaseSeat,releaseRequest,releaseResource,ledger,before,reuseCleanupProof=null,uncertainChild=false,preflightOperation='REQUEST_VALIDATION';
 try{
  const request=validateRequest(raw,policy);report.chatId=request.chatId;preflightOperation='REQUEST_LEDGER';const payloadSha=digest(JSON.stringify(request));
  // This class comes only from installed policy, never from request fields.
  // Unrelated Writer bytes are not an execution gate for fixed A operations.
  const policyAReadOnly=policy.mutationsEnabled===false&&
   policy.operations[request.operation].grade==='A';
  const protectedTasks=commonProtectionTasks(policy,request.operation);
  const includeWriterFiles=!policyAReadOnly;
  const commonProtectionRequired=includeWriterFiles||protectedTasks.length>0;
  report.protectionScope={activeTasks:protectedTasks.length>0,protectedTasks,writerFiles:includeWriterFiles,retiredTask:false};
  report.effectClass=policyAReadOnly?'POLICY_A_MUTATIONS_DISABLED':'REGISTERED_OPERATION';
  const ledgerRoot=path.join(root,'ledger');fs.mkdirSync(ledgerRoot,{recursive:true});ledger=path.join(ledgerRoot,request.requestId+'.json');
  const reusePrior=()=>{if(!fs.existsSync(ledger))return false;const prior=JSON.parse(fs.readFileSync(ledger));need(prior.payloadSha===payloadSha,'DUPLICATE_REQUEST_PAYLOAD_CHANGED');need(['PASS','FAIL','BLOCKED','STATE_UNKNOWN'].includes(prior.report?.status)||(request.operation==='public-market-spec-readback-readonly'&&prior.report?.status==='PARTIAL'),'PRIOR_RESULT_INVALID');const retryableMemoryPreflight=prior.report?.status==='BLOCKED'&&prior.report?.code==='RESOURCE_WAIT_MEMORY'&&prior.report?.phase==='PREVALIDATION'&&prior.report?.failureOperation==='MEMORY_ADMISSION'&&prior.report?.mutationStarted===false&&prior.report?.lastPass==='MEMORY_ADMISSION_SAMPLED'&&prior.report?.operationalWrites===0&&prior.report?.providerCalls===0&&prior.report?.d1Writes===0;if(retryableMemoryPreflight){report.retryDisposition='MANUAL_SAME_REQUEST_REEVALUATION';report.automaticRetry=false;return false;}Object.assign(report,{status:prior.report.status,code:prior.report.code,lastPass:prior.report.lastPass,firstFail:prior.report.firstFail,actualExecutionSha:prior.report.actualExecutionSha,protectedStateUnchanged:prior.report.protectedStateUnchanged});report.reused=true;report.reuseCode='DUPLICATE_REUSED_NO_EXECUTION';report.prior=prior.report;reuseCleanupProof={payloadSha};return true;};
  if(reusePrior())return finalize();
  preflightOperation='REQUEST_LEASE';releaseRequest=exclusive(path.join(root,'leases'),'request-'+request.requestId);
  preflightOperation='REQUEST_LEDGER';
  if(reusePrior())return finalize();
  preflightOperation='MEMORY_ADMISSION';const minimumFreeMiB=memoryAdmissionMinimum(policy,request.operation);
  if(minimumFreeMiB!==null){
   report.memoryAdmission=await waitForMemoryAdmission({minimumFreeMiB,timeoutMs:0,
    ...(fixture&&typeof fixtureFreeMiB==='function'?{readFreeMiB:fixtureFreeMiB}:{})});
   if(!report.memoryAdmission.admitted){
    Object.assign(report,{status:'BLOCKED',code:'RESOURCE_WAIT_MEMORY',phase:'PREVALIDATION',failureOperation:'MEMORY_ADMISSION',
     lastPass:'MEMORY_ADMISSION_SAMPLED',firstFail:'MEMORY_ADMISSION',next:'MEMORY_ADMISSION_REEVALUATE_SAME_REQUEST',
     nextAction:'RETRY_SAME_REQUEST_AFTER_RESOURCE_CHANGE',mutationStarted:false,operationalWrites:0,providerCalls:0,d1Writes:0,affectedScope:'OWN_REQUEST_ONLY'});
    report.finishedAt=new Date().toISOString();report.durationMs=Date.now()-start;
    writeJson(ledger,{payloadSha,report});return finalize();
   }
  }
  // Core status uses request-local workspace and read-only operational probes.
  // A stale seat owner must not block this independent diagnostic.
  // Other operations retain their existing seat/termination contracts.
  const independentLightRead=policyAReadOnly&&
   ['core-status','runner-smoke','pc-source-preflight','d05-lineage-readonly','core-native-release-preimage-readonly','core-native-release-comparison-readonly','core-native-8653-effect-readonly'].includes(request.operation)&&
   policy.operations[request.operation].resource==='light';
  if(!independentLightRead){
   preflightOperation='SEAT_LEASE';releaseSeat=exclusive(path.join(root,'leases'),'seat-'+seat);
  }
  if(policy.operations[request.operation].resource==='heavy'){preflightOperation='RESOURCE_LEASE';releaseResource=exclusive(path.join(root,'leases'),'heavy');}
  if(minimumFreeMiB!==null){
   preflightOperation='MEMORY_ADMISSION';
   const recheck=await waitForMemoryAdmission({minimumFreeMiB,timeoutMs:0,
    ...(fixture&&typeof fixtureFreeMiB==='function'?{readFreeMiB:fixtureFreeMiB}:{})});
   report.memoryAdmissionRecheck=recheck;
   if(!recheck.admitted){
    Object.assign(report,{status:'BLOCKED',code:'RESOURCE_WAIT_MEMORY',phase:'PREVALIDATION',failureOperation:'MEMORY_ADMISSION',lastPass:'MEMORY_ADMISSION_SAMPLED',firstFail:'MEMORY_ADMISSION',next:'MEMORY_ADMISSION_REEVALUATE_SAME_REQUEST',nextAction:'RETRY_SAME_REQUEST_AFTER_RESOURCE_CHANGE',mutationStarted:false,operationalWrites:0,providerCalls:0,d1Writes:0,affectedScope:'OWN_REQUEST_ONLY'});
    report.finishedAt=new Date().toISOString();report.durationMs=Date.now()-start;
    writeJson(ledger,{payloadSha,report});return finalize();
   }
  }
  if(commonProtectionRequired){
  preflightOperation='PROTECTED_STATE_SNAPSHOT';try{before=await protectedStateAsync(host.dataRoot,{includeWriterFiles,tasks:protectedTasks,queryTask:async task=>{
   try{return await queryTask(task);}catch{throw Object.assign(new Error('PROTECTED_TASK_XML_QUERY_FAILED'),{code:'PROTECTED_TASK_XML_QUERY_FAILED',safeTaskName:task});}
  }});}
  catch(error){if(policyAReadOnly&&unavailableProtection(error)){
   noteUnavailableProtection(report,error,'PRECHECK');
  }else{const retiredIranFailure=String(error?.code??'').startsWith('RETIRED_IRAN_');
   const protectedProbeReason=['SCHTASKS_INVENTORY_COMMAND_FAILED',
    'SCHTASKS_INVENTORY_EMPTY_PARSE'].includes(error?.probeReason)?error.probeReason:null;
   Object.assign(report,{phase:'PREVALIDATION',failureOperation:'PROTECTED_STATE_SNAPSHOT',mutationStarted:false,
    affectedScope:'OWN_REQUEST_ONLY',nextAction:retiredIranFailure?'VERIFY_APPROVED_RETIRED_IRAN_STATE_NO_RETRY':'INSPECT_REQUIRED_TASK_REGISTRATION_NO_AUTOMATIC_RETRY',
    ...(protectedProbeReason?{protectedProbeReason}:{}),
    ...(retiredIranFailure?{failedProtectedTask:'ZGMINI-PC-Iran-Progress-R13'}:typeof error.safeTaskName==='string'?{failedProtectedTask:error.safeTaskName}:{})});throw error;}}
  }
  preflightOperation='CORE_STATE_READ';
  if(policyAReadOnly){
   // Core source observation is independent from the fixed, local D05 ledger read.
   try{report.pcOperationalApprovedSha=await readApprovedSourceSha(host.dataRoot);}
   catch{report.pcOperationalApprovedSha=null;report.coreSourceObservation='UNVERIFIED';}
  }else report.pcOperationalApprovedSha=await readApprovedSourceSha(host.dataRoot);
  report.lastPass=before?'PROTECTED_STATE_SNAPSHOT':'CORE_STATE_READ';
  let retiredTaskHash;
  if(request.operation==='core-status'){
   try{retiredTaskHash=await retiredTaskEvidence();}
   catch(error){retiredTaskHash='UNVERIFIED';report.retiredTaskObservationCode=errorCode(error);}
  }
  preflightOperation='WORKER_INPUT_WRITE';
  const input=path.join(workspace,'input.json'),output=path.join(workspace,'worker-result.json');
  writeJson(input,{request,context:{workspace,workspaceId,dataRoot:host.dataRoot,policy,host,seat,approvedPreimageScope,
   ...(request.operation==='cline-development-proposal'
    ?{approvedDevelopmentScope,controllerDevelopmentExecution:true}:{}),
   ...(request.operation==='public-market-spec-readback-readonly'?{approvedPublicReadback}:{}),
   skipProtectedTaskObservation:policyAReadOnly&&!before&&request.operation==='core-status',
   ...(request.operation==='core-status'&&before?{protectedTaskHashes:before.tasks}:{}),
   ...(request.operation==='core-status'?{retiredTaskHash}:{}),
   ...(request.operation==='d05-lineage-readonly'?{d05ApprovedSourceSha:report.pcOperationalApprovedSha}:{})}});
  const ms=policy.operations[request.operation].timeoutSeconds*1000;
  // Revalidate owner after memory admission, immediately before Worker spawn.
   if(independentAuthority!==null){
    preflightOperation='INDEPENDENT_WATCHDOG_OWNERSHIP';assertIndependentWatchdogOwner(root,independentAuthority);
    report.executionRoute='INDEPENDENT_WATCHDOG';
   }else{preflightOperation='SUPERVISOR_OWNERSHIP';assertSupervisorOwner(root,host);}
   // Persist a conservative one-shot claim before spawn. If the Controller dies
   // between this point and the Worker receipt, the same request is not replayed.
   if(request.operation==='cline-development-proposal'){
    report.providerCalls=null;
    report.modelInferenceCalls=null;
   }
   preflightOperation='WORKER_START_CLAIM';writeJson(ledger,{payloadSha,report:{...report,status:'STATE_UNKNOWN',code:'WORKER_START_OUTCOME_UNVERIFIED',phase:'WORKER_START',failureOperation:'WORKER_START',nextAction:'RECONCILE_WORKER_START_BEFORE_RETRY'}});
   preflightOperation='WORKER_EXECUTION';const childResult=await new Promise(resolve=>{
   const env={SystemRoot:process.env.SystemRoot,ComSpec:process.env.ComSpec,PATH:path.dirname(process.execPath),TEMP:workspace,TMP:workspace};
   if(request.operation==='cline-development-proposal'){
    env.DO_NOT_TRACK='1';
    env.CLINE_TELEMETRY_DISABLED='1';
   }
   if(request.operation==='cline-development-isolated-verify'||request.operation==='cline-development-isolated-publish'){
    for(const k of ['USERPROFILE','APPDATA','LOCALAPPDATA','HOMEDRIVE','HOMEPATH']){
     if(typeof process.env[k]==='string')env[k]=process.env[k];
    }
   }
   const child=spawn(process.execPath,[worker,input,output],{env,cwd:workspace,windowsHide:true,stdio:'ignore'});let timedOut=false,settled=false,grace;
   const timer=setTimeout(()=>{
    timedOut=true;
    grace=setTimeout(()=>{
     if(!settled){settled=true;child.unref();
      resolve({code:null,timedOut:true,terminationUnknown:true,pid:child.pid});}
    },terminationGraceMs);
    if(child.pid){
     // Never block the Controller event loop while terminating a Worker tree.
     if(terminateTree){
      try{Promise.resolve(terminateTree(child.pid)).catch(()=>{});}catch{}
     }else if(process.platform==='win32'){
      try{
       const killer=spawn('taskkill.exe',['/PID',String(child.pid),'/T','/F'],
        {windowsHide:true,stdio:'ignore'});
       const killTimer=setTimeout(()=>killer.kill(),10000);
       killTimer.unref();
       killer.once('error',()=>clearTimeout(killTimer));
       killer.once('close',()=>clearTimeout(killTimer));
      }catch{}
     }else{
      try{child.kill('SIGKILL');}catch{}
     }
    }
   },ms);
   child.on('error',()=>{if(settled)return;settled=true;clearTimeout(timer);clearTimeout(grace);resolve({code:-1,timedOut,pid:child.pid??null});});child.on('exit',code=>{if(settled)return;settled=true;clearTimeout(timer);clearTimeout(grace);resolve({code,timedOut,pid:child.pid??null});});
  });
  report.lastPass='ALLOWLISTED_WORKER_STARTED';report.exitCode=childResult.code;

  // Development may contain an active nested process.
  // A Worker exit or timeout alone is not tree termination proof.
  if(request.operation==='cline-development-proposal'&&
     Number.isSafeInteger(childResult.pid)&&
     childResult.pid>0){

   let receiptValid=false;

   if(!childResult.timedOut&&
      !childResult.terminationUnknown){

    try{
     const candidate=JSON.parse(
      fs.readFileSync(output,'utf8')
     );

     receiptValid=(
      candidate!==null&&
      typeof candidate==='object'&&
      !Array.isArray(candidate)&&
      ['PASS','FAIL','BLOCKED','STATE_UNKNOWN']
       .includes(candidate.status)&&
      typeof candidate.code==='string'&&
      /^[A-Z0-9_]{1,100}$/.test(candidate.code)
     );

    }catch{
     receiptValid=false;
    }
   }

   if(childResult.timedOut||!receiptValid){
    childResult.terminationUnknown=true;
   }
  }
  if(childResult.terminationUnknown){uncertainChild=true;report.resourceLeasesRetained=true;report.status='STATE_UNKNOWN';report.code='WORKER_TERMINATION_UNVERIFIED';report.firstFail='OWN_WORKER_TERMINATION';report.workerPid=childResult.pid;report.next='RECONCILE_WORKER_AND_RETAIN_RESOURCE_LEASES';}
  else if(childResult.timedOut){
   report.status='FAIL';report.code='JOB_EXECUTION_TIMEOUT';report.firstFail='OWN_WORKER_TIMEOUT';
   if(request.operation==='employment-r6-collection-evidence-readonly'){
    const lastStage=readFixedR6Stage(workspace);
    if(lastStage)report.workerLastEnteredStage=lastStage;
   }else if(request.operation==='core-status'){
    // Preserve FAIL/60s limit; report only an allowlisted stage on verified timeout.
    const lastStage=readFixedCoreStatusStage(workspace);
    if(lastStage)report.workerLastEnteredStage=lastStage;
   }
  }
  else if(fs.existsSync(output)){preflightOperation='WORKER_RESULT_PARSE';const result=JSON.parse(await fs.promises.readFile(output));Object.assign(report,{status:result.status,code:result.code,result,sqliteOpened:result.sqliteOpened===true});
   if(request.operation==='core8-2490-isolated-probe'&&result.status==='FAIL'){
    const evidence=(await import('./core8-2490-probe-runner.mjs')).core8FailureEvidence(result.code,result.providerFailure);
    if(evidence){report.providerFailure=evidence;report.providerCalls=evidence.providerCalls;}
   }
   if(request.operation==='cline-development-proposal'){
    report.providerCalls=Number.isSafeInteger(result.providerCalls)
     ?result.providerCalls:null;
    report.modelInferenceCalls=Number.isSafeInteger(result.modelInferenceCalls)
     ?result.modelInferenceCalls:null;
   }report.lastPass=result.status==='PASS'?'ALLOWLISTED_OPERATION_COMPLETED':report.lastPass;report.firstFail=result.status==='PASS'?null:'ALLOWLISTED_OPERATION';}
  else{report.status='FAIL';report.code='WORKER_RESULT_MISSING';report.firstFail='RESULT_FILE';}

  if(request.operation==='fsc-2535-private-ledger-recovery'&&childResult.code===0&&!childResult.timedOut&&!childResult.terminationUnknown&&report.status==='PASS'&&report.code==='FSC_LEDGER_VERIFIED'){
   try{
    const {recoverFscLedger,createFscDeliveryApi,selectFscRecoveryTarget}=await import('./fsc-2535-private-ledger-recovery.mjs');
    const target=selectFscRecoveryTarget(request);
    const delivery=target!=='legacy'?await recoverFscLedger({root,target,api:createFscDeliveryApi(undefined,target)}):await recoverFscLedger({root,api:createFscDeliveryApi()});
    Object.assign(report,{status:'PASS',code:'FSC_PRIVATE_DELIVERY_VERIFIED',result:{...delivery,status:'PASS',code:'FSC_PRIVATE_DELIVERY_VERIFIED',privateDelivery:delivery}});
   }catch(error){const code=errorCode(error);Object.assign(report,{status:'FAIL',code,result:{status:'FAIL',code},firstFail:'FSC_PRIVATE_DELIVERY',next:'RESUME_EXISTING_LEDGER_DELIVERY'});}
  }

  await finalize2782WorkerDelivery(request,childResult,report,async()=>{
   const {deliverFixed2782Evidence}=await import('./native-2782-private-delivery.mjs');
   return await deliverFixed2782Evidence();
  });

  // The Worker can finish while its nested development
  // Host termination remains unverified.
  // Retain the existing request, seat and resource leases.
  if(developmentTerminationUncertain(
   request.operation,report.result
  )){
   uncertainChild=true;

   report.resourceLeasesRetained=true;
   report.status='STATE_UNKNOWN';
   report.code='WORKER_TERMINATION_UNVERIFIED';
   report.firstFail='OWN_WORKER_TERMINATION';

   report.nestedTerminationCode=
    'DEV_HOST_TERMINATION_UNVERIFIED';

   report.workerPid=null;

   if(Number.isSafeInteger(report.result.hostPid)&&
      report.result.hostPid>0){
    report.developmentHostPid=report.result.hostPid;
   }

   report.next=
    'RECONCILE_WORKER_AND_RETAIN_RESOURCE_LEASES';
  }
  if(!commonProtectionRequired){
   report.protectedBeforeSha256=null;report.protectedAfterSha256=null;
   report.protectedStateUnchanged=null;report.protectionObservation='NOT_APPLICABLE';
  }else{
  preflightOperation='POSTCHECK';let after;
  try{after=await protectedStateAsync(host.dataRoot,{includeWriterFiles,tasks:protectedTasks,queryTask:async task=>{
   try{return await queryTask(task);}catch{throw Object.assign(new Error('PROTECTED_TASK_XML_QUERY_FAILED'),{code:'PROTECTED_TASK_XML_QUERY_FAILED',safeTaskName:task});}
  }});}
  catch(error){if(policyAReadOnly&&unavailableProtection(error))noteUnavailableProtection(report,error,'POSTCHECK');else throw error;}
  report.protectedBeforeSha256=before?digest(JSON.stringify(before)):null;
  report.protectedAfterSha256=after?digest(JSON.stringify(after)):null;
  if(policyAReadOnly&&(!before||!after)){
   report.workerOutcome={status:report.status,code:report.code,
    firstFail:report.firstFail,resultPresent:report.result!==undefined};
   report.protectedStateUnchanged=null;
   report.protectionObservation='UNVERIFIED';
   report.affectedScope='PROTECTION_ATTESTATION_ONLY';
   if(report.status==='PASS')Object.assign(report,{status:'STATE_UNKNOWN',
    code:'READONLY_RESULT_PROTECTION_UNVERIFIED',firstFail:'PROTECTED_STATE_OBSERVATION'});
   report.next='USE_VERIFIED_READ_RESULT_NOT_AS_WRITE_OR_SYSTEM_HEALTH_APPROVAL';
  }else{
   report.protectedStateUnchanged=JSON.stringify(before)===JSON.stringify(after);
   need(report.protectedStateUnchanged,'PROTECTED_STATE_DRIFT_OBSERVED');
  }
  }
  if(request.operation==='d05-lineage-readonly'&&report.coreSourceObservation==='UNVERIFIED'&&report.status==='PASS'){
   report.workerOutcome={status:report.status,code:report.code,
    firstFail:report.firstFail,resultPresent:report.result!==undefined};
   report.status='STATE_UNKNOWN';report.code='D05_CORE_SOURCE_OBSERVATION_UNVERIFIED';
   report.firstFail='CORE_SOURCE_OBSERVATION';report.next='USE_LEDGER_READ_RESULT_WITHOUT_CURRENT_SOURCE_ATTESTATION';
  }
  report.actualExecutionSha=request.operation==='employment-r6-candidate-stage-readonly'
    ?(report.result?.actualExecutionSha??null)
    :(report.result?.actualExecutionSha??host.controllerSourceSha);
  report.pcOperationalApprovedSha=report.result?.core?.approvedSourceSha??report.pcOperationalApprovedSha;
  report.next??=report.status==='PASS'?'READ_RESULT_NO_REPEAT':report.status==='BLOCKED'?'RESOLVE_NAMED_GATE_BEFORE_NEW_REQUEST':'INSPECT_FIRST_FAIL_NO_AUTOMATIC_RETRY';
  preflightOperation='RESULT_LEDGER_WRITE';report.finishedAt=new Date().toISOString();report.durationMs=Date.now()-start;writeJson(ledger,{payloadSha,report});
 }catch(error){
  const postcheckCode=errorCode(error);
  // A failed retired-R13 POSTCHECK cannot verify the worker outcome.
  // If termination is uncertain, retain its stronger recovery-needed identity
  // and lease marker instead of reclassifying it as a generic BLOCKED gate.
  if(preflightOperation==='POSTCHECK'&&
     postcheckCode==='RETIRED_IRAN_INVENTORY_UNAVAILABLE'){
   const prePostcheckOutcome={status:report.status,code:report.code,
    firstFail:report.firstFail,resultPresent:report.result!==undefined};
   Object.assign(report,{
    postcheckFailureCode:postcheckCode,
    ...(['SCHTASKS_INVENTORY_COMMAND_FAILED','SCHTASKS_INVENTORY_EMPTY_PARSE']
      .includes(error?.probeReason)?{protectedProbeReason:error.probeReason}:{}),
    workerOutcome:prePostcheckOutcome,
    protectedStateUnchanged:null,
    protectedBeforeSha256:digest(JSON.stringify(before)),
    protectedAfterSha256:null,
   });
   if(!uncertainChild)Object.assign(report,{
    status:'STATE_UNKNOWN',code:'PROTECTED_STATE_POSTCHECK_UNVERIFIED',
    firstFail:'PROTECTED_STATE_POSTCHECK',
    next:'RESOLVE_NAMED_GATE_NO_AUTOMATIC_RETRY',
   });
  }else if(uncertainChild){
   // A secondary observation or ledger error cannot erase the recovery outcome.
   report.recoverySecondaryFailureCode=postcheckCode;
   report.status='STATE_UNKNOWN';report.code='WORKER_TERMINATION_UNVERIFIED';
   report.firstFail='OWN_WORKER_TERMINATION';
   report.next='RECONCILE_WORKER_AND_RETAIN_RESOURCE_LEASES';
  }else{
report.status='BLOCKED';const baseCode=errorCode(error);report.code=baseCode==='INTERNAL_EXECUTION_ERROR'&&error instanceof SyntaxError
    ?preflightOperation==='REQUEST_LEDGER'?'REQUEST_LEDGER_PARSE_FAILED':preflightOperation==='CORE_STATE_READ'?'CORE_CONFIG_PARSE_FAILED':baseCode:baseCode;
   if(report.code==='REQUEST_FIELDS'){
    const safe=names=>Array.isArray(names)?[...new Set(names.filter(k=>typeof k==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(k)&&!/secret|token|password|credential|authorization|api.?key/i.test(k)))].sort().slice(0,32):[];
    report.missingFields=safe(error.missingFields);
    report.rejectedFields=safe(error.rejectedFields);
   }
   // A protected POSTCHECK drift is the failing stage, not the successful worker.
   report.firstFail=preflightOperation==='POSTCHECK'&&report.code==='PROTECTED_STATE_DRIFT_OBSERVED'
    ?'PROTECTED_STATE_POSTCHECK':report.lastPass;
   report.next=report.code==='LEASE_BUSY'?'WAIT_FOR_EXISTING_OWNER_DO_NOT_DELETE_LOCK':'RESOLVE_NAMED_GATE_NO_AUTOMATIC_RETRY';
   if(!report.phase&&report.lastPass==='REQUEST_RECEIVED'){
    const leaseFailure=['REQUEST_LEASE','SEAT_LEASE','RESOURCE_LEASE'].includes(preflightOperation);
    Object.assign(report,{phase:'PREVALIDATION',failureOperation:preflightOperation,mutationStarted:false,
     affectedScope:leaseFailure?'SHARED_LEASE_POSSIBLE':'OWN_REQUEST_ONLY',
     nextAction:leaseFailure?'INSPECT_LEASE_OWNER_NO_LOCK_DELETION':'INSPECT_NAMED_PREFLIGHT_OPERATION_NO_AUTOMATIC_RETRY'});
   }
  }
 }
 finally{if(uncertainChild){report.resourceLeasesRetained=true;const marker=path.join(workspace,'RECOVERY_REQUIRED.json');writeJson(marker,{requestId:report.requestId,workerPid:report.workerPid,...(report.nestedTerminationCode==='DEV_HOST_TERMINATION_UNVERIFIED'?{nestedTerminationCode:report.nestedTerminationCode,developmentHostPid:report.developmentHostPid??null}:{}),reason:'WORKER_TERMINATION_UNVERIFIED'});}else{releaseResource?.();releaseSeat?.();releaseRequest?.();}}
 return finalize();
 function finalize(){report.finishedAt=new Date().toISOString();report.durationMs=Date.now()-start;const file=path.join(workspace,'RESULT.json');writeJson(file,report);fs.writeFileSync(path.join(workspace,'RESULT.txt'),Object.entries(report).filter(([k])=>k!=='result'&&k!=='prior').map(([k,v])=>`${k}=${typeof v==='object'?JSON.stringify(v):v}`).join('\r\n')+'\r\n');return {report,file,workspace,...(reuseCleanupProof?{reuseCleanupProof}:{})};}
}
