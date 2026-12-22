import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isRelevantLocalEvent,
  evaluateGithubRefResponse,
  evaluatePostInstallCoreTrigger,
  evaluatePendingCoreTrigger,
  createPublishScheduler,
} from '../tools/shared-ops-pc-watcher.mjs';

test('isRelevantLocalEvent matches high-signal files and ignores noisy files', () => {
  assert.equal(isRelevantLocalEvent('pc-control', 'host.json'), true);
  assert.equal(isRelevantLocalEvent('pc-control', 'SUPERVISOR_STATUS.json'), false);
  assert.equal(isRelevantLocalEvent('pc-control', 'install.lock'), true);
  assert.equal(isRelevantLocalEvent('pc-control', 'debug.log'), false);
  assert.equal(isRelevantLocalEvent('pc-control', 'host.json.tmp'), false);

  assert.equal(isRelevantLocalEvent('pc-control-leases', 'lease-a'), true);
  assert.equal(isRelevantLocalEvent('pc-control-leases', ''), false);

  assert.equal(isRelevantLocalEvent('pc-control-config', 'operations.json'), true);
  assert.equal(isRelevantLocalEvent('pc-control-config', 'other.json'), false);

  assert.equal(isRelevantLocalEvent('pc-maintenance', 'RECEIVER_STATUS.json'), false);
  assert.equal(isRelevantLocalEvent('pc-maintenance', 'maint.lock'), true);
  assert.equal(isRelevantLocalEvent('pc-maintenance', 'output.txt'), false);

  assert.equal(isRelevantLocalEvent('pc-maintenance-requests', 'req-1.json'), true);
  assert.equal(isRelevantLocalEvent('pc-maintenance-requests', 'notes.txt'), false);

  assert.equal(isRelevantLocalEvent('pc-writer', 'config.json'), true);
  assert.equal(isRelevantLocalEvent('pc-writer', 'local-core-completed-last-run.json'), true);
  assert.equal(isRelevantLocalEvent('pc-writer', 'local-cycle.lock'), true);
  assert.equal(isRelevantLocalEvent('pc-writer', 'quota-ledger-reservation.lock'), false);
  assert.equal(isRelevantLocalEvent('pc-writer', 'cache.db-wal'), false);
});

test('evaluateGithubRefResponse handles seed, 304, and SHA change correctly', () => {
  const seed = evaluateGithubRefResponse({
    status: 200,
    etag: 'W/"abc"',
    sha: '1111111111111111111111111111111111111111',
    prevState: null,
  });
  assert.equal(seed.changed, false);
  assert.equal(seed.notModified, false);
  assert.deepEqual(seed.nextState, {
    etag: 'W/"abc"',
    sha: '1111111111111111111111111111111111111111',
  });

  const unchanged = evaluateGithubRefResponse({
    status: 304,
    etag: null,
    sha: null,
    prevState: seed.nextState,
  });
  assert.equal(unchanged.changed, false);
  assert.equal(unchanged.notModified, true);
  assert.deepEqual(unchanged.nextState, seed.nextState);

  const updated = evaluateGithubRefResponse({
    status: 200,
    etag: 'W/"def"',
    sha: '2222222222222222222222222222222222222222',
    prevState: unchanged.nextState,
  });
  assert.equal(updated.changed, true);
  assert.equal(updated.notModified, false);
  assert.deepEqual(updated.nextState, {
    etag: 'W/"def"',
    sha: '2222222222222222222222222222222222222222',
  });

  const transientErr = evaluateGithubRefResponse({
    status: 502,
    etag: null,
    sha: null,
    prevState: updated.nextState,
  });
  assert.equal(transientErr.changed, false);
  assert.equal(transientErr.notModified, false);
  assert.deepEqual(transientErr.nextState, updated.nextState);
});

test('createPublishScheduler coalesces rapid triggers and serializes in-flight follow-up', async () => {
  const calls = [];
  let releaseFirst;
  const firstGate = new Promise((resolve) => { releaseFirst = resolve; });

  const scheduler = createPublishScheduler({
    debounceMs: 25,
    minIntervalMs: 25,
    runPublish: async (reason) => {
      calls.push({ reason, t: Date.now() });
      if (calls.length === 1) await firstGate;
      return { status: 'PUBLISHED', reason };
    },
  });

  for (let i = 1; i <= 5; i++) {
    scheduler.trigger(`burst-${i}`);
  }

  await new Promise((r) => setTimeout(r, 60));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].reason, 'burst-5');

  scheduler.trigger('during-1');
  scheduler.trigger('during-2');
  releaseFirst();

  await new Promise((r) => setTimeout(r, 90));
  assert.equal(calls.length, 2);
  assert.equal(calls[1].reason, 'during-2');
});

test('evaluatePostInstallCoreTrigger starts once only for new Core SHA when task is Ready', () => {
  const prev = 'a'.repeat(40);
  const next = 'b'.repeat(40);
  assert.deepEqual(evaluatePostInstallCoreTrigger({ prevCoreSha: null, nextCoreSha: next, lastTriggeredSha: null, taskState: 'Ready' }), { shouldStart: false, reason: 'INITIAL_SEED' });
  assert.deepEqual(evaluatePostInstallCoreTrigger({ prevCoreSha: prev, nextCoreSha: prev, lastTriggeredSha: null, taskState: 'Ready' }), { shouldStart: false, reason: 'SHA_UNCHANGED' });
  assert.deepEqual(evaluatePostInstallCoreTrigger({ prevCoreSha: prev, nextCoreSha: next, lastTriggeredSha: null, taskState: 'Ready' }), { shouldStart: true, reason: 'NEW_CORE_SHA_IDLE' });
  assert.deepEqual(evaluatePostInstallCoreTrigger({ prevCoreSha: prev, nextCoreSha: next, lastTriggeredSha: next, taskState: 'Ready' }), { shouldStart: false, reason: 'ALREADY_TRIGGERED' });
  assert.deepEqual(evaluatePostInstallCoreTrigger({ prevCoreSha: prev, nextCoreSha: next, lastTriggeredSha: null, taskState: 'Running' }), { shouldStart: false, reason: 'TASK_NOT_READY' });
  assert.deepEqual(evaluatePostInstallCoreTrigger({ prevCoreSha: prev, nextCoreSha: next, lastTriggeredSha: null, taskState: 'Disabled' }), { shouldStart: false, reason: 'TASK_NOT_READY' });
});

test('evaluatePendingCoreTrigger starts deferred Core SHA once when task returns Ready', () => {
  const pending = 'c'.repeat(40);
  assert.deepEqual(evaluatePendingCoreTrigger({ pendingCoreSha: null, lastTriggeredSha: null, taskState: 'Ready' }), { shouldStart: false, reason: 'NO_PENDING_SHA' });
  assert.deepEqual(evaluatePendingCoreTrigger({ pendingCoreSha: pending, lastTriggeredSha: null, taskState: 'Running' }), { shouldStart: false, reason: 'TASK_NOT_READY' });
  assert.deepEqual(evaluatePendingCoreTrigger({ pendingCoreSha: pending, lastTriggeredSha: null, taskState: 'Ready' }), { shouldStart: true, reason: 'PENDING_CORE_SHA_IDLE' });
  assert.deepEqual(evaluatePendingCoreTrigger({ pendingCoreSha: pending, lastTriggeredSha: pending, taskState: 'Ready' }), { shouldStart: false, reason: 'ALREADY_TRIGGERED' });
});
