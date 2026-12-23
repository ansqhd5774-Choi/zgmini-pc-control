#!/usr/bin/env node
// Independent, pull-only PC maintainer. Never imported by the Core supervisor.
// GitHub Issues are requests, not executable commands or approval manifests.
import crypto from "node:crypto";
import {execFile as nodeExecFile,execFileSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";

import {parseExecutionSourceReference,validateMaintenanceRequest,validateUpdateRequest,manifestFingerprint,
  authenticateControllerBIssue,CI_CONTROLLER_ACTOR,installedControllerBPolicy,controllerBJobLogArgs,
  validateR6HostIssueEnvelope,validateR6HostRegistrationRequest,
  validateR54BIssueEnvelope,validateR54BManifestRequest,
  R54_B_ISSUE_TITLE,R54_B_OPERATION,R54_B_SOURCE_FILES,
  SOURCE_BUNDLE_OPERATION,SOURCE_BUNDLE_ISSUE_TITLE,
  validateSourceBundleIssueEnvelope,validateSourceBundleBApproval,
  S6_ONCE_ISSUE_TITLE,S6_ONCE_OPERATION,
  validateS6OnceIssueEnvelope,validateS6OnceBManifest,
  WATCHDOG_REFRESH_ISSUE_TITLE,validateWatchdogRefreshRequest,
  INDEPENDENT_WRITER_OPERATION,INDEPENDENT_WRITER_ISSUE_TITLE,validateIndependentWriterIssueEnvelope,
  INDEPENDENT_WRITER_REPLAN_SCHEMA,validateRestoredWriterReplan,
  independentWriterExecutionFiles,writerImportDiagnosticProjection,writerCoreResumeObservationProjection,writerGuardDiagnosticProjection,writerTimingProjection} from "./maintenance-contract.mjs";
import {acquireMaintenanceLock} from "./maintenance-lock.mjs";

const CONTROL_REPOSITORY="ansqhd5774-Choi/zgmini-pc-control";
const CONTROL_ACTOR='ansqhd5774-Choi';
const ISSUE_TITLE="pc-controller-update";
const R6_HOST_ISSUE_TITLE="pc-r6-host-register";
const ISSUE_LABEL="pc-maintenance";
const ALLOWED_ACTORS=Object.freeze(["ansqhd5774-Choi"]);
// Exact one-instance recovery admission belongs to the Receiver, not to the
// four source files pinned by the historical approved recovery manifest.
export const INSTALLED_RECOVERY_OPERATION='controller-installed-recovery';
export const INSTALLED_RECOVERY_ISSUE_TITLE='pc-controller-installed-recovery';
export const INSTALLED_RECOVERY_ORIGINAL_ID='pc-update-e8767e20-6bad-4418-97c6-561cf79a8213';
export const INSTALLED_RECOVERY_SOURCE_SHA='e6c96e8d19bd9084b8021c7df31678f56ef1b388';
export const INSTALLED_RECOVERY_CONTROLLER_SHA='b9a423cf38d0967d6ed336912a66433f79502d3d';
export const INSTALLED_RECOVERY_MANIFEST_PATH=
 'approvals/maintenance-recoveries/'+INSTALLED_RECOVERY_ORIGINAL_ID+'.installed.json';
// These exact historical installed-state cases require separate approval.
// #3516 uses its independently attested operating A rather than a fake postcheck.
export const W04_INSTALLED_RECOVERY_ORIGINAL_ID='pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0';
export const W04_INSTALLED_RECOVERY_SOURCE_SHA='fcb098d20fb9a6c48f371786c69f7f1fdf5bc34a';
export const W04_INSTALLED_RECOVERY_CONTROLLER_SHA='6b3c9c0ce77354d81babe4c9ea7785663c6c2cb4';
export const W04_3516_INSTALLED_RECOVERY_ORIGINAL_ID='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1';
export const W04_3516_INSTALLED_RECOVERY_SOURCE_SHA='ec9009be720f3da33c3300a81aaf54be1e18c683';
export const W04_3516_INSTALLED_RECOVERY_CONTROLLER_SHA='83679b013ac9a9820331d93311ec97e572b18e13';
export const W04_4938_INSTALLED_RECOVERY_ORIGINAL_ID='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
export const W04_4938_INSTALLED_RECOVERY_SOURCE_SHA='e8e11fcc8c3a22d24eb5972e0b5246533c8c733f';
export const W04_4938_INSTALLED_RECOVERY_CONTROLLER_SHA='0323d47515b6be1687f3b93084461bd095554320';
const INSTALLED_RECOVERY_CASES=Object.freeze([
 Object.freeze({originalId:INSTALLED_RECOVERY_ORIGINAL_ID,
  sourceSha:INSTALLED_RECOVERY_SOURCE_SHA,controllerSha:INSTALLED_RECOVERY_CONTROLLER_SHA,
  issueNumber:2960,proof:Object.freeze({issueNumber:2982,runId:45186420113,
   jobId:137733094098,runnerName:'zgmini-pc-04',
   resultPath:'results/45186420113-1-seat-4.json'})}),
 Object.freeze({originalId:W04_INSTALLED_RECOVERY_ORIGINAL_ID,
  sourceSha:W04_INSTALLED_RECOVERY_SOURCE_SHA,controllerSha:W04_INSTALLED_RECOVERY_CONTROLLER_SHA,
  issueNumber:3409,proof:Object.freeze({issueNumber:3438,runId:45457196689,
   jobId:138669741465,runnerName:'zgmini-pc-03',
   resultPath:'results/45457196689-1-seat-3.json'})}),
 Object.freeze({originalId:W04_3516_INSTALLED_RECOVERY_ORIGINAL_ID,
  sourceSha:W04_3516_INSTALLED_RECOVERY_SOURCE_SHA,
  controllerSha:W04_3516_INSTALLED_RECOVERY_CONTROLLER_SHA,
  issueNumber:3516,proof:Object.freeze({issueNumber:3528,runId:45579963186,
   jobId:139087219551,runnerName:'zgmini-pc-03',
   resultPath:'results/pc-process-inventory-45579963186-1-operating.json'})}),
 Object.freeze({originalId:W04_4938_INSTALLED_RECOVERY_ORIGINAL_ID,
  sourceSha:W04_4938_INSTALLED_RECOVERY_SOURCE_SHA,
  controllerSha:W04_4938_INSTALLED_RECOVERY_CONTROLLER_SHA,
  issueNumber:4938,proof:Object.freeze({issueNumber:4997,runId:46531761749,
   jobId:142247229981,runnerName:'zgmini-pc-06',
   resultPath:'results/pc-process-inventory-46531761749-1-operating.json',
   resultSha256:'dddc18894360624c325609de89ef0e5079a9896aba3867d62f523f9ed4ae51db'})}),
]);
const recoveryCaseForTarget=sha=>INSTALLED_RECOVERY_CASES.find(c=>c.controllerSha===sha)??null;
const recoveryCaseForApproval=a=>{
 if(a?.schema==='ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2'){
  const p=a.proof,post=a.postcheck;
  if(!/^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(a.requestId??'')||
   !/^[a-f0-9]{40}$/.test(a.sourceSha??'')||
   !/^[a-f0-9]{40}$/.test(a.targetControllerSha??'')||
   !Number.isSafeInteger(a.issueNumber)||a.issueNumber<=0||
   !Number.isSafeInteger(post?.issueNumber)||post.issueNumber<=0||
   !/^[a-f0-9]{40}$/.test(post?.sourceSha??'')||
   typeof post?.sourceBranch!=='string'||!/^[a-zA-Z0-9._/-]{1,100}$/.test(post.sourceBranch)||
   !/^[a-f0-9]{40}$/.test(p?.sourceSha??'')||
   !Number.isSafeInteger(p?.issueNumber)||p.issueNumber<=0||
   !Number.isSafeInteger(p?.runId)||p.runId<=0||
   !Number.isSafeInteger(p?.jobId)||p.jobId<=0||
   !/^zgmini-pc-0[1-6]$/.test(p?.runnerName??'')||
   !/^results\/[a-zA-Z0-9._-]+\.json$/.test(p?.resultPath??'')||
   !/^[a-f0-9]{64}$/.test(p?.resultSha256??'')||
   !(p?.kind==='CORE_STATUS_READONLY'||(p?.kind==='PUBLIC_CORE_STATUS'&&/^[a-f0-9]{40}$/.test(p.workflowSourceSha??''))))return null;
  return Object.freeze({originalId:a.requestId,sourceSha:a.sourceSha,
   controllerSha:a.targetControllerSha,issueNumber:a.issueNumber,
   postIssueNumber:post.issueNumber,postSourceBranch:post.sourceBranch,
   postSourceSha:post.sourceSha,proofSourceSha:p.sourceSha,proof:p,generic:true,
   allowUnchangedBaseline:true});
 }
 const fixed=recoveryCaseForTarget(a?.targetControllerSha);
 return fixed&&a?.requestId===fixed.originalId&&a?.sourceSha===fixed.sourceSha&&
  a?.issueNumber===fixed.issueNumber?fixed:null;
};
// This is a read-only local preclaim check, not a source downloader or an
// alternative operator. Do not create the one-shot effect claim if the pinned
// source commit or running recovery tool is absent from the operating checkout.
export function verifyInstalledRecoveryLocalSource(fixed,approval,{
 readFile=fs.readFileSync,lstat=fs.lstatSync,
 git=args=>execFileSync('git',args,{cwd:'E:/ZGmini/projects/zgmini-pc-control',
  windowsHide:true,timeout:10000,stdio:'pipe',maxBuffer:2_000_000,
  env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}}),
}={}){
 const filepath='E:/ZGmini/projects/zgmini-pc-control/tools/maintenance-recovery.mjs';
 const pinned=approval?.files?.find(f=>f?.path==='tools/maintenance-recovery.mjs');
 if(!fixed||!pinned||!(/^[a-f0-9]{64}$/).test(pinned.sha256))return false;
 try{
  const stat=lstat(filepath);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size<1||stat.size>131072)return false;
  if(sha256(readFile(filepath))!==pinned.sha256)return false;
  git(['--no-optional-locks','merge-base','--is-ancestor',fixed.sourceSha,'HEAD']);
  const source=git(['--no-optional-locks','show',
   fixed.sourceSha+':tools/maintenance-recovery.mjs']);
  return sha256(source)===pinned.sha256;
 }catch{return false;}
}
const INSTALLED_RECOVERY_FIELDS=['schema','requestId','chatId','operation',
 'controlRepository','targetControllerSha','approvalManifestSha256'];
const INSTALLED_RECOVERY_GENERIC_FIELDS=[...INSTALLED_RECOVERY_FIELDS,'originalRequestId'];
const RECOVERY_ID=/^pc-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export function validateInstalledRecoveryIssueEnvelope(request,{
 controlRepository=CONTROL_REPOSITORY,actor=null,allowedActors=ALLOWED_ACTORS,
}={}){
 if(controlRepository!==CONTROL_REPOSITORY||request?.controlRepository!==CONTROL_REPOSITORY||
    actor!==ALLOWED_ACTORS[0]||!Array.isArray(allowedActors)||
    !allowedActors.includes(ALLOWED_ACTORS[0]))
  throw coded('INSTALLED_RECOVERY_ACTOR_DENIED');
 const generic=request&&Object.hasOwn(request,'originalRequestId');
 const fields=generic?INSTALLED_RECOVERY_GENERIC_FIELDS:INSTALLED_RECOVERY_FIELDS;
 if(!request||typeof request!=='object'||Array.isArray(request)||
    Object.keys(request).length!==fields.length||
    fields.some(key=>!Object.hasOwn(request,key)))
  throw coded('INSTALLED_RECOVERY_ISSUE_FIELDS_INVALID');
 if(request.schema!=='ZGMINI_PC_MAINTENANCE_REQUEST_V1'||
    request.operation!==INSTALLED_RECOVERY_OPERATION)
  throw coded('INSTALLED_RECOVERY_OPERATION_DENIED');
 if(typeof request.requestId!=='string'||!RECOVERY_ID.test(request.requestId)||
    INSTALLED_RECOVERY_CASES.some(c=>c.originalId===request.requestId)||
    (generic&&(!/^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(request.originalRequestId)||
      request.requestId===request.originalRequestId)))
  throw coded('INSTALLED_RECOVERY_REQUEST_ID_INVALID');
 if(typeof request.chatId!=='string'||!/^chat-[a-z0-9-]{1,75}$/.test(request.chatId))
  throw coded('INSTALLED_RECOVERY_CHAT_ID_INVALID');
 if(generic?!/^[a-f0-9]{40}$/.test(request.targetControllerSha??''):
    !recoveryCaseForTarget(request.targetControllerSha))
  throw coded('INSTALLED_RECOVERY_TARGET_DENIED');
 if(typeof request.approvalManifestSha256!=='string'||
    !/^[a-f0-9]{64}$/.test(request.approvalManifestSha256))
  throw coded('INSTALLED_RECOVERY_MANIFEST_PIN_INVALID');
 return Object.freeze({...request});
}
export function prepareInstalledRecoveryRequest(approvedRawBytes,{chatId}={}){
 const raw=JSON.parse(Buffer.from(approvedRawBytes).toString('utf8'));
 const fixed=recoveryCaseForApproval(raw);
 if(!fixed||!['ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V1',
   'ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2'].includes(raw?.schema)||
    raw.approved!==true||raw.operation!=='RECONCILE_INSTALLED')
  throw coded('INSTALLED_RECOVERY_APPROVAL_UNVERIFIED');
 return validateInstalledRecoveryIssueEnvelope({
  schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',
  requestId:'pc-'+crypto.randomUUID(),chatId:chatId??('chat-'+crypto.randomUUID()),
  operation:INSTALLED_RECOVERY_OPERATION,controlRepository:CONTROL_REPOSITORY,
  targetControllerSha:fixed.controllerSha,
  approvalManifestSha256:crypto.createHash('sha256').update(approvedRawBytes).digest('hex'),
  ...(fixed.generic?{originalRequestId:fixed.originalId}:{}),
 },{actor:ALLOWED_ACTORS[0]});
}

const SHA40=/^[a-f0-9]{40}$/;
const REQUEST_ID=/^[a-z0-9][a-z0-9-]{7,79}$/;
const MAX_BODY_BYTES=16_384;
const MAX_MANIFEST_BYTES=65_536;
const MAX_RESULT_BYTES=16_384;
const FIXED_LEASE_ROOT="E:/ZGmini/automation/pc-control/leases";
const TERMINAL=new Set(["SUCCEEDED","FAILED","BLOCKED","UNKNOWN",
  "PASS","ROLLED_BACK","RECOVERY_REQUIRED"]);
const sha256=value=>crypto.createHash("sha256").update(value).digest("hex");
const coded=(code)=>Object.assign(new Error(code),{code});
const safeCode=value=>typeof value==="string"&&/^[A-Z][A-Z0-9_]{0,79}$/.test(value)
  ?value:"UNSPECIFIED_FAILURE";
const isSha=value=>typeof value==="string"&&SHA40.test(value);
const safeString=(value,pattern)=>typeof value==="string"&&pattern.test(value)?value:null;

// Diagnostic projection only: no arbitrary error string or stderr is
// returned. A bare 403 is not proof of quota exhaustion.
export function repositoryFailureCode(stage,error,{invalidResponse=false}={}){
  if(stage!=="GRAPHQL"&&stage!=="REST")return "GITHUB_REPOSITORY_CHECK_FAILED";
  const prefix="GITHUB_REPOSITORY_"+stage+"_";
  if(invalidResponse)return prefix+"INVALID_RESPONSE";
  const err=error??{};
  const raw=[err.stderr,err.stdout,err.message].map(v=>
    typeof v==="string"?v.slice(0,8192):Buffer.isBuffer(v)?v.subarray(0,8192).toString("utf8"):"").join("\n");
  if(/\bsecondary rate limit\b|\babuse detection\b/i.test(raw))return prefix+"SECONDARY_RATE_LIMIT";
  if(/\bAPI rate limit exceeded\b|\brate limit exceeded\b|\brate limit has been exceeded\b|\bRATE_LIMITED\b|\bHTTP\s+429\b/i.test(raw))
    return prefix+"RATE_LIMIT";
  if(/\bHTTP\s+401\b|\bbad credentials\b|\bauthentication required\b|\bnot logged into\b|\bgh auth login\b|\btoken has expired\b/i.test(raw))
    return prefix+"AUTH_FAILED";
  if(/\bHTTP\s+403\b|\bresource not accessible\b|\bFORBIDDEN\b/i.test(raw))
    return prefix+"ACCESS_DENIED";
  if(err.code==="ENOENT"||err.code==="EACCES"||err.code==="EPERM")return prefix+"CLI_UNAVAILABLE";
  if(err.code==="ETIMEDOUT"||err.code==="ERR_CHILD_PROCESS_TIMEOUT"||
    /\b(?:timed out|timeout|deadline exceeded)\b/i.test(raw))return prefix+"TIMEOUT";
  if(["ECONNRESET","ECONNREFUSED","ENOTFOUND","EAI_AGAIN","ENETUNREACH","EHOSTUNREACH"].includes(err.code)||
    /\b(?:connection reset|connection refused|could not resolve host|no such host|network is unreachable|TLS handshake|dial tcp)\b/i.test(raw))
    return prefix+"TRANSPORT_FAILED";
  if(/\bHTTP\s+5\d\d\b/i.test(raw))return prefix+"UPSTREAM_FAILED";
  return prefix+"CHECK_FAILED";
}

function defaultExecFile(file,args,options={}){
  const {onSpawn,onExit,onSpawnError,...execOptions}=options;
  const notify=(callback,value)=>{try{if(typeof callback==='function')callback(Object.freeze(value));}catch{/* telemetry cannot change child execution */}};
  return new Promise((resolve,reject)=>{
    let result=null,closed=false,settled=false;
    const finish=()=>{
      if(settled||!result||!closed)return;
      settled=true;
      if(result.error){result.error.stdout=result.stdout;result.error.stderr=result.stderr;reject(result.error);}
      else resolve({stdout:result.stdout,stderr:result.stderr});
    };
    const child=nodeExecFile(file,args,{windowsHide:true,shell:false,encoding:'utf8',
      maxBuffer:2_000_000,...execOptions},(error,stdout,stderr)=>{result={error,stdout,stderr};finish();});
    child.once('spawn',()=>notify(onSpawn,{pid:child.pid,startedAt:new Date().toISOString()}));
    child.once('error',error=>notify(onSpawnError,{
      errorCode:safeCode(error?.code??error?.name),endedAt:new Date().toISOString()}));
    child.once('close',(exitCode,signal)=>{
      const endedAt=new Date().toISOString();
      notify(onExit,{exitCode:Number.isInteger(exitCode)?exitCode:null,
        signal:typeof signal==='string'&&/^[A-Z0-9]+$/.test(signal)?signal:null,endedAt});
      closed=true;finish();
    });
  });
}
function inspectWindowsChildProcess(pid){
  if(process.platform!=='win32'||!Number.isSafeInteger(pid)||pid<1||pid>2147483647)
    return {state:'UNKNOWN',processStartedAt:null};
  const script=`$target=${pid};$p=Get-Process -Id $target -ErrorAction SilentlyContinue;if($null -eq $p){exit 3};[Console]::Out.WriteLine($p.StartTime.ToUniversalTime().ToString('o'))`;
  const systemRoot=process.env.SystemRoot??process.env.WINDIR??'C:\\Windows';
  const executable=path.join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  try{
    const output=execFileSync(executable,['-NoLogo','-NoProfile','-NonInteractive','-Command',script],{
      cwd:systemRoot,windowsHide:true,shell:false,timeout:30000,maxBuffer:4096,encoding:'utf8',
      env:safeUpdaterEnv()
    }).trim();
    const started=Date.parse(output);
    return Number.isFinite(started)?{state:'ALIVE',processStartedAt:new Date(started).toISOString()}:
      {state:'UNKNOWN',processStartedAt:null};
  }catch(error){return error?.status===3?{state:'EXITED',processStartedAt:null}:
    {state:'UNKNOWN',processStartedAt:null};}
}

function safeUpdaterEnv(source=process.env){
  // The updater is an out-of-band Windows process, never an Actions job.
  // GitHub auth, service tokens, NODE_OPTIONS and arbitrary host env are withheld.
  const permitted=["PATH","Path","SystemRoot","WINDIR","USERPROFILE","APPDATA",
    "LOCALAPPDATA","TEMP","TMP","TMPDIR","HOME","HOMEDRIVE","HOMEPATH"];
  const env={};
  for(const key of permitted)if(typeof source[key]==="string")env[key]=source[key];
  env.ZGMINI_PC_MAINTENANCE_MODE="OUT_OF_BAND";
  return env;
}

function parseJsonOutput(value,code){
  const output=typeof value==="string"?value:value?.stdout;
  if(typeof output!=="string"||Buffer.byteLength(output)>2_000_000)throw coded(code);
  try{return JSON.parse(output);}catch{throw coded(code);}
}

// The independent S6 updater deliberately exits 2 on RECOVERY_REQUIRED
// (tools/update.mjs CLI). node:child_process.execFile rejects that exit even
// when the coordinator successfully emits its structured phase result.
// Recover ONLY this exact, already-failed signal, never a successful effect;
// arbitrary child stderr/stdout or other exit codes remain outcome UNKNOWN.
const S6_RECOVERY_FAILED_PHASES=new Set([
 "CLAIMED","INSTALL_LEASE_ACQUIRE_ATTEMPT","INSTALL_LEASE_ACQUIRED",
 "INTAKE_PAUSE_ATTEMPT","INTAKE_PAUSED","DRAINED",
 "OLD_TREE_STOP_ATTEMPT","OLD_TREE_STOP_SUBMITTED","OLD_TREE_STOP_VERIFIED",
 "INTAKE_RESUME_ATTEMPT","INTAKE_RESUMED",
 "OWNED_LEASE_RELEASE_ATTEMPT","OWNED_LEASE_RELEASED",
 "WATCHDOG_RELEASE_OBSERVED","FAST_PROMOTION_OBSERVED",
 "WATCHDOG_RELEASE_OUTCOME_UNVERIFIED","BACKLOG_RECONCILE_ATTEMPT",
 "BACKLOG_RECONCILED"
]);
// Diagnostic only: no raw output, no change to UNKNOWN or replay policy.
export function parseWatchdogBlockedDiagnostic(error,child){
 if(error?.code!==1||error.killed===true||error.signal!=null||child?.state!=='EXITED'||child.exitCode!==1||child.signal!=null||
    typeof error.stdout!=='string'||Buffer.byteLength(error.stdout)>1024)return null;
 // Exact canonical two-key envelope; reject duplicate keys and arbitrary text.
 const match=/^\{"status":"BLOCKED","code":"(INSTALL_SHARED_AUTH_RECOVERY_NOT_CONNECTED|INSTALL_ENVIRONMENT_ERROR|INSTALL_RUNTIME_UNVERIFIED|INSTALL_GUARDIAN_UNVERIFIED|INSTALL_SOURCE_HASH_MISMATCH|INSTALL_ACL_PIN_MISMATCH|INSTALL_ACL_UNAVAILABLE|INSTALL_PROTECTION_DRIFT|INSTALL_PREIMAGE_DRIFT|INSTALL_CAS_MISMATCH|INSTALL_EXTERNAL_RUNTIME_PREIMAGE_MISMATCH|INSTALL_SHARED_AUTH_PREIMAGE_INVALID|INSTALL_SHARED_AUTH_READ_DRIFT|INSTALL_SCOPE_MISMATCH|INSTALL_PATH_ALIAS|INSTALL_PARENT_ALIAS|INSTALL_REMOTE_MANIFEST_HASH_MISMATCH|INSTALL_OPERATOR_ONLY|INSTALL_REQUEST_MISMATCH|INSTALL_APPROVAL_INVALID|INSTALL_FILE_SET_INVALID)"\}\r?\n?$/.exec(error.stdout);
 return match?.[1]??null;
}
export function parseS6NonzeroRecoveryReport(error,requestId){
 if(error?.code!==2||error?.killed===true||error?.signal!=null||
   typeof error?.stdout!=="string"||
   Buffer.byteLength(error.stdout)>MAX_RESULT_BYTES)return null;
 let raw;try{raw=JSON.parse(error.stdout);}catch{return null;}
 if(!raw||typeof raw!=="object"||Array.isArray(raw)||
   raw.schema!=="ZGMINI_S6_ONCE_RESULT_V1"||
   raw.requestId!==requestId||
   raw.status!=="RECOVERY_REQUIRED"||
   raw.code!=="S6_ONCE_RUNTIME_OUTCOME_RECONCILE"||
   raw.operationalEffectUnverified!==true||
   raw.failoverTested!==false||raw.promotionApproved!==false||
   raw.mutationAttempted!==true||
   typeof raw.leaseReleaseAcknowledged!=="boolean"||
   !S6_RECOVERY_FAILED_PHASES.has(raw.failedAt)||
   typeof raw.failedCode!=="string"||
   raw.failedCode!==safeCode(raw.failedCode)||
   raw.failedCode==="UNSPECIFIED_FAILURE")return null;
 // Never propagate raw child output, host paths, claim details, or process IDs.
 return Object.freeze({
  schema:"ZGMINI_S6_ONCE_RESULT_V1",requestId,status:"RECOVERY_REQUIRED",
  code:"S6_ONCE_RUNTIME_OUTCOME_RECONCILE",
  operationalEffectUnverified:true,failoverTested:false,
  promotionApproved:false,mutationAttempted:true,
  failedAt:raw.failedAt,failedCode:raw.failedCode,
  leaseReleaseAcknowledged:raw.leaseReleaseAcknowledged
 });
}

function parseIssueBody(body){
  // The seven-key Issue envelope permits no JSON key aliases or duplicates.
  // Require literal canonical names so JSON.parse's last-key-wins behavior
  // cannot conceal a changed or duplicated security-sensitive value.
  const parsed=JSON.parse(body);
  const expected=["schema","requestId","chatId","operation","controlRepository",
    "targetControllerSha","approvalManifestSha256",
    ...(parsed?.operation===INSTALLED_RECOVERY_OPERATION&&
     Object.hasOwn(parsed,'originalRequestId')?['originalRequestId']:[])];
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))
    throw coded("ISSUE_CONTRACT_INVALID");
  const keys=[];
  let depth=0,inString=false,escaped=false,start=0;
  for(let i=0;i<body.length;i++){
    const char=body[i];
    if(inString){
      if(escaped){escaped=false;continue;}
      if(char==="\\"){escaped=true;continue;}
      if(char==='"'){
        inString=false;
        let next=i+1;
        while(/\s/.test(body[next]??""))next++;
        if(depth===1&&body[next]===":"){
          const token=body.slice(start,i+1),key=JSON.parse(token);
          if(token!==JSON.stringify(key))throw coded("ISSUE_CONTRACT_INVALID");
          keys.push(key);
        }
      }
    }else if(char==='"'){inString=true;start=i;}
    else if(char==="{")depth++;
    else if(char==="}")depth--;
  }
  if(keys.length!==expected.length)throw coded("ISSUE_CONTRACT_INVALID");
  for(const key of expected){
    if(keys.filter(value=>value===key).length!==1)throw coded("ISSUE_CONTRACT_INVALID");
  }
  return parsed;
}

function writeOnce(file,contents){
  try{fs.writeFileSync(file,contents,{encoding:"utf8",flag:"wx",mode:0o600});return true;}
  catch(error){
    if(error?.code!=="EEXIST")throw coded("MAINTENANCE_STATE_WRITE_FAILED");
    if(fs.readFileSync(file,"utf8")!==contents)throw coded("MAINTENANCE_STATE_CONFLICT");
    return false;
  }
}

function atomicReplace(file,contents){
  const tmp=file+"."+process.pid+"."+crypto.randomBytes(6).toString("hex")+".tmp";
  try{
    fs.writeFileSync(tmp,contents,{encoding:"utf8",flag:"wx",mode:0o600});
    fs.renameSync(tmp,file);
  }catch{throw coded("MAINTENANCE_STATE_WRITE_FAILED");}
  finally{try{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}catch{/* only our temporary file */}}
}


// The authenticated Public Owner path stays limited to its existing exact Controller effect.
export function isPublicOwnerControllerManifest(manifest){
 const files=manifest?.allowFiles;
 const purposeScope=(manifest?.purpose==='pc-controller-maintenance'&&
  manifest.approval?.scope==='PC_CONTROL_CONTROLLER_UPDATE')||
  (manifest?.purpose==='pc-controller-heavy-readonly'&&
  manifest.approval?.scope==='PC_CONTROL_HEAVY_READONLY_UPDATE');
 return manifest?.schema==='ZGMINI_PC_UPDATE_V1'&&purposeScope&&
  manifest.controllerOnlyInstall===true&&manifest.approval?.grade==='B'&&
  parseExecutionSourceReference(manifest.approval.ref)!==null&&
  manifest.selectiveSource?.schema==='ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1'&&
  !Object.hasOwn(manifest,'infrastructureEvidence')&&Array.isArray(files)&&files.length>0&&files.length<=32&&
  files.every(file=>file&&(file.path==='config/operations.json'||/^controller\/[a-z][a-z0-9-]*\.mjs$/.test(file.path))&&/^[a-f0-9]{64}$/.test(file.sha256??''));
}

function assertTrustedRoot(root){
  if(typeof root!=="string"||!path.isAbsolute(root)||path.parse(root).root===root)
    throw coded("MAINTENANCE_ROOT_REQUIRED");
  const normalized=path.resolve(root);
  if(!fs.existsSync(normalized)||!fs.statSync(normalized).isDirectory())
    throw coded("MAINTENANCE_ROOT_NOT_FOUND");
  return normalized;
}

function issueIsTrusted(issue,{allowedActors,title,label}){
  const actor=issue?.author?.login;
  const labels=issue?.labels;
  return Number.isSafeInteger(issue?.number)&&issue.number>0
    &&issue.title===title&&issue.state==="OPEN"
    &&typeof actor==="string"&&!actor.toLowerCase().endsWith("[bot]")
    &&allowedActors.some(name=>name.toLowerCase()===actor.toLowerCase())
    &&Array.isArray(labels)&&labels.some(item=>item?.name===label);
}

// Source-only preparation for the dedicated independent refresh route.
 // The caller must still verify installed Receiver origin, source checkout and
 // the full installer contract before the existing one-shot execution.
export async function prepareWatchdogRefreshRequest(issue,{getJson}={}){
 const deny=()=>{throw coded('WATCHDOG_REFRESH_REST_BINDING_INVALID');};
 if(typeof getJson!=='function'||issue?.title!==WATCHDOG_REFRESH_ISSUE_TITLE||
    issue.state!=='OPEN'||!Number.isSafeInteger(issue.number)||issue.number<1||
    issue.author?.login!=='ansqhd5774-Choi'||typeof issue.body!=='string'||
    Buffer.byteLength(issue.body)>2048||!Array.isArray(issue.labels)||
    !['pc-maintenance','pc-independent'].every(n=>issue.labels.some(x=>x?.name===n)))deny();
 const actual=await getJson('issues/'+issue.number);
 if(actual?.number!==issue.number||actual.title!==issue.title||actual.body!==issue.body||
    actual.state!=='open'||actual.pull_request!=null||actual.user?.id!==327938088||
    actual.user.login!=='ansqhd5774-Choi'||!Array.isArray(actual.labels)||
    !['pc-maintenance','pc-independent'].every(n=>actual.labels.some(x=>x?.name===n)))deny();
 let request;try{request=JSON.parse(actual.body);}catch{deny();}
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(request?.requestId??''))deny();
 // Pin main once; never accept an Issue-supplied path or a moving ref for bytes.
 const main=await getJson('branches/main'),mainSha=main?.commit?.sha;
 if(main?.name!=='main'||!isSha(mainSha))deny();
 const manifestPath='approvals/independent-cas-activations/'+request.requestId+'.json';
 const file=await getJson('contents/'+manifestPath+'?ref='+mainSha);
 if(file?.type!=='file'||file.path!==manifestPath||file.encoding!=='base64'||
    typeof file.content!=='string'||file.content.length>262144||!isSha(file.sha))deny();
 const encoded=file.content.replace(/\s/g,'');
 if(!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))deny();
 const bytes=Buffer.from(encoded,'base64');
 if(bytes.length<1||bytes.length>131072||bytes.toString('base64')!==encoded||
    crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==file.sha)deny();
 const admitted=validateWatchdogRefreshRequest(actual,bytes);
 return Object.freeze({admitted,mainSha,manifestBytes:bytes,
  manifestBlobSha:file.sha,issueNumber:actual.number,executionAuthorized:false});
}

// Existing isolated handoff method, scoped to the fixed refresh operation.
// The exact target checkout also pins imports outside the 32-file spec.
export async function verifyWatchdogRefreshCheckout(prepared,checkout,{
 gitRun=args=>execFileSync('git',['-c','core.autocrlf=false',...args],{cwd:checkout,
  windowsHide:true,timeout:60000,maxBuffer:4*1024*1024,env:safeUpdaterEnv()}),
 loadInstaller=script=>import(pathToFileURL(script).href)
}={}){
 const deny=()=>{throw coded('WATCHDOG_REFRESH_ISOLATED_SOURCE_INVALID');};
 const a=prepared?.admitted,source=a?.sourceSha,main=prepared?.mainSha,id=a?.requestId,bytes=prepared?.manifestBytes;
 if(!isSha(source)||!isSha(main)||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id??'')||
  !Buffer.isBuffer(bytes)||sha256(bytes)!==a.manifestSha256||
  a.manifestPath!=='approvals/independent-cas-activations/'+id+'.json'||
  typeof checkout!=='string'||!path.isAbsolute(checkout))deny();
 const directory=dir=>{
  for(let p=dir;;p=path.dirname(p)){
   const st=fs.lstatSync(p);if(!st.isDirectory()||st.isSymbolicLink())deny();
   if(path.dirname(p)===p)break;
  }
 };
 const directBytes=rel=>{
  const file=path.join(checkout,rel);directory(path.dirname(file));
  const st=fs.lstatSync(file);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<1||st.size>4*1024*1024)deny();
  return fs.readFileSync(file);
 };
 directory(checkout);directory(path.join(checkout,'.git'));
 const origin=String(gitRun(['remote','get-url','origin'])).trim();
 if(!['https://github.com/'+CONTROL_REPOSITORY,'https://github.com/'+CONTROL_REPOSITORY+'.git'].includes(origin)||
  String(gitRun(['rev-parse','HEAD'])).trim()!==source)deny();
 gitRun(['merge-base','--is-ancestor',main,'refs/heads/main']);
 gitRun(['merge-base','--is-ancestor',source,main]);
 if(String(gitRun(['status','--porcelain=v1','--untracked-files=all','--ignored'])).trim()!=='')deny();
 const pinned=gitRun(['show',main+':'+a.manifestPath]);
 if(!Buffer.isBuffer(pinned)||!pinned.equals(bytes))deny();
 const approval=JSON.parse(bytes.toString('utf8')),files=approval?.files;
 // Receiver-local allowlists: authenticate the entire set before importing target code.
 const basePaths=["tools/independent-cas-bundle-verifier.mjs","tools/independent-cas-contract.mjs","tools/independent-cas-installed-bytes.mjs","tools/independent-cas-projection.mjs","tools/independent-cas-operation-router.mjs","tools/independent-cas-operation-executor.mjs","tools/independent-cas-operation-handlers.mjs","tools/independent-cas-watchdog-runtime.mjs","tools/independent-cas-intake.mjs","tools/independent-cas-watchdog-adapter.mjs","tools/independent-cas-receipt-store.mjs","tools/independent-cas-local-observation.mjs","tools/independent-cas-readonly-dispatch.mjs","tools/independent-controller-b-observation.mjs","tools/independent-cas-writer-observation.mjs","tools/independent-writer/writer-install-preimage-readonly.mjs","tools/independent-writer/pc-source-readonly.mjs","tools/independent-writer/fixed-readonly-bytes.mjs","tools/independent-writer/preimage-manifest-contract.mjs","tools/runner-watchdog.mjs","tools/independent-cas-install.mjs","tools/independent-cas-remote-refresh-contract.mjs","watchdog-b/guardian-rotate.vbs","tools/maintenance-lock.mjs","tools/install-runner-watchdog.mjs","watchdog-b/upgrade.mjs","watchdog-b/contract.mjs","watchdog-b/standby-r4-contract.mjs","watchdog-b/standby-r5-contract.mjs","watchdog-b/standby-r6-contract.mjs","tools/independent-cas-refresh-preflight-report.mjs",".github/workflows/pc-independent-cas-refresh-preflight.yml"];
 const v1Paths=["tools/shared-ops-watchdog-health.mjs","tools/shared-ops-install-approval.mjs","tools/shared-ops-approved-source.mjs","tools/shared-ops-approved-source-readers.mjs","tools/shared-ops-ledger-backed-installation-collector.mjs","tools/shared-ops-official-result-reader.mjs","tools/shared-ops-writer-a-bundle-verifier.mjs","tools/shared-ops-installation-ledger-selector.mjs","tools/shared-ops-installation-result-provider.mjs","tools/shared-ops-retained-result-reader.mjs","tools/shared-ops-independent-receipt-reader.mjs","tools/shared-ops-operation-evidence-reader.mjs","tools/shared-ops-maintenance-result-reader.mjs","tools/shared-ops-general-paged-result-reader.mjs","tools/shared-ops-maintenance-comment-reader.mjs","tools/shared-ops-installation-collector.mjs","tools/monitor-repository-reader.mjs","tools/shared-ops-maintenance-origin.mjs","tools/shared-ops-maintenance-delivery.mjs","controller/report-upload-verified.mjs"];
 const v2ExtraPaths=["tools/shared-ops-watchdog-publisher.mjs","tools/shared-ops-integrated-collector.mjs","tools/shared-ops-publisher.mjs","tools/shared-ops-official-result-locator.mjs","tools/shared-ops-official-results.mjs","tools/shared-ops-comparison-collector.mjs","tools/shared-ops-resource-collector.mjs","tools/shared-ops-controller-inventory-reader.mjs","tools/shared-ops-controller-inventory-locator.mjs","tools/shared-ops-snapshot.mjs","tools/shared-ops-comparison.mjs"];
 if(!files||typeof files!=='object'||Array.isArray(files))deny();
 const expected=v2ExtraPaths.some(p=>Object.hasOwn(files,p))?[...basePaths,...v1Paths,...v2ExtraPaths]:v1Paths.some(p=>Object.hasOwn(files,p))?[...basePaths,...v1Paths]:basePaths;
 if(Object.keys(files).length!==expected.length||!expected.every(p=>Object.hasOwn(files,p)))deny();
 for(const [rel,digest] of Object.entries(files)){
  if(!expected.includes(rel)||
    !/^[a-f0-9]{64}$/.test(digest))deny();
  if(sha256(directBytes(rel))!==digest||sha256(gitRun(['show',source+':'+rel]))!==digest)deny();
 }
 const scriptRel='tools/independent-cas-install.mjs';
 if(!Object.hasOwn(files,scriptRel))deny();
 const script=path.join(checkout,scriptRel),installer=await loadInstaller(script);
 if(!Array.isArray(installer.installSourceFiles)||installer.installSourceFiles.length!==32||
   !basePaths.every(rel=>installer.installSourceFiles.includes(rel))||
   typeof installer.validateRemoteRefreshApproval!=='function')deny();
 const binding=installer.validateRemoteRefreshApproval({request:a.installerRequest,
  approval,runnerName:a.runnerName,sourceSha:source});
 if(binding?.requestId!==id||binding.sourceSha!==source||binding.runnerName!==a.runnerName)deny();
 // Bound preflight seat is not a live Receiver origin attestation.
 return Object.freeze({checkout,script,binding,manifestPath:a.manifestPath,
  sourceSha:source,mainSha:main,executionAuthorized:false});
}

export async function createWatchdogRefreshSourceCheckout(prepared,{
 execFileImpl=defaultExecFile,ghBinary='C:/Program Files/GitHub CLI/gh.exe',
 tempRoot=path.join(os.tmpdir(),'zgmini-watchdog-refresh-checkouts')
}={}){
 const id=prepared?.admitted?.requestId,source=prepared?.admitted?.sourceSha;
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id??'')||
  !isSha(source)||!path.isAbsolute(tempRoot))throw coded('WATCHDOG_REFRESH_ISOLATED_SOURCE_INVALID');
 fs.mkdirSync(tempRoot,{recursive:true});
 for(let p=tempRoot;;p=path.dirname(p)){
  const st=fs.lstatSync(p);
  if(!st.isDirectory()||st.isSymbolicLink())throw coded('WATCHDOG_REFRESH_ISOLATED_SOURCE_INVALID');
  if(path.dirname(p)===p)break;
 }
 const checkout=path.join(tempRoot,id);
 if(fs.existsSync(checkout))throw coded('WATCHDOG_REFRESH_ISOLATED_SOURCE_REUSED');
 const env={...process.env,GIT_TERMINAL_PROMPT:'0',GIT_CONFIG_COUNT:'1',
  GIT_CONFIG_KEY_0:'core.autocrlf',GIT_CONFIG_VALUE_0:'false'};
 const options={shell:false,windowsHide:true,timeout:300000,maxBuffer:250000,env};
 await execFileImpl(ghBinary,['repo','clone',CONTROL_REPOSITORY,checkout,
  '--','--single-branch','--branch','main'],{...options,cwd:tempRoot});
 await execFileImpl('git',['checkout','--detach',source],{...options,cwd:checkout});
 return verifyWatchdogRefreshCheckout(prepared,checkout);
}

// Preserve the existing public export; handoff and execution share one fixed list.
export {independentWriterExecutionFiles} from './maintenance-contract.mjs';
const independentWriterMaintenanceFiles=Object.freeze([
 'tools/maintenance-contract.mjs','tools/maintenance-apply.mjs','tools/maintenance-agent.mjs',
 'tools/maintenance-lock.mjs','tools/update.mjs','tools/maintenance-ancestry.vbs',
 'tools/source-bundle-register.mjs',
]);
const writerUuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
function writerGitEnv(){
 return {...safeUpdaterEnv(),GIT_CONFIG_NOSYSTEM:'1',
  GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null',
  GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0',GIT_NO_REPLACE_OBJECTS:'1'};
}
function assertWriterStageDirectory(directory){
 if(!path.isAbsolute(directory))throw coded('WRITER_B_STAGE_PATH_STOP');
 for(let p=directory;;p=path.dirname(p)){
  const st=fs.lstatSync(p);
  if(!st.isDirectory()||st.isSymbolicLink()||
   path.resolve(fs.realpathSync.native(p)).toLowerCase()!==path.resolve(p).toLowerCase())
   throw coded('WRITER_B_STAGE_PATH_STOP');
  if(path.dirname(p)===p)break;
 }
}
function readWriterStageFile(checkout,relative){
 const file=path.join(checkout,...relative.split('/'));
 assertWriterStageDirectory(path.dirname(file));
 const st=fs.lstatSync(file);
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<1||st.size>4*1024*1024||
  path.resolve(fs.realpathSync.native(file)).toLowerCase()!==path.resolve(file).toLowerCase())
  throw coded('WRITER_B_STAGE_FILE_STOP');
 return fs.readFileSync(file);
}
export function verifyIndependentWriterCheckout(checkout,installed,{
 gitRun=args=>execFileSync('git',['-c','core.autocrlf=false','-c','core.fsmonitor=false',...args],{
  cwd:checkout,windowsHide:true,timeout:20000,maxBuffer:4*1024*1024,env:writerGitEnv()})
}={}){
 const source=installed?.sourceSha,files=installed?.files;
 if(installed?.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||!isSha(source)||
  !files||Object.keys(files).length!==independentWriterMaintenanceFiles.length||
  !independentWriterMaintenanceFiles.every(rel=>SHA256.test(files[rel]??'')))
  throw coded('WRITER_B_STAGE_INSTALLED_SOURCE_STOP');
 assertWriterStageDirectory(checkout);
 assertWriterStageDirectory(path.join(checkout,'.git'));
 const origin=String(gitRun(['remote','get-url','origin'])).trim();
 if(!['https://github.com/'+CONTROL_REPOSITORY,'https://github.com/'+CONTROL_REPOSITORY+'.git'].includes(origin)||
  String(gitRun(['rev-parse','HEAD'])).trim()!==source||
  String(gitRun(['status','--porcelain=v1','--untracked-files=all','--ignored'])).trim()!=='')
  throw coded('WRITER_B_STAGE_CONTROL_SOURCE_STOP');
 // Existing handoff only installs reviewed Main source. Prove the same
 // immutable commit again in the isolated checkout rather than trusting
 // the mutable main ref, a caller-specified SHA or downloaded executable.
 gitRun(['merge-base','--is-ancestor',source,'refs/remotes/origin/main']);
 for(const rel of [...independentWriterMaintenanceFiles,...independentWriterExecutionFiles]){
  const bytes=readWriterStageFile(checkout,rel);
  const pinned=gitRun(['cat-file','blob',source+':'+rel]);
  if(!Buffer.isBuffer(pinned)||!pinned.equals(bytes)||
   (Object.hasOwn(files,rel)&&sha256(bytes)!==files[rel]))
   throw coded('WRITER_B_STAGE_CONTROL_BYTES_STOP');
 }
 return Object.freeze({checkout,sourceSha:source,
  entry:path.join(checkout,'writer-b','independent-receiver-entry.mjs')});
}
async function createWriterIsolatedCheckout({kind,sourceSha,requestId},{
 execFileImpl=defaultExecFile,ghBinary='C:/Program Files/GitHub CLI/gh.exe',
 tempRoot=path.join(os.tmpdir(),'zgmini-writer-receiver')
}={}){
 if(!['control','candidate'].includes(kind)||!isSha(sourceSha)||!writerUuid.test(requestId??''))
  throw coded('WRITER_B_STAGE_REQUEST_STOP');
 fs.mkdirSync(tempRoot,{recursive:true});assertWriterStageDirectory(tempRoot);
 const root=fs.mkdtempSync(path.join(tempRoot,kind+'-'+requestId+'-'));
 assertWriterStageDirectory(root);
 const checkout=path.join(root,'checkout'),hooks=path.join(root,'hooks-empty');
 fs.mkdirSync(hooks);
 const options={shell:false,windowsHide:true,timeout:120000,maxBuffer:250000,env:writerGitEnv()};
 const gitArgs=['-c','core.autocrlf=false','-c','core.fsmonitor=false','-c','core.hooksPath='+hooks];
 const git=async(args,cwd=checkout)=>execFileImpl('git',[...gitArgs,...args],{...options,cwd});
 if(kind==='control'){
  await execFileImpl(ghBinary,['repo','clone',CONTROL_REPOSITORY,checkout,
   '--','--no-checkout','--single-branch','--branch','main','--template='],{...options,cwd:root});
 }else{
  fs.mkdirSync(checkout);
  await git(['init','--quiet','--template=']);
  await git(['remote','add','origin','https://github.com/ansqhd5774-Choi/zgmini.git']);
  await git(['fetch','--no-tags','--depth=1','origin',sourceSha]);
 }
 await git(['checkout','--detach',sourceSha]);
 if(String((await git(['rev-parse','HEAD'])).stdout).trim()!==sourceSha||
  String((await git(['status','--porcelain=v1','--untracked-files=all'])).stdout).trim()!=='')
  throw coded('WRITER_B_STAGE_CHECKOUT_STOP');
 assertWriterStageDirectory(checkout);
 return checkout;
}
export async function createIndependentWriterSourceCheckout({installed,requestId},options={}){
 const checkout=await createWriterIsolatedCheckout({kind:'control',
  sourceSha:installed?.sourceSha,requestId},options);
 return verifyIndependentWriterCheckout(checkout,installed);
}
export function decodeIndependentWriterApprovalBlob(file,relative){
 if(!/^approvals\/writer-(?:preimage|effects)\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(relative)||
  file?.path!==relative||file.type!=='file'||file.encoding!=='base64'||
  !isSha(file.sha)||typeof file.content!=='string'||file.content.length>MAX_MANIFEST_BYTES*2)
  throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 const encoded=file.content.replace(/\s/g,'');
 if(!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 const bytes=Buffer.from(encoded,'base64');
 if(!bytes.length||bytes.length>MAX_MANIFEST_BYTES||
  crypto.createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex')!==file.sha)
  throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 return bytes;
}

// Stage only the exact manifest already authenticated at immutable Main.
// The existing installer reads this fixed path. Never overwrite different
// bytes or follow aliases, and never change the operating source checkout.
export function stageWatchdogRefreshManifest(prepared,plan){
 const deny=()=>{throw coded('WATCHDOG_REFRESH_MANIFEST_STAGE_INVALID');};
 const a=prepared?.admitted,bytes=prepared?.manifestBytes,checkout=plan?.checkout,id=a?.requestId;
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id??'')||
    typeof checkout!=='string'||!path.isAbsolute(checkout)||
    a.manifestPath!=='approvals/independent-cas-activations/'+id+'.json'||
    plan.manifestPath!==a.manifestPath||plan.sourceSha!==a.sourceSha||
    plan.mainSha!==prepared.mainSha||plan.binding?.requestId!==id||
    plan.binding.sourceSha!==a.sourceSha||plan.binding.runnerName!==a.runnerName||
    plan.script!==path.join(checkout,'tools/independent-cas-install.mjs')||
    !Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>131072||
    sha256(bytes)!==a.manifestSha256)deny();
 const checkDirectory=p=>{
  const st=fs.lstatSync(p);if(!st.isDirectory()||st.isSymbolicLink())deny();
 };
 for(let p=checkout;;p=path.dirname(p)){
  checkDirectory(p);if(path.dirname(p)===p)break;
 }
 let dir=checkout;
 for(const part of ['approvals','independent-cas-activations']){
  dir=path.join(dir,part);
  try{fs.mkdirSync(dir);}catch(e){if(e.code!=='EEXIST')throw e;}
  checkDirectory(dir);
 }
 const file=path.join(dir,id+'.json');
 try{
  const fd=fs.openSync(file,'wx',0o600);
  try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 }catch(e){if(e.code!=='EEXIST')throw e;}
 const before=fs.lstatSync(file);
 if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||before.size!==bytes.length)deny();
 if(!fs.readFileSync(file).equals(bytes))deny();
 const after=fs.lstatSync(file);
 if(after.isSymbolicLink()||after.nlink!==1||before.ino!==after.ino||
    before.dev!==after.dev||before.mtimeMs!==after.mtimeMs||before.ctimeMs!==after.ctimeMs)deny();
 return Object.freeze({file,manifestSha256:a.manifestSha256,executionAuthorized:false});
}

// The installer's own durable journal is the sole execution receipt. A
// child exit code or stdout alone cannot establish success or permit replay.
export function readWatchdogRefreshInstallResult(request,{
 watchdogRoot='E:/ZGmini/automation/pc-watchdog',io=fs
}={}){
 const id=request?.requestId,source=request?.sourceSha;
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id??'')||
    !isSha(source)||!path.isAbsolute(watchdogRoot))throw coded('WATCHDOG_REFRESH_JOURNAL_INVALID');
 const file=path.join(watchdogRoot,'independent-cas-install-'+id+'.json');
 const result=(status,code,stage=null)=>Object.freeze({requestId:id,sourceSha:source,
  status,code,stage,automaticRetryAllowed:false});
 try{
  for(let p=watchdogRoot;;p=path.dirname(p)){
   const st=io.lstatSync(p);
   if(!st.isDirectory()||st.isSymbolicLink())return result('UNKNOWN','WATCHDOG_REFRESH_JOURNAL_INVALID');
   if(path.dirname(p)===p)break;
  }
 }catch{return result('UNKNOWN','WATCHDOG_REFRESH_JOURNAL_UNREADABLE');}
 let st;
 try{st=io.lstatSync(file);}catch(e){
  return e.code==='ENOENT'?result('RUNNING','WATCHDOG_REFRESH_JOURNAL_NOT_OBSERVED'):
   result('UNKNOWN','WATCHDOG_REFRESH_JOURNAL_UNREADABLE');
 }
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<1||st.size>16384)
  return result('UNKNOWN','WATCHDOG_REFRESH_JOURNAL_INVALID');
 let raw;
 try{
  const bytes=io.readFileSync(file),after=io.lstatSync(file);
  if(!after.isFile()||after.isSymbolicLink()||after.nlink!==1||
   st.ino!==after.ino||st.dev!==after.dev||st.size!==after.size||
   st.mtimeMs!==after.mtimeMs||st.ctimeMs!==after.ctimeMs||bytes.length!==st.size)
   return result('RUNNING','WATCHDOG_REFRESH_JOURNAL_READ_PENDING');
  raw=JSON.parse(bytes.toString('utf8'));
 }catch{return result('RUNNING','WATCHDOG_REFRESH_JOURNAL_READ_PENDING');}
 if(raw?.requestId!==id)return result('UNKNOWN','WATCHDOG_REFRESH_JOURNAL_IDENTITY_MISMATCH');
 if(raw.status==='RUNNING'){
  if(raw.sourceSha!==undefined&&raw.sourceSha!==source)
   return result('UNKNOWN','WATCHDOG_REFRESH_JOURNAL_IDENTITY_MISMATCH');
  return result('RUNNING','WATCHDOG_REFRESH_INSTALL_RUNNING');
 }
 if(raw.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'||raw.sourceSha!==source||
    !Number.isFinite(Date.parse(raw.at))||typeof raw.stage!=='string'||
    !/^[A-Z][A-Z0-9_]{0,79}$/.test(raw.stage)||safeCode(raw.code)!==raw.code)
  return result('UNKNOWN','WATCHDOG_REFRESH_JOURNAL_IDENTITY_MISMATCH');
 if(raw.status==='PASS'&&raw.code==='INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED'&&
    raw.stage==='HEALTHY_AFTER_RELEASE')return result('SUCCEEDED',raw.code,raw.stage);
 if(raw.status==='ROLLED_BACK')return result('FAILED',raw.code,raw.stage);
 if(raw.status==='STATE_UNKNOWN')return result('UNKNOWN',raw.code,raw.stage);
 return result('UNKNOWN','WATCHDOG_REFRESH_JOURNAL_TERMINAL_UNVERIFIED');
}

function commentMarker(id,revision=0){return `<!-- zgmini-pc-maintenance-result:${id}${revision?':continuation-1':''} -->`;}
const receiptSuffix=entry=>entry?.continuation?.revision===1?'-continuation-1':'';
// No new authority: the successor is a distinct, already authenticated Owner
// request for the identical manifest. Only an untouched validation failure
// or a cleanly resumed waitForDrain timeout with fresh clean/absent readbacks
// can qualify; unknown is never false.
export function verifiedUntouchedControllerSuccessor({previous,current,priorRequest,priorIssueNumber,priorFailureCode,manifest}={}){
 const preBackupStageKeys=['backupRoot','stageRoot','stagedHost'];
 const mutatingBackupKeys=['snapshotRoot','originalHost','protectedBefore','previousHost'];
 const cleanCore=s=>s&&s.actualControllerSha===manifest?.installedSha&&s.controlSensitiveClean===true&&
  s.installLock?.held===false&&!s.installLock.recoveryRequired&&
  !['installedReadbackCode','ledgerReadbackCode','lockReadbackCode','artifactReadbackCode'].some(k=>s[k])&&
  s.artifacts?.status==='OBSERVED'&&s.artifacts.lease?.directory==='ABSENT'&&
  mutatingBackupKeys.every(k=>s.artifacts.artifacts?.[k]==='ABSENT');
 const l=previous?.ledger;
 const common=Boolean(cleanCore(previous)&&cleanCore(current)&&
  preBackupStageKeys.every(k=>current.artifacts?.artifacts?.[k]==='ABSENT')&&
  current.artifacts?.backlog?.file==='ABSENT'&&current.ledger===null&&
  l?.schema==='ZGMINI_PC_UPDATE_RESULT_V1'&&l.requestId===priorRequest?.requestId&&
  l.issueNumber===priorIssueNumber&&l.status==='BLOCKED'&&l.phase==='BLOCKED'&&
  typeof priorFailureCode==='string'&&/^[A-Z][A-Z0-9_]{1,99}$/.test(priorFailureCode)&&l.code===priorFailureCode&&
  l.intakePaused===false&&l.workflowEnabled===true&&l.installedShaBefore===manifest?.installedSha&&
  l.actualInstalledSha===manifest?.installedSha&&l.targetSha===manifest?.targetSha&&
  l.fingerprint===sha256(JSON.stringify({issue:priorRequest,manifest,targetSha:manifest.targetSha})));
 if(!common)return false;
 const untouchedValidation=previous.artifacts.backlog?.file==='ABSENT'&&
  preBackupStageKeys.every(k=>previous.artifacts.artifacts?.[k]==='ABSENT')&&
  l.substate==='PREVALIDATION_UNTOUCHED_VERIFIED'&&l.failureOperation==='validate'&&
  l.mutationStarted===false&&l.affectedScope==='REQUEST_ONLY';
 const previousBacklogClean=previous.artifacts.backlog?.file==='ABSENT'||
  (previous.artifacts.backlog?.file==='PRESENT'&&
   (previous.artifacts.backlog.openWindows==null||previous.artifacts.backlog.openWindows===0));
 const previousStageBounded=preBackupStageKeys.every(k=>['ABSENT','PRESENT'].includes(previous.artifacts.artifacts?.[k]));
 const cleanDrainTimeout=previousBacklogClean&&previousStageBounded&&
  l.code==='DRAIN_WAIT_TIMEOUT'&&l.failureOperation==='waitForDrain'&&
  l.mutationStarted===true&&l.affectedScope==='SHARED_INTAKE';
 return untouchedValidation||cleanDrainTimeout;
}
// An exact Owner-approved continuation of a proven PRE_INSTALL rejection.
// Unknown outcomes, journals, staging and active leases never qualify.
export async function authorizePreinstallContinuation({priorBytes,installed,state,getJson}={}){
 if(!Buffer.isBuffer(priorBytes)||typeof getJson!=='function')return null;
 let prior;try{prior=JSON.parse(priorBytes);}catch{return null;}
 if(prior.status!=='BLOCKED'||prior.actor!==CI_CONTROLLER_ACTOR||prior.continuation||
  prior.result?.lastPass!=='PRE_INSTALL_REJECTED'||prior.result?.code!=='CI_ISSUE_ORIGIN_DENIED'||
  state?.ledger!==null||state.installLock?.held!==false||
  state.ledgerReadbackCode||state.lockReadbackCode||state.installedReadbackCode||state.artifactReadbackCode||
  state.artifacts?.status!=='OBSERVED'||state.artifacts.backlog?.file!=='ABSENT'||
  state.artifacts.lease?.directory!=='ABSENT'||
  !Object.values(state.artifacts.artifacts??{}).length||
  Object.values(state.artifacts.artifacts).some(x=>x!=='ABSENT')||
  state.actualControllerSha!==prior.result.actualControllerSha)return null;
 const source=installed?.sourceSha;
 if(!isSha(source))return null;
 const file=`approvals/maintenance-handoffs/${source}.json`;
 const read=async ref=>{
  const f=await getJson(`contents/${file}?ref=${ref}`);
  if(f?.type!=='file'||f.path!==file||f.encoding!=='base64'||typeof f.content!=='string'||f.content.length>180000)throw Error('UNVERIFIED');
  const b=Buffer.from(f.content,'base64');
  if(crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex')!==f.sha)throw Error('UNVERIFIED');
  return b;
 };
 try{
  const bytes=await read('main'),a=JSON.parse(bytes),c=a.preinstallContinuation;
  if(a.approved!==true||a.schema!=='ZGMINI_MAINTENANCE_HANDOFF_V2'||a.targetSha!==source||
   JSON.stringify(a.ciControllerBPolicy)!==JSON.stringify(installed.ciControllerBPolicy)||
   c?.schema!=='ZGMINI_PREINSTALL_CONTINUATION_V1'||c.revision!==1||
   c.requestId!==prior.requestId||c.issueNumber!==prior.issueNumber||c.bodyDigest!==prior.bodyDigest||
   c.priorLedgerSha256!==sha256(priorBytes)||c.baselineSha!==state.actualControllerSha)return null;
  const match=a.publisherApprovalRef?.match(/^https:\/\/github\.com\/ansqhd5774-Choi\/zgmini-pc-control\/pull\/([1-9][0-9]*)$/);
  if(!match)return null;
  const pr=await getJson('pulls/'+match[1]);
  const owner=x=>x?.id===327938088&&x.login==='ansqhd5774-Choi'&&x.type==='User';
  if(pr?.merged!==true||!owner(pr.user)||!owner(pr.merged_by)||!isSha(pr.merge_commit_sha)||
   pr.base?.ref!=='main'||pr.base.repo?.full_name!==CONTROL_REPOSITORY||
   pr.head?.repo?.full_name!==CONTROL_REPOSITORY||!(await read(pr.merge_commit_sha)).equals(bytes))return null;
  return Object.freeze({revision:1,priorLedgerSha256:c.priorLedgerSha256,
   approvalManifestSha256:sha256(bytes),approvalPrNumber:Number(match[1])});
 }catch{return null;}
}
export function claimPreinstallContinuation(requestsDir,priorBytes,grant,at){
 const prior=JSON.parse(priorBytes),key=sha256(prior.requestId),file=path.join(requestsDir,key+'.json');
 if(grant?.revision!==1||sha256(priorBytes)!==grant.priorLedgerSha256||
  !fs.readFileSync(file).equals(priorBytes))throw coded('PREINSTALL_CONTINUATION_CAS_CHANGED');
 const archive=path.join(requestsDir,key+'.before-continuation-1.json');
 fs.writeFileSync(archive,priorBytes,{flag:'wx',mode:0o600});
 if(!fs.readFileSync(archive).equals(priorBytes)||!fs.readFileSync(file).equals(priorBytes))
  throw coded('PREINSTALL_CONTINUATION_CAS_CHANGED');
 fs.writeFileSync(path.join(requestsDir,'continuation-'+key+'-1.json'),
  JSON.stringify({...grant,requestId:prior.requestId,at})+'\n',{flag:'wx',mode:0o600});
 const next={...prior,status:'RUNNING',result:null,continuation:{...grant,at},
  reportUploadStatus:'REPORT_UPLOAD_PENDING',commentPosted:false,deliveryCommentPosted:false,
  commentUploadStatus:'REPORT_UPLOAD_PENDING'};
 atomicReplace(file,JSON.stringify(next,null,2)+'\n');
 return {created:true,entry:next};
}
export function failedUpdaterResult(request,error,status){
 let output=null;try{output=parseJsonOutput(error?.stdout,'UPDATE_OUTPUT_INVALID');}catch{}
 const exact=output?.status==='AUTOMATION_BLOCKED'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(output?.code??'');
 const untouched=exact&&output.failureStage==='PRE_INSTALL'&&status?.ledger===null&&
  status?.installLock?.held===false&&!status?.ledgerReadbackCode&&!status?.lockReadbackCode&&!status?.installedReadbackCode;
 return normalizedResult(request,{status:untouched?'BLOCKED':'UNKNOWN',
  firstFail:exact?output.code:'UPDATE_OUTCOME_UNKNOWN',actualControllerSha:status?.actualControllerSha,
  lastPass:untouched?'PRE_INSTALL_REJECTED':'NONE'},exact?output.code:'UPDATE_OUTCOME_UNKNOWN');
}
const SHA256=/^[a-f0-9]{64}$/;
const R54_SOURCE_STATES=new Set(['OLD','NEXT','UNKNOWN','MISSING']);
function safeR54SourceInventory(request,from){
  if(request.operation!==R54_B_OPERATION||!Array.isArray(from.sourceInventory)
    ||from.sourceInventory.length!==R54_B_SOURCE_FILES.length)return null;
  const rows=[];
  for(let i=0;i<R54_B_SOURCE_FILES.length;i++){
    const pin=R54_B_SOURCE_FILES[i],row=from.sourceInventory[i];
    if(!row||row.path!==pin.path||row.expectedOld!==pin.old
      ||row.approvedNext!==pin.next||!R54_SOURCE_STATES.has(row.state)
      ||!(row.actual===null||typeof row.actual==='string'&&SHA256.test(row.actual))
      ||(row.state==='MISSING')!==(row.actual===null))return null;
    rows.push({path:pin.path,state:row.state,actual:row.actual,
      expectedOld:pin.old,approvedNext:pin.next});
  }
  return rows;
}
// Identity is descriptive evidence only, never an installation authorization.
function projectWriterExecutionIdentity(request,identity){
  if(request.operation!==INDEPENDENT_WRITER_OPERATION||
     identity?.schema!=='ZGMINI_WRITER_EXECUTION_IDENTITY_V1'||
     identity.requestId!==request.requestId||identity.effectSha256!==request.writerEffectSha256||
     !SHA256.test(identity.effectSha256??'')||
     identity.lane!=='WriterB'||identity.executionRepository!==CONTROL_REPOSITORY||
     identity.executionRoute!=='INDEPENDENT_MAINTENANCE_RECEIVER'||
     identity.executionVerified!==true||!isSha(identity.executionSha)||
     !SHA256.test(identity.installedManifestSha256??'')||
     typeof identity.observedAt!=='string'||!Number.isFinite(Date.parse(identity.observedAt))||
     new Date(identity.observedAt).toISOString()!==identity.observedAt)return null;
  const proof={schema:identity.schema,requestId:identity.requestId,effectSha256:identity.effectSha256,
    lane:identity.lane,executionRepository:identity.executionRepository,executionRoute:identity.executionRoute,
    executionVerified:true,executionSha:identity.executionSha,observedAt:identity.observedAt,
    installedManifestSha256:identity.installedManifestSha256};
  return sha256(JSON.stringify(proof))===identity.evidenceSha256?
    {...proof,evidenceSha256:identity.evidenceSha256}:null;
}
export function normalizedResult(request,result,code){
  const from=result&&typeof result==="object"?result:{};
  const writer=request.operation===INDEPENDENT_WRITER_OPERATION;
  const writerStatus=from.writerStatus??from.status;
  // The installed V1 file-overlay effect does not authorize release activation.
  // Never publish a reserved release success code from a legacy result, even
  // when the remaining legacy source/file-count fields appear valid.
  const releaseResult=writer&&[writerStatus,from.status,from.code,code].includes('WRITER_RELEASE_ACTIVATED_VERIFIED');
  const nativeRegistration=writer&&!releaseResult&&writerStatus==='WRITER_NATIVE_CORE_REGISTERED'&&
    ['SUCCEEDED','WRITER_NATIVE_CORE_REGISTERED'].includes(from.status)&&
    from.nativeRegistrationVerified===true&&from.runtimeVerified===false&&
    ['BOOTSTRAP','ACTIVATE','UPGRADE_ENTRY','RESTORE','RESTORE_LEGACY'].includes(from.coreReleaseMode)&&
    from.requestId===request.requestId&&
    (from.writerEffectSha256??from.effectSha256)===request.writerEffectSha256&&
    SHA256.test(from.manifestSha256??from.writerManifestSha256??'')&&
    isSha(from.sourceSha??from.writerSourceSha)&&isSha(from.candidateSourceSha??from.writerCandidateSourceSha)&&
    Number.isSafeInteger(from.fileCount??from.writerFileCount)&&
    (from.fileCount??from.writerFileCount)>=0&&(from.fileCount??from.writerFileCount)<=32&&
    (from.coreReleaseMode==='ACTIVATE'?(from.fileCount??from.writerFileCount)>0:from.coreReleaseMode==='BOOTSTRAP'||(from.fileCount??from.writerFileCount)===0);
  const writerSuccess=nativeRegistration||(writer&&!releaseResult&&writerStatus==='WRITER_B_INSTALLED_VERIFIED'&&
    ['SUCCEEDED','WRITER_B_INSTALLED_VERIFIED'].includes(from.status)&&
    from.requestId===request.requestId&&
    (from.writerEffectSha256??from.effectSha256)===request.writerEffectSha256&&
    SHA256.test(from.manifestSha256??from.writerManifestSha256??'')&&
    isSha(from.sourceSha??from.writerSourceSha)&&isSha(from.candidateSourceSha??from.writerCandidateSourceSha)&&
    Number.isSafeInteger(from.fileCount??from.writerFileCount)&&
    (from.fileCount??from.writerFileCount)>=1&&(from.fileCount??from.writerFileCount)<=32);
  const status=writer?(releaseResult?'UNKNOWN':writerSuccess?'SUCCEEDED':
    writerStatus==='WRITER_B_PREFLIGHT_STOP'||from.status==='BLOCKED'?'BLOCKED':
    writerStatus==='WRITER_B_INSTALL_STOP_RESTORED'||from.status==='FAILED'?'FAILED':'UNKNOWN')
    :from.status==="PASS"?"SUCCEEDED"
    :from.status==="ROLLED_BACK"?"FAILED"
    :from.status==="RECOVERY_REQUIRED"?"UNKNOWN"
    :["SUCCEEDED","FAILED","BLOCKED","UNKNOWN"].includes(from.status)
      ?from.status:"UNKNOWN";
  const writerIdentity=writerSuccess?projectWriterExecutionIdentity(request,from.writerExecutionIdentity):null;
  const inventory=safeR54SourceInventory(request,from);
  // Delivery reconstructs the report from the durable, already normalized
  // request ledger. Preserve only the bounded S6 state across both passes.
  const s6Stage=from.schema==='ZGMINI_S6_ONCE_RESULT_V1'?from.status:
    from.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'?from.s6ExecutionStatus:null;
  const s6State=request.operation===S6_ONCE_OPERATION&&
    from.requestId===request.requestId&&
    ['POSTCHECK_PENDING','RECOVERY_REQUIRED','STATE_UNKNOWN','BLOCKED'].includes(s6Stage)
      ?s6Stage:null;
  const s6Phase=from.s6LastPhase??from.lastPhase;
  return {
    schema:"ZGMINI_PC_MAINTENANCE_RESULT_V1",
    requestId:request.requestId,targetControllerSha:request.targetControllerSha,
    ...(request.operation==='controller-update'&&REQUEST_ID.test(from.effectSuccessorOf??'')&&
      Number.isSafeInteger(from.effectSuccessorIssueNumber)&&from.effectSuccessorIssueNumber>0&&
      SHA256.test(from.effectSuccessorEvidenceSha256??'')?{
       effectSuccessorOf:from.effectSuccessorOf,effectSuccessorIssueNumber:from.effectSuccessorIssueNumber,
       effectSuccessorEvidenceSha256:from.effectSuccessorEvidenceSha256}:{}),
    ...(request.operation==='current-bundle-refresh'?{
      targetWatchdogSourceSha:isSha(request.targetWatchdogSourceSha)?request.targetWatchdogSourceSha:null,
      watchdogManifestSha256:SHA256.test(request.watchdogManifestSha256??'')?request.watchdogManifestSha256:null,
      watchdogStage:typeof from.watchdogStage==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(from.watchdogStage)?from.watchdogStage:null,
      automaticRetryAllowed:false,
      ...(from.childProcess?.schema==='ZGMINI_WATCHDOG_CHILD_LIFECYCLE_V1'&&
        from.childProcess.requestId===request.requestId&&from.childProcess.sourceSha===request.targetWatchdogSourceSha&&
        from.childProcess.manifestSha256===request.watchdogManifestSha256?{childProcess:{
          schema:'ZGMINI_WATCHDOG_CHILD_LIFECYCLE_V1',
          requestId:request.requestId,sourceSha:request.targetWatchdogSourceSha,
          manifestSha256:request.watchdogManifestSha256,
          state:['STARTING','SPAWNED','EXITED','SPAWN_FAILED','EXITED_UNOBSERVED'].includes(from.childProcess.state)?from.childProcess.state:'STARTING',
          pid:Number.isSafeInteger(from.childProcess.pid)&&from.childProcess.pid>0?from.childProcess.pid:null,
          startedAt:typeof from.childProcess.startedAt==='string'&&Number.isFinite(Date.parse(from.childProcess.startedAt))?
            new Date(Date.parse(from.childProcess.startedAt)).toISOString():null,
          endedAt:typeof from.childProcess.endedAt==='string'&&Number.isFinite(Date.parse(from.childProcess.endedAt))?
            new Date(Date.parse(from.childProcess.endedAt)).toISOString():null,
          reconciledAt:typeof from.childProcess.reconciledAt==='string'&&Number.isFinite(Date.parse(from.childProcess.reconciledAt))?
            new Date(Date.parse(from.childProcess.reconciledAt)).toISOString():null,
          exitCode:Number.isInteger(from.childProcess.exitCode)?from.childProcess.exitCode:null,
          signal:typeof from.childProcess.signal==='string'&&/^[A-Z0-9]+$/.test(from.childProcess.signal)?from.childProcess.signal:null,
          errorCode:typeof from.childProcess.errorCode==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(from.childProcess.errorCode)?
            from.childProcess.errorCode:null
        }}:{})}:{}),
    ...(writer?{
      writerEffectSha256:SHA256.test(request.writerEffectSha256??'')?request.writerEffectSha256:null,
      ...(nativeRegistration?{coreReleaseMode:from.coreReleaseMode,nativeRegistrationVerified:true,runtimeVerified:false}:{}),
      writerStatus:['WRITER_NATIVE_CORE_REGISTERED','WRITER_B_INSTALLED_VERIFIED','WRITER_B_PREFLIGHT_STOP',
        'WRITER_B_INSTALL_STOP_RESTORED','WRITER_B_RECOVERY_REQUIRED'].includes(writerStatus)&&
        (!['WRITER_NATIVE_CORE_REGISTERED','WRITER_B_INSTALLED_VERIFIED'].includes(writerStatus)||writerSuccess)?writerStatus:null,
      writerManifestSha256:SHA256.test(from.manifestSha256??from.writerManifestSha256??'')?
        (from.manifestSha256??from.writerManifestSha256):null,
      writerSourceSha:writerSuccess?(from.sourceSha??from.writerSourceSha):null,
      writerCandidateSourceSha:writerSuccess?(from.candidateSourceSha??from.writerCandidateSourceSha):null,
      writerFileCount:writerSuccess?(from.fileCount??from.writerFileCount):null,
      ...(!writerSuccess?writerImportDiagnosticProjection(from):{}),
      ...(!writerSuccess?writerCoreResumeObservationProjection(from):{}),
      ...(!writerSuccess?writerGuardDiagnosticProjection(from,code??from.code):{}),
      ...writerTimingProjection(from),
      ...(writerIdentity?{writerExecutionIdentity:writerIdentity}:{}),
      automaticRetryAllowed:false}:{}),
    status,code:safeCode(releaseResult?'WRITER_B_RESULT_UNVERIFIED':writer&&writerStatus==='WRITER_B_INSTALLED_VERIFIED'&&!writerSuccess?
      'WRITER_B_RESULT_UNVERIFIED':code??from.code??"UNKNOWN_OUTCOME"),
    lastPass:safeCode(from.lastPass??"NONE"),
    firstFail:safeCode(from.firstFail??(writer&&status==='BLOCKED'?
      (writerGuardDiagnosticProjection(from,code??from.code).guardCheck??code??from.code??'NONE'):
      request.operation===R54_B_OPERATION&&status==='BLOCKED'?(code??from.code):'NONE')),
    actualControllerSha:isSha(from.actualControllerSha??from.actualInstalledSha)
      ?(from.actualControllerSha??from.actualInstalledSha):null,
    ...(status==='BLOCKED'&&(code??from.code)==='UPDATE_INSTALLED_SOURCE_DRIFT'?{manifestInstalledSha:isSha(from.manifestInstalledSha)?from.manifestInstalledSha:null}:{}),
    recoverySha:isSha(from.recoverySha)?from.recoverySha:null,
    // Missing postcheck evidence is UNKNOWN, not observed protection drift.
    protectedStateUnchanged:typeof from.protectedStateUnchanged==='boolean'
      ?from.protectedStateUnchanged:null,
    workflowEnabled:typeof from.workflowEnabled==='boolean'
      ?from.workflowEnabled:null,
    ...(from.originalFailureCode?{originalFailureCode:safeCode(from.originalFailureCode),
      rollbackFailureCode:from.rollbackFailureCode?safeCode(from.rollbackFailureCode):null}:{}),
    ...(from.status==='ROLLED_BACK'?{operationalRecovery:
      from.protectedStateUnchanged===true&&from.workflowEnabled===true&&
      isSha(from.recoverySha)&&from.recoverySha===from.actualInstalledSha
       ?'PREVIOUS_VERSION_VERIFIED':'UNVERIFIED'}:{}),
    ...(inventory?{sourceInventory:inventory}:{}),
    ...(s6State?{s6ExecutionStatus:s6State,
        s6LeaseReleaseAcknowledged:from.leaseReleaseAcknowledged===true||
          from.s6LeaseReleaseAcknowledged===true,
        s6LastPhase:typeof s6Phase==='string'&&
          /^[A-Z0-9_]{1,64}$/.test(s6Phase)?s6Phase:null}:{}),
    ...((status==='SUCCEEDED'||
       (from.failureOperation==='stopOwnSupervisor'&&
        (from.code==='RUNNERS_NOT_IDLE'||from.originalFailureCode==='RUNNERS_NOT_IDLE')))
      &&from.supervisorIdleWait
      &&Number.isSafeInteger(from.supervisorIdleWait.retryCount)
      &&from.supervisorIdleWait.retryCount>=0
      &&Number.isSafeInteger(from.supervisorIdleWait.elapsedMs)
      &&from.supervisorIdleWait.elapsedMs>=0
      &&typeof from.supervisorIdleWait.observedBusy==='boolean'
      ?{supervisorIdleWait:{
        retryCount:from.supervisorIdleWait.retryCount,
        elapsedMs:from.supervisorIdleWait.elapsedMs,
        observedBusy:from.supervisorIdleWait.observedBusy}}:{}),
  };
}
// Publish a CI-native installation attestation only from an explicitly
// Owner-approved B manifest AND a verified successful original updater result.
// Do not trust extra fields supplied by the child stdout, Issue or CI bot.
export function attachApprovedNativeBReceipt(result,validated,actor){
 const pin=validated?.manifest?.ciNativeApproval;
 if(!pin)return result;
 if(actor!=="ansqhd5774-Choi"||
    validated?.request?.operation!=='controller-update'||
    validated.request.requestId!==result?.requestId||
    validated.request.targetControllerSha!==result.targetControllerSha||
    validated.manifest.purpose!=='pc-controller-maintenance'||
    validated.manifest.controllerOnlyInstall!==true||
    !validated.manifest.selectiveSource||
    pin.schema!=='ZGMINI_CI_NATIVE_B_POLICY_APPROVAL_V1'||
    !['A_READONLY','B_WRITER_SOURCE'].includes(pin.effect)||
    !SHA256.test(pin.nativePolicySha256)||
    result.status!=='SUCCEEDED'||
    result.actualControllerSha!==validated.request.targetControllerSha||
    result.protectedStateUnchanged!==true)
  return result;
 return {...result,ciNativeEffect:pin.effect,
  ciNativePolicySha256:pin.nativePolicySha256};
}
function resultComment(result,uploadStatus=null,revision=0){
  const suffix=revision===1?'-continuation-1':'';
  return [commentMarker(result.requestId,revision),
    "ZGMINI PC maintenance result (out-of-band)",
    `REQUEST_ID: ${result.requestId}`,
    `STATUS: ${result.status}`,
    `CODE: ${result.code}`,
    `LAST_PASS: ${result.lastPass}`,
    `FIRST_FAIL: ${result.firstFail}`,
    ...(result.status==='BLOCKED'?[`OBSERVED_CONTROLLER_SHA: ${result.actualControllerSha??"null"}`]:[]),
    ...(result.code==='UPDATE_INSTALLED_SOURCE_DRIFT'?[`MANIFEST_INSTALLED_SHA: ${result.manifestInstalledSha??"null"}`]:[]),
    ...(result.effectSuccessorOf?[
      `CONTINUATION_OF: ${result.effectSuccessorOf}`,
      `ORIGINAL_ISSUE: ${result.effectSuccessorIssueNumber}`,
      `CONTINUATION_EVIDENCE_SHA256: ${result.effectSuccessorEvidenceSha256}`]:[]),
    ...(result.writerEffectSha256?[
      'EXECUTION_ROUTE: INDEPENDENT_MAINTENANCE_RECEIVER',
      'WRITER_EFFECT_SHA256: '+result.writerEffectSha256,
      'WRITER_STATUS: '+(result.writerStatus??'UNVERIFIED'),
      'WRITER_MANIFEST_SHA256: '+(result.writerManifestSha256??'UNVERIFIED'),
      'WRITER_SOURCE_SHA: '+(result.writerSourceSha??'UNVERIFIED'),
      'WRITER_CANDIDATE_SHA: '+(result.writerCandidateSourceSha??'UNVERIFIED'),
      'WRITER_FILE_COUNT: '+(result.writerFileCount??'UNVERIFIED'),
      ...(result.writerExecutionIdentity?['WRITER_EXECUTION_IDENTITY: '+JSON.stringify(result.writerExecutionIdentity)]:[]),
      ...(result.importDiagnostics?['WRITER_IMPORT_DIAGNOSTICS: '+JSON.stringify(writerImportDiagnosticProjection(result).importDiagnostics)]:[]),
       ...(writerCoreResumeObservationProjection(result).idleObservation?['WRITER_CORE_RESUME_OBSERVATION: '+JSON.stringify(writerCoreResumeObservationProjection(result).idleObservation)]:[]),
      ...(writerGuardDiagnosticProjection(result).guardCheck?['WRITER_GUARD_CHECK: '+writerGuardDiagnosticProjection(result).guardCheck]:[]),
      ...(writerTimingProjection(result).writerTiming?['WRITER_TIMING: '+JSON.stringify(writerTimingProjection(result).writerTiming)]:[]),
      'AUTOMATIC_RETRY_ALLOWED: false'
    ]:result.targetWatchdogSourceSha?[
      `TARGET_WATCHDOG_SOURCE_SHA: ${result.targetWatchdogSourceSha}`,
      `MANIFEST_SHA256: ${result.watchdogManifestSha256}`,
      `WATCHDOG_STAGE: ${result.watchdogStage??'UNVERIFIED'}`,
      'AUTOMATIC_RETRY_ALLOWED: false'
    ]:[`TARGET_CONTROLLER_SHA: ${result.targetControllerSha}`,
      `ACTUAL_CONTROLLER_SHA: ${result.actualControllerSha??"UNVERIFIED"}`]),
    `RECOVERY_SHA: ${result.recoverySha??"NONE"}`,
    ...(result.operationalRecovery?[`OPERATIONAL_RECOVERY: ${result.operationalRecovery}`]:[]),
    ...(result.s6ExecutionStatus?[`S6_EXECUTION_STATUS: ${result.s6ExecutionStatus}`,`S6_LEASE_RELEASE_ACKNOWLEDGED: ${result.s6LeaseReleaseAcknowledged}`,`S6_LAST_PHASE: ${result.s6LastPhase??'UNVERIFIED'}`]:[]),
    ...(result.originalFailureCode?[`ORIGINAL_FAILURE_CODE: ${result.originalFailureCode}`,
      `ROLLBACK_FAILURE_CODE: ${result.rollbackFailureCode??'NONE'}`]:[]),
    `PROTECTED_STATE_UNCHANGED: ${result.protectedStateUnchanged??'UNVERIFIED'}`,
    ...(result.ciNativeEffect?[`CI_NATIVE_EFFECT: ${result.ciNativeEffect}`,
      `CI_NATIVE_POLICY_SHA256: ${result.ciNativePolicySha256}`]:[]),
    `WORKFLOW_ENABLED: ${result.workflowEnabled??'UNVERIFIED'}`,
    ...(result.sourceInventory?.filter(row=>row.state!=='OLD').map(row=>
      `R54_SOURCE_DRIFT: ${row.path} ${row.state} ${row.actual??'MISSING'}`)??[]),
    ...(uploadStatus?[`REPORT_UPLOAD: ${uploadStatus}`,
      `RESULT_JSON: results/maintenance-${result.requestId}${suffix}.json`,
      `RESULT_TXT: results/maintenance-${result.requestId}${suffix}.txt`]:[])].join("\n");
}

/**
 * All side effects are injectable. Tests never access GitHub or a real PC.
 * The agent has no power to run user-supplied commands or arbitrary file paths.
 */
export function createMaintenanceAgent({
  stateDir,repo=CONTROL_REPOSITORY,title=ISSUE_TITLE,label=ISSUE_LABEL,
  independentExecution=false,independentReceiverDispatch=()=>false,
  watchdogRefreshOrigin=()=>false,watchdogRefreshCheckout=createWatchdogRefreshSourceCheckout,
  watchdogRefreshReadResult=readWatchdogRefreshInstallResult,
  watchdogChildProcessProbe=inspectWindowsChildProcess,
  writerSourceCheckout=createIndependentWriterSourceCheckout,
  writerCandidateCheckout=(request,options)=>createWriterIsolatedCheckout({kind:'candidate',...request},options),
  writerAdapterLoad=entry=>import(pathToFileURL(entry).href),
  allowedActors=ALLOWED_ACTORS,execFileImpl=defaultExecFile,
  ghBinary="C:/Program Files/GitHub CLI/gh.exe",nodeBinary=process.execPath,
  leaseRoot=FIXED_LEASE_ROOT,leaseAttempts=120,leaseWaitMs=500,
  updateScript=path.join(path.dirname(fileURLToPath(import.meta.url)),"update.mjs"),
  verifyInstalledSource=()=>{},verifyRecoverySource=verifyInstalledRecoveryLocalSource,
  inspectOriginalRecovery=null,
  installedShaFromStatus=result=>result?.actualControllerSha,
  ghTimeoutMs=20_000,updateTimeoutMs=0,
  now=()=>new Date().toISOString(),
}={}){
  const root=assertTrustedRoot(stateDir);
  if(typeof independentExecution!=='boolean'||typeof independentReceiverDispatch!=='function'||repo!==CONTROL_REPOSITORY||!Array.isArray(allowedActors)||!allowedActors.length
    ||typeof updateScript!=="string"||!path.isAbsolute(updateScript)
    ||typeof watchdogChildProcessProbe!=='function'
    ||typeof leaseRoot!=="string"||!path.isAbsolute(leaseRoot)
    ||!Number.isInteger(leaseAttempts)||leaseAttempts<1||leaseAttempts>120
    ||!Number.isInteger(leaseWaitMs)||leaseWaitMs<0||leaseWaitMs>500){
    throw coded("MAINTENANCE_AGENT_CONFIG_INVALID");
  }
  const requestsDir=path.join(root,"requests"),approvedDir=path.join(root,"approved");
  let watchdogRefreshWorker=null,writerWorker=null;
  // Reports are reconstructed from the durable request ledger when needed.
  // Do not create per-request TXT/JSON in E:; existing historical reports
  // remain untouched until an independently approved retention cleanup.
  for(const dir of [requestsDir,approvedDir])fs.mkdirSync(dir,{recursive:true});

  async function exec(file,args,timeout,environment=process.env){
    // Never use a shell. The entire command vector is fixed by this module.
    return execFileImpl(file,args,{shell:false,windowsHide:true,timeout,
      env:environment,maxBuffer:2_000_000});
  }
  async function github(args){return exec(ghBinary,args,ghTimeoutMs);}
  async function githubJson(args,code){
    try{return parseJsonOutput(await github(args),code);}
    catch{throw coded(code);}
  }
  async function updater(args){
    // Check the immutable installed maintainer files again at the point of use:
    // the long-lived receiver must never execute a drifted updater.
    verifyInstalledSource();
    return exec(nodeBinary,[updateScript,...args],updateTimeoutMs,safeUpdaterEnv());
  }
  async function updaterStatus(id,operation="controller-update"){
    const subcommand=operation===S6_ONCE_OPERATION?'s6-once-status'
      :operation===R54_B_OPERATION?'r54-b-status'
      :operation===SOURCE_BUNDLE_OPERATION?'source-bundle-status'
      :operation==="employment-r6-host-register"?"host-r6-status":"status";
    try{return parseJsonOutput(await updater([subcommand,"--request-id",id]),"UPDATE_STATUS_INVALID");}
    catch{throw coded("UPDATE_STATUS_UNAVAILABLE");}
  }
  async function acquireUploadLease(){
    const dir=path.join(leaseRoot,"result-upload"),ownerFile=path.join(dir,"owner.json");
    if(!fs.existsSync(leaseRoot)||!fs.statSync(leaseRoot).isDirectory())
      throw coded("REPORT_UPLOAD_LEASE_ROOT_UNAVAILABLE");
    for(let attempt=0;attempt<leaseAttempts;attempt++){
      try{
        // Same atomic directory mutex used by controller/common.mjs exclusive().
        // Never steal or garbage-collect another worker's lease.
        fs.mkdirSync(dir);
      }catch(error){
        if(error?.code!=="EEXIST")throw coded("REPORT_UPLOAD_LEASE_FAILED");
        if(attempt+1<leaseAttempts){
          await new Promise(resolve=>setTimeout(resolve,leaseWaitMs));
          continue;
        }
        throw coded("REPORT_UPLOAD_MUTEX_BUSY");
      }
      const nonce=crypto.randomUUID(),owner={pid:process.pid,nonce,at:now(),
        bootAt:Date.now()-os.uptime()*1000};
      try{
        fs.writeFileSync(ownerFile,JSON.stringify(owner)+"\n",{flag:"wx",mode:0o600});
        return {dir,ownerFile,nonce};
      }catch{
        // We created the directory but not its owner file. Remove only an
        // empty directory owned by this failed attempt; never remove peers.
        try{fs.rmdirSync(dir);}catch{/* fail closed */}
        throw coded("REPORT_UPLOAD_LEASE_FAILED");
      }
    }
    throw coded("REPORT_UPLOAD_MUTEX_BUSY");
  }
  function releaseUploadLease(lease){
    try{
      const owner=JSON.parse(fs.readFileSync(lease.ownerFile,"utf8"));
      if(owner.nonce!==lease.nonce||owner.pid!==process.pid)
        throw coded("REPORT_UPLOAD_MUTEX_OWNERSHIP_LOST");
      fs.unlinkSync(lease.ownerFile);
      fs.rmdirSync(lease.dir);
    }catch{throw coded("REPORT_UPLOAD_MUTEX_RELEASE_FAILED");}
  }
  // Only repository admission reads use the detailed, bounded classifier.
  // No extra probe, retry or cached authorization.
  async function repositoryJson(args,stage){
    let response;
    try{response=await github(args);}
    catch(error){throw coded(repositoryFailureCode(stage,error));}
    try{return parseJsonOutput(response,"GITHUB_REPOSITORY_RESPONSE_INVALID");}
    catch{throw coded(repositoryFailureCode(stage,null,{invalidResponse:true}));}
  }
  async function repositoryAllowed(){
    const info=await repositoryJson(["repo","view",repo,"--json","isPrivate,nameWithOwner"],"GRAPHQL");
    if(info?.nameWithOwner!==repo)throw coded("GITHUB_REPOSITORY_IDENTITY_UNVERIFIED");
    if(info.isPrivate===true)return 'PRIVATE';
    if(info.isPrivate!==false)throw coded("GITHUB_REPOSITORY_IDENTITY_UNVERIFIED");
    // In Public, only a source intake may run. Authenticate the numeric repo
    // and owner through the canonical GitHub REST API; this never grants B.
    const canonical=await repositoryJson(["api","repos/"+repo],"REST");
    if(canonical?.id!==1442936296||canonical.full_name!==repo||
       canonical.owner?.id!==327938088||
       canonical.owner?.login!=='ansqhd5774-Choi'||
       canonical.private!==false)
      throw coded("GITHUB_PUBLIC_REPOSITORY_IDENTITY_UNVERIFIED");
    return 'PUBLIC';
  }
  async function issueDetails(number){
    if(!Number.isSafeInteger(number)||number<=0)throw coded("INVALID_ISSUE_NUMBER");
    return githubJson(["issue","view",String(number),"--repo",repo,
      "--json","number,title,state,body,author,labels,comments"],"GITHUB_ISSUE_READ_FAILED");
  }
  async function manifestBytes(request){
    const approvedPath=request.operation===S6_ONCE_OPERATION
      ?`approvals/controller-s6/${request.approvalManifestSha256}.json`
      :request.operation===R54_B_OPERATION
      ?'approvals/theme-nine-r54/sixfile-source.json'
      :request.operation===SOURCE_BUNDLE_OPERATION
      ?`approvals/source-bundles/${request.approvalManifestSha256}.json`
      :request.operation==="employment-r6-host-register"
      ?"approvals/host-r6/afdd8fab1c03b321e4b8b0853bb236c0800a0a14.json"
      :`approvals/controller-updates/${request.targetControllerSha}.json`;
    const resource=`repos/${repo}/contents/${approvedPath}?ref=main`;
    const data=await githubJson(["api",resource],"APPROVAL_MANIFEST_READ_FAILED");
    if(data?.encoding!=="base64"||data?.type!=="file"
      ||typeof data.content!=="string"||data.content.length>MAX_MANIFEST_BYTES*2){
      throw coded("APPROVAL_MANIFEST_INVALID");
    }
    const encoded=data.content.replace(/\s/g,"");
    if(!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw coded("APPROVAL_MANIFEST_INVALID");
    const bytes=Buffer.from(encoded,"base64");
    if(bytes.length===0||bytes.length>MAX_MANIFEST_BYTES
      ||sha256(bytes)!==request.approvalManifestSha256){
      throw coded("APPROVAL_MANIFEST_HASH_MISMATCH");
    }
    return bytes;
  }
  function isMissingRemoteFile(error){
    return error?.code==="HTTP_404"||error?.status===404
      ||/\bHTTP 404\b/.test(String(error?.stderr??""));
  }
  async function uploadOneResult(requestId,extension,contents,revision=0){
    if(!REQUEST_ID.test(requestId)||!["json","txt"].includes(extension)
      ||Buffer.byteLength(contents)>MAX_RESULT_BYTES){
      throw coded("REPORT_UPLOAD_INPUT_INVALID");
    }
    if(![0,1].includes(revision))throw coded('REPORT_UPLOAD_INPUT_INVALID');
    const resource=`repos/${repo}/contents/results/maintenance-${requestId}${revision?'-continuation-1':''}.${extension}`;
    let exists=false;
    try{
      const current=parseJsonOutput(await github(["api",resource+"?ref=main"]),
        "REPORT_UPLOAD_READ_INVALID");
      if(current?.type!=="file"||current?.encoding!=="base64"
        ||typeof current.content!=="string")throw coded("REPORT_UPLOAD_REMOTE_INVALID");
      const remote=Buffer.from(current.content.replace(/\s/g,""),"base64");
      if(!remote.equals(Buffer.from(contents,"utf8")))
        throw coded("REPORT_REMOTE_CONTENT_CONFLICT");
      exists=true;
    }catch(error){
      if(error?.code==="REPORT_REMOTE_CONTENT_CONFLICT"
        ||error?.code==="REPORT_UPLOAD_REMOTE_INVALID")throw error;
      if(!isMissingRemoteFile(error))throw coded("REPORT_UPLOAD_REMOTE_READ_FAILED");
    }
    if(!exists){
      const message=`PC maintenance ${requestId} ${extension} result`;
      const encoded=Buffer.from(contents,"utf8").toString("base64");
      try{
        // Create-only PUT: deliberately omit the existing-file SHA. A race
        // cannot overwrite an already uploaded job's report.
        await github(["api",resource,"--method","PUT",
          "--raw-field",`message=${message}`,
          "--raw-field","branch=main",
          "--raw-field",`content=${encoded}`]);
      }catch{
        // An upload timeout is ambiguous. Re-read below before reporting.
      }
      let after;
      try{after=parseJsonOutput(await github(["api",resource+"?ref=main"]),
        "REPORT_UPLOAD_READBACK_INVALID");}
      catch{throw coded("REPORT_UPLOAD_READBACK_PENDING");}
      if(after?.type!=="file"||after?.encoding!=="base64"
        ||typeof after.content!=="string")throw coded("REPORT_UPLOAD_READBACK_PENDING");
      if(!Buffer.from(after.content.replace(/\s/g,""),"base64")
        .equals(Buffer.from(contents,"utf8"))){
        throw coded("REPORT_REMOTE_CONTENT_CONFLICT");
      }
    }
  }
  async function observeBlockedControllerSha(entry,operation){
    // Persist the read-only observation before constructing the report bytes.
    if(entry.result?.status==="BLOCKED"&&!isSha(entry.result.actualControllerSha)&&
       entry.result.controllerShaObservationAttempted!==true){
      let actualControllerSha=null;
      try{
        const observed=await updaterStatus(entry.requestId,operation);
        if(!observed?.installedReadbackCode){
          const sha=installedShaFromStatus(observed);
          if(isSha(sha))actualControllerSha=sha;
        }
      }catch{/* Unavailable readback is explicitly null. */}
      entry={...entry,result:{...entry.result,actualControllerSha,controllerShaObservationAttempted:true}};
    }
    return entry;
  }
  async function deliverReports(entry,operation){
    if(["VERIFIED","REPORT_UPLOAD_BLOCKED"].includes(entry.reportUploadStatus))return entry;
    const observedEntry=await observeBlockedControllerSha(entry,operation);
    if(observedEntry!==entry){entry=observedEntry;persistLedger(entry);}
    let lease=null,code="REPORT_UPLOAD_PENDING",status="REPORT_UPLOAD_PENDING";
    try{
      lease=await acquireUploadLease();
      // The ledger is already durably committed *before* delivery. Reconstruct
      // the same redacted bytes after crash/restart, without accumulating logs
      // on E:. No source/manifest/provider/DB payload enters GitHub reports.
      if(!entry.result||entry.result.requestId!==entry.requestId)
        throw coded("MAINTENANCE_RESULT_LEDGER_INVALID");
      // Operation comes from the newly authenticated Issue envelope, not an
      // unpinned ledger field. Older ledgers intentionally lack operation.
      let safeResult=normalizedResult({requestId:entry.requestId,
        targetControllerSha:entry.targetControllerSha,operation,
        targetWatchdogSourceSha:entry.targetWatchdogSourceSha,
        watchdogManifestSha256:entry.watchdogManifestSha256,
        writerEffectSha256:entry.writerEffectSha256},entry.result,entry.result.code);
      if(safeResult.status!==entry.result.status)
        throw coded("MAINTENANCE_RESULT_LEDGER_INVALID");
      // A successful Owner-B attestation has already been bound to its
      // validated manifest before ledger commit. Reconstruct the exact
      // bounded fields during crash-safe readback; normalizer drops unknown
      // child stdout fields and must never silently strip this trusted proof.
      const native=entry.result;
      if(entry.actor==="ansqhd5774-Choi"&&operation==='controller-update'&&
         entry.status==='SUCCEEDED'&&safeResult.status==='SUCCEEDED'&&
         safeResult.actualControllerSha===entry.targetControllerSha&&
         safeResult.protectedStateUnchanged===true&&
         ['A_READONLY','B_WRITER_SOURCE'].includes(native.ciNativeEffect)&&
         SHA256.test(native.ciNativePolicySha256??'')&&
         SHA256.test(entry.bodyDigest??'')&&SHA256.test(entry.fingerprint??'')){
        safeResult={...safeResult,ciNativeEffect:native.ciNativeEffect,
          ciNativePolicySha256:native.ciNativePolicySha256};
      }
      const revision=entry.continuation?.revision===1?1:0;
      await uploadOneResult(entry.requestId,"json",JSON.stringify(safeResult,null,2)+"\n",revision);
      await uploadOneResult(entry.requestId,"txt",resultComment(safeResult,null,revision)+"\r\n",revision);
      status="VERIFIED";code="REPORT_UPLOAD_VERIFIED";
    }catch(error){
      code=safeCode(error?.code??error?.message);
      if(code==="REPORT_REMOTE_CONTENT_CONFLICT")status="REPORT_UPLOAD_BLOCKED";
    }
    finally{
      if(lease){
        try{releaseUploadLease(lease);}
        catch{status="REPORT_UPLOAD_PENDING";code="REPORT_UPLOAD_MUTEX_RELEASE_FAILED";}
      }
    }
    const updated={...entry,reportUploadStatus:status,reportUploadCode:code};
    persistLedger(updated);
    return updated;
  }
  function ledgerPath(id){
    if(!REQUEST_ID.test(id))throw coded("INVALID_REQUEST_ID");
    return path.join(requestsDir,sha256(id)+".json");
  }
  function loadLedger(id){
    const file=ledgerPath(id);
    if(!fs.existsSync(file))return null;
    try{
      const ledger=JSON.parse(fs.readFileSync(file,"utf8"));
      if(ledger.requestId!==id||!Number.isSafeInteger(ledger.issueNumber)
        ||typeof ledger.bodyDigest!=="string"||typeof ledger.fingerprint!=="string"){
        throw Error("invalid ledger");
      }
      return ledger;
    }catch{throw coded("MAINTENANCE_LEDGER_INVALID");}
  }
  // Exact B effect, independent of requestId/chatId. Store the exclusive
  // claim alongside the existing durable request ledger; the receiver lease
  // serializes real admission and 'wx' closes the two-receiver race.
  // An uncertain first attempt stays owned by its original Issue until
  // its ledger is reconciled. No automatic retry or stale claim cleanup.
  async function claimControllerEffect(request,issue,approved,{continuationAuthorized=false,ownerSuccessor=false,preflight}={}){
    if(request.operation!=="controller-update")return {created:true};
    const manifest=approved?.manifest;
    if(!isSha(manifest?.installedSha)||!isSha(manifest?.targetSha)||
       manifest.targetSha!==request.targetControllerSha)
      throw coded("MAINTENANCE_EFFECT_MANIFEST_INVALID");
    const key=sha256(JSON.stringify({operation:request.operation,
      installedSha:manifest.installedSha,targetSha:manifest.targetSha,manifest}));
    const file=path.join(requestsDir,"effect-"+key+".json");
    const record={schema:"ZGMINI_PC_MAINTENANCE_EFFECT_V1",key,
      requestId:request.requestId,issueNumber:issue.number,
      actor:issue.author.login,createdAt:now()};
    try{
      const bytes=Buffer.from(JSON.stringify(record,null,2)+"\n");
      const fd=fs.openSync(file,'wx',0o600);
      try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
      const stored=fs.readFileSync(file);
      if(!stored.equals(bytes))throw coded('MAINTENANCE_EFFECT_CLAIM_READBACK_FAILED');
      return {created:true,record:JSON.parse(stored)};
    }catch(error){
      if(error?.code==='MAINTENANCE_EFFECT_CLAIM_READBACK_FAILED')throw error;
      if(error?.code!=="EEXIST")throw coded("MAINTENANCE_EFFECT_CLAIM_WRITE_FAILED");
    }
    let other;
    try{other=JSON.parse(fs.readFileSync(file,"utf8"));}
    catch{throw coded("MAINTENANCE_EFFECT_CLAIM_INVALID");}
    if(other?.schema!=="ZGMINI_PC_MAINTENANCE_EFFECT_V1"||
       other.key!==key||!REQUEST_ID.test(other.requestId??"")||
       !Number.isSafeInteger(other.issueNumber)||other.issueNumber<=0||
       !(allowedActors.includes(other.actor)||other.actor===CI_CONTROLLER_ACTOR))
      throw coded("MAINTENANCE_EFFECT_CLAIM_INVALID");
    if(continuationAuthorized&&other.requestId===request.requestId&&
       other.issueNumber===issue.number&&other.actor===issue.author.login)
      return {created:true,record:other};
    // A new authenticated Owner request may follow only a proved untouched
    // validation rejection. Preserve the root claim and every prior ledger;
    // one exclusive child per parent prevents branching and concurrent replay.
    if(ownerSuccessor&&other.actor===CONTROL_ACTOR&&other.requestId!==request.requestId){
      try{
        for(let depth=0;depth<32;depth++){
          const nextFile=path.join(requestsDir,'effect-'+key+'-successor-'+sha256(other.requestId)+'.json');
          if(fs.existsSync(nextFile)){
            const next=JSON.parse(fs.readFileSync(nextFile,'utf8'));
            if(next.schema!=='ZGMINI_PC_EFFECT_SUCCESSOR_V1'||next.key!==key||
               next.parentRequestId!==other.requestId||next.actor!==CONTROL_ACTOR||
               !REQUEST_ID.test(next.requestId??'')||next.requestId===other.requestId||
               !Number.isSafeInteger(next.issueNumber)||next.issueNumber<=0)
              throw coded('CONTROLLER_SUCCESSOR_RECORD_INVALID');
            if(next.requestId===request.requestId){
              if(next.issueNumber!==issue.number||next.bodyDigest!==sha256(issue.body))
                throw coded('CONTROLLER_SUCCESSOR_IDENTITY_MISMATCH');
              return {created:true,record:next,successor:next};
            }
            other=next;continue;
          }
          const original=loadLedger(other.requestId);
          if(!original||original.issueNumber!==other.issueNumber||original.actor!==CONTROL_ACTOR||
             original.status!=='BLOCKED'||typeof original.result?.code!=='string'||
             !/^[A-Z][A-Z0-9_]{1,99}$/.test(original.result.code))break;
          const actual=await githubJson(['api',`repos/${repo}/issues/${other.issueNumber}`],
            'CONTROLLER_SUCCESSOR_ORIGINAL_READ_FAILED');
          if(actual.number!==other.issueNumber||actual.user?.id!==327938088||actual.user.login!==CONTROL_ACTOR||
             actual.pull_request||actual.title!==ISSUE_TITLE||!actual.labels?.some(x=>x.name===label)||
             sha256(actual.body)!==original.bodyDigest)break;
          const priorRequest=validateMaintenanceRequest(JSON.parse(actual.body),{actor:CONTROL_ACTOR});
          const packageBytes=fs.readFileSync(path.join(approvedDir,other.requestId+'.json'));
          const pkg=JSON.parse(packageBytes),raw=Buffer.from(pkg.manifestRawBase64??'','base64');
          if(pkg.actor!==CONTROL_ACTOR||pkg.issueNumber!==other.issueNumber||
             JSON.stringify(pkg.issue)!==JSON.stringify(priorRequest)||
             sha256(JSON.stringify(priorRequest))!==original.fingerprint||
             priorRequest.requestId!==other.requestId||priorRequest.targetControllerSha!==request.targetControllerSha||
             priorRequest.approvalManifestSha256!==request.approvalManifestSha256||
             sha256(raw)!==request.approvalManifestSha256||JSON.stringify(JSON.parse(raw))!==JSON.stringify(pkg.manifest))break;
          const priorValidated=validateUpdateRequest(priorRequest,raw,{actor:CONTROL_ACTOR,
            installedSha:approved.manifest.installedSha,controlRepository:repo});
          const previous=await updaterStatus(other.requestId);
          const successorArgs={previous,current:preflight,priorRequest,
            priorIssueNumber:other.issueNumber,priorFailureCode:original.result.code};
          if(!verifiedUntouchedControllerSuccessor({...successorArgs,manifest:priorValidated.manifest})&&
             !verifiedUntouchedControllerSuccessor({...successorArgs,manifest:pkg.manifest}))break;
          const record={schema:'ZGMINI_PC_EFFECT_SUCCESSOR_V1',key,
            requestId:request.requestId,issueNumber:issue.number,actor:CONTROL_ACTOR,
            parentRequestId:other.requestId,parentIssueNumber:other.issueNumber,
            bodyDigest:sha256(issue.body),approvalManifestSha256:request.approvalManifestSha256,
            priorReceiverSha256:sha256(fs.readFileSync(ledgerPath(other.requestId))),
            priorUpdaterSha256:sha256(JSON.stringify(previous.ledger)),createdAt:now()};
          const bytes=Buffer.from(JSON.stringify(record,null,2)+'\n');
          const fd=fs.openSync(nextFile,'wx',0o600);
          try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
          if(!fs.readFileSync(nextFile).equals(bytes))throw coded('CONTROLLER_SUCCESSOR_READBACK_FAILED');
          return {created:true,record,successor:record};
        }
      }catch{/* Missing, changed, uncertain or competing evidence never grants a replay. */}
    }
    return {created:false,record:other};
  }

  function claim(request,issue,fingerprint,bodyDigest){
    const file=ledgerPath(request.requestId);
    const entry={schema:"ZGMINI_PC_MAINTENANCE_LEDGER_V1",requestId:request.requestId,
      issueNumber:issue.number,actor:issue.author.login,fingerprint,bodyDigest,
      targetControllerSha:request.targetControllerSha,
      ...(request.operation===INDEPENDENT_WRITER_OPERATION?{writerEffectSha256:request.writerEffectSha256}:{}),
      ...(request.operation==='current-bundle-refresh'?{
        targetWatchdogSourceSha:request.targetWatchdogSourceSha,
        watchdogManifestSha256:request.watchdogManifestSha256}:{}),
      status:"RUNNING",createdAt:now(),result:null};
    try{
      if(request.operation==='current-bundle-refresh'||request.operation===INDEPENDENT_WRITER_OPERATION){
        const fd=fs.openSync(file,'wx',0o600);
        try{fs.writeFileSync(fd,JSON.stringify(entry,null,2)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
      }else fs.writeFileSync(file,JSON.stringify(entry,null,2)+"\n",{encoding:"utf8",flag:"wx",mode:0o600});
      return {entry,created:true};
    }catch(error){
      if(error?.code!=="EEXIST")throw coded("MAINTENANCE_STATE_WRITE_FAILED");
      return {entry:loadLedger(request.requestId),created:false};
    }
  }
  function persistLedger(entry){
    atomicReplace(ledgerPath(entry.requestId),JSON.stringify(entry,null,2)+"\n");
  }

  function persistWatchdogChildLifecycle(identity,lifecycle){
    const current=loadLedger(identity.requestId);
    if(!current||current.issueNumber!==identity.issueNumber||
       current.bodyDigest!==identity.bodyDigest||current.fingerprint!==identity.fingerprint||
       current.targetWatchdogSourceSha!==identity.sourceSha||
       current.watchdogManifestSha256!==identity.manifestSha256||
       current.status!=='RUNNING'||current.result!==null)
      throw coded('WATCHDOG_REFRESH_CHILD_LEDGER_CAS_MISMATCH');
    const value={
      schema:'ZGMINI_WATCHDOG_CHILD_LIFECYCLE_V1',
      requestId:identity.requestId,issueNumber:identity.issueNumber,
      sourceSha:identity.sourceSha,manifestSha256:identity.manifestSha256,
      state:['STARTING','SPAWNED','EXITED','SPAWN_FAILED','EXITED_UNOBSERVED'].includes(lifecycle.state)?lifecycle.state:'STARTING',
      pid:Number.isSafeInteger(lifecycle.pid)&&lifecycle.pid>0&&lifecycle.pid<=2147483647?lifecycle.pid:null,
      startedAt:typeof lifecycle.startedAt==='string'&&Number.isFinite(Date.parse(lifecycle.startedAt))?
        new Date(Date.parse(lifecycle.startedAt)).toISOString():null,
      endedAt:typeof lifecycle.endedAt==='string'&&Number.isFinite(Date.parse(lifecycle.endedAt))?
        new Date(Date.parse(lifecycle.endedAt)).toISOString():null,
      reconciledAt:typeof lifecycle.reconciledAt==='string'&&Number.isFinite(Date.parse(lifecycle.reconciledAt))?
        new Date(Date.parse(lifecycle.reconciledAt)).toISOString():null,
      exitCode:Number.isInteger(lifecycle.exitCode)?lifecycle.exitCode:null,
      signal:typeof lifecycle.signal==='string'&&/^[A-Z0-9]+$/.test(lifecycle.signal)?lifecycle.signal:null,
      errorCode:typeof lifecycle.errorCode==='string'&&/^[A-Z][A-Z0-9_]{0,79}$/.test(lifecycle.errorCode)?
        lifecycle.errorCode:null
    };
    const updated={...current,childProcess:value};
    persistLedger(updated);
    return updated;
  }

  async function acknowledgeAcceptedRequest(entry){
    // One bounded, best-effort receipt on this original Issue. It is not a
    // heartbeat or a success result, and delivery failure must not block apply.
    const body=`<!-- zgmini-pc-maintenance-progress:${entry.requestId} -->\n`+
      `유지보수 요청 접수·실행 준비 확인 (설치 완료 아님)\n`+
      `REQUEST_ID: ${entry.requestId}\nOBSERVED_AT: ${now()}\n`+
      `LAST_PASS: REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED\n`+
      (entry.writerEffectSha256?`WRITER_EFFECT_SHA256: ${entry.writerEffectSha256}\n`:
      entry.targetWatchdogSourceSha?`TARGET_WATCHDOG_SOURCE_SHA: ${entry.targetWatchdogSourceSha}\n`:
      `TARGET_CONTROLLER_SHA: ${entry.targetControllerSha}\n`)+
      `NEXT: 기존 요청의 실행·사후검사·결과 JSON/TXT를 확인합니다. 새 요청을 중복 제출하지 마세요.`;
    let progressReceiptStatus='UNCONFIRMED';
    try{
      await exec(ghBinary,['issue','comment',String(entry.issueNumber),'--repo',repo,'--body',body],Math.min(ghTimeoutMs,3000));
      progressReceiptStatus='POSTED';
    }catch{/* Reporting is observational, never a new admission requirement. */}
    const next={...entry,progressReceiptAttempted:true,progressReceiptStatus};
    try{persistLedger(next);return next;}catch{return entry;}
  }
  function persistResult(entry,result){
    if(entry.effectSuccessor)result={...result,
      effectSuccessorOf:entry.effectSuccessor.parentRequestId,
      effectSuccessorIssueNumber:entry.effectSuccessor.parentIssueNumber,
      effectSuccessorEvidenceSha256:sha256(JSON.stringify(entry.effectSuccessor))};
    const updated={...entry,status:result.status,result,completedAt:now(),
      reportUploadStatus:"REPORT_UPLOAD_PENDING",reportUploadCode:"REPORT_UPLOAD_PENDING"};
    persistLedger(updated);
    return updated;
  }
  async function ensureComment(issueNumber,result,uploadStatus,revision=0){
    // A timed-out gh comment may already be present. Always re-read first.
    const fresh=await issueDetails(issueNumber);
    const marker=commentMarker(result.requestId,revision);
    if((fresh.comments??[]).some(c=>typeof c?.body==="string"&&c.body.includes(marker)
      &&allowedActors.some(actor=>actor.toLowerCase()===String(c?.author?.login??"").toLowerCase())))
      return "ALREADY_POSTED";
    try{
      await github(["issue","comment",String(issueNumber),"--repo",repo,
        "--body",resultComment(result,uploadStatus,revision)]);
      return "POSTED";
    }catch{
      // The next poll will re-check the marker, never immediately retry.
      return "COMMENT_OUTCOME_UNKNOWN";
    }
  }
  async function commentOnceAndRecord(entry){
    if(entry.commentPosted===true||!entry.result)return;
    const posted=await ensureComment(entry.issueNumber,entry.result,
      entry.reportUploadStatus??"REPORT_UPLOAD_PENDING",entry.continuation?.revision===1?1:0);
    if(posted==="POSTED"||posted==="ALREADY_POSTED"){
      persistLedger({...entry,commentPosted:true,
        commentUploadStatus:entry.reportUploadStatus??"REPORT_UPLOAD_PENDING"});
    }
  }
  async function uploadCompletionCommentOnce(entry){
    if(entry.reportUploadStatus!=="VERIFIED"||entry.commentUploadStatus!=="REPORT_UPLOAD_PENDING"
      ||entry.deliveryCommentPosted===true||entry.commentPosted!==true)return;
    const suffix=receiptSuffix(entry);
    const marker=`<!-- zgmini-pc-maintenance-upload:${entry.requestId}${suffix} -->`;
    const fresh=await issueDetails(entry.issueNumber);
    const present=(fresh.comments??[]).some(c=>typeof c?.body==="string"
      &&c.body.includes(marker)
      &&allowedActors.some(actor=>actor.toLowerCase()===String(c?.author?.login??"").toLowerCase()));
    if(!present){
      const body=[marker,"REPORT_UPLOAD_VERIFIED",
        `RESULT_JSON: results/maintenance-${entry.requestId}${suffix}.json`,
        `RESULT_TXT: results/maintenance-${entry.requestId}${suffix}.txt`].join("\n");
      try{await github(["issue","comment",String(entry.issueNumber),"--repo",repo,
        "--body",body]);}
      catch{return;}
    }
    persistLedger({...entry,deliveryCommentPosted:true});
  }
  async function reconcileRunning(entry,request){
    let status;
    try{status=await updaterStatus(entry.requestId,request.operation);}
    catch{return entry;}
    const current=status?.ledger?.result??status?.result??status?.ledger;
    if(!current||!TERMINAL.has(current.status)){
      const elapsed=Date.now()-Date.parse(entry.createdAt);
      const noInstallEvidence=!current&&!status?.installLock?.held;
      // Crash between Issue claim and updater invocation leaves no updater
      // ledger. Surface UNKNOWN after a grace period; NEVER install again.
      if((noInstallEvidence&&elapsed>120000)||(current&&elapsed>3600000)){
        const result=normalizedResult(request,{status:'UNKNOWN',firstFail:'UPDATE_OUTCOME_UNKNOWN',
          actualControllerSha:status?.actualControllerSha},'UPDATE_OUTCOME_UNKNOWN');
        return persistResult(entry,result);
      }
      return entry;
    }
    const result=normalizedResult(request,{...current,
      actualControllerSha:current.actualControllerSha??status.actualControllerSha},current.code);
    return persistResult(entry,result);
  }
  async function rejectAdmission(issue,reason){
    const code=/^(?:UPDATE|R6_HOST|R54_B|SOURCE_BUNDLE|S6_ONCE|ISSUE)_[A-Z0-9_]{1,70}$/.test(reason??'')
      ?reason:'ISSUE_CONTRACT_INVALID';
    const digest=sha256(typeof issue.body==='string'?issue.body:'');
    const marker=`<!-- zgmini-pc-maintenance-rejected:${issue.number}:${digest} -->`;
    const body=[marker,'REQUEST_REJECTED_BEFORE_EXECUTION',`CODE: ${code}`,
      'PHASE: REQUEST_ADMISSION','EXECUTION_STARTED: false','PC_OPERATIONAL_EFFECTS: 0',
      'NEXT: CORRECT_REQUEST_ENVELOPE_WITH_EXISTING_APPROVAL_NO_INSTALL_REPLAY'].join('\n');
    const outcome={status:'BLOCKED',code,issueNumber:issue.number,
      phase:'REQUEST_ADMISSION',executionStarted:false,operationalWrites:0};
    const fresh=await issueDetails(issue.number);
    if(!issueIsTrusted(fresh,{allowedActors,title:issue.title,label})||fresh.body!==issue.body)
      return {...outcome,feedback:'ISSUE_CHANGED_BEFORE_REJECTION'};
    const present=x=>(x.comments??[]).some(c=>c?.body===body&&
      allowedActors.some(a=>a.toLowerCase()===String(c.author?.login??'').toLowerCase()));
    if(present(fresh))return {...outcome,feedback:'VERIFIED'};
    try{await github(['issue','comment',String(issue.number),'--repo',repo,'--body',body]);}
    catch{/* Reconcile a lost response; never retry the PC or blindly post. */}
    return {...outcome,feedback:present(await issueDetails(issue.number))?'VERIFIED':'COMMENT_OUTCOME_UNKNOWN'};
  }
  const notifiedDuplicateIssues=new Set();
  async function commentDuplicateSuppressedOnce(issue,request,original){
    if(!Number.isSafeInteger(issue?.number)||issue.number<=0||!REQUEST_ID.test(request?.requestId??''))return;
    const marker=`<!-- zgmini-pc-duplicate-suppressed:${issue.number}:${request.requestId} -->`;
    if(notifiedDuplicateIssues.has(marker))return;
    const originalIssue=Number.isSafeInteger(original?.issueNumber)&&original.issueNumber>0
      ?String(original.issueNumber):'UNKNOWN';
    const originalRequest=REQUEST_ID.test(original?.requestId??'')?original.requestId:'UNKNOWN';
    const body=[marker,'STATUS: BLOCKED','CODE: DUPLICATE_EFFECT_SUPPRESSED',
      `ORIGINAL_ISSUE: ${originalIssue}`,`ORIGINAL_REQUEST_ID: ${originalRequest}`,
      'EXECUTION_STARTED: false','PC_OPERATIONAL_EFFECTS: 0'].join('\n');
    const fresh=await issueDetails(issue.number);
    if(!issueIsTrusted(fresh,{allowedActors,title:issue.title,label}))return;
    const present=(fresh.comments??[]).some(c=>typeof c?.body==='string'&&c.body.includes(marker)&&
      allowedActors.some(a=>a.toLowerCase()===String(c.author?.login??'').toLowerCase()));
    if(present){notifiedDuplicateIssues.add(marker);return;}
    await github(['issue','comment',String(issue.number),'--repo',repo,'--body',body]);
    notifiedDuplicateIssues.add(marker);
  }
  // Separate fixed recovery lane. This deliberately does not reuse the
  // original #2960 controller-update request or its durable request ledger.
  // Check the *structure* of the exact already approved installed recovery
  // before an immutable one-shot claim is created. The pinned independent
  // operator still rechecks the live bytes, provenance and source digests.
  function completeInstalledRecoveryApproval(approval){
    const fixed=recoveryCaseForApproval(approval);
    const digestPattern=/^[a-f0-9]{64}$/;
    const filePaths=['tools/maintenance-recovery.mjs','tools/update.mjs',
      'tools/maintenance-contract.mjs','controller/fixed-readonly-bytes.mjs'];
    const casKeys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
      'snapshotSha256','protectionSha256','writerSha256'];
    const files=approval?.files,cas=approval?.casDigests;
    const proof=approval?.proof;
    return ['ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V1',
      'ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2'].includes(approval?.schema)&&
      approval.approved===true&&approval.operation==='RECONCILE_INSTALLED'&&
      fixed!==null&&approval.requestId===fixed.originalId&&
      approval.issueNumber===fixed.issueNumber&&
      approval.sourceSha===fixed.sourceSha&&
      approval.targetControllerSha===fixed.controllerSha&&
      digestPattern.test(approval.approvedCurrentWriterConfigSha256??'')&&
      Array.isArray(files)&&files.length===filePaths.length&&
      filePaths.every(name=>files.filter(x=>x?.path===name&&
        digestPattern.test(x?.sha256??'')).length===1)&&
      cas!==null&&typeof cas==='object'&&!Array.isArray(cas)&&
      Object.keys(cas).length===casKeys.length&&
      casKeys.every(key=>digestPattern.test(cas[key]??''))&&
      cas.writerSha256===approval.approvedCurrentWriterConfigSha256&&
      proof?.issueNumber===fixed.proof.issueNumber&&
      proof?.runId===fixed.proof.runId&&proof?.jobId===fixed.proof.jobId&&
      proof?.runnerName===fixed.proof.runnerName&&
      proof?.resultPath===fixed.proof.resultPath&&
      digestPattern.test(proof?.resultSha256??'')&&
      (fixed.proof.resultSha256===undefined||
       proof.resultSha256===fixed.proof.resultSha256)&&
      (!fixed.generic||(['CORE_STATUS_READONLY','PUBLIC_CORE_STATUS'].includes(proof.kind)&&
       proof.sourceSha===fixed.proofSourceSha&&
       approval.postcheck?.issueNumber===fixed.postIssueNumber&&
       approval.postcheck?.sourceBranch===fixed.postSourceBranch&&
       approval.postcheck?.sourceSha===fixed.postSourceSha));
  }
  async function processInstalledRecoveryIssue(issue){
    if(!issueIsTrusted(issue,{allowedActors,title:INSTALLED_RECOVERY_ISSUE_TITLE,label}))
      return {status:'IGNORED',issueNumber:issue?.number};
    if(typeof issue.body!=='string'||Buffer.byteLength(issue.body)>MAX_BODY_BYTES)
      return rejectAdmission(issue,'ISSUE_BODY_INVALID');
    let request;
    try{
      request=validateInstalledRecoveryIssueEnvelope(parseIssueBody(issue.body),
        {actor:issue.author.login,allowedActors,controlRepository:repo});
    }catch(error){return rejectAdmission(issue,error?.message);}
    let fixed=request.originalRequestId?null:recoveryCaseForTarget(request.targetControllerSha);
    if(!fixed&&!request.originalRequestId)return {status:'BLOCKED',
      code:'INSTALLED_RECOVERY_TARGET_DENIED',requestId:request.requestId,
      executionStarted:false};
    const bodyDigest=sha256(issue.body),fingerprint=sha256(JSON.stringify(request));
    const prior=loadLedger(request.requestId);
    if(prior){
      if(prior.issueNumber!==issue.number||prior.bodyDigest!==bodyDigest||
         prior.fingerprint!==fingerprint||prior.actor!==issue.author.login)
        return {status:'BLOCKED',code:'REQUEST_ID_REUSE_CONFLICT',issueNumber:issue.number};
      // A receiver crash or timeout can occur *after* lease archive. Never
      // auto-execute a RUNNING or UNKNOWN recovery a second time.
      if(prior.result){
        const stored=await deliverReports(prior,request.operation);
        await commentOnceAndRecord(stored);
        await uploadCompletionCommentOnce(loadLedger(request.requestId));
      }
      return {status:prior.status,code:'DUPLICATE_REQUEST_SUPPRESSED',
        requestId:request.requestId,executionStarted:false};
    }
    // Approval comes from the same authenticated private GitHub repository;
    // the real operator repeats exact local/source/CAS/owner validation.
    let approval;
    try{
      const response=await githubJson(['api',
        `repos/${repo}/contents/approvals/maintenance-recoveries/${request.originalRequestId??fixed.originalId}.installed.json?ref=main`],
        'INSTALLED_RECOVERY_APPROVAL_READ_FAILED');
      if(response?.type!=='file'||response.encoding!=='base64'||
        typeof response.content!=='string')throw coded('INSTALLED_RECOVERY_APPROVAL_INVALID');
      if(response.content.length>MAX_MANIFEST_BYTES*2)
        throw coded('INSTALLED_RECOVERY_APPROVAL_INVALID');
      const encoded=response.content.replace(/\s/g,'');
      if(!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))
        throw coded('INSTALLED_RECOVERY_APPROVAL_INVALID');
      const raw=Buffer.from(encoded,'base64');
      if(!raw.length||raw.length>MAX_MANIFEST_BYTES||
         sha256(raw)!==request.approvalManifestSha256)
        throw coded('INSTALLED_RECOVERY_APPROVAL_HASH_MISMATCH');
      approval=JSON.parse(raw.toString('utf8'));
      const verified=recoveryCaseForApproval(approval);
      if(!completeInstalledRecoveryApproval(approval)||
         approval.targetControllerSha!==request.targetControllerSha||
         (request.originalRequestId&&verified?.originalId!==request.originalRequestId)||
         (request.originalRequestId&&verified?.generic!==true)||
         (!request.originalRequestId&&verified?.generic===true))
        throw coded('INSTALLED_RECOVERY_APPROVAL_SCOPE_INVALID');
      fixed=verified;
    }catch(error){
      return {status:'BLOCKED',code:safeCode(error?.code??error?.message),
        requestId:request.requestId,executionStarted:false};
    }
    // A missing commit/tool is a local precondition failure, not an UNKNOWN
    // recovery outcome. No irreversible one-shot claim before source proof.
    try{
      verifyInstalledSource();
      if(verifyRecoverySource(fixed,approval)!==true)
        throw coded('INSTALLED_RECOVERY_LOCAL_SOURCE_UNAVAILABLE');
      if(fixed.generic){
        // The installed Receiver contains seven files, not maintenance-recovery
        // or its controller dependencies. Use the SAME source-verified fixed
        // checkout and out-of-band child route as the existing archive effect.
        const checked=inspectOriginalRecovery?
          await inspectOriginalRecovery(fixed):
          parseJsonOutput(await exec(nodeBinary,[
            'E:/ZGmini/projects/zgmini-pc-control/tools/maintenance-recovery.mjs',
            'inspect-installed','--request-id',fixed.originalId,'--source-sha',fixed.sourceSha
          ],updateTimeoutMs,safeUpdaterEnv()),'INSTALLED_RECOVERY_INSPECTION_INVALID');
        if(checked?.status!=='ORIGINAL_LINEAGE_VERIFIED_READONLY'||
           checked?.requestId!==fixed.originalId||
           checked?.targetControllerSha!==fixed.controllerSha||
           checked?.recoveryAuthorized!==false||checked?.changed!==false)
          throw coded('INSTALLED_RECOVERY_ORIGINAL_PREFLIGHT_NOT_ELIGIBLE');
      }
    }catch(error){
      const code=fixed?.generic&&
       error?.code==='INSTALLED_RECOVERY_ORIGINAL_PREFLIGHT_NOT_ELIGIBLE'
        ?'INSTALLED_RECOVERY_ORIGINAL_PREFLIGHT_NOT_ELIGIBLE':
         'INSTALLED_RECOVERY_LOCAL_SOURCE_UNAVAILABLE';
      return {status:'BLOCKED',code,failedChecks:[code],
       requestId:request.requestId,executionStarted:false,operationalWrites:0,
       leaseArchived:false,intakeResumed:null};
    }
    const held=claim(request,issue,fingerprint,bodyDigest);
    if(!held.created)return {status:'UNKNOWN',code:'INSTALLED_RECOVERY_CLAIM_UNCERTAIN',
      requestId:request.requestId,executionStarted:false};
    // A second request ID must not replay the same approved lease archival.
    const effectFile=path.join(requestsDir,'effect-'+sha256(
      'INSTALLED_RECOVERY:'+fixed.originalId)+'.json');
    try{
      fs.writeFileSync(effectFile,JSON.stringify({requestId:request.requestId,
        issueNumber:issue.number,originalRequestId:fixed.originalId})+'\n',
        {encoding:'utf8',flag:'wx',mode:0o600});
    }catch(error){
      const result=normalizedResult(request,{status:error?.code==='EEXIST'?'BLOCKED':'UNKNOWN',
        firstFail:'INSTALLED_RECOVERY_EFFECT_CLAIM_UNAVAILABLE'},
        'INSTALLED_RECOVERY_EFFECT_CLAIM_UNAVAILABLE');
      const stored=await deliverReports(persistResult(held.entry,result),request.operation);
      await commentOnceAndRecord(stored);
      return {status:result.status,code:result.code,requestId:request.requestId};
    }
    let result;
    try{
      verifyInstalledSource();
      // Fixed source/script/arguments; no Issue-supplied shell, path, SHA or
      // original ID. Child must independently attest Windows operator lineage.
      const script='E:/ZGmini/projects/zgmini-pc-control/tools/maintenance-recovery.mjs';
      const output=parseJsonOutput(await exec(nodeBinary,[script,'reconcile-installed',
        '--request-id',fixed.originalId,
        '--source-sha',fixed.sourceSha],updateTimeoutMs,safeUpdaterEnv()),
        'INSTALLED_RECOVERY_RESULT_INVALID');
      if(output?.status==='RECOVERED_INSTALLED_STATE'&&
         output.code==='INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN'&&
         output.leaseArchived===true&&output.requestId===fixed.originalId&&
         output.installedSha===fixed.controllerSha)
        result=normalizedResult(request,{status:'SUCCEEDED',
          actualControllerSha:output.installedSha},output.code);
      else result=normalizedResult(request,{status:'UNKNOWN',
        firstFail:'INSTALLED_RECOVERY_OUTCOME_UNVERIFIED'},
        'INSTALLED_RECOVERY_OUTCOME_UNVERIFIED');
    }catch(error){
      // Preserve claim on any unknown outcome. Inspect the original lease and
      // completion record; never repeat this recovery on the next poll.
      result=normalizedResult(request,{status:'UNKNOWN',
        firstFail:'INSTALLED_RECOVERY_OUTCOME_UNKNOWN'},
        'INSTALLED_RECOVERY_OUTCOME_UNKNOWN');
    }
    const stored=await deliverReports(persistResult(held.entry,result),request.operation);
    await commentOnceAndRecord(stored);
    return {status:result.status,code:result.code,requestId:request.requestId,
      originalRequestId:fixed.originalId};
  }
  async function processS6OnceIssue(issue){
    // S6 is a new B operational effect. A valid source/manifest/read-only
    // preflight is never sufficient authority to stop live processes.
    if(!issueIsTrusted(issue,{allowedActors,title:S6_ONCE_ISSUE_TITLE,label}))
      return {status:'IGNORED',issueNumber:issue?.number};
    if(typeof issue.body!=='string'||Buffer.byteLength(issue.body)>MAX_BODY_BYTES)
      return rejectAdmission(issue,'S6_ONCE_ISSUE_BODY_INVALID');
    let request;
    try{
      request=validateS6OnceIssueEnvelope(parseIssueBody(issue.body),{
        actor:issue.author.login,allowedActors,controlRepository:repo});
    }catch(error){return rejectAdmission(issue,error?.code??error?.message);}
    const bodyDigest=sha256(issue.body),fingerprint=sha256(JSON.stringify(request));
    const prior=loadLedger(request.requestId);
    if(prior){
      if(prior.issueNumber!==issue.number||prior.bodyDigest!==bodyDigest||
         prior.fingerprint!==fingerprint||prior.actor!==issue.author.login)
        return {status:'BLOCKED',code:'REQUEST_ID_REUSE_CONFLICT',
          requestId:request.requestId,executionStarted:false};
      // Never replay a possibly executed S6 stop, even if only its receiver
      // progress record remains after a crash. Delivery alone may resume.
      if(TERMINAL.has(prior.status)&&prior.result){
        const delivered=await deliverReports(prior,request.operation);
        await commentOnceAndRecord(delivered);
        await uploadCompletionCommentOnce(loadLedger(request.requestId));
      }
      return {status:prior.status,code:'DUPLICATE_REQUEST_SUPPRESSED',
        requestId:request.requestId,executionStarted:false};
    }
    let readonly,bytes;
    try{
      readonly=parseJsonOutput(await updater(['s6-once-status','--request-id',
        request.requestId]),'S6_ONCE_STATUS_UNVERIFIED');
      if(readonly?.status!=='READONLY'||
         readonly.code!=='S6_ONCE_LIVE_PREIMAGE_OBSERVED'||
         readonly.installAttempted!==false||
         readonly.operationalWrites!==0||
         readonly.actualControllerSha!==request.targetControllerSha||
         readonly.installLock?.held!==false||!readonly.s6Live)
        throw coded('S6_ONCE_LIVE_PREIMAGE_UNVERIFIED');
      bytes=await manifestBytes(request);
      validateS6OnceBManifest(request,bytes,{actor:issue.author.login,
        allowedActors,controlRepository:repo,live:readonly.s6Live});
    }catch(error){
      return {status:'BLOCKED',code:safeCode(error?.code??error?.message),
        requestId:request.requestId,executionStarted:false,operationalWrites:0};
    }
    // Only an exact B Issue and pinned raw manifest may reach the independent
    // Windows maintainer. Its own command rechecks all pins and active CAS.
    const packageFile=path.join(approvedDir,request.requestId+'.json');
    try{
      writeOnce(packageFile,JSON.stringify({issue:request,
        manifest:JSON.parse(bytes.toString('utf8')),
        manifestRawBase64:bytes.toString('base64'),
        issueNumber:issue.number,actor:issue.author.login},null,2)+'\n');
    }catch{
      return {status:'STATE_UNKNOWN',code:'S6_ONCE_PACKAGE_WRITE_UNVERIFIED',
        requestId:request.requestId,executionStarted:false};
    }
    const held=claim(request,issue,fingerprint,bodyDigest);
    if(!held.created)return {status:'STATE_UNKNOWN',
      code:'S6_ONCE_CLAIM_OUTCOME_UNVERIFIED',requestId:request.requestId,
      executionStarted:false};
    held.entry=await acknowledgeAcceptedRequest(held.entry);
    let result;
    try{
      // Exit 2 with a pinned RECOVERY_REQUIRED JSON is an observed failure
      // phase, not a missing child response. Do not retry this one-shot B.
      let executed;
      try{
        executed=parseJsonOutput(await updater(['s6-once-apply','--request-id',
          request.requestId,'--manifest-file',packageFile]),'S6_ONCE_OUTPUT_INVALID');
      }catch(error){
        executed=parseS6NonzeroRecoveryReport(error,request.requestId);
        if(executed===null)throw error;
      }
      if(executed?.schema!=='ZGMINI_S6_ONCE_RESULT_V1'||
         executed.requestId!==request.requestId||
         !['POSTCHECK_PENDING','RECOVERY_REQUIRED','STATE_UNKNOWN','BLOCKED'].includes(executed.status)||
         executed.failoverTested!==false||executed.promotionApproved!==false||
         (executed.status==='POSTCHECK_PENDING'&&
          (executed.code!=='S6_ONCE_PROMOTION_OBSERVED_A_JOB_PENDING'||
           executed.leaseReleaseAcknowledged!==true||
           executed.lastPhase!=='PROMOTED_READBACK_VERIFIED')))
        throw coded('S6_ONCE_RESULT_UNVERIFIED');
      // Promotion observation without an independent A job is never SUCCESS.
      // The once-only claim survives an uncertain upload or execution response.
      result=normalizedResult(request,{...executed,
        // A failed S6 effect has no authenticated post-effect installed SHA.
        // Only the independently observed promoted state can carry target.
        actualControllerSha:executed.status==='POSTCHECK_PENDING'?
          request.targetControllerSha:null,
        // This is the failure boundary (not a verified completed phase).
        lastPhase:executed.status==='RECOVERY_REQUIRED'?
          (executed.failedAt??null):executed.lastPhase,
        lastPass:executed.status==='POSTCHECK_PENDING'?
          'PROMOTED_READBACK_VERIFIED':'NONE',
        firstFail:executed.status==='RECOVERY_REQUIRED'?
          (executed.failedCode??executed.code):'NONE'},executed.code);
    }catch(error){
      // The one-shot operation may have started. Never retry or downgrade
      // UNKNOWN based on a missing/malformed response. Preserve only a fixed
      // failure category, not the child error, stdout, or host details.
      const firstFail=error?.code==='S6_ONCE_OUTPUT_INVALID'
        ?'S6_ONCE_OUTPUT_INVALID'
        :error?.code==='S6_ONCE_RESULT_UNVERIFIED'
        ?'S6_ONCE_RESULT_UNVERIFIED':'S6_ONCE_UPDATER_RESPONSE_UNKNOWN';
      result=normalizedResult(request,{status:'UNKNOWN',
        firstFail},'S6_ONCE_OUTCOME_UNKNOWN');
    }
    const stored=await deliverReports(persistResult(held.entry,result),request.operation);
    await commentOnceAndRecord(stored);
    return {status:result.status,code:result.code,requestId:request.requestId,
      s6ExecutionStatus:result.s6ExecutionStatus??null,
      reportUploadStatus:stored.reportUploadStatus};
  }
  // Dedicated independent B operation. Reuse the existing durable request
  // claim, result ledger, upload mutex and original Issue delivery.
  async function processWatchdogRefreshIssue(issue,repositoryVisibility){
    const blocked=code=>({status:'BLOCKED',code,issueNumber:issue?.number,executionStarted:false});
    if(watchdogRefreshOrigin()!==true||independentReceiverDispatch()!==true)
      return blocked('WATCHDOG_REFRESH_RECEIVER_ORIGIN_UNVERIFIED');
    if(!issueIsTrusted(issue,{allowedActors,title:WATCHDOG_REFRESH_ISSUE_TITLE,label})||
       !issue.labels?.some(x=>x.name==='pc-independent'))return blocked('WATCHDOG_REFRESH_REST_BINDING_INVALID');
    verifyInstalledSource();
    const getJson=route=>githubJson(['api','repos/'+repo+'/'+route],'WATCHDOG_REFRESH_REST_READ_FAILED');
    const viewer=await githubJson(['api','user'],'WATCHDOG_REFRESH_REST_READ_FAILED');
    if(viewer?.id!==327938088||viewer.login!=='ansqhd5774-Choi')
      return blocked('WATCHDOG_REFRESH_REST_BINDING_INVALID');
    if(repositoryVisibility!=='PUBLIC'){
      const canonical=await githubJson(['api','repos/'+repo],'WATCHDOG_REFRESH_REST_READ_FAILED');
      if(canonical?.id!==1442936296||canonical.full_name!==repo||canonical.owner?.id!==327938088)
        return blocked('WATCHDOG_REFRESH_REST_BINDING_INVALID');
    }
    const actual=await getJson('issues/'+issue.number);
    if(actual?.number!==issue.number||actual.title!==issue.title||actual.body!==issue.body||
       actual.state!=='open'||actual.pull_request!=null||actual.user?.id!==327938088||
       actual.user.login!=='ansqhd5774-Choi'||!Array.isArray(actual.labels)||
       !['pc-maintenance','pc-independent'].every(n=>actual.labels.some(x=>x?.name===n))||
       typeof actual.body!=='string'||Buffer.byteLength(actual.body)>2048)
      return blocked('WATCHDOG_REFRESH_REST_BINDING_INVALID');
    let raw;try{raw=JSON.parse(actual.body);}catch{return blocked('WATCHDOG_REFRESH_REST_BINDING_INVALID');}
    if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(raw?.requestId??'')||
       !isSha(raw.sourceSha)||!SHA256.test(raw.manifestSha256??''))
      return blocked('WATCHDOG_REFRESH_REST_BINDING_INVALID');
    const request={requestId:raw.requestId,operation:'current-bundle-refresh',targetControllerSha:null,
      targetWatchdogSourceSha:raw.sourceSha,watchdogManifestSha256:raw.manifestSha256};
    const journalRequest={requestId:raw.requestId,sourceSha:raw.sourceSha};
    const bodyDigest=sha256(actual.body),fingerprint=sha256(JSON.stringify(request));
    const toResult=observed=>normalizedResult(request,{
      status:observed.status,watchdogStage:observed.stage,
      lastPass:observed.status==='SUCCEEDED'?'HEALTHY_AFTER_RELEASE':'NONE',
      firstFail:observed.status==='SUCCEEDED'?'NONE':observed.code,
      protectedStateUnchanged:observed.status==='SUCCEEDED'?true:null,
      childProcess:observed.childProcess??loadLedger(request.requestId)?.childProcess??null
    },observed.code);
    const prior=loadLedger(request.requestId);
    if(prior){
      if(prior.issueNumber!==issue.number||prior.actor!==issue.author.login||
         prior.fingerprint!==fingerprint||prior.bodyDigest!==bodyDigest||
         prior.targetWatchdogSourceSha!==raw.sourceSha||prior.watchdogManifestSha256!==raw.manifestSha256)
        return blocked('REQUEST_ID_REUSE_CONFLICT');
      let settled=prior;
      if(prior.status==='RUNNING'&&watchdogRefreshWorker?.requestId!==raw.requestId){
        const observed=watchdogRefreshReadResult(journalRequest);
        if(observed.status!=='RUNNING')settled=persistResult(prior,toResult(observed));
        else if(observed.code==='WATCHDOG_REFRESH_JOURNAL_NOT_OBSERVED'){
          const child=prior.childProcess;
          const identityMatches=child?.schema==='ZGMINI_WATCHDOG_CHILD_LIFECYCLE_V1'&&
            child.requestId===raw.requestId&&child.issueNumber===issue.number&&
            child.sourceSha===raw.sourceSha&&child.manifestSha256===raw.manifestSha256;
          if(identityMatches&&child.state==='SPAWN_FAILED'){
            settled=persistResult(prior,toResult({status:'BLOCKED',
              code:'WATCHDOG_REFRESH_CHILD_SPAWN_FAILED',childProcess:child}));
          }else if(identityMatches&&child.state==='EXITED'){
            settled=persistResult(prior,toResult({status:'UNKNOWN',
              code:'WATCHDOG_REFRESH_CHILD_EXITED_WITHOUT_JOURNAL',childProcess:child}));
          }else if(identityMatches&&child.state==='SPAWNED'&&Number.isSafeInteger(child.pid)&&
              typeof child.startedAt==='string'&&Number.isFinite(Date.parse(child.startedAt))){
            let probe={state:'UNKNOWN'};
            try{probe=watchdogChildProcessProbe(child.pid)??probe;}catch{/* unknown is fail-closed */}
            if(probe.state==='ALIVE'&&Number.isFinite(Date.parse(probe.processStartedAt))&&
               Math.abs(Date.parse(probe.processStartedAt)-Date.parse(child.startedAt))<=5000){
              // The exact PID/start-time identity is alive. Keep RUNNING after receiver restart.
            }else if(probe.state==='EXITED'){
              const reconciled=persistWatchdogChildLifecycle({
                requestId:raw.requestId,issueNumber:issue.number,bodyDigest,fingerprint,
                sourceSha:raw.sourceSha,manifestSha256:raw.manifestSha256
              },{...child,state:'EXITED_UNOBSERVED',reconciledAt:now()});
              settled=persistResult(reconciled,toResult({status:'UNKNOWN',
                code:'WATCHDOG_REFRESH_CHILD_EXITED_WITHOUT_JOURNAL',childProcess:reconciled.childProcess}));
            }else if(probe.state==='ALIVE'){
              settled=persistResult(prior,toResult({status:'UNKNOWN',
                code:'WATCHDOG_REFRESH_CHILD_PID_REUSED_OR_IDENTITY_MISMATCH',childProcess:child}));
            }else if(Date.now()-Date.parse(prior.createdAt)>120000){
              settled=persistResult(prior,toResult({status:'UNKNOWN',
                code:'WATCHDOG_REFRESH_CHILD_IDENTITY_UNVERIFIED',childProcess:child}));
            }
          }else if(Date.now()-Date.parse(prior.createdAt)>120000){
            settled=persistResult(prior,toResult({status:'UNKNOWN',
              code:identityMatches?'WATCHDOG_REFRESH_CHILD_START_NOT_CONFIRMED':
                'WATCHDOG_REFRESH_CHILD_LIFECYCLE_UNAVAILABLE',
              childProcess:identityMatches?child:null}));
          }
        }
      }
      if(TERMINAL.has(settled.status)&&settled.result){
        const delivered=await deliverReports(settled,request.operation);
        await commentOnceAndRecord(delivered);
        await uploadCompletionCommentOnce(loadLedger(request.requestId));
      }
      return {status:settled.status,code:'DUPLICATE_REQUEST_SUPPRESSED',requestId:raw.requestId};
    }
    if(watchdogRefreshWorker||fs.existsSync(path.join(root,'leases/controller-install')))
      return {status:'QUEUED',code:'MAINTENANCE_INSTALL_IN_PROGRESS',requestId:raw.requestId};
    const observed=watchdogRefreshReadResult(journalRequest);
    if(observed.code!=='WATCHDOG_REFRESH_JOURNAL_NOT_OBSERVED')
      return blocked('WATCHDOG_REFRESH_EXISTING_INSTALL_JOURNAL');
    const prepared=await prepareWatchdogRefreshRequest(issue,{
      getJson:route=>route==='issues/'+issue.number?actual:getJson(route)});
    // Preparation yields: another request or shared install may start.
    if(watchdogRefreshWorker||fs.existsSync(path.join(root,'leases/controller-install')))
      return {status:'QUEUED',code:'MAINTENANCE_INSTALL_IN_PROGRESS',requestId:raw.requestId};
    const held=claim(request,issue,fingerprint,bodyDigest);
    if(!held.created)return {status:'RUNNING',code:'DUPLICATE_REQUEST_SUPPRESSED',requestId:raw.requestId};
    const worker={requestId:raw.requestId,promise:null};
    watchdogRefreshWorker=worker;
    worker.promise=Promise.resolve().then(async()=>{
      let invoked=false,entry=held.entry;
      try{
        entry=await acknowledgeAcceptedRequest(entry);
        const plan=await watchdogRefreshCheckout(prepared,{execFileImpl,ghBinary});
        stageWatchdogRefreshManifest(prepared,plan);
        verifyInstalledSource();
        if(watchdogRefreshOrigin()!==true||independentReceiverDispatch()!==true)
          throw coded('WATCHDOG_REFRESH_RECEIVER_ORIGIN_UNVERIFIED');
        const current=await getJson('issues/'+issue.number);
        // Recheck the authenticated envelope after staging, not a new approval.
        if(current?.number!==issue.number||current.body!==actual.body)
          throw coded('WATCHDOG_REFRESH_REST_BINDING_INVALID');
        validateWatchdogRefreshRequest(current,prepared.manifestBytes);
        const identity={requestId:raw.requestId,issueNumber:issue.number,bodyDigest,fingerprint,
          sourceSha:raw.sourceSha,manifestSha256:raw.manifestSha256};
        entry=persistWatchdogChildLifecycle(identity,{state:'STARTING'});
        invoked=true;
        // Fixed apply only. Store process lifecycle, never command line, env or raw output.
        try{
          await execFileImpl(nodeBinary,[plan.script,'--apply',raw.requestId],{
            cwd:plan.checkout,shell:false,windowsHide:true,timeout:0,maxBuffer:2_000_000,
            env:{...safeUpdaterEnv(),ZGMINI_WATCHDOG_REFRESH_MANIFEST_SHA256:raw.manifestSha256},
            onSpawn:event=>{entry=persistWatchdogChildLifecycle(identity,
              {state:'SPAWNED',pid:event.pid,startedAt:event.startedAt});},
            onExit:event=>{
              const previous=loadLedger(raw.requestId)?.childProcess??{};
              entry=persistWatchdogChildLifecycle(identity,
                {...previous,state:previous.state==='SPAWN_FAILED'?'SPAWN_FAILED':'EXITED',
                 endedAt:event.endedAt,exitCode:event.exitCode,signal:event.signal});
            },
            onSpawnError:event=>{
              const previous=loadLedger(raw.requestId)?.childProcess??{};
              entry=persistWatchdogChildLifecycle(identity,
                {...previous,state:previous.state==='SPAWNED'?'EXITED':'SPAWN_FAILED',
                 errorCode:event.errorCode,endedAt:event.endedAt});
            }
          });
        }catch(error){
          entry=loadLedger(raw.requestId)??entry;
          let child=entry.childProcess??null;
          const diagnostic=parseWatchdogBlockedDiagnostic(error,child);
          if(diagnostic){
            entry=persistWatchdogChildLifecycle(identity,{...child,errorCode:diagnostic});
            child=entry.childProcess;
          }
          if(child?.state==='SPAWN_FAILED'){
            persistResult(entry,toResult({status:'BLOCKED',code:'WATCHDOG_REFRESH_CHILD_SPAWN_FAILED',childProcess:child}));
            return;
          }
          if(child?.state==='EXITED'){
            const journal=watchdogRefreshReadResult(journalRequest);
            if(journal.status!=='RUNNING')persistResult(entry,toResult(journal));
            else persistResult(entry,toResult({status:'UNKNOWN',
              code:'WATCHDOG_REFRESH_CHILD_EXITED_WITHOUT_JOURNAL',childProcess:child}));
            return;
          }
          persistResult(entry,toResult({status:'UNKNOWN',
            code:'WATCHDOG_REFRESH_CHILD_EXECUTION_OUTCOME_UNKNOWN',childProcess:child}));
          return;
        }
        entry=loadLedger(raw.requestId)??entry;
        const child=entry.childProcess??null;
        const result=watchdogRefreshReadResult(journalRequest);
        if(result.status!=='RUNNING')persistResult(entry,toResult(result));
        else if(result.code==='WATCHDOG_REFRESH_JOURNAL_NOT_OBSERVED'){
          if(child?.state==='EXITED')persistResult(entry,toResult({status:'UNKNOWN',
            code:'WATCHDOG_REFRESH_CHILD_EXITED_WITHOUT_JOURNAL',childProcess:child}));
          else if(child?.state==='SPAWN_FAILED')persistResult(entry,toResult({status:'BLOCKED',
            code:'WATCHDOG_REFRESH_CHILD_SPAWN_FAILED',childProcess:child}));
          else persistResult(entry,toResult({status:'UNKNOWN',
            code:'WATCHDOG_REFRESH_CHILD_LIFECYCLE_UNVERIFIED',childProcess:child}));
        }
      }catch(error){
        entry=loadLedger(raw.requestId)??entry;
        persistResult(entry,toResult({status:invoked?'UNKNOWN':'BLOCKED',
          code:safeCode(error?.code??error?.message),childProcess:entry.childProcess??null}));
      }
    }).catch(()=>{/* Preserve claim for journal reconciliation. */})
      .finally(()=>{if(watchdogRefreshWorker===worker)watchdogRefreshWorker=null;});
    return {status:'RUNNING',code:'WATCHDOG_REFRESH_CLAIMED',requestId:raw.requestId};
  }
  // The existing Startup-attested Receiver owns this exact B route.
  // Watchdog's observer never executes it; other tasks are not gated on a
  // Writer worker. Use the existing request ledger/reporting and Writer lease.
  async function processIndependentWriterIssue(issue,repositoryVisibility){
    const blocked=code=>({status:'BLOCKED',code,issueNumber:issue?.number,executionStarted:false});
    if(repositoryVisibility!=='PUBLIC'||watchdogRefreshOrigin()!==true||
       independentReceiverDispatch()!==true)
      return blocked('WRITER_B_INDEPENDENT_ORIGIN_STOP');
    const labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
    if(!issueIsTrusted(issue,{allowedActors,title:INDEPENDENT_WRITER_ISSUE_TITLE,label})||
       issue.author.login!=='ansqhd5774-Choi'||!labels.every(n=>issue.labels.some(x=>x?.name===n)))
      return blocked('WRITER_B_INDEPENDENT_OWNER_STOP');
    verifyInstalledSource();
    const getJson=route=>githubJson(['api','repos/'+repo+'/'+route],'WRITER_B_INDEPENDENT_REST_STOP');
    const repository=await githubJson(['api','repos/'+repo],'WRITER_B_INDEPENDENT_REST_STOP');
    const identity=await githubJson(['api','user'],'WRITER_B_INDEPENDENT_REST_STOP');
    const actual=await getJson('issues/'+issue.number);
    if(repository?.id!==1442936296||repository.full_name!==repo||repository.private!==false||
       repository.owner?.id!==327938088||identity?.id!==327938088||identity.login!=='ansqhd5774-Choi'||
       actual?.number!==issue.number||actual.title!==issue.title||actual.body!==issue.body||
       actual.state!=='open'||actual.pull_request!=null||actual.user?.id!==327938088||
       actual.user.login!==identity.login||!Array.isArray(actual.labels)||
       !labels.every(n=>actual.labels.some(x=>x?.name===n))||
       actual.labels.some(x=>/^pc-writer-b-extended-drain-/.test(x?.name??''))||
       typeof actual.body!=='string'||Buffer.byteLength(actual.body)>2048)
      return blocked('WRITER_B_INDEPENDENT_OWNER_STOP');
    let raw;
    try{raw=validateIndependentWriterIssueEnvelope(JSON.parse(actual.body),{actor:identity.login,controlRepository:repo});}
    catch{return blocked('WRITER_B_INDEPENDENT_REQUEST_STOP');}
    if(raw.preimageIssueNumber===issue.number||raw.replanFromIssueNumber===issue.number)return blocked('WRITER_B_INDEPENDENT_REQUEST_STOP');
    const request={...raw,targetControllerSha:null,writerEffectSha256:raw.effectSha256};
    const bodyDigest=sha256(actual.body),fingerprint=sha256(JSON.stringify(request));
    const prior=loadLedger(request.requestId);
    if(prior){
      if(prior.issueNumber!==issue.number||prior.actor!==identity.login||
         prior.bodyDigest!==bodyDigest||prior.fingerprint!==fingerprint||
         prior.writerEffectSha256!==request.writerEffectSha256)
        return blocked('REQUEST_ID_REUSE_CONFLICT');
      let settled=prior;
      if(prior.status==='RUNNING'&&writerWorker?.requestId!==raw.requestId)
        settled=persistResult(prior,normalizedResult(request,{status:'UNKNOWN'},
          'WRITER_B_OUTCOME_UNKNOWN_NO_REPLAY'));
      if(TERMINAL.has(settled.status)&&settled.result){
        const delivered=await deliverReports(settled,request.operation);
        await commentOnceAndRecord(delivered);
        await uploadCompletionCommentOnce(loadLedger(request.requestId));
      }
      return {status:settled.status,code:'DUPLICATE_REQUEST_SUPPRESSED',requestId:raw.requestId};
    }
    if(writerWorker)return {status:'QUEUED',code:'WRITER_B_WORKER_BUSY',requestId:raw.requestId};
    const held=claim(request,issue,fingerprint,bodyDigest);
    if(!held.created)return {status:'RUNNING',code:'DUPLICATE_REQUEST_SUPPRESSED',requestId:raw.requestId};
    const worker={requestId:raw.requestId,promise:null};
    writerWorker=worker;
    worker.promise=Promise.resolve().then(async()=>{
      let entry=held.entry,invoked=false,preparationStage='ACCEPT_REQUEST';
      try{
        entry=await acknowledgeAcceptedRequest(entry);
        preparationStage='INSTALLED_SOURCE';
        const installedFile=path.join(root,'MAINTENANCE_INSTALL.json'),stat=fs.lstatSync(installedFile);
        if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size<1||stat.size>131072)
          throw coded('WRITER_B_STAGE_INSTALLED_SOURCE_STOP');
        const installedBytes=fs.readFileSync(installedFile),installed=JSON.parse(installedBytes.toString('utf8'));
        const verifyOrigin=()=>{
          try{
            verifyInstalledSource();
            return watchdogRefreshOrigin()===true&&independentReceiverDispatch()===true&&
              fs.readFileSync(installedFile).equals(installedBytes);
          }catch{return false;}
        };
        preparationStage='ORIGIN_VERIFY';
        if(!verifyOrigin())throw coded('WRITER_B_INDEPENDENT_ORIGIN_STOP');
        preparationStage='CONTROL_STAGE';
        const staged=await writerSourceCheckout({installed,requestId:raw.requestId},{execFileImpl,ghBinary});
        if(staged?.sourceSha!==installed.sourceSha||!verifyOrigin())
          throw coded('WRITER_B_STAGE_CONTROL_SOURCE_STOP');
        preparationStage='MAIN_SHA';
        const mainSha=(await getJson('branches/main'))?.commit?.sha;
        if(!isSha(mainSha))throw coded('WRITER_B_APPROVAL_MAIN_STOP');
        preparationStage='ADAPTER_LOAD';
        const adapter=await writerAdapterLoad(staged.entry);
        if(typeof adapter?.executeIndependentWriterB!=='function'||!verifyOrigin())
          throw coded('WRITER_B_STAGE_ADAPTER_STOP');
        preparationStage='REPLAN_VALIDATION';
        let restoredWriterReplan;
        if(raw.schema===INDEPENDENT_WRITER_REPLAN_SCHEMA){
          const priorFile=ledgerPath(raw.replanFromRequestId),priorStat=fs.lstatSync(priorFile);
          if(!priorStat.isFile()||priorStat.isSymbolicLink()||priorStat.nlink!==1||
            priorStat.size<1||priorStat.size>131072)throw coded('WRITER_B_REPLAN_ORIGINAL_EVIDENCE_STOP');
          restoredWriterReplan=validateRestoredWriterReplan({request:raw,
            originalIssue:await getJson('issues/'+raw.replanFromIssueNumber),
            originalLedger:loadLedger(raw.replanFromRequestId)});
        }
        // Recheck the exact staged execution closure immediately before invocation.
        // Failure to collect identity must not alter the existing effect contract.
        const observeExecutionSource=()=>{
          try{
            if(!verifyOrigin())return false;
            const checked=verifyIndependentWriterCheckout(staged.checkout,installed);
            return checked.sourceSha===installed.sourceSha&&checked.entry===staged.entry&&verifyOrigin();
          }catch{return false;}
        };
        const executionSourceVerified=observeExecutionSource();
        preparationStage='ADAPTER_EXECUTION';
        const result=await adapter.executeIndependentWriterB({repository,identity,issue:actual,
          controlSha:installed.sourceSha,getIssue:number=>getJson('issues/'+number),
          restoredWriterReplan,
          readApprovalBlob:async relative=>decodeIndependentWriterApprovalBlob(
            await getJson('contents/'+relative+'?ref='+mainSha),relative),
          stageCandidate:sourceSha=>writerCandidateCheckout({sourceSha,requestId:raw.requestId},{execFileImpl,ghBinary}),
          verifyOrigin,onInstallStart:()=>{invoked=true;}});
        // Never trust an identity supplied by adapter stdout/result.
        let writerExecutionIdentity=null;
        if(executionSourceVerified&&observeExecutionSource()){
          const proof={schema:'ZGMINI_WRITER_EXECUTION_IDENTITY_V1',requestId:request.requestId,
            effectSha256:request.writerEffectSha256,lane:'WriterB',executionRepository:CONTROL_REPOSITORY,
            executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER',executionVerified:true,
            executionSha:installed.sourceSha,observedAt:now(),installedManifestSha256:sha256(installedBytes)};
          writerExecutionIdentity={...proof,evidenceSha256:sha256(JSON.stringify(proof))};
        }
        persistResult(entry,normalizedResult(request,{lastPass:'REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED',...result,
          writerExecutionIdentity},result?.code));
      }catch(error){
        const blockedResult=normalizedResult(request,{status:invoked?'UNKNOWN':'BLOCKED',
          lastPass:'REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED',
          ...writerImportDiagnosticProjection(error),...(!invoked?writerGuardDiagnosticProjection(error):{})},
          invoked?'WRITER_B_OUTCOME_UNKNOWN_NO_REPLAY':
           /^WRITER_(?:B|NATIVE)_[A-Z0-9_]{1,70}$/.test(error?.code??error?.message??'')?
            (error.code??error.message):`WRITER_B_PREP_${preparationStage}_STOP`);
        const observed=await observeBlockedControllerSha({...entry,result:blockedResult},request.operation);
        persistResult(entry,observed.result);
      }
    }).catch(()=>{/* Preserve the existing durable claim; never replay. */})
      .finally(()=>{if(writerWorker===worker)writerWorker=null;});
    return {status:'RUNNING',code:'WRITER_B_RECEIVER_CLAIMED',requestId:raw.requestId};
  }
  async function processIssue(issue){
    const repositoryVisibility=await repositoryAllowed();
    if(issue?.title===INDEPENDENT_WRITER_ISSUE_TITLE&&issue.labels?.some(x=>x.name==='pc-independent'))
      return processIndependentWriterIssue(issue,repositoryVisibility);
    if(issue?.title===WATCHDOG_REFRESH_ISSUE_TITLE)return processWatchdogRefreshIssue(issue,repositoryVisibility);
    const publicCandidate=issue?.title===ISSUE_TITLE&&issue.state==='OPEN'&&
      Number.isSafeInteger(issue.number)&&issue.number>0&&
      [CI_CONTROLLER_ACTOR,'app/github-actions'].includes(issue.author?.login)&&
      issue.labels?.some(x=>x.name===label);
    const publicOwnerCandidate=repositoryVisibility==='PUBLIC'&&(independentExecution||issue?.title===ISSUE_TITLE)&&
      issueIsTrusted(issue,{allowedActors,title:independentExecution?issue?.title:ISSUE_TITLE,label})&&issue.author.login==='ansqhd5774-Choi';
    let publicOwnerVerified=false;
    if(publicOwnerCandidate){
      try{
        const actual=await githubJson(['api',`repos/${repo}/issues/${issue.number}`],'GITHUB_OWNER_ISSUE_READ_FAILED');
        publicOwnerVerified=actual.number===issue.number&&actual.body===issue.body&&
          actual.title===issue.title&&actual.state==='open'&&!actual.pull_request&&
          actual.user?.id===327938088&&actual.user.login==='ansqhd5774-Choi'&&
          actual.labels?.some(x=>x.name===label);
      }catch{}
    }
    if(repositoryVisibility==='PUBLIC'&&!publicCandidate&&!publicOwnerVerified){
      // Keep every existing Public owner/B/legacy entry blocked. A bot alone
      // is never enough: a separate installed V2 policy and exact CI receipt
      // must still pass before any mutation.
      return {status:'BLOCKED',code:'PUBLIC_B_EFFECT_SEPARATE_AUTH_REQUIRED',
        issueNumber:issue?.number,operationalWrites:0,effectAuthorized:false};
    }
    if(issue?.title===S6_ONCE_ISSUE_TITLE)return processS6OnceIssue(issue);
    if(issue?.title===INSTALLED_RECOVERY_ISSUE_TITLE)
      return processInstalledRecoveryIssue(issue);
    const ciOrigin=issue?.title===ISSUE_TITLE&&issue.state==='OPEN'&&
      Number.isSafeInteger(issue.number)&&issue.number>0&&
      [CI_CONTROLLER_ACTOR,'app/github-actions'].includes(issue.author?.login)&&
      issue.labels?.some(x=>x.name===label);
    let ciPolicy=null;
    if(ciOrigin){
      try{
        // The installed seven-file source must still match its existing CAS.
        verifyInstalledSource();
        const file=path.join(root,'MAINTENANCE_INSTALL.json'),stat=fs.lstatSync(file);
        if(!stat.isFile()||stat.isSymbolicLink()||stat.size<1||stat.size>131072)
          throw coded('CI_INSTALLED_POLICY_UNVERIFIED');
        ciPolicy=installedControllerBPolicy(JSON.parse(fs.readFileSync(file,'utf8')));
      }catch{
        if(repositoryVisibility==='PUBLIC')
          return {status:'BLOCKED',code:'PUBLIC_B_EFFECT_SEPARATE_AUTH_REQUIRED',
            issueNumber:issue.number,operationalWrites:0,effectAuthorized:false};
        return {status:'BLOCKED',code:'CI_INSTALLED_POLICY_UNVERIFIED',issueNumber:issue.number};
      }
    }
    if(repositoryVisibility==='PUBLIC'&&!publicOwnerVerified&&ciPolicy?.repositoryVisibility!=='public')
      return {status:'BLOCKED',code:'PUBLIC_B_EFFECT_SEPARATE_AUTH_REQUIRED',
        issueNumber:issue.number,operationalWrites:0,effectAuthorized:false};
    const ciCandidate=ciOrigin&&ciPolicy!==null;
    if(![ISSUE_TITLE,R6_HOST_ISSUE_TITLE,R54_B_ISSUE_TITLE,SOURCE_BUNDLE_ISSUE_TITLE].includes(issue?.title)
      ||(!ciCandidate&&!issueIsTrusted(issue,{allowedActors,title:issue.title,label})))
      return {status:"IGNORED",issueNumber:issue?.number};
    let ciAuthorization=null;
    if(ciCandidate){
      const actual=await githubJson(["api",`repos/${repo}/issues/${issue.number}`],"GITHUB_ISSUE_READ_FAILED");
      if(actual.number!==issue.number||actual.body!==issue.body)
        return {status:"BLOCKED",code:"CI_ISSUE_READBACK_MISMATCH",issueNumber:issue.number};
      const checked=await authenticateControllerBIssue(actual,{policy:ciPolicy,
        getJson:route=>githubJson(["api",`repos/${repo}/${route}`],"CI_IDENTITY_READ_FAILED"),
        // Machine-only pipe: gh otherwise refuses Actions logs containing ANSI.
        // Never render these raw bytes; the verifier extracts the exact receipt.
        readJobLogs:async jobId=>(await github(controllerBJobLogArgs(jobId))).stdout,
      });
      if(checked.state!=='CI_WORKLOAD_IDENTITY_VERIFIED_ONLY')
        return {status:checked.state==='QUEUED'?'QUEUED':checked.state==='EVIDENCE_MISSING'?'STATE_UNKNOWN':'BLOCKED',
          code:checked.code,issueNumber:issue.number};
      ciAuthorization=checked.authorization;
      // Record the actual authenticated actor, not the owner or GraphQL app alias.
      issue={...issue,author:{...issue.author,login:actual.user.login}};
    }
    if(typeof issue.body!=="string"||Buffer.byteLength(issue.body)>MAX_BODY_BYTES){
      return rejectAdmission(issue,'ISSUE_BODY_INVALID');
    }
    let request;
    try{
      const parsed=parseIssueBody(issue.body);
      request=parsed.operation==="employment-r6-host-register"
        ?validateR6HostIssueEnvelope(parsed,{actor:issue.author.login,allowedActors,controlRepository:repo})
        :parsed.operation===SOURCE_BUNDLE_OPERATION
        ?validateSourceBundleIssueEnvelope(parsed,{actor:issue.author.login,controlRepository:repo})
        :parsed.operation===R54_B_OPERATION
        ?validateR54BIssueEnvelope(parsed,{actor:issue.author.login,allowedActors,controlRepository:repo})
        :validateMaintenanceRequest(parsed,{actor:issue.author.login,allowedActors,controlRepository:repo,ciAuthorization});
      if((request.operation==="employment-r6-host-register")!==(issue.title===R6_HOST_ISSUE_TITLE))
        throw coded("ISSUE_TITLE_OPERATION_MISMATCH");
      if((request.operation===R54_B_OPERATION)!==(issue.title===R54_B_ISSUE_TITLE))
        throw coded("ISSUE_TITLE_OPERATION_MISMATCH");
      if((request.operation===SOURCE_BUNDLE_OPERATION)!==(issue.title===SOURCE_BUNDLE_ISSUE_TITLE))
        throw coded("ISSUE_TITLE_OPERATION_MISMATCH");
    }catch(error){
      return rejectAdmission(issue,error?.code??error?.message);
    }
    if(!REQUEST_ID.test(request.requestId)){
      return {status:"BLOCKED",code:"INVALID_REQUEST_ID",issueNumber:issue.number};
    }
    let continuation=null,priorBytes=null;
    const bodyDigest=sha256(issue.body),fingerprint=sha256(JSON.stringify(request));
    const prior=loadLedger(request.requestId);
    if(prior){
      if(prior.issueNumber!==issue.number||prior.bodyDigest!==bodyDigest
        ||prior.fingerprint!==fingerprint||prior.actor!==issue.author.login){
        return {status:"BLOCKED",code:"REQUEST_ID_REUSE_CONFLICT",issueNumber:issue.number};
      }
      if(ciCandidate&&request.operation==='controller-update'&&prior.status==='BLOCKED'&&
         prior.result?.lastPass==='PRE_INSTALL_REJECTED'&&prior.result?.code==='CI_ISSUE_ORIGIN_DENIED'){
       priorBytes=fs.readFileSync(ledgerPath(request.requestId));
       continuation=await authorizePreinstallContinuation({priorBytes,
        installed:JSON.parse(fs.readFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),'utf8')),
        state:await updaterStatus(request.requestId),
        getJson:route=>githubJson(['api',`repos/${repo}/${route}`],'CONTINUATION_APPROVAL_READ_FAILED')});
      }
      if(!continuation){
      const settled=prior.status==="RUNNING"?await reconcileRunning(prior,request):prior;
      if(TERMINAL.has(settled.status)&&settled.result){
        const delivered=await deliverReports(settled,request.operation);
        await commentOnceAndRecord(delivered);
        await uploadCompletionCommentOnce(loadLedger(request.requestId));
      }
      return {status:settled.status,code:"DUPLICATE_REQUEST_SUPPRESSED",
        reportUploadStatus:loadLedger(request.requestId).reportUploadStatus,
        requestId:request.requestId};
      }
    }

    let approvedBytes,approved,preflight,installedSha;
    try{
      approvedBytes=await manifestBytes(request);
      if(repositoryVisibility==='PUBLIC'&&!publicOwnerVerified){
        // Prevent an otherwise matching request/receipt from using a different
        // installed baseline. The independently protected manifest bytes still
        // undergo the unchanged original B validation below.
        let exactManifest;
        try{exactManifest=JSON.parse(approvedBytes.toString('utf8'));}catch{
          throw coded('CI_PUBLIC_APPROVAL_MANIFEST_INVALID');
        }
        if(exactManifest.installedSha!==ciPolicy.installedSha||
          request.targetControllerSha!==ciPolicy.targetSha||
          request.approvalManifestSha256!==ciPolicy.manifestSha256)
          throw coded('CI_PUBLIC_EFFECT_SCOPE_MISMATCH');
      }
      preflight=await updaterStatus(request.requestId,request.operation);
      if(preflight?.installedReadbackCode||preflight?.ledgerReadbackCode||
        preflight?.lockReadbackCode)throw coded('UPDATE_STATUS_RECOVERY_REQUIRED');
      if(preflight?.ledger)throw coded('UPDATE_EXISTING_LEDGER_RECONCILE_FIRST');
      if(typeof preflight?.installLock?.held!=='boolean')
        throw coded('UPDATE_LOCK_STATUS_UNVERIFIED');
      if(preflight?.installLock?.held){
        return {status:preflight.installLock.recoveryRequired?'AUTOMATION_BLOCKED':'QUEUED',
          code:preflight.installLock.recoveryRequired?'MAINTENANCE_RECOVERY_HOLD':'MAINTENANCE_INSTALL_IN_PROGRESS',
          requestId:request.requestId};
      }
      installedSha=installedShaFromStatus(preflight);
      if(!isSha(installedSha))throw coded("INSTALLED_CONTROLLER_SHA_UNVERIFIED");
      const args={actor:issue.author.login,allowedActors,controlRepository:repo,installedSha,ciAuthorization};
      approved=request.operation===R54_B_OPERATION
        ?validateR54BManifestRequest(request,approvedBytes,{...args})
        :request.operation===SOURCE_BUNDLE_OPERATION
        ?validateSourceBundleBApproval(request,approvedBytes,{actor:issue.author.login,installedSha})
        :request.operation==="employment-r6-host-register"
        ?validateR6HostRegistrationRequest(request,approvedBytes,args)
        :validateUpdateRequest(request,approvedBytes,args);
      if(publicOwnerVerified&&!independentExecution&&request.operation==='controller-update'&&!isPublicOwnerControllerManifest(approved.manifest))
        throw coded('PUBLIC_B_EFFECT_SEPARATE_AUTH_REQUIRED');
    }catch(error){
      const code=safeCode(error?.code??error?.message);
      const blocked=claim(request,issue,fingerprint,bodyDigest);
      if(!blocked.created)return {status:"BLOCKED",code:"DUPLICATE_REQUEST_SUPPRESSED"};
      let observed=preflight;
      if(!observed){try{observed=await updaterStatus(request.requestId,request.operation);}catch{/* Readback unavailable. */}}
      let actualControllerSha=null,manifestInstalledSha=null;
      try{if(!observed?.installedReadbackCode)actualControllerSha=installedShaFromStatus(observed);}catch{/* No verified SHA. */}
      if(code==="UPDATE_INSTALLED_SOURCE_DRIFT"){try{manifestInstalledSha=JSON.parse(approvedBytes.toString("utf8")).installedSha;}catch{/* No verified manifest SHA. */}}
      const result=normalizedResult(request,{status:"BLOCKED",firstFail:code,actualControllerSha,manifestInstalledSha},code);
      const stored=await deliverReports(persistResult(blocked.entry,result),request.operation);
      await commentOnceAndRecord(stored);
      return {status:"BLOCKED",code,reportUploadStatus:stored.reportUploadStatus,
        requestId:request.requestId};
    }

    // Distinct request IDs cannot replay an identical approved B effect.
    // The exclusive claim must be durable
    // before the first package/updater action. Never release by timeout.
    const effect=await claimControllerEffect(request,issue,approved,{continuationAuthorized:continuation!==null,
      ownerSuccessor:publicOwnerVerified&&issue.author.login===CONTROL_ACTOR,preflight});
    if(!effect.created){
      try{await commentDuplicateSuppressedOnce(issue,request,effect.record);}
      catch{/* Best-effort notice never alters DUPLICATE_EFFECT_SUPPRESSED or retries execution. */}
      return {status:"BLOCKED",code:"DUPLICATE_EFFECT_SUPPRESSED",
        requestId:request.requestId,originalIssueNumber:effect.record.issueNumber,
        originalRequestId:effect.record.requestId,executionStarted:false,
        operationalWrites:0};
    }
    // Request values never choose a path or command. Only a pinned manifest is
    // stored under this trusted maintenance root for the separate updater.
    const packageFile=path.join(approvedDir,request.requestId+".json");
    // Preserve the pinned manifest's exact JSON field/file order: the updater
    // independently compares its parsed raw bytes against this package. The
    // contract's normalized copy may sort allowFiles and is only for admission.
    const packageData={issue:request,manifest:JSON.parse(approvedBytes.toString("utf8")),
      manifestRawBase64:approvedBytes.toString("base64"),
      issueNumber:issue.number,actor:issue.author.login};
    writeOnce(packageFile,JSON.stringify(packageData,null,2)+"\n");
    const held=continuation?claimPreinstallContinuation(requestsDir,priorBytes,continuation,now()):
      claim(request,issue,fingerprint,bodyDigest);
    if(!held.created)return {status:"RUNNING",code:"DUPLICATE_REQUEST_SUPPRESSED"};
    if(effect.successor){held.entry={...held.entry,effectSuccessor:effect.successor};persistLedger(held.entry);}
    held.entry=await acknowledgeAcceptedRequest(held.entry);
    let result;
    try{
      const command=request.operation===R54_B_OPERATION?'r54-b-apply'
        :request.operation===SOURCE_BUNDLE_OPERATION?'source-bundle-apply'
        :request.operation==="employment-r6-host-register"?"host-r6-apply":"apply";
      const executed=parseJsonOutput(await updater([command,"--request-id",request.requestId,
        "--manifest-file",packageFile]),"UPDATE_OUTPUT_INVALID");
      result=normalizedResult(request,executed,executed.code);
      // Owner-pinned policy effect can be carried only on an actual
      // verified B success; old installations remain unprivileged.
      result=attachApprovedNativeBReceipt(result,approved,issue.author.login);
    }catch(error){
      // Never retry an ambiguous apply. Query the independent updater ledger.
      let status=null;
      try{status=await updaterStatus(request.requestId,request.operation);}catch{/* unknown outcome */}
      const current=status?.ledger?.result??status?.result??status?.ledger;
      result=current&&TERMINAL.has(current.status)
        ?normalizedResult(request,{...current,
          actualControllerSha:current.actualControllerSha??status.actualControllerSha},current.code)
        :failedUpdaterResult(request,error,status);
    }
    const stored=await deliverReports(persistResult(held.entry,result),request.operation);
    await commentOnceAndRecord(stored);
    return {status:result.status,code:result.code,
      reportUploadStatus:stored.reportUploadStatus,requestId:request.requestId};
  }
  // Memory-only optimization. A restart or an edited Issue always takes the
  // complete authenticated path; no local file can authorize a new B operation.
  const settledIssueCache=new Map();
  let independentWorker=null;
  const CACHE_TERMINAL=new Set(["SUCCEEDED","FAILED","BLOCKED"]);
  // The special routes never replay a settled effect. Extend the existing
  // observation-only fast path to them, binding their own exact effect IDs.
  function specialSettledBinding(issue,ledger,requestId,visibility){
    if(![WATCHDOG_REFRESH_ISSUE_TITLE,INDEPENDENT_WRITER_ISSUE_TITLE].includes(issue.title))return true;
    if(watchdogRefreshOrigin()!==true||independentReceiverDispatch()!==true||
       issue.author.login!=='ansqhd5774-Choi'||!issue.labels.some(x=>x?.name==='pc-independent')||
       ledger.targetControllerSha!==null||ledger.result?.automaticRetryAllowed!==false)return false;
    const raw=JSON.parse(issue.body);
    if(raw.requestId!==requestId)return false;
    if(issue.title===WATCHDOG_REFRESH_ISSUE_TITLE){
      const request={requestId,operation:'current-bundle-refresh',targetControllerSha:null,
        targetWatchdogSourceSha:raw.sourceSha,watchdogManifestSha256:raw.manifestSha256};
      return raw.schema==='ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1'&&raw.operation==='current-bundle-refresh'&&
        isSha(raw.sourceSha)&&SHA256.test(raw.manifestSha256??'')&&
        ledger.fingerprint===sha256(JSON.stringify(request))&&
        ledger.targetWatchdogSourceSha===raw.sourceSha&&ledger.result.targetWatchdogSourceSha===raw.sourceSha&&
        ledger.watchdogManifestSha256===raw.manifestSha256&&ledger.result.watchdogManifestSha256===raw.manifestSha256;
    }
    if(visibility!=='PUBLIC'||!issue.labels.some(x=>x?.name==='pc-writer-b-install')||
       issue.labels.some(x=>/^pc-writer-b-extended-drain-/.test(x?.name??'')))return false;
    const validated=validateIndependentWriterIssueEnvelope(raw,{actor:issue.author.login,controlRepository:repo});
    return ledger.fingerprint===sha256(JSON.stringify({...validated,targetControllerSha:null,writerEffectSha256:validated.effectSha256}))&&
      ledger.writerEffectSha256===validated.effectSha256&&ledger.result.writerEffectSha256===validated.effectSha256;
  }
  function safelyDeliveredLedger(issue,requestId,visibility){
    if(!REQUEST_ID.test(requestId)||!issueIsTrusted(issue,
      {allowedActors,title:issue?.title,label})||typeof issue.body!=="string")return false;
    const file=ledgerPath(requestId);
    try{
      // A cache decision must never trust symlinks, oversized or incomplete state.
      const stat=fs.lstatSync(file);
      if(!stat.isFile()||stat.size>65_536)return false;
      const ledger=loadLedger(requestId);
      if([WATCHDOG_REFRESH_ISSUE_TITLE,INDEPENDENT_WRITER_ISSUE_TITLE].includes(issue.title)&&
         (stat.nlink!==1||!ledger||!specialSettledBinding(issue,ledger,requestId,visibility)))return false;
      return ledger?.schema==="ZGMINI_PC_MAINTENANCE_LEDGER_V1"
        &&ledger.issueNumber===issue.number&&ledger.actor===issue.author.login
        &&ledger.bodyDigest===sha256(issue.body)
        &&typeof ledger.fingerprint==="string"&&SHA256.test(ledger.fingerprint)
        &&CACHE_TERMINAL.has(ledger.status)&&ledger.result?.requestId===requestId
        &&ledger.result?.status===ledger.status
        &&ledger.result?.targetControllerSha===ledger.targetControllerSha
        &&ledger.reportUploadStatus==="VERIFIED"&&ledger.commentPosted===true
        &&(ledger.commentUploadStatus==="VERIFIED"
          ||(ledger.commentUploadStatus==="REPORT_UPLOAD_PENDING"
            &&ledger.deliveryCommentPosted===true));
    }catch{return false;}
  }
  function rememberSettledIssue(entry,issue,result,visibility){
    if(typeof entry.updatedAt==="string"&&entry.updatedAt.length>0&&
       typeof result?.requestId==="string"&&safelyDeliveredLedger(issue,result.requestId,visibility))
      settledIssueCache.set(entry.number,{title:entry.title,updatedAt:entry.updatedAt,requestId:result.requestId,issue});
  }
  async function pollOnce(){
    const visibility=await repositoryAllowed();
    const summaries=await githubJson(["issue","list","--repo",repo,"--state","open",
      "--label",label,"--limit","1000","--json","number,title,updatedAt"],"GITHUB_ISSUE_LIST_FAILED");
    if(!Array.isArray(summaries))throw coded("GITHUB_ISSUE_LIST_INVALID");
    const seen=new Set(),results=visibility==='PUBLIC'?
      [{status:'PUBLIC_SOURCE_ONLY',code:'PUBLIC_B_EFFECT_HELD',
        operationalWrites:0,effectAuthorized:false}]:[];
    // New requests are served first. RUNNING and recovery work is still checked
    // in the same pass, without introducing a new queue or admission gate.
    const newestFirst=[...summaries].sort((a,b)=>(b?.number??0)-(a?.number??0));
    for(const entry of newestFirst){
      const number=entry?.number;
      if(!Number.isSafeInteger(number)||number<=0||seen.has(number))continue;
      // Summary filtering avoids unnecessary reads; processIssue still verifies
      // the full Issue actor, label, request body and approval before applying.
      if(![ISSUE_TITLE,R6_HOST_ISSUE_TITLE,R54_B_ISSUE_TITLE,SOURCE_BUNDLE_ISSUE_TITLE,
        INSTALLED_RECOVERY_ISSUE_TITLE,S6_ONCE_ISSUE_TITLE,WATCHDOG_REFRESH_ISSUE_TITLE,INDEPENDENT_WRITER_ISSUE_TITLE].includes(entry?.title))continue;
      seen.add(number);
      const cached=settledIssueCache.get(number);
      const updatedAt=entry?.updatedAt;
      if(cached&&entry.title===cached.title&&typeof updatedAt==="string"
        &&updatedAt.length>0&&updatedAt===cached.updatedAt
        &&safelyDeliveredLedger(cached.issue,cached.requestId,visibility))continue;
      // If the Issue changed, the process restarted, or the ledger is uncertain,
      // return to full actor/body/label validation and pending delivery recovery.
      settledIssueCache.delete(number);
      try{
        const issue=await issueDetails(number);
        if(issue?.title===INDEPENDENT_WRITER_ISSUE_TITLE&&issue.labels?.some(x=>x.name==='pc-independent')){
          const result=await processIndependentWriterIssue(issue,visibility);
          rememberSettledIssue(entry,issue,result,visibility);
          results.push({...result,executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER'});
          continue;
        }
        if(issue?.title===WATCHDOG_REFRESH_ISSUE_TITLE){
          const result=await processWatchdogRefreshIssue(issue,visibility);
          rememberSettledIssue(entry,issue,result,visibility);
          results.push({...result,executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER'});
          continue;
        }
        if(!independentExecution&&issue.labels?.some(x=>x.name==='pc-independent')){
          if(independentReceiverDispatch()!==true)continue;
          independentWorker??=createMaintenanceAgent({stateDir:root,repo,title,label,allowedActors,
            independentExecution:true,execFileImpl,ghBinary,nodeBinary,leaseRoot,leaseAttempts,leaseWaitMs,
            updateScript,verifyInstalledSource,verifyRecoverySource,inspectOriginalRecovery,installedShaFromStatus,
            ghTimeoutMs,updateTimeoutMs,now});
          const independentResult=await independentWorker.processIssue(issue);
          rememberSettledIssue(entry,issue,independentResult,visibility);
          results.push({...independentResult,executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER'});
          continue;
        }
        // Public owner requests remain non-executable. Only an exact fixed
        // CI Bot candidate reaches processIssue, where independent installed
        // V2 policy, original GitHub Run/job/receipt and B-effect CAS decide.
        // No policy or failed proof still blocks before manifest/updater work.
        const publicCiCandidate=visibility==='PUBLIC'&&
          issue?.title===ISSUE_TITLE&&issue.state==='OPEN'&&
          [CI_CONTROLLER_ACTOR,'app/github-actions'].includes(issue.author?.login)&&
          issue.labels?.some(x=>x.name===label);
        const publicOwnerCandidate=visibility==='PUBLIC'&&issue?.title===ISSUE_TITLE&&
          issueIsTrusted(issue,{allowedActors,title:ISSUE_TITLE,label})&&issue.author.login==='ansqhd5774-Choi';
        const result=visibility==='PUBLIC'&&!publicCiCandidate&&!publicOwnerCandidate
          ?(issueIsTrusted(issue,{allowedActors,title:entry.title,label})
            ?{status:'BLOCKED',code:'PUBLIC_B_EFFECT_SEPARATE_AUTH_REQUIRED',
              issueNumber:issue.number,operationalWrites:0,effectAuthorized:false}
            :{status:'IGNORED',issueNumber:issue?.number})
          :await processIssue(issue);
        results.push(result);
        rememberSettledIssue(entry,issue,result,visibility);
      }catch(error){results.push({issueNumber:number,status:"BLOCKED",
        code:safeCode(error?.code??error?.message)});}
    }
    // A verified Public B candidate may have completed (or reached an unknown
    // post-effect state). Do not prepend a blanket "no B effect" summary to
    // an actual B result. Default-denied Public reads retain that summary.
    if(visibility==='PUBLIC'&&results.slice(1).some(x=>
      ['SUCCEEDED','FAILED','UNKNOWN','RUNNING'].includes(x?.status)))
      results.shift();
    return results;
  }
  return {pollOnce,processIssue,loadLedger,updaterStatus,independentExecutionSupported:true,
    hasActiveWatchdogRefresh:()=>watchdogRefreshWorker!==null,
    waitForWatchdogRefresh:()=>watchdogRefreshWorker?.promise??Promise.resolve(),
    hasActiveWriter:()=>writerWorker!==null,
    waitForWriter:()=>writerWorker?.promise??Promise.resolve()};
}

function verifyInstalledTools(root){
  const installed=JSON.parse(fs.readFileSync(path.join(root,"MAINTENANCE_INSTALL.json"),"utf8"));
  const expected=["tools/maintenance-contract.mjs","tools/maintenance-apply.mjs",
    "tools/maintenance-agent.mjs","tools/maintenance-lock.mjs","tools/update.mjs",
    "tools/maintenance-ancestry.vbs","tools/source-bundle-register.mjs"];
  if(installed.schema!=="ZGMINI_PC_MAINTENANCE_INSTALL_V1"
    ||Object.keys(installed.files??{}).length!==expected.length)throw coded("MAINTENANCE_SELF_MANIFEST_INVALID");
  for(const [rel,hash] of Object.entries(installed.files)){
    if(!expected.includes(rel)||!(/^[a-f0-9]{64}$/).test(hash)
      ||sha256(fs.readFileSync(path.join(root,rel)))!==hash)throw coded("MAINTENANCE_SELF_DRIFT");
  }
}

export function attestReceiverOrigin(root,owner,{platform=process.platform,
  appData=process.env.APPDATA,
  cscript=(args)=>execFileSync('cscript.exe',args,{windowsHide:true,
    encoding:'utf8',timeout:12000,maxBuffer:4096})}={}){
  if(platform!=='win32'||typeof appData!=='string'||!path.isAbsolute(appData))
    throw coded('MAINTENANCE_ORIGIN_UNKNOWN');
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),'utf8'));
  const startup=path.join(appData,'Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs');
  if(!/^[a-f0-9]{64}$/.test(manifest.startupSha256??'')||
    sha256(fs.readFileSync(startup))!==manifest.startupSha256)
    throw coded('MAINTENANCE_ORIGIN_UNKNOWN');
  const script=path.join(root,'tools/maintenance-ancestry.vbs');
  let result;
  try{result=String(cscript(['//NoLogo',script,'CAPTURE',String(owner.pid)])).trim();}
  catch{throw coded('MAINTENANCE_ORIGIN_UNKNOWN');}
  const matches=/^ATTESTED\|([0-9]{14}\.[0-9]{6}[+-][0-9]{3})\|([0-9]{1,9})\|(S-1-[0-9-]{4,100})$/.exec(result);
  if(!matches||owner.pid!==process.pid||!/^[0-9a-f-]{36}$/.test(owner.nonce??''))
    throw coded('MAINTENANCE_ORIGIN_UNKNOWN');
  const evidence={schema:'ZGMINI_PC_RECEIVER_ORIGIN_V1',sourceSha:manifest.sourceSha,
    startupSha256:manifest.startupSha256,pid:owner.pid,nonce:owner.nonce,
    bootAt:owner.bootAt,created:matches[1],session:matches[2],sid:matches[3],
    attestedAt:new Date().toISOString()};
  const dir=path.join(root,'receivers');fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,owner.nonce+'.json'),JSON.stringify(evidence)+'\n',{flag:'wx',mode:0o600});
  return evidence;
}

export function cooperativeStopRequested(root,owner){
 const file=path.join(root,'STOP_REQUEST.json');
 if(!fs.existsSync(file)||fs.existsSync(path.join(root,'leases/controller-install')))return false;
 let request;try{request=JSON.parse(fs.readFileSync(file,'utf8'));}catch{return false;}
 const installed=JSON.parse(fs.readFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),'utf8'));
 if(request.schema!=='ZGMINI_MAINTENANCE_STOP_V1'||request.pid!==owner.pid||request.nonce!==owner.nonce||request.sourceSha!==installed.sourceSha)return false;
 fs.renameSync(file,path.join(root,'STOP_HANDLED-'+owner.nonce+'.json'));return true;
}

export function independentReceiverDispatchEnabled({root='E:/ZGmini/automation/pc-watchdog',io=fs}={}){
 try{
  const manifestFile=path.join(root,'INSTALL.json'),script=path.join(root,'runner-watchdog.mjs');
  for(const f of [manifestFile,script]){const st=io.lstatSync(f);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)return false;}
  const manifest=JSON.parse(io.readFileSync(manifestFile,'utf8')),p=manifest.independentControllerPolicy;
  return manifest.scope==='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1'&&
   p?.schema==='ZGMINI_INDEPENDENT_CONTROLLER_POLICY_V1'&&p.enabled===true&&p.write===true&&p.system===true&&
   Array.isArray(p.grades)&&p.grades.includes('B')&&p.grades.includes('C')&&
   /^[a-f0-9]{64}$/.test(manifest.sha256??'')&&sha256(io.readFileSync(script))===manifest.sha256;
 }catch{return false;}
}

export async function main(args=process.argv.slice(2)){
  const mode=args.length===1&&["--once","--poll"].includes(args[0])?args[0]:null;
  if(!mode)throw coded("MAINTENANCE_USAGE_INVALID");
  const root=assertTrustedRoot(process.env.ZGMINI_PC_MAINTENANCE_ROOT);
  verifyInstalledTools(root);
  let lease;
  try{lease=acquireMaintenanceLock(root,'receiver');}
  catch(error){if(error?.code==='MAINTENANCE_LOCK_BUSY_OR_RECOVERY_REQUIRED')return;throw error;}
  let agent=null;
  try{
    const origin=attestReceiverOrigin(root,lease.owner);
    const refreshOrigin=()=>{
      try{
        const owner=JSON.parse(fs.readFileSync(path.join(root,'leases','receiver','owner.json'),'utf8'));
        const installed=JSON.parse(fs.readFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),'utf8'));
        return process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&
          path.resolve(root).toLowerCase()===path.resolve('E:/ZGmini/automation/pc-maintenance').toLowerCase()&&
          origin.pid===process.pid&&owner.pid===origin.pid&&owner.nonce===origin.nonce&&
          installed.sourceSha===origin.sourceSha&&installed.startupSha256===origin.startupSha256;
      }catch{return false;}
    };
    agent=createMaintenanceAgent({stateDir:root,verifyInstalledSource:()=>verifyInstalledTools(root),
      independentReceiverDispatch:()=>independentReceiverDispatchEnabled(),watchdogRefreshOrigin:refreshOrigin});
    do{
      if(!agent.hasActiveWatchdogRefresh()&&!agent.hasActiveWriter()&&cooperativeStopRequested(root,lease.owner))break;
      try{const results=await agent.pollOnce();atomicReplace(path.join(root,'RECEIVER_STATUS.json'),JSON.stringify({at:new Date().toISOString(),pid:process.pid,status:results[0]?.code==='PUBLIC_B_EFFECT_HELD'?'PUBLIC_SOURCE_ONLY':'LISTENING',results})+'\n');}
      catch(error){
        if(mode==='--once')throw error;
        // A temporary GitHub outage must not permanently terminate the user
        // Startup receiver. Fixed next-poll delay, no automatic job retry.
        process.stderr.write('MAINTENANCE_POLL_WAIT: '+safeCode(error?.code??error?.message)+'\n');
        atomicReplace(path.join(root,'RECEIVER_STATUS.json'),JSON.stringify({at:new Date().toISOString(),pid:process.pid,status:'POLL_WAIT',code:safeCode(error?.code??error?.message)})+'\n');
      }
      if(mode==='--once'||(!agent.hasActiveWatchdogRefresh()&&!agent.hasActiveWriter()&&cooperativeStopRequested(root,lease.owner)))break;
      await new Promise(resolve=>setTimeout(resolve,60_000));
    }while(true);
  }finally{try{await Promise.all([agent?.waitForWatchdogRefresh(),agent?.waitForWriter()]);}finally{lease.release();}}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(error=>{
    process.stderr.write("MAINTENANCE_AGENT: "+safeCode(error?.code??error?.message)+"\n");
    process.exitCode=2;
  });
}
