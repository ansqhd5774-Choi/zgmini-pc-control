const SHA40 = /^[a-f0-9]{40}$/;
const REPOSITORIES = new Set([
  'ansqhd5774-Choi/zgmini-pc-control',
  'ansqhd5774-Choi/zgmini',
]);

const fail = code => Object.assign(new Error(code), { code });

function validateTarget({ repository, path, branch, expectedBlobSha, content, readFile, writeFile }) {
  if (!REPOSITORIES.has(repository)) throw fail('SURVEY_SAVE_REPOSITORY_UNSUPPORTED');
  if (typeof path !== 'string' || path.length === 0 || path.length > 512 ||
      path.startsWith('/') || path.includes('\\') || path.includes('\0') ||
      path.split('/').some(part => !part || part === '.' || part === '..')) {
    throw fail('SURVEY_SAVE_PATH_INVALID');
  }
  if (typeof branch !== 'string' || !branch.startsWith('codex/') ||
      branch.length > 255 || branch.includes('..') || /[\\\\\s~^:?*\[]/.test(branch)) {
    throw fail('SURVEY_SAVE_BRANCH_INVALID');
  }
  if (typeof expectedBlobSha !== 'string' || !SHA40.test(expectedBlobSha)) {
    throw fail('SURVEY_SAVE_EXPECTED_SHA_INVALID');
  }
  if (typeof content !== 'string' || content.length === 0) {
    throw fail('SURVEY_SAVE_CONTENT_INVALID');
  }
  if (typeof readFile !== 'function' || typeof writeFile !== 'function') {
    throw fail('SURVEY_SAVE_PORTS_REQUIRED');
  }
}

function validateRead(value, code) {
  if (!value || typeof value !== 'object' ||
      typeof value.content !== 'string' ||
      typeof value.sha !== 'string' || !SHA40.test(value.sha)) {
    throw fail(code);
  }
  return value;
}

async function readTarget(readFile, target, failureCode) {
  try {
    return validateRead(
      await readFile({ repository: target.repository, path: target.path, ref: target.branch }),
      failureCode,
    );
  } catch (error) {
    if (error?.code === failureCode) throw error;
    throw fail(failureCode);
  }
}

async function recoverLostWrite(target, readFile, readHead, expectedBlobSha, content) {
  const current = await readTarget(readFile, target, 'SURVEY_SAVE_RECOVERY_READ_FAILED');
  if (current.content !== content) {
    if (current.sha !== expectedBlobSha) throw fail('SURVEY_SAVE_CONCURRENT_WRITE_CONFLICT');
    throw fail('SURVEY_SAVE_WRITE_NOT_OBSERVED');
  }
  if (typeof readHead !== 'function') {
    throw fail('SURVEY_SAVE_RESPONSE_LOST_HEAD_READ_REQUIRED');
  }
  let head;
  try {
    const result = await readHead({ repository: target.repository, branch: target.branch });
    head = typeof result === 'string' ? result : result?.sha;
  } catch {
    throw fail('SURVEY_SAVE_RESPONSE_LOST_HEAD_READ_FAILED');
  }
  if (typeof head !== 'string' || !SHA40.test(head)) {
    throw fail('SURVEY_SAVE_RESPONSE_LOST_HEAD_INVALID');
  }
  return {
    status: 'WRITE_RESPONSE_LOST_RECOVERED',
    repository: target.repository,
    path: target.path,
    branch: target.branch,
    blobSha: current.sha,
    branchHeadSha: head,
    commitSha: null,
  };
}

/**
 * Save an existing survey artifact through injected GitHub Contents API ports.
 *
 * readFile({repository, path, ref}) must return {sha, content}.
 * writeFile({repository, path, branch, content, sha}) must return
 * {commit_sha, content_sha}; sha is the expected current blob SHA.
 * readHead({repository, branch}) is required only when a write response is
 * lost or malformed and an exact content readback proves the write landed.
 *
 * This function never retries a write. It resolves ambiguous outcomes by
 * reading the remote file and branch head before allowing a checkpoint caller
 * to continue.
 */
export async function saveSurveyFileCAS({
  repository,
  path,
  branch,
  expectedBlobSha,
  content,
  readFile,
  writeFile,
  readHead,
} = {}) {
  const target = { repository, path, branch, expectedBlobSha, content, readFile, writeFile };
  validateTarget(target);

  const before = await readTarget(readFile, target, 'SURVEY_SAVE_PRE_READ_FAILED');
  if (before.content === content) {
    let branchHeadSha = null;
    // If the exact payload exists under a different blob SHA, a previous
    // write may have landed before its checkpoint update. Expose the current
    // branch head so the caller can reconcile that interrupted transition.
    if (before.sha !== expectedBlobSha) {
      if (typeof readHead !== 'function') throw fail('SURVEY_SAVE_REPLAY_HEAD_REQUIRED');
      try {
        const result = await readHead({ repository, branch });
        branchHeadSha = typeof result === 'string' ? result : result?.sha;
      } catch {
        throw fail('SURVEY_SAVE_REPLAY_HEAD_FAILED');
      }
      if (typeof branchHeadSha !== 'string' || !SHA40.test(branchHeadSha)) {
        throw fail('SURVEY_SAVE_REPLAY_HEAD_INVALID');
      }
    }
    return {
      status: 'ALREADY_PRESENT',
      repository,
      path,
      branch,
      blobSha: before.sha,
      branchHeadSha,
      commitSha: null,
    };
  }
  if (before.sha !== expectedBlobSha) throw fail('SURVEY_SAVE_CAS_MISMATCH');

  let receipt;
  try {
    receipt = await writeFile({
      repository,
      path,
      branch,
      content,
      sha: expectedBlobSha,
    });
  } catch {
    return recoverLostWrite(target, readFile, readHead, expectedBlobSha, content);
  }

  const receiptValid = receipt && typeof receipt === 'object' &&
    typeof receipt.commit_sha === 'string' && SHA40.test(receipt.commit_sha) &&
    typeof receipt.content_sha === 'string' && SHA40.test(receipt.content_sha);

  let after;
  try {
    after = await readTarget(readFile, target, 'SURVEY_SAVE_READBACK_FAILED');
  } catch (error) {
    throw error;
  }

  if (after.content !== content) {
    if (after.sha !== expectedBlobSha) throw fail('SURVEY_SAVE_READBACK_CONFLICT');
    throw fail('SURVEY_SAVE_READBACK_MISMATCH');
  }

  if (!receiptValid) {
    if (typeof readHead !== 'function') throw fail('SURVEY_SAVE_WRITE_RECEIPT_INVALID');
    let head;
    try {
      const result = await readHead({ repository, branch });
      head = typeof result === 'string' ? result : result?.sha;
    } catch {
      throw fail('SURVEY_SAVE_RECEIPT_RECOVERY_HEAD_FAILED');
    }
    if (typeof head !== 'string' || !SHA40.test(head)) {
      throw fail('SURVEY_SAVE_RECEIPT_RECOVERY_HEAD_INVALID');
    }
    return {
      status: 'WRITE_RECEIPT_RECOVERED',
      repository,
      path,
      branch,
      blobSha: after.sha,
      branchHeadSha: head,
      commitSha: null,
    };
  }

  if (after.sha !== receipt.content_sha) throw fail('SURVEY_SAVE_READBACK_SHA_MISMATCH');

  return {
    status: 'WRITTEN_VERIFIED',
    repository,
    path,
    branch,
    blobSha: after.sha,
    branchHeadSha: receipt.commit_sha,
    commitSha: receipt.commit_sha,
  };
}
