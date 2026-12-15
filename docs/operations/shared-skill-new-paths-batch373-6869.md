# Batch373 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Three longer files selectively reviewed using source excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| iran-news-offtopic-exclusions-r1.test.mjs | c7314b3372ceb02666829c9973d2d615c9de876c | Conjunctive off-topic exclusions, counterexamples preserving relevant reports, read-only filtering; selective review. |
| iran-news-public.test.mjs | 1cfe116ea108e08d411f12385ede80d7c787f13e | Exact rule/source validation and single-source disclosure; reject altered verification and score fields. |
| iran-news-r41-auto-interpret-r1.test.mjs | d5e54fc21a87da78e0d0dcf573793699edc5dd23 | URL-hash/date identity, exact article evidence binding; cache invalidation, bounded retries, proof rejection and backlog test names; selective review. |
| iran-news-r41-source-rights-r1.test.mjs | d06bff73933e887ba3df443980829979d607ff0a | Explicit per-publisher policy, restricted evidence selection and strict URL identity guards. |
| iran-news-r45-api-coverage.test.mjs | 5c181a3e9430b07203feeea1768569f0ef9273b3 | Actual versus configured source coverage, pending/unavailable separation, stale exclusion and compatible UI fallback. |
| iran-progress-view.test.mjs | e464431249e83894a8c96c62db2a688455dac047 | Valid zero, pending/transport failure suppression, stale/expired distinction and invalid/future snapshot rejection. |
| iran-provisional-19-backcast-14d.test.mjs | 635cf07e0ceea31f9694da8653bd07bdadac6d3b | Explicit estimated/unmeasured retrospective anchor, immutable raw data, method and history validation; rolling-window test names; selective review. |
| iran-published-chart-compact-design-r1.test.mjs | ef271aabae6f5c327c193382bde430a5a7d18b6f | Compact/detail styling isolation, distinct estimate/publication series, selectable overlapping timestamps and focus-state source assertions. |

## Reuse and authority boundaries
- Candidates: narrow conjunctive filters with counterexamples, evidence-to-identity binding, strict URL validation, explicit rights policy, actual coverage reporting, freshness gates and isolated chart presentation.
- Publisher policy in a fixture is not present-day permission; independently review applicable rights before collection or reuse. Single-source reports and synthetic news fixtures are not independently verified events. Model output and estimated retrospective curves must remain distinct from observed data and actual publication history. Domain anchors, score weights and thresholds are not global defaults.
- Three longer suites selectively reviewed; unread bodies not certified. Test names alone do not prove retry, cache or model security behavior. Source JSX/CSS assertions do not establish rendered accessibility or runtime behavior.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1659; Controller 292; total 1951; MJS 1935/3485 (55.52%); remaining 1550; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch374, next eight unregistered Product MJS.
