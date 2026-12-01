import test from 'node:test';import assert from 'node:assert/strict';import{evaluateMainCandidate,resolveMainCommitPullRequestAssociation,resolveMergedMainPullRequest,standingPolicyDigest,requiredCandidateWorkflows,candidateSchema}from'../tools/independent-cas-candidate.mjs';
const S='a'.repeat(40),E={action:'completed',repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false},workflow_run:{event:'push',head_branch:'main',head_sha:S,status:'completed',conclusion:'success',repository:{id:1442936296},head_repository:{id:1442936296}}},R=requiredCandidateWorkflows.map((name,i)=>({id:100+i,run_number:i+1,name,head_sha:S,head_branch:'main',event:'push',status:'completed',conclusion:'success'})),P=['tools/independent-cas-writer-observation.mjs'];
test('policy digest is deterministic SHA-256',()=>{assert.match(standingPolicyDigest(),/^[a-f0-9]{64}$/);assert.equal(standingPolicyDigest(),standingPolicyDigest());});
test('exact Main SHA plus required CI PASS yields candidate with no authority',()=>{const x=evaluateMainCandidate({event:E,workflowRuns:R,changedPaths:P});assert.equal(x.status,'CANDIDATE_CREATED');assert.equal(x.candidate.schema,candidateSchema);assert.equal(x.candidate.mainCommitSha,S);assert.equal(x.candidate.approvalState,'NOT_APPROVED');assert.equal(x.candidate.executionAuthorized,false);assert.equal(x.candidate.installationAuthorized,false);});
test('candidate id is stable for same Main SHA and policy',()=>{const a=evaluateMainCandidate({event:E,workflowRuns:R,changedPaths:P}),b=evaluateMainCandidate({event:E,workflowRuns:R,changedPaths:[...P].reverse()});assert.equal(a.candidate.candidateId,b.candidate.candidateId);});
test('different SHA, failed, incomplete, or PR CI is insufficient',()=>{for(const bad of [R.map(x=>({...x,head_sha:'b'.repeat(40)})),R.map(x=>({...x,conclusion:'failure'})),R.map(x=>({...x,event:'pull_request'})),R.map(x=>({...x,status:'in_progress',conclusion:null}))])assert.equal(evaluateMainCandidate({event:E,workflowRuns:bad,changedPaths:P}).status,'WAITING_FOR_REQUIRED_CI');});
test('wrong repo, branch, event and invalid SHA fail closed',()=>{for(const e of [{...E,repository:{...E.repository,id:1}},{...E,workflow_run:{...E.workflow_run,head_branch:'feature'}},{...E,workflow_run:{...E.workflow_run,event:'workflow_dispatch'}},{...E,workflow_run:{...E.workflow_run,head_sha:'bad'}}])assert.equal(evaluateMainCandidate({event:e,workflowRuns:R,changedPaths:P}).status,'REVIEW_REQUIRED');});
test('protected or unknown paths require review and never grant authority',()=>{const x=evaluateMainCandidate({event:E,workflowRuns:R,changedPaths:[...P,'tools/independent-cas-install.mjs']});assert.equal(x.status,'REVIEW_REQUIRED');assert.equal(x.candidate.executionAuthorized,false);});
test('empty paths create no candidate',()=>{assert.equal(evaluateMainCandidate({event:E,workflowRuns:R,changedPaths:[]}).status,'NO_CHANGE');});
test('newest exact-SHA failed or in-progress run overrides an older successful run',()=>{for(const latest of [{status:'completed',conclusion:'failure'},{status:'in_progress',conclusion:null}]){const runs=[...R,{...R[0],id:999,run_number:999,...latest}];assert.equal(evaluateMainCandidate({event:E,workflowRuns:runs,changedPaths:P}).status,'WAITING_FOR_REQUIRED_CI');}});

const mergedPr={
 number:4961,state:'closed',merged_at:'2026-11-30T21:15:54Z',
 merge_commit_sha:S,
 base:{ref:'main',repo:{id:1442936296},user:{id:327938088}},
 head:{ref:'codex/fix',sha:'b'.repeat(40),repo:{id:1442936296},user:{id:327938088}},
 merged_by:{id:327938088}
};
test('squash-merged Main commit is linked to its exact closed Owner PR',()=>{
 const selected=resolveMergedMainPullRequest({pullRequests:[mergedPr],mergeCommitSha:S});
 assert.equal(selected,mergedPr);
});
test('open reverse PR whose head contains Main SHA is not a merge association',()=>{
 const reverse={...mergedPr,state:'open',merged_at:null,merge_commit_sha:null,base:{...mergedPr.base,ref:'codex/role-branch'},head:{...mergedPr.head,ref:'main',sha:S}};
 assert.equal(resolveMergedMainPullRequest({pullRequests:[reverse],mergeCommitSha:S}),null);
});
test('wrong base, fork head, wrong merger, or different merge SHA fail closed',()=>{
 const cases=[
  {...mergedPr,base:{...mergedPr.base,ref:'release'}},
  {...mergedPr,head:{...mergedPr.head,repo:{id:9},user:{id:9}}},
  {...mergedPr,merged_by:{id:9}},
  {...mergedPr,merge_commit_sha:'b'.repeat(40)}
 ];
 for(const pr of cases)assert.equal(resolveMergedMainPullRequest({pullRequests:[pr],mergeCommitSha:S}),null);
});
test('ambiguous duplicate merged PR associations fail closed',()=>{
 assert.equal(resolveMergedMainPullRequest({pullRequests:[mergedPr,{...mergedPr,number:4962}],mergeCommitSha:S}),null);
});

test('lightweight commit PR association accepts numeric repository IDs only as a lookup hint',()=>{
 const summary={number:4961,merge_commit_sha:S,base:{ref:'main',repo:1442936296},head:{repo:1442936296}};
 assert.equal(resolveMainCommitPullRequestAssociation({pullRequests:[summary],mergeCommitSha:S}),summary);
});
test('lightweight PR association rejects wrong merge SHA, branch, fork and ambiguity',()=>{
 const summary={number:4961,merge_commit_sha:S,base:{ref:'main',repo:1442936296},head:{repo:1442936296}};
 const bad=[
  {...summary,merge_commit_sha:'b'.repeat(40)},
  {...summary,base:{...summary.base,ref:'feature'}},
  {...summary,head:{repo:9}}
 ];
 for(const pr of bad)assert.equal(resolveMainCommitPullRequestAssociation({pullRequests:[pr],mergeCommitSha:S}),null);
 assert.equal(resolveMainCommitPullRequestAssociation({pullRequests:[summary,{...summary,number:4962}],mergeCommitSha:S}),null);
});

test('runtime and exact companion test create a non-authorizing candidate',()=>{const x=evaluateMainCandidate({event:E,workflowRuns:R,changedPaths:[...P,'tests/independent-cas-writer-observation.test.mjs']});assert.equal(x.status,'CANDIDATE_CREATED');assert.equal(x.candidate.executionAuthorized,false);assert.deepEqual(x.candidate.outOfScopePaths,[]);});
