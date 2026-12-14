# #6869 Shared skill survey — Batch216

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch215. Ledger blob `321cf08559d8da099ff430625ae1d77dd04fb512`; cumulative 959/3,485 (27.52%), Controller 292 / Product 667.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch215 ledger was re-fetched from the control branch; blob `321cf08559d8da099ff430625ae1d77dd04fb512`, confirming Batch216 as next.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- #6869 issue comments were re-fetched (218 comments); the previous path reference set contained 434 unique paths. All eight final selected paths were absent from those references.
- Each selected path exists in the pinned Product tree and is absent from the B75 Product baseline and B76–B164 consolidated Product entries.
- Each complete source file was fetched twice from the fixed Product commit. Every second-read Blob SHA matched the first-read SHA. Failed or partial source reads: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/liquidity-crisis-ui-parity-r2.test.mjs` | `096c67ce7dff54915ac11a8f1d76084e4f1b08c9` | 2,017 | Retains all 13 stored liquidity indicators and five pending candidates; uses the same ten-column detail structure as inflation; favorite ordering is scoped to liquidity and keeps development indicators last; reads stored API values only and uses stored public score history without interpolation. | UI parity does not authorize recalculation or remote fetch. Saved indicators and pending candidates remain distinct; no factor or formula is invented in the panel. |
| 2 | `tests/liquidity-factor-descriptions-r1.test.mjs` | `78fae0c1833a20d9fcea3591ca231077bcd4459a` | 1,903 | Requires all 13 stored-score factor IDs to have matching beginner-guide names and short descriptions; positive/negative explanation lists derive only from stored factor scores and fixed thresholds; detail route is the stored liquidity detail endpoint. | Descriptive text must map one-to-one to the factor ID. Narrative guidance cannot create a score or infer an unobserved factor. |
| 3 | `tests/liquidity-hero-parity-r1.test.mjs` | `9583120303dbfd46010b560f38476d1c9d2c14e1` | 1,727 | Keeps liquidity/recession headers free of internal methodology text; aligns hero typography with inflation using page-local CSS; asserts the visual-only change does not alter score/date calculation, comparison inputs or stored API source. | Presentation changes are isolated to local style/header. Shared components, score source, calculation dates and stored history remain unchanged. |
| 4 | `tests/liquidity-r2-refresh-r1.test.mjs` | `5886fdb7616c60fa53dba11c6ebdc96291aa9652` | 1,824 | Refresh predicate triggers only when a stored READY R2 projection lacks expected score comparisons or required 13 indicator history; refuses refresh for PARTIAL or other methodology; reuses the established PC-writer projection branch and binds sourceVersion/sourceStoredAt to the existing checkpoint. | Refresh is a compatibility repair for an older stored projection, not a new external source call. It must not rewrite partial/unsupported methods or use a later source timestamp than the checkpoint. |
| 5 | `tests/liquidity-release-calendar-r2.test.mjs` | `c412f57155a09e89c613afb7a26fa27d9badc868` | 2,704 | Provides exactly 13 release cells; differentiates official H6 dates from expected derived dates; excludes source holidays/weekend closures; verified API dates outrank expectations; missing/out-of-range schedule remains absent; desktop/mobile share a KST date helper and stored-only data contract. | Expected dates must never be labelled official. No release date is fabricated for unknown inputs; schedule rendering does not introduce new score or writer behavior. |
| 6 | `tests/korea-composite-v2.test.mjs` | `ba7d88c1cec09664a4dab33be8cd4939b17aa66f` | 2,786 | Composite V2 uses equal 50/50 leverage/liquidation core and one-sided corporate stress penalty capped at ten; corporate disclosure can only reduce the base score; stage classification uses rounded displayScore; warmup is separated from real history; missing deposit input produces null rather than neutral 50. | Corporate information is a downside-only adjustment. Missing evidence is not neutral; display rounding is for stage label and must not distort stored raw score or history. |
| 7 | `tests/korea-fear-greed-seo-r2.test.mjs` | `86c9d2910c771476c31863d4df638771bd03d5e8` | 1,723 | SEO contract identifies the index as Korean-market/KOSPI sentiment, states the 504-valid-observation window and seven constituent signals, differentiates it from CNN US Fear & Greed, references KRX/ECOS provenance and checks sitemap lastmod for Korea/US page routes. | SEO copy must describe the actual market and methodology. Sitemap lastmod must reflect real content update date; it cannot substitute for data freshness or claim live values by itself. |
| 8 | `tests/korea-research-freshness-policy.test.mjs` | `80f5f1f879f2ad05737b747b03baafb114372d87` | 1,304 | Classifies an old KRX observation as STALE; allows Friday research data to remain CURRENT over a Monday weekend boundary; newer stored market date takes precedence over a recent research snapshot as UPDATE_PENDING; future/invalid observation dates are UNVERIFIED. | Research retrieval time and market observation date are separate. Weekend-safe freshness is not permission to keep month-old observations current; invalid/future dates fail closed. |

## Cross-file conclusions and reuse boundaries

1. **Liquidity public UI is a stored-data projection.** The 13 factor/indicator set, five pending candidates, comparison columns and favorites remain tied to saved values. UI styling or descriptions cannot create scores, change formulas or fetch remote data.
2. **Factor explanation integrity is an ID-mapping contract.** Each of 13 stored factors needs one matching short explanation; displayed positive/negative lists derive from the stored score thresholds, not narrative inference.
3. **Legacy projection refresh is checkpoint-bound.** Only an eligible older READY R2 projection is refreshed, through the existing writer path with the original source version/time. PARTIAL or unsupported methodology is not silently upgraded.
4. **Release calendar distinguishes official and expected dates.** Verified API dates take precedence; derived expectations are labelled as expected; holidays/weekend closures are excluded; missing and out-of-range events stay absent.
5. **Korea Composite V2 stress is downside-only.** The corporate penalty has a fixed cap and cannot reward positive disclosures; missing deposit data is null, never a neutral midpoint. Stage labels use rounded display scores.
6. **SEO description and data freshness are separate contracts.** Page copy must accurately identify Korean market inputs, 504-observation window and seven factors; sitemap lastmod documents page updates, not observation freshness.
7. **Market freshness uses observed market date, not retrieval date.** Weekend carry-forward is allowed only within its policy window; a newer stored market observation supersedes a recent research snapshot and future/invalid dates are unverified.
8. These are static source/test-contract observations. No test suite was executed and no live database, KRX/ECOS, provider, PC or published-page result is claimed.

## Accounting and resume

- Previous cumulative count reused: **959 / 3,485 = 27.52%**, Controller 292 / Product 667.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected paths 0.
- Exact-path matches for the selected paths against B75 Product baseline, B76–B164 consolidated Product index and the 434-path #6869 prior-reference set: **0**.
- New cumulative completed count: **967 / 3,485 = 27.75%**.
- New totals: Controller **292** / Product **675**; remaining **2,518**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch216 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch217**. Preserve B75–216 source/ledger pins and exclude every previously indexed or mentioned path.
