import {execFileSync} from 'node:child_process';
import {CLINE_DEVELOPMENT_CAPABILITIES as caps} from './cline-development-request-contract.mjs';
import {
  prepareClineDevelopment,
  CLINE_DEVELOPMENT_PROVIDER,
  CLINE_DEVELOPMENT_MODEL
} from './cline-development-adapter.mjs';

import {
  validateDevelopmentPatch
} from './cline-development-patch-validator.mjs';

const object = value =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value);

const exact = (value, keys) =>
  object(value) &&
  Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

const reject = error => ({
  status: 'RESULT_INVALID',
  error
});

// Parse proposal modules with the pinned Node runtime only. This is syntax
// checking, not source execution, test execution, or patch application.
function validModuleSyntax(content) {
  try {
    execFileSync(process.execPath, [
      '--check', '--input-type=module'
    ], {
      input: content,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 5000,
      maxBuffer: 64 * 1024,
      stdio: ['pipe', 'ignore', 'ignore']
    });
    return true;
  } catch {
    return false;
  }
}

export function validateDevelopmentResult(input, result) {
  try {
    if (!object(input) || !object(result)) {
      return reject('INVALID_INPUT');
    }

    if (result.status !== 'ADAPTER_PROPOSAL_VALID') {
      return reject('INVALID_STATUS');
    }

    if (!exact(result, [
      'status', 'promptSha256', 'provider', 'model',
      'durationMs', 'agentIterations', 'patch'
    ])) {
      return reject('INVALID_RESULT_ENVELOPE');
    }

    if (result.provider !== CLINE_DEVELOPMENT_PROVIDER) {
      return reject('INVALID_PROVIDER');
    }

    if (result.model !== CLINE_DEVELOPMENT_MODEL) {
      return reject('INVALID_MODEL');
    }

    if (result.agentIterations !== caps.maxIterations) {
      return reject('INVALID_ITERATIONS');
    }

    if (!Number.isSafeInteger(result.durationMs) ||
        result.durationMs < 0) {
      return reject('INVALID_DURATION');
    }

    const ready = prepareClineDevelopment(input);

    if (ready.status !== 'ADAPTER_READY') {
      return reject('INVALID_PREPARED_INPUT');
    }

    if (ready.promptSha256 !== result.promptSha256) {
      return reject('PROMPT_HASH_MISMATCH');
    }

    const patch = result.patch;

    if (!exact(patch, [
      'status', 'requestId', 'sourceSha',
      'targetBranch', 'testProfile', 'changes'
    ]) ||
        patch.status !== 'PATCH_VALID' ||
        !Array.isArray(patch.changes) ||
        patch.changes.length === 0 ||
        patch.changes.length > input.originals.files.length) {
      return reject('INVALID_PATCH_ENVELOPE');
    }

    const changes = [];

    for (const item of patch.changes) {
      if (!exact(item, [
        'path', 'beforeSha256', 'afterSha256', 'content'
      ])) {
        return reject('INVALID_PATCH_ITEM');
      }

      changes.push({
        path: item.path,
        beforeSha256: item.beforeSha256,
        content: item.content
      });
    }

    const proposal = {
      schema: 'ZGMINI_CLINE_PATCH_V1',
      requestId: patch.requestId,
      sourceSha: patch.sourceSha,
      changes
    };

    const checked = validateDevelopmentPatch({
      request: input.request,
      spec: input.spec,
      originals: input.originals,
      proposal
    });

    if (checked.status !== 'PATCH_VALID') {
      return reject('PATCH_REVALIDATION_FAILED');
    }

    if (checked.requestId !== patch.requestId ||
        checked.sourceSha !== patch.sourceSha ||
        checked.targetBranch !== patch.targetBranch ||
        checked.testProfile !== patch.testProfile ||
        checked.changes.length !== patch.changes.length) {
      return reject('PATCH_METADATA_MISMATCH');
    }

    for (let i = 0; i < checked.changes.length; i++) {
      const expected = checked.changes[i];
      const actual = patch.changes[i];

      if (expected.path !== actual.path ||
          expected.beforeSha256 !== actual.beforeSha256 ||
          expected.afterSha256 !== actual.afterSha256 ||
          expected.content !== actual.content) {
        return reject('PATCH_CHANGE_MISMATCH');
      }

      if (expected.path.endsWith('.mjs') &&
          !validModuleSyntax(expected.content)) {
        return reject('PROPOSAL_SYNTAX_INVALID');
      }
    }

    return {
      status: 'RESULT_VALID',
      promptSha256: ready.promptSha256,
      provider: ready.provider,
      model: ready.model,
      durationMs: result.durationMs,
      agentIterations: result.agentIterations,
      sourceSha: input.request.sourceSha,
      changesCount: checked.changes.length,
      changes: checked.changes.map(item => ({
        path: item.path,
        beforeSha256: item.beforeSha256,
        afterSha256: item.afterSha256
      }))
    };

  } catch {
    return reject('RESULT_VALIDATION_FAILED');
  }
}
// Derived reporting only; keep the persisted result envelope compatible.
export function describeDevelopmentResultStages(result) {
  return {
    proposal: result?.status === 'RESULT_VALID' ? 'VALIDATED' : 'UNVERIFIED',
    apply: 'NOT_EXECUTED',
    test: 'NOT_EXECUTED',
    commitOrPr: 'NOT_EXECUTED',
    deployment: 'NOT_EXECUTED',
    proposalOnly: caps.proposalOnly
  };
}
