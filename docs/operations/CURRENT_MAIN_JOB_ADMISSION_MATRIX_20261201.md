# Current Main Job-Level Admission Matrix

Audit baseline: Main `1434d2c21e1d485c1566986abc6657fdd4d40101` (2026-12-01 KST).
Repository: Public, default branch `main`.
Source: exact recursive Git tree (`truncated=false`) and all 80 current `.github/workflows/*.yml` files fetched at the baseline SHA.

## Executive inventory

- Workflow files: **80**.
- Top-level Jobs parsed: **98**.
- Exact `repository.private == true` occurrences: **55**, across **39 files**.
- Exact `repository.private == false` occurrences: **55**, across 55 files (some files contain multiple Jobs/conditions).
- The expression counts are predicates, not blocked-Job counts. Mixed Public/Private workflows may have separate Job branches.
- The previous 76-workflow baseline is stale. Do not use the older 58-file list.
- Several Public Owner repairs already merged in PRs #4875–#4886; this matrix records the current source state and does not propose repeating those changes.

## Classification key

- **D — Source/CI/observer:** GitHub-hosted source/tests/observation. Must not require live operating-PC ACL, Controller, Writer or operational receipts.
- **A — Read-only/diagnostic candidate:** potentially Public Owner eligible, but only when the exact request/identity/provenance contract is satisfied.
- **B — Bounded approved effect:** existing manifest/one-shot/CAS/backup/receipt bounds remain mandatory; Public migration is not automatic authorization.
- **C — Privileged operational effect:** Private-only or separately approved fixed operation until a distinct Public security design and Owner decision exist.
- **E — Evidence/review required:** workflow contains a mixed or self-hosted path whose exact Job-level source validator/effect boundary still needs a deeper call-chain audit.
- Provisional class is a first-pass routing, not permission to enable or execute the workflow.

## Workflow-by-workflow inventory

| # | Workflow file | Top-level Jobs | Runner class | Exact `private==true` hits | Provisional disposition |
|---:|---|---|---|---:|---|
| 1 | `abc-automatic-approval-policy-ci.yml` | regression | Ubuntu hosted | 0 | D |
| 2 | `agent-handoff-candidate-selector.yml` | verify-and-select-candidates; authenticated-readonly-board-after-selection | operating self-hosted seat 06 | 1 | E / A |
| 3 | `agent-handoff-deep-diagnostics.yml` | handoff-evidence-and-conditional-simulation | operating self-hosted seat 06 | 1 | E |
| 4 | `agent-handoff-pc-failure-intake.yml` | enqueue-confirmed-failures; verify-and-select-after-failure-intake; authenticated-readonly-board-after-selection | operating self-hosted seat 06 | 3 | A; Public Owner branch already merged |
| 5 | `agent-handoff-pr-evidence.yml` | handoff-source-tests | GitHub-hosted Windows | 0 | D |
| 6 | `agent-handoff-proactive-diagnostics.yml` | newest-first-diagnostic-scanner | operating self-hosted seat 06 | 1 | E / A |
| 7 | `agent-handoff-queue-board.yml` | authenticated-readonly-board | operating self-hosted seat 06 | 1 | E / A |
| 8 | `agent-handoff-wide-scout-deep-inventory.yml` | deep-inventory | GitHub-hosted Windows | 0 | D |
| 9 | `agent-handoff-wide-scout.yml` | read-only-extended-monitor | operating self-hosted seat 06 | 0 | E |
| 10 | `agent-handoff-writer-b-failure-intake.yml` | enqueue-verified-writer-b-failures; verify-and-select-after-failure-intake; authenticated-readonly-board-after-selection | operating self-hosted seat 06 | 3 | A; failure-intake only; Writer effect unchanged |
| 11 | `agent-handoff.yml` | route-sanitized-incident; record-verified-return; record-work-progress; verify-and-select-after-intake; authenticated-readonly-board-after-selection | operating self-hosted seat 06 | 8 | E / A; split by each job before changing |
| 12 | `automation-status-readonly-source-tests.yml` | source-only | GitHub-hosted Windows | 0 | D |
| 13 | `ci-approval-event-intake.yml` | observe-source-completion; observe-public-publication | self-hosted + Ubuntu hosted | 1 | D / E; separate observer from any effect |
| 14 | `ci-approved-a-once.yml` | verify-native-receiver | operating self-hosted | 1 | C |
| 15 | `ci-approved-writer-b-once.yml` | verify-native-receiver | operating self-hosted | 1 | C |
| 16 | `ci-failure-issue-intake.yml` | record-verified-failure | Ubuntu hosted | 2 | D / A |
| 17 | `cnn-sidecar-b-once.yml` | cnn-sidecar-approved-onefile | operating self-hosted | 1 | C |
| 18 | `cnn-sidecar-b-public-source-ci.yml` | hosted-source | GitHub-hosted Windows | 0 | D |
| 19 | `controller-audit-contract-source-tests.yml` | source-only | GitHub-hosted Windows | 0 | D |
| 20 | `controller-d05-source-readonly-tests.yml` | source-only | GitHub-hosted Windows | 0 | D |
| 21 | `core092-writer-b-source-ci.yml` | source-only | GitHub-hosted Windows | 0 | D |
| 22 | `group-d-ledger-source-tests.yml` | source | Ubuntu hosted | 0 | D |
| 23 | `independent-cas-source-tests.yml` | source-only; windows-source | GitHub-hosted Ubuntu + Windows | 0 | D |
| 24 | `independent-pr-review-gate-source-tests.yml` | review-gate-tests | Ubuntu hosted | 0 | D |
| 25 | `infl19-writer-source-a-public-owner-source-ci.yml` | source-contract | Ubuntu hosted | 0 | D |
| 26 | `intake-focused-regression.yml` | regression | Ubuntu hosted | 0 | D |
| 27 | `issue-lifecycle-eligibility-ci.yml` | lifecycle-fixtures | Ubuntu hosted | 0 | D |
| 28 | `maintenance-preflight-windows-source.yml` | windows-source | GitHub-hosted Windows | 0 | D |
| 29 | `native-writer-b-source-review.yml` | source-review | GitHub-hosted OS matrix | 0 | D |
| 30 | `pc-approved-runtime-a-once.yml` | read-approved-runtime | operating self-hosted | 1 | A; fixed read-only scope, verify current validator |
| 31 | `pc-approved-runtime-b-once.yml` | approved-runtime-b; r47-cmd-onefile-b; w05-r304-service-bls-once | operating self-hosted | 3 | C |
| 32 | `pc-employment-r6-registered-data-once.yml` | r6-registered-b | operating self-hosted | 1 | B |
| 33 | `pc-er1-dec31-symbol-batch-a.yml` | batch; resume-pair | operating self-hosted | 2 | B; exact bounded request contracts |
| 34 | `pc-er1-dec31-symbol-pair-contract-tests.yml` | pair-contract-tests | Ubuntu hosted | 0 | D |
| 35 | `pc-er1-nov-forecast-publish.yml` | saved-forecast-publish | operating self-hosted | 1 | C / B; publish effect |
| 36 | `pc-er1-nov-forecast-shadow.yml` | saved-forecast-shadow | operating self-hosted | 1 | A; read-only shadow, preserve fixed input contract |
| 37 | `pc-er1-nov30-capture.yml` | capture | operating self-hosted | 1 | B; bounded one-shot capture |
| 38 | `pc-er1-nov30-full.yml` | november-full | operating self-hosted | 1 | B; bounded collection/publish split |
| 39 | `pc-er1-nov30-saved-actual-audit.yml` | saved-audit | operating self-hosted | 1 | A; saved read-only audit |
| 40 | `pc-host-inventory-readonly.yml` | operating-pc-inventory; operating-c996-volume-identity | operating self-hosted | 2 | A; separate each Job and exact fixed read boundary |
| 41 | `pc-independent-cas-refresh-preflight.yml` | refresh-preimage-readonly | operating self-hosted | 0 | A / E; no Private predicate but host provenance required |
| 42 | `pc-inflation-19-inventory-b-once.yml` | inflation19 | operating self-hosted | 1 | B; Owner Public branch already merged |
| 43 | `pc-inflation-official-manual-b-once.yml` | inflation-official-manual-b | operating self-hosted | 1 | B / C; manual effect, separate decision |
| 44 | `pc-inflation19-public-diff-readonly-once.yml` | compare | operating self-hosted | 1 | A; Public Owner branch already merged |
| 45 | `pc-inflation19-public-preview-readonly-once.yml` | inflation19_preview | operating self-hosted | 1 | A; Public Owner branch already merged |
| 46 | `pc-inflation19-public-runtime-readonly-once.yml` | verify | operating self-hosted | 1 | A; Public Owner branch already merged |
| 47 | `pc-inflation19-writer-source-a.yml` | read-only-source-identity | operating self-hosted | 1 | A / E; source identity read-only, verify host gate |
| 48 | `pc-job.yml` | approved-pc-job; public-approved-a; public-readonly-intake | self-hosted + Ubuntu hosted | 1 | A / B / D; three separate contracts |
| 49 | `pc-process-inventory-readonly.yml` | operating-process-snapshot | operating self-hosted | 1 | A; original #4734 path had Private-only skip; re-audit latest validator |
| 50 | `pc-publication-b.yml` | approved-publication-b | operating self-hosted | 1 | C |
| 51 | `pc-shared-issue-admission.yml` | inspect-known-approval-issue; public-inspect-known-approval-issue | self-hosted + Ubuntu hosted | 1 | A / E; Public hosted read-only branch already present |
| 52 | `pc-theme-r54-evidence-once.yml` | r54-raw-evidence-once | operating self-hosted | 1 | B / C; raw evidence effect |
| 53 | `pc-theme-r54-readiness-once.yml` | r54-readiness-once | operating self-hosted | 1 | A; readiness-only Public branch already merged |
| 54 | `pc-watchdog-b-upgrade-once.yml` | watchdog-b-approved-only | operating self-hosted | 1 | C |
| 55 | `pc-watchdog-guardian-activate-once.yml` | guardian-watchdog-activation-b | operating self-hosted | 1 | C |
| 56 | `pc-writer-b-source-once.yml` | writer-source-approved-b | operating self-hosted | 1 | C |
| 57 | `pc-writer-insert-preview-once.yml` | exact-writer-insert-preview-a | operating self-hosted | 1 | A; preview only, Public Owner path merged |
| 58 | `pc-writer-provider-flags-once.yml` | provider-flags-approved-b | operating self-hosted | 1 | B / C |
| 59 | `policy-cas-windows.yml` | windows-cas | GitHub-hosted Windows | 0 | D |
| 60 | `pr-review-risk-policy-source-ci.yml` | regression | Ubuntu hosted | 0 | D |
| 61 | `provider-flags-b-source-ci.yml` | provider-flags-contract | Ubuntu hosted | 0 | D |
| 62 | `public-intake-regression-observer.yml` | observe | Ubuntu hosted | 0 | D |
| 63 | `public-migration-job-inventory-audit.yml` | audit | Ubuntu hosted | 0 | D |
| 64 | `public-native-writer-b-observe-source-ci.yml` | regression | Ubuntu hosted | 0 | D |
| 65 | `public-native-writer-b-run-observation.yml` | observe | Ubuntu hosted | 0 | D |
| 66 | `public-observer-runner-env-source-ci.yml` | regression | Ubuntu hosted | 0 | D |
| 67 | `public-pc-failure-observe-source-ci.yml` | regression | Ubuntu hosted | 0 | D |
| 68 | `public-pc-failure-run-observation.yml` | observe | Ubuntu hosted | 0 | D |
| 69 | `public-source-ci-windows-migration-tests.yml` | workflow-boundaries | Ubuntu hosted | 0 | D |
| 70 | `public-writer-b-failure-observe-source-ci.yml` | regression | Ubuntu hosted | 0 | D |
| 71 | `public-writer-b-run-observation.yml` | observe | Ubuntu hosted | 0 | D |
| 72 | `sec-core-fourfile-writer-b-ci.yml` | source-contract | Ubuntu hosted | 0 | D |
| 73 | `sec-core-structural-insert-test.yml` | source-only | Ubuntu hosted | 0 | D |
| 74 | `shared-admission-public-source-ci.yml` | regression | Ubuntu hosted | 0 | D |
| 75 | `single-operating-pc-readonly.yml` | verify-operating-seat | operating self-hosted seat 06 | 0 | A; fixed single-PC read-only identity check |
| 76 | `w04-r6-dol-public-source-ci.yml` | hosted-source | GitHub-hosted Windows | 0 | D |
| 77 | `w05-publication-public-source-ci.yml` | hosted-source | GitHub-hosted Windows | 0 | D |
| 78 | `w06-task-create-b-public-source-ci.yml` | hosted-source | GitHub-hosted Windows | 0 | D |
| 79 | `wide-scout-deep-inventory-source-tests.yml` | source-only | Ubuntu hosted | 0 | D |
| 80 | `writer-b-git-environment-diagnostics.yml` | linux-git-environment; windows-git-environment | GitHub-hosted Linux + Windows | 0 | D |

## Immediate findings

1. The 55 Private-true predicates are concentrated in operational/self-hosted workflows and mixed Public/Private workflows. This is not 55 proven defects.
2. The source/test/observer workflows in the current inventory run on GitHub-hosted Ubuntu/Windows; their source-only job definitions have no exact `repository.private == true` predicate.
3. Several operational workflows intentionally remain Private-only (A/B/C effects). They must not be bulk-enabled just to improve development throughput.
4. The highest-priority unresolved audit targets are self-hosted mixed workflows: `agent-handoff.yml`, candidate/deep/proactive diagnostics, `ci-approval-event-intake.yml`, `pc-job.yml`, `pc-shared-issue-admission.yml`, `pc-process-inventory-readonly.yml`, and the remaining bounded B/Writer/Publisher workflows. Each Job's in-process validator and source-run provenance must be checked before any change.
5. Public Owner paths already merged (#4875–#4886) must be checked for positive and forged-identity negative cases; do not infer live Runner operation from source CI.
6. The old #4734 request was skipped before host execution because of a Private-only workflow condition; later live Maintenance Preflight returned `PRE_HANDOFF_READY` and 14/14 ACL observations. That issue is not proof of a global ACL block.

## Configuration governance — unresolved read-only access

- Last issue-reported branch ruleset `ZGMINI-main-safety` protects the Main branch against deletion and non-fast-forward updates.
- That earlier record said required PR approval and CI checks were not configured.
- A fresh branch-protection/ruleset API readback was not available through the current connector during this inventory. Treat approvals/required checks/environment protection/bypass actors as **UNKNOWN until read back**, not absent.
- No Actions variable/secret values or Runner settings were changed.

## Acceptance work remaining

- [ ] Reconcile all 98 Jobs to their invoked scripts and internal validators.
- [ ] Classify all self-hosted jobs as read-only A, bounded B, privileged C, or retired/unresolved.
- [ ] Add/verify Public Owner positive and external/fork/wrong-run negative tests for every intended Public A/observer entry.
- [ ] Prove untrusted external events are rejected before self-hosted scheduling.
- [ ] Read back Main rulesets, classic branch protection, required checks and environment reviewers.
- [ ] Run exact-HEAD Source/Intake CI for every remediation batch.
- [ ] Validate only through natural events or already-authorized fixed-scope read-only requests; never replay consumed requests or run a privileged effect merely to manufacture evidence.

## Scope and safety

This inventory changes no runtime code, ACL, DACL, owner, permission, Runner, Controller, Watchdog, Writer, Actions variable, Secret, or operating-PC state. No workflow was dispatched. It is a source/configuration inventory at the stated immutable Main SHA, not proof of live host state.
