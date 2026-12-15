# Batch378 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Four longer files selectively reviewed using source excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| korea-research-v2.test.mjs | cae2c7a23f88a4cc8fa7b60cbf3a2e35c67b513c | Factor-specific warmup, exact-date joins, fixed weights and historical invariance; readiness test names; selective review. |
| korea-rev7-backfill.test.mjs | 9edc352edae454e556a72b967240b802254a1247 | Calendar boundary traversal and bounded store fixture; resume, empty-date counting and lease release/fencing test names; selective review. |
| korea-rev7-display-day-r4.test.mjs | 3bdc3ad8caba411699bd2d4597fed6d9d28b1191 | Strict Gregorian date parsing, published-day ceiling, immutable sorted history and zero preservation; public score/null parity test names; selective review. |
| korea-rev7-engine.test.mjs | e44e85022a0003fa5dba181dbb4a8b186448568d | Exact seven-factor normalization gate, no missing-factor reweighting, intraday high/low source semantics. |
| korea-rev7-external-scheduler.test.mjs | b47f432ede8a8926d54534efaae14d52f192b0cf | Authorization before collection, bounded resumable refresh, no-store response, distinguish accepted running from completion. |
| korea-rev7-provider.test.mjs | 79c51a30e97c92ba1cbaa64e03c0f474a41d5be9 | Exact primary-series and product selection, mock request accounting, early non-trading-day exit. |
| korea-rev7-public-date-guard-r4-37.test.mjs | f16d3ca6e0432fa61ae7b8bb3447decad6655c90 | Stored public reader excludes impossible/future dates, consistent displayed score endpoint and KST day boundary. |
| korea-rev7-refresh.test.mjs | 1e7e43337f4d092b7bf1bf8b8d053f7da1ae3e20 | Separate raw persistence and calculation, safe failure reporting, lease release; stored-input recovery and bounded catch-up test names; selective review. |

## Reuse and authority boundaries
- Candidates: strict calendar parsing, published-date ceiling, independent warmup gates, immutable history, authorization before effects, honest running/completion distinction, bounded collection and separate persistence/calculation.
- Domain factor weights, normalization windows, source selections and request counts are not global defaults. Mock provider rows and scheduler fixtures are not live data or operational evidence. No scheduler activation or change is authorized by this inventory. A running response or stored raw date is not proof of score completion; missing public values must not be replaced with private values.
- Four longer suites selectively reviewed; unread bodies not certified. Test names alone do not prove lease fencing, recovery or runtime parity. No actual credentials inspected or copied.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1699; Controller 292; total 1991; MJS 1975/3485 (56.67%); remaining 1510; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch379, next eight unregistered Product MJS.
