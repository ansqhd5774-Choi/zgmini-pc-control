import test from 'node:test';
import assert from 'node:assert/strict';
import { saveSurveyFileCAS } from '../controller/survey-index-github-io.mjs';
import { createSurveyCheckpoint, advanceSurveyCheckpoint } from '../controller/survey-index-checkpoint.mjs';

const repo = 'ansqhd5774-Choi/zgmini-pc-control';
const branch = 'codex/survey-index-test';
const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const C = 'c'.repeat(40);
const initialContent = '{"version":1}';
const nextContent = '{"version":2}';

function fixture(overrides = {}) {
  const state = { current: { sha: A, content: initialContent }, writes: 0, reads: 0, heads: 0 };
  const ports = {
    repository: repo,
    path: 'docs/operations/survey-index-test.json',
    branch,
    expectedBlobSha: A,
    content: nextContent,
    readFile: async () => {
      if (overrides.readFile) return overrides.readFile(state);
      state.reads++;
      return { ...state.current };
    },
    writeFile: async input => {
      if (overrides.writeFile) return overrides.writeFile(state, input);
      state.writes++;
      assert.equal(input.sha, A);
      state.current = { sha: B, content: nextContent };
      return { commit_sha: C, content_sha: B };
    },
    readHead: async () => {
      if (overrides.readHead) return overrides.readHead(state);
      state.heads++;
      return { sha: C };
    },
  };
  return { state, ports };
}

test('writes once with the observed blob SHA and verifies exact remote readback', async () => {
  const { state, ports } = fixture();
  const result = await saveSurveyFileCAS(ports);
  assert.equal(result.status, 'WRITTEN_VERIFIED');
  assert.equal(result.blobSha, B);
  assert.equal(result.commitSha, C);
  assert.equal(state.writes, 1);
  assert.equal(state.reads, 2);
});

test('an already-present exact payload is a no-op even when the supplied baseline is stale', async () => {
  const { state, ports } = fixture();
  state.current = { sha: B, content: nextContent };
  const result = await saveSurveyFileCAS(ports);
  assert.equal(result.status, 'ALREADY_PRESENT');
  assert.equal(result.blobSha, B);
  assert.equal(result.branchHeadSha, C);
  assert.equal(state.writes, 0);
  assert.equal(state.reads, 1);
  assert.equal(state.heads, 1);
});

test('rejects a stale pre-write SHA without issuing a write', async () => {
  const { state, ports } = fixture();
  state.current = { sha: B, content: 'concurrent update' };
  await assert.rejects(saveSurveyFileCAS(ports), error => error.code === 'SURVEY_SAVE_CAS_MISMATCH');
  assert.equal(state.writes, 0);
});

test('a lost write response is recovered only after exact content readback and branch-head read', async () => {
  const { state, ports } = fixture({
    writeFile: async s => {
      s.writes++;
      s.current = { sha: B, content: nextContent };
      throw Object.assign(new Error('response lost'), { code: 'NETWORK_RESET' });
    },
  });
  const result = await saveSurveyFileCAS(ports);
  assert.equal(result.status, 'WRITE_RESPONSE_LOST_RECOVERED');
  assert.equal(result.blobSha, B);
  assert.equal(result.branchHeadSha, C);
  assert.equal(result.commitSha, null);
  assert.equal(state.writes, 1);
  assert.equal(state.heads, 1);
});

test('does not retry when a write response is lost and the original bytes remain', async () => {
  const { state, ports } = fixture({
    writeFile: async s => {
      s.writes++;
      throw new Error('response lost before commit');
    },
  });
  await assert.rejects(saveSurveyFileCAS(ports), error => error.code === 'SURVEY_SAVE_WRITE_NOT_OBSERVED');
  assert.equal(state.writes, 1);
});

test('a concurrent remote change after a failed write is reported as conflict, not retried', async () => {
  const { state, ports } = fixture({
    writeFile: async s => {
      s.writes++;
      s.current = { sha: C, content: 'other writer' };
      throw new Error('conflict');
    },
  });
  await assert.rejects(saveSurveyFileCAS(ports), error => error.code === 'SURVEY_SAVE_CONCURRENT_WRITE_CONFLICT');
  assert.equal(state.writes, 1);
});

test('a successful write with a stale or altered readback is rejected', async () => {
  const { state, ports } = fixture({
    writeFile: async s => {
      s.writes++;
      s.current = { sha: B, content: 'unexpected bytes' };
      return { commit_sha: C, content_sha: B };
    },
  });
  await assert.rejects(saveSurveyFileCAS(ports), error => error.code === 'SURVEY_SAVE_READBACK_CONFLICT');
});

test('a readback SHA must match the GitHub write receipt', async () => {
  const { ports } = fixture({
    readFile: async s => {
      s.reads++;
      return s.reads === 1
        ? { sha: A, content: initialContent }
        : { sha: C, content: nextContent };
    },
  });
  await assert.rejects(saveSurveyFileCAS(ports), error => error.code === 'SURVEY_SAVE_READBACK_SHA_MISMATCH');
});

test('a malformed write receipt is recoverable only with exact readback and a valid branch head', async () => {
  const { state, ports } = fixture({
    writeFile: async s => {
      s.writes++;
      s.current = { sha: B, content: nextContent };
      return { commit_sha: 'invalid', content_sha: B };
    },
  });
  const result = await saveSurveyFileCAS(ports);
  assert.equal(result.status, 'WRITE_RECEIPT_RECOVERED');
  assert.equal(result.branchHeadSha, C);
  assert.equal(state.heads, 1);
});

test('a failed readback never authorizes a second write', async () => {
  const { state, ports } = fixture({
    readFile: async s => {
      s.reads++;
      if (s.reads === 2) throw new Error('readback outage');
      return { sha: A, content: initialContent };
    },
  });
  await assert.rejects(saveSurveyFileCAS(ports), error => error.code === 'SURVEY_SAVE_READBACK_FAILED');
  assert.equal(state.writes, 1);
});

test('rejects unsupported repositories, traversal paths and non-task branches before I/O', async () => {
  const { ports, state } = fixture();
  await assert.rejects(saveSurveyFileCAS({ ...ports, repository: 'someone/else' }),
    error => error.code === 'SURVEY_SAVE_REPOSITORY_UNSUPPORTED');
  await assert.rejects(saveSurveyFileCAS({ ...ports, path: '../outside.json' }),
    error => error.code === 'SURVEY_SAVE_PATH_INVALID');
  await assert.rejects(saveSurveyFileCAS({ ...ports, branch: 'main' }),
    error => error.code === 'SURVEY_SAVE_BRANCH_INVALID');
  assert.equal(state.reads, 0);
  assert.equal(state.writes, 0);
});


test('unchanged exact payload returns branch head for ledger-only checkpoint advancement', async () => {
  const { state, ports } = fixture();
  state.current = { sha: A, content: nextContent };
  const result = await saveSurveyFileCAS(ports);
  assert.equal(result.status, 'ALREADY_PRESENT');
  assert.equal(result.blobSha, A);
  assert.equal(result.branchHeadSha, C);
  assert.equal(state.writes, 0);
  assert.equal(state.heads, 1);
});

test('stale exact replay fails closed when branch-head recovery is unavailable', async () => {
  const { state, ports } = fixture();
  state.current = { sha: B, content: nextContent };
  await assert.rejects(
    saveSurveyFileCAS({ ...ports, readHead: undefined }),
    error => error.code === 'SURVEY_SAVE_REPLAY_HEAD_REQUIRED',
  );
  assert.equal(state.writes, 0);
});

test('exact replay recovers checkpoint advancement after an index write precedes interruption', async () => {
  const { state, ports } = fixture();
  state.current = { sha: B, content: nextContent };
  const saved = await saveSurveyFileCAS(ports);
  assert.equal(saved.status, 'ALREADY_PRESENT');
  assert.equal(saved.blobSha, B);
  assert.equal(saved.branchHeadSha, C);

  const ledger = {
    batch: 76,
    path: 'docs/operations/shared-skill-new-paths-batch76-6869.md',
    blobSha: 'c'.repeat(40),
    sourceCommit: C,
  };
  const checkpoint = createSurveyCheckpoint({
    branch,
    sourceBaseCommit: C,
    baselineIndexShas: { controller: A, product: B },
    ledgerManifest: [ledger],
    indexBlobSha: A,
  });
  const resumed = advanceSurveyCheckpoint(checkpoint, {
    sequence: 0,
    batch: ledger.batch,
    path: ledger.path,
    blobSha: ledger.blobSha,
    status: 'VERIFIED',
    unresolvedCount: 0,
    partial: false,
    previousIndexBlobSha: A,
    readbackIndexBlobSha: saved.blobSha,
    parentHeadSha: saved.branchHeadSha,
  });
  assert.equal(resumed.status, 'COMPLETE');
  assert.equal(resumed.indexBlobSha, B);
  assert.equal(resumed.completedLedgers.length, 1);
  assert.equal(resumed.completedLedgers[0].parentHeadSha, C);
  assert.equal(state.writes, 0);
});
