# Batch563 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 4, selected function/test excerpts 4.

| Path | Blob SHA | Static classification |
|---|---|---|
| writer-b/release-worktree.test.mjs | fe5c22d22b14b1d31070cb8b299e08e15265529a | Selected test excerpts: isolated Git fixture, pinned staging and recovery, ref/destination collisions, dependency manifest/lockfile/hash checks, symlink and hardlink rejection; not executed. |
| writer-b/report-rejection.test.mjs | aa1862b4e66427f8730ceb703253c6af55bbace9 | Selected test excerpts: run-scoped rejection evidence, unauthenticated origin denial, sanitized idle blocker counts, paired receipt readback and comment failure; not executed. |
| writer-b/single-pc-owner-once.mjs | d3e3251d511bbf80ab965b1e513c5cbc85ac24f2 | Selected functions: local Owner context and scoped A evidence validation, fixed Git/API adapter, preparation versus authorized native or legacy execution, bounded diagnostic projection; effectful routes distinct. |
| writer-b/single-pc-owner-once.test.mjs | e86ac574f0a027de2054e578a25a1def2a557f73 | Selected tests: Owner/host and scoped approval denial, composed insertion import evidence, incomplete overlay and fresh dependency checks, open-A exceptional scope; not executed. |
| writer-b/unrelated-snapshot.mjs | bf493f7978446fd76c21daa45bf389837b395ee5 | Full source: bounded Git porcelain-z parser including both rename/copy names, protected overlap denial, unrelated dirty path metadata and small-file digest; large files are metadata-only evidence. |
| writer-b/us-breadth-r2-archive-insert-preview.test.mjs | e89a12847384b78e3f9a4e4f4790d8561a3537f8 | Full source: exact R2 preview and two insertion anchors, additive source fixture, lane/publish and collection scope assertions; not executed. |
| writer-b/us-breadth-r2-guarded-fourfile-approval.test.mjs | 543d19e91fa5e98d5832ed7d9daefcfbf5cfc7f2 | Full source: exact approved versus proposed manifest distinction, scoped source/after hash delta, four-file and side-effect constraints; not executed. |
| writer-b/us-breadth-r2-insert-fourfile-approval.test.mjs | 65ff90f367cd11f81c51ffc31f759a3b1180f6a7 | Full source: A preview and B before/candidate/after binding, unchanged remaining files and runtime consumers, no broadened effects; not executed. |

- Reuse candidates: bounded porcelain-z parsing and unrelated dirty evidence, isolated worktree and receipt fixtures, exact approval delta comparison and A/B preview binding. Metadata-only evidence is not byte equality for large files. Single-PC execution and R2 approvals remain operation-specific; no new authority implied.
- Prior import findings and preview upload ACK versus byte readback distinction retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1276/1309; total MJS 3452/3485 (99.05%), remaining 33; total unique assets 3468. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch564.
