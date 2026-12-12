// #6876 research successor contract: distinct Legacy and Native identities.
// This module is pure. It grants no execution, write, or publication authority.
export const LEGACY_APPROVED_BASELINE_6876 = 'c8ed53a3991212dd1778742cda8a86ac133e0796';

const HEX40 = /^[a-f0-9]{40}$/;
const HEX64 = /^[a-f0-9]{64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const COMPLETION_STATUSES = new Set(['COMPLETE', 'COMPLETE_WITH_COLLECTION_GAPS']);
const COLLECTION_STATUSES = new Set(['COMPLETE', 'PARTIAL']);

function timestamp(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value < 100_000_000_000 ? value * 1000 : value;
  }
  if (typeof value === 'string' && value.length > 0) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function rejected(reason) {
  return Object.freeze({
    eligible: false,
    reason,
    skipDuplicateArchive: false,
    executionAuthorized: false,
  });
}

/**
 * Establish that an Archive invocation is the duplicate tail of one exact,
 * successful Native Core cycle under the existing scheduled outer VBS.
 * legacy.approvedDescendant must come from a real git ancestry check against
 * LEGACY_APPROVED_BASELINE_6876, not solely from config.source.
 */
export function evaluateArchiveDuplicateHandoff(input = {}) {
  const {
    legacy,
    nativeSelection,
    completed,
    launchReceipt,
    writer,
    publication,
    producerProcessCreatedAt,
    consumerProcessCreatedAt,
  } = input;

  if (!legacy || legacy.approvedBaseline !== LEGACY_APPROVED_BASELINE_6876 ||
      !HEX40.test(legacy.head ?? '') || legacy.configSource !== legacy.head ||
      legacy.approvedDescendant !== true || legacy.worktreeClean !== true ||
      legacy.enabled !== true || legacy.collectionTarget !== 'pc') {
    return rejected('LEGACY_SOURCE_NOT_APPROVED');
  }

  const selectedSource = nativeSelection?.source;
  const requestId = nativeSelection?.requestId;
  const manifestSha256 = nativeSelection?.manifestSha256;
  const activationId = nativeSelection?.activationId;
  if (!HEX40.test(selectedSource ?? '') || !UUID.test(requestId ?? '') ||
      !HEX64.test(manifestSha256 ?? '') || activationId !== requestId) {
    return rejected('NATIVE_SELECTION_INVALID');
  }

  const execution = completed?.coreReleaseExecution;
  const executionRelease = execution?.coreRelease;
  if (!COMPLETION_STATUSES.has(completed?.status) ||
      !COLLECTION_STATUSES.has(completed?.collectionStatus) ||
      completed?.publicationExit !== 0 ||
      completed?.coreCheckoutSourceSha !== selectedSource ||
      execution?.nativeOriginVerified !== true ||
      !UUID.test(execution?.runId ?? '') ||
      !Number.isSafeInteger(execution?.pid) || execution.pid <= 0 ||
      executionRelease?.source !== selectedSource ||
      executionRelease?.requestId !== requestId ||
      executionRelease?.manifestSha256 !== manifestSha256 ||
      executionRelease?.activationId !== activationId) {
    return rejected('NATIVE_COMPLETION_NOT_VERIFIED');
  }

  const cycleId = completed?.coreCycleId;
  const lineage = completed?.coreResultLineage;
  const lineageWriter = lineage?.writer;
  if (!UUID.test(cycleId ?? '') || lineage?.status !== 'VERIFIED' ||
      lineage?.coreCycleId !== cycleId ||
      lineageWriter?.source !== selectedSource ||
      lineageWriter?.status !== 'VERIFIED' || lineageWriter?.mode !== 'PUBLISH') {
    return rejected('CORE_RESULT_LINEAGE_MISMATCH');
  }

  if (writer?.status !== 'VERIFIED' || writer?.mode !== 'PUBLISH' ||
      writer?.source !== selectedSource || writer?.coreCycleId !== cycleId) {
    return rejected('WRITER_CYCLE_MISMATCH');
  }
  if (publication?.status !== 'VERIFIED' || publication?.source !== selectedSource) {
    return rejected('PUBLICATION_SOURCE_MISMATCH');
  }

  if (launchReceipt?.status !== 'CHILD_EXIT_OBSERVED' ||
      launchReceipt?.exitCode !== 0 ||
      launchReceipt?.source !== selectedSource ||
      launchReceipt?.runId !== execution.runId) {
    return rejected('CORE_LAUNCH_RECEIPT_MISMATCH');
  }

  const ordered = [
    timestamp(producerProcessCreatedAt),
    timestamp(writer?.at),
    timestamp(publication?.at),
    timestamp(completed?.at),
    timestamp(launchReceipt?.at),
    timestamp(consumerProcessCreatedAt),
  ];
  if (ordered.some(value => value === null) ||
      ordered.some((value, index) => index > 0 && value < ordered[index - 1])) {
    return rejected('EXECUTION_TIMELINE_INVALID');
  }

  return Object.freeze({
    eligible: true,
    reason: 'SAME_VERIFIED_NATIVE_CYCLE',
    skipDuplicateArchive: true,
    executionAuthorized: false,
    legacySource: legacy.head,
    nativeSource: selectedSource,
    requestId,
    manifestSha256,
    runId: execution.runId,
    coreCycleId: cycleId,
    collectionStatus: completed.collectionStatus,
  });
}
