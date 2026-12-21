import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  CLINE_ISOLATED_VERIFY_CAPABILITIES,
  buildSanitizedTestEnv,
  parseNodeTestOutput,
  runIsolatedClineVerify,
  validateIsolatedVerifyRequest
} from '../controller/cline-development-isolated-verify.mjs';
import { validateRequest } from '../controller/common.mjs';
import { runOperation } from '../controller/operations.mjs';

const sha256 = text => createHash('sha256').update(text, 'utf8').digest('hex');

function createFixtureRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-cline-iso-repo-'));
  const libDir = path.join(dir, 'lib');
  const testDir = path.join(dir, 'tests');
  fs.mkdirSync(libDir, { recursive: true });
  fs.mkdirSync(testDir, { recursive: true });

  const libContent = "export function addValue(a, b) {\n  return a - b;\n}\n";
  const testContent = [
    "import test from 'node:test';",
    "import assert from 'node:assert/strict';",
    "import { addValue } from '../lib/calc.mjs';",
    "test('addValue sums both numbers', () => {",
    "  assert.equal(addValue(2, 3), 5);",
    "});",
    ""
  ].join('\n');

  fs.writeFileSync(path.join(libDir, 'calc.mjs'), libContent, 'utf8');
  fs.writeFileSync(path.join(testDir, 'calc.test.mjs'), testContent, 'utf8');

  execFileSync('git', ['init', '-q'], { cwd: dir, windowsHide: true });
  execFileSync('git', ['config', 'core.autocrlf', 'false'], { cwd: dir, windowsHide: true });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir, windowsHide: true });
  execFileSync('git', ['config', 'user.name', 'Test User'], { cwd: dir, windowsHide: true });
  execFileSync('git', ['add', '.'], { cwd: dir, windowsHide: true });
  execFileSync('git', ['commit', '-q', '-m', 'init'], { cwd: dir, windowsHide: true });
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8', windowsHide: true }).trim();

  return {
    dir,
    head,
    libContent,
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
}

test('capabilities explicitly declare isolated apply+test without per-request approval PR', () => {
  assert.equal(CLINE_ISOLATED_VERIFY_CAPABILITIES.mode, 'isolated-apply-and-test');
  assert.equal(CLINE_ISOLATED_VERIFY_CAPABILITIES.proposalOnly, false);
  assert.equal(CLINE_ISOLATED_VERIFY_CAPABILITIES.appliesFiles, true);
  assert.equal(CLINE_ISOLATED_VERIFY_CAPABILITIES.executesTests, true);
  assert.equal(CLINE_ISOLATED_VERIFY_CAPABILITIES.createsCommitOrPr, false);
  assert.equal(CLINE_ISOLATED_VERIFY_CAPABILITIES.requiresPerRequestApprovalPr, false);
});

test('real detached worktree applies V2 patch, passes node --test, cleans up, and leaves base repo untouched', () => {
  const repo = createFixtureRepo();
  try {
    const requestId = 'cline-iso-pass-01';
    const nextLib = "export function addValue(a, b) {\n  return a + b;\n}\n";
    const res = runIsolatedClineVerify({
      repoRoot: repo.dir,
      request: {
        schema: 'ZGMINI_CLINE_ISOLATED_VERIFY_V1',
        requestId,
        sourceRepository: 'ansqhd5774-Choi/zgmini',
        sourceSha: repo.head,
        targetBranch: 'fix/calc-add-r1',
        allowedFiles: ['lib/calc.mjs'],
        testFiles: ['tests/calc.test.mjs'],
        proposal: {
          schema: 'ZGMINI_CLINE_PATCH_V2',
          requestId,
          sourceSha: repo.head,
          changes: [{
            path: 'lib/calc.mjs',
            beforeSha256: sha256(repo.libContent),
            edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }]
          }]
        }
      }
    });

    assert.equal(res.status, 'PASS');
    assert.equal(res.code, 'ISOLATED_APPLY_AND_TEST_PASS');
    assert.equal(res.appliedFiles.length, 1);
    assert.equal(res.appliedFiles[0].beforeSha256, sha256(repo.libContent));
    assert.equal(res.appliedFiles[0].afterSha256, sha256(nextLib));
    assert.equal(res.testResult.status, 'PASS');
    assert.equal(res.testResult.passed, 1);
    assert.equal(res.testResult.failed, 0);
    assert.equal(res.developmentStages.apply, 'VERIFIED_ISOLATED');
    assert.equal(res.developmentStages.test, 'PASS');
    assert.equal(res.developmentStages.commitOrPr, 'NOT_EXECUTED');
    assert.equal(res.operationalWrites, 0);
    assert.equal(res.providerCalls, 0);
    assert.equal(res.d1Writes, 0);
    assert.equal(res.cleanupVerified, true);

    assert.equal(fs.readFileSync(path.join(repo.dir, 'lib', 'calc.mjs'), 'utf8'), repo.libContent);
    assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: repo.dir, encoding: 'utf8', windowsHide: true }).trim(), '');
  } finally {
    repo.cleanup();
  }
});

test('failing test in isolated worktree returns ISOLATED_TEST_FAILED with title and cleans worktree', () => {
  const repo = createFixtureRepo();
  try {
    const requestId = 'cline-iso-fail-01';
    const res = runIsolatedClineVerify({
      repoRoot: repo.dir,
      request: {
        schema: 'ZGMINI_CLINE_ISOLATED_VERIFY_V1',
        requestId,
        sourceRepository: 'ansqhd5774-Choi/zgmini',
        sourceSha: repo.head,
        targetBranch: 'codex/calc-fail-r1',
        allowedFiles: ['lib/calc.mjs'],
        testFiles: ['tests/calc.test.mjs'],
        proposal: {
          schema: 'ZGMINI_CLINE_PATCH_V2',
          requestId,
          sourceSha: repo.head,
          changes: [{
            path: 'lib/calc.mjs',
            beforeSha256: sha256(repo.libContent),
            edits: [{ oldText: 'return a - b;', newText: 'return a * b;' }]
          }]
        }
      }
    });

    assert.equal(res.status, 'FAIL');
    assert.equal(res.code, 'ISOLATED_TEST_FAILED');
    assert.equal(res.testResult.failed, 1);
    assert.equal(res.testResult.passed, 0);
    assert.ok(res.testResult.failedTests.includes('addValue sums both numbers'));
    assert.equal(res.developmentStages.test, 'FAIL');
    assert.equal(res.cleanupVerified, true);
    assert.equal(fs.readFileSync(path.join(repo.dir, 'lib', 'calc.mjs'), 'utf8'), repo.libContent);
  } finally {
    repo.cleanup();
  }
});

test('security and fail-closed validation rejects unsafe branches, unapproved tests, traversal, and hash mismatch', () => {
  const repo = createFixtureRepo();
  try {
    const validBase = {
      schema: 'ZGMINI_CLINE_ISOLATED_VERIFY_V1',
      requestId: 'cline-iso-sec-01',
      sourceRepository: 'ansqhd5774-Choi/zgmini',
      sourceSha: repo.head,
      targetBranch: 'fix/valid-r1',
      allowedFiles: ['lib/calc.mjs'],
      testFiles: ['tests/calc.test.mjs'],
      proposal: {
        schema: 'ZGMINI_CLINE_PATCH_V2',
        requestId: 'cline-iso-sec-01',
        sourceSha: repo.head,
        changes: [{
          path: 'lib/calc.mjs',
          beforeSha256: sha256(repo.libContent),
          edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }]
        }]
      }
    };

    assert.equal(validateIsolatedVerifyRequest({ ...validBase, targetBranch: 'main' }).code, 'MAIN_BRANCH_DENIED');
    assert.equal(validateIsolatedVerifyRequest({ ...validBase, testFiles: ['scripts/evil.mjs'] }).code, 'UNAPPROVED_TEST_FILE');
    assert.equal(validateIsolatedVerifyRequest({ ...validBase, allowedFiles: ['../secret.mjs'] }).code, 'INVALID_ALLOWED_FILES');

    const badHash = runIsolatedClineVerify({
      repoRoot: repo.dir,
      request: {
        ...validBase,
        proposal: {
          ...validBase.proposal,
          changes: [{ ...validBase.proposal.changes[0], beforeSha256: '0'.repeat(64) }]
        }
      }
    });
    assert.equal(badHash.status, 'REJECTED');
    assert.equal(badHash.code, 'PATCH_PREIMAGE_MISMATCH');
    assert.equal(badHash.cleanupVerified, true);

    const badText = runIsolatedClineVerify({
      repoRoot: repo.dir,
      request: {
        ...validBase,
        proposal: {
          ...validBase.proposal,
          changes: [{ ...validBase.proposal.changes[0], edits: [{ oldText: 'a', newText: 'x' }] }]
        }
      }
    });
    assert.equal(badText.status, 'REJECTED');
    assert.equal(badText.code, 'PATCH_EDIT_MATCH_AMBIGUOUS');
    assert.equal(badText.cleanupVerified, true);

    const missingText = runIsolatedClineVerify({
      repoRoot: repo.dir,
      request: {
        ...validBase,
        proposal: {
          ...validBase.proposal,
          changes: [{ ...validBase.proposal.changes[0], edits: [{ oldText: 'notPresentInSource', newText: 'x' }] }]
        }
      }
    });
    assert.equal(missingText.status, 'REJECTED');
    assert.equal(missingText.code, 'PATCH_EDIT_MATCH_MISSING');
    assert.equal(missingText.cleanupVerified, true);
  } finally {
    repo.cleanup();
  }
});

test('buildSanitizedTestEnv strips secrets while preserving NODE_ENV and parseNodeTestOutput parses TAP', () => {
  const sanitized = buildSanitizedTestEnv({
    PATH: 'C:\\Windows\\System32',
    GITHUB_TOKEN: 'ghp_secret',
    OPENAI_API_KEY: 'sk-secret',
    FRED_API_KEY: 'fred-secret',
    CLOUDFLARE_API_TOKEN: 'cf-secret'
  });
  assert.equal(sanitized.NODE_ENV, 'test');
  assert.equal(sanitized.PATH, 'C:\\Windows\\System32');
  assert.equal(sanitized.GITHUB_TOKEN, undefined);
  assert.equal(sanitized.OPENAI_API_KEY, undefined);
  assert.equal(sanitized.FRED_API_KEY, undefined);
  assert.equal(sanitized.CLOUDFLARE_API_TOKEN, undefined);

  const tap = parseNodeTestOutput('not ok 1 - sample failure\n# tests 2\n# pass 1\n# fail 1\n# skipped 0\n# duration_ms 14.6\n', '', 1);
  assert.equal(tap.status, 'FAIL');
  assert.equal(tap.total, 2);
  assert.equal(tap.passed, 1);
  assert.equal(tap.failed, 1);
  assert.equal(tap.durationMs, 15);
  assert.deepEqual(tap.failedTests, ['sample failure']);
});

test('E2E validateRequest and runOperation execute cline-development-isolated-verify as A-grade operation', async () => {
  const policy = JSON.parse(
    fs.readFileSync(new URL('../config/operations.json', import.meta.url), 'utf8')
  );
  assert.deepEqual(policy.operations['cline-development-isolated-verify'], {
    grade: 'A',
    timeoutSeconds: 240,
    resource: 'heavy',
    minimumFreeMiB: 1536
  });

  const repo = createFixtureRepo();
  try {
    const req = {
      schema: 'ZGMINI_PC_JOB_V1',
      requestId: 'cline-iso-e2e-01',
      chatId: 'chat-iso-e2e-01',
      operation: 'cline-development-isolated-verify',
      sourceRepository: 'ansqhd5774-Choi/zgmini',
      sourceBranch: 'fix/calc-e2e-r1',
      sourceSha: repo.head,
      allowedFiles: ['lib/calc.mjs'],
      testFiles: ['tests/calc.test.mjs'],
      proposal: {
        schema: 'ZGMINI_CLINE_PATCH_V2',
        requestId: 'cline-iso-e2e-01',
        sourceSha: repo.head,
        changes: [{
          path: 'lib/calc.mjs',
          beforeSha256: sha256(repo.libContent),
          edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }]
        }]
      }
    };

    const validated = validateRequest(req, policy);
    assert.equal(validated.operation, 'cline-development-isolated-verify');

    assert.throws(() => validateRequest({ ...req, sourceBranch: 'main' }, policy), /MAIN_BRANCH_DENIED/);
    assert.throws(() => validateRequest({ ...req, testFiles: ['controller/evil.mjs'] }, policy), /UNAPPROVED_TEST_FILE/);

    const res = await runOperation(validated, {
      workspace: repo.dir,
      dataRoot: repo.dir,
      policy
    });
    assert.equal(res.status, 'PASS');
    assert.equal(res.code, 'ISOLATED_APPLY_AND_TEST_PASS');
    assert.equal(res.cleanupVerified, true);
    assert.equal(res.operationalWrites, 0);
  } finally {
    repo.cleanup();
  }
});

test('empty workspace fetches approved remote branch/SHA without committing or pushing (#8266)', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-cline-iso-rem-'));
  const bareDir = path.join(root, 'remote.git');
  const seedDir = path.join(root, 'seed');
  const emptyWs = path.join(root, 'empty-ws');
  fs.mkdirSync(emptyWs, { recursive: true });
  try {
    const policy = JSON.parse(
      fs.readFileSync(new URL('../config/operations.json', import.meta.url), 'utf8')
    );
    execFileSync('git', ['init', '--bare', '-q', bareDir], { windowsHide: true });
    fs.mkdirSync(path.join(seedDir, 'lib'), { recursive: true });
    fs.mkdirSync(path.join(seedDir, 'tests'), { recursive: true });
    const libContent = 'export function addValue(a, b) {\n  return a - b;\n}\n';
    const testContent = [
      "import test from 'node:test';",
      "import assert from 'node:assert/strict';",
      "import { addValue } from '../lib/calc.mjs';",
      "test('addValue sums both numbers', () => { assert.equal(addValue(2, 3), 5); });",
      ''
    ].join('\n');
    fs.writeFileSync(path.join(seedDir, 'lib', 'calc.mjs'), libContent, 'utf8');
    fs.writeFileSync(path.join(seedDir, 'tests', 'calc.test.mjs'), testContent, 'utf8');
    execFileSync('git', ['init', '-q'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['config', 'core.autocrlf', 'false'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['config', 'user.name', 'Test User'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['remote', 'add', 'origin', bareDir], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['add', '.'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['commit', '-q', '-m', 'init'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['branch', '-M', 'main'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['push', '-q', 'origin', 'main'], { cwd: seedDir, windowsHide: true });
    const mainHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: seedDir, encoding: 'utf8', windowsHide: true }).trim();

    execFileSync('git', ['checkout', '-q', '-b', 'codex/remote-verify-r1'], { cwd: seedDir, windowsHide: true });
    const branchLib = 'export function addValue(a, b) {\n  return a - b; // branch\n}\n';
    fs.writeFileSync(path.join(seedDir, 'lib', 'calc.mjs'), branchLib, 'utf8');
    execFileSync('git', ['add', 'lib/calc.mjs'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['commit', '-q', '-m', 'branch commit'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['push', '-q', 'origin', 'codex/remote-verify-r1'], { cwd: seedDir, windowsHide: true });
    const branchHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: seedDir, encoding: 'utf8', windowsHide: true }).trim();

    const okReq = validateRequest({
      schema: 'ZGMINI_PC_JOB_V1',
      requestId: 'cline-iso-rem-01',
      chatId: 'chat-iso-rem-01',
      operation: 'cline-development-isolated-verify',
      sourceRepository: 'ansqhd5774-Choi/zgmini',
      sourceBranch: 'codex/remote-verify-r1',
      sourceSha: branchHead,
      allowedFiles: ['lib/calc.mjs'],
      testFiles: ['tests/calc.test.mjs'],
      proposal: {
        schema: 'ZGMINI_CLINE_PATCH_V2',
        requestId: 'cline-iso-rem-01',
        sourceSha: branchHead,
        changes: [{
          path: 'lib/calc.mjs',
          beforeSha256: sha256(branchLib),
          edits: [{ oldText: 'return a - b; // branch', newText: 'return a + b;' }]
        }]
      }
    }, policy);

    const okRes = await runOperation(okReq, {
      workspace: emptyWs,
      dataRoot: emptyWs,
      policy,
      isolatedVerifyOptions: { remoteUrl: bareDir }
    });
    assert.equal(okRes.status, 'PASS');
    assert.equal(okRes.code, 'ISOLATED_APPLY_AND_TEST_PASS');
    assert.equal(okRes.developmentStages.commitOrPr, 'NOT_EXECUTED');
    assert.equal(okRes.cleanupVerified, true);
    assert.equal(okRes.operationalWrites, 0);
    const remoteBranchAfter = execFileSync('git', ['rev-parse', 'refs/heads/codex/remote-verify-r1'], {
      cwd: bareDir,
      encoding: 'utf8',
      windowsHide: true
    }).trim();
    assert.equal(remoteBranchAfter, branchHead);

    // Mismatch: commit not reachable from an unrelated branch must reject with REMOTE_BRANCH_SHA_MISMATCH
    execFileSync('git', ['checkout', '-q', '--orphan', 'codex/other-branch'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'orphan'], { cwd: seedDir, windowsHide: true });
    execFileSync('git', ['push', '-q', 'origin', 'codex/other-branch'], { cwd: seedDir, windowsHide: true });

    const mismatchRes = runIsolatedClineVerify({
      repoRoot: emptyWs,
      remoteUrl: bareDir,
      request: {
        schema: 'ZGMINI_CLINE_ISOLATED_VERIFY_V1',
        requestId: 'cline-iso-rem-02',
        sourceRepository: 'ansqhd5774-Choi/zgmini',
        sourceSha: mainHead,
        targetBranch: 'codex/other-branch',
        allowedFiles: ['lib/calc.mjs'],
        testFiles: ['tests/calc.test.mjs'],
        proposal: {
          schema: 'ZGMINI_CLINE_PATCH_V2',
          requestId: 'cline-iso-rem-02',
          sourceSha: mainHead,
          changes: [{ path: 'lib/calc.mjs', beforeSha256: sha256(libContent), edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }] }]
        }
      }
    });
    assert.equal(mismatchRes.status, 'REJECTED');
    assert.equal(mismatchRes.code, 'REMOTE_BRANCH_SHA_MISMATCH');
    assert.equal(mismatchRes.cleanupVerified, true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
