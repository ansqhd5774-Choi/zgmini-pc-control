# Batch390 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Five longer suites selectively reviewed (stored runtime, guidance accuracy, guidance table boundary, BED collector and BED runtime).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-score-earnings-e1-r4-stored-runtime.test.mjs | 073f93677fa0d6d96f88401d6ce3a78989f39f39 | Transactional in-memory SQLite fixture, stored-period accumulation and provider-free reader; independent scheduling test names. |
| market-score-earnings-e1-r5-guidance-source-accuracy-r3.test.mjs | 5ff1bdb0384f22e2963b40a48ef962864a9f86c6 | Context-aware guidance extraction, exclusion of historical comparisons and unrelated monetary ranges, separate fiscal target anchoring test names. |
| market-score-earnings-e1-r5-guidance-table-boundary-r24.test.mjs | 405b177b314e65d2124925afc174d59d8db37734 | Flattened-table section boundaries, quarter/year separation, revision-column precedence and unchanged-value carry-forward test names. |
| market-score-earnings-e1-r5.test.mjs | 944d4681e28b9f65d148b05f632a90ffda6879dc | Fixed complete-factor weighting, midpoint percentile rank, directional normalization and null/no-reweight contract. |
| market-score-employment-r4-bed-candidate.test.mjs | 9a5166f7a8603822cb646cc0c52ae78ba6dbade9 | Frozen research universe, full-denominator requirements, missing-value preservation and research-only isolation. |
| market-score-employment-r4-bed-collector.test.mjs | 5d5756bdb90c7c4d8731d5e029cefe924d21ab81 | Transactional shadow-store fixture, historical baseline vs newly observed forward PIT, replay and partial-series retention test names. |
| market-score-employment-r4-bed-provider.test.mjs | f98cf06202ed5de3897a864e04ece49970c6d20c | Exact series registry, bounded sequential request batching, historical vintage classification without fabricated availability; mocked provider only. |
| market-score-employment-r4-bed-runtime.test.mjs | 7e053decf3cc8bb35a78d725970942901b505a50 | Lease and run-record fixtures, genuine forward-release cadence vs baseline/no-new-release, shared budget and route isolation test names. |

## Reuse and authority boundaries
- Candidates: context-bounded extraction, fiscal-period identity, revision selection, complete-factor aggregation, exact research universe, historical-vintage versus forward-observed evidence, bounded request batching and success-specific cadence.
- Historical scoring weights, fiscal examples, series counts, provider budgets and cadence are domain-specific, not global defaults or current financial facts. Parser fixtures are not independently verified guidance. Mocked leases, requests and storage are not real execution evidence. No authorization to access providers, modify schedules, publish or promote research to production.
- Five longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1795; Controller 292; total 2087; MJS 2071/3485 (59.43%); remaining 1414; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch391, next eight unregistered Product MJS.
