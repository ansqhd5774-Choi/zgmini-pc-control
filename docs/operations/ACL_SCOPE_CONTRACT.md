# ACL/DACL Scope Contract

Baseline: Main commit `c73b4831ffaf1fe43cbe22e147a70eee5b592139` (2026-12-01 audit).

This document separates security checks that protect a specific Windows operation from checks that would incorrectly become prerequisites for ordinary development.

## Rules

1. ACL/DACL observations must be scoped to a named protected path and a named operation.
2. Ordinary source development and GitHub-hosted regression CI must not require a live Windows operator-host ACL receipt.
3. Never manufacture `aclVerified=true`, bypass an ACL mismatch, or grant broad permissions to make a check pass.
4. A missing ACL observation is not evidence of an ACL mismatch. Keep query-unavailable and policy-mismatch states distinct.
5. The withdrawn full-maintenance-tree DACL allow-list must not be reintroduced without a new explicit decision and separate reviewed proposal.
6. Preserve the existing independent receipt-path ACL pin and Native Writer host-proof checks until a separately approved design replaces them.

## Active scope inventory

| Code path | Protected target | What it proves | Where it may block |
|---|---|---|---|
| `tools/maintenance-preflight-readonly.mjs` | Maintenance root, tools, receivers, leases, backups, install manifest, runtime files, Startup VBS | Read-only ACL fingerprint for before/after maintenance evidence; it does **not** verify an approved full-tree allow-list | Explicit operator `--phase pre-handoff` and post-handoff observation only |
| `tools/independent-cas-watchdog-runtime.mjs` | Four fixed ancestry paths ending at the independent-CAS receipt directory | Exact SDDL digest including owner/group/DACL to protect the receipt path from substitution | Independent Watchdog receipt-directory trust/read path and its installer/upgrade preflight |
| `tools/native-writer-b-policy-package.mjs`, `ci-approval/native-policy-install.mjs`, `ci-approval/native-policy-generation2.mjs`, `ci-approval/native-policy-successor-owner.mjs` | Host-specific Native Writer B policy scope and its installation receipt | Exact host proof that the intended scope was installed and read back with ACL evidence | Only the corresponding Native Writer policy install/successor effect |
| `c996-r5-readonly/acl-boundary.mjs`, `c996-r5-readonly/github-runner.mjs` | Four fixed C996 R5 diagnostic locations | Reports ACL-readable/access-denied/not-found/unavailable status | Scoped diagnostic result only; status is data, not a global repository gate |

## Explicitly withdrawn

The proposed `ZGMINI_MAINTENANCE_DACL_POLICY_V1` full-tree exact allow-list and its `ACL_POLICY_VERIFIED` / `ACL_POLICY_MISMATCH` gate were withdrawn. Current Main's `tools/maintenance-preflight-readonly.mjs` must remain observation-only unless a new separately approved source change supersedes this contract.

The old candidate PR #4827 and PR #4833 are closed unmerged. Draft PR #4830 is stale, open, non-mergeable and unapproved; it is not evidence of active Main behavior and must not be merged as-is.

## CI boundary

The standard Intake workflow runs on GitHub-hosted Ubuntu and invokes the Maintenance Preflight source regression tests. It must not invoke the operator-host CLI phase `--phase pre-handoff`, run `icacls` / `Get-Acl` against a live PC, or require `receiptPathAclSha256` / host `aclVerified` receipts.

The dedicated Windows Maintenance Preflight workflow is also source-test infrastructure. A Windows GitHub-hosted runner is not the operating PC and cannot produce a live operator-host receipt.

## Change procedure

Any change to one of these controls must:
- name the protected object and exact operation;
- show why the ACL check is required for that operation;
- state its effect on unrelated development and CI (which must remain unaffected);
- add positive and negative tests, including unavailable/denied/mismatch distinctions;
- preserve least privilege, CAS, backup, receiver identity and rollback protections;
- be reviewed and validated on the exact candidate HEAD.

No ACL, owner, Startup, service, process, Runner, Controller, Watchdog or Writer state may be modified by repository source tests.
