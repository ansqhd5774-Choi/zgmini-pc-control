# PC Monitor — API/HTTP lineage audit (2026-12-11 KST)

Scope: documentation only, separate from controller lead #6737. Do not install this historical branch or overwrite current PC monitor. The 14/14 and 22/22 figures are website functional-provider counts, not GitHub API quota, not a PC monitor heartbeat, and not proof of current health.

## Verified history
Canonical record: [functional-provider-health-1980.md](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/functional-provider-health-1980.md), blob db9adbd8792bddc47b4efcb798b59bbbfb30955e.
- [#1961](https://github.com/ansqhd5774-Choi/zgmini/issues/1961): transport-only warning, independent from computation/publication.
- [#1980](https://github.com/ansqhd5774-Choi/zgmini/issues/1980): functional provider aggregation, initial branch fix/1980-functional-provider-counts-20261206; PRs #2039, #2072, #2079, #2082, #2143, #2151.
- 12/07 12:06 API 8/14 HTTP 17/22; 18:35 API 13/14 HTTP 22/22 (historical misclassification of official shutdown). 12/08 15:05:21 KST both normal; Native 01b0bb6f13cdda62d36d216999a167057513ad07, A #6364 B #6367, control PR #6380.
- [PR #2175](https://github.com/ansqhd5774-Choi/zgmini/pull/2175): unrelated Router task invalidated exact total Task count, causing legacy 31-host fallback. Main 39ee397f725a2f7e729efcf22624fed114365e9f; A #6496 B #6498, Native 4eccbd2aaee6da90c81dd7ba62a66a0511279620; control PR #6500.
- 12/09 07:07:44 KST SQLite/D1/public API/desktop/mobile 14/14, 22/22, partial/failed/unknown zero; [receipt](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/provider-health-regression-recovery-20261209.json) blob 7e139ef450ace6d15ecdf16dfd766fce77060eef. Historical proof only. No new provider calls.
- #2176 is a CI failure observation, not the provider closure issue.

## Read source map
The following zgmini default-branch blobs were actually fetched during this audit; line numbers refer to those blobs, not assumed installed versions.
| Path | Blob | Responsibility |
|---|---|---|
| scripts/pc-writer/run-local.mjs | 741b381b194756fd97766f39f1764893f09753c9 | 334–336 attemptOutput and storeLocalApiConnectionHealth |
| scripts/pc-writer/api-connection-health.mjs | 667b27b7eef7cd6a1619428cca8e9f635ad1d626 | 350 communication projection; 407 state path; 418–453 functional projection and input/output readback |
| scripts/pc-writer/functional-provider-runtime.mjs | 66c07f033684a85363fd637429e5054aeff19838 | 20–40 Task/GMH scope; 61 events; 74 assemble; 118 runtime evidence |
| scripts/pc-writer/functional-provider-receipt-join-1980.mjs | 9276c8d36cc03f9e0080087980af571b68636a8d | roster/role binding, API 15 before GMH retirement |
| scripts/pc-writer/provider-task-scope-1980.mjs | f6cb5b204d45ab75a26795822c482a2877c1741c | expected Task scope |
| scripts/pc-writer/functional-provider-stored-proofs.mjs | 54b1182c3161bb3986c6a65a00cddf23f332289b | 24 paid anchor proof; 29 stored role proofs |
| lib/diagnostic-layer/functional-provider-counts.mjs | e0919848131dff6f5cb46a3b2c8e77991123a7a6 | summarizeFunctionalProviders |
| scripts/pc-writer/provider-endpoint-fingerprint.mjs | d68bc444cb290f1b1fcd05237ba76e23e1e92d91 | transport fingerprint, observe fetch, provider-endpoint-events.jsonl |
| scripts/pc-writer/local-data-alert.mjs | db2607a34ed979509641369681a9e436a901d165 | classifyCommunication, refreshCommunicationAlerts; updateDataAlert ignores nontransport |
| worker/public-feed-store.mjs | e2b9717249bbc707a55546a28c76a0992a9c809d | existing feed persistence |
| worker/api-connection-health.mjs | 9b1138ae9c14c7f39fe09a20126d8d57d5eb226f | 155 freshness validation; 255 SELECT read; 278 public summary; 316 public handler |
| lib/diagnostic-layer/functional-connection-display.mjs | 7af4383822c06990b9305e7ca22e0312fd371557 | validated display projection |
| components/collection-health-indicator.tsx | 0558a8facefc0cabf700f862f62e682ff018090e | 52 fetch /api/api-connection-health |
| tests/functional-provider-production-ui-readonly.mjs | ebe8de066ec6ff9d4e8f2d8b3bbd3dd9200f9c5f | real Playwright API/UI readback |
| docs/API_HTTP_FUNCTIONAL_PLAN_1980_20261206.md | 1a8bf9664faa3cde3038f081fc2e89205be339d9 | historical plan; superseded fallback wording must not override #2175 |

Data route: PC collection events and stored proofs + required task scope → functional-provider-evidence-v1 (private input only) → functional-connection-health-v1 (aggregate output) plus api-connection-health (transport) → existing publication and D1 readback, public_feed_snapshots_v1 → SELECT read → /api/api-connection-health → functionalConnectionDisplay → collection-health-indicator. Public route handler requires functional evidence; missing/stale returns unknown, not legacy host counts. Two-hour maximum age. API 14 and HTTP 22 are distinct cohorts (34 unique hosts, two overlaps); do not hardcode healthy numerator.

PC Monitor separate route: E:/ZGmini/automation/pc-monitor/pc-work-monitor.cmd → installed pc-work-monitor.ps1 (local bytes not accessed). Control default-branch tools/pc-work-monitor.ps1 blob b05994b90dd993aa7f748abceeebcf6ae317e558 has Get-ZgV3Rows (669), Get-ZgV8BaseRows (786), Get-ZgV8StatusRow (841), Get-ZgLedgerCoverage (1197), Get-ZgV5Rows (1342), Get-ZgV7Frame (1426). Historical target branch blob 15faacb1421b5f58346d4db914bc83ef5a92d14d explicitly read-only/no HTTP (line 11); distinct from main. #6727 / PR #6731 synchronized earlier R1; #6737 / PR #6738 is separate controller-lead R2. No evidence that monitor owns website aggregation. Do not conflate GitHub quota or local monitor coverage with provider cohort.

## Existing safeguards and next diagnostic
CFTC th/td, GitHub and S&P consumed anchor, DOL PDF parsing, PPI/SCE full release inventory, official Oct 2025 CPS/CPI missing data as NORMAL collection but missing calculation, GMH retired with archive, paid MarketParquet 4-day consumed-anchor proof. Retain actual failed/unknown statuses. No broad gates, hardcoded success, forced runs, provider calls, task changes or legacy fallback.
Read-only next: identify exact current native execution pin/manifest and completed receipt, inspect local aggregate and observation time, compare D1 and public API/UI, compare installed monitor hash to intended source and locate any actual monitor display consumer. Verify exact publisher/route wiring and transitive source-specific proof dependencies before any repair. Current installed code, D1 and live UI not read in this audit; full transitive audit and runtime diagnosis remain open. No production modifications or tests run.

## Follow-up source comparison (2026-12-11)
Pinned comparison: zgmini successful #2175 Main 39ee397f725a2f7e729efcf22624fed114365e9f versus indexed source 6de892de8badeeac8c361c8d172c9019b685523a. Four critical files compared by actual bytes/blob and two changed files by line additions/removals.
- scripts/pc-writer/api-connection-health.mjs unchanged 667b27b7eef7cd6a1619428cca8e9f635ad1d626.
- worker/api-connection-health.mjs unchanged 9b1138ae9c14c7f39fe09a20126d8d57d5eb226f.
- scripts/pc-writer/functional-provider-runtime.mjs 493a5078863b7f83ef0bdd0443c9a521df6139af -> 66c07f033684a85363fd637429e5054aeff19838: read events once and pass them to stored proof reader and assembler.
- scripts/pc-writer/functional-provider-stored-proofs.mjs 2cc08dd3cdcde1290f90134adf79a9373cfbf1f6 -> 54b1182c3161bb3986c6a65a00cddf23f332289b: consumption proof retention 24h -> 7d, preserves acquisition clocks and hash contract; later unsuccessful consumption events/job may suppress FRED/BEA proof, host isolation only if other host not attempted; unmatched later job failure suppresses both. These are actual changes, not confirmed regression. Do not revert without matching runtime evidence.
- scripts/pc-writer/run-local.mjs blob 741b381b194756fd97766f39f1764893f09753c9: 334–336 produces snapshot; 493 selects current output rows, 512 reads remote existing, 539 D1 UPSERT only if newer stored_at, 540 remote readback.
- worker/candidate-r52.ts blob d2af33c6afff090fbe8dbc39b418c12972aa39af: 17 import, 38 route uses env.DB_CORE.
- app/api/api-connection-health/route.ts blob d583e063b8dd27d3bddd2dabe7a75e3889cfbebc: 2 import, 6 GET uses env.DB. Deployed route/binding not independently verified.
- PR changed file lists retrieved across all pages: #2039 17, #2072 2, #2079 7, #2082 3, #2143 4, #2151 5, #2175 9 (47 entries including repeats). Relevant regression paths: tests/communication-state-web-projection.test.mjs, tests/functional-connection-display.test.mjs, tests/functional-paid-download-anchor.test.mjs, tests/functional-provider-runtime.test.mjs, tests/functional-provider-stored-proofs.test.mjs, tests/functional-provider-publication.test.mjs, tests/api-connection-privacy-boundary.test.mjs, tests/functional-provider-counts.test.mjs, tests/cftc-calendar-header.test.mjs. Source-specific paths: lib/cftc-calendar.mjs, scripts/pc-writer/release-calendar.mjs, lib/market-score/employment-r6-dol-advance-pdf-candidate.mjs, scripts/pc-writer/inflation-causal-recurring-r1.mjs, lib/market-score/growth-r2-bfs-forward-proof.mjs, lib/market-score/growth-r2-d1-store-r1.mjs, scripts/pc-writer/functional-provider-independent-proof-1980.mjs. PR file list is not proof all transitive dependencies were inspected.
- Next inspect exact installed Native manifest, completed execution receipt, local functional and transport rows, event/job evidence for consumption, D1 and live API/UI. No current local access, no forced rerun or write. Source comparison does not prove current operational pin or root cause.
