# #6869 Batch63 historical recovery and auth test body review
Recovered original ledgers by direct immutable commit fetch, not search or reconstruction:
| Batch | Commit | Ledger blob | Rows | Duplicate against preceding rows | Cumulative |
|---|---|---|---:|---:|---:|
|32|0ff4f478fafcc541e8df384ec210612533f8ef84|e78ee5271b1c48ca98c6e14c58eece66eae106af|181|0|181|
|33|a0961c95cc7941473d0a83413b5bc0c48de83c55|13f09afe040a98967661f723025c9d98cfea7f7a|12|0|193|
|34|93ccae6c35f5ddd8d6870d968189882d1b14e965|b8996270551025412c5bfcfb8490f7ea6e5cd09d|12|0|205|
|35|5d8e95f1bf41c6c41b3d5b0bc9317692b611d9f1|a7a29a02320af0f5ff6e5cedfb4a578927fe2316|12|0|217|
|36|4f4ddfafd29ea69ec4bb075b1c9302bfc6b88171|013bc658da8193554b214a7c70cf66db82d5e673|12|0|229|
Parsed MJS table rows with repository-qualified keys. B33–35 missing 36 records recovered; B36 dedup independently confirmed. Historical 293 not increased; full B37 onward consolidation and denominator still pending.
## Auth test body review
Product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tests/d1-request-auth-refresh.test.mjs blob 86966eb7f9b0d48b44b88e537c710270a17c9173.
Correction to B62: seven standalone test declarations plus one parameterized declaration (401 and 403), nine instantiated cases total. All bodies read, not executed.
- Expiry: original token reused, one refresh at expiry, stale renewal rejected.
- Near expiry: 400ms remaining, injected wait 401ms, one refresh before mock write dispatch; unchanged clock blocks.
- Concurrent renewal: injected wait updates fixture; additional refresh forbidden.
- Timeout: renewed file accepted despite CLI timeout; stale file and missing token rejected.
- Per-request resolution: two SELECTs use distinct injected credentials.
- 401/403: changed credential allows one retry, stats checked and Bearer absent from serialized stats.
- Unchanged credential: SELECT and UPDATE each one mock call, no auth retry.
- Second rejection: exactly two calls, one retry.
Fixture filesystem and mocked fetch/refresh only; no proof of live Wrangler or production concurrency. No test execution.
## Next
Consolidate B37–51 ledger rows, verify original tree denominator, compare handler Git integrity checks and correct B55–56 branch mapping errors. No source/runtime/production changes or new path credit.
