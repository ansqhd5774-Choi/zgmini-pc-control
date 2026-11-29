import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyPullRequestRisk} from '../ci-approval/pr-review-risk.mjs';
test('docs, tests and ordinary source changes require no extra reviewer or Owner approval',()=>{
 for(const files of [['docs/guide.md'],['tests/widget.test.mjs'],['agent-handoff/read-only-observer.mjs']]){
  const r=classifyPullRequestRisk(files);assert.equal(r.risk,'ROUTINE');assert.equal(r.ownerDecisionRequired,false);
 }
});
test('sensitive authority changes are flagged for existing Owner decision, not independent reviewer assignment',()=>{
 for(const files of [['ci-approval/owner-delegation.mjs'],['.github/workflows/pc-job.yml'],['controller/receiver.mjs'],['approvals/policy.json'],['.github/CODEOWNERS']]){
  const r=classifyPullRequestRisk(files);assert.equal(r.risk,'SENSITIVE',files[0]);assert.equal(r.ownerDecisionRequired,true,files[0]);assert.equal('independentReviewRequired' in r,false);
 }
});
test('mixed PR takes the highest risk but does not invent an independent reviewer requirement',()=>{
 const r=classifyPullRequestRisk(['docs/guide.md','ci-approval/owner-delegation.mjs']);assert.equal(r.ownerDecisionRequired,true);assert.equal('independentReviewRequired' in r,false);
});
test('invalid or incomplete diff is flagged for Owner decision and fails closed',()=>{
 for(const files of [null,[],['../escape'],['/root/file'],new Array(501).fill('a')])assert.equal(classifyPullRequestRisk(files).ownerDecisionRequired,true);
});
