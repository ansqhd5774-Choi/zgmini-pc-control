# Batch281 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B280, 1,207 records (Controller 292 / Product 915), MJS 1,191; branch HEAD before this batch `ee26f507dc28c0fb3b28dc78a114e152165428c7`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Eight related test files inspected statically; tests executed: **0**. No runtime or CI pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/market-score/breadth-b1-r5-reader.mjs` | `cfa95872e8d9019477803bd4dabe5c3e63cf5899` | Combines validated breadth factors, applies final EMA over market sessions, resets smoothing across gaps and explicitly delegates to stored R4 reader with zero provider requests. **Common candidate:** continuity-aware EMA and explicit stored-only reader adapter. **Domain boundary:** B1-R5 weights, periods and market calendar. |
| `lib/market-score/breadth-b1-r5-worker-domain.mjs` | `6b62000e8f8d78cf120973c1ef0c3af64ce81e1f` | Projects stored score to public domain with explicit PARTIAL fallback, bounded factors, observation-date provenance and freshness. **Common candidate:** fail-closed public projection and provenance mapping. **Domain boundary:** breadth indicator IDs, Korean labels and R5 schema. |
| `lib/market-score/breadth-r2-candidate.mjs` | `a8086dd969f191939752135eb4f89b6c623de0be` | Pure candidate scoring across multiple breadth inputs; robust median scaling and partial states for insufficient history/coverage. **Common candidate:** deterministic robust scaling and explicit quality gating. **Domain-only:** foreign-flow, share-supply, futures and breadth methodology. |
| `lib/market-score/breadth-r2-lease-r1.mjs` | `b4472411575492d1a3a778209fc02950f437bbe8` | D1 lease with expiring token, conditional acquisition, token-bound release, bounded wait and finally cleanup. **Strong common concurrency pattern**, but not standalone authority: its D1 table, namespace, TTL and caller-side idempotency/side-effect contract are application-specific. |
| `lib/market-score/breadth-r2-method-r1.mjs` | `17a9e7df9098b2ad1c6efa394783f03b3d4830ac` | Identity-keyed four-factor finalization, null score on missing/invalid inputs, explicit approved weights and non-prediction/non-production flags. **Common candidate:** schema-keyed aggregation and explicit readiness contracts. **Domain-only:** four IDs, weights and BUY/SELL interpretation. |
| `lib/market-score/breadth-r2-public-domain-r1.mjs` | `a59849833a5a22d0e86a02772bce96b41e3e7e5e` | Translates candidate output into a fixed public schema, preserves observation/freshness/source, projects partial unavailable records rather than fabricating scores. **Common candidate:** public allowlist projection with field-level lineage. **Domain-only:** BEA/SEC/CFTC indicators and measurement units. |
| `lib/market-score/breadth-r2-runtime.mjs` | `53768bb4c24d512d1de2628ade719e3994ecc3b7` | Candidate runtime with canonical JSON/SHA-256, raw-source deduplication, stored snapshot handling, bounded freshness policy and provider status tracking. **Common candidate:** content-addressed evidence and deterministic snapshot identity. **Domain-only:** BEA/SEC/CFTC providers, stale windows and breadth candidate lifecycle. Runtime supports provider/network and storage operations; no invocation occurred. |
| `lib/market-score/breadth-r2-provider-client.mjs` | `022df4cecbc2928e4b956ade9adc7ba4cdbabf08` | Provider adapters with response-size/time limits, URL secret sanitization and a protected SEC fetch adapter requiring an attested permit function; native SEC path can fail closed under guard. **Common candidate:** bounded transport, secret-safe diagnostics and explicit transport capability checks. **Domain-only:** endpoints, contracts and dataset identifiers. Not an unrestricted fetch skill. |

## Static test inspection

- `tests/market-score-breadth-b1-r5.test.mjs`: final EMA behavior, session-gap reset, factor weighting, stored reader and public projection.
- `tests/market-score-breadth-r2-parallel-r2.test.mjs`: duplicate-success skip and store-only public read behavior; adjacent R2 wrapper contract.
- `tests/market-score-breadth-r2-storage-r2.test.mjs`: current/history idempotency, zero preservation, null protection and row upsert semantics.
- `tests/market-score-breadth-r2-storeonly-r2.test.mjs`: collection/store/read service behavior with fixture providers and in-memory SQLite; tests describe writes only within isolated fixtures.
- `tests/us-breadth-paid-r2-contract.test.mjs`: public record allowlist, history completeness and rejection of raw/private fields; adjacent paid-feed contract.
- `tests/us-breadth-paid-r2-core-hook.test.mjs`: existing Core publish-lane ordering, runtime approval gate and bounded backfill budget; static integration assertions.
- `tests/us-breadth-paid-r2-stored.test.mjs`: offline archive target-date planner and explicit no-provider/no-write planning semantics.
- `tests/us-breadth-paid-r2-public.test.mjs`: current/history public reader, stale observation rejection and private evidence suppression.
- These tests cover neighboring B1-R5/R2/paid-breadth subsystems and are not all direct tests of each selected library file. Tests inspected only; **none executed**. No CI result or runtime behavior is inferred.

## Reuse decision

- **Extractable design patterns:** token-bound lease acquire/release with bounded wait; deterministic content-addressed snapshot identity; robust median scaling with explicit insufficient-history state; identity-keyed aggregation; public allowlist projection with lineage; continuity-aware time-series smoothing; bounded transport and secret-safe errors.
- **Remain domain-scoped:** BEA/SEC/CFTC endpoints/contracts, R2 and R5 formulas/weights/thresholds, market-session calendar, D1 schema, paid breadth publication gates and Core lane ordering.
- Do not promote the D1 lease, provider client or runtime as unrestricted skills. Any extraction must preserve existing authorization, lease ownership, idempotency, rate/size/time bounds, private-data handling and caller publication gates.
- No code copied into a global skill library; no runtime contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **8**; tests executed: **0**; provider/network/storage/runtime invocation: **0**.
- No D1/DB write, PC operation, score generation, publication, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,215** (Controller 292 / Product 923).
- MJS: **1,199**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,199/3,485 = 34.40%**; remaining **2,286**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.

## Batch515 SHA reconciliation
- Canonical record for lib/market-score/breadth-r2-public-domain-r1.mjs: a59849833a5a22d0e86a02772fbceb96b41e3e7e5e → a59849833a5a22d0e86a02772bce96b41e3e7e5e; corrected against fixed repository tree and independent Contents SHA. No path count change.
