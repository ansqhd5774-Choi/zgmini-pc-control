# Batch279 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: Batch278, 1,191 records (Controller 292 / Product 899), MJS 1,175. Exact `repository + path` exclusion applied before selection.
- Selected 8 previously unrecorded Product MJS paths. Duplicate paths: **0**. Each source was fetched in two separate reads; repeat Blob SHA **8/8**. Each SHA matches its pinned Product tree entry **8/8**.
- Eight relevant test files were inspected statically; **no tests were executed**. Test inspection is not a test pass.

## Selected paths and static findings

| Source path | Pinned Blob SHA | Static role and reuse assessment |
|---|---|---|
| `lib/market-hover-axis-layout.mjs` | `8c2016cf4030184201a925a2f761a30cfc904142` | Pure finite-input guard, edge clamping and label-collision geometry. Strong generic UI-layout utility candidate; date grammar and pixel-width assumptions must remain explicit. |
| `lib/market-calendar-tic-time.mjs` | `30eb39aafc65c74835557be8b8ec40172a063d66` | Strict date validation and DST-aware official release-time conversion using `America/New_York`. Reusable time-zone conversion pattern; TIC 16:00 rule is domain-specific. No direct matching test located in the pinned test tree. |
| `lib/market-calendar-sec-taxonomy.mjs` | `efb9e82f4103636dcb2b276416f9dc9b6f0475c2` | Fail-closed input/schema checks, issuer identity consistency, duplicate ticker conflict removal, allowlisted exchange values, deterministic row ordering, safe merge preserving existing labels. Strong validation/merge pattern; SEC mappings remain domain-scoped. |
| `lib/market-calendar-taxonomy-ko.mjs` | `7ff5fb3fbfde4b127526221b1a745542f02c3aa6` | Explicit presentation dictionary; unknown labels are preserved instead of guessed. Reusable localization fallback pattern; dictionaries are product/domain-specific. |
| `lib/market-data/fred-market-provider.mjs` | `218213caf9e6e354d59a012123985c6c824cf8be` | Allowlisted series, required observation-window checks, zero-denominator rejection, bounded transport delegation and normalized failure envelope. Useful provider-adapter pattern; FRED series and consumer-specific date requirements remain domain-specific. |
| `lib/market-data/providers.mjs` | `420304a4b79bdb52158a55e701c65c8659932f5f` | Strict numeric parsing, bounded response size/time, duplicate-observation conflict detection, partial/invalid status separation and diagnostics side-channel. Strong parser/provider-boundary candidates; API contracts and series IDs stay scoped. |
| `lib/market-score/detail-catalog.mjs` | `ffc8fc16c334e22e3c9f3be4c71a5cc27e0857c9` | ID-based projection; ambiguous/missing values do not get silently substituted; READY status and finite score checks; raw-vs-scored separation. Reusable projection/anti-positional-mapping pattern; scoring labels remain domain-specific. |
| `lib/market-score/breadth-b1-r1.mjs` | `68079b744dab844a54eab423ef8bfc99fa563b60` | Coverage and freshness gates, duplicate identity checks, partial result instead of synthetic score, bounded score and explicit quality metadata. Reusable data-quality-gated aggregation pattern; 60/40 formula and thresholds remain methodology-specific. |

## Static test inspection

- `tests/market-hover-axis-date-r1.test.mjs`: cursor/edge placement, insufficient width, invalid input and tick-collision behavior.
- `tests/market-calendar-sec-taxonomy.test.mjs`: SIC mapping, identity mismatch, conflicting ticker, unlisted exchange, unsafe label and existing-row preservation.
- `tests/market-calendar-taxonomy-ko.test.mjs`: published sector/industry labels and unknown-label passthrough.
- `tests/market-calendar-sec-taxonomy-output.test.mjs`: public output contract cross-check.
- `tests/p0-bls-diagnostic.test.mjs`: adjacent provider/parser diagnostic contract; not a direct test of the FRED adapter.
- `tests/p0-fred-transport.test.mjs`: adjacent FRED transport timeout/egress isolation contract; not a direct test of `fetchMarketFred`.
- `tests/market-detail-catalog.test.mjs`: identity-based factor projection, partial/ambiguous suppression and legacy compatibility.
- `tests/market-score-breadth-b1-r1.test.mjs`: formula, flat-credit, turnover definition and PIT date rejection.
- No direct test named or directly importing `ticReleaseAt` was found in the pinned test tree. Do not infer a test pass for it.

## Reuse classification

- **General candidate patterns:** bounded geometry with finite guards; strict calendar parsing/time-zone conversion; fail-closed schema validation; deterministic conflict rejection; unknown-label passthrough; bounded provider transport and normalized failures; identity-keyed projection; coverage-gated aggregation.
- **Must remain domain-bound:** SEC SIC/exchange classification, Korean market-calendar labels, TIC release rule, FRED series policy, market factor catalog, and B1-R1 formula/thresholds.
- **Not promoted to a shared executable skill:** no common skill contract or standalone module was added. These are staticly identified patterns pending independent extraction, API/compatibility design and dedicated regression tests.

## Evidence and boundaries

- Product source is pinned to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA match: **8/8**. Pinned tree-entry SHA match: **8/8**. Canonical exact-path duplicate: **0**.
- Tests inspected: **8**; tests executed: **0**; runtime behavior independently verified: **0**.
- No PC, production, DB, D1, provider/network, score/news, workflow, schedule, configuration or application behavior was changed.

## Updated cumulative inventory

- Unique paths: **1,199** (Controller 292 / Product 907).
- MJS: **1,183**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,183/3,485 = 33.95%**; remaining **2,302**.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; no tests executed; no operational or production changes.
