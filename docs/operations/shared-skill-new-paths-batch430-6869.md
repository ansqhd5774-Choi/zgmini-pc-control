# Batch430 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Four shorter sources reviewed in full; four longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/inflation-pit-backfill.mjs | 2c123c27275df241b658931704bee623bc87630b | Selected series allowlist, bounded response and request budget, initial-release date and duplicate-conflict validation, collection/persistence separation. |
| worker/inflation-pit-reader.mjs | 45c294d4942e6ea6c960e245954ee14577ac3618 | Selected stored-history reader declarations, as-of input checks, DB capability and missing-chunk handling. |
| worker/inflation-r2-collector.mjs | 1061ed308c0e75f11fb27f9d977316c28aef9915 | Store-only collection, DB and credential admission, existing snapshot skip, two bounded PIT batches and explicit partial outcomes. Snapshot skip is not proof of concurrency-safe deduplication. |
| worker/inflation-r2-reader.mjs | 172e3782ef67553d0796d2d6349ea27435398494 | Selected stored analysis and timeline entry points, as-of and requested-date checks, missing chunk and partial result handling. |
| worker/iran-news-analysis-public-r1.mjs | ee9e3780cb905f09aadb6bdeddf01b7e5ee9ebaf | Independent read-only snapshot, GET-only admission, stored/published timestamp equality, delegated validation and pending/unavailable distinction. |
| worker/iran-news-display-public-r1.mjs | 552c753051d6925f45aad9eaefb139c59d1d49f0 | Stored news reader with GET-only admission, explicit pending and failure states, timestamp equality and delegated projection. |
| worker/iran-news-metadata-public-r41.mjs | c5e6c2eceb9b0eb70e77c19d74befdfd12524c1a | Bounded metadata query, explicit public field projection, delegated 14-day visibility and factual source coverage without all-publisher gate. |
| worker/iran-progress-public.mjs | e7e1e874b984d5f93cb94678cc45b440e9c8e7ec | Selected version-specific validator imports and stored public response entry points; detailed routing and validation effectiveness not certified. |

## Reuse and authority boundaries
- Candidates: bounded initial-release collection, stored history admission, snapshot existence checks, as-of date boundaries, independent read-only public snapshots, publication timestamp consistency, minimal metadata projection and explicit pending/unavailable states.
- Existing inflation methodology, PIT and release-date semantics, provider and news-source rights, data visibility, score computation and publication authority remain unchanged. Snapshot existence checks do not certify concurrency-safe deduplication; delegated validators and unread dependencies require separate review.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Inventory does not authorize operational execution.

## Inventory
- Product 2115; Controller 292; total 2407; MJS 2391/3485 (68.61%); remaining 1094; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch431, next eight unregistered Product MJS.
