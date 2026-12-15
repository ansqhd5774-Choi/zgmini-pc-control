# Batch308 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| analyze-rate-sentiment-r1.mjs | 10a34d3e9859c512e9af7306852c9cace3ca20b2 | Read-only SQLite latest stored rates; bounded gzip expansion (32 MB), required DGS2/DGS3MO/DGS10 arrays, research builder; optional --save writes separate JSON. |
| analyze-remaining-market-shadow-r1.mjs | 91297b700faacd581f86449f747b614b271aeef2 | As-of breadth universe and 270-session query, sorted member hash gates supplemental rows, stored data overrides duplicate keys; SEC/ICI flow shadow comparisons; writable localDatabase and JSON output. |
| api-connection-health.mjs | 667b27b7eef7cd6a1619428cca8e9f635ad1d626 | Bounded endpoint log and communication-state projection, historical cohort preservation, unknown/partial status, runtime roster evidence and separate aggregate/private input; storeLocalApiConnectionHealth writes input and outputs with readback. |
| asset-r10-archive-backfill.mjs | aa9105dbbba8aeeded889e94808ad7fb47051b1e | Fixed historical date range and missing market-session scan, prior status/budget validation (maximum 40 files), delegates paid collector for oldest missing range; external retrieval and stored effects possible. |
| asset-r10-b-monthly-replay-r1.mjs | a91a1c72a1ccf49df77ca2b5d95628c39654c6e3 | Pure verified-input monthly and quarterly replay, fixed coverage arithmetic, month-end completeness, bounded benchmark as-of matching, source hashes and locked-quarter drift check; non-promotable. |
| asset-r10-marketparquet-input.mjs | f438b83b52a76bfad0c98ceccc10f21e3b40d0e7 | Pure 200-session price-window quality builder, calendar continuity, unique membership, quarantined and missing-price exclusion, coverage-gated participation; no source authority. |
| asset-r10-marketparquet-stored.mjs | 37e2afa68c754e4d7dfd75756c5c368b6b27eef0 | Stored-only bridge, PIT date/member count checks, missing sessions, receipt schema/hash format and price-mode validation, unique symbol alias assignment, failed dates and coverage; research only. |
| asset-r10-new-symbol-backfill-research.mjs | 38d76d4946005b7eb1a66628bd346ad16d78732f | Pure bounded request planner and supplied-page inspector; consecutive sessions, time-effective identity evidence, rights/request caps, plan and response digests, pagination and full price coverage; never fetches or promotes. |

## Reuse and authority boundaries
- Candidates: bounded decompression, deterministic date/member-key merge, explicit unknown/partial health states, private evidence vs aggregate output separation, budget subtraction and oldest missing window, fixed-denominator quality checks, locked historical replay, ambiguous alias rejection and supplied-page verification.
- Rate sentiment opens SQLite readOnly; optional report save is a separate write. Remaining-market shadow uses writable localDatabase (WAL) and writes report, despite shadow label. Health store writes private input plus aggregate outputs; existing publisher may later publish output rows. No execution or public-output audit was performed. Health file reader rejects symlinks and oversized files and checks size/mtime across read, not a complete identity/TOCTOU guarantee.
- Archive backfill delegates paid collection; budget limit alone is not provider authorization. Stored MarketParquet bridge trusts injected reader and caller PIT proof; receipt hash format is not independent byte verification by this wrapper. New-symbol planner constructs requests but does not send them; supplied hashes do not establish independent rights or identity. It does not reverse retired Alpaca policy or confer execution permission.
- Related test paths mapped: tests/api-connection-health.test.mjs, tests/asset-r10-archive-backfill.test.mjs, tests/asset-r10-b-monthly-replay-r1.test.mjs, tests/asset-r10-marketparquet-input.test.mjs, tests/asset-r10-marketparquet-stored.test.mjs, tests/asset-r10-new-symbol-backfill-research.test.mjs, tests/r4-rate-sentiment-stored-display-61.test.mjs, tests/rate-sentiment-publication.test.mjs, tests/rate-sentiment-r1-research.test.mjs, tests/remaining-market-shadow-r1.test.mjs. Filename mapping only; tests executed 0.
- Long health source reviewed selectively, not full dependency/security audit. No PC/SQLite/provider/D1/CI execution, production changes or global executable skill promotion.

## Inventory
- Product 1139; Controller 292; total 1431; MJS 1415/3485 (40.60%); remaining 2070; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch309, next eight unregistered Product MJS.
