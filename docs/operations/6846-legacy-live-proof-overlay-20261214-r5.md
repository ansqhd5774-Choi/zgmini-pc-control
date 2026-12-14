# #6846 Legacy live receipt proof — selective Controller overlay R5

## Actual installed preimage
- R4 target `333592cfe978adf2b7bfb32d731f45d15a2da4bd` was superseded by #7080 B request #7381 (`pc-update-70800000-0000-4000-8000-202612140016`).
- #7381 SUCCEEDED: target=actual `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`, protected state unchanged, workflow enabled, recovery SHA NONE; result JSON/TXT uploaded.
- #7381 postcheck #49307943460 seat 2: `CORE_READONLY_DIAGNOSIS` PASS at actual SHA `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`, exit 0, operational/provider/D1 writes 0, SQLite unopened.
- The new installed `controller/operations.mjs` and `config/operations.json` are exactly the previous installed blobs `ffa23156935bd9e1117bb935ae47de5fdff8026e` / `26076dccaea19adefdf57afc1bd1bf29b461dd7d`; neither contains the Legacy A operation registration/import/dispatch. Therefore a minimal overlay remains necessary.

## R5 exact four-file target
- Installed preimage: `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`.
- Target: `4bfcc41a02a4b683aa826ea6174860a293c33e23`, direct one-parent child of the actual installed preimage.
- Exact compare: 1 ahead / 0 behind; exactly four files: config registry, Controller dispatcher, Legacy fixed-path Reader, hardened fixed-read helper.
- No wholesale Main replacement. Source Main snapshot: `642886e6b309008ed3b036f5d97d99d93100f3eb`.
- Registry/Dispatcher/Reader/Helper blobs: `7d90002ef107239a8765ef2da1aa95d3f24ca430`, `349dfa76488bfea638b0338994cb2f8b220f2341`, `930a86e8007362894c5c6a2935a9fa42c8263012`, `44658aa767e66643b2c4472bceb1dd4c87ee3fee`.
- Manifest fingerprint remains `14869d01a4ebcdf9f550f7b84d5606060ccc10efb9575c8c659b5ee5f3dda821`; rollback SHA `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`.

## Exact R5 Owner-PC TEMP verifier
- Packet: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261214_R5.ps1`.
- Immutable packet Blob: `6a9e27d386d1dc30934dd280e35f456b4cd31f12`.
- Required: 14/14 immutable blobs, 13/13 syntax, Grade A/60s/light registration and dispatch, 77 completed tests, zero failures, zero protected/operational effects.
- TEMP-only; no Controller install, no live Legacy receipt read, no Task/DB/D1/provider or production data modifications.
- R5 Owner-PC stdout/JSON has not been received. R1–R4 results and hosted CI do not substitute.

## Installation gate
- PR #7310 remains OPEN/DRAFT. Do not submit R5 B until exact R5 Owner-PC stdout/JSON is independently verified and independent review/approval gates are satisfied.
- After R5 B, verify target=actual, protected state unchanged, workflow enabled, result JSON/TXT and a new `core-status` postcheck. Only then issue a new unique A/light live receipt read.
- Do not replay #7184. Archive retirement and Task/VBS/XML/schedule, DB/D1/provider and production-data effects remain out of scope.
## Latest Main delta after R5 branch creation
- Main advanced to `a42eb34537ba5edcc6f58194ff82f74f08c47530` with approval records and read-only PC result JSON/TXT only. R5 controller registry/dispatcher/reader/helper and test dependencies are unchanged.
- R5 remains a four-file overlay directly based on installed SHA `16a51a0...`; no unrelated Main-only changes are copied.
- Latest Main delta after R5 sync: two approval/PC read-only result records only; no R5 Controller or test dependency changes.
