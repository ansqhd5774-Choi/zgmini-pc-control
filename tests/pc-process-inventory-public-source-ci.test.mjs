import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')
  .replaceAll(String.fromCharCode(13), '');
const publicWorkflow = read('.github/workflows/pc-process-inventory-public-source-ci.yml');
const privateWorkflow = read('.github/workflows/pc-process-inventory-readonly.yml');
const sourceTest = read('tests/pc-process-inventory-readonly.test.mjs');

test('Public PC Process Inventory source lane is exact-owner gated, hosted and read-only', () => {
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
    'node --test --test-concurrency=1 tests/pc-process-inventory-readonly.test.mjs',
    'node --test --test-concurrency=1 tests/gmh-task-retire.test.mjs tests/pc-process-inventory-public-source-ci.test.mjs',
    'node --test --test-concurrency=1 tests/shared-resource-issue-admission.test.mjs',
    'node --test qfr-r2-public-b/contract.test.mjs',
    'node --test qfr-r4-public-preflight/contract.test.mjs',
    'node --test tests/publication-contract.test.mjs tests/publication-preflight.test.mjs',
    'node --test --test-concurrency=1 tests/public-migration-job-inventory.test.mjs'
  ]) assert.ok(publicWorkflow.includes(required), required);

  for (const forbidden of [
    'self-hosted', 'secrets.', 'GITHUB_TOKEN:', 'contents: write',
    'issues: write', 'operating-process-snapshot:', 'handoff-process-snapshot:',
    'workflow_dispatch:', 'schedule:'
  ]) assert.equal(publicWorkflow.includes(forbidden), false, forbidden);
});

test('Public process CI path filter includes the existing Private job source/test inputs and imported fixtures', () => {
  for (const path of [
    "      - 'tools/pc-process-inventory-readonly.mjs'",
    "      - 'controller/active-task-action-fingerprint-readonly.mjs'",
    "      - 'tests/active-task-action-fingerprint-readonly.test.mjs'",
    "      - 'tests/pc-process-inventory-readonly.test.mjs'",
    "      - 'shared-resource/issue-admission.mjs'",
    "      - 'shared-resource/issue-admission-report.mjs'",
    "      - 'tests/shared-resource-issue-admission.test.mjs'",
    "      - 'qfr-r2-public-b/**'",
    "      - '.github/workflows/qfr-r2-public-b-once.yml'",
    "      - 'qfr-r4-public-preflight/**'",
    "      - '.github/workflows/qfr-r4-publication-b-once.yml'",
    "      - 'tools/publication-contract.mjs'",
    "      - 'tools/publication-preflight.mjs'",
    "      - 'tools/publication-executor.mjs'",
    "      - 'tests/publication-contract.test.mjs'",
    "      - 'tests/publication-preflight.test.mjs'",
    "      - 'tests/public-migration-job-inventory.test.mjs'",
    "      - 'docs/operations/DEVELOPMENT_ADMISSION_JOB_INVENTORY.md'",
    "      - 'docs/operations/DEVELOPMENT_ADMISSION_SEMANTIC_REVIEW.md'",
    "      - '.github/workflows/qfr-r4-public-preflight-once.yml'",
    "      - 'tools/gmh-task-retire-once.mjs'",
    "      - 'tools/gmh-task-retire-report.mjs'",
    "      - 'tests/gmh-task-retire.test.mjs'",
    "      - '.github/workflows/pc-writer-b-source-once.yml'",
    "      - '.github/workflows/pc-gmh-exact-retire-once.yml'",
    "      - 'tools/ci-controller-b-activation-readonly.mjs'",
    "      - 'tools/maintenance-recovery.mjs'",
    "      - 'tools/ci-native-publisher-local-readonly.mjs'",
    "      - 'tools/ci-controller-b-receipt-proof.mjs'",
    "      - 'tools/ci-controller-b-c-operator-readonly.mjs'",
    "      - 'writer-config-b/result-pair-atomic.mjs'",
    "      - 'writer-config-b/result-pair-atomic.test.mjs'",
    "      - 'tests/w04-3409-source-preflight-readonly.test.mjs'",
    "      - 'tests/w04-3516-archive-receipt-readonly.test.mjs'",
    "      - 'tests/supervisor-orphan-owner-preimage-readonly.test.mjs'",
    "      - 'tests/supervisor-orphan-runner-self-nonce-readonly.test.mjs'",
    "      - 'tests/supervisor-orphan-seat-readonly.test.mjs'"
  ]) assert.ok(publicWorkflow.includes(path), path);
});

test('process source suite does not run host collection on hosted runner', () => {
  assert.ok(sourceTest.includes("collect('operating',{requestId:'id',issueNumber:2,runId:'2',attempt:'1'}"));
  assert.ok(sourceTest.includes("{RUNNER_NAME:'zgmini-handoff-ci-spare-01'}"));
  assert.ok(sourceTest.includes("assert.equal(out.status,'BLOCKED')"));
  assert.ok(sourceTest.includes("run:(command,args,opts)=>"));
  assert.ok(sourceTest.includes("if(process.platform==='win32')"));
});

test('operating snapshot remains separately gated', () => {
  assert.ok(privateWorkflow.includes('github.event.repository.private == true'));
  assert.ok(privateWorkflow.includes('zgmini-pc-control'));
  assert.ok(privateWorkflow.includes('operating-process-snapshot:'));
});
