# #6869 Shared skill survey — Batch182

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: codex/shared-skill-library-20261212.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022.
- Previous completed batch: Batch181. Ledger blob 87136c5a4abccd461262ed11d65bfd31a4b738b8; cumulative 687/3,485 (19.71%), Controller 292 / Product 395.
- Static source review only. No source execution, tests, provider requests, DB access, score calculation, publication, installation, PC operation or schedule/configuration changes. Static observations are not reproduced incidents or implementation approval.
- The #7109 index/checkpoint implementation is reused through merged stacked PR #7129. No duplicate indexing implementation or new global gate was introduced.

## Prior-path reconciliation

- Re-read B75 Product baseline, consolidated B76–164 asset index and checkpoint on the target branch:
  - B75 Product index blob: 48222b8b519b559721101a99e4bd7ea01f05a78c.
  - B76–164 consolidated index blob: 88bf0d514330f701bf518785629468a825225d48.
  - Checkpoint blob: 2f3302d0303237eea28570b38c8d8693787b2f4a; 85/85 completed, nextSequence=85, nextLedger=null, status=COMPLETE. checkpoint.indexBlobSha matches the consolidated index.
- Exact-path reconciliation covered **108 prior records**:
  - 2 B75 baseline index records;
  - all 85 B76–164 checkpoint manifest ledgers;
  - 4 separately maintained B81/B83/B89/B98 evidence/receipt records;
  - all 17 delta ledgers B165–181.
- Each of the 85 checkpoint ledgers was fetched and checked in bounded groups. The four special records and the 17 recent ledgers were also fetched and scanned. All eight final candidate paths had zero exact-path mentions.
- Candidate paths are absent from the B75 Product baseline and B76–164 consolidated Product index. Product source was pinned to commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022; no default-branch substitution.
- Final selected set: 8 unique Product paths; prior exact-path matches 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- Full source bodies were fetched from the pinned commit. Contents API Blob SHA values are recorded below. No independent local Git object hash recomputation was performed.

## Full-source review register

| # | Path | Source blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | lib/market-score/commodities-r3-shadow.mjs | c440195b3b51f8e8b4bf3083dccd6c48ee9b3f20 | Builds copper 3M log-growth percentile and combines WTI/Brent shock, gasoline burden and copper growth with fixed 50/20/30 weights. Requires all four current factor series to be fresh within a bounded month lag; incomplete input returns PARTIAL/null. Trend points are only emitted where all factor inputs are available. Explicit SHADOW_ONLY and productionFormulaChanged=false. | Date validation is syntax-only; source rows use Number coercion and a Map last-write-wins for duplicate months. Conflicting source observations can be silently overwritten. latestFresh validates date ordering and lag but not the provenance/release date of each source. Preserve the shadow-only boundary and harden date/duplicate handling before reuse. |
| 2 | lib/market-score/dollar-fx-r2-shadow.mjs | ff4510383de54857452f771f0a01baeb17a39b4a | Builds a shadow composite on the existing R54 dollar baseline. Scores level, 20D/60D directional momentum, 20D acceleration and 20D volatility with fixed weights and magnitude thresholds; retains raw components, threshold and trend metadata. Returns PARTIAL when the baseline/warmup cannot supply a complete factor set. | Uses row order and a 20-valid-row offset for acceleration rather than proving a contiguous 20-session interval locally; that guarantee is delegated to the R54 baseline. Default asOfDate is a far-future sentinel, which is convenient for internal use but risky if callers omit a real as-of date. Keep explicit as-of and inherited input continuity contracts. |
| 3 | lib/market-score/dollar-fx-r22-shadow.mjs | 2fc10e290b53184582df66a29cd062ea73e5ec1a | R2.2 adds asymmetric appreciation/depreciation free bands and full-stress thresholds, then combines 20D/60D move, acceleration magnitude and volatility. Uses the same pinned R54 baseline and explicit SHADOW_ONLY / productionFormulaChanged=false boundary. Returns a fixed, inspectable factor and threshold contract. | The algorithm relies on R54 input row ordering and its 252-observation readiness. The 20-row lookback is row-count based; missing sessions can change the effective calendar interval. Date-specific PIT and input vintage guarantees remain inherited rather than independently checked here. |
| 4 | lib/market-score/dollar-fx-r23-shadow.mjs | ffb93a15aab5328d0b2b1c18cad3cfa31b81d43e | R2.3 scores absolute 20D momentum, absolute 20D acceleration and 20D volatility with expanding empirical percentiles. Every feature uses data only through the selected latest observation, and the module labels the method EXPANDING_EMPIRICAL_PERCENTILE_PIT. Fixed weights are 35/40/25; direction and level are intentionally excluded. | The PIT label is implemented by the through-latest filter over the R54 baseline rows; true historical source-vintage safety depends on the upstream baseline construction and is not independently proven by this module. asOfDate is not locally canonicalized. Retain upstream vintage evidence and do not treat the method label as standalone proof. |
| 5 | lib/market-score/dollar-fx-r24-shadow.mjs | 25ad23bb560d51b60ddf5ef9da6aa22a1393804a | R2.4 reduces the model to absolute 20D move and absolute 20D acceleration with equal weights, reuses the R2.3 expanding percentile helper, and carries explicit SHADOW_ONLY / productionFormulaChanged=false flags. The smaller feature set excludes direction, level, medium momentum and volatility. | It inherits R54 baseline readiness and row ordering, and computes acceleration from the 20th prior valid row rather than a calendar/session-aware lookup. It reuses the R2.3 percentile implementation, so helper semantics are shared but no separate independent PIT source-vintage validation is added. |
| 6 | lib/market-score/liquidity-active-public-domain-r1.mjs | 628cb1e16e3430c76158619e53f9180671deb7a4 | Builds a public liquidity domain from the active diagnostic score and constituent histories. It keeps score-only summaries separate from raw component rows, refuses to invent current observations or replace missing values with zero, reconstructs trend through the existing diagnostic formula, adds stored public score history, and reports 1Y component-history coverage. Factor mini-trends calendar-validate dates and break across long gaps or missing values. | Main normalizeTrend and scoreRows accept regex-shaped dates without calendar round-trip; normalizeTrend overwrites duplicate date entries in input order. The explicit fixed UI seed points are mixed into reconstructed and stored history, so downstream consumers should preserve their source distinction if provenance matters. asOfDate is syntax-checked on some paths rather than consistently calendar-validated. |
| 7 | lib/market-score/credit-r2.mjs | 0dd5c8342c44a5d8c56cd7b8e7c5578f6b4ef742 | Combines HY/IG CMDI, Chicago Fed NFCI Credit and Treasury yield volatility using fixed 35/35/10/20 weights. Uses expanding inverse percentile for NFCI with a 260-observation floor; rejects invalid calendar dates, filters future observations, retains per-indicator source/date metadata, and returns PARTIAL rather than reweighting when inputs are missing. Explicitly labels historyMode CURRENT_VINTAGE_ONLY and lookAheadSafe=false. | CMDI date rows are sorted but duplicate-date conflict resolution is not explicit; Map normalization for NFCI last-write-wins. Trend uses latest-at-or-before carry-forward without a local staleness cap per factor; only a final 14-day soft-stale indicator covers the inputs. Preserve CURRENT_VINTAGE_ONLY and do not treat this as PIT-safe history. |
| 8 | lib/market-score/breadth-r2-provider-client.mjs | 022df4cecbc2928e4b956ade9adc7ba4cdbabf08 | Defines BEA ITA, SEC XBRL frame and CFTC TFF provider adapters with a normalized response shape. Provides URL builders, response validation, redacted BEA request URL, fixed CFTC dataset/contract scope, response size bound and timeout. Adds a dedicated SEC permit-injected adapter with symbol attestation, SEC-host restriction, manual redirects, AbortSignal timeout and response-size checks; request plan explicitly says productionWired=false. | Default native HTTPS client is not quota-permit aware for BEA/CFTC and explicitly fails closed for SEC only when the shared guard is enabled. The protected SEC adapter checks attestation via a symbol marker; that marker's provenance depends on the permit factory. The caller must select the protected SEC adapter rather than the default request function when the shared permit contract is required. Pagination/offset semantics for CFTC need caller-side completeness checks; a successful page is not proof of complete history. |

## Cross-file conclusions and reuse boundaries

1. **Shadow methodology is not production authorization.** Commodity and dollar R2.1–R2.4 modules explicitly preserve SHADOW_ONLY and productionFormulaChanged=false. Do not copy the shadow weights into active scoring without separate methodology and rollout approval.
2. **PIT labels depend on source lineage.** The dollar R2.3/R2.4 functions perform expanding as-of percentiles, but inherited R54 baseline row vintage and continuity are still upstream requirements. A calculation-only PIT label does not establish point-in-time source correctness by itself.
3. **Keep raw data, transformed factors and public scores separate.** Liquidity R1 publishes bounded score/indicator projections, while source histories are retained as internal diagnostic inputs. The fixed UI seed points must not be confused with freshly observed source rows.
4. **Credit R2 is current-vintage, not look-ahead-safe.** The module explicitly declares CURRENT_VINTAGE_ONLY and lookAheadSafe=false. Its trend carry-forward is not a point-in-time backtest series.
5. **Provider transport permission must be explicit.** B1 R2 supports an attested SEC permit fetch, but the default native HTTPS path is distinct and is not integrated into the shared permit by default. Do not treat a provider request helper as quota-safe solely because an alternative protected adapter exists.
6. **Duplicate and date integrity are uneven.** Commodity, FX, liquidity and credit modules inherit or implement different date validation and last-write-wins behavior. Conflicting same-date source observations should be surfaced rather than silently chosen when they affect scores or provenance.
7. No active runtime incident was reproduced. No tests, DB/provider requests or public endpoint/UI checks were run in this static survey.

## Accounting and resume

- Prior cumulative completed count reused: **687 / 3,485 = 19.71%**, Controller 292 / Product 395.
- New full-source reviews: **8** Product paths; exact-path matches across B75 indexes, B76–164 index/checkpoint and all 108 prior ledger/evidence records: 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- New cumulative completed count: **695 / 3,485 = 19.94%**.
- New totals: Controller **292** / Product **403**; remaining **2,790**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch182 is static evidence only. No source/test/DB/provider/publication/operating changes.
- Next: **Batch183**. Preserve B75–182 source and ledger pins; exclude every prior-mentioned path and select only new Product source candidates.
