# #6869 Shared skill survey — Batch243

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch242 commit: `5ab21bfcc4646593272afa9618ccc459f512c80d`.
- Previous Batch242 ledger blob: `b77c77f9f0d513099fd16233aae49e97a457753e`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,175 / 3,485 = 33.72%, Controller 292 / Product 883.
- Eight complete Product test-contract files were reviewed. Each file was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched its pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, SEC/provider requests, D1/database/API operations, PC access, publication, installation, production edits, workflow or schedule/configuration changes were performed.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch242 ledger and confirmed Blob SHA `b77c77f9f0d513099fd16233aae49e97a457753e`.
- Confirmed dedicated control branch HEAD `5ab21bfcc4646593272afa9618ccc459f512c80d`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths; consolidated index records 183 verified asset versions, 0 UNKNOWN and 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 245 #6869 issue comments. All eight selected exact paths have zero matches in comment bodies.
- Re-fetched Batch217–242 delta ledgers (26 files). All eight selected exact paths have zero mentions.
- All eight paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comments and Batch217–242 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.
- `tests/ionq-filing-references.test.mjs` was deliberately excluded because Batch222 had already covered it. This batch surveys separate company-facts history, chart, publication and supplemental paths; no duplicate path is credited.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/ionq-financial-history-chart.test.mjs` | `fe90a00427df10260a444d8fb3eb3d84ef7d162a` | 12,812 | Renders quarterly/annual source periods and explicit missing points; provides prior-period deltas and percentages, ratio series, book value per share and TTM only when four consecutive valid additive quarters exist. Preserves source accession links, fiscal labels, original chart modes and input immutability; hides supplemental series when anchor/accession does not match. | Reusable SEC-linked financial chart projection. Derived Q4/ratios/TTM must be labeled and source-linked; EPS is not subtracted as a flow; ratio and per-share units are distinct; missing or mismatched anchors suppress supplemental data. Test uses React SSR/source fixtures, not browser interaction proof. |
| 2 | `tests/ionq-financial-history-public.test.mjs` | `ade9caaae87d162d70efc0014e68f025e071798b` | 3,434 | Projects exactly the validated 12-series history, preserving reported periods and source facts while stripping private fields. Rejects source-value drift, noncanonical payload, invalid as-of date and invalid EPS subtraction. Reader uses a fixed read-only key and retains archival quarter history without a short daily expiry. | Reusable allowlisted public history projection. Raw/private metadata cannot leak; validation is bound to the expected SEC facts and canonical body; the public read never triggers collection or scoring. |
| 3 | `tests/ionq-financial-history-publication.test.mjs` | `35bff0c624d699e5f1f5765046c6708a3b67a6ea` | 9,992 | Publishes once and skips unchanged source without D1 calls; permits a newer filing by CAS but preserves same-period changed values without newer filing; partial history cannot replace verified overlap. Ambiguous writes reconcile by readback without replay. Namespace separates ticker, issuer CIK and exchange; per-company ledger/key isolation prevents cross-company writes. Wrong issuer/fiscal metadata fails before write; common Writer body can be read without PC ledger. | Reusable one-company publication namespace and compare-and-swap writer. Preserve newer/verified remote periods; unknown writes are not replayed; company identifier must bind ticker, CIK, exchange and fiscal calendar. Tests use fixture storage, not a real D1 publication. |
| 4 | `tests/ionq-financial-history-source.test.mjs` | `38faf6701be6ebde74dae76b1edae4ac25c165b0` | 2,092 | Builds raw issuer history by selecting filing-vintage facts for the correct CIK, retains earlier matching source rows and excludes future filings. Recovers older Q4 only with an explicit vintage audit; separates cover shares and balance shares; sets publicationAllowed=false. Changed issuer and invalid dates are rejected. | Reusable SEC facts/vintage reader contract. Filing date and accession are part of the source identity; do not use later comparative revisions to rewrite an earlier score without explicit vintage evidence. Source builder does not authorize publication. |
| 5 | `tests/ionq-financial-history.test.mjs` | `22c24b54b5beb198eb1ee97d82137ca963347535` | 5,025 | Preserves reported quarter/annual data and labels Q4 as derived annual-minus-YTD only when dates and filed vintages reconcile. Does not subtract EPS; separates parent and consolidated income; keeps balance-share and cover-share dates distinct; preserves negative cash flow and cumulative values. Conflicting same-date facts, future filings and unreconciled Q4 return missing. | Reusable accounting-period reconciliation. Derive flow Q4 only from a matching annual and YTD basis with correct filing order; EPS is point/period data and cannot use subtraction; conflicts remain missing, not arbitrarily resolved. |
| 6 | `tests/ionq-filing-publication.test.mjs` | `6d4ca7a3b8620d70bd606246a3bca5519c687564` | 6,132 | Public projection exposes only 12 allowlisted SEC facts and rejects changed source URL, incomplete facts and invalid accession/period metadata. Writer inserts once, skips unchanged archives and CAS-updates newer filing; uncertain D1 writes are reconciled by readback without replay. Missing/conflicting facts preserve prior data; reader retains quarter history without a daily expiry. | Reusable SEC filing publication safety gate. Keep source accession URL and issuer identity bound, do not overwrite a valid prior public filing with partial/conflicting data, and never replay a write with unknown outcome. |
| 7 | `tests/ionq-supplemental-publication.test.mjs` | `323812de3e03c253b6420feb468fe3093e555e31` | 4,316 | Supplemental company-facts output has its own file ledger and D1 key; unchanged source skips remote calls, lost receipt reconciles without another write, same-process concurrent work returns LOCAL_BUSY, malformed ledger or changed archive stops before DB access. Other financial-history ledger remains unchanged. | Reusable independent supplemental publication workflow. Separate file ledger and feed key per payload family; source archive must remain byte-stable across preparation; isolate concurrency and never retry an ambiguous insert. |
| 8 | `tests/iran-news-analysis-publication-r1.test.mjs` | `0ef37802fd9e5bb3bc45a431f67ba360efcc9146` | 4,370 | Publishes analysis to a dedicated R1 key in CORE D1 with exact readback; preserves newer remote rows and no-ops identical records. Transport failure is resolved by authoritative readback; invalid item and timestamp rollback fail before write. Staged dry-run validates without D1 credentials/configuration or writes and requires an absolute input path. | Reusable isolated analysis publication and dry-run contract. Publication key is distinct from other progress feeds; source URL-derived identity and evidence URLs are validated; do not confuse a local dry-run with a live publication. |

## Cross-file conclusions and reuse boundaries

1. **SEC company history is a filing-vintage model, not just a time series.** Every fact should retain CIK, accession, form, filed date, reporting period and source URL; later comparative filings cannot silently rewrite historical values.
2. **Q4 derivation is valid only for comparable accounting periods.** Subtract YTD from annual only when the fiscal year and filing vintages reconcile. EPS, balance-sheet points and share-count observations need separate semantics.
3. **Public projections should be strict allowlists.** Keep only the verified 12 SEC series/facts and source references; strip raw/private fields and reject noncanonical bodies, wrong issuers or changed source values.
4. **Financial chart calculations must retain method and provenance.** Label derived Q4, ratios and TTM; include source filing links; hide mismatched anchors; preserve missing values instead of drawing synthetic data.
5. **Publication requires isolated issuer namespace and CAS.** Separate ticker, issuer CIK and exchange; keep per-company key/ledger independent; preserve newer remote values and exact-readback after one write.
6. **Unknown write outcomes are resolved by readback, never blind replay.** This applies to primary, supplemental and analysis publications; if authoritative readback cannot decide, stop for reconciliation.
7. **Supplemental data needs its own ledger and concurrency control.** A changed input archive or malformed ledger must stop before remote writes, and one company/payload family must not mutate another ledger.
8. **Analysis publication should remain separate and dry-run capable.** A staged dry run must validate the exact file without requiring D1 credentials; a later live publication still requires explicit approval and exact readback.

These are contracts observed in Product tests. They do not establish current IONQ filings, actual company-facts availability, current D1 rows, live SEC responses, or successful production publication.

## Accounting and resume

- Previous cumulative count: **1,175 / 3,485 = 33.72%**, Controller 292 / Product 883.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 245 returned comments: **0**.
- Exact-path overlap with Batch217–242 delta ledgers: **0**.
- New cumulative completed count: **1,183 / 3,485 = 33.95%**.
- New totals: Controller **292** / Product **891**; remaining **2,302**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch243 is static evidence only. No tests/scripts, SEC/provider requests, database/D1/API operations, PC access, publication, installation, production edits, workflow or schedule/configuration changes.
- Next: **Batch244**. Preserve B75–243 source/ledger pins and exclude every previously indexed or mentioned path.
