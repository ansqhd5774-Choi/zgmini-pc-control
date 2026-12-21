import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeContentHash,
  extractMetaHash,
  renderSharedOpsSnapshot,
  replaceManagedBlock,
} from '../tools/shared-ops-pc-local-publisher.mjs';

function make31Items(ts = '2026-12-22T00:00:00.000Z') {
  return Array.from({ length: 31 }, (_, idx) => {
    const id = idx + 1;
    return {
      id,
      title: `항목 ${id}`,
      status: 'VALID',
      source: 'test',
      value: id === 2 ? ts : { ok: true, id },
    };
  });
}

test('renderSharedOpsSnapshot renders all 31 VALID items cleanly', () => {
  const items = make31Items();
  const r = renderSharedOpsSnapshot(items, '2026-12-22T00:00:00.000Z');
  assert.equal(r.overallStatus, 'VALID');
  assert.equal(r.validCount, 31);
  assert.equal(r.staleCount, 0);
  assert.equal(r.unknownCount, 0);
  assert.match(r.block, /^<!-- shared-ops-snapshot:start -->/);
  assert.match(r.block, /<!-- shared-ops-snapshot:end -->$/);
  assert.match(r.block, /\*\*상태: VALID\*\*/);
  assert.match(r.block, /31\. 항목 31 — VALID/);
  assert.equal(extractMetaHash(r.block), r.hash);
});

test('computeContentHash ignores item #2 timestamp for change-only publishing', () => {
  const a = computeContentHash(make31Items('2026-12-22T00:00:00.000Z'));
  const b = computeContentHash(make31Items('2026-12-22T00:15:00.000Z'));
  assert.equal(a, b);

  const changed = make31Items('2026-12-22T00:15:00.000Z');
  changed[4].value = { ok: false, id: 5 };
  assert.notEqual(a, computeContentHash(changed));
});

test('renderSharedOpsSnapshot reports PARTIAL when any item is UNKNOWN or STALE', () => {
  const items = make31Items();
  items[10].status = 'UNKNOWN';
  items[17].status = 'STALE';
  const r = renderSharedOpsSnapshot(items, '2026-12-22T00:00:00.000Z');
  assert.equal(r.overallStatus, 'PARTIAL');
  assert.equal(r.validCount, 29);
  assert.equal(r.staleCount, 1);
  assert.equal(r.unknownCount, 1);
  assert.match(r.block, /11\. 항목 11 — UNKNOWN\n/);
});

test('replaceManagedBlock preserves prefix and suffix verbatim', () => {
  const initial = '## Header\n\n<!-- shared-ops-snapshot:start -->\nold\n<!-- shared-ops-snapshot:end -->\n\n## Footer';
  const r = renderSharedOpsSnapshot(make31Items(), '2026-12-22T00:00:00.000Z');
  const next = replaceManagedBlock(initial, r.block);
  assert.ok(next.startsWith('## Header\n\n<!-- shared-ops-snapshot:start -->'));
  assert.ok(next.endsWith('<!-- shared-ops-snapshot:end -->\n\n## Footer'));
  assert.equal(extractMetaHash(next), r.hash);
});
