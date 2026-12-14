# #6869 Shared skill survey — Batch242

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch241 commit: `b23fe25519083ad16bf4ceaaeca4dbbba16c5ed8`.
- Previous Batch241 ledger blob: `6f497d5a17ec79b99a62339428aa841cbfa0c21b`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,167 / 3,485 = 33.49%, Controller 292 / Product 875.
- Eight complete Product test-contract files were reviewed. Each was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched the pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, browser, provider, database/D1/API, PC, scheduler, publication, installation, production edit, workflow or schedule/configuration operation was performed.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch241 ledger and confirmed Blob SHA `6f497d5a17ec79b99a62339428aa841cbfa0c21b`.
- Confirmed dedicated control branch HEAD `b23fe25519083ad16bf4ceaaeca4dbbba16c5ed8`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths; consolidated index records 183 verified asset versions, 0 UNKNOWN and 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 244 #6869 issue comments. All eight selected exact paths have zero matches in comment bodies.
- Re-fetched Batch217–241 delta ledgers (25 files). All eight selected exact paths have zero matches.
- All eight paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comments and Batch217–241 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.
- `tests/market-calendar-r44-d1-readback.test.mjs` was excluded because it had already been recorded in Batch224. No duplicate path is credited.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/market-breadth-history-r2.test.mjs` | `43c68c9a1e910e979e6c0a39d7972976fadc2c40` | 2,385 | Fixes the one-year interval to the latest completed session; accepts only verified daily keys whose embedded observation date matches the key and sits within the interval; sorts chronologically, excludes duplicates/partial/expired/malformed/future-written rows and returns only counts and eligible count, never raw constituents or calculation metadata. | Reusable privacy-bounded historical projection. The history endpoint should not expose raw constituent data or infer missing sessions; completed-session boundaries and stored-at validity are explicit. |
| 2 | `tests/market-breadth-history-hover-r1.test.mjs` | `64e3fedbab09df18ee11da01a51546b2c7f4e533` | 3,708 | Replaces a redundant range slider with pointer/touch inspection and keyboard navigation (arrows, Home, End); shows actual stored date and absolute/percentage breadth counts; preserves equal trading-session spacing, breaks chart paths across long gaps, and clamps/positions a floating tooltip within plot bounds while retaining mobile vertical scrolling. | Reusable accessible chart interaction contract. Pointer and keyboard must select the same actual record; no client-side fetch or synthetic interpolation should be introduced by tooltip behavior. Test inspects source/CSS rather than running a browser. |
| 3 | `tests/market-browser-snapshot.test.mjs` | `99a23b6333b64d18f29457ba180c91e8fc6a8095` | 1,915 | Stores a browser snapshot with the server's cache TTL and age; manual reload may retain expired content only when explicitly allowed but cannot renew the server expiry; null values are preserved; failed status, absent metadata and storage exceptions fail safely; repeated saves do not extend the original observation beyond the remaining TTL. | Reusable browser cache expiry contract. Client retention is not freshness renewal; do not reset TTL on reload or convert partial/null scores. |
| 4 | `tests/market-calendar-deltascreener-snapshot.test.mjs` | `efb287f97f72d04e08497efe2982add8e4ecaa62` | 3,212 | Pins a dated Delta Screener upload by as-of date and SHA, grades only supported listed tickers using market-cap tiers, preserves missing/OTC as null, rejects conflicting duplicate ticker rows, linked share classes with divergent issuer caps, malformed CSV widths/headers and missing numeric values. | Reusable dated external snapshot grading. It is not live data; missing/conflicting rows must remain ungraded, never be arbitrarily selected or coerced to zero. |
| 5 | `tests/market-calendar-er1-forecast-reader.test.mjs` | `70ccadc9bba405af601eb0f595b6fd252fd1a4ea` | 7,010 | Public forecast projection exposes issuer score/tickers only, not actual or estimated EPS/revenue; unscored issuers remain a hyphen and stars apply only to valid numeric forecast scores; actual-only legacy method excludes same-day hindsight; future forecast cohorts cannot rewrite earlier announcements. | Reusable restricted forecast public contract. EPS/revenue estimates and internal input cohort metadata must not leak; an issuer's later score must not be projected backward to an earlier event date. |
| 6 | `tests/market-calendar-er1-future-month-reader.test.mjs` | `f05ebabddfce32ad2755627771beb1e1bbf0cb40` | 5,904 | Applies common score-only star bands and importance filters to 2027 monthly cohorts; selects score cohort by event date and month; prevents a later as-of cohort from scoring earlier/same-day events; switches month cohort at year boundaries; malformed future snapshot cannot supply stars or prior-month fallback. | Reusable month-scoped PIT cohort selection. Keep each month/year cohort isolated; missing or invalid cohort stays unscored rather than borrowing last month's or future scores. |
| 7 | `tests/market-calendar-er1-vintage-publication.test.mjs` | `8cc7fbebc59b64082f091bf5a8148834a71330e4` | 9,466 | Stores NY-market observation vintages on separate as-of snapshot keys even when dates collide in UTC; atomically migrates legacy UTC collisions oldest-first; reads bounded stored-only date ranges; publishes dated derived scores and verifies exact D1 readback. Unknown write outcome is resolved by readback without blind retry; incomplete backlog remains BACKLOG; current can be replaced only when an exact local dated archive exists; newer remote dates survive and equal-timestamp conflicts/malformed raw fields/unrelated keys fail closed. | Reusable vintage-safe publication state machine. Distinguish NY as-of date from UTC storage day; never mark partial backlog complete or blindly retry an ambiguous write. Test contains SQLite fixture behavior; no real D1 or PC database was touched. |
| 8 | `tests/market-calendar-nov2026-er1-reader.test.mjs` | `9267e4e283b23cb9091ffd18632bd5c5ee2ea72b` | 4,539 | Routes November 2026 to a dedicated public key and cohort; protects elapsed and same-day events from later forecast scores; missing/invalid November cohort does not fall back to October, and December remains separate. Actual API route reads November independently alongside other versioned calendar outputs. | Reusable fixed-month key and route composition. Month-specific score snapshots must be selected independently; missing cohort remains a dash and must not inherit stale previous-month ratings. Static route-source contract, not live API verification. |

## Cross-file conclusions and reuse boundaries

1. **Stored market breadth history is a derived, privacy-limited view.** Validate key/date/status/coverage/freshness and expose only counts; raw constituents and private calculation metadata stay out of the reader response.
2. **Chart interaction must preserve the underlying market-session facts.** Pointer, touch and keyboard paths should select the same stored session, show real values and dates, retain missing-data gaps and keep tooltip placement accessible.
3. **Browser caching cannot create freshness.** Preserve server TTL/age, permit expired retention only under an explicit display mode and never reset the expiry clock when re-saving old data.
4. **Dated third-party screener uploads are evidence snapshots, not live feeds.** Pin as-of and SHA; ambiguous ticker rows, linked share-class conflicts, OTC and absent caps remain null/ungraded.
5. **Forecast public display must be score-only and point-in-time safe.** Do not expose EPS/revenue estimates or apply a forecast cohort to event dates before its as-of date.
6. **Monthly and year-boundary cohorts must remain isolated.** A future month must not overwrite an earlier cohort; a missing month cannot borrow prior month stars.
7. **Vintage publication needs collision-safe migration and exact readback.** Convert legacy UTC-keyed archives to their NY as-of dates without losing history; an unknown write outcome must be reconciled by reading, not retried blindly.
8. **A backlog is not complete until every dated vintage is published.** Current replacement requires a matching dated archive, and remote newer values/conflicts must be preserved or fail closed.

These contracts are observed in Product tests. They do not establish current live market breadth, current screener source values, current issuer forecasts, current D1 archives, live API routing or browser rendering.

## Accounting and resume

- Previous cumulative count: **1,167 / 3,485 = 33.49%**, Controller 292 / Product 875.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 244 returned comments: **0**.
- Exact-path overlap with Batch217–241 delta ledgers: **0**.
- New cumulative completed count: **1,175 / 3,485 = 33.72%**.
- New totals: Controller **292** / Product **883**; remaining **2,310**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch242 is static evidence only. No tests/scripts, browser/HTTP verification, provider requests, DB/D1/API operations, PC access, scheduler operations, publication, installation, production edits, workflow or schedule/configuration changes.
- Next: **Batch243**. Preserve B75–242 source/ledger pins and exclude every previously indexed or mentioned path.
