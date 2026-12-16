# Batch527 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8; two full reviews and six selected assertions reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/w03-r179-seven-readback-b.test.mjs | e6cce4b4fd482118931ee898209128a41622710d | Selected assertions: exact single-token candidate and preimage SHA, one-use transaction fixture, exclusive claim and ambiguous readback restoration, no D1 effect. |
| tests/w03-r179-stored-handoff.test.mjs | e67218cb43a16878ae2f75ab43fd532865eee28f | Selected assertions: fixed private handoff identity, bounded static source and storage metadata, no inference of execution, 252-day history or publication. |
| tests/w03-r47-private-readback.test.mjs | ad410b718a0718a7929e2802aa24b7bc0016248d | Selected assertions: exact private R47 pair and manifest hash linkage, stale source and incomplete pair rejection, redacted receipt, no task-run or current raw-page proof. |
| tests/w03-r48-private-readback.test.mjs | 34cf3c666f69e5880d80f90e572460dabf7ad4cc | Selected assertions: R48 candidate and R47 parent pair digest checks, 9x252 history and current manifest binding, stale/missing parent and invalid candidate rejection. |
| tests/w03-r51-stored-date-readback.test.mjs | de5779bbf900d858c250cf8a7d6b37e5b062fa70 | Selected assertions: stored R51 parent digest and dual-date semantics, missing or changed parent distinguished, redacted metadata, no current public verification. |
| tests/w04-3409-archive-receipt-readonly.test.mjs | da45c73de1365380cf7d6498cd928a350032c8be | Selected assertions: exact archived original lease and completion receipt, approved CAS bindings, historical postcheck remains unknown, ambiguous or held claim distinguished. |
| tests/w04-3409-git-hook-isolation.test.mjs | 1585c8faccd49e0657ce6eb3fcd1f946b9ff155c | Full: isolated temporary Git fixture verifies checkout hook behavior and pinned empty hook path; no operating checkout touched by fixture design. |
| tests/w04-3409-independent-source-prep.test.mjs | 3464cead70688921428ebd13db5187bf0cd8f6ab | Full: exact historical approval, seven independent CAS digests, four staged source byte comparisons, independent Windows operator attestation, no authority from historical test fixtures. |

- Test-only reuse candidates: exact candidate preimage, bounded static inventory, private artifact lineage, archived receipt reconciliation, isolated Git hook fixture and independent source CAS. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 988/1309; total MJS 3164/3485 (90.79%), remaining 321; total unique assets 3180. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch528.
