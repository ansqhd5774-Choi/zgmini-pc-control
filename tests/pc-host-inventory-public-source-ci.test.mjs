import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')
  .replaceAll(String.fromCharCode(13), '');
const publicWorkflow = read('.github/workflows/pc-host-inventory-public-source-ci.yml');
const privateWorkflow = read('.github/workflows/pc-host-inventory-readonly.yml');

test('Public PC Host Inventory source lane is exact-owner gated, hosted and read-only', () => {
  for (const required of [
    "github.event_name == 'pull_request'",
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
    'ref: ${{ github.event.pull_request.head.sha }}',
    'persist-credentials: false',
    'node --test --test-concurrency=1 tests/pc-host-inventory-readonly.test.mjs tests/pc-volume-identity-readonly.test.mjs tests/pc-winpe-vm-firmware-readonly.test.mjs'
  ]) assert.ok(publicWorkflow.includes(required), required);

  for (const forbidden of [
    'self-hosted', 'secrets.', 'GITHUB_TOKEN:', 'contents: write',
    'issues: write', 'operating-pc-inventory:', 'handoff-pc-inventory:',
    'operating-c996-volume-identity:', 'handoff-c996-winpe-vm-firmware:'
  ]) assert.equal(publicWorkflow.includes(forbidden), false, forbidden);
});

test('Public source path filter covers every test input, workflow and imported result-pair adapter', () => {
  for (const path of [
    "      - 'tools/pc-host-inventory-readonly.mjs'",
    "      - 'tests/pc-host-inventory-readonly.test.mjs'",
    "      - 'tests/pc-volume-identity-readonly.test.mjs'",
    "      - 'tools/pc-volume-identity-readonly.mjs'",
    "      - 'tools/pc-volume-identity-win32-readonly.cs'",
    "      - 'tools/pc-winpe-vm-firmware-readonly.mjs'",
    "      - 'tests/pc-winpe-vm-firmware-readonly.test.mjs'",
    "      - 'writer-config-b/result-pair-atomic.mjs'"
  ]) assert.ok(publicWorkflow.includes(path), path);
});

test('Public runner cannot execute the host-bound native probes', () => {
  const volumeTest = read('tests/pc-volume-identity-readonly.test.mjs');
  const firmwareTest = read('tests/pc-winpe-vm-firmware-readonly.test.mjs');
  for (const source of [volumeTest, firmwareTest]) {
    assert.ok(source.includes("process.platform!=='win32'"));
    assert.ok(source.includes("os.hostname().toUpperCase()!=='DESKTOP-N62L0NG'"));
    assert.ok(source.includes("process.env.RUNNER_NAME!=='zgmini-handoff-ci-spare-01'"));
    assert.ok(source.includes("t.skip("));
  }
});

test('existing Private source and operational host jobs remain unchanged', () => {
  assert.ok(privateWorkflow.includes('github.event.repository.private == true'));
  assert.ok(privateWorkflow.includes('runs-on: [self-hosted, Windows, X64, zgmini-pc-control]'));
  assert.ok(privateWorkflow.includes('operating-pc-inventory:'));
  assert.ok(privateWorkflow.includes('operating-c996-volume-identity:'));
});

test('operating PC host inventory keeps two issue-only Windows jobs on immutable Node24 checkout', () => {
  assert.equal((privateWorkflow.match(/actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/g) || []).length, 2);
  assert.ok(!privateWorkflow.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'));
  for (const contract of [
    'issues:',
    'types: [opened]',
    'permissions: {}',
    'cancel-in-progress: false',
    'operating-pc-inventory:',
    'operating-c996-volume-identity:',
    'github.run_attempt == 1',
    'github.event.issue.user.id == 327938088',
    'github.event.repository.owner.id == 327938088',
    'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
    'persist-credentials: false',
    '"E:\\ZGmini\\runtime\\node.exe"'
  ]) assert.ok(privateWorkflow.includes(contract), 'host contract changed: ' + contract);
  assert.equal((privateWorkflow.match(/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/g) || []).length, 2);
  assert.ok(!privateWorkflow.includes('workflow_dispatch:'));
  assert.ok(!privateWorkflow.includes('pull_request:'));
});
