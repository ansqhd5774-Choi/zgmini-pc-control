/**
 * Isolated worktree patch application, allowlisted node:test verifier,
 * and fail-closed development branch commit/push executor (Phase 3).
 *
 * Applies validated V1/V2 proposals only inside an ephemeral detached git
 * worktree (or clone when explicitly enabled), strips secrets before running
 * allowlisted tests, and ONLY on PASS commits and pushes without `--force`
 * to an approved `codex/*`, `fix/*`, or `feat/*` branch.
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
  MIN_REQUEST_ID_LENGTH
} from './cline-development-request-contract.mjs';
import { validateDevelopmentPatch } from './cline-development-patch-validator.mjs';
import { buildSanitizedTestEnv, parseNodeTestOutput } from './cline-development-isolated-verify.mjs';

export const ISOLATED_PUBLISH_SCHEMA = 'ZGMINI_CLINE_ISOLATED_PUBLISH_V1';
export const ISOLATED_PUBLISH_RESULT_SCHEMA = 'ZGMINI_CLINE_ISOLATED_PUBLISH_RESULT_V1';
export const MAX_ISOLATED_PUBLISH_TEST_FILES = 16;
export const DEFAULT_ISOLATED_PUBLISH_TIMEOUT_MS = 120000;
export const MAX_COMMIT_MESSAGE_LENGTH = 200;

export const CLINE_ISOLATED_PUBLISH_CAPABILITIES = Object.freeze({
  mode: 'isolated-apply-test-and-push',
  operation: 'cline-development-isolated-publish',
  proposalOnly: false,
  appliesFiles: true,
  executesTests: true,
  createsCommitOrPr: true,
  pushesToMain: false,
  requiresTestsPassBeforePush: true,
  requiresPerRequestApprovalPr: false,
  maxAllowedFiles: MAX_APPROVED_ALLOWED_FILES,
  maxTestFiles: MAX_ISOLATED_PUBLISH_TEST_FILES,
  testTimeoutMs: DEFAULT_ISOLATED_PUBLISH_TIMEOUT_MS
});

const REQUEST_KEYS = Object.freeze([
  'schema',
  'requestId',
  'sourceRepository',
  'sourceSha',
  'targetBranch',
  'commitMessage',
  'allowedFiles',
  'testFiles',
  'proposal'
]);
const REQUEST_ID_RE = /^[A-Za-z0-9_-]+$/;
const SHA40_RE = /^[0-9a-f]{40}$/;
const PUBLISH_BRANCH_RE = /^(?:codex|fix|feat)\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/;
const DANGEROUS_GIT_REF_RE = /^(refs\/|HEAD|\^|~|\.\.)/i;
const TEST_FILE_RE = /^tests\/[A-Za-z0-9_./-]+\.test\.mjs$/;
const WIN_RESERVED_RE = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.[^.]+)*$/i;
const DEFAULT_WIN_GIT = 'C:\\Program Files\\Git\\cmd\\git.exe';
const SYNTHETIC_PATCH_BRANCH = 'codex/isolated-publish-patch-check';

const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const reject = code => ({ status: 'PUBLISH_REJECTED', code });

function resolveDefaultGitPath() {
  if (process.platform === 'win32' && fs.existsSync(DEFAULT_WIN_GIT)) {
    return DEFAULT_WIN_GIT;
  }
  return 'git';
}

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

/** Validates target branch names for development branch publishing (never main/master). */
export function validatePublishTargetBranch(targetBranch) {
  if (typeof targetBranch !== 'string' || targetBranch === '') return 'INVALID_TARGET_BRANCH';
  const nb = targetBranch.trim().toLowerCase();
  if (nb === 'main' || nb === 'master') return 'MAIN_BRANCH_DENIED';
  if (DANGEROUS_GIT_REF_RE.test(targetBranch)) return 'INVALID_TARGET_BRANCH';
  if (!PUBLISH_BRANCH_RE.test(targetBranch)) return 'UNAPPROVED_TARGET_BRANCH';
  if (targetBranch.includes('..')) return 'INVALID_TARGET_BRANCH';
  const segs = targetBranch.split('/');
  for (const seg of segs) {
    if (seg === '' || seg === '.') return 'INVALID_TARGET_BRANCH';
    if (seg.startsWith('.')) return 'INVALID_TARGET_BRANCH';
    if (seg.endsWith(' ') || seg.endsWith('.')) return 'INVALID_TARGET_BRANCH';
    if (
      seg.toLowerCase().endsWith('.lock') ||
      WIN_RESERVED_RE.test(seg) ||
      ['.git', '.github'].includes(seg.toLowerCase())
    ) {
      return 'INVALID_TARGET_BRANCH';
    }
  }
  return null;
}

function validateCommitMessage(commitMessage) {
  if (typeof commitMessage !== 'string') return 'INVALID_COMMIT_MESSAGE';
  if (/[\r\n\x00-\x1F\x7F]/.test(commitMessage)) return 'INVALID_COMMIT_MESSAGE';
  const trimmed = commitMessage.trim();
  if (trimmed.length < 4 || trimmed.length > MAX_COMMIT_MESSAGE_LENGTH) return 'INVALID_COMMIT_MESSAGE';
  return null;
}

/** Validates an isolated apply+test+push request envelope before touching any filesystem path. */
export function validateIsolatedPublishRequest(input) {
  if (!isPlainObject(input)) return reject('INVALID_ISOLATED_REQUEST');
  if (
    Object.keys(input).length !== REQUEST_KEYS.length ||
    !REQUEST_KEYS.every(k => Object.hasOwn(input, k))
  ) {
    return reject('INVALID_ISOLATED_REQUEST_SHAPE');
  }
  if (input.schema !== ISOLATED_PUBLISH_SCHEMA) return reject('INVALID_ISOLATED_SCHEMA');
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

  const branchErr = validatePublishTargetBranch(input.targetBranch);
  if (branchErr) return reject(branchErr);

  const msgErr = validateCommitMessage(input.commitMessage);
  if (msgErr) return reject(msgErr);

  if (
    !Array.isArray(input.allowedFiles) ||
    !input.allowedFiles.length ||
    input.allowedFiles.length > MAX_APPROVED_ALLOWED_FILES
  ) {
    return reject('INVALID_ALLOWED_FILES');
  }
  const seenAllowed = new Set();
  for (const file of input.allowedFiles) {
    if (checkSafeRelPath(file)) return reject('INVALID_ALLOWED_FILES');
    const lf = file.toLowerCase();
    if (seenAllowed.has(lf)) return reject('DUPLICATE_ALLOWED_FILE');
    seenAllowed.add(lf);
  }

  if (
    !Array.isArray(input.testFiles) ||
    !input.testFiles.length ||
    input.testFiles.length > MAX_ISOLATED_PUBLISH_TEST_FILES
  ) {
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
  commitSha = null,
  pushed = false,
  status,
  code,
  appliedFiles = [],
  testResult = null,
  commitOrPrStage = 'NOT_EXECUTED',
  cleanupVerified = true
}) {
  return {
    schema: ISOLATED_PUBLISH_RESULT_SCHEMA,
    status,
    code,
    requestId,
    sourceSha,
    targetBranch,
    commitSha,
    pushed,
    appliedFiles,
    testResult,
    developmentStages: {
      proposal: status === 'REJECTED' ? 'UNVERIFIED' : 'VERIFIED',
      apply: appliedFiles.length > 0 ? 'VERIFIED_ISOLATED' : 'NOT_EXECUTED',
      test: testResult ? testResult.status : 'NOT_EXECUTED',
      commitOrPr: commitOrPrStage,
      deployment: 'NOT_EXECUTED'
    },
    operationalWrites: 0,
    providerCalls: 0,
    d1Writes: 0,
    cleanupVerified
  };
}

/**
 * Checks out `request.sourceSha` into an ephemeral detached git worktree (or clone),
 * validates and applies `request.proposal` against those pinned originals, executes
 * `node --test` on `request.testFiles` with a sanitized env, and ONLY on PASS commits
 * and pushes (never `--force`) to `refs/heads/<request.targetBranch>`.
 */
export function runIsolatedClinePublish({
  request,
  repoRoot,
  remoteName = 'origin',
  remoteUrl = null,
  allowRemoteClone = false,
  gitPath = resolveDefaultGitPath(),
  nodePath = process.execPath,
  spawnSyncImpl = spawnSync,
  timeoutMs = DEFAULT_ISOLATED_PUBLISH_TIMEOUT_MS,
  authorName = 'ZGMINI Cline Publish',
  authorEmail = 'zgmini-cline-publish@users.noreply.github.com'
} = {}) {
  const valid = validateIsolatedPublishRequest(request);
  if (valid.status !== 'REQUEST_VALID') {
    return buildResult({
      requestId: request?.requestId ?? null,
      sourceSha: request?.sourceSha ?? null,
      targetBranch: request?.targetBranch ?? null,
      status: 'REJECTED',
      code: valid.code
    });
  }

  const hasRepoRoot = typeof repoRoot === 'string' && repoRoot.trim() && fs.existsSync(repoRoot);
  let canUseWorktree = false;
  if (hasRepoRoot) {
    const commitCheck = spawnSyncImpl(
      gitPath,
      ['-C', repoRoot, 'rev-parse', '--verify', `${request.sourceSha}^{commit}`],
      { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
    );
    canUseWorktree = commitCheck.status === 0;
  }

  const hasExplicitRemote = typeof remoteUrl === 'string' && remoteUrl.trim().length > 0;
  if (!canUseWorktree && !allowRemoteClone && !hasExplicitRemote) {
    return buildResult({
      requestId: request.requestId,
      sourceSha: request.sourceSha,
      targetBranch: request.targetBranch,
      status: 'REJECTED',
      code: hasRepoRoot ? 'SOURCE_COMMIT_NOT_FOUND' : 'REPO_ROOT_MISSING'
    });
  }

  const cloneUrl = hasExplicitRemote
    ? remoteUrl.trim()
    : `https://github.com/${request.sourceRepository}.git`;
  const pushTarget = hasExplicitRemote ? remoteUrl.trim() : remoteName;

  let tmpDir = null;
  let usedWorktree = false;
  let cleanupVerified = true;
  let appliedFiles = [];
  let result = null;

  try {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-cline-publish-'));

    let checkoutOk = false;
    if (canUseWorktree) {
      const addRes = spawnSyncImpl(
        gitPath,
        ['-C', repoRoot, '-c', 'core.autocrlf=false', 'worktree', 'add', '--detach', tmpDir, request.sourceSha],
        { encoding: 'utf8', shell: false, windowsHide: true, timeout: 30000 }
      );
      if (addRes.status === 0) {
        usedWorktree = true;
        checkoutOk = true;
      } else {
        result = buildResult({
          requestId: request.requestId,
          sourceSha: request.sourceSha,
          targetBranch: request.targetBranch,
          status: 'REJECTED',
          code: 'WORKTREE_CREATE_FAILED'
        });
      }
    } else {
      const cloneRes = spawnSyncImpl(
        gitPath,
        ['-c', 'core.autocrlf=false', 'clone', '--no-checkout', cloneUrl, tmpDir],
        { encoding: 'utf8', shell: false, windowsHide: true, timeout: 60000 }
      );
      if (cloneRes.status !== 0) {
        result = buildResult({
          requestId: request.requestId,
          sourceSha: request.sourceSha,
          targetBranch: request.targetBranch,
          status: 'REJECTED',
          code: 'REMOTE_CLONE_FAILED'
        });
      } else {
        const hasCommit = spawnSyncImpl(
          gitPath,
          ['-C', tmpDir, 'rev-parse', '--verify', `${request.sourceSha}^{commit}`],
          { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
        );
        if (hasCommit.status !== 0) {
          spawnSyncImpl(
            gitPath,
            ['-C', tmpDir, 'fetch', '--no-tags', cloneUrl, request.sourceSha],
            { encoding: 'utf8', shell: false, windowsHide: true, timeout: 60000 }
          );
        }
        const checkoutRes = spawnSyncImpl(
          gitPath,
          ['-C', tmpDir, '-c', 'core.autocrlf=false', 'checkout', '--detach', request.sourceSha],
          { encoding: 'utf8', shell: false, windowsHide: true, timeout: 30000 }
        );
        if (checkoutRes.status === 0) {
          checkoutOk = true;
        } else {
          result = buildResult({
            requestId: request.requestId,
            sourceSha: request.sourceSha,
            targetBranch: request.targetBranch,
            status: 'REJECTED',
            code: 'SOURCE_COMMIT_NOT_FOUND'
          });
        }
      }
    }

    if (checkoutOk && !result) {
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
          targetBranch: SYNTHETIC_PATCH_BRANCH,
          operation: APPROVED_OPERATION,
          testProfile: 'unit-focused',
          instruction: 'isolated-publish'
        };
        const patch = validateDevelopmentPatch({
          request: {
            ...syntheticBase,
            schema: 'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
            allowedFiles: request.allowedFiles
          },
          spec: {
            ...syntheticBase,
            approvedAllowedFiles: request.allowedFiles
          },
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
              if (testResult.status !== 'PASS') {
                result = buildResult({
                  requestId: request.requestId,
                  sourceSha: request.sourceSha,
                  targetBranch: request.targetBranch,
                  status: 'FAIL',
                  code: 'ISOLATED_TEST_FAILED',
                  appliedFiles,
                  testResult
                });
              } else {
                const appliedPaths = appliedFiles.map(f => f.path);
                const addGit = spawnSyncImpl(
                  gitPath,
                  ['-C', worktreeReal, 'add', '--', ...appliedPaths],
                  { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
                );
                if (addGit.status !== 0) {
                  result = buildResult({
                    requestId: request.requestId,
                    sourceSha: request.sourceSha,
                    targetBranch: request.targetBranch,
                    status: 'FAIL',
                    code: 'ISOLATED_GIT_ADD_FAILED',
                    appliedFiles,
                    testResult
                  });
                } else {
                  const commitMsg = request.commitMessage.trim();
                  const commitGit = spawnSyncImpl(
                    gitPath,
                    [
                      '-C',
                      worktreeReal,
                      '-c',
                      `user.name=${authorName}`,
                      '-c',
                      `user.email=${authorEmail}`,
                      'commit',
                      '--no-verify',
                      '--no-gpg-sign',
                      '-m',
                      commitMsg
                    ],
                    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
                  );
                  if (commitGit.status !== 0) {
                    result = buildResult({
                      requestId: request.requestId,
                      sourceSha: request.sourceSha,
                      targetBranch: request.targetBranch,
                      status: 'FAIL',
                      code: 'ISOLATED_COMMIT_FAILED',
                      appliedFiles,
                      testResult
                    });
                  } else {
                    const revRes = spawnSyncImpl(
                      gitPath,
                      ['-C', worktreeReal, 'rev-parse', 'HEAD'],
                      { encoding: 'utf8', shell: false, windowsHide: true, timeout: 15000 }
                    );
                    const candidateSha = (revRes.stdout ?? '').trim();
                    const commitSha = SHA40_RE.test(candidateSha) ? candidateSha : null;
                    if (!commitSha) {
                      result = buildResult({
                        requestId: request.requestId,
                        sourceSha: request.sourceSha,
                        targetBranch: request.targetBranch,
                        status: 'FAIL',
                        code: 'ISOLATED_COMMIT_SHA_UNVERIFIED',
                        appliedFiles,
                        testResult
                      });
                    } else {
                      const pushRes = spawnSyncImpl(
                        gitPath,
                        ['-C', worktreeReal, 'push', pushTarget, `HEAD:refs/heads/${request.targetBranch}`],
                        { encoding: 'utf8', shell: false, windowsHide: true, timeout: 60000 }
                      );
                      if (pushRes.status !== 0) {
                        result = buildResult({
                          requestId: request.requestId,
                          sourceSha: request.sourceSha,
                          targetBranch: request.targetBranch,
                          commitSha,
                          pushed: false,
                          status: 'FAIL',
                          code: 'ISOLATED_PUSH_FAILED',
                          appliedFiles,
                          testResult,
                          commitOrPrStage: 'PUSH_FAILED'
                        });
                      } else {
                        result = buildResult({
                          requestId: request.requestId,
                          sourceSha: request.sourceSha,
                          targetBranch: request.targetBranch,
                          commitSha,
                          pushed: true,
                          status: 'PASS',
                          code: 'ISOLATED_APPLY_TEST_AND_PUSH_PASS',
                          appliedFiles,
                          testResult,
                          commitOrPrStage: 'BRANCH_PUSHED'
                        });
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  } finally {
    if (tmpDir) {
      if (usedWorktree && hasRepoRoot) {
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
      cleanupVerified = !fs.existsSync(tmpDir);
    }
  }

  result.cleanupVerified = cleanupVerified;
  return result;
}
