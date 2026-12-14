# #6869 Shared skill survey — Batch209

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch208. Ledger blob `6de0b6d8ac9ac1fa10db2a9154ad57ebdf9eceb0`; cumulative 903/3,485 (25.91%), Controller 292 / Product 611.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch208 ledger was re-fetched from the control branch; blob `6de0b6d8ac9ac1fa10db2a9154ad57ebdf9eceb0`, confirming Batch209 as the next batch.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- Batch165–208 ledgers were checked against the eight selected exact paths. The selected paths had zero exact-path matches in the prior batch records. Candidate source files are also absent from the B75 Product baseline and B76–B164 consolidated Product entries.
- Each final source file was fetched twice from the fixed Product commit. Every second-read Blob SHA matched the first-read SHA. Failed or partial source reads: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/ionq-financial-history-public.test.mjs` | `ade9caaae87d162d70efc0014e68f025e071798b` | 3,434 | Public projection preserves source periods and SEC source references while stripping raw price and private metadata; parser requires canonical payload; EPS derived subtraction is rejected; fixed-key reader uses SELECT-only storage and does not apply a short daily expiry. | Public projection is an allowlisted derived view, not a raw filing dump. Invalid or noncanonical source values fail closed; daily refresh timing must not erase valid quarterly financial history. |
| 2 | `tests/ionq-filing-publication.test.mjs` | `6d4ca7a3b8620d70bd606246a3bca5519c687564` | 6,132 | Projects only twelve allowlisted SEC facts; checks accession-linked source URL, period start/end and availability; publisher inserts once, skips unchanged archive and CAS-updates a newer filing; uncertain writes are reconciled without replay; missing/partial/conflicting values preserve prior stored data. | Writer distinguishes source changed, new filing and same-period conflicting values. Unknown D1 outcome is not an invitation to retry; public reader rejects raw/private fields and malformed bodies. |
| 3 | `tests/ionq-supplemental-publication.test.mjs` | `323812de3e03c253b6420feb468fe3093e555e31` | 4,316 | Supplemental companyfacts publication uses its own durable local ledger and D1 namespace; same source skips further D1 work; lost receipt is reconciled after restart; same-process concurrency returns LOCAL_BUSY; malformed ledger and source mutation stop before remote writes. | Supplemental ledger is isolated from the main financial-history ledger. An archive that changes between preparation and publish is not a valid source snapshot; local pending intent must survive an uncertain remote result. |
| 4 | `tests/ionq-history-comparison.test.mjs` | `825067909f9d5f3eed18d5d81cca64d4b0b82ff9` | 3,168 | Compares same-quarter and same-year-ago periods only; requires matching start/end windows; reports negative/sign-crossing values without misleading percentages; distinguishes missing EPS, balance/flow/unsupported series and duplicate prior rows; summary denominator retains missing comparisons. | Percentage comparison is not universal for negative values or balance/cover-share series. Missing pairs remain part of coverage denominator; no provider calls or publication are authorized. |
| 5 | `tests/market-calendar-er1-future-month-reader.test.mjs` | `f05ebabddfce32ad2755627771beb1e1bbf0cb40` | 5,904 | Supports new 2027 monthly forecast cohorts with fixed 97/85 star bands and existing filters; actual-only scores do not leak backward within a month; later forecast cohorts cannot rewrite pre-as-of events; year/month boundaries select their own cohort; malformed future snapshots cannot fabricate scores. | Month-specific scores must be selected by their own asOf and method; an available later-month cohort is not historical evidence for earlier dates. |
| 6 | `tests/market-calendar-er1-forecast-reader.test.mjs` | `70ccadc9bba405af601eb0f595b6fd252fd1a4ea` | 6,830 | Public forecast contract exposes scores only, never actual/forecast EPS; unscored issuers remain hyphen; invalid/missing cohorts and actual-only snapshots cannot be substituted for forecast output; December cohorts are prevented from rewriting earlier dates and same-day hindsight remains excluded. | Forecast score, actual reported score and vendor EPS are different data types. Do not infer a numeric zero from missing score or disclose EPS through the score-only public contract. |
| 7 | `tests/market-calendar-nov2026-er1-reader.test.mjs` | `9267e4e283b23cb9091ffd18632bd5c5ee2ea72b` | 4,589 | November PIT reader protects elapsed and same-day events while scoring only upcoming cohort events; November has a separate fixed output key; missing/invalid November cohort cannot fall back to October; December score selection remains distinct; route reads the correct month key explicitly. | Month cohort isolation is part of the API contract. Legacy overloads and neighboring month outputs must not silently substitute an unavailable current cohort. |
| 8 | `tests/market-calendar-er1-display-838.test.mjs` | `453a6c832a338f2c233aac395d7dcdccd8e36174` | 9,528 | Tests 838 observed symbols against fixed 97/85 score bands; public snapshot exposes score-only fields; unscored symbols remain hyphen; absent/incomplete/tampered snapshots never revive legacy stars; stale dates, raw fields and false observed counts are rejected; 96.99 does not round up to 97 and zero differs from missing. | Observed symbol count and scoreable count are separate coverage dimensions. Old FHS/R43 stars cannot be used as fallback evidence; public display requires current verified cohort and exact threshold semantics. |

## Cross-file conclusions and reuse boundaries

1. **Public SEC data needs a strict projection boundary.** The IONQ public history and filing modules expose only approved derived fields and periods, retain accession/source links, and exclude private/raw price metadata. The fixed-key reader is stored-only.
2. **Publication state must be durable and source-scoped.** Main and supplemental companyfacts use separate keys/ledgers; same-source no-op, newer filing CAS, partial-input preservation, LOCAL_BUSY and unknown-outcome reconciliation are distinct states.
3. **Unknown writes must never be blindly replayed.** A persisted SUBMITTING state plus exact readback is required before marking a remote result verified. A missing receipt alone does not prove a remote insert failed.
4. **Financial comparisons require period alignment and metric semantics.** Same quarter/year-ago boundaries are required; missing pairs remain visible in denominators; EPS, balance-sheet values and negative cash flows cannot be forced into one generic percent-comparison rule.
5. **ER1 calendar is cohort/asOf-specific.** Month and year boundaries require the correct cohort. Future forecast/actual scores must never be back-projected onto elapsed or same-day events. A missing month cohort cannot fall back to a prior month's score.
6. **Forecast scores are not forecast EPS.** Public contract contains score-only data; unscored is displayed as missing, not zero. Fixed star thresholds must be applied without rounding 96.99 to 97.
7. Findings are static source/test-contract observations. No test suite was executed, runtime behavior was not reproduced, and no live D1/PC/provider result is claimed.

## Accounting and resume

- Previous cumulative count reused: **903 / 3,485 = 25.91%**, Controller 292 / Product 611.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected paths 0.
- Exact path matches across B75 Product baseline, B76–B164 consolidated index and B165–B208 delta ledgers: **0**.
- New cumulative completed count: **911 / 3,485 = 26.14%**.
- New totals: Controller **292** / Product **619**; remaining **2,574**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch209 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch210**. Preserve B75–209 source/ledger pins and exclude every previously indexed or mentioned path.
