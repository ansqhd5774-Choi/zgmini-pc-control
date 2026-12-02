# ZGMINI CI Failure Ledger — 2026-11-29

Canonical incident index: [Issue #4533](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4533)

## Snapshot method

A bounded sample of the newest 500 GitHub Actions runs was collected. The observed period was 2026-11-28 14:47:24Z–16:10:29Z. Counts below are not lifetime totals.

## Sample totals

| Conclusion | Count |
|---|---:|
| success | 144 |
| failure | 35 |
| cancelled | 30 |
| skipped | 291 |
| **Total** | **500** |

## Workflow breakdown

| Workflow | Total | Success | Failure | Cancelled | Skipped |
|---|---:|---:|---:|---:|---:|
| Controller Maintenance Source Tests | 51 | 10 | 31 | 10 | 0 |
| Controller B Submission | 54 | 9 | 4 | 0 | 41 |
| C996 R5 | 52 | 43 | 0 | 9 | 0 |
| PC Secret Scan | 52 | 41 | 0 | 11 | 0 |
| CI Failure Issue Intake | 156 | 31 | 0 | 0 | 125 |
| Native Approved A/Writer Publisher | 51 | 10 | 0 | 0 | 41 |
| CI Approval Event Intake | 51 | 0 | 0 | 0 | 51 |
| Agent Handoff Intake | 33 | 0 | 0 | 0 | 33 |

## Confirmed failure signatures

### A. Public Source completion observer job-count mismatch

Four Controller B Submission Runs failed at `observe-public-source` with `PUBLIC_CI_COMPLETION_JOB_EVIDENCE_UNVERIFIED`. The observer required exactly two Jobs, while the reviewed Source workflow contains three: `public-source-only`, `source-only`, and `successor-windows-powershell-parse`.

Runs:
- [46160703725](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46160703725)
- [46160621799](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46160621799)
- [46160128881](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46160128881)
- [46159645987](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46159645987)

Fix is in [PR #4531](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4531). The updated observer requires the exact three-job inventory, run-ID linkage, correct public/private outcomes, and exact successful PowerShell 5.1 AST step. Unexpected, duplicate, missing or failed jobs remain fail-closed.

### B. Historical Public Native A evidence-pin failures

Eight Source failures were inspected in detail. Six had four Public Native A preview tests returning `EVIDENCE_MISSING` instead of expected preview/rejection outcomes. This was associated with the old reviewed-workflow pin/fixture mismatch; the later #4503 PR aligned the source pin and fixture and the successor HEAD CI passed.

The historical Runs remain separate; no run replay or history rewrite was performed.

### C. Historical successor host-swap fixture failures

Two inspected Source failures showed `NATIVE_SUCCESSOR_PRIOR_RECEIPT_HOST_STOP` at `tests/ci-native-policy-successor-host-swap.test.mjs:43`. Later #4503 validation reported its host-swap guard suite passing. This does not establish one shared root cause for all 31 historical Source failures.

## CI failure intake coverage gap

The metadata-only CI failure intake omitted `ZGMINI CI Controller B Submission` from its explicit workflow allowlist and did not admit its inner `workflow_run` event. The four observer failures were therefore not automatically recorded by that intake.

PR #4531 now:
- Adds the exact Controller B workflow name and path to the intake allowlist.
- Admits the `workflow_run` inner event only for that exact Controller B workflow.
- Re-reads the exact run attempt and verifies repository, head repository, workflow ID/path, status, conclusion and complete Job inventory before recording metadata.
- Includes the failure-intake script and regression test in the actual Public Source CI test scope.

Incident IDs remain unique by workflow, job, step, run, attempt, job ID and step number. Existing Issues are preserved independently.

## Cancellation and skipped events

- Source Tests use per-PR concurrency with `cancel-in-progress: true`. In this sample, 10 Source, 9 C996 and 11 Secret Scan runs were cancelled. This is latest-SHA-wins behavior that prevents stale commit validation from consuming resources after a newer commit arrives. Disabling it would queue stale SHA runs and increase work. The process improvement is to batch related commits before pushing.
- All 33 Agent Handoff Intake events were skipped because that workflow currently requires a Private repository while this repository is Public. Treat this as an intentionally closed gate unless the product decision changes.
- The 125 skipped CI Failure Issue Intake runs are mostly successful/non-failing workflow completions rejected by the intake job's `if` condition; they are not failures.

## Current PR validation

PR #4531 HEAD: `dcd71ccfe5e411994a057c35860314fb1d57f7e1`

- Source Tests [Run 46164819449](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46164819449): SUCCESS
- C996 [Run 46164819474](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46164819474): SUCCESS
- Secret Scan [Run 46164819547](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46164819547): SUCCESS

The Source workflow executed its 3-job contract test and the new Controller B failure-intake regression test. Post-merge main observer success was verified in Run 46165382128; see the post-merge confirmation below.

## Merge impact gate

PR #4531 changes `ci-approval/**`. The existing Controller B Submission workflow watches main pushes to `ci-approval/**`. Merge may therefore trigger the existing gated Controller B submit job. PR #4531 was merged after checking this path. The merge-triggered Controller B run 46165188974 completed with `NO_CONTROLLER_APPROVAL_CHANGE` and no request submission. The post-merge Source completion then verified the main observer successfully in Run 46165382128. Observer success is not operational approval.

## Branch integrity

The existing `codex/controller-ops-lessons-20261105` branch is diverged from main (255 ahead / 7,099 behind at review). It is preserved without force-push, reset or rebase.

This ledger uses a fresh main-based branch:
`codex/controller-ops-lessons-20261105-ci-ledger-20261129`.

## Post-merge confirmation (2026-11-29 KST)

- Observer fix PR #4531 merged at `766f068f28e84fd9bf23f37f33a429952b213ff3`.
- Ledger documentation PR #4534 merged at `562571e55bef560b7adb456da69ff60effb32d35`.
- A verification-only probe PR #4536 (comment-only change in an existing observer source file) caused a qualifying Source CI completion and was closed unmerged after verification.
- Probe Source Run [46165350843](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46165350843): SUCCESS; C996 [46165350881](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46165350881): SUCCESS; Secret Scan [46165350915](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46165350915): SUCCESS.
- Main's downstream Controller B [Run 46165382128](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46165382128): observer Job 141041654801 SUCCESS; submit Job 141041655070 SUCCESS with `NO_OWNER_MERGED_CONTROLLER_APPROVAL` / IGNORED.
- The merge-triggered Controller B push [Run 46165188974](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46165188974): SUCCESS with `NO_CONTROLLER_APPROVAL_CHANGE` / IGNORED.
- Both downstream paths produced no Controller approval, Writer request, dispatch, PC change, Claim or lease mutation.

## Remaining work

1. Obtain independent review of PR #4531 and assess the main-push Controller B receipt behavior.
2. Main observer is verified after merge. Continue monitoring subsequent qualified Source completions and separately review the exact Controller B receipt path.
3. Classify the remaining 23 of 31 Source failure Runs from exact failed jobs/steps; do not infer root cause merely from matching workflow or step names.
4. Keep latest-SHA cancellation semantics; reduce churn by batching commits.
5. Append future dated snapshots to Issue #4533 and link exact per-run incident Issues; never merge distinct failure incidents without verified common-cause evidence.

## Closure correction and successor scope — 2026-12-03 KST

The dated 500-run sample and prior remaining-work list above are historical, not a current backlog. The [#4533 closure evidence](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4533#issuecomment-7287055175) records all 31/31 historical Source failures classified, observer integration PR #4874 merged, and actual Main observer Run [46478426905](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46478426905) returning `OBSERVED_ONLY / PUBLIC_INTAKE_REGRESSION_OBSERVED` for Intake Run 46478377224 with Artifact 15406991446. This read-only result is not execution authority. Do not reopen the completed historical investigation or replay its runs.

Current independent improvement is [#5374](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5374). PR [#5376](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5376) merged at `43108ab87dd6f92f9e08a40734f530709f583cda`; exact-head Handoff Run [46920965271](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46920965271) ran both original suites (637 + 63 pass, zero fail). The first scope selector permits only proven modifications of two historical report files, retains the same check identity, and falls back to the complete original tests on uncertain or executable changes. It does not change Intake evidence or operational authority. This ledger update supersedes the stale remaining-work status without modifying its historical evidence or claiming measured savings. Broader safe impact classification and actual elapsed-time measurement remain in #5374.
