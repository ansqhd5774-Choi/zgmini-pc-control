# #6869 Shared skill survey — Batch208

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch207. Ledger blob `a995a1e921dfccce1a9f4e8556674ab7fe30b3f7`; cumulative 895/3,485 (25.68%), Controller 292 / Product 603.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch207 ledger was re-fetched from the control branch; blob `a995a1e921dfccce1a9f4e8556674ab7fe30b3f7`, confirming Batch208 as the next batch.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- Batch165–207 delta ledgers were fetched directly from the control branch and their actual source paths extracted. The eight final selected paths had zero exact path matches across those 43 ledgers.
- All eight candidates exist in the pinned Product tree and are absent from the B75 Product baseline and B76–B164 consolidated Product entries.
- Every final source file was fetched twice from the fixed Product commit. Each second-read Blob SHA matched its first-read SHA. Failed or partial source readbacks: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/d05-final-score-local-readback-r1.test.mjs` | `c4e5a6ce5f270ac24ceee9aa27aeff144097c3ac` | 6,140 | Reads existing current and UTC-day final score rows with exact body and stored_at checks; validates current/day row existence, READY domains, KST-to-UTC day mapping and output event digest; explicitly asserts SELECT-only/no provider writes; returns only actual stored score events. | Missing rows, altered body, changed timestamp, future clock or invalid date range cannot prove output completion. Empty archives do not synthesize historical source points; numeric zero remains a genuine score. |
| 2 | `tests/d05-final-theme-candidate-readback-r1.test.mjs` | `e8085453b3487edeb65b70e69c6979d250bd5bfe` | 8,333 | Verifies immutable approved paid-theme candidate files using filename/body SHA, status/methodology and calculation clock; exposes only public score outputs; deduplicates duplicate candidate replay and same-KST-day events; rejects same-clock conflicting bytes, altered/missing/oversize/invalid JSON candidates, future-dated records, invalid ranges and incomplete one-year archive coverage. | One real calculation is one event, not 252 daily historical values. Publish/GET timestamps cannot replace actual calculation time. Private inputs/themes are not exposed in the public derived record. |
| 3 | `tests/d05-lineage-local-record-r1.test.mjs` | `4598e9f78fd20ed117e6cbb4d999f26268a9d17d` | 4,400 | Creates one local private JSONL lineage record from a stored composite archive only when the runtime/approved source SHA and Writer lease are verified; unchanged archive performs no DB query or ledger creation; duplicate is NOOP; unknown SHA/no lease stop; same event ID with changed evidence conflicts without replacing the first record. | Local lineage append is not proof of complete D05 input lineage or public D1 verification. Writer lease and exact source identity must be proven; conflicts never overwrite the original receipt. |
| 4 | `tests/market-calendar-importance-r1.test.mjs` | `31b5f351a44c2ecbc71477eea5723826028082b9` | 2,763 | Assigns deterministic editorial importance levels (1–3) independently from favorites; selected calendar date filters the actual displayed rows; clearing the selected date restores the period; UI controls expose selected state and order importance before date. | Importance is an editorial prioritization dimension, not a release forecast or favorite status. Date filtering is an actual row filter, not merely a visual highlight. |
| 5 | `tests/market-calendar-er1-vintage-publication.test.mjs` | `8cc7fbebc59b64082f091bf5a8148834a71330e4` | 9,466 | Maintains two NY observations that may share a UTC date; migrates legacy UTC collision chains oldest-first without dropping local NY dates; reads bounded dated rows with a fixed feed key; publishes only dated derived scores and verifies exact D1 readbacks; prevents current replacement until its local dated archive exists; reconciles unknown writes without blind retry; preserves newer remote rows and rejects equal-time conflicting bodies. | NY local asOf dates cannot be merged solely by UTC calendar date. All archived backlog must be accounted for before current publication can be marked verified. |
| 6 | `tests/ionq-financial-history-chart.test.mjs` | `fe90a00427df10260a444d8fb3eb3d84ef7d162a` | 12,812 | Renders reported/derived/missing period history and SEC links; computes ratios, book value per share and TTM only when source-period boundaries and filing anchors reconcile; preserves original history input/chart modes; supports supplemental YTD/balance series only when anchor accession/date match; handles issuer fiscal labels and issuer-specific SEC URLs. | Derived display metrics retain source links and calculation method. No synthetic quarter/TTM from gaps or incompatible anchors; EPS/ratio types are not summed as additive cash-flow series; supplemental data with mismatched filing anchors is hidden. |
| 7 | `tests/ionq-financial-history-publication.test.mjs` | `35bff0c624d699e5f1f5765046c6708a3b67a6ea` | 9,992 | Publishes stored company financial history with exact issuer/security namespace and fiscal calendar; inserts once, skips unchanged source, uses CAS for newer filing, preserves same-period conflicting values and verified overlaps, and reconciles ambiguous writes by readback without replay. Isolates company ledgers and D1 keys; wrong issuer, invalid fiscal metadata or remote history without verified period context fail closed. | A later filing can advance the period; changed value without a newer filing cannot. Partial history cannot erase verified overlap; unknown write remains pending until exact remote reconciliation. |
| 8 | `tests/earnings-bea-manufacturing-profit-source-r1.test.mjs` | `bb745673def85df761bebb0db2cdbd0967087430` | 2,167 | Parses a fixed BEA NIPA manufacturing-profit series and derives YoY using five official quarter observations; verifies contiguous quarters and exact series/header; rejects wrong series, missing/fabricated values, nonpositive prior-year base, altered source checkpoint and future observations. | Economic ratio must have its explicit source definition and contiguous quarterly base. A positive formula result does not establish official release timing or authorize production use. |

## Cross-file conclusions and reuse boundaries

1. **Stored final outputs require exact evidence, not just a successful row lookup.** D05 score readback binds body, timestamp, current/day receipt and output digest. Missing or inconsistent evidence must not be counted as a completed historical score.
2. **Immutable theme candidates are observations, not reconstructed backfills.** SHA, candidate approval, method version and actual calculation clock must all match; repeated files or a single score cannot manufacture a daily history.
3. **Lineage events require local Writer authority and source identity.** A private append is useful evidence but does not prove public publication or full source lineage. A conflicting event must preserve the first receipt.
4. **NY session/vintage identity differs from UTC date identity.** ER1 migration must retain every NY asOf date, oldest-first through legacy collisions. New current output must wait until its exact dated archive exists and the complete pending backlog is handled.
5. **Financial charts must respect accounting-period semantics.** Ratios, book value, TTM, quarter and YTD values are not interchangeable; derived values must point back to source filings and match the displayed history anchor.
6. **Company financial history publication is issuer-scoped and filing-driven.** Separate issuer/security/fiscal-calendar namespaces prevent cross-company leakage. Unknown writes are reconciled; same-period data cannot be overwritten merely because a new calculation was attempted.
7. **BEA manufacturing profit requires contiguous official-quarter observations and an approved source checkpoint.** A missing prior-quarter value or nonpositive base is not a valid YoY calculation.
8. **Calendar importance is a display prioritization rule, not a data authority.** The actual selected-day filter must control returned rows and must remain independent from favorites.
9. These are static source/test-contract observations. No test suite was run, runtime defects were not reproduced, and no live D1/PC/provider result is claimed.

## Accounting and resume

- Previous cumulative count reused: **895 / 3,485 = 25.68%**, Controller 292 / Product 603.
- New full-source reviews: **8 Product paths**, all with two matching Blob SHA reads; partial reviews 0; unresolved selected candidates 0.
- Exact path matches across B75 Product baseline, B76–B164 consolidated index and B165–B207 delta ledgers: **0**.
- New cumulative completed count: **903 / 3,485 = 25.91%**.
- New totals: Controller **292** / Product **611**; remaining **2,582**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch208 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch209**. Preserve B75–208 source/ledger pins and exclude every previously indexed or mentioned path.
