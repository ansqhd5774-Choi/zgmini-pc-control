import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const publicWorkflow = fs.readFileSync(
  new URL('../.github/workflows/core092-writer-b-public-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');
const existingPrivateWorkflow = fs.readFileSync(
  new URL('../.github/workflows/core092-writer-b-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');
const installerTests = fs.readFileSync(
  new URL('../writer-b/installer.test.mjs', import.meta.url),
  'utf8'
);

test('Core092 public source lane is hosted-only, Owner-scoped and least-privilege', () => {
  assert.ok(publicWorkflow.includes("github.repository == 'ansqhd5774-Choi/zgmini-pc-control'"));
  assert.ok(publicWorkflow.includes('github.event.repository.private == false'));
  assert.ok(publicWorkflow.includes("github.event.pull_request.base.ref == 'main'"));
  assert.ok(publicWorkflow.includes('github.event.pull_request.head.repo.full_name == github.repository'));
  assert.ok(publicWorkflow.includes("github.event.pull_request.user.login == 'ansqhd5774-Choi'"));
  assert.ok(publicWorkflow.includes('runs-on: windows-latest'));
  assert.ok(publicWorkflow.includes('permissions:\n  contents: read'));
  assert.ok(publicWorkflow.includes('persist-credentials: false'));
  assert.ok(publicWorkflow.includes('ref: ${{ github.event.pull_request.head.sha }}'));
  assert.ok(!publicWorkflow.includes('self-hosted'));
  assert.ok(!publicWorkflow.includes('secrets.'));
  assert.ok(!publicWorkflow.includes('GITHUB_TOKEN:'));
});

test('Core092 Writer installer tests inject I/O while existing private isolated lane stays unchanged', () => {
  assert.ok(installerTests.includes('const io={'));
  assert.ok(installerTests.includes('performWriterBInstall(auth(),io)'));
  assert.ok(installerTests.includes('performWriterBInstall(maintenanceAuth(),io)'));
  assert.ok(existingPrivateWorkflow.includes('github.event.repository.private == true'));
  assert.ok(existingPrivateWorkflow.includes('runs-on: [self-hosted, Windows, X64, zgmini-handoff-ci-isolated]'));
  for (const file of [
    'tests/core092-sixfile-writer-b-approval.test.mjs',
    'tests/core092-completed-lineage.test.mjs',
    'writer-b/installer.test.mjs',
    'writer-b/contract.test.mjs'
  ]) assert.ok(publicWorkflow.includes(file), `missing hosted test: ${file}`);
});
