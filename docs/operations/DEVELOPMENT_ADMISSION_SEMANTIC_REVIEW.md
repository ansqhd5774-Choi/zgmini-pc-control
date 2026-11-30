# Development Admission Semantic Review — Mixed and Private-only Jobs

Audit date: 2026-12-01 KST  
Main baseline: `b0a19fbb521dbc16a8e7f83839272506d5874200`  
Repository: `ansqhd5774-Choi/zgmini-pc-control` (Public)

## Scope and result

This review examines the 35 mixed Private/Public Jobs and the 16 Private-only Jobs in the current 80-workflow / 99-Job inventory. It asks whether each gate blocks ordinary source development, whether its Public branch is protected by equivalent identity/provenance validation, and whether a Private-only restriction protects a specific privileged or sensitive operation.

**Result:** no confirmed mixed Job acts as a global prerequisite for ordinary source development or standard GitHub-hosted source CI. The mixed Public paths are generally scoped Owner diagnostics, failure intake, or fixed/approved one-shot operations. The 16 Private-only Jobs protect host-local observers, sensitive evidence, or privileged B effects. Do not remove those restrictions in bulk.

A Public branch in YAML is not accepted as sufficient proof: the invoked validator, source/manifest pin, and effect contract also need to match.

## A. 35 Mixed Private/Public Jobs — semantic disposition

| Workflow / Job | Public branch purpose | Internal / effect contract | Disposition |
|---|---|---|---|
| `agent-handoff-candidate-selector.yml / verify-and-select-candidates` | Owner-controlled dispatch/push and fixed repository/owner admission | Selector/dispatcher uses repository admission contract; downstream board depends on successful selector | Keep; verify upstream dependency on every downstream path |
| `agent-handoff-deep-diagnostics.yml / handoff-evidence-and-conditional-simulation` | Owner dispatch, scheduled repository-owned diagnostics, or Owner-authored labeled Issue | Fixed handoff contract and source event checks; diagnostic/simulation path, not arbitrary checkout | Keep; schedule is repository-owned, Issue path Owner-only |
| `agent-handoff-pc-failure-intake.yml / enqueue-confirmed-failures` | Completed fixed PC job failure workflow only | Workflow ID 404502862, Main branch, Owner actor/head repository IDs; `pc-failure-producer.mjs` checks original Run/attempt, bot receipt, JSON/TXT result pair, source/request identity and dedup before incident routing | Keep; failure follow-up only, no PC retry/install |
| `agent-handoff-pc-failure-intake.yml / verify-and-select-after-failure-intake` | Same fixed source workflow or Owner dispatch | Same origin contract; selector consumes verified failure-intake output | Keep; dependent follow-up |
| `agent-handoff-pc-failure-intake.yml / authenticated-readonly-board-after-selection` | Same fixed source workflow/Owner dispatch | Requires verified upstream enqueue/selection Jobs; board is read-only | Keep; do not make directly invocable |
| `agent-handoff-proactive-diagnostics.yml / newest-first-diagnostic-scanner` | Owner dispatch, scheduled scan, or Owner-authored labeled Issue | Fixed repository/owner/actor and Issue author IDs, Main and handoff contract | Keep; repository-owned schedule and fixed Owner Issue only |
| `agent-handoff-queue-board.yml / authenticated-readonly-board` | Owner dispatch or repository-owned schedule | `queue-board-runner.mjs` verifies fixed repository, source workflow names, Main branch, successful completion, Owner actor and run attempt before reading board | Keep; read-only board |
| `agent-handoff-writer-b-failure-intake.yml / enqueue-verified-writer-b-failures` | Completed fixed Writer B source workflow only | Workflow ID 409924452, Main branch, Owner actor/head repository IDs; producer verifies original bot receipt, result pair, request/manifest identity and dedup; failure post-processing only | Keep; never installs or retries Writer B |
| `agent-handoff-writer-b-failure-intake.yml / verify-and-select-after-failure-intake` | Same fixed Writer B source workflow or Owner dispatch | Consumes verified receipt/failure facts; no Writer install | Keep; dependent follow-up |
| `agent-handoff-writer-b-failure-intake.yml / authenticated-readonly-board-after-selection` | Same fixed source workflow/Owner dispatch | Requires upstream intake and selection success; board is read-only | Keep; no direct unauthenticated path |
| `agent-handoff.yml / route-sanitized-incident` | Owner-authored/opened or Owner-labeled handoff Issue | Exact Owner actor and Issue-author IDs, Main, label, schema markers; validates original result/receipt before writing handoff metadata | Keep; bounded incident routing |
| `agent-handoff.yml / record-verified-return` | Owner response to existing handoff Issue | Exact Owner actor/Issue-author, no PR issue, expected labels and result schema; stores verified return receipt | Keep; bounded receipt write |
| `agent-handoff.yml / record-work-progress` | Owner response with exact work-update schema and labels | Same Owner and Issue provenance; validates update before recording immutable receipt | Keep; bounded progress receipt |
| `agent-handoff.yml / verify-and-select-after-intake` | Downstream from verified handoff intake | Requires previous result and Main ref; queue dispatcher independently verifies allowed source workflow, success and Owner | Keep; dependent path |
| `agent-handoff.yml / authenticated-readonly-board-after-selection` | Downstream from handoff intake/selection | Requires upstream successful Jobs; board reads authenticated backlog and receipts | Keep; dependent read-only path |
| `ci-approved-writer-b-once.yml / verify-native-receiver` | Separate Public receiver admission via explicit opt-in and bot-originated dispatch | Requires `ZGMINI_CI_NATIVE_WRITER_B_ENABLED`, Public opt-in, fixed repository, GitHub Actions Bot sender/actor, Main ref, exact effect `B_WRITER_SOURCE`, independent native grant, exact approval manifest/hash, installed policy, CAS lease/backup/rollback/readback | Keep; this is a privileged B install path, not general Writer source CI |
| `ci-failure-issue-intake.yml / record-verified-failure` | Public/Private completed workflow failure observer | `scripts/ci-failure-issue.mjs` accepts only fixed repository/workflow allowlist, exact Run/attempt/job/step and Public repository provenance before incident creation; GitHub-hosted Ubuntu, not operating PC | Keep; failure-ledger automation, not source PR gate |
| `pc-approved-runtime-a-once.yml / read-approved-runtime` | Owner-authenticated fixed A read-only runtime request | `windows-runtime-mode-a/run.mjs::verifyARequest` repeats fixed repo/owner/actor/sender/Issue-author IDs, Main ref, exact issue/attempt; fixed inventory/read-only scope | Keep; Public A read-only route already implemented |
| `pc-er1-dec31-symbol-batch-a.yml / batch` | Owner-authenticated approved December batch request | `er1-dec31-symbol-batch-a-entry.mjs` revalidates identity, exact issue/schema/date/source SHA/symbol allowlist and one-shot; call caps and prohibited Core/D1/scheduler/public raw effects remain | Keep; separately approved fixed B scope, not generic development |
| `pc-er1-dec31-symbol-batch-a.yml / resume-pair` | Owner-authenticated two-symbol pair-only resume | Same internal validator; exact original Issue/source lineage, two symbols, original one-shot marker, max 2 provider calls, retries 0, no Core/D1/scheduler/public raw/deployment | Keep; narrowly bounded recovery |
| `pc-er1-nov-forecast-shadow.yml / saved-forecast-shadow` | Owner-authenticated fixed saved-data shadow request | Exact Owner/repo/Issue title/label/Main; saved inputs only, query-only SQLite, no provider calls, no Core/D1/scheduler or existing-feed changes | Keep; read-only shadow |
| `pc-er1-nov30-capture.yml / capture` | Owner-authenticated November one-shot capture | Exact issue/schema/date, approval label/manifest, source SHA/script hash, maximum 30 provider calls, retries 0; no Core/D1/scheduler/existing feed/public raw changes; create-only one-shot marker | Keep; existing approved B scope only |
| `pc-er1-nov30-full.yml / november-full` | Owner-authenticated approved November Full B request | Existing manifest/source pin/output key; max 17 provider calls, retries 0; D1 writes only within the explicitly bounded score-publish phase (max 1), no Core/scheduler/existing-feed/public-raw/direct deployment | Keep; do not expand the B manifest |
| `pc-er1-nov30-saved-actual-audit.yml / saved-audit` | Owner-authenticated fixed historical audit | Exact source/date/cohort/schema/approval pins; saved input only, query-only SQLite, provider calls 0 and no publish/Writer/Task effect | Keep; read-only historical audit |
| `pc-host-inventory-readonly.yml / operating-pc-inventory` | Owner-authenticated fixed host inventory | `tools/pc-host-inventory-readonly.mjs::authenticate` checks repo/owner/sender/author IDs, Main and exact request; fixed hostname/seat/paths and sanitized read-only evidence | Keep; fixed host diagnostics only |
| `pc-host-inventory-readonly.yml / operating-c996-volume-identity` | Owner-authenticated fixed volume identity request | `tools/pc-volume-identity-readonly.mjs::authenticateVolumeIssue` repeats identity and fixed volume/path scope; Win32 read-only, no arbitrary path/CMD, writes 0 | Keep; fixed volume identity read-only |
| `pc-independent-cas-refresh-preflight.yml / refresh-preimage-readonly` | Owner-authenticated fixed maintenance refresh preflight | `tools/independent-cas-install.mjs::validateRefreshPreflightEvent` repeats repository/owner/actor/sender/author/Main and exact request; read-only preimage/receipt verification | Keep; preflight does not grant installation |
| `pc-inflation-19-inventory-b-once.yml / inflation19` | Owner-authenticated saved Inflation 19 inventory request | Exact script SHA/manifest, fixed data home/19 IDs, SQLite read-only/query_only, provider calls 0, retries 0, Core/DB/D1/scheduler writes 0 | Keep; read-only inventory |
| `pc-inflation19-public-diff-readonly-once.yml / compare` | Owner-authenticated fixed 19-item diff | Workflow and Node validator check exact repository/owner/actor/sender/author IDs, Main, title/schema/label; fixed 19 items, no Provider/Writer/Task/DB/D1 effect | Keep; read-only comparison |
| `pc-inflation19-public-preview-readonly-once.yml / inflation19_preview` | Owner-authenticated fixed 19-item preview | Same Public Owner identity contract and fixed 19-item request; preview/report only, no operational write | Keep; read-only preview |
| `pc-inflation19-public-runtime-readonly-once.yml / verify` | Owner-authenticated Public API/HTML validation for fixed 19 inputs and 4 score rows | Workflow and internal validator mirror fixed Owner/Repo/Main/ref contract; verification only | Keep; read-only public runtime validation |
| `pc-inflation19-writer-source-a.yml / read-only-source-identity` | Owner-authenticated fixed source identity observation | `transport/contract.mjs::validateEvent` repeats repo/owner/sender/author IDs, Main, Owner login, exact title/label and schema; fixed Task XML/source hashes; writes 0 | Keep; source identity read-only, not Writer install |
| `pc-process-inventory-readonly.yml / operating-process-snapshot` | Owner-authenticated process inventory request | Fixed repository/owner/actor/sender/Issue-author IDs, Main and request schema; inventory only, no arbitrary command or state mutation | Keep; original #4734 consumed request remains historical/non-replayable |
| `pc-theme-r54-readiness-once.yml / r54-readiness-once` | Owner-authenticated R54 readiness metadata request | Existing readiness approval manifest and exact script SHA remain required; metadata/readiness only, no raw evidence release | Keep; distinguish from Private-only sensitive raw evidence |
| `pc-writer-insert-preview-once.yml / exact-writer-insert-preview-a` | Owner-authenticated fixed Writer insert preview | `writer-b/preview-entry.mjs::authorizePreviewRequest` repeats identity; fixed preview spec/SHA, exact source preimage, task XML read-only; PC source/task/DB/D1/provider writes 0 | Keep; preview only, no install/execute |
| `pc-writer-provider-flags-once.yml / provider-flags-approved-b` | Owner-authenticated existing Provider Flags B one-shot | Fixed repo/owner/actor/sender/author/Main, exact issue/title/label, existing B manifest, exact two `providers.env` keys, runCount 1, shared lock/backup/CAS/readback; public activation remains opt-in | Keep; B effect remains separately approved |

## B. 16 Private-only self-hosted Jobs — reason to retain

| Workflow / Job | Protected effect or data | Disposition |
|---|---|---|
| `ci-approval-event-intake.yml / observe-source-completion` | Host-local source completion observer after approval-file push. Separate GitHub-hosted Public observer already exists. | Keep Private-only; not a general PR/source CI prerequisite. |
| `ci-approved-a-once.yml / verify-native-receiver` | Native receiver host admission and installed receiver state. | Keep on host-local receiver path; no general source development dependency. |
| `cnn-sidecar-b-once.yml / cnn-sidecar-approved-onefile` | Approved CNN Sidecar B one-file effect. | Keep Private-only pending separate Public-effect security design. |
| `pc-approved-runtime-b-once.yml / approved-runtime-b` | Runtime B approved operation. | Keep; requires exact B approval/host admission. |
| `pc-approved-runtime-b-once.yml / r47-cmd-onefile-b` | One-file command B effect. | Keep; do not enable by Public migration alone. |
| `pc-approved-runtime-b-once.yml / w05-r304-service-bls-once` | Service B one-shot effect. | Keep; host service effect. |
| `pc-employment-r6-registered-data-once.yml / r6-registered-b` | Employment R6 registered-data B workflow. | Keep; exact approved data/effect scope required. |
| `pc-er1-nov-forecast-publish.yml / saved-forecast-publish` | Forecast publication effect. | Keep; publishing is distinct from shadow/read-only. |
| `pc-inflation-official-manual-b-once.yml / inflation-official-manual-b` | Official manual B operation. | Keep; fixed approved effect, not ordinary development. |
| `pc-job.yml / approved-pc-job` | Legacy private PC-job route; separate Public Owner A route exists. | Keep legacy route; use Public A only for its fixed scope. |
| `pc-publication-b.yml / approved-publication-b` | Publication B effect. | Keep; publication approval boundary. |
| `pc-shared-issue-admission.yml / inspect-known-approval-issue` | Host-local issue admission inspection; separate GitHub-hosted Public inspection Job exists. | Keep legacy host path; use hosted read-only inspection where scoped. |
| `pc-theme-r54-evidence-once.yml / r54-raw-evidence-once` | Raw R54 evidence. | Keep Private-only due data exposure/sensitivity; require separate explicit data-release approval. |
| `pc-watchdog-b-upgrade-once.yml / watchdog-b-approved-only` | Watchdog B upgrade. | Keep; privileged host change/upgrade effect. |
| `pc-watchdog-guardian-activate-once.yml / guardian-watchdog-activation-b` | Guardian Watchdog B activation. | Keep; privileged activation effect. |
| `pc-writer-b-source-once.yml / writer-source-approved-b` | Native Writer B source installation. | Keep; manifest, host ACL proof, CAS, backup, rollback and readback required. |

## C. Cross-cutting decision

1. Do not remove Private guards from the 16 Private-only jobs as a batch.
2. Do not treat a Public branch in YAML as sufficient: its Node validator and exact effect manifest must independently validate the same repository/Owner/source/event scope.
3. Do not require these host/Writer/Controller/ACL receipts for ordinary source PRs or GitHub-hosted source CI.
4. For mixed jobs that contain a permitted B effect, preserve separate effect enable variables, exact manifest/source pins, one-shot claim, lock/lease, backup/CAS, rollback and terminal receipt.
5. When a Public branch can only perform a read-only or source-only operation, do not accidentally expose the neighboring B effect in the same workflow.

## D. Known unknowns

- Classic `main` branch-protection / Required Checks readback remains unavailable to the current integration (HTTP 403). Required approvals, bypass actors and environment reviewers must be read back by Owner/admin.
- The visible Rulesets API returned an empty list while historical Owner issue records mention an active `ZGMINI-main-safety` ruleset. Treat as unresolved, not absent.
- No live operating-PC request or effect was executed for this semantic review. All conclusions are source/manifest/CI evidence only.

## E. Final disposition

No mixed Job reviewed here was identified as a global general-development gate. The mixed routes are scoped to Owner-authenticated diagnostics/failure intake, fixed approved read-only workflows, or separately approved one-shot effects. The 16 Private-only Jobs protect host-local or privileged/sensitive operations and are intentionally retained.

This review does not authorize additional Public effects, dispatch, Writer/Provider/Publisher activity, or operating-PC/isolated-PC access.
