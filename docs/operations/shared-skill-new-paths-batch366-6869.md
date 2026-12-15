# Batch366 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of two longer suites.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| google-analytics.test.mjs | 3325f8c10ea04ee32cbdff927ff79893da3df961 | Mocked idle startup, tag initialization idempotence, route-transition deduplication, referrer query/hash removal and production host scope. |
| growth-r2-bfs-release-aware.test.mjs | 7ebcbcddb9c46ed7893a11609c9a137f38717b5a | Three-series aligned release evidence, bounded single-fetch fixture, partial CSV refusal and future/unverified release guards; selective review. |
| growth-r2-saved-factor-trends-1343.test.mjs | 6c92c69467e93b7c63da67b7cc28dc58cb8fbc38 | 24-factor score-only stored evaluation trends, exact current endpoint, immutable prior records, method/provider/time checks and conflicting revision refusal; selective review. |
| helpers/load-retired-route.mjs | d2c29717beeaae0f33a336de2259e6f1347e3831 | Test-only TypeScript route loader using environment substitution, relative import rewriting, transpilation and isolated dynamic module URL. |
| helpers/market-chart-source.mjs | 9dfe93d942d7e90d71881dc0e748a46680e7f256 | Static concatenation of chart wrapper, renderer and animation-context sources for contract assertions. |
| helpers/paid-breadth-fixtures.mjs | fc1d55ef65bbcb1f5a23216f24c43d56f368725d | Synthetic paid-breadth contract fixture with source metadata, quality fields and four-factor trend shape. |
| helpers/public-feed-fixtures.mjs | 3d7fdae96d5759773b0f8733fcbd9dcb30b2f022 | Deterministic provider input and public output fixture factories exercising valid zero observations. |
| helpers/theme-nine-r39-unit-roster.fixture.mjs | e956056905bd0e69939573315006528b0bd94fa5 | Synthetic nine-group roster fixture with 64 positions and 63 unique symbols; explicitly not approved investment or installation roster. |

## Reuse and authority boundaries
- Candidates: idle initialization and event deduplication, URL privacy minimization, release-aligned validation, immutable saved-factor histories, source-only cross-file contract checks and deterministic test fixtures.
- Analytics VM mocks do not prove actual network behavior, consent compliance, or deployed analytics configuration. No analytics event or tag request sent; do not copy site-specific identifiers as generic defaults.
- BFS three-series and one-request constraints are provider/version-specific. Fake CSV, mocked D1 and test headings do not establish actual releases, entitlement, writes or valid PIT. Stored Growth R2 evaluation trends must not be labeled raw observations, and must preserve exact method/score identity, genuine zero and conflict refusal. Longer suites selectively reviewed; unread bodies not certified.
- Retired-route loader rewrites source and dynamically imports transpiled code while modifying a global test environment. Unique module URLs do not guarantee global isolation, concurrency safety or absence of dependency effects. Classified as test-only; no import, transpilation or dynamic execution performed. Static chart source concatenation does not prove rendered behavior or file-boundary correctness.
- Five helpers are unique paths, not independent executed tests or five validated reusable skills. Paid breadth fake hashes/quality and public-feed zeros are synthetic, not source evidence or provider authorization. Theme roster fixture contains artificial symbols and an intentional duplicate; it is not a production roster or investment recommendation.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1603; Controller 292; total 1895; MJS 1879/3485 (53.92%); remaining 1606; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch367, next eight unregistered Product MJS.
