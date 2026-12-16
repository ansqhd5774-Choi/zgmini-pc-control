# Batch538 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Selected functions 8; not full source review.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/controller-preswitch-reconcile.mjs | 623fd5862e77f429c76a2146bde5229693a707d1 | Pre-switch classification, ten-member CAS, independent approval and claim/lease archive coordination; mutating execute path. |
| tools/controller-public-b-operator-once.mjs | d7528b9fe58f8579bf1129085549c48dedf4e43e | Incident-pinned source and approval, installed CAS, inspect/apply separation and exclusive claim; mutating apply. |
| tools/controller-public-b-recover-4263.mjs | ef71ce0e8fc39851a13da37bb94a15767132a7de | Incident-specific ledger, installed source, snapshot and protection evidence, continuation and archive; mutating recovery. |
| tools/controller-rollback-recovery.mjs | ae9af0d13464db95cd4d96a1869f1b85c1578ea4 | Approved rollback source and preimage, confirmed postcheck failure, stalled claim handling and archival; mutating recovery. |
| tools/controller-s6-4069-public-b-operator-once.mjs | 02ed11d820aa22f700250df529ecb19348d4e6dc | Separate incident-pinned source closure and installed CAS, claim and lease, inspect/apply distinction; mutating apply. |
| tools/core092-completed-lineage-readonly.mjs | 0bd90857b317c0b8004a69ee2327f3d71d3379ef | Bounded checkpoint reads, source and cycle identity, proof hashes and reread checks; lineage proof distinct from business data proof. |
| tools/development-job-inventory.mjs | c41a18c8a6ee023e4052bec41a29e5059fda5a00 | Workflow job inventory and digest; separate document generation writes, not pure read-only. |
| tools/development-lifecycle.mjs | 8911a05d179512f7a4f248580128f7a4aa0f8570 | PR branch classification and fresh-head checks, scoped receipt-based issue completion and pagination; branch updates and issue closure are effects. |

- Reuse candidates: evidence predicates, bounded lineage verification, inventory and lifecycle classification. Incident-specific recovery, installation, document writes and GitHub mutations remain separately scoped. Historical approvals confer no live authority. No reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1076/1309; total MJS 3252/3485 (93.31%), remaining 233; total unique assets 3268. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch539.
