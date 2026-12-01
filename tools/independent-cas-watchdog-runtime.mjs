import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {processIndependentCasReadOnly} from './independent-cas-readonly-dispatch.mjs';
import {observeLocalCas} from './independent-cas-local-observation.mjs';
import {observeIndependentControllerB,controllerBObservationResult} from './independent-controller-b-observation.mjs';
import {observeIndependentWriter,formatWriterReceipt,observeIndependentWriterBundleRefresh,formatWriterBundleRefreshReceipt,validWriterBundleRefreshObservation} from './independent-cas-writer-observation.mjs';
import {verifyIndependentCasBundle,independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {inspectInstalledBytes} from './independent-cas-installed-bytes.mjs';
import {planIndependentRecovery} from './independent-cas-contract.mjs';
import {recordIndependentIncident} from './independent-cas-receipt-store.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control',REPO_ID=1442936296;
const OWNER='ansqhd5774-Choi',OWNER_ID=327938088;
const TITLE='pc-independent-cas-readonly';
const WATCHDOG_SCOPE='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1';
const POLICY_SCHEMA='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1';
const control='E:/ZGmini/automation/pc-control';
const maintenance='E:/ZGmini/automation/pc-maintenance';
const home='E:/ZGmini/automation/pc-watchdog';
const gh='C:/Program Files/GitHub CLI/gh.exe';
const safe=(status,code)=>({status,code,executionAuthorized:false});
const POLICY_KEYS=Object.freeze(['schema','scope','enabled','repository','repositoryId','ownerId','bundleManifest','bundleManifestSha256','receiptPathAclSha256']);
function validInstalledPolicy(installed){
 const policy=installed?.independentCasPolicy;
 return installed?.scope===WATCHDOG_SCOPE&&
  /^[a-f0-9]{64}$/.test(installed?.sha256??'')&&
  /^[a-f0-9]{64}$/.test(installed?.startupSha256??'')&&
  /^[a-f0-9]{64}$/.test(installed?.priorStartupSha256??'')&&
  /^[a-f0-9]{40}$/.test(installed?.approvedTargetSourceSha??'')&&
  installed?.standby?.mode==='ACTIVE_1_STANDBY_2'&&installed?.standby?.approved===true&&
  policy!==null&&typeof policy==='object'&&!Array.isArray(policy)&&
  Object.keys(policy).length===POLICY_KEYS.length&&POLICY_KEYS.every(k=>Object.hasOwn(policy,k))&&
  policy.schema===POLICY_SCHEMA&&policy.scope==='INDEPENDENT_CAS_READONLY_V1'&&
  policy.enabled===true&&policy.repository===REPO&&policy.repositoryId===REPO_ID&&
  policy.ownerId===OWNER_ID&&policy.bundleManifest!==null&&
  typeof policy.bundleManifest==='object'&&!Array.isArray(policy.bundleManifest)&&
  Object.keys(policy.bundleManifest).length===2&&
  Object.hasOwn(policy.bundleManifest,'schema')&&Object.hasOwn(policy.bundleManifest,'files')&&
  policy.bundleManifest.schema==='ZGMINI_INDEPENDENT_CAS_BUNDLE_V1'&&
  Array.isArray(policy.bundleManifest.files)&&
  policy.bundleManifest.files.length===independentCasFiles.length&&
  policy.bundleManifest.files.every((entry,i)=>entry!==null&&typeof entry==='object'&&
   !Array.isArray(entry)&&Object.keys(entry).length===2&&
   Object.hasOwn(entry,'path')&&Object.hasOwn(entry,'sha256')&&
   entry.path===independentCasFiles[i]&&/^[a-f0-9]{64}$/.test(entry.sha256??''))&&
  /^[a-f0-9]{64}$/.test(policy.bundleManifestSha256??'')&&
  /^[a-f0-9]{64}$/.test(policy.receiptPathAclSha256??'')&&
  createHash('sha256').update(Buffer.from(JSON.stringify(policy.bundleManifest))).digest('hex')===policy.bundleManifestSha256;
}
function ghJson(args,run=execFileSync){
 const raw=run(gh,['api',...args],{encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:2*1024*1024});
 if(typeof raw!=='string'||Buffer.byteLength(raw)>2*1024*1024)throw Error('GITHUB_RESPONSE_INVALID');
 return JSON.parse(raw);
}
export function readAuthenticatedIndependentCasRequest({run=execFileSync}={}){
 try{
  const viewer=ghJson(['user'],run);
  const repo=ghJson(['repos/'+REPO],run);
  if(viewer?.id!==OWNER_ID||viewer?.login!==OWNER||
     repo?.id!==REPO_ID||repo?.full_name!==REPO||repo?.owner?.id!==OWNER_ID||repo?.private!==false)
   return {status:'BLOCKED',code:'GITHUB_READER_IDENTITY_MISMATCH',executionAuthorized:false};
  const pages=ghJson(['--paginate','--slurp','repos/'+REPO+'/issues?state=open&per_page=100'],run);
  if(!Array.isArray(pages)||!pages.every(page=>Array.isArray(page))||pages.length>10)
   return {status:'BLOCKED',code:'GITHUB_ISSUE_INVENTORY_INCOMPLETE',executionAuthorized:false};
  const issues=pages.flat();
  if(issues.length>1000)return {status:'BLOCKED',code:'GITHUB_ISSUE_INVENTORY_INCOMPLETE',executionAuthorized:false};
  const matches=issues.filter(x=>x?.title===TITLE&&!x.pull_request);
  if(matches.length===0)return {status:'IDLE',code:'NO_REQUEST',executionAuthorized:false};
  if(matches.length!==1)return {status:'BLOCKED',code:'MULTIPLE_REQUESTS',executionAuthorized:false};
  const issue=matches[0];
  if(issue?.user?.id!==OWNER_ID||issue?.user?.login!==OWNER||issue?.state!=='open'||
     !Number.isSafeInteger(issue.number)||typeof issue.body!=='string')
   return {status:'BLOCKED',code:'GITHUB_ISSUE_IDENTITY_MISMATCH',executionAuthorized:false};
  return {status:'ADMITTED',repository:{id:repo.id,full_name:repo.full_name,private:repo.private},
   issues:[issue],readerVerified:true,executionAuthorized:false};
 }catch{return {status:'UNKNOWN',code:'GITHUB_READER_UNAVAILABLE',executionAuthorized:false};}
}
const RECEIPT_TRUSTED_PATHS=Object.freeze([
 'E:/ZGmini','E:/ZGmini/automation','E:/ZGmini/automation/pc-watchdog',
 'E:/ZGmini/automation/pc-watchdog/independent-cas-receipts'
]);
export function readTrustedReceiptAclDigest({run=execFileSync}={}){
 try{
  const script=String.raw`$ErrorActionPreference='Stop'
Import-Module 'C:/Windows/System32/WindowsPowerShell/v1.0/Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1' -ErrorAction Stop
$paths=@('E:/ZGmini','E:/ZGmini/automation','E:/ZGmini/automation/pc-watchdog','E:/ZGmini/automation/pc-watchdog/independent-cas-receipts')
$rows=@(foreach($p in $paths){
  $item=Get-Item -LiteralPath $p -Force
  if(-not $item.PSIsContainer -or (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0)){ throw 'RECEIPT_PATH_REPARSE_POINT' }
  $acl=Get-Acl -LiteralPath $p
  [pscustomobject]@{path=$p;sddl=$acl.GetSecurityDescriptorSddlForm(([Security.AccessControl.AccessControlSections]::Access -bor [Security.AccessControl.AccessControlSections]::Owner -bor [Security.AccessControl.AccessControlSections]::Group))}
})
ConvertTo-Json -InputObject $rows -Compress`;
  const raw=run('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',
   ['-NoProfile','-NonInteractive','-Command',script],
   {encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:32768,stdio:['ignore','pipe','ignore']});
  if(typeof raw!=='string'||Buffer.byteLength(raw)>32768)return {status:'UNKNOWN',code:'RECEIPT_ACL_READ_INVALID'};
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length!==RECEIPT_TRUSTED_PATHS.length)return {status:'UNKNOWN',code:'RECEIPT_ACL_CHAIN_INCOMPLETE'};
  const canonical=[];
  for(let i=0;i<rows.length;i++){
   const row=rows[i];
   if(row?.path!==RECEIPT_TRUSTED_PATHS[i]||typeof row.sddl!=='string'||
      row.sddl.length<20||row.sddl.length>8192||/[\r\n\0]/.test(row.sddl))
    return {status:'UNKNOWN',code:'RECEIPT_ACL_CHAIN_INVALID'};
   canonical.push({path:row.path,sddl:row.sddl});
  }
  return {status:'OBSERVED',code:'RECEIPT_ACL_CHAIN_OBSERVED',
   sha256:createHash('sha256').update(Buffer.from(JSON.stringify(canonical))).digest('hex')};
 }catch{return {status:'UNKNOWN',code:'RECEIPT_ACL_READ_UNAVAILABLE'};}
}
export function trustedReceiptDirectory(policy,{run=execFileSync,io=fs,readAcl=readTrustedReceiptAclDigest}={}){
 const acl=readAcl({run});
 if(acl?.status!=='OBSERVED'||acl.sha256!==policy?.receiptPathAclSha256)
  throw Error('RECEIPT_ACL_PIN_MISMATCH');
 const directory=RECEIPT_TRUSTED_PATHS.at(-1);
 for(const target of RECEIPT_TRUSTED_PATHS){
  const st=io.lstatSync(target);
  if(!st.isDirectory()||st.isSymbolicLink())throw Error('RECEIPT_DIRECTORY_UNTRUSTED');
 }
 return directory;
}
export async function observeWriterWithCas({request,identity,observeCas,observeWriter=observeIndependentWriter}={}){
 const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_PREIMAGE_PRE_CAS_UNVERIFIED');
 const result=await observeWriter();
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_PREIMAGE_POST_CAS_UNVERIFIED');
 return result;
}
export function publishIndependentWriterReceipt(result,{run=execFileSync}={}){
 const receipt=result?.receipt;
 const body=validWriterBundleRefreshObservation(receipt?.observation)?formatWriterBundleRefreshReceipt(receipt):formatWriterReceipt(receipt);
 if(!body)return 'NOT_APPLICABLE';
 try{
  const endpoint='repos/'+REPO+'/issues/'+receipt.issueNumber+'/comments';
  const pages=ghJson(['--paginate','--slurp',endpoint+'?per_page=100'],run);
  if(!Array.isArray(pages)||pages.length>10||!pages.every(Array.isArray))return 'UNVERIFIED';
  const marker=validWriterBundleRefreshObservation(receipt.observation)?'<!-- zgmini-independent-writer-refresh:'+receipt.requestId+' -->':'<!-- zgmini-independent-writer:'+receipt.requestId+' -->';
  if(pages.flat().some(c=>c?.user?.id===OWNER_ID&&typeof c.body==='string'&&c.body.includes(marker)))return 'EXISTING';
  const sent=ghJson([endpoint,'--method','POST','-f','body='+body],run);
  return Number.isSafeInteger(sent?.id)&&sent.id>0?'POSTED':'UNVERIFIED';
 }catch{return 'UNVERIFIED';}
}
export async function observeWriterBundleRefreshWithCas({request,identity,policy,readAcl,observeCas,observeBundle=observeIndependentWriterBundleRefresh}={}){
 const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_BUNDLE_REFRESH_PRE_CAS_UNVERIFIED');
 const result=await observeBundle({root:control,policy,readAcl});
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_BUNDLE_REFRESH_POST_CAS_UNVERIFIED');
 return result;
}

const CANDIDATE_ISSUE_URL='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751';
const CANDIDATE_REQUIRED_CI=Object.freeze([
 'Independent CAS Source Tests','Independent CAS Main Intake Regression'
]);
const CANDIDATE_MARKER=/^<!-- independent-cas-candidate:([a-f0-9]{64}) -->$/m;
const PREFLIGHT_MARKER=/^<!-- independent-cas-candidate-preflight:([a-f0-9]{64}) -->$/m;
const CANDIDATE_APPROVE_PREFIX='APPROVE_STANDING_POLICY ';
const CANDIDATE_REVOKE_PREFIX='REVOKE_STANDING_POLICY ';
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const UUID_V4=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const resolvedCandidateEvidence=new WeakSet();
const verifiedCandidateCiEvidence=new WeakSet();
const readyInstallTransitions=new WeakSet();
const standingPolicyActivationSnapshots=new WeakSet();
const standingPolicyInstallPlans=new WeakSet();
const liveStandingPolicyActivationSnapshots=new WeakSet();
const candidateBlock=(status,code,extra={})=>Object.freeze({
 status,code,executionAuthorized:false,installationAuthorized:false,...extra
});
function commentPayload(comment){
 if(typeof comment?.body!=='string')return null;
 const start=comment.body.indexOf('{'),end=comment.body.lastIndexOf('}');
 if(start<0||end<start)return null;
 try{return JSON.parse(comment.body.slice(start,end+1));}catch{return null;}
}
export function candidatePreflightRequestId(candidateId){
 if(!SHA64.test(candidateId??''))return null;
 const chars=candidateId.slice(0,32).split('');
 chars[12]='4';
 chars[16]=((parseInt(chars[16],16)&3)|8).toString(16);
 const hex=chars.join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
/**
 * Resolves authoritative bot Candidate/Preflight comments and the latest
 * Owner approval/revocation for one exact current Main SHA. The admission
 * evaluator is injected so this resolver remains pure and easy to test.
 */
export function resolveStandingPolicyCandidateEvidence({
 comments,mainSha,now=Date.now(),evaluateAdmission
}={}){
 if(!Array.isArray(comments)||comments.length>1000||!SHA40.test(mainSha??'')||
  !Number.isFinite(now)||typeof evaluateAdmission!=='function')
  return candidateBlock('BLOCKED','CANDIDATE_EVIDENCE_INPUT_INVALID');
 const trusted=c=>c?.issue_url===CANDIDATE_ISSUE_URL&&c.user?.login==='github-actions[bot]'&&
  Number.isSafeInteger(c.id)&&c.id>0&&Number.isFinite(Date.parse(c.created_at));
 const candidateRows=[];
 for(const c of comments){
  if(!trusted(c))continue;
  const marker=c.body?.match(CANDIDATE_MARKER);
  if(!marker)continue;
  const payload=commentPayload(c);
  if(payload?.schema==='ZGMINI_INDEPENDENT_CAS_RELEASE_CANDIDATE_V1'&&
   payload.mainCommitSha===mainSha){
   if(payload.candidateId!==marker[1])return candidateBlock('BLOCKED','CANDIDATE_MARKER_ID_MISMATCH');
   candidateRows.push({comment:c,candidate:payload});
  }
 }
 if(candidateRows.length===0){
  const untrusted=comments.some(c=>typeof c?.body==='string'&&c.body.includes(mainSha)&&
   c.body.includes('independent-cas-candidate:'));
  return candidateBlock(untrusted?'REVIEW_REQUIRED':'CANDIDATE_NOT_FOUND',
   untrusted?'CANDIDATE_SOURCE_OR_AUTHOR_UNTRUSTED':'EXACT_MAIN_CANDIDATE_NOT_FOUND');
 }
 if(candidateRows.length!==1)return candidateBlock('BLOCKED','CANDIDATE_COMMENT_DUPLICATE');
 const {comment:candidateComment,candidate}=candidateRows[0];
 if(!SHA64.test(candidate.candidateId??'')||candidate.repository!=='ansqhd5774-Choi/zgmini-pc-control'||
  candidate.repositoryId!==1442936296||candidate.mainCommitSha!==mainSha||
  candidate.executionAuthorized!==false||candidate.installationAuthorized!==false||
  candidate.approvalState!=='NOT_APPROVED'||candidate.candidateOnly!==true||
  !Array.isArray(candidate.changedPaths))
  return candidateBlock('REVIEW_REQUIRED','CANDIDATE_CONTRACT_INVALID');
 const allowedRuntimePaths=new Set(independentCasFiles);
 const sortedChanged=[...candidate.changedPaths].sort();
 const validRuntimeOnlyChange=sortedChanged.length>0&&
  new Set(sortedChanged).size===sortedChanged.length&&
  sortedChanged.every(p=>allowedRuntimePaths.has(p))&&
  Array.isArray(candidate.runtimePaths)&&candidate.runtimePaths.length===sortedChanged.length&&
  candidate.runtimePaths.every((p,i)=>p===sortedChanged[i])&&
  Array.isArray(candidate.protectedPaths)&&candidate.protectedPaths.length===0&&
  Array.isArray(candidate.outOfScopePaths)&&candidate.outOfScopePaths.length===0&&
  candidate.classification==='WITHIN_STANDING_POLICY_SCOPE'&&
  candidate.classificationReason==='FIXED_RUNTIME_BUNDLE_PATHS_ONLY';
 if(!validRuntimeOnlyChange)
  return candidateBlock('REVIEW_REQUIRED','CANDIDATE_OUT_OF_SCOPE_PATH_CHANGE',{
   candidateId:candidate.candidateId,classification:candidate.classification??'UNKNOWN',
   classificationReason:candidate.classificationReason??'UNKNOWN',
   outOfScopePaths:Array.isArray(candidate.outOfScopePaths)?candidate.outOfScopePaths:[],
   protectedPaths:Array.isArray(candidate.protectedPaths)?candidate.protectedPaths:[]
  });
 const policyDigest=candidate.policyDigest;
 if(!SHA64.test(policyDigest??''))return candidateBlock('BLOCKED','CANDIDATE_POLICY_DIGEST_INVALID');
 const ownerActions=comments.filter(c=>c?.issue_url===CANDIDATE_ISSUE_URL&&
  c.user?.login==='ansqhd5774-Choi'&&c.user?.id===327938088&&
  (c.body===CANDIDATE_APPROVE_PREFIX+policyDigest||c.body===CANDIDATE_REVOKE_PREFIX+policyDigest)&&
  Number.isSafeInteger(c.id)&&c.id>0&&Number.isFinite(Date.parse(c.created_at)))
  .sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)||a.id-b.id);
 const ownerApproval=ownerActions.at(-1);
 if(ownerApproval?.body!==CANDIDATE_APPROVE_PREFIX+policyDigest)
  return candidateBlock('STANDING_POLICY_APPROVAL_REQUIRED',
   ownerApproval?.body===CANDIDATE_REVOKE_PREFIX+policyDigest?'STANDING_POLICY_REVOKED':'EXPLICIT_OWNER_POLICY_APPROVAL_REQUIRED',
   {candidateId:candidate.candidateId,mainCommitSha:mainSha,candidatePolicyDigest:policyDigest});
 const marker='<!-- independent-cas-candidate-preflight:'+candidate.candidateId+' -->';
 const preflightRows=comments.filter(c=>trusted(c)&&typeof c.body==='string'&&c.body.includes(marker));
 if(preflightRows.length===0)return candidateBlock('PREFLIGHT_REQUIRED','CANDIDATE_PREFLIGHT_RECEIPT_NOT_FOUND',
  {candidateId:candidate.candidateId});
 if(preflightRows.length!==1)return candidateBlock('BLOCKED','CANDIDATE_PREFLIGHT_RECEIPT_DUPLICATE',
  {candidateId:candidate.candidateId});
 const preflightComment=preflightRows[0],wrapper=commentPayload(preflightComment);
 if(!wrapper||Object.keys(wrapper).length!==2||wrapper.candidateId!==candidate.candidateId||
  !wrapper.preflightReceipt||typeof wrapper.preflightReceipt!=='object'||Array.isArray(wrapper.preflightReceipt))
  return candidateBlock('BLOCKED','CANDIDATE_PREFLIGHT_RECEIPT_WRAPPER_INVALID');
 const receipt=wrapper.preflightReceipt,expectedRequestId=candidatePreflightRequestId(candidate.candidateId);
 const receiptAt=Date.parse(receipt.observedAtUtc??''),approvalAt=Date.parse(ownerApproval.created_at);
 if(receipt.schema!=='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1'||receipt.status!=='PASS'||
  receipt.issueNumber!==4751||!expectedRequestId||receipt.requestId!==expectedRequestId||
  !Number.isFinite(receiptAt)||!Number.isFinite(approvalAt)||approvalAt>receiptAt||
  Date.parse(candidateComment.created_at)>receiptAt||receiptAt>Date.parse(preflightComment.created_at)||
  Date.parse(preflightComment.created_at)>now)
  return candidateBlock('PREFLIGHT_RECEIPT_INVALID','PREFLIGHT_OR_APPROVAL_CHRONOLOGY_INVALID',
   {candidateId:candidate.candidateId});
 let decision;
 try{
  decision=evaluateAdmission({candidate,preflightReceipt:receipt,
   preflightReceiptCreatedAt:receipt.observedAtUtc,approvalComment:ownerApproval,now});
 }catch{return candidateBlock('BLOCKED','CANDIDATE_PREFLIGHT_EVALUATION_FAILED');}
 if(decision?.status!=='POLICY_ADMITTED'||decision.admitted!==true||
  decision.executionAuthorized!==false||decision.installationAuthorized!==false||
  decision.candidateId!==candidate.candidateId||decision.mainCommitSha!==mainSha||
  decision.policyDigest!==policyDigest||decision.preflightRequestId!==receipt.requestId||
  decision.runnerName!==receipt.runnerName)
  return candidateBlock(decision?.status??'BLOCKED',decision?.reason??'CANDIDATE_POLICY_NOT_ADMITTED',
   {candidateId:candidate.candidateId,decision});
 const resolved=Object.freeze({
  status:'POLICY_ADMITTED',code:'STANDING_POLICY_AND_FRESH_PREFLIGHT_VERIFIED',
  candidate,preflightReceipt:receipt,decision,ownerApproval,candidateComment:candidateComment,
  preflightComment,executionAuthorized:false,installationAuthorized:false
 });
 resolvedCandidateEvidence.add(resolved);
 return resolved;
}
/** Rechecks that both required CI runs still identify this exact Main SHA. */
export function validateStandingPolicyCandidateCi({candidate,runs,currentMainSha}={}){
 if(!candidate||!Array.isArray(runs)||runs.length>20||candidate.mainCommitSha!==currentMainSha||
  !SHA40.test(currentMainSha??'')||!Array.isArray(candidate.requiredCi)||
  candidate.requiredCi.length!==CANDIDATE_REQUIRED_CI.length)
  return candidateBlock('BLOCKED','CANDIDATE_CI_INPUT_INVALID');
 const verified=[];
 for(let i=0;i<CANDIDATE_REQUIRED_CI.length;i++){
  const ci=candidate.requiredCi[i],name=CANDIDATE_REQUIRED_CI[i];
  if(ci?.name!==name||!Number.isSafeInteger(ci.runId)||ci.runId<1||
   !Number.isSafeInteger(ci.runAttempt)||ci.runAttempt<1)
   return candidateBlock('BLOCKED','CANDIDATE_REQUIRED_CI_CONTRACT_INVALID',{workflow:name});
  const matches=runs.filter(r=>r?.id===ci.runId);
  if(matches.length!==1)return candidateBlock('BLOCKED','CANDIDATE_REQUIRED_CI_RUN_MISSING',{workflow:name});
  const r=matches[0];
  if(r.name!==name||r.run_attempt!==ci.runAttempt||r.head_sha!==currentMainSha||
   r.head_branch!=='main'||r.event!=='push'||r.status!=='completed'||r.conclusion!=='success'||
   r.repository?.id!==1442936296||r.head_repository?.id!==1442936296)
   return candidateBlock('BLOCKED','CANDIDATE_REQUIRED_CI_RUN_MISMATCH',{workflow:name,runId:ci.runId});
  verified.push(Object.freeze({name,runId:r.id,runAttempt:r.run_attempt,headSha:r.head_sha}));
 }
 const ciEvidence=Object.freeze({status:'CI_VERIFIED',code:'EXACT_MAIN_REQUIRED_CI_CONFIRMED',
  mainCommitSha:currentMainSha,runs:Object.freeze(verified),executionAuthorized:false,installationAuthorized:false});
 verifiedCandidateCiEvidence.add(ciEvidence);
 return ciEvidence;
}
/**
 * Builds the existing one-shot Installer approval shape from an already
 * POLICY_ADMITTED Candidate. This is a local artifact plan, not an apply call.
 * No artifact is written and no Installer is invoked by this function.
 */
export function buildStandingPolicyInstallApproval({evidence,ciEvidence,now=Date.now()}={}){
 if(!resolvedCandidateEvidence.has(evidence)||!verifiedCandidateCiEvidence.has(ciEvidence)||
  evidence?.status!=='POLICY_ADMITTED'||ciEvidence?.status!=='CI_VERIFIED'||
  evidence.executionAuthorized!==false||evidence.installationAuthorized!==false||
  evidence.decision?.status!=='POLICY_ADMITTED'||evidence.decision.admitted!==true||
  evidence.decision.executionAuthorized!==false||evidence.decision.installationAuthorized!==false||
  evidence.decision.candidateId!==evidence.candidate?.candidateId||
  evidence.decision.mainCommitSha!==evidence.candidate?.mainCommitSha||
  evidence.decision.policyDigest!==evidence.candidate?.policyDigest||
  evidence.decision.preflightRequestId!==evidence.preflightReceipt?.requestId||
  ciEvidence.mainCommitSha!==evidence.candidate?.mainCommitSha||!Number.isFinite(now))
  return candidateBlock('BLOCKED','STANDING_POLICY_INSTALL_APPROVAL_INPUT_NOT_ADMITTED');
 const c=evidence.candidate,r=evidence.preflightReceipt,owner=evidence.ownerApproval;
 const requestId=r?.requestId,sourceSha=c?.mainCommitSha,runnerName=r?.runnerName;
 if(!UUID_V4.test(requestId??'')||!SHA40.test(sourceSha??'')||
  !/^zgmini-pc-0[1-6]$/.test(runnerName??'')||
  r?.mode!=='UPGRADE_16_TO_16_WRITER_A'||r?.installedModuleCount!==16||
  r?.executionAuthorized!==false||r?.installationAuthorized!==false||
  !r?.preimageBundleFiles||!r?.sourceFileHashes||
  !SHA64.test(r?.preimageManifestSha256??'')||!SHA64.test(r?.preimageSourceSha256??'')||
  !SHA64.test(r?.preimageBundleManifestSha256??'')||!SHA64.test(r?.receiptPathAclSha256??''))
  return candidateBlock('BLOCKED','STANDING_POLICY_INSTALL_PREIMAGE_INCOMPLETE');
 const authorizationBasis=Object.freeze({
  schema:'ZGMINI_INDEPENDENT_CAS_STANDING_POLICY_DERIVED_INSTALL_V1',
  candidateId:c.candidateId,mainCommitSha:sourceSha,policyDigest:c.policyDigest,
  ownerApprovalCommentId:owner.id,ownerApprovalCreatedAt:owner.created_at,
  candidateCommentId:evidence.candidateComment.id,preflightCommentId:evidence.preflightComment.id,
  preflightIssueNumber:4751,preflightRequestId:r.requestId,
  preflightReceiptCreatedAt:r.observedAtUtc,derivedAt:new Date(now).toISOString()
 });
 const approval=Object.freeze({
  schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',approved:true,
  scope:'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION',
  mode:'UPGRADE_16_TO_16_WRITER_A',requestId,sourceSha,
  expectedRunnerName:runnerName,
  preimageManifestSha256:r.preimageManifestSha256,preimageSourceSha256:r.preimageSourceSha256,
  preimageBundleManifestSha256:r.preimageBundleManifestSha256,
  receiptPathAclSha256:r.receiptPathAclSha256,
  preimageBundleFiles:r.preimageBundleFiles,files:r.sourceFileHashes,
  standingPolicyAuthorization:authorizationBasis
 });
 const request=Object.freeze({schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',
  operation:'writer-bundle-refresh',requestId,sourceSha,runnerName});
 const plan=Object.freeze({status:'INSTALL_APPROVAL_READY',code:'ONE_SHOT_STANDING_POLICY_APPROVAL_DERIVED',
  approval,request,authorizationBasis,executionAuthorized:false,installationAuthorized:false});
 standingPolicyInstallPlans.add(plan);
 return plan;
}
/** Transition/recovery markers always take precedence over a standing policy. */
export function evaluateStandingPolicyInstallTransition({
 activeMarkers,controllerInstallLease
}={}){
 const allowed=new Set(['PAUSE','GUARDIAN_STOP','DRAIN','CONTROLLER_INSTALL_LEASE',
  'RECOVERY_REQUIRED','MAINTENANCE_RECOVERY_REQUIRED','HANDOFF_RECEIVER_PROBE_GUARD']);
 if(!Array.isArray(activeMarkers)||activeMarkers.some(x=>!allowed.has(x))||
  !controllerInstallLease||typeof controllerInstallLease!=='object')
  return candidateBlock('BLOCKED','AUTO_REFRESH_TRANSITION_STATE_UNVERIFIED');
 if(activeMarkers.includes('CONTROLLER_INSTALL_LEASE')||
  controllerInstallLease.state==='HELD'){
  if(controllerInstallLease.state==='HELD'&&controllerInstallLease.ownerProcess==='DEAD'&&
   controllerInstallLease.recoveryMarker==='PRESENT')
   return candidateBlock('RECOVERY_REQUIRED','CONTROLLER_INSTALL_LEASE_DEAD_OWNER_RECOVERY_MARKER_PRESENT',
    {controllerInstallLease});
  return candidateBlock('BLOCKED','CONTROLLER_INSTALL_LEASE_ACTIVE_OR_UNVERIFIED',
   {controllerInstallLease});
 }
 if(activeMarkers.length>0||controllerInstallLease.state!=='ABSENT'||
  controllerInstallLease.recoveryMarker!=='ABSENT')
  return candidateBlock('BLOCKED','CONTROLLER_TRANSITION_OR_RECOVERY_ACTIVE',
   {activeMarkers:[...activeMarkers],controllerInstallLease});
 const ready=Object.freeze({status:'READY',code:'NO_INSTALL_TRANSITION_OR_RECOVERY_MARKERS',
  executionAuthorized:false,installationAuthorized:false});
 readyInstallTransitions.add(ready);
 return ready;
}
/**
 * Creates a short-lived in-process activation snapshot. Callers must re-fetch
 * Issue #4751 comments, the exact Main SHA and both required CI runs immediately
 * before this snapshot is minted.
 */
export function createStandingPolicyActivationSnapshot({evidence,ciEvidence,transition,verifiedAt=Date.now()}={}){
 if(!resolvedCandidateEvidence.has(evidence)||!verifiedCandidateCiEvidence.has(ciEvidence)||
  !readyInstallTransitions.has(transition)||evidence.status!=='POLICY_ADMITTED'||
  ciEvidence.status!=='CI_VERIFIED'||transition.status!=='READY'||
  evidence.candidate?.mainCommitSha!==ciEvidence.mainCommitSha||
  evidence.decision?.candidateId!==evidence.candidate?.candidateId||
  evidence.decision?.policyDigest!==evidence.candidate?.policyDigest||
  evidence.decision?.preflightRequestId!==evidence.preflightReceipt?.requestId||
  !Number.isFinite(verifiedAt)||evidence.executionAuthorized!==false||
  evidence.installationAuthorized!==false||ciEvidence.executionAuthorized!==false||
  ciEvidence.installationAuthorized!==false)
  return candidateBlock('BLOCKED','STANDING_POLICY_ACTIVATION_SNAPSHOT_INVALID');
 const snapshot=Object.freeze({status:'FRESH_ACTIVATION_EVIDENCE',verifiedAt,
  evidence,ciEvidence,transition,candidateId:evidence.candidate.candidateId,
  mainCommitSha:evidence.candidate.mainCommitSha,policyDigest:evidence.candidate.policyDigest,
  requestId:evidence.preflightReceipt.requestId,
  executionAuthorized:false,installationAuthorized:false});
 standingPolicyActivationSnapshots.add(snapshot);
 return snapshot;
}
const sameLocalPath=(a,b)=>{
 const left=path.resolve(a),right=path.resolve(b);
 return process.platform==='win32'?left.toLowerCase()===right.toLowerCase():left===right;
};
function localGit(runGit,repoRoot,args){
 return String(runGit(repoRoot,args)??'').trim();
}
function localDirectoryChain(io,root,target){
 if(!path.isAbsolute(root)||!path.isAbsolute(target))return false;
 const base=path.resolve(root),resolved=path.resolve(target),relative=path.relative(base,resolved);
 if(path.isAbsolute(relative)||relative==='..'||relative.startsWith('..'+path.sep))return false;
 let cursor=base;
 const baseStat=io.lstatSync(cursor);
 if(!baseStat.isDirectory()||baseStat.isSymbolicLink())return false;
 for(const part of relative.split(path.sep).filter(Boolean)){
  cursor=path.join(cursor,part);
  const st=io.lstatSync(cursor);
  if(!st.isDirectory()||isReparsePoint(st))return false;
 }
 return true;
}
/**
 * Persists the existing Installer's one-shot approval artifact. This is only
 * an artifact-writing step: it never launches --apply. A durable file is
 * consumed at most once; EEXIST, partial writes and uncertain readback never
 * trigger overwrite, cleanup or retry.
 */
export async function persistStandingPolicyInstallApproval({
 repoRoot,refreshAuthorization,verifyTrustedApprovalDirectory,validateApproval,
 validateRemoteBinding,runGit,io=fs,installJournalPath,installBackupPath,
 clock=()=>Date.now(),now=clock()
}={}){
 const blocked=(code,extra={})=>candidateBlock('BLOCKED',code,extra);
 if(typeof repoRoot!=='string'||!path.isAbsolute(repoRoot)||
  typeof refreshAuthorization!=='function'||
  typeof verifyTrustedApprovalDirectory!=='function'||
  typeof validateApproval!=='function'||typeof validateRemoteBinding!=='function'||
  typeof runGit!=='function'||typeof clock!=='function'||!Number.isFinite(now))
  return blocked('STANDING_POLICY_ACTIVATION_WRITER_INPUT_INVALID');
 let openedFd;
 let approvalPath=null;
 try{
  const first=await refreshAuthorization();
  const firstNow=clock();
  if(!liveStandingPolicyActivationSnapshots.has(first)||!standingPolicyActivationSnapshots.has(first)||
   first.status!=='FRESH_ACTIVATION_EVIDENCE'||
   firstNow<first.verifiedAt||firstNow-first.verifiedAt>30_000)
   return blocked('STANDING_POLICY_EVIDENCE_NOT_FRESH');
  const plan=buildStandingPolicyInstallApproval({
   evidence:first.evidence,ciEvidence:first.ciEvidence,now:firstNow
  });
  if(!standingPolicyInstallPlans.has(plan)||plan.status!=='INSTALL_APPROVAL_READY')
   return blocked(plan?.code??'STANDING_POLICY_INSTALL_APPROVAL_NOT_READY');
  if(plan.request.requestId!==first.requestId||plan.authorizationBasis.candidateId!==first.candidateId||
   plan.authorizationBasis.mainCommitSha!==first.mainCommitSha||
   plan.authorizationBasis.policyDigest!==first.policyDigest)
   return blocked('STANDING_POLICY_PLAN_IDENTITY_MISMATCH');
  let validated;
  try{validated=validateApproval(plan.approval);}catch{return blocked('STANDING_POLICY_INSTALL_APPROVAL_INVALID');}
  if(!validated||validated.requestId!==plan.request.requestId||validated.sourceSha!==first.mainCommitSha)
   return blocked('STANDING_POLICY_INSTALL_APPROVAL_INVALID');
  let binding;
  try{binding=validateRemoteBinding({request:plan.request,approval:plan.approval,
   runnerName:plan.request.runnerName,sourceSha:plan.request.sourceSha});}catch{return blocked('STANDING_POLICY_REMOTE_BINDING_INVALID');}
  if(!binding||binding.requestId!==plan.request.requestId||binding.sourceSha!==first.mainCommitSha)
   return blocked('STANDING_POLICY_REMOTE_BINDING_INVALID');
  const root=path.resolve(repoRoot);
  const sourceCheckoutIsExactMain=()=>{
   try{
    return sameLocalPath(localGit(runGit,root,['rev-parse','--show-toplevel']),root)&&
     localGit(runGit,root,['branch','--show-current'])==='main'&&
     ['https://github.com/ansqhd5774-Choi/zgmini-pc-control',
      'https://github.com/ansqhd5774-Choi/zgmini-pc-control.git',
      'git@github.com:ansqhd5774-Choi/zgmini-pc-control',
      'git@github.com:ansqhd5774-Choi/zgmini-pc-control.git']
      .includes(localGit(runGit,root,['remote','get-url','origin']))&&
     localGit(runGit,root,['rev-parse','HEAD'])===first.mainCommitSha&&
     localGit(runGit,root,['status','--porcelain','--untracked-files=all'])==='';
   }catch{return false;}
  };
  if(!sourceCheckoutIsExactMain())
   return blocked('STANDING_POLICY_SOURCE_CHECKOUT_NOT_EXACT_MAIN');
  if(installJournalPath!==undefined&&(!path.isAbsolute(installJournalPath)||io.existsSync(installJournalPath)))
   return blocked('STANDING_POLICY_INSTALL_JOURNAL_ALREADY_EXISTS');
  if(installBackupPath!==undefined&&(!path.isAbsolute(installBackupPath)||io.existsSync(installBackupPath)))
   return blocked('STANDING_POLICY_INSTALL_BACKUP_ALREADY_EXISTS');
  const approvalDirectory=path.join(root,'approvals','independent-cas-activations');
  if(!localDirectoryChain(io,root,approvalDirectory))
   return blocked('STANDING_POLICY_APPROVAL_DIRECTORY_UNTRUSTED');
  let trusted=false;
  try{trusted=verifyTrustedApprovalDirectory(approvalDirectory)===true;}catch{}
  if(!trusted)return blocked('STANDING_POLICY_APPROVAL_ACL_UNTRUSTED');
  const candidatePath=path.join(approvalDirectory,plan.request.requestId+'.json');
  try{io.lstatSync(candidatePath);return blocked('STANDING_POLICY_APPROVAL_ARTIFACT_ALREADY_EXISTS');}
  catch(e){if(e?.code!=='ENOENT')return blocked('STANDING_POLICY_APPROVAL_ARTIFACT_STATE_UNKNOWN');}
  // The final evidence fetch is deliberately after local path/ACL checks and
  // immediately before the exclusive file creation.
  const fresh=await refreshAuthorization(),finalNow=clock();
  if(!liveStandingPolicyActivationSnapshots.has(fresh)||!standingPolicyActivationSnapshots.has(fresh)||
   fresh.status!=='FRESH_ACTIVATION_EVIDENCE'||
   finalNow<fresh.verifiedAt||finalNow-fresh.verifiedAt>30_000||
   fresh.candidateId!==first.candidateId||fresh.mainCommitSha!==first.mainCommitSha||
   fresh.policyDigest!==first.policyDigest||fresh.requestId!==first.requestId)
   return blocked('STANDING_POLICY_EVIDENCE_CHANGED_BEFORE_WRITE');
  const finalPlan=buildStandingPolicyInstallApproval({
   evidence:fresh.evidence,ciEvidence:fresh.ciEvidence,now:finalNow
  });
  if(!standingPolicyInstallPlans.has(finalPlan)||finalPlan.status!=='INSTALL_APPROVAL_READY'||
   finalPlan.request.requestId!==plan.request.requestId||
   finalPlan.authorizationBasis.candidateId!==plan.authorizationBasis.candidateId||
   finalPlan.authorizationBasis.ownerApprovalCommentId!==plan.authorizationBasis.ownerApprovalCommentId||
   finalPlan.authorizationBasis.candidateCommentId!==plan.authorizationBasis.candidateCommentId||
   finalPlan.authorizationBasis.preflightCommentId!==plan.authorizationBasis.preflightCommentId||
   finalPlan.authorizationBasis.preflightReceiptCreatedAt!==plan.authorizationBasis.preflightReceiptCreatedAt)
   return blocked('STANDING_POLICY_AUTHORIZATION_BASIS_CHANGED_BEFORE_WRITE');
  try{
   const checked=validateApproval(finalPlan.approval);
   if(!checked||checked.requestId!==finalPlan.request.requestId||checked.sourceSha!==fresh.mainCommitSha)
    return blocked('STANDING_POLICY_INSTALL_APPROVAL_INVALID');
   const finalBinding=validateRemoteBinding({request:finalPlan.request,approval:finalPlan.approval,
    runnerName:finalPlan.request.runnerName,sourceSha:finalPlan.request.sourceSha});
   if(!finalBinding||finalBinding.requestId!==finalPlan.request.requestId||
    finalBinding.sourceSha!==fresh.mainCommitSha)return blocked('STANDING_POLICY_REMOTE_BINDING_INVALID');
  }catch{return blocked('STANDING_POLICY_FINAL_INSTALL_BINDING_INVALID');}
  let finalTrusted=false;
  try{finalTrusted=verifyTrustedApprovalDirectory(approvalDirectory)===true;}catch{}
  if(!finalTrusted)return blocked('STANDING_POLICY_APPROVAL_ACL_CHANGED');
  if(!sourceCheckoutIsExactMain())
   return blocked('STANDING_POLICY_SOURCE_CHECKOUT_CHANGED_BEFORE_WRITE');
  if(installJournalPath!==undefined&&io.existsSync(installJournalPath))
   return blocked('STANDING_POLICY_INSTALL_JOURNAL_APPEARED_BEFORE_WRITE');
  if(installBackupPath!==undefined&&io.existsSync(installBackupPath))
   return blocked('STANDING_POLICY_INSTALL_BACKUP_APPEARED_BEFORE_WRITE');
  try{io.lstatSync(candidatePath);return blocked('STANDING_POLICY_APPROVAL_ARTIFACT_ALREADY_EXISTS');}
  catch(error){if(error?.code!=='ENOENT')return blocked('STANDING_POLICY_APPROVAL_ARTIFACT_STATE_UNKNOWN');}
  const bytes=Buffer.from(JSON.stringify(finalPlan.approval,null,2)+'\n','utf8');
  const expectedHash=createHash('sha256').update(bytes).digest('hex');
  try{
   openedFd=io.openSync(candidatePath,'wx',0o600);
   io.writeFileSync(openedFd,bytes);
   io.fsyncSync(openedFd);
   io.closeSync(openedFd);openedFd=undefined;
  }catch(error){
   if(openedFd!==undefined){try{io.closeSync(openedFd);}catch{}openedFd=undefined;}
   if(error?.code==='EEXIST')return blocked('STANDING_POLICY_APPROVAL_ARTIFACT_ALREADY_EXISTS');
   return candidateBlock('UNKNOWN','STANDING_POLICY_APPROVAL_ARTIFACT_WRITE_UNCERTAIN',{
    candidateId:first.candidateId,requestId:plan.request.requestId,approvalPath:candidatePath,
    executionAuthorized:false,installationAuthorized:false
   });
  }
  try{
   const stat=io.lstatSync(candidatePath);
   if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size!==bytes.length)
    throw Error('APPROVAL_ARTIFACT_FILE_UNTRUSTED');
   const readback=io.readFileSync(candidatePath);
   const parsed=JSON.parse(readback.toString('utf8'));
   const trustedAfter=verifyTrustedApprovalDirectory(approvalDirectory)===true;
   if(!trustedAfter||!localDirectoryChain(io,root,approvalDirectory)||
    !Buffer.from(readback).equals(bytes)||createHash('sha256').update(readback).digest('hex')!==expectedHash||
    JSON.stringify(parsed)!==JSON.stringify(finalPlan.approval))
    throw Error('APPROVAL_ARTIFACT_READBACK_MISMATCH');
  }catch{
   return candidateBlock('UNKNOWN','STANDING_POLICY_APPROVAL_ARTIFACT_READBACK_UNKNOWN',{
    candidateId:first.candidateId,requestId:plan.request.requestId,approvalPath:candidatePath,
    approvalSha256:expectedHash,executionAuthorized:false,installationAuthorized:false
   });
  }
  return Object.freeze({status:'ARTIFACT_CREATED',code:'ONE_SHOT_LOCAL_INSTALL_APPROVAL_WRITTEN',
   candidateId:fresh.candidateId,mainCommitSha:fresh.mainCommitSha,policyDigest:fresh.policyDigest,
   requestId:finalPlan.request.requestId,approvalPath:candidatePath,approvalSha256:expectedHash,
   authorizationBasis:finalPlan.authorizationBasis,executionAuthorized:false,installationAuthorized:false});
 }catch{
  if(openedFd!==undefined){try{io.closeSync(openedFd);}catch{}}
  return candidateBlock('UNKNOWN','STANDING_POLICY_ACTIVATION_WRITER_FAILED',{
   executionAuthorized:false,installationAuthorized:false
  });
 }
}
const STANDING_POLICY_ISSUE=4751;
const STANDING_POLICY_ISSUE_URL='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751';
const STANDING_POLICY_REPOSITORY_URL='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control';
const STANDING_POLICY_LOCAL_ROOT='E:/ZGmini';
const DEFAULT_STANDING_POLICY_PATHS=Object.freeze({
 root:'E:/ZGmini',
 control:'E:/ZGmini/automation/pc-control',
 maintenance:'E:/ZGmini/automation/pc-maintenance',
 home:'E:/ZGmini/automation/pc-watchdog'
});
const TRANSITION_MARKER_PATHS=Object.freeze([
 ['PAUSE',roots=>path.join(roots.home,'PAUSE'),'file'],
 ['GUARDIAN_STOP',roots=>path.join(roots.home,'GUARDIAN_STOP.txt'),'file'],
 ['DRAIN',roots=>path.join(roots.control,'DRAIN'),'file'],
 ['RECOVERY_REQUIRED',roots=>path.join(roots.maintenance,'RECOVERY_REQUIRED.json'),'file'],
 ['MAINTENANCE_RECOVERY_REQUIRED',roots=>path.join(roots.maintenance,'MAINTENANCE_RECOVERY_REQUIRED.json'),'file'],
 ['HANDOFF_RECEIVER_PROBE_GUARD',roots=>path.join(roots.maintenance,'HANDOFF_RECEIVER_PROBE_GUARD.json'),'file']
]);
const processAliveReadOnly=pid=>{
 try{process.kill(pid,0);return true;}
 catch(error){if(error?.code==='ESRCH')return false;if(error?.code==='EPERM')return true;return null;}
};
function isReparsePoint(stat){
 return stat?.isSymbolicLink?.()===true||((Number(stat?.attributes??0)&0x400)!==0);
}
function readSmallStableJson(io,file,maxBytes=4096){
 const before=io.lstatSync(file);
 if(!before.isFile()||isReparsePoint(before)||before.nlink!==1||before.size<2||before.size>maxBytes)
  throw Error('STANDING_POLICY_LOCAL_EVIDENCE_FILE_UNTRUSTED');
 const bytes=io.readFileSync(file),after=io.lstatSync(file);
 if(!Buffer.isBuffer(bytes)||bytes.length!==before.size||!after.isFile()||
  isReparsePoint(after)||after.nlink!==1||after.size!==before.size||
  after.mtimeMs!==before.mtimeMs||after.ctimeMs!==before.ctimeMs||
  after.ino!==before.ino||after.dev!==before.dev)
  throw Error('STANDING_POLICY_LOCAL_EVIDENCE_CHANGED_DURING_READ');
 const value=JSON.parse(bytes.toString('utf8'));
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('STANDING_POLICY_LOCAL_EVIDENCE_JSON_INVALID');
 return value;
}
/**
 * Read-only local transition inspection. Unknown paths, reparse points,
 * malformed lease ownership and unreadable markers all fail closed.
 */
function inspectStandingPolicyLocalEntry(io,trustedRoot,target,kind){
 const root=path.resolve(trustedRoot),resolved=path.resolve(target);
 const relative=path.relative(root,resolved);
 if(path.isAbsolute(relative)||relative==='..'||relative.startsWith('..'+path.sep))
  throw Error('STANDING_POLICY_LOCAL_PATH_OUTSIDE_ROOT');
 let cursor=root;
 for(const part of relative.split(path.sep).filter(Boolean).slice(0,-1)){
  cursor=path.join(cursor,part);
  let parent;
  try{parent=io.lstatSync(cursor);}catch(error){
   if(error?.code==='ENOENT')return {exists:false};
   throw error;
  }
  if(!parent.isDirectory()||isReparsePoint(parent))
   throw Error('STANDING_POLICY_LOCAL_PARENT_UNTRUSTED');
 }
 let stat;
 try{stat=io.lstatSync(resolved);}catch(error){
  if(error?.code==='ENOENT')return {exists:false};
  throw error;
 }
 if(isReparsePoint(stat)||(kind==='file'?!stat.isFile():!stat.isDirectory()))
  throw Error('STANDING_POLICY_LOCAL_ENTRY_UNTRUSTED');
 return {exists:true,stat};
}
export function observeStandingPolicyInstallTransition({
 io=fs,paths=DEFAULT_STANDING_POLICY_PATHS,isAlive=processAliveReadOnly
}={}){
 try{
  const trustedRoot=path.resolve(paths.root??STANDING_POLICY_LOCAL_ROOT);
  const roots={control:path.resolve(paths.control),maintenance:path.resolve(paths.maintenance),home:path.resolve(paths.home)};
  for(const root of Object.values(roots)){
   if(!localDirectoryChain(io,trustedRoot,root))
    throw Error('STANDING_POLICY_LOCAL_ROOT_UNTRUSTED');
  }
  const activeMarkers=[];
  for(const [name,resolve,kind] of TRANSITION_MARKER_PATHS){
   const observed=inspectStandingPolicyLocalEntry(io,trustedRoot,resolve(roots),kind);
   if(observed.exists)activeMarkers.push(name);
  }
  const leaseDir=path.join(roots.maintenance,'leases','controller-install');
  const observedLease=inspectStandingPolicyLocalEntry(io,trustedRoot,leaseDir,'directory');
  let lease={state:'ABSENT',ownerProcess:'UNKNOWN',recoveryMarker:'ABSENT'};
  if(observedLease.exists){
   activeMarkers.push('CONTROLLER_INSTALL_LEASE');
   const ownerPath=path.join(leaseDir,'owner.json');
   const ownerEntry=inspectStandingPolicyLocalEntry(io,trustedRoot,ownerPath,'file');
   const recoveryPath=path.join(leaseDir,'RECOVERY_REQUIRED.json');
   const recoveryEntry=inspectStandingPolicyLocalEntry(io,trustedRoot,recoveryPath,'file');
   const recoveryMarker=recoveryEntry.exists?'PRESENT':'ABSENT';
   if(!ownerEntry.exists){
    lease={state:'HELD',ownerProcess:'UNKNOWN',recoveryMarker};
   }else{
    const owner=readSmallStableJson(io,ownerPath);
    if(!Number.isSafeInteger(owner.pid)||owner.pid<1||
     typeof owner.nonce!=='string'||!UUID_V4.test(owner.nonce)||
     !Number.isFinite(Date.parse(owner.at??'')))
     throw Error('STANDING_POLICY_INSTALL_LEASE_OWNER_INVALID');
    const alive=isAlive(owner.pid);
    lease={state:'HELD',ownerProcess:alive===true?'ALIVE':alive===false?'DEAD':'UNKNOWN',recoveryMarker};
   }
  }
  return evaluateStandingPolicyInstallTransition({activeMarkers,controllerInstallLease:lease});
 }catch{
  return candidateBlock('BLOCKED','STANDING_POLICY_TRANSITION_STATE_UNVERIFIED');
 }
}
function readStandingPolicyCommentPages(run){
 const pages=ghJson(['--paginate','--slurp',
  'repos/'+REPO+'/issues/'+STANDING_POLICY_ISSUE+'/comments?per_page=100'],run);
 if(!Array.isArray(pages)||pages.length>10||!pages.every(Array.isArray))
  throw Error('STANDING_POLICY_COMMENT_INVENTORY_INCOMPLETE');
 const comments=pages.flat();
 if(comments.length>1000)throw Error('STANDING_POLICY_COMMENT_INVENTORY_LIMIT');
 return comments;
}
function resolveLiveStandingPolicyComments(comments,mainSha,now,evaluateAdmission){
 return resolveStandingPolicyCandidateEvidence({comments,mainSha,now,evaluateAdmission});
}
function sameStandingPolicyEvidence(a,b){
 return a?.status==='POLICY_ADMITTED'&&b?.status==='POLICY_ADMITTED'&&
  a.candidate.candidateId===b.candidate.candidateId&&
  a.candidate.mainCommitSha===b.candidate.mainCommitSha&&
  a.candidate.policyDigest===b.candidate.policyDigest&&
  a.candidateComment.id===b.candidateComment.id&&
  a.ownerApproval.id===b.ownerApproval.id&&
  a.preflightComment.id===b.preflightComment.id&&
  a.preflightReceipt.requestId===b.preflightReceipt.requestId&&
  a.preflightReceipt.observedAtUtc===b.preflightReceipt.observedAtUtc;
}
/**
 * Authenticates the local Watchdog identity through GitHub CLI, then binds the
 * exact current Main Candidate, Owner approval/revocation chronology, fresh
 * operator Preflight receipt and immutable CI run IDs. Main, comments, CI and
 * local transition state are read again before a WeakSet-proven snapshot is
 * returned. This function never writes a file or invokes an Installer.
 */
export async function readAuthenticatedStandingPolicyActivationEvidence({
 run=execFileSync,io=fs,isAlive=processAliveReadOnly,
 platform=process.platform,env=process.env,paths=DEFAULT_STANDING_POLICY_PATHS,
 clock=()=>Date.now()
}={}){
 const blocked=(status,code,extra={})=>candidateBlock(status,code,extra);
 if(platform!=='win32'||env?.GITHUB_ACTIONS==='true'||env?.RUNNER_NAME)
  return blocked('BLOCKED','STANDING_POLICY_NOT_LOCAL_WATCHDOG_HOST');
 if(typeof run!=='function'||typeof clock!=='function')
  return blocked('BLOCKED','STANDING_POLICY_LIVE_READER_INPUT_INVALID');
 try{
  const viewer=ghJson(['user'],run);
  const repository=ghJson(['repos/'+REPO],run);
  const issue=ghJson(['repos/'+REPO+'/issues/'+STANDING_POLICY_ISSUE],run);
  if(viewer?.id!==OWNER_ID||viewer?.login!==OWNER||
   repository?.id!==REPO_ID||repository?.full_name!==REPO||
   repository?.owner?.id!==OWNER_ID||repository?.private!==false||
   issue?.number!==STANDING_POLICY_ISSUE||issue?.state!=='open'||
   issue?.user?.id!==OWNER_ID||issue?.user?.login!==OWNER||
   issue?.url!==STANDING_POLICY_ISSUE_URL||issue?.repository_url!==STANDING_POLICY_REPOSITORY_URL||
   issue?.pull_request!==undefined)
   return blocked('BLOCKED','STANDING_POLICY_GITHUB_IDENTITY_MISMATCH');
  const evaluateModule=await import('./independent-cas-candidate-preflight.mjs');
  const evaluateAdmission=({candidate,preflightReceipt,preflightReceiptCreatedAt,approvalComment,now})=>
   evaluateModule.evaluateCandidatePreflight({
    candidate,preflightReceipt,preflightReceiptCreatedAt,approvalComment,now
   });
  const firstMain=ghJson(['repos/'+REPO+'/commits/main'],run)?.sha;
  if(!SHA40.test(firstMain??''))return blocked('BLOCKED','STANDING_POLICY_CURRENT_MAIN_INVALID');
  const firstComments=readStandingPolicyCommentPages(run);
  const firstNow=clock();
  const firstEvidence=resolveLiveStandingPolicyComments(firstComments,firstMain,firstNow,evaluateAdmission);
  if(firstEvidence.status!=='POLICY_ADMITTED')
   return blocked(firstEvidence.status,firstEvidence.code,{
    candidateId:firstEvidence.candidateId??null,mainCommitSha:firstMain,
    policyDigest:firstEvidence.candidatePolicyDigest??firstEvidence.policyDigest??null
   });
  const firstRuns=[];
  for(const ci of firstEvidence.candidate.requiredCi){
   firstRuns.push(ghJson(['repos/'+REPO+'/actions/runs/'+ci.runId],run));
  }
  const firstCi=validateStandingPolicyCandidateCi({
   candidate:firstEvidence.candidate,runs:firstRuns,currentMainSha:firstMain
  });
  if(firstCi.status!=='CI_VERIFIED')
   return blocked(firstCi.status,firstCi.code,{candidateId:firstEvidence.candidate.candidateId});
  const finalMain=ghJson(['repos/'+REPO+'/commits/main'],run)?.sha;
  if(finalMain!==firstMain)
   return blocked('BLOCKED','STANDING_POLICY_MAIN_CHANGED_DURING_READ');
  const finalComments=readStandingPolicyCommentPages(run);
  const finalNow=clock();
  const finalEvidence=resolveLiveStandingPolicyComments(finalComments,finalMain,finalNow,evaluateAdmission);
  if(finalEvidence.status!=='POLICY_ADMITTED')
   return blocked(finalEvidence.status,finalEvidence.code,{
    candidateId:firstEvidence.candidate.candidateId,mainCommitSha:finalMain
   });
  if(!sameStandingPolicyEvidence(firstEvidence,finalEvidence))
   return blocked('BLOCKED','STANDING_POLICY_EVIDENCE_CHANGED_DURING_READ',{
    candidateId:firstEvidence.candidate.candidateId,mainCommitSha:finalMain
   });
  const finalRuns=[];
  for(const ci of finalEvidence.candidate.requiredCi){
   finalRuns.push(ghJson(['repos/'+REPO+'/actions/runs/'+ci.runId],run));
  }
  const finalCi=validateStandingPolicyCandidateCi({
   candidate:finalEvidence.candidate,runs:finalRuns,currentMainSha:finalMain
  });
  if(finalCi.status!=='CI_VERIFIED')
   return blocked(finalCi.status,finalCi.code,{candidateId:finalEvidence.candidate.candidateId});
  const transition=observeStandingPolicyInstallTransition({io,paths,isAlive});
  if(transition.status!=='READY')
   return blocked(transition.status,transition.code,{
    candidateId:finalEvidence.candidate.candidateId,transitionCode:transition.code,
    controllerInstallLease:transition.controllerInstallLease??null
   });
  const verifiedAt=clock();
  const snapshot=createStandingPolicyActivationSnapshot({
   evidence:finalEvidence,ciEvidence:finalCi,transition,verifiedAt
  });
  if(snapshot.status!=='FRESH_ACTIVATION_EVIDENCE')
   return blocked(snapshot.status,snapshot.code,{candidateId:finalEvidence.candidate.candidateId});
  liveStandingPolicyActivationSnapshots.add(snapshot);
  return snapshot;
 }catch(error){
  const code=typeof error?.message==='string'&&/^[A-Z0-9_]{2,100}$/.test(error.message)
   ?error.message:'STANDING_POLICY_LIVE_EVIDENCE_UNAVAILABLE';
  return blocked('UNKNOWN',code);
 }
}
export async function pollIndependentCasReadOnly({installed,isAlive,run=execFileSync,observe=observeLocalCas,io=fs,readAcl=readTrustedReceiptAclDigest}={}){
 try{
  const policy=installed?.independentCasPolicy;
  if(!validInstalledPolicy(installed))
   return safe('IDLE','INDEPENDENT_CAS_NOT_INSTALLED');
  if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)
   return safe('BLOCKED','NOT_WATCHDOG_HOST');
  if(fs.existsSync(path.join(home,'PAUSE'))||fs.existsSync(path.join(control,'DRAIN'))||
     fs.existsSync(path.join(maintenance,'leases/controller-install')))
   return safe('BLOCKED','CONTROLLER_TRANSITION_ACTIVE');
  const bundle=verifyIndependentCasBundle({root:control,manifest:policy.bundleManifest,
   expectedManifestSha256:policy.bundleManifestSha256});
  if(bundle.status!=='PASS')return safe('BLOCKED',bundle.code);
  const receiptDirectory=trustedReceiptDirectory(policy,{run,io,readAcl});
  const verifyTrustedPath=()=>{
   try{return trustedReceiptDirectory(policy,{run,io,readAcl})===receiptDirectory;}
   catch{return false;}
  };
  const admission=readAuthenticatedIndependentCasRequest({run});
  if(admission.status!=='ADMITTED')return admission;
  const result=await processIndependentCasReadOnly({
   ...admission,receiptDirectory,trustedRoot:'E:/ZGmini',verifyTrustedPath,at:new Date().toISOString(),
   observe:({request,identity})=>request.operation==='writer-install-preimage-readonly'
    ? observeWriterWithCas({request,identity,observeCas:({request,identity})=>observe({request,identity,root:maintenance,
      startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive})})
    : request.operation==='writer-bundle-refresh-preimage-readonly'
    ? observeWriterBundleRefreshWithCas({request,identity,policy,readAcl:()=>readAcl({run}),
      observeCas:({request,identity})=>observe({request,identity,root:maintenance,
       startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive})})
    : request.operation==='controller-b-policy-readonly'
    ? (()=>{const b=observeIndependentControllerB({root:maintenance,expectedManifestSha256:request.expectedManifestSha256,io});
      return controllerBObservationResult(b);})()
    : observe({request,identity,root:maintenance,
    startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive})
  });
  const issue=admission.issues[0],request=JSON.parse(issue.body);
  const installedBytes=inspectInstalledBytes({root:maintenance,startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),io});
  const recoveryPlan=planIndependentRecovery({request,identity:{ownerVerified:true,repositoryVerified:true},issueNumber:issue.number,result,observedManifestSha256:installedBytes.manifestSha256});
  const incident=verifyTrustedPath()?recordIndependentIncident({plan:recoveryPlan,directory:receiptDirectory,trustedRoot:'E:/ZGmini',io}):{status:'UNVERIFIED'};
  return {...result,recoveryPlan,incident,executionAuthorized:false};
 }catch{return safe('UNKNOWN','INDEPENDENT_CAS_RUNTIME_UNAVAILABLE');}
}
