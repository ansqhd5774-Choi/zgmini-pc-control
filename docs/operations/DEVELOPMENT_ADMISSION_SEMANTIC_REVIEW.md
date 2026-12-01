# Development Admission Semantic Review — Mixed and Private-only Jobs

Audit date: 2026-12-01 KST  
Audited Main commit: `f92d61fc6cb04b95218cd20d8636eef10237316e`
Repository: `ansqhd5774-Choi/zgmini-pc-control` (Public)

## Scope and result

This review examines the 36 mixed Private/Public Jobs and the 15 Private-only Jobs in the current 82-workflow / 104-Job inventory. It asks whether each gate blocks ordinary source development, whether its Public branch is protected by equivalent identity/provenance validation, and whether a Private-only restriction protects a specific privileged or sensitive operation.

**Result:** no confirmed mixed Job acts as a global prerequisite for ordinary source development or standard GitHub-hosted source CI. The mixed Public paths are generally scoped Owner diagnostics, failure intake, or fixed/approved one-shot operations. The 15 Private-only Jobs protect host-local observers, sensitive evidence, or privileged B effects. Do not remove those restrictions in bulk.

A Public branch in YAML is not accepted as sufficient proof: the invoked validator, source/manifest pin, and effect contract also need to match.

## A. 36 Mixed Private/Public Jobs — semantic disposition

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
| `ci-approved-writer-b-once.yml / verify-native-receiver` | Separate Public receiver admission via explicit opt-in and bot-originated dispatch | Exact repository/Owner/Bot origin, Main, first attempt, fixed B effect and exact request/source/manifest are checked. `classifyAutomaticApproval` reports a policy decision separately from execution readiness; the observer remains `CONTRACT_MATCH_ONLY` with execution false. The downstream native preflight independently checks installed grant/host and transaction readiness before any effect. | Keep; privileged B path, not general Writer source CI; approval telemetry is not execution permission |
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
| `pc-inflation-19-inventory-b-once.yml / inflation19` | Owner-authenticated saved Inflation 19 inventory request | Exact script SHA/manifest, fixed data home/19 IDs, SQLite read-only/query_only, provider calls 0, retries 0, Core/DB/D1/scheduler writes 0 | Keep; read-only inventory |
| `pc-inflation19-public-diff-readonly-once.yml / compare` | Owner-authenticated fixed 19-item diff | Workflow and Node validator check exact repository/owner/actor/sender/author IDs, Main, title/schema/label; fixed 19 items, no Provider/Writer/Task/DB/D1 effect | Keep; read-only comparison |
| `pc-inflation19-public-preview-readonly-once.yml / inflation19_preview` | Owner-authenticated fixed 19-item preview | Same Public Owner identity contract and fixed 19-item request; preview/report only, no operational write | Keep; read-only preview |
| `pc-inflation19-public-runtime-readonly-once.yml / verify` | Owner-authenticated Public API/HTML validation for fixed 19 inputs and 4 score rows | Workflow and internal validator mirror fixed Owner/Repo/Main/ref contract; verification only | Keep; read-only public runtime validation |
| `pc-inflation19-writer-source-a.yml / read-only-source-identity` | Owner-authenticated fixed source identity observation | `transport/contract.mjs::validateEvent` repeats repo/owner/sender/author IDs, Main, Owner login, exact title/label and schema; fixed Task XML/source hashes; writes 0 | Keep; source identity read-only, not Writer install |
| `pc-process-inventory-readonly.yml / operating-process-snapshot` | Owner-authenticated process inventory request | Fixed repository/owner/actor/sender/Issue-author IDs, Main and request schema; inventory only, no arbitrary command or state mutation | Keep; original #4734 consumed request remains historical/non-replayable |
| `pc-theme-r54-readiness-once.yml / r54-readiness-once` | Owner-authenticated R54 readiness metadata request | Existing readiness approval manifest and exact script SHA remain required; metadata/readiness only, no raw evidence release | Keep; distinguish from Private-only sensitive raw evidence |
| `pc-writer-insert-preview-once.yml / exact-writer-insert-preview-a` | Owner-authenticated fixed Writer insert preview | `writer-b/preview-entry.mjs::authorizePreviewRequest` repeats identity; fixed preview spec/SHA, exact source preimage, task XML read-only; PC source/task/DB/D1/provider writes 0 | Keep; preview only, no install/execute |
| `pc-writer-provider-flags-once.yml / provider-flags-approved-b` | Owner-authenticated existing Provider Flags B one-shot | Fixed repo/owner/actor/sender/author/Main, exact issue/title/label, existing B manifest, exact two `providers.env` keys, runCount 1, shared lock/backup/CAS/readback; public activation remains opt-in | Keep; B effect remains separately approved |

### P1 delta — Native Writer B approval and execution readiness are separate (PR #4909)

PR #4909 (merged at `90179b82513d8a9cd580722614bac34afc6f55c4`) changed the B classifier so that approval is no longer coupled to operational readiness.

**Approval decision**
- An exact existing Owner-approved manifest OR an exact independently installed B effect preauthorization may satisfy the authorization source.
- The request, effect, target, source hashes, policy revision and one-shot facts remain required.
- The installed preauthorization path is not a generic Owner bypass: the observer checks the effect is `B_WRITER_SOURCE`, the installed enablement is true, the policy revision equals the installed control SHA, and the adapter SHA is well-formed. Public visibility additionally requires that installed grant.

**Execution readiness remains independent**
- `diagnoseBAutomaticExecutionReadiness` separately reports missing `lockLeasePass`, `backupPass` and `receiptDurable`.
- Missing any of these yields `WAIT_FOR_EXECUTION_PREFLIGHT`; the diagnosis itself always returns `executionAuthorized=false`.
- `observeNativeReceiver` reports the automatic-approval decision and readiness separately. Even on `AUTO_APPROVE`, the observer returns `canExecute=false`, `canInstall=false`, `executionAuthorized=false`, and `operationalWrites=0`. Its `CONTRACT_MATCH_ONLY` status is not an execution grant.
- The actual Writer B workflow remains separately guarded by the native receiver enable variable, Public opt-in where applicable, GitHub Actions Bot origin, Main ref, first attempt, and the independent native preflight/transaction path. Approval observation alone cannot run the installer.

**Regression evidence**
- `tests/abc-auto-approval.test.mjs`: exact manifest and installed-policy approval paths, exact-scope denial, and separate readiness diagnosis.
- `tests/ci-native-receiver-observe.test.mjs`: policy-backed approval is observable without enabling execution; a missing exact request pin is denied.
- PR #4909 exact-head Policy CI #46494957042, Intake regression #46494957063, Public Migration Audit #46494957025 and Native Writer review #46494957004 all succeeded.

**Disposition:** This change removes the previous false coupling between approval and readiness, but it does not bypass the installed native grant or execution preflight. Keep the B effect isolated from general source/PR admission and do not treat `AUTO_APPROVE` as authorization to perform the effect.

## B. 15 Private-only self-hosted Jobs — reason to retain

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
| `pc-watchdog-b-upgrade-once.yml / watchdog-b-approved-only` | Watchdog B upgrade. | Mixed: existing read-only intents remain Private-only; only exact Owner-authenticated Public R7 recovery bootstrap is admitted with its approved two-file manifest and live seven-file #4938 CAS. |
| `pc-watchdog-guardian-activate-once.yml / guardian-watchdog-activation-b` | Guardian Watchdog B activation. | Keep; privileged activation effect. |
| `pc-writer-b-source-once.yml / writer-source-approved-b` | Native Writer B source installation. | Keep; manifest, host ACL proof, CAS, backup, rollback and readback required. |

## C. Cross-cutting decision

1. Do not remove Private guards from the 15 Private-only jobs as a batch.
2. Do not treat a Public branch in YAML as sufficient: its Node validator and exact effect manifest must independently validate the same repository/Owner/source/event scope.
3. Do not require these host/Writer/Controller/ACL receipts for ordinary source PRs or GitHub-hosted source CI.
4. For mixed jobs that contain a permitted B effect, preserve separate effect enable variables, exact manifest/source pins, one-shot claim, lock/lease, backup/CAS, rollback and terminal receipt.
5. When a Public branch can only perform a read-only or source-only operation, do not accidentally expose the neighboring B effect in the same workflow.

## D. Known unknowns

- Classic `main` branch-protection / Required Checks readback remains unavailable to the current integration (HTTP 403). Required approvals, bypass actors and environment reviewers must be read back by Owner/admin.
- The visible Rulesets API returned an empty list while historical Owner issue records mention an active `ZGMINI-main-safety` ruleset. Treat as unresolved, not absent.
- No live operating-PC request or effect was executed for this semantic review. All conclusions are source/manifest/CI evidence only.

## E. Final disposition

No mixed Job reviewed here was identified as a global general-development gate. The mixed routes are scoped to Owner-authenticated diagnostics/failure intake, fixed approved read-only workflows, or separately approved one-shot effects. The 15 Private-only Jobs protect host-local or privileged/sensitive operations and are intentionally retained.

## F. Current Main re-audit — 2026-12-01

Exact current Main baseline: `f92d61fc6cb04b95218cd20d8636eef10237316e`.

- Workflow files / top-level Jobs: **82 / 104**.
- Public-only guard Jobs: **32**; Jobs without either Private predicate: **21**.
- Total Jobs without `repository.private == true`: **53**.
- Self-hosted Jobs: **55**.
- Jobs with `repository.private == true`: **51**, of which **36 Mixed** and **15 Private-only**.
- Private predicate occurrences: **55** across **39** workflow files.
- Mixed Jobs: **34 self-hosted Windows jobs** and **1 GitHub-hosted Ubuntu job**.
- All 36 Mixed Job blocks contain both the Private and Public branches. The 33 Owner-origin Public branches contain the fixed repository/Owner numeric identity and immutable Owner actor identity. The two special Public branches are not Owner-identity omissions:
  - `ci-approved-writer-b-once.yml / verify-native-receiver`: GitHub Actions Bot sender ID 41898282, Bot type/login, explicit Public and execution opt-ins, fixed B effect, exact source/request/manifest and one-shot checks. `native-receiver-observe.mjs` itself remains non-authorizing; the native executor separately runs preflight before execute.
  - `ci-failure-issue-intake.yml / record-verified-failure`: GitHub-hosted Ubuntu; the public route is a metadata-only CI failure observer. `scripts/ci-failure-issue.mjs` restricts source workflow names/paths and verifies the immutable Run/Attempt identity and Bot provenance before creating an incident. Its Public path now checks numeric Owner IDs on both base and head repository objects in the exact-attempt API readback; the Native Writer B Bot path also rechecks Bot ID/login and `main` against that readback (PR #5008).
- No Mixed Job uses `pull_request` or `pull_request_target` as its workflow event. Issue, issue-comment, Owner dispatch, schedule and fixed workflow_run routes remain distinct; the called validator is still part of admission.
- Existing Handoff validators independently re-check the fixed repository, Owner issue provenance, allowed source workflow, source Run conclusion/actor/branch/attempt and dependent-board workflow reference. PC/Writer failure intake only records verified failure evidence; it does not retry or install the failed effect.

### Current Main hosted lifecycle workflows

The two lifecycle workflows added after the earlier 78/97 snapshot account for the increase to 80/99. Both are GitHub-hosted Ubuntu jobs and have no `repository.private` predicate:

- `development-lifecycle-source-tests.yml / development-lifecycle-source-contracts`: runs the lifecycle source-contract regression tests on `ubuntu-24.04`; it checks source behavior and does not dispatch a self-hosted Runner.
- `development-lifecycle.yml / maintain-source-and-receipts`: runs on `ubuntu-24.04`, checks fixed repository/Owner provenance, and is explicitly advisory (`continue-on-error: true`). The current Main workflow uses read-only `contents` and `pull-requests` permissions, plus bounded `issues: write` and `actions: read`; it checks out `main` with persisted credentials disabled. It is not a PC execution route or a general development admission gate.

These two Jobs change the inventory denominator, not the existing Private-only or Mixed security dispositions. The earlier 78/97 figures are the pre-lifecycle-workflow snapshot and must not be presented as current.

### Read-only PC work versus repository writes

“Read-only” in these workflows describes the operating-PC/data effect, not zero writes to GitHub. The host inventory, volume identity and process inventory paths use `uploadResultPairAtomic` to create a sanitized JSON/TXT evidence pair in the repository and may post a bounded Issue comment. This explains their explicit `contents: write` / `issues: write` permissions. Their PC effect counters remain `operationalWrites=0`, `providerCalls=0`, `d1Writes=0`; this is not a claim that the GitHub evidence publication is write-free. Preserve the distinction in future reports and permission reviews.

### Current Main hosted Independent CAS workflows

The current Main inventory includes two hosted Independent CAS workflows:

- `independent-cas-main-candidate.yml / publish-candidate`: GitHub-hosted Ubuntu. It accepts only completed successful Main push runs from the fixed repository and head repository, first attempt; it builds/publishes a bounded deduplicated candidate through `tools/independent-cas-candidate-publish.mjs`. Its `issues: write` permission is a bounded GitHub candidate/receipt effect, not a self-hosted PC route.
- `independent-cas-main-intake-regression.yml / regression`: GitHub-hosted Ubuntu source/Intake regression on pushes to Main. It runs test suites and is not a PC execution path or a pre-merge admission gate.

These Jobs do not change the existing Private-only or Mixed disposition counts. They add one Public-guard hosted observer and one Job with no Private predicate.

### P2 — Main Candidate publisher accepts verified squash-merged PRs

The Candidate Publisher previously required at least two commit parents (`MERGE_COMMIT_REQUIRED`). The repository's PR path uses squash merge, which produces a one-parent commit; the publisher therefore failed twice for legitimate Main merge `a01bf0b4` even though exact merged PR #4961 existed. The check now uses a two-step GitHub read: the lightweight commit-associated PR list selects a unique exact `merge_commit_sha` / `main` / same-repository association; then `pulls/{number}` is fetched and must prove closed/merged state, fixed base/head Owner IDs, and Owner as merger. Only then is the first-parent diff used. This rejects an open reverse PR whose head happens to equal the Main SHA.

The publisher token gains only `pull-requests: read` for that association lookup. It retains `contents:read`, `actions:read`, bounded `issues:write`, exact SHA checkout, required CI, path-scope review, deterministic candidate ID, and deduplication. Candidate remains NOT_APPROVED; execution/install stay false.

### P2 — Writer B failure intake event-only gate

The Writer B Failure Intake workflow has only a `workflow_run` trigger. Three Job-level conditions nevertheless contained an unused `workflow_dispatch` alternative, despite the producer requiring `GITHUB_EVENT_NAME=workflow_run` and reading the source `workflow_run` payload. Removed those unreachable alternatives. The actual completed-run admission remains unchanged: fixed Writer B source workflow ID `409924452`, `issues` event, Main branch, fixed Owner actor/repository IDs, attempt 1, opt-in variable, and independent producer receipt/manifest validation. The three Jobs remain self-hosted and opt-in; no new dispatch or operational effect is enabled.

`tests/shared-resource-controller-independent.test.mjs` now asserts that the Writer B intake workflow contains no `workflow_dispatch` reference, while preserving the separately supported one-case manual recovery path in the PC Failure Intake workflow.

### P2 negative-contract coverage

A dedicated Hosted regression now enumerates the current Mixed Job blocks and verifies the per-Job Private/Public split, exact Owner or Bot provenance pins, absence of PR-trigger admission, and the two special source validators. The Public Event Negative Contract CI watches all Workflow YAML changes and the validator/test paths. This is source-level admission parity; it does not simulate self-hosted execution or replace a future exact per-effect acceptance test.



## WP-02 evidence refresh — latest Main `f92d61fc6cb04b95218cd20d8636eef10237316e`

This refresh advances the semantic-audit pointer from `1739ed98a08e678be0d643a3c6ce7483fc0e611c` to current Main after four additional commits. Those intervening commits added operating-process inventory source/evidence only; the Mixed workflow/Job membership is unchanged. The 36-row Mixed disposition table, 36-entry workflow-to-entrypoint/test trace fixture, and 82-workflow / 104-Job source inventory remain the acceptance set; the source test requires exact row parity and one trace per current Mixed Job.

The post-baseline provenance changes affecting the Mixed admission/effect paths were separately cross-reviewed and recorded in issue #4654:
- PR #5022: Public PC Failure, Native Writer B and Writer B failure observers gained stronger exact-run/base/head repository and actor/branch/attempt readback.
- PR #5029: Native A / Writer B Receiver and dispatch transport now pin Owner login, full base/head repository identity, visibility parity and non-empty source PR branch before any durable effect claim or dispatch POST.

The semantic rows remain effect-scoped: diagnostic/read-only paths do not become execution grants; B paths retain their existing approval, one-shot and host-preflight contracts; Private-only paths remain restricted. No Private guard was removed or broadly enabled by this evidence refresh.

The latest Main SHA pointer is checked against the inventory document by `tests/public-migration-job-inventory.test.mjs`. The hosted inventory audit must pass on this PR's exact head before this refresh is accepted. This remains source/document/test evidence only; no self-hosted dispatch or operating-PC effect was performed.
