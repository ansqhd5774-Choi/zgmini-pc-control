import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  independentResearchBootstrap,
  normalizeResearchFailureDiagnostics,
  pollIndependentResearch,
  resolveRetainedResearchInput,
  deliverRetainedResearchResult,
  privateResearchRepository,
} from '../tools/independent-cas-operation-handlers.mjs';
import {
  projectIndependentResearchReceipt,
  deliverIndependentResearchReceipt,
} from '../tools/independent-cas-watchdog-runtime.mjs';
import {
  projectTechnicalEvidence as projectWatchdogTechnicalEvidence,
  normalizeTechnicalEnvelope as normalizeWatchdogTechnicalEnvelope,
} from '../tools/independent-cas-projection.mjs';
import {
  projectTechnicalEvidence as projectControllerTechnicalEvidence,
  normalizeTechnicalEnvelope as normalizeControllerTechnicalEnvelope,
} from '../controller/core-source-context.mjs';
import {
  authenticate as authenticateHost,
  createHostInventoryRequest,
  SCHEMA as HOST_SCHEMA,
  TITLE as HOST_TITLE,
} from '../tools/pc-host-inventory-readonly.mjs';

const SHA = 'a'.repeat(40);
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function runBootstrapCase(t, { entrySource, exportName = 'run', entry = 'case.mjs' }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-f01-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const sourceDir = path.join(dir, 'source');
  fs.mkdirSync(sourceDir, { recursive: true });
  fs.writeFileSync(path.join(sourceDir, entry), entrySource, 'utf8');

  const requestId = 'pc-f01-test-0001';
  const nonce = 'nonce-f01';
  const reqFile = path.join(dir, 'request.json');
  const outFile = path.join(dir, 'result.json');
  const bootstrapFile = path.join(dir, 'invoke.mjs');
  const dataRoot = path.join(dir, 'data');
  fs.mkdirSync(dataRoot, { recursive: true });

  fs.writeFileSync(reqFile, JSON.stringify({
    requestId,
    sourceSha: SHA,
    entry,
    exportName,
    args: [],
    packages: [],
    readPaths: [],
  }), 'utf8');
  fs.writeFileSync(bootstrapFile, independentResearchBootstrap, 'utf8');

  const res = spawnSync(process.execPath, [
    '--permission',
    `--allow-fs-read=${dir}`,
    `--allow-fs-write=${outFile}`,
    `--allow-fs-write=${outFile}.pending`,
    bootstrapFile,
    reqFile,
    outFile,
    dataRoot,
    nonce,
    '',
  ], { cwd: dir, encoding: 'utf8', timeout: 15000 });

  assert.ifError(res.error);
  assert.equal(res.status, 1, `expected exit 1, got ${res.status}: ${res.stderr}`);
  const bytes = fs.readFileSync(outFile);
  const rawResult = JSON.parse(bytes.toString('utf8'));
  assert.equal(rawResult.schema, 'ZGMINI_RESEARCH_PRIVATE_RESULT_V1');
  assert.equal(rawResult.status, 'FAILED');
  assert.equal(rawResult.requestId, requestId);
  assert.equal(rawResult.sourceSha, SHA);
  assert.equal(rawResult.nonce, nonce);

  const diag = normalizeResearchFailureDiagnostics(rawResult);
  const summary = {
    failureCode: diag.failureCode,
    diagnosticCode: diag.diagnosticCode,
    ...(diag.errorClass ? { errorClass: diag.errorClass } : {}),
    ...(diag.stage ? { stage: diag.stage } : {}),
    ...(diag.sourceLocation ? { sourceLocation: diag.sourceLocation } : {}),
    ...(diag.diagnosticMissingReason ? { diagnosticMissingReason: diag.diagnosticMissingReason } : {}),
    outcome: null,
    sourceSha: SHA,
    completed: false,
    checks: [],
    resultSha256: sha256(bytes),
    operationalWrites: 0,
    publicationAllowed: false,
  };
  const projected = projectIndependentResearchReceipt(summary);
  assert.ok(projected);
  return { rawResult, summary, projected, serialized: JSON.stringify(projected) };
}

const f01Cases = [
  { name: 'ReferenceError', src: 'export function run(){ return notDefinedSymbol; }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'ReferenceError', cls: 'ReferenceError', stage: 'FUNCTION_EXECUTE' },
  { name: 'SyntaxError (runtime)', src: 'export function run(){ throw new SyntaxError("bad"); }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'SyntaxError', cls: 'SyntaxError', stage: 'FUNCTION_EXECUTE' },
  { name: 'SyntaxError (import)', src: 'export export function run(){}', code: 'RESEARCH_IMPORT_FAILED', diag: 'SyntaxError', cls: 'SyntaxError', stage: 'IMPORT' },
  { name: 'TypeError', src: 'export function run(){ const x = null; return x.foo; }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'TypeError', cls: 'TypeError', stage: 'FUNCTION_EXECUTE' },
  { name: 'RangeError', src: 'export function run(){ return new Array(-1); }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'RangeError', cls: 'RangeError', stage: 'FUNCTION_EXECUTE' },
  { name: 'ENOENT', src: 'export function run(){ const e = new Error("secret path"); e.code = "ENOENT"; throw e; }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'ENOENT', cls: 'Error', stage: 'FUNCTION_EXECUTE' },
  { name: 'EACCES', src: 'export function run(){ const e = new Error("denied"); e.code = "EACCES"; throw e; }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'EACCES', cls: 'Error', stage: 'FUNCTION_EXECUTE' },
  { name: 'ERR_ACCESS_DENIED', src: 'export function run(){ const e = new Error("blocked"); e.code = "ERR_ACCESS_DENIED"; throw e; }', code: 'ERR_ACCESS_DENIED', diag: 'ERR_ACCESS_DENIED', cls: 'Error', stage: 'FUNCTION_EXECUTE' },
  { name: 'Custom uppercase code', src: 'export function run(){ const e = new Error("raw"); e.code = "CUSTOM_FAIL_CODE"; throw e; }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'CUSTOM_FAIL_CODE', cls: 'Error', stage: 'FUNCTION_EXECUTE' },
  { name: 'String throw (no leak)', src: 'export function run(){ throw "sk-secret-token-value"; }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'NonErrorThrow', cls: 'NonErrorThrow', stage: 'FUNCTION_EXECUTE', forbid: /sk-secret-token-value/ },
  { name: 'Null throw', src: 'export function run(){ throw null; }', code: 'RESEARCH_FUNCTION_FAILED', diag: 'NullThrow', cls: 'NullThrow', stage: 'FUNCTION_EXECUTE' },
  { name: 'Missing export', src: 'export function other(){ return 1; }', exportName: 'run', code: 'RESEARCH_EXPORT_NOT_FOUND', diag: 'RESEARCH_EXPORT_NOT_FOUND', cls: 'Error', stage: 'EXPORT_CHECK' },
  { name: 'BigInt serialization failure', src: 'export function run(){ return 123n; }', code: 'RESEARCH_SERIALIZATION_FAILED', diag: 'TypeError', cls: 'TypeError', stage: 'RESULT_SERIALIZE' },
];

for (const c of f01Cases) {
  test(`F01/F02 bootstrap -> summary -> projection preserves ${c.name}`, (t) => {
    const out = runBootstrapCase(t, { entrySource: c.src, exportName: c.exportName ?? 'run' });
    assert.equal(out.rawResult.code, c.code);
    assert.equal(out.rawResult.diagnosticCode, c.diag);
    assert.equal(out.rawResult.errorClass, c.cls);
    assert.equal(out.rawResult.stage, c.stage);

    assert.equal(out.summary.failureCode, c.code);
    assert.equal(out.summary.diagnosticCode, c.diag);
    assert.equal(out.summary.errorClass, c.cls);
    assert.equal(out.summary.stage, c.stage);

    assert.equal(out.projected.failureCode, c.code);
    assert.equal(out.projected.diagnosticCode, c.diag);
    assert.equal(out.projected.errorClass, c.cls);
    assert.equal(out.projected.stage, c.stage);
    assert.equal(out.projected.diagnosticMissingReason, undefined);
    if (c.forbid) {
      assert.doesNotMatch(JSON.stringify(out.rawResult), c.forbid);
      assert.doesNotMatch(out.serialized, c.forbid);
    }
  });
}

test('F03 separates transportStatus and diagnosticStatus identically in both projection modules', () => {
  const missingDiagPayload = { status: 'FAIL', code: 'RESEARCH_FUNCTION_FAILED', diagnosticCode: null };
  const completeDiagPayload = { status: 'FAIL', code: 'RESEARCH_FUNCTION_FAILED', diagnosticCode: 'ReferenceError', stage: 'FUNCTION_EXECUTE' };
  const passPayload = { status: 'PASS', code: 'RESEARCH_COMPLETED' };

  for (const [label, project, normalize] of [
    ['watchdog', projectWatchdogTechnicalEvidence, normalizeWatchdogTechnicalEnvelope],
    ['controller', projectControllerTechnicalEvidence, normalizeControllerTechnicalEnvelope],
  ]) {
    const miss = project(missingDiagPayload);
    assert.equal(miss.value.status, 'FAIL', label);
    assert.equal(miss.returnContract.status, 'COMPLETE', label);
    assert.equal(miss.returnContract.transportStatus, 'COMPLETE', label);
    assert.equal(miss.returnContract.diagnosticStatus, 'INCOMPLETE', label);
    assert.equal(miss.returnContract.diagnosticMissingReason, 'FAILURE_DIAGNOSTIC_MISSING', label);
    assert.ok(miss.returnContract.diagnosticMissingFields.includes('/diagnosticCode'), label);
    assert.equal(miss.returnContract.executionStatusUnchanged, true, label);

    const norm = normalize({ value: { status: 'FAIL', code: 'RESEARCH_FUNCTION_FAILED' }, returnContract: miss.returnContract });
    assert.equal(norm.returnContract.diagnosticStatus, 'INCOMPLETE', label);
    assert.equal(norm.returnContract.diagnosticMissingReason, 'FAILURE_DIAGNOSTIC_MISSING', label);

    const ok = project(completeDiagPayload);
    assert.equal(ok.returnContract.diagnosticStatus, 'COMPLETE', label);
    assert.equal(ok.returnContract.diagnosticMissingReason, null, label);
    assert.deepEqual(ok.returnContract.diagnosticMissingFields, [], label);

    const pass = project(passPayload);
    assert.equal(pass.returnContract.diagnosticStatus, 'NOT_APPLICABLE', label);
    assert.equal(pass.returnContract.diagnosticMissingReason, null, label);
  }
});

test('F04 pollIndependentResearch records confirmed child exit without result.json instead of timeout UNKNOWN', async (t) => {
  const receipts = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-f04-receipts-'));
  const dataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-f04-data-'));
  t.after(() => {
    fs.rmSync(receipts, { recursive: true, force: true });
    fs.rmSync(dataRoot, { recursive: true, force: true });
  });

  const entryPath = 'scripts/research/sample.mjs';
  const entryContent = Buffer.from('export function run(){ return 1; }\n', 'utf8');
  const entrySha1 = createHash('sha1').update(Buffer.from('blob ' + entryContent.length + '\0')).update(entryContent).digest('hex');

  const req = {
    schema: 'ZGMINI_INDEPENDENT_RESEARCH_V1',
    requestId: 'pc-f04-exit-test-0001',
    sourceRepository: 'ansqhd5774-Choi/zgmini',
    sourceSha: SHA,
    entry: entryPath,
    exportName: 'run',
    args: [],
    packages: [],
    readPaths: [],
    checks: [],
    timeoutSeconds: 60,
  };
  const sourceCacheRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-f04-cache-'));
  t.after(() => fs.rmSync(sourceCacheRoot, { recursive: true, force: true }));
  const issue = { number: 8005, body: JSON.stringify(req) };
  const readJson = async (endpoint) => {
    if (endpoint === 'git/commits/' + SHA) return { sha: SHA, tree: { sha: 'b'.repeat(40) } };
    if (endpoint.startsWith('git/trees/')) return { sha: 'b'.repeat(40), truncated: false, tree: [{ path: entryPath, mode: '100644', type: 'blob', sha: entrySha1, size: entryContent.length }] };
    if (endpoint === 'git/blobs/' + entrySha1) return { sha: entrySha1, encoding: 'base64', content: entryContent.toString('base64') };
    throw new Error('UNEXPECTED_ENDPOINT:' + endpoint);
  };

  let fakeChild = null;
  const launch = () => {
    fakeChild = new EventEmitter();
    fakeChild.pid = 424242;
    fakeChild.unref = () => {};
    return fakeChild;
  };

  const first = await pollIndependentResearch(issue, {
    receipts,
    dataRoot,
    readJson,
    launch,
    sourceCacheRoot,
    freeMemory: () => 8 * 1024 * 1024 * 1024,
  });
  assert.equal(first.status, 'QUEUED');
  assert.equal(first.code, 'RESEARCH_RUNNING');

  // Simulate child crashing with exit code 137 before creating result.json.
  fakeChild.emit('exit', 137, null);

  const second = await pollIndependentResearch(issue, { receipts, dataRoot, readJson, launch });
  assert.equal(second.status, 'FAIL');
  assert.equal(second.code, 'RESEARCH_FUNCTION_FAILED');
  assert.equal(second.childExit.exitCode, 137);
  assert.equal(second.childExit.stage, 'CHILD_EXIT');
});

test('F05 failed research receipt is privately deliverable while blocked from $researchResult chaining', (t) => {
  const receipts = fs.mkdtempSync(path.join(os.tmpdir(), 'zgmini-f05-'));
  t.after(() => fs.rmSync(receipts, { recursive: true, force: true }));

  const artifact = {
    schema: 'ZGMINI_RESEARCH_PRIVATE_RESULT_V1',
    status: 'FAILED',
    requestId: 'pc-f05-fail-0001',
    sourceSha: SHA,
    nonce: 'bound-f05',
    code: 'RESEARCH_FUNCTION_FAILED',
    diagnosticCode: 'ReferenceError',
    errorClass: 'ReferenceError',
    stage: 'FUNCTION_EXECUTE',
  };
  const bytes = Buffer.from(JSON.stringify(artifact));
  const resultSha256 = sha256(bytes);
  const summary = {
    sourceSha: SHA,
    completed: false,
    failureCode: 'RESEARCH_FUNCTION_FAILED',
    diagnosticCode: 'ReferenceError',
    errorClass: 'ReferenceError',
    stage: 'FUNCTION_EXECUTE',
    resultSha256,
    checks: [],
  };
  fs.writeFileSync(path.join(receipts, 'research-result-77.json'), bytes);
  fs.writeFileSync(path.join(receipts, 'research-' + artifact.requestId + '.json'), JSON.stringify({
    schema: 'ZGMINI_RESEARCH_EXECUTION_V1',
    issueNumber: 77,
    requestId: artifact.requestId,
    sourceSha: SHA,
    nonce: artifact.nonce,
    terminal: { status: 'FAIL', code: 'RESEARCH_FUNCTION_FAILED', researchSummary: summary },
  }));

  // Downstream $researchResult chaining MUST continue rejecting FAILED artifacts.
  assert.throws(() => resolveRetainedResearchInput(receipts, {
    issueNumber: 77,
    requestId: artifact.requestId,
    sourceSha: SHA,
    resultSha256,
  }), /RESEARCH_RESULT_ARCHIVE_MISMATCH/);

  // Private diagnostic delivery MUST succeed for failed research receipts.
  let stored = null, puts = 0;
  const repo = { id: 1483026037, private: true, visibility: 'private', owner: { id: 327938088 }, full_name: privateResearchRepository, permissions: { push: true } };
  const api = (endpoint, options = {}) => {
    if (endpoint === 'repos/' + privateResearchRepository) return repo;
    if (options.method === 'PUT') { puts++; stored = Buffer.from(options.body.content, 'base64'); }
    if (!stored) throw Object.assign(new Error('missing'), { status: 404 });
    return { type: 'file', size: stored.length, sha: createHash('sha1').update(Buffer.from('blob ' + stored.length + '\0')).update(stored).digest('hex') };
  };
  const delivery = deliverRetainedResearchResult({ receipts, issueNumber: 77, summary, api });
  assert.equal(delivery.status, 'DELIVERED');
  assert.equal(puts, 1);
  assert.deepEqual(stored, bytes);

  const receipt = { issueNumber: 77, researchSummary: { ...summary } };
  deliverIndependentResearchReceipt(receipt, {
    receipts,
    run: (_bin, args, opts) => JSON.stringify(api(args[1], opts.input ? { method: 'PUT', body: JSON.parse(opts.input) } : {})),
  });
  assert.equal(receipt.researchSummary.privateDelivery.status, 'DELIVERED');
  assert.equal(puts, 1);
});

test('F06 createHostInventoryRequest generates valid UUID and authenticate reports exact subconditions', () => {
  const repo = 'ansqhd5774-Choi/zgmini-pc-control';
  const env = {
    GITHUB_REPOSITORY: repo,
    GITHUB_ACTOR: 'ansqhd5774-Choi',
    GITHUB_REF: 'refs/heads/main',
    GITHUB_EVENT_NAME: 'issues',
    GITHUB_RUN_ID: '49850922033',
    GITHUB_RUN_ATTEMPT: '1',
  };
  const makeEvent = (body) => ({
    action: 'opened',
    repository: { full_name: repo, private: true },
    issue: { number: 8005, title: HOST_TITLE, user: { login: 'ansqhd5774-Choi' }, body: JSON.stringify(body) },
  });

  const req = createHostInventoryRequest({ role: 'operating' });
  assert.equal(req.schema, HOST_SCHEMA);
  const auth = authenticateHost(makeEvent(req), env, 'operating');
  assert.equal(auth.requestId, req.requestId);

  const checkSub = (body, code, sub) => {
    assert.throws(() => authenticateHost(makeEvent(body), env, 'operating'), (err) => err.code === code && err.subcondition === sub);
  };
  checkSub({ ...req, extra: 1 }, 'REQUEST_SCOPE_INVALID', 'REQUEST_FIELDS_INVALID');
  checkSub({ ...req, schema: 'WRONG' }, 'REQUEST_SCOPE_INVALID', 'REQUEST_SCHEMA_INVALID');
  checkSub({ ...req, operation: 'wrong-op' }, 'REQUEST_SCOPE_INVALID', 'REQUEST_OPERATION_INVALID');
  checkSub({ ...req, role: 'handoff' }, 'REQUEST_SCOPE_INVALID', 'REQUEST_ROLE_MISMATCH');
  checkSub({ ...req, requestId: 'non-uuid-id' }, 'REQUEST_ID_INVALID', 'REQUEST_ID_UUID_REQUIRED');
  checkSub({ ...req, c2505HistoricalRecoveryReadonly: false }, 'REQUEST_SCOPE_INVALID', 'REQUEST_FLAG_INVALID');
});
