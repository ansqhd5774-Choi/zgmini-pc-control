# #6869 Batch583 — eight API contracts and cumulative deduplication

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B581/B582 cumulative 13 distinct API paths reconciled against tree; eight new source bodies fetched, SHA matches 8/8. Selected excerpts reviewed; no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| app/api/fear-greed/dow/route.ts | c9edb01a9e306aa29d4f97292ff0233d48f652a2 | stored preferred ETF score adapter; READY maps to HTTP 200, otherwise 503 |
| app/api/fear-greed/nasdaq/route.ts | d5b4e9c09c981d3eb329f1af2bc193df905757c7 | same response pattern, distinct domain projection |
| app/api/fear-greed/observations/route.ts | 512c27ff1665e26d164ed7bec553b408ac21cb8d | stored archive reader, period/date validation, bounded query and fallback, integrity checks; excerpt review |
| app/api/fear-greed/route.ts | af6210e567e320f1306e9a68d713c70c1f3c4d2b | fixed public stored-feed reader |
| app/api/fear-greed/russell/route.ts | 705f85b8b37c26348f49839c86857e6c8c91b9a1 | same ETF response pattern, distinct domain projection |
| app/api/inflation-detail/route.ts | 3dc2ccb71d852aff83e1b1bd9916db01199d6780 | fixed stored public projection reader |
| app/api/internal/b1-r3-history-import/route.ts | df34241f6c624272961f5038474fb5d7acb1d5f2 | restricted authenticated history ingestion; mutation-capable, declared body-size admission and JSON/error handling |
| app/api/internal/c1-r3-refresh/route.ts | b5db89cabe3239982c6e6abce3d0afc5bd19f89d | restricted scheduler handler delegation, rejects GET; callee authorization remains authoritative |

Reuse candidates: fixed stored-response status/header contract, calendar round-trip validation, bounded stored-history selection, separate ingress validation and domain handler. Three ETF route wrappers are structurally similar; preserve distinct keys, projection methods and domain identity, reuse existing reader before extracting anything. Review candidates: actual streamed/body-byte bound rather than relying only on Content-Length, explicit period allowlist own-key validation, stable sanitized error codes rather than forwarding arbitrary exception message, and verify authentication primitive and callee boundaries before generalization. Static findings only, not confirmed incidents. No secret read, endpoint call, database mutation, scheduler change or test execution.

API TS evidence 21/57; remaining 36. Expanded fixed-scope evidence 3649/3914 (93.23%), remaining 265 (TS 36, TSX 220, SQL 9). MJS/shell 3561/3561 unchanged. Next B584: reconcile cumulative B581–583 API paths and inspect next eight internal API contracts. Six design workstreams remain separate; overall project not certified complete.
