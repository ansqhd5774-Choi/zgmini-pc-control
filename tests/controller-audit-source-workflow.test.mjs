import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const file = new URL('../.github/workflows/controller-audit-contract-source-tests.yml', import.meta.url);
const source = fs.readFileSync(file, 'utf8');

test('Controller audit historical contract CI uses full Git history on hosted Windows', () => {
  for (const required of [
    'github.event.repository.private == false',
    "github.event.pull_request.base.ref == 'main'",
    'github.event.pull_request.head.repo.full_name == github.repository',
    "github.event.pull_request.user.login == 'ansqhd5774-Choi'",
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
    'tests/controller-audit-lineage-approval.test.mjs'
  ]) assert.ok(source.includes(required), required);
  assert.ok(source.includes('permissions:'));
  assert.ok(source.includes('contents: read'));
  for (const forbidden of ['self-hosted', 'GITHUB_TOKEN:', 'secrets.']) {
    assert.equal(source.includes(forbidden), false, forbidden);
  }
});
