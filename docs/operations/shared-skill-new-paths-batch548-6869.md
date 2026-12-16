# Batch548 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 4, selected functions 4.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/supervisor-orphan-six-b-admission.mjs | 2ccea94125a44618f695f545c1d9edd80f6fdadc | Selected functions: exact request and manifest validation, private live CAS/fence preflight; candidate only. |
| tools/supervisor-orphan-six-b-flat-request.mjs | 2c2147f25e66c6a83272b180a3ed9ed103c48ddb | Full source: bounded flat JSON string parser rejects duplicate and unexpected keys; fixed seven-field contract, no IO. |
| tools/supervisor-orphan-six-b-maintainer-inlet-source.mjs | dcf51a6b8bfecc634b00909c548d9808ae0d5a5e | Full source: trusted issue origin, read-only callback checks and maintainer attestation; explicitly candidate only. |
| tools/supervisor-orphan-six-b-receiver-source.mjs | 8ed7a3d866f3c34b64c12bc30f4837aee7608d51 | Selected functions: original claim reconciliation, merged manifest and latest owner decision/source CAS readback; no effect authorization. |
| tools/supervisor-orphan-six-birth-bound-readonly.mjs | e679db22dfdad6d4dff01efb6a426164cfd4b3b1 | Full source: bounded heartbeat read and two private WMI snapshots tied to stable preimage; no adoption or stop authority. |
| tools/supervisor-orphan-six-graceful-b-coordinator.mjs | ede3eceae0f49571229da81fc6c6cee0ee45efdd | Selected functions: approval, journal reconciliation, pre-signal proof, private signal/exit ports, recovery hold and watchdog handoff; effectful, postcheck pending. |
| tools/supervisor-orphan-six-graceful-source.mjs | 091baa043ba3dcd2ac80fa2f4dd8031f73f8ba3f | Selected functions: private identity/preflight predicates and source-only journal transitions, recovery-required on uncertain partial effect. |
| tools/supervisor-orphan-six-installed-seven-cas-readonly.mjs | a925bfd14e2638e077374af936da1c05ca36b18c | Full source: canonical ordered tuple digest, bounded regular-file checks, seven installed file byte comparisons; source-only candidate, not receiver ancestry proof. |

- Reuse candidates: strict duplicate-key parser, bounded file reads, canonical digests and source-only CAS predicates; approval and graceful signal coordination remain operation-specific, not generic execution authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1156/1309; total MJS 3332/3485 (95.61%), remaining 153; total unique assets 3348. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch549.
