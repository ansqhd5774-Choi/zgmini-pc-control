# #6869 Shared skill survey — Batch241

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch240 commit: `3e399897ef6a7d1447ddec2c5178c250818d3eeb`.
- Previous Batch240 ledger blob: `ce39badf98cedf13535c2ccb50630e782c0475c2`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,159 / 3,485 = 33.26%, Controller 292 / Product 867.
- Eight complete Product test-contract files were reviewed. Each file was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched the pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, provider requests, database/D1/API operations, PC access, scheduler operations, production changes, publication, installation, workflow or schedule/configuration changes were performed.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch240 ledger and confirmed Blob SHA `ce39badf98cedf13535c2ccb50630e782c0475c2`.
- Confirmed dedicated control branch HEAD `3e399897ef6a7d1447ddec2c5178c250818d3eeb`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline: 124 paths; consolidated index: 183 verified asset versions, 0 UNKNOWN, 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 243 #6869 issue comments. All eight final paths have zero exact-path matches in comment bodies.
- Re-fetched Batch217–240 delta ledgers (24 files). All eight final paths have zero exact-path mentions in those ledgers.
- All eight paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comments and Batch217–240 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.
- Candidate paths already covered earlier were excluded: public company directory/publication-store (Batch217), company financial history/public output (Batch231), and earlier publication-recovery paths (Batch226). No duplicate paths are credited.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/credit-risk-stored-history-r1.test.mjs` | `3464d82f113a273c6885bbacbb86d6f4064e8921` | 3,920 | Builds credit history anchored to the current source observation. Keeps raw-value and score history as separate modes, preserves a genuine zero, filters future rows, checks anchor/source identity, rejects conflicting duplicate dates while collapsing identical duplicates, and adds NFCI only to the credit-risk projection slice. An older display envelope refreshes once; explicit unavailable/mismatch state does not trigger repeated refresh. | Reusable source-anchored projection contract. Do not mix raw readings with aggregate scores, infer missing values, or leak NFCI into unrelated projection lists. |
| 2 | `tests/liquidity-stored-history-r2.test.mjs` | `c1dd257d48ef188b9c648eb8277d6698e1f8c251` | 1,905 | Enriches liquidity display rows with prior value and month samples drawn from real source observations, bounded to the requested as-of date. Missing/unavailable input remains null with an empty trend. Week/month/quarter/half-year/year comparisons use matching stored public scores only and never locally recalculate scores. | Reusable display-only historical enrichment. Preserve observation dates and exact stored-score matches; no synthetic line, zero-fill or hidden score recalculation. |
| 3 | `tests/market-batch-provenance-read-r1.test.mjs` | `f09553fc50eb0a03358ac3f5e59f66a62dd2a5ce` | 2,930 | Reads only the existing latest-ten market-input batch candidate table and returns selected-batch metadata without raw body. Requires caller-selected input evidence, rejects unsupported source before DB access, rejects selections outside latest ten or ambiguous duplicates, accepts an explicit decoder, and surfaces DB/query errors without retries or writes. | Reusable provenance receipt/read-only lookup. The reader must not silently choose a replacement source if selected evidence is missing; source ambiguity or query failure remains an explicit stop. |
| 4 | `tests/cnn-observed-reader-integrity-r1.test.mjs` | `81573fc74a16387a6f194b1545ad595714550370` | 2,609 | Observation ledger permits identical replay for the same observedAt/score, rejects a different score for an existing observation timestamp without mutation, and preserves separate actual observation timestamps. Verification checks use a separate checkedAt key; exact replay is idempotent, while reusing checkedAt with a different source observation or score is rejected. | Reusable two-clock evidence model. Keep source observation time distinct from PC verification time; idempotency must be keyed by both the check instant and its source observation. |
| 5 | `tests/employment-r6-one-year-read-model.test.mjs` | `e2dc7f9cbdf6f589490318b2041c45010d329682` | 11,231 | Builds a one-year display model from 29 separate raw features while keeping raw availability distinct from 10-year score readiness. Selects revisions by as-of retrieval time, filters future/stale observations, keeps null/blank missing while preserving actual zero, rejects invalid dates/unknown provenance, clamps leap-day windows, and uses confirmed ET release dates only. Missing payroll months do not fabricate latest MoM/3M/acceleration; YoY matches the same calendar month; state-claims breadth requires every real calendar week; partial family input cannot produce an aggregate score. | Reusable point-in-time employment read model. Never substitute row count for calendar coverage, fill missing release months, use later revisions in an earlier score, or advertise stale BED data as current. |
| 6 | `tests/earnings-risk-independent-history-r1.test.mjs` | `88d3cc4181e86c7d6f8d521b621de5bed3df3eb9` | 2,042 | Builds earnings-risk history only from snapshots with the same risk-only methodology identity, a score matching the current endpoint and valid snapshot dates. Unversioned identical scores are not proof of history; E1-R5 domain history cannot stand in for earnings-risk history; foreign methodology, invalid dates and phantom latest points are excluded. | Reusable methodology-scoped history verifier. History must match its own score method and current endpoint; do not splice a similar-looking domain trend or infer past observations from repeated legacy scores. |
| 7 | `tests/iran-reference-flow-r3.test.mjs` | `5bad81b1d2c4ec6e0fde0e91bc7a4b2d10815471` | 8,342 | Classifies and deduplicates feed articles deterministically while preserving distinct event identities and source context. RSS publication dates/descriptions are retained without paid-article fetches; one failed feed does not stop healthy discovery or damage the R2 checkpoint; headline-rule acceptance is reported separately from invoking Ollama. R3 reader/view and timestamp readback are independent of R2; invalid stored R3 fails closed. | Reusable bounded multi-source ingestion, explicit classifier provenance and version-isolated publication/readback. Rule match is not LLM execution, and a newly published R3 record must not overwrite or corrupt the R2 checkpoint. |
| 8 | `tests/inflation-r2-public-metadata-r1.test.mjs` | `ce75b25a6f67c66b031370d7f3052b1ef1831061` | 5,127 | Public composite projection preserves actual inflation methodology and evaluation date, never fabricates a missing marker, and carries the separate backcast only into the inflation display projection. Backcast policy/history metadata is allowlisted; private fields are removed, and the backcast does not enter composite score history. Invalid policy, coverage or missing-factor metadata removes the backcast without altering the confirmed score/trend. | Reusable separation of display metadata, composite score history and private backcast. Preserve the actual as-of date and explicit non-PIT/look-ahead limitations; never expose private implementation fields or imply backcast is observed composite history. |

## Cross-file conclusions and reuse boundaries

1. **Historical projections need source-specific anchors.** Credit and liquidity views must distinguish raw readings from stored scores, retain real zero and null semantics, and keep source series within the correct projection family.
2. **Provenance readers must verify a preselected source, not pick one opportunistically.** Latest-ten lookup is a bounded evidence check; missing selection, duplicate candidates or DB errors stop rather than silently switching inputs.
3. **Observation time and verification time are separate clocks.** CNN observedAt records the source fact; checkedAt records when the PC verified it. Identical replay can be idempotent without merging distinct observations.
4. **PIT read models must use retrieval time and calendar completeness.** Later revisions, stale data, missing months/weeks, invalid dates and absent release evidence cannot be converted into current values or full-period scores.
5. **Score histories are methodology-specific.** Earnings-risk history cannot be borrowed from another domain's score merely because the values or dates look similar.
6. **Multi-source ingestion should isolate failures and version state.** Failed source discovery must not interrupt healthy feeds or overwrite prior checkpoints; classifier rule acceptance must remain distinct from model invocation.
7. **Backcast metadata is not the same as observed score history.** Inflation display may carry an explicitly limited backcast with allowlisted metadata, but composite score trends must remain tied to real observations and private fields must be stripped.

These contracts are observations from Product tests. They do not establish current stored credit/liquidity values, current market-input batches, actual CNN observation records, current employment releases, current earnings-risk history, latest external news or live inflation publication state.

## Accounting and resume

- Previous cumulative count: **1,159 / 3,485 = 33.26%**, Controller 292 / Product 867.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 243 returned comments: **0**.
- Exact-path overlap with Batch217–240 delta ledgers: **0**.
- New cumulative completed count: **1,167 / 3,485 = 33.49%**.
- New totals: Controller **292** / Product **875**; remaining **2,318**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch241 is static evidence only. No tests/scripts, provider requests, DB/D1/API operations, PC access, scheduler operations, production changes, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch242**. Preserve B75–241 source/ledger pins and exclude every previously indexed or mentioned path.
