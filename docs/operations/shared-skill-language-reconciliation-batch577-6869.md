# #6869 Batch577 — Worker TS completion and build helper

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. Eight new source bodies retrieved; fixed SHA matches 8/8; selected imports, exports and function declarations reviewed. No overlap with Batch575/576 or historical records.

| Path | Fixed SHA | Static classification |
|---|---|---|
| worker/projection-builders/creditRisk.ts | 7f6e57240f111cfae0f38bf4b3a039c3ec1e4861 | domain projection, finite/date validation, as-of row selection, stored-history integration |
| worker/projection-builders/earningsRecession.ts | cb9eabb96ba689fcd44092e37a726bacd275014e | domain source-period/as-of reconstruction and release validation; semantics must remain distinct |
| worker/projection-builders/liquidityCrisis.ts | 64aa93fc56868323a02615c43c00f11df3dc4a65 | domain projection, finite/date checks, latest-row and unit transformations |
| worker/projection-builders/supplyShock.ts | 32f51f8ac3a819d1e91db703f82deca9183d6702 | domain projection; explicit READY/PARTIAL, finite and date checks |
| worker/projection-queue-r52.ts | b954e178d8145f18ae4f399141d473ffd12fa651 | existing queue orchestration with source-success and checkpoint contracts; not generic executor |
| worker/public-feed-collectors.ts | 3a523406e0615c625c53597a2317bc80b976e59d | fixed feed registry/delegation and per-run feed limit option |
| worker/runtime-contracts.d.ts | 1c073fcc7d20a8c4e4da66224dd406c9539a0aab | typed environment, projection jobs, result and observation provenance; declaration not runtime validator |
| build/sites-vite-plugin.ts | 26563fdd77ff1027eeb08917d15d733da79a560a | build plugin with filesystem operations; effect boundary must be reviewed before reuse |

Reuse candidates: finite-value checking, validated as-of selection, typed provenance metadata, bounded feed dispatch and checkpoint-based orchestration patterns. Repeated finite/date checks across four projection builders are a consolidation candidate, not proven semantic equivalence: regex-only date shape and stricter calendar/source-period validation differ. Preserve domain scoring, units, READY/PARTIAL and release provenance; do not equate type declarations with runtime validation or source success with publication success. No production code, queue, deployment, runtime configuration or permissions changed. Tests executed 0.

Worker TS evidence 18/18 (3 historical + 15 new across B576/577). Expanded fixed-scope evidence 3601/3914 (92.00%), remaining 313 (TS 84, TSX 220, SQL 9). MJS/shell evidence 3561/3561 unchanged. Next B578: remaining six build/config/other TS plus two type declarations, followed by evidence/design criteria reconciliation. Overall project not certified complete.
