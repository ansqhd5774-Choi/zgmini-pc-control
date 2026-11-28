# Independent PR Review Gate

Status: **proposal / enforcement pending repository ruleset configuration**

Owner: Issues lifecycle manager  
Created: 2026-11-29  
Base at creation: `8b00421d8da093138b4a67b86afe8819a450d2a9`

## 1. Why this gate exists

A successful CI run proves that the configured checks passed for a commit. It does not prove that a person independent of the author reviewed the change.

Two recent merged PRs demonstrate the gap:

| PR | Scope | Formal review submissions | Inline review threads | CI / merge evidence |
|---|---|---:|---:|---|
| [#4396](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4396) | Owner PowerShell parser regression tests | 0 | 0 | Exact-head Source Tests, Windows PowerShell parser, Public Secret Scan and C996 passed; merged at `987f83158cc4b1c5cfac02b3be09a91c21e757b8` |
| [#4641](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4641) | Wide Scout Actions API inventory optimization | 0 (recorded in PR closeout) | Not reported | Corrected-head Source Tests, C996 and Secret Scan passed; merged at `8b00421d8da093138b4a67b86afe8819a450d2a9` |

These are process-control findings, not evidence that either merged change is defective.

## 2. Required review contract

For every non-draft pull request targeting `main`:

1. Require at least **one formal APPROVED review** from a reviewer other than the PR author.
2. Do not count issue comments, inline comments without an approval decision, requested-reviewer entries, CI results, or author self-approval as an approval.
3. The approval must apply to the current PR head. Any new commit after approval must dismiss stale approval or require a fresh approval.
4. Require all designated status checks for the current head to pass before merge.
5. For changes to security controls, approval/authorization, Runner or Controller execution, Writer installation, policy, ACL, Proof, Claim, secrets, or repository permissions, require a reviewer with relevant ownership/maintainer responsibility. The PR author cannot satisfy this requirement.
6. Record the reviewer login, review state, reviewed commit SHA, review timestamp, and the final merge commit in the PR closeout.
7. If the repository cannot produce an eligible independent reviewer, leave the PR open; do not silently waive the gate.

## 3. GitHub repository settings required

A repository administrator must configure a ruleset or branch protection rule targeting `main`:

- Require a pull request before merging.
- Require at least one approving review.
- Dismiss stale pull request approvals when new commits are pushed.
- Require approval of the most recent reviewable push by someone other than the person who pushed it, where supported.
- Require all designated status checks.
- Restrict bypass permissions to explicitly named administrators/roles; document any bypass.
- Confirm the rule applies to administrators if that is the repository's intended governance policy.

### Actual main ruleset audit (2026-11-29)

The repository currently has an active ruleset named `ZGMINI-main-safety` (ID `28112009`) targeting the default branch. Its actual rules are only:

- `deletion`
- `non_fast_forward`

It has no pull-request requirement, approving-review requirement, stale-approval dismissal, or required status-check rule. Therefore it does **not** enforce the independent review contract described above.

The GitHub Rulesets read endpoint returned this configuration. The classic branch-protection endpoint returned HTTP 403 (`Resource not accessible by integration`). The connected operations expose no ruleset mutation endpoint. No repository protection settings have been changed by this task.

An administrator must update the effective ruleset and provide a fresh readback showing:
- a pull-request-before-merge rule,
- at least one approving review from someone other than the author,
- stale approval dismissal / latest-push approval controls,
- required CI status checks,
- the intended bypass policy.

Until that readback exists, the gate remains **documented but not enforced**.

### Latest administration capability check (2026-11-29)

The authenticated GitHub account was confirmed as repository permission `admin`. However, the connected GitHub action set exposes Rulesets through a read-only fetch operation and has no Ruleset create/update mutation. The classic branch-protection readback remains blocked by the integration's 403 permission boundary. Therefore administrator membership is confirmed, but no effective Ruleset mutation could be issued or verified from this session.

The browser-based settings-write attempt could not start because its service reported insufficient credits. The linked Desktop Commander PC was also confirmed offline (last seen 1378 hours ago), so no local browser session was available. No direct API token or alternate credential path was used. The Ruleset remains unchanged until an authorized settings UI or write-capable administration integration is available.



### Automated approval check implementation

This branch adds a source-controlled check with two separate responsibilities:

Reviewer identities are normalized case-insensitively before evaluating the latest formal review, so capitalization variants of one login cannot count as separate people.

- `.github/workflows/independent-pr-approval-gate.yml` runs on `pull_request_target` and review submitted/edited/dismissed events. It checks out only the trusted base commit, uses read-only `contents:read` and `pull-requests:read` permissions, and never checks out or executes PR-head code.
- `tools/independent-pr-review-gate.mjs` reads the live PR metadata and paginated formal review records. It passes only when a non-author, non-bot reviewer’s latest formal review is `APPROVED` for the exact current HEAD SHA. Missing, stale, dismissed, superseded, malformed, or unreadable review evidence fails closed.
- `.github/workflows/independent-pr-review-gate-source-tests.yml` runs offline regression tests for author self-approval, stale SHA, reviewer-login normalization, later COMMENTED and CHANGES_REQUESTED reviews, bot reviews, invalid context, missing HEAD, failed review API reads and the no-approval case. It has no write token or operational credentials.

The resulting check is named `Independent PR Approval Gate / independent-review`. A manual `workflow_dispatch` is available only when dispatched from the trusted `main` branch for an open PR number targeting `main`; it checks out the default branch when no pull-request base SHA is present. The check is advisory until the workflow is merged to `main` and the active main Ruleset explicitly requires this check together with an approving-review rule. This branch cannot grant that repository-level enforcement by itself.

## 4. Merge-time evidence checklist

- [ ] PR is not draft.
- [ ] At least one formal APPROVED review exists.
- [ ] Approver login differs from PR author.
- [ ] Approval's commit SHA equals current PR head SHA.
- [ ] No later commit invalidated the approval.
- [ ] Required CI checks for current head are successful.
- [ ] Required ownership/security review is satisfied for sensitive scope.
- [ ] Effective main ruleset/branch protection was read back and covers this PR.
- [ ] Closeout records the review and merge evidence.

A missing item means **REVIEW_GATE_BLOCKED**. Do not merge based only on green CI.

## 5. Current evidence and work ledger

| Item | Status | Evidence / next action |
|---|---|---|
| #4396 retrospective review audit | Complete: zero formal approvals and zero inline threads | GitHub review and thread APIs returned empty arrays |
| #4641 retrospective review audit | Complete: closeout records zero formal review submissions | [PR #4641 closeout](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4641) |
| Review contract documented | Complete in this branch | This file |
| Main branch protection/ruleset readback | Blocked | Requires repository administrator settings access |
| Main branch protection/ruleset configuration | Not applied | Requires administrator action |
| Independent review workflow automation | Implemented and source CI verified | `Independent PR Approval Gate` checks the live PR HEAD and formal review API; becomes enforceable only after merge and required-check Ruleset configuration |
| Verification after settings change | Pending | Read back rule and test an unapproved PR is blocked from merge |


### Latest verification (2026-11-29)

PR #4651 HEAD: `a334bd27fc18113aa1e81d99b070fd3a1718d49c`.

- Review gate source tests Run `46178384996`: **PASS**, 13 tests, 13 passed, 0 failed.
- Public Secret Scan Run `46178384982`: **PASS**, including Gitleaks.
- Public Workflow Audit Run `46178385001`: **PASS**.
- PR #4651 remains open/Draft; formal review submissions: **0**.
- Current active Ruleset `ZGMINI-main-safety` (28112009) remains unchanged with only `deletion` and `non_fast_forward` rules.

### Administrator action issue

The remaining main Ruleset changes are tracked separately in [#4653](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4653). It records the precise current ruleset, safe additions, sequence dependency (do not require the new status check before the workflow is on main), bypass policy, and required readback/negative-test evidence.

A retrospective sample of 24 merged PRs in this repository was queried for formal review submissions; the sample returned no submitted reviews. This does not prove that no eligible collaborator exists, but it provides no verified reviewer account to request. PR #4651 itself currently has zero formal approvals.

## 6. Safety boundaries

This policy change does not authorize or perform any Windows installation, Writer or Controller operation, Runner administration, automation configuration update, local policy or access-control change, evidence mutation, schedule change, or workflow dispatch.

The retrospective review count must remain truthful: #4396 was merged after CI validation, but no formal independent review submission was recorded. Do not rewrite history or manufacture an approval.
