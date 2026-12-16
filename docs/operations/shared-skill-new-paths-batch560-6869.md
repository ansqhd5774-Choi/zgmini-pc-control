# Batch560 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 5, selected function/test excerpts 3.

| Path | Blob SHA | Static classification |
|---|---|---|
| writer-b/native-after-preview-contract.mjs | 00ce2d95df11d65b080d6fbafa5a203d5cdb0b9f | Full source: exact A-derived AFTER evidence, source/selector and before/candidate/after hashes, insertion contract version; pure validation. |
| writer-b/native-after-preview-contract.test.mjs | c7deb897121393279b77e783d8621dde1fc00285 | Full source: forged hash/source/selector, duplicate scope and future version rejection fixtures; not executed. |
| writer-b/native-core-dependencies.mjs | 385fcaf86fe816945a83556f15030aa80e3715d3 | Full source: static installed package closure resolution, nearest nested dependencies, optional/platform checks, origin and symlink restrictions; no npm or package execution. |
| writer-b/native-core-dependencies.test.mjs | a77567d6b580729642213dcc9c5ee83aa0ffba7b | Full source: temporary dependency fixtures, transitive/nested package resolution, optional and required missing dependency cases; not executed. |
| writer-b/native-core-release.mjs | 8fb86442d0c85e4619cf2fcf66df5855b7fd1171 | Selected excerpts: task cadence-only comparison, canonical Git blob normalization, source and dependency inventory, sealed authorization, release staging, backup and registration transaction; operational effect. |
| writer-b/native-core-release.test.mjs | 2a9e66cd8793f969d44f14c319acc41113081c86 | Selected test excerpts: scoped effects, restore identity, sealed plan rejection, canonical CRLF and bootstrap preimage binding, task snapshot fixtures; not executed. |
| writer-b/paid-sector-core-alpaca-retirement-approval.test.mjs | fc7ac09bf893ed00a9d4325c840f933c96c925cb | Full source: exact three-file approved CAS, runtime dependency and task binding, no provider/data effects and scope expansion rejection; not executed. |
| writer-b/preparation-task-evidence.mjs | 138a5e601c0be3bdb2fe9d13fffbd6f0cc40782b | Selected excerpts: task reference validation, observed launcher/sidecar hash evidence and bounded launcher handoff preparation; prepared is not authorized. |

- Reuse candidates: exact preview receipt validation, static package closure and source byte identity, bounded task/launcher evidence. Release registration, configuration effects and authorization remain operation-specific; no new execution authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1252/1309; total MJS 3428/3485 (98.36%), remaining 57; total unique assets 3444. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch561.
