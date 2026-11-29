// On-demand, GitHub-only seven-day Actions inventory.
// This module is deliberately separate from the low-cost 1,600-run Wide Scout.
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createGithubApiMetrics} from './github-api-metrics.mjs';

export const DEEP_INVENTORY_POLICY = Object.freeze({
  lookbackDays: 7,
  pageSize: 100,
  maxResultsPerFilteredSearch: 1000,
  maxApiRequests: 1200,
  maxRuns: 100000,
  maxDepth: 24
});

export const SCHEDULE_MONITOR_WORKFLOWS = Object.freeze([
  'agent-handoff-queue-board.yml',
  'agent-handoff-wide-scout.yml',
  'agent-handoff-deep-diagnostics.yml',
  'agent-handoff-proactive-diagnostics.yml'
]);

const ROOT = 'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/';
const API_METRICS = createGithubApiMetrics();

export function readRemainingApiBudget(headers) {
  const raw = headers.get('x-ratelimit-remaining');
  if (raw === null || !/^\d+$/.test(raw)) return null;
  const remaining = Number(raw);
  return Number.isSafeInteger(remaining) ? remaining : null;
}


class InventoryError extends Error {
  constructor(code) { super(code); this.code = code; }
}
const fail = code => { throw new InventoryError(code); };

function isoTimestamp(ms) {
  if (!Number.isSafeInteger(ms) || ms % 1000 !== 0)
    fail('TIME_PRECISION');
  return new Date(ms).toISOString().replace('.000Z', 'Z');
}
function rangeQuery(startMs, endMs) {
  return isoTimestamp(startMs) + '..' + isoTimestamp(endMs);
}
function validRun(row, startMs, endMs) {
  const at = Date.parse(row?.created_at ?? '');
  return Number.isSafeInteger(row?.id) && row.id > 0 &&
    Number.isFinite(at) && at % 1000 === 0 &&
    at >= startMs && at <= endMs;
}

export function createInventoryCheckpoint({from, to, partitions, uncoveredWindows, verifiedItems}) {
  const payload = {schema: 'ZGMINI_INVENTORY_CHECKPOINT_V1', from, to, partitions, uncoveredWindows, verifiedItems: verifiedItems.map(row => ({id: row.id, created_at: row.created_at}))};
  return {payload, sha256: createHash('sha256').update(JSON.stringify(payload)).digest('hex')};
}


export function validateInventoryCheckpoint(checkpoint) {
  const p = checkpoint?.payload;
  if (!p || p.schema !== 'ZGMINI_INVENTORY_CHECKPOINT_V1' ||
      !Array.isArray(p.partitions) || !Array.isArray(p.uncoveredWindows) ||
      !Array.isArray(p.verifiedItems) || p.verifiedItems.length > DEEP_INVENTORY_POLICY.maxRuns ||
      checkpoint.sha256 !== createHash('sha256').update(JSON.stringify(p)).digest('hex'))
    fail('CHECKPOINT_INTEGRITY');
  const timestamp = value => {
    const ms = Date.parse(value);
    if (!Number.isSafeInteger(ms) || (isoTimestamp(ms) !== value && new Date(ms).toISOString() !== value)) fail('CHECKPOINT_TIME');
    return ms;
  };
  const from = timestamp(p.from), to = timestamp(p.to);
  if (to - from !== DEEP_INVENTORY_POLICY.lookbackDays * 86400000) fail('CHECKPOINT_RANGE');
  const windows = [...p.partitions.map(x => ({...x, done:true})), ...p.uncoveredWindows.map(x => ({...x, done:false}))]
    .map(x => ({...x, start:timestamp(x.from), end:timestamp(x.to), seen:0}))
    .sort((a,b) => a.start-b.start);
  let cursor = from;
  for (const w of windows) {
    if (w.start !== cursor || w.end < w.start || w.end > to ||
        (w.done ? !Number.isSafeInteger(w.count) || w.count < 0 || w.count > 1000 :
          !Number.isSafeInteger(w.depth) || w.depth < 0 || w.depth > DEEP_INVENTORY_POLICY.maxDepth))
      fail('CHECKPOINT_COVERAGE');
    cursor = w.end + 1000;
  }
  if (cursor !== to + 1000) fail('CHECKPOINT_COVERAGE');
  const ids = new Set();
  for (const row of p.verifiedItems) {
    const at = timestamp(row.created_at);
    let lo=0, hi=windows.length-1;
    while (lo<=hi) { const mid=(lo+hi)>>1; if (windows[mid].end < at) lo=mid+1; else hi=mid-1; }
    const w=windows[lo];
    if (!w?.done || !validRun(row,w.start,w.end) || ids.has(row.id)) fail('CHECKPOINT_RECORD');
    ids.add(row.id); w.seen++;
  }
  if (windows.some(w => w.done && w.seen !== w.count)) fail('CHECKPOINT_COUNT');
  return p;
}


export function serializeInventoryCheckpoint(checkpoint) {
  validateInventoryCheckpoint(checkpoint);
  return JSON.stringify(checkpoint);
}

export function restoreInventoryCheckpoint(serialized) {
  if (typeof serialized !== 'string' || serialized.length > 16 * 1024 * 1024)
    fail('CHECKPOINT_FORMAT');
  let checkpoint;
  try { checkpoint = JSON.parse(serialized); } catch { fail('CHECKPOINT_FORMAT'); }
  return validateInventoryCheckpoint(checkpoint);
}


export async function readWorkflowStates(request) {
  if (typeof request !== 'function') fail('INPUT');
  const values = [];
  for (const file of SCHEDULE_MONITOR_WORKFLOWS) {
    try {
      const info = await request('actions/workflows/' + file);
      const expectedPath = '.github/workflows/' + file;
      if (!Number.isSafeInteger(info?.id) || info.id < 1 ||
          info.path !== expectedPath || typeof info.state !== 'string' || !info.state) {
        values.push({file, state: 'UNVERIFIED'});
      } else {
        values.push({file, state: info.state, workflowId: info.id});
      }
    } catch {
      values.push({file, state: 'UNAVAILABLE'});
    }
  }
  return values;
}

/**
 * request(resource) must return the parsed GitHub REST JSON response.
 * Each request is counted before invocation. The result is complete only
 * after every disjoint leaf has been paged and exact page/count checks pass.
 */
export async function collectSevenDayInventory(now, request, limits = {}) {
  const maxApiRequests = limits.maxApiRequests ?? DEEP_INVENTORY_POLICY.maxApiRequests;
  const maxRuns = limits.maxRuns ?? DEEP_INVENTORY_POLICY.maxRuns;
  if (!Number.isSafeInteger(now) || now < Date.UTC(2020, 0, 1) ||
      typeof request !== 'function' ||
      !Number.isSafeInteger(maxApiRequests) || maxApiRequests < 1 ||
      !Number.isSafeInteger(maxRuns) || maxRuns < 1) fail('INPUT');

  let endMs = Math.floor(now / 1000) * 1000;
  let startMs = endMs - DEEP_INVENTORY_POLICY.lookbackDays * 86400000;
  let requests = 0;
  let rowsSeen = 0;
  const ids = new Set();
  const items = [];
  const partitions = [];
  const pendingWindows = new Map();
  const verifiedIds = new Set();
  const windowKey = (from, to) => from + ':' + to;
  const restoredCheckpoint = limits.checkpoint ? validateInventoryCheckpoint(limits.checkpoint) : null;
  const checkpointAgeMs = restoredCheckpoint ? endMs - Date.parse(restoredCheckpoint.to) : null;
  const checkpoint = restoredCheckpoint && checkpointAgeMs >= 0 && checkpointAgeMs <= DEEP_INVENTORY_POLICY.lookbackDays * 86400000 ? restoredCheckpoint : null;
  if (checkpoint) {
    // Keep the original seven-day interval stable across retries; a rolling now()
    // would otherwise invalidate every checkpoint on the next dispatch.
    startMs = Date.parse(checkpoint.from);
    endMs = Date.parse(checkpoint.to);
  }
  if (checkpoint) {
    partitions.push(...checkpoint.partitions);
    for (const row of checkpoint.verifiedItems) { items.push(row); ids.add(row.id); verifiedIds.add(row.id); }
    rowsSeen = items.length;
    if (rowsSeen > maxRuns) fail('RUN_BUDGET_EXCEEDED');
    for (const window of checkpoint.uncoveredWindows) pendingWindows.set(windowKey(Date.parse(window.from), Date.parse(window.to)), {from:Date.parse(window.from),to:Date.parse(window.to),depth:window.depth});
  }


  const call = async resource => {
    if (requests >= maxApiRequests) fail('API_BUDGET_EXCEEDED');
    requests++;
    return request(resource);
  };

  const appendPage = (rows, from, to) => {
    if (!Array.isArray(rows) || rows.length > DEEP_INVENTORY_POLICY.pageSize)
      fail('PAGE_FORMAT');
    for (const row of rows) {
      if (!validRun(row, from, to)) fail('WINDOW_RECORD_MISMATCH');
      if (ids.has(row.id)) fail('DUPLICATE_RUN_ID');
      ids.add(row.id);
      items.push(row);
      rowsSeen++;
      if (rowsSeen > maxRuns) fail('RUN_BUDGET_EXCEEDED');
    }
  };

  const scanWindow = async (from, to, depth = 0) => {
    const key = windowKey(from, to);
    pendingWindows.set(key, {from, to, depth});
    try {
      if (depth > DEEP_INVENTORY_POLICY.maxDepth || from > to)
        fail('PARTITION_DEPTH_EXCEEDED');

    const created = rangeQuery(from, to);
    const first = await call(
      'actions/runs?created=' + encodeURIComponent(created) +
      '&per_page=' + DEEP_INVENTORY_POLICY.pageSize + '&page=1'
    );
    const pageOne = first?.workflow_runs;
    const total = first?.total_count;
    if (!Array.isArray(pageOne) || !Number.isSafeInteger(total) || total < 0)
      fail('COUNT_OR_PAGE_UNAVAILABLE');

    // GitHub filtered searches are bounded. Split an overfull interval into
    // disjoint millisecond ranges; never claim a saturated interval complete.
    if (total > DEEP_INVENTORY_POLICY.maxResultsPerFilteredSearch) {
      if (to - from < 1000) fail('UNSPLITTABLE_SATURATED_WINDOW');
      // The Actions API created filter documents second-level timestamps.
      // Partition on whole-second boundaries; never depend on millisecond parsing.
      const middle = Math.floor((from + to) / 2000) * 1000;
      const right = {from: middle + 1000, to, depth: depth + 1};
      const left = {from, to: middle, depth: depth + 1};
      pendingWindows.delete(key);
      pendingWindows.set(windowKey(right.from, right.to), right);
      pendingWindows.set(windowKey(left.from, left.to), left);
      await scanWindow(right.from, right.to, right.depth); // newest partition first
      await scanWindow(left.from, left.to, left.depth);
      return;
    }

    const expectedPages = Math.ceil(total / DEEP_INVENTORY_POLICY.pageSize);
    if (pageOne.length !== Math.min(total, DEEP_INVENTORY_POLICY.pageSize))
      fail('PAGE_COUNT_MISMATCH');
    appendPage(pageOne, from, to);

    for (let page = 2; page <= expectedPages; page++) {
      const next = await call(
        'actions/runs?created=' + encodeURIComponent(created) +
        '&per_page=' + DEEP_INVENTORY_POLICY.pageSize + '&page=' + page
      );
      if (next?.total_count !== total) fail('COUNT_CHANGED_DURING_SCAN');
      const values = next?.workflow_runs;
      const expectedLength = Math.min(
        DEEP_INVENTORY_POLICY.pageSize,
        total - (page - 1) * DEEP_INVENTORY_POLICY.pageSize
      );
      if (!Array.isArray(values) || values.length !== expectedLength)
        fail('PAGE_COUNT_MISMATCH');
      appendPage(values, from, to);
    }
    if (items.length > maxRuns) fail('RUN_BUDGET_EXCEEDED');
    partitions.push({from: isoTimestamp(from), to: isoTimestamp(to), count: total});
    for (const row of items) { const at = Date.parse(row.created_at); if (at >= from && at <= to) verifiedIds.add(row.id); }
    pendingWindows.delete(key);
    } catch (error) {
      if (error && typeof error === 'object' && !error.window)
        error.window = {from: isoTimestamp(from), to: isoTimestamp(to), depth};
      throw error;
    }
  };

  try {
    if (checkpoint) {
      const windows = [...pendingWindows.values()].sort((a,b) => b.from-a.from);
      for (const window of windows) await scanWindow(window.from, window.to, window.depth);
    } else {
      await scanWindow(startMs, endMs);
    }
    items.sort((a, b) =>
      Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id);
    const partitionRuns = partitions.reduce((sum, part) => sum + part.count, 0);
    if (partitionRuns !== items.length) fail('PARTITION_TOTAL_MISMATCH');
    const sortedIds = items.map(item => item.id).sort((a, b) => a - b);
    const runIdsSha256 = createHash('sha256').update(sortedIds.join('\\n')).digest('hex');
    const coverageSha256 = createHash('sha256').update(JSON.stringify(partitions)).digest('hex');
    return {
      complete: true,
      reason: 'COMPLETE',
      lookbackDays: DEEP_INVENTORY_POLICY.lookbackDays,
      from: isoTimestamp(startMs),
      to: isoTimestamp(endMs),
      runs: items.length,
      requests,
      partitions,
      runIdsSha256,
      coverageSha256,
      uncoveredWindows: [],
      items
    };
  } catch (error) {
    const verifiedItems = items.filter(row => verifiedIds.has(row.id));
    const uncoveredWindows = [...pendingWindows.values()]
      .sort((a, b) => a.from - b.from)
      .map(x => ({from: isoTimestamp(x.from), to: isoTimestamp(x.to), depth: x.depth}));
    return {
      complete: false,
      reason: error instanceof InventoryError ? error.code : 'REQUEST_FAILED',
      lookbackDays: DEEP_INVENTORY_POLICY.lookbackDays,
      from: isoTimestamp(startMs),
      to: isoTimestamp(endMs),
      runs: items.length,
      requests,
      partitions,
      runIdsSha256: null,
      coverageSha256: null,
      uncoveredWindows,
      failureWindow: error?.window ?? null,
      verifiedItems,
      checkpoint: createInventoryCheckpoint({from: isoTimestamp(startMs), to: isoTimestamp(endMs), partitions, uncoveredWindows, verifiedItems}),
      items: []
    };
  }
}

export function assertApiBudget(budget) {
  if (budget.remaining !== null && budget.remaining <= 20) fail('API_RATE_RESERVE_REACHED');
}

export function retryDelayMs(retryAfterHeader, attempt, nowMs = Date.now()) {
  const header = typeof retryAfterHeader === 'string' ? retryAfterHeader.trim() : '';
  if (/^\d+(?:\.\d+)?$/.test(header)) {
    const seconds = Number(header);
    if (Number.isFinite(seconds)) return Math.ceil(Math.max(0, seconds) * 1000);
  }
  if (header) {
    const retryAt = Date.parse(header);
    if (Number.isFinite(retryAt)) return Math.max(0, retryAt - nowMs);
  }
  return Math.min(2000, 250 * (2 ** (attempt - 1)));
}

async function githubRequest(resource, deadline, budget) {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    assertApiBudget(budget);
    if (budget.requests >= budget.maxRequests) fail('API_BUDGET_EXCEEDED');
    const remaining = deadline - performance.now();
    if (remaining < 1) fail('DEADLINE_EXCEEDED');
    const token = process.env.GITHUB_TOKEN;
    if (!token) fail('TOKEN_MISSING');
    budget.requests++;
    const ticket = API_METRICS.begin(resource, 'GET');
    let response;
    try {
      response = await fetch(ROOT + resource, {
        method: 'GET',
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28'
        },
        signal: AbortSignal.timeout(Math.max(1, Math.floor(Math.min(20000, remaining))))
      });
    } catch {
      API_METRICS.fail(ticket);
      if (attempt === maxAttempts) {
        throw new InventoryError(performance.now() >= deadline ? 'DEADLINE_EXCEEDED' : 'TRANSPORT_FAILURE');
      }
      const delay = Math.min(2000, 250 * (2 ** (attempt - 1)));
      if (performance.now() + delay >= deadline) fail('DEADLINE_EXCEEDED');
      await new Promise(resolve => setTimeout(resolve, delay));
      continue;
    }
    API_METRICS.finish(ticket, response.status);
    const observed = readRemainingApiBudget(response.headers);
    budget.remaining = observed ?? (budget.remaining === null ? null : Math.max(0, budget.remaining - 1));
    if (response.ok) return await response.json();

    const retryable = response.status === 429 ||
      response.status === 500 || response.status === 502 ||
      response.status === 503 || response.status === 504;
    if (!retryable || attempt === maxAttempts)
      fail('GITHUB_HTTP_' + response.status);

    const delay = retryDelayMs(response.headers.get('retry-after'), attempt);
    if (performance.now() + delay >= deadline) fail('DEADLINE_EXCEEDED');
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  fail('REQUEST_RETRY_EXHAUSTED');
}

export async function main(env = process.env) {
  if (env.GITHUB_REPOSITORY !== 'ansqhd5774-Choi/zgmini-pc-control' ||
      env.GITHUB_REF !== 'refs/heads/main' ||
      env.GITHUB_EVENT_NAME !== 'workflow_dispatch' ||
      env.GITHUB_ACTOR !== 'ansqhd5774-Choi' ||
      env.ZGMINI_AGENT_HANDOFF_ENABLED !== 'true')
    fail('ADMISSION');
  const deadline = performance.now() + 15 * 60 * 1000;
  const budget = {remaining: null, requests: 0, maxRequests: DEEP_INVENTORY_POLICY.maxApiRequests};
  const request = resource => githubRequest(resource, deadline, budget);
  const workflowStates = await readWorkflowStates(request);
  const workflowStateRequests = SCHEDULE_MONITOR_WORKFLOWS.length;
  const checkpointPath = env.ZGMINI_CHECKPOINT_PATH;
  const fs = await import('node:fs/promises');
  let checkpoint = null;
  let checkpointDiscardedReason = null;
  if (checkpointPath) {
    try { checkpoint = JSON.parse(await fs.readFile(checkpointPath, 'utf8')); validateInventoryCheckpoint(checkpoint); }
    catch (error) {
      if (error?.code !== 'ENOENT') {
        checkpoint = null;
        checkpointDiscardedReason = 'CHECKPOINT_RESTORE_REJECTED';
        try { await fs.unlink(checkpointPath); } catch (unlinkError) { if (unlinkError?.code !== 'ENOENT') throw unlinkError; }
      }
    }
  }
  const result = await collectSevenDayInventory(Date.now(), request, {
    maxApiRequests: DEEP_INVENTORY_POLICY.maxApiRequests - workflowStateRequests,
    checkpoint
  });
  if (checkpointPath) {
    if (!result.complete && result.checkpoint)
      await fs.writeFile(checkpointPath, serializeInventoryCheckpoint(result.checkpoint), {encoding:'utf8', mode:0o600});
    else {
      try { await fs.unlink(checkpointPath); } catch (error) { if (error?.code !== 'ENOENT') throw error; }
    }
  }
  const summary = {
    schema: 'ZGMINI_WIDE_SCOUT_DEEP_INVENTORY_V1',
    sourceSha: env.GITHUB_SHA ?? null,
    complete: result.complete,
    reason: result.reason,
    checkpointDiscardedReason,
    lookbackDays: result.lookbackDays,
    from: result.from,
    to: result.to,
    runs: result.runs,
    requests: budget.requests,
    workflowStateRequests,
    inventoryRequests: budget.requests - workflowStateRequests,
    logicalInventoryRequests: result.requests,
    transientRetries: Math.max(0, budget.requests - workflowStateRequests - result.requests),
    workflowStates,
    rateLimitRemaining: budget.remaining,
    rateLimitReserve: 20,
    maxApiRequests: DEEP_INVENTORY_POLICY.maxApiRequests,
    maxRuns: DEEP_INVENTORY_POLICY.maxRuns,
    partitionCount: result.partitions.length,
    partitions: result.partitions,
    runIdsSha256: result.runIdsSha256,
    coverageSha256: result.coverageSha256,
    uncoveredWindows: result.uncoveredWindows,
    failureWindow: result.failureWindow ?? null
  };
  const text = JSON.stringify(summary);
  process.stdout.write(text + '\n');
  if (env.GITHUB_STEP_SUMMARY)
    await (await import('node:fs/promises')).appendFile(
      env.GITHUB_STEP_SUMMARY,
      '# Wide Scout — on-demand deep inventory\n\n' +
      text + '\n'
    );
  return summary;
}

if (process.argv[1] &&
    import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then(summary => {
    if (!summary.complete) process.exitCode = 1;
  }).catch(error => {
    process.stderr.write(
      error instanceof InventoryError ? error.code + '\n' : 'DEEP_INVENTORY_FAILED\n'
    );
    process.exitCode = 1;
  }).finally(() => {
    process.stdout.write(
      'ZGMINI_GITHUB_API_METRICS=' + JSON.stringify(API_METRICS.snapshot()) + '\n'
    );
  });
}
