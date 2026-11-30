// Historical two-PC workflow assertions use immutable fixtures; current topology is tested in single-operating-pc.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const publicWorkflow=fs.readFileSync(new URL('../.github/workflows/w06-task-create-b-public-source-ci.yml',import.meta.url),'utf8').replaceAll(String.fromCharCode(13),'');
const existingPrivateWorkflow=fs.readFileSync(new URL('./fixtures/retired-two-pc/workflows/w06-task-create-b-source-ci.yml',import.meta.url),'utf8').replaceAll(String.fromCharCode(13),'');
test('W06 Public source lane is exact-Owner-gated, hosted Windows and read-only',()=>{
 for(const value of [
  "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
  "github.event.repository.full_name == 'ansqhd5774-Choi/zgmini-pc-control'",
  'github.event.repository.private == false',
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  "github.event.pull_request.base.ref == 'main'",
  'github.event.pull_request.head.repo.full_name == github.repository',
  'github.event.pull_request.head.repo.id == 1442936296',
  "github.event.pull_request.user.login == 'ansqhd5774-Choi'",
  'github.event.pull_request.user.id == 327938088',
  "github.actor == 'ansqhd5774-Choi'",
  'runs-on: windows-latest','permissions:\n  contents: read',
  'persist-credentials: false','ref: ${{ github.event.pull_request.head.sha }}'
 ])assert.ok(publicWorkflow.includes(value),value);
 for(const value of ['self-hosted','secrets.','GITHUB_TOKEN:','schtasks.exe','Start-ScheduledTask'])
  assert.equal(publicWorkflow.includes(value),false,value);
});
test('W06 contract suite uses injected I/O and old private lane remains isolated',()=>{
 for(const file of ['tests/task-create-b.test.mjs','tests/task-create-b-flow.test.mjs',
  'tests/task-create-b-recovery.test.mjs','tests/task-create-b-finalize.test.mjs'])
  assert.ok(publicWorkflow.includes(file),file);
 assert.ok(publicWorkflow.includes('node --test --test-concurrency=1'));
 assert.ok(existingPrivateWorkflow.includes('github.event.repository.private == true'));
 assert.ok(existingPrivateWorkflow.includes('runs-on: [self-hosted, Windows, X64, zgmini-handoff-ci-isolated]'));
});
