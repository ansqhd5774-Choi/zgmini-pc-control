import test from 'node:test';
import assert from 'node:assert/strict';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
import {installSourceFiles} from '../tools/independent-cas-install.mjs';
import {
 standingPolicySchema,standingPolicyTemplate,runtimeBundlePaths,deploymentPaths,
 protectedBootstrapPaths,classifyStandingPolicyChange,installSourceFiles as pureInstallSourceFiles
} from '../tools/independent-cas-standing-policy.mjs';

test('standing policy runtime scope is exactly the existing ordered 16-module bundle',()=>{
 assert.equal(runtimeBundlePaths.length,16);
 assert.deepEqual(runtimeBundlePaths,independentCasFiles);
 assert.notEqual(runtimeBundlePaths,deploymentPaths);
 assert.equal(deploymentPaths,independentCasFiles);
 assert.equal(new Set(runtimeBundlePaths).size,16);
 const classified=[...runtimeBundlePaths,...protectedBootstrapPaths];
 assert.equal(classified.length,installSourceFiles.length);
 assert.deepEqual([...classified].sort(),[...installSourceFiles].sort());
});

test('installer, Guardian, lease, policy report and refresh workflow are protected outside runtime scope',()=>{
 assert.equal(protectedBootstrapPaths.length,20);
 assert.deepEqual(classifyStandingPolicyChange(protectedBootstrapPaths).classification,'REVIEW_REQUIRED');
 assert.deepEqual(classifyStandingPolicyChange(protectedBootstrapPaths).reason,'PROTECTED_BOOTSTRAP_CHANGE');
 assert.equal(runtimeBundlePaths.some(p=>protectedBootstrapPaths.includes(p)),false);
});

test('runtime-only path changes remain within the standing-policy candidate scope but grant no authority',()=>{
 const result=classifyStandingPolicyChange([
  'tools/independent-controller-b-observation.mjs',
  'tools/independent-cas-writer-observation.mjs'
 ]);
 assert.equal(result.classification,'WITHIN_STANDING_POLICY_SCOPE');
 assert.equal(result.reason,'FIXED_RUNTIME_BUNDLE_PATHS_ONLY');
 assert.equal(result.authorizationGranted,false);
 assert.equal(result.executionAuthorized,false);
 assert.deepEqual(result.runtimePaths,[
  'tools/independent-cas-writer-observation.mjs',
  'tools/independent-controller-b-observation.mjs'
 ]);
});

test('any protected bootstrap change forces review even when runtime paths also changed',()=>{
 const result=classifyStandingPolicyChange([
  'tools/independent-controller-b-observation.mjs',
  'tools/independent-cas-install.mjs'
 ]);
 assert.equal(result.classification,'REVIEW_REQUIRED');
 assert.equal(result.reason,'PROTECTED_BOOTSTRAP_CHANGE');
 assert.deepEqual(result.protectedPaths,['tools/independent-cas-install.mjs']);
 assert.equal(result.runtimePaths.length,1);
 assert.equal(result.authorizationGranted,false);
});

test('unknown paths and mixed protected/out-of-scope changes fail closed',()=>{
 const unknown=classifyStandingPolicyChange(['controller/new-feature.mjs']);
 assert.equal(unknown.classification,'REVIEW_REQUIRED');
 assert.equal(unknown.reason,'OUT_OF_SCOPE_PATH_CHANGE');
 const mixed=classifyStandingPolicyChange([
  'watchdog-b/guardian-rotate.vbs','controller/new-feature.mjs'
 ]);
 assert.equal(mixed.classification,'REVIEW_REQUIRED');
 assert.equal(mixed.reason,'MIXED_PROTECTED_AND_OUT_OF_SCOPE');
});

test('empty, invalid, aliased, traversal and duplicate path sets never become candidates',()=>{
 assert.equal(classifyStandingPolicyChange([]).classification,'NO_CHANGE');
 for(const paths of [
  null,
  [''],
  ['/absolute/path'],
  ['../escape.mjs'],
  ['tools\\unsafe.mjs'],
  ['tools/./unsafe.mjs'],
  ['tools/a.mjs','tools/a.mjs']
 ]){
  const result=classifyStandingPolicyChange(paths);
  assert.equal(result.classification,'REVIEW_REQUIRED');
  assert.equal(result.authorizationGranted,false);
 }
});

test('standing policy template is an unapproved scope definition, not an activation',()=>{
 assert.equal(standingPolicyTemplate.schema,standingPolicySchema);
 assert.equal(standingPolicyTemplate.version,1);
 assert.equal(standingPolicyTemplate.operation,'UPGRADE_16_TO_16_WRITER_A');
 assert.equal(standingPolicyTemplate.approvalState,'NOT_APPROVED');
 assert.equal(standingPolicyTemplate.policyApprovalRequired,true);
 assert.equal(standingPolicyTemplate.executionAuthorized,false);
 assert.equal(standingPolicyTemplate.installationAuthorized,false);
});

test('exact companion test does not block runtime candidate; unrelated and protected paths still do',()=>{
 const runtime='tools/independent-cas-watchdog-runtime.mjs';
 const companion='tests/independent-cas-watchdog-runtime.test.mjs';
 assert.equal(classifyStandingPolicyChange([runtime,companion]).classification,'WITHIN_STANDING_POLICY_SCOPE');
 assert.equal(classifyStandingPolicyChange([companion]).classification,'REVIEW_REQUIRED');
 assert.equal(classifyStandingPolicyChange([runtime,'tests/unrelated.test.mjs']).classification,'REVIEW_REQUIRED');
 assert.equal(classifyStandingPolicyChange([runtime,companion,'tools/runner-watchdog.mjs']).classification,'REVIEW_REQUIRED');
});

test('pure policy and installer expose the same canonical ordered source inventory',()=>{
 assert.equal(pureInstallSourceFiles,installSourceFiles);
 assert.deepEqual(pureInstallSourceFiles,[...runtimeBundlePaths,...protectedBootstrapPaths]);
 assert.equal(Object.isFrozen(pureInstallSourceFiles),true);
});

test('deployment inventory does not grant approval to protected activation dependencies',()=>{
 for(const p of ['tools/independent-cas-standing-policy.mjs','tools/independent-cas-candidate.mjs','tools/independent-cas-candidate-preflight.mjs']){
  assert.ok(installSourceFiles.includes(p));
  assert.ok(!runtimeBundlePaths.includes(p));
  assert.equal(classifyStandingPolicyChange([p]).reason,'PROTECTED_BOOTSTRAP_CHANGE');
 }
});
