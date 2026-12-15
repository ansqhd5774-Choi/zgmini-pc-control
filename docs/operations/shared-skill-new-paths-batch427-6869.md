# Batch427 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Four shorter sources reviewed in full; four longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/consumption-r3-provider-collector.mjs | 762ac34c1d760200507dd87b725e379c08e68ed4 | Selected declarations: provider-specific source planning, completed-quarter boundaries, response validation, exact vintage-column selection and source-key admission. |
| worker/consumption-r3-refresh.mjs | 0034336a7127f94974ab9b785fe56042e199c096 | Stored-complete-fixture calculation, unavailable/partial states, required row count before persistence; no live provider fallback. |
| worker/consumption-r3-score-store.mjs | c8a218060268d29e249ef7a6955213de8272074b | Required candidate-set and score checks, cached schema initialization with retry on failure, parameterized bounded batch writes; not proof of duplicate rejection or cross-batch atomicity. |
| worker/consumption-r3-seed.mjs | 2fefd7002b9ac090997d50ca70cffd27afc57fb5 | Seed schema/revision and matrix-size validation, date grouping, required candidate-set checks, deterministic SQL plan and stored seed persistence references. |
| worker/consumption-r3-source-store.mjs | 7a06cca2d0c0f0e82bdb07ad9dd9171b6b69266e | Selected declarations: source-key and period admission, SHA-256 helper, complete fixture retrieval, quarter conflict and missing-key queries. |
| worker/consumption-r4-reader.mjs | d3941bcacd12c7f7eaae89d56fe24b0773f6ea48 | Stored-input reader with future/stale collection checks, observation freshness and explicit unavailable fallback; dedicated methodology. |
| worker/data-health.mjs | fd613137d181dc10d31b1a65c1ee62bca0ee647f | Selected expressions: numeric normalization, provider status classification, bounded concurrency, memoized diagnostics and secret-redaction attempts; effectiveness not certified. |
| worker/diagnostic-v1-canary.mjs | 822cd6503ac68308ce32190a8c97188ce7a03d7b | Selected declarations: counted request wrapper, bounded concurrency and response-byte reader, mandatory authenticator, parallel collection/storage state diagnostics. |

## Reuse and authority boundaries
- Candidates: source planning, complete stored-input admission, bounded persistence, seed validation, freshness checks, diagnostic status normalization, resource bounds and authenticated diagnostic entry points.
- Legacy R3/R4 methodology, provider rights, seed evidence, storage permissions and operational execution contracts remain unchanged. No restoration or execution authorization. Security, redaction, concurrency, duplicate handling and multi-batch persistence require independent validation before general reuse.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2091; Controller 292; total 2383; MJS 2367/3485 (67.92%); remaining 1118; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch428, next eight unregistered Product MJS.
