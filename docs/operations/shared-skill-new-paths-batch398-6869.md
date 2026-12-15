# Batch398 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Four longer suites selectively reviewed; four shorter sources reviewed in full.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| p0-fred-transport.test.mjs | 65b6abac7d73484dc78b9203d4d58e759c204716 | Runtime admission, host versus endpoint versus egress failure classification, bounded body and timeout, manual redirect, sanitized evidence. |
| p0-pce-wti.test.mjs | 647950a7144a958a30bd91582807c5acd3e9afcb | Native raw frequency and units, exact monthly YoY inputs, daily valid observation dates, missing and zero handling. |
| p0-production-fred-probe.test.mjs | fea693545fe6f887a68ea94aca9e4e4e45113e52 | Production-only transport admission and no outbound calls in local/test/unknown contexts. |
| p0-runtime-signals.test.mjs | 0bc4fa014d72ad961d014e35767a44dfec6ee81d | Independent runtime corroboration, negative signal precedence, boolean-only diagnostics with upstream disabled. |
| p0-unrate-required-window.test.mjs | b625e813ac7abca39851aacac5c73fb89951cfa9 | Exact prior calendar month, year boundary, minimum valid history and metric-specific gap policy. |
| pc-monthly-one-year-backfill.test.mjs | 6bcd5ed8a285e039411ff9c2085c5ca63790f9cd | Targeted store-only backfill source assertions, quota enforcement and checkpoint evidence. |
| pc-one-year-backfill.test.mjs | 447375361f9897d5501a53df3b990b765d8ffe73 | Calendar month-end/leap-year clamping, bounded quarterly anchors and local-only quota-guarded backfill. |
| pc-writer-employment-r6-candidate-locator.test.mjs | 3bbc230915776dd40b83ef0a944abe8b4aa0cfa6 | Read-only approved source discovery, bounded verified launcher chain, cycle/ambiguity denial, SHA and dirty checkout guards. |

## Reuse and authority boundaries
- Candidates: independent runtime signals, bounded transport diagnostics, exact calendar inputs, month-end clamping, store-only backfill, verified launcher-chain discovery and cycle rejection.
- Production admission tests are not authorization to execute; provider-specific limits, dates, source paths and task markers are not universal defaults. Static assertions do not prove live execution. No provider calls, PC reads, launcher execution, credential access, browser or operational change. Tests executed 0. Unread assertions and dependencies not certified.

## Inventory
- Product 1859; Controller 292; total 2151; MJS 2135/3485 (61.26%); remaining 1350; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch399, next eight unregistered Product MJS.
