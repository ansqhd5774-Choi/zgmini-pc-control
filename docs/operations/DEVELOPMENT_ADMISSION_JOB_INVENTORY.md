# Public Migration / Development Admission Job Inventory

Audit date: 2026-12-01 KST  
Baseline Main: `6880b8b479563e00911ab4fbcfd1d1f502a14236`  
Repository: Public; default branch: `main`

## Purpose

This is a **source-level Job inventory**, not permission to execute operational effects. It identifies whether each current workflow Job is source/hosted CI, Owner-authenticated public, mixed Public/Private, or private-only self-hosted. A private predicate is not automatically an error: high-impact operational effects may intentionally remain Private-only.

## Classification rules

- **D — Hosted source/test/observer:** GitHub-hosted job; no operating PC receipt should be a prerequisite for ordinary source development.
- **A — Public Owner read-only/fixed diagnostic:** public route is admitted only through fixed repository/owner/actor and request/source checks; verify the internal validator too.
- **B — Public Owner fixed one-shot effect:** only a pre-existing explicit effect manifest and one-shot constraints can authorize it. A Public predicate alone never activates it.
- **C — Private-only privileged/self-hosted:** keep Private-only unless a separately reviewed Public security design and Owner approval exist.
- **M — Mixed Public/Private:** inspect branch-specific predicates and internal validators before concluding public eligibility.
- **U — Unresolved:** evidence is insufficient; do not silently change the gate.

## Current measured baseline

- Recursive Git tree: 79 active `.github/workflows/*.yml` files, verified by the current-Main inventory test.
- The canonical Main-hosted inventory test confirms 39 files with `private == true`, 55 occurrences, and 51 affected Jobs: 17 Private-only and 34 mixed Private/Public. Search hits across tests and retired fixtures are not counted as blocked Jobs.
- Main's earlier P0 ACL contract remains in force: ordinary source/Intake CI does not require a live operating-PC ACL receipt; maintenance handoff, Watchdog receipt-path and Native Writer host-proof checks remain scoped.
- Existing remediation batches #4875–#4887 are already merged. This inventory audits current Main and must not repeat their changes.
- Classic branch-protection read failed with HTTP 403 (integration permission unavailable). The readable repository rulesets endpoint returned an empty list in this read. Classic required checks and environment protection therefore remain **UNKNOWN**, not “none”.

## Job matrix

Rows are appended in batches. Predicates below are extracted from the Job source block; multiline YAML conditions and called-program validators require a separate semantic review before any code change.

| Workflow | Job | Runner | Private predicate | Owner/identity marker | Initial classification | Required next check |
|---|---|---|---|---|---|---|


| `abc-automatic-approval-policy-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance |
| `agent-handoff-candidate-selector.yml` | `verify-and-select-candidates` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-dispatcher.mjs |
| `agent-handoff-candidate-selector.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | inherited via needs | upstream selector enforces Owner/source admission | A inherited-auth follow-up | Verify upstream selector success is sufficient provenance; board job is read-only |
| `agent-handoff-deep-diagnostics.yml` | `handoff-evidence-and-conditional-simulation` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/deep-diagnostics-runner.mjs |
| `agent-handoff-pc-failure-intake.yml` | `enqueue-confirmed-failures` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: node agent-handoff/pc-failure-producer.mjs; node agent-handoff/pc-2307-wait-recovery.mjs; node agent-handoff/queue-dispatcher.mjs --verify-noop |
| `agent-handoff-pc-failure-intake.yml` | `verify-and-select-after-failure-intake` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-dispatcher.mjs |
| `agent-handoff-pc-failure-intake.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-board-runner.mjs |
| `agent-handoff-pr-evidence.yml` | `handoff-source-tests` | `windows-latest` | none | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node --test --test-concurrency=1 "tests/agent-handoff*.test.mjs" "tests/shared-resource*.test.mjs" "tests/resource-recheck-readback.test.mjs" "tests/writer-b-recovery-proof.test.mjs" "writer-b/receiver.test.mjs" "writer-b/installer.test.mjs" "writer-b/core-idle-window.test.mjs" "writer-b/report-rejection.test.mjs" "writer-b/windows-guards.test.mjs"; node --test --test-concurrency=1 tests/engine.test.mjs tests/memory-admission.test.mjs tests/retired-iran-controller.test.mjs |
| `agent-handoff-proactive-diagnostics.yml` | `newest-first-diagnostic-scanner` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/proactive-diagnostics-runner.mjs |
| `agent-handoff-queue-board.yml` | `authenticated-readonly-board` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-board-runner.mjs |
| `agent-handoff-wide-scout-deep-inventory.yml` | `deep-inventory` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; /; node agent-handoff/wide-scout-deep-inventory.mjs |
| `agent-handoff-wide-scout.yml` | `read-only-extended-monitor` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | none | marker present | A/B candidate self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/wide-scout-runner.mjs |
| `agent-handoff-writer-b-failure-intake.yml` | `enqueue-verified-writer-b-failures` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: node agent-handoff/writer-b-failure-producer.mjs; node agent-handoff/queue-dispatcher.mjs --verify-noop |
| `agent-handoff-writer-b-failure-intake.yml` | `verify-and-select-after-failure-intake` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-dispatcher.mjs |
| `agent-handoff-writer-b-failure-intake.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-board-runner.mjs |
| `agent-handoff.yml` | `route-sanitized-incident` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/issue-broker.mjs; node agent-handoff/queue-dispatcher.mjs --verify-noop |
| `agent-handoff.yml` | `record-verified-return` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/result-entry.mjs; node agent-handoff/queue-dispatcher.mjs --verify-noop |
| `agent-handoff.yml` | `record-work-progress` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/work-progress-broker.mjs; node agent-handoff/queue-dispatcher.mjs --verify-noop |
| `agent-handoff.yml` | `verify-and-select-after-intake` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-dispatcher.mjs |
| `agent-handoff.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-board-runner.mjs |
| `automation-status-readonly-source-tests.yml` | `source-only` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node --test --test-concurrency=1 tests/automation-status.test.mjs tests/runner-watchdog.test.mjs |
| `ci-approval-event-intake.yml` | `observe-source-completion` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; /; node ci-approval/completed-run-intake.mjs |
| `ci-approval-event-intake.yml` | `observe-public-publication` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node ci-approval/public-publication-observe.mjs |
| `ci-approved-a-once.yml` | `verify-native-receiver` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" ci-approval\native-receiver-observe.mjs'; '"E:\ZGmini\runtime\node.exe" ci-approval\native-a-execute.mjs' |
| `ci-approved-writer-b-once.yml` | `verify-native-receiver` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" ci-approval\native-receiver-observe.mjs'; '"E:\ZGmini\runtime\node.exe" ci-approval\native-writer-b-execute.mjs --resolve-control' |
| `ci-failure-issue-intake.yml` | `record-verified-failure` | `ubuntu-24.04` | mixed | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node scripts/ci-failure-issue.mjs |

| `cnn-sidecar-b-once.yml` | `cnn-sidecar-approved-onefile` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\cnn-b-control\sidecar-b\preflight.mjs"' |
| `cnn-sidecar-b-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: /; >- |
| `controller-audit-contract-source-tests.yml` | `source-only` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: /; >- |
| `controller-d05-source-readonly-tests.yml` | `source-only` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node --test --test-concurrency=1 tests/d05-lineage-readonly.test.mjs tests/sector-r3-dated-ledger-readonly.test.mjs tests/sector-r3-d1-api-readback-readonly.test.mjs tests/w05-five-key-controller-readonly.test.mjs |
| `core092-writer-b-source-ci.yml` | `source-only` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node --test --test-concurrency=1 tests/core092-sixfile-writer-b-approval.test.mjs tests/core092-completed-lineage.test.mjs writer-b/installer.test.mjs writer-b/contract.test.mjs |
| `group-d-ledger-source-tests.yml` | `source` | `ubuntu-24.04` | none | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance |
| `independent-cas-source-tests.yml` | `source-only` | `ubuntu-latest` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/independent-cas-*.test.mjs tests/independent-controller-b-observation.test.mjs tests/runner-watchdog.test.mjs tests/pc-source-readonly.test.mjs |
| `independent-cas-source-tests.yml` | `windows-source` | `windows-latest` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/independent-cas-*.test.mjs tests/independent-controller-b-observation.test.mjs tests/runner-watchdog.test.mjs tests/pc-source-readonly.test.mjs |
| `independent-pr-review-gate-source-tests.yml` | `review-gate-tests` | `ubuntu-24.04` | false-only | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/independent-pr-review-gate.test.mjs |
| `intake-focused-regression.yml` | `regression` | `ubuntu-24.04` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/single-operating-pc.test.mjs; node --test tests/ci-failure-issue.test.mjs tests/ci-approval-completed-run-intake.test.mjs tests/source-ci-contract.test.mjs tests/ci-approval-public-completed-run-observe.test.mjs tests/ci-controller-b-activation-readonly.test.mjs tests/ci-controller-b-public-workflow-pin-handoff.test.mjs |
| `issue-lifecycle-eligibility-ci.yml` | `lifecycle-fixtures` | `ubuntu-latest` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/issue-lifecycle-eligibility.test.mjs tests/issue-lifecycle-review-evidence.test.mjs tests/issue-lifecycle-github-reader.test.mjs |
| `maintenance-preflight-windows-source.yml` | `windows-source` | `windows-latest` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/maintenance-preflight-readonly.test.mjs |
| `native-writer-b-source-review.yml` | `source-review` | `${{ matrix.os }}` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: git config --global core.autocrlf false; >- |
| `pc-approved-runtime-a-once.yml` | `read-approved-runtime` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\approved-a-control\windows-runtime-mode-a\run.mjs"' |
| `pc-approved-runtime-b-once.yml` | `approved-runtime-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\generic-b-control\direct-writer-b\configured-source-pin.mjs"' |
| `pc-approved-runtime-b-once.yml` | `r47-cmd-onefile-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\r47-control\task-cmd-b\source-pin.mjs"' |
| `pc-approved-runtime-b-once.yml` | `w05-r304-service-bls-once` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\w05-r304-control\w05-r304-service-b\once.mjs"' |
| `pc-employment-r6-registered-data-once.yml` | `r6-registered-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\r6-registered-control\r6-registered-data-b\operation.mjs"' |
| `pc-er1-dec31-symbol-batch-a.yml` | `batch` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\er1-dec31-symbol-batch-a-entry.mjs"' |
| `pc-er1-dec31-symbol-batch-a.yml` | `resume-pair` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\er1-dec31-symbol-batch-a-entry.mjs" --pair-resume' |

| `pc-er1-dec31-symbol-pair-contract-tests.yml` | `pair-contract-tests` | `ubuntu-24.04` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: /; / |
| `pc-er1-nov-forecast-publish.yml` | `saved-forecast-publish` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\er1-nov-forecast-publish-entry.mjs"' |
| `pc-er1-nov-forecast-shadow.yml` | `saved-forecast-shadow` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\er1-nov30-forecast-shadow.mjs"' |
| `pc-er1-nov30-capture.yml` | `capture` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\er1-nov30-entry.mjs"' |
| `pc-er1-nov30-full.yml` | `november-full` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\er1-nov30-full-entry.mjs"' |
| `pc-er1-nov30-saved-actual-audit.yml` | `saved-audit` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\er1-nov30-saved-actual-audit.mjs"' |
| `pc-host-inventory-readonly.yml` | `operating-pc-inventory` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" tools/pc-host-inventory-readonly.mjs operating' |
| `pc-host-inventory-readonly.yml` | `operating-c996-volume-identity` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" tools/pc-volume-identity-readonly.mjs' |
| `pc-independent-cas-refresh-preflight.yml` | `refresh-preimage-readonly` | `[self-hosted, Windows, X64, zgmini-pc-control]` | false-only | marker present | A/B candidate self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; >- |
| `pc-inflation-19-inventory-b-once.yml` | `inflation19` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\inflation-19-inventory-b-once.mjs"' |
| `pc-inflation-official-manual-b-once.yml` | `inflation-official-manual-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\inflation-manual-control\inflation-manual-b\windows-adapter.mjs"' |
| `pc-inflation19-public-diff-readonly-once.yml` | `compare` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\inflation19-public-diff-a-once.mjs"' |
| `pc-inflation19-public-preview-readonly-once.yml` | `inflation19_preview` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\inflation19-public-preview-b-once.mjs"' |
| `pc-inflation19-public-runtime-readonly-once.yml` | `verify` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\\ZGmini\\runtime\\node.exe" --test "%GITHUB_WORKSPACE%\\inflation19-public-runtime-readonly-once.test.mjs"' |
| `pc-inflation19-writer-source-a.yml` | `read-only-source-identity` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\tools\inflation19-writer-source-a\transport\entry.mjs"' |
| `pc-job.yml` | `approved-pc-job` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "E:\ZGmini\automation\pc-control\controller\preimage-manifest-stager.mjs"' |
| `pc-job.yml` | `public-approved-a` | `[self-hosted, Windows, X64, zgmini-pc-control]` | false-only | marker present | A/B candidate self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; >- |
| `pc-job.yml` | `public-readonly-intake` | `ubuntu-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: / |
| `pc-process-inventory-readonly.yml` | `operating-process-snapshot` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" tools/pc-process-inventory-readonly.mjs operating' |

| `pc-publication-b.yml` | `approved-publication-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\tools\publication-preflight.mjs"' |
| `pc-shared-issue-admission.yml` | `inspect-known-approval-issue` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: node shared-resource\issue-admission-report.mjs |
| `pc-shared-issue-admission.yml` | `public-inspect-known-approval-issue` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node shared-resource/issue-admission-report.mjs |
| `pc-theme-r54-evidence-once.yml` | `r54-raw-evidence-once` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\r54-control\r54-evidence-once\entry.mjs"' |
| `pc-theme-r54-readiness-once.yml` | `r54-readiness-once` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\control\r54-readiness-once\entry.mjs"' |
| `pc-watchdog-b-upgrade-once.yml` | `watchdog-b-approved-only` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\watchdog-b-control\watchdog-b\upgrade.mjs" > "%RUNNER_TEMP%\watchdog-b-apply.json"' |
| `pc-watchdog-guardian-activate-once.yml` | `guardian-watchdog-activation-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\watchdog-activation-control\watchdog-b\guardian-activation.mjs" > "%RUNNER_TEMP%\watchdog-activation-apply.json"' |
| `pc-writer-b-source-once.yml` | `writer-source-approved-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | C private self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\writer-b-control\inflation-census-api-b\windows-adapter.mjs"' |
| `pc-writer-insert-preview-once.yml` | `exact-writer-insert-preview-a` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\writer-preview-control\writer-b\preview-entry.mjs"' |
| `pc-writer-provider-flags-once.yml` | `provider-flags-approved-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; '"E:\ZGmini\runtime\node.exe" "%GITHUB_WORKSPACE%\provider-b-control\provider-flags-b\run.mjs"' |
| `policy-cas-windows.yml` | `windows-cas` | `windows-2025` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/policy-cas-readonly.test.mjs tests/policy-cas-windows.test.mjs |
| `pr-review-risk-policy-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: / |
| `public-intake-regression-observer.yml` | `observe` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node ci-approval/public-completed-run-observe.mjs |
| `public-native-writer-b-observe-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance |
| `public-native-writer-b-run-observation.yml` | `observe` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node agent-handoff/public-native-writer-b-observe-cli.mjs |
| `public-observer-runner-env-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance |

| `public-pc-failure-observe-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance |
| `public-pc-failure-run-observation.yml` | `observe` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node agent-handoff/public-pc-failure-observe-cli.mjs |
| `public-source-ci-windows-migration-tests.yml` | `workflow-boundaries` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/public-source-ci-windows-migration.test.mjs |
| `public-writer-b-failure-observe-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance |
| `public-writer-b-run-observation.yml` | `observe` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node agent-handoff/public-writer-b-observe-cli.mjs |
| `sec-core-fourfile-writer-b-ci.yml` | `source-contract` | `ubuntu-latest` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance |
| `sec-core-structural-insert-test.yml` | `source-only` | `ubuntu-latest` | none | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/sec-core-structural-insertion.test.mjs |
| `shared-admission-public-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance |
| `single-operating-pc-readonly.yml` | `verify-operating-seat` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | none | marker present | A/B candidate self-hosted | Review full folded `if`, internal validator, event provenance; commands: / |
| `w04-r6-dol-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: /; >- |
| `w05-publication-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: /; >- |
| `w06-task-create-b-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: /; >- |
| `wide-scout-deep-inventory-source-tests.yml` | `source-only` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --check agent-handoff/wide-scout-deep-inventory.mjs; node --test --test-concurrency=1 tests/agent-handoff-wide-scout-deep-inventory.test.mjs |
| `writer-b-git-environment-diagnostics.yml` | `linux-git-environment` | `ubuntu-latest` | false-only | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/writer-b-git-environment.test.mjs; node --test --test-concurrency=1 tests/ci-native-writer-b-execute.test.mjs |
| `writer-b-git-environment-diagnostics.yml` | `windows-git-environment` | `windows-latest` | false-only | not found by heuristic | D hosted/source | Review full folded `if`, internal validator, event provenance; commands: node --test tests/writer-b-git-environment.test.mjs; node --test --test-concurrency=1 tests/ci-native-writer-b-execute.test.mjs |

| `provider-flags-b-source-ci.yml` | `provider-flags-contract` | `ubuntu-24.04` | none | not required; source-only PR CI | D hosted/source | Dedicated source contract CI; no operating PC or Provider execution |
| `public-migration-job-inventory-audit.yml` | `audit` | `ubuntu-24.04` | false-only | fixed repository/owner/PR-head actor IDs | D hosted/source | Owner-authenticated PR-head source audit only; no self-hosted route |

## 1st-pass Job-level results

The matrix is reconciled to the **79-workflow / 98-Job** Main baseline.

| Initial group | Jobs | Interpretation |
|---|---:|---|
| Hosted source/test/observer | 43 | GitHub-hosted; no operating-PC Runner is required. |
| Private-only self-hosted | 17 | Keep restricted unless a separate Public security design is approved. |
| Mixed Private/Public self-hosted | 34 | Public branch must match the called validator and exact effect scope. |
| Other Jobs without a Private predicate | 47 | Includes hosted source/observer jobs and fixed Owner/Public routes; each effect remains separately classified. |
| **Total** | **98** | Counts come from the canonical current-Main inventory test. |


### Private-only self-hosted review queue (17 Jobs)

These restrictions remain in place pending effect-specific review:

- ci-approval-event-intake.yml / observe-source-completion
- ci-approved-a-once.yml / verify-native-receiver
- cnn-sidecar-b-once.yml / cnn-sidecar-approved-onefile
- pc-approved-runtime-b-once.yml / approved-runtime-b
- pc-approved-runtime-b-once.yml / r47-cmd-onefile-b
- pc-approved-runtime-b-once.yml / w05-r304-service-bls-once
- pc-employment-r6-registered-data-once.yml / r6-registered-b
- pc-er1-nov-forecast-publish.yml / saved-forecast-publish
- pc-inflation-official-manual-b-once.yml / inflation-official-manual-b
- pc-inflation19-writer-source-a.yml / read-only-source-identity
- pc-job.yml / approved-pc-job (a separate Public A route already exists)
- pc-publication-b.yml / approved-publication-b
- pc-shared-issue-admission.yml / inspect-known-approval-issue (a separate Public hosted inspection Job exists)
- pc-theme-r54-evidence-once.yml / r54-raw-evidence-once
- pc-watchdog-b-upgrade-once.yml / watchdog-b-approved-only
- pc-watchdog-guardian-activate-once.yml / guardian-watchdog-activation-b
- pc-writer-b-source-once.yml / writer-source-approved-b

### Specific high-priority semantic reviews

1. ci-approval-event-intake.yml / observe-source-completion — Private-only self-hosted source-completion observer. Determine whether the new GitHub-hosted Main observer supersedes it and whether private-only can remain without blocking source CI.
2. pc-inflation19-writer-source-a.yml / read-only-source-identity — Determine whether this is an actual Writer effect or operator-host source verification. If a Public alternative is needed, split hosted metadata validation from separately authenticated host observation.
3. pc-theme-r54-evidence-once.yml / r54-raw-evidence-once — Raw evidence may be sensitive; retain Private-only unless a separate explicit Public data-exposure design authorizes otherwise.
4. 33 mixed self-hosted Jobs — A YAML Public branch is not proof of a safe Public path. Check each invoked validator.
5. Inherited board Job — Verify upstream selector success cannot be bypassed by workflow_dispatch, schedule or an alternate trigger.

### Current CI/branch policy readback

- Classic main branch-protection read returned HTTP 403; Required Checks, approval count and bypass actors are UNKNOWN.
- The readable Rulesets endpoint returned an empty array, while historical #4654 records an active ZGMINI-main-safety branch ruleset with deletion and non-fast-forward protections. Resolve this discrepancy with Owner/admin readback; do not claim branch protection is absent.
- Actions environments and protected environment reviewers were not readable; state is UNKNOWN.

### Limitations

- Counts and initial groups come from YAML source-block extraction. YAML anchors, reusable workflows, inherited permissions, composite actions, workflow-level defaults and called Node/PowerShell validators can change effective behavior.
- Owner/identity marker is a source-text heuristic, not proof of authentication. It may be login-only or inherited from a predecessor Job.
- A Private-only self-hosted Job may be a deliberate security boundary, not a development blocker.
- No Job has been modified, dispatched or run on a self-hosted machine as part of this inventory.

## Current Main reconciliation — 2026-12-01

Baseline Main: `6880b8b479563e00911ab4fbcfd1d1f502a14236`.

- Workflow files: **79**.
- Top-level Jobs: **98**.
- Files containing `github.event.repository.private == true`: **39**.
- Exact occurrences: **55**.
- Jobs with a Private predicate: **51**.
- Private-only Jobs: **17**.
- Mixed Private/Public Jobs: **34**.

These values are asserted by `tests/public-migration-job-inventory.test.mjs`; that test is the current authoritative inventory baseline.

## P1 semantic review — verified examples and dispositions

### Public Owner admission with matching internal validators

| Job family | Internal validation evidence | Disposition |
|---|---|---|
| Approved Runtime A | `windows-runtime-mode-a/run.mjs::verifyARequest` independently checks repository, owner, sender, Issue author, Main ref, actor, attempt and exact request. Positive and spoofed-identity negative tests exist. | Existing Public fixed A read-only path; do not duplicate. |
| PC process/host inventory and C996 volume identity | `tools/pc-host-inventory-readonly.mjs::authenticate` and `tools/pc-volume-identity-readonly.mjs::authenticateVolumeIssue` repeat fixed repository/owner/sender/author IDs, Main and fixed scope. | Existing Public read-only paths; original #4734 request remains historical and must not be replayed. |
| Independent CAS refresh preflight | `tools/independent-cas-install.mjs::validateRefreshPreflightEvent` independently validates repository/owner/actor/sender/author/Main and exact request. | Existing Public fixed read-only host preflight; preserve receipt-path ACL pin. |
| Agent Handoff selector/deep/proactive diagnostics | `agent-handoff/contract.mjs::isAllowedHandoffRepository` and `isPublicOwnerIssue`, plus per-runner event/source-workflow checks. | Existing mixed path; no untrusted PR checkout or generic effect expansion. |
| ER1 December batch/pair resume | `er1-dec31-symbol-batch-a-entry.mjs::validateRequest/validatePairRequest` repeats Owner identity, Main and exact body scope; approval validation fixes source SHA, symbols, request caps and prohibited writes. | Existing separately approved one-shot B paths; not general development permissions. |
| Provider Flags B | YAML Public branch is opt-in; `provider-flags-b/contract.mjs::verifyEvent` repeats repository/owner/sender/author/Main validation. Dedicated Source CI has 19/19 PASS recorded in #4654. | Keep opt-in; do not change the activation variable or execute the effect during this audit. |

### Private-only jobs are scoped operations, not generic development gates

The 17 Private-only self-hosted Jobs are host/effect-specific. Examples include Native A receiver validation, Writer/Publisher/Watchdog B, raw R54 evidence, and specialized PC inventories. Do not remove their gates as a bulk cleanup.

Two specific dispositions:

1. `ci-approval-event-intake.yml / observe-source-completion` is a Private-only self-hosted observer triggered by Main approval-file pushes. It is not the general PR source-CI gate; a separate Public hosted publication observer exists. Keep the host-local observer scoped.
2. `pc-inflation19-writer-source-a.yml / read-only-source-identity` remains Private-only in both YAML and `transport/contract.mjs::validateEvent`. It reads a fixed local Task XML and Writer source inventory on the operating host. This is an optional host diagnostic, not a prerequisite for ordinary software development.

### Merge governance and final limitations

- Standard source/Intake CI uses GitHub-hosted runners; the reviewed paths do not require live operating-PC ACL, Controller or Writer receipts.
- Classic `main` branch-protection read still returns HTTP 403. Required Checks, approval count, bypass actors and protected-environment reviewers remain **UNKNOWN**.
- The readable Rulesets endpoint returned `[]`, while historical #4654 records an active `ZGMINI-main-safety` branch ruleset protecting deletion/non-fast-forward. Resolve with Owner/admin readback; do not report protection absent.
- This is not a blanket no-block guarantee until the matrix is CI-synchronized, all 34 mixed jobs and 17 Private-only jobs are dispositioned, and classic branch-protection settings are read back.

No ACL, permission, Runner setting, Actions variable, Controller, Watchdog, Writer or operating-PC state was changed during this review.