import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  CLINE_ISOLATED_PUBLISH_CAPABILITIES,
  ISOLATED_PUBLISH_RESULT_SCHEMA,
  ISOLATED_PUBLISH_SCHEMA,
  runIsolatedClinePublish,
  validateIsolatedPublishRequest,
  validatePublishTargetBranch
} from '../controller/cline-development-isolated-publish.mjs';
import { publicPcReportProjection, validateRequest } from '../controller/common.mjs';
import { runOperation } from '../controller/operations.mjs';

const sha256 = text => createHash('sha256').update(text, 'utf8').digest('hex');

function createFixtureWithBareRemote() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-cline-pub-'));
  const bareDir = path.join(root, 'remote.git');
  const repoDir = path.join(root, 'repo');

  execFileSync('git', ['init', '--bare', '-q', bareDir], { windowsHide: true });
  fs.mkdirSync(path.join(repoDir, 'lib'), { recursive: true });
  fs.mkdirSync(path.join(repoDir, 'tests'), { recursive: true });

  const libContent = 'export function addValue(a, b) {\n  return a - b;\n}\n';
  const testContent = [
    "import test from 'node:test';",
    "import assert from 'node:assert/strict';",
    "import { addValue } from '../lib/calc.mjs';",
    "test('addValue sums both numbers', () => {",
    '  assert.equal(addValue(2, 3), 5);',
    '});',
    ''
  ].join('\n');

  fs.writeFileSync(path.join(repoDir, 'lib', 'calc.mjs'), libContent, 'utf8');
  fs.writeFileSync(path.join(repoDir, 'tests', 'calc.test.mjs'), testContent, 'utf8');

  execFileSync('git', ['init', '-q'], { cwd: repoDir, windowsHide: true });
  execFileSync('git', ['config', 'core.autocrlf', 'false'], { cwd: repoDir, windowsHide: true });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: repoDir, windowsHide: true });
  execFileSync('git', ['config', 'user.name', 'Test User'], { cwd: repoDir, windowsHide: true });
  execFileSync('git', ['remote', 'add', 'origin', bareDir], { cwd: repoDir, windowsHide: true });
  execFileSync('git', ['add', '.'], { cwd: repoDir, windowsHide: true });
  execFileSync('git', ['commit', '-q', '-m', 'init'], { cwd: repoDir, windowsHide: true });
  execFileSync('git', ['branch', '-M', 'main'], { cwd: repoDir, windowsHide: true });
  execFileSync('git', ['push', '-q', 'origin', 'main'], { cwd: repoDir, windowsHide: true });

  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoDir, encoding: 'utf8', windowsHide: true }).trim();
  return {
    root,
    bareDir,
    repoDir,
    head,
    libContent,
    cleanup() {
      fs.rmSync(root, { recursive: true, force: true });
    }
  };
}

function makePolicy() {
  return {
    controlRepository: 'ansqhd5774-Choi/zgmini-pc-control',
    sourceRepository: 'ansqhd5774-Choi/zgmini',
    allowedActors: ['ansqhd5774-Choi'],
    operations: {
      'cline-development-isolated-publish': { grade: 'A', timeoutSeconds: 240, resource: 'heavy', minimumFreeMiB: 1536 }
    }
  };
}

test('capabilities explicitly declare isolated apply+test+push without main push or force', () => {
  assert.equal(CLINE_ISOLATED_PUBLISH_CAPABILITIES.mode, 'isolated-apply-test-and-push');
  assert.equal(CLINE_ISOLATED_PUBLISH_CAPABILITIES.operation, 'cline-development-isolated-publish');
  assert.equal(CLINE_ISOLATED_PUBLISH_CAPABILITIES.proposalOnly, false);
  assert.equal(CLINE_ISOLATED_PUBLISH_CAPABILITIES.appliesFiles, true);
  assert.equal(CLINE_ISOLATED_PUBLISH_CAPABILITIES.executesTests, true);
  assert.equal(CLINE_ISOLATED_PUBLISH_CAPABILITIES.createsCommitOrPr, true);
  assert.equal(CLINE_ISOLATED_PUBLISH_CAPABILITIES.pushesToMain, false);
  assert.equal(CLINE_ISOLATED_PUBLISH_CAPABILITIES.requiresTestsPassBeforePush, true);
});

test('branch validator allows codex/fix/feat branches and rejects main/master/unsafe refs', () => {
  for (const okBranch of ['codex/2307-credit-fix', 'fix/calc-add-r1', 'feat/2490-us-fund-flows']) {
    assert.equal(validatePublishTargetBranch(okBranch), null, okBranch);
  }
  for (const badBranch of ['main', 'master', 'MAIN', 'refs/heads/feat/a', 'feat/../a', 'feat/a.lock', 'feat/CON', 'feat/.git', 'release/v1']) {
    assert.notEqual(validatePublishTargetBranch(badBranch), null, badBranch);
  }
});

test('applies V2 patch, passes node --test, commits and pushes codex/* and feat/* branches cleanly', () => {
  const fx = createFixtureWithBareRemote();
  try {
    for (const branch of ['codex/calc-add-r1', 'feat/calc-add-r2']) {
      const requestId = `cline-pub-${branch.startsWith('feat') ? 'feat' : 'codex'}`;
      const res = runIsolatedClinePublish({
        repoRoot: fx.repoDir,
        remoteUrl: fx.bareDir,
        request: {
          schema: ISOLATED_PUBLISH_SCHEMA,
          requestId,
          sourceRepository: 'ansqhd5774-Choi/zgmini',
          sourceSha: fx.head,
          targetBranch: branch,
          commitMessage: `fix: addValue sums numbers on ${branch}`,
          allowedFiles: ['lib/calc.mjs'],
          testFiles: ['tests/calc.test.mjs'],
          proposal: {
            schema: 'ZGMINI_CLINE_PATCH_V2',
            requestId,
            sourceSha: fx.head,
            changes: [{
              path: 'lib/calc.mjs',
              beforeSha256: sha256(fx.libContent),
              edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }]
            }]
          }
        }
      });

      assert.equal(res.schema, ISOLATED_PUBLISH_RESULT_SCHEMA);
      assert.equal(res.status, 'PASS');
      assert.equal(res.code, 'ISOLATED_APPLY_TEST_AND_PUSH_PASS');
      assert.equal(res.pushed, true);
      assert.match(res.commitSha, /^[0-9a-f]{40}$/);
      assert.equal(res.developmentStages.apply, 'VERIFIED_ISOLATED');
      assert.equal(res.developmentStages.test, 'PASS');
      assert.equal(res.developmentStages.commitOrPr, 'BRANCH_PUSHED');
      assert.equal(res.developmentStages.deployment, 'NOT_EXECUTED');
      assert.equal(res.operationalWrites, 0);
      assert.equal(res.providerCalls, 0);
      assert.equal(res.d1Writes, 0);
      assert.equal(res.cleanupVerified, true);

      const remoteSha = execFileSync('git', ['rev-parse', `refs/heads/${branch}`], {
        cwd: fx.bareDir,
        encoding: 'utf8',
        windowsHide: true
      }).trim();
      assert.equal(remoteSha, res.commitSha);

      // Base repo remains clean and untouched on main.
      assert.equal(fs.readFileSync(path.join(fx.repoDir, 'lib', 'calc.mjs'), 'utf8'), fx.libContent);
      assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: fx.repoDir, encoding: 'utf8', windowsHide: true }).trim(), '');
    }
    const remoteMain = execFileSync('git', ['rev-parse', 'refs/heads/main'], {
      cwd: fx.bareDir,
      encoding: 'utf8',
      windowsHide: true
    }).trim();
    assert.equal(remoteMain, fx.head);
  } finally {
    fx.cleanup();
  }
});

test('failing test blocks commit and push completely and cleans up worktree', () => {
  const fx = createFixtureWithBareRemote();
  try {
    const requestId = 'cline-pub-fail-01';
    const branch = 'codex/calc-fail-01';
    const res = runIsolatedClinePublish({
      repoRoot: fx.repoDir,
      remoteUrl: fx.bareDir,
      request: {
        schema: ISOLATED_PUBLISH_SCHEMA,
        requestId,
        sourceRepository: 'ansqhd5774-Choi/zgmini',
        sourceSha: fx.head,
        targetBranch: branch,
        commitMessage: 'fix: wrong operator should not push',
        allowedFiles: ['lib/calc.mjs'],
        testFiles: ['tests/calc.test.mjs'],
        proposal: {
          schema: 'ZGMINI_CLINE_PATCH_V2',
          requestId,
          sourceSha: fx.head,
          changes: [{
            path: 'lib/calc.mjs',
            beforeSha256: sha256(fx.libContent),
            edits: [{ oldText: 'return a - b;', newText: 'return a * b;' }]
          }]
        }
      }
    });

    assert.equal(res.status, 'FAIL');
    assert.equal(res.code, 'ISOLATED_TEST_FAILED');
    assert.equal(res.pushed, false);
    assert.equal(res.commitSha, null);
    assert.equal(res.developmentStages.test, 'FAIL');
    assert.equal(res.developmentStages.commitOrPr, 'NOT_EXECUTED');
    assert.equal(res.cleanupVerified, true);

    const refs = execFileSync('git', ['for-each-ref', '--format=%(refname)', 'refs/heads/'], {
      cwd: fx.bareDir,
      encoding: 'utf8',
      windowsHide: true
    });
    assert.doesNotMatch(refs, new RegExp(`refs/heads/${branch}`));
  } finally {
    fx.cleanup();
  }
});

test('non-fast-forward push fails safely without --force and preserves remote branch', () => {
  const fx = createFixtureWithBareRemote();
  try {
    const branch = 'codex/diverged-branch';
    // Push a different commit to the target branch first.
    execFileSync('git', ['checkout', '-q', '-b', branch], { cwd: fx.repoDir, windowsHide: true });
    fs.writeFileSync(path.join(fx.repoDir, 'lib', 'calc.mjs'), 'export function addValue(a, b) {\n  return a * b;\n}\n', 'utf8');
    execFileSync('git', ['add', 'lib/calc.mjs'], { cwd: fx.repoDir, windowsHide: true });
    execFileSync('git', ['commit', '-q', '-m', 'diverged commit'], { cwd: fx.repoDir, windowsHide: true });
    execFileSync('git', ['push', '-q', 'origin', branch], { cwd: fx.repoDir, windowsHide: true });
    const divergedSha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: fx.repoDir, encoding: 'utf8', windowsHide: true }).trim();
    execFileSync('git', ['checkout', '-q', 'main'], { cwd: fx.repoDir, windowsHide: true });

    const requestId = 'cline-pub-nff-01';
    const res = runIsolatedClinePublish({
      repoRoot: fx.repoDir,
      remoteUrl: fx.bareDir,
      request: {
        schema: ISOLATED_PUBLISH_SCHEMA,
        requestId,
        sourceRepository: 'ansqhd5774-Choi/zgmini',
        sourceSha: fx.head,
        targetBranch: branch,
        commitMessage: 'fix: should not force-push over diverged branch',
        allowedFiles: ['lib/calc.mjs'],
        testFiles: ['tests/calc.test.mjs'],
        proposal: {
          schema: 'ZGMINI_CLINE_PATCH_V2',
          requestId,
          sourceSha: fx.head,
          changes: [{
            path: 'lib/calc.mjs',
            beforeSha256: sha256(fx.libContent),
            edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }]
          }]
        }
      }
    });

    assert.equal(res.status, 'FAIL');
    assert.equal(res.code, 'ISOLATED_PUSH_FAILED');
    assert.equal(res.pushed, false);
    assert.match(res.commitSha, /^[0-9a-f]{40}$/);
    assert.equal(res.developmentStages.commitOrPr, 'PUSH_FAILED');
    assert.equal(res.cleanupVerified, true);

    const remoteAfter = execFileSync('git', ['rev-parse', `refs/heads/${branch}`], {
      cwd: fx.bareDir,
      encoding: 'utf8',
      windowsHide: true
    }).trim();
    assert.equal(remoteAfter, divergedSha);
  } finally {
    fx.cleanup();
  }
});

test('fail-closed validation rejects bad commitMessage, unsafe branches, traversal, and hash mismatch', () => {
  const base = {
    schema: ISOLATED_PUBLISH_SCHEMA,
    requestId: 'cline-pub-val-01',
    sourceRepository: 'ansqhd5774-Choi/zgmini',
    sourceSha: 'a'.repeat(40),
    targetBranch: 'codex/valid-branch',
    commitMessage: 'fix: valid message',
    allowedFiles: ['lib/calc.mjs'],
    testFiles: ['tests/calc.test.mjs'],
    proposal: { schema: 'ZGMINI_CLINE_PATCH_V2', requestId: 'cline-pub-val-01', sourceSha: 'a'.repeat(40), changes: [] }
  };

  assert.equal(validateIsolatedPublishRequest(base).status, 'REQUEST_VALID');
  assert.equal(validateIsolatedPublishRequest({ ...base, targetBranch: 'main' }).code, 'MAIN_BRANCH_DENIED');
  assert.equal(validateIsolatedPublishRequest({ ...base, commitMessage: 'bad' }).code, 'INVALID_COMMIT_MESSAGE');
  assert.equal(validateIsolatedPublishRequest({ ...base, commitMessage: 'line1\nline2' }).code, 'INVALID_COMMIT_MESSAGE');
  assert.equal(validateIsolatedPublishRequest({ ...base, allowedFiles: ['../secret.mjs'] }).code, 'INVALID_ALLOWED_FILES');
  assert.equal(validateIsolatedPublishRequest({ ...base, testFiles: ['lib/calc.mjs'] }).code, 'UNAPPROVED_TEST_FILE');

  const fx = createFixtureWithBareRemote();
  try {
    const mismatch = runIsolatedClinePublish({
      repoRoot: fx.repoDir,
      remoteUrl: fx.bareDir,
      request: {
        ...base,
        sourceSha: fx.head,
        proposal: {
          schema: 'ZGMINI_CLINE_PATCH_V2',
          requestId: base.requestId,
          sourceSha: fx.head,
          changes: [{
            path: 'lib/calc.mjs',
            beforeSha256: '0'.repeat(64),
            edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }]
          }]
        }
      }
    });
    assert.equal(mismatch.status, 'REJECTED');
    assert.equal(mismatch.code, 'PATCH_PREIMAGE_MISMATCH');
    assert.equal(mismatch.pushed, false);
    assert.equal(mismatch.cleanupVerified, true);
  } finally {
    fx.cleanup();
  }
});

test('E2E validateRequest, runOperation, and publicPcReportProjection complete cleanly', async () => {
  const fx = createFixtureWithBareRemote();
  const wsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-cline-pub-ws-'));
  try {
    const requestId = 'cline-pub-e2e-01';
    const raw = {
      schema: 'ZGMINI_PC_JOB_V1',
      requestId,
      chatId: 'chat-pub-e2e-01',
      operation: 'cline-development-isolated-publish',
      sourceRepository: 'ansqhd5774-Choi/zgmini',
      sourceBranch: 'feat/e2e-calc-add',
      sourceSha: fx.head,
      commitMessage: 'feat: addValue sums numbers via isolated publish',
      allowedFiles: ['lib/calc.mjs'],
      testFiles: ['tests/calc.test.mjs'],
      proposal: {
        schema: 'ZGMINI_CLINE_PATCH_V2',
        requestId,
        sourceSha: fx.head,
        changes: [{
          path: 'lib/calc.mjs',
          beforeSha256: sha256(fx.libContent),
          edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }]
        }]
      }
    };

    const policy = makePolicy();
    const validated = validateRequest(raw, policy);
    assert.equal(validated.operation, 'cline-development-isolated-publish');

    const result = await runOperation(validated, {
      workspace: wsDir,
      dataRoot: wsDir,
      policy,
      host: { controllerSourceSha: 'b'.repeat(40), dataRoot: wsDir },
      isolatedRepoRoot: fx.repoDir,
      isolatedPublishOptions: { remoteUrl: fx.bareDir }
    });

    assert.equal(result.status, 'PASS');
    assert.equal(result.pushed, true);
    assert.equal(result.developmentStages.commitOrPr, 'BRANCH_PUSHED');

    const projected = publicPcReportProjection({
      schema: 'ZGMINI_PC_RESULT_V1',
      jobId: 'run-1-1-seat-1',
      requestId,
      startedAt: '2026-12-22T00:00:00.000Z',
      finishedAt: '2026-12-22T00:00:05.000Z',
      controlRepository: policy.controlRepository,
      controlSourceSha: 'b'.repeat(40),
      sourceRepository: policy.sourceRepository,
      requestedSourceSha: fx.head,
      sourceBranch: raw.sourceBranch,
      operation: raw.operation,
      seat: 1,
      status: result.status,
      code: result.code,
      result
    });
    assert.equal(projected.returnContract.status, 'COMPLETE');
    assert.equal(projected.result.pushed, true);
    assert.equal(projected.result.commitSha, result.commitSha);
    assert.equal(projected.result.developmentStages.commitOrPr, 'BRANCH_PUSHED');
  } finally {
    fs.rmSync(wsDir, { recursive: true, force: true });
    fx.cleanup();
  }
});

test('empty workspace clones approved remote branch/SHA, pushes only on PASS, and rejects mismatch (#8266)', async () => {
  const fx = createFixtureWithBareRemote();
  const emptyWs = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-cline-pub-empty-'));
  try {
    execFileSync('git', ['checkout', '-q', '-b', 'codex/remote-pub-r1'], { cwd: fx.repoDir, windowsHide: true });
    const branchLib = 'export function addValue(a, b) {\n  return a - b; // pub\n}\n';
    fs.writeFileSync(path.join(fx.repoDir, 'lib', 'calc.mjs'), branchLib, 'utf8');
    execFileSync('git', ['add', 'lib/calc.mjs'], { cwd: fx.repoDir, windowsHide: true });
    execFileSync('git', ['commit', '-q', '-m', 'branch base'], { cwd: fx.repoDir, windowsHide: true });
    execFileSync('git', ['push', '-q', 'origin', 'codex/remote-pub-r1'], { cwd: fx.repoDir, windowsHide: true });
    const branchHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: fx.repoDir, encoding: 'utf8', windowsHide: true }).trim();

    const policy = makePolicy();
    const requestId = 'cline-pub-rem-01';
    const validated = validateRequest({
      schema: 'ZGMINI_PC_JOB_V1',
      requestId,
      chatId: 'chat-pub-rem-01',
      operation: 'cline-development-isolated-publish',
      sourceRepository: 'ansqhd5774-Choi/zgmini',
      sourceBranch: 'codex/remote-pub-r1',
      sourceSha: branchHead,
      commitMessage: 'fix: publish via empty workspace remote clone',
      allowedFiles: ['lib/calc.mjs'],
      testFiles: ['tests/calc.test.mjs'],
      proposal: {
        schema: 'ZGMINI_CLINE_PATCH_V2',
        requestId,
        sourceSha: branchHead,
        changes: [{
          path: 'lib/calc.mjs',
          beforeSha256: sha256(branchLib),
          edits: [{ oldText: 'return a - b; // pub', newText: 'return a + b;' }]
        }]
      }
    }, policy);

    const res = await runOperation(validated, {
      workspace: emptyWs,
      dataRoot: emptyWs,
      policy,
      host: { controllerSourceSha: 'b'.repeat(40), dataRoot: emptyWs },
      isolatedPublishOptions: { remoteUrl: fx.bareDir }
    });
    assert.equal(res.status, 'PASS');
    assert.equal(res.pushed, true);
    assert.equal(res.cleanupVerified, true);
    assert.equal(res.operationalWrites, 0);
    const remoteAfter = execFileSync('git', ['rev-parse', 'refs/heads/codex/remote-pub-r1'], {
      cwd: fx.bareDir,
      encoding: 'utf8',
      windowsHide: true
    }).trim();
    assert.equal(remoteAfter, res.commitSha);
    assert.notEqual(remoteAfter, branchHead);

    // Mismatch: commit not reachable from orphan branch must reject without pushing
    execFileSync('git', ['checkout', '-q', '--orphan', 'codex/pub-orphan'], { cwd: fx.repoDir, windowsHide: true });
    execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'orphan'], { cwd: fx.repoDir, windowsHide: true });
    execFileSync('git', ['push', '-q', 'origin', 'codex/pub-orphan'], { cwd: fx.repoDir, windowsHide: true });
    const orphanBefore = execFileSync('git', ['rev-parse', 'refs/heads/codex/pub-orphan'], {
      cwd: fx.bareDir,
      encoding: 'utf8',
      windowsHide: true
    }).trim();

    const mismatch = runIsolatedClinePublish({
      repoRoot: emptyWs,
      remoteUrl: fx.bareDir,
      request: {
        schema: ISOLATED_PUBLISH_SCHEMA,
        requestId: 'cline-pub-rem-02',
        sourceRepository: 'ansqhd5774-Choi/zgmini',
        sourceSha: fx.head,
        targetBranch: 'codex/pub-orphan',
        commitMessage: 'fix: should reject branch mismatch',
        allowedFiles: ['lib/calc.mjs'],
        testFiles: ['tests/calc.test.mjs'],
        proposal: {
          schema: 'ZGMINI_CLINE_PATCH_V2',
          requestId: 'cline-pub-rem-02',
          sourceSha: fx.head,
          changes: [{ path: 'lib/calc.mjs', beforeSha256: sha256(fx.libContent), edits: [{ oldText: 'return a - b;', newText: 'return a + b;' }] }]
        }
      }
    });
    assert.equal(mismatch.status, 'REJECTED');
    assert.equal(mismatch.code, 'REMOTE_BRANCH_SHA_MISMATCH');
    assert.equal(mismatch.pushed, false);
    assert.equal(mismatch.cleanupVerified, true);
    const orphanAfter = execFileSync('git', ['rev-parse', 'refs/heads/codex/pub-orphan'], {
      cwd: fx.bareDir,
      encoding: 'utf8',
      windowsHide: true
    }).trim();
    assert.equal(orphanAfter, orphanBefore);
  } finally {
    fs.rmSync(emptyWs, { recursive: true, force: true });
    fx.cleanup();
  }
});
