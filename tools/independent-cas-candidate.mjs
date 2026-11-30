import {createHash} from 'node:crypto';
import {standingPolicyTemplate,classifyStandingPolicyChange} from './independent-cas-standing-policy.mjs';
export const candidateSchema='ZGMINI_INDEPENDENT_CAS_RELEASE_CANDIDATE_V1';
export const candidateRepository='ansqhd5774-Choi/zgmini-pc-control';
export const candidateRepositoryId=1442936296;
export const requiredCandidateWorkflows=Object.freeze(['Independent CAS Source Tests','Independent CAS Main Intake Regression']);
const sha40=/^[a-f0-9]{40}$/;
const digest=s=>createHash('sha256').update(s).digest('hex');
export function standingPolicyDigest(){
 const stable={schema:standingPolicyTemplate.schema,version:standingPolicyTemplate.version,repository:standingPolicyTemplate.repository,repositoryId:standingPolicyTemplate.repositoryId,operation:standingPolicyTemplate.operation,runtimeBundlePaths:[...standingPolicyTemplate.runtimeBundlePaths],protectedBootstrapPaths:[...standingPolicyTemplate.protectedBootstrapPaths]};
 return digest(JSON.stringify(stable));
}
const blocked=(status,reason,extra={})=>Object.freeze({status,reason,candidate:null,executionAuthorized:false,installationAuthorized:false,...extra});
export function evaluateMainCandidate({event,workflowRuns,changedPaths}={}){
 const w=event?.workflow_run;
 if(event?.action!=='completed'||event?.repository?.full_name!==candidateRepository||event?.repository?.id!==candidateRepositoryId||event?.repository?.private!==false||w?.event!=='push'||w?.head_branch!=='main'||w?.head_repository?.id!==candidateRepositoryId||w?.repository?.id!==candidateRepositoryId||w?.status!=='completed'||w?.conclusion!=='success'||!sha40.test(w?.head_sha??''))return blocked('REVIEW_REQUIRED','MAIN_MERGE_EVENT_INVALID');
 const exactRuns=(workflowRuns??[]).filter(r=>r?.head_sha===w.head_sha&&r?.head_branch==='main'&&r?.event==='push');
 const latest=requiredCandidateWorkflows.map(name=>exactRuns.filter(x=>x.name===name).sort((a,b)=>(b.run_number??0)-(a.run_number??0))[0]??null);
 const evidence=latest.map((r,i)=>r&&r.status==='completed'&&r.conclusion==='success'?{name:requiredCandidateWorkflows[i],runId:r.id,runAttempt:r.run_attempt??1}:null);
 if(evidence.some(x=>!x))return blocked('WAITING_FOR_REQUIRED_CI','EXACT_MAIN_SHA_REQUIRED_CI_NOT_GREEN',{mainCommitSha:w.head_sha,missingWorkflows:requiredCandidateWorkflows.filter((n,i)=>!evidence[i])});
 if(!Array.isArray(changedPaths)||changedPaths.some(p=>typeof p!=='string'))return blocked('REVIEW_REQUIRED','CHANGED_PATH_SET_INVALID');
 const c=classifyStandingPolicyChange(changedPaths);
 if(c.classification==='NO_CHANGE')return blocked('NO_CHANGE','NO_RUNTIME_BUNDLE_CHANGE',{mainCommitSha:w.head_sha});
 const policyDigest=standingPolicyDigest(),candidateId=digest([String(candidateRepositoryId),w.head_sha,policyDigest].join(':'));
 const candidate=Object.freeze({schema:candidateSchema,candidateId,repository:candidateRepository,repositoryId:candidateRepositoryId,mainCommitSha:w.head_sha,policySchema:standingPolicyTemplate.schema,policyVersion:standingPolicyTemplate.version,policyDigest,requiredCi:evidence,changedPaths:[...changedPaths].sort(),classification:c.classification,classificationReason:c.reason,runtimePaths:c.runtimePaths,protectedPaths:c.protectedPaths,outOfScopePaths:c.outOfScopePaths,approvalState:'NOT_APPROVED',executionAuthorized:false,installationAuthorized:false,candidateOnly:true});
 return Object.freeze({status:c.classification==='WITHIN_STANDING_POLICY_SCOPE'?'CANDIDATE_CREATED':'REVIEW_REQUIRED',reason:c.reason,candidate,executionAuthorized:false,installationAuthorized:false});
}

/**
 * Resolve a Main commit to the exact merged, same-repository Owner PR.
 * This supports squash and merge commits without trusting an open/reverse PR
 * whose head happens to contain the same SHA.
 */
export function resolveMergedMainPullRequest({pullRequests,mergeCommitSha}={}) {
 if(!sha40.test(mergeCommitSha??'')||!Array.isArray(pullRequests))return null;
 const matches=pullRequests.filter(pr=>
  pr?.state==='closed'&&typeof pr.merged_at==='string'&&pr.merged_at.length>0&&
  pr?.merge_commit_sha===mergeCommitSha&&
  pr?.base?.ref==='main'&&
  pr?.base?.repo?.id===candidateRepositoryId&&
  pr?.base?.user?.id===327938088&&
  pr?.head?.repo?.id===candidateRepositoryId&&
  pr?.head?.user?.id===327938088&&
  pr?.merged_by?.id===327938088
 );
 return matches.length===1?matches[0]:null;
}

/**
 * The commits/{sha}/pulls endpoint returns a lightweight PR summary where
 * repository and user references may be numeric IDs instead of objects.
 * Use this only to select a unique candidate; fetch pulls/{number} for the
 * full merged_by and identity evidence before accepting it.
 */
export function resolveMainCommitPullRequestAssociation({pullRequests,mergeCommitSha}={}) {
 const id=value=>typeof value==='number'?value:value?.id;
 if(!sha40.test(mergeCommitSha??'')||!Array.isArray(pullRequests))return null;
 const matches=pullRequests.filter(pr=>
  pr?.merge_commit_sha===mergeCommitSha&&
  pr?.base?.ref==='main'&&
  id(pr?.base?.repo)===candidateRepositoryId&&
  id(pr?.head?.repo)===candidateRepositoryId
 );
 return matches.length===1&&Number.isSafeInteger(matches[0]?.number)?matches[0]:null;
}
