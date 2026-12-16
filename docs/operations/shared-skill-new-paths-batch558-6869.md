# Batch558 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 3, selected function/test excerpts 5.

| Path | Blob SHA | Static classification |
|---|---|---|
| writer-b/config-source-cas.mjs | 2d80160fb3b43d82f6c07923fb4ba2c0283cc49b | Selected excerpts: config-only byte replacement, atomic fsync/rename, versioned transition/bootstrap intent and receipt binding; effectful CAS. |
| writer-b/config-source-cas.test.mjs | 0295e02bf975631fd89a94532bbfa70eb188ffb6 | Selected test excerpts: duplicate source, temp collision, lost receipt and external drift rejection, versioned/bootstrap journal fixtures; not executed. |
| writer-b/contract.test.mjs | d80582f848b751542cb1b5a939b92e1368f53f19 | Selected test excerpts: manifest/auth fixtures, independent preparation and authenticated release bootstrap transaction, temp config/journal files; not executed. |
| writer-b/core-drain-readonly.mjs | 6ca049e87047207694fc2d5979857483b801654c | Full source: exact bounded probe schema and derived hypothetical drain readiness, independent summary validation; no operational writes. |
| writer-b/core-drain-readonly.test.mjs | 3f017cc8a6ef6861dea726f77320b52e5aac5eaf | Full source: bounded probe fixture, active Core/lock denial, forged readiness and extra fields/malformed JSON rejection; not executed. |
| writer-b/core-idle-window.mjs | f990841b36a41905585247cf4733ebe27db47b46 | Full source: injected probe/clock/wait policy, two consecutive ready samples, finite timeout and independent sample cap, bounded blocker observations; no Task or lock writes. |
| writer-b/core-idle-window.test.mjs | 7163f5d5e5b20fd6623ded196239c7ad010d8403 | Selected test excerpts: injected observation harness, bounded wait, frozen clock, probe error and blocker diagnostics; not executed. |
| writer-b/import-availability.test.mjs | 12ab6a17b786644ef8fc376c2d62497b99a0708b | Selected test excerpts: relative dynamic import fixtures, existence callbacks, missing/symlink/size reasons and sanitized thrown errors; not executed. |

- Reuse candidates: exact probe validation, bounded natural-idle polling and sanitized blocker projection, isolated CAS and import fixtures. Config CAS/bootstrap and authorization journal effects remain separately scoped. No new operational authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1236/1309; total MJS 3412/3485 (97.91%), remaining 73; total unique assets 3428. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch559.
