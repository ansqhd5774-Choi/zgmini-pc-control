# Batch313 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| breadth-v11-factor-engine.mjs | aa1135aa10174c6decb50e569df8f9ca30a6ef3f | V9 audit/formula reuse with optional factor history, bounded read-only SQLite evaluation, source-change detection and optional separate shadow artifacts. |
| breadth-v11-one-year-evaluator.mjs | d04d6f648e1e8b1c96ec8e2644f338e70d538700 | Pure annual 252-session alignment and frozen V9 baseline recomputation parity; observed-score continuity candidate, no imputation or production authority. |
| breadth-v11-one-year-shadow.mjs | 40e2f8a0a30e132521d2f80b9b2b070d72cf8eed | Read-only annual runner reuses V9 engine with 59 warm-up sessions, checks zero provider/DB writes and 252 observations, outputs stdout; rejects CLI arguments. |
| breadth-v11-public-record.mjs | e08b90fc31d26d09e56174d4352e690b0050b081 | Pure public projection with separate verified V9 score parity, observed EMA continuity, missing-day nulls, factor history break markers and explicit annual coverage. |
| breadth-v11-publication.mjs | 67aae622962a245d2c5e24f4c0e308928b743161 | Preview and monotonic publication decision; actual publishV11 retired and throws. Publish option uses shared V9 lock and configuration checks; saves local report. |
| build-asset-r10-release.mjs | 680422996fe63137d03a057f4433bf9321404b41 | Quarter maturity helper, source policy gate, prior-quarter regression check, release dry-run and explicit CLI/realpath dispatch. Current builder stops immediately because ALPACA_IEX is excluded; no replacement source approved. |
| build-breadth-r7-pit-universe.mjs | 28dc5ff057c7a4690cd4f32660c8fd4cb75d0c7d | Reconstructs historical universe from current anchor and archived index changes, bounded page/release calls with shared quota, event digest and membership consistency checks, writes local output/report; writable local DB. |
| calculate-asset-r10-breadth-research.mjs | 285fe74e93153b36b9e27a924f67469e17199d79 | Legacy top-level research calculation reads stored Alpaca PIT validation and benchmark, age-bounded paired observations, expanding rank and report write; current-vintage limitations and productionEligible=false. |

## Reuse and authority boundaries
- Candidates: bounded annual evaluation with warm-up, frozen baseline parity, explicit missing-date coverage, projection gap markers, shared-lane locking, source allowlist and date-effective membership reconstruction.
- V11 factor engine opens SQLite readOnly but optional writes remain; annual runner uses original V9 engine and does not prove complete annual coverage simply by counting calendar rows. V11 publisher explicitly retired despite legacy comments; do not reactivate. Preview saves a report. Public record labels source as not officially PIT attested.
- Asset R10 release builder fails at excluded ALPACA_IEX gate before reading or writing release inputs; downstream legacy productionEligible field is not present-day authorization. Research calculation executes at module top level, reads legacy input and writes JSON/TXT; do not import for inspection. R7 universe builder can make provider requests and write local files; event digest and count checks alone do not establish independent completeness or rights.
- Related test paths mapped: tests/asset-r10-breadth-contract.test.mjs, tests/asset-r10-breadth-quarter-maturity-r1.test.mjs, tests/asset-r10-release-cli-r1.test.mjs, tests/asset-r10-release-gate.test.mjs, tests/asset-r10-release-lineage-gate-r1.test.mjs, tests/breadth-r7-pit-universe.test.mjs, tests/breadth-v11-one-year-shadow.test.mjs, tests/breadth-v11-publication-r12.test.mjs, tests/breadth-v11-r15-pinned-original-shadow.test.mjs. Filename mapping only; tests executed 0.
- Selective static review, not full dependency/security audit. No PC/SQLite/provider/D1/CI execution, production changes or global executable skill promotion.

## Inventory
- Product 1179; Controller 292; total 1471; MJS 1455/3485 (41.75%); remaining 2030; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch314, next eight unregistered Product MJS.
