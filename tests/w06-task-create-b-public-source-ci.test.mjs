import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const publicWorkflow = fs.readFileSync(
  new URL('../.github/workflows/w06-task-create-b-public-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');
const existingPrivateWorkflow = fs.readFileSync(
  new URL('../.github/workflows/w06-task-create-b-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');

test('W06 public source lane runs only on hosted Windows with exact Owner identity and read-only checkout', () => {
  for (const required of [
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
    'runs-on: windows-latest',
    'permissions:\n  contents: read',
    'persist-credentials: false',
    'ref: ${{ github.event.pull_request.head.sha }}'
  ]) assert.ok(publicWorkflow.includes(required), required);
  for (const forbidden of ['self-hosted', 'secrets.', 'GITHUB_TOKEN:', 'schtasks.exe', 'Start-ScheduledTask'])
    assert.equal(publicWorkflow.includes(forbidden), false, forbidden);
});

test('W06 source-only suite uses injected-I/O tests and preserves the old isolated private lane', () => {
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
