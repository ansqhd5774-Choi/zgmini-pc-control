# Batch388 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Two longer suites selectively reviewed (composite model and earnings public integration).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-score-composite-model-r1.test.mjs | d1cdfd740d1d722c8bbaff132bfbba80e1d5195d | Fixed-weight complete-domain aggregation, coverage reporting, no missing-weight renormalization; no-lookahead historical anchor tests. |
| market-score-consumption-r3-integration.test.mjs | 88b7be61f6cc7634a4cbd44c3dcf8bc24a3b911c | Dependency-injected public handler prefers explicitly stored domain result over legacy live or proxy values. |
| market-score-consumption-r3-seed.test.mjs | 63b0bd4342f5e3a4e0f1fbaec49fcc22da70adf3 | Complete seed snapshot validation, explanatory UI separation, revision-tagged transaction SQL generation (not executed). |
| market-score-consumption-r3.test.mjs | c324c1d9380d395298e4dedc882cfc9d38536f7e | Complete cohort and axis aggregation, explanatory factors distinct from score, stored-only chronological history and null on incomplete input. |
| market-score-dollar-fx-r54.test.mjs | 927fb93791f98bd8d64672db2c05e6a2a70b7862 | Stable factor-ID mapping independent of ordering, raw/score separation and legacy contract isolation; stored trend fixture. |
| market-score-domain-adapter-r1.test.mjs | 8f75b7d98f4be335fa790f02ab7a759f9283638d | Explicit domain mapping, fixed order, no cross-domain proxies, versioned indicators and native trend, PARTIAL preservation. |
| market-score-earnings-e1-r1-public-integration.test.mjs | 41c2672b45b09a875ddaae0163d6a759bd663907 | Upstream parser-failure methodology and missing reason retained through public response; explicit domain precedence and no fallback test names. |
| market-score-earnings-e1-r1-runtime.test.mjs | 9297cf1f041ccec3207e4990ac7ec384a60bd671 | Shared entitlement precondition, missing credential zero-call behavior and exactly-once mocked delegation. |

## Reuse and authority boundaries
- Candidates: complete-cohort aggregation, explicit coverage and missing-state preservation, point-in-time historical anchors, dependency-injected stored-data precedence, transactional seed planning, stable indicator identity and shared provider preconditions.
- Historical model weights, cohort sizes, version IDs, provider entitlements and fixture scores are domain-specific, not new global defaults or current market data. Seed SQL was inspected only; no writes or live provider calls. Fixture credential placeholders are not actual credentials. No authorization to change formulas, deploy, publish or access providers.
- Two longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, operational changes or global skill promotion.

## Inventory
- Product 1779; Controller 292; total 2071; MJS 2055/3485 (58.97%); remaining 1430; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch389, next eight unregistered Product MJS.
