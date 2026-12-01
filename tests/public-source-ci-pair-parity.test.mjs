import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')
  .replaceAll(String.fromCharCode(13), '');

const lanes = [
  {
    name: 'CNN Sidecar B',
    publicPath: '.github/workflows/cnn-sidecar-b-public-source-ci.yml',
    privatePath: '.github/workflows/cnn-sidecar-b-source-ci.yml',
    tests: [
      'sidecar-b/admission.test.mjs',
      'sidecar-b/approval-cnn1521-exact.test.mjs',
      'sidecar-b/approval-cnn1521-r2-exact.test.mjs',
      'sidecar-b/candidate-source-identity.test.mjs',
      'sidecar-b/contract.test.mjs',
      'sidecar-b/natural-idle-window.test.mjs',
      'sidecar-b/operating-probe.test.mjs',
      'sidecar-b/pinned-candidate.test.mjs',
      'sidecar-b/public-v3-independent-owner-b-once.test.mjs',
      'sidecar-b/public-v3-independent-preimage-readonly.test.mjs',
      'sidecar-b/r3-successor-contract.test.mjs',
      'sidecar-b/receiver.test.mjs',
      'sidecar-b/report.test.mjs',
      'sidecar-b/trusted-approval.test.mjs',
      'sidecar-b/w06-approved-pin.test.mjs',
      'sidecar-b/w06-r3-operating-approval.test.mjs',
      'sidecar-b/w06-r3-ready-approval.test.mjs'
    ]
  },
  {
    name: 'W04 R6 DOL',
    publicPath: '.github/workflows/w04-r6-dol-public-source-ci.yml',
    privatePath: '.github/workflows/w04-r6-dol-manual-source-tests.yml',
    tests: [
      'r6-registered-data-b/dol-manual-v1.test.mjs',
      'r6-registered-data-b/operation.test.mjs',
      'r6-registered-data-b/operation-injected.test.mjs',
      'r6-registered-data-b/report.test.mjs',
      'r6-registered-data-b/history-repair.test.mjs',
      'tests/employment-r6-collection-evidence-readonly.test.mjs',
      'tests/employment-r6-raw-run-light-attestation.test.mjs',
      'tests/w04-raw27-lineage-selective-b.test.mjs',
      'tests/employment-r6-candidate-readonly.test.mjs',
      'tests/w04-pit0605-controller-private-evidence.test.mjs',
      'tests/w04-pit0408-private-ledger.test.mjs',
      'tests/w04-pit0408-selective-controller-b.test.mjs',
      'tests/w04-pit0605-selective-controller-b.test.mjs',
      'tests/shared-resource-issue-admission.test.mjs'
    ]
  },
  {
    name: 'W05 Publication',
    publicPath: '.github/workflows/w05-publication-public-source-ci.yml',
    privatePath: '.github/workflows/w05-publication-source-ci.yml',
    tests: [
      'tests/publication-contract.test.mjs',
      'tests/publication-preflight.test.mjs',
      'tests/publication-executor.test.mjs',
      'tests/publication-bea-mfg-result.test.mjs',
      'tests/w05-qfr-publication-draft.test.mjs',
      'w05-r304-service-b/contract.test.mjs'
    ]
  },
  {
    name: 'W06 Task Create B',
    publicPath: '.github/workflows/w06-task-create-b-public-source-ci.yml',
    privatePath: '.github/workflows/w06-task-create-b-source-ci.yml',
    tests: [
      'tests/task-create-b.test.mjs',
      'tests/task-create-b-flow.test.mjs',
      'tests/task-create-b-recovery.test.mjs',
      'tests/task-create-b-finalize.test.mjs'
    ]
  }
];

for (const lane of lanes) {
  test(lane.name + ' Public hosted lane includes the required source contract inventory', () => {
    const pub = read(lane.publicPath);
    for (const file of lane.tests) {
      assert.ok(pub.includes(file), 'Public hosted contract missing ' + file);
    }
    for (const value of [
      'runs-on: windows-latest',
      'permissions:\n  contents: read',
      'persist-credentials: false',
      "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
      "github.event.repository.private == false",
      'github.event.repository.id == 1442936296',
      'github.event.repository.owner.id == 327938088',
      "github.event.pull_request.base.ref == 'main'",
      'github.event.pull_request.head.repo.full_name == github.repository',
      'github.event.pull_request.head.repo.id == 1442936296',
      "github.event.pull_request.user.login == 'ansqhd5774-Choi'",
      'github.event.pull_request.user.id == 327938088',
      "github.actor == 'ansqhd5774-Choi'",
      'ref: ${{ github.event.pull_request.head.sha }}'
    ]) assert.ok(pub.includes(value), lane.name + ': ' + value);
  });
}

test('CNN physical file adapter test remains isolated and is never executed by Public hosted CI', () => {
  const pub = read(lanes[0].publicPath);
  assert.ok(pub.includes("'windows-file-adapter.mjs'"));
  assert.equal(pub.includes('sidecar-b/windows-file-adapter.test.mjs'), false);
});

test('W05 Public trigger covers every approval and workflow input read by its hosted test suite', () => {
  const pub = read(lanes[2].publicPath);
  for (const path of [
    "      - 'tools/publication-*.mjs'",
    "      - 'approvals/publications/**'",
    "      - 'approvals/w05-r304-service-b/**'",
    "      - '.github/workflows/pc-publication-b.yml'",
    "      - 'tests/publication-*.test.mjs'",
  ]) assert.ok(pub.includes(path), path);
  assert.ok(read('tests/w05-qfr-publication-draft.test.mjs').includes('../approvals/publications/'));
  assert.ok(read('w05-r304-service-b/contract.test.mjs').includes('../approvals/w05-r304-service-b/approval.json'));
  assert.ok(read('tests/publication-preflight.test.mjs').includes('../.github/workflows/pc-publication-b.yml'));
});

test('common audit runs parity once and watches each hosted workflow', () => {
  const audit = read('.github/workflows/public-source-ci-windows-migration-tests.yml');
  assert.equal((audit.match(/node --test[^\n]*public-source-ci-pair-parity\.test\.mjs/g)||[]).length,1);
  for (const p of [...lanes.map(l=>l.publicPath), '.github/workflows/pc-host-inventory-public-source-ci.yml', '.github/workflows/pc-process-inventory-public-source-ci.yml']) {
    assert.ok(audit.includes(p),p);
    assert.equal(read(p).includes('public-source-ci-pair-parity.test.mjs'),false,p);
  }
});
