# Batch553 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 2, selected functions 6.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/w03-r48-private-readback.mjs | 834dc4ee21cf4317dd4bc55a79af2f4caec6cce2 | Selected functions: request authorization, canonical directory and bounded regular reads, candidate metadata and R47 parent verification, temp receipt. |
| tools/w03-r51-stored-date-readback.mjs | 3a0c214f66afcfb701dc8592521fe4120264a972 | Selected functions: safe directory/file reads, exact authorization, R48 parent date/hash matching, PASS/PARTIAL distinction, exclusive temp receipt. |
| tools/w03-r51-stored-date-report.mjs | cb43e9eb8a8aaea67986f0046dfeec66b404b2c9 | Selected functions: sanitized stored-date receipt, missing candidate distinction, bounded HTTP and paired publication/readback. |
| tools/w04-3409-archive-receipt-readonly.mjs | 860a5f113e70eb8336ab2a3af7435e55f6e6dd9f | Selected functions: archived receipt projection with approval CAS digest and owner/marker byte checks, lease/claim and directory stability observation. |
| tools/w04-3409-independent-source-prep.mjs | 62f93fb544dd8bc8be24fef35d0c4b1d3a7f38f4 | Selected functions: approval and CAS checks, staged file verification, independent operator predicate and pinned isolated worktree preparation; staging effects separate. |
| tools/w04-3409-operator-file-safety-readonly.mjs | 78aa12bca6f0a7b8e40b0cb4d2a503c477dda46b | Full source: fixed regular-file/link/size predicates, manifest scope and file hash readback, first rejection projection; not independent ancestry proof. |
| tools/w04-3409-source-preflight-readonly.mjs | fbe192c62c232dbc6d5aa3469bcd9a3df05ddb6d | Full source: bounded read-only git object/ancestry and fixed tool byte hash classification; no fetch, reset or write. |
| tools/w04-3516-archive-receipt-readonly.mjs | 1cef3d24dc546914b1bc32d78934d15d3bda5397 | Selected functions: archive approval/raw and CAS verification, owner/marker digest checks, claim/lease and inventory stability; no mutation. |

- Reuse candidates: safe regular-file predicates, bounded Git ancestry checks, parent candidate verification and archive receipt/CAS projections. Isolated source preparation, temporary outputs and remote publication are separately scoped effects.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1196/1309; total MJS 3372/3485 (96.76%), remaining 113; total unique assets 3388. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch554.
