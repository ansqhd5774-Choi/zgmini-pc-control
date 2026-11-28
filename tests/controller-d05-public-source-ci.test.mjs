import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const workflow = fs.readFileSync(
  new URL('../.github/workflows/controller-d05-public-source-ci.yml', import.meta.url),
  'utf8'
).replaceAll(String.fromCharCode(13), '');

test('D05 public source lane is hosted, owner-scoped and least-privilege', () => {
  assert.ok(workflow.includes("github.repository == 'ansqhd5774-Choi/zgmini-pc-control'"));
  assert.ok(workflow.includes('github.event.repository.private == false'));
  assert.ok(workflow.includes("github.event.pull_request.base.ref == 'main'"));
  assert.ok(workflow.includes('github.event.pull_request.head.repo.full_name == github.repository'));
  assert.ok(workflow.includes("github.event.pull_request.user.login == 'ansqhd5774-Choi'"));
  assert.ok(workflow.includes('runs-on: windows-latest'));
  assert.ok(workflow.includes('permissions:\n  contents: read'));
  assert.ok(workflow.includes('persist-credentials: false'));
  assert.ok(workflow.includes('ref: ${{ github.event.pull_request.head.sha }}'));
  assert.ok(!workflow.includes('self-hosted'));
  assert.ok(!workflow.includes('secrets.'));
  assert.ok(!workflow.includes('GITHUB_TOKEN:'));
});

test('D05 hosted test command is limited to fixture-backed readonly suites', () => {
  for (const file of [
    'tests/d05-lineage-readonly.test.mjs',
    'tests/sector-r3-dated-ledger-readonly.test.mjs',
    'tests/sector-r3-d1-api-readback-readonly.test.mjs',
    'tests/w05-five-key-controller-readonly.test.mjs'
  ]) assert.ok(workflow.includes(file), `missing hosted test: ${file}`);
  assert.ok(workflow.includes('node --test --test-concurrency=1'));
  assert.ok(!workflow.includes('npm publish'));
  assert.ok(!workflow.includes('wrangler deploy'));
});
