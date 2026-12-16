# Batch545 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 1, selected functions 7.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/r181-protected-b-report.mjs | 5ec053df084ae6d022f46279690d3265897e8607 | Selected functions: origin and request-bound result sanitization, receipt publication and readback; remote report writes. |
| tools/r181-protected-b-transaction.mjs | 7e5e3fa5711d271d4995787efe3459af346629fc | Selected functions: exact approval, scoped IO, candidate/backup/readback and restored-byte invariants; mutating transaction. |
| tools/r181-protected-b-windows-io.mjs | c0d7f23d6e6738bdfa1972e13f4e4d38a829f76f | Selected functions: fixed profile target, bounded regular file and ACL validation, CAS and protected replacement; mutating IO. |
| tools/r181-saved-ledger-readonly.mjs | 77fa6d8458c172bcc2ab40e1af8de3d69be735f9 | Selected functions: authenticated fixed ledger, bounded double reads and source pins, coverage projection; separate local result write. |
| tools/r181-saved-ledger-report.mjs | 33de844320ca2cbd747c1393b58d188e1a16532a | Selected functions: saved ledger result sanitization and receipt upload/readback; remote report effect. |
| tools/r181-source-shape-readonly.mjs | 0710fe1ddb7662ade4d702f544931b98e8b88184 | Selected functions: pinned source and dependency reads, static literal/import shape projection, no source execution. |
| tools/r181-source-shape-report.mjs | 4456062f6a3f58fa73e52d26c43142ac0da2092e | Selected functions: scoped static shape result projection and receipt publication/readback. |
| tools/r181-source-shape-run.mjs | 35cd7a41692361b61ada06118d68cf9d519b8948 | Full: authenticated static inspection, explicit zero operational effects, bounded error codes and exclusive temporary report write. |

- Reuse candidates: bounded source and ledger observation, ACL/CAS predicates, sanitized receipt projections. Transaction, protected replacement, local report and remote publication effects remain separately scoped. Historical approvals confer no live authority; no reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1132/1309; total MJS 3308/3485 (94.92%), remaining 177; total unique assets 3324. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch546.
