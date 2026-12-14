# #6846 Legacy live receipt proof — selective Controller overlay R4

## Actual installed preimage
- R3 preimage `6904ff88b0afb9e17076556b604f0d18c112a067` was superseded by #7080 B request `pc-update-70800000-0000-4000-8000-202612140015`.
- #7360 B result: SUCCEEDED, target=actual `90fe703238c403a23bf67ea07b212d5cb8a26525`, protected state unchanged, workflow enabled, recovery SHA none. Result JSON/TXT are uploaded.
- #7363 postcheck: `CORE_READONLY_DIAGNOSIS` PASS at `controlSourceSha=90fe...`, exitCode 0, protected-before/after SHA identical, operational/provider/D1 writes 0, SQLite unopened. Seat 5 PASS and seat 4 reuse confirmed.

## R4 exact four-file effect
- Installed preimage: `90fe703238c403a23bf67ea07b212d5cb8a26525`.
- Target: `333592cfe978adf2b7bfb32d731f45d15a2da4bd`, direct single-parent child of the actual installed preimage.
- Exact compare: 1 ahead / 0 behind; exactly four changed paths.
- `config/operations.json`: add one `legacy-core-invocation-proof-readonly` Grade A / 60 seconds / light registration.
- `controller/operations.mjs`: add one fixed reader import and one fixed dispatch branch to the installed preimage; no wholesale Main replacement.
- `controller/legacy-core-invocation-readonly.mjs`: exact fixed-path receipt reader.
- `controller/fixed-readonly-bytes.mjs`: hardened fixed-read helper; the installed #7360 helper was older and is replaced by the approved 446a... helper blob.

## Source provenance and tests
- Source Main snapshot: `75b67151af7c3d0e972ca4f3eeedc59acdd8bb89`.
- Reader blob `930a86e8007362894c5c6a2935a9fa42c8263012`; Helper blob `44658aa767e66643b2c4472bceb1dd4c87ee3fee`; Core runtime `2f2b6c883561cb773441e56e56d455e9f03a1e19`; Core native `9a2b70cafc854f190eb0ece3254f52a44b2dbf5f`.
- Exact four-file allowlist fingerprint `14869d01a4ebcdf9f550f7b84d5606060ccc10efb9575c8c659b5ee5f3dda821`; rollback SHA is exact installed preimage `90fe703238c403a23bf67ea07b212d5cb8a26525`.
- Existing regression contract remains: 14/14 immutable blobs, 13/13 syntax checks, 77 tests, zero failures/effects. R3 Owner-PC run output is not R4 evidence.

## Exact Owner-PC TEMP verifier R4
- Packet: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261214_R4.ps1`.
- Immutable Git Blob: `4fc4b038e04b55bafc7d225eecd70fd1f6268f20`.
- Packet pins R4 target `333592cfe978adf2b7bfb32d731f45d15a2da4bd` and same validated config/dispatcher/reader/helper blobs; TEMP-only, no install or live receipt read.
- R4 Owner-PC stdout/JSON has not been received. R3/R2 packet output and hosted CI cannot substitute.

## Installation gate
- PR #7310 remains OPEN/DRAFT. Do not submit R4 B until exact R4 Owner-PC stdout/JSON is independently checked and PR review/approval conditions are satisfied.
- After R4 B, verify target=actual, protected state unchanged, workflow enabled, result JSON/TXT, then a distinct `core-status` postcheck. Only then submit a new unique A/light live receipt read.
- Do not replay #7184. Archive retirement and Task/VBS/XML/schedule, DB/D1/provider or production-data effects remain out of scope.
## Main-versus-installed Controller source boundary (verified 2026-12-14)
- Current Main contains a `legacy-core-invocation-proof-readonly` registration/import/dispatch plus additional Controller async/scheduler and audit-diagnostic additions.
- The latest installed Controller preimage `90fe703238c403a23bf67ea07b212d5cb8a26525` does NOT contain the Legacy reader import/dispatch. Its installed `controller/operations.mjs` Git Blob is `ffa23156935bd9e1117bb935ae47de5fdff8026e`; current Main's is `7548359a60c1cf9614ac4ac5d0add5c3f0ff63fb`.
- R4 intentionally does NOT copy the wholesale Main `controller/operations.mjs` or `config/operations.json` into the installed PC. It builds a four-file minimal overlay directly on the exact installed preimage, adding only the Legacy A operation registration, fixed reader dispatch, fixed-path reader and hardened fixed-read helper. This preserves every other Main-only not-yet-installed operation and avoids unintentionally installing unrelated scheduler/async/audit changes.
- Current Main also has the operation registration, but that does not prove the Owner PC has it: the separate actual installed SHA still reads `90fe...`. The R4 exact preimage remains necessary unless an independently verified Controller B installation changes that SHA.
## Additional Main delta after 2026-12-14 14:19 KST
- Main advanced to `75b67151af7c3d0e972ca4f3eeedc59acdd8bb89` with two commits: a workflow contract extension, new file-hash overlay test, and a read-only publication diagnostic/test adjustment plus matching approval records.
- The current R4 Registry/Dispatcher blobs remain `954e0fa79db015efd7384de72b9ca2e5de75365f` / `84ff08acb99848bc3c5adafa34f18c045501b081`; Reader/Helper remain `930a86e8007362894c5c6a2935a9fa42c8263012` / `44658aa767e66643b2c4472bceb1dd4c87ee3fee`. R4 source/test dependencies are unchanged.
- No wholesale Main Controller replacement is performed. R4 still adds only its exact four-file overlay to installed SHA `90fe...`.
- Shared B request #7381 (`pc-update-70800000-0000-4000-8000-202612140016`, target `16a51a0...`) is only at `REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED`; no terminal installation receipt exists yet. Do not submit a competing R4 B request until #7381 resolves and actual installed SHA is re-observed.