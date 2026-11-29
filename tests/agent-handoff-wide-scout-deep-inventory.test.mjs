import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {
  DEEP_INVENTORY_POLICY, SCHEDULE_MONITOR_WORKFLOWS,
  readWorkflowStates, collectSevenDayInventory, createInventoryCheckpoint, validateInventoryCheckpoint, serializeInventoryCheckpoint, restoreInventoryCheckpoint, readRemainingApiBudget, assertApiBudget, retryDelayMs
} from '../agent-handoff/wide-scout-deep-inventory.mjs';

const now = Date.parse('2026-11-29T04:00:00Z');
const start = now - 7 * 86400000;
const mk = (id, at) => ({
  id, created_at: new Date(at).toISOString(),
  status: 'completed', conclusion: 'success'
});
function urlParts(resource) {
  const q = new URL(resource, 'https://api.github.com/').searchParams;
  const parts = {
    range: q.get('created'),
    page: Number(q.get('page')),
    perPage: Number(q.get('per_page'))
  };
  assert.ok(!/\.\d{3}Z/.test(parts.range), 'created filter boundaries use documented whole-second precision');
  return parts;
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
  assert.equal(result.partitions.reduce((sum, x) => sum + x.count, 0), 235);
});

test('overfull interval splits into disjoint children and paginates each leaf', async () => {
  const splitPoint = Math.floor((start + now) / 2000) * 1000;
  const rightStart = splitPoint + 1000;
  const leftSeconds = (splitPoint - start) / 1000;
  const rightSeconds = ((now - 1000) - rightStart) / 1000;
  const data = [];
  for (let i = 0; i < 1205; i++) {
    const at = i < 603
      ? start + Math.floor(leftSeconds * i / 603) * 1000
      : rightStart + Math.floor(rightSeconds * (i - 603) / 602) * 1000;
    data.push(mk(2000 + i, at));
  }
  data.push(mk(40000, splitPoint), mk(40001, splitPoint + 1000));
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

test('sub-second created_at values fail closed rather than asserting uncovered precision', async () => {
  const result = await collectSevenDayInventory(now, async () => ({
    total_count: 1,
    workflow_runs: [mk(8099, start + 1)]
  }));
  assert.equal(result.complete, false);
  assert.equal(result.reason, 'WINDOW_RECORD_MISMATCH');
  assert.equal(result.runIdsSha256, null);
  assert.equal(result.coverageSha256, null);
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

test('read-only workflow metadata probe returns the exact four Handoff workflow states', async () => {
  const calls = [];
  const states = await readWorkflowStates(async resource => {
    calls.push(resource);
    const file = resource.replace('actions/workflows/', '');
    const index = SCHEDULE_MONITOR_WORKFLOWS.indexOf(file);
    return {
      id: index + 420000000,
      path: '.github/workflows/' + file,
      state: ['active', 'disabled_manually', 'disabled_inactivity', 'active'][index]
    };
  });
  assert.deepEqual(calls, SCHEDULE_MONITOR_WORKFLOWS.map(file => 'actions/workflows/' + file));
  assert.deepEqual(states.map(x => x.state), ['active', 'disabled_manually', 'disabled_inactivity', 'active']);
  assert.deepEqual(states.map(x => x.file), SCHEDULE_MONITOR_WORKFLOWS);
  assert.ok(states.every(x => Number.isSafeInteger(x.workflowId)));
});

test('workflow metadata errors are recorded as unavailable without stopping later probes', async () => {
  const states = await readWorkflowStates(async resource => {
    if (resource.endsWith('agent-handoff-wide-scout.yml'))
      throw new Error('metadata unavailable');
    const file = resource.replace('actions/workflows/', '');
    return {
      id: 420000000 + SCHEDULE_MONITOR_WORKFLOWS.indexOf(file),
      path: '.github/workflows/' + file,
      state: 'disabled_manually'
    };
  });
  assert.equal(states.length, 4);
  assert.equal(states.find(x => x.file === 'agent-handoff-wide-scout.yml').state, 'UNAVAILABLE');
  assert.ok(states.filter(x => x.file !== 'agent-handoff-wide-scout.yml')
    .every(x => x.state === 'disabled_manually'));
});

test('policy exposes explicit request and inventory bounds', () => {
  assert.equal(DEEP_INVENTORY_POLICY.lookbackDays, 7);
  assert.equal(DEEP_INVENTORY_POLICY.pageSize, 100);
  assert.equal(DEEP_INVENTORY_POLICY.maxResultsPerFilteredSearch, 1000);
  assert.equal(DEEP_INVENTORY_POLICY.maxApiRequests, 1200);
  assert.equal(DEEP_INVENTORY_POLICY.maxRuns, 100000);
});



test('measured-scale seven-day inventory completes within the revised bounded capacity', async () => {
  const now = Date.parse('2026-11-29T04:00:00Z');
  const start = now - 7 * 86400000;
  const data = Array.from({length: 60000}, (_, i) => ({
    id: 100000 + i,
    created_at: new Date(start + 2000 + Math.floor(i * 604798 / 60000) * 1000).toISOString(),
    status: 'completed',
    conclusion: 'success'
  }));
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
  assert.equal(result.runs, 60000);
  assert.equal(result.items.length, 60000);
  assert.equal(new Set(result.items.map(x => x.id)).size, 60000);
  assert.equal(result.requests, calls);
  assert.ok(result.requests < DEEP_INVENTORY_POLICY.maxApiRequests);
  assert.ok(result.runs < DEEP_INVENTORY_POLICY.maxRuns);
  assert.equal(result.partitions.reduce((sum, part) => sum + part.count, 0), 60000);
  assert.deepEqual(result.uncoveredWindows, []);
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

 test('CLI reports incomplete inventory as failure and reserves time for evidence', () => {
  const source = readFileSync(new URL('../agent-handoff/wide-scout-deep-inventory.mjs', import.meta.url), 'utf8');
  assert.ok(source.includes('if (!summary.complete) process.exitCode = 1;'));
  assert.ok(source.includes("fail('DEADLINE_EXCEEDED')"));
  assert.ok(source.includes('performance.now() + 15 * 60 * 1000'));
  assert.ok(source.includes('sourceSha: env.GITHUB_SHA ?? null'));
});

test('CLI retries transient GitHub 502 and 503 responses within the actual API request budget', () => {
  const entry = fileURLToPath(new URL('../agent-handoff/wide-scout-deep-inventory.mjs', import.meta.url));
  const preload = `let calls=0; globalThis.fetch=async(url)=>{ calls++; const value=String(url); if(calls===1) return new Response('upstream',{status:502,headers:{'x-ratelimit-remaining':'4790'}}); const match=value.match(/actions\\/workflows\\/([^?]+)/); if(match) return new Response(JSON.stringify({id:420000000+calls,path:'.github/workflows/'+match[1],state:'active'}),{status:200,headers:{'x-ratelimit-remaining':'4780','content-type':'application/json'}}); return new Response('upstream',{status:503,headers:{'x-ratelimit-remaining':'4770'}}); };`;
  const child = spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(preload), entry], {
    encoding: 'utf8', timeout: 10000,
    env: {...process.env, GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control', GITHUB_REF:'refs/heads/main', GITHUB_EVENT_NAME:'workflow_dispatch', GITHUB_ACTOR:'ansqhd5774-Choi', ZGMINI_AGENT_HANDOFF_ENABLED:'true', GITHUB_TOKEN:'fixture-only', GITHUB_STEP_SUMMARY:'', GITHUB_SHA:'c'.repeat(40)}
  });
  assert.ifError(child.error);
  assert.equal(child.status, 1);
  const summary = JSON.parse(child.stdout.split('\n')[0]);
  assert.equal(summary.complete, false);
  assert.equal(summary.reason, 'GITHUB_HTTP_503');
  assert.equal(summary.requests, 8);
  assert.equal(summary.workflowStateRequests, 4);
  assert.equal(summary.inventoryRequests, 4);
  assert.equal(summary.logicalInventoryRequests, 1);
  assert.equal(summary.transientRetries, 3);
});

test('CLI subprocess rejects incomplete inventory and emits evidence without network', () => {
  const entry = fileURLToPath(new URL('../agent-handoff/wide-scout-deep-inventory.mjs', import.meta.url));
  const preload = "globalThis.fetch = async () => new Response(null,{status:503});";
  const child = spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(preload), entry], {
    encoding: 'utf8', timeout: 10000,
    env: {...process.env, GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control', GITHUB_REF:'refs/heads/main', GITHUB_EVENT_NAME:'workflow_dispatch', GITHUB_ACTOR:'ansqhd5774-Choi', ZGMINI_AGENT_HANDOFF_ENABLED:'true', GITHUB_TOKEN:'fixture-only', GITHUB_STEP_SUMMARY:'', GITHUB_SHA:'a'.repeat(40)}
  });
  assert.ifError(child.error);
  assert.equal(child.status, 1);
  const summary = JSON.parse(child.stdout.split('\n')[0]);
  assert.equal(summary.complete, false);
  assert.equal(summary.reason, 'GITHUB_HTTP_503');
  assert.equal(summary.sourceSha, 'a'.repeat(40));
  assert.ok(summary.uncoveredWindows.length > 0);
});

test('CLI deadline expires before network access and retains incomplete evidence', () => {
  const entry = fileURLToPath(new URL('../agent-handoff/wide-scout-deep-inventory.mjs', import.meta.url));
  const preload = "let calls=0; Object.defineProperty(globalThis.performance,'now',{value:()=>calls++===0?0:901000}); globalThis.fetch=async()=>{throw new Error('unexpected network');};";
  const child = spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(preload), entry], {
    encoding:'utf8', timeout:10000,
    env:{...process.env,GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',GITHUB_REF:'refs/heads/main',GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_ACTOR:'ansqhd5774-Choi',ZGMINI_AGENT_HANDOFF_ENABLED:'true',GITHUB_TOKEN:'fixture-only',GITHUB_STEP_SUMMARY:'',GITHUB_SHA:'b'.repeat(40)}
  });
  assert.ifError(child.error);
  assert.equal(child.status,1);
  const summary=JSON.parse(child.stdout.split('\n')[0]);
  assert.equal(summary.complete,false);
  assert.equal(summary.reason,'DEADLINE_EXCEEDED');
  assert.ok(summary.uncoveredWindows.length>0);
  assert.equal(summary.sourceSha,'b'.repeat(40));
});


test('rate limit header accepts only nonnegative safe integers', () => {
  for (const [raw, expected] of [['0',0],['20',20],['1000',1000],['-1',null],['1.5',null],['',null],['9007199254740992',null],[null,null]]) {
    const headers = {get: name => { assert.equal(name, 'x-ratelimit-remaining'); return raw; }};
    assert.equal(readRemainingApiBudget(headers), expected);
  }
});

test('Retry-After honors delta-seconds, HTTP-date and zero without shortening server delays', () => {
  const now = Date.parse('2026-11-29T14:00:00Z');
  assert.equal(retryDelayMs('1', 1, now), 1000);
  assert.equal(retryDelayMs('6', 2, now), 6000);
  assert.equal(retryDelayMs('30', 3, now), 30000);
  assert.equal(retryDelayMs('0', 1, now), 0);
  assert.equal(retryDelayMs('Wed, 29 Nov 2026 14:00:30 GMT', 2, now), 30000);
  assert.equal(retryDelayMs('Wed, 29 Nov 2026 13:59:30 GMT', 2, now), 0);
  assert.equal(retryDelayMs('not-a-date', 2, now), 500);
  assert.equal(retryDelayMs(null, 2, now), 500);
});

test('rate reserve blocks requests at or below threshold', () => {
  for (const remaining of [0, 19, 20]) assert.throws(() => assertApiBudget({remaining}), /API_RATE_RESERVE_REACHED/);
  for (const remaining of [21, 1000, null]) assert.doesNotThrow(() => assertApiBudget({remaining}));
});

test('CLI stops network calls when rate reserve is reached', () => {
  const entry = fileURLToPath(new URL('../agent-handoff/wide-scout-deep-inventory.mjs', import.meta.url));
  const preload = "let calls=0; globalThis.fetch=async()=>{if(++calls>1) throw new Error('unexpected network'); return new Response(null,{status:503,headers:{'x-ratelimit-remaining':'20'}});};";
  const child=spawnSync(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(preload),entry],{encoding:'utf8',timeout:10000,env:{...process.env,GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',GITHUB_REF:'refs/heads/main',GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_ACTOR:'ansqhd5774-Choi',ZGMINI_AGENT_HANDOFF_ENABLED:'true',GITHUB_TOKEN:'fixture-only',GITHUB_STEP_SUMMARY:''}});
  assert.ifError(child.error);
  assert.equal(child.status,1);
  const summary=JSON.parse(child.stdout.split('\n')[0]);
  assert.equal(summary.reason,'API_RATE_RESERVE_REACHED');
  assert.equal(summary.rateLimitRemaining,20);
  assert.equal(summary.complete,false);
});

test('checkpoint serialization restores only intact, exact-coverage payloads', () => {
 const from='2026-11-22T04:00:00Z',to='2026-11-29T04:00:00Z';
 const partitions=[{from,to,count:1}];
 const verifiedItems=[mk(9999,Date.parse('2026-11-25T04:00:00Z'))];
 const checkpoint=createInventoryCheckpoint({from,to,partitions,uncoveredWindows:[],verifiedItems});
 const serialized=serializeInventoryCheckpoint(checkpoint);
 assert.deepEqual(restoreInventoryCheckpoint(serialized),checkpoint.payload);
 const tampered=JSON.parse(serialized); tampered.payload.verifiedItems[0].id++;
 assert.throws(()=>restoreInventoryCheckpoint(JSON.stringify(tampered)),/CHECKPOINT_INTEGRITY/);
 assert.throws(()=>restoreInventoryCheckpoint('{bad json'),/CHECKPOINT_FORMAT/);
});
test('checkpoint rejects missing coverage and duplicate run IDs', () => {
 const from='2026-11-22T04:00:00Z',to='2026-11-29T04:00:00Z';
 const row=mk(7777,Date.parse('2026-11-25T04:00:00Z'));
 for(const verifiedItems of [[row,{...row}],[]]) {
  const cp=createInventoryCheckpoint({from,to,partitions:[{from,to,count:verifiedItems.length===2?2:1}],uncoveredWindows:[],verifiedItems});
  assert.throws(()=>validateInventoryCheckpoint(cp));
 }
});

test('resume scans only uncovered windows from a validated checkpoint', async () => {
  const middle = start + 3 * 86400000;
  const from = new Date(start).toISOString().replace('.000Z','Z');
  const leftTo = new Date(middle - 1000).toISOString().replace('.000Z','Z');
  const rightFrom = new Date(middle).toISOString().replace('.000Z','Z');
  const to = new Date(now).toISOString().replace('.000Z','Z');
  const verifiedItems = [mk(88001, start)];
  const checkpoint = createInventoryCheckpoint({
    from, to,
    partitions: [{from, to:leftTo, count:1}],
    uncoveredWindows: [{from:rightFrom, to, depth:0}],
    verifiedItems
  });
  let calls = 0;
  const result = await collectSevenDayInventory(now, async resource => {
    calls++;
    const q = urlParts(resource);
    assert.equal(q.range, rightFrom + '..' + to);
    return {total_count:0, workflow_runs:[]};
  }, {checkpoint});
  assert.equal(calls,1);
  assert.equal(result.complete,true);
  assert.equal(result.runs,1);
  assert.equal(result.from, from);
  assert.equal(result.to, to);
  assert.equal(result.partitions.length,2);
});

test('expired checkpoint is ignored after its seven-day resume window', async () => {
  const from = new Date(start).toISOString().replace('.000Z','Z');
  const to = new Date(now).toISOString().replace('.000Z','Z');
  const checkpoint = createInventoryCheckpoint({
    from, to,
    partitions: [{from, to, count:0}],
    uncoveredWindows: [],
    verifiedItems: []
  });
  let requested;
  const result = await collectSevenDayInventory(now + 8 * 86400000, async resource => {
    requested = urlParts(resource).range;
    return {total_count:0, workflow_runs:[]};
  }, {checkpoint});
  assert.equal(result.complete,true);
  assert.notEqual(result.from, from);
  assert.equal(requested, result.from + '..' + result.to);
});


test('checkpoint artifact workflow restores only the newest completed run and retains incomplete state', () => {
  const workflow = readFileSync(
    new URL('../.github/workflows/agent-handoff-wide-scout-deep-inventory.yml', import.meta.url),
    'utf8'
  );
  assert.match(workflow, /actions:\s*read/);
  assert.match(workflow, /gh run list --workflow agent-handoff-wide-scout-deep-inventory\.yml --branch main/);
  assert.match(workflow, /if \(\$prior\.status -ne 'completed'\) \{ continue \}/);
  assert.match(workflow, /# Only the latest completed run is authoritative/);
  assert.match(workflow, /break\s*\}/);
  assert.match(workflow, /gh run download \$prior\.databaseId --name wide-scout-checkpoint/);
  assert.match(workflow, /name: wide-scout-checkpoint/);
  assert.match(workflow, /retention-days: 7/);
  assert.match(workflow, /if: always\(\) && hashFiles\('wide-scout-checkpoint\.json'\) != ''/);
  assert.doesNotMatch(workflow, /^  schedule:/m);
});
