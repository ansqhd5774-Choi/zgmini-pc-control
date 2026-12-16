# #6869 Batch576 — Worker runtime and projection entrypoints

Fixed Product source 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. Eight new TS bodies retrieved, fixed SHA matches 8/8, selected imports/exports/functions reviewed. No overlap with four historical TS/TSX records or Batch575 hooks/lib.

| Path | SHA | Static classification |
|---|---|---|
| worker/candidate-env-2db.ts | fd1184b97c7afd4e6113b1d0e3b0729a70127338 | dual-database read-only environment adapter; preserve existing guard |
| worker/candidate-env.ts | 008e74afcc00bde5a5f7d20b90f9af8d7e0691c0 | single-environment read-only adapter; separate binding contract |
| worker/candidate-prerender-r7.ts | 516a37a8dde1629311bda6be3d5fd12be5c8ff09 | candidate prerender entrypoint using guarded Worker and typed context |
| worker/candidate-r52.ts | d2af33c6afff090fbe8dbc39b418c12972aa39af | domain-specific guarded HTTP dispatcher, community boundary and projection routing; not general execution |
| worker/feed-collectors/fear-greed.ts | 91526423bd82682cfadff66939392a9f768a00a6 | CNN-specific collector using stored response/parser; provider policy and store effects remain specific |
| worker/index.ts | 590b02152f9739bdfe18782c9835eae2ce0d8fc9 | production Worker orchestration and refresh entry; restricted, not reusable operation itself |
| worker/market-data-feed.ts | c77a48618880957bb7667e9fd06cab6780cf27d8 | provider-specific feed, chart and scoring transformations; pure helper candidates require semantics/edge-case checks |
| worker/projection-builders.ts | d07c02ece72c83510792bb20191389489b3f4e98 | frozen domain builder registry; references nine domain builders, not independent execution authority |

Reuse candidates: typed read-only environment adapters, fixed dispatch registry pattern, stored-data parser separation, pure numeric/time-series transforms. Do not merge single/dual binding guards, bypass community isolation, turn production Worker entrypoints into generic operations, or infer safe execution from read-only naming. Existing MJS implementation contracts remain authoritative; no new runner, gate, or duplicate executor. Selected source excerpts do not prove runtime effects. Tests executed 0, operational changes 0.

Worker TS evidence 11/18 (3 historical + 8 new), remaining 7. Expanded scope 3593/3914 (91.80%), remaining 321 (TS 92, TSX 220, SQL 9). Fixed MJS/shell scope 3561/3561 unchanged. Next B577: seven remaining Worker TS and one build helper, then remaining config/evidence criteria. Overall project completion not certified.
