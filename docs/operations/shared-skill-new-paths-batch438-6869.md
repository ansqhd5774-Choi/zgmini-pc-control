# Batch438 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Four shorter sources reviewed in full; four longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/score-arrow-public.mjs | 38c7af78597507f766ff73b87d1a32e3038388cd | Stored-only GET, version filtering, merged entries and unavailable fallback; duplicate entry keys overwrite without explicit conflict resolution, max timestamp does not certify every entry freshness. |
| worker/stagflation-latest-public.mjs | f42fec698a4462f8bd9cf18da5141e626c77f1c2 | Approved provisional record admission, confirmed observation supersession, stored/source freshness and explicit public projection; delegated validators not independently certified. |
| worker/theme-ai-semiconductor-optional.mjs | bdf9089681e2373ab5e070d8de37eddaa7ebc47e | Selected provenance and source-version predicates, strict calendar date and optional theme eligibility declarations; retired-provider restrictions remain binding. |
| worker/theme-biotech-continuation-r2.mjs | 3e94b1136f5ebc8616d0a5c68cedcf6fe8de59b7 | Selected continuation eligibility, manifest/candidate revision and file-hash shape checks; hash shape alone is not independent file integrity verification. |
| worker/theme-biotech-optional.mjs | 7900e98309fa1bc62701ba1ac9b8be0b0743c74c | Selected source-version/file-hash equality and date/eligibility predicates; actual source rights and delegated checks not certified. |
| worker/theme-biotech-provisional-r1.mjs | 18a2ecc7976d5d3713a4c82c564533c7bbd0ce32 | Explicit retired supplier provisional path; validator always false and adapter returns unchanged base. Historical tombstone only, no restoration. |
| worker/theme-configured-public.mjs | f731f852f00d9c163b271dfa6518a3420abb6d19 | Selected theme ID, display text, source version, ETF admission and monotonic page cursor checks; complete pagination and projection safety not certified. |
| worker/theme-configured-r32-contract.mjs | 8baf815c93543fab255c864f93338ccac76d8278 | Shared Worker/PC pure validation, history fields and order, unique ETFs, score bounds, weight sum and terminal parity; AUM date bounded by record observation date rather than each historical point, requiring separate temporal review. Provisional validator remains false. |

## Reuse and authority boundaries
- Candidates: version-bound stored merges, provisional supersession, source identity and eligibility, monotonic cursor admission and shared pure history/weight validation.
- MarketParquet retirement and supplier rights remain binding. Provisional tombstones must not be restored. Existing theme and financial methodologies, weights, credentials, schedules and storage/publication authority remain unchanged.
- Review candidates: duplicate merged entry keys, per-entry freshness, independent file hash verification and historical point-specific AUM date admission. Static observations are not confirmed production incidents or authorization to change behavior.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2179; Controller 292; total 2471; MJS 2455/3485 (70.44%); remaining 1030; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch439, next eight unregistered Product MJS.
