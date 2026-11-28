import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const matrixPath = path.resolve('docs/operations/public-migration-matrix.json');
const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));

test('matrix inventories all 58 workflows from the reviewed baseline', () => {
  assert.equal(matrix.workflow_count, 58);
  assert.equal(matrix.workflows.length, 58);
  assert.equal(new Set(matrix.workflows.map(x => x.file)).size, 58);
});

test('each row source SHA matches the exact workflow Git blob', () => {
  for (const row of matrix.workflows) {
    assert.match(row.source_sha, /^[0-9a-f]{40}$/);
    assert.match(matrix.base_sha, /^[0-9a-f]{40}$/);
    const sourcePath = `.github/workflows/${row.file}`;
    const content = execFileSync('git', ['show', `${matrix.base_sha}:${sourcePath}`]);
    const header = Buffer.from(`blob ${content.length}\0`, 'utf8');
    const actualBlobSha = crypto.createHash('sha1')
      .update(Buffer.concat([header, content])).digest('hex');
    assert.equal(actualBlobSha, row.source_sha, row.file);
    assert.ok(matrix.classification.includes(row.classification), row.file);
    assert.ok(row.observed.length > 0, row.file);
    assert.ok(row.next_action.length > 0, row.file);
  }
});

test('classification enum contains exactly the classes in use', () => {
  const used = new Set(matrix.workflows.map(row => row.classification));
  assert.deepEqual([...matrix.classification].sort(), [...used].sort());
});

test('Private-only host workflows never instruct direct Public activation', () => {
  for (const row of matrix.workflows.filter(x => x.classification === 'PRIVATE_ONLY_HOST_EXEC')) {
    assert.match(row.next_action, /^(Keep|Do not|Name refers|Design Public admission)/, row.file);
  }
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
