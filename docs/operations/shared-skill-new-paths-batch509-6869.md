# Batch509 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source fetches matching fixed tree SHA 8/8; four full reviews and four selected assertions reviews. Second fetch SHA compared, text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/marketparquet-task-retire.test.mjs | d950f949fa04efdd07f248acc4e3aa34ab90517e | Selected assertions: backup before disable, pre-disable drift stop, ambiguous effect no retry, protected task unchanged and sanitized evidence. |
| tests/mixed-public-private-admission.test.mjs | 824dac3cf478161d6a4ea2edbef75a4b1c14e5b8 | Selected assertions: audited 35 mixed jobs, separate private/public paths, immutable actor/repo gates, bot dual opt-in, metadata-only intake; historical inventory not live authorization. |
| tests/native-path.test.mjs | ba1259e2e1cdc1e7f4edb0649f607db0004fde19 | Full: explicit System32 schtasks path rather than bare executable in sanitized environment. |
| tests/native-writer-b-artifact-content.test.mjs | 149994566e44fa35aae3a2c50e7301234405d811 | Full: paired JSON/TXT receipt run/attempt/schema correlation, bounded diagnostics, mismatch and missing fields fail closed; no installation proof. |
| tests/native-writer-b-artifact-zip.test.mjs | af625e26ef240c0227f4c92badf770e9c7d235eb | Selected assertions: bounded ZIP digest and file count, traversal, oversized entry, checksum and receipt mismatch rejection. |
| tests/operation-kpi-baseline.test.mjs | 1b68756cb20cb94c8602c8c00c975f34d31e2a32 | Selected assertions: observed-only duration and queue metrics, missing evidence null, explicit windows and concurrency, bot-only terminal results and ambiguous report exclusion. |
| tests/owner-approval-exemption.test.mjs | 02050e805ea14f0289db249524c8ab7a2f7def81 | Full: ordinary work approval exemption separate from execution authority, high-risk effect approval, immutable source ancestry and selective pin verification. |
| tests/pagination.test.mjs | 46c10bab9f1203f6f20fc2a3e12aee77553979aa | Full: read beyond first 100 comments and fail closed when pagination budget exhausted. |

- Test-only reuse candidates: bounded pagination, explicit native executable path, evidence pair and archive validation, KPI missingness, effect admission and backup-before-disable. No actual authorization or execution inferred.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 844/1309; total MJS 3020/3485 (86.66%), remaining 465; total unique assets 3036. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch510.
