# Batch369 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| inflation-mini-chart-r1.test.mjs | 10295fafc8f3f68a1c95dc20b00ced409d8fec8b | Trailing 1Y stored observations gated by availableAt and asOf; scoped sparkline markup and tone. |
| inflation-mobile-header.test.mjs | 6bc4f9da23dd99d6691c580f3e9ac85ef7405de1 | Scoped two-column title/date layout and stylesheet import assertions. |
| inflation-mobile-judgement-colors.test.mjs | 6338eca7daba557545600510c6c9eed08f09e169 | Page-scoped positive/neutral/negative data attribute and color mapping. |
| inflation-pce-pc1-r1.test.mjs | 97de92237666bac0f1414291365b43852afd97bb | Exact series/date/vintage exception and field naming; two requests, zero retries, no scoring provider reads. |
| inflation-pit-backfill.test.mjs | 04cc7c1c628f189cb20406905592bbf3e9b1e90c | Bounded 8+8 initial-release collection, realtime-start provenance, mock fetch/DB, as-of filtering and separate current-vintage scoring. |
| inflation-r2-detail-r1.test.mjs | a6cd50f9b3b4e6cd43f8b9f327ec5d907457e2a5 | Canonical four-axis order and legacy alias identity, preserve zero, partial score null. |
| inflation-r2-domain-r1.test.mjs | 3ca273f991aae0ec06b7d6875279c16a8c0153d3 | Explicit public R2 precedence, methodology and indicators retained, legacy diagnostic fallback only if absent. |
| inflation-r2-ia-energy-direction.test.mjs | 1aa66bf0943012e163167153c8b2b2e6c6bcfdc3 | Synthetic upward/downward oil and gasoline risk direction; explicit methodology revision. |

## Reuse and authority boundaries
- Candidates: as-of availability gating, bounded no-retry mock collectors, canonical alias/zero/null handling, explicit public-versus-diagnostic precedence, scoped presentation assertions.
- Initial-release history and current-vintage scoring are distinct contracts. Mock fetch and DB do not establish actual provider availability, persisted rows or runtime success. Exact PCE exception, dates, request limits and energy direction are domain-specific; not global defaults. Synthetic inputs are not observed data. Source regex assertions do not establish actual responsive rendering or accessibility.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1627; Controller 292; total 1919; MJS 1903/3485 (54.61%); remaining 1582; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch370, next eight unregistered Product MJS.
