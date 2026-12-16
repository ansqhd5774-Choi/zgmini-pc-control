import test from 'node:test';
import assert from 'node:assert/strict';
import {
 main,prepare7735OwnerArchive,execute7735OwnerArchive,
 project7735OwnerArchiveResult
} from '../tools/controller-7735-owner-archive-executor.mjs';

const ID='pc-update-77160000-0000-4000-8000-202612160001';
test('prepare and execute remain unavailable outside the fixed Windows Desktop Owner session',async()=>{
 const environment={};
 const prepare=await prepare7735OwnerArchive({platform:'linux',host:'PC',environment});
 const execute=await execute7735OwnerArchive({platform:'linux',host:'PC',environment});
 assert.equal(prepare.status,'BLOCKED');
 assert.equal(prepare.code,'ARCHIVE_DESKTOP_OWNER_ONLY');
 assert.equal(execute.status,'BLOCKED');
 assert.equal(execute.code,'ARCHIVE_DESKTOP_OWNER_ONLY');
 assert.equal(prepare.requestId,ID);
 assert.equal(execute.requestId,ID);
 assert.equal(prepare.operationalWrites,0);
 assert.equal(execute.operationalWrites,0);
 assert.equal(execute.controllerInstalled,false);
 assert.equal(execute.effectClaimRemoved,false);
});
test('only one fixed flag is accepted and all unknown flags fail before runtime reads',async()=>{
 const result=await main(['--force']);
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'ARCHIVE_FIXED_FLAG_REQUIRED');
 assert.equal(result.operationalWrites,0);
});
test('PASS projection preserves the original request and never implies controller install or claim deletion',()=>{
 const result=project7735OwnerArchiveResult({
  status:'PASS',code:'BLOCKED_DRAIN_STAGE_BACKLOG_ARCHIVED_WITH_READBACK'
 });
 assert.equal(result.status,'PASS');
 assert.equal(result.stageArchived,true);
 assert.equal(result.backlogArchived,true);
 assert.equal(result.controllerInstalled,false);
 assert.equal(result.effectClaimRemoved,false);
 assert.equal(result.originalRequestRetried,false);
 assert.equal(result.workerVersionAttested,false);
 assert.equal(result.operationalWrites,12);
 assert.deepEqual([result.providerCalls,result.d1Writes],[0,0]);
});
test('unknown or failed transaction result is not projected as recovery success',()=>{
 for(const state of [null,{}, {status:'BLOCKED',code:'ARCHIVE_CAS_UNVERIFIED'}]){
  const result=project7735OwnerArchiveResult(state);
  assert.equal(result.status,'BLOCKED');
  assert.equal(result.stageArchived,false);
  assert.equal(result.backlogArchived,false);
  assert.equal(result.controllerInstalled,false);
  assert.equal(result.effectClaimRemoved,false);
  assert.equal(result.operationalWrites,0);
 }
});

import {isExactMainCheckout,is7735ReleasedOwnerPhase} from '../tools/controller-7735-owner-archive-executor.mjs';
test('exact remote Main accepts a detached worktree but rejects stale or unrelated branches',()=>{
 const sha='a'.repeat(40);
 assert.equal(isExactMainCheckout({branch:'',head:sha,remote:sha}),true);
 assert.equal(isExactMainCheckout({branch:'main',head:sha,remote:sha}),true);
 assert.equal(isExactMainCheckout({branch:'feature/test',head:sha,remote:sha}),false);
 assert.equal(isExactMainCheckout({branch:'',head:'b'.repeat(40),remote:sha}),false);
 assert.equal(isExactMainCheckout({branch:'',head:'bad',remote:sha}),false);
});

test('COMPLETE journal uses the same released-lock state as final readback',()=>{
 assert.equal(is7735ReleasedOwnerPhase('RELEASED'),true);
 assert.equal(is7735ReleasedOwnerPhase('JOURNAL_COMPLETE'),true);
 for(const phase of ['ADMISSION','PREPARED','STAGE_ARCHIVED','BACKLOG_ARCHIVED','FINAL','OWNED']) {
  assert.equal(is7735ReleasedOwnerPhase(phase),false);
 }
});
