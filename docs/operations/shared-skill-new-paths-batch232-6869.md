# #6869 Shared skill survey — Batch232

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch231 commit: `e50a045868f927a3a805aa9dc2f3d4ca62aaa6de`.
- Previous Batch231 ledger blob: `dd937670d6ce3619f90caec34ed5d920a77764f9`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,087 / 3,485 = 31.19%, Controller 292 / Product 795.
- Eight complete Product test-contract files were inspected. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA.
- Static source/test-contract analysis only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch231 ledger blob `dd937670d6ce3619f90caec34ed5d920a77764f9`; control branch HEAD before Batch232: `e50a045868f927a3a805aa9dc2f3d4ca62aaa6de`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`. Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Re-fetched Batch217–231 ledgers (15 files) and extracted **122 unique prior Product test paths**. No selected path overlaps this recent-ledger set.
- Retrieved all 234 #6869 issue comments. Exact selected-path matches against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries; recursive listing `truncated=false`.
- All eight selected paths exist in the pinned tree and are absent from B75 Product baseline, B76–B164 consolidated index, Batch217–231 ledgers and #6869 comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-r10-1y-ui-wiring-r2.test.mjs` | `1d555dad7efb0a6ebd3f835875111be561cdc324` | 7,308 | Joins separately stored annual raw and history payloads only when score, source vintage, storage time, date and approved score match. Renders five real quarterly points for complete factors and three for partial breadth; keeps original score unchanged and falls back to the two-point raw view when history is absent, pending or mismatched. Also tests a same-content date exception against raw macro digest/factor parity. | One-year display is not permission to rewrite score or raw evidence. A date-only match cannot override changed macro digest, factor score, source vintage or rights state; partial history must stay visibly partial. |
| 2 | `tests/asset-r10-alpaca-source-exclusion.test.mjs` | `318999058db730a7e46f428e9c65bac17fc2e91a` | 2,367 | Direct legacy Alpaca collector returns `EXCLUDED_BY_USER` with zero requests and no files/state; R10 refuses the saved Alpaca source and unapproved substitute sources. Release and Core paths cannot read/publish legacy Alpaca inputs or activate an Alpaca health job. | Retirement is a hard no-call boundary across direct, release and Core entrypoints. Do not revive a retired provider through a fallback, health entry or saved source artifact. |
| 3 | `tests/asset-r10-archive-backfill.test.mjs` | `48232d9709df2cc1e86b66dc49bb3a9eb746165d` | 1,065 | Backfill uses only the remainder of the shared budget after prior ETF work, selecting exact remaining start/end dates and bounded file count. Exhausted, failed or uncertain prior effects do not start another collection and need not query paid-date state. | Shared budget must account for prior consumers before dispatch. An uncertain or exhausted previous effect is not an invitation to repeat provider work. |
| 4 | `tests/asset-r10-b-monthly-replay-r1.test.mjs` | `867f3a5002fde868dcce1297f27cbf9cef4e0657` | 8,627 | Replays daily breadth quality with market-session SP500 observations into quarterly R10 B history. Preserves early null quarters, requires three complete month-end observations, validates an approved five-quarter baseline without auto-promotion, retains full member denominators and rejects missing/invalid dates, duplicate rows, insufficient 252-pair history and fabricated benchmark observations. Replay is read-only and reports zero provider/SQLite/D1/release writes. | Missing coverage remains null and cannot shrink the denominator or become zero. Research replay can validate a baseline but must not promote it or mutate approved scores/data. |
| 5 | `tests/asset-r10-breadth-contract.test.mjs` | `a6cdedb5409f47c8d016450a76bbe1d414e0e9d5` | 1,109 | Defines the paired breadth score: no result before 252 aligned return/participation observations; tied ranks are neutral; stronger returns with weaker participation lower the score; rising participation does not manufacture risk. Unpaired, null and out-of-range inputs are rejected. | The model requires exact paired windows and a full lookback. Missing observations are not zero; percentile/rank behavior must remain deterministic at ties. |
| 6 | `tests/asset-r10-breadth-quarter-maturity-r1.test.mjs` | `cf8f6cfae341ac5e57c6ec5161f8b0d91975fb18` | 3,890 | Calculates quarterly breadth only from three completed month-end sessions with matching quality rows. Preserves Q2/Q3 early nulls; a first-of-month December row is not December month-end; date sorting, final-month PIT evidence and a 98% quality coverage gate control maturity. | Quarter maturity is evidence-based, not calendar-label inference. A quarter remains unavailable until its final true market-session observation and quality evidence are both present and valid. |
| 7 | `tests/asset-r10-history-route-ui-r1.test.mjs` | `3852e2de4ba040afb7805d395075303f43cc827e` | 6,746 | Validates the one-year history payload and joins five real quarters while preserving partial breadth nulls. Read route returns PENDING distinctly, rejects query/method misuse, and serves only exact independently stored readback. Writer targets one history key, verifies byte-exact readback and idempotency; one-shot publication requires an explicit confirmation flag and cannot mutate the raw key. | History, raw-score and public publication keys remain separate. PENDING is not outage; invalid lineage cannot replace raw data; publication requires an explicit operator gate and exact readback. |
| 8 | `tests/asset-r10-latest-observation-r1.test.mjs` | `e850347b69be58e133ce8b1ff415434914d3347b` | 13,256 | Produces latest Q3 factor observations only when source releases and breadth maturity are complete, without changing the approved Q2 score. Latest UI overlay runs after the history join and updates only chart endpoints; malformed/future/mispaired observations fail closed. Same-checkpoint legacy payload cannot be extended by a write. | A latest observation is not a new score or PIT history. Preserve source/checkpoint identity, actual release availability and prior confirmed values; never use a same-checkpoint mutation to append unverified history. |

## Cross-file conclusions and reuse boundaries

1. **Annual display history, raw factor evidence and approved score are separate objects.** Join only exact matching source vintage/content and preserve the current score. A partial factor remains partial; missing history falls back to actual raw observations rather than invented points.
2. **Retired providers need universal no-call enforcement.** Apply the exclusion at direct collector, release builder, Core scheduler and health projection layers; no legacy saved input or alternate source may silently bypass retirement.
3. **Historical backfills consume one shared provider budget.** Account for prior ETF requests and exact date coverage; do not dispatch after quota exhaustion or an outcome-unknown prior effect.
4. **R10 breadth requires paired, mature observations.** Enforce 252 aligned inputs for scoring and three finished month-end sessions for quarterly maturity. Full universe denominators, date order and quality coverage are mandatory.
5. **Research replay is not production promotion.** Compare against a separately approved baseline and preserve null/missing data; replay and UI calculations stay read-only and must not write or alter approved scores.
6. **History API and one-shot publication are distinct.** Public read is stored-only and exact-readback validated; publication requires an explicit operator confirmation, separate key and idempotent body verification.
7. **Latest observation overlays must preserve score/PIT integrity.** They may extend the visible chart endpoint only after historical join and exact lineage validation; they must not rewrite a confirmed quarter, alter a score or extend same-checkpoint source data.

These are reusable contracts observed in test sources. No R10 calculations, provider backfills, Alpaca requests, database reads/writes, public history publication, UI execution or PC access were performed during this batch.

## Accounting and resume

- Previous cumulative count: **1,087 / 3,485 = 31.19%**, Controller 292 / Product 795.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with the **122 unique** Product test paths from Batch217–231: **0**.
- Exact-path matches against #6869's 234 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,095 / 3,485 = 31.42%**.
- New totals: Controller **292** / Product **803**; remaining **2,390**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch232 is static evidence only. No tests/scripts, provider/API/database, PC, R10 replay, UI execution, public publication, installation, workflow or schedule/configuration changes.
- Next: **Batch233**. Preserve B75–232 source/ledger pins and exclude every previously indexed or mentioned path.
