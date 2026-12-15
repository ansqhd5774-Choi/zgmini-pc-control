# Batch400 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. All eight suites selectively reviewed via imports and assertion excerpts; full bodies not certified.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| phase1-kosis-prd-shape.test.mjs | c0c637a19250914b7b80d1b9b9f14d5001d6dd9d | Explicit array/singleton shape recognition, API error precedence, bounded schema diagnostics and no unverified wrapper guessing. |
| phase1-kosis-row-validation.test.mjs | 7a89876da2f900d058f511851d9cf18459633be5 | Pre-dedup acceptance accounting, dimension/date/value rejection taxonomy, empty versus zero-valid distinction and redacted previews. |
| phase1-kosis-unit-nullable.test.mjs | 4ecf8c3532dbf70c84a96901cbaa13748e95f8aa | Scoped nullable unit metadata, independent numeric/date/dimension validation, no inferred unit and conflict preservation. |
| phase2-bok-research.test.mjs | 7fc48b8b17f46b772e8eb26ef01dedac6ee9ea0a | Exact instrument identity, FX quotation and unit matching, metadata-derived candidates and conflicting observation exclusion. |
| phase2-fsc-scoped.test.mjs | 2e14f535c7d29a13acb00533a245e6ecd01fe7ba | Fixed warmup and source boundary, tied ranks, missing-slot preservation, duplicate handling and cutoff invariance. |
| phase2-korea-analysis.test.mjs | 44ffa804eda0aed46b0211122a65749d74cb179f | Nonmutating chronological normalization, explicit missing/conflicts, distribution statistics, baseline-preserving returns and rank correlation. |
| phase2-korea-history.test.mjs | 34f3a9eb19b731c8c933261367b94e723a0de599 | Fixed-host bounded pagination, repeated-page and changing-total detection, explicit partial result and missing-key denial. |
| phase2-methodology.test.mjs | 750c3e81eb145114efe2ce6964de0f88185e2ccb | Look-ahead-free rolling windows, exact warmup, tied percentile, zero-variance rejection, nonmutating winsorization and aligned blend. |

## Reuse and authority boundaries
- Candidates: explicit schema dispatch, row rejection accounting, scoped nullable metadata, instrument identity validation, cutoff-safe rolling windows, statistical normalization, bounded pagination and nonmutating methodology checks.
- Nullable units are provider-specific and do not authorize inferred units or cross-series comparability. Instrument mappings, warmup lengths, score weights and provider quotas remain dedicated contracts. Synthetic fixtures do not certify official data or live execution. No live API, PC/database access, browser, credential access or operational change. Tests executed 0. Unread assertions and dependencies not certified.

## Inventory
- Product 1875; Controller 292; total 2167; MJS 2151/3485 (61.72%); remaining 1334; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch401, next eight unregistered Product MJS.
