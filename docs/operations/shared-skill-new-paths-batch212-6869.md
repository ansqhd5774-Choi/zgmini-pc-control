# #6869 Shared skill survey — Batch212

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch211. Ledger blob `1494e9f51ec972a1cce9ff5b7745866fbd47ce39`; cumulative 927/3,485 (26.60%), Controller 292 / Product 635.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch211 ledger was re-fetched from the control branch; blob `1494e9f51ec972a1cce9ff5b7745866fbd47ce39`, confirming Batch212 as the next batch.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- The eight selected paths are present in the pinned Product tree and absent from the B75 Product baseline and B76–B164 consolidated Product entries.
- The 214 comments on #6869 were checked for previously cited source paths (223 distinct source paths). The eight final selected paths had zero exact-path matches in these issue-comment references. Candidate selection excluded every path already referenced in the indexed baseline and issue-comment evidence.
- Each final source file was fetched twice from the fixed Product commit. Every second-read Blob SHA matched the first-read SHA. Failed or partial source reads: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/cftc-calendar-header.test.mjs` | `a65db59037921b5b4082ae6337bca6f03ba6c097` | 2,698 | CFTC parser accepts official table header cells and legacy data-cell headers without changing parsed dates; rejects unknown/duplicate months and invalid/duplicate dates. Release-calendar recovery retries only the CFTC parser/source after a prior cached parse failure, preserves unaffected BLS output, and reuses the repaired result inside the six-hour cache window. | Compatibility is deliberately narrow: legacy header layout is accepted, but malformed dates and ambiguous month rows remain errors. Recovery does not refetch unrelated sources or repeatedly retry within the cache window. |
| 2 | `tests/cnn-chronological-axis-r1.test.mjs` | `9b43299e6eedab1f5f6bf637af035e69c9ec9d41` | 5,948 | CNN chart retains existing categorical observation slots across six periods; weekends add no synthetic slots while genuine weekend observations survive; 1D uses a real 24-hour input window and populated one-minute buckets; long-period range endpoints map to actual rendered category keys; invalid/missing range values are not fabricated. | Categorical chart positions must not silently become elapsed-time axes. Source UTC timestamps/values remain unchanged; display range projection is aligned to actual rendered keys, not invented dates. |
| 3 | `tests/cnn-daily-range-overlay-r4.test.mjs` | `9fe14e9de57812791c5503fb5f8e9658dce1d779` | 3,172 | Daily high/low overlay remains on 6M/1Y daily-close charts; when a day is replaced by two or more authentic intraday observations its daily range is suppressed for that day; a single observed point does not suppress the range; invalid ranges and disabled sidecar do not add overlays; long-period overlay follows the actual rendered ISO key. | Avoids double representation of the same day when actual intraday points exist while preserving the true daily range when a day has insufficient intraday replacement. Does not fabricate range values. |
| 4 | `tests/cnn-index.test.mjs` | `46bfc30249ff0cad6e21ebc7f9f3ea776fd677db` | 4,788 | Parses publisher headline, baseline and X/Y historical scores; rejects missing, stale, invalid and future headline observations without sample fallback; missing baselines remain null; exposes seven verified subindicators with raw/reference values and drops invalid component blocks. | Publisher source values and timestamps are retained as evidence. Fallback/sample points must not disguise missing publisher baselines; invalid subindicators are omitted rather than completed with guessed values. |
| 5 | `tests/cnn-intraday-buckets-r1.test.mjs` | `2cf8e5e211d520ac8b2774c746289fd3b2e1845e` | 4,750 | Intraday aggregation selects the last actual observation per populated bucket; incomplete/empty buckets remain identifiable and break legacy line paths; late points and same-time corrections are ordered without mutating the current score; invalid/future/other-session points are excluded; DST repeated-hour timestamps remain distinct; 1D rolling window connects authentic points without fabricated samples. | Bucket display rounding does not alter source precision. Empty intervals cannot be interpolated into fake observations; same-session and 24-hour boundaries must be explicit, including DST changes. |
| 6 | `tests/cnn-period-chart-r1.test.mjs` | `1b1d36718d7e022aac6c86821f9603322921cc9b` | 4,710 | Defines fixed chart cadence per period (1W 30m, 1M 5h, 3M/6M/1Y New York calendar day); selects last real observation in a populated bucket; groups long-period intraday observations by NY day; preserves source archive authority and true zero; removes only the daily close replaced by a matching NY session; PC verification checks do not become source observations. | Calendar window duration is not a point-count cap. Long-period merge must respect New York session date and preserve distinct source timestamps/values; a PC check is not a substitute source point. |
| 7 | `tests/breadth-r10-v9-shadow-r1.test.mjs` | `5425d0dcf50a9927b58769445c1adefc13ca8001` | 6,651 | R10 V9 shadow uses fixed five-factor weights and a fixed 120-session US market calendar; validates source provenance, split-adjusted price quality and history conflicts; distinguishes STALE from UNAVAILABLE on missing sessions; default is read-only; optional local shadow output is isolated and retains last READY result on STALE; historical overwrite is forbidden. | V9 is a research shadow, not production formula/publication. Zero SQLite writes/provider calls are required by the read-only default; one missing stored market session is STALE and three is UNAVAILABLE, not a fabricated full score. |
| 8 | `tests/breadth-r10-v9-wiring.test.mjs` | `dc5abbf505f01d0fe5a9bd3c879b74c81c96d102` | 1,123 | Prevents retired MarketParquet-derived V9 lane from being enabled by the old opt-in; shadow run is non-blocking and cannot gate existing collection/publication; active B1-R5 calculation route is not redirected to V9 shadow. | Keeps experimental V9 logic isolated from the published B1-R5 path. Shadow failure cannot fail the main cycle, and V9 cannot become a hidden publication dependency. |

## Cross-file conclusions and reuse boundaries

1. **CFTC repair is source-local and bounded.** A compatible HTML header variation can be parsed without shifting dates; a failed CFTC parser can be retried independently while preserving other release-calendar sources and the six-hour cache.
2. **CNN source timeline is not the chart-check timeline.** PC verification events, source observation instants and daily calendar labels remain distinct. A chart must only render authentic observations; verification timestamps cannot be injected as market-source data.
3. **CNN period charts use explicit bucket and session semantics.** 1W/1M intraday bucket sizes differ from long-period New York daily grouping. UTC date rollover and DST repeated hours require true timestamp handling.
4. **Daily ranges and intraday observations must not double count.** Suppress a daily high/low range only when sufficient real intraday observations replace that day; keep genuine daily range when the intraday evidence is absent or only one point exists.
5. **Publisher baselines/subindicators must fail closed.** Missing or invalid publisher data remains null/omitted. Samples and guessed values are not acceptable evidence of headline score or subindicator history.
6. **Breadth R10 V9 is a shadow-only research lane.** Fixed weights, session calendar, source provenance and stored-history integrity are gates; stale/unavailable history is explicit; optional shadow output cannot alter historical records or gate public collection.
7. **Published breadth and experimental V9 are deliberately disconnected.** V9 must remain non-blocking and cannot redirect or replace the active B1-R5 calculation path.
8. These are static source/test-contract observations. No test suite was run, runtime behavior was not reproduced, and no live CFTC/CNN/provider/SQLite/PC result is claimed.

## Accounting and resume

- Previous cumulative count reused: **927 / 3,485 = 26.60%**, Controller 292 / Product 635.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected paths 0.
- Exact path matches for the selected paths against B75 Product baseline, B76–B164 consolidated Product index and the current #6869 issue-comment path evidence: **0**.
- New cumulative completed count: **935 / 3,485 = 26.83%**.
- New totals: Controller **292** / Product **643**; remaining **2,550**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch212 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch213**. Preserve B75–212 source/ledger pins and exclude every previously indexed or mentioned path.
