# #6869 Shared skill survey — Batch173

Source repository: ansqhd5774-Choi/zgmini
Source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`
Previous ledger HEAD: `f79b04e618a743043541170ddadfcd165dc36c89`

98/98 prior index/ledger checks completed. 22 tree paths, 4 previously known exclusions, 18 candidates, 1 duplicate (employment-r6-contract.mjs, B168), 17 new full-source reviews. Feature-engine source obtained via operator read-only CLI with matching blob; remaining sources reviewed via GitHub. Static survey only; no runtime reproduction or operational changes. Findings are candidates, not confirmed incidents. #7109 remains independently owned and untouched.

| Path | Blob SHA | Reusable pattern | Improvement candidate |
|---|---|---|---|
| lib/market-score/employment-r6-claims-pit-recovery.mjs | f29a3677c9ba592c78cf3d56ac63c1cb40b830dc | Read-only PIT reconciliation; complete state weeks; conflict HOLD | Recorded-at cutoff and metadata parity |
| lib/market-score/employment-r6-collector.mjs | b6543d232c216149d699ede8849a572262ea29a2 | Scope evidence, leases, budgets, raw-first storage | Partial write accounting, concurrent budget reservation |
| lib/market-score/employment-r6-dependency-map.mjs | e95997ef8b74307b82a32128f843de1ba24be456 | Series-feature-family dependency graph | Unknown IDs and mapping drift |
| lib/market-score/employment-r6-dol-advance-pdf-candidate.mjs | 21c92eb4a5ee02ea4f4926c44e03dabfa6b87b76 | Bounded PDF parsing and byte hash | Redirect and fallback allocation bounds |
| lib/market-score/employment-r6-dol-eta538-provider.mjs | f28560bf9ee36011fb31e1266d954e81a8dd1f4e | Pinned release scopes, independent source failure | Retrieval timestamp and request accounting |
| lib/market-score/employment-r6-dol-pdf-raw-envelope.mjs | a8b1abd87dd83d0c77c4fe9a373d23d250949a17 | Exact-byte envelope, ordered chunks and reparse | Chunk metadata parity and release instant |
| lib/market-score/employment-r6-dol-release-text.mjs | fe78c1a78b24629981964b757f580ac1a477e4d7 | Four-series parsing and week lag validation | Month case and numeric grammar |
| lib/market-score/employment-r6-feature-engine.mjs | 3a3a2c29c996e7695844480e366d45fd35cdb907 | Missing versus zero, contiguous windows, preindexed states, all-feature scoring | Exact geography sets, duplicate dates, leap-year subYears, required IDs |
| lib/market-score/employment-r6-formula.mjs | 373455351d19be24b7e84eed1da5662d4fc8b5bc | Versioned weights, canonical hashing, percentile tie rule | Null coercion, unknown direction, shallow freeze |
| lib/market-score/employment-r6-observation-reader.mjs | 79acbb954c453a17c629432151af85578c3246ba | Stored-history PIT selection, future retrieval exclusion | Equal-time hash tie-break, recordedAt cutoff |
| lib/market-score/employment-r6-one-year-read-model.mjs | 5af3515447bc1ecbe1c8a7c25b25f2c9ade059b0 | Raw/score separation, chart gaps, retrieval lineage | Caller PIT dependency, sparse chart readiness |
| lib/market-score/employment-r6-pit04-key-evidence.mjs | 62e21e986a872205b07459afb559aca1959374fd | Bounded paginated evidence, HOLD without repair authority | Snapshot binding across pages |
| lib/market-score/employment-r6-precompute.mjs | a81c99061ca5d286906ef43391e648840d52d998 | Dependency-aware version staging and previous READY fallback | Null coercion, previous model as-of compatibility, promotion receipt |
| lib/market-score/employment-r6-projection-engine.mjs | 1521a0cfffb43c1343638c713f0c4e35fab20efa | Display/score separation and source metadata | Null coercion, nonadjacent monthly delta |
| lib/market-score/employment-r6-provider.mjs | f54e7ad86300903411675ef8027d2cbbf84a4f40 | Bounded DOL fetch, independent failures, raw response hashes | Unbounded BLS fetch, partial batch loss, pre-request retrieval timestamp |
| lib/market-score/employment-r6-scheduler.mjs | 7efd1e13242ba1c0f108b0948a5ae84b69f47ffd | Release calendar, ET conversion, retry circuit | Calendar exhaustion and strict observation dates |
| lib/market-score/employment-r6-window.mjs | e4104225ad3ee1f889c58bb8dd744f361f851ffb | Leap-safe year subtraction, shared display window | Invalid input guard, explicit 92-day semantics |

## Accounting
- Previous: 579/3485 (16.61%), controller 292, product 287.
- New: 17 product paths.
- Cumulative after verified commit: 596/3485 (17.10%), controller 292, product 304; remaining 2889.
- Next: Batch174, select new paths against existing survey records. No operational implementation authorized by this ledger.
