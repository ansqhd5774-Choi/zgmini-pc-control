import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
  assert.ok(publicWorkflow.includes("github.event.repository.full_name == 'ansqhd5774-Choi/zgmini-pc-control'"));
  assert.ok(publicWorkflow.includes('github.event.repository.private == false'));
  assert.ok(publicWorkflow.includes('github.event.repository.id == 1442936296'));
  assert.ok(publicWorkflow.includes('github.event.repository.owner.id == 327938088'));
  assert.ok(publicWorkflow.includes("github.event.pull_request.base.ref == 'main'"));
  assert.ok(publicWorkflow.includes('github.event.pull_request.head.repo.full_name == github.repository'));
  assert.ok(publicWorkflow.includes('github.event.pull_request.head.repo.id == 1442936296'));
  assert.ok(publicWorkflow.includes("github.event.pull_request.user.login == 'ansqhd5774-Choi'"));
  assert.ok(publicWorkflow.includes('github.event.pull_request.user.id == 327938088'));
  assert.ok(publicWorkflow.includes("github.actor == 'ansqhd5774-Choi'"));

const publicWorkflow = fs.readFileSync(
  new URL('../.github/workflows/w06-task-create-b-public-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');
const existingPrivateWorkflow = fs.readFileSync(
  new URL('../.github/workflows/w06-task-create-b-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');

test('W06 public source lane runs only on hosted Windows with read-only exact-head checkout', () => {





  assert.ok(publicWorkflow.includes('runs-on: windows-latest'));
  assert.ok(publicWorkflow.includes('permissions:\n  contents: read'));
  assert.ok(publicWorkflow.includes('persist-credentials: false'));
  assert.ok(publicWorkflow.includes('ref: ${{ github.event.pull_request.head.sha }}'));
  assert.ok(!publicWorkflow.includes('self-hosted'));
  assert.ok(!publicWorkflow.includes('secrets.'));
  assert.ok(!publicWorkflow.includes('GITHUB_TOKEN:'));
  assert.ok(!publicWorkflow.includes('schtasks.exe'));
  assert.ok(!publicWorkflow.includes('Start-ScheduledTask'));
});

test('W06 source-only suite uses test files with injected I/O and preserves the old isolated lane', () => {
  for (const file of [
    'tests/task-create-b.test.mjs',
    'tests/task-create-b-flow.test.mjs',
    'tests/task-create-b-recovery.test.mjs',
    'tests/task-create-b-finalize.test.mjs'
  ]) assert.ok(publicWorkflow.includes(file), `missing hosted test: ${file}`);
  assert.ok(publicWorkflow.includes('node --test --test-concurrency=1'));
  assert.ok(existingPrivateWorkflow.includes('github.event.repository.private == true'));
  assert.ok(existingPrivateWorkflow.includes('runs-on: [self-hosted, Windows, X64, zgmini-handoff-ci-isolated]'));
});
