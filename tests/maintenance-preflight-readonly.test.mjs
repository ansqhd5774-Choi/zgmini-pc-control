import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inspectMaintenancePreflight} from '../tools/maintenance-preflight-readonly.mjs';

test('preflight is inert outside an independent Windows operator process',()=>{
 const result=inspectMaintenancePreflight({platform:'linux',env:{}});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'OPERATOR_WINDOWS_CONTEXT_REQUIRED');
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
});
test('preflight refuses Actions and Runner contexts before touching host paths',()=>{
 for(const env of [{GITHUB_ACTIONS:'true'},{RUNNER_NAME:'runner'}]){
  const result=inspectMaintenancePreflight({platform:'win32',env});
  assert.equal(result.status,'STATE_UNKNOWN');
  assert.equal(result.code,'OPERATOR_WINDOWS_CONTEXT_REQUIRED');
 }
});
test('preflight reports unknown rather than authorization when trusted roots are unavailable',()=>{
 const result=inspectMaintenancePreflight({platform:'win32',env:{},root:'Z:/missing',repoRoot:'Z:/missing-repo'});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
 assert.equal(result.checks.acl,'NOT_POLICY_VERIFIED');
});
