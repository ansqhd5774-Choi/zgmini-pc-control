# Batch282 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B281, 1,215 records (Controller 292 / Product 923), MJS 1,199; branch HEAD before this batch `53b149f8ae08a1eebc6008afc11062bcf95cbd7f`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Eight related test files inspected statically; tests executed: **0**. No runtime or CI pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/market-score/employment-r4-backfill-planner.mjs` | `8f728468fbabac58b92f964cd06f8f5ec9299d6c` | Computes raw history requirements and divides weekly/monthly backfills into bounded batches with expected row counts; explicit no-provider/no-score/no-production-write contract. **Common candidate:** deterministic bounded batch planning and capacity estimation. **Domain boundary:** claims/geographic employment windows and source PIT classes. |
| `lib/market-score/employment-r4-runtime-trigger.mjs` | `3ee2930c21a1e5760cdb7c5b70b4ace5763759ce` | Runtime cadence/budget gate, retry TTL, attempt cap and staged shadow collection; depends on D1 and provider/collector/store modules. **Common candidate:** policy gate, per-day provider budget and skip reason design. **Domain-only:** employment R4 cadence, DOL/BLS adapters and shadow schema. Not a generic scheduler. |
| `lib/market-score/employment-r4-shadow-collector.mjs` | `792be9bd78eaf7d774e04f412e393e3a548f2974` | Acquires a collector lease, fans out two provider reads with all-settled semantics, filters PIT row mode, writes accepted rows and records partial/failure evidence. **Common candidate:** bounded fan-out, partial-result accounting, lease-protected collection and explicit run evidence. **Domain-only:** employment sources, row schema and DB writes. |
| `lib/market-score/employment-r4-shadow-worker-domain.mjs` | `6a9c9fc71f307baede503ec7eb45d8d732c7efb1` | Store-only cadence wrapper; skips on missing DB, recent success or recent attempt before constructing provider; reports scoreComputed=false. **Common candidate:** read-before-act cadence gate and no-op outcomes. **Domain-only:** employment R4 7-day/6-hour retry intervals and storage wiring. |
| `lib/market-score/employment-r54-candidate.mjs` | `3af5df62ff08869787445b8da5a3aeb5b5c27445` | Builds a four-factor candidate from stored unemployment, payroll and state claims history with percentile normalization and partial-data handling. **Common candidate:** historical percentile scoring, observation-date alignment and partial output contract. **Domain-only:** employment indicators, 30/30/20/20 weights, 108-week claims history. |
| `lib/market-score/earnings-e1-r5.mjs` | `91b3348c37103894e12df107b43b0a333644488b` | 13-factor score with fixed block/component weights, historical midpoint percentile and explicit no-reweight PARTIAL result on missing factors. **Common candidate:** fixed-weight aggregation, midpoint rank and no-silent-reweight policy. **Domain-only:** E1 factors, weights, block composition and earnings history. |
| `lib/market-score/growth-r2-detail-display-r1.mjs` | `c5ed846ca57b7adfc9fd631f9f133242208a1de0` | Static G16 feature-ID to Korean display label/description map; comments explicitly exclude observations, normalizations, weights and formulas. **Common candidate:** separate presentation dictionary keyed by stable IDs. **Domain-only:** G-series labels and descriptions. |
| `lib/market-score/fund-flows-r2-shadow.mjs` | `df755045c4e2bbf637ec3b1d05a1177b2c3524a4` | Shadow-only SEC/ICI flow scoring, four-week aggregation, confidence adjustment and PARTIAL states for absent inputs. **Common candidate:** confidence shrinkage toward neutral and explicit missing-input outcomes. **Domain-only:** SEC/ICI data, flow definitions and 50/35/15 weights; shadow status must not be represented as approved production scoring. |

## Static test inspection

- `tests/market-score-employment-r4-history-backfill.test.mjs`: bounded historical claims/geographic backfill, PIT classification and isolated store behavior.
- `tests/market-score-employment-r4-runtime-trigger.test.mjs`: success cadence, provider attempt cap and skip-before-collection behavior.
- `tests/market-score-employment-r4-shadow-collector.test.mjs`: 51-state claims parsing, BLS diffusion parsing, lease-protected writes and partial provider outcomes using in-memory SQLite.
- `tests/market-score-employment-r4-shadow-worker-domain.test.mjs`: missing-storage skip, recent-success/recent-attempt gate and store-only worker behavior.
- `tests/market-score-employment-r54-candidate.test.mjs`: four-factor stored calculation, history thresholds and partial/freshness handling.
- `tests/market-score-earnings-e1-r5.test.mjs`: approved weights, midpoint percentile, inverse cost-pressure factors, required inputs and no reweighting.
- `tests/market-score-earnings-e1-r5-production-domain.test.mjs`: complete-only candidate eligibility, preservation of prior score on incomplete candidate and isolated earnings-slot merge.
- Fund-flow direct test filename was not found in the pinned test tree by the selected search; no direct coverage claim is made for that module.
- Tests were inspected only; **none executed**. No CI result or runtime success is inferred.

## Reuse decision

- **Extractable design patterns:** bounded batch planning with expected capacity; cadence/provider-budget gate with explicit skip outcome; lease-protected bounded fan-out and partial accounting; read-before-act store-only worker; historical midpoint percentile; no-silent-reweight weighted aggregation; stable-ID presentation dictionaries; confidence shrinkage toward neutral.
- **Remain domain-scoped:** employment PIT data and DOL/BLS schemas, employment shadow D1 writes/cadence, R54 factors, E1-R5 formulas/weights, G-series descriptions and SEC/ICI fund-flow methodology.
- Runtime trigger/collector/worker are not unrestricted scheduling or execution skills. Any extraction must preserve existing approval, allowlist, cadence, bounded provider budget, lease ownership, idempotency, data rights and publication boundaries.
- No code copied into a global skill library; no runtime contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **7 direct/adjacent plus 1 unavailable direct match**; tests executed: **0**; provider/network/runtime/storage invocation: **0**.
- No D1/DB write, PC operation, score generation, publication, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,223** (Controller 292 / Product 931).
- MJS: **1,207**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,207/3,485 = 34.63%**; remaining **2,278**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
