import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateQfrPublicRequest} from './qfr-public-r2-once.mjs';

const repo='ansqhd5774-Choi/zgmini-pc-control';
const product='ansqhd5774-Choi/zgmini';
const sourceSha='de5bfda89812d1b75e9112c68e81d23dafa3d9d2';
const zipSha='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
function event(overrides={}){
 const body={schema:'ZGMINI_QFR_PUBLIC_APPEND_ONCE_V1',
  requestId:'9b4e50f9-8674-4894-9c5e-8ba454d6f79d',
  sourceRepository:product,sourceSha,expectedSourceSha256:zipSha};
 return {action:'opened',
  repository:{full_name:repo,id:1442936296,owner:{id:327938088},private:false},
  sender:{login:'ansqhd5774-Choi',id:327938088},
  issue:{number:77010,state:'open',title:'qfr-r2-sqlite-append-public-once',
   pull_request:null,user:{login:'ansqhd5774-Choi',id:327938088},
   labels:[{name:'pc-writer-b-install'}],body:JSON.stringify({...body,...overrides})}};
}

test('only the authenticated public owner and exact R1/QFR source pins are admitted',()=>{
 const value=validateQfrPublicRequest(event());
 assert.equal(value.issueNumber,77010);
 assert.equal(value.requestId,'9b4e50f9-8674-4894-9c5e-8ba454d6f79d');
 assert.equal(value.sourceSha,sourceSha);
 assert.equal(value.expectedSourceSha256,zipSha);
 for(const bad of [
  {...event(),sender:{login:'other',id:1}},
  {...event(),issue:{...event().issue,user:{login:'other',id:1}}},
  {...event(),repository:{...event().repository,private:true}},
  {...event(),repository:{...event().repository,id:1}},
  {...event(),action:'labeled'},
  {...event(),issue:{...event().issue,pull_request:{url:'x'}}},
  event({sourceSha:'a'.repeat(40)}),
  event({expectedSourceSha256:'c'.repeat(64)}),
  event({extra:'field'})
 ])assert.throws(()=>validateQfrPublicRequest(bad));
});

test('workflow is exact public owner/main event and shares existing Writer B serialization',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/pc-qfr-r2-public-append-once.yml',import.meta.url),'utf8');
 for(const value of [
  "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
  "github.event.repository.private == false",
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  "github.actor == 'ansqhd5774-Choi'",
  'github.actor_id == 327938088',
  "github.event.sender.id == 327938088",
  "github.event.issue.user.id == 327938088",
  "github.event.issue.title == 'qfr-r2-sqlite-append-public-once'",
  "github.run_attempt == 1",
  "github.ref == 'refs/heads/main',"
  'zgmini-writer-source-b-one-at-a-time',
  'cancel-in-progress: false',
  'queue: max',
  'qfr-public-r2-once.mjs',
  'de5bfda89812d1b75e9112c68e81d23dafa3d9d2'
 ])assert.ok(workflow.includes(value),value);
 assert.doesNotMatch(workflow,/schedule:|workflow_dispatch:|pull_request:/);
});

test('effect contract is limited to the exact QFR SQLite source and no D1/UI/score/task effects',()=>{
 const source=fs.readFileSync(new URL('./qfr-public-r2-once.mjs',import.meta.url),'utf8');
 for(const value of [
  "SOURCE_ZIP_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90'",
  "DATA_ROOT='E:/ZGmini/data/pc-writer'",
  'core.sqlite',
  "E:/ZGmini/data/pc-writer/local-cycle.lock",
  "E:/ZGmini/data/pc-writer/writer-source-install.lock",
  '--confirm-census-qfr-sqlite-append',
  '--expected-source-sha256',
  'EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs',
  'awaitNaturalCoreIdle',
  'assertInstantCoreIdle'
 ])assert.ok(source.includes(value),value);
 assert.doesNotMatch(source,/wrangler deploy|schtasks.*\\/Disable|schtasks.*\\/Enable|DELETE FROM|DROP TABLE|ALTER TABLE/);
});

test('R2 preflight and apply receipts are both source-pinned; stale or uncertain effects cannot be PASS',()=>{
 const source=fs.readFileSync(new URL('./qfr-public-r2-once.mjs',import.meta.url),'utf8');
 assert.match(source,/PASS_QFR_STORAGE_PREFLIGHT_NO_WRITE/);
 assert.match(source,/PASS_QFR_SQLITE_APPEND_READBACK/);
 assert.match(source,/QFR_R2_PREFLIGHT_FAILED/);
 assert.match(source,/QFR_R2_COMMITTED_POSTCHECK_REQUIRED/);
 assert.match(source,/QFR_R3_STORED_READBACK_FAILED/);
 assert.match(source,/GITHUB_RUN_ATTEMPT/);
});

test('shared admission delegates only this exact dedicated workflow title',()=>{
 const admission=fs.readFileSync(new URL('../shared-resource/issue-admission.mjs',import.meta.url),'utf8');
 assert.match(admission,/'qfr-r2-sqlite-append-public-once'/);
 const testSource=fs.readFileSync(new URL('../tests/shared-resource-issue-admission.test.mjs',import.meta.url),'utf8');
 assert.match(testSource,/qfr-r2-sqlite-append-public-once/);
});
