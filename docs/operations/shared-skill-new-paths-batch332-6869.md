# Batch332 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| theme-biotech-seven-auth-r8.mjs | 7176c68d1aaa52fc73ff72285e0c716e72a72db6 | Historical credential adapter with publisher hash/config checks and delegated dynamic source resolution; sensitive effects. |
| theme-biotech-shadow-core-r5.mjs | bb3ca1677b5ec9b6648ac58816346c54c3486474 | Manifest/file digest and overlap checks, common-session warmup, 252-point comparison and content-addressed private save. |
| theme-biotech-shadow-r5.mjs | 3d4620d184f0c82f574a2111b73f828404cdb2e1 | Explicit inspect/save CLI, authenticated remote prior read and optional private artifact; OAuth refresh subprocess possible. |
| theme-biotech-task-mirror-r7-node.mjs | 9661a5abed88aac17fc3e411e92686629c4bfd25 | Task XML planning and existing-task verification, non-forced registration and owned temporary XML cleanup. |
| theme-biotech-task-mirror-r7-node.test.mjs | d582e1e34f31216d23ae97fb2030dd164e41e124 | Five fixtures for preserved triggers/principal/settings, password and disabled-template rejection, unauthorized action and trigger drift. |
| theme-biotech-versioned-d1-r7.mjs | 504d046060a6804cdb90292638c56f0bf97e8de6 | Key-scoped remote adapter, timestamp CAS, semantic no-op, one-change receipt and exact body/time readback. |
| theme-data-center-power-auto-r8.mjs | 6f349d6f60e3324cf6658657b432310da87a64df | Retired R8 entry immediately invokes retirement helper; not an active provisional execution lane. |
| theme-data-center-power-cutover-r6.mjs | 322b91feb1bffea005e75922d87fc317e50caa89 | Historical runner cutover, pinned source and task checks, original backup, exclusive staged replacement and byte readback. |

## Reuse and authority boundaries
- Candidates: manifest digest binding, overlap checks, task definition parity fixtures, scoped key admission, staged runner replacement and exact readback.
- Credential adapter hashes one publisher file, not all dynamically imported dependencies; source resolution may write audit metadata. No credential retrieval or execution authorized. Shadow CLI reads remote state and may refresh OAuth; not an offline inspection. Shadow core uses contained paths and hashes but temporary rename does not certify concurrent immutability.
- Task mirror is a historical scheduler-mutating asset, not generic registration authority. Non-forced creation protects existing task but query failure is not proof of absence. Preserve principal and trigger controls; do not extract credentials.
- D1 adapter uses timestamp CAS rather than exact body preimage CAS. Semantic no-op ignores other record fields; mutation receipt failure may leave unknown outcome. No independent readback after every transport error is demonstrated. Key scope does not certify token permission.
- DC R8 entry is retired; no reactivation. Runner cutover changes scheduled execution behavior even without changing task definition. Backup/staging checks do not certify concurrency or rollback. No deployment authorized.
- One test asset, selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1331; Controller 292; total 1623; MJS 1607/3485 (46.11%); remaining 1878; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch333, next eight unregistered Product MJS.
