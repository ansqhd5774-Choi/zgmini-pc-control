# Batch562 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 6, selected function/test excerpts 2.

| Path | Blob SHA | Static classification |
|---|---|---|
| writer-b/recovery-1063-core.mjs | 1464a060e47a367684b75504cd2530cdc941730f | Full source: exact incident snapshot/Git provenance validation and injected one-shot recovery transaction; Core enable and lock finalization are effectful, not feature install. |
| writer-b/recovery-1063-core.test.mjs | 6d54093e066ef82ebb281407861ec66318f38a35 | Full source: mock recovery sequence, drift and injected failure fixtures; not executed. |
| writer-b/recovery-1063-lock.mjs | 46e65e409b7463e022ccffa2a1a66546eb200a43 | Full source: exact-owner bounded lock bytes, exclusive archive, fsync and byte readback, identity recheck then unlink; incident-specific mutation. |
| writer-b/recovery-1063-lock.test.mjs | 9546ae99682c074f8a8e7064a172423d17eb34bd | Full source: isolated lock fixtures, wrong owner, archive collision and readback failure retain lock; not executed. |
| writer-b/recovery-1063-report.mjs | 00b4086c0e0384a1514239b93ab3bd19365ef65c | Full source: exact approval and request binding, sanitized recovery outcome, create-only paired publication with actual byte readback; no replay. |
| writer-b/recovery-1063-windows.mjs | a2374da0f740d790b433ff61e3201979047e3263 | Full source: fixed Windows adapter, approval and Git provenance, durable exclusive attempt audit, Core enable and exact lock finalization; operational mutation restricted to incident. |
| writer-b/release-activation-journal.test.mjs | 1e1b0d218e3242de9e3ea337808090a4c4929e49 | Selected test excerpts: activation/bootstrap journal durability, lost response reconciliation, CAS drift and collision, descriptor and scope rejection; not executed. |
| writer-b/release-worktree.mjs | 2186bc6032483f37448c21ca927c0387141eb091 | Selected excerpts: pinned release staging, manifest byte and worktree verification, read-only staged recovery projection and scoped dependency staging; staging does not grant activation, closure not verified by dependency receipt. |

- Reuse candidates: bounded evidence validation, durable archive/readback patterns, exact receipt projection and staged-versus-active state distinction. Incident-specific recovery effects, lock removal, task enable, release staging and remote publication remain separately scoped. No new execution authority implied.
- Prior import findings and preview upload ACK versus byte readback distinction retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1268/1309; total MJS 3444/3485 (98.82%), remaining 41; total unique assets 3460. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch563.
