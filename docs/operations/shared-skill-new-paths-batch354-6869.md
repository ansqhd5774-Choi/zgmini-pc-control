# Batch354 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| diagnostic-layer-open-resolution-r53.test.mjs | 0247a1a61260893d9feec37d40db0f126f5b002d | Contextual crisis caps, fixed-weight fund flow/FX, missing-series refusal, warmup and no proxy/reweight. |
| diagnostic-layer-r1-pipeline.test.mjs | 501c11479725682282449b3be9d7d3e446222c66 | Explicit as-of, exact Market CMDI mapping, future observation exclusion, partial isolation and current-vintage disclosure. |
| diagnostic-v1-canary.test.mjs | fd1dd2257f87bbc72ac693bf5689fc6d934aade2 | Mocked provider registry coverage, authentication before collection, operator allowlist, input validation and summary-only response. |
| dollar-external-feature-diagnostic.test.mjs | 917dfa396e80fa6f47c45cd2f98cb9b1d263e898 | Short-history refusal and read-only external feature diagnostic source assertions. |
| dollar-prospective-forward-r1.test.mjs | 4f343432a0b95e00a566dff6007639b313827492 | Forward benchmark maturity gating; no historical retuning or formula selection. |
| dollar-r22-pit-backtest.test.mjs | c4004fd5779d0b8570563d1a42bc363b66cfdb2a | Fixed weights, asymmetric appreciation/depreciation penalties, two-sided stress, insufficient PIT history refusal. |
| dollar-r23-feature-diagnostic.test.mjs | ac1a2e8dee08b98ff4412e071b5963d5d99772e4 | Train/holdout sign stability classification, missing-history refusal and research-only assertions. |
| dollar-r23-pit-backtest.test.mjs | d2abdbbb34465db9c696add4c6d2a53e09edaff0 | Magnitude-only weights, ascending shock percentile, pre-design external dates and insufficient-history refusal. |

## Reuse and authority boundaries
- Candidates: explicit as-of guards, required-input completeness, maturity gating, sign stability, fixed-weight validation, bounded summary response and authentication-before-collection fixture patterns.
- R53/R54 and R2.2/R2.3 weights, score direction and crisis thresholds are version-specific. R2.3 shock percentile increases with shock magnitude; do not equate it to R2.2 safety scores. No formula or weight promotion.
- R1 latest observation at or before as-of is current-vintage only; explicitly not look-ahead-safe. Synthetic vintage dates and source regex assertions cannot prove actual release availability, PIT correctness or production isolation.
- Canary uses mocked providers and synthetic authentication. It does not establish live provider access, authorization, deployed route behavior or approved access to credentials. Summary contract must not replace required evidence return in unrelated operations.
- Prospective maturity and pre-design external dates are synthetic checks, not actual out-of-sample performance or proof of independence from model selection. No live backtest or provider access.
- Tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1507; Controller 292; total 1799; MJS 1783/3485 (51.16%); remaining 1702; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch355, next eight unregistered Product MJS.
