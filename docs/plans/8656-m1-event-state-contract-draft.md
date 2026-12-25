# M1 finalized design contract — not operational authorization

M0 classification and seven successful PR workflows verified at aad989aee923e921d6e2ba54e38369d42810d183. M1 design acceptance is separate from implementation, CI and operational authorization.

## Event routing
- Hosted ubuntu-24.04 only. No new self-hosted job.
- Observe completed source CI through workflow_run or explicit authenticated dispatch. Treat payload as untrusted; re-read repository, workflow ID, run ID, attempt, exact head SHA, conclusion and PR provenance. Never execute untrusted PR code in privileged workflow_run context.
- GITHUB_TOKEN mutations do not generally trigger downstream workflows. Do not assume push/issues chaining. Use direct in-process continuation where existing contract permits, or explicit workflow_dispatch with existing authorized receiver contract. No new credential or actor impersonation.
- Existing private mergeAndSubmitPreparedControllerApproval directly invokes submitExistingControllerApprovalFromCi; public path must use existing public scope and independent receiver policy, not private auto-merge.

## State contract
SOURCE_READY -> CI_PENDING -> CI_VERIFIED -> OWNER_APPROVAL_PENDING -> APPROVAL_VERIFIED -> REQUEST_PENDING -> RECEIPT_PENDING -> OPERATION_VERIFIED -> LEDGER_COMPLETE.
FAILED/BLOCKED/STATE_UNKNOWN stop progression. Resume only from last verified checkpoint with exact evidence and explicit permitted retry; no blind retry or duplicate request.
Identity: repository ID, issue, PR, source SHA, manifest SHA256, effect key, run ID and attempt. Reconcile existing receipt before submitting; use existing idempotency contracts. No authority from state alone.

## Approval boundary
Owner actor ID 327938088. Preserve public-owner-submission-scope and controller-update-approval-preflight, owner-approved PR plus authenticated request, exact workflow/source/manifest pins, issue label/title guard and receiver installed policy. CI identity alone does not authorize execution. Existing receiver authenticateControllerBIssue and validateMaintenanceRequest remain authoritative. No direct config changes, no schedule changes, no approval bypass.
Use #8074 operational evidence first; sanitized failure code and evidence references only in public issue.

## Contract test acceptance pending
Prove exact allowed event edges, duplicate/stale/foreign run rejection, approval absence rejection, no token-trigger assumptions, bounded resume and no unauthorized write. No implementation or new operational workflow in this draft.

## Final routing and approval decisions

- Observe completed CI via workflow_run; re-read trusted GitHub API evidence and current PR HEAD before progression. GITHUB_TOKEN push/issues mutations are not a chaining mechanism. Explicit workflow_dispatch is permitted only where the existing receiver accepts the actual caller identity. Owner-only routes require actual actor ID 327938088; a bot cannot substitute for the owner. PR events caused by automation may require GitHub workflow approval. Reference: https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow
- Direct continuation is permitted only within existing authorized call boundaries; private merge-and-submit is not a public authorization path. Missing allowed route means BLOCKED, not new credentials or relaxed guards.
- Initial owner approval permits continuation only within immutable approved repository, workflow, installed source, target and manifest pins. Changed pins require existing reapproval. Receiver authentication and request validation remain mandatory.
- Reconstruct state from existing Issues, PRs, Actions and commits; reconcile receipts before submission. No independent persistence. Unknown or conflicting evidence stops progression.

## Verified function contracts

| Function | Inputs | Output / failure |
|---|---|---|
| readOwnerApprovedSubmissionScopeForInstalledSource | getJson, installedSourceSha, targetSha, workflowId, workflowBlobSha | Unique verified owner scope; rejects ambiguous candidates, invalid blob, owner or immutable merge mismatch |
| ownerSubmissionPolicy | verified scope object | Frozen policy; rejects unverified scope |
| verifyApprovalManifest | manifestPath, manifest, git, gitBuffer, readRepoFile, readPullRequest, readPinAtRef, mainRef | PASS and checked counts; rejects schema, filename, ancestry, raw SHA256 and relative import closure errors |
| verifyDualApproval | getJson, installedSourceSha, targetSha, workflowId, workflowBlobSha, manifestBytes, preflight | Frozen advisory evidence with executionAuthorized false; rejects mismatched pins or failed preflight |

Current adapter does not independently re-read current PR HEAD. Event boundary must verify current HEAD and exact run identity before approval and again before any submission. Tests must cover positive real-validator integration using synthetic evidence, missing owner approval, tampered bytes, stale HEAD, duplicate event, foreign run and failed preflight. No live operation is authorized by these tests.
