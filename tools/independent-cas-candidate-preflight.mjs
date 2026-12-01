// Pure P0-C admission contract. Correlates a Main Candidate with one fresh
// read-only operator preflight and one digest-bound Owner approval.
// No host I/O, install side effects, or execution authority.
import {createHash} from 'node:crypto';
import {standingPolicyTemplate,classifyStandingPolicyChange} from './independent-cas-standing-policy.mjs';
import {standingPolicyDigest,requiredCandidateWorkflows,candidateSchema,candidateRepository,candidateRepositoryId} from './independent-cas-candidate.mjs';
import {independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {installSourceFiles} from './independent-cas-standing-policy.mjs';

export const preflightAdmissionSchema='ZGMINI_INDEPENDENT_CAS_PREFLIGHT_ADMISSION_V1';
export const standingPolicyApprovalCommand=digest=>'APPROVE_STANDING_POLICY '+digest;
export const preflightReceiptMaxAgeMs=15*60*1000;
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const exact=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const sameArray=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const sameKeys=(v,paths)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===paths.length&&paths.every(p=>Object.hasOwn(v,p));
const validHashMap=(v,paths)=>sameKeys(v,paths)&&paths.every(p=>SHA64.test(v[p]??''));
const digest=s=>createHash('sha256').update(s,'utf8').digest('hex');
const block=(status,reason,extra={})=>Object.freeze({
 schema:preflightAdmissionSchema,status,reason,admitted:false,
 executionAuthorized:false,installationAuthorized:false,...extra
});

function validateCandidate(candidate){
 if(!candidate||candidate.schema!==candidateSchema||
  candidate.repository!==candidateRepository||candidate.repositoryId!==candidateRepositoryId||
  !SHA40.test(candidate.mainCommitSha??'')||
  candidate.policySchema!==standingPolicyTemplate.schema||
  candidate.policyVersion!==standingPolicyTemplate.version||
  candidate.policyDigest!==standingPolicyDigest()||
  candidate.approvalState!=='NOT_APPROVED'||candidate.executionAuthorized!==false||
  candidate.installationAuthorized!==false||candidate.candidateOnly!==true||
  !Array.isArray(candidate.requiredCi)||candidate.requiredCi.length!==requiredCandidateWorkflows.length||
  !Array.isArray(candidate.changedPaths))return false;
 if(candidate.candidateId!==digest(String(candidateRepositoryId)+':'+candidate.mainCommitSha+':'+candidate.policyDigest))return false;
 const ciNames=candidate.requiredCi.map(x=>x?.name);
 if(!sameArray(ciNames,requiredCandidateWorkflows)||candidate.requiredCi.some(x=>
  !Number.isSafeInteger(x.runId)||x.runId<1||!Number.isSafeInteger(x.runAttempt)||x.runAttempt<1))return false;
 const c=classifyStandingPolicyChange(candidate.changedPaths);
 return c.classification==='WITHIN_STANDING_POLICY_SCOPE'&&
  candidate.classification===c.classification&&candidate.classificationReason===c.reason&&
  sameArray(candidate.runtimePaths,c.runtimePaths)&&sameArray(candidate.protectedPaths,[])&&
  sameArray(candidate.outOfScopePaths,[]);
}

function validatePreflightReceipt(receipt,candidate,createdAt,now){
 const at=Date.parse(createdAt);
 if(!Number.isFinite(at)||!Number.isFinite(now)||at>now||now-at>preflightReceiptMaxAgeMs)
  return 'PREFLIGHT_RECEIPT_STALE';
 const keys=['schema','requestId','issueNumber','status','mode','runnerName','sourceSha',
  'preimageManifestSha256','preimageSourceSha256','preimageBundleManifestSha256',
  'receiptPathAclSha256','preimageBundleFiles','sourceFileHashes','installedModuleCount',
  'expectedNewModules','newModulePresent','aclWrites','executionAuthorized','installationAuthorized','observedAtUtc'];
 if(!exact(receipt,keys)||receipt.schema!=='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1'||
  receipt.status!=='PASS'||receipt.mode!=='UPGRADE_16_TO_16_WRITER_A'||
  !UUID.test(receipt.requestId??'')||!Number.isSafeInteger(receipt.issueNumber)||receipt.issueNumber<1||
  !/^zgmini-pc-0[1-6]$/.test(receipt.runnerName??'')||
  receipt.sourceSha!==candidate.mainCommitSha||!SHA40.test(receipt.sourceSha??'')||
  !SHA64.test(receipt.preimageManifestSha256??'')||!SHA64.test(receipt.preimageSourceSha256??'')||
  !SHA64.test(receipt.preimageBundleManifestSha256??'')||!SHA64.test(receipt.receiptPathAclSha256??'')||
  !validHashMap(receipt.preimageBundleFiles,independentCasFiles)||
  !validHashMap(receipt.sourceFileHashes,installSourceFiles)||
  receipt.installedModuleCount!==16||!Array.isArray(receipt.expectedNewModules)||
  receipt.expectedNewModules.length!==0||receipt.newModulePresent!==false||receipt.aclWrites!==0||
  receipt.executionAuthorized!==false||receipt.installationAuthorized!==false||
  !Number.isFinite(Date.parse(receipt.observedAtUtc??''))||receipt.observedAtUtc!==createdAt)return 'PREFLIGHT_RECEIPT_INVALID';
 return null;
}

function validateOwnerApproval(comment,policyDigestValue){
 return !!comment&&Number.isSafeInteger(comment.id)&&comment.id>0&&
  comment.user?.login==='ansqhd5774-Choi'&&comment.user?.id===327938088&&
  comment.issue_url==='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751'&&
  comment.body===standingPolicyApprovalCommand(policyDigestValue)&&
  Number.isFinite(Date.parse(comment.created_at));
}

/**
 * approvalComment must be the original GitHub API Issue-comment record.
 * The live caller must query Issue #4751 and reject any later Owner revocation.
 */
export function evaluateCandidatePreflight({
 candidate,preflightReceipt,preflightReceiptCreatedAt,approvalComment,now=Date.now()
}={}){
 if(!validateCandidate(candidate))return block('REVIEW_REQUIRED','CANDIDATE_INVALID_OR_OUT_OF_SCOPE');
 if(!preflightReceipt)return block('PREFLIGHT_REQUIRED','FRESH_OPERATOR_PREFLIGHT_REQUIRED');
 const error=validatePreflightReceipt(preflightReceipt,candidate,preflightReceiptCreatedAt,now);
 if(error)return block(error,error);
 if(!validateOwnerApproval(approvalComment,candidate.policyDigest))
  return block('STANDING_POLICY_APPROVAL_REQUIRED','EXPLICIT_OWNER_POLICY_APPROVAL_REQUIRED',{
   policyDigest:candidate.policyDigest,
   requiredComment:standingPolicyApprovalCommand(candidate.policyDigest)
  });
 return Object.freeze({
  schema:preflightAdmissionSchema,status:'POLICY_ADMITTED',
  reason:'OWNER_APPROVED_POLICY_AND_FRESH_EXACT_PREFLIGHT_MATCH',admitted:true,
  candidateId:candidate.candidateId,mainCommitSha:candidate.mainCommitSha,
  policyDigest:candidate.policyDigest,preflightRequestId:preflightReceipt.requestId,
  preflightIssueNumber:preflightReceipt.issueNumber,runnerName:preflightReceipt.runnerName,
  receiptPathAclSha256:preflightReceipt.receiptPathAclSha256,
  installedModuleCount:preflightReceipt.installedModuleCount,
  executionAuthorized:false,installationAuthorized:false
 });
}
