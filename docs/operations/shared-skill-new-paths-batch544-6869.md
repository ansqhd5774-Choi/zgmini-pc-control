# Batch544 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 1, selected functions 7.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/r181-existing-task-once.mjs | 61236b512e236d707365e3a6bacbb7480e3e985f | Selected functions: fixed existing task one-shot admission, reviewed source ancestry, exact manifest and source digest checks; execution effect. |
| tools/r181-existing-task-report.mjs | eb43fb2c3c5069bee783be18cc64ff789fe279b2 | Selected functions: event-bound result sanitization, receipt publication and readback; remote report writes. |
| tools/r181-pinned-route-candidate.mjs | 6bcc8685f4f8171f02dac6afa621fe6158800de1 | Full: pure bounded pinned preimage and single literal replacement candidate, private bytes excluded from serialization; no application. |
| tools/r181-primary-b-entry.mjs | 21f2eee902b441cd13abb5114cc9d22bc1955967 | Selected functions: Windows and exact checkout/manifest validation, approved transaction delegation and local result write. |
| tools/r181-primary-b-report.mjs | 353f62135e601274080ac7dbead741df5d7d2931 | Selected functions: scoped report origin and result projection, remote receipt upload/readback. |
| tools/r181-primary-b-transaction.mjs | a87e3f3bc98e1a92ddb8f30c091be4a59a540606 | Selected functions: exact approval proof, scoped IO ports, candidate size and backup/readback invariants, restoration evidence; mutating transaction. |
| tools/r181-primary-route-candidate.mjs | ece1d773e0b37953201f08ae3cb5ec062f193334 | Selected functions: distinct pinned primary preimage candidate derivation and literal context helper, no operational application. |
| tools/r181-protected-b-entry.mjs | 2c3c8fd1c5b67492dc3e7a65e902e095c2e21a37 | Selected functions: protected B exact reviewed checkout and manifest verification, Windows IO transaction delegation and local report effect. |

- Reuse candidates: bounded candidate derivation, exact source and receipt validation, transaction evidence predicates. Task execution, installation and reporting effects remain separately scoped. Historical approvals confer no live authority; no reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1124/1309; total MJS 3300/3485 (94.69%), remaining 185; total unique assets 3316. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch545.
