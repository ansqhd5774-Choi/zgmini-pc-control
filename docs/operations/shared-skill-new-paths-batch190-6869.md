# #6869 Shared skill survey — Batch190

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch189. Ledger blob `f10c42bfed94bb5ff317333b81c0455048df36b1`; cumulative 751/3,485 (21.55%), Controller 292 / Product 459.
- Static source/test review only. No tests, source scripts, provider requests, DB access, public API reads, score calculation, publication, installation, PC operation or schedule/configuration changes. Test assertions are reviewed as source contracts only, not run results.

## Index/checkpoint and prior-path reconciliation

- B75 Product baseline index blob `48222b8b519b559721101a99e4bd7ea01f05a78c`, B76–164 consolidated index blob `88bf0d514330f701bf518785629468a825225d48`, checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a` were re-fetched.
- Checkpoint manifest has 85 completed ledger entries, COMPLETE state and a matching `indexBlobSha` equal to the consolidated B76–164 index.
- Canonical index/checkpoint implementation remains PR #7129 (closed/merged=true) stacked on `codex/shared-skill-library-20261212`. #7109 is a closed duplicate draft (merged=false), not the merged PR.
- B165–189 delta ledgers were fetched in two bounded groups. Every final path has zero exact mentions across those records.
- Candidate exclusions:
  - `tests/earnings-bea-unit-profit-r1.test.mjs` is already present in the B76–164 consolidated index and is not counted.
  - `scripts/pc-writer/theme-optional-cycle.mjs` was mentioned in B179 and B189; its test file was chosen only as a separately unreviewed test-contract asset, not as a new review of the implementation.
  - `scripts/pc-writer/functional-provider-runtime.mjs` appears in B75 and B76–164 and is excluded.
- Final paths: no exact-path hits in B75 Product baseline, B76–164 consolidated index, or B165–189 delta ledgers. No prior-mentioned source files receive new credit.

## Full-source review register

All eight files were fetched from Product commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022` and the full blob bodies were separately fetched by returned SHA. Test files were reviewed statically; no test command was invoked.

| # | Path | Blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | lib/w05-audit/compare-five-public-readbacks-r1.mjs | 90b1a1419109c804926b6b41fedee474ef6a84c0 | Pure offline comparator for independently acquired D1 and HTTP public-readback evidence. Declares named public-readback slots and a 120,000 ms maximum read span; imports schema validators for paid-theme, employment R6, inflation causal and seven-candidate payloads. Uses SHA256 and deep equality rather than treating matching headlines as sufficient. | Correctness depends on caller supplying independent evidence and trustworthy write/read clocks. A hash of normalized payloads does not prove the source of either read. Keep the 120-second same-window bound and per-slot schema validation; never fetch or write inside this comparator. |
| 2 | tests/theme-optional-cycle.test.mjs | 27f4b0b0a6be7d97f49c3412ee66fcb931883595 | Broad regression contract for theme-cycle separation, approved seven-theme scope, real NY early-close handling, audit date authority, D1 credential reuse, private-reader rejection reasons, lineage, stale-read diagnostics, score drift and publisher behavior. Explicitly asserts zero provider/D1/scheduler writes in read-only diagnostic lanes; tests idempotent no-write repeat and exact CAS/readback before publication. | This suite couples many helpers and historical date fixtures, so use it as an integration regression map rather than a generic test harness. Some tests intentionally exercise three provider calls and one CAS write under injected fakes; assertions are not evidence those operations were run in this survey. Keep the strict difference between diagnostic and publication modes. |
| 3 | tests/theme-seven-gmh-r178-authorized-cas.test.mjs | 4627990dc875967ee9aab51c00e810623f601e71 | Focused CAS failure/recovery contract for the GMH-only R178 publisher. Covers approved authority requirement, existing R32 re-read, expired source despite fresh publish time, unknown response reconciliation by exact stored-effect comparison without retry, collision preservation, changed preimage detection and idempotent no-refresh behavior. | This is a narrow publisher test with injected storage fixtures, not permission to publish. It demonstrates that unknown write outcome must be reconciled before any retry and a concurrent source change invalidates success. Preserve zero-write behavior when authority is absent. |
| 4 | tests/macro-failure-health-r2.test.mjs | 0fadef95711f2757e06e2b4ba0670ec8e6c9cc3a | Cross-layer regression contract tying core collection jobs to health registry. Verifies sanitized provider failure details, numeric HTTP failure status/page counts without leaking URL/key, persistence of failure evidence across later success, denominator retention for missing lanes, retired Alpaca lane non-revival and backward-compatible collection events. | The test distinguishes unknown/missing health from success; a private score or manifest cannot substitute for latest successful collection evidence. Preserve retired-provider exclusion and sanitized diagnostics. Test fixtures do not establish live health. |
| 5 | tests/inflation-causal-candidates-public-7-writer-r1.test.mjs | 72d3224006b2a0f3a0404e3f2e3767fc932e894f | Strong write-contract suite for separate seven-indicator snapshot. Covers exact D1 readback, idempotent repeat, last-good retention for partial advance, independent per-indicator source timestamps, no source regression/conflicting overwrite, READY-to-PENDING rollback prevention, malformed existing row refusal, concurrent writer CAS collision, readback mismatch, invalid payload rejection and missing DB denial. | This suite verifies fake-store behavior around a real writer contract; it does not authorize live D1 writes. Preserve per-indicator provenance clocks, same-envelope semantics and exact-row CAS. Do not turn an aggregate envelope maximum into fabricated source freshness for each indicator. |
| 6 | tests/r4-rate-sentiment-stored-display-61.test.mjs | d3dcc63f5887c380004bdb792971f49177150d89 | End-to-end stored display regression contract across research scorer, freshness helper, PC publication preparation, public reader and stored-view validator. Checks seven-day freshness boundary, no fake weekend score/date, ordered actual observations, weekly/monthly endpoint consistency, rejection of malformed/future dates, duplicate/out-of-order points, tampered values, invalid timestamps, and zero H.15/provider or D1 write on unavailable 503. | It explicitly keeps the research scorer separate from RATE_R3. Reuse its fixture pattern for boundary verification but do not infer actual provider connection or publication from test passes. Preserve a real zero as valid only when every matching stored endpoint agrees. |
| 7 | tests/w01-inflation-r2-trend-date-refresh-r1.test.mjs | c1e1e2b68cc5e1e174b9145bf2431af43d0a9b09 | Regression contract for one-time repair of legacy future month-end trend dates. Distinguishes legacy synthetic future date from genuine completed month-end, leap-day and rollover; malformed/unsafe/unrelated inputs do not trigger a publisher; repair uses the existing saved-input checkpoint/writer/D1 lane; actual current as-of builder or missing source cannot trigger synthetic repair. | The test references an authorized repair lane. It is not authorization to run that publisher. Preserve one-time trigger behavior and no synthetic source evidence; never rewrite ordinary history or score formulas as part of a generic date-normalization skill. |
| 8 | tests/market-calendar-economic-input-283.test.mjs | db8be7891efd709917986d7b91dc4e4925df2203 | Verifies 293 model-input appearances and 283 unique inputs against the current source contracts; every registered input receives an eligibility class; shared official releases do not create synthetic separate events; unannounced state/metro dates are not promoted; BLS state/metro releases cannot borrow the national date; source associations match BLS/BEA/Census/Fed parser IDs. | This is a deterministic taxonomy/eligibility test, not a live release-calendar completeness test. Preserve one official event mapping to multiple inputs without duplicate calendar events; distinguish model-input fields from independent provider publications. |

## Cross-file conclusions and reuse boundaries

1. **Independent public readback is a distinct evidence primitive.** The W05 comparator compares two independently sourced reads within a bounded time window and validates slot-specific schemas. Reuse only after the D1 and HTTP readers have separately completed; do not let the comparator perform either read.
2. **CAS test suites encode failure semantics more strongly than happy-path examples.** Theme R178 and Inflation-7 fixtures cover stale preimages, uncertain outcomes, collisions, idempotency and exact readback. A shared write skill should classify outcome as VERIFIED, UNCHANGED, CONFLICT or UNKNOWN and must never auto-retry an ambiguous write.
3. **Health evidence is not a score.** Macro failure health preserves missing/unknown denominator lanes and sanitized failure receipts. A recent stored score, private manifest or prior success cannot replace current source collection evidence.
4. **Source timestamps belong to individual observations.** Inflation-7 and rate-sentiment display tests reject fabricated aggregate time, stale weekends, tampered endpoints and invalid source clocks. Reusable validators must preserve source-specific chronology and real observation dates.
5. **Official calendar eligibility is separate from model input count.** The 283 unique-input taxonomy must not be described as 283 independent external datasets or 293 confirmed live provider streams.
6. No tests were executed and no runtime incident was reproduced. All behaviors are static code/test contract observations only.

## Accounting and resume

- Previous cumulative completed count reused: **751 / 3,485 = 21.55%**, Controller 292 / Product 459.
- New full-source reviews: **8** Product paths; exact-path matches in B75 Product baseline, B76–164 consolidated index and B165–189 delta ledgers: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **759 / 3,485 = 21.78%**.
- New totals: Controller **292** / Product **467**; remaining **2,726**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch190 is static evidence only. No code/test/DB/provider/publication/operating changes.
- Next: **Batch191**. Preserve B75–190 source and ledger pins; exclude all prior-mentioned paths; reuse the existing checkpoint/index and select only new Product source candidates.
