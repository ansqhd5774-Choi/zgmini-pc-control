# #6869 Batch586 — public market and news API contracts

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B581–585 cumulative 37 distinct API paths reconciled; eight new source bodies retrieved, fixed SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| app/api/market-breadth-r2-history/route.ts | 6a9e63ef8184546cc854303659f3096ca953e3f8 | fixed US paid-history reader, explicit market admission, no retired-source fallback |
| app/api/market-breadth/history/route.ts | 42f16195d220fc4601f00b698c099f315d1db05b | bounded stored daily history, parameterized query and verified-record selection |
| app/api/market-breadth/route.ts | 6c569765d46621d780181ae29b2a63e55d03bb0c | phase-specific stored reads, explicit core binding selection and provisional timestamp checks; excerpt review |
| app/api/market-data/route.ts | b4ffee35f8b1f7fd8ba9704f53ed197fec8c6667 | fixed public feed reader |
| app/api/market-score/observations/route.ts | c806c4c73d7941e32918c4598ee48569814504e1 | own-key period admission, as-of validation, retired-source masking and paid-history lineage contract; excerpt review |
| app/api/market-score/route.ts | d50a670a99d87cb0d5e9082516d6b34b43ffd0d9 | existing stored market response adapter, no producer launch declared |
| app/api/outbreak-news/iran/analysis-r1/route.ts | f8261d0c89130b6c85e679064338a27fb006f245 | separate stored analysis reader, fixed domain adapter |
| app/api/outbreak-news/iran/r41/route.ts | 4a8d008691a27d81a291c4c5475aaaab7e5509a1 | stored metadata reader; migration-dependent fail-closed contract declared, no legacy writer fallback |

Reuse candidates: fixed enum/own-key admission, bounded parameterized history retrieval, date round-trip and publication-time validation, explicit stored-response failure mapping. B583 period allowlist review candidate has an existing own-key pattern in market-score/observations; prefer reuse after contract comparison, not a new parallel validator. Preserve data-use rights, paid/free provenance, phase-specific contracts, separate DB bindings, and no fallback across retired sources. No generic provider collection or migration authorization inferred. Static source declarations are not proof of live behavior; larger routes reviewed by excerpt only. No endpoint invocation, DB changes, tests or operational changes.

API TS evidence 45/57; remaining 12. Expanded fixed-scope evidence 3673/3914 (93.84%), remaining 241 (TS 12, TSX 220, SQL 9). MJS/shell 3561/3561 unchanged. Next B587: reconcile B581–586 paths, inspect remaining 12 API contracts, split batches if necessary. Six design workstreams remain separate; overall project not certified complete.
