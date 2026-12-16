# Batch533 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 5, selected assertions 3.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/w06-local-a-receipt-readonly.test.mjs | fc66c90565eec988e7bcb9bea2c15bebac35a144 | Full: isolated receipt fixtures, identity and worker/outer status separation, symlink rejection and redaction. |
| tests/w06-task-create-b-public-source-ci.test.mjs | 67574070e35b858e543ba1e2a3e56d9e55cb38d6 | Full: historical workflow fixture, read-only source CI, injected I/O and no task execution; not current topology proof. |
| tests/watchdog-activation-first-fail.test.mjs | bf8c1c1d1c5946c47a29d744801c27fa56af4a7b | Full: fixed incident query, preclaim/effect classification and bounded origin evidence. |
| tests/watchdog-b-protection-r2.test.mjs | dbfde66923601856da87fa6c3e985e8fdd3b3af7 | Full: protected-state comparison, exact approved preimages and source integrity, drift rejection. |
| tests/watchdog-b-upgrade.test.mjs | f467cac75d3b231345a991d9d1379b242694407b | Selected assertions: canonical request parsing, immutable approval and preimage, duplicate claim and health checks, revision-specific scope. |
| tests/watchdog-guardian-activation.test.mjs | 68020ed536b5bc92446577b1c594af8b76d837d1 | Selected assertions: authenticated staged scope, exact source binding, old/new identity and attestation, unknown result rejection. |
| tests/watchdog-guardian-r6-activation.test.mjs | 26368dc94ef2de5572b3bacd10185635024aa984 | Selected assertions: immutable manifest, pre/postcheck identity and standby readiness, bounded existing activation scope. |
| tests/watchdog-handoff-firstfail.test.mjs | 27340b9bc1a1c08523bb17c607e50c3d443917a6 | Full: fixed incident authentication, claim/receiver/checkout/lock observations kept separate from completion proof. |

- Test-only reuse candidates: bounded receipt projection, canonical request validation, protected preimage comparison, claim-state classification and attestation fixtures. Historical approvals confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1036/1309; total MJS 3212/3485 (92.17%), remaining 273; total unique assets 3228. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch534.
