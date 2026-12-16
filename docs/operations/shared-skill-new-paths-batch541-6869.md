# Batch541 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Selected functions 8; not full source review.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/install.mjs | 9ad1f050f11d47f87e1f0ea82d8075286feb5671 | Selected functions: initial Controller and runner provisioning, archive digest checks, protected state comparison; mutating installation. |
| tools/maintenance-apply.mjs | 44b30eca6d07294058a6a0657df4fdc13ff6dc19 | Selected functions: approved update phase orchestration, request reuse detection, installed source comparison, postcheck and rollback verification; mutating. |
| tools/maintenance-recovery.mjs | 3b9aa700f388e06fc821fcd6dd2f0db05ba84a6e | Selected functions: evidence parsing, recovery eligibility, bounded archive inspection, runner and supervisor observation, claim archival; mutating recovery paths separate. |
| tools/maintenance-request.mjs | 87121576c9900ccddff3d6327c4df158889e01d3 | Selected functions: exact issue envelope and readback, owner submission scope, CI evidence binding and reconciliation without repost; remote issue creation effect. |
| tools/marketparquet-task-retire-once.mjs | ef493ef6e3647abbb5f1eb0628783b55df2ace21 | Selected functions: fixed task retirement authorization, protected task invariance, durable backup and pre/postcheck, historical prewrite evidence; mutating one-shot. |
| tools/marketparquet-task-retire-report.mjs | 69d81265c6d4bf5340044070c7d7c6a1a5f2021b | Selected functions: scoped report sanitization, receipt publication and readback; remote report writes. |
| tools/marketparquet-task-source-readonly.mjs | 252a21141613457cf2c4e850cff30f93c12d0f4e | Selected functions: fixed task XML, unique source reference and approved root/hash checks; read-only observation. |
| tools/operation-kpi-baseline.mjs | 40749d8ad3abf82d786014333b4d59e4b23d4b74 | Selected functions: bounded local result inventory, time-window KPI aggregation, GitHub observed-only metrics and input size validation. |

- Reuse candidates: bounded evidence parsing, request/receipt verification, task source identity and KPI aggregation. Installation, recovery, task retirement and remote publication remain separately scoped effects. Historical approvals confer no live authority; no reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1100/1309; total MJS 3276/3485 (94.00%), remaining 209; total unique assets 3292. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch542.
