const safeFieldNames=names=>Array.isArray(names)?[...new Set(names.filter(k=>typeof k==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(k)&&!/secret|token|password|credential|authorization|api.?key/i.test(k)))].sort().slice(0,32):[];
import {COMMON_READBACK_SOURCE_FILES,hasAttestedReadbackSources} from './public-readback-request-contract.mjs';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {need,writeJson,errorCode,digest,validateRequest,assertSupervisorOwner,attestOwnerPcJobEvent,publicJobLogEnvelope} from './common.mjs';
const controller=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(controller);
let policy,event,failureStage='EVENT_READ',importFailureStage='EVENT_OR_REQUEST_VALIDATION';
const seat=Number(process.env.RUNNER_NAME?.match(/^zgmini-pc-0([1-6])$/)?.[1]);const runId=process.env.GITHUB_RUN_ID,attempt=Number(process.env.GITHUB_RUN_ATTEMPT||1);
const pointer=path.join(root,'reports',`${runId}-${attempt}-${seat}.json`);fs.mkdirSync(path.dirname(pointer),{recursive:true});
try{
 // Event identity precedes policy loading so a corrupt local policy still
 // retains the original, trusted Issue number in the BLOCKED result pointer.
 event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH));
 failureStage='POLICY_READ';
 try{policy=JSON.parse(fs.readFileSync(path.join(root,'config/operations.json')));}
 catch{throw Object.assign(Error('CONTROLLER_POLICY_UNAVAILABLE'),{code:'CONTROLLER_POLICY_UNAVAILABLE'});}
 failureStage='POLICY_VALIDATE';
 // A syntactically valid scalar or incomplete object is not an executable
 // local policy. Keep it inside the same fixed BLOCKED receipt boundary.
 need(policy!==null&&typeof policy==='object'&&!Array.isArray(policy)&&
  policy.controlRepository==='ansqhd5774-Choi/zgmini-pc-control'&&
  Number.isSafeInteger(policy.maxReportBytes)&&policy.maxReportBytes>0&&
  Array.isArray(policy.allowedActors)&&
  policy.operations!==null&&typeof policy.operations==='object'&&
  !Array.isArray(policy.operations),'CONTROLLER_POLICY_UNAVAILABLE');
 // Host snapshot is loaded inside the receipt boundary: a missing or invalid
 // host manifest must not suppress the fixed BLOCKED JSON/TXT upload path.
 failureStage='HOST_MANIFEST_READ';
 let host;
 try{host=JSON.parse(fs.readFileSync(path.join(root,'host.json')));}
 catch{throw Object.assign(Error('CONTROLLER_HOST_MANIFEST_UNAVAILABLE'),{code:'CONTROLLER_HOST_MANIFEST_UNAVAILABLE'});}
 failureStage='HOST_MANIFEST_VALIDATE';
 // A syntactically valid JSON value is not necessarily an installed host manifest.
 // Distinguish missing manifest shape from operational source-file drift.
 need(host!==null&&typeof host==='object'&&!Array.isArray(host)&&
  host.controllerFiles!==null&&typeof host.controllerFiles==='object'&&
  !Array.isArray(host.controllerFiles),'CONTROLLER_HOST_MANIFEST_UNAVAILABLE');
 // The maintenance prevalidation contract requires these nine baseline
 // runtime files. Counting arbitrary entries is not proof they are attested.
 const required=['config/operations.json','controller/common.mjs','controller/engine.mjs',
  'controller/entry.mjs','controller/fear-greed-archive-readonly.mjs',
  'controller/operations.mjs','controller/supervisor.mjs','controller/upload.mjs',
  'controller/report-upload-atomic.mjs',
  'controller/worker.mjs'];
 const files=Object.entries(host.controllerFiles);
 need(/^[a-f0-9]{40}$/.test(host.controllerSourceSha??'')&&
  hasAttestedReadbackSources(host,[...required,...COMMON_READBACK_SOURCE_FILES])&&
  files.every(([rel,sha])=>/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(rel)
   &&/^[a-f0-9]{64}$/.test(sha)),'CONTROLLER_HOST_MANIFEST_UNAVAILABLE');
 failureStage='CONTROLLER_SOURCE_VERIFY';
 for(const [rel,sha] of Object.entries(host.controllerFiles))need(digest(fs.readFileSync(path.join(root,rel)))===sha,'CONTROLLER_SOURCE_DRIFT');
 // Guard new work at installed, standby-attested Controller entry only.
 failureStage='SUPERVISOR_OWNERSHIP';
 assertSupervisorOwner(root,host);
 failureStage='EVENT_ATTESTATION';
 const admitted=attestOwnerPcJobEvent(event,process.env,policy);
 failureStage='ACTOR_POLICY';
 need(policy.allowedActors.includes(process.env.GITHUB_ACTOR),'ACTOR_NOT_ALLOWED');
 failureStage='REQUEST_BODY';
 const requestBody=JSON.parse(event.issue.body);
 failureStage='REQUEST_VALIDATE';
 const raw=validateRequest(requestBody,policy);
 // Public source + owner-authenticated Issues is only an A-grade transport.
 // No generic B effect, source upload, mutation or unbounded replay is admitted.
 failureStage='PUBLIC_OPERATION_POLICY';
 if(admitted.visibility==='PUBLIC')
  need(policy.operations[raw.operation]?.grade==='A'&&
   policy.mutationsEnabled===false&&policy.maxAutomaticRetries===0,
   'PUBLIC_A_ONLY_POLICY_UNVERIFIED');
 // The R6 private-evidence modes persist files under PC dataRoot. They are not
 // read-only A effects; keep them out of this A operation until separately
 // split into an exact, Owner-approved one-shot B runbook.
 failureStage='A_EFFECT_GUARD';
 if(raw.operation==='employment-r6-candidate-stage-readonly'&&
   (raw.pit0605Raw===true||raw.pit0408Private===true))
  need(false,'A_READONLY_EFFECT_NOT_ALLOWED');
 if(Object.hasOwn(raw,'preimageManifestPath'))need([
  'controller/preimage-manifest-stager.mjs',
  'controller/preimage-manifest-contract.mjs'].every(x=>
   /^[0-9a-f]{64}$/.test(host.controllerFiles?.[x]??'')),
  'PREIMAGE_STAGE_SOURCE_NOT_ATTESTED');
 // The preimage module is optional. Ordinary PC operations must not depend
 // on loading its files, while scoped requests still fail closed and retain
 // their distinct PREIMAGE_STAGE_IMPORT receipt if its import is unavailable.

 let approvedPreimageScope=null;
 if(Object.hasOwn(raw,'preimageManifestPath')){
  failureStage='PREIMAGE_STAGE_IMPORT';
  importFailureStage='PREIMAGE_STAGE_IMPORT';
  const {readStagedPreimageScope}=await import('./preimage-manifest-contract.mjs');
  approvedPreimageScope=readStagedPreimageScope({env:process.env,request:raw});
 }
 // Delay engine/operations loading until inside the error receipt boundary.
 // Missing selective-overlay imports must still produce an uploadable BLOCKED result.
 let approvedDevelopmentScope=null;

 if(raw.operation==='cline-development-proposal'){
  failureStage='DEV_APPROVAL_STAGE_IMPORT';
  importFailureStage='DEV_APPROVAL_STAGE_IMPORT';

  const required=[
   'controller/cline-development-adapter.mjs',
   'controller/cline-development-approval.mjs',
   'controller/cline-development-approved-input.mjs',
   'controller/cline-development-child.mjs',
   'controller/cline-development-host.mjs',
   'controller/cline-development-manifest-reader.mjs',
   'controller/cline-development-patch-validator.mjs',
   'controller/cline-development-proposal-store.mjs',
   'controller/cline-development-request-contract.mjs',
   'controller/cline-development-result-contract.mjs',
   'controller/cline-development-sdk-integrity.mjs',
   'controller/cline-development-sdk.mjs',
   'controller/cline-development-source-reader.mjs',
   'controller/cline-development-stage.mjs',
   'controller/cline-development-stager.mjs'
  ];

  need(required.every(rel=>
   /^[a-f0-9]{64}$/.test(host.controllerFiles?.[rel]??'')
  ),'DEV_STAGE_SOURCE_NOT_ATTESTED');

  const {readStagedDevelopmentApproval}=await import(
   './cline-development-stage.mjs'
  );

  approvedDevelopmentScope=
   await readStagedDevelopmentApproval({
    raw,
    env:process.env,
    issueNumber:event.issue.number
   });

  need(
   approvedDevelopmentScope?.status==='PASS',
   'DEV_APPROVAL_STAGE_UNVERIFIED'
  );
 }

 let approvedPublicReadback=null;
 if(raw.operation==='public-market-spec-readback-readonly'){
  failureStage='PUBLIC_READBACK_STAGE_IMPORT';
  importFailureStage='PUBLIC_READBACK_STAGE_IMPORT';
  need(hasAttestedReadbackSources(host),'PUBLIC_READBACK_STAGE_UNVERIFIED');
  const {readPublicReadbackStage}=await import('./public-readback-stage.mjs');
  approvedPublicReadback={eventSha:process.env.GITHUB_SHA,stage:readPublicReadbackStage({env:process.env,issueNumber:event.issue.number,request:raw})};
 }
 failureStage='ENGINE_IMPORT';
 importFailureStage='ENGINE_IMPORT';
 const {executeJob}=await import('./engine.mjs');
 failureStage='ENGINE_EXECUTION';
 const result=await executeJob(raw,{root,policy,host,seat,runId,attempt,approvedPreimageScope,approvedDevelopmentScope,approvedPublicReadback});
 failureStage='RESULT_POINTER_WRITE';
 writeJson(pointer,{...result,issueNumber:event.issue.number});
 failureStage='RESULT_LOG_PROJECTION';
 console.log(JSON.stringify(publicJobLogEnvelope(result.report,event?.repository?.private)));process.exitCode=result.report.status==='FAIL'?1:0;
}catch(error){
 const missingModule=error?.code==='ERR_MODULE_NOT_FOUND'||error?.code==='MODULE_NOT_FOUND';
 const importSyntaxError=error?.name==='SyntaxError'&&importFailureStage!=='EVENT_OR_REQUEST_VALIDATION';
 const code=missingModule?'CONTROLLER_IMPORT_MISSING':importSyntaxError?'CONTROLLER_IMPORT_SYNTAX_ERROR':errorCode(error);
 const firstFail=(missingModule||importSyntaxError)?importFailureStage:failureStage;
 writeJson(pointer,{issueNumber:event?.issue?.number,report:{schema:'ZGMINI_PC_RESULT_V1',jobId:`run-${runId}-${attempt}-seat-${seat}`,status:'BLOCKED',code,...(code==='REQUEST_FIELDS'?{missingFields:safeFieldNames(error.missingFields),rejectedFields:safeFieldNames(error.rejectedFields)}:{}),lastPass:'EVENT_RECEIVED',firstFail,operationalWrites:0,providerCalls:0,d1Writes:0}});// Before event trust is proven, the failure code is PC-local evidence only.
 console.log(JSON.stringify(publicJobLogEnvelope({status:'BLOCKED',code,firstFail},false)));process.exitCode=1;}
