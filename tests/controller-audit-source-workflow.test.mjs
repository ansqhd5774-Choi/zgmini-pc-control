import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => fs.readFileSync(
  new URL('../.github/workflows/' + name, import.meta.url), 'utf8'
);

test('Controller audit historical contract CI uses exact Owner-gated hosted Windows', () => {
  const source = read('controller-audit-contract-source-tests.yml');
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
    'fetch-depth: 0',
    'ref: ${{ github.event.pull_request.head.sha }}',
    'persist-credentials: false',
    'refs/remotes/origin/codex/controller-operating-audit-selective-one-20261128',
    '555f95708984580cd7d5a0fd05a80b718e867710',
    'cde1dd372210e4658ae348cb9e2577967cb11634',
    '89430d68db34716c355f60126a0ed6c1f0753c84',
    'tests/controller-operating-audit-selective.test.mjs',
    'tests/controller-operating-audit-b-manifest.test.mjs',
    'tests/controller-audit-public-b-operator-once.test.mjs',
    'tests/controller-audit-lineage-approval.test.mjs',
    'config/operations.json',
    'controller/earnings-qfr-snapshot-readonly.mjs',
    'tests/earnings-qfr-snapshot-readonly.test.mjs'
  ]) assert.ok(source.includes(required), required);
  assert.ok(source.includes('contents: read'));
  for (const forbidden of [
    'self-hosted', 'GITHUB_TOKEN:', 'secrets.', 'contents: write',
    'actions: write', 'issues: write'
  ]) assert.equal(source.includes(forbidden), false, forbidden);
});
