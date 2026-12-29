import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPreimageAndEffectManifests,
  formatMarkdownReport,
  gitBlobSha1,
  parseFileSpecs,
  sha256Bytes,
  verifyPair,
} from '../tools/deterministic-sha256-and-manifest.mjs';
import { validatePreimageApproval } from '../controller/preimage-manifest-contract.mjs';

const SRC = '890ad4173777c15200d6f238175c2d97130f0a93';
const EXEC = 'd0aeaa53345c37cdb6b8ad208e908945ac427a2a';
const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

test('sha256Bytes and gitBlobSha1 match known vectors and distinguish LF vs CRLF', () => {
  const abc = Buffer.from('abc', 'utf8');
  assert.equal(sha256Bytes(abc), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(gitBlobSha1(abc), 'f2ba8f84ab5c1bce84a7b441cb1959cfc7093b7f');

  const lf = Buffer.from('line1\nline2\n', 'utf8');
  const crlf = Buffer.from('line1\r\nline2\r\n', 'utf8');
  assert.notEqual(sha256Bytes(lf), sha256Bytes(crlf));
});

test('verifyPair returns PASS on exact match and FAIL on mismatch', () => {
  const a = Buffer.from('hello\n', 'utf8');
  const b = Buffer.from('hello\n', 'utf8');
  const c = Buffer.from('hello\r\n', 'utf8');

  const ok = verifyPair({ label: 'lib/a.mjs', sourceBytes: a, targetBytes: b, expectedSha256: sha256Bytes(a) });
  assert.equal(ok.status, 'PASS');
  assert.equal(ok.checks.sourceMatchesTarget, true);
  assert.equal(ok.checks.sourceMatchesExpected, true);
  assert.match(formatMarkdownReport(ok), /PASS/);

  const badTarget = verifyPair({ label: 'lib/a.mjs', sourceBytes: a, targetBytes: c });
  assert.equal(badTarget.status, 'FAIL');
  assert.deepEqual(badTarget.reasons, ['SOURCE_TARGET_SHA256_MISMATCH']);

  const badExpected = verifyPair({ label: 'lib/a.mjs', sourceBytes: a, expectedSha256: '0'.repeat(64) });
  assert.equal(badExpected.status, 'FAIL');
  assert.deepEqual(badExpected.reasons, ['SOURCE_EXPECTED_SHA256_MISMATCH']);
});

test('parseFileSpecs accepts safe paths including scripts/research and rejects unsafe ones', () => {
  const parsed = parseFileSpecs('lib/market-score/rate-r3.mjs:M,scripts/research/company-v4-targeted.mjs:A');
  assert.deepEqual(parsed, [
    { path: 'lib/market-score/rate-r3.mjs', change: 'M' },
    { path: 'scripts/research/company-v4-targeted.mjs', change: 'A' },
  ]);
  assert.throws(() => parseFileSpecs('.env:M'), /UNSAFE_PREIMAGE_PATH/);
  assert.throws(() => parseFileSpecs('scripts/other/foo.mjs:M'), /UNSAFE_PREIMAGE_PATH/);
  assert.throws(() => parseFileSpecs('lib/../secret.mjs:M'), /UNSAFE_PREIMAGE_PATH/);
  assert.throws(() => parseFileSpecs('lib/a.mjs:M,lib/A.mjs:M'), /DUPLICATE_PATH/);
});

test('buildPreimageAndEffectManifests produces contract-valid manifests and UUIDv4 requests', () => {
  const bundle = buildPreimageAndEffectManifests({
    sourceRepository: 'ansqhd5774-Choi/zgmini',
    candidateSourceSha: SRC,
    slug: 'rates-2914-test',
    files: [
      { path: 'lib/market-score/rate-r3.mjs', change: 'M', bytes: 100, afterSha256: '1'.repeat(64) },
      { path: 'scripts/research/company-v4-targeted.mjs', change: 'A', bytes: 200, afterSha256: '2'.repeat(64) },
    ],
    preimageIssueNumber: 8892,
    preimageExecutionSha: EXEC,
  });

  assert.equal(bundle.status, 'PASS');
  assert.equal(bundle.effect.ready, true);
  assert.equal(bundle.preimage.sha256, sha256Bytes(Buffer.from(bundle.preimage.json, 'utf8')));
  assert.equal(bundle.effect.sha256, sha256Bytes(Buffer.from(bundle.effect.json, 'utf8')));
  assert.match(bundle.requests.pcJob.requestId, UUID_RE);
  assert.match(bundle.requests.pcJob.chatId, UUID_RE);
  assert.match(bundle.requests.pcWriterSourceInstall.requestId, UUID_RE);
  assert.match(bundle.requests.pcWriterSourceInstall.chatId, UUID_RE);

  const validated = validatePreimageApproval(Buffer.from(bundle.preimage.json, 'utf8'), {
    expectedSha256: bundle.preimage.sha256,
    manifestPath: bundle.preimage.path,
  });
  assert.equal(validated.files.length, 2);

  const md = formatMarkdownReport(bundle);
  assert.match(md, /preimageManifestSha256/);
  assert.match(md, /effectSha256/);
  assert.match(md, /pc-writer-source-install/);
});
