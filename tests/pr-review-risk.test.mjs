import test from 'node:test';
import assert from 'node:assert/strict';
import {compareOperationsEffects,classifyPullRequestRisk,classifyComparedPullRequestRisk,classifyGitHubComparison,observePullRequestRisk} from '../ci-approval/pr-review-risk.mjs';

test('routine docs, tests and ordinary source require neither Owner decision nor independent review',()=>{
  for(const files of [['docs/guide.md'],['tests/widget.test.mjs'],['agent-handoff/read-only-observer.mjs']]){
    const r=classifyPullRequestRisk(files);
    assert.equal(r.risk,'ROUTINE');
    assert.equal(r.ownerDecisionRequired,false);
    assert.equal(r.independentReviewRequired,false);
  }
});

test('sensitive path hints require effect assessment, not automatic Owner decision',()=>{
  for(const files of [['ci-approval/owner-delegation.mjs'],['.github/workflows/pc-job.yml'],['controller/receiver.mjs'],['approvals/policy.json'],['.github/CODEOWNERS']]){
    const r=classifyPullRequestRisk(files);
    assert.equal(r.risk,'REVIEW_EFFECTS',files[0]);
    assert.equal(r.requiresEffectReview,true);
    assert.equal(r.ownerDecisionRequired,false,files[0]);
    assert.equal(r.independentReviewRequired,false,files[0]);
  }
});

test('an explicitly named pre-existing policy can require independent review for a scoped PR',()=>{
  const r=classifyPullRequestRisk(['agent-handoff/deep-diagnostics-runner.mjs'],{
    existingIndependentReviewRequired:true
  });
  assert.equal(r.risk,'ROUTINE');
  assert.equal(r.independentReviewRequired,true);
});

test('mixed PR takes highest risk without inventing independent review',()=>{
  const r=classifyPullRequestRisk(['docs/guide.md','ci-approval/owner-delegation.mjs']);
  assert.equal(r.risk,'REVIEW_EFFECTS');
  assert.equal(r.ownerDecisionRequired,false);
  assert.equal(r.independentReviewRequired,false);
});

test('invalid or incomplete diff requires evidence rather than Owner assessment',()=>{
  for(const files of [null,[],['../escape'],['/root/file'],new Array(501).fill('a')]){
    const r=classifyPullRequestRisk(files);
    assert.equal(r.valid,false);
    assert.equal(r.risk,'UNKNOWN');
    assert.equal(r.ownerDecisionRequired,false);
    assert.equal(r.requiresEvidence,true);
    assert.equal(r.advisoryOnly,true);
    assert.equal(r.independentReviewRequired,false);
  }
  assert.equal(classifyPullRequestRisk(null,{existingIndependentReviewRequired:true}).independentReviewRequired,true);
});

test('Windows path separators are normalized before sensitivity classification',()=>{
  const r=classifyPullRequestRisk(['ci-approval\\owner-delegation.mjs']);
  assert.equal(r.risk,'REVIEW_EFFECTS');
  assert.equal(r.ownerDecisionRequired,false);
  assert.equal(r.independentReviewRequired,false);
});

test('approval directory documentation alone does not require Owner decision',()=>{
 for(const p of ['ci-approval/README.md','ci-approval/docs/guide.md'])assert.equal(classifyPullRequestRisk([p]).ownerDecisionRequired,false);
});

test('normalized traversal and absolute paths fail closed',()=>{
 for(const p of ['..\\escape','\\root\\file','C:\\file','a//b','a/./b','a/\u0000b'])assert.equal(classifyPullRequestRisk([p]).valid,false);
});
test('comparison must bind exact current base and head and complete file count',()=>{
 const expected={baseSha:'a'.repeat(40),headSha:'b'.repeat(40)};
 const e={...expected,complete:true,behindBy:0,fileCount:1,files:['docs/guide.md']};
 assert.equal(classifyComparedPullRequestRisk(e,expected).risk,'ROUTINE');
 for(const patch of [{baseSha:'c'.repeat(40)},{headSha:'c'.repeat(40)},{complete:false},{behindBy:-1},{fileCount:2}])
  assert.equal(classifyComparedPullRequestRisk({...e,...patch},expected).risk,'UNKNOWN');
 assert.equal(classifyComparedPullRequestRisk(e,expected,{existingIndependentReviewRequired:true}).independentReviewRequired,true);
});

test('GitHub compare adapter rejects stale, capped and incomplete evidence and checks renamed paths',()=>{
 const expected={baseSha:'a'.repeat(40),headSha:'b'.repeat(40)};
 const e={base_commit:{sha:expected.baseSha},merge_base_commit:{sha:expected.baseSha},status:'ahead',behind_by:0,total_commits:1,commits:[{sha:expected.headSha}],files:[{filename:'docs/guide.md',status:'modified'}]};
 assert.equal(classifyGitHubComparison(e,expected).risk,'ROUTINE');
 assert.equal(classifyGitHubComparison({...e,files:[{filename:'docs/guide.md',previous_filename:'ci-approval/owner-delegation.mjs',status:'renamed'}]},expected).risk,'REVIEW_EFFECTS');
 for(const patch of [{status:'diverged'},{total_commits:2},{files:Array(300).fill(e.files[0])},{files:[{filename:'docs/guide.md',status:'renamed'}]}])
  assert.equal(classifyGitHubComparison({...e,...patch},expected).risk,'UNKNOWN');
});

test('live observer uses exact public API snapshots and rejects concurrent drift',async()=>{
 const repository='ansqhd5774-Choi/zgmini-pc-control',base='a'.repeat(40),head='b'.repeat(40);
 for(const drift of [false,true]){
  let reads=0;
  const fetchImpl=async url=>{
   let data;
   if(url.endsWith('/pulls/4747'))data={state:'open',base:{ref:'main',repo:{full_name:repository}},head:{sha:head,repo:{full_name:repository}}};
   else if(url.endsWith('/branches/main'))data={commit:{sha:++reads===2&&drift?'c'.repeat(40):base}};
   else {assert.ok(url.endsWith('/compare/'+base+'...'+head));data={base_commit:{sha:base},merge_base_commit:{sha:base},status:'ahead',behind_by:0,total_commits:1,commits:[{sha:head}],files:[{filename:'docs/guide.md',status:'modified'}]};}
   return {ok:true,json:async()=>data};
  };
  assert.equal((await observePullRequestRisk({repository,number:4747,fetchImpl})).risk,drift?'UNKNOWN':'ROUTINE');
 }
 assert.equal((await observePullRequestRisk({repository,number:4747,fetchImpl:async()=>({ok:false})})).risk,'UNKNOWN');
});

test('diverged PR has advisory risk without granting integration readiness',()=>{
 const expected={baseSha:'a'.repeat(40),headSha:'b'.repeat(40)};
 const e={base_commit:{sha:expected.baseSha},merge_base_commit:{sha:'c'.repeat(40)},status:'diverged',behind_by:9,total_commits:1,commits:[{sha:expected.headSha}],files:[{filename:'docs/guide.md',status:'modified'}]};
 const r=classifyGitHubComparison(e,expected,{existingIndependentReviewRequired:true});
 assert.equal(r.risk,'ROUTINE');
 assert.equal(r.advisoryOnly,true);
 assert.equal(r.baseBehindBy,9);
 assert.equal(r.requiresIntegrationCheck,true);
 assert.equal(r.independentReviewRequired,true);
});

test('documentation and test files under sensitive implementation directories do not create Owner approval gates',()=>{
 for(const p of [
  'controller/README.md',
  'controller/docs/recovery-design.md',
  'controller/tests/receiver.test.mjs',
  'ci-approval/tests/native-receiver.test.mjs',
  'approvals/docs/manifest-format.md',
  'sidecar-b/__tests__/contract.spec.mjs'
 ]){
  const r=classifyPullRequestRisk([p]);
  assert.equal(r.risk,'ROUTINE',p);
  assert.equal(r.ownerDecisionRequired,false,p);
 }
});

test('executable authority sources and operational approval manifests require effect assessment',()=>{
 for(const p of [
  'controller/receiver.mjs',
  'ci-approval/native-receiver-observe.mjs',
  'approvals/writer-updates/current.json',
  'sidecar-b/dispatch.mjs',
  '.github/workflows/pc-job.yml'
 ]){
  const r=classifyPullRequestRisk([p]);
  assert.equal(r.risk,'REVIEW_EFFECTS',p);
  assert.equal(r.requiresEffectReview,true);
  assert.equal(r.ownerDecisionRequired,false,p);
 }
});

test('operations comparison distinguishes listed authority changes from tuning',()=>{
 const base={schema:'ZGMINI_PC_OPERATIONS_V1',allowedActors:['owner'],mutationsEnabled:false,controlRepository:'a/b',sourceRepository:'a/c',operations:{read:{grade:'A',timeoutSeconds:60}}};
 const compare=patch=>compareOperationsEffects(base,{...base,...patch});
 assert.equal(compare({operations:{read:{grade:'A',timeoutSeconds:90}}}).state,'NO_LISTED_AUTHORITY_CHANGE');
 for(const patch of [{allowedActors:['owner','other']},{mutationsEnabled:true},{sourceRepository:'a/d'},{operations:{read:{grade:'B'}}},{operations:{...base.operations,extra:{grade:'A'}}}])
  assert.equal(compare(patch).state,'AUTHORITY_CHANGE_DETECTED');
 assert.equal(compare({operations:{read:{grade:'X'}}}).state,'UNKNOWN');
 assert.equal(compare({}).advisoryOnly,true);
});

test('live observer compares immutable operations config and reports missing evidence',async()=>{
 const repository='ansqhd5774-Choi/zgmini-pc-control',base='a'.repeat(40),head='b'.repeat(40);
 const config={schema:'ZGMINI_PC_OPERATIONS_V1',allowedActors:['owner'],mutationsEnabled:false,operations:{read:{grade:'A'}}};
 for(const missing of [false,true]){
  const reads=[];
  const fetchImpl=async url=>{
   let data;
   if(url.endsWith('/pulls/5154'))data={state:'open',base:{ref:'main',repo:{full_name:repository}},head:{sha:head,repo:{full_name:repository}}};
   else if(url.endsWith('/branches/main'))data={commit:{sha:base}};
   else if(url.includes('/contents/')){
    reads.push(url);
    return {ok:!missing,text:async()=>JSON.stringify({...config,mutationsEnabled:url.endsWith(head)})};
   }else data={base_commit:{sha:base},merge_base_commit:{sha:base},status:'ahead',behind_by:0,total_commits:1,commits:[{sha:head}],files:[{filename:'config/operations.json',status:'modified'}]};
   return {ok:true,json:async()=>data};
  };
  const result=await observePullRequestRisk({repository,number:5154,fetchImpl});
  assert.equal(result.risk,'REVIEW_EFFECTS');
  assert.equal(result.operationsEffects.state,missing?'UNKNOWN':'AUTHORITY_CHANGE_DETECTED');
  assert.equal(result.ownerDecisionRequired,false);
  assert.equal(result.advisoryOnly,true);
  assert.equal(reads.length,2);
  assert.ok(reads.some(u=>u.endsWith('?ref='+base)));
  assert.ok(reads.some(u=>u.endsWith('?ref='+head)));
 }
});
