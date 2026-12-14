# #6869 Shared skill survey — Batch185

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: codex/shared-skill-library-20261212.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022.
- Previous completed batch: Batch184. Ledger blob de8aa0c8f731c2e675aa707469a6b8d8b22c518f; cumulative 711/3,485 (20.40%), Controller 292 / Product 419.
- Static source review only. No source execution, tests, provider requests, database access, score calculation, publication, installation, PC operation or schedule/configuration changes. Static observations are not reproduced incidents or implementation approval.
- The #7109 index/checkpoint implementation is reused through merged stacked PR #7129; checkpoint 85/85 COMPLETE and checkpoint indexBlobSha matches the consolidated B76–164 index. No duplicate indexing implementation or new global gate was introduced.

## Prior-path reconciliation

- Re-read B75 Product baseline, consolidated B76–164 index and checkpoint:
  - B75 Product baseline blob: 48222b8b519b559721101a99e4bd7ea01f05a78c.
  - B76–164 consolidated index blob: 88bf0d514330f701bf518785629468a825225d48.
  - Checkpoint blob: 2f3302d0303237eea28570b38c8d8693787b2f4a; manifest 85/85 complete; nextSequence=85; nextLedger=null; status=COMPLETE.
- Exact-path reconciliation covered **111 prior records**:
  - 2 B75 baseline index records;
  - all 85 B76–164 checkpoint manifest ledgers;
  - 4 separately maintained B81/B83/B89/B98 evidence/receipt records;
  - all 20 delta ledgers B165–184.
- All 85 checkpoint ledgers were fetched and scanned in bounded groups. Four special records and all 20 recent ledgers were fetched and scanned. All eight final candidates had zero exact-path mentions.
- Final paths are absent from the B75 Product baseline and B76–164 consolidated Product index. Product source bodies were fetched at fixed commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022; no default-branch substitution.
- Candidate paths found in prior records were excluded: E1-R3 D1 store (Batch171), E1-R3 core (Batch174), E1-R5 fiscal/input/observation/production/raw/trend files (Batch165), E1-R5 CFO (Batch162), E1-R5 guidance (Batch163), E1-R5 forward (Batch164), and Earnings Risk four-raw source (Batch174).
- Final selection: 8 unique Product source paths; prior exact-path matches 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- Contents API returned full source bodies and Blob SHAs for every final path. No independent local Git object hash recomputation was performed.

## Full-source review register

| # | Path | Source blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | lib/market-score/earnings-e1-r1.mjs | a674581a5d4f4ebc176c704dcf7c7b3d61be9a8f | Pure E1-R1 score builder for a current S&P 500 tracking-fund universe. Enforces complete universe snapshot, max 2 stale trading sessions, 7-day cache age, 99% linked-weight coverage, 80% issuer-count coverage and 95% market-cap coverage for four factors. Fixed score weights: EPS growth 35%, margin 25%, revenue growth 20%, positive EPS breadth 20%. Returns PARTIAL/null when evidence thresholds fail; labels current-latest-reported and lookAheadSafeHistorical=false. | Date check is regex-only. Numeric coercion can turn absent/malformed member weights or screener values into NaN/zero-like states, though later coverage gates catch many cases. Market-cap denominator is mandatory for every linked ticker. This is a current-universe/latest-reported score, not PIT history. |
| 2 | lib/market-score/earnings-e1-r2-calibration.mjs | 991d2837bd2821b5a8a627c0a6eeb30f5003e4dc | Frozen 41-quarter calibration series, 2016-03-31 through 2026-03-31, with EPS, margin, revenue and positive-EPS breadth metrics. Metadata exposes source evidence SHA-256, cutoff and PIT_RESEARCH_FROZEN mode. Missing early-quarter dimensions are explicitly null rather than fabricated. | Static values and metadata hash are hard-coded; the module itself does not recompute/verify the evidence hash against a raw source artifact or prove each point's original publication timestamp. Consumer must exclude current/future calibration rows and retain the stated PIT research limitation. |
| 3 | lib/market-score/earnings-e1-r2.mjs | a37fab5c1876ce7f5c22a7066fb5ad06d0a1012e | E1-R2 deduplicates by 10-digit SEC CIK, requires at least 480 issuers, enforces 80% EPS/revenue/breadth and 65% margin coverage, and requires at least 8 finite calibration observations for every factor. Uses expanding empirical percentile against calibration observations strictly earlier than financialPeriodEnd; fixed weights remain 35/25/20/20. Missing evidence returns PARTIAL/null; response states currentOnly=true and lookAheadSafeHistorical=false. | Current S&P 500 universe is used for the present score, so historical calibration alone does not make the universe PIT-safe. Date check is parseable shape rather than canonical round-trip. retrievedAt is propagated but not validated here. |
| 4 | lib/market-score/earnings-e1-r4.mjs | 0239ebd61c27b35f8e35d7d0920815dfacd0969d | E1-R4 preserves the E1-R2 calibration, CIK deduplication, 480 issuer floor, fixed 35/25/20/20 weights and expanding percentile design. It removes margin coverage from its explicit coverage rejection gates while still calculating and calibrating the margin factor; the output labels margin coverage as quality information rather than a blocking threshold. | Removing the margin coverage threshold does not remove the need for a finite calibrated margin median; no usable margin/calibration still produces PARTIAL. Current-universe/current-only and lookAheadSafeHistorical=false remain. This is a methodology revision and should not be silently treated as E1-R2 parity. |
| 5 | lib/market-score/sec-earnings-e1-r2-provider.mjs | 4cc200174d109e3cc2cafdbcf697e54a16eb9916 | Parses current Wikipedia S&P constituents with SEC CIKs; selects latest calendar quarter at least 75 days mature; fetches SEC XBRL frames for revenue alternatives, EPS and operating income; filters facts filed after asOf; checks annual period comparability/duration; tracks provider request count and frame failures; builds E1-R2 issuer rows and returns frame policy/rawRowsExposed=false. | Current Wikipedia universe is not historical membership and output inherits current-only. fetch follows redirects and has no explicit timeout/body-size cap in this adapter. frameMap uses Map overwrite per CIK; duplicate conflicting frame facts are not surfaced. Partial frame failures can still result in READY if the remaining coverage thresholds pass. |
| 6 | lib/market-score/sec-earnings-e1-r3-provider.mjs | ab2ab6050e5ea77bc13339f33e10e6dd36a40424 | Adds E1-R3 D1 collection/read separation: latest mature frame selection, six-hour refresh suppression, 120-second lease, SEC/Wikipedia collection, current upsert plus change-history storage, run telemetry and stored-only read path. readEarningsE1R3StoredScore reads D1 records then computes E1-R3; collector declares calculationPerformed=false and reports STORED rather than scoring during collection. | Provider acquisition still follows redirects and shows no local timeout/response-size guard. Current Wikipedia constituent universe persists across reporting periods. Collector/reader coupling depends on shared table contract in the D1 store; verify schema and read-after-write invariants separately before assuming the path is fully operational. |
| 7 | lib/market-score/sec-earnings-e1-r4-provider.mjs | fa7557b5c4227ca785a3fdfdc495d1ec1d6b7988 | Builds on E1-R3 stored architecture, uses SEC request identity derived from SEC_CONTACT_EMAIL, provides stored-only score read and six-hour collection cadence, 120-second lease, run telemetry, same-call upsert readback and optional SEC resource assessment when SalesRevenueNet returns 404. Collector returns STORED with calculationPerformed=false; score is calculated separately by readEarningsE1R4StoredScore. | SEC fetch still uses redirect=follow and no local timeout/body-size cap appears in the provider helper. Resource assessment is conditional on 404 and callback presence; its absence is not proof the tag is available. Margin quality is non-blocking in E1-R4, a deliberate change from E1-R2. |
| 8 | worker/earnings-bea-manufacturing-profit-r1.mjs | 70e51f7401c892c0a73e33823790013b42236009 | Optional BEA manufacturing-profit sidecar. GET/HEAD reader allows no query parameters, reads one stored snapshot row, validates strict envelope/projection checkpoint, verifies source hash/time/history/value parity and applies 165-day freshness; no upstream fetch or write occurs on GET. Writer validates payload/checkpoint, rejects stale/superseded/conflicting source versions, uses conditional upsert and verifies exact readback. | Snapshot validation confirms sourceVersion format and checkpoint equality but cannot prove the referenced FRED CSV is the official latest published vintage; payload marks officialReleaseDate=null and CURRENT_VINTAGE_NOT_PIT. MAX_AGE is a sidecar display freshness policy, not source release lag. Writer requires pre-existing compatible shared table. |

## Cross-file conclusions and reuse boundaries

1. **E1-R1/R2/R4 are not interchangeable.** R1 is Equibles/current-latest-reported with issuer, linked-weight and market-cap gates. R2 is SEC XBRL plus a frozen historical calibration, but still current-universe-only. R4 changes margin coverage from a blocking gate to an informational quality metric while keeping the margin factor in scoring.
2. **Frozen PIT calibration does not create a PIT constituent universe.** Calibration observations are period-filtered, but the present-day S&P constituent set remains the calculation universe. Historical score backtests should not be described as fully look-ahead-safe.
3. **SEC provider transport has shared hardening gaps.** R2/R3/R4 provider helpers use redirect-following fetch and do not show bounded request timeout or response-body cap. Frame-map overwrite behavior can hide duplicate CIK conflicts. Central transport limits and duplicate-fact conflict checks are candidates for shared-library reuse.
4. **Collection and calculation are intentionally decoupled in R3/R4.** Collectors record provider/DB evidence and persist facts; stored-only readers perform scoring. Preserve that boundary and do not interpret a successful STORED collection status as a successful score calculation/publication.
5. **Margin treatment is a material methodology difference.** E1-R2 blocks below 65% margin coverage; E1-R4 preserves margin in weighted score but removes the explicit margin coverage stop. Any cross-version comparison requires that difference to be disclosed.
6. **BEA sidecar is stored-only at read time, not PIT verified.** It authenticates stored envelope/readback and freshness but has no official release date; source retrieval time must not be relabelled as publication availability.
7. No active runtime incident was reproduced. No tests, database/provider requests or public route checks were run in this static survey.

## Accounting and resume

- Prior cumulative completed count reused: **711 / 3,485 = 20.40%**, Controller 292 / Product 419.
- New full-source reviews: **8** Product paths; exact-path matches across B75 baseline, B76–164 consolidated index/checkpoint and all 111 prior ledger/evidence records: 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- New cumulative completed count: **719 / 3,485 = 20.63%**.
- New totals: Controller **292** / Product **427**; remaining **2,766**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch185 is static evidence only. No source/test/DB/provider/publication/operating changes.
- Next: **Batch186**. Preserve B75–185 source and ledger pins; exclude all prior-mentioned paths and select only new Product source candidates.
