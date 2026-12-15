# Batch263 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B262, Blob SHA `d706ec27d0a6cc9153e9b049b62f30fa79c0515b`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,063 prior canonical records. Exact-path duplicates: **0**.
- Every source was fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Six supporting test files inspected statically; **no tests executed**. Direct tests were not located for the credit release calendar and the two BLS earnings display modules. The existing test evidence for Inflation R2 and Asset R10 covers adjacent display/consumer contracts; it does not prove every selected helper end-to-end.

## Selected assets

1. `app/credit-risk/credit-release-calendar.mjs` — Projects monthly/weekly/business-day schedules for selected credit indicators. Separates provider-supplied official dates from derived expected dates and bounds the supported calendar range. Provider IDs, cadence and embedded holiday list make this domain-bound, not a generic scheduler.
   - Source Blob SHA: `9fa8d01b502a210f9e9ed8d3a73ee67a26a6af3b`
   - Direct test: not found in pinned tree.
2. `app/earnings-recession/earnings-cost-indicator-list.mjs` — Validates stored BLS companion-C payloads, preserves five baseline rows and admits the optional services pair only when both are uniquely present, READY and fresh. No provider fetch or score calculation.
   - Source Blob SHA: `f2e64eac9df3e7d5f577dc101781c06821b4ee61`
   - Direct test: not found in pinned tree.
3. `app/earnings-recession/earnings-cost-observation-display-r1.mjs` — Pure retrieval/publication timestamp formatting, status mapping and gap-preserving sparkline geometry. Its renderer-only coordinate helper is a narrow reuse candidate; BLS-specific status and date semantics remain domain-bound.
   - Source Blob SHA: `09ad5c74030a4ffe258c15533ce97df31b40fb03`
   - Direct test: not found in pinned tree.
4. `app/inflation/inflation-r2-trend-display-r1.mjs` — Projects only valid published R2 trend points; remaps a future month-end to the actual as-of date only when it equals the READY stored score. No imputation or source mutation.
   - Source Blob SHA: `f228c91125bfaf417162e57a3fecf3de13f7b601`
   - Test evidence: `tests/w06-inflation-r2-trend-date-display-41.test.mjs` (Blob SHA `da5ffe7bd2a3a2ade0192f42cf6bafb067f12899`; inspected only).
5. `app/liquidity-crisis/liquidity-release-calendar.mjs` — Projects provider-specific liquidity release cadence and US holiday adjustments; distinguishes published official H6 dates from expected recurring dates. No source observation is created and no provider is called.
   - Source Blob SHA: `a796585b827fd77284d66e3e2f6536fc8ae0f194`
   - Test evidence: `tests/liquidity-release-calendar-r2.test.mjs` (Blob SHA `c412f57155a09e89c613afb7a26fa27d9badc868`; inspected only).
6. `lib/diagnostic-layer/asset-bubble-r10-1y-history-readonly-r1.mjs` — Reconstructs five-quarter current-vintage factor history only after approved raw evidence, quality/audit and exact current/previous quarter parity pass. Explicitly excludes PIT status, publication authority and writes.
   - Source Blob SHA: `f9835178e3d1da4a523ed600e8fce032e5d8351e`
   - Supporting evidence: `tests/asset-r10-1y-ui-wiring-r2.test.mjs` and `tests/asset-bubble-r10-history-archive-r4.test.mjs` inspect adjacent history merge/archive contracts; neither directly executes this builder.
7. `lib/diagnostic-layer/asset-bubble-r10-candidate.mjs` — Research-only six-factor weight contract and quarterly speculative-flow projection; rejects conflicting quarters, requires complete four-quarter signed flows and prior holdings, and marks output current-vintage/look-ahead-unsafe.
   - Source Blob SHA: `9f4d9bf04f4ce4095d24a351dc865ae0cac8d975`
   - Test evidence: `tests/diagnostic-layer-asset-r10-candidate.test.mjs` (Blob SHA `2ba5985b37bc2367d980c759a4c475e9f0975510`; inspected only).
8. `lib/diagnostic-layer/asset-bubble-r10-evaluation.mjs` — Builds a stored-data research evaluation, filters future observation/release dates and accepts breadth only with explicit methodology, membership, formula and adjustment evidence. Explicitly not production-eligible and does not call providers or write storage.
   - Source Blob SHA: `e761f91de4ea0de924e00838dab8670a469c56a3`
   - Test evidence: `tests/diagnostic-layer-asset-r10-evaluation.test.mjs` (Blob SHA `3f4010387f0dc51e524bdf82549a618e5fa13a1b`; inspected only).

## Reuse and constraints

- Narrow general-purpose candidate: gap-preserving finite-value sparkline geometry and strict timestamp parsing/formatting. Reuse only as pure helpers with caller-owned dimensions, timezone semantics and rendering contract.
- Domain-bound schedule helpers: credit/liquidity cadences, provider IDs and holiday tables must remain with their source policy owners; do not merge them into a universal scheduler or treat EXPECTED as official.
- BLS row validator and Inflation R2 trend guard are schema/methodology-specific display gates. They must not be elevated into generic data acceptance or score logic.
- Asset R10 one-year builder/candidate/evaluator remain research-only and current-vintage. Preserve audited breadth, raw parity, source digest, no-lookahead declaration, external-rights and publication boundaries. Do not extract their score weights or factor logic as general reusable skills.
- No common skill is approved or deployed by this static review; no capability, provider access, write effect or operational authority was enabled.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 6 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch263

- Unique reviewed paths: **1,071** (Controller **292**, Product **779**).
- MJS reviewed: **1,055**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,055 / 3,485 = 30.27%**; remaining **2,430 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, external provider requests, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
