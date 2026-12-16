# #6869 Batch588 — SQL migration reference contracts

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. All nine SQL source bodies retrieved, fixed SHA matches 9/9. Eight short files reviewed and large C1 migration reviewed by excerpt and full-body statement/tuple-line scan. No SQL execution.

| Path | Fixed SHA | Static classification |
|---|---|---|
| db/migrations/iran-news-r41/0001_article_metadata.sql | bbea59a37b519357898d0bd87e9713a35eb03c3e | candidate isolated metadata schema, explicit backup/access/cutover prerequisites, source allowlist and uniqueness |
| docs/community-chat-migrations/0001_init.sql | d48e269ce1e5b4da308d7e2200ed84c895ede3d7 | isolated DB_COMMUNITY proposal only; message, rate-limit and report schemas |
| drizzle/0000_stormy_miek.sql | 3d8314d9a37890e17f6da92124090e6e568e5f05 | user-scoped favorites schema and composite uniqueness |
| drizzle/0001_kfg_v2_research.sql | 7d603c16db69ae101faabd0d8787bc3162030e83 | research market dates/rows/factors/progress, coverage constraints and lease fields |
| drizzle/0002_kfg_v2_incremental_read.sql | 2bccea77637ae1c332e0f51336447c97b2e08097 | incremental-read index; potential redundancy with existing composite primary key to verify via query plan |
| drizzle/0003_kfg_v2_snapshots.sql | 1a1e7d01f271a333b2ee37c2b8e0400b1786da2b | snapshot provenance and point-in-time/vintage flags |
| drizzle/0004_kfg_v2_components.sql | a9efa5246a2cc86394910dd72dc40720b02cb314 | domain component-history schema and date index |
| drizzle/0005_kfg_rev7_foundation.sql | e1afc7b2437bed84dcb9ab31ec011bfefb4eb764 | distinct KOSPI methodology schema, provenance and backfill progress; not interchangeable with V2 |
| drizzle/0006_c1_r3_foundation.sql | 42abf299b27ebaf6acd530cd599182a3cf22dfb7 | schema/index plus 16 INSERT OR REPLACE statements, 1520 tuple lines; data mutation, not merely schema or read-only reference |

Reuse design candidates: composite-key uniqueness, explicit domain checks, provenance fields, progress/lease schema, bounded query indexing. Preserve database isolation and migration approval; schema presence does not prove active installation or lease ownership semantics. Review candidates: date shape vs actual calendar validity, redundant indexes only after query-plan evidence, replacement effects and pre/post reconciliation for seeded data. Do not generalize domain migrations into arbitrary SQL execution. No confirmed incident, no database connection, SQL execution, deployment or tests.

SQL evidence 9/9. Expanded fixed-scope evidence 3694/3914 (94.38%), remaining 220 TSX. TS 111/111 and MJS/shell 3561/3561 unchanged. Next B589: TSX shared-component candidates, keeping UI reference assets separate from operational skills, and six-workstream design reconciliation. Overall project completion not certified.
