# Batch520 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8; three full reviews and five selected assertions reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/sector-r3-dated-ledger-readonly.test.mjs | 1176514c4d447812a7e82b5e8521154303ebd18b | Selected assertions: bounded dated/current SQLite evidence, UTC snapshot identity, body/display digest, missing dates not fabricated, WAL coordination distinct from business writes; no one-year PIT proof. |
| tests/shared-resource-controller-independent.test.mjs | b8f4dae017b0a94888553b7f159963b0c4b3c936 | Full: GitHub-only coordination independent of production Controller, exact existing seat and pinned Node setup, opt-in and origin gates, no new schedules; historical manual reconciliation isolated. |
| tests/shared-resource-issue-admission.test.mjs | cd887b141ee2454dc9ff8df0e8b5d5626098aff5 | Selected assertions: registered B route title/label/schema, explicit rejection with idempotent readback, no duplicate POST after lost response, dedicated route exceptions and invalid identity handling. |
| tests/single-operating-pc.test.mjs | 4aa92487d95fd7dd69468c0bf81f215c7b4146c6 | Full: single operating PC workflow routing, retired physical handoff paths, no PR candidate execution in metadata routes, exact owner/main runtime proof and no operational writes. |
| tests/source-ci-contract.test.mjs | 4d9e63ef0a2edf074fdf53a15ed9f7fc8ca1151b | Selected assertions: immutable source CI run/head/workflow identity, exact attempt and complete pagination, verified Git blob evidence, candidate verification distinct from execution authority. |
| tests/source-inventory-runtime-readonly.test.mjs | b40ac11f5274b7850d4c07a9d2c2705290a605b1 | Selected assertions: bounded raw-input source inventory and distinct coverage counts, private Treasury and Census metadata validation, public feed separation, redaction and no provider/database writes. |
| tests/sqlite-readonly-contract.test.mjs | 1b8506e2d72f51cb2041a26e62360421e506001f | Full: native SQLite read-only snapshot semantics across concurrent WAL commits, DML/DDL denial even with query_only disabled, native sidecar coordination and bounded busy result. |
| tests/stage-r6-host-registration.test.mjs | 2685a86466040f592b56905b7127f3e83fc3ca23 | Selected assertions: sixteen sealed source files staged in isolated fixture, existing approvals and DB preserved, exact manifest and source hashes, hardlink/junction/overwrite rejection and rollback snapshot. |

- Test-only reuse candidates: bounded dated ledger evidence, independent coordination, exact admission, immutable CI evidence, native SQLite read-only contract, isolated source staging. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 932/1309; total MJS 3108/3485 (89.18%), remaining 377; total unique assets 3124. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch521.
