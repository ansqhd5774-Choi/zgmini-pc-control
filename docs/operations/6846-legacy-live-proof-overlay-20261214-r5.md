# #6846 Legacy live receipt proof — selective Controller overlay R5

## Actual installed preimage
- R4 target `333592cfe978adf2b7bfb32d731f45d15a2da4bd` was superseded by #7080 B request #7381 (`pc-update-70800000-0000-4000-8000-202612140016`).
- #7381 SUCCEEDED: target=actual `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`, protected state unchanged, workflow enabled, recovery SHA NONE; result JSON/TXT uploaded.
- #7381 postcheck #49307943460 seat 2: `CORE_READONLY_DIAGNOSIS` PASS at actual SHA `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`, exit 0, operational/provider/D1 writes 0, SQLite unopened.
- The installed `controller/operations.mjs` and `config/operations.json` are exactly the pre-overlay blobs `ffa23156935bd9e1117bb935ae47de5fdff8026e` / `26076dccaea19adefdf57afc1bd1bf29b461dd7d`; neither contains the Legacy A operation registration/import/dispatch. A minimal overlay is required.

## R5 exact four-file target
- Installed preimage: `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`.
- Target: `4bfcc41a02a4b683aa826ea6174860a293c33e23`, direct one-parent child of the actual installed preimage.
- Exact compare: 1 ahead / 0 behind; exactly four files: `config/operations.json`, `controller/operations.mjs`, `controller/legacy-core-invocation-readonly.mjs`, and `controller/fixed-readonly-bytes.mjs`.
- No wholesale Main replacement. Source Main snapshot: `642886e6b309008ed3b036f5d97d99d93100f3eb`.
- Registry/Dispatcher/Reader/Helper blobs: `7d90002ef107239a8765ef2da1aa95d3f24ca430`, `349dfa76488bfea638b0338994cb2f8b220f2341`, `930a86e8007362894c5c6a2935a9fa42c8263012`, `44658aa767e66643b2c4472bceb1dd4c87ee3fee`.
- Manifest fingerprint: `14869d01a4ebcdf9f550f7b84d5606060ccc10efb9575c8c659b5ee5f3dda821`; rollback SHA: `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`.

## R5 Owner-PC TEMP verification — PASS
- Verifier: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261214_R5.ps1`.
- **Executed packet Blob:** `a97cfbc3f27183d9a12e2bb92989cf8bd2cbddd5`, pinned in PR #7310 head commit `5b14a3d16663a9fa38368c3347604424674784be`.
- The earlier packet Blob `6a9e27d386d1dc30934dd280e35f456b4cd31f12` was superseded after the Windows test-mock correction in merged PR #7396 (commit `58b4262730dda6afc31b0b970adbfb522a8291a3`). The final packet pins test Blob `96368cf76d69a4dbc76a8b9384c0a5eabd9e23d8`.
- Owner-PC output recorded 2026-12-14 14:44:14Z: immutable Blobs **14/14**, Node syntax **13/13**, Grade A/light/60s registration and fixed dispatch **PASS**.
- Test totals: **77 completed**, **76 passed**, **1 permitted Windows symlink-creation skip** (`EPERM`, `SYMLINK_UNVERIFIED`), **0 failed**. Fixed-read junction-race test passed; Legacy Reader 11/11, Hybrid policy 43/43, successor adapter 9/9, A-operation projection 4/4.
- Operational effects: `productionFilesChanged=0`, `taskStarts=0`, `databaseWrites=0`, `providerCalls=0`, `operationalWrites=0`, `sqliteOpened=false`.
- Result: `FINAL_STATUS PASS`. This is Owner-PC TEMP-only evidence; it does **not** install Controller B or read the live Legacy receipt.

## Remaining approval and live-proof gates
- PR #7310 remains OPEN/DRAFT; independent review submissions: **0**. Owner-PC TEMP PASS does not replace independent review/approval.
- Before any B request, independently recheck the actual installed Controller SHA and shared maintenance queue. The only currently recorded preimage for this R5 target is `16a51a0...`; any intervening installation invalidates the target and requires a newly pinned child.
- After an approved B install, verify target=actual, protected-state invariance, workflow enabled, result JSON/TXT, and a fresh `core-status` postcheck. Only then issue one new unique A/light live Legacy receipt read.
- Do not replay #7184. No R5 B install or live A receipt read has been submitted. Archive retirement and Task/VBS/XML/schedule, DB/D1/provider, or production-data effects remain out of scope.
