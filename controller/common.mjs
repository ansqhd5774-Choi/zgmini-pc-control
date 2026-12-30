import {CORE8_PROBE_SOURCE} from './core8-2490-probe-contract.mjs';
import {bindFscProbe,fscApprovedBranch} from './fsc-2535-probe-contract.mjs';
import {PUBLIC_READBACK_OPERATION, PUBLIC_READBACK_EXTRA, validPublicReadbackScope} from './public-readback-request-contract.mjs';
import {projectCoreSourcePublicSummary} from './core-source-context.mjs';
import {validateIsolatedVerifyRequest} from './cline-development-isolated-verify.mjs';
import {validateIsolatedPublishRequest} from './cline-development-isolated-publish.mjs';
import {projectTechnicalEvidence,publicTechnicalCode} from './core-source-context.mjs';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
// Logical read-only access: SQLite owns its read locks/WAL coordination.
// Business rows/schema stay read-only; a read transaction keeps all queries
// on one committed snapshot while the operational writer continues.
export function openSqliteReadonly(filename,{timeout=4000}={}){
 if(typeof filename!=='string'||!path.isAbsolute(filename)||filename.includes('\0'))
  throw Error('SQLITE_READONLY_PATH_INVALID');
 const {DatabaseSync}=createRequire(import.meta.url)('node:sqlite');
 const db=new DatabaseSync(filename,{readOnly:true,timeout});
 try{db.exec('PRAGMA query_only=ON');db.exec('BEGIN');return db;}
 catch(error){db.close();throw error;}
}
export const digest=x=>createHash('sha256').update(x).digest('hex');
export const need=(condition,code)=>{if(!condition)throw Object.assign(new Error(code),{code});};
export function exclusive(root,id,io=fs){
 const p=path.join(root,id);io.mkdirSync(root,{recursive:true});
 try{io.mkdirSync(p);}catch(e){if(e.code==='EEXIST')throw Object.assign(new Error('LEASE_BUSY'),{code:'LEASE_BUSY'});throw e;}
 let nonce;
 try{
  nonce=crypto.randomUUID();
  io.writeFileSync(path.join(p,'owner.json'),JSON.stringify({pid:process.pid,nonce,at:new Date().toISOString(),bootAt:Date.now()-os.uptime()*1000}),{flag:'wx'});
 }catch(error){
  // Only an empty directory created by this call may be rolled back.
  // Never unlink a possibly written owner or touch a pre-existing lease.
  try{io.rmdirSync(p);}catch{}
  throw error;
 }
 return ()=>{const f=path.join(p,'owner.json');need(JSON.parse(io.readFileSync(f)).nonce===nonce,'LEASE_OWNER_CHANGED');io.unlinkSync(f);io.rmdirSync(p);};
}
// R3 same-host standby: the existing supervisor owner is the only authority
// to start *new* work. Historical installations without the attested standby
// source keep their original entry contract until a separately approved B install.
export function assertSupervisorOwner(root,host,environment=process.env,io=fs){
 if(!Object.hasOwn(host?.controllerFiles??{},'controller/standby.mjs'))
  return 'LEGACY_CONTROLLER_UNCHANGED';
 const token=environment.ZGMINI_SUPERVISOR_NONCE;
 need(typeof token==='string'&&/^[0-9a-f-]{36}$/i.test(token),
  'SUPERVISOR_OWNERSHIP_UNVERIFIED');
 let owner;
 try{owner=JSON.parse(io.readFileSync(path.join(root,'leases/supervisor/owner.json'),'utf8'));}
 catch{need(false,'SUPERVISOR_OWNERSHIP_UNVERIFIED');}
 const bootAt=Date.now()-os.uptime()*1000;
 need(owner?.nonce===token&&Number.isSafeInteger(owner.pid)&&owner.pid>0&&
  Number.isFinite(owner.bootAt)&&Math.abs(owner.bootAt-bootAt)<10000,
  'SUPERVISOR_OWNERSHIP_LOST');
 try{process.kill(owner.pid,0);}
 catch{need(false,'SUPERVISOR_OWNERSHIP_LOST');}
 return 'SUPERVISOR_OWNERSHIP_VERIFIED';
}

// Independent execution authenticates the actual Watchdog process instead of
// borrowing a Supervisor nonce. This is an internal execution option, never
// an Issue field or a generic bypass of the original Supervisor contract.
export function assertIndependentWatchdogOwner(root,authority,io=fs,processId=process.pid){
 const home=path.join(path.dirname(path.resolve(root)),'pc-watchdog');
 const install=path.join(home,'INSTALL.json'),ownerFile=path.join(home,'receiver/owner.json'),script=path.join(home,'runner-watchdog.mjs');
 try{
  for(const file of [install,ownerFile,script]){
   const st=io.lstatSync(file);need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1,'INDEPENDENT_OWNERSHIP_UNVERIFIED');
  }
  const installed=JSON.parse(io.readFileSync(install,'utf8')),owner=JSON.parse(io.readFileSync(ownerFile,'utf8'));
  need(authority?.pid===processId&&owner?.pid===processId&&
   typeof authority?.nonce==='string'&&/^[0-9a-f-]{36}$/.test(authority.nonce)&&owner.nonce===authority.nonce&&
   installed.scope==='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1'&&
   installed.independentControllerPolicy?.schema==='ZGMINI_INDEPENDENT_CONTROLLER_POLICY_V1'&&
   installed.independentControllerPolicy.enabled===true&&installed.independentControllerPolicy.read===true&&
   installed.independentControllerPolicy.grades?.includes('A')&&
   /^[a-f0-9]{64}$/.test(installed.sha256??'')&&digest(io.readFileSync(script))===installed.sha256,
   'INDEPENDENT_OWNERSHIP_UNVERIFIED');
  return 'INDEPENDENT_WATCHDOG_OWNERSHIP_VERIFIED';
 }catch{need(false,'INDEPENDENT_OWNERSHIP_UNVERIFIED');}
}

// Public repository trust boundary for the *existing* fixed pc-job Issues path.
// Repository visibility is not actor authentication. The immutable GitHub
// repository/owner IDs, trusted owner event and default-branch workflow must
// agree before any allowlisted A worker is launched. Never use for PR events.
export function attestOwnerPcJobEvent(event,env,policy){
 const repo='ansqhd5774-Choi/zgmini-pc-control',owner='ansqhd5774-Choi';
 const repoId=1442936296,ownerId=327938088;
 need(policy?.controlRepository===repo&&env?.GITHUB_REPOSITORY===repo,
  'CONTROL_REPOSITORY_MISMATCH');
 need(event?.repository?.id===repoId&&event.repository.full_name===repo&&
  event.repository.owner?.login===owner&&event.repository.owner?.id===ownerId&&
  typeof event.repository.private==='boolean',
  'CONTROL_REPOSITORY_IDENTITY_UNVERIFIED');
 need(env.GITHUB_EVENT_NAME==='issues'&&env.GITHUB_REF==='refs/heads/main'&&
  env.GITHUB_WORKFLOW_REF===repo+'/.github/workflows/pc-job.yml@refs/heads/main'&&
  String(env.GITHUB_RUN_ATTEMPT)==='1',
  'CONTROL_WORKFLOW_OR_EVENT_UNTRUSTED');
 need(env.GITHUB_ACTOR===owner&&
  event.sender?.login===owner&&event.sender?.id===ownerId&&
  event.issue?.user?.login===owner&&event.issue.user.id===ownerId,
  'CONTROL_OWNER_IDENTITY_UNVERIFIED');
 need(Number.isSafeInteger(event.issue?.number)&&event.issue.number>0&&
  !event.issue.pull_request&&
  (event.issue.title==='pc-job'||
   (event.repository.private===false&&
    exactPublicUpdatePostcheckTitle(event.issue.title,event.issue.body)))&&
  event.issue.labels?.some(x=>x.name==='pc-job'),
  'CONTROL_ISSUE_SCOPE_UNTRUSTED');
 need(event.action==='opened'||
  (event.action==='labeled'&&event.label?.name==='pc-job'),
  'CONTROL_EVENT_ACTION_UNTRUSTED');
 return Object.freeze({repository:repo,visibility:event.repository.private?'PRIVATE':'PUBLIC',
  ownerVerified:true,prCodeAllowed:false});
}

// Existing maintenance update emits one original, exact-titled A postcheck.
// Public owner transport admits only this derived title for a pinned A
// operation. Invalid JSON/shape is denied before any Controller worker runs.
export function exactPublicUpdatePostcheckTitle(title,body){
 if(typeof title!=='string'||typeof body!=='string'||
   Buffer.byteLength(body,'utf8')>16384)return false;
 let request;
 try{request=JSON.parse(body);}catch{return false;}
 if(!request||typeof request!=='object'||Array.isArray(request))return false;
 const id=request.requestId;
 if(typeof id!=='string')return false;
 const base=id.endsWith('-postcheck')?id.slice(0,-'-postcheck'.length):id;
 if(!/^pc-[a-z0-9][a-z0-9-]{7,75}$/.test(base))return false;
 return title==='PC Update '+base+' postcheck'&&
  ['core-status','source-audit','fear-greed-archive-status'].includes(request.operation)&&
  request.schema==='ZGMINI_PC_JOB_V1'&&
  request.sourceRepository==='ansqhd5774-Choi/zgmini';
}

// The public Issues transport may publish a status receipt, never the local
// Worker result, provenance inventory, installation paths or private DB details.
// Keep complete results on the operating PC; this is not a data publication API.
// Fixed W05 public verdict: never publish Cloudflare identifiers, OAuth, or raw results.
// #7716: expose only bounded diagnostic classifications, not version IDs,
// Check contents, URLs, credentials, accounts or arbitrary free text.
// A structural MATCH is not an authenticated source-to-deployment attestation.
export function projectW05BuildActivePublicDiagnostic(report){
 if(report?.operation!=='w05-cloudflare-build-active-parity-readonly')return null;
 const r=report.result;
 const outcomes=new Set(['MATCH','MISMATCH','UNKNOWN']);
 const reasons=new Set([
  'SOURCE_SHA_INVALID','CHECK_CARDINALITY_UNVERIFIED',
  'CHECK_PROVENANCE_UNVERIFIED','CHECK_NOT_SUCCESS',
  'CHECK_VERSION_UNVERIFIED','ACTIVE_DEPLOYMENT_UNVERIFIED',
  'ACTIVE_VERSION_OR_TRAFFIC_UNVERIFIED','READERS_NOT_CONFIGURED',
  'CHECK_HTTP_UNVERIFIED','CHECK_TRANSPORT_UNVERIFIED',
  'CLOUDFLARE_READ_UNVERIFIED','CF_SOURCE_CONTEXT_UNVERIFIED',
  'CF_EXISTING_OAUTH_UNVERIFIED','BUILDS_TRANSPORT_UNVERIFIED',
  'BUILDS_OAUTH_PERMISSION_UNVERIFIED','BUILDS_HTTP_UNVERIFIED',
  'BUILDS_JSON_UNVERIFIED','STRUCTURAL_CANDIDATE_ONLY'
 ]);
 const valid=report.status==='STATE_UNKNOWN'&&
  r?.status==='STATE_UNKNOWN'&&
  r?.code==='CF_BUILD_ACTIVE_VERSION_UNVERIFIED'&&
  r?.sourceShaVerified===false&&r?.operationalWrites===0&&
  outcomes.has(r?.comparisonOutcome)&&reasons.has(r?.verificationReason);
 return Object.freeze({
  status:valid?'UNVERIFIED':'UNKNOWN',
  comparisonOutcome:valid?r.comparisonOutcome:'UNKNOWN',
  verificationReason:valid?r.verificationReason:'UNVERIFIED',
  sourceShaAttested:false,
  operationalVersionParityAttested:false
 });
}
// The pinned historical build version is NOT an attestation of the current Main SHA.
export function projectW05CloudflarePublicVerdict(report){
 if(report?.operation!=='w05-cloudflare-deployment-readonly')return null;
 const r=report.result;
 const verified=report.status==='PASS'&&r?.status==='PASS'&&
  r?.code==='CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED'&&
  r?.deploymentIdentityVerified===true&&r?.domainVerified===true;
 return Object.freeze({
  activeDeployment:verified?'VERIFIED':'UNKNOWN',
  domainBinding:verified?'VERIFIED':'UNKNOWN',
  pinnedHistoricalBuildVersion:verified?
   (r.expectedBuildVersionActive===true?'ACTIVE':
    r.expectedBuildVersionActive===false?'NOT_ACTIVE':'UNKNOWN'):'UNKNOWN',
  currentMainSourceMatch:'UNKNOWN',
  cloudflareSourceShaAttested:false
 });
}

export function publicPcReportProjection(report){
 need(report?.schema==='ZGMINI_PC_RESULT_V1'&&
  typeof report.jobId==='string'&&
  /^run-[0-9]{1,20}-[0-9]{1,3}-seat-[1-6]$/.test(report.jobId),
  'PUBLIC_REPORT_SCOPE_UNVERIFIED');
 const safe=(value,pattern)=>typeof value==='string'&&pattern.test(value)?value:null;
   const status=report.operation===PUBLIC_READBACK_OPERATION&&report.status==='PARTIAL'?'PARTIAL':['PASS','FAIL','FAILED','BLOCKED','STATE_UNKNOWN','UNKNOWN','RECOVERY_REQUIRED','ROLLED_BACK'].includes(report.status)?
  report.status:'BLOCKED';
 // Share the typed diagnostic/evidence contract with the independent route.
 // Raw configuration, free text and credential-shaped values remain private.
 const code=publicTechnicalCode(report.code)??'PUBLIC_RESULT_CODE_REDACTED';
 // Engine reuse preserves the authenticated prior report rather than replaying the effect.
 let resultReport=report;
 // Reused envelopes may carry a minimal non-sensitive result object that
 // omits the original bounded W05 diagnostic. Prefer the authenticated prior
 // only when the request, operation, execution SHA and verdict are identical.
 if(report.reused===true&&report.reuseCode==='DUPLICATE_REUSED_NO_EXECUTION'&&
   report.prior?.requestId===report.requestId&&
   report.prior?.operation===report.operation&&
   report.prior?.actualExecutionSha===report.actualExecutionSha&&
   report.prior?.status===report.status&&report.prior?.code===report.code&&
   report.prior.result!==undefined)resultReport=report.prior;
 for(let depth=0;resultReport.result===undefined&&depth<16;depth++){
  const prior=resultReport.prior;
  if(resultReport.reused!==true||resultReport.reuseCode!=='DUPLICATE_REUSED_NO_EXECUTION'||
   !prior||prior.requestId!==report.requestId||prior.operation!==report.operation||
   prior.actualExecutionSha!==report.actualExecutionSha)break;
  resultReport=prior;
 }
 // Only this fixed operation may disclose its bounded failure stage.
 const native2782Failure=report.operation==='native-2782-private-evidence-readonly'&&
  report.status==='STATE_UNKNOWN'&&report.code==='NATIVE_2782_PRIVATE_DELIVERY_STOP'&&
  resultReport.result?.status===report.status&&resultReport.result?.code===report.code;
 const native2782Stage=native2782Failure&&[
  'COLLECT_NATIVE_EVIDENCE','NATIVE_SNAPSHOT_UNVERIFIED','NATIVE_PATH_UNVERIFIED',
  'NATIVE_FILE_READ_UNVERIFIED','NATIVE_INVENTORY_SHA256_UNVERIFIED','NATIVE_DOUBLE_READ_UNVERIFIED',
  'VERIFY_PRIVATE_REPOSITORY','PRIVATE_REPO_API_FAILED','PRIVATE_REPO_TIMEOUT','PRIVATE_REPO_CLI_UNAVAILABLE','PRIVATE_REPO_ACCESS_DENIED','PRIVATE_REPO_JSON_INVALID','PRIVATE_REPO_ID_MISMATCH','PRIVATE_REPO_OWNER_MISMATCH','PRIVATE_REPO_NAME_MISMATCH','PRIVATE_REPO_VISIBILITY_MISMATCH','PRIVATE_REPO_PUSH_DENIED','READ_PRIVATE_TARGET','CREATE_PRIVATE_TARGET','VERIFY_PRIVATE_READBACK'
 ].includes(resultReport.result.failedStage)?resultReport.result.failedStage:null;
 const evidenceInput=native2782Failure?Object.fromEntries(Object.entries(resultReport.result).filter(([k])=>k!=='failedStage')):resultReport.result;
 const evidence=evidenceInput!==undefined?projectTechnicalEvidence(evidenceInput):null;
 if(evidence&&native2782Failure){
  if(native2782Stage)evidence.value.failedStage=native2782Stage;
  else{evidence.returnContract.status='INCOMPLETE';evidence.returnContract.missingFields.push('/failedStage');}
 }
 if(evidence&&report.code&&!publicTechnicalCode(report.code)){
  evidence.returnContract.status='INCOMPLETE';evidence.returnContract.missingFields.push('/code');
 }
 return Object.freeze({
  ...projectTechnicalEvidence(Object.fromEntries(['controlRepository','controlSourceSha','sourceRepository','requestedSourceSha','sourceBranch',
   'exitCode','operationalWrites','providerCalls','d1Writes','protectedStateUnchanged','protectedBeforeSha256','protectedAfterSha256',
   'startedAt','finishedAt','reuseCode','reused','bodyDigest'].filter(k=>Object.hasOwn(report,k)).map(k=>[k,report[k]]))).value,
  schema:'ZGMINI_PC_RESULT_V1',jobId:report.jobId,
  requestId:safe(report.requestId,/^[a-z0-9][a-z0-9-]{7,79}$/),
  operation:safe(report.operation,/^[a-z0-9][a-z0-9-]{1,79}$/),
  seat:Number.isSafeInteger(report.seat)&&report.seat>=1&&report.seat<=6?
   report.seat:null,
  status,code,
  ...(report.code==='REQUEST_FIELDS'?{
   missingFields:publicJobLogEnvelope(report,true).missingFields,
   rejectedFields:publicJobLogEnvelope(report,true).rejectedFields
  }:{}),
  ...(evidence?{result:evidence.value,returnContract:evidence.returnContract}:{}),
  ...(native2782Stage?{failedStage:native2782Stage}:{}),
  ...Object.fromEntries(['lastPass','firstFail'].filter(k=>report[k]===null||publicTechnicalCode(report[k])).map(k=>[k,report[k]])),
  actualExecutionSha:safe(report.actualExecutionSha,/^[a-f0-9]{40}$/),
  ...(report.operation==='core-status'&&projectCoreSourcePublicSummary(report.result?.core?.nativeCore)?{nativeCore:projectCoreSourcePublicSummary(report.result.core.nativeCore)}:{}),
  ...(report.operation==='w05-cloudflare-deployment-readonly'?{cloudflareDeployment:projectW05CloudflarePublicVerdict(report)}:{}),
  ...(report.operation==='w05-cloudflare-build-active-parity-readonly'?{cloudflareBuildActive:projectW05BuildActivePublicDiagnostic(resultReport)}:{}),
  reportTransfer:{status:evidence?(evidence.returnContract.status==='COMPLETE'?'TECHNICAL_EVIDENCE':'INCOMPLETE'):'SUMMARY_ONLY',
   code:evidence?'STRUCTURED_TECHNICAL_RETURN':'PUBLIC_REPOSITORY_REDACTED',
   ...(evidence?{fullReportSha256:createHash('sha256').update(JSON.stringify(report)).digest('hex'),hashRepresentation:'COMPACT_JSON_UTF8'}:{})}
 });
}

export function validateRequest(request,policy){
 need(request&&typeof request==='object'&&!Array.isArray(request),'REQUEST_OBJECT');
 const keys=['schema','requestId','chatId','operation','sourceRepository','sourceBranch','sourceSha'];
 const extra=['preimageManifestPath','preimageManifestSha256'];
 const devExtra=['developmentManifestPath','developmentManifestSha256'];
 const corePublicationExtra=['coreCycleId','expectedNativeSourceSha'];
 const fscScoped=request.operation==='fsc-2535-isolated-probe';
 const fscExtra=fscScoped?['fscDate',...(Object.hasOwn(request,'fscHistory')?['fscHistory']:[])]:[];
 const readbackScoped=request.operation===PUBLIC_READBACK_OPERATION;
 need(!readbackScoped||(validPublicReadbackScope(request)&&request.sourceBranch==='main'),'PUBLIC_READBACK_SCOPE_INVALID');
 const devScoped=request.operation==='cline-development-proposal';
 const isolatedVerifyExtra=['allowedFiles','testFiles','proposal'];
 const isolatedVerifyScoped=request.operation==='cline-development-isolated-verify';
 const isolatedPublishExtra=['commitMessage','allowedFiles','testFiles','proposal'];
 const isolatedPublishScoped=request.operation==='cline-development-isolated-publish';
 const corePublicationScoped=request.operation==='core-publication-failure-readonly'&&
  Object.keys(request).length===keys.length+corePublicationExtra.length&&
  corePublicationExtra.every(k=>Object.hasOwn(request,k));
 const scoped=['writer-install-preimage-readonly','core-native-files-readonly'].includes(request.operation)&&
  Object.keys(request).length===keys.length+extra.length&&
  extra.every(k=>Object.hasOwn(request,k));
 // W04 PIT-04-08: one optional nonnegative page offset on the existing
 // allowlisted read-only R6 operation. All other request shapes stay fixed.
 const pit04=request.operation==='employment-r6-candidate-stage-readonly'&&
  Object.hasOwn(request,'pit04Offset');
 const pit0605=request.operation==='employment-r6-candidate-stage-readonly'&&
  Object.hasOwn(request,'pit0605Raw');
 const pit0408Private=request.operation==='employment-r6-candidate-stage-readonly'&&
  Object.hasOwn(request,'pit0408Private');
 if(!(!(pit04&&pit0605)&&!(pit0605&&pit0408Private)
  &&(!pit0408Private||(pit04&&request.pit04Offset===0))
  &&Object.keys(request).length===keys.length+(scoped?extra.length:0)+(devScoped?devExtra.length:0)
    +(readbackScoped?PUBLIC_READBACK_EXTRA.length:0)+(isolatedVerifyScoped?isolatedVerifyExtra.length:0)
    +(isolatedPublishScoped?isolatedPublishExtra.length:0)
    +(corePublicationScoped?corePublicationExtra.length:0)
    +(pit04?1:0)+(pit0605?1:0)+(pit0408Private?1:0)+fscExtra.length
  &&keys.every(k=>Object.hasOwn(request,k))
  &&(!devScoped||devExtra.every(k=>Object.hasOwn(request,k)))
  &&(!isolatedVerifyScoped||isolatedVerifyExtra.every(k=>Object.hasOwn(request,k)))
  &&(!isolatedPublishScoped||isolatedPublishExtra.every(k=>Object.hasOwn(request,k)))
  &&(!corePublicationScoped||corePublicationExtra.every(k=>Object.hasOwn(request,k)))
  &&Object.keys(request).every(k=>keys.includes(k)||(readbackScoped&&PUBLIC_READBACK_EXTRA.includes(k))||(scoped&&extra.includes(k))||(devScoped&&devExtra.includes(k))
    ||(isolatedVerifyScoped&&isolatedVerifyExtra.includes(k))
    ||(isolatedPublishScoped&&isolatedPublishExtra.includes(k))
    ||(corePublicationScoped&&corePublicationExtra.includes(k))
    ||(pit04&&k==='pit04Offset')||(pit0605&&k==='pit0605Raw')
    ||(pit0408Private&&k==='pit0408Private')||fscExtra.includes(k)))){
  const allowed=[...keys,...(scoped?extra:[]),...(devScoped?devExtra:[]),
   ...(readbackScoped?PUBLIC_READBACK_EXTRA:[]),...(isolatedVerifyScoped?isolatedVerifyExtra:[]),
   ...(isolatedPublishScoped?isolatedPublishExtra:[]),...(corePublicationScoped?corePublicationExtra:[]),
   ...(pit04?['pit04Offset']:[]),...(pit0605?['pit0605Raw']:[]),
   ...(pit0408Private?['pit0408Private']:[]),...fscExtra];
  const safeNames=names=>[...new Set(names)].filter(k=>/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(k)&&
   !/secret|token|password|credential|authorization|api.?key/i.test(k)).sort().slice(0,32);
  throw Object.assign(new Error('REQUEST_FIELDS'),{code:'REQUEST_FIELDS',
   missingFields:safeNames(allowed.filter(k=>!Object.hasOwn(request,k))),
   rejectedFields:safeNames(Object.keys(request).filter(k=>!allowed.includes(k)))});
 }

 if(fscScoped){
  need(fscApprovedBranch(request.sourceSha)!==null&&request.sourceBranch===fscApprovedBranch(request.sourceSha),'FSC_SOURCE_BRANCH');
  bindFscProbe({sourceSha:request.sourceSha,date:request.fscDate,...(Object.hasOwn(request,'fscHistory')?{history:request.fscHistory}:{})});
 }
 if(corePublicationScoped){
  need(typeof request.coreCycleId==='string'&&
   /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(request.coreCycleId),
   'CORE_PUBLICATION_CYCLE_ID');
  need(typeof request.expectedNativeSourceSha==='string'&&
   /^[a-f0-9]{40}$/.test(request.expectedNativeSourceSha),
   'CORE_PUBLICATION_SOURCE_SHA');
 }
 if(pit04)need(Number.isSafeInteger(request.pit04Offset)&&request.pit04Offset>=0
   &&request.pit04Offset<=50000,'PIT04_OFFSET_INVALID');
 if(pit0605)need(request.pit0605Raw===true,'PIT0605_FLAG_INVALID');
 if(pit0408Private)need(request.pit0408Private===true,'PIT0408_PRIVATE_FLAG_INVALID');
 if(request.operation==='core-native-files-readonly')need(scoped,'REQUEST_FIELDS');
 if(scoped){
  need(typeof request.preimageManifestPath==='string'&&
   /^approvals\/writer-preimage\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(request.preimageManifestPath),
   'PREIMAGE_MANIFEST_PATH');
  need(typeof request.preimageManifestSha256==='string'&&
   /^[0-9a-f]{64}$/.test(request.preimageManifestSha256),
   'PREIMAGE_MANIFEST_SHA');
 }
 if(devScoped){
  need(typeof request.developmentManifestPath==='string'&&
   request.developmentManifestPath===
    'approvals/cline-development/'+request.requestId+'.json',
   'DEV_INTAKE_MANIFEST_PATH');
  need(typeof request.developmentManifestSha256==='string'&&
   /^[a-f0-9]{64}$/.test(request.developmentManifestSha256),
   'DEV_INTAKE_MANIFEST_SHA');
  need(typeof request.sourceBranch==='string'&&
   /^codex\/[A-Za-z0-9_.-]+$/.test(request.sourceBranch)&&
   !request.sourceBranch.includes('..')&&
   !request.sourceBranch.startsWith('codex/.')&&
   !request.sourceBranch.endsWith('.')&&
   !request.sourceBranch.endsWith('.lock'),
   'DEV_INTAKE_SOURCE');
 }
 if(isolatedVerifyScoped){
  const v=validateIsolatedVerifyRequest({
   schema:'ZGMINI_CLINE_ISOLATED_VERIFY_V1',
   requestId:request.requestId,
   sourceRepository:request.sourceRepository,
   sourceSha:request.sourceSha,
   targetBranch:request.sourceBranch,
   allowedFiles:request.allowedFiles,
   testFiles:request.testFiles,
   proposal:request.proposal
  });
  need(v.status==='REQUEST_VALID',v.code);
 }
 if(isolatedPublishScoped){
  const v=validateIsolatedPublishRequest({
   schema:'ZGMINI_CLINE_ISOLATED_PUBLISH_V1',
   requestId:request.requestId,
   sourceRepository:request.sourceRepository,
   sourceSha:request.sourceSha,
   targetBranch:request.sourceBranch,
   commitMessage:request.commitMessage,
   allowedFiles:request.allowedFiles,
   testFiles:request.testFiles,
   proposal:request.proposal
  });
  need(v.status==='REQUEST_VALID',v.code);
 }
 need(request.schema==='ZGMINI_PC_JOB_V1','REQUEST_SCHEMA');
 need(/^[a-z0-9][a-z0-9-]{7,79}$/.test(request.requestId),'REQUEST_ID');
 need(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(request.chatId),'CHAT_ID');
 need(Object.hasOwn(policy.operations,request.operation),'OPERATION_NOT_ALLOWED');
 need(request.sourceRepository===policy.sourceRepository,'SOURCE_REPOSITORY');
 need(typeof request.sourceBranch==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_./-]{0,159}$/.test(request.sourceBranch)&&!request.sourceBranch.includes('..')&&!request.sourceBranch.endsWith('.lock'),'SOURCE_BRANCH');
 if(/^commodities-2727-isolated-probe-(?:0[0-9]|1[012])$/.test(request.operation)){
  need(request.sourceBranch==='feat/2727-commodities-v11-redesign-20261225'&&request.sourceSha==='77fdacfbac5e3935d667bb084802f5d2f7fce604','COMMODITIES_PROBE_CONTRACT');
 }
 if(request.operation==='core8-2490-isolated-probe'){
  need(request.sourceBranch==='feat/2490-us-fund-flows-core8-20261222'&&request.sourceSha===CORE8_PROBE_SOURCE,'CORE8_PROBE_CONTRACT');
 }
 need(/^[a-f0-9]{40}$/.test(request.sourceSha),'SOURCE_SHA');return request;
}
export function under(root,relative){const resolved=path.resolve(root,relative);need(resolved.startsWith(path.resolve(root)+path.sep),'PATH_OUTSIDE_JOB');return resolved;}
export function writeJson(file,value){
 const tmp=file+'.'+crypto.randomUUID()+'.tmp';
 let created=false,ioPhase='TEMP_WRITE';
 try{
  fs.writeFileSync(tmp,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  created=true;
  ioPhase='ATOMIC_RENAME';
  fs.renameSync(tmp,file);
 }catch(error){
  // Never leave owned temporary files after a failed Windows rename.
  // Keep the original error; never remove an existing destination/foreign tmp.
  if(created){try{fs.unlinkSync(tmp);}catch{}}
  if(error&&typeof error==='object')error.zgminiIoPhase=ioPhase;
  throw error;
 }
}
// A transient heartbeat write failure must not terminate all Runner seats.
// Only the Supervisor uses this wrapper; lease/ledger writes remain strict.
export function createSupervisorStatusWriter({write=writeJson,
 report=value=>process.stderr.write(JSON.stringify(value)+'\n')}={}){
 let reported=false;
 return (file,value)=>{
  try{write(file,value);reported=false;return true;}
  catch(error){
   if(!['EACCES','EPERM','EBUSY'].includes(error?.code))throw error;
   if(!reported){
    reported=true;
    report({code:'SUPERVISOR_HEARTBEAT_WRITE_BLOCKED',ioCode:error.code,
     ioPhase:['TEMP_WRITE','ATOMIC_RENAME'].includes(error.zgminiIoPhase)
      ?error.zgminiIoPhase:'UNKNOWN',
     heartbeatUpdated:false});
   }
   // Do not synthesize a fresh heartbeat or relax the installer's freshness
   // check. The next normal tick may publish again; no job is replayed.
   return false;
  }
 };
}
export function errorCode(error){return /^[A-Z0-9_]{1,100}$/.test(error?.code??'')?error.code:'INTERNAL_EXECUTION_ERROR';}
export async function readAllPages(readPage,{maxPages=100}={}){
 const out=[];
 for(let page=1;page<=maxPages;page++){
  const rows=await readPage(page);need(Array.isArray(rows),'PAGINATION_RESPONSE_INVALID');out.push(...rows);
  if(rows.length<100)return out;
 }
 need(false,'PAGINATION_INCOMPLETE');
}
/**
 * Preserve private operational diagnostics on the legacy private path.
 * Public (or unverifiable) visibility must never stream the raw worker report
 * into publicly readable GitHub Actions logs. This is a log projection only;
 * the original receipt remains available to the protected local ledger.
 */
const PUBLIC_SAFE_ENTRY_CODES=new Set([
 'INTERNAL_EXECUTION_ERROR','CONTROLLER_POLICY_UNAVAILABLE',
 'CONTROLLER_HOST_MANIFEST_UNAVAILABLE','CONTROLLER_SOURCE_DRIFT',
 'SUPERVISOR_OWNERSHIP_UNVERIFIED','SUPERVISOR_OWNERSHIP_LOST',
 'CONTROL_REPOSITORY_MISMATCH','CONTROL_REPOSITORY_IDENTITY_UNVERIFIED',
 'CONTROL_WORKFLOW_OR_EVENT_UNTRUSTED','CONTROL_OWNER_IDENTITY_UNVERIFIED',
 'CONTROL_ISSUE_SCOPE_UNTRUSTED','CONTROL_EVENT_ACTION_UNTRUSTED',
 'ACTOR_NOT_ALLOWED','REQUEST_OBJECT','REQUEST_FIELDS','REQUEST_SCHEMA',
 'REQUEST_ID','CHAT_ID','OPERATION_NOT_ALLOWED','SOURCE_REPOSITORY',
 'SOURCE_BRANCH','SOURCE_SHA','PUBLIC_A_ONLY_POLICY_UNVERIFIED',
 'A_READONLY_EFFECT_NOT_ALLOWED','PREIMAGE_STAGE_SOURCE_NOT_ATTESTED',
 'DEV_STAGE_SOURCE_NOT_ATTESTED','DEV_APPROVAL_STAGE_UNVERIFIED',
 'CONTROLLER_IMPORT_MISSING','CONTROLLER_IMPORT_SYNTAX_ERROR'
]);
const PUBLIC_SAFE_ENTRY_STAGES=new Set([
 'EVENT_READ','POLICY_READ','POLICY_VALIDATE','HOST_MANIFEST_READ',
 'HOST_MANIFEST_VALIDATE','CONTROLLER_SOURCE_VERIFY','SUPERVISOR_OWNERSHIP',
 'EVENT_ATTESTATION','ACTOR_POLICY','REQUEST_BODY','REQUEST_VALIDATE',
 'PUBLIC_OPERATION_POLICY','A_EFFECT_GUARD','PREIMAGE_STAGE_IMPORT',
 'DEV_APPROVAL_STAGE_IMPORT','ENGINE_IMPORT','ENGINE_EXECUTION',
 'RESULT_POINTER_WRITE','RESULT_LOG_PROJECTION'
]);
export function publicJobLogEnvelope(report,repositoryPrivate){
 if(repositoryPrivate===true){
  if(report?.code!=='REQUEST_FIELDS')return report;
  const safe=names=>Array.isArray(names)?[...new Set(names.filter(k=>typeof k==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(k)&&!/secret|token|password|credential|authorization|api.?key/i.test(k)))].sort().slice(0,32):[];
  return {...report,missingFields:safe(report.missingFields),rejectedFields:safe(report.rejectedFields)};
 }
 const status=['PASS','FAIL','BLOCKED','STATE_UNKNOWN'].includes(report?.status)
   ?report.status:'BLOCKED';
 const code=PUBLIC_SAFE_ENTRY_CODES.has(report?.code)?report.code:'PUBLIC_LOCAL_RESULT_REDACTED';
 const firstFail=PUBLIC_SAFE_ENTRY_STAGES.has(report?.firstFail)?report.firstFail:null;
 return Object.freeze({status,code,...(firstFail?{firstFail}:{})});
}

// Fixed reads whose result does not attest shared scheduled-task integrity.
const COMMON_PROTECTED_TASKS=Object.freeze({
 'core-status':['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'],
 'inflation-core-lock-observation-readonly':['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'],
 'shared-resource-release-readonly':['ZGMINI-PC-Local-Core'],
 'fear-greed-archive-status':['ZGMINI-PC-Local-Core'],
 'writer-install-preimage-readonly':['ZGMINI-PC-Local-Core'],
 'r17-268-postcancel-readonly':['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'],
 'release-calendar-runtime-readonly':['ZGMINI-PC-Local-Core'],
 'asset-r10-source-readonly':['ZGMINI-PC-Local-Core'],
 'failure-proof':['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'],
 'timeout-proof':['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'],
 'core-conflict-proof':['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea'],
});

// A read-only operation attests only the fixed scheduler tasks it actually
// consumes. Unrelated Core/Korea task changes must not fail independent reads.
export function commonProtectionTasks(policy,operation){
 if(policy?.mutationsEnabled!==false||policy?.operations?.[operation]?.grade!=='A')
  return Object.freeze(['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea']);
 return COMMON_PROTECTED_TASKS[operation]??Object.freeze([]);
}
export function skipsCommonProtection(policy,operation){
 return policy?.mutationsEnabled===false&&policy?.operations?.[operation]?.grade==='A'&&
  commonProtectionTasks(policy,operation).length===0;
}
