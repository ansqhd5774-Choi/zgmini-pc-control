# Batch518 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8; four full reviews and four selected assertions reviews. Text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/rollback-stalled-claim.test.mjs | b2a3c675ad1d4925ff75494fb99550db26866ef8 | Full: pinned stalled claim owner/record/backlog bytes, proven dead owner, reservation retention on uncertainty, exact authenticated postcheck failure and negative cases. |
| tests/rum-browser-evidence-selective-b.test.mjs | 41ba3d9e99efd91fd4a218ff50fbd383d708f999 | Selected assertions: selective two-file browser evidence manifest, exact installed/target pins, allowlist fingerprint, rollback snapshot and repinning after prior installation. |
| tests/rum-device-summary-after-w04-selective-pin.test.mjs | f9fc586bb461de3056b1db9c4fe7504d8b308bc5 | Full: single parser file hash, conditional installed W04 SHA, selective pin and manifest LF-byte integrity; rejects drift and extra file. |
| tests/rum-event-scope-selective-b.test.mjs | 664f23c6eb1c4b3f28c4f2a33a1cbdbe34ba62a5 | Full: event-group metadata single-file selective manifest, exact CAS and rollback source, rejects wrong installed SHA and additional changes. |
| tests/runner-job-history-readonly.test.mjs | 4c91ff1f4865e3fd0f522672bf5561414fef434a | Full: bounded runner log references and time windows, exact job attribution versus time-only hints, unavailable evidence not absence, redacted output and owner opt-in. |
| tests/runner-watchdog-installed-recovery.test.mjs | 17634b5b541efcbcbf78be49f717528749b26670 | Selected assertions: exact installed recovery intent and manifest, one-shot claim reconciliation/reuse, archive completion with both original byte proofs and original lease absence. |
| tests/runner-watchdog.test.mjs | 118fe4bcbe0a847b9c6b56d8b43987d95d01eadd | Selected assertions: heartbeat freshness and proven dead owner, intact lease archival, scoped handoff authentication, persisted readback, replay-before-preflight and pinned isolated source; partial suite review. |
| tests/s6-4078-backlog-only-plan.test.mjs | 3e4b1ed56d560b083e7095a30c629587e9f9076c | Selected assertions: backlog-only source plan and double-read CAS, fail-closed malformed or mismatched evidence; mutation authorization false and no replay. |

- Test-only reuse candidates: stalled claim proof, selective manifest verification, bounded job attribution, watchdog recovery evidence and non-executable backlog CAS. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 916/1309; total MJS 3092/3485 (88.72%), remaining 393; total unique assets 3108. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch519.
