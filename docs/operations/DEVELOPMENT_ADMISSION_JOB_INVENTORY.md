# Public Migration / Development Admission Job Inventory

Audit date: 2026-12-01 KST  
Baseline Main: `acf2937ed540cf290c8cef93e62b5d06aafc4ac5`  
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

- Recursive Git tree: 77 active `.github/workflows/*.yml` files, not the former 58 or 76.
- The source search for `github.event.repository.private == true` returned 87 results across active workflows, tests and retired fixtures. This is a search-hit count, **not** a count of unique blocked jobs.
- Main's earlier P0 ACL contract remains in force: ordinary source/Intake CI does not require a live operating-PC ACL receipt; maintenance handoff, Watchdog receipt-path and Native Writer host-proof checks remain scoped.
- Existing batches #4875–#4886 are already merged. This inventory audits current Main and must not repeat their changes.
- Classic branch-protection read failed with HTTP 403 (integration permission unavailable). The readable repository rulesets endpoint returned an empty list in this read. Classic required checks and environment protection therefore remain **UNKNOWN**, not “none”.

## Job matrix

Rows are appended in batches. Predicates below are extracted from the Job source block; multiline YAML conditions and called-program validators require a separate semantic review before any code change.

| Workflow | Job | Runner | Private predicate | Owner/identity marker | Initial classification | Required next check |
|---|---|---|---|---|---|---|


| `abc-automatic-approval-policy-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source | Review full folded `if`, internal validator, event provenance |
| `agent-handoff-candidate-selector.yml` | `verify-and-select-candidates` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | M mixed self-hosted | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-dispatcher.mjs |
| `agent-handoff-candidate-selector.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | none | not found by heuristic | U self-hosted identity review | Review full folded `if`, internal validator, event provenance; commands: shell: cmd; node agent-handoff/queue-board-runner.mjs |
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
