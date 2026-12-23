import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCorePublicationSummary,
  buildWatchdogRuntimeMetadata,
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

const SAMPLE_WD_SHA = '23b0e16fba0dbfec501cde51addb657adb0b65e0';
const SAMPLE_RECOVERY_SHA = '0f8c6fd3be0dace3b2c27d24b1a761bc9adec55d';
const SAMPLE_INSTALL_RECOVERY_SHA = '1111111111111111111111111111111111111111';
const SAMPLE_PIN_SHA = '0d335722bb1d86dafeea886ff951df2236ec5c2b';

test('buildWatchdogRuntimeMetadata flags stale Watchdog started before Controller install', () => {
  const meta = buildWatchdogRuntimeMetadata({
    watchdogInstall: {
      approvedTargetSourceSha: SAMPLE_WD_SHA,
      upgradedAt: '2026-12-16T06:38:05.132Z',
      recoveryLane: { sourceSha: SAMPLE_INSTALL_RECOVERY_SHA },
      externalRuntimeManifestPins: { controller: { sourceSha: SAMPLE_PIN_SHA } },
    },
    watchdogStatus: {
      pid: 28200,
      state: 'HEALTHY',
      at: '2026-12-22T15:27:07.365Z',
      heartbeatAt: '2026-12-22T15:27:06.949Z',
    },
    watchdogRecoveryStatus: {
      sourceSha: SAMPLE_RECOVERY_SHA,
    },
    watchdogStartedAt: '2026-12-16T06:38:18.000Z',
    controllerHostUpdatedAt: '2026-12-22T15:11:01.000Z',
  });

  assert.deepEqual(meta, {
    installedSha: SAMPLE_WD_SHA,
    upgradedAt: '2026-12-16T06:38:05.132Z',
    recoveryLaneSha: SAMPLE_RECOVERY_SHA,
    pinnedControllerSha: SAMPLE_PIN_SHA,
    pid: 28200,
    state: 'HEALTHY',
    startedAt: '2026-12-16T06:38:18.000Z',
    controllerHostUpdatedAt: '2026-12-22T15:11:01.000Z',
    predatesControllerInstall: true,
  });
});

test('buildWatchdogRuntimeMetadata returns false when Watchdog started after Controller install', () => {
  const meta = buildWatchdogRuntimeMetadata({
    watchdogInstall: { approvedTargetSourceSha: SAMPLE_WD_SHA },
    watchdogStatus: { pid: 9001, state: 'HEALTHY' },
    watchdogStartedAt: '2026-12-22T16:00:00.000Z',
    controllerHostUpdatedAt: '2026-12-22T15:11:01.000Z',
  });

  assert.equal(meta.predatesControllerInstall, false);
  assert.equal(meta.startedAt, '2026-12-22T16:00:00.000Z');
  assert.equal(meta.controllerHostUpdatedAt, '2026-12-22T15:11:01.000Z');
});

test('buildWatchdogRuntimeMetadata fails closed to null for missing or malformed inputs', () => {
  const meta = buildWatchdogRuntimeMetadata({
    watchdogInstall: {
      approvedTargetSourceSha: 'not-a-sha',
      upgradedAt: 'invalid-date',
      recoveryLane: { sourceSha: 'bad' },
      externalRuntimeManifestPins: { controller: { sourceSha: '1234' } },
    },
    watchdogStatus: { pid: 0, state: '   ' },
    watchdogRecoveryStatus: { sourceSha: 'also-bad' },
    watchdogStartedAt: 'nope',
    controllerHostUpdatedAt: null,
  });

  assert.deepEqual(meta, {
    installedSha: null,
    upgradedAt: null,
    recoveryLaneSha: null,
    pinnedControllerSha: null,
    pid: null,
    state: null,
    startedAt: null,
    controllerHostUpdatedAt: null,
    predatesControllerInstall: null,
  });
});

test('buildWatchdogRuntimeMetadata falls back to INSTALL.json recoveryLane.sourceSha', () => {
  const meta = buildWatchdogRuntimeMetadata({
    watchdogInstall: {
      approvedTargetSourceSha: SAMPLE_WD_SHA,
      recoveryLane: { sourceSha: SAMPLE_INSTALL_RECOVERY_SHA },
    },
    watchdogRecoveryStatus: null,
  });

  assert.equal(meta.recoveryLaneSha, SAMPLE_INSTALL_RECOVERY_SHA);
});

test('buildCorePublicationSummary exposes publicationExit and sanitized market issues', () => {
  const summary = buildCorePublicationSummary({
    coreCompleted: {
      at: '2026-12-23T14:18:54.561Z',
      collectionStatus: 'PARTIAL',
      publicationExit: 1,
    },
    writerLastRun: {
      market: { status: 'PREVIOUS_RELEASE_PRESERVED' },
      marketValidation: {
        issues: [
          { id: 'credit', reason: 'NOT_READY' },
          { id: 'liquidity', reason: 'NOT_READY' },
          { id: 'bad id with spaces', reason: 'IGNORED' },
        ],
      },
      failures: [{ id: 'market', reason: 'MARKET_REQUIRED_SCORE_MISSING' }],
    },
  });

  assert.deepEqual(summary, {
    lastCompletedAt: '2026-12-23T14:18:54.561Z',
    collectionStatus: 'PARTIAL',
    publicationExit: 1,
    marketStatus: 'PREVIOUS_RELEASE_PRESERVED',
    marketValidationIssues: [
      { id: 'credit', reason: 'NOT_READY' },
      { id: 'liquidity', reason: 'NOT_READY' },
    ],
    marketFailures: [{ id: 'market', reason: 'MARKET_REQUIRED_SCORE_MISSING' }],
  });
});

test('buildCorePublicationSummary reports clean COMPLETE publication with empty arrays', () => {
  const summary = buildCorePublicationSummary({
    coreCompleted: {
      at: '2026-12-23T15:35:00.000Z',
      collectionStatus: 'COMPLETE',
      publicationExit: 0,
    },
    writerLastRun: {
      market: { status: 'VERIFIED' },
      marketValidation: { issues: [] },
      failures: [],
    },
  });

  assert.deepEqual(summary, {
    lastCompletedAt: '2026-12-23T15:35:00.000Z',
    collectionStatus: 'COMPLETE',
    publicationExit: 0,
    marketStatus: 'VERIFIED',
    marketValidationIssues: [],
    marketFailures: [],
  });
});

test('buildCorePublicationSummary fails closed to null and empty arrays on missing inputs', () => {
  const summary = buildCorePublicationSummary({
    coreCompleted: { at: 'bad-date', collectionStatus: '  ', publicationExit: '1' },
    writerLastRun: null,
  });

  assert.deepEqual(summary, {
    lastCompletedAt: null,
    collectionStatus: null,
    publicationExit: null,
    marketStatus: null,
    marketValidationIssues: [],
    marketFailures: [],
  });
});
