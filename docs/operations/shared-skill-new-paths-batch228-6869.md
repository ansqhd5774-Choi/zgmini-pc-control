# #6869 Shared skill survey — Batch228

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch227 commit: `9407f9009ab0cca8535a38a25ef3fad4231b6cde`.
- Previous Batch227 ledger blob: `7e226934daab66dbc5487356bb4a893fda1c0d40`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,055 / 3,485 = 30.27%, Controller 292 / Product 763.
- Eight full Product test-contract files were inspected. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8.
- Static source/test-contract review only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch227 ledger blob `7e226934daab66dbc5487356bb4a893fda1c0d40`; control branch HEAD before Batch228: `9407f9009ab0cca8535a38a25ef3fad4231b6cde`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`. Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 230 #6869 issue comments. Selected exact-path comparisons against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries; recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated index and all 230 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial or failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/about-intro-bootstrap-r6.test.mjs` | `0e02bc66a543e7e46c24350a5336ec0b71b9d831` | 3,371 | Runs a pre-hydration introduction-dialog bootstrap without React; respects prior session dismissal and seven-day hide state before hydration. Early checkbox/close persists the hide interval; Escape/backdrop works when storage is denied. | Pre-hydration behavior must match hydrated component policy. Storage failure must not strand the dialog or cause hydration to reopen a dismissed introduction. |
| 2 | `tests/about-intro-popup-r1.test.mjs` | `e46febc41cda5e16d254df5f8fd1b394ef5a9cb1` | 2,056 | Verifies site-wide dialog integration, approved artwork, About navigation, per-tab dismissal and optional seven-day suppression. Checks native dialog semantics, explicit checkbox/close controls and mobile viewport constraints. | Dismissal duration must be explicit and accessible; introduction UI must preserve dialog keyboard semantics and avoid layout overflow on narrow screens. |
| 3 | `tests/about-seo-r1.test.mjs` | `27b8fa64cf7d0170082b44fbb9a157e97c353178` | 1,621 | Enforces About-page-owned canonical/OpenGraph/Twitter metadata, verified directory links only, current developer route rather than legacy static HTML, and a truthful sitemap lastmod. | Canonical URL, social metadata, sitemap modification date and verified outbound directory listings must remain consistent; removed/unverified listings are not retained as SEO filler. |
| 4 | `tests/about-usage-separation-r2.test.mjs` | `404664b58eecb0b5613584f1ac056a20b74d81d9` | 2,407 | Separates developer introduction from user guide; points footer/navigation to distinct About and Usage routes. Checks all five guide steps, accessible progress/navigation state and explicitly non-live example chart labels. | Do not mix author biography and operating instructions. Demonstration data must be clearly labelled as fictional/non-live and responsive at mobile widths. |
| 5 | `tests/additional-collection-health.test.mjs` | `8c093a801ba5b07032c3512370c034743830aef5` | 2,601 | Builds health entries from additional Iran and supply data while excluding retired R10 Alpaca and retired AIS records from active jobs. Missing sources remain unknown, stale reports lose normal status and current source failure overrides historical stored success. | Retired jobs must not be revived by historical receipts. Unknown/missing must not become healthy; current failures take precedence over retained success evidence. |
| 6 | `tests/animation-progress-r1.test.mjs` | `21a83a354c522c0df8d306264a31a7bd684eae0b` | 1,053 | Clamps animation progress to [0,1], preserves proportional progress within the interval and anchors elapsed time to the first animation-frame timestamp rather than module load/performance time. | Animation must not jump due to delayed first render; clamp out-of-range/negative elapsed values and use a stable frame-start origin. |
| 7 | `tests/asset-bubble-full-parity-r1.test.mjs` | `486970672f277da5915e6e22bd2132f9c414f525` | 3,098 | Checks the full Asset Bubble page from gauge through reading guide; isolates R9/R10 candidate/publication metadata from verified display. Validates ten-column table, mobile cards, six live identifiers, four pending entries, absent-data handling and educational UI parity. | Candidate vintage/rights metadata must not leak into verified score display. Pending and absent inputs remain explicit; desktop table and mobile cards must preserve the same identifiers and facts. |
| 8 | `tests/asset-bubble-r10-history-archive-r4.test.mjs` | `411023841b92d2a7156eed2ff5a870c76a99dbe4` | 4,804 | Parses archived R10 audit provenance and compares historical snapshot with current and D1 raw factors. Accepts only complete successful audit logs; detects factor/score, batch fingerprint, provenance, price-source and raw D1 drift. Preserves genuine zero and requires the apply command to pin the actual R4 runner checksum. | Historical archive is not automatically PIT evidence; its vintage is explicitly current-vintage/not-PIT. Matching labels or scores do not replace exact raw factor, source batch and runner identity checks. |

## Cross-file conclusions and reuse boundaries

1. **Introduction dialogs require pre-hydration and hydrated policy parity.** Session dismissal, seven-day suppression, keyboard/backdrop close and storage-denied behavior must agree across bootstrap and React layers.
2. **Public information architecture and SEO are coupled but distinct contracts.** About and Usage need separate canonical routes and content roles; sitemap lastmod and outbound directory claims must reflect verified current state.
3. **Collection health must model active jobs only and retain uncertainty.** Retired provider records cannot revive a retired job; missing evidence is unknown, stale evidence is stale, and current failure overrides prior success.
4. **Animation progress should be frame-origin based and bounded.** Use the first RAF timestamp, not module initialization time, to avoid timing jumps and maintain predictable progress.
5. **Candidate financial data must remain distinct from verified public display.** Keep R9/R10 source vintage, rights, candidate status, pending values and absent data explicit across desktop/mobile UI.
6. **Historical archive validation requires full provenance, not just score equality.** Verify audit success, factor values, batch fingerprint, price source, exact D1 raw factors and the active runner checksum; preserve zero as a real observed value.
7. **An archived current-vintage series is not automatically point-in-time history.** Its methodology/vintage label must remain explicit and must not be promoted to historical-universe evidence without the appropriate source-time proof.

These are reusable contracts observed in test sources. No browser UI execution, asset-bubble calculation, collection run, archive apply, database/provider call or PC modification was performed during this batch.

## Accounting and resume

- Previous cumulative count: **1,055 / 3,485 = 30.27%**, Controller 292 / Product 763.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path matches against #6869's 230 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,063 / 3,485 = 30.50%**.
- New totals: Controller **292** / Product **771**; remaining **2,422**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch228 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch229**. Preserve B75–228 source/ledger pins and exclude every previously indexed or mentioned path.
