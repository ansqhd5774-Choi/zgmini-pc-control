# Batch521 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8; one full review and seven selected assertions reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/supervisor-orphan-console-readonly.test.mjs | b7b0a8664418c74ecd12c9048f5b5ee969658f69 | Full: six-seat console observation, shared group and identity uncertainty, redacted counts, fixed observational Windows probe with no signal or termination authority. |
| tests/supervisor-orphan-console-signal-windows-isolation.test.mjs | ddf8149ebce14af27b5f2e88c5572ad20a8d5ffe | Selected assertions: isolated temporary Windows console signal fixtures, actual receipt versus inferred support, unrelated peer remains unaffected; no operating console evidence. |
| tests/supervisor-orphan-lease-temp-fixture.test.mjs | 298cf74b31a0087af4661349c92b882d7eb80661 | Selected assertions: temporary lease CAS simulation, exact prior owner backup, one-use claim, rollback only on intact preimage, drift and unknown outcomes retain evidence. |
| tests/supervisor-orphan-no-spawn-heartbeat-actor.test.mjs | 5f28dd0c11745954449f412e14d56b938b41bfa7 | Selected assertions: double-probe heartbeat actor, inherited six identities, atomic status readback, drift/overlap latch failure, isolated writer and no direct process or lease mutation. |
| tests/supervisor-orphan-no-spawn-monitor.test.mjs | 79fd67976271fdbd9573d5b359213b5bf5a7b9a0 | Selected assertions: pure six-seat monitoring candidate, exact process and owner continuity, private lineage and resource/roster gates, no effect authority, continuity loss fails closed. |
| tests/supervisor-orphan-owner-continuity.test.mjs | 753b5af24287d1ae156963db19f932119296bc6b | Selected assertions: same-nonce owner continuity candidate, exact boot/source/heartbeat, live replacement owner requirement, independent resource checks and no process effects. |
| tests/supervisor-orphan-owner-preimage-readonly.test.mjs | c9fd8bebf049dca9f3af720c88dc33786b62bfb1 | Selected assertions: stable double-read private owner/host/heartbeat hashes, independent dead-owner and boot evidence, redacted result and fixed scope, no mutation authority. |
| tests/supervisor-orphan-owner-watchdog-crosscheck.test.mjs | 83d6ea299310837b57790046d46f9e7a4f1cc5d1 | Selected assertions: independent Controller admission, watchdog health not nonce proof, live listeners deny standby takeover, no operating heartbeat/lease writes or process spawns. |

- Test-only reuse candidates: redacted console observation, isolated temporary fixtures, lease CAS reconciliation, identity continuity and no-spawn monitoring contracts. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 940/1309; total MJS 3116/3485 (89.41%), remaining 369; total unique assets 3132. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch522.
