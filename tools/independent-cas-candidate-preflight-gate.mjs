// Resolves one exact Main Candidate for read-only operator Preflight.
// No host I/O or execution authority. Callers supply GitHub API Issue #4751 comments.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {standingPolicyDigest,requiredCandidateWorkflows,candidateSchema,candidateRepository,candidateRepositoryId} from './independent-cas-candidate.mjs';
import {classifyStandingPolicyChange} from './independent-cas-standing-policy.mjs';
export const candidatePreflightWorkflow='.github/workflows/independent-cas-main-candidate-preflight.yml';
export const candidatePreflightIssue=4751;
export const standingPolicyApprovalPrefix='APPROVE_STANDING_POLICY ';
export const standingPolicyRevokePrefix='REVOKE_STANDING_POLICY ';
const OWNER='ansqhd5774-Choi',OWNER_ID=327938088;
const ISSUE_URL='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751';
const SHA40=/^[a-f0-9]{40}$/,SHA64=/^[a-f0-9]{64}$/;
const at=c=>Date.parse(c?.created_at);
const digest=s=>createHash('sha256').update(s,'utf8').digest('hex');
const reject=(status,reason,extra={})=>Object.freeze({eligible:false,status,reason,...extra});
export function candidatePreflightRequestId(id){
 if(!SHA64.test(id??''))return null;
 const raw=id.slice(0,32).split('');raw[12]='4';raw[16]=((parseInt(raw[16],16)&3)|8).toString(16);
 const h=raw.join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
function parseCandidate(comment,sha,policy){
 if(comment?.issue_url!==ISSUE_URL||comment?.user?.login!=='github-actions[bot]')return null;
 const marker=comment.body?.match(/<!-- independent-cas-candidate:([a-f0-9]{64}) -->/);if(!marker)return null;
 const body=comment.body.slice(comment.body.indexOf('\n')+1),start=body.indexOf('{'),end=body.lastIndexOf('}');
 if(start<0||end<start)return null;let c;try{c=JSON.parse(body.slice(start,end+1));}catch{return null;}
 if(c?.schema!==candidateSchema||c.repository!==candidateRepository||c.repositoryId!==candidateRepositoryId||
  c.mainCommitSha!==sha||c.candidateId!==marker[1]||c.policyDigest!==policy||
  c.policySchema!=='ZGMINI_INDEPENDENT_CAS_STANDING_POLICY_V1'||c.approvalState!=='NOT_APPROVED'||
  c.executionAuthorized!==false||c.installationAuthorized!==false||c.candidateOnly!==true||
  !Array.isArray(c.requiredCi)||c.requiredCi.length!==requiredCandidateWorkflows.length||
  !Array.isArray(c.changedPaths))return null;
 if(c.candidateId!==digest(String(candidateRepositoryId)+':'+sha+':'+policy))return null;
 if(!c.requiredCi.every((x,i)=>x?.name===requiredCandidateWorkflows[i]&&Number.isSafeInteger(x.runId)&&x.runId>0&&Number.isSafeInteger(x.runAttempt)&&x.runAttempt>0))return null;
 const classified=classifyStandingPolicyChange(c.changedPaths);
 if(classified.classification!=='WITHIN_STANDING_POLICY_SCOPE'||c.classification!==classified.classification||
  c.classificationReason!==classified.reason||JSON.stringify(c.runtimePaths)!==JSON.stringify(classified.runtimePaths)||
  JSON.stringify(c.protectedPaths)!==JSON.stringify(classified.protectedPaths)||
  JSON.stringify(c.outOfScopePaths)!==JSON.stringify(classified.outOfScopePaths))return null;
 return c;
}
function activeApproval(comments,policy){
 const approved=standingPolicyApprovalPrefix+policy,revoked=standingPolicyRevokePrefix+policy;
 const actions=(comments??[]).filter(c=>c?.issue_url===ISSUE_URL&&c.user?.login===OWNER&&c.user?.id===OWNER_ID&&
  (c.body===approved||c.body===revoked)&&Number.isFinite(at(c)))
  .sort((a,b)=>at(a)-at(b)||a.id-b.id);
 const latest=actions.at(-1);
 return latest?.body===approved?{approved:true,comment:latest}:{approved:false,comment:null};
}
/** Validates the Candidate Publisher workflow_run and the authoritative Issue #4751 comments. */
export function resolveCandidatePreflight({event,comments,now=Date.now()}={}){
 const w=event?.workflow_run;
 if(event?.action!=='completed'||event?.repository?.full_name!==candidateRepository||
  event?.repository?.id!==candidateRepositoryId||event?.repository?.owner?.id!==OWNER_ID||
  event?.repository?.private!==false||w?.name!=='Independent CAS Main Candidate Publisher'||
  w?.event!=='workflow_run'||w?.head_branch!=='main'||w?.status!=='completed'||w?.conclusion!=='success'||
  w?.repository?.id!==candidateRepositoryId||w?.head_repository?.id!==candidateRepositoryId||
  !SHA40.test(w?.head_sha??''))return reject('BLOCKED','CANDIDATE_PUBLISHER_EVENT_INVALID');
 if(!Array.isArray(comments)||!Number.isFinite(now))return reject('BLOCKED','ISSUE_COMMENT_INVENTORY_UNAVAILABLE');
 const policy=standingPolicyDigest();
 const parsed=comments.map(comment=>({comment,candidate:parseCandidate(comment,w.head_sha,policy)}))
  .filter(x=>x.candidate).sort((a,b)=>at(b.comment)-at(a.comment));
 const selected=parsed[0];
 if(!selected){
  const mentions=comments.some(c=>c?.issue_url===ISSUE_URL&&c.user?.login==='github-actions[bot]'&&typeof c?.body==='string'&&c.body.includes(w.head_sha)&&c.body.includes('independent-cas-candidate:'));
  return reject(mentions?'REVIEW_REQUIRED':'CANDIDATE_NOT_PUBLISHED',
   mentions?'CANDIDATE_SCOPE_OR_POLICY_REVIEW_REQUIRED':'EXACT_MAIN_CANDIDATE_NOT_FOUND');
 }
 const candidate=selected.candidate;
 const approval=activeApproval(comments,policy);
 if(!approval.approved)return reject('STANDING_POLICY_APPROVAL_REQUIRED','EXPLICIT_OWNER_POLICY_APPROVAL_REQUIRED',{
  candidateId:candidate.candidateId,mainCommitSha:candidate.mainCommitSha,policyDigest:policy});
 const requestId=candidatePreflightRequestId(candidate.candidateId);
 const marker='<!-- independent-cas-candidate-preflight:'+candidate.candidateId+' -->';
 if(comments.some(c=>c?.issue_url===ISSUE_URL&&c.user?.login==='github-actions[bot]'&&typeof c?.body==='string'&&c.body.includes(marker)))
  return reject('ALREADY_PREFLIGHTED','CANDIDATE_PREFLIGHT_RECEIPT_EXISTS',{
   candidateId:candidate.candidateId,mainCommitSha:candidate.mainCommitSha,policyDigest:policy,requestId});
 if(!requestId)return reject('BLOCKED','CANDIDATE_REQUEST_ID_INVALID');
 return Object.freeze({eligible:true,status:'PREFLIGHT_ELIGIBLE',reason:'RUNTIME_CANDIDATE_AND_ACTIVE_OWNER_POLICY',
  candidateId:candidate.candidateId,mainCommitSha:candidate.mainCommitSha,policyDigest:policy,
  requestId,issueNumber:candidatePreflightIssue,candidate,approvalComment:approval.comment,
  candidateCommentId:selected.comment.id});
}

async function runGateCli(){
 const token=process.env.GITHUB_TOKEN,eventPath=process.env.GITHUB_EVENT_PATH;
 if(!token||!eventPath||!process.env.GITHUB_OUTPUT)throw Error('PREFLIGHT_GATE_ENV_INVALID');
 const event=JSON.parse(fs.readFileSync(eventPath,'utf8'));
 const headers={accept:'application/vnd.github+json',authorization:'Bearer '+token,'x-github-api-version':'2022-11-28'};
 const comments=[];let page=1;
 for(;page<=10;page++){
  const r=await fetch('https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751/comments?per_page=100&page='+page,{headers});
  if(!r.ok)throw Error('PREFLIGHT_GATE_COMMENT_READ_FAILED');
  const batch=await r.json();comments.push(...batch);if(batch.length<100)break;
 }
 if(page>10)throw Error('PREFLIGHT_GATE_COMMENT_PAGE_LIMIT');
 const result=resolveCandidatePreflight({event,comments});
 const out=['eligible='+(result.eligible?'true':'false'),'status='+result.status,'reason='+result.reason];
 if(result.eligible)out.push('candidate_id='+result.candidateId,'main_sha='+result.mainCommitSha,'request_id='+result.requestId);
 fs.appendFileSync(process.env.GITHUB_OUTPUT,out.join(String.fromCharCode(10))+String.fromCharCode(10));
 console.log(JSON.stringify({status:result.status,reason:result.reason,candidateId:result.candidateId??null}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
 runGateCli().catch(error=>{console.log(JSON.stringify({status:'BLOCKED',code:/^[A-Z0-9_]+$/.test(error.message)?error.message:'PREFLIGHT_GATE_FAILED'}));process.exitCode=1;});
