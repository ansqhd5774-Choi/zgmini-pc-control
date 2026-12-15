# Batch291 — Product MJS 시장 데이터·점수 모델 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B290, 1,287 records (Controller 292 / Product 995), MJS 1,271; branch HEAD before this batch `34b81382a713a5cb4ffbe61e781c5a5fb4bcdb5b`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Eight related/adjacent test files inspected statically; none executed. No runtime, provider, storage or CI pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/market-score/breadth-r2-collector-r2.mjs` | `263901eb092438757baac015a61a4ef04219ea9c` | Orchestrates BEA/SEC/CFTC provider calls, retry accounting, canonical raw-payload SHA archiving, normalized PIT observations and D1 store. **Common candidates:** canonical content hashing, bounded retry accounting, raw-vs-normalized separation, provenance-per-observation and explicit run evidence. **High-risk/domain boundary:** calls live providers and writes store; BEA/SEC/CFTC contracts and B1-R2 identifiers remain scoped. Not invoked. |
| `lib/market-score/breadth-r6-shadow.mjs` | `31882d253e95e3a5a44ed69e835da431aa71cd30` | Computes five broad market components (1D, 20D, MA50, MA200, 52-week high/low) with finite input normalization, unique universe and minimum coverage threshold 98%; emits SHADOW_ONLY / PARTIAL where coverage insufficient. **Common candidates:** per-factor coverage gates, deterministic input normalization and no partial-score fabrication. **Domain-only:** 490-member minimum, windows, weights and breadth methodology. |
| `lib/market-score/breadth-r7-pit-shadow.mjs` | `273ffe0ff2533f288164f4296c1589908f3d6e10` | Selects latest historical membership snapshot on or before each target date, deduplicates members and computes month-end PIT trend and deficient ticker diagnostics through the R6 component builder. Explicit SHADOW_ONLY and productionFormulaChanged=false. **Strong common candidate:** effective-dated membership join and as-of universe selection. **Domain-only:** S&P/breadth membership and market sessions. |
| `lib/market-score/breadth-r8-shadow-r2.mjs` | `7b0f86a0c03fc284dc42c0a2b3a4a14333562290` | R8-R2 long factors use each ticker's last N valid sessions rather than one global date window, then preserve 13-factor composition and fail PARTIAL/null when a required relative-strength input is absent. **Strong common candidate:** entity-specific valid-observation windows and explicit complete-factor gate. **Domain-only:** R8 factors, weights, min coverage and universe contract. |
| `lib/market-score/breadth-r8-shadow.mjs` | `cf84ccfc14648b6866df06895b0e166b738faf0f` | R8 13-factor shadow model uses historical universe selected for date, normalized constituent observations, breadth/MA/high-low/relative-strength statistics, 98% coverage and fixed weights. **Common candidates:** historical universe snapshot, exact factor readiness and no reweighting. **Domain-only:** 13 indicators and their score weights; SHADOW_ONLY. |
| `lib/market-score/commodities-r3-shadow.mjs` | `c440195b3b51f8e8b4bf3083dccd6c48ee9b3f20` | Shadow-only monthly commodity pressure score; oil combines WTI/Brent, gasoline burden and copper growth, checks per-series freshness (default max two months), uses 240-month percentile reference with minimum 60 observations and returns PARTIAL/null if any factor missing. **Common candidates:** per-source freshness, historical percentile and fail-closed multi-source aggregate. **Domain-only:** WTI/Brent/gasoline/copper definitions and 50/20/30 weighting. |
| `lib/market-score/consumption-c1-r3.mjs` | `b75595cb67d104c5b0023af5aa34e9d4d139dc12` | Builds C1 consumption score from fixed CORE95 candidate IDs in seven axes; averages within axes then equally across seven axes, returns PARTIAL/null on any missing factor, and labels freshness as stored calculation history only. Representative UI4 fields are explanatory, not the full scoring universe. **Common candidates:** fixed identity-based group membership and no-silent-reweight aggregation. **Domain-only:** 95 IDs, seven axes, UI4 and C1 methodology. |
| `lib/market-score/consumption-r3-operational-config.mjs` | `d1f34885cefe005890fac2973f37ffef8a80b7d8` | Large frozen R3.43 research/working configuration with 16 evaluation vintages, technical warmup history, source/series/frequency mappings, PIT and scoring metadata. It explicitly distinguishes research working revision from active production C1-R1; several mappings show `frequency_reconciled=false`. **Common candidates:** immutable evaluation-vintage manifests, explicit warmup-vs-evaluation separation and source-frequency reconciliation flags. **Domain-only:** C1 candidate catalog, series IDs, formulas, directions and research policy. This configuration is not evidence of production activation or validated frequency alignment. |

## Static test inspection

- `tests/market-score-breadth-r2-storeonly-r2.test.mjs`: imports the selected R2 collector; in-memory SQLite fixture exercises normalized store collection, no-op/history behavior and stored-score reading. Test code was inspected, not run; the module can invoke fixture provider functions and storage.
- `tests/market-score-breadth-r2-storage-r2.test.mjs`: adjacent D1 store contract; current/history dedup, zero preservation, null protection and upsert behavior in in-memory SQLite. Does not independently prove external provider correctness.
- `tests/market-score-breadth-r2-parallel-r2.test.mjs`: adjacent worker wrapper; duplicate-success skip prevents provider work and stored public reader avoids provider calls.
- `tests/breadth-r7-pit-backtest.test.mjs`: directly exercises historical universe selection, month-end actual session dates and deficient tickers; checks backfill/backtest scripts remain non-publishing.
- `tests/breadth-r7-pit-universe.test.mjs`: tests S&P official event parsing and PIT membership reconstruction dependency; adjacent to R7 membership inputs, not a direct unit test of R7 aggregator.
- `tests/breadth-r8-shadow.test.mjs`: 13 fixed weights, neutral synthetic market, factor coverage and no reweight on missing relative-strength.
- `tests/breadth-r8-shadow-r2.test.mjs`: validates per-ticker last-valid-session windows and missing relative-strength PARTIAL/null behavior.
- `tests/r4-economic-commodity-stored-display-60.test.mjs`: imports the R3 shadow next to the active K1-R2 commodity methodology and asserts R3 remains SHADOW_ONLY and is not substituted for active K1-R2.
- No dedicated direct test for R6, C1-R3 aggregator or the R3.43 operational-config module was located in this selection scan. Tests statically inspected: 8; executed: **0**.

## Reuse decision

- **Extractable design patterns:** canonical raw-payload hashing; bounded retry accounting; raw archive vs normalized observation separation; factor-level coverage gates; as-of historical-universe selection; per-entity valid-session windows; complete factor gates and no silent reweighting; per-source freshness; immutable evaluation-vintage manifests; explicit warmup/evaluation split; source-frequency reconciliation flags.
- **Remain domain-scoped:** BEA/SEC/CFTC endpoints and D1 schema; breadth R6/R7/R8 universe definitions, indicator windows and weights; commodity source series and weights; C1 CORE95 IDs, seven axes, frequency/series policy and research formula.
- **Critical limits:** R6/R7/R8 and commodity R3 outputs are research/shadow constructs, not production approvals. R7 PIT validity depends on source membership snapshots being complete and correctly effective-dated. R8 valid-session windows reduce per-ticker calendar gaps but do not alone establish point-in-time correctness of input universe. C1-R3 configuration is research working revision; active production status remains C1-R1 per inspected config. Several frequency mappings are explicitly unreconciled.
- R2 collector is provider/network and store-write capable; no provider, retry, archive, D1, DB or score operation was invoked. No code promoted into a global executable skill; no runtime or production contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **8**; tests executed: **0**; provider/network/retry/archive/D1/DB/runtime/production action: **0**.
- No PC operation, provider call, score run, D1/DB write, publication, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,295** (Controller 292 / Product 1,003).
- MJS: **1,279**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,279/3,485 = 36.73%**; remaining **2,206**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
