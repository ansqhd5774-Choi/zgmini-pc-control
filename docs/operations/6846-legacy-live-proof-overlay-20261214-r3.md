# #6846 Legacy live receipt proof — selective Controller overlay R3

## Actual installed preimage
- R2 preimage `8e14ac186acae3c13d2bb9daaa2f350a711430a7` was superseded by #2258 Controller B request `pc-update-22580000-0000-4000-8000-202612140009`.
- #7353 B result: SUCCEEDED, target=actual `6904ff88b0afb9e17076556b604f0d18c112a067`, protected state unchanged, workflow enabled, recovery SHA none. Exact result JSON: `results/maintenance-pc-update-22580000-0000-4000-8000-202612140009.json`.
- #7356 postcheck: `CORE_READONLY_DIAGNOSIS` PASS at `controlSourceSha=6904ff...`, exitCode 0, protected-before/after SHA identical, operational/provider/D1 writes 0, SQLite not opened. Seat 5 JSON and TXT verified; seat 4 reused confirmation.
- #7353 TXT mirror was absent at last retrieval (`REPORT_UPLOAD_PENDING`); preserve TXT delivery as a separate pending evidence item.

## R3 exact four-file effect
- Installed preimage: `6904ff88b0afb9e17076556b604f0d18c112a067`.
- Target: `f2acea186aff4d84ed98e39bcc5c5c42b05414ae`, a single-parent child of the actual installed preimage.
- Exact compare: 1 ahead / 0 behind; exactly four changed files.
- `config/operations.json`: one `legacy-core-invocation-proof-readonly` Grade A / 60 seconds / light registration.
- `controller/operations.mjs`: one fixed reader import and one fixed dispatch branch, patched to the installed preimage.
- `controller/legacy-core-invocation-readonly.mjs`: exact fixed-path receipt reader.
- `controller/fixed-readonly-bytes.mjs`: hardened fixed-read and Windows reparse-race helper.

## Current source provenance
- Main snapshot: `66615cd828bee79a8f93f82778f21b9e3a20ec93`.
- Reader/helper/core-runtime/core-native dependency blobs rechecked byte-identical: `930a86e8007362894c5c6a2935a9fa42c8263012`, `44658aa767e66643b2c4472bceb1dd4c87ee3fee`, `2f2b6c883561cb773441e56e56d455e9f03a1e19`, `9a2b70cafc854f190eb0ece3254f52a44b2dbf5f`.
- Four-file allowlist and rollback-to-actual-preimage are in the R3 manifest; fingerprint: `14869d01a4ebcdf9f550f7b84d5606060ccc10efb9575c8c659b5ee5f3dda821`.

## Exact Owner-PC TEMP verifier R3
- Packet: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261214_R3.ps1`.
- Immutable Git Blob: `de28d365792efac25bb5171d54465ef281e926e5`.
- Expected: 14/14 immutable Git blobs, 13/13 Node syntax checks, exact Grade A/60s/light registration and dispatch, 77 completed tests, zero failures and zero operational effects.
- TEMP-only. It does not install Controller, read the live receipt, start Task, access DB/D1/provider or change production files.
- R3 packet execution is required. R1/R2 packet results do not substitute.

## Installation sequence and restrictions
- PR #7310 remains OPEN/DRAFT. Do not submit R3 B until exact R3 Owner-PC stdout/JSON is independently checked and PR review/approval conditions are satisfied.
- After R3 B succeeds, verify target=actual, protected state unchanged, workflow enabled, result JSON/TXT and `core-status` postcheck before issuing a distinct A/light live receipt read.
- Never replay #7184. Archive retirement and Task/VBS/XML/schedule, DB/D1/provider or production-data effects remain out of scope.