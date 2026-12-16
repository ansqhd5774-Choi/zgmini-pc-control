# Batch554 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 4, selected function/test excerpts 4.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/w05-2821-operator-readonly-receipt.mjs | ee6cb7cf839d8a923f60248271f29e2d6a36a61f | Selected functions: rollback byte evidence, source provenance and independent operator report, remote receipt publication separate from observation. |
| tools/w06-local-a-receipt-readonly.mjs | e216628367d8da8a994f446704d4783ad1f19ea3 | Full source: fixed local ledger/job reconciliation, canonical path and bounded JSON checks, identity and status projection; no network or writes. |
| tools/watchdog-discovery-probe.mjs | bf5f2ccc507ce02d60432d1c4e9e9541007a2424 | Selected functions: paginated REST/GraphQL discovery, inventory parity and body digest comparison, bounded gh API calls. |
| tools/workflow-action-runtime-inventory.mjs | 16ca9635f2a337491dade3e0f2c94b53cfec0485 | Selected functions: static action reference/runtime classification, changed-path scope and verified Git merge context; unresolved references remain review candidates. |
| tools/wp06-recovery-evidence-precheck.mjs | 5e1c16c528608a631c3bcfdf0b9aa6fb2b70bbe1 | Full source: receipt hash and issue/run/job identity, CAS lineage, independent backup evidence and timing checks; never grants recovery admission. |
| w05-r304-service-b/approval-bytes.mjs | f7901530d5e088d5df9087c567319ffac7b53bc4 | Full source: fixed Git blob read to preserve immutable approval bytes against checkout line-ending conversions. |
| w05-r304-service-b/contract.mjs | cd5e1dafa7fce3397ba250138b9790296050223d | Full source: exact event/request and manifest bytes validation, installed source/config/file hashes, fixed one-shot provider/SQLite scope; pure authorization predicates. |
| w05-r304-service-b/contract.test.mjs | d2f585cb36fa1d57c01e7a497b06740441433389 | Selected test excerpts: approval byte fixtures, fake upload and readback, temporary test file writes; tests not executed. |

- Reuse candidates: immutable blob reads, exact-schema and source binding validation, bounded receipt reconciliation, discovery parity and runtime inventory. Remote publication, fixture writes and operation-specific admission are separate; no recovery or operational execution authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1204/1309; total MJS 3380/3485 (96.99%), remaining 105; total unique assets 3396. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch555.
