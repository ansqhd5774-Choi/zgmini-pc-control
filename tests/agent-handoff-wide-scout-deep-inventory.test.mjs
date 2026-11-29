import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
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
  assert.equal(result.partitions.length, 1);
  assert.equal(result.partitions.reduce((sum, part) => sum + part.count, 0), 235);
  assert.match(result.runIdsSha256, /^[a-f0-9]{64}$/);
  assert.match(result.coverageSha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(result.uncoveredWindows, []);
  assert.match(result.runIdsSha256, /^[a-f0-9]{64}$/);
  assert.match(result.coverageSha256, /^[a-f0-9]{64}$/);
  assert.equal(result.uncoveredWindows.length, 0);
  assert.equal(result.partitions.reduce((sum, x) => sum + x.count, 0), 235);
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
  assert.equal(result.partitions.reduce((sum, part) => sum + part.count, 0), result.runs);
  const ordered = [...result.partitions].sort((a, b) => Date.parse(a.from) - Date.parse(b.from));
  for (let i = 1; i < ordered.length; i++)
    assert.ok(Date.parse(ordered[i - 1].to) < Date.parse(ordered[i].from),
      'partition windows must be disjoint at millisecond precision');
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
  assert.equal(result.runIdsSha256, null);
  assert.equal(result.coverageSha256, null);
  assert.equal(result.uncoveredWindows.length, 3);
  assert.ok(result.uncoveredWindows.every(x => Number.isFinite(Date.parse(x.from)) &&
    Number.isFinite(Date.parse(x.to)) && x.from <= x.to));
  assert.ok(result.failureWindow);
  assert.equal(result.runIdsSha256, null);
  assert.equal(result.coverageSha256, null);
  assert.ok(result.uncoveredWindows.length > 0);
  assert.ok(result.failureWindow);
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
  assert.ok(workflow.includes('ref: ${{ github.sha }}'));
  assert.match(workflow, /actions: read/);
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /runs-on: windows-latest/);
  assert.doesNotMatch(workflow, /self-hosted|zgmini-handoff-ci-isolated/);
  assert.ok(workflow.includes('group: zgmini-handoff-deep-inventory'));
  assert.ok(workflow.includes('cancel-in-progress: false'));
  assert.ok(workflow.includes('queue: max'));
  assert.doesNotMatch(workflow, /contents: write|actions: write|issues: write/);
  const sourceTests = readFileSync(new URL('../.github/workflows/wide-scout-deep-inventory-source-tests.yml', import.meta.url), 'utf8');
  assert.ok(sourceTests.includes('github.event.repository.id == 1442936296'));
  assert.ok(sourceTests.includes('github.event.repository.owner.id == 327938088'));
  assert.ok(sourceTests.includes("github.actor == 'ansqhd5774-Choi'"));
  assert.ok(sourceTests.includes('runs-on: ubuntu-24.04'));
  assert.ok(sourceTests.includes('persist-credentials: false'));
});


test('exactly saturated search is partitioned rather than accepted', async () => {
  const data = Array.from({length: 1000}, (_, i) => mk(90000+i, start + i*600000));
  const result = await collectSevenDayInventory(now, async resource => {
    const p = urlParts(resource);
    const matches = data.filter(x => inside(x,p.range));
    return {total_count: matches.length, workflow_runs: matches.slice((p.page-1)*p.perPage,p.page*p.perPage)};
  });
  assert.equal(result.complete,true);
  assert.equal(result.runs,1000);
  assert.ok(result.partitions.length > 1);
});

test('CLI maps incomplete summary to nonzero exit while retaining metrics', () => {
  const source = readFileSync(new URL('../agent-handoff/wide-scout-deep-inventory.mjs', import.meta.url), 'utf8');
  assert.match(source, /if \(!summary\.complete\) process\.exitCode = 1/);
  assert.match(source, /ZGMINI_GITHUB_API_METRICS=/);
});


test('actual CLI exits nonzero for incomplete inventory and emits summary and metrics', () => {
  const dir = mkdtempSync(join(tmpdir(), 'deep-inventory-cli-'));
  try {
    const preload = join(dir, 'mock-fetch.mjs');
    writeFileSync(preload, 'globalThis.fetch = async () => new Response(JSON.stringify({total_count: 1, workflow_runs: []}), {status: 200});');
    const entry = fileURLToPath(new URL('../agent-handoff/wide-scout-deep-inventory.mjs', import.meta.url));
    const env = {...process.env, GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control', GITHUB_REF:'refs/heads/main', GITHUB_EVENT_NAME:'workflow_dispatch', GITHUB_ACTOR:'ansqhd5774-Choi', ZGMINI_AGENT_HANDOFF_ENABLED:'true', GITHUB_TOKEN:'fixture-only'};
    delete env.GITHUB_STEP_SUMMARY;
    delete env.NODE_OPTIONS;
    const result = spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, entry], {env, encoding:'utf8', timeout:10000});
    assert.ifError(result.error);
    assert.equal(result.status, 1, result.stderr);
    const lines = result.stdout.trim().split(/\\r?\\n/);
    const summary = JSON.parse(lines[0]);
    assert.equal(summary.complete, false);
    assert.equal(summary.reason, 'PAGE_COUNT_MISMATCH');
    assert.equal(summary.runIdsSha256, null);
    assert.ok(lines.some(line => line.startsWith('ZGMINI_GITHUB_API_METRICS=')));
  } finally { rmSync(dir, {recursive:true, force:true}); }
});
