# Batch405 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. All eight long suites selectively reviewed via imports and assertion excerpts.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| r4-published-current-method-provenance-28.test.mjs | f3c8287980a5e82715983a4b567062cdd47eedec | Exact published timestamp and score identity for method attribution; unknown historical versions preserved. |
| r4-rate-sentiment-stored-display-61.test.mjs | d3dcc63f5887c380004bdb792971f49177150d89 | Research versus production model separation, stored score/window consistency and exact freshness boundary. |
| r4-recession-stored-display-42.test.mjs | 10f0874d65736a292d5b0d992aec2dbeed3efc1f | PIT and methodology admission, duplicate conflict exclusion, verified score and explicitly unverified retained tail. |
| r4-score-card-chart-consistency-35.test.mjs | 418bf8ef4d27a9018e4493f9870777ab3fa2fec6 | Card/chart endpoint parity, publication cutoff, identical replay suppression and domain-specific transform isolation. |
| r4-single-input-refresh-regression.test.mjs | d30b251f0259df5961c92ed2db6452e72cc31272 | Selective input merge with independent stored timestamps, same-date correction acceptance and stale input exclusion. |
| r4-six-period-responsive-chart-69.test.mjs | 6ac73e622b78627055af9a3ee28c4d641649a854 | Six-period verified history selection, native domain scores, real boundary dates and finite geometry. |
| r4-stored-input-score-archive-integration.test.mjs | f281a3a0c12f8b57aac1aad466d17c6484e98953 | Fixture collector-to-stored-input-to-score-to-archive integration, independent timestamps and bounded invocation accounting. |
| r4-supply-r10-stored-display-48.test.mjs | 0a2114010c7914209de29183c4acdbe7dd2ee8a9 | Approved factor and input coverage, complete monthly history, conflict rejection and independent verified headline. |

## Reuse and authority boundaries
- Candidates: exact publication identity, research isolation, explicit retained history status, card/chart parity, selective input merge, independent freshness clocks, archive integration and complete monthly coverage.
- Model identifiers, score transformations, freshness thresholds and factor counts remain dedicated contracts. Fixture assertions do not certify live operation. No live API, PC/database access, browser, credentials or operational change. Tests executed 0. Unread assertions and dependencies not certified.

## Inventory
- Product 1915; Controller 292; total 2207; MJS 2191/3485 (62.87%); remaining 1294; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch406, next eight unregistered Product MJS.
