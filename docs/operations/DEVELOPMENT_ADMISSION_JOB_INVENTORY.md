# Public Migration / Development Admission Job Inventory

Audit date: 2026-12-01 KST  
Audited Main commit: `f92d61fc6cb04b95218cd20d8636eef10237316e`
Repository: Public; default branch: `main`

> Counts and generated rows are an advisory source snapshot. New hosted source CI is not blocked by an old count or missing Markdown row. Regenerate with `node tools/development-job-inventory.mjs --write`; operating effects retain their explicit identity and approval contracts.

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

- Recursive Git tree: 91 active `.github/workflows/*.yml` files and 116 top-level Jobs, verified by the Main-hosted inventory regression.
- The canonical Main-hosted inventory test confirms 39 files with `private == true`, 55 occurrences, and 51 affected Jobs: 16 Private-only and 35 mixed Private/Public. Search hits across tests and retired fixtures are not counted as blocked Jobs.
- Main's earlier P0 ACL contract remains in force: ordinary source/Intake CI does not require a live operating-PC ACL receipt; maintenance handoff, Watchdog receipt-path and Native Writer host-proof checks remain scoped.
- Existing remediation batches #4875–#4890 are already merged. This inventory audits current Main and must not repeat their changes.
- Classic branch-protection read failed with HTTP 403 (integration permission unavailable). The readable repository rulesets endpoint returned an empty list in this read. Classic required checks and environment protection therefore remain **UNKNOWN**, not “none”.

## Job matrix

Rows are appended in batches. Predicates below are extracted from the Job source block; multiline YAML conditions and called-program validators require a separate semantic review before any code change.

| Workflow | Job | Runner | Private predicate | Owner/identity marker | Initial classification | Required next check |
|---|---|---|---|---|---|---|


| `agent-handoff-candidate-selector.yml` | `verify-and-select-candidates` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-candidate-selector.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control]` | none | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-deep-diagnostics.yml` | `handoff-evidence-and-conditional-simulation` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-pc-failure-intake.yml` | `enqueue-confirmed-failures` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-pc-failure-intake.yml` | `verify-and-select-after-failure-intake` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-pc-failure-intake.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-pr-evidence.yml` | `handoff-source-tests` | `windows-latest` | none | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-proactive-diagnostics.yml` | `newest-first-diagnostic-scanner` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-queue-board.yml` | `authenticated-readonly-board` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-writer-b-failure-intake.yml` | `enqueue-verified-writer-b-failures` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-writer-b-failure-intake.yml` | `verify-and-select-after-failure-intake` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff-writer-b-failure-intake.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff.yml` | `route-sanitized-incident` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff.yml` | `record-verified-return` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff.yml` | `record-work-progress` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff.yml` | `verify-and-select-after-intake` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `agent-handoff.yml` | `authenticated-readonly-board-after-selection` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `automation-status-readonly-source-tests.yml` | `source-only` | `windows-latest` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `ci-approval-event-intake.yml` | `observe-source-completion` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | true-only | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `ci-approval-event-intake.yml` | `observe-public-publication` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `ci-approved-a-once.yml` | `verify-native-receiver` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `ci-approved-writer-b-once.yml` | `verify-native-receiver` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `ci-failure-issue-intake.yml` | `record-verified-failure` | `ubuntu-24.04` | mixed | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `cnn-sidecar-b-once.yml` | `cnn-sidecar-approved-onefile` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `cnn-sidecar-b-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `controller-audit-contract-source-tests.yml` | `source-only` | `windows-latest` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `controller-d05-source-readonly-tests.yml` | `source-only` | `windows-latest` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `core092-writer-b-source-ci.yml` | `source-only` | `windows-latest` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `development-lifecycle-source-tests.yml` | `development-lifecycle-source-contracts` | `ubuntu-24.04` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `development-lifecycle.yml` | `maintain-source-and-receipts` | `ubuntu-24.04` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `group-d-ledger-source-tests.yml` | `source` | `ubuntu-24.04` | none | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `independent-cas-source-tests.yml` | `source-only` | `ubuntu-latest` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `independent-cas-source-tests.yml` | `windows-source` | `windows-latest` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `infl19-writer-source-a-public-owner-source-ci.yml` | `source-contract` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `intake-focused-regression.yml` | `regression` | `ubuntu-24.04` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `issue-lifecycle-eligibility-ci.yml` | `lifecycle-fixtures` | `ubuntu-latest` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `maintenance-preflight-windows-source.yml` | `windows-source` | `windows-latest` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `native-writer-b-source-review.yml` | `source-review` | `${{ matrix.os }}` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-approved-runtime-a-once.yml` | `read-approved-runtime` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-approved-runtime-b-once.yml` | `approved-runtime-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-approved-runtime-b-once.yml` | `r47-cmd-onefile-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-approved-runtime-b-once.yml` | `w05-r304-service-bls-once` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-employment-r6-registered-data-once.yml` | `r6-registered-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-er1-dec31-symbol-batch-a.yml` | `batch` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-er1-dec31-symbol-batch-a.yml` | `resume-pair` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-er1-dec31-symbol-pair-contract-tests.yml` | `pair-contract-tests` | `ubuntu-24.04` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-er1-nov-forecast-publish.yml` | `saved-forecast-publish` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-er1-nov-forecast-shadow.yml` | `saved-forecast-shadow` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-er1-nov30-capture.yml` | `capture` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-er1-nov30-full.yml` | `november-full` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-er1-nov30-saved-actual-audit.yml` | `saved-audit` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-host-inventory-readonly.yml` | `operating-pc-inventory` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-host-inventory-readonly.yml` | `operating-c996-volume-identity` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-independent-cas-refresh-preflight.yml` | `acknowledge-independent-cas` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-independent-cas-refresh-preflight.yml` | `refresh-preimage-readonly` | `[self-hosted, Windows, X64, zgmini-pc-control]` | false-only | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-independent-cas-refresh-preflight.yml` | `deliver-readonly-receipt` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-inflation-19-inventory-b-once.yml` | `inflation19` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-inflation-official-manual-b-once.yml` | `inflation-official-manual-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-inflation19-public-diff-readonly-once.yml` | `compare` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-inflation19-public-preview-readonly-once.yml` | `inflation19_preview` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-inflation19-public-runtime-readonly-once.yml` | `verify` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-inflation19-writer-source-a.yml` | `read-only-source-identity` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-job.yml` | `approved-pc-job` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-job.yml` | `public-approved-a` | `[self-hosted, Windows, X64, zgmini-pc-control]` | false-only | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-job.yml` | `public-readonly-intake` | `ubuntu-latest` | false-only | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-process-inventory-readonly.yml` | `operating-process-snapshot` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | May select seat-06 for the fixed W04 maintenance request; default PC runner otherwise. Runtime/identity guards apply only to the effect. |
| `pc-publication-b.yml` | `approved-publication-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `qfr-r2-public-b-once.yml` | `qfr-r2-public-sqlite-once` | `[self-hosted, Windows, X64, zgmini-pc-control]` | false-only | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `qfr-r4-public-preflight-once.yml` | `qfr-r4-public-preflight` | `[self-hosted, Windows, X64, zgmini-pc-control]` | false-only | marker present | read-only preflight | Exact Owner/Main/source pin; R4 `--dry-run` only, no D1 queries/writes |
| `qfr-r4-publication-b-once.yml` | `public-qfr-publication-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | false-only | exact Owner/Issue/manifest/B comment | QFR-only one-key D1 B effect | Exact Q3 snapshot pin, one attempt, serialized with private publication lane, existing R4 source gate and exact remote readback |
| `agent-handoff-pc-failure-intake.yml` | `report-public-controller-guard` | `ubuntu-24.04` | false-only | marker present | public diagnostic receipt | Exact completed Owner-origin PC run only; hosted metadata/report path |
| `consumption-r5-readback-tests.yml` | `consumption-readback` | `ubuntu-latest` | none | no private predicate | hosted test | Source/readback contract tests only |
| `controller-update-approval-preflight.yml` | `preflight` | `ubuntu-latest` | none | no private predicate | hosted preflight | Non-operating approval/source analysis |
| `maintenance-runner-seat-contract-tests.yml` | `seat-contracts` | `ubuntu-24.04` | none | no private predicate | hosted test | Runner seat contract tests only |
| `pc-gmh-exact-retire-once.yml` | `gmh-exact-retire` | `[self-hosted, Windows, X64, zgmini-pc-control]` | false-only | marker present | exact one-shot task retirement | Owner/repository/Main/issue-title/label/attempt pinned |
| `pc-host-inventory-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | hosted source CI | Owner PR on same public repository/Main only |
| `pc-job.yml` | `owner-missing-label-notice` | `ubuntu-latest` | none | no private predicate | public intake notice | Exact Owner and issue identity; no PC execution effect |
| `pc-process-inventory-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | hosted source CI | Owner PR on same public repository/Main only |
| `pc-process-inventory-readonly.yml` | `acknowledge-request` | `ubuntu-24.04` | none | no private predicate | intake acknowledgement | Title-bound acknowledgement only |
| `pc-process-inventory-readonly.yml` | `report-execution-status` | `ubuntu-24.04` | none | no private predicate | result report | Bounded status receipt when operating Job does not succeed |
| `pc-work-monitor-windows-regression.yml` | `windows-powershell` | `windows-latest` | false-only | marker present | hosted source CI | Owner PR on same public repository only |
| `process-inventory-unstarted-receipt.yml` | `original-issue-failure-receipt` | `ubuntu-24.04` | false-only | marker present | public failure receipt | Exact failed original read-only run provenance |
| `public-a-pin-failure-receipt.yml` | `record-public-a-verifier-failure` | `ubuntu-24.04` | false-only | marker present | public failure receipt | Exact failed Owner A verification run provenance |
| `sec-directory-d1-contract-2292.yml` | `sec-directory-contract` | `ubuntu-latest` | none | no private predicate | hosted test | D1 contract-only validation; no operating PC runner |
| `pc-shared-issue-admission.yml` | `inspect-known-approval-issue` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-shared-issue-admission.yml` | `public-inspect-known-approval-issue` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-theme-r54-evidence-once.yml` | `r54-raw-evidence-once` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-theme-r54-readiness-once.yml` | `r54-readiness-once` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-watchdog-b-upgrade-once.yml` | `watchdog-b-approved-only` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-watchdog-guardian-activate-once.yml` | `guardian-watchdog-activation-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-writer-b-source-once.yml` | `writer-source-approved-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | true-only | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-writer-insert-preview-once.yml` | `exact-writer-insert-preview-a` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pc-writer-provider-flags-once.yml` | `provider-flags-approved-b` | `[self-hosted, Windows, X64, zgmini-pc-control]` | mixed | marker present | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `policy-cas-windows.yml` | `windows-cas` | `windows-2025` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `pr-review-risk-policy-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `provider-flags-b-source-ci.yml` | `provider-flags-contract` | `ubuntu-24.04` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-event-negative-contract-ci.yml` | `hosted-negative-contracts` | `ubuntu-24.04` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-intake-regression-observer.yml` | `observe` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-migration-job-inventory-audit.yml` | `audit` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-native-writer-b-observe-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-native-writer-b-run-observation.yml` | `observe` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-observer-runner-env-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-pc-failure-observe-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-pc-failure-run-observation.yml` | `observe` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-source-ci-windows-migration-tests.yml` | `workflow-boundaries` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-writer-b-failure-observe-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `public-writer-b-run-observation.yml` | `observe` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `sec-core-fourfile-writer-b-ci.yml` | `source-contract` | `ubuntu-latest` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `sec-core-structural-insert-test.yml` | `source-only` | `ubuntu-latest` | none | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `shared-admission-public-source-ci.yml` | `regression` | `ubuntu-24.04` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `single-operating-pc-readonly.yml` | `verify-operating-seat` | `[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]` | none | see validator/dependency | effect-specific operating scope | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `w04-r6-dol-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `w05-publication-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `w06-task-create-b-public-source-ci.yml` | `hosted-source` | `windows-latest` | false-only | marker present | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `writer-b-git-environment-diagnostics.yml` | `linux-git-environment` | `ubuntu-latest` | false-only | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |
| `writer-b-git-environment-diagnostics.yml` | `windows-git-environment` | `windows-latest` | false-only | see validator/dependency | D hosted/source or GitHub metadata | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |







## 1st-pass Job-level results

The matrix contains **115 Job rows across all 90 current workflow files**.

| Initial group | Jobs | Interpretation |
|---|---:|---|
| No `repository.private` predicate | 17 | Neither `repository.private == true` nor `repository.private == false` appears in the Job block; trigger/dependency admission still applies. |
| Private-only | 16 | Specific host/effect paths; keep restricted unless separately approved. |
| Mixed Private/Public | 35 | Public path exists in addition to legacy Private route; verify validator parity and effect scope. |
| Public guard | 41 | Explicit `repository.private == false` guard; not necessarily a self-hosted route. |

| **Total** | **116** | Canonical Main inventory snapshot; 116 rows are listed. Hosted-row drift remains advisory. |

### Private-only self-hosted review queue (16 Jobs)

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
- pc-job.yml / approved-pc-job (a separate Public A route already exists)
- pc-publication-b.yml / approved-publication-b
- pc-shared-issue-admission.yml / inspect-known-approval-issue (a separate Public hosted inspection Job exists)
- pc-theme-r54-evidence-once.yml / r54-raw-evidence-once
- pc-watchdog-b-upgrade-once.yml / watchdog-b-approved-only
- pc-watchdog-guardian-activate-once.yml / guardian-watchdog-activation-b
- pc-writer-b-source-once.yml / writer-source-approved-b

### Specific high-priority semantic reviews

The Public Owner read-only Source A path for Inflation19 was restored by PR #4890. Its dedicated hosted source CI passed 29/29 and the internal validator independently checks fixed repository/owner/sender/author IDs, Main ref, exact Owner login/title/label, opened event and first attempt. The legacy Private path remains. This is a fixed read-only host diagnostic, not Writer installation.

1. ci-approval-event-intake.yml / observe-source-completion — Private-only self-hosted source-completion observer. It is not the general PR source-CI gate; a separate GitHub-hosted Public observer handles Public publication/source completion. Keep the host-local observer scoped.
2. pc-inflation19-writer-source-a.yml / read-only-source-identity — Public Owner route restored by #4890; internal validator repeats fixed repository/owner/sender/author IDs, Main ref, Owner login, title and label. Dedicated hosted Source CI #46487657081 passed 29/29. Keep it read-only; no Writer install or execution.
3. pc-theme-r54-evidence-once.yml / r54-raw-evidence-once — Raw evidence may be sensitive; retain Private-only unless a separate explicit Public data-exposure design authorizes otherwise.
4. 35 mixed self-hosted Jobs — A YAML Public branch is not proof of a safe Public path. Check each invoked validator.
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

Baseline: `f92d61fc6cb04b95218cd20d8636eef10237316e`.

#4890 moved `pc-inflation19-writer-source-a.yml / read-only-source-identity` from Private-only to mixed Public/Private. Its Public Owner branch is mirrored by `infl19-writer-source-a-public-owner-source-ci.yml / source-contract`.

- Active Workflow files: **91**.
- Top-level Jobs: **116**.
- Files containing `github.event.repository.private == true`: **39**.
- Exact predicate occurrences: **55**.
- Jobs with a Private predicate: **51**.
- Private-only Jobs: **16**.
- Mixed Private/Public Jobs: **35**.
- Public-guard Jobs: **41**.
- Jobs with no `repository.private == true` predicate: **64** (40 Public-guard plus 24 without either Private predicate).

The canonical assertions live in `tests/public-migration-job-inventory.test.mjs`. The matrix includes one row for every current Main Job, including the Provider Flags source CI, Public Migration audit workflow, Inflation19 Writer Source A Public Owner source CI, Public Event Negative Contract CI, and the fixed QFR R2 Public Owner one-shot B. PR #4921 removed the retired Wide Scout monitoring suite; its removed workflow/Job rows are not part of this baseline.

### Verified scope examples

- Ordinary source/test/observer Jobs run on GitHub-hosted runners and do not require an operating-PC ACL, Controller, or Writer receipt.
- The Public Owner Source A route for Inflation19 has matching Workflow and internal validator checks; read-only source identity only, no Writer install or Task/Provider/D1 writes.
- Private-only B/Writer/Publisher/Watchdog/raw-evidence Jobs remain scoped; they are not treated as general development prerequisites.
- Mixed Public/Private Jobs retain both paths; each Public path is separately constrained by fixed Owner/repository/event/request validation.

### Governance limitations

Classic `main` branch protection could not be read through the current integration (HTTP 403). Required Checks, approval count, bypass actors and protected-environment reviewers remain **UNKNOWN**. The ruleset API read returned an empty list but historical Owner records describe `ZGMINI-main-safety`; this discrepancy requires an Owner/admin readback.

This inventory and its CI parity assertion improve drift detection but do not yet constitute a blanket guarantee: all 35 mixed Jobs and 16 Private-only Jobs require continuing effect-by-effect semantic acceptance, and merge-governance settings remain partially unknown.


### 2026-12-16 QFR public one-shot B scope

`qfr-r2-public-b-once.yml / qfr-r2-public-sqlite-once` is a dedicated Public-guard self-hosted effect, not a relaxation of the existing Private-only Writer B or Publication B workflows. It is Main/Owner/repository-ID/Issue-title/label/attempt pinned and accepts one exact product Main source SHA plus one exact Census ZIP SHA. Its only operational effect is the existing R2 append-only QFR snapshot/chunk to the PC SQLite followed by existing R3 read-only stored-source verification. It does not read or write D1, alter score/weights, deploy Worker/page assets or change Task cadence. Its CI and actual run receipt are tracked separately from the source inventory row.


### 2026-12-16 QFR R4 public read-only preflight

`qfr-r4-public-preflight-once.yml / qfr-r4-public-preflight` is a separate Public-guard self-hosted Job on the same PC Runner. It accepts only an Owner-created `issues.opened` request with the exact QFR R4 preflight title/label and pinned product Main SHA. It invokes only `EARNINGS_CENSUS_QFR_R4_D1_ONCE.mjs --dry-run`, requires the current R2 ZIP SHA, R3 snapshot SHA and `sourceStoredAt`, validates the clean dual-source publisher/operational checkpoints and the local QFR SQLite projection, and asserts zero provider HTTP, SQLite writes, D1 queries/writes, score changes, Worker deployment and config writes. It is not a publication request and confers no D1 authorization. The existing Private-only Publication B workflow and the one-use approval/manifest in #2089/#2768 remain unchanged.


### 2026-12-16 QFR public one-shot D1 publisher

`qfr-r4-publication-b-once.yml / public-qfr-publication-b` is a QFR-only Public-guard B effect. It deliberately does not relax the generic `pc-publication-b.yml` Private-only / proposal-only contract. The new route admits only an Owner-created Main `issues.opened` request with the fixed public control repository/Owner IDs, exact title, `pc-publication` label, and first attempt. It uses the existing PC publication executor, lease/ledger, dual-source Publisher/Operational verification and one-key D1 readback. The separate B approval issue/comment is mandatory. Its new manifest additionally pins the exact QFR ZIP SHA, SQLite snapshot SHA, `sourceStoredAt` and observed quarter, which are compared against the executor's live read-only R4 preflight before APPLY. D1 writes are capped at one; retries are zero; any ambiguous result remains `STATE_UNKNOWN` and is never replayed. No score/cache, other D1 key, SQLite source, Worker/site, page UI or Task cadence changes are in scope.
