# #6869 Shared skill survey — Batch244

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch243 commit: `bdc67d9f06020493e46bfadcbd4ae8f8fb3bff8a`.
- Previous Batch243 ledger blob: `96efec1c7dc8b89db57828299bb40417cc55f6a4`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,183 / 3,485 = 33.95%, Controller 292 / Product 891.
- Eight complete Product test-contract files were reviewed. Each file was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched the pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, SEC/FRED/BLS calls, XLSX download, provider requests, database/D1/API operations, PC access, publication, installation, production edits, workflow or schedule/configuration changes were performed.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch243 ledger and confirmed Blob SHA `96efec1c7dc8b89db57828299bb40417cc55f6a4`.
- Confirmed dedicated control branch HEAD `bdc67d9f06020493e46bfadcbd4ae8f8fb3bff8a`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths; consolidated index records 183 verified asset versions, 0 UNKNOWN and 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 246 #6869 issue comments. All eight selected exact paths have zero matches in comment bodies.
- Re-fetched Batch217–243 delta ledgers (27 files). All eight selected exact paths have zero mentions.
- All eight paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comments and Batch217–243 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.
- Earlier IONQ filing references were not reused; this batch selects separate SEC fund-flow, raw filing, public macro feed, calendar taxonomy and request-identity contracts.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/fund-flow-sec-pit-xlsx.test.mjs` | `c237bebd954e1b2e8177e8613c5b22612dc9f64f` | 10,594 | Parses SEC supporting XLSX Table 3.2 and reconstructs monthly All/Index/Non-Index net-flow and All outflow ratios. Handles combined row labels, prefers an explicitly titled 3.2 sheet over similarly labeled competing sheets, and uses percentage-scale evidence when generic sheets collide. Requires all four series, resolves the official XLSX URL for the exact report period, and applies later report vintages only after their release. Test asserts the collector/backtest remains shadow-only with no publication/DB writes. | Reusable evidence-led XLSX sheet/series selection and release-aware PIT assembly. Never select a table solely by matching row labels when sheet/scale evidence conflicts. Research output is not production formula or weight approval. |
| 2 | `tests/fund-flow-sec-r54-backtest.test.mjs` | `67fd54370e78847dad42d55a5b4bb387ba0197b9` | 1,721 | Reconstructs historical R54 component series (score, all-net, momentum, participation and redemption) from monthly fund-flow observations. The bridge explicitly labels itself analysis-only, has zero provider calls, no publication or production formula change, and marks `lookAheadSafe:false` with ICI historical replacement `NOT_DECIDED`. | **Limited/unsafe PIT evidence.** Do not use this backtest as a look-ahead-safe historical proof or production replacement. Keep the explicit false flag and decision-not-made state; a successful feature calculation does not remove its look-ahead limitation. |
| 3 | `tests/fund-flow-sec-raw-backfill.test.mjs` | `0630f6e5f8ad3b2752ae630523b1ee4939bfcebb` | 4,772 | Parses SEC DERA TSV while preserving header names and missing strings; normalizes multiple date export formats; bounds and checkpoints N-PORT/N-CEN raw backfill and refuses zero-row parsed quarters before checkpoint. R2 uses all three B.6 monthly sales/reinvestment/redemption flow fields and does not reconstruct prior-month assets; preserves valid legacy N-CEN classifications but rejects invalid R1 N-PORT signals. Output is research-only with no publishing/schema changes and labels Table 3.2 non-comparability. | Reusable bounded raw filing backfill and checkpoint integrity. Never checkpoint a zero-row parse as complete, infer flows from prior-month assets, or reuse an invalid legacy signal. R2 normalization is not comparable to official Table 3.2; disclose it. |
| 4 | `tests/fund-flow-sec-vintage-catalog.test.mjs` | `4b6cb6445a10bf301301f9e2c16e78ef458f55b8` | 1,830 | Validates ten SEC-only supporting XLSX releases in strict release order; as-of selector chooses the latest vintage available at the requested date and never uses a later release. Contract declares research-only catalog role, zero provider calls, no production formula change, no publication permission, and revision awareness. | Reusable source-vintage catalog and point-in-time gate. Period end alone does not establish availability; use release date. Catalog presence does not grant publication or production scoring authority. |
| 5 | `tests/market-data-p0-2.test.mjs` | `1dd444a0e826a5cb4a60e1b2344dac2e314ac6e4` | 2,321 | Payroll normalization preserves dates, zero change and identical duplicates, while missing months/fewer than three observations fail; conflicting duplicates and invalid levels are rejected. FRED uses an exact shared URL and CSV Accept header, records request/header/body/parse timings, distinguishes pre-header timeout from stalled-body timeout, and strips upstream secret text from failures. | Reusable temporal data semantics and bounded provider observability. Keep missing/zero distinct; preserve timing phase; never return raw upstream exception text or manufacture payroll changes across gaps. |
| 6 | `tests/market-data-p0.test.mjs` | `8211070ffeffc0b82c074eee19f4b70dbeb1fd47` | 7,298 | BLS collector maps the registered series into a single batch, tolerates reversed response order, distinguishes quota/HTTP/JSON/missing-series/network failures, and applies timeout through body read. Parsing excludes M13, rejects malformed values/dates, preserves actual zero and missing holidays; FRED parsing behaves similarly. Payroll uses two consecutive monthly changes; a protected seven-indicator summary is byte-hash pinned (EOL normalization only) and all-seven gate remains unchanged. | Reusable multi-provider collection/parsing and protected summary contract. A partial provider response must not become a full summary; only line-ending differences are normalized for the protected hash, not whitespace/BOM/content. No live request was made. |
| 7 | `tests/market-calendar-sec-taxonomy-output.test.mjs` | `13a97f7400d67ac1ddb47ba5867c4973fe479f9d` | 1,720 | Refreshes SEC calendar taxonomy only from already saved submission files. Missing source returns SOURCE_MISSING; valid saved records create output; identical source is UNCHANGED; any malformed input preserves the previous snapshot. Contract records providerCalls=0 and does not fetch external data. | Reusable saved-only taxonomy projection with previous-snapshot preservation. A malformed or incomplete local source must not replace a verified prior output; this routine is not a live SEC refresh. |
| 8 | `tests/sec-request-identity.test.mjs` | `4232e48d2ab9a4186912991c8d360ad2a601cdaa` | 1,059 | Includes a validated operator contact only in outbound SEC User-Agent; missing/malformed contacts fall back to a fixed legacy identity rather than fabricating an email. Codifies a hard SEC rate policy of 10 requests per second and provider URL mapping. | Reusable outbound request identity and policy mapping. Contact must be explicitly valid and CRLF/header injection rejected; do not synthesize credentials or treat the 10/sec ceiling as a target throughput. |

## Cross-file conclusions and reuse boundaries

1. **SEC supporting XLSX interpretation must be evidence-led.** Prefer explicit Table 3.2 evidence and percent scale when sheets collide; require all four series and bind the document to its exact reporting period.
2. **Fund-flow historical signal calculation has separate proof classes.** The R54 feature builder is explicitly `lookAheadSafe:false`; do not present its successful reconstruction as valid PIT backtest evidence or production approval.
3. **Raw N-PORT/N-CEN ingestion must be bounded and checkpoint-safe.** A zero-row parse cannot advance the checkpoint; preserve missing fields and three-month B.6 flow provenance; do not infer assets/flows across periods.
4. **Vintage selection uses release availability, not merely report period.** A later SEC supporting file cannot enter an earlier as-of signal; catalog validation does not grant publish permission.
5. **Macro series parsing must preserve missing-versus-zero semantics.** A true zero is data, a blank or holiday is missing, and payroll changes require consecutive observations.
6. **Provider failure reporting should be structured and secret-safe.** Preserve phase timings and classify quota/HTTP/body timeout states, but never expose upstream exception details or provider credentials.
7. **Protected summary gates are byte-sensitive.** Normalize only CRLF/LF as explicitly designed; whitespace, BOM and meaningful code changes remain hash differences. Partial BLS/FRED data must not pass the all-seven summary gate.
8. **Saved-only taxonomy refresh and request identity are separate controls.** A local manifest update is not a live SEC request; a valid User-Agent contact and hard quota mapping are prerequisites for any future request.

These contracts are observations from Product tests. They do not establish current SEC XLSX releases, live N-PORT/N-CEN coverage, safe historical R54 PIT performance, current BLS/FRED observations, current stored taxonomy or actual outbound SEC request identity.

## Accounting and resume

- Previous cumulative count: **1,183 / 3,485 = 33.95%**, Controller 292 / Product 891.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 246 returned comments: **0**.
- Exact-path overlap with Batch217–243 delta ledgers: **0**.
- New cumulative completed count: **1,191 / 3,485 = 34.18%**.
- New totals: Controller **292** / Product **899**; remaining **2,294**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch244 is static evidence only. No tests/scripts, SEC/FRED/BLS calls, XLSX download, provider requests, DB/D1/API operations, PC access, publication, installation, production edits, workflow or schedule/configuration changes.
- Next: **Batch245**. Preserve B75–244 source/ledger pins and exclude every previously indexed or mentioned path.
