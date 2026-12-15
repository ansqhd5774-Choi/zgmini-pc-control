# Batch276 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B275, Blob SHA `235792f1485e95dcaf278a2a0d968ba2125a4399`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,167 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Eight supporting/adjacent test files inspected statically; **no tests executed**. Direct tests cover percent change and 19-point provisional backcast. R3 published-event behavior is exercised by R3 flow contract tests; R13 has AIS integration coverage. R4 crosscheck, R5 gated candidate and R4 shadow are covered indirectly by reality-crosscheck / seven-day trial / observed-anchor suites. IONQ TTM has no direct test found in pinned tree.

## Selected assets

1. `lib/ionq-ttm.mjs` — Builds trailing-twelve-month sums from already validated canonical SEC quarterly history, requires four consecutive fiscal quarters and reconciles annual endpoints to annual reported values. Missing/invalid inputs remain missing; result is explicitly CANDIDATE and publicationAllowed=false. No I/O/provider/market data.
   - Source Blob SHA: `f4c1c0a5f229fb05617d8bc2756fdd938a9734b0`
   - Direct test: not located in pinned tree.
2. `lib/iran-progress/percent-change.mjs` — Pure percentage-change helper, requires a positive previous denominator and finite numeric values, preserves a legitimate zero current value and rounds to one decimal.
   - Source Blob SHA: `af6adffb029313bef03e0c860882ceaec7d1469f`
   - Test: `tests/outbreak-percent-change.test.mjs` (Blob SHA `817aed0360d65d1686ae8eb69acdd68e61c1bec9`; inspected only).
3. `lib/iran-progress/provisional-19-backcast-r1.mjs` — 14-day estimate reconstructed from a user-requested 2026-10-19 provisional 19-point anchor plus R3 publication-date deltas. Every point is estimated/not measured; explicitly not a probability, verified war-state reading or replacement of immutable R3 scores. Must not be stored as published history.
   - Source Blob SHA: `0c6b6000499749f0ed4d6d32fbefd8f279567858`
   - Test: `tests/iran-provisional-19-backcast-14d.test.mjs` (Blob SHA `635cf07e0ceea31f9694da8653bd07bdadac6d3b`; inspected only).
4. `lib/iran-progress/published-event-r1.mjs` — Adds a narrowly defined reported diplomacy-willingness candidate when trusted-source headline says officials are working on a peace/ceasefire plan. Delta +2 is a report-stage point only; actor remains UNKNOWN, eventDate null, eventVerified=false and claimVerification=SINGLE_SOURCE_REPORT.
   - Source Blob SHA: `20448c7b944f29fe4f844cdc4be3dc79d7d1a32e`
   - Test evidence: `tests/iran-reference-flow-r3.test.mjs` exercises the R3 classifier and published-event workflow context; a dedicated isolated published-event test was not identified.
5. `lib/iran-progress/r13.mjs` — Stored-input R1.3 progress calculation across diplomatic, ceasefire, military and maritime dimensions. Requires verified source/terms, complete 28-day coverage, deduplicated and event/actor/connection/severity-verified events; gaps/unresolved material items produce PENDING. It is a progress index, never a calibrated probability.
   - Source Blob SHA: `4baee8345455e6b9a0ebc2fc10c410d021bac046`
   - Test evidence: `tests/iran-progress-ais.test.mjs` (Blob SHA `47ac4bbb0d3f4524ddfe2e199d58613cfd8c39be`) exercises the AIS integration boundary and imports R13 version; no direct R13 all-axis calculator test identified in sample.
6. `lib/iran-progress/reality-crosscheck-r4.mjs` — Fail-closed prepublication comparison of an R4 shadow against independently reviewed dated reality anchors. It can mark a candidate contradicted or uncalibrated, but always returns productionReady=false and never publishes or silently overwrites.
   - Source Blob SHA: `f82bda79caf30f784e383004a912dc2083891fd3`
   - Test: `tests/iran-r4-reality-crosscheck.test.mjs` (Blob SHA `5f02cdcf330b8a7d4f21baf46e71a2a15d937c0a`; inspected only).
7. `lib/iran-progress/reality-gated-candidate-r5.mjs` — Research-only K=21 sensitivity/feasibility comparator using source-date phase-cap constraints. Requires explicit review allowlist; distinguishes contradicted, incomplete and not-contradicted research outcomes, with production selection/readiness false. It does not identify an empirically optimal coefficient or certify current truth.
   - Source Blob SHA: `95fc0603cbb288fd91fa4a8b846bba451abb548f`
   - Supporting tests: `tests/iran-r4-observed-anchors.test.mjs` and `tests/iran-r4-seven-day-trial.test.mjs` (Blobs `78c0e3f872e56b97093a5a22a1cccaf037243992`, `9984e79ff77938e02c6410324882d1cfa35e4c91`; inspected only); no dedicated R5 gate suite located.
8. `lib/iran-progress/reality-shadow-r4.mjs` — R4 experiment-only formula requiring externally reviewed, fresh evidence for three fronts, complete 28-day incident coverage, verified ceasefire phase, official maritime restrictions and nuclear evidence. Unapproved bands/weights; productionReady=false; no feeds, Ollama, DB or publication.
   - Source Blob SHA: `6ca2f018a0d3e41cad184a65e2d7b08f993299ff`
   - Supporting tests: `tests/iran-r4-reality-crosscheck.test.mjs`, `tests/iran-r4-seven-day-trial.test.mjs` and `tests/iran-r4-observed-anchors.test.mjs`; inspected only.

## Reuse and constraints

- Narrow candidates: fiscal-quarter grouping and annual parity; denominator-safe percentage-change helper; explicit measured-vs-estimated history type; single-source-claim status fields; fail-closed contradiction checking and bounded sensitivity configuration.
- IONQ TTM helper is a general company-history display calculation, but it assumes canonical SEC period fields and needs its own direct tests before any shared extraction.
- Iran R1.3 remains a gated progress index, not probability. Single-source published claims remain unverified reports. Provisional backcast is estimated/not measured and must not overwrite immutable published R3 history.
- R4/R5 modules are unapproved shadow/research candidates. A compatible upper constraint does not calibrate an exact score; no model selection or production enablement is implied.
- No common skill is approved or deployed by this static review. No score calculation, news collection, AIS/provider request, DB/D1 write, publication, PC access or operational authority change occurred.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting/adjacent test files inspected | 8 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch276

- Unique reviewed paths: **1,175** (Controller **292**, Product **883**).
- MJS reviewed: **1,159**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,159 / 3,485 = 33.26%**; remaining **2,326 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, score calculation, news/AIS/provider/network calls, PC access, DB/D1/API operations, local writes, production edits, publication, workflow, schedule or configuration changes.
