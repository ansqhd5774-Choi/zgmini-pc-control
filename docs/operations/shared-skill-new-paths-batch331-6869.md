# Batch331 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| theme-biotech-provisional-d1-r8.mjs | f35bfc91c775c727981783454e11e5137acae6eb | Retired provisional D1 adapter; exported entry calls retirement helper, not a live CAS writer. |
| theme-biotech-provisional-r8.mjs | fab52998b22c91f30bcb839a9e35904b3841d968 | Manifest-bound GMH input and supplied-price calculator; exact verified-byte decoder adapter; MarketParquet storage entrypoints retired. |
| theme-biotech-provisional-r8.test.mjs | b979070cc4d3ff590a62d422481d81c2515dfef4 | Eight historical tests for provisional score, overlap, reader isolation, credential adapters and verified-byte decode; active R8 expectations conflict with retirement. |
| theme-biotech-public-record-r7.mjs | 980b43e3871f686213382f2a54172af5fc282c62 | Pure opt-in public record builder, prior authority flags, candidate lineage, freshness and 252-point projection; licensing uncertainty retained. |
| theme-biotech-r8-auth-bridge-apply.mjs | cb317642f112ef03ea2c9c2be0db3129a796c360 | Historical two-file patch preflight, original/approved-core digest checks, backup and staged replacement; first-run/task switch effects. |
| theme-biotech-r8-auth-bridge-apply.test.mjs | 957686e637ce2660f407f586d2716c15ecb1806e | Two temporary-fixture tests for scoped repeatable patch and rejection of drift/active lock. |
| theme-biotech-r8-parquet-fix-apply.mjs | b97f72ac8e6d1be1e1d996809c54f43d78049ce6 | Historical single-reader patch with prerequisite digest, lock absence checks, backup and staged replacement; retired execution dependency. |
| theme-biotech-r8-parquet-fix-apply.test.mjs | da584247129abf92559b998ef62b8d7997fd1b3e | Two temporary-fixture tests for idempotent one-file patch and rejection of source/bridge drift or active task. |

## Reuse and authority boundaries
- Candidates: verified-byte decoder interfaces, explicit lineage and licensing uncertainty, preflight hash checks, bounded patch scope, backup verification and temporary-fixture rejection tests.
- R8 storage acquisition and D1 writer entrypoints are retired; no revival, patch deployment or scheduler connection. Supplied-input calculations are historical research candidates only. Several historical test expectations invoke now-retired entrypoints; flag contract drift for future authorized test maintenance, not an observed runtime failure.
- R7 record builder preserves explicit unverified commercial/derived licensing and reconciliation flags. Opt-in and prior record claims do not independently establish legal permission, source authenticity or execution authority. Candidate digest argument is not independently recomputed by this builder.
- Historical patch installers perform actual file replacement and may invoke a first run and scheduler switch. A lock-absence check is not exclusive admission; multi-file replacement may partially complete. Backup checks do not establish transactional rollback. Do not reuse operational entrypoints or expose credentials.
- Three test assets, selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1323; Controller 292; total 1615; MJS 1599/3485 (45.88%); remaining 1886; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch332, next eight unregistered Product MJS.
