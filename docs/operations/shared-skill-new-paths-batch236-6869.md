# #6869 Shared skill survey — Batch236

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch235 commit: `216d47d40c21a05769fd100e0406fa7887b3e819`.
- Previous Batch235 ledger blob: `b7e5817cb2fb55ae19a9f714628ab00f96304e11`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,119 / 3,485 = 32.11%, Controller 292 / Product 827.
- Eight complete Product test-contract files reviewed. Each was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched the pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, browser, PC task, scheduler, DB/provider/API request, production write, installation, publication, workflow or schedule/configuration change was made.
- Denominator remains inherited historical survey population 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch235 ledger and confirmed Blob SHA `b7e5817cb2fb55ae19a9f714628ab00f96304e11`.
- Confirmed dedicated control branch HEAD `216d47d40c21a05769fd100e0406fa7887b3e819`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline: 124 paths; consolidated index: 183 verified asset versions, 0 UNKNOWN, 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 238 #6869 issue comments. All eight final paths have zero matches in comment bodies.
- Re-fetched Batch217–235 delta ledgers (19 files). Final eight paths have zero exact-path mentions in those ledgers.
- All eight paths exist in pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comment bodies and Batch217–235 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.
- Early candidate `tests/theme-biotech-public-r7.test.mjs`, `tests/theme-biotech-shadow-r5.test.mjs`, `tests/theme-data-center-power-reader-r1.test.mjs`, and `tests/theme-publication-recovery.test.mjs` were excluded after older delta/comment evidence showed prior mention. They are not credited in Batch236.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/theme-configured-public-reader.test.mjs` | `8795852f886bdb204fa587c1502973127619bd2d` | 10,454 | A separate opt-in configured-theme reader selects only whitelisted derived fields from stored rows. It skips unapproved, stale, malformed or changed-identity records individually; returns PENDING when no themes are published; returns safe empty/UNAVAILABLE for invalid records; preserves 503 on unknown D1 read error; pages beyond 200 records and fails closed on a non-advancing cursor. R32 confirmed score remains separate from provisional sidecar, and malformed/null provisional source-file entries are rejected. | Reusable read-only public projection, key/version/identity/approval/freshness validation, bounded cursor progress and strict separation of confirmed score from provisional data. No writes occur in the reader. Local fixture only; no D1 read was made. |
| 2 | `tests/theme-ai-task-mirror-r1.test.mjs` | `fbf6cdf5f8f90241516964092d24d0ae2c43deac` | 5,012 | Plans an AI Semiconductor scheduled-task mirror while preserving the original daily 14:00 trigger, principal/logon identity, network requirement, execution timeout and run settings. Rejects runner/workdir changes, disabled source task, trigger drift and action injection. Applying requires a fresh cycle with public verification and D1 write evidence; stale/private/candidate-only cycles are refused. | Reusable task-definition mirror/verification pattern. The code's verifiedPublication gate is a local proof contract; this Batch does not read or change Windows Task Scheduler or execute a cycle. Preserve exact task identity and avoid applying scheduler changes without a distinct approved operational task. |
| 3 | `tests/theme-chart-day-r62.test.mjs` | `6702b4b022b25b6445cd8e099befd6dd602ab251` | 2,068 | Strict calendar-day validator accepts real dates including leap day, rejects impossible month/day combinations, malformed/untyped values and ISO timestamps, and protects confirmed, provisional and display-header date wiring. The tests explicitly show JavaScript Date.parse may normalize an impossible February date, so parseability alone is insufficient. | Reusable calendar-day validation before chart axis/display. Validate round-trip calendar components rather than relying on permissive Date.parse normalization. |
| 4 | `tests/theme-ai-marketparquet-provisional-r2.test.mjs` | `73c78c55e897e2bd744a7b21ee9d808c61d205d5` | 4,270 | Computes provisional AI-theme values with the existing approved R188 scorer using 628-session GMH history plus SHA-verified split-adjusted MarketParquet EOD prices. Requires exact confirmed/provisional overlap agreement, full target-date ETF coverage and date provenance; rejects price-mode drift, absent SPY/ETF rows, mismatched target session and insufficient warm-up. Returns private verified provisional points without D1 writes or provider calls in the fixture contract. | Reusable provisional extension that preserves confirmed-score lineage and exact overlap price identity. Do not scale/reconcile incompatible price modes silently; missing target/overlap evidence blocks calculation. Tests use synthetic local fixture prices, not real provider data. |
| 5 | `tests/theme-biotech-continuation-r6.test.mjs` | `588521f212eccab549f38cf5bc71911482471d3e` | 5,240 | Builds confirmed R6 continuation from prior public history plus verified private R5 shadow; preserves overlapping confirmed values, appends only two new verified session dates, refuses missing/reordered dates and does not mutate the prior record. Saves result immutably/idempotently and verifies R5 shadow by manifest/source and scorer SHA; corruption fails readback. The tested runner asserts zero provider calls and zero public/D1 writes. | Reusable append-only, immutable derived-result lineage. A private shadow or local derived save is not a public approval. Preserve existing public history and require exact source/scorer byte identity. No runner was executed. |
| 6 | `tests/theme-configured-merge.test.mjs` | `3127666469630eba9febcea1a42f296b22806215` | 3,613 | Merges configured theme records into the existing ranking/chart feed without a static catalogue cap. Existing verified legacy rows win on duplicate labels; optional configured feed failure preserves legacy output; a healthy configured feed can remain available when the legacy reader is unavailable. Stale legacy provisional rows cannot be relabeled READY by a configured confirmed theme; fresh provisional values merge by series/date, while missing/stale/invalid data is excluded. | Reusable additive migration/merge pattern. Keep identity and freshness per series; do not let a healthy optional input upgrade unrelated stale provisional values or overwrite established verified results. |
| 7 | `tests/theme-ai-semiconductor-optional-r189.test.mjs` | `570a62e19e1bae6bdf31598996111952c4764526` | 4,820 | Optional AI Semiconductor theme enters an existing seven-theme feed only after independent 252-session validation. Public eligibility requires approved version/phase, source timing and rights/license assertions, reconciled prices and valid history. Invalid dates, rights, source timestamp, price mode, stale score, absent sidecar or read failure preserve the original seven themes. Provisional data is added only when complete. Explicitly labeled SHA-verified local file mtime is accepted only under its file-mtime-not-provider-timestamp semantics. | Reusable optional-feature admission gate with strict rights/provenance/freshness checks and failure isolation. A local file mtime is not a provider timestamp; failed optional enrichment must not reduce or corrupt the baseline product set. |
| 8 | `tests/theme-dashboard-biotech-r8-provisional.test.mjs` | `ab77b1d7837f266605c6a8613ea4ee33107a767b` | 3,811 | Eight-series dashboard projection allows seven confirmed series and a biotech provisional value to coexist for the same date without overwriting confirmed data. Delayed theme values remain missing until observed; invalid, unordered, absent or fabricated provisional scores are excluded. Theme-specific line boundaries leave the shared sector chart path intact. | Reusable per-series provisional boundary and read-only chart projection. Never forward-fill a missing theme from another date; a provisional point must not replace a confirmed observation or mutate feed input. |

## Cross-file conclusions and reuse boundaries

1. **Public projection must be a read-only, allowlisted view.** Approval, identity, source version, key, freshness and cursor advancement are independently validated; missing stored data remains PENDING/UNAVAILABLE, never fabricated scores.
2. **Scheduled-task mirrors should be exact contracts, not approximate copies.** Preserve principal, trigger, timing, runner, working directory and settings; a fresh verified cycle is required for any apply gate. This review does not authorize task mutation.
3. **Calendar dates require strict validation.** Native date parsing may normalize invalid calendar values; only round-trip-valid dates belong on score histories and chart axes.
4. **Provisional data requires source-mode and overlap parity.** Confirmed and provisional price bases cannot be silently mixed; full date coverage, market session and source-file identity are necessary.
5. **Derived continuation should be immutable and append-only.** Preserve overlapping public values; append only proven new dates; bind a private shadow to its manifest and scorer bytes; do not convert private save into public permission.
6. **Optional theme enrichment must fail independently.** Optional read failure, stale input or missing rights should leave the established theme set unchanged; confirmed and provisional fields are not interchangeable.
7. **Merge by stable series identity and date, not only display label.** Existing verified values retain precedence, stale provisional points are removed and fresh provisional values merge without contaminating other series.
8. **Chart series have independent confirmed/provisional date boundaries.** Missing points remain null; shared chart components can accept per-series boundaries while protecting unrelated sector-chart behavior.

These are contracts found in Product test source; they do not certify current scheduler state, current market prices, current public D1 contents, actual AI/biotech scores, provider rights, or a live browser/production display.

## Accounting and resume

- Previous cumulative count: **1,119 / 3,485 = 32.11%**, Controller 292 / Product 827.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 238 returned comments: **0**.
- Exact-path overlap with Batch217–235 delta ledgers: **0**.
- New cumulative completed count: **1,127 / 3,485 = 32.34%**.
- New totals: Controller **292** / Product **835**; remaining **2,358**.
- Denominator remains inherited historical survey population, not a live repository file count.
- Batch236 is static evidence only. No tests/scripts, task scheduler operations, data refresh, browser/CI execution, DB/provider/API calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch237**. Preserve B75–236 source/ledger pins and exclude every previously indexed or mentioned path.
