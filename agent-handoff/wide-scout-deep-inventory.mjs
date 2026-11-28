// On-demand, GitHub-only seven-day Actions inventory.
// This module is deliberately separate from the low-cost 1,600-run Wide Scout.
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {createGithubApiMetrics} from './github-api-metrics.mjs';

export const DEEP_INVENTORY_POLICY = Object.freeze({
  lookbackDays: 7,
  pageSize: 100,
  maxResultsPerFilteredSearch: 1000,
  maxApiRequests: 256,
  maxRuns: 25600,
  maxDepth: 24
});

const ROOT = 'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/';
const API_METRICS = createGithubApiMetrics();

class InventoryError extends Error {
  constructor(code) { super(code); this.code = code; }
}
const fail = code => { throw new InventoryError(code); };

function isoSecond(ms) {
  return new Date(ms).toISOString().replace(/\\.\\d{3}Z$/, 'Z');
}
function rangeQuery(startMs, endMs) {
  return isoSecond(startMs) + '..' + isoSecond(endMs);
}
function validRun(row, startMs, endMs) {
  const at = Date.parse(row?.created_at ?? '');
  return Number.isSafeInteger(row?.id) && row.id > 0 &&
    Number.isFinite(at) && at >= startMs && at <= endMs;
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

  const endMs = Math.floor(now / 1000) * 1000;
  const startMs = endMs - DEEP_INVENTORY_POLICY.lookbackDays * 86400000 + 1000;
  let requests = 0;
  let rowsSeen = 0;
  const ids = new Set();
  const items = [];
  const partitions = [];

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
      const middle = Math.floor((from + to) / 2);
      await scanWindow(middle + 1, to, depth + 1); // newest partition first
      await scanWindow(from, middle, depth + 1);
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
    partitions.push({from: isoSecond(from), to: isoSecond(to), count: total});
  };

  try {
    await scanWindow(startMs, endMs);
    items.sort((a, b) =>
      Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id);
    return {
      complete: true,
      reason: 'COMPLETE',
      lookbackDays: DEEP_INVENTORY_POLICY.lookbackDays,
      from: isoSecond(startMs),
      to: isoSecond(endMs),
      runs: items.length,
      requests,
      partitions,
      items
    };
  } catch (error) {
    return {
      complete: false,
      reason: error instanceof InventoryError ? error.code : 'REQUEST_FAILED',
      lookbackDays: DEEP_INVENTORY_POLICY.lookbackDays,
      from: isoSecond(startMs),
      to: isoSecond(endMs),
      runs: items.length,
      requests,
      partitions,
      items: []
    };
  }
}

async function githubRequest(resource) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) fail('TOKEN_MISSING');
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
      signal: AbortSignal.timeout(20000)
    });
  } catch {
    API_METRICS.fail(ticket);
    throw new InventoryError('TRANSPORT_FAILURE');
  }
  API_METRICS.finish(ticket, response.status);
  if (!response.ok) fail('GITHUB_HTTP_' + response.status);
  return await response.json();
}

export async function main(env = process.env) {
  if (env.GITHUB_REPOSITORY !== 'ansqhd5774-Choi/zgmini-pc-control' ||
      env.GITHUB_REF !== 'refs/heads/main' ||
      env.GITHUB_EVENT_NAME !== 'workflow_dispatch' ||
      env.GITHUB_ACTOR !== 'ansqhd5774-Choi' ||
      env.ZGMINI_AGENT_HANDOFF_ENABLED !== 'true')
    fail('ADMISSION');
  const result = await collectSevenDayInventory(Date.now(), githubRequest);
  const summary = {
    schema: 'ZGMINI_WIDE_SCOUT_DEEP_INVENTORY_V1',
    complete: result.complete,
    reason: result.reason,
    lookbackDays: result.lookbackDays,
    from: result.from,
    to: result.to,
    runs: result.runs,
    requests: result.requests,
    maxApiRequests: DEEP_INVENTORY_POLICY.maxApiRequests,
    maxRuns: DEEP_INVENTORY_POLICY.maxRuns,
    partitions: result.partitions.length
  };
  const text = JSON.stringify(summary);
  process.stdout.write(text + '\\n');
  if (env.GITHUB_STEP_SUMMARY)
    await (await import('node:fs/promises')).appendFile(
      env.GITHUB_STEP_SUMMARY,
      '# Wide Scout — on-demand deep inventory\\n\\n' +
      text + '\\n'
    );
  return summary;
}

if (process.argv[1] &&
    import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write(
      error instanceof InventoryError ? error.code + '\\n' : 'DEEP_INVENTORY_FAILED\\n'
    );
    process.exitCode = 1;
  }).finally(() => {
    process.stdout.write(
      'ZGMINI_GITHUB_API_METRICS=' + JSON.stringify(API_METRICS.snapshot()) + '\\n'
    );
  });
}
