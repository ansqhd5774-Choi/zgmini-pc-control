# Batch551 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 1, selected functions 7.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/w03-gmh-seven-public-compat-a.mjs | 501f2c111363e46c0499bfbe6562a0b00d5f58fa | Selected functions: fixed private candidate validation, public GET projections and compatibility comparison, temp receipt. |
| tools/w03-gmh-seven-public-compat-report.mjs | adf60c0d7f2bf1530ba1804b7b568390258442ff | Selected functions: bounded facts, sanitized receipt and JSON/TXT publication/readback; remote writes. |
| tools/w03-gmh-seven-saved-score-v2.mjs | 159a31d74c51871cee5cc6d6987ff50212b00aeb | Full source: pinned source and six blob checks, bounded subprocess for saved private score, output validation; local saved effect, no provider/D1. |
| tools/w03-paid-private-readonly.mjs | a88d63e5879cc290e3ac714b1f806a8657c7d26e | Selected functions: bounded fixed JSON, private derived hash and score coverage, pinned archive reader and configured registry inventory. |
| tools/w03-paid-source-coverage-readonly.mjs | 0a31159520081a0f231c2e5b37a612425a300ea5 | Selected functions: safe bounded files, generation provenance, receipt hash and session coverage, ambiguity rejection. |
| tools/w03-r179-guard-shape-readonly.mjs | bb7e94ab27dcd9e5d4d3e70211c77669028951de | Selected functions: request authentication, pinned static shape classification and temp result output. |
| tools/w03-r179-guard-shape-report.mjs | 85fb83c1176fd17f0f1e1907e4c53a716af3859b | Selected functions: bounded line/tag receipt validation and paired publication/readback; remote writes. |
| tools/w03-r179-seven-readback-b.mjs | 39e85bff84f3605d06208d04436ddd77c8221da2 | Selected functions: exact in-memory patch preparation, authorization and guarded acquire/claim/backup/CAS/replace/readback/restore transaction; effectful. |

- Reuse candidates: bounded reads, source pin and provenance checks, compatibility projections and sanitized receipts. Local score computation, temp outputs, remote publication and guarded installation are separately scoped effects.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1180/1309; total MJS 3356/3485 (96.30%), remaining 129; total unique assets 3372. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch552.
