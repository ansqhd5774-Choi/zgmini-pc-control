# #6869 Batch585 — scheduler, backfill and stored API contracts

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B581–584 cumulative 29 distinct API paths reconciled; eight new source bodies retrieved and fixed SHA matches 8/8. Returned bodies reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| app/api/internal/kfg-v2-canary/route.ts | 3b0a9fa82a5ea25864ec8b03493a7c9736ab1429 | temporary canary adapter, injected authentication and component reader; retirement conditional on validation evidence |
| app/api/internal/kfg-v2-daily-update/route.ts | 7854a7cc7f626f1b600a975f2298d2369f84c1a6 | authenticated mutation-capable scheduler, required component history and requestCap=1 input, explicit NO_OP |
| app/api/internal/kfg-v2-postcheck/route.ts | 66e347f5e8bef7d0a6c273bea3d95afc3d6f61bf | stored-data postcheck adapter with deferred binding validation |
| app/api/internal/kfg-v2-snapshot-backfill/route.ts | eac5dcfebb366a43daacc645956e931837b9e23d | owner-only bounded one-year backfill, lease acquisition and finally release; mutation-capable |
| app/api/internal/korea-rev7-refresh/route.ts | 444b94d735d7fd28628eec8dde6b2931e80ea8ec | owner-admitted domain refresh |
| app/api/internal/market-refresh/route.ts | 5e8adff68c7434f38d4a976ea502d03e74fe9c59 | owner-admitted job delegation; validate callee job allowlist and defaults before reuse |
| app/api/iran-progress/route.ts | c59f3d0b3c8b1f1f122257b07705923319dd5883 | stored public reader delegation |
| app/api/korea-research-v2/route.ts | 5bf34945f2326ba88881bd78c947cbe69d7d0caf | public research summary via shared postcheck handler; explicit public access mode, POST denied, historical/current eligibility distinct |

Reuse candidates: prerequisite checks with NO_OP, bounded request budget, lease/finally pattern, lazy dependency initialization and explicit public/private handler modes. Preserve current authorization, fixed data scope and separation between research eligibility and publication permission. Review candidates: malformed JSON swallowed before mutation defaults in backfill and market-refresh; verify lease ownership/fencing/release semantics in actual callee, stable result/error status and request-cap enforcement. Direct bearer equality is not evidence of timing-safe verification. Temporary route labels do not prove safe retirement; verify consumers and evidence before any decision. No confirmed runtime incident, endpoint invocation, secret retrieval, mutation, operational change or test execution.

API TS evidence 37/57; remaining 20. Expanded fixed-scope evidence 3665/3914 (93.64%), remaining 249 (TS 20, TSX 220, SQL 9). MJS/shell 3561/3561 unchanged. Next B586: reconcile B581–585 API paths, inspect next eight remaining public API contracts. Overall six-workstream project not certified complete.
