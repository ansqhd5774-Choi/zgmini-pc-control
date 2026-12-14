import path from 'node:path';

export const SURVEY_INDEX_SCHEMA = 'ZGMINI_SURVEY_ASSET_INDEX_V1';
export const SURVEY_CHECKPOINT_SCHEMA = 'ZGMINI_SURVEY_INDEX_CHECKPOINT_V1';

const SHA40 = /^[a-f0-9]{40}$/;
const REPOSITORIES = new Set([
  'ansqhd5774-Choi/zgmini-pc-control',
  'ansqhd5774-Choi/zgmini',
]);

const fail = code => Object.assign(new Error(code), { code });

function safeRepo(value) {
  if (!REPOSITORIES.has(value)) throw fail('SURVEY_REPOSITORY_UNSUPPORTED');
  return value;
}

function safePath(value) {
  if (typeof value !== 'string' || value.length === 0 ||
      value.length > 512 || value.startsWith('/') ||
      value.includes('\\') || value.includes('\0') ||
      value.split('/').some(part => !part || part === '.' || part === '..') ||
      path.posix.normalize(value) !== value) {
    throw fail('SURVEY_PATH_INVALID');
  }
  return value;
}

function safeSha(value, code = 'SURVEY_SHA_INVALID') {
  if (typeof value !== 'string' || !SHA40.test(value)) throw fail(code);
  return value;
}

function stableUnique(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export function normalizeSurveyCandidate(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    throw fail('SURVEY_CANDIDATE_INVALID');
  }
  const repository = safeRepo(candidate.repository);
  const filePath = safePath(candidate.path);
  const blobSha = safeSha(candidate.blobSha, 'SURVEY_BLOB_SHA_INVALID');
  const sourceCommit = safeSha(candidate.sourceCommit, 'SURVEY_SOURCE_COMMIT_INVALID');
  const evidencePath = safePath(candidate.evidencePath);
  const evidenceSha = safeSha(candidate.evidenceSha, 'SURVEY_EVIDENCE_SHA_INVALID');
  if (!Number.isSafeInteger(candidate.batch) || candidate.batch < 75 || candidate.batch > 164) {
    throw fail('SURVEY_BATCH_INVALID');
  }
  return {
    repository,
    path: filePath,
    blobSha,
    sourceCommit,
    batch: candidate.batch,
    evidencePath,
    evidenceSha,
  };
}

export function surveyCandidateKey(candidate) {
  const entry = normalizeSurveyCandidate(candidate);
  return [entry.repository, entry.path, entry.blobSha].join('\0');
}

export function verifySurveyCandidate(candidate, sourceTree) {
  const entry = normalizeSurveyCandidate(candidate);
  const actual = sourceTree instanceof Map
    ? sourceTree.get(entry.path)
    : sourceTree && typeof sourceTree === 'object'
      ? sourceTree[entry.path]
      : undefined;
  const status = actual === entry.blobSha ? 'VERIFIED' : 'UNKNOWN';
  const reason = status === 'VERIFIED'
    ? null
    : actual === undefined
      ? 'SOURCE_PATH_NOT_FOUND'
      : 'SOURCE_BLOB_MISMATCH';
  return { ...entry, status, reason };
}

function occurrenceKey(item) {
  return [item.batch, item.path ?? item.evidencePath, item.blobSha ?? item.evidenceSha,
    item.sourceCommit ?? 'SOURCE_COMMIT_UNKNOWN'].join('\0');
}

function normalizeSourcePins(value, fallback = null) {
  const raw = value === undefined ? fallback : value;
  if (raw === null || raw === undefined) return null;
  const values = Array.isArray(raw) ? raw : [raw];
  if (values.length === 0) throw fail('SURVEY_SOURCE_COMMIT_INVALID');
  return stableUnique(values.map(x => safeSha(x, 'SURVEY_SOURCE_COMMIT_INVALID')));
}

function sameSourcePins(left, right) {
  const a = normalizeSourcePins(left);
  const b = normalizeSourcePins(right);
  return JSON.stringify(a) === JSON.stringify(b);
}

export function mergeSurveyEntries(existingEntries = [], candidates = []) {
  if (!Array.isArray(existingEntries) || !Array.isArray(candidates)) {
    throw fail('SURVEY_ENTRIES_INVALID');
  }
  const merged = new Map();

  for (const existing of existingEntries) {
    const entry = normalizeSurveyCandidate(existing);
    if (!['VERIFIED', 'UNKNOWN', 'BASELINE_UNBOUND'].includes(existing.status)) {
      throw fail('SURVEY_STATUS_INVALID');
    }
    const key = surveyCandidateKey(entry);
    if (merged.has(key)) throw fail('SURVEY_EXISTING_DUPLICATE_KEY');
    merged.set(key, {
      ...entry,
      status: existing.status,
      reason: existing.reason ?? null,
      sourceCommits: normalizeSourcePins(existing.sourceCommits, entry.sourceCommit),
      evidenceOccurrences: (existing.evidenceOccurrences ?? [{
        batch: entry.batch,
        path: entry.evidencePath,
        blobSha: entry.evidenceSha,
        sourceCommit: entry.sourceCommit,
      }]).map(x => ({
        batch: x.batch,
        path: x.path ?? x.evidencePath,
        blobSha: x.blobSha ?? x.evidenceSha,
        sourceCommit: normalizeSourcePins(x.sourceCommit,
          (existing.sourceCommits ?? [entry.sourceCommit]).length === 1
            ? (existing.sourceCommits ?? [entry.sourceCommit])[0]
            : null)?.[0] ?? null,
      })),
    });
  }

  for (const candidate of candidates) {
    const entry = normalizeSurveyCandidate(candidate);
    if (!['VERIFIED', 'UNKNOWN'].includes(candidate.status)) {
      throw fail('SURVEY_CANDIDATE_NOT_VERIFIED');
    }
    const key = surveyCandidateKey(entry);
    const occurrence = {
      batch: entry.batch,
      path: entry.evidencePath,
      blobSha: entry.evidenceSha,
    };
    const prior = merged.get(key);
    if (prior) {
      prior.sourceCommits = stableUnique([...prior.sourceCommits, entry.sourceCommit]);
      const occurrences = new Map(
        prior.evidenceOccurrences.map(x => [occurrenceKey(x), x]),
      );
      const occurrenceWithSource = { ...occurrence, sourceCommit: entry.sourceCommit };
      occurrences.set(occurrenceKey(occurrenceWithSource), occurrenceWithSource);
      prior.evidenceOccurrences = [...occurrences.values()]
        .sort((a, b) => a.batch - b.batch || a.path.localeCompare(b.path) ||
          String(a.sourceCommit).localeCompare(String(b.sourceCommit)));
      if (candidate.status === 'UNKNOWN') {
        prior.status = 'UNKNOWN';
        prior.reason = candidate.reason ?? 'SOURCE_VERIFICATION_UNKNOWN';
      }
      continue;
    }
    merged.set(key, {
      ...entry,
      status: candidate.status,
      reason: candidate.reason ?? null,
      sourceCommits: [entry.sourceCommit],
      evidenceOccurrences: [{ ...occurrence, sourceCommit: entry.sourceCommit }],
    });
  }

  return [...merged.values()].sort((a, b) =>
    a.repository.localeCompare(b.repository) ||
    a.path.localeCompare(b.path) ||
    a.blobSha.localeCompare(b.blobSha));
}

export function createSurveyIndex({ sourceBaseCommit, controllerBaseline, productBaseline, entries = [] }) {
  safeSha(sourceBaseCommit, 'SURVEY_BASE_COMMIT_INVALID');
  const validateBaseline = (baseline, repository) => {
    if (!baseline || baseline.repository !== repository ||
        !Number.isSafeInteger(baseline.count) || baseline.count < 0 ||
        !Array.isArray(baseline.paths) || baseline.paths.length !== baseline.count) {
      throw fail('SURVEY_BASELINE_INVALID');
    }
    const paths = baseline.paths.map(safePath);
    if (new Set(paths).size !== paths.length) throw fail('SURVEY_BASELINE_DUPLICATE_PATH');
    return {
      repository,
      path: safePath(baseline.path),
      blobSha: safeSha(baseline.blobSha, 'SURVEY_BASELINE_SHA_INVALID'),
      count: baseline.count,
      paths,
      sourceBatches: [...(baseline.sourceBatches ?? [])],
      sourceCommits: [...(baseline.sourceCommits ?? [])],
    };
  };
  const controller = validateBaseline(controllerBaseline, 'ansqhd5774-Choi/zgmini-pc-control');
  const product = validateBaseline(productBaseline, 'ansqhd5774-Choi/zgmini');
  const normalizedEntries = mergeSurveyEntries([], entries);
  const baselineSets = new Map([
    [controller.repository, new Set(controller.paths)],
    [product.repository, new Set(product.paths)],
  ]);
  const additions = normalizedEntries.filter(x => !baselineSets.get(x.repository).has(x.path));
  const pathCounts = {
    controller: controller.count + new Set(additions.filter(x =>
      x.repository === controller.repository && x.status === 'VERIFIED').map(x => x.path)).size,
    product: product.count + new Set(additions.filter(x =>
      x.repository === product.repository && x.status === 'VERIFIED').map(x => x.path)).size,
  };
  return {
    schema: SURVEY_INDEX_SCHEMA,
    version: 1,
    sourceBaseCommit,
    baseline: { controller, product },
    entries: normalizedEntries,
    totals: {
      baselinePaths: controller.count + product.count,
      verifiedAssetVersions: normalizedEntries.filter(x => x.status === 'VERIFIED').length,
      unknownAssetVersions: normalizedEntries.filter(x => x.status === 'UNKNOWN').length,
      uniqueVerifiedControllerPaths: pathCounts.controller,
      uniqueVerifiedProductPaths: pathCounts.product,
      uniqueVerifiedPaths: pathCounts.controller + pathCounts.product,
    },
  };
}

export function createSurveyCheckpoint({ branch, sourceBaseCommit, baselineIndexShas, ledgerManifest, indexBlobSha }) {
  if (typeof branch !== 'string' || !branch.startsWith('codex/')) throw fail('SURVEY_BRANCH_INVALID');
  safeSha(sourceBaseCommit, 'SURVEY_BASE_COMMIT_INVALID');
  safeSha(indexBlobSha, 'SURVEY_INDEX_BLOB_INVALID');
  if (!baselineIndexShas || typeof baselineIndexShas !== 'object') throw fail('SURVEY_BASELINE_SHA_MISSING');
  const controller = safeSha(baselineIndexShas.controller, 'SURVEY_CONTROLLER_INDEX_SHA_INVALID');
  const product = safeSha(baselineIndexShas.product, 'SURVEY_PRODUCT_INDEX_SHA_INVALID');
  if (!Array.isArray(ledgerManifest) || ledgerManifest.length === 0) {
    throw fail('SURVEY_LEDGER_MANIFEST_INVALID');
  }
  const manifest = ledgerManifest.map((item, sequence) => {
    if (!item || !Number.isSafeInteger(item.batch) || item.batch < 75 || item.batch > 164) {
      throw fail('SURVEY_LEDGER_MANIFEST_INVALID');
    }
    return {
      sequence,
      batch: item.batch,
      path: safePath(item.path),
      blobSha: safeSha(item.blobSha, 'SURVEY_LEDGER_BLOB_INVALID'),
      sourceCommit: normalizeSourcePins(item.sourceCommit),
    };
  });
  if (new Set(manifest.map(x => x.path)).size !== manifest.length) {
    throw fail('SURVEY_LEDGER_MANIFEST_DUPLICATE');
  }
  return {
    schema: SURVEY_CHECKPOINT_SCHEMA,
    version: 1,
    branch,
    sourceBaseCommit,
    baselineIndexShas: { controller, product },
    indexBlobSha,
    ledgerManifest: manifest,
    completedLedgers: [],
    nextSequence: 0,
    nextLedger: manifest[0],
    status: 'READY',
  };
}

export function advanceSurveyCheckpoint(checkpoint, completion) {
  if (!checkpoint || checkpoint.schema !== SURVEY_CHECKPOINT_SCHEMA ||
      checkpoint.version !== 1 || !Array.isArray(checkpoint.ledgerManifest) ||
      !Array.isArray(checkpoint.completedLedgers)) {
    throw fail('SURVEY_CHECKPOINT_INVALID');
  }
  if (!completion || completion.status !== 'VERIFIED' ||
      completion.unresolvedCount !== 0 || completion.partial !== false) {
    throw fail('SURVEY_CHECKPOINT_COMPLETION_NOT_VERIFIED');
  }
  const sequence = completion.sequence;
  if (!Number.isSafeInteger(sequence) || sequence < 0) throw fail('SURVEY_CHECKPOINT_SEQUENCE_INVALID');
  const manifestItem = checkpoint.ledgerManifest[sequence];
  if (!manifestItem) throw fail('SURVEY_CHECKPOINT_SEQUENCE_OUT_OF_RANGE');
  const completed = checkpoint.completedLedgers[sequence];
  if (completed) {
    if (completed.path === completion.path && completed.blobSha === completion.blobSha &&
        completed.batch === completion.batch) {
      return { ...checkpoint, status: 'NOOP' };
    }
    throw fail('SURVEY_CHECKPOINT_LEDGER_CHANGED');
  }
  if (sequence !== checkpoint.nextSequence ||
      manifestItem.path !== completion.path ||
      manifestItem.blobSha !== completion.blobSha ||
      manifestItem.batch !== completion.batch) {
    throw fail('SURVEY_CHECKPOINT_OUT_OF_ORDER');
  }
  if (completion.previousIndexBlobSha !== checkpoint.indexBlobSha) {
    throw fail('SURVEY_CHECKPOINT_INDEX_CAS_MISMATCH');
  }
  const readbackSha = safeSha(completion.readbackIndexBlobSha, 'SURVEY_READBACK_SHA_INVALID');
  const parentHeadSha = safeSha(completion.parentHeadSha, 'SURVEY_PARENT_SHA_INVALID');
  const next = {
    ...checkpoint,
    indexBlobSha: readbackSha,
    completedLedgers: [
      ...checkpoint.completedLedgers,
      {
        sequence,
        batch: manifestItem.batch,
        path: manifestItem.path,
        blobSha: manifestItem.blobSha,
        sourceCommit: manifestItem.sourceCommit,
        parentHeadSha,
        indexBlobSha: readbackSha,
      },
    ],
    nextSequence: sequence + 1,
    nextLedger: checkpoint.ledgerManifest[sequence + 1] ?? null,
    status: sequence + 1 === checkpoint.ledgerManifest.length ? 'COMPLETE' : 'READY',
  };
  return next;
}

export function verifyCheckpointResume(checkpoint, remoteIndexBlobSha, manifest) {
  if (!checkpoint || checkpoint.schema !== SURVEY_CHECKPOINT_SCHEMA) {
    throw fail('SURVEY_CHECKPOINT_INVALID');
  }
  if (remoteIndexBlobSha !== checkpoint.indexBlobSha) {
    throw fail('SURVEY_RESUME_INDEX_DRIFT');
  }
  if (!Array.isArray(manifest) || manifest.length !== checkpoint.ledgerManifest.length) {
    throw fail('SURVEY_RESUME_MANIFEST_DRIFT');
  }
  for (let i = 0; i < manifest.length; i++) {
    if (manifest[i].path !== checkpoint.ledgerManifest[i].path ||
        manifest[i].blobSha !== checkpoint.ledgerManifest[i].blobSha ||
        manifest[i].batch !== checkpoint.ledgerManifest[i].batch ||
        !sameSourcePins(manifest[i].sourceCommit, checkpoint.ledgerManifest[i].sourceCommit)) {
      throw fail('SURVEY_RESUME_MANIFEST_DRIFT');
    }
  }
  return {
    nextSequence: checkpoint.nextSequence,
    nextLedger: checkpoint.nextLedger,
    completedCount: checkpoint.completedLedgers.length,
    status: checkpoint.status,
  };
}
