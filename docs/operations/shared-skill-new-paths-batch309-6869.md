# Batch309 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| asset-r10-pit-identity-audit-r1.mjs | f183cb0ca8431e1d0c698f8ac0074a8b75de8640 | Pure date-effective security identity audit; exact membership comparison, categorized label drift, member-series hashes, explicit non-promotion. Embedded source references not independently verified. |
| asset-r10-projection.mjs | ee9111735e2b8cf0982bee61275b3392bbd971a4 | Reads concrete release payload only, delegates publication dry-run gate, rejects non-PASS, binds READY checkpoint to source version and payload hash. |
| asset-r10-refresh-gate.mjs | 326ae2dda2fd435347a41cc01a6f859b5130e17d | Pure preserve-previous predicate; distinguishes saved READY projection from successful new recalculation; does not itself update checkpoint. |
| asset-r10-release-lineage-gate-r1.mjs | 2bb68afd46670eae875d0b3b1ef161955415445f | Pure review-only gate: preserves approved history and early nulls, checks monotonic quarter/checkpoint, 200-session/252-pair/98% maturity, strict or quarantined PIT lineage, rights and replay digest parity; never grants promotion. |
| asset-r10-storage.mjs | 7912bc672b82228f4f879419e38f47094fdefed5 | Explicit readOnly/query_only SQLite input extraction, gzip JSON and seven-series slice; separate saveReport creates directories and writes JSON/TXT, no bounded decompression or atomic readback visible. |
| backfill-breadth-r6-shadow.mjs | 076543d454b3c17c6f053e666644ae6104fae752 | Current-universe shadow backfill, member/window-bound checkpoints, 520 target sessions and 98% coverage, quota-enforced snapshot/ticker/alias calls with terminal-access fallback, local writes and writable DB. |
| backfill-breadth-r7-pit-prices.mjs | 6de6bceda9bf05bb4e3ad095ff5d3c08e7f2c1bf | PIT deficient-ticker backfill, 40 ticker-history call cap, recorded unavailable ticker outcomes, local checkpoints and completion coverage; writable DB, global fetch quota wrapper and provider calls. |
| backfill-monthly-one-year.mjs | 58af5079d68e59ba50529616d7b31482c07eb02e | Top-level store-only growth collector orchestration; opens core/history writable SQLite, loads provider environment, installs runtime hooks and quota fetch, writes report and restores resources in finally; importing triggers work. |

## Reuse and authority boundaries
- Candidates: exact historical set comparison, deterministic evidence digests, checkpoint preservation on unsuccessful refresh, monotonic immutable history checks, separate input reader and report writer, bounded backfill and resumable unavailable-symbol evidence.
- PIT identity audit does not prove membership or price continuity. R6 alias fallback is legacy shadow research and must not be treated as time-effective security identity proof. Release lineage gate verifies supplied evidence consistency, not independent authenticity or installation permission.
- Storage reader explicitly read-only but saveReport writes local files; gzip input has no visible decompression bound. Projection reads a concrete release but READY alone is not evidence of current recalculation. R6/R7 backfills use writable localDatabase, provider calls and local checkpoints; noPublish is not no-side-effects. Monthly backfill executes at module top level; do not import for inspection. No invocation performed.
- Related test paths mapped: tests/asset-r10-pit-identity-audit-r1.test.mjs, tests/asset-r10-projection.test.mjs, tests/asset-r10-refresh-gate-r1.test.mjs, tests/asset-r10-release-lineage-gate-r1.test.mjs, tests/asset-r10-sp500-refresh-r1.test.mjs, tests/breadth-r7-pit-backtest.test.mjs, tests/breadth-r7-pit-universe.test.mjs, tests/market-score-monthly-one-year-window.test.mjs, tests/pc-monthly-one-year-backfill.test.mjs. Filename mapping only; tests executed 0.
- Long backfill sources selectively reviewed, not full dependency/security audit. No PC/SQLite/provider/D1/CI execution, production changes or global executable skill promotion.

## Inventory
- Product 1147; Controller 292; total 1439; MJS 1423/3485 (40.83%); remaining 2062; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch310, next eight unregistered Product MJS.
