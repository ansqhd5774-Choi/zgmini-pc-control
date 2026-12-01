import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {evaluateCandidatePreflight,preflightAdmissionSchema,preflightReceiptMaxAgeMs,standingPolicyApprovalCommand} from '../tools/independent-cas-candidate-preflight.mjs';
import {standingPolicyDigest,requiredCandidateWorkflows,candidateSchema,candidateRepository,candidateRepositoryId} from '../tools/independent-cas-candidate.mjs';
import {standingPolicyTemplate} from '../tools/independent-cas-standing-policy.mjs';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
import {installSourceFiles} from '../tools/independent-cas-install.mjs';

const now=Date.parse('2026-12-01T00:00:00.000Z'),sha='a'.repeat(40),h='b'.repeat(64),uuid='12345678-1234-4123-8123-123456789abc';
const pd=standingPolicyDigest(),candidateId=createHash('sha256').update([String(candidateRepositoryId),sha,pd].join(':')).digest('hex');
const paths=[independentCasFiles[0],independentCasFiles[4]];
const candidate={schema:candidateSchema,candidateId,repository:candidateRepository,repositoryId:candidateRepositoryId,
 mainCommitSha:sha,policySchema:standingPolicyTemplate.schema,policyVersion:standingPolicyTemplate.version,policyDigest:pd,
 requiredCi:requiredCandidateWorkflows.map((name,i)=>({name,runId:100+i,runAttempt:1})),changedPaths:paths,
 classification:'WITHIN_STANDING_POLICY_SCOPE',classificationReason:'FIXED_RUNTIME_BUNDLE_PATHS_ONLY',
 runtimePaths:[...paths].sort(),protectedPaths:[],outOfScopePaths:[],
 approvalState:'NOT_APPROVED',executionAuthorized:false,installationAuthorized:false,candidateOnly:true};
const receipt={schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',requestId:uuid,issueNumber:9001,status:'PASS',
 mode:'UPGRADE_16_TO_16_WRITER_A',runnerName:'zgmini-pc-01',sourceSha:sha,
 preimageManifestSha256:h,preimageSourceSha256:h,preimageBundleManifestSha256:h,receiptPathAclSha256:h,
 preimageBundleFiles:Object.fromEntries(independentCasFiles.map(p=>[p,h])),
 sourceFileHashes:Object.fromEntries(installSourceFiles.map(p=>[p,h])),
 installedModuleCount:16,expectedNewModules:[],newModulePresent:false,aclWrites:0,executionAuthorized:false,installationAuthorized:false,observedAtUtc:new Date(now-60_000).toISOString()};
const createdAt=new Date(now-60_000).toISOString();
const approval={id:9002,issue_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751',user:{login:'ansqhd5774-Choi',id:327938088},body:standingPolicyApprovalCommand(pd),created_at:new Date(now-120_000).toISOString()};
const evaluate=(overrides={})=>evaluateCandidatePreflight({candidate,preflightReceipt:receipt,preflightReceiptCreatedAt:createdAt,approvalComment:approval,now,...overrides});

test('exact candidate, fresh 16-module receipt and digest-bound Owner comment admit policy only',()=>{
 const r=evaluate();assert.equal(r.schema,preflightAdmissionSchema);assert.equal(r.status,'POLICY_ADMITTED');
 assert.equal(r.admitted,true);assert.equal(r.candidateId,candidateId);assert.equal(r.mainCommitSha,sha);
 assert.equal(r.preflightRequestId,uuid);assert.equal(r.executionAuthorized,false);assert.equal(r.installationAuthorized,false);
});
test('missing explicit Owner approval does not admit',()=>{
 const r=evaluate({approvalComment:null});assert.equal(r.status,'STANDING_POLICY_APPROVAL_REQUIRED');
 assert.equal(r.admitted,false);assert.equal(r.requiredComment,standingPolicyApprovalCommand(pd));
});
test('non-owner or wrong-digest approval comment cannot admit',()=>{
 for(const comment of [{...approval,user:{login:'someone-else',id:1}},{...approval,body:standingPolicyApprovalCommand('c'.repeat(64))},
  {...approval,user:{login:'ansqhd5774-Choi',id:1}},{...approval,created_at:'not-a-date'},
  {...approval,issue_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4773'}])
  assert.equal(evaluate({approvalComment:comment}).status,'STANDING_POLICY_APPROVAL_REQUIRED');
});
test('review-required bootstrap candidate is never admitted',()=>{
 const c={...candidate,classification:'REVIEW_REQUIRED',classificationReason:'OUT_OF_SCOPE_PATH_CHANGE',runtimePaths:[],outOfScopePaths:['tools/independent-cas-install.mjs']};
 assert.equal(evaluate({candidate:c}).status,'REVIEW_REQUIRED');
});
test('candidate policy digest, ID, repo and commit are exact-bound',()=>{
 for(const c of [{...candidate,mainCommitSha:'c'.repeat(40)},{...candidate,policyDigest:'c'.repeat(64)},
  {...candidate,candidateId:'c'.repeat(64)},{...candidate,repositoryId:1},
  {...candidate,requiredCi:[candidate.requiredCi[0],{...candidate.requiredCi[1],runId:0}]}])
  assert.equal(evaluate({candidate:c}).status,'REVIEW_REQUIRED');
});
test('preflight is required and cannot be reused for another source SHA',()=>{
 assert.equal(evaluate({preflightReceipt:null}).status,'PREFLIGHT_REQUIRED');
 assert.equal(evaluate({preflightReceipt:{...receipt,sourceSha:'c'.repeat(40)}}).status,'PREFLIGHT_RECEIPT_INVALID');
});
test('receipt older than 15 minutes or future dated is stale',()=>{
 assert.equal(evaluate({preflightReceiptCreatedAt:new Date(now-preflightReceiptMaxAgeMs-1).toISOString()}).status,'PREFLIGHT_RECEIPT_STALE');
 assert.equal(evaluate({preflightReceiptCreatedAt:new Date(now+1000).toISOString()}).status,'PREFLIGHT_RECEIPT_STALE');
});
test('missing or extra hashes, ACL drift, nonzero writes and new modules fail closed',()=>{
 const bad=[
  {...receipt,preimageBundleFiles:{...receipt.preimageBundleFiles,[independentCasFiles[0]]:undefined}},
  {...receipt,preimageBundleFiles:{...receipt.preimageBundleFiles,'unknown.mjs':h}},
  {...receipt,sourceFileHashes:{...receipt.sourceFileHashes,'untracked.mjs':h}},
  {...receipt,receiptPathAclSha256:'bad'},{...receipt,aclWrites:1},
  {...receipt,expectedNewModules:['new-module.mjs']},{...receipt,newModulePresent:true},
  {...receipt,executionAuthorized:true},{...receipt,installationAuthorized:true}
 ];
 for(const item of bad)assert.equal(evaluate({preflightReceipt:item}).status,'PREFLIGHT_RECEIPT_INVALID');
});
test('preflight request, issue and Runner identity are mandatory',()=>{
 assert.equal(evaluate({preflightReceipt:{...receipt,requestId:'bad'}}).status,'PREFLIGHT_RECEIPT_INVALID');
 assert.equal(evaluate({preflightReceipt:{...receipt,runnerName:'unknown-host'}}).status,'PREFLIGHT_RECEIPT_INVALID');
 assert.equal(evaluate({preflightReceipt:{...receipt,issueNumber:0}}).status,'PREFLIGHT_RECEIPT_INVALID');
});
test('receipt created_at and complete source hash inventory are required',()=>{
 assert.equal(evaluate({preflightReceiptCreatedAt:null}).status,'PREFLIGHT_RECEIPT_STALE');
 assert.equal(evaluate({preflightReceipt:{...receipt,sourceFileHashes:{}}}).status,'PREFLIGHT_RECEIPT_INVALID');
});
