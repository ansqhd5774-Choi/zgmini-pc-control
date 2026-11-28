import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('W04 DOL portable contract tests run only on hosted Windows with read-only same-repo scope', () => {
  const source = read('.github/workflows/w04-dol-public-source-tests.yml');
  for (const required of [
    'github.event.repository.private == false',
    "github.event.pull_request.base.ref == 'main'",
    'github.event.pull_request.head.repo.full_name == github.repository',
    "github.event.pull_request.user.login == 'ansqhd5774-Choi'",
    'runs-on: windows-latest',
    'permissions:',
    'contents: read',
    'ref: ${{ github.event.pull_request.head.sha }}',
    'fetch-depth: 1',
    'persist-credentials: false',
    'r6-registered-data-b/dol-manual-v1.test.mjs',
    'r6-registered-data-b/operation.test.mjs',
    'r6-registered-data-b/operation-injected.test.mjs',
    'r6-registered-data-b/report.test.mjs',
    'r6-registered-data-b/history-repair.test.mjs'
  ]) assert.ok(source.includes(required), required);
  for (const forbidden of ['self-hosted', 'DESKTOP-N62L0NG', 'GITHUB_TOKEN:', 'secrets.', 'actions: write']) {
    assert.equal(source.includes(forbidden), false, forbidden);
  }
});

test('private evidence and ledger contract suites remain on the original isolated workflow', () => {
  const source = read('.github/workflows/w04-r6-dol-manual-source-tests.yml');
  for (const required of [
    'github.event.repository.private == true',
    'runs-on: [self-hosted, Windows, X64, zgmini-handoff-ci-isolated]',
    'tests/w04-pit0605-controller-private-evidence.test.mjs',
    'tests/w04-pit0408-private-ledger.test.mjs',
    'tests/w04-pit0408-selective-controller-b.test.mjs',
    'tests/w04-pit0605-selective-controller-b.test.mjs',
    'Confirm source-only isolated host'
  ]) assert.ok(source.includes(required), required);
  assert.match(source, /DESKTOP-N62L0NG/);
});
