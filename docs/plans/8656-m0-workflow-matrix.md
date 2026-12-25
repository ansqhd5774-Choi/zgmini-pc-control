# #8656 M0 — Workflow inventory and connection matrix (draft)

112 source files previously retrieved (12 zgmini, 100 control). This is a classified inventory, not a verified job-level graph. Group labels are analytical classifications, not proof of event edges. Unverified job permissions, multiline commands and receiver wiring remain OPEN. No operational authorization or deployment.

| Repository / category | Workflow | Integration disposition |
|---|---|---|
| zgmini / source and production CI | calendar-production-readonly.yml | Reuse existing CI evidence |
| zgmini / source and production CI | ci-failure-issue-intake.yml | Reuse existing CI evidence |
| zgmini / source and production CI | codeql-source.yml | Reuse existing CI evidence |
| zgmini / source and production CI | community-chat-candidate.yml | Reuse existing CI evidence |
| zgmini / source and production CI | credit-macro-stress-tests.yml | Reuse existing CI evidence |
| zgmini / source and production CI | economic-earnings-footer-readonly.yml | Reuse existing CI evidence |
| zgmini / source and production CI | indexnow.yml | Reuse existing CI evidence |
| zgmini / source and production CI | market-regime-2525-production-readonly.yml | Reuse existing CI evidence |
| zgmini / source and production CI | node.js.yml | Reuse existing CI evidence |
| zgmini / source and production CI | secret-scan.yml | Reuse existing CI evidence |
| zgmini / source and production CI | seo-production-health.yml | Reuse existing CI evidence |
| zgmini / source and production CI | w06-cnn-production-viewport-readonly.yml | Reuse existing CI evidence |
| control / handoff | agent-handoff-candidate-selector.yml | Reuse handoff; verify runner boundary |
| control / handoff | agent-handoff-deep-diagnostics.yml | Reuse handoff; verify runner boundary |
| control / handoff | agent-handoff-pc-failure-intake.yml | Reuse handoff; verify runner boundary |
| control / handoff | agent-handoff-pr-evidence.yml | Reuse handoff; verify runner boundary |
| control / handoff | agent-handoff-proactive-diagnostics.yml | Reuse handoff; verify runner boundary |
| control / handoff | agent-handoff-queue-board.yml | Reuse handoff; verify runner boundary |
| control / handoff | agent-handoff-writer-b-failure-intake.yml | Reuse handoff; verify runner boundary |
| control / handoff | agent-handoff.yml | Reuse handoff; verify runner boundary |
| control / approval and lifecycle | ci-approval-event-intake.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | ci-approved-a-once.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | ci-approved-writer-b-once.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | ci-failure-issue-intake.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | controller-update-approval-preflight.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | development-lifecycle-source-tests.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | development-lifecycle.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | intake-focused-regression.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | issue-label-title-guard.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | issue-lifecycle-eligibility-ci.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | pc-shared-issue-admission.yml | Preserve approval / lifecycle contract |
| control / approval and lifecycle | shared-admission-public-source-ci.yml | Preserve approval / lifecycle contract |
| control / source CI | automation-status-readonly-source-tests.yml | Reuse existing CI evidence |
| control / source CI | cnn-sidecar-b-public-source-ci.yml | Reuse existing CI evidence |
| control / source CI | consumption-r5-readback-tests.yml | Reuse existing CI evidence |
| control / source CI | controller-audit-contract-source-tests.yml | Reuse existing CI evidence |
| control / source CI | controller-d05-source-readonly-tests.yml | Reuse existing CI evidence |
| control / source CI | core092-writer-b-source-ci.yml | Reuse existing CI evidence |
| control / source CI | core8-2490-probe-tests.yml | Reuse existing CI evidence |
| control / source CI | fsc-2535-overlay-verification.yml | Reuse existing CI evidence |
| control / source CI | fsc-2535-probe-tests.yml | Reuse existing CI evidence |
| control / source CI | group-d-ledger-source-tests.yml | Reuse existing CI evidence |
| control / source CI | independent-cas-source-tests.yml | Reuse existing CI evidence |
| control / source CI | infl19-writer-source-a-public-owner-source-ci.yml | Reuse existing CI evidence |
| control / source CI | maintenance-preflight-windows-source.yml | Reuse existing CI evidence |
| control / source CI | maintenance-runner-seat-contract-tests.yml | Reuse existing CI evidence |
| control / source CI | market-regime-2525-overlay-verification.yml | Reuse existing CI evidence |
| control / source CI | native-release-comparison-ci.yml | Reuse existing CI evidence |
| control / source CI | native-writer-b-source-review.yml | Reuse existing CI evidence |
| control / source CI | pc-er1-dec31-symbol-pair-contract-tests.yml | Reuse existing CI evidence |
| control / source CI | pc-host-inventory-public-source-ci.yml | Reuse existing CI evidence |
| control / source CI | pc-process-inventory-public-source-ci.yml | Reuse existing CI evidence |
| control / source CI | pc-work-monitor-windows-regression.yml | Reuse existing CI evidence |
| control / source CI | policy-cas-windows.yml | Reuse existing CI evidence |
| control / source CI | pr-review-risk-policy-source-ci.yml | Reuse existing CI evidence |
| control / source CI | provider-flags-b-source-ci.yml | Reuse existing CI evidence |
| control / source CI | public-event-negative-contract-ci.yml | Reuse existing CI evidence |
| control / source CI | public-migration-job-inventory-audit.yml | Reuse existing CI evidence |
| control / source CI | public-native-writer-b-observe-source-ci.yml | Reuse existing CI evidence |
| control / source CI | public-observer-runner-env-source-ci.yml | Reuse existing CI evidence |
| control / source CI | public-pc-failure-observe-source-ci.yml | Reuse existing CI evidence |
| control / source CI | public-source-ci-windows-migration-tests.yml | Reuse existing CI evidence |
| control / source CI | public-writer-b-failure-observe-source-ci.yml | Reuse existing CI evidence |
| control / source CI | sec-core-fourfile-writer-b-ci.yml | Reuse existing CI evidence |
| control / source CI | sec-core-structural-insert-test.yml | Reuse existing CI evidence |
| control / source CI | sec-directory-d1-contract-2292.yml | Reuse existing CI evidence |
| control / source CI | shared-ops-8072-source-tests.yml | Reuse existing CI evidence |
| control / source CI | shared-skill-recipe-regression.yml | Reuse existing CI evidence |
| control / source CI | w04-r6-dol-public-source-ci.yml | Reuse existing CI evidence |
| control / source CI | w05-publication-public-source-ci.yml | Reuse existing CI evidence |
| control / source CI | w06-task-create-b-public-source-ci.yml | Reuse existing CI evidence |
| control / source CI | writer-b-git-environment-diagnostics.yml | Reuse existing CI evidence |
| control / operational request | cnn-sidecar-b-once.yml | Preserve existing request boundary |
| control / operational request | pc-approved-runtime-a-once.yml | Preserve existing request boundary |
| control / operational request | pc-approved-runtime-b-once.yml | Preserve existing request boundary |
| control / operational request | pc-employment-r6-registered-data-once.yml | Preserve existing request boundary |
| control / operational request | pc-er1-dec31-symbol-batch-a.yml | Preserve existing request boundary |
| control / operational request | pc-er1-nov-forecast-publish.yml | Preserve existing request boundary |
| control / operational request | pc-er1-nov-forecast-shadow.yml | Preserve existing request boundary |
| control / operational request | pc-er1-nov30-capture.yml | Preserve existing request boundary |
| control / operational request | pc-er1-nov30-full.yml | Preserve existing request boundary |
| control / operational request | pc-er1-nov30-saved-actual-audit.yml | Preserve existing request boundary |
| control / operational request | pc-gmh-exact-retire-once.yml | Preserve existing request boundary |
| control / operational request | pc-host-inventory-readonly.yml | Preserve existing request boundary |
| control / operational request | pc-independent-cas-refresh-preflight.yml | Preserve existing request boundary |
| control / operational request | pc-inflation-19-inventory-b-once.yml | Preserve existing request boundary |
| control / operational request | pc-inflation-official-manual-b-once.yml | Preserve existing request boundary |
| control / operational request | pc-inflation19-public-diff-readonly-once.yml | Preserve existing request boundary |
| control / operational request | pc-inflation19-public-preview-readonly-once.yml | Preserve existing request boundary |
| control / operational request | pc-inflation19-public-runtime-readonly-once.yml | Preserve existing request boundary |
| control / operational request | pc-inflation19-writer-source-a.yml | Preserve existing request boundary |
| control / operational request | pc-job.yml | Preserve existing request boundary |
| control / operational request | pc-process-inventory-readonly.yml | Preserve existing request boundary |
| control / operational request | pc-publication-b.yml | Preserve existing request boundary |
| control / operational request | pc-theme-r54-evidence-once.yml | Preserve existing request boundary |
| control / operational request | pc-theme-r54-readiness-once.yml | Preserve existing request boundary |
| control / operational request | pc-watchdog-b-upgrade-once.yml | Preserve existing request boundary |
| control / operational request | pc-watchdog-guardian-activate-once.yml | Preserve existing request boundary |
| control / operational request | pc-writer-b-source-once.yml | Preserve existing request boundary |
| control / operational request | pc-writer-insert-preview-once.yml | Preserve existing request boundary |
| control / operational request | pc-writer-provider-flags-once.yml | Preserve existing request boundary |
| control / operational request | qfr-r2-public-b-once.yml | Preserve existing request boundary |
| control / operational request | qfr-r4-public-preflight-once.yml | Preserve existing request boundary |
| control / operational request | qfr-r4-publication-b-once.yml | Preserve existing request boundary |
| control / operational request | single-operating-pc-readonly.yml | Preserve existing request boundary |
| control / observers | process-inventory-unstarted-receipt.yml | Reuse observer; verify exact event edge |
| control / observers | public-a-pin-failure-receipt.yml | Reuse observer; verify exact event edge |
| control / observers | public-intake-regression-observer.yml | Reuse observer; verify exact event edge |
| control / observers | public-native-writer-b-run-observation.yml | Reuse observer; verify exact event edge |
| control / observers | public-pc-failure-run-observation.yml | Reuse observer; verify exact event edge |
| control / observers | public-writer-b-run-observation.yml | Reuse observer; verify exact event edge |
| control / observers | shared-ops-8074.yml | Reuse observer; verify exact event edge |

## Verified source-level edges and gaps

- development-lifecycle: PR / dispatch / completed PC Job and process inventory; Ubuntu 24.04; owner dispatch guard.
- shared-ops-8074: process inventory and independent CAS completion, schedule and push; Ubuntu 24.04; contents read, issues write, actions read; owner and source checks.
- pc-job: owner issue route, Windows receiver, preimage-manifest-stager -> entry -> upload; Ubuntu admission/report jobs.
- controller-update-approval-preflight: PR, contents read; exact target file SHA256, ancestry, relative import closure.
- maintenance-request: mergeAndSubmitPreparedControllerApproval -> submitExistingControllerApprovalFromCi. Automatic merge function requires private repository; public submission uses separately pinned owner scope or installed policy. No bypass.
- public-owner-submission-scope: owner ID 327938088, owner-authored and owner-merged handoff PR, immutable bytes, exact workflow ID/blob and target/manifest pins. executionAuthorized=false. Receiver independently requires installed V2 policy; actual receiver caller trace remains OPEN.
- Writer B import availability returns NEW_LITERAL_RELATIVE_IMPORTS_ONLY; named exports and complete closure require additional checks.
- GITHUB_TOKEN-generated events cannot be assumed to trigger downstream workflows; M1 must establish authorized continuation without weakening identity checks.

## Completion gate

OPEN: exact per-job permissions, multiline commands, receiver call trace, full edge validation, CI evidence. M0 not complete; official progress remains 0%. Preserve existing operational workflows and approval boundaries. New orchestrator Ubuntu 24.04 only.

## Job-level supplement (verified source)

| Workflow / job | Effective permissions | Runner | Command / entry |
|---|---|---|---|
| development-lifecycle / maintain-source-and-receipts | contents read; pull-requests read; issues write; actions read | ubuntu-24.04 | node tools/development-lifecycle.mjs |
| ci-approval-event-intake / observe-source-completion | actions read; contents read; pull-requests read | self-hosted Windows seat06 | node ci-approval/completed-run-intake.mjs |
| ci-approval-event-intake / observe-public-publication | actions read; contents read; pull-requests read | ubuntu-24.04 | node ci-approval/public-publication-observe.mjs |
| ci-approved-writer-b-once / verify-native-receiver | contents read; actions read | self-hosted Windows | native-receiver-observe.mjs; native-writer-b-execute.mjs --resolve-control, --preflight, --execute |
| pc-job / owner-missing-label-notice | issues write | ubuntu-latest | inline notice |
| pc-job / approved-pc-job | contents write; issues write (inherited) | self-hosted Windows | installed preimage-manifest-stager.mjs; entry.mjs; upload.mjs |
| pc-job / public-approved-a | contents write; issues write (inherited) | self-hosted Windows | installed source integrity gate; preimage-manifest-stager.mjs; entry.mjs; upload.mjs |
| pc-job / public-readonly-intake | contents read | ubuntu-latest | node --check tools/public-pc-job-candidate.mjs; node tools/public-pc-job-candidate.mjs |

## Receiver authentication trace

Source: tools/maintenance-agent.mjs blob 7fb8a97a9acb3e448432cfa8b457ff8d389e1d26 lines 2330–2410; tools/maintenance-contract.mjs blob 037a6365b0f054f9aa880823e3ff3f92358e8f61.

Public admission rejects unverified candidates. CI-origin issue must match title, open state, numeric issue, bot identity and label. Receiver verifies installed source CAS, reads bounded non-symlink MAINTENANCE_INSTALL.json, invokes installedControllerBPolicy, checks public visibility, reads exact issue back, invokes authenticateControllerBIssue with API and machine-only log readers, requires CI_WORKLOAD_IDENTITY_VERIFIED_ONLY, passes authorization into validateMaintenanceRequest. Nonmatching evidence returns BLOCKED, QUEUED or STATE_UNKNOWN. This confirms the actual receiver call chain up to request validation, not a live execution or downstream mutation proof. No raw logs copied.

Remaining: job-level expansion for other workflows, full event-edge review, CI. M0 remains open.


## Job evidence index

112 workflow inventory entries; four core workflows described above and 108 workflow excerpts in the following companion files. Excerpts are not full YAML parsing or proof of effective permissions; omitted multiline commands and inherited permissions require validation before M0 acceptance.

- [handoff](8656-m0-job-evidence-handoff.json)
- [approval](8656-m0-job-evidence-approval.json)
- [source-ci-01](8656-m0-job-evidence-source-ci-01.json)
- [source-ci-02](8656-m0-job-evidence-source-ci-02.json)
- [source-ci-03](8656-m0-job-evidence-source-ci-03.json)
- [source-ci-04](8656-m0-job-evidence-source-ci-04.json)
- [source-ci-05](8656-m0-job-evidence-source-ci-05.json)
- [operation-01](8656-m0-job-evidence-operation-01.json)
- [operation-02](8656-m0-job-evidence-operation-02.json)
- [operation-03](8656-m0-job-evidence-operation-03.json)
- [operation-04](8656-m0-job-evidence-operation-04.json)
- [operation-05](8656-m0-job-evidence-operation-05.json)
- [zgmini-01](8656-m0-job-evidence-zgmini-01.json)
- [zgmini-02](8656-m0-job-evidence-zgmini-02.json)

## Scope classification (31 items)

Analytical disposition for #8656 Phase 1–2 planning. Existing 112-workflow inventory and 14 evidence files above remain unchanged; this classification does not grant operational authorization or advance official progress.

### Existing assets to reuse (17)

| # | Asset | Reuse role |
|---|---|---|
| 1 | `tools/shared-ops-pc-local-publisher.mjs` | `#8074` operational ledger and diagnostic #8 (`publicationExit`, `marketStatus`, `marketValidationIssues`, `marketFailures`) |
| 2 | `.github/workflows/shared-ops-8074.yml` | Managed `#8074` ledger publication workflow |
| 3 | `shared-resource/issue-label-title-guard.mjs` | `#8564` label–title mismatch guard and canonical title inference |
| 4 | `shared-resource/issue-admission.mjs` | Shared issue admission routes and delegation title registry |
| 5 | `tools/controller-update-approval-preflight.mjs` | Controller update approval preflight (target SHA256, ancestry, relative import closure) |
| 6 | `tools/maintenance-contract.mjs` | Maintenance/install request schema and `authenticateControllerBIssue` contract |
| 7 | `tools/maintenance-request.mjs` | `pc-controller-update` / `pc-writer-source-install` request builder and contract |
| 8 | `tools/maintenance-agent.mjs` | Receiver-side installed CAS, V2 policy, and workload identity verification |
| 9 | `tools/pc-job-request.mjs` | `pc-job` request contract including readonly Preimage path |
| 10 | `tools/development-lifecycle.mjs` | Existing development lifecycle and receipt maintenance logic |
| 11 | `.github/workflows/development-lifecycle.yml` | Owner-guarded lifecycle workflow (`ubuntu-24.04`) |
| 12 | `ci-approval/public-owner-submission-scope.mjs` | Owner ID `327938088` approved PR, immutable bytes, and pinned manifest scope check |
| 13 | `ci-approval/completed-run-intake.mjs` | Completed source CI run intake observer |
| 14 | `ci-approval/public-publication-observe.mjs` | Public publication status observer |
| 15 | `ci-approval/native-writer-b-execute.mjs` | Native Writer B `--resolve-control` / `--preflight` / `--execute` receiver path |
| 16 | `.github/workflows/pc-job.yml` | Owner issue route and Windows receiver `preimage-manifest-stager` / `entry` / `upload` path |
| 17 | `zgmini/scripts/check-candidate-writer-scheduled-r3.mjs` | Cloudflare build gate env/fixture compatibility check |

### New orchestration development (9)

| # | Component | Planned role |
|---|---|---|
| 1 | `tools/8656-workflow-job-evidence.mjs` | Workflow job-level permissions, event triggers, and multiline command evidence extractor (M0) |
| 2 | `tools/8656-event-state.mjs` | Pure advisory state reducer, completed run verification, and duplicate-evidence guard (M1) |
| 3 | `tools/8656-approval-checkpoint.mjs` | Fail-closed dual-approval verification adapter over existing scope and preflight validators (M1) |
| 4 | `orchestration/state-machine.mjs` | `PENDING`/`RUNNING`/`SUCCESS`/`FAILED`/`BLOCKED` transition contract, idempotency, and retry cap (M1) |
| 5 | `orchestration/dependency-and-effect-builder.mjs` | `git diff` SHA256, full relative `import` / named `export` closure check, `A`/`M`, and Preimage/Effect JSON builder (M2) |
| 6 | `orchestration/install-receipt-bridge.mjs` | Approved install request bridge, prior receipt reconciliation, stale SHA / partial failure / timeout handling (M3) |
| 7 | `orchestration/ledger-updater.mjs` | Evidence-based progress, `FIRST_FAIL`, sanitized log links, and conditional auto-close on existing work issue (M4) |
| 8 | `.github/workflows/event-orchestration.yml` | Hosted `ubuntu-24.04`-only orchestration workflow without occupying self-hosted runners (M2–M4) |
| 9 | `tests/event-orchestration.test.mjs` | Regression suite for state transitions, duplicates, stale HEAD, missing approval, receipt mismatch, and missing import/export (M1–M6) |

### Discontinued development scope (5)

| # | Scope | Disposition reason |
|---|---|---|
| 1 | Independent local/GitHub-contents checkpoint persistence store | Removed in PR `#8659` and blocked by CI identifier audit; do not reintroduce separate checkpoint storage |
| 2 | Alpaca API invocation, recovery, diagnostics, or reuse | Permanently retired under `#5197` (`#8074` #23 `alpacaPresent=false` is expected normal state) |
| 3 | Re-enabling legacy `ZGMINI-PC-Local-Korea` (`72e78ff9`, `Disabled`) or altering `PT3H` schedule | Legacy task must stay `Disabled`; preserve `ZGMINI-PC-Local-Core` `PT3H` schedule |
| 4 | Always-on AI API agent loop or implicit `GITHUB_TOKEN` workflow chaining / owner impersonation | Out of scope for `#8656`; preserve `actor_id == 327938088` and existing dual-approval boundary |
| 5 | Per-stage management issue proliferation, new global locks, manual `config.json` edits, or source-CI-only completion claims | Prohibited by `#8656` safety and ledger rules; reuse existing work issue and per-resource locks |
