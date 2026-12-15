# Batch283 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B282, 1,223 records (Controller 292 / Product 931), MJS 1,207; branch HEAD before this batch `5174d3efb0e4cb5ac0489182a16a0f87cf71f300`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Eight relevant test files inspected statically; tests executed: **0**. No runtime or CI pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/market-score/employment-r4-bed-candidate.mjs` | `62d09f3a3dd344b221edfd0affac0b0d053b62be` | Frozen BLS Business Employment Dynamics universe/features with state breadth, firm-size and birth/death calculations. **Common candidate:** frozen source-universe manifests and exact required-input validation. **Domain-only:** BLS series IDs, 51-state and BED definitions; empirical/interpretation logic remains employment-specific. |
| `lib/market-score/employment-r4-bed-collector.mjs` | `a5e313c6b6773c21e30aac81f60a5b9f14b976c9` | Lease-protected quarterly collection, promotes only newly observed latest series rows to forward PIT, persists rows/run detail and releases lease. **Common candidate:** prior-state comparison before classifying a newly observed event, lease/finally and run evidence. **Domain-only:** BLS BED cadence, PIT classes and D1 schema; write-capable. |
| `lib/market-score/employment-r4-shadow-provider.mjs` | `e392eebe37f710819ac088fd895920267c06359c` | DOL ETA539 CSV/BLS parsing, strict calendar periods, source hashes and state/PIT row construction. **Common candidate:** strict CSV parsing, date validation, stable canonical hashes and provenance. **Domain-only:** DOL/BLS series, state set and employment row schema; fetch capable. |
| `lib/market-score/equibles-b1-r1-provider.mjs` | `b8852190a113df32ab0cc5ad39e0f8c7bb1fb617` | Paginated S&P 500 index/price retrieval with API entitlement detection, bounded concurrency, snapshot/price-basis proof gate and partial result. **Common candidate:** pagination budgets, concurrency bounds, provenance continuity and fail-closed evidence gates. **Domain-only:** Equibles API, entitlement tiers, S&P 500 and B1-R1 fields; network capable. |
| `lib/market-score/equibles-e1-r1-provider.mjs` | `7b3cbd5bd7f6ff50e2fc4658936bbfacc57c31eb` | Equibles screener CSV parser and E1-R1 collector with stable header contract, page bounds, entitlement-aware stop and partial output. **Common candidate:** schema-first CSV parsing, request budgets and early stop before fan-out. **Domain-only:** vendor columns, earnings factors and subscription entitlement; network capable. |
| `lib/market-score/ici-combined-flow-provider-r1.mjs` | `2ad47726c9919e0e332936f4577838601d710df9` | Parses ICI combined-flows HTML table with 2 MB body cap, strict row/date/number parsing and requires core series before READY. **Common candidate:** bounded HTML parsing and all-required-series gate. **Domain-only:** ICI table labels, weekly fund-flow schema and units; fetch capable. No dedicated ICI test file found in the selected pinned test-tree search. |
| `lib/market-score/inflation30-inputs-v1.mjs` | `60720adee332a194aa71656c0381f66790570076` | Normalizes monthly/quarterly/daily/weekly source observations as-of cutoff, rejects duplicates/invalid vintages, aligns exact periods and builds target/reference histories. Explicitly no provider/DB/UI/write effects. **Strong common candidate:** as-of normalization, duplicate rejection, calendar alignment and minimum-reference gate. **Domain-only:** 30 inflation input catalog, series frequency policies and reference windows. |
| `lib/market-score/inflation30-v1.mjs` | `51254badf5116d418bbb2a85d25d2ea4acf4ceca` | Pure 30-factor inflation pressure score, robust median/MAD z-score, target score and fixed-weight aggregation; missing evidence remains missing and no automatic reweight. **Common candidate:** robust median/MAD normalization and fixed-weight fail-closed aggregate. **Domain-only:** inflation targets, causal factor directions and 30 weights; caller retains vintage/rights/freshness duty. |

## Static test inspection

- `tests/market-score-employment-r4-bed-candidate.test.mjs`: frozen 51-state universe, exact size classes and BED calculation requirements.
- `tests/market-score-employment-r4-bed-collector.test.mjs`: D1 fixture collection, idempotent revisions, lease-protected rows and PIT promotion flow.
- `tests/market-score-employment-r4-bed-provider.test.mjs`: frozen 114-series/5-request contract, historical-current PIT classification and parser behavior.
- `tests/market-score-employment-r4-bed-runtime.test.mjs`: quarterly cadence and successful-forward-release gating.
- `tests/market-score-equibles-b1-r1-provider.test.mjs`: API-key absence no-call, page/price request limits, entitlement, snapshot basis and partial handling.
- `tests/market-score-equibles-e1-r1-provider.test.mjs`: CSV header/number parsing, no-key no-call, entitlement stop and screener pagination behavior.
- `tests/inflation30-inputs-v1.test.mjs`: fixed 30 weights, no reweighting, observation alignment, short references and missing-data handling for input normalizer + pure score.
- `tests/inflation30-inputs-v2.test.mjs`: adjacent V2 frequency/vintage/period normalization regression; not a direct test of the V1 calculator.
- These eight test files were inspected, not executed. **No test pass, CI pass or runtime success is claimed.** No dedicated ICI parser test was identified in this scan.

## Reuse decision

- **Extractable design patterns:** immutable source-universe manifest; strict date/CSV parsing; as-of and exact-period alignment; bounded pagination/request/concurrency/body; source entitlement and evidence gate; stable content hash and provenance; required-series all-or-partial contract; robust median/MAD; fixed-weight aggregation without reweighting; prior-state-based classification and lease-protected writes.
- **Remain domain-scoped:** BLS BED series/firm-size/state definitions and D1 schema; Equibles vendor API/entitlement; ICI HTML labels and fund-flow units; inflation factor IDs, targets, directions and weights.
- Provider/collector modules have network or storage effects. No provider call, D1 operation, source download, calculation against live data or publication was performed. They are not promoted as unrestricted shared skills.
- No code copied into a global skill library; no runtime contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **8**; tests executed: **0**; provider/network/runtime/storage invocation: **0**.
- No D1/DB write, PC operation, live score generation, publication, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,231** (Controller 292 / Product 939).
- MJS: **1,215**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,215/3,485 = 34.86%**; remaining **2,270**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
