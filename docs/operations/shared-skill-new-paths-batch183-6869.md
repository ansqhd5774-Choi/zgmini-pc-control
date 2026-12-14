# #6869 Shared skill survey — Batch183

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: codex/shared-skill-library-20261212.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022.
- Previous completed batch: Batch182. Ledger blob ebc13ef6adebe1703be03709b73e08c2871dfcf9; cumulative 695/3,485 (19.94%), Controller 292 / Product 403.
- Static source review only. No source execution, tests, provider requests, DB access, score calculation, publication, installation, PC operation or schedule/configuration changes. Static observations are not reproduced incidents or implementation approval.
- The #7109 index/checkpoint capability is reused through merged stacked PR #7129. No duplicate index implementation or new global gate was introduced.

## Prior-path reconciliation

- Re-read B75 Product baseline, consolidated B76–164 index and checkpoint:
  - B75 Product baseline blob: 48222b8b519b559721101a99e4bd7ea01f05a78c.
  - B76–164 consolidated index blob: 88bf0d514330f701bf518785629468a825225d48.
  - Checkpoint blob: 2f3302d0303237eea28570b38c8d8693787b2f4a; manifest 85/85 complete; nextSequence=85; nextLedger=null; status=COMPLETE. indexBlobSha matches the consolidated index.
- Exact-path reconciliation covered **109 prior records**:
  - 2 B75 baseline index records;
  - all 85 B76–164 checkpoint manifest ledgers;
  - 4 separately maintained B81/B83/B89/B98 evidence/receipt records;
  - all 18 delta ledgers B165–182.
- The 85 checkpoint records were fetched and scanned in bounded groups. The four special records and 18 recent ledgers were fetched and scanned. Each final candidate had zero exact-path mentions.
- The final eight paths are absent from the B75 Product baseline and B76–164 consolidated Product index. Product source bodies were fetched at fixed commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022; no default-branch substitution.
- An initial candidate set (R10/B1 breadth) was rejected after a later full scan found prior mentions in Batch168 and Batch174. Those paths receive zero credit and are not included in the final eight. The final set below was independently screened against all 109 prior records.
- Final selection: 8 unique Product source paths; prior exact-path matches 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- Contents API returned full body and Blob SHA for every final source. No independent local Git object hash recomputation was performed.

## Full-source review register

| # | Path | Source blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | lib/market-score/breadth-r2-method-r1.mjs | 17a9e7df9098b2ad1c6efa394783f03b3d4830ac | Defines R2 equal 25% weights across four ordered indicators. Missing/non-READY/out-of-range inputs produce PARTIAL with null score. Full valid input returns READY, interpretation and strength; assertion checks methodology version, status/score consistency, integrationReady and approved-weight flag. Runtime finalizer still explicitly reports productionWired=false and productionReady=false. | This method sets finalWeightsApproved=true and integrationReady=true for its own methodology contract, while explicitly not being production wired. Do not confuse approval of the candidate's internal equal-weight formula with production deployment permission. Input Map construction means duplicate indicator IDs resolve to the last row. |
| 2 | lib/market-score/breadth-r2-runtime.mjs | 53768bb4c24d512d1de2628ade719e3994ecc3b7 | Orchestrates BEA ITA, previous/current SEC XBRL frames and CFTC TFF. Uses a global attempt budget, bounded per-call retries, source-specific cached fallback age, canonical payload SHA-256 raw storage, deduplication and snapshot cache. Failed sources or missing BEA/CFTC periods yield PARTIAL/null. Candidate snapshot is asserted candidate-only; productionWired=false and productionReady=false are explicit. | Default provider object invokes fetchSecShareFrame without explicitly providing an attested SEC permit transport; shared permit enforcement therefore depends on the injected provider/configuration. Default store is in-memory/volatile. CFTC latest date parser is lexical only and one request page is not completeness proof. Cache age uses retrievedAt, not source release time or PIT availability. |
| 3 | lib/market-score/employment-r4-runtime-trigger.mjs | 3ee2930c21a1e5760cdb7c5b70b4ace5763759ce | Runtime gate reads latest completion and 24-hour attempt count; skips a recent successful run or over-budget run. Uses a DB-backed dispatch lease and 10-minute retry throttle, rechecks the gate after lease acquisition, collects forward data then one history-backfill step, aggregates writes/request counts and records run evidence. Limits runtime to 12 attempts/24h and two BLS requests per attempt. Contract says scoreComputed=false and publicScoreChanged=false; BED quarterly step is sequenced after daily work and isolated from daily result. | Runtime gate and attempt counting are only as accurate as recorded run rows; exceptions are recorded with providerRequests=0 even when an exception may occur after earlier external requests. Partial runs retain lease for retry throttle. The exported contract claims waitUntilOnly/storeOnly but this module itself does not show the outer event handler registration; trigger wiring must be verified separately. |
| 4 | lib/market-score/inflation-legacy-public-domain.mjs | 952ebaa15772a3b28620a99c30f52daeed1dc401 | Read-only projection of approved four-part R7.4 inflation-stability diagnostic with fixed 35/25/15/25 weights. Requires all component scores and verifies computed weighted value against diagnostic aggregate within 1e-6 before READY. Reconstructs one-year month-end plus exact-boundary trend from stored component score histories; never reweights missing components. Explicit CURRENT_VINTAGE_ONLY semantics, with no provider calls or risk Inflation R2 changes. | Date validation is YYYY-MM-DD shape-only, not calendar round-trip. Latest component score selection can carry old values forward without per-component freshness bounds. The reconstructed history is explicitly current-vintage, not PIT; do not use as a point-in-time backtest series. |
| 5 | lib/market-score/equibles-b1-r1-provider.mjs | b8852190a113df32ab0cc5ad39e0f8c7bb1fb617 | Checks the Equibles PRO daily request entitlement from observed response limit, validates S&P 500 universe provenance, verifies pagination offset/count/total/hasMore and page-to-page provenance, rejects duplicate member rows/tickers, and requires injected server-side session/price-basis/public-display-rights evidence. Price requests run with bounded concurrency and five-row limit; result retains provider request counts and attribution while not exposing raw rows. | There is no local AbortSignal, response-body byte cap or explicit redirect policy in this adapter; enforce these in its fetch transport. Pagination is capped at four pages. normalizeMember can turn missing weights into NaN and lets downstream quality checks determine PARTIAL. Daily API limit is entitlement evidence, not by itself legal publication-rights proof; explicit validateSnapshot rights attestation remains required. |
| 6 | lib/market-score/rate-r2.mjs | a42627e24c93726749b420617fd79092c69a2321 | Builds four equal-weight rate stress axes: policy rate, 2Y nominal, 10Y real and 10Y–3M curve, using expanding percentiles and minimum 756 valid observations. Inverse direction applies to policy/nominal/real; curve is direct. Missing warmup or hard-stale input returns UNAVAILABLE. It preserves raw indicator display metadata, source URLs/transports, trend and component/identity summaries. Explicit CURRENT_VINTAGE_ONLY and lookAheadSafe=false. | Date validation in normalizeRows/asOfDate is syntax-only; duplicate dates overwrite previous rows in a Map. weekdayGap ignores market holidays and counts weekdays, so freshness is not an exchange-calendar session count. This is explicitly current-vintage and unsuitable as PIT historical evidence. |
| 7 | lib/market-score/rate-r3.mjs | 5d310f34eee5673b41ae8fa3eeaa08e9e79875f0 | R3 advances rate weights to 20/25/30/25 for policy, nominal, real and curve; exposes current-pressure and forward-persistence lenses; retains 756-observation expanding percentile warmup and freshness gates. It creates source-aware raw indicators and scored versions, and emits READY only when all four axes are available. Explicit CURRENT_VINTAGE_ONLY and lookAheadSafe=false. | It shares R2's syntax-only input date normalization and weekday-based freshness approximation. Normalization uses Map last-write-wins for duplicate observations. The R3 weighting change is a separate methodology revision; it must not be silently projected onto R2 or interpreted as a PIT backtest. |
| 8 | lib/market-score/rate-sentiment-freshness.mjs | ded15fddfff21e2df5d519e1811c92267fa7fcdd | Small shared freshness helper validates both dates by canonical UTC round-trip, rejects future observations and returns calendar-day lag or null. Maximum observation window is declared as seven calendar days. | The exported constant is seven days, but helper returns lag without enforcing the threshold. Callers must apply the limit explicitly and distinguish null (invalid/future) from an over-seven-day but otherwise valid lag. Calendar days are not business or market sessions. |

## Cross-file conclusions and reuse boundaries

1. Candidate approval and production wiring are independent. B1 R2 finalizer can approve its internal equal-weight methodology and report integrationReady=true while runtime still declares productionWired=false and productionReady=false.
2. Employment R4 is an operational scheduler/collector, not a score publisher. Its DB lease, cadence and budget accounting are reusable. It explicitly leaves scoreComputed/publicScoreChanged false; keep the quarterly BED step isolated and verify outer waitUntil trigger wiring independently.
3. Equibles public use needs two layers of evidence. The provider limit can indicate PRO tier, but date/session quality, price-basis comparability and public-display rights are separately injected attestations. Do not infer public rights from a plan label.
4. Inflation legacy is a read-only current-vintage projection. Aggregate parity and fixed weights make the output auditable but do not reconstruct what was known at the historical time.
5. Rate R2/R3 are methodology versions, not PIT datasets. Both explicitly mark CURRENT_VINTAGE_ONLY and lookAheadSafe=false. Their expanding percentiles use available rows, but historic revisions can affect earlier scores.
6. Freshness dimensions must remain distinct. The rate sentiment helper measures calendar days; rate R2/R3 use weekday approximation; Employment R4 uses runtime cadence and recorded attempts. None should be relabelled exchange-session or release-time freshness without evidence.
7. No active runtime incident was reproduced. No tests, database/provider requests or public UI/API checks were run in this static survey.

## Accounting and resume

- Prior cumulative completed count reused: **695 / 3,485 = 19.94%**, Controller 292 / Product 403.
- New full-source reviews: **8** Product paths; exact-path matches across B75 baseline, B76–164 consolidated index/checkpoint and all 109 prior ledger/evidence records: 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- New cumulative completed count: **703 / 3,485 = 20.17%**.
- New totals: Controller **292** / Product **411**; remaining **2,782**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch183 is static evidence only. No source/test/DB/provider/publication/operating changes.
- Next: **Batch184**. Preserve B75–183 source and ledger pins; exclude all prior-mentioned paths and select only new Product source candidates.
