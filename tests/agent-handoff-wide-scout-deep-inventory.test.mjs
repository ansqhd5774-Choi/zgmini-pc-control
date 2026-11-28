import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  DEEP_INVENTORY_POLICY, collectSevenDayInventory
} from '../agent-handoff/wide-scout-deep-inventory.mjs';

const now = Date.parse('2026-11-29T04:00:00Z');
const start = now - 7 * 86400000;
const mk = (id, at) => ({
  id, created_at: new Date(at).toISOString(),
  status: 'completed', conclusion: 'success'
});
function urlParts(resource) {
  const q = new URL(resource, 'https://api.github.com/').searchParams;
  return {
    range: q.get('created'),
    page: Number(q.get('page')),
    perPage: Number(q.get('per_page'))
  };
}
function inside(row, range) {
  const [from, to] = range.split('..').map(Date.parse);
  const at = Date.parse(row.created_at);
  return at >= from && at <= to;
}

test('under-limit seven-day inventory fetches every page and proves completeness', async () => {
  const data = Array.from({length: 235}, (_, i) =>
    mk(1000 + i, start + i * 1000));
  let calls = 0;
  const result = await collectSevenDayInventory(now, async resource => {
    calls++;
    const p = urlParts(resource);
    const matches = data.filter(x => inside(x, p.range));
    const offset = (p.page - 1) * p.perPage;
    return {
      total_count: matches.length,
      workflow_runs: matches.slice(offset, offset + p.perPage)
    };
  });
  assert.equal(result.complete, true);
  assert.equal(result.runs, 235);
  assert.equal(result.requests, 3);
  assert.equal(calls, 3);
  assert.equal(new Set(result.items.map(x => x.id)).size, 235);
});

test('overfull interval splits into disjoint children and paginates each leaf', async () => {
  const midpoint = Math.floor((start + (now - 1000)) / 2);
  const splitPoint = Math.floor((start + now) / 2);
  const data = [];
  for (let i = 0; i < 1205; i++) {
    const at = i < 603
      ? start + Math.floor((midpoint - start) * i / 603)
      : midpoint + 1 + Math.floor(((now - 1000) - midpoint - 1) * (i - 603) / 602);
    data.push(mk(2000 + i, at));
  }
  data.push(mk(40000, splitPoint), mk(40001, splitPoint + 1));
  let calls = 0;
  const result = await collectSevenDayInventory(now, async resource => {
    calls++;
    const p = urlParts(resource);
    const matches = data.filter(x => inside(x, p.range));
    const offset = (p.page - 1) * p.perPage;
    return {
      total_count: matches.length,
      workflow_runs: matches.slice(offset, offset + p.perPage)
    };
  });
  assert.equal(result.complete, true);
  assert.equal(result.runs, 1207);
  assert.equal(result.items.length, 1207);
  assert.equal(new Set(result.items.map(x => x.id)).size, 1207);
  assert.equal(calls, result.requests);
  assert.ok(result.partitions.every(x => x.count <= 1000));
});

test('request budget exhaustion returns incomplete and never a partial success', async () => {
  const result = await collectSevenDayInventory(now, async () => ({
    total_count: 1200,
    workflow_runs: Array.from({length: 100}, (_, i) =>
      mk(4000 + i, start + i * 1000))
  }), {maxApiRequests: 2});
  assert.equal(result.complete, false);
  assert.equal(result.reason, 'API_BUDGET_EXCEEDED');
  assert.equal(result.items.length, 0);
  assert.equal(result.requests, 2);
});

test('duplicate run IDs across response pages fail closed', async () => {
  const firstPage = Array.from({length: 100}, (_, i) =>
    mk(7700 + i, start + i * 1000));
  const duplicate = firstPage[0];
  const result = await collectSevenDayInventory(now, async resource => {
    const p = urlParts(resource);
    return p.page === 1
      ? {total_count: 101, workflow_runs: firstPage}
      : {total_count: 101, workflow_runs: [duplicate]};
  });
  assert.equal(result.complete, false);
  assert.equal(result.reason, 'DUPLICATE_RUN_ID');
  assert.equal(result.items.length, 0);
});

test('unexpected timestamps or count changes fail closed', async () => {
  const result = await collectSevenDayInventory(now, async resource => {
    const p = urlParts(resource);
    if (p.page === 1) return {
      total_count: 101,
      workflow_runs: Array.from({length: 100}, (_, i) =>
        mk(8000 + i, start + i * 1000))
    };
    return {total_count: 102, workflow_runs:[mk(8100, now - 1000)]};
  });
  assert.equal(result.complete, false);
  assert.equal(result.reason, 'COUNT_CHANGED_DURING_SCAN');
});

test('policy exposes explicit request and inventory bounds', () => {
  assert.equal(DEEP_INVENTORY_POLICY.lookbackDays, 7);
  assert.equal(DEEP_INVENTORY_POLICY.pageSize, 100);
  assert.equal(DEEP_INVENTORY_POLICY.maxResultsPerFilteredSearch, 1000);
  assert.equal(DEEP_INVENTORY_POLICY.maxApiRequests, 256);
  assert.equal(DEEP_INVENTORY_POLICY.maxRuns, 25600);
});


test('manual deep workflow remains Owner-only, read-only and unscheduled', () => {
  const workflow = readFileSync(
    new URL('../.github/workflows/agent-handoff-wide-scout-deep-inventory.yml', import.meta.url),
    'utf8'
  );
  assert.match(workflow, /^  workflow_dispatch: \{\}$/m);
  assert.doesNotMatch(workflow, /^  schedule:/m);
  assert.doesNotMatch(workflow, /cron:/i);
  assert.match(workflow, /github\.event\.repository\.id == 1442936296/);
  assert.match(workflow, /github\.event\.repository\.owner\.id == 327938088/);
  assert.match(workflow, /github\.actor == 'ansqhd5774-Choi'/);
  assert.match(workflow, /vars\.ZGMINI_AGENT_HANDOFF_ENABLED == 'true'/);
  assert.match(workflow, /github\.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /actions: read/);
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /zgmini-handoff-ci-isolated/);
  assert.doesNotMatch(workflow, /contents: write|actions: write|issues: write/);
});
