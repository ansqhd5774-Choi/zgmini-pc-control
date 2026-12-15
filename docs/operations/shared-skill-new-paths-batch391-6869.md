# Batch391 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Six longer suites selectively reviewed (history backfill, history worker, runtime trigger, shadow collector, shadow store, R54 candidate).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-score-employment-r4-history-backfill.test.mjs | 36472a789f615b5d2c0c4c6a3e04a935f016634e | Historical backfill fake-store fixture; bounded batches, complete geography coverage, historical vintage classification and no forward run-table effects in test names. |
| market-score-employment-r4-history-worker-domain.test.mjs | 671b7a9e6b77b48367aa1990644cb65183121286 | One-step oldest-missing-batch and stored-anchor requirements; independently locked lanes, bounded requests and lease TTL test names. |
| market-score-employment-r4-runtime-trigger.test.mjs | c46af6bf15cee1a5cd519617ecd6a959aca2078f | Injected cadence gate and fake leases; success skipping, bounded attempts, isolated failures and separate collection/history test names. |
| market-score-employment-r4-shadow-collector.test.mjs | 6bcf65935412380e5126bb67732e388660dcdb86 | Transactional SQLite fixture and structured source parsing; strict date/numeric validity, exact zero, complete-state coverage and revision-aware fallback test names. |
| market-score-employment-r4-shadow-store.test.mjs | e47fbe79649f01b0bd058327fafa58240adab0d7 | Employment-owned transactional store fixture; current/history deduplication, first-known availability, no PIT downgrade and interrupted-batch consistency test names. |
| market-score-employment-r4-shadow-worker-domain.test.mjs | bf0e6a7541b63635e6eeb2c6370d3255f85c9b63 | Storage availability precondition, successful-run and failed-attempt cadence separation, bounded forward-only collector delegation with mocked dependencies. |
| market-score-employment-r54-candidate.test.mjs | 1f9b1a5a39d1d517451d3ae94a2a814d14a6275c | Stored four-factor candidate, stable IDs, complete-factor aggregation; compact aggregate equivalence and sufficient history window test names. |
| market-score-employment-r54-wiring.test.mjs | 08e1862768a41d2142d86d0b23f96df9c0f0341e | Explicit stored-domain projection, stable-ID order, PARTIAL/null preservation and static regression against legacy mixing. |

## Reuse and authority boundaries
- Candidates: bounded resumable history processing, complete-cohort validation, independent lease-scoped lanes, strict date and number parsing, first-known availability preservation, revision-aware transactional storage, complete-factor scoring and stable-ID projection.
- Historical retry/cadence fixtures and provider limits are domain-specific, not general authorization for retrying PC effects, changing schedules or invoking external providers. Synthetic history and fixture scores are not current market data; historical current-vintage data must not be promoted to observed PIT without evidence. No synthetic repair of missing history is authorized.
- Six longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1803; Controller 292; total 2095; MJS 2079/3485 (59.66%); remaining 1406; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch392, next eight unregistered Product MJS.
