# Batch524 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8; one full review and seven selected assertions reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/task-create-b.test.mjs | 4cd412cd187e687c21ccf1d2e7ccad83146429d4 | Selected assertions: fixed Task XML shape and native state reconciliation, limited principal, single action/trigger, exact committed approval and candidate/preimage validation, disabled-first installation fixture. |
| tests/theme-l7-runtime-readonly.test.mjs | 8d9429afa73e50e975d92dc0078b910f74ca0af8 | Selected assertions: bounded fixed source and ledger inventory, safe failure codes and dates, task XML metadata, missing/invalid input and symlink boundaries; readiness not asserted. |
| tests/theme-nine-r32-raw-coverage-readonly.test.mjs | 34a969df9c4cb7f6e83b011dbe15e1c29cd604af | Selected assertions: bounded saved raw SHA/checkpoint and coverage evidence, memory admission recheck, fixed symbols, incomplete or missing data explicitly distinguished; currentness and publication not inferred. |
| tests/theme-platform-shadow-diagnostic-r2.test.mjs | 44fec7f7beeede983d79d00880c4dbbb6fc25568 | Full: shadow outcome interpretation distinguishes public and private coverage, validates bounds and no-write contract, redacts untrusted result rows. |
| tests/theme-platform-shadow-readonly.test.mjs | 63b887012dbba84203eaf082e0fb6d8aeb16c69f | Selected assertions: exact approved bundle and dependency closure, pinned source and bounded fixed invocation, sanitized coverage results, missing approval distinct from drift. |
| tests/theme-r54-evidence-once.test.mjs | 9ae8a7fa0cb78a09ca1c1a8f923e830badb4b56b | Selected assertions: exact owner and immutable adapter approval, one-shot bounded metadata, resource gate and no provider/D1 writes; no publish approval. |
| tests/theme-r54-score-once.test.mjs | f9352e877a1a09526329a8ceb76b121c928c5f8f | Selected assertions: immutable score replay approval, raw evidence and date checks, in-memory replay not publication, historical workflow retirement and bounded results. |
| tests/us-breadth-r17-runtime-readonly.test.mjs | b865e0efc53d25b1bb2f82e2bd9e41bf2b90359d | Selected assertions: R17 stored collection counters and slot reconciliation, freshness distinct from current-session proof, invalid/missing data and sanitized failure evidence. |

- Test-only reuse candidates: exact task shape, bounded source/ledger inventory, raw evidence coverage, safe shadow result interpretation, source bundle verification and stored slot freshness classification. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 964/1309; total MJS 3140/3485 (90.10%), remaining 345; total unique assets 3156. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch525.
