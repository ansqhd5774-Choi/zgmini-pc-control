# Batch307 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| alpaca-incremental.mjs | 695d228c03d0b4401884f64ada8273ab53342f7d | Retired collector: immediate EXCLUDED_BY_USER return, zero requests; unreachable legacy quota, credential, atomic checkpoint and pagination logic must not be reactivated. |
| analyze-breadth-r8-readonly.mjs | c37c2fb49bae0abdfd0f7e289422740743d4aaf3 | PIT membership gate, merged local price series and RSP/SPY fallback; explicit readOnly SQLite and query_only, stdout report; incomplete components not reweighted. |
| analyze-composite-sensitivity.mjs | 1e4d6fdd98bb71df32efedda2eef54daace3b839 | Pure affine amplification/clipping, band occupancy and distribution comparisons; wrapper writes local JSON via save. No new predictive information. |
| analyze-dollar-external-features.mjs | fe0bc5402f536feb6a5e9ae17da1e52957369d65 | External PIT sample feature extraction and benchmark correlation; independent-sample flag and minimum counts, prior-vintage filtering; local report write. |
| analyze-dollar-r23-features.mjs | 48314121dbcea527f6daa468247767bbb6bcc31c | PIT prior-day cutoff and history-mode guards, chronological train/holdout and direction stability; local report write, no formula or weight selection. |
| analyze-dollar-r24-redundancy.mjs | 6dd2ac6aa08caae9078e0a04aa4a0610fe5514f8 | Paired finite correlation by date, null for insufficient or constant sample, design/external redundancy threshold; local report write. |
| analyze-market-improvement-readiness.mjs | 19c0f3aa5093bba42fc0807e2934353c54d1ce5d | Stored macro/supply/fund-flow readiness, breadth SQL coverage thresholds and explicit missing equity/bond split; local report write. |
| analyze-market-shadow-r1.mjs | 4d271d3ea2098ab1e566c4be3dbb100f60b56e99 | Stored inflation/dollar/commodity candidate builders vs production baseline, null-safe deltas; local report write, no promotion. |

## Reuse and authority boundaries
- Reusable candidates: pure bounded score transformation, date-aligned finite correlation, chronological holdout, explicit missing-data readiness, null-safe shadow comparison, read-only SQLite adapter. Statistical association is not causal or investment-performance proof; PIT flags alone do not independently validate upstream lineage.
- Alpaca collector is retired by explicit early return. Its legacy unreachable transport code is not an approved executable skill. No provider called.
- The four dollar/market families using localDatabase (external, R23, R24, readiness, shadow) are not strictly read-only: inspected local-db.mjs creates parent directories, opens writable SQLite and sets WAL/busy timeout. Their wrappers also emit local reports. Breadth R8 explicitly uses readOnly and query_only. Composite sensitivity wrapper saves a local report.
- Related test paths identified in pinned tree: tests/breadth-r8-shadow.test.mjs, tests/breadth-r8-shadow-r2.test.mjs, tests/composite-sensitivity-analysis.test.mjs, tests/dollar-external-feature-diagnostic.test.mjs, tests/dollar-r23-feature-diagnostic.test.mjs, tests/dollar-r24-redundancy-diagnostic.test.mjs, tests/market-improvement-readiness-r1.test.mjs, tests/market-shadow-r1.test.mjs. Path mapping only; test bodies not audited and tests executed 0. No dedicated Alpaca incremental test identified by targeted filename search.
- Static review, not full dependency/security audit or live proof. No PC/SQLite/provider/D1/CI execution or production action; no global executable skill promotion.

## Inventory
- Product 1131; Controller 292; total 1423; MJS 1407/3485 (40.37%); remaining 2078; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch308, next eight unregistered Product MJS.
