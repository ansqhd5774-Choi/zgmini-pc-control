# PR approval bottleneck policy

## Purpose
Prevent indefinite review queues without weakening operational authorization, branch protection, or security review for sensitive changes.

## Two separate decisions
- **Owner decision** determines whether a sensitive change is authorized to merge.
- **Independent review** is required only when an active repository rule or a named, pre-existing policy explicitly requires it for that exact PR.
- Sensitivity alone does not create an independent-review requirement. It routes the PR to the existing Owner decision.
- The optional verifier in `docs/operations/independent-review-gate.md` is evidence tooling, not a global merge gate and not a source of new review obligations.

## Decision table

| Change class | Owner decision | Independent review | Merge path |
|---|---|---|---|
| Docs, comments, formatting, isolated tests | Not required by this policy | Not required unless an existing rule explicitly says so | Existing repository rules + required CI |
| Ordinary source-only behavior with no authority expansion | Not required by this policy | Not required unless an existing rule explicitly says so | Existing repository rules + required CI |
| CI/workflow changes limited to read-only diagnostics | Not required unless permissions, triggers, trust boundaries or required checks change | Not required unless an existing rule explicitly says so | Existing repository rules + required CI |
| Authentication, authorization, approval policy, secrets, permissions, branch protection, trusted identities, PC/Writer execution, install/rollback, signing, artifact provenance | Required | Only if an existing repository rule or named pre-existing policy explicitly requires it | Existing Owner decision + required CI |
| Mixed changes | Highest-risk class in the diff | Apply only an already-existing scoped requirement | Sensitive review applies to whole PR or split PR |

## Anti-bottleneck rules

1. Never add a global independent-review required check solely to implement this policy.
2. Never infer a reviewer requirement from the word "sensitive", a directory name, or the risk classifier alone.
3. Do not create reviewer requests for routine PRs unless repository rules or a named existing policy require them.
4. For a sensitive PR, record the exact Owner decision required; do not substitute an unavailable independent reviewer for that decision.
5. Preserve explicit independent-review obligations already attached to a specific issue/PR. They remain scoped to that work and do not become a repository-wide rule.
6. If a scoped independent review is required but no eligible reviewer is available, report the exact blocked PR, HEAD, eligibility evidence and elapsed wait. Escalate the unavailable decision to the Owner; do not weaken the scoped gate or block unrelated PRs.
7. Split low-risk changes from sensitive changes where practical so routine fixes can merge independently.
8. CI success is necessary where required, but does not substitute for the Owner decision on sensitive changes or for an explicitly required independent review.
9. This policy does not grant Owner approval, A/B/C execution approval, PC access, installation permission, or permission to replay consumed requests.
10. Repository branch protection/rulesets remain authoritative. This document does not override them.

## Required status reporting

Every blocked PR report must state: exact HEAD, required checks and results, change class, Owner decision requirement, whether an independent review is explicitly required and its source, requested reviewers, elapsed wait, and the smallest safe next action.

## Current governance evidence

The active `ZGMINI-main-safety` ruleset (ID `28112009`) targets the default branch and contains only `deletion` and `non_fast_forward` rules. It does not impose required PR reviews, approval counts, or required status checks. The classic branch-protection endpoint returned 403, so no claim is made about settings unavailable through that endpoint.

## Current known case: PR #4744

PR #4744 changes only the hosted-runner provenance input for read-only observers. It does not itself change permissions, operational authority, PC execution, installation, approval policy, or secrets. It is routine/read-only observer maintenance and does not require an additional independent review under this policy unless an existing repository rule or named pre-existing policy explicitly requires one.

Directory membership alone is not an approval obligation for explicit documentation-only paths. Executable approval and evidence trust-boundary changes retain the existing authorization requirement; an explicit Owner instruction authorizing a specific PR satisfies that decision without a second confirmation.

## Path-risk precision correction — 2026-11-29

Directory names are not sufficient evidence of an authority change. The advisory classifier now treats documentation and test-only paths as routine even when nested under `controller/`, `ci-approval/`, `approvals/`, or `sidecar-b/`. Executable source in those authority directories and operational approval manifests remain sensitive. Workflow files retain their existing targeted classification.

This is a PR review-routing classification only. It does not change branch protection, required checks, operational A/B/C admission, or Owner authorization requirements for executable authority changes.
