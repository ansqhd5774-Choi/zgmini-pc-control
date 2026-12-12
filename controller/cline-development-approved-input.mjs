import {
  validateDevelopmentIntake
} from './cline-development-approval.mjs';

import {
  prepareClineDevelopment
} from './cline-development-adapter.mjs';

const CONTROL = 'ansqhd5774-Choi/zgmini-pc-control';

const exact = (value, keys) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

const blocked = code => ({
  status: 'BLOCKED',
  code
});

// This is a consistency check, not an authentication
// mechanism or an execution authorization issuer.
export function bindApprovedDevelopmentInput(
  raw, scope, originals
) {
  try {
    const intake = structuredClone(raw);
    const approval = structuredClone(scope);
    const source = structuredClone(originals);

    validateDevelopmentIntake(intake);

    if (!exact(approval, [
      'status', 'code', 'request', 'spec', 'provenance'
    ]) ||
        approval.status !== 'PASS' ||
        approval.code !== 'DEV_APPROVAL_MANIFEST_VERIFIED') {
      return blocked('DEV_APPROVED_INPUT_SCOPE_INVALID');
    }

    const {request, spec, provenance} = approval;

    if (!exact(provenance, [
      'controlRepository', 'githubSha',
      'issueNumber', 'manifestSha256'
    ]) ||
        provenance.controlRepository !== CONTROL ||
        typeof provenance.githubSha !== 'string' ||
        !/^[a-f0-9]{40}$/.test(provenance.githubSha) ||
        !Number.isSafeInteger(provenance.issueNumber) ||
        provenance.issueNumber <= 0 ||
        provenance.manifestSha256 !==
          intake.developmentManifestSha256) {
      return blocked('DEV_APPROVED_INPUT_PROVENANCE_INVALID');
    }

    if (request?.requestId !== intake.requestId ||
        request.issueNumber !== provenance.issueNumber ||
        request.sourceRepository !== intake.sourceRepository ||
        request.sourceSha !== intake.sourceSha ||
        request.targetBranch !== intake.sourceBranch) {
      return blocked('DEV_APPROVED_INPUT_IDENTITY_MISMATCH');
    }

    const input = {
      request,
      spec,
      originals: source
    };

    const prepared = prepareClineDevelopment(input);

    if (prepared.status !== 'ADAPTER_READY') {
      return blocked('DEV_APPROVED_INPUT_CONTRACT_INVALID');
    }

    return {
      status: 'INPUT_BOUND',
      input,
      promptSha256: prepared.promptSha256
    };
  } catch {
    return blocked('DEV_APPROVED_INPUT_INVALID');
  }
}