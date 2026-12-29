// Deterministic SHA256 verification and Preimage/Effect manifest generator.
// Automates Steps 1-6 (fetch original -> SHA256 -> fetch target -> independent SHA256 -> compare -> PASS/FAIL)
// with zero external dependencies and zero PC mutations.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import {
  PREIMAGE_MANIFEST_PREFIX,
  PREIMAGE_SOURCE_ROOT,
  isSafePreimagePath,
  validatePreimageApproval,
} from '../controller/preimage-manifest-contract.mjs';

const CONTROL_REPO = 'ansqhd5774-Choi/zgmini-pc-control';
const SHA40 = /^[a-f0-9]{40}$/;
const SHA64 = /^[a-f0-9]{64}$/;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{3,79}$/;
const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const EFFECT_PREFIX = 'approvals/writer-effects/';

export function sha256Bytes(buf) {
  if (!Buffer.isBuffer(buf)) throw new TypeError('BUFFER_REQUIRED');
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function gitBlobSha1(buf) {
  if (!Buffer.isBuffer(buf)) throw new TypeError('BUFFER_REQUIRED');
  return crypto
    .createHash('sha1')
    .update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf]))
    .digest('hex');
}

export function verifyPair({ label = 'file', sourceBytes, targetBytes = null, expectedSha256 = null } = {}) {
  const sourceSha256 = sha256Bytes(sourceBytes);
  const sourceBlobSha1 = gitBlobSha1(sourceBytes);
  const hasCR = sourceBytes.includes(13);
  const result = {
    label,
    sourceBytes: sourceBytes.length,
    sourceSha256,
    sourceBlobSha1,
    sourceHasCR: hasCR,
    targetBytes: null,
    targetSha256: null,
    expectedSha256: expectedSha256 ?? null,
    checks: {
      sourceMatchesTarget: null,
      sourceMatchesExpected: null,
    },
    status: 'PASS',
    reasons: [],
  };
  if (targetBytes !== null) {
    result.targetBytes = targetBytes.length;
    result.targetSha256 = sha256Bytes(targetBytes);
    const match = result.targetSha256 === sourceSha256 && result.targetBytes === sourceBytes.length;
    result.checks.sourceMatchesTarget = match;
    if (!match) {
      result.status = 'FAIL';
      result.reasons.push('SOURCE_TARGET_SHA256_MISMATCH');
    }
  }
  if (expectedSha256 !== null && expectedSha256 !== '') {
    if (!SHA64.test(expectedSha256)) {
      result.checks.sourceMatchesExpected = false;
      result.status = 'FAIL';
      result.reasons.push('EXPECTED_SHA256_FORMAT_INVALID');
    } else {
      const match = sourceSha256 === expectedSha256;
      result.checks.sourceMatchesExpected = match;
      if (!match) {
        result.status = 'FAIL';
        result.reasons.push('SOURCE_EXPECTED_SHA256_MISMATCH');
      }
    }
  }
  return result;
}

export function parseFileSpecs(raw) {
  const parts = String(raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length < 1 || parts.length > 32) {
    throw new Error('FILE_SPEC_COUNT_INVALID');
  }
  const seen = new Set();
  return parts.map((entry) => {
    const m = entry.match(/^(.+?)(?::([AM]))?$/);
    if (!m) throw new Error(`FILE_SPEC_INVALID:${entry}`);
    const filePath = m[1].trim();
    const change = m[2] ?? 'M';
    if (!isSafePreimagePath(filePath)) {
      throw new Error(`UNSAFE_PREIMAGE_PATH:${filePath}`);
    }
    const key = filePath.toLowerCase();
    if (seen.has(key)) throw new Error(`DUPLICATE_PATH:${filePath}`);
    seen.add(key);
    return { path: filePath, change };
  });
}

export function buildPreimageAndEffectManifests({
  sourceRepository = 'ansqhd5774-Choi/zgmini',
  candidateSourceSha,
  slug,
  files,
  preimageIssueNumber = null,
  preimageRequestId = null,
  preimageExecutionSha = null,
  jobRequestId = crypto.randomUUID(),
  jobChatId = crypto.randomUUID(),
  installRequestId = crypto.randomUUID(),
  installChatId = crypto.randomUUID(),
} = {}) {
  if (!REPO.test(sourceRepository)) throw new Error('SOURCE_REPOSITORY_INVALID');
  if (!SHA40.test(candidateSourceSha ?? '')) throw new Error('CANDIDATE_SOURCE_SHA_INVALID');
  if (!SLUG.test(slug ?? '')) throw new Error('SLUG_INVALID');
  if (!Array.isArray(files) || files.length < 1 || files.length > 32) {
    throw new Error('FILES_COUNT_INVALID');
  }
  if (!UUID.test(jobRequestId) || !UUID.test(jobChatId) || !UUID.test(installRequestId) || !UUID.test(installChatId)) {
    throw new Error('UUID_INVALID');
  }

  const seen = new Set();
  const normalized = files.map((f) => {
    if (!f || !isSafePreimagePath(f.path)) throw new Error(`UNSAFE_PREIMAGE_PATH:${f?.path}`);
    if (!['A', 'M'].includes(f.change)) throw new Error(`INVALID_CHANGE:${f.change}`);
    if (!SHA64.test(f.afterSha256 ?? '')) throw new Error(`INVALID_AFTER_SHA256:${f.path}`);
    const key = f.path.toLowerCase();
    if (seen.has(key)) throw new Error(`DUPLICATE_PATH:${f.path}`);
    seen.add(key);
    return {
      path: f.path,
      change: f.change,
      afterSha256: f.afterSha256,
      ...(Number.isSafeInteger(f.bytes) ? { bytes: f.bytes } : {}),
    };
  });

  const preimagePath = `${PREIMAGE_MANIFEST_PREFIX}${slug}.json`;
  const preimageObject = {
    schema: 'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',
    status: 'APPROVED_A_READONLY',
    scope: 'PC_WRITER_APPROVED_SOURCE_PREIMAGE',
    sourceRoot: PREIMAGE_SOURCE_ROOT,
    files: normalized.map(({ path: p, change }) => ({ path: p, change })),
    allowOtherPaths: false,
  };
  const preimageText = JSON.stringify(preimageObject, null, 2) + '\n';
  const preimageBytes = Buffer.from(preimageText, 'utf8');
  const preimageManifestSha256 = sha256Bytes(preimageBytes);

  // Verify against the exact single-source contract validator.
  validatePreimageApproval(preimageBytes, {
    expectedSha256: preimageManifestSha256,
    manifestPath: preimagePath,
  });

  const pcJobRequest = {
    schema: 'ZGMINI_PC_JOB_V1',
    requestId: jobRequestId,
    chatId: jobChatId,
    operation: 'writer-install-preimage-readonly',
    sourceRepository,
    sourceBranch: 'main',
    sourceSha: candidateSourceSha,
    preimageManifestPath: preimagePath,
    preimageManifestSha256,
  };

  const effectPath = `${EFFECT_PREFIX}${slug}.json`;
  const hasPreimageIssue = Number.isSafeInteger(preimageIssueNumber) && preimageIssueNumber > 0;
  const effectObject = {
    schema: 'ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1',
    mode: 'ACTIVATE',
    sourceRepository,
    candidateSourceSha,
    preimageIssueNumber: hasPreimageIssue ? preimageIssueNumber : '<PREIMAGE_ISSUE_NUMBER>',
    preimageRequestId: preimageRequestId && UUID.test(preimageRequestId) ? preimageRequestId : jobRequestId,
    preimageManifestPath: preimagePath,
    preimageManifestSha256,
    preimageExecutionSha: preimageExecutionSha && SHA40.test(preimageExecutionSha) ? preimageExecutionSha : '<PREIMAGE_EXECUTION_SHA>',
    files: normalized.map(({ path: p, change, afterSha256 }) => ({ path: p, change, afterSha256 })),
  };
  const effectText = JSON.stringify(effectObject, null, 2) + '\n';
  const effectBytes = Buffer.from(effectText, 'utf8');
  const effectSha256 = sha256Bytes(effectBytes);

  const installRequest = {
    schema: 'ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1',
    requestId: installRequestId,
    chatId: installChatId,
    operation: 'pc-writer-source-install',
    controlRepository: CONTROL_REPO,
    preimageIssueNumber: hasPreimageIssue ? preimageIssueNumber : '<PREIMAGE_ISSUE_NUMBER>',
    effectSha256,
  };

  return {
    schema: 'ZGMINI_DETERMINISTIC_MANIFEST_BUNDLE_V1',
    status: 'PASS',
    sourceRepository,
    candidateSourceSha,
    slug,
    files: normalized,
    preimage: {
      path: preimagePath,
      bytes: preimageBytes.length,
      sha256: preimageManifestSha256,
      json: preimageText,
    },
    effect: {
      path: effectPath,
      bytes: effectBytes.length,
      sha256: effectSha256,
      ready: hasPreimageIssue && Boolean(preimageExecutionSha && SHA40.test(preimageExecutionSha)),
      json: effectText,
    },
    requests: {
      pcJob: pcJobRequest,
      pcWriterSourceInstall: installRequest,
    },
  };
}

export function formatMarkdownReport(result) {
  if (result.schema === 'ZGMINI_DETERMINISTIC_MANIFEST_BUNDLE_V1') {
    const fileRows = result.files.map((f) =>
      `| \`${f.path}\` | \`${f.change}\` | \`${f.bytes ?? '-'}\` | \`${f.afterSha256}\` |`,
    ).join('\n');
    return [
      `## [자동 SHA256 산출 결과] \`${result.status}\` — \`${result.slug}\``,
      '',
      `- **Source**: \`${result.sourceRepository}\` @ \`${result.candidateSourceSha}\``,
      `- **Preimage Manifest**: \`${result.preimage.path}\` (\`${result.preimage.bytes} bytes\`)`,
      `  - \`preimageManifestSha256\`: \`${result.preimage.sha256}\``,
      `- **Effect Manifest**: \`${result.effect.path}\` (\`${result.effect.bytes} bytes\`, ready=\`${result.effect.ready}\`)`,
      `  - \`effectSha256\`: \`${result.effect.sha256}\``,
      '',
      '### 파일별 Git blob (LF) `afterSha256`',
      '| 경로 | 구분 | Bytes | `afterSha256` |',
      '| --- | --- | --- | --- |',
      fileRows,
      '',
      '### Preimage Manifest JSON',
      '```json',
      result.preimage.json.trimEnd(),
      '```',
      '',
      '### `pc-job` 요청 JSON (`writer-install-preimage-readonly`)',
      '```json',
      JSON.stringify(result.requests.pcJob, null, 2),
      '```',
      '',
      '### Effect Manifest JSON',
      '```json',
      result.effect.json.trimEnd(),
      '```',
      '',
      '### `pc-writer-source-install` 요청 JSON (UUIDv4 자동 생성)',
      '```json',
      JSON.stringify(result.requests.pcWriterSourceInstall, null, 2),
      '```',
    ].join('\n');
  }

  return [
    `## [자동 SHA256 독립 대조 결과] \`${result.status}\` — \`${result.label}\``,
    '',
    '| 항목 | 결과 |',
    '| --- | --- |',
    `| **원본 크기 (bytes)** | \`${result.sourceBytes}\` |`,
    `| **원본 SHA256 (LF blob)** | \`${result.sourceSha256}\` |`,
    `| **원본 Git blob SHA1** | \`${result.sourceBlobSha1}\` |`,
    `| **원본 CR 포함 여부** | \`${result.sourceHasCR}\` |`,
    `| **대상 크기 (bytes)** | \`${result.targetBytes ?? 'N/A'}\` |`,
    `| **대상 SHA256** | \`${result.targetSha256 ?? 'N/A'}\` |`,
    `| **기대 SHA256** | \`${result.expectedSha256 ?? 'N/A'}\` |`,
    `| **원본 = 대상 일치** | \`${result.checks?.sourceMatchesTarget ?? 'N/A'}\` |`,
    `| **원본 = 기대 일치** | \`${result.checks?.sourceMatchesExpected ?? 'N/A'}\` |`,
    result.reasons?.length ? `\n### 실패 사유\n- ${result.reasons.join('\n- ')}` : '',
  ].filter(Boolean).join('\n');
}

function parseArgs(argv) {
  const opts = {};
  for (const arg of argv) {
    const m = arg.match(/^--([a-z0-9-]+)=(.*)$/);
    if (m) opts[m[1]] = m[2];
  }
  return opts;
}

async function fetchGithubBlobBytes(repo, filePath, ref) {
  if (!REPO.test(repo)) throw new Error(`INVALID_REPO:${repo}`);
  if (typeof filePath !== 'string' || !filePath || filePath.includes('..')) throw new Error(`INVALID_PATH:${filePath}`);
  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
  const endpoint = `repos/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

  let data;
  if (token) {
    const res = await fetch(`https://api.github.com/${endpoint}`, {
      headers: {
        accept: 'application/vnd.github+json',
        'user-agent': 'zgmini-deterministic-sha256',
        authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`GITHUB_FETCH_FAILED:${res.status}:${repo}:${filePath}`);
    data = await res.json();
  } else {
    const out = execFileSync('gh', ['api', endpoint], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    data = JSON.parse(out);
  }

  if (data?.type !== 'file' || data?.encoding !== 'base64' || typeof data?.content !== 'string') {
    throw new Error(`UNSUPPORTED_CONTENT_SHAPE:${repo}:${filePath}`);
  }
  return Buffer.from(data.content.replace(/\s/g, ''), 'base64');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const mode = opts.mode || 'manifest';
  let result;

  if (mode === 'manifest') {
    const sourceRepository = opts['source-repo'] || 'ansqhd5774-Choi/zgmini';
    const sourceSha = opts['source-sha'];
    const slug = opts.slug;
    const specs = parseFileSpecs(opts.files);
    const enriched = [];
    for (const s of specs) {
      const bytes = await fetchGithubBlobBytes(sourceRepository, s.path, sourceSha);
      enriched.push({
        path: s.path,
        change: s.change,
        bytes: bytes.length,
        afterSha256: sha256Bytes(bytes),
      });
    }
    const preimageIssueNumber = opts['preimage-issue'] ? Number(opts['preimage-issue']) : null;
    result = buildPreimageAndEffectManifests({
      sourceRepository,
      candidateSourceSha: sourceSha,
      slug,
      files: enriched,
      preimageIssueNumber,
      preimageRequestId: opts['preimage-request-id'] || null,
      preimageExecutionSha: opts['preimage-exec-sha'] || null,
    });
  } else if (mode === 'compare') {
    const sourceRepository = opts['source-repo'] || 'ansqhd5774-Choi/zgmini';
    const sourceSha = opts['source-sha'];
    const sourcePath = opts['source-path'] || opts.files;
    if (!sourcePath) throw new Error('SOURCE_PATH_REQUIRED');
    const sourceBytes = await fetchGithubBlobBytes(sourceRepository, sourcePath, sourceSha);
    let targetBytes = null;
    if (opts['target-path'] && opts['target-ref']) {
      targetBytes = await fetchGithubBlobBytes(
        opts['target-repo'] || sourceRepository,
        opts['target-path'],
        opts['target-ref'],
      );
    }
    result = verifyPair({
      label: sourcePath,
      sourceBytes,
      targetBytes,
      expectedSha256: opts['expected-sha256'] || null,
    });
  } else {
    throw new Error(`UNKNOWN_MODE:${mode}`);
  }

  const md = formatMarkdownReport(result);
  console.log(md);

  if (opts['summary-file']) {
    fs.appendFileSync(opts['summary-file'], md + '\n', 'utf8');
  }
  if (opts['json-out']) {
    fs.writeFileSync(opts['json-out'], JSON.stringify(result, null, 2) + '\n', 'utf8');
  }
  if (result.status !== 'PASS') process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`DETERMINISTIC_SHA256_ERROR=${err.message ?? err}`);
    process.exit(1);
  });
}
