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
  candidate.approvalState!=='NOT_APPROVED'||candidate.candidateOnly!==true)
  return candidateBlock('REVIEW_REQUIRED','CANDIDATE_CONTRACT_INVALID');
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
  if(!st.isDirectory()||st.isSymbolicLink())return false;
 }
 return true;
}
/**
 * Persists the existing Installer's one-shot approval artifact. This is only
 * an artifact-writing step: it never launches --apply. A durable file is
 * consumed at most once; EEXIST, partial writes and uncertain readback never
 * trigger overwrite, cleanup or retry.
 */
export function persistStandingPolicyInstallApproval({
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
  const first=refreshAuthorization();
  const firstNow=clock();
  if(!standingPolicyActivationSnapshots.has(first)||first.status!=='FRESH_ACTIVATION_EVIDENCE'||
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
  const fresh=refreshAuthorization(),finalNow=clock();
  if(!standingPolicyActivationSnapshots.has(fresh)||fresh.status!=='FRESH_ACTIVATION_EVIDENCE'||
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
