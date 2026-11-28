import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const publicWorkflow = fs.readFileSync(
  new URL('../.github/workflows/w05-publication-public-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');
const existingPrivateWorkflow = fs.readFileSync(
  new URL('../.github/workflows/w05-publication-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');
const w05ContractTest = fs.readFileSync(
  new URL('../w05-r304-service-b/contract.test.mjs', import.meta.url),
  'utf8'
);

test('W05 public source lane is hosted-only, exact-Owner-scoped and least-privilege', () => {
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
  for (const forbidden of ['self-hosted', 'secrets.', 'GITHUB_TOKEN:', 'wrangler deploy'])
    assert.equal(publicWorkflow.includes(forbidden), false, forbidden);
});

test('W05 result transport tests inject a fake fetch and the old isolated gate remains private', () => {
  assert.ok(w05ContractTest.includes('upload(cfg,fakeFetch)'));
  assert.ok(w05ContractTest.includes('const fakeFetch=async'));
  assert.ok(existingPrivateWorkflow.includes('github.event.repository.private == true'));
  assert.ok(existingPrivateWorkflow.includes('runs-on: [self-hosted, Windows, X64, zgmini-handoff-ci-isolated]'));
  for (const file of [
    'tests/publication-contract.test.mjs',
    'tests/publication-preflight.test.mjs',
    'tests/publication-executor.test.mjs',
    'tests/publication-bea-mfg-result.test.mjs',
    'tests/w05-qfr-publication-draft.test.mjs',
    'w05-r304-service-b/contract.test.mjs'
  ]) assert.ok(publicWorkflow.includes(file), `missing hosted test: ${file}`);
});
