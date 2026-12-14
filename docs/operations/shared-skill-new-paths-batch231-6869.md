# #6869 Shared skill survey — Batch231

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch230 commit: `424099d94b836ccf53eb8a130a82ba667c33a165`.
- Previous Batch230 ledger blob: `1f8dc667b37b6bd2937c92539d70e75e25094ad1`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,079 / 3,485 = 30.96%, Controller 292 / Product 787.
- Eight complete Product test-contract files were inspected. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8 and matched the recursive tree Blob SHA.
- Static source/test-contract analysis only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch230 ledger blob `1f8dc667b37b6bd2937c92539d70e75e25094ad1`; branch HEAD before Batch231: `424099d94b836ccf53eb8a130a82ba667c33a165`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`. Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Re-fetched Batch217–230 ledgers (14 files) and extracted **114 unique prior Product test paths**. No selected path overlaps this complete recent-ledger set.
- Retrieved all 233 #6869 issue comments. Exact selected-path matches: 0.
- Product source tree at pinned commit: 3,057 entries; recursive listing `truncated=false`.
- All eight selected paths exist in the pinned tree and are absent from B75 Product baseline, B76–B164 consolidated index, Batch217–230 ledgers and #6869 comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/company-detail-route.test.mjs` | `436b8a4f075a6675be63b79a21c3a218e75f9b20` | 2,866 | Resolves company detail routes only from unique verified ticker/exchange/CIK identities. Duplicate or missing identities, incomplete ticker-only input and path traversal fail closed. Includes fiscal period label/TTM reconciliation, reported-period comparison and canonical SEC filing URL construction. | Route identity must be fully resolved and unique; never infer CIK/exchange or accept a caller-supplied path. Fiscal comparison requires reported fiscal-period context rather than matching calendar dates alone. |
| 2 | `tests/company-directory.test.mjs` | `daa88ee9d96bf01516789c1cdddbc629f9d27488` | 3,561 | Ranks the complete stored directory before rendering; treats zero as a valid score and missing/invalid values as absent. Server-rendered cards are non-interactive except for a unique verified detail link; empty data renders no fabricated cards. | Sorting must not mutate source data. Zero and null remain distinct; unresolved identity cards stay inert and do not receive guessed links. |
| 3 | `tests/company-filing-candidate.test.mjs` | `e962f45827a5be0fc06436bf52ac115dc61a8bac` | 7,178 | Builds issuer-scoped SEC filing candidates from canonical facts and fiscal calendars. Preserves legacy IONQ output parity while generalizing to additional issuers; rejects issuer/CIK mismatch, unsupported fiscal calendars, invalid as-of dates, future filings and conflicting facts. Covers 52/53-week annual periods, week-based quarter boundaries and cumulative cash-flow derivation. | Filing value and period labels must be anchored to the correct issuer and actual reported fiscal boundaries. Conflicting/future records remain unavailable; do not backfill with a plausible but mismatched filing. |
| 4 | `tests/company-financial-history-public.test.mjs` | `224f199c6f03aa319e397294b491731c76a73226` | 8,776 | Projects canonical company financial history into a strict public schema for multiple issuers and non-December fiscal years. Enforces reported weekly boundaries, source-value integrity, actual previous-quarter arithmetic and bounded public context. Readers use exact issuer/security namespace keys, reject wrong issuer/body/timestamp and preserve a legacy IONQ wrapper. | Public projection must omit private source/period context and local metadata. A valid stored row under another issuer key is not reusable; arithmetic-derived values require matching source points. |
| 5 | `tests/company-financial-history.test.mjs` | `cebccda11f78c06a1b1513dfe7e5a2d136f4aa25` | 3,552 | Extracts company history from SEC facts with issuer validation and required fiscal calendar. Uses actual reported quarter/year start and end dates for June, September and 52/53-week year ends; derives Q4 only from reconciled YTD/quarter inputs, never fabricating quarter boundaries from an annual filing. | Fiscal metadata is a required input, not inferred from ticker or calendar year. Annual-only periods can support annual data without inventing quarterly points. |
| 6 | `tests/company-official-identity-coverage.test.mjs` | `23c6541fd4b3be46c0d12fef950811feb2eb208e` | 2,141 | Reads official Nasdaq/other-exchange/SEC identity snapshots only when byte-length, SHA-256 receipt and observed snapshot date agree. Produces explicit raw/candidate/unresolved/analyzable denominators and rejects tampered bytes or date mismatch. | Universe coverage must retain its actual denominator and unresolved identity rows. A snapshot name or a plausible ticker is not proof; require receipt-bound exact bytes and matching source date. |
| 7 | `tests/company-overview.test.mjs` | `315f840796d44be99c66fb40ee626660580d980f` | 2,210 | Renders the shared company overview using fiscal-year-aware quarter labels and year-over-year comparison while preserving common dashboard sections. Missing history produces a neutral empty view with no fabricated financial values or unrelated SEC link. | Shared overview must consume canonical projected history and actual fiscal calendar; missing facts remain absent, not zero or a borrowed issuer link. |
| 8 | `tests/composite-current-chart-r4.test.mjs` | `f4110dcc80f1f10b3f73d0601c6cce1bffaef704` | 6,150 | Merges the latest verified current calculation as an ephemeral 1D chart point without mutating confirmed archives. Ignores unchanged/same-score, older, null or invalid current observations; longer ranges use confirmed daily points only. Dashboard readback tests ensure pending/wrong-period responses do not erase last valid archive until a valid READY response arrives. | Current display overlay and archived observations are separate. Never append a synthetic flat point, let an older response overtake a newer one, or let transient PENDING/wrong-period responses erase verified history. |

## Cross-file conclusions and reuse boundaries

1. **Company identity is the common gate for routes, filings, history and public reads.** Resolve unique ticker/exchange/CIK and security/issuer namespace before constructing links, selecting facts or reading stored projections.
2. **Fiscal calendars must be based on reported evidence.** Support non-December and 52/53-week years with actual fiscal start/quarter boundaries; derive Q4 or cash flow only when the source inputs reconcile.
3. **Canonical history and public projection are separate layers.** Keep raw extraction/source metadata private, expose only a strict schema, and require exact issuer namespace and stored timestamp/body validation on reads.
4. **Directory display should be deterministic and honest.** Sort without mutating inputs, preserve zero versus missing, suppress fabricated cards and keep unresolved identities non-navigable.
5. **Official universe coverage needs receipt-bound source snapshots.** Reconcile byte hash, length, observed date and unresolved denominators before treating a directory candidate as an official company identity.
6. **Current chart calculations are ephemeral overlays, not archive writes.** Keep only newer verified 1D current points in the display, preserve last-good history across pending/wrong-period responses, and use confirmed daily archive for longer windows.

These are reusable contracts observed in test sources. No SEC filings were fetched, no company directory was collected, no D1 history was read or written, no chart UI was executed, and no operational or public data was changed in this batch.

## Accounting and resume

- Previous cumulative count: **1,079 / 3,485 = 30.96%**, Controller 292 / Product 787.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with the 114 unique Product paths from Batch217–230: **0**.
- Exact-path matches against #6869's 233 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,087 / 3,485 = 31.19%**.
- New totals: Controller **292** / Product **795**; remaining **2,398**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch231 is static evidence only. No tests/scripts, SEC/provider/API, database, PC, UI execution, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch232**. Preserve B75–231 source/ledger pins and exclude every previously indexed or mentioned path.
