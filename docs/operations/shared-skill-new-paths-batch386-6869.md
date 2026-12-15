# Batch386 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Four longer suites selectively reviewed (B1-R1 formula, R3 freshness audit, R3 UI, R3 wiring).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-score-breadth-b1-r1-runtime.test.mjs | f92f98ed5a586463c5a25fb8c89ff7a4f0c2073b | Entitlement and required-input gate before provider call; exactly-once mocked delegation and PARTIAL preservation. |
| market-score-breadth-b1-r1-wiring.test.mjs | abb1360674c332d6d7b1bb307e2dda22186c6de3 | Static wiring assertions for tracked collector and separate public/diagnostic domain contracts. |
| market-score-breadth-b1-r1.test.mjs | 4e95f0878832a3bd1f03bd4879962bda29311124 | Point-in-time membership and weighted formula fixture; coverage, observation-date, duplicate and missing-value rejection test names. |
| market-score-breadth-b1-r3-freshness-audit.test.mjs | 668bc4891845c1df091e395a89ec0523f42777ce | Completed-session freshness with distinct expected/selected dates, early-close/DST, invalid dates and evaluation timestamp test names. |
| market-score-breadth-b1-r3-gap-audit.test.mjs | ee0da4a0c54a8a018b9a8b446fb05d1810a05930 | Internal-session gap detection, deduplication, deterministic ordering, bounded missing-date list with exact total, invalid span rejection. |
| market-score-breadth-b1-r3-store-call-budget-r15q.test.mjs | a8944d41870ca4569927b50217b9b4c2d44e004a | In-memory counted SQLite adapter; bounded network-style call counts and replay idempotence for synthetic 500-row batch. |
| market-score-breadth-b1-r3-ui-r4.test.mjs | 349663a0a9241835b84fcfbc602ff1e0c17fa9ea | Stable indicator IDs and legacy mapping compatibility; stored trend and provider-free reader test names. |
| market-score-breadth-b1-r3-wiring.test.mjs | e9b880bbbf762ddc6df2cbdeca855f5ab0811b80 | Mocked bounded collection and success-run deduplication; retired scheduling and stored-only public read source assertion names. |

## Reuse and authority boundaries
- Candidates: entitlement-aware precondition checks, exactly-once delegation, point-in-time coverage validation, completed-session gap/freshness audits, bounded audit output, counted database adapter, idempotent replay and versioned stable indicator mapping.
- Historical provider entitlement, retired-source references, formula weights, coverage thresholds, session cutoffs and request budgets are domain-specific, not new global defaults or authorization to access providers. Mock call counts are not measured production performance. No credential access or live data retrieval. Synthetic figures are not current market data.
- Four longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, operational changes or global skill promotion.

## Inventory
- Product 1763; Controller 292; total 2055; MJS 2039/3485 (58.51%); remaining 1446; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch387, next eight unregistered Product MJS.
