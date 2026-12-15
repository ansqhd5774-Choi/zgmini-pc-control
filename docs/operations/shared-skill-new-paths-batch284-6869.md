# Batch284 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B283, 1,231 records (Controller 292 / Product 939), MJS 1,215; branch HEAD before this batch `c30157d184372601da580f187da0de46d67ee171`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Eight related tests inspected statically; tests executed: **0**. No runtime or CI pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/market-score/inflation30-inputs-v2.mjs` | `67b52b743cb9b67474b03afbd0a35989c5e1e4fe` | Daily/weekly native-frequency YoY alignment layered on V1, strict source-snapshot time and as-of cutoff, exact weekly cadence and reference-window gates. **Common candidate:** mixed-frequency as-of alignment and vintage-safe normalization. **Domain-only:** CPI/energy/dollar series, lag rules and Inflation30 policy. |
| `lib/market-score/liquidity-active-public-domain-r1.mjs` | `628cb1e16e3430c76158619e53f9180671deb7a4` | Converts stored diagnostic components into score-only public indicators/trends; suppresses conflicting duplicate dates, preserves breaks across gaps/missing values and does not invent current dates or zeros. **Common candidate:** safe score-only projection and continuity-aware trend gaps. **Domain-only:** liquidity indicators, diagnostic model and UI seed history. |
| `lib/market-score/live-refresh.mjs` | `024aa7e8f2266ff3d6d0830aa83e8f87fe3e54a6` | Rejects older publication/observation snapshots; serializes one in-flight refresh, aborts timed-out work and removes focus/visibility/timer listeners on stop. **Strong common candidate:** monotonic snapshot acceptance, single-flight polling, cancellation and cleanup. **Integration boundary:** browser target/document lifecycle and caller-supplied loader. |
| `lib/market-score/public-domain-producers-r1.mjs` | `407cbac53908338af482bca69884d757b20b500e` | Produces consumption/commodities public domains using latest-at-or-before cutoff, requires complete components and keeps only contiguous fully scored monthly suffixes. **Common candidate:** cutoff-bounded projection, explicit missing-factor PARTIAL and no carry-forward. **Domain-only:** C1/K1 factors and weights. |
| `lib/market-score/public-domain-producers-r2.mjs` | `ba6fe17bc3b136357f76a6c02618893f68c3549c` | Commodity shock percentile with prior-history requirements and freshness gate; independent latest valid month per input, fixed weights and PARTIAL/null when stale/missing. **Common candidate:** per-source freshness and fixed-weight complete-input projection. **Domain-only:** WTI/Brent/copper/gasoline, 240-month lookback and K1-R2 weights. |
| `lib/market-score/rate-r2.mjs` | `a42627e24c93726749b420617fd79092c69a2321` | Normalizes dated series, aligns exact observation dates, applies expanding percentile and min-history gates, derives curve and freshness/business-day status. **Common candidate:** identity/date alignment, expanding rank and freshness metadata. **Domain-only:** rate axes, 756-observation threshold and R2 weights. |
| `lib/market-score/rate-r3.mjs` | `5d310f34eee5673b41ae8fa3eeaa08e9e79875f0` | Updated rate scoring contract sharing strict normalization, aligned curve and freshness behavior with R3 weighting. **Common candidate:** explicit versioned scoring contract and exact aligned-input composition. **Domain-only:** R3 weights/method. |
| `lib/market-score/rate-sentiment-r1-research.mjs` | `100af2f1737bf0f1cb9938221309fbb8ef4291f2` | Research-only rate sentiment with Wilder RSI, prior-window percentile, duplicate conflict rejection, freshness dependency and explicit non-production/non-FedWatch contract. **Common candidate:** transparent research-only labeling, prior-only reference windows and conflict rejection. **Domain-only:** rate inputs, 14/5/20/756 windows and research weights; the tested implementation explicitly reports lookAheadSafe=false. |

## Static test inspection

- `tests/inflation30-inputs-v2.test.mjs`: daily/weekly independent latest dates, lag alignment, release/snapshot cutoff and no reweighting.
- `tests/market-score-liquidity-active-public-domain.test.mjs`: score-only projection, real trend, partial fallback and preservation of an existing public domain.
- `tests/live-refresh.test.mjs`: older publication/observation rejection, same-date revision handling, single-flight polling, abort and listener cleanup.
- `tests/market-score-public-domain-producers-r1.test.mjs`: latest-at-or-before C1/K1 component, exact weights and partial on missing inputs.
- `tests/market-score-public-domain-producers-r2.test.mjs`: independent latest months, fixed K1-R2 weights and stale/missing-component fail-closed behavior.
- `tests/rate-r2.test.mjs`: R2 approved weight contract, exact score and freshness/insufficient-history behavior.
- `tests/rate-r3.test.mjs`: R3 approved weight contract and exact weighted score.
- `tests/rate-sentiment-r1-research.test.mjs`: Wilder RSI edge cases, research-only/non-production contract, component windows and explicit look-ahead safety flag.
- Tests were inspected only; **none were executed**. No CI or runtime behavior is claimed.

## Reuse decision

- **Extractable design patterns:** monotonic timestamp acceptance; single-flight refresh with abort/cleanup; cutoff-bounded public projection; continuity-aware trend handling; exact-frequency and vintage alignment; independent source freshness gates; prior-only percentile; duplicate/conflict rejection; explicit research/non-production boundaries.
- **Remain domain-scoped:** Inflation30 source IDs/reference policies, liquidity and commodity factor definitions, rate axes/weights/history thresholds, RSI input windows and score interpretation.
- No browser refresh was started, no loader invoked, no provider/network fetch, no score calculation on live inputs, no storage or publish operation. These modules are documented as design references only; no global executable skill or runtime contract was added.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **8**; tests executed: **0**; browser refresh/provider/network/runtime/storage invocation: **0**.
- No DB/D1 write, PC operation, live score generation, publication, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,239** (Controller 292 / Product 947).
- MJS: **1,223**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,223/3,485 = 35.09%**; remaining **2,262**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
