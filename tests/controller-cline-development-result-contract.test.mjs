import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import {
  prepareClineDevelopment,
  decodeClineSdkDevelopment
} from '../controller/cline-development-adapter.mjs';

import {
  validateDevelopmentResult
} from '../controller/cline-development-result-contract.mjs';

const sha = text => createHash('sha256')
  .update(text, 'utf8').digest('hex');

const file = 'lib/synthetic.mjs';
const original = 'export const value=1;\n';
const replacement = 'export const value=2;\n';

function fixture() {
  const request = {
    schema: 'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
    requestId: 'synthetic-6568',
    issueNumber: 6568,
    sourceRepository: 'ansqhd5774-Choi/zgmini',
    sourceSha: 'a'.repeat(40),
    targetBranch: 'codex/synthetic-6568',
    operation: 'development-patch',
    allowedFiles: [file],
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
    approvedAllowedFiles: [file],
    testProfile: request.testProfile,
    instruction: request.instruction
  };

  const input = {
    request,
    spec,
    originals: {
      sourceSha: request.sourceSha,
      files: [{
        path: file,
        mode: '100644',
        content: original
      }]
    }
  };

  const ready = prepareClineDevelopment(input);
  assert.equal(ready.status, 'ADAPTER_READY');

  const outputText = JSON.stringify({
    schema: 'ZGMINI_CLINE_PATCH_V1',
    requestId: request.requestId,
    sourceSha: request.sourceSha,
    changes: [{
      path: file,
      beforeSha256: sha(original),
      content: replacement
    }]
  });

  const result = decodeClineSdkDevelopment(input, {
    status: 'completed',
    iterations: 1,
    usage: { totalCost: 0 },
    outputText,
    messages: [
      {
        role: 'user',
        content: [{ type: 'text', text: ready.prompt }]
      },
      {
        role: 'assistant',
        content: [{ type: 'text', text: outputText }]
      }
    ]
  }, 150);

  assert.equal(result.status, 'ADAPTER_PROPOSAL_VALID');

  return { input, result, ready };
}

function rejectCase(mutate, error) {
  const { input, result } = fixture();

  mutate(input, result);

  assert.deepEqual(
    validateDevelopmentResult(input, result),
    { status: 'RESULT_INVALID', error }
  );
}

test('01 valid SDK result', () => {
  const { input, result, ready } = fixture();
  const out = validateDevelopmentResult(input, result);

  assert.deepEqual(out, {
    status: 'RESULT_VALID',
    promptSha256: ready.promptSha256,
    provider: 'ollama',
    model: 'qwen3:8b',
    durationMs: 150,
    agentIterations: 1,
    sourceSha: input.request.sourceSha,
    changesCount: 1,
    changes: [{
      path: file,
      beforeSha256: sha(original),
      afterSha256: sha(replacement)
    }]
  });
});

test('02 invalid status', () =>
  rejectCase((i,r) => {
    r.status = 'ADAPTER_REJECTED';
  }, 'INVALID_STATUS'));

test('03 invalid provider', () =>
  rejectCase((i,r) => {
    r.provider = 'openai';
  }, 'INVALID_PROVIDER'));

test('04 invalid model', () =>
  rejectCase((i,r) => {
    r.model = 'other';
  }, 'INVALID_MODEL'));

test('05 invalid iterations', () => {
  for (const value of [0, 2, '1', null]) {
    rejectCase((i,r) => {
      r.agentIterations = value;
    }, 'INVALID_ITERATIONS');
  }
});

test('06 invalid duration', () => {
  for (const value of [-1, '150', NaN, Infinity, 1.5]) {
    rejectCase((i,r) => {
      r.durationMs = value;
    }, 'INVALID_DURATION');
  }
});

test('07 prompt hash mismatch', () =>
  rejectCase((i,r) => {
    r.promptSha256 = '0'.repeat(64);
  }, 'PROMPT_HASH_MISMATCH'));

test('08 disallowed file', () =>
  rejectCase((i,r) => {
    r.patch.changes[0].path = 'lib/unapproved.mjs';
  }, 'PATCH_REVALIDATION_FAILED'));

test('09 original hash mismatch', () =>
  rejectCase((i,r) => {
    r.patch.changes[0].beforeSha256 = '0'.repeat(64);
  }, 'PATCH_REVALIDATION_FAILED'));

test('10 modified content mismatch', () =>
  rejectCase((i,r) => {
    r.patch.changes[0].content = 'export const value=3;\n';
  }, 'PATCH_CHANGE_MISMATCH'));

test('11 after hash mismatch', () =>
  rejectCase((i,r) => {
    r.patch.changes[0].afterSha256 = '0'.repeat(64);
  }, 'PATCH_CHANGE_MISMATCH'));

test('12 successful result excludes source and prompt', () => {
  const { input, result } = fixture();
  const out = validateDevelopmentResult(input, result);

  assert.equal(out.status, 'RESULT_VALID');

  const text = JSON.stringify(out);

  assert.equal(text.includes('export const'), false);
  assert.equal(text.includes(input.request.instruction), false);
  assert.equal(Object.hasOwn(out, 'patch'), false);
  assert.equal(Object.hasOwn(out.changes[0], 'content'), false);
});

test('13 incomplete result rejected', () => {
  const { input } = fixture();

  assert.deepEqual(
    validateDevelopmentResult(input, {
      status: 'ADAPTER_PROPOSAL_VALID'
    }),
    {
      status: 'RESULT_INVALID',
      error: 'INVALID_RESULT_ENVELOPE'
    }
  );
});

test('14 null and undefined input rejected', () => {
  const { result } = fixture();

  for (const value of [null, undefined]) {
    assert.deepEqual(
      validateDevelopmentResult(value, result),
      { status: 'RESULT_INVALID', error: 'INVALID_INPUT' }
    );
  }
});

test('15 branch substitution rejected', () =>
  rejectCase((i,r) => {
    r.patch.targetBranch = 'codex/unapproved';
  }, 'PATCH_METADATA_MISMATCH'));

test('16 source SHA substitution rejected', () =>
  rejectCase((i,r) => {
    r.patch.sourceSha = 'b'.repeat(40);
  }, 'PATCH_REVALIDATION_FAILED'));

test('17 request ID substitution rejected', () =>
  rejectCase((i,r) => {
    r.patch.requestId = 'other-request';
  }, 'PATCH_REVALIDATION_FAILED'));

test('18 unapproved instruction rejected', () =>
  rejectCase((i,r) => {
    i.request.instruction = 'Unapproved instruction';
  }, 'INVALID_PREPARED_INPUT'));

test('19 unexpected result field rejected', () =>
  rejectCase((i,r) => {
    r.stdout = 'private source';
  }, 'INVALID_RESULT_ENVELOPE'));

test('20 unexpected patch field rejected', () =>
  rejectCase((i,r) => {
    r.patch.rawPrompt = 'private prompt';
  }, 'INVALID_PATCH_ENVELOPE'));

test('21 unexpected change field rejected', () =>
  rejectCase((i,r) => {
    r.patch.changes[0].command = 'not allowed';
  }, 'INVALID_PATCH_ITEM'));

test('22 unchanged replacement rejected', () =>
  rejectCase((i,r) => {
    r.patch.changes[0].content = original;
    r.patch.changes[0].afterSha256 = sha(original);
  }, 'PATCH_REVALIDATION_FAILED'));

test('23 empty changes rejected', () =>
  rejectCase((i,r) => {
    r.patch.changes = [];
  }, 'INVALID_PATCH_ENVELOPE'));

test('24 duplicate changes rejected', () =>
  rejectCase((i,r) => {
    r.patch.changes.push(
      structuredClone(r.patch.changes[0])
    );
  }, 'INVALID_PATCH_ENVELOPE'));

test('25 test profile substitution rejected', () =>
  rejectCase((i,r) => {
    r.patch.testProfile = 'unapproved';
  }, 'PATCH_METADATA_MISMATCH'));

test('26 malformed input fails closed', () => {
  const { result } = fixture();

  const out = validateDevelopmentResult({}, result);

  assert.equal(out.status, 'RESULT_INVALID');
  assert.deepEqual(
    Object.keys(out).sort(),
    ['error', 'status']
  );
});

test('27 invalid JavaScript module prose is rejected after hash and patch validation', () =>
  rejectCase((i,r) => {
    const item = r.patch.changes[0];
    item.content += "\\nTest A: model instruction text is not JavaScript.\\n";
    item.afterSha256 = sha(item.content);
  }, 'PROPOSAL_SYNTAX_INVALID'));
