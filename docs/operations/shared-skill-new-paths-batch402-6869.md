# Batch402 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Six longer suites selectively reviewed; two shorter sources reviewed in full.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| public-feed-cache.test.mjs | 83616b2180e15f182f2593041c048e6e83e11c70 | Concurrent read coalescing, exact TTL boundary, original observation preservation and no failure caching or stale success fallback. |
| public-feed-storage.test.mjs | 999d25f30096d2feda4313e7f4c6d08b95cb3313 | Stored-only read, observation regression rejection, persistence readback, last-good retention and durable retry cooldown. |
| published-domain-trend-r4.test.mjs | 36eba16beb798b678982fa178bee9e20e16b45c5 | Verified timestamped endpoint insertion, unchanged score deduplication, late response rejection and period-specific real history. |
| r4-asset-bubble-stored-display-46.test.mjs | a896ca4ba98c3cc4354622b9b73eb3246e2b6b99 | Approved method and rights admission, exact factor proof and completed quarter, independent headline/history validation. |
| r4-cnn-public-observed-route-36.test.mjs | 3f10cb0fe13a16bb387c3591191805da442db318 | Separate source observation and PC verification clocks, identical replay deduplication, conflicting archive denial and stored-only pending. |
| r4-composite-observed-route.test.mjs | 17bd276b297b3396c493d4702be9053784990790 | Actual calculation timestamps, idempotent replay, conflicting and future score rejection, period validation before storage read. |
| r4-credit-risk-stored-display-44.test.mjs | 73192ffddf1328ddc817f542fd8067cf0c6998bb | Independent saved-score match, method admission, conflict exclusion, calendar aggregation without synthetic observations. |
| r4-debt-risk-stored-display-47.test.mjs | 839281519c4c7f1e5178d3fad107753cd6c2d09a | Published/recalculated score parity, verified date and method, separate trend failure handling, no fabricated current point. |

## Reuse and authority boundaries
- Candidates: coalesced cache reads, bounded TTL, observation regression checks, persistence readback, independent observation/verification clocks, idempotent replay and verified headline/history separation.
- TTLs, scoring methods, factor weights, rights and publication conditions remain dedicated contracts. Stored-only display and verification timestamps do not authorize collection or publication. No live API, PC/database access, browser, credentials or operational change. Tests executed 0. Unread assertions and dependencies not certified.

## Inventory
- Product 1891; Controller 292; total 2183; MJS 2167/3485 (62.18%); remaining 1318; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch403, next eight unregistered Product MJS.
