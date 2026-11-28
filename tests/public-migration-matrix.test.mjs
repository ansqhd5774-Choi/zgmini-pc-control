import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const matrixPath = path.resolve('docs/operations/public-migration-matrix.json');
const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));

test('matrix inventories all 58 workflows from the reviewed baseline', () => {
  assert.equal(matrix.workflow_count, 58);
  assert.equal(matrix.workflows.length, 58);
  assert.equal(new Set(matrix.workflows.map(x => x.file)).size, 58);
});

test('each row has an immutable source SHA, classification, and action', () => {
  for (const row of matrix.workflows) {
    assert.match(row.source_sha, /^[0-9a-f]{40}$/);
    assert.ok(matrix.classification.includes(row.classification), row.file);
    assert.ok(row.observed.length > 0, row.file);
    assert.ok(row.next_action.length > 0, row.file);
  }
});

test('no Private-only host workflow is automatically marked Public-enabled', () => {
  const unsafe = matrix.workflows.filter(x =>
    x.classification === 'PRIVATE_ONLY_HOST_EXEC' &&
    /enable|public.*runner|public.*effect/i.test(x.next_action) &&
    !/Keep (Private-only|blocked|disabled)|Do not/i.test(x.next_action)
  );
  assert.deepEqual(unsafe, []);
});

test('self-hosted Public pull request path is explicitly escalated for review', () => {
  const row = matrix.workflows.find(x => x.file === 'agent-handoff-pr-evidence.yml');
  assert.ok(row);
  assert.equal(row.classification, 'PUBLIC_OWNER_GATED_SELFHOSTED_ISOLATED');
  assert.match(row.observed, /PR author Owner/);
  assert.match(row.next_action, /low-privilege spare PC/);
});

test('workflow file names and source hashes are unique', () => {
  const names = matrix.workflows.map(x => x.file);
  const shas = matrix.workflows.map(x => x.source_sha);
  assert.equal(new Set(names).size, names.length);
  assert.equal(new Set(shas).size, shas.length);
});
