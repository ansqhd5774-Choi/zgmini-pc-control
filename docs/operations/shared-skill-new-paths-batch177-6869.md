# #6869 Shared skill survey — Batch177

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch176. Ledger blob `015787e0479b7af2bb9150b5bcdc24e0e28f71f2`; cumulative 647/3,485 (18.57%), Controller 292 / Product 355.
- Static source review only. No source execution, tests, provider requests, database access, model inference, publication, installation or operating configuration changes. Findings are static candidates, not reproduced incidents or implementation approval.

## Prior-path reconciliation

- Fetched and examined **103 prior records**:
  - B75 Controller and Product baseline indexes: 2 JSON records.
  - B76–164 completed checkpoint manifest: 85 delta ledgers.
  - Separately maintained known-zero evidence/receipt records: B81, B83, B89, B98 (4 records).
  - B165–176 delta ledgers: 12 Markdown records.
- The 85 B76–164 records were fetched in six bounded batches and each was checked for exact occurrence of all eight selected paths. Result: 0 mentions.
- B75 Product baseline blob `48222b8b519b559721101a99e4bd7ea01f05a78c`, Controller baseline blob `9051c5bae7d9a296f702344b5189242106bdd908`; selected paths had 0 mentions in either baseline.
- B76–164 consolidated index blob `88bf0d514330f701bf518785629468a825225d48` and the B75 Product index were also checked; all selected paths absent.
- B165–176 delta ledgers were fetched and exact-path checked. All eight selected paths had 0 mentions.
- One possible candidate, `lib/market-score/growth-r2-bfs-forward-proof.mjs`, was excluded because Batch174 had already mentioned that exact path as a future candidate. It receives no new credit.
- All eight selected full source bodies were fetched from the fixed source pin. Contents API Blob SHA values are listed below. No independent Git blob/tree hash recomputation was performed in this batch.

## Full-source review register

| # | Path | Source blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | `lib/market-score/growth-r2-forward-provider-r1.mjs` | `dfc161a9d17a11cc8946829adad9d60df4376643` | Collects a fixed 24-feature growth universe from Census M3/BFS, Federal Reserve G.17 and BLS CES. Captures provider snapshots and raw response hashes; normalizes units and PIT availability metadata; enforces exactly 24 feature IDs before READY. BLS request policy is delegated to a separate bounded-retry adapter. | API queries run sequentially by M3 category, with year-1 fallback only when row sets are empty; partial category coverage does not trigger fallback. Census numeric parsing uses Number after string normalization, allowing empty-like values to coerce to zero. Derived M3 ratios divide without an explicit zero-denominator guard. `asOf` and `now()` are not locally canonicalized. Check partial-response, zero-denominator, month/date and source-vintage cases before reuse. |
| 2 | `lib/market-score/growth-r2-worker-domain-r1.mjs` | `8e3269604a0093d6f147be89d6ad4435b51b401f` | Separates external collection/storage from stored-only public calculation. Requires 24/24 current features, exposes source/observation/release metadata, uses D1 stored history and versioned methodology, and returns NOT_READY with null score rather than partial reweighting. Includes controlled recent chart history and separate BFS release-proof handling. | Historical chart rows are copied with synthetic `availableAt=${asOf}T12:00:00Z` and `pitEligible:true` for monthly trend reconstruction. This is a chart construction convention, not original release-time evidence; retain the explicit current-vintage/history boundary and never treat it as independently PIT-reconstructed. Several date conversions use Date parsing then toISOString without a local strict asOf contract. Optional backcast errors are swallowed by design and should remain diagnostic-only. |
| 3 | `scripts/pc-writer/fund-flow-index-prospective-r1.mjs` | `63c0d5d67e8426e8f97e5fa81f5b5285a6b1151f` | Establishes a prospective-only raw index-flow ledger. The already-current SEC release is baseline, not a forward signal; only a strictly newer release creates a signal. S&P 500 shadow benchmark price is captured at signal time, 1M/3M returns mature only when future benchmark prices exist, and no production formula/weight/backfill is authorized. | Date validation is regex-only and does not round-trip calendar dates. Benchmark normalization uses Number coercion and silently overwrites duplicate dates in input order. Correlation/maturity metrics are computed from a local shadow ledger; PASS denotes successful execution, not predictive validity. Preserve this distinction. |
| 4 | `scripts/pc-writer/backtest-sec-fund-flow-pit-r1.mjs` | `6a66c082b7ac8a3451083295156452a49872d2b7` | Requires explicit `lookAheadSafe:true` and `SEC_RELEASE_VINTAGE_PIT` mode, a minimum vintage count and benchmark depth. Rebuilds fund-flow signals as of each source-available vintage, tracks revision deltas, then evaluates correlations/returns against a later benchmark. Report explicitly says small samples are directional validation and not weight selection. | Vintage ordering uses lexical availableAt ordering without local ISO/date round-trip validation. Same-month revisions overwrite the Map entry in iteration order, so tie/conflict policy depends on stable source ordering. `rowAtOrBefore` assumes model rows are ordered. The minimum sample can still be under 12 and is only flagged, not blocked. |
| 5 | `scripts/pc-writer/backtest-sec-fund-flow-raw-r1.mjs` | `d73fa2198fcf57e5251959203db3cdada5b57598` | Reads only a versioned SEC raw N-PORT backfill state, requires at least 15 processed issuers, evaluates raw/index/non-index/redemption features against a stored S&P benchmark and labels the result PIT backtest-only. It explicitly says current net assets normalization is not official Table 3.2 lagged-net-assets methodology. | State validation checks version/method and processed-count threshold but does not recompute state file hash or independently validate each signal's availableAt/observationDate ordering here. Report status PASS is execution status, not strategy validation. Keep official-statistic comparability explicitly false. |
| 6 | `scripts/pc-writer/collect-sec-fund-flow-pit.mjs` | `ced2816c9374f9eaafefb83536451dbfb4275bd7` | Validates a fixed release-vintage catalog; reuses vintages with matching release metadata/parser version/12-row presence; fetches SEC XLSX with quota-enforced wrapper and body limits; hashes exact bytes; parses by period; writes each vintage incrementally as `SEC_RELEASE_VINTAGE_PIT` and `storedForShadowOnly`. Public publication is explicitly disabled. | `sameContract` validates period/availability/link/parser metadata and row count, not the original file hash or parsed row equality. A changed workbook with unchanged metadata may therefore be reused. Fetch follows redirects, so destination/host policy is delegated to the quota wrapper; the direct 404 discovery fallback validates SEC hostname. Global fetch is replaced for the run and restored in finally; keep this isolated local collector contract. |
| 7 | `scripts/pc-writer/collect-ici-shadow.mjs` | `0d52d6f2e678b6abd65ca5dfc09b8c37bafcda78` | Local PC-only shadow collector loads runtime providers, installs quota enforcement, fetches ICI combined flows, merges by observation date, caps retained rows at 104 and writes a dedicated `shadowIciFundFlows` input with `storedForShadowOnly:true`; it does not publish. Runtime hooks, DB and global fetch are cleaned up in finally. | A newer same-date row overwrites the previous row without explicit revision fingerprint/conflict policy. The process-wide fetch swap requires single-process isolation to avoid unrelated parallel collectors observing the quota wrapper. Reuse only with that boundary and preserved source metadata. |
| 8 | `scripts/pc-writer/backtest-fund-flow-r3-index-shadow.mjs` | `95b7af609133e72dda0742e0fcb40fd7e6d76e67` | Compares an expanding-percentile index-only candidate against SEC PIT release vintages and independent raw N-PORT extension. Requires stored PIT mode and sample floors; uses independent 1M/3M positive gates; includes baseline R54 comparison. It explicitly marks raw extension non-comparable to official Table 3.2 and forbids production promotion. | Same-availableAt vintage events are not separately conflict-resolved before calculation; upstream Map overwrite semantics apply. Release sample smallness is reported but not a hard gate; raw extension requires 20 eligible signals while release candidate requires five. `status:PASS` means the backtest executed, while `directionalGatePass` is the separate analytical result. |

## Cross-file conclusions and reuse boundaries

1. Useful patterns: fixed 24-feature registry with fail-closed coverage; explicit separation of collector/store from read-only calculator; immutable source hashes and release-vintage metadata; prospective signal baseline distinct from first forward event; look-ahead-safe release vintage reconstruction; source-specific shadow-only storage; and independent raw versus official release evidence.
2. Current-vintage or synthetic chart availability metadata must never be confused with original PIT evidence. Keep `availableAt`, `retrievedAt`, `observationDate`, `sourceReleaseDate` and `signalDate` semantically separate.
3. A release-vintage PIT reconstruction and raw N-PORT proxy answer different questions. Raw current-net-assets normalization is explicitly not equivalent to official lagged-net-assets Table 3.2 ratios.
4. Preserve `SHADOW_ONLY`, `publicMutation:false`, `productionFormulaChanged:false`, and `productionPromotionCandidate:false` boundaries. Positive correlation is not a production approval.
5. Global fetch replacement is repeated in local SEC/ICI collection scripts. It is safe only under their declared isolated process execution; use injected fetch for any generalized or concurrent worker.
6. Static findings are candidates only. No active runtime incident, DB corruption, quota violation or published score defect was demonstrated or reproduced in this batch.

## Accounting and resume

- Prior cumulative completed count reused: **647 / 3,485 = 18.57%**, Controller 292 / Product 355.
- New full-source reviews: **8** Product paths; exact-path matches among 102 fetched prior records and baseline indexes: 0; changed-blob re-reviews: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **655 / 3,485 = 18.79%**.
- New totals: Controller **292** / Product **363**; remaining **2,830**.
- Denominator remains the inherited historical survey population, not a current repository file count.
- Batch177 is static evidence only. No source/tests/DB/provider/publication/operating changes.
- Next: Batch178. Preserve B75–177 pins and exclude all eight Batch177 paths. Select only paths not mentioned in prior ledgers; do not re-review this batch.
