# M1 draft — not operational authorization

M0 acceptance remains pending full semantic review of inherited permissions, multiline commands and event edges. Exact HEAD bcfc435d passed seven PR workflows; this draft does not advance the official ledger.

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

## Acceptance pending
Prove exact allowed event edges, duplicate/stale/foreign run rejection, approval absence rejection, no token-trigger assumptions, bounded resume and no unauthorized write. No implementation or new operational workflow in this draft.
