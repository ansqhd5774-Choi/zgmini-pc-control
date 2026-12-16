# Batch537 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 2, selected functions 6.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/ci-oxlint-changed.test.mjs | a8a43b8bbfd7cd28d5b276238fedcdaf94cf4a27 | Full test: changed existing source selection, traversal rejection, pinned archive integrity and isolated PR scope. |
| tools/ci-zizmor-pr.mjs | 3f38721006fbbe1d61cacf1512426d8b8293f642 | Selected functions: pinned workflow security scanner, scoped changed files, bounded finding metadata and isolated audit execution. |
| tools/company-sec-archive-coverage-readonly.mjs | 569d372cbe32adbe822e36b1fec2840d448626fa | Selected functions: bounded ZIP index and entry reads, CRC/CIK validation, archive identity checks and time-bounded aggregate coverage; not listed-stock universe proof. |
| tools/controller-1979-backlog-recovery.mjs | c2d54c24e3d1e5f97a7dde29eed54ea5e77b822c | Selected functions: incident-specific recovery planning, original identity and receipt binding, protected state and fresh evidence before approved commit; mutating apply path. |
| tools/controller-approved-installed-check.mjs | 5e6b215542bb99082c61a177b6756a4cfc9f75d3 | Full: authenticated approved Git source and installed proof composition, explicit root, non-authorizing read-only verification. |
| tools/controller-audit-public-b-operator-once.mjs | c571d4651da9430914a78b624f1fe56d562e6693 | Selected functions: incident-specific authenticated operator, source closure, installed CAS, exclusive lease and claim, inspect/apply separation; mutating apply. |
| tools/controller-intake-recovery.mjs | 5027398029eec5cb20c171f30dbcac4dd85399d0 | Selected functions: incident-specific recovery lineage, protected preimage and exact CAS, fresh evidence and final readback coordination; mutating recovery path. |
| tools/controller-lineage-public-b-operator-once.mjs | 5cce08f5236160e7297df8da48b89d6d29a3a752 | Selected functions: separate lineage-specific operator and source proof, installed CAS, claim and lease, inspect/apply separation; mutating apply, not interchangeable approval. |

- Reuse candidates: scoped CI security analysis, bounded archive inspection, authenticated installed-source verification and recovery evidence predicates. Incident-specific apply paths remain separate, historical approvals confer no live authority. No reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1068/1309; total MJS 3244/3485 (93.08%), remaining 241; total unique assets 3260. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch538.
