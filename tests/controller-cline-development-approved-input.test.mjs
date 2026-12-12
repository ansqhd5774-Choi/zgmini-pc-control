import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

import {
  validateDevelopmentApproval
} from '../controller/cline-development-approval.mjs';

import {
  bindApprovedDevelopmentInput
} from '../controller/cline-development-approved-input.mjs';

async function fixture() {
  const request = {
    schema: 'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
    requestId: 'pc-dev-synthetic-6568',
    issueNumber: 6568,
    sourceRepository: 'ansqhd5774-Choi/zgmini',
    sourceSha: '1'.repeat(40),
    targetBranch: 'codex/synthetic-6568',
    operation: 'development-patch',
    allowedFiles: ['lib/synthetic.mjs'],
    testProfile: 'node-focused',
    instruction: 'Change synthetic value to 2.'
  };

  const spec = {
    requestId: request.requestId,
    issueNumber: request.issueNumber,
    sourceRepository: request.sourceRepository,
    sourceSha: request.sourceSha,
    targetBranch: request.targetBranch,
    operation: request.operation,
    approvedAllowedFiles: [...request.allowedFiles],
    testProfile: request.testProfile,
    instruction: request.instruction
  };

  const bytes = Buffer.from(JSON.stringify({
    schema: 'ZGMINI_CLINE_APPROVAL_V1',
    status: 'APPROVED',
    scope: 'PROPOSAL_ONLY',
    request,
    spec
  }));

  const raw = {
    schema: 'ZGMINI_PC_JOB_V1',
    requestId: request.requestId,
    chatId: 'chat-6568',
    operation: 'cline-development-proposal',
    sourceRepository: request.sourceRepository,
    sourceBranch: request.targetBranch,
    sourceSha: request.sourceSha,
    developmentManifestPath:
      'approvals/cline-development/' +
      request.requestId + '.json',
    developmentManifestSha256:
      createHash('sha256').update(bytes).digest('hex')
  };

  const scope = await validateDevelopmentApproval(
    raw, bytes, {
      issueNumber: 6568,
      githubSha: '2'.repeat(40)
    }
  );

  assert.equal(scope.status, 'PASS');

  const originals = {
    sourceSha: request.sourceSha,
    files: [{
      path: 'lib/synthetic.mjs',
      mode: '100644',
      content: 'export const value=1;\n'
    }]
  };

  return {raw, scope, originals};
}

function bind(f) {
  return bindApprovedDevelopmentInput(
    f.raw, f.scope, f.originals
  );
}

async function rejectCase(mutate, code) {
  const f = await fixture();

  mutate(f);

  assert.deepEqual(bind(f), {
    status: 'BLOCKED',
    code
  });
}

test('01 exact verified input binding', async () => {
  const f = await fixture();
  const result = bind(f);

  assert.equal(result.status, 'INPUT_BOUND');
  assert.match(result.promptSha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(result.input.request, f.scope.request);
  assert.deepEqual(result.input.spec, f.scope.spec);
  assert.deepEqual(result.input.originals, f.originals);
});

test('02 missing approval rejected', () =>
  rejectCase(f => {
    f.scope = null;
  }, 'DEV_APPROVED_INPUT_SCOPE_INVALID'));

test('03 blocked approval rejected', () =>
  rejectCase(f => {
    f.scope.status = 'BLOCKED';
  }, 'DEV_APPROVED_INPUT_SCOPE_INVALID'));

test('04 incorrect approval code rejected', () =>
  rejectCase(f => {
    f.scope.code = 'UNVERIFIED';
  }, 'DEV_APPROVED_INPUT_SCOPE_INVALID'));

test('05 request substitution rejected', () =>
  rejectCase(f => {
    f.scope.request.requestId = 'other-request';
  }, 'DEV_APPROVED_INPUT_IDENTITY_MISMATCH'));

test('06 issue substitution rejected', () =>
  rejectCase(f => {
    f.scope.provenance.issueNumber = 123;
  }, 'DEV_APPROVED_INPUT_IDENTITY_MISMATCH'));

test('07 source SHA substitution rejected', () =>
  rejectCase(f => {
    f.scope.request.sourceSha = '3'.repeat(40);
  }, 'DEV_APPROVED_INPUT_IDENTITY_MISMATCH'));

test('08 branch substitution rejected', () =>
  rejectCase(f => {
    f.scope.request.targetBranch = 'codex/other';
  }, 'DEV_APPROVED_INPUT_IDENTITY_MISMATCH'));

test('09 manifest digest substitution rejected', () =>
  rejectCase(f => {
    f.scope.provenance.manifestSha256 = '0'.repeat(64);
  }, 'DEV_APPROVED_INPUT_PROVENANCE_INVALID'));

test('10 repository substitution rejected', () =>
  rejectCase(f => {
    f.scope.request.sourceRepository = 'other/repo';
  }, 'DEV_APPROVED_INPUT_IDENTITY_MISMATCH'));

test('11 control repository substitution rejected', () =>
  rejectCase(f => {
    f.scope.provenance.controlRepository = 'other/repo';
  }, 'DEV_APPROVED_INPUT_PROVENANCE_INVALID'));

test('12 invalid workflow SHA rejected', () =>
  rejectCase(f => {
    f.scope.provenance.githubSha = 'main';
  }, 'DEV_APPROVED_INPUT_PROVENANCE_INVALID'));

test('13 instruction substitution rejected', () =>
  rejectCase(f => {
    f.scope.request.instruction = 'Unapproved instruction';
  }, 'DEV_APPROVED_INPUT_CONTRACT_INVALID'));

test('14 unapproved original path rejected', () =>
  rejectCase(f => {
    f.originals.files[0].path = 'lib/other.mjs';
  }, 'DEV_APPROVED_INPUT_CONTRACT_INVALID'));

test('15 original source SHA substitution rejected', () =>
  rejectCase(f => {
    f.originals.sourceSha = '3'.repeat(40);
  }, 'DEV_APPROVED_INPUT_CONTRACT_INVALID'));

test('16 extra scope field rejected', () =>
  rejectCase(f => {
    f.scope.execute = true;
  }, 'DEV_APPROVED_INPUT_SCOPE_INVALID'));

test('17 extra intake field rejected', () =>
  rejectCase(f => {
    f.raw.command = 'denied';
  }, 'DEV_APPROVED_INPUT_INVALID'));

test('18 snapshot detached from caller mutation', async () => {
  const f = await fixture();
  const result = bind(f);

  assert.equal(result.status, 'INPUT_BOUND');

  f.scope.request.instruction = 'Changed';
  f.originals.files[0].content = 'Changed';

  assert.equal(
    result.input.request.instruction,
    'Change synthetic value to 2.'
  );

  assert.equal(
    result.input.originals.files[0].content,
    'export const value=1;\n'
  );
});

test('19 binding does not issue execution authority', async () => {
  const f = await fixture();
  const result = bind(f);

  assert.equal(result.status, 'INPUT_BOUND');

  assert.deepEqual(
    Object.keys(result).sort(),
    ['input', 'promptSha256', 'status']
  );
});

test('20 rejection excludes sensitive body', async () => {
  const f = await fixture();

  f.scope.request.instruction = 'PRIVATE_INSTRUCTION';

  const result = bind(f);

  assert.equal(result.status, 'BLOCKED');

  assert.equal(
    JSON.stringify(result).includes('PRIVATE_INSTRUCTION'),
    false
  );
});