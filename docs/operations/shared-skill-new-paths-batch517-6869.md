# Batch517 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8; four full reviews and four selected assertions reviews. Text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/report-recovery-3650-once.test.mjs | 8ec5668f0d3980fb2bc4c6331309b4f2f04a44a0 | Selected assertions: exact historical recovery provenance, retained pointer and ledger, create-only pair delivery, idempotent readback, ambiguous POST no retry, conflicting bytes and unsafe workspace rejected. |
| tests/report-recovery-540-once.test.mjs | 43f4e209050efb871251cfc9f13d067b4e6fd78c | Selected assertions: fixed original report recovery, missing-only delivery, exact byte reconciliation, original evidence preservation and installed runtime pin; no replay authority. |
| tests/report-recovery-540-workflow.test.mjs | 85d19dd753e62295f30b9d2ce8ea8fe9f788f301 | Full: historical #540 workflow retirement and exact recovery identity; denies untrusted trigger. |
| tests/retired-iran-controller.test.mjs | fbc7e16deb9fbf37fcd186080b0dbf249d4acd6e | Selected assertions: retired task absence requires exact query and valid inventory, reappearance stops, active Core/Korea protected, unrelated smoke operation not gated. |
| tests/retired-iran-updater.test.mjs | d21ce8fd3f36f40c8d761f69b4069a7937b46638 | Full: retirement observation handles localized missing-task errors, rejects access denial, executable absence and empty/failed inventory. |
| tests/retired-iran-watchdog.test.mjs | 0b5ddeac2d0174b2817aea673722fdfad00557c7 | Full: watchdog retirement sentinel with independent exact absence, active task XML hashes, fail-closed reappearance and uncertainty. |
| tests/retired-one-shots-20261120.test.mjs | 9938f976a1a0c955b2f38774e5b23628ca55de99 | Selected assertions: retired historical one-shot triggers removed while immutable archived bytes, approved manifests, source and successor routes remain; partial inventory review. |
| tests/rollback-first-evidence.test.mjs | 4cf3cae286bf1aae19d803415e9c9514c63b3acd | Full: rollback-first requires verified terminal execution failure tied to exact ledger, issue, run and job; rejects cancellation, upload-only failure, stale run and wrong phase. |

- Test-only reuse candidates: idempotent report delivery, exact absence attestation, retired-entrypoint inventory, immutable evidence retention and rollback evidence binding. Historical fixtures do not grant live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 908/1309; total MJS 3084/3485 (88.49%), remaining 401; total unique assets 3100. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch518.
