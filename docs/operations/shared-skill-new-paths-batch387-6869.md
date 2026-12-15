# Batch387 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Five longer suites selectively reviewed (B1-R3, R2 parallel, R2 storage, R2 store-only, R74 bridge).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-score-breadth-b1-r3.test.mjs | 4ab97d5091076f002845b9c8762b6d7e9ea1f04f | Transactional SQLite adapter, exact universe and catalogue coverage, retired provider zero-call contract, stored-only calculation and history test names. |
| market-score-breadth-b1-r4.test.mjs | 3b0b37fb735ba23e8cd66bb983281503dcb5e76a | Gap-reset EMA, actual stored-source attribution, provider-free reader and stable public projection IDs. |
| market-score-breadth-b1-r5.test.mjs | 0946f492c1ec65c20e520194a721ff29d03e0968 | Gap-aware final EMA with invalid/duplicate date rejection, raw-factor retention, numeric continuity and score/trend alignment. |
| market-score-breadth-r2-parallel-r2.test.mjs | ad19affdafacbd6b7e7252887fef88cad5bda9c2 | Duplicate-success suppression and isolated stored projection, retired collection exclusion and zero provider calls in test names. |
| market-score-breadth-r2-storage-r2.test.mjs | 5feb47672072ee5d647450f5b43fe326e65848c6 | Transactional current/history adapter, unchanged-row deduplication, period/entity isolation and prior universe preservation test names. |
| market-score-breadth-r2-storeonly-r2.test.mjs | 3c3486d6e480250a74d332e5bcd6476a509f598d | Synthetic multi-provider fixtures, store-only collection, normalized replay/noop and partial omission preservation test names. |
| market-score-breadth-r74-bridge.test.mjs | c8000a99b48d4ff9c1bee46024a4f6474bc3888e | Stable score/raw/unit/date fields, isolated domain failure, no reweight, other-domain preservation and zero handling test names. |
| market-score-breadth-top4.test.mjs | 5ede64e59a7d408a3a3919e16f88da5b89be22f6 | Explicit unknown factors, valid raw ratio bounds, zero preservation and no fabricated normalized scores. |

## Reuse and authority boundaries
- Candidates: gap-aware smoothing, numeric continuity, stored-only projection, successful-run deduplication, transactional current/history storage, stable observation identity, partial-input preservation and honest missing/zero representation.
- Historical provider contracts, retirement rules, model weights, EMA periods and factor identifiers remain domain-specific; these tests do not authorize live access, publication, formula changes or revival of retired providers. Synthetic values are not current market data. No credentials accessed.
- Five longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, operational changes or global skill promotion.

## Inventory
- Product 1771; Controller 292; total 2063; MJS 2047/3485 (58.74%); remaining 1438; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch388, next eight unregistered Product MJS.
