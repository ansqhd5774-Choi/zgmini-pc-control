// Historical two-PC workflow assertions use immutable fixtures; current topology is tested in single-operating-pc.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const publicWorkflow=fs.readFileSync(new URL('../.github/workflows/w04-r6-dol-public-source-ci.yml',import.meta.url),'utf8').replaceAll(String.fromCharCode(13),'');
const existingPrivateWorkflow=fs.readFileSync(new URL('./fixtures/retired-two-pc/workflows/w04-r6-dol-manual-source-tests.yml',import.meta.url),'utf8').replaceAll(String.fromCharCode(13),'');
const injectedTests=fs.readFileSync(new URL('../r6-registered-data-b/operation-injected.test.mjs',import.meta.url),'utf8');
const privateLedgerTests=fs.readFileSync(new URL('./w04-pit0408-private-ledger.test.mjs',import.meta.url),'utf8');
test('W04 Public source lane is exact-Owner-gated, hosted Windows and least-privilege',()=>{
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
 for(const value of ['self-hosted','secrets.','GITHUB_TOKEN:'])
  assert.equal(publicWorkflow.includes(value),false,value);
});
test('W04 read-only/private-ledger tests are fixture-backed and old private lane stays isolated',()=>{
 assert.ok(injectedTests.includes('performR6RegisteredOnce'));
 assert.ok(injectedTests.includes('const calls=[]'));
 assert.ok(privateLedgerTests.includes('fs.mkdtempSync(path.join(os.tmpdir()'));
 assert.ok(privateLedgerTests.includes('fs.rmSync(dir'));
 assert.ok(existingPrivateWorkflow.includes('github.event.repository.private == true'));
 assert.ok(existingPrivateWorkflow.includes('runs-on: [self-hosted, Windows, X64, zgmini-handoff-ci-isolated]'));
 for(const file of ['r6-registered-data-b/dol-manual-v1.test.mjs',
  'r6-registered-data-b/operation.test.mjs','r6-registered-data-b/operation-injected.test.mjs',
  'r6-registered-data-b/report.test.mjs','r6-registered-data-b/history-repair.test.mjs',
  'tests/employment-r6-collection-evidence-readonly.test.mjs',
  'tests/employment-r6-raw-run-light-attestation.test.mjs','tests/w04-raw27-lineage-selective-b.test.mjs',
  'tests/employment-r6-candidate-readonly.test.mjs','tests/w04-pit0605-controller-private-evidence.test.mjs',
  'tests/w04-pit0408-private-ledger.test.mjs','tests/w04-pit0408-selective-controller-b.test.mjs',
  'tests/w04-pit0605-selective-controller-b.test.mjs','tests/shared-resource-issue-admission.test.mjs'])
  assert.ok(publicWorkflow.includes(file),file);
});
