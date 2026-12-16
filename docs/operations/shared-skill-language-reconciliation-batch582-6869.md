# #6869 Batch582 — eight API contracts

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. Eight new source bodies retrieved; fixed SHA matches 8/8; returned excerpts reviewed. No overlap with Batch581.

| Path | Fixed SHA | Static classification |
|---|---|---|
| app/api/credit-risk-detail/route.ts | 7692c1c1157a0a0ca0f901edaf303fc33ef79894 | fixed stored public projection GET |
| app/api/debt-risk-detail/route.ts | 19ba2121e0ff49999de8d3fa6c0dfaf7b09af9a9 | same shared reader, distinct domain key |
| app/api/earnings-calendar-display/route.ts | 8fa7b9bcc8f7885daa4a3bf0dcb4f1a0b7089652 | stored calendar composition, stored-month-derived key scope, bounded vintage read, optional source failures |
| app/api/earnings-calendar-taxonomy/route.ts | 42713e553b51055211a5f5be273617c3afd00f56 | stored taxonomy reader, explicit cache/no-store distinction and missing result 204 |
| app/api/earnings-recession-detail/route.ts | ff9ed0a2fb89384d02fafaf4a101a93795731953 | fixed stored public projection GET, distinct domain key |
| app/api/earnings-risk-provisional/route.ts | d9b20d86fe1f1c13e6c998d7bb302dce588db18e | published provisional reader; no new calculation declared |
| app/api/employment-r6/observations/route.ts | b93ccddf3860583ba6df5d149236ce39c40a1e1c | stored observation reader, PC writer remains authoritative |
| app/api/favorites/route.ts | 9da9469b9e4dac3ed4bdd64ac5ce5f30d04d602e | user-scoped GET/POST/DELETE with parameterized SQL, type allowlist, length checks, sanitized storage errors; mutation-capable |

Reuse candidates: existing storedProjectionResponse rather than new reader wrappers; fixed key scope, cache semantics for missing data, parameterized user-scoped persistence pattern and sanitized errors. Preserve published/provisional distinctions, existing authentication, calendar cohort separation and domain keys. Improvement candidates: runtime JSON object/type validation before trimming favorites fields, distinguish missing optional calendar sources from failed reads when contract requires, validate actual calendar dates rather than shape alone, verify overall read fanout budget (per-vintage limit does not prove total request bound). These are static review candidates, not confirmed runtime incidents. No API invocation, DB mutation, tests or operational changes.

API TS evidence 13/57, remaining 44. Expanded fixed-scope source evidence 3641/3914 (93.02%), remaining 273 (TS 44, TSX 220, SQL 9). MJS/shell 3561/3561 unchanged. Next B583: reconcile B581 and B582 path records before selecting next API batch; separately reconcile six issue workstreams. Overall project not certified complete.
