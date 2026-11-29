import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {
 nextRuntimeFiles,requireHandoffApproval,approvedPolicyOnlyHandoff,
 approvedHandoffCiPolicy,handoffFilePlan
} from '../tools/handoff-maintenance.mjs';

const proposal=JSON.parse(readFileSync(new URL(
 '../approvals/maintenance-handoffs/3bef39966e43994152950dd821c24871cd83a1bc.json',import.meta.url),'utf8'));
const oldSource='e588d2f42e49d5cad734ce6137ada510387810d4';
const targetSource='3bef39966e43994152950dd821c24871cd83a1bc';
const oldWorkflow='096ed86c8ce75bc5a3a71d638ea57606d6b1d820';
const newWorkflow='de8959f3bca02f50da5d1459290d21410bac1f5d';
const oldPolicy={...proposal.ciControllerBPolicy,workflowBlobSha:oldWorkflow};
const before=()=>({
 schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',
 sourceSha:oldSource,startupSha256:'a'.repeat(64),
 files:Object.fromEntries(nextRuntimeFiles.map(rel=>[rel,proposal.files[rel]])),
 ciControllerBPolicy:oldPolicy
});

test('policy-only Public V2 handoff is exact and limited to workflow blob pin',()=>{
 assert.equal(proposal.schema,'ZGMINI_MAINTENANCE_HANDOFF_V2');
 assert.equal(proposal.transition,'SEVEN_TO_SEVEN');
 assert.equal(proposal.installedSha,oldSource);
 assert.equal(proposal.targetSha,targetSource);
 assert.equal(proposal.approved,true);
 assert.equal(proposal.runtimeChangedFiles.length,0);
 assert.equal(proposal.ciControllerBPolicy.schema,'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2');
 assert.equal(proposal.ciControllerBPolicy.workflowId,430972394);
 assert.equal(proposal.ciControllerBPolicy.workflowBlobSha,newWorkflow);
 assert.equal(proposal.ciControllerBPolicy.workflowPath,'.github/workflows/ci-approval-controller-b.yml');
 assert.equal(proposal.ciControllerBPolicy.repositoryVisibility,'public');
 assert.equal(proposal.ciControllerBPolicy.installedSha,'66b8a66c6112441576917e0ac9fbe4d39cbd5eea');
 assert.equal(proposal.ciControllerBPolicy.targetSha,'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807');
 assert.equal(proposal.ciControllerBPolicy.manifestSha256,'8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a');
 assert.equal(requireHandoffApproval(proposal,targetSource,oldSource),'SEVEN_TO_SEVEN');
 const pre=before();
 assert.equal(approvedPolicyOnlyHandoff(pre,proposal,targetSource),true);
 assert.deepEqual(handoffFilePlan('SEVEN_TO_SEVEN',pre.files,proposal.files,{
  before:pre,approval:proposal,target:targetSource
 }).writes,[]);
 const next={...pre,sourceSha:targetSource,
  files:Object.fromEntries(nextRuntimeFiles.map(rel=>[rel,proposal.files[rel]]))};
 assert.deepEqual(approvedHandoffCiPolicy(pre,proposal,next),proposal.ciControllerBPolicy);
 assert.notEqual(newWorkflow,oldWorkflow);
});

test('all nine policy-only handoff source hashes match the exact current checkout',()=>{
 assert.equal(Object.keys(proposal.files).length,9);
 for(const [rel,expected] of Object.entries(proposal.files)){
  assert.match(expected,/^[a-f0-9]{64}$/);
  const actual=createHash('sha256').update(readFileSync(new URL('../'+rel,import.meta.url))).digest('hex');
  assert.equal(actual,expected,rel);
 }
});

test('handoff approval PR reference is exact and policy proposal does not widen authority',()=>{
 assert.match(proposal.publisherApprovalRef,
  /^https:\/\/github\.com\/ansqhd5774-Choi\/zgmini-pc-control\/pull\/[1-9][0-9]*$/);
 assert.equal(proposal.ciControllerBPolicy.allowAll,undefined);
 assert.equal(proposal.ciControllerBPolicy.repositoryVisibility,'public');
 assert.equal(proposal.ciControllerBPolicy.workflowBlobSha,newWorkflow);
 assert.equal(proposal.effects.some(x=>/^(?:Enable|Change|Create|Dispatch|Run|Widen)\\b/i.test(x)),false);
});
