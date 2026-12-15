# Batch310 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| backfill-one-year.mjs | b07ca31c0bab9049b75f3c63c1609ddb36dfa8bb | Multi-domain one-year backfill orchestrator; exclusive file lock, shared quota, stage checkpoints, employment lease, accepted seed and earnings anchors, coverage evidence; provider calls and writable core/history SQLite. |
| backfill-sec-fund-flow-raw-r1.mjs | 57ef02ec454f5b570afa493752a8009f5b1934ce | SEC N-CEN/N-PORT quarterly archive ingestion, versioned R2 state and partial R1 classification migration, download size guard, quota wrapper, nonempty parse checks, one N-PORT quarter per run, local state/report writes and temporary archive deletion. |
| backtest-breadth-r7-pit.mjs | 36af64f1e19d401188fe7cd0aaef771b3088c66b | Stored breadth PIT membership and price digest checks, benchmark and ready-date minima, comparative evaluation; writable localDatabase and JSON report. |
| backtest-dollar-r21-pit-shadow.mjs | 17af684ccdbff6b5f5df4e445e2891516218ceee | Prior-day ALFRED vintage contract and minimum signal/benchmark counts; PIT trend and comparative 1m/3m correlation deltas; local report. |
| backtest-dollar-r22-pit-shadow.mjs | f0b3defd16c83803bb3ed50ec0574dfdf0ff9c25 | Chronological 120-signal holdout and training/full comparisons; positive correlation/delta gates for research promotion candidate, not actual release. |
| backtest-dollar-r23-pit-shadow.mjs | 62f074f75a48ece6ee292104bedb6e9deb35b07c | Design/external PIT sample comparisons, independence flag and benchmark/series length guards, positive candidate and improvement criteria; local report. |
| backtest-dollar-r24-pit-shadow.mjs | da2a497dbd6e1ba5717eb0bf5ba782a993c2d27d | Explicit design/external/final sample roles, independence flags, final-before-external boundary and exactly 500 final signals; final correlation gate, no operational promotion. |
| backtest-fund-flow-sec-r54.mjs | 3aa52c938fccc439229b5ccfefb9ffb8717f6f4f | Current-vintage SEC monthly fund-flow feature comparison and drawdown/correlation summaries; explicitly lookAheadSafe=false, not equivalent to weekly ICI equity/bond split, local report. |

## Reuse and authority boundaries
- Candidates: exclusive execution lease and stage checkpoint, quota-aware resume, versioned archive processing, immutable input identity checks, chronological holdout and explicitly distinct design/external/final sample roles, current-vintage caveats and comparable baseline evaluation.
- Both backfills can invoke external providers and write local state; noPublish does not mean read-only. One-year setup acquires lock and opens DBs before its main try/finally, so initialization failures merit separate review for cleanup. SEC ingestion writes state and removes temporary archives after processing; no independent execution or archive security audit performed.
- Backtest wrappers use writable localDatabase (WAL) and write JSON despite zero provider calls. Report PASS can mean report generation succeeded even when a promotion gate fails. Candidate flags are not deployment authority. R24 checks a specific date boundary and supplied independence flags, not a complete independent leakage audit; overlapping forward-return windows and statistical significance require separate review. SEC R54 explicitly admits later revisions and non-equivalence to weekly ICI data.
- Related test paths mapped: tests/breadth-r7-pit-backtest.test.mjs, tests/dollar-r21-pit-backtest.test.mjs, tests/dollar-r22-pit-backtest.test.mjs, tests/dollar-r23-pit-backtest.test.mjs, tests/dollar-r24-pit-backtest.test.mjs, tests/fund-flow-sec-raw-backfill.test.mjs, tests/market-score-sec-fund-flow-r1-provider.test.mjs, tests/market-score-sec-fund-flow-r1-wiring.test.mjs, tests/pc-monthly-one-year-backfill.test.mjs, tests/pc-one-year-backfill.test.mjs, tests/sec-fund-flow-current-xlsx.test.mjs. Filename mapping only; tests executed 0.
- Selective static review, not full dependency/security audit. No PC/SQLite/provider/D1/CI execution, production changes or global executable skill promotion.

## Inventory
- Product 1155; Controller 292; total 1447; MJS 1431/3485 (41.06%); remaining 2054; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch311, next eight unregistered Product MJS.
