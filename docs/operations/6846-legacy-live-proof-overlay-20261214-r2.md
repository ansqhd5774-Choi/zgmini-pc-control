# #6846 Legacy live receipt proof — selective Controller overlay R2

## Current immutable installation basis
- Actual installed preimage: `8e14ac186acae3c13d2bb9daaa2f350a711430a7`.
- Independent Controller audit #7346: PASS, actual execution SHA `8e14ac186acae3c13d2bb9daaa2f350a711430a7`, Watchdog/standby/Supervisor and local postcheck/smoke ledger verified; operating writes/provider/D1 writes/SQLite opens all zero.
- The one-file Controller update #7344 completed successfully with target=actual `8e14ac186acae3c13d2bb9daaa2f350a711430a7`, protected state unchanged, workflow enabled and uploaded result pair verified. This supersedes the earlier #7310 preimage `f7bbc855bf56d46f23e134365a9663b18959ff09`.
- Exact target: `47ab2f422537266a296567070b6596c502ad4685`, a one-parent child of the actual installed preimage. No merge from Main and no other installed files are included.
- Source Main snapshot used by the selective-source manifest: `132062899cc2e1e8092aa29dc731a7788dcc6b6e`.

## Exact four-file Controller effect
1. `config/operations.json` — add one `legacy-core-invocation-proof-readonly` Grade A / 60s / light registration.
2. `controller/operations.mjs` — add one fixed reader import and one fixed dispatch branch to the installed preimage. Do not replace the module with Main.
3. `controller/legacy-core-invocation-readonly.mjs` — exact merged #7140 fixed-path read-only receipt reader.
4. `controller/fixed-readonly-bytes.mjs` — exact merged #7202 Windows file identity / reparse-race hardened helper.

The current Main blobs for the imported runtime dependency `controller/core-runtime-source-readonly.mjs`, the reader and the helper are byte-identical to the selected dependencies: `2f2b6c883561cb773441e56e56d455e9f03a1e19`, `930a86e8007362894c5c6a2935a9fa42c8263012`, `44658aa767e66643b2c4472bceb1dd4c87ee3fee`. Only four files are in the install allowlist. Exact target compare is 1 ahead / 0 behind the actual preimage.

## Approval and verification
- Approval PR: https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7310
- Target source branch: `codex/6846-legacy-live-proof-overlay-20261214-r2`
- Installed SHA: `8e14ac186acae3c13d2bb9daaa2f350a711430a7`; target SHA: `47ab2f422537266a296567070b6596c502ad4685`.
- Manifest fingerprint: `14869d01a4ebcdf9f550f7b84d5606060ccc10efb9575c8c659b5ee5f3dda821`.
- Four files' exact SHA-256 allowlist and rollback-to-installed-preimage are recorded in the R2 approval manifest.

## Exact Owner-PC TEMP verifier R2
- Packet: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261214_R2.ps1`
- Immutable packet Git Blob: `b476e3ea4f3b66d4f07d75df1c9ce4cce34f191b`
- Pins target `47ab2f422537266a296567070b6596c502ad4685`; exact operations source blob `349dfa76488bfea638b0338994cb2f8b220f2341`.
- Expected gates remain: 14/14 immutable blobs; 13/13 Node syntax; exact Grade A/light/60s registry and fixed dispatch; helper 10; reader 11; hybrid policy 43; successor adapter 9; A-operation projection 4; total 77 completed; zero failures; zero protected/operational effects.
- TEMP-only. It must not install, read the live receipt, start a Task, touch schedules, databases, providers, Archive or production data.
- Exact R2 packet output has not yet been executed/returned. Prior PR CI and the R1 packet are not a substitute. #7184 remains BLOCKED and must never be replayed.

## Current disposition
- Hosted CI from the older target is not evidence for this R2 commit. R2 exact-head CI must be checked independently.
- No Controller B installation request has been submitted for R2. The approval PR remains draft until exact R2 source CI and Owner-PC TEMP output are independently reconciled.
- After those gates, submit a distinct approved B update only when the shared Controller queue is free, verify actual installed SHA and core-status postcheck, then issue a new unique A/light request for the live Legacy receipt proof.
- Archive retirement and Task/VBS/XML/schedule, DB/D1/provider or operational-data changes remain out of scope.
