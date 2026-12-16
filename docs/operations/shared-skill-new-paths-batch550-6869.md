# Batch550 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 4, selected functions 4.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/w03-gmh-seven-d1-seed-preflight.mjs | e64680253b26b93effbc59749b9212b73fc42aab | Full source: request authorization, pinned candidate workflow output and closed error codes. |
| tools/w03-gmh-seven-d1-seed-report.mjs | ed5f690613bf9b0d1c89bdace63bb8a371eace7b | Selected functions: typed and bounded facts, receipt validation, JSON/TXT publication and readback; remote writes. |
| tools/w03-gmh-seven-manual-once.mjs | 85f840df907c943f313566c81800b66b4b1094ff | Selected functions: fixed source/window authorization, source verification, one-use claim journal, collection subprocess and temp result; effectful provider collection. |
| tools/w03-gmh-seven-manual-preflight.mjs | ab3dcd3b12016ab58bed3fd186bf8d8ba190b5c2 | Full source: authorize before candidate checkout, fixed SHA workflow output, sanitized denial. |
| tools/w03-gmh-seven-manual-report.mjs | 67c887bf3d70911082c8de4252d5b1a0f63b8328 | Full source: bounded receipt sanitization and 14-symbol reconciliation, private checkpoint summary, JSON/TXT remote publication and byte readback. |
| tools/w03-gmh-seven-private-score-once.mjs | 41936cb507c960408c035baa35ab3c0e73410c45 | Selected functions: control SHA compatibility, request authorization, one-use journal, pinned compute subprocess and private score result. |
| tools/w03-gmh-seven-private-score-preflight.mjs | 9867e10263444d2bf9404c736e907426d919bdef | Full source: exact candidate authorization and workflow output, normalized denial. |
| tools/w03-gmh-seven-private-score-report.mjs | d9f49601de4247a890f045d101999988595a270e | Selected functions: saved/compute receipt sanitization, private artifact hash checks and JSON/TXT publication/readback; remote writes. |

- Reuse candidates: bounded result schemas, source-pin validation, sanitized denial and publication readback. Collection, claim writes, compute, workflow output and remote publication are separately scoped effects; no new execution authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1172/1309; total MJS 3348/3485 (96.07%), remaining 137; total unique assets 3364. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch551.
