/**
 * Isolated worktree patch application and allowlisted node:test verifier (Phase 2).
 * Applies validated V1/V2 proposals only inside an ephemeral detached git worktree
 * and strips secrets before running allowlisted tests, never mutating live PC state.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  APPROVED_OPERATION,
  APPROVED_SOURCE_REPOSITORY,
  MAX_APPROVED_ALLOWED_FILES,
  MAX_REQUEST_ID_LENGTH,
  MIN_REQUEST_ID_LENGTH,
  validateTargetBranch
} from './cline-development-request-contract.mjs';
import { validateDevelopmentPatch } from './cline-development-patch-validator.mjs';

export const ISOLATED_VERIFY_SCHEMA = 'ZGMINI_CLINE_ISOLATED_VERIFY_V1';
export const ISOLATED_VERIFY_RESULT_SCHEMA = 'ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1';
export const MAX_ISOLATED_TEST_FILES = 16;
export const DEFAULT_ISOLATED_TEST_TIMEOUT_MS = 120000;

export const CLINE_ISOLATED_VERIFY_CAPABILITIES = Object.freeze({
  mode: 'isolated-apply-and-test',
  operation: 'cline-development-isolated-verify',
  proposalOnly: false,
  appliesFiles: true,
  executesTests: true,
  createsCommitOrPr: false,
  requiresPerRequestApprovalPr: false,
  maxAllowedFiles: MAX_APPROVED_ALLOWED_FILES,
  maxTestFiles: MAX_ISOLATED_TEST_FILES,
  testTimeoutMs: DEFAULT_ISOLATED_TEST_TIMEOUT_MS
});

const REQUEST_KEYS = Object.freeze([
  'schema',
  'requestId',
  'sourceRepository',
  'sourceSha',
  'targetBranch',
  'allowedFiles',
  'testFiles',
  'proposal'
]);
const SAFE_ENV_KEYS = Object.freeze([
  'PATH',
  'Path',
  'PATHEXT',
  'SystemRoot',
  'SYSTEMROOT',
  'ComSpec',
  'COMSPEC',
  'TEMP',
  'TMP',
  'TMPDIR',
  'HOME',
  'USERPROFILE',
  'LANG',
  'LC_ALL'
]);
const REQUEST_ID_RE = /^[A-Za-z0-9_-]+$/;
const SHA40_RE = /^[0-9a-f]{40}$/;
const TEST_FILE_RE = /^tests\/[A-Za-z0-9_./-]+\.test\.mjs$/;
const WIN_RESERVED_RE = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.[^.]+)*$/i;
const DEFAULT_WIN_GIT = 'C:\\Program Files\\Git\\cmd\\git.exe';

/** Resolves the pinned Windows Git executable when present, falling back to PATH `git`. */
export function resolveDefaultGitPath() {
  if (process.platform === 'win32' && fs.existsSync(DEFAULT_WIN_GIT)) {
    return DEFAULT_WIN_GIT;
  }
  return 'git';
}

/** Removes an ephemeral isolated worktree or clone directory and reports whether removal succeeded. */
export function cleanupIsolatedCheckout({
  tmpDir,
  usedWorktree = false,
  repoRoot = null,
  gitPath = resolveDefaultGitPath(),
  spawnSyncImpl = spawnSync
} = {}) {
  if (!tmpDir) return true;
  if (usedWorktree && typeof repoRoot === 'string' && repoRoot.trim() && fs.existsSync(repoRoot)) {
    try {
      spawnSyncImpl(gitPath, ['-C', repoRoot, 'worktree', 'remove', '--force', tmpDir], {
        encoding: 'utf8',
        shell: false,
        windowsHide: true,
        timeout: 15000
      });
    } catch {}
    try {
      spawnSyncImpl(gitPath, ['-C', repoRoot, 'worktree', 'prune'], {
        encoding: 'utf8',
        shell: false,
        windowsHide: true,
        timeout: 15000
      });
    } catch {}
  }
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {}
  return !fs.existsSync(tmpDir);
}

/**
 * Shared isolated source checkout helper for both verify and publish.
 * Uses a local detached worktree when `sourceSha` exists locally; otherwise, when
 * `allowRemoteClone` or an explicit `remoteUrl` is supplied, fetches ONLY the exact
 * approved `refs/heads/<targetBranch>` into a disposable repo and enforces ancestry
 * binding (`sourceSha` must be reachable from `targetBranch`).
 */
export function acquireIsolatedSourceCheckout({
  repoRoot,
  sourceRepository,
  sourceSha,
  targetBranch,
  remoteUrl = null,
  allowRemoteClone = false,
  gitPath = resolveDefaultGitPath(),
  spawnSyncImpl = spawnSync,
  tmpPrefix = 'zgmini-cline-iso-'
} = {}) {
  const hasRepoRoot = typeof repoRoot === 'string' && repoRoot.trim() && fs.existsSync(repoRoot);
  let canUseWorktree = false;
  if (hasRepoRoot) {
    const commitCheck = spawnSyncImpl(
      gitPath,
      ['-C', repoRoot, 'rev-parse', '--verify', `${sourceSha}^{commit}`],
      { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
    );
    canUseWorktree = commitCheck.status === 0;
  }

  const hasExplicitRemote = typeof remoteUrl === 'string' && remoteUrl.trim().length > 0;
  if (!canUseWorktree && !allowRemoteClone && !hasExplicitRemote) {
    return {
      ok: false,
      code: hasRepoRoot ? 'SOURCE_COMMIT_NOT_FOUND' : 'REPO_ROOT_MISSING',
      tmpDir: null,
      usedWorktree: false,
      cleanupVerified: true
    };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), tmpPrefix));

  if (canUseWorktree) {
    const addRes = spawnSyncImpl(
      gitPath,
      ['-C', repoRoot, '-c', 'core.autocrlf=false', 'worktree', 'add', '--detach', tmpDir, sourceSha],
      { encoding: 'utf8', shell: false, windowsHide: true, timeout: 30000 }
    );
    if (addRes.status !== 0) {
      const cleanupVerified = cleanupIsolatedCheckout({ tmpDir, usedWorktree: false, repoRoot, gitPath, spawnSyncImpl });
      return { ok: false, code: 'WORKTREE_CREATE_FAILED', tmpDir: null, usedWorktree: false, cleanupVerified };
    }
    return { ok: true, tmpDir, usedWorktree: true, sourceMode: 'LOCAL_WORKTREE' };
  }

  const cloneUrl = hasExplicitRemote
    ? remoteUrl.trim()
    : `https://github.com/${sourceRepository}.git`;
  const remoteRef = `refs/remotes/origin/${targetBranch}`;

  const failRemote = code => {
    const cleanupVerified = cleanupIsolatedCheckout({ tmpDir, usedWorktree: false, repoRoot, gitPath, spawnSyncImpl });
    return { ok: false, code, tmpDir: null, usedWorktree: false, cleanupVerified };
  };

  const initRes = spawnSyncImpl(
    gitPath,
    ['-c', 'core.autocrlf=false', 'init', '-q', tmpDir],
    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
  );
  if (initRes.status !== 0) return failRemote('REMOTE_CLONE_FAILED');

  const addRemoteRes = spawnSyncImpl(
    gitPath,
    ['-C', tmpDir, 'remote', 'add', 'origin', cloneUrl],
    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
  );
  if (addRemoteRes.status !== 0) return failRemote('REMOTE_CLONE_FAILED');

  const fetchRes = spawnSyncImpl(
    gitPath,
    ['-C', tmpDir, 'fetch', '--no-tags', 'origin', `refs/heads/${targetBranch}:${remoteRef}`],
    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 60000 }
  );
  if (fetchRes.status !== 0) return failRemote('REMOTE_BRANCH_FETCH_FAILED');

  const ancRes = spawnSyncImpl(
    gitPath,
    ['-C', tmpDir, 'merge-base', '--is-ancestor', sourceSha, remoteRef],
    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
  );
  if (ancRes.status !== 0) return failRemote('REMOTE_BRANCH_SHA_MISMATCH');

  const checkoutRes = spawnSyncImpl(
    gitPath,
    ['-C', tmpDir, '-c', 'core.autocrlf=false', 'checkout', '--detach', sourceSha],
    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 30000 }
  );
  if (checkoutRes.status !== 0) return failRemote('SOURCE_COMMIT_NOT_FOUND');

  const headRes = spawnSyncImpl(
    gitPath,
    ['-C', tmpDir, 'rev-parse', 'HEAD'],
    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
  );
  if (headRes.status !== 0 || (headRes.stdout ?? '').trim() !== sourceSha) {
    return failRemote('SOURCE_COMMIT_NOT_FOUND');
  }

  return { ok: true, tmpDir, usedWorktree: false, sourceMode: 'REMOTE_ISOLATED_CLONE' };
}

const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const reject = code => ({ status: 'VERIFY_REJECTED', code });

function checkSafeRelPath(filePath) {
  if (typeof filePath !== 'string' || !filePath.trim()) return 'INVALID_FILE_PATH';
  if (/[\x00-\x1F\x7F]/.test(filePath) || filePath.includes('\\') || filePath.includes(':')) return 'INVALID_FILE_PATH';
  if (filePath.startsWith('/') || /[<>"|?*]/.test(filePath)) return 'INVALID_FILE_PATH';
  const segs = filePath.split('/');
  if (segs.some(s => s === '' || s === '.' || s === '..')) return 'INVALID_FILE_PATH';
  const lower = filePath.toLowerCase();
  if (lower === '.git' || lower.startsWith('.git/') || lower.includes('/.git/') || lower.endsWith('/.git')) return 'INVALID_FILE_PATH';
  if (lower === '.github' || lower.startsWith('.github/')) return 'INVALID_FILE_PATH';
  for (const seg of segs) {
    if (seg.endsWith(' ') || seg.endsWith('.') || WIN_RESERVED_RE.test(seg)) return 'INVALID_FILE_PATH';
  }
  return null;
}

/** Validates an isolated apply+test request envelope before touching any filesystem path. */
export function validateIsolatedVerifyRequest(input) {
  if (!isPlainObject(input)) return reject('INVALID_ISOLATED_REQUEST');
  if (Object.keys(input).length !== REQUEST_KEYS.length || !REQUEST_KEYS.every(k => Object.hasOwn(input, k))) {
    return reject('INVALID_ISOLATED_REQUEST_SHAPE');
  }
  if (input.schema !== ISOLATED_VERIFY_SCHEMA) return reject('INVALID_ISOLATED_SCHEMA');
  if (
    typeof input.requestId !== 'string' ||
    input.requestId.length < MIN_REQUEST_ID_LENGTH ||
    input.requestId.length > MAX_REQUEST_ID_LENGTH ||
    !REQUEST_ID_RE.test(input.requestId)
  ) {
    return reject('INVALID_REQUEST_ID');
  }
  if (input.sourceRepository !== APPROVED_SOURCE_REPOSITORY) return reject('INVALID_REPOSITORY');
  if (typeof input.sourceSha !== 'string' || !SHA40_RE.test(input.sourceSha)) return reject('INVALID_SOURCE_SHA');
  const branchErr = validateTargetBranch(input.targetBranch);
  if (branchErr) return reject(branchErr);

  if (!Array.isArray(input.allowedFiles) || !input.allowedFiles.length || input.allowedFiles.length > MAX_APPROVED_ALLOWED_FILES) {
    return reject('INVALID_ALLOWED_FILES');
  }
  const seenAllowed = new Set();
  for (const file of input.allowedFiles) {
    if (checkSafeRelPath(file)) return reject('INVALID_ALLOWED_FILES');
    const lf = file.toLowerCase();
    if (seenAllowed.has(lf)) return reject('DUPLICATE_ALLOWED_FILE');
    seenAllowed.add(lf);
  }

  if (!Array.isArray(input.testFiles) || !input.testFiles.length || input.testFiles.length > MAX_ISOLATED_TEST_FILES) {
    return reject('INVALID_TEST_FILES');
  }
  const seenTests = new Set();
  for (const tf of input.testFiles) {
    if (checkSafeRelPath(tf) || !TEST_FILE_RE.test(tf)) return reject('UNAPPROVED_TEST_FILE');
    const lf = tf.toLowerCase();
    if (seenTests.has(lf)) return reject('DUPLICATE_TEST_FILE');
    seenTests.add(lf);
  }

  if (
    !isPlainObject(input.proposal) ||
    !['ZGMINI_CLINE_PATCH_V1', 'ZGMINI_CLINE_PATCH_V2'].includes(input.proposal.schema) ||
    input.proposal.requestId !== input.requestId ||
    input.proposal.sourceSha !== input.sourceSha
  ) {
    return reject('INVALID_PROPOSAL_ENVELOPE');
  }

  return { status: 'REQUEST_VALID', request: input };
}

/** Strips secrets/tokens from the test subprocess environment while keeping OS basics. */
export function buildSanitizedTestEnv(env = process.env) {
  const clean = { NODE_ENV: 'test' };
  for (const key of SAFE_ENV_KEYS) {
    if (typeof env?.[key] === 'string' && env[key].length > 0) {
      clean[key] = env[key];
    }
  }
  return clean;
}

/** Parses bounded Node 20–24 `node --test` summary counts and up to 5 failing test titles. */
export function parseNodeTestOutput(stdout = '', stderr = '', exitCode = 1) {
  const combined = `${stdout ?? ''}\n${stderr ?? ''}`;
  const pickCount = label => {
    const m = new RegExp(`(?:ℹ|#)\\s+${label}\\s+(\\d+)`, 'g');
    let last = null;
    let match;
    while ((match = m.exec(combined)) !== null) last = Number(match[1]);
    return last;
  };
  const total = pickCount('tests') ?? 0;
  const passed = pickCount('pass') ?? 0;
  const failed = pickCount('fail') ?? (exitCode === 0 ? 0 : 1);
  const skipped = pickCount('skipped') ?? 0;
  const durMatch = /(?:ℹ|#)\s+duration_ms\s+([0-9.]+)/.exec(combined);
  const durationMs = durMatch ? Math.round(Number(durMatch[1])) : null;

  const failedTests = [];
  for (const line of combined.split(/\r?\n/)) {
    const trimmed = line.trim();
    const specFail = /^✖\s+(.+?)(?:\s+\([0-9.]+ms\))?$/.exec(trimmed);
    const tapFail = /^not ok \d+\s+-\s+(.+)$/.exec(trimmed);
    const title = specFail?.[1] ?? tapFail?.[1] ?? null;
    if (title && !title.startsWith('failing tests:')) {
      failedTests.push(title.slice(0, 120));
      if (failedTests.length >= 5) break;
    }
  }

  const ok = exitCode === 0 && failed === 0 && total > 0 && passed + skipped === total;
  return {
    executed: true,
    exitCode: Number.isInteger(exitCode) ? exitCode : 1,
    total,
    passed,
    failed,
    skipped,
    durationMs: Number.isFinite(durationMs) ? durationMs : null,
    failedTests,
    status: ok ? 'PASS' : 'FAIL'
  };
}

function resolveInside(rootReal, relPath) {
  const joined = path.resolve(rootReal, ...relPath.split('/'));
  const rel = path.relative(rootReal, joined);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  if (fs.existsSync(joined)) {
    const targetReal = fs.realpathSync.native(joined);
    const realRel = path.relative(rootReal, targetReal);
    if (!realRel || realRel.startsWith('..') || path.isAbsolute(realRel)) return null;
    return targetReal;
  }
  return joined;
}

function buildResult({
  requestId = null,
  sourceSha = null,
  targetBranch = null,
  status,
  code,
  appliedFiles = [],
  testResult = null,
  cleanupVerified = true
}) {
  return {
    schema: ISOLATED_VERIFY_RESULT_SCHEMA,
    status,
    code,
    requestId,
    sourceSha,
    targetBranch,
    appliedFiles,
    testResult,
    developmentStages: {
      proposal: status === 'REJECTED' ? 'UNVERIFIED' : 'VERIFIED',
      apply: appliedFiles.length > 0 ? 'VERIFIED_ISOLATED' : 'NOT_EXECUTED',
      test: testResult ? testResult.status : 'NOT_EXECUTED',
      commitOrPr: 'NOT_EXECUTED',
      deployment: 'NOT_EXECUTED'
    },
    operationalWrites: 0,
    providerCalls: 0,
    d1Writes: 0,
    cleanupVerified
  };
}

/**
 * Checks out `request.sourceSha` into a temporary detached git worktree, validates and applies
 * `request.proposal` against those pinned originals, executes `node --test` on `request.testFiles`,
 * and removes the temporary worktree in `finally`.
 */
export function runIsolatedClineVerify({
  request,
  repoRoot,
  remoteUrl = null,
  allowRemoteClone = false,
  gitPath = resolveDefaultGitPath(),
  nodePath = process.execPath,
  spawnSyncImpl = spawnSync,
  timeoutMs = DEFAULT_ISOLATED_TEST_TIMEOUT_MS
} = {}) {
  const valid = validateIsolatedVerifyRequest(request);
  if (valid.status !== 'REQUEST_VALID') {
    return buildResult({
      requestId: request?.requestId ?? null,
      sourceSha: request?.sourceSha ?? null,
      targetBranch: request?.targetBranch ?? null,
      status: 'REJECTED',
      code: valid.code
    });
  }

  let tmpDir = null;
  let usedWorktree = false;
  let cleanupVerified = true;
  let appliedFiles = [];
  let result = null;

  try {
    const checkout = acquireIsolatedSourceCheckout({
      repoRoot,
      sourceRepository: request.sourceRepository,
      sourceSha: request.sourceSha,
      targetBranch: request.targetBranch,
      remoteUrl,
      allowRemoteClone,
      gitPath,
      spawnSyncImpl,
      tmpPrefix: 'zgmini-cline-verify-'
    });
    if (!checkout.ok) {
      cleanupVerified = checkout.cleanupVerified;
      result = buildResult({
        requestId: request.requestId,
        sourceSha: request.sourceSha,
        targetBranch: request.targetBranch,
        status: 'REJECTED',
        code: checkout.code,
        cleanupVerified
      });
    } else {
      tmpDir = checkout.tmpDir;
      usedWorktree = checkout.usedWorktree;
      const worktreeReal = fs.realpathSync.native(tmpDir);
      const originalFiles = [];
      for (const relPath of request.allowedFiles) {
        const target = resolveInside(worktreeReal, relPath);
        if (!target || !fs.existsSync(target) || !fs.lstatSync(target).isFile()) {
          result = buildResult({
            requestId: request.requestId,
            sourceSha: request.sourceSha,
            targetBranch: request.targetBranch,
            status: 'REJECTED',
            code: 'SOURCE_FILE_MISSING'
          });
          break;
        }
        originalFiles.push({
          path: relPath,
          mode: '100644',
          content: fs.readFileSync(target, 'utf8')
        });
      }

      if (!result) {
        const syntheticBase = {
          requestId: request.requestId,
          issueNumber: 1,
          sourceRepository: request.sourceRepository,
          sourceSha: request.sourceSha,
          targetBranch: request.targetBranch,
          operation: APPROVED_OPERATION,
          testProfile: 'unit-focused',
          instruction: 'isolated-verify'
        };
        const patch = validateDevelopmentPatch({
          request: { ...syntheticBase, schema: 'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1', allowedFiles: request.allowedFiles },
          spec: { ...syntheticBase, approvedAllowedFiles: request.allowedFiles },
          originals: { sourceSha: request.sourceSha, files: originalFiles },
          proposal: request.proposal
        });
        if (patch.status !== 'PATCH_VALID') {
          result = buildResult({
            requestId: request.requestId,
            sourceSha: request.sourceSha,
            targetBranch: request.targetBranch,
            status: 'REJECTED',
            code: patch.code
          });
        } else {
          for (const change of patch.changes) {
            const target = resolveInside(worktreeReal, change.path);
            if (!target) {
              result = buildResult({
                requestId: request.requestId,
                sourceSha: request.sourceSha,
                targetBranch: request.targetBranch,
                status: 'REJECTED',
                code: 'PATH_BOUNDARY_VIOLATION'
              });
              break;
            }
            fs.writeFileSync(target, change.content, 'utf8');
          }
          if (!result) {
            appliedFiles = patch.changes.map(({ path: p, beforeSha256, afterSha256 }) => ({
              path: p,
              beforeSha256,
              afterSha256
            }));

            for (const tf of request.testFiles) {
              const resolvedTest = resolveInside(worktreeReal, tf);
              if (!resolvedTest || !fs.existsSync(resolvedTest) || !fs.lstatSync(resolvedTest).isFile()) {
                result = buildResult({
                  requestId: request.requestId,
                  sourceSha: request.sourceSha,
                  targetBranch: request.targetBranch,
                  status: 'REJECTED',
                  code: 'TEST_FILE_MISSING',
                  appliedFiles
                });
                break;
              }
            }
          }

          if (!result) {
            const testRun = spawnSyncImpl(
              nodePath,
              ['--test', ...request.testFiles],
              {
                cwd: worktreeReal,
                encoding: 'utf8',
                shell: false,
                windowsHide: true,
                timeout: timeoutMs,
                maxBuffer: 2 * 1024 * 1024,
                env: buildSanitizedTestEnv()
              }
            );

            if (testRun.error?.code === 'ETIMEDOUT') {
              result = buildResult({
                requestId: request.requestId,
                sourceSha: request.sourceSha,
                targetBranch: request.targetBranch,
                status: 'FAIL',
                code: 'ISOLATED_TEST_TIMEOUT',
                appliedFiles,
                testResult: {
                  executed: true,
                  exitCode: 124,
                  total: 0,
                  passed: 0,
                  failed: 1,
                  skipped: 0,
                  durationMs: timeoutMs,
                  failedTests: ['TIMEOUT'],
                  status: 'FAIL'
                }
              });
            } else {
              const testResult = parseNodeTestOutput(testRun.stdout, testRun.stderr, testRun.status ?? 1);
              result = buildResult({
                requestId: request.requestId,
                sourceSha: request.sourceSha,
                targetBranch: request.targetBranch,
                status: testResult.status,
                code: testResult.status === 'PASS' ? 'ISOLATED_APPLY_AND_TEST_PASS' : 'ISOLATED_TEST_FAILED',
                appliedFiles,
                testResult
              });
            }
          }
        }
      }
    }
  } finally {
    if (tmpDir) {
      cleanupVerified = cleanupIsolatedCheckout({
        tmpDir,
        usedWorktree,
        repoRoot,
        gitPath,
        spawnSyncImpl
      });
    }
  }

  result.cleanupVerified = cleanupVerified;
  return result;
}
