import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateArchiveDuplicateHandoff,
  LEGACY_APPROVED_BASELINE_6876,
} from './archive-native-successor-contract-6876.mjs';

const legacyHead = '72e78ff9fa311840b573973198db2a48fdda76ad';
const nativeSource = '477ef911035099844d1524ea223adaef9bb7ba1b';
const requestId = '22720000-6912-4e7c-9a51-202612120007';
const manifestSha256 = '6d81588d54c3fc59faaac3b1812dd2abc34da79130b131e728956f4241331664';
const runId = '398d202b-2b47-45d0-ab96-d744f44101ea';
const cycleId = '8813b946-fcc3-41d8-9095-0066ae117afe';
const producerAt = Date.parse('2026-12-12T11:20:00.000Z');
const writerAt = '2026-12-12T11:21:33.412Z';
const publicationAt = Date.parse('2026-12-12T11:27:44.254Z');
const completedAt = '2026-12-12T11:28:34.968Z';
const launchAt = '2026-12-12T11:28:35.029Z';
const consumerAt = Date.parse('2026-12-12T11:29:00.000Z');

function fixture(overrides = {}) {
  const input = {
    legacy: {
      approvedBaseline: LEGACY_APPROVED_BASELINE_6876,
      head: legacyHead,
      configSource: legacyHead,
      approvedDescendant: true,
      worktreeClean: true,
      enabled: true,
      collectionTarget: 'pc',
    },
    nativeSelection: {
      source: nativeSource,
      requestId,
      manifestSha256,
      activationId: requestId,
      installSource: '0b765b4da63ab759c31d794bc0857646cc1b2c71',
    },
    completed: {
      status: 'COMPLETE',
      collectionStatus: 'COMPLETE',
      publicationExit: 0,
      at: completedAt,
      coreCheckoutSourceSha: nativeSource,
      coreCycleId: cycleId,
      coreReleaseExecution: {
        runId,
        pid: 48400,
        nativeOriginVerified: true,
        coreRelease: {
          source: nativeSource,
          requestId,
          manifestSha256,
          activationId: requestId,
        },
      },
      coreResultLineage: {
        status: 'VERIFIED',
        coreCycleId: cycleId,
        writer: { source: nativeSource, status: 'VERIFIED', mode: 'PUBLISH' },
      },
      allBusinessDataVerified: null,
    },
    launchReceipt: {
      status: 'CHILD_EXIT_OBSERVED',
      exitCode: 0,
      at: launchAt,
      source: nativeSource,
      runId,
    },
    writer: {
      status: 'VERIFIED',
      mode: 'PUBLISH',
      source: nativeSource,
      coreCycleId: cycleId,
      at: writerAt,
    },
    publication: {
      status: 'VERIFIED',
      source: nativeSource,
      at: publicationAt,
    },
    producerProcessCreatedAt: producerAt,
    consumerProcessCreatedAt: consumerAt,
  };
  return {
    ...input,
    ...overrides,
    legacy: { ...input.legacy, ...(overrides.legacy ?? {}) },
    nativeSelection: { ...input.nativeSelection, ...(overrides.nativeSelection ?? {}) },
    completed: overrides.completed === null ? null : { ...input.completed, ...(overrides.completed ?? {}) },
    launchReceipt: { ...input.launchReceipt, ...(overrides.launchReceipt ?? {}) },
    writer: { ...input.writer, ...(overrides.writer ?? {}) },
    publication: { ...input.publication, ...(overrides.publication ?? {}) },
  };
}

test('valid Legacy and exact Native Core/Writer/Publication cycle is eligible', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture());
  assert.equal(result.eligible, true);
  assert.equal(result.skipDuplicateArchive, true);
  assert.equal(result.executionAuthorized, false);
  assert.equal(result.legacySource, legacyHead);
  assert.equal(result.nativeSource, nativeSource);
  assert.equal(result.coreCycleId, cycleId);
});

test('partial collection remains eligible without all-business-data gate', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({
    completed: { status: 'COMPLETE_WITH_COLLECTION_GAPS', collectionStatus: 'PARTIAL' },
  }));
  assert.equal(result.eligible, true);
  assert.equal(result.collectionStatus, 'PARTIAL');
});

test('Legacy HEAD must equal its config source', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({ legacy: { configSource: nativeSource } }));
  assert.equal(result.reason, 'LEGACY_SOURCE_NOT_APPROVED');
});

test('Legacy checkout must descend from fixed approved baseline', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({ legacy: { approvedDescendant: false } }));
  assert.equal(result.reason, 'LEGACY_SOURCE_NOT_APPROVED');
});

test('dirty Legacy worktree is rejected', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({ legacy: { worktreeClean: false } }));
  assert.equal(result.reason, 'LEGACY_SOURCE_NOT_APPROVED');
});

test('Legacy Archive path must remain enabled for PC collection', () => {
  assert.equal(evaluateArchiveDuplicateHandoff(fixture({ legacy: { enabled: false } })).reason, 'LEGACY_SOURCE_NOT_APPROVED');
  assert.equal(evaluateArchiveDuplicateHandoff(fixture({ legacy: { collectionTarget: 'remote' } })).reason, 'LEGACY_SOURCE_NOT_APPROVED');
});

test('Native selector alone cannot prove a completed cycle', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({ completed: null }));
  assert.equal(result.reason, 'NATIVE_COMPLETION_NOT_VERIFIED');
});

test('Native request and manifest must match the completed execution', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({
    completed: {
      coreReleaseExecution: {
        ...fixture().completed.coreReleaseExecution,
        coreRelease: { ...fixture().completed.coreReleaseExecution.coreRelease, requestId: '32720000-6912-4e7c-9a51-202612120007' },
      },
    },
  }));
  assert.equal(result.reason, 'NATIVE_COMPLETION_NOT_VERIFIED');
});

test('native origin must be independently verified', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({
    completed: { coreReleaseExecution: { nativeOriginVerified: false } },
  }));
  assert.equal(result.reason, 'NATIVE_COMPLETION_NOT_VERIFIED');
});

test('Core result lineage Cycle ID must match completion Cycle ID', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({
    completed: {
      coreResultLineage: {
        ...fixture().completed.coreResultLineage,
        coreCycleId: '9813b946-fcc3-41d8-9095-0066ae117afe',
      },
    },
  }));
  assert.equal(result.reason, 'CORE_RESULT_LINEAGE_MISMATCH');
});

test('Writer must be VERIFIED PUBLISH from the same Native source and Cycle', () => {
  assert.equal(evaluateArchiveDuplicateHandoff(fixture({
    writer: { coreCycleId: '9813b946-fcc3-41d8-9095-0066ae117afe' },
  })).reason, 'WRITER_CYCLE_MISMATCH');
  assert.equal(evaluateArchiveDuplicateHandoff(fixture({ writer: { source: legacyHead } })).reason, 'WRITER_CYCLE_MISMATCH');
  assert.equal(evaluateArchiveDuplicateHandoff(fixture({ writer: { status: 'UNKNOWN' } })).reason, 'WRITER_CYCLE_MISMATCH');
});

test('Publication must be VERIFIED from the same Native source', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({ publication: { source: legacyHead } }));
  assert.equal(result.reason, 'PUBLICATION_SOURCE_MISMATCH');
});

test('Core launch receipt must match exact runId and exit zero', () => {
  assert.equal(evaluateArchiveDuplicateHandoff(fixture({
    launchReceipt: { runId: '498d202b-2b47-45d0-ab96-d744f44101ea' },
  })).reason, 'CORE_LAUNCH_RECEIPT_MISMATCH');
  assert.equal(evaluateArchiveDuplicateHandoff(fixture({ launchReceipt: { exitCode: 2 } })).reason, 'CORE_LAUNCH_RECEIPT_MISMATCH');
});

test('timestamps must follow producer, writer, publication, completion, launch, consumer order', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({
    publication: { at: Date.parse('2026-12-12T11:19:00.000Z') },
  }));
  assert.equal(result.reason, 'EXECUTION_TIMELINE_INVALID');
});

test('install pointer is not conflated with selected and executed Native release', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture());
  assert.equal(result.eligible, true);
});

test('unknown collection status is rejected without a global completeness flag', () => {
  const result = evaluateArchiveDuplicateHandoff(fixture({
    completed: { collectionStatus: 'ERROR' },
  }));
  assert.equal(result.reason, 'NATIVE_COMPLETION_NOT_VERIFIED');
});
