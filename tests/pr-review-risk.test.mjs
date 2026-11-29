import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyPullRequestRisk} from '../ci-approval/pr-review-risk.mjs';
test('docs, tests and ordinary source changes do not require extra independent review',()=>{
 for(const files of [['docs/guide.md'],['tests/widget.test.mjs'],['agent-handoff/read-only-observer.mjs']]){
  const r=classifyPullRequestRisk(files);assert.equal(r.risk,'ROUTINE');assert.equal(r.independentReviewRequired,false);
 }
});
test('approval, permission, workflow authority and PC installation changes require independent review',()=>{
 for(const files of [['ci-approval/owner-delegation.mjs'],['.github/workflows/pc-job.yml'],['controller/receiver.mjs'],['approvals/policy.json'],['.github/CODEOWNERS']]){
  const r=classifyPullRequestRisk(files);assert.equal(r.risk,'SENSITIVE',files[0]);assert.equal(r.independentReviewRequired,true,files[0]);
 }
});
test('mixed PR takes the highest risk',()=>{
 assert.equal(classifyPullRequestRisk(['docs/guide.md','ci-approval/owner-delegation.mjs']).independentReviewRequired,true);
});
test('invalid or incomplete diff fails closed',()=>{
 for(const files of [null,[],['../escape'],['/root/file'],new Array(501).fill('a')])assert.equal(classifyPullRequestRisk(files).independentReviewRequired,true);
});
