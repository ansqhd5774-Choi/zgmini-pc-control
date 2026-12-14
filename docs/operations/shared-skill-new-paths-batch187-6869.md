# #6869 Shared skill survey — Batch187

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: codex/shared-skill-library-20261212.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022.
- Previous completed batch: Batch186. Ledger blob 9d8bb4b6eb64083f12e1f3ecacd352142be2d209; cumulative 727/3,485 (20.86%), Controller 292 / Product 435.
- Static source review only. No source execution, tests, provider requests, database access, score calculation, publication, installation, PC operation or schedule/configuration changes. Static observations are not reproduced incidents or implementation approval.
- The #7109 index/checkpoint implementation is reused through merged stacked PR #7129; checkpoint is 85/85 COMPLETE and indexBlobSha matches the consolidated B76–164 index. No duplicate indexing implementation or new global gate was introduced.

## Prior-path reconciliation

- Re-read B75 Product baseline, consolidated B76–164 index and checkpoint:
  - B75 Product baseline blob: 48222b8b519b559721101a99e4bd7ea01f05a78c.
  - B76–164 consolidated index blob: 88bf0d514330f701bf518785629468a825225d48.
  - Checkpoint blob: 2f3302d0303237eea28570b38c8d8693787b2f4a; manifest 85/85 complete; nextSequence=85; nextLedger=null; status=COMPLETE.
- Exact-path reconciliation covered **113 prior records**:
  - 2 B75 baseline index records;
  - all 85 B76–164 checkpoint manifest ledgers;
  - 4 separately maintained B81/B83/B89/B98 evidence/receipt records;
  - all 22 delta ledgers B165–186.
- All 85 checkpoint records were fetched and scanned in bounded groups. Four special records and all 22 recent ledgers were fetched and scanned. Every final candidate had zero exact-path mentions.
- Final paths are absent from the B75 Product baseline and B76–164 consolidated Product index. Product source bodies were fetched at fixed commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022; no default-branch substitution.
- Candidate exclusion: the diagnostic score-transform and series-math helpers were present in the B75–B164 consolidated index, and the diagnostic input registry was also indexed. They receive no Batch187 credit and were replaced before final selection.
- Final selection: 8 unique Product source paths; prior exact-path matches 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- Contents API returned full source bodies and Blob SHAs for all final paths. No independent local Git object hash recomputation was performed.

## Full-source review register

| # | Path | Source blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | lib/diagnostic-layer/full-diagnostic-orchestrator.mjs | f931cb9c3a1c4ad8dbcfc9574b6dfa1cf95980c1 | Pure orchestration of inflation, expectations, recession, bank emergency/funding stress, bond volatility, asset bubble, debt, BIS and supply components into an R1 diagnostic snapshot. Selects each component value independently at or before asOfDate and returns artifacts, partial inventory, historyMode=CURRENT_VINTAGE_ONLY and lookAheadSafe=false. Catches BIS component failures into ERROR without aborting all other diagnostics. | Date validation is regex-only; latest-row selection compares date strings and assumes canonical dates. Component carry-to-asOf has no common per-factor freshness cap. Snapshot is explicitly current-vintage/not look-ahead-safe; do not interpret its as-of date filter as PIT vintage reconstruction. |
| 2 | lib/company-security-identity.mjs | 6d54f0045fb3c7fb31d8c3ebcde6f4a1fcaac4eb | Pure company security identity resolver: canonicalizes ticker, maps exchange aliases, zero-pads CIK to 10 digits, requires explicit mapping fields and asOf snapshot, and distinguishes INVALID_IDENTITY/MISSING/AMBIGUOUS/RESOLVED. Resolved records include SEC CIK issuer key and source ticker aliases. No I/O/provider/publication. | The mapping must be independently verified by the caller; the helper does not authenticate its source or prove current listing status. Ticker dot-to-hyphen normalization can merge symbol spellings, so ambiguous matches must remain fail-closed. |
| 3 | lib/company-stored-filing-source.mjs | 879c6ef3ed87289d41c69df263e5cf9642b7a70d | Read-only retained SEC submissions reader. Rejects symlink/non-directory roots, limits each JSON file to 32 MB and total files to 30,000, checks mtime against observed date, reads only stable files using before/after lstat comparison, validates CIK/ticker/exchange shape, detects conflicting fiscal-year-end metadata and resolves filing candidates through SEC company facts archive. Explicit current-retained-submissions/not-historical-PIT scope, zero provider calls and zero writes. | observedDate uses shape validation plus lexical comparison, not calendar round-trip in this module. mtime is an observation of local file retention, not the SEC filing publication/availability timestamp. Duplicate exchange aliases and ticker histories require careful upstream attestation. |
| 4 | lib/company-stored-registry.mjs | c4247323dce7d4c13afd9a6691a1d2d4fa5657b7 | Pure stored-company registry candidate built from byte-hashed retained SEC submissions. Groups duplicate CIK inputs and rejects whole duplicate issuer groups; requires receiptVerified plus matching CIK/SHA/observedAt or an explicitly separate CURRENT_READBACK_ONLY lane; validates issuer filing contract; rejects ambiguous exchange/security mappings. Explicit listingStatusVerified=false, publicationAllowed=false and providerCalls=0. | Receipt hash equality alone does not authenticate source collection; caller must authenticate receipt against the existing collection ledger as the code comment states. Timestamp validation uses Date.parse rather than a strict canonical timestamp grammar. Registry is a candidate set, not a proof of exchange listing or a public company directory. |
| 5 | lib/company-submissions-refresh.mjs | e824921afee1c779fb729d395bd210efe084dc76 | Bounded SEC submissions refresh candidate; requires verified shared guard, identity and injected store methods; caps submissions JSON at 8 MB, uses 20-second AbortSignal timeout, redirect=error, optional SHA-bound ETag, one daily KST attempt claim, regression/conflict preservation, compare-and-replace CAS and exact readback. Keeps old bytes on invalid/failed source and reports outcome states. No scheduling, direct DB or public publication in this module. | providerRequests counts one logical guarded invocation, not physical wire attempts through an injected quota bridge. Date checks are split between Date.parse/UTC normalization. Replacement failure after the write starts is explicitly outcome-unverified; callers must not treat it as success or retry blindly. |
| 6 | lib/company-fiscal-calendar.mjs | c3eb095351257880cbd9d95733c1d26e7f0bcefa | Pure fiscal calendar resolver. Accepts valid MMDD fixed month-end, computes fiscal quarters/starts, requires SEC 10-Q/10-K form and exact quarter/fiscal-year start anchors, and supports week-based 91/98/364/371-day periods only when same-filing current-period revenue evidence uniquely anchors the period. No network/persistence. | Fixed month-end candidate is intentionally narrow; irregular 52/53-week calendars outside its evidence rules return null. Same-filing and duration checks do not by themselves prove the filing was available by a historical as-of date; callers must preserve filed/observed dates. |
| 7 | lib/diagnostic-layer/official-macro-adapters.mjs | 48e23525112e02038a29c9fd5ac62524d9c6c111 | Official macro adapter layer for FRED pagination, BLS cross-checks and BEA cross-checks. FRED uses manual redirects, 8-second bounded fetch, 2 MB streamed response cap, max four 10,000-row pages, offset/count consistency and conflicting duplicate-date rejection. Numeric parsing rejects malformed values; provider errors are normalized without leaking raw payload. BLS/BEA outputs retain CURRENT_VINTAGE_ONLY and null-until-proven release/availability metadata. | FRED API key is placed in the request URL query string by the URL builder; callers must prevent URL logging. BLS/BEA cross-check parsers emit releaseDate/availableAt=null and are not PIT evidence. The four-page cap is intentionally bounded but may fail closed for sources exceeding 40,000 rows. |
| 8 | lib/diagnostic-layer/stagflation-inputs.mjs | e2f729357478cdcdb8898ee561ea3c265ee2512f | Versioned display contract for ten S2.1 signals (PCE, core PCE, industrial production, real consumption, income, payrolls, payroll acceleration/deceleration, five-year expected inflation and WTI). Projects raw values and risk scores with 13-point trend; validates ID/order/status/score/observation month and previous period against stored history; preserves backwards compatibility for existing records without input metadata. Public projection omits trend scores while retaining values. | Projection assigns status READY from upstream result without local input coverage/provenance validation. releaseDate may fall back to availableAt and is only checked for parseability; it is not bounded against observationMonth. Public consumers must rely on upstream record validation and not infer official publication time from an ingest timestamp. |

## Cross-file conclusions and reuse boundaries

1. **Diagnostic orchestration is not PIT reconstruction.** The full diagnostic orchestrator selects latest available rows at/before asOfDate, but declares CURRENT_VINTAGE_ONLY and lookAheadSafe=false. It should not be reused as a historical backtest source without point-in-time source vintages.
2. **Company identity, retained submissions, registry and fiscal calendar form separable reusable layers.** Identity resolution should operate on an authenticated mapping snapshot; retained file readers should preserve anti-symlink/stable-read guarantees; registry assembly must authenticate receipt against collection ledger; fiscal calendar inference must retain filing/effective-date evidence.
3. **Candidate registry is not listing verification.** The stored registry explicitly leaves listingStatusVerified=false and publicationAllowed=false. It cannot alone authorize automatic listing publication or issuer onboarding.
4. **SEC refresh is guarded compare-and-replace, not an unconstrained downloader.** Keep the shared guard, identity binding, daily claim, prior-content preservation and readback verification together. A logical request count is not a physical wire request count when a quota bridge is injected.
5. **Official macro adapter results remain current-vintage.** FRED/BLS/BEA source IDs, authority and cadence are explicit, but releaseDate/availableAt remain null until proven. Never label these cross-checks PIT-safe solely because observation dates are filtered.
6. **Display contract must not invent source readiness.** Stagflation input projection relies on upstream result history; status READY is a projection status, not independent data-quality validation. Release/availability timestamps need source-specific validation and relation to observation period.
7. No active runtime incident was reproduced. No tests, database/provider requests, SEC file reads, publication or public UI/API checks were run in this static survey.

## Accounting and resume

- Prior cumulative completed count reused: **727 / 3,485 = 20.86%**, Controller 292 / Product 435.
- New full-source reviews: **8** Product paths; exact-path matches across B75 baseline, B76–164 consolidated index/checkpoint, four special evidence records and all 22 B165–186 delta ledgers: 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- New cumulative completed count: **735 / 3,485 = 21.09%**.
- New totals: Controller **292** / Product **443**; remaining **2,750**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch187 is static evidence only. No source/test/DB/provider/publication/operating changes.
- Next: **Batch188**. Preserve B75–187 source and ledger pins; exclude all prior-mentioned paths and select only new Product source candidates.
