# #6869 Shared skill survey — Batch211

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch210. Ledger blob `207efb1a1f90c60743059f59da2e655206e74021`; cumulative 919/3,485 (26.37%), Controller 292 / Product 627.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch210 ledger was re-fetched from the control branch; blob `207efb1a1f90c60743059f59da2e655206e74021`, confirming Batch211 as the next batch.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- All eight selected paths are present in the pinned Product tree and absent from the B75 Product baseline and B76–B164 consolidated Product entries.
- Prior-path exclusion used the B75/B76–B164 index, the current #6869 issue's 213 comments (223 distinct mentioned source paths), and the previously indexed batch-path evidence. The eight final paths below have no exact-path match in the issue-comment path evidence. An already mentioned source was not reused.
- Each final source file was fetched twice from the fixed Product commit. Every second-read Blob SHA matched the first-read SHA. Failed or partial source reads: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/cnn-observed-reader-integrity-r1.test.mjs` | `81573fc74a16387a6f194b1545ad595714550370` | 2,609 | Separates source observations keyed by observedAt from PC checks keyed by checkedAt; identical replay is idempotent; conflicting score at the same source instant is rejected without mutation; multiple PC checks may legitimately refer to one identical source observation. | A successful PC verification timestamp is not a new source observation. Do not deduplicate by checkedAt alone or overwrite same-observedAt conflicting scores. |
| 2 | `tests/cnn-period-source-precedence-r4.test.mjs` | `a353568d5c52d7cc9859ff8f73544f44dfaf875c` | 5,462 | CNN history combines authentic source observations and separately verified PC checks; actual CNN values (including zero) win over earlier checks; PC checks cannot create synthetic history points; 1D history selects actual source observations in the previous 24-hour window; authentic source points survive period selection. | PC checks can be plotted as verification evidence only under the defined UI rule; they must not contaminate source-history data or displace a later real CNN observation. |
| 3 | `tests/cnn-us-tooltip-calendar-date-r1.test.mjs` | `b3451aac2817529d2f474c1e3403c057fa04b3ac` | 3,560 | Multi-day US ranges display the US calendar date; 1D uses authentic Eastern observation time; ISO dates remain day-stable when converted from UTC/New York; malformed/invalid dates render a neutral placeholder; Korean and US views retain the same tooltip structure/value palette. | Daily market dates and intraday timestamps are different display modes. Do not shift date-only values backward through timezone parsing or display PC pseudo-observation times as market data. |
| 4 | `tests/cnn-verified-checks-r9-contract.test.mjs` | `97e3191d0fe971eddcb5b20dcffe82a02df4253b` | 1,544 | Verified-check route is a stored-only SELECT reader with a fixed feed key; response distinguishes PC_VERIFIED_STORED_AT from source observation time; public endpoint cannot trigger collector/refresh; 15-minute CNN collector policy remains independent of the route. | Public reading of check records must not invoke collection or promote checks to authentic observations. Keep verified-checks namespace separate from source archive and preserve route's no-fetch behavior. |
| 5 | `tests/market-calendar-er1-d1-source.test.mjs` | `b84c8fb42e82ed8bb46c66ccf588f0442466d218` | 3,092 | D1 source resolver accepts unrelated tracked edits while preserving approved source pin; rejects edits to any runtime module, staged modifications to runtime modules and untracked runtime dependencies; validates expected source SHA before use. | Dirty-tree approval is scoped to explicitly allowed files. A pinned source with any runtime dependency drift is not an approved publication project; untracked runtime code cannot silently enter the dependency graph. |
| 6 | `tests/market-calendar-er1-forecast-public-contract.test.mjs` | `75ae34d8669e816d130e270da338023c1973c8ea` | 1,871 | Forecast public projection emits the forecast method and score-only fields; raw epsEstimate/revenueEstimate/releases do not enter the serialized contract; coverage retains observed issuers while missing estimate issuer remains unscored; legacy actual-only snapshot remains separately valid. | Forecast score is not publication of vendor EPS values. Preserve distinct actual-only and estimate-only method tags; raw estimates must never leak through public serialization. |
| 7 | `tests/market-calendar-er1-forecast-publish-bridge.test.mjs` | `8e28fc0a2445a9341ad8ea8e9046f24098244bf9` | 6,179 | Uses saved daily inputs and a fixed scorer; month-specific public keys differ for November/December; requires a complete 30/31-day stored set; blocks serializers that leak raw EPS; local staging and D1 publication are separate steps; staging SHA and D1 receipt are verified; month/key/helper mismatch fails closed. | Staging does not imply D1 publication. Explicit approval and approved body SHA are required before the remote write; an incorrect month key or incomplete daily input cannot be promoted. |
| 8 | `tests/market-calendar-er1-forecast-saved-adapter.test.mjs` | `23bc20e14bf8d4105867607d1a858b947b858bbb` | 8,125 | Builds forecast-only rows from saved future symbol snapshots without provider GET; attaches calendar dates, selects the first upcoming report, collapses share classes by issuer and selects the sibling with usable EPS; ignores future actuals and late snapshots; same-time conflicting estimates become missing without another fetch; lossless decimal and explicit missing markers preserve ranking semantics. | As-of snapshot cutoffs and observation timestamps govern eligibility. Revenue-only siblings cannot substitute for EPS scoring; conflicting or unknown metric inputs remain missing instead of initiating provider calls or fabricating estimates. |

## Cross-file conclusions and reuse boundaries

1. **Source observation and verification event are separate timelines.** CNN observedAt identifies authentic source data; checkedAt records a later PC verification. Repeated checks cannot become source points and conflicting observations at one source time must be rejected.
2. **Source precedence must prefer authentic source timestamps.** PC checks may annotate/verify an observation but cannot create history or override a newer real CNN value. Daily and intraday views use different date/time presentation contracts.
3. **Stored-only verification routes must remain side-effect free.** The route reads the verified-check store and must not trigger the CNN collection/refresh path.
4. **Pinned release-source validation must include the runtime dependency graph.** Unrelated tracked edits may be tolerated, but staged/unstaged changes to any runtime module and untracked runtime dependencies block publication.
5. **ER1 forecast output is a public score contract, not a vendor-estimate feed.** Public JSON must omit raw EPS/revenue estimates and retain the method distinction between actual and forecast scores.
6. **ER1 forecast publication is a staged workflow.** Saved-day completeness, serializer allowlist, month-scoped public key, local stage checksum, explicit approval and D1 receipt are separate gates; staging alone does not authorize publication.
7. **Share-class, issuer, forecast metric and as-of cutoff semantics must remain explicit.** Collapsing share classes by issuer is appropriate for the forecast roster, but EPS availability chooses the source symbol; future actuals, late snapshots and same-time conflicts must not contaminate forecasts.
8. These are static source/test-contract observations. No test suite was executed, runtime behavior was not reproduced, and no live D1/PC/provider result is claimed.

## Accounting and resume

- Previous cumulative count reused: **919 / 3,485 = 26.37%**, Controller 292 / Product 627.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected paths 0.
- Exact path matches for the final selected paths against the reviewed B75 baseline, B76–B164 consolidated index and current issue-comment path evidence: **0**.
- New cumulative completed count: **927 / 3,485 = 26.60%**.
- New totals: Controller **292** / Product **635**; remaining **2,558**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch211 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch212**. Preserve B75–211 source/ledger pins and exclude every previously indexed or mentioned path.
