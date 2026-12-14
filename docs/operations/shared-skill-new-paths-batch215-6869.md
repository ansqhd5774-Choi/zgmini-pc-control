# #6869 Shared skill survey — Batch215

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch214. Ledger blob `28ea4cc6c14b2fd4effb75e234aa3534560bdbcb`; cumulative 951/3,485 (27.29%), Controller 292 / Product 659.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch214 ledger re-fetched from the control branch; blob `28ea4cc6c14b2fd4effb75e234aa3534560bdbcb`, confirming Batch215 as next.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- B75 Product baseline, B76–B164 consolidated index and 50 actual delta ledgers B165–B214 were checked. The 50 prior ledger documents were fetched in five batches of ten with zero fetch errors. All eight selected paths had zero exact-path matches.
- The final eight candidates exist in the pinned Product tree and were not previously included in the Product baseline/index.
- Each selected complete source file was fetched twice from the fixed Product commit. Every second-read Blob SHA matched the first-read SHA. Failed or partial source reads: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/iran-r5-daily-anchored-shadow.test.mjs` | `b563360169122029edaed414acbde1f7e7dc51a8` | 11,081 | Builds a provisional daily anchor shadow using weighted event deltas and a following-day backward history adjustment; distinguishes pre-anchor and post-anchor KST discovery; carries unchanged state without asserting no combat; independently verified adverse events veto same-day positive ceasefire/diplomatic claims; deduplicates same event across URLs; sends older newly discovered reports to retrospective review; distinguishes one URL's casualty-count revision from a new incident. | Missing reports are not peace. Seen/collection time is not event time. A revised casualty count is not a new attack; late prior-date evidence requires review rather than silent rewrite. Shadow remains uncalibrated and not production-ready. |
| 2 | `tests/iran-r5-independent-reality-constraints.test.mjs` | `a122be21f79e0cbdb58c2212f562580cb315cf53` | 3,252 | Compares a backcast against independently reviewed contemporaneous official anchors; detects a historical contradiction against an explicit upper score band; permits later independent fact-check of an old contemporaneously published source; rejects search-snippet-only/unverified facts, unsupported phase, duplicate evidence and unknown review time; sensitivity scores remain comparison candidates and are never auto-selected or approved. | "Not contradicted" means only not refuted by current anchors; it does not prove the exact coefficient, calibration or production readiness. Evidence must have review provenance and match the historical date/phase. |
| 3 | `tests/iran-r5-multiday-independent-constraints.test.mjs` | `bc5e5e05ccaac7c61ee32d57558d0534cdc3480b` | 2,850 | Uses separate official benchmarks for different historical dates/phases to compare multi-day candidate history; detects contradicted historical days, measures dates with no verified constraint, and requires independent evidence across all relevant fronts for a candidate to become verified. | Several compatible historical anchors do not prove one exact current-day score. Coverage gaps remain REALITY_INPUT_INCOMPLETE; multiple dates or sources are not interchangeable without phase/date matching. |
| 4 | `tests/iran-r5-publication-reality-guard.test.mjs` | `8f0be701b530ef4c636827da30395a500c0ad371` | 1,295 | Publication guard requires productionReady, independently verified current reality, completed calibration and REALITY_VERIFIED status; rejects a SHADOW_UNCALIBRATED candidate even when individual boolean fields are forged true or the score is plausible. | A candidate that is merely not contradicted, shadow-valid or provisional cannot enter the calibrated publication path. All publication gates are conjunctive and explicit. |
| 5 | `tests/iran-r5-reality-gated-candidate.test.mjs` | `b9a86085996e436ab73bf4aa1ce896d4d2640998` | 3,423 | Evaluates an R5 K=21 whole-number candidate against dated independent benchmarks; computes a mathematical minimum scale to satisfy a historical cap; detects historical contradictions and missing current-as-of anchors; marks candidate score/history without selecting it or authorizing production. | The calculated minimum (~20.45) and integer candidate 21 are mathematical constraints, not an empirically calibrated optimum. A candidate's score remains REALITY_INPUT_INCOMPLETE until the required current-date evidence exists. |
| 6 | `tests/iran-r5-reviewed-revision-provisional.test.mjs` | `b94e671da4b89b3be12f09c2f944678ceac5b5d3` | 5,464 | Validates a reviewed article revision using immutable URL digest and both original/revised source receipts; treats an update to the same article/event as one attack; requires unchanged classification/event key and exact provenance; any unreviewed revision of another accepted URL blocks provisional publication; provisional gate validates live shadow/payload/time independently of calibrated publication gate. | URL text or same story revision cannot double count as new incident. A single approved revision does not approve all other revised sources. Provisional authorization is narrow and does not bypass the separate REALITY_VERIFIED/calibrated gate. |
| 7 | `tests/iran-r5-summary-direction.test.mjs` | `d27355a8ec4273188b10006754a062f5178748a9` | 5,834 | Compact summary displays rounded day-over-day change and an arrow without changing the score; flat/zero change has no directional arrow; actual publication points coexist with daily estimates without nested interactive chart controls; zero and null gaps are preserved and the first actual publication is not backdated as an earlier daily total. | Directional UI is a presentation layer, not score recalculation. Published observations and daily estimates retain separate identities; missing periods break the line rather than interpolating. |
| 8 | `tests/iran-progress-verification.test.mjs` | `05cab6b2b205bccc961172c8ea298ae05c70160b` | 5,922 | Event verification requires grounded verbatim source evidence, immutable source hash, valid attribution and two independently rooted structured sources; syndications do not count as independent witnesses; Ollama/model output cannot verify claims or assign final severity; approved fixed stage enums determine score; discovery deduplicates URLs and never treats seen time as event time; saturated windows shrink before advancing, checkpoints resume progress, provider errors/429 preserve checkpoint and apply cooldown. | Grounded candidate is not verified fact. Search/AI output and duplicated syndicated reports cannot satisfy independent verification. Failed/limited discovery must preserve its cursor and state instead of manufacturing an empty result or advancing time. |

## Cross-file conclusions and reuse boundaries

1. **Provisional score construction and calibrated publication are separate lifecycles.** Daily anchored shadow may produce a useful current estimate; it cannot be published through the calibrated route until current reality, historical constraints and calibration are independently verified.
2. **Non-contradiction does not prove an exact score.** A K=21 candidate may remove a contradiction while remaining uncalibrated and missing current-date evidence. A mathematical lower bound is not an empirical optimum or automatic selection.
3. **Reality constraints require date- and phase-matched independent provenance.** Official historical anchors can refute backcasts. Search snippets, unsupported phases, repeated evidence, model-generated assertions or unknown review times cannot create anchors.
4. **Event identity must survive article revisions.** Multiple headlines or updated casualty figures for the same URL/event are one incident; changes to URL receipts, classification or event key trigger review and block provisional publication when other sources remain unreviewed.
5. **Discovery time, publication time and event time are different clocks.** A post-anchor discovery can alter a provisional current-day observation; a late-discovered older report is routed to retrospective correction. A missing report cannot be interpreted as the absence of combat.
6. **Source verification requires grounded text and independent roots.** Two syndications of one originating report are not two witnesses. Model/Ollama classification may not certify source facts or inject severity scores; fixed deterministic enums govern final stage mapping.
7. **Rate limits and incomplete collection preserve checkpoint state.** Saturated windows shrink before progressing, 429 imposes a persisted cooldown, and provider failure leaves cursor unchanged rather than creating a false empty result.
8. **Display summaries must preserve estimate/publication lineage.** Day-over-day direction may be displayed without altering score; null gaps and zero remain distinct; actual publication points must never be backdated into estimated history.
9. These are static source/test-contract observations. No tests were executed, no live news/event verification was performed, and no runtime publication or calibration result is claimed.

## Accounting and resume

- Previous cumulative count reused: **951 / 3,485 = 27.29%**, Controller 292 / Product 659.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected paths 0.
- Exact-path matches across B75 Product baseline, B76–B164 consolidated index and B165–B214 delta ledgers: **0**.
- New cumulative completed count: **959 / 3,485 = 27.52%**.
- New totals: Controller **292** / Product **667**; remaining **2,526**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch215 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch216**. Preserve B75–215 source/ledger pins and exclude every previously indexed or mentioned path.
