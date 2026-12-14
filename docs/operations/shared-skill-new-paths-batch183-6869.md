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
- The 85 checkpoint records were fetched and scanned in bounded groups. The four special records and 18 recent ledgers were fetched and scanned. All eight final paths had zero exact-path mentions.
- Selected paths are absent from the B75 Product baseline and B76–164 consolidated Product index. Product sources were fetched at fixed commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022; no default-branch substitution.
- Final set: 8 unique Product source paths; prior exact-path matches 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- Full source bodies and Contents API Blob SHAs were obtained for all eight final files. No independent local Git object hash recomputation was performed.

## Full-source review register

| # | Path | Source blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | lib/market-score/asset-r10-breadth-contract.mjs | eef853357f85e71c5d2f5c28c56ff53c3431c100 | Defines R10 B12M/200MA/expanding-252 midrank contract, minimum 252 observations, 98% coverage and three-complete-month-end mean quarter aggregation. pairedBreadthScore requires paired array lengths, finite returns and participation in [0,1], returns null below warmup, and ranks the latest values using midrank tie handling. | Does not validate empty arrays separately from warmup and relies on caller to preserve chronological order so values.at(-1) is the intended latest observation. It checks participation bounds but not returns domain or date alignment. Contract constants do not prove all callers enforce same version. |
| 2 | lib/market-score/asset-r10-price-quarantine.mjs | 204b56d8a2c4b24dccae4a3632698e951672f84e | Explicitly refuses to rewrite prices. Known entity/action discontinuities are represented as quarantined windows; the module's comment says affected windows remain missing while tickers stay in the membership denominator. Current hard-coded cases include HON, DD, CTVA and DOC. | HON is always quarantined regardless of dates; other tickers use dates[0]/dates.at(-1] assumptions without validating/sorting the date array. A maintained event list needs date/source provenance and a clear expiry/release policy. Quarantine is neither repair nor proof of downstream exclusion. |
| 3 | lib/market-score/breadth-b1-r1-runtime.mjs | a4a81831666c4bc86ebaf45230ae39fb974b67e4 | B1-R1 runtime is gated by explicit EQUIBLES_B1_PLAN=PRO and a nonblank API key. Missing entitlement or key returns PARTIAL/null with providerRequests=0. Otherwise it delegates to the Equibles collector and passes fetchImpl through. | Entitlement is an environment-string gate, not independent proof of contractual rights. Successful collection inherits provider semantics and error behavior; this wrapper does not add rate, response-size, attribution or PIT validation. |
| 4 | lib/market-score/breadth-b1-r3-collector.mjs | c0c92abe424d385bf4a4e4c658948126fabfa781 | The source is an explicit retirement stub: MarketParquet primary and automatic alternate-source fallback were removed. Collector returns UNAVAILABLE with MARKETPARQUET_REMOVED_CODE, providerRequests=0, scoreComputed=false, dbWrites=0 and retryable=false; it does not open a DB, fetch or acquire a lease. | Do not treat this file as an active collector or infer source unavailability beyond this removed path. The scheduler's result contract is retained, so callers must interpret UNAVAILABLE as a terminal non-retryable retirement response rather than a transient collection failure. |
| 5 | lib/market-score/breadth-b1-r6-marketparquet-provider.mjs | e10e1f955f24133c29cd4c56bae9c54058479dae | The MarketParquet implementation is also explicitly removed. Legacy exports remain only to fail clearly through throwMarketParquetRemoved; provider constant is REMOVED_MARKETPARQUET. Previous-market-session utility remains available. | Historical imports can still resolve but calling candidate/pair/fetch functions throws retirement errors. Do not count the retained API surface as a functional provider or attempt implicit fallback/retry against it. |
| 6 | lib/market-score/breadth-b1-r3-ui-delta.mjs | b442a9296370127de53fd1b0664a7a6a62136c8c | Computes B1-R3 previous completed market-session delta only when at least two valid score points exist, labels are unique, latest is a market session, and the immediately preceding completed market session is present. Otherwise it returns null. | Date validation is regex-only before calendar utility usage; a syntactically valid impossible date can reach parsing/session calls. Delta requires the last two sorted rows to be adjacent sessions, appropriately failing closed when there is a gap. |
| 7 | lib/market-score/breadth-b1-r4-ui-delta.mjs | 7debec7bfca7d26185cf5494c1fa1663992c3fb0 | Provides the R4-specific equivalent of previous-session delta, preserving a separate function name and version-specific UI contract. Rejects duplicate labels and missing adjacent completed session. | Its implementation is currently nearly identical to R3 but versioned separately. This reduces accidental cross-version coupling but creates drift risk; shared helper extraction should only occur with explicit parity tests and retained version-specific public contracts. Date grammar is shape-only. |
| 8 | lib/market-score/breadth-r2-runtime.mjs | 53768bb4c24d512d1de2628ade719e3994ecc3b7 | Candidate runtime orchestrates BEA, two SEC frames and CFTC inputs with a bounded global provider-attempt budget, per-source retry policy, raw payload SHA-256 persistence, deduplication, source-specific stale cache fallback and snapshot cache. It asserts candidate-only output and explicitly reports productionWired=false and productionReady=false. | Default SEC requests call fetchSecShareFrame without explicitly injecting the protected permit transport; caller/configuration must ensure the provider function is permit-protected where required. The in-memory store is volatile unless replaced. Latest CFTC date parsing is lexical shape-only and does not prove page completeness; maxFallbackAgeMs and cached retrieval time are not equivalent to PIT availability. |

## Cross-file conclusions and reuse boundaries

1. **R10 paired ranking and quarantine are evidence-preserving patterns.** Use explicit minimum history and coverage. Keep known price discontinuity windows missing rather than rewriting historical prices, and retain ticker denominator treatment.
2. **Equibles entitlement is a gate, not a license proof.** Environment configuration must be backed by the actual provider contract and the complete collector must preserve source, attribution, rate and PIT evidence.
3. **MarketParquet paths are retired, not merely dormant.** The B1-R3 collector and B1-R6 provider both fail closed with explicit retirement behavior; do not interpret them as functional collection assets.
4. **UI delta contracts are version-specific.** R3/R4 both require adjacent completed sessions and reject duplicates; a future shared helper requires parity tests and unchanged public field semantics.
5. **B1-R2 runtime remains candidate-only.** It can collect and hash provider evidence but explicitly says productionWired=false and productionReady=false. The existence of a runtime does not approve scores or weights for production.
6. **Transport and cache are separate assurance axes.** SEC shared-permit enforcement, raw hash integrity, cached retrieval age, source publication time and PIT availability must not be conflated.
7. No active runtime incident was reproduced. No tests, DB/provider requests or public UI/API checks were run in this static review.

## Accounting and resume

- Prior cumulative completed count reused: **695 / 3,485 = 19.94%**, Controller 292 / Product 403.
- New full-source reviews: **8** Product paths; exact-path matches across B75 baseline, B76–164 consolidated index/checkpoint and all 109 prior ledger/evidence records: 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- New cumulative completed count: **703 / 3,485 = 20.17%**.
- New totals: Controller **292** / Product **411**; remaining **2,782**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch183 is static evidence only. No source/test/DB/provider/publication/operating changes.
- Next: **Batch184**. Preserve B75–183 source and ledger pins; exclude all prior-mentioned paths and select only new Product source candidates.
