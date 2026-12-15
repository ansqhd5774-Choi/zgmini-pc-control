# Batch420 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two Contents reads matched complete text and Blob SHA 8/8; fixed tree Blob SHA matched 8/8. Five shorter sources reviewed in full; three longer sources reviewed through selected declarations and assertions.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| us-breadth-ui-provisional-r22.test.mjs | b8a8f9923d02ee004310643545d134f7491c289f | Current-only provisional source isolation, NY session validation, explicit unobserved share and display-only expansion. |
| us-breadth-ui-r2-current.test.mjs | 8cf0af29bb6896847b0e6ab5c7d3834ee75ccc0c | Dedicated paid current/history routing and invalid live-state clearing without historical fallback. |
| us-breadth-zero-observed-ui-r4-38.test.mjs | 8a104e76c3bd2ae2c8952135095298606d4bf5f3 | Zero observed versus genuine zero distinction, source/freshness checks and NY midnight rollover. |
| us-market-inspection-r1.test.mjs | 1d3c804edbdd23d5c6cf3d077fac899b20c97e79 | Exact date indexing, intraday tooltip priority, scheduled-session fallback on holidays only, no lookahead or stale substitution. |
| us-marketparquet-paid-r2-adapter.test.mjs | 2b052023ba153d75eb3342af53f49ed837d292a3 | Source receipt admission, adjacent-session requirement, explicit model-specific imputation quality and private/public separation. |
| usa-fear-greed-change-only-r10.test.mjs | 44bd6df840e9db6dfbcd071f5af36334e84d53e8 | Change-only observation persistence based on source timestamp, value and calculation signature. |
| validated-pipeline-recovery.test.mjs | 2a1e1295278e13c4d11360ff2f658b84b27b91de | Invalid-input rejection before clock mutation, transactional rollback, expiry/recovery and independent output failure isolation. |
| w01-inflation-r2-current-asof-trend-r1.test.mjs | 9b3a2b7a4b96872352e7781547640ad0e255218c | Actual as-of terminal date, unique month-end history, leap/year boundaries and missing PIT suppression. |

## Reuse and authority boundaries
- Candidates: source-specific UI admission, zero-versus-missing distinction, calendar-bound historical inspection, receipt validation, change-only persistence, atomic rollback and independent recovery, actual evaluation-date trend construction.
- Exact market calendars, price modes, imputation policy, source rights, freshness thresholds and publication permissions remain dedicated contracts. Model-specific missing-as-flat is not a general missing-data rule. Static inspection only; no tests, database writes, provider calls or operational changes. Unread assertions and dependencies not certified.

## Inventory
- Product 2035; Controller 292; total 2327; MJS 2311/3485 (66.31%); remaining 1174; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch421, next eight unregistered Product MJS.
