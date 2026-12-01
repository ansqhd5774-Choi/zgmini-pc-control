import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolveCandidatePreflight,candidatePreflightRequestId,standingPolicyApprovalPrefix,standingPolicyRevokePrefix} from '../tools/independent-cas-candidate-preflight-gate.mjs';
import {standingPolicyDigest,requiredCandidateWorkflows,candidateSchema,candidateRepository,candidateRepositoryId} from '../tools/independent-cas-candidate.mjs';
import {standingPolicyTemplate} from '../tools/independent-cas-standing-policy.mjs';
const sha='a'.repeat(40),policy=standingPolicyDigest(),now=Date.parse('2026-12-01T00:00:00Z');
const paths=['tools/independent-cas-writer-observation.mjs'];
const id=createHash('sha256').update(String(candidateRepositoryId)+':'+sha+':'+policy).digest('hex');
const candidate={schema:candidateSchema,candidateId:id,repository:candidateRepository,repositoryId:candidateRepositoryId,
 mainCommitSha:sha,policySchema:standingPolicyTemplate.schema,policyVersion:standingPolicyTemplate.version,policyDigest:policy,
 requiredCi:requiredCandidateWorkflows.map((name,i)=>({name,runId:100+i,runAttempt:1})),changedPaths:paths,
 classification:'WITHIN_STANDING_POLICY_SCOPE',classificationReason:'FIXED_RUNTIME_BUNDLE_PATHS_ONLY',
 runtimePaths:paths,protectedPaths:[],outOfScopePaths:[],approvalState:'NOT_APPROVED',
 executionAuthorized:false,installationAuthorized:false,candidateOnly:true};
const event={action:'completed',repository:{full_name:candidateRepository,id:candidateRepositoryId,owner:{id:327938088},private:false},
 workflow_run:{name:'Independent CAS Main Candidate Publisher',event:'workflow_run',head_branch:'main',head_sha:sha,
 status:'completed',conclusion:'success',repository:{id:candidateRepositoryId},head_repository:{id:candidateRepositoryId}}};
const url='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751';
const candidateComment={id:1000,issue_url:url,user:{login:'github-actions[bot]'},
 created_at:new Date(now-60_000).toISOString(),body:'<!-- independent-cas-candidate:'+id+' -->\n'+JSON.stringify(candidate,null,2)};
const approval={id:1001,issue_url:url,user:{login:'ansqhd5774-Choi',id:327938088},
 created_at:new Date(now-30_000).toISOString(),body:standingPolicyApprovalPrefix+policy};
const resolve=(overrides={})=>resolveCandidatePreflight({event,comments:[candidateComment,approval],now,...overrides});
test('runtime-only candidate with exact publisher event and standing approval is eligible',()=>{
 const r=resolve();assert.equal(r.status,'PREFLIGHT_ELIGIBLE');assert.equal(r.eligible,true);
 assert.equal(r.candidateId,id);assert.equal(r.mainCommitSha,sha);assert.equal(r.policyDigest,policy);
 assert.equal(r.candidate.approvalState,'NOT_APPROVED');assert.equal(r.requestId,candidatePreflightRequestId(id));
});
test('candidate request ID is deterministic and valid UUID',()=>{
 const a=candidatePreflightRequestId(id);assert.equal(a,candidatePreflightRequestId(id));
 assert.match(a,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
});
test('review-required candidate does not route to operator Runner',()=>{
 const bad={...candidateComment,body:'<!-- independent-cas-candidate:'+id+' -->\n'+JSON.stringify({
  ...candidate,classification:'REVIEW_REQUIRED',classificationReason:'OUT_OF_SCOPE_PATH_CHANGE',
  runtimePaths:[],outOfScopePaths:['controller/new.mjs']})};
 assert.equal(resolve({comments:[bad,approval]}).status,'REVIEW_REQUIRED');
});
test('missing, wrong-digest, non-Owner or revoked approval blocks preflight',()=>{
 assert.equal(resolve({comments:[candidateComment]}).status,'STANDING_POLICY_APPROVAL_REQUIRED');
 const wrong={...approval,body:standingPolicyApprovalPrefix+'b'.repeat(64)};
 assert.equal(resolve({comments:[candidateComment,wrong]}).status,'STANDING_POLICY_APPROVAL_REQUIRED');
 const other={...approval,user:{login:'other',id:1}};
 assert.equal(resolve({comments:[candidateComment,other]}).status,'STANDING_POLICY_APPROVAL_REQUIRED');
 const revoke={...approval,id:1002,created_at:new Date(now-10_000).toISOString(),body:standingPolicyRevokePrefix+policy};
 assert.equal(resolve({comments:[candidateComment,approval,revoke]}).status,'STANDING_POLICY_APPROVAL_REQUIRED');
});
test('later renewed Owner approval supersedes its prior revocation',()=>{
 const revoke={...approval,id:1002,created_at:new Date(now-20_000).toISOString(),body:standingPolicyRevokePrefix+policy};
 const renewed={...approval,id:1003,created_at:new Date(now-10_000).toISOString()};
 assert.equal(resolve({comments:[candidateComment,approval,revoke,renewed]}).status,'PREFLIGHT_ELIGIBLE');
});
test('wrong repository, workflow, branch, trigger or source SHA fail closed',()=>{
 for(const e of [
  {...event,repository:{...event.repository,id:1}},
  {...event,workflow_run:{...event.workflow_run,name:'Other'}},
  {...event,workflow_run:{...event.workflow_run,head_branch:'feature'}},
  {...event,workflow_run:{...event.workflow_run,event:'push'}},
  {...event,workflow_run:{...event.workflow_run,conclusion:'failure'}},
  {...event,workflow_run:{...event.workflow_run,head_sha:'bad'}}
 ])assert.equal(resolve({event:e}).status,'BLOCKED');
});
test('existing receipt marker suppresses duplicate Runner execution',()=>{
 const marker='<!-- independent-cas-candidate-preflight:'+id+' -->';
 assert.equal(resolve({comments:[candidateComment,approval,{id:1004,issue_url:url,user:{login:'github-actions[bot]'},body:marker}]}).status,'ALREADY_PREFLIGHTED');
 const spoof={id:1005,issue_url:url,user:{login:'untrusted-user'},body:marker};
 assert.equal(resolve({comments:[candidateComment,approval,spoof]}).status,'PREFLIGHT_ELIGIBLE');
});
test('missing comments fail closed',()=>assert.equal(resolve({comments:null}).status,'BLOCKED'));
