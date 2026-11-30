// Historical two-PC workflow assertions use immutable fixtures; current topology is tested in single-operating-pc.test.mjs.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {sourceEventMatches} from '../ci-approval/native-publisher-entry.mjs';
test('next-generation source review wakes only existing installed-policy publisher',()=>{
 const y=fs.readFileSync(new URL('./fixtures/retired-two-pc/workflows/ci-native-auto-publish.yml',import.meta.url),'utf8');
 assert.ok(y.includes("workflows: ['ZGMINI Controller Maintenance Source Tests', 'ZGMINI Native Writer B Source Review']"));
 const a=y.slice(y.indexOf('issue-approved-native-a:'),y.indexOf('issue-approved-native-writer-b:'));
 assert.ok(a.includes("github.event.repository.private == true"));assert.ok(a.includes("github.event.workflow_run.name == 'ZGMINI Controller Maintenance Source Tests'"));
 assert.equal(y.includes('workflow_dispatch:'),false);assert.ok(y.includes("vars.ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED == 'true'"));
});
test('review completion cannot match the consumed generation or a different source',()=>{
 const p={effect:'B_WRITER_SOURCE',enabled:true,repositoryVisibility:'public',nativeWriterBExecutionEnabled:true,installedControllerSha:'b'.repeat(40),nativeWriterBControlSha:'c'.repeat(40),nativeWriterBAdapterSha256:'d'.repeat(64),sourceRunMode:'EVENT_COMPLETION_V1',sourceAttempt:1,sourceWorkflowId:434557874,sourceWorkflowPath:'.github/workflows/native-writer-b-source-review.yml',sourceHeadSha:'a'.repeat(40)};
 const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false};
 const event={action:'completed',repository:repo,workflow_run:{id:100,workflow_id:p.sourceWorkflowId,path:p.sourceWorkflowPath,head_sha:p.sourceHeadSha,run_attempt:1,event:'pull_request',status:'completed',conclusion:'success',repository:repo,head_repository:repo}};
 const env={GITHUB_EVENT_NAME:'workflow_run',GITHUB_REPOSITORY:repo.full_name,GITHUB_REF:'refs/heads/main',ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED:'true'};
 assert.equal(sourceEventMatches(event,env,p),true);
 for(const patch of [{sourceHeadSha:'b'.repeat(40)},{sourceWorkflowId:416355595},{sourceWorkflowPath:'.github/workflows/controller-maintenance-source-tests.yml'}])assert.equal(sourceEventMatches(event,env,{...p,...patch}),false);
 assert.equal(sourceEventMatches(event,{...env,ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED:'false'},p),false);
});
