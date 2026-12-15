# Batch265 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B264, Blob SHA `a6a1a98dac21d2a561c685fdd2a61814bd09ff12`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,079 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Six supporting tests inspected statically; **no tests executed**. Functional provider counts, official macro adapters, open-resolution R53, and Inflation R2 axis contract have direct test files. R1 pipeline and recession R13 were additionally reviewed using their consumer/orchestrator and related tests; full diagnostic orchestration and liquidity funding R7 do not have a directly matching test file identified in this batch.

## Selected assets

1. `lib/diagnostic-layer/full-diagnostic-orchestrator.mjs` — Composes inflation, recession, liquidity/funding, bond volatility, asset bubble, debt and supply components, selecting values at or before caller-supplied as-of date. This is a Product-specific methodology composition root, not a generic workflow executor.
   - Source Blob SHA: `f931cb9c3a1c4ad8dbcfc9574b6dfa1cf95980c1`
   - Direct orchestrator test: not identified; source reviewed statically.
2. `lib/diagnostic-layer/functional-provider-counts.mjs` — Aggregates API/HTTP provider roster and role evidence, validates lifecycle and proof freshness, keeps PARTIAL distinct from FAILED/UNKNOWN, and suppresses public counts when incomplete or ambiguous.
   - Source Blob SHA: `e0919848131dff6f5cb46a3b2c8e77991123a7a6`
   - Test evidence: `tests/functional-provider-counts.test.mjs` (Blob SHA `d47213e4a333ba47c9e954940e693874bc2bd148`; inspected only).
3. `lib/diagnostic-layer/inflation-r2-stored.mjs` — Builds stored-vintage feature series and seven-axis R2 score from observation/availability timestamps, with feature-specific normalization and strict missing-axis behavior. It is an R2 methodology engine, not a generic scoring utility.
   - Source Blob SHA: `d819410f68543ec6cf177311b4d840277c85bae4`
   - Test evidence: `tests/inflation-r2-stored-r1.test.mjs` (Blob SHA `47480e202c625aafdfd07f82ec812542267e871c`; inspected only).
4. `lib/diagnostic-layer/liquidity-funding-r7-components.mjs` — Constructs bank-emergency and funding-stress components from SOFR/IORB/OBFR and repo spreads, with 252-observation warmup and explicit current-vintage/no-interpolation labeling. Includes source-specific qualification of other credit extensions.
   - Source Blob SHA: `2d6bf2ca896ad456f47f67886a17da4fad36e419`
   - Direct module test: not identified; consumer orchestration reviewed statically.
5. `lib/diagnostic-layer/official-macro-adapters.mjs` — Bounded FRED fetch/page parser and BLS/BEA parser helpers, with allowlisted series, capped pagination/body/timeout, strict dates/numerics/conflict checks, and null release/availability metadata where unproven. It performs network requests when the fetch helper is invoked; retain existing secrets, quota, host and request policies.
   - Source Blob SHA: `48e23525112e02038a29c9fd5ac62524d9c6c111`
   - Test evidence: `tests/diagnostic-layer-official-macro.test.mjs` (Blob SHA `6fcd7cde18fcb3eb3fa2a2f58047a402989c43f2`; inspected only).
6. `lib/diagnostic-layer/open-resolution-r53-components.mjs` — Contains rate-context guard, fund-flow, dollar-FX and stress-persistence calculations, including R54 weighted components and a closed coverage boundary that forbids proxy/reweight substitution.
   - Source Blob SHA: `34caf1d741754bd8ff37db044a948e5cce704bdf`
   - Test evidence: `tests/diagnostic-layer-open-resolution-r53.test.mjs` (Blob SHA `0247a1a61260893d9feec37d40db0f126f5b002d`; inspected only).
7. `lib/diagnostic-layer/r1-diagnostic-pipeline.mjs` — Wires stored liquidity/credit components, chooses the latest finite observations at or before as-of, and emits an R1 snapshot while explicitly recording current-vintage/no-lookahead guarantees.
   - Source Blob SHA: `1e19a7a4783be9741a2d7fcd74cc5b17f4672203`
   - Test evidence: reviewed with the existing official macro and diagnostic assembly contracts; no independent direct test identified.
8. `lib/diagnostic-layer/recession-r13-components.mjs` — Computes normalized monthly/quarterly recession indicators, annualized changes and a Sahm-style unemployment gap, then prefix-percentile component scores with explicit current-vintage status.
   - Source Blob SHA: `d83da42b8b17865c9537e7c37d6f256a45322cc8`
   - Supporting test: employment/recession consumer test evidence reviewed in the broader pinned test set; no direct R13 test was established in this selection.

## Reuse and constraints

- Narrow pattern candidates: evidence-roster validation and freshness aggregation; bounded HTTP/page parsing; latest-at-or-before selection; strict missing-component and no-reweight behavior. These may inform separate pure helpers only if input/output contracts are generalized and independently tested.
- Domain-bound assets: Inflation R2, Liquidity Funding R7, Open Resolution R53/R54 and Recession R13 formulas/thresholds/window sizes stay with their approved methodology versions. Functional provider proof remains tied to roster completeness, required roles, current verified outputs and public-schema constraints.
- Network adapter extraction must retain allowlists, credentials, request/page/body/time limits, quota handling and source/vintage honesty. The orchestrator and R1 pipeline are ZGMINI compositions and must not become unrestricted shell/task runners.
- No common skill is approved or deployed by this static review; no provider call, PC access, DB/D1 write, score write, publication or operational authority change was made.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 6 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch265

- Unique reviewed paths: **1,087** (Controller **292**, Product **795**).
- MJS reviewed: **1,071**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,071 / 3,485 = 30.73%**; remaining **2,414 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, provider/network calls, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
