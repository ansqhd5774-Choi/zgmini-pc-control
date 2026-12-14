# #6846 Legacy live receipt proof — selective Controller overlay R6

## Why R6 replaces R5
- R5 target `4bfcc41a02a4b683aa826ea6174860a293c33e23` was a direct child of installed preimage `16a51a0bbe81a6c196eb17c76cd12a32cf73faec`.
- After R5 TEMP proof, the separate #2258 maintenance request #7413 succeeded: request `pc-update-22580000-0000-4000-8000-202612140011`, target=actual `af660c82d22bf2ebb6b765acbc3490b55f9a39d9`; protected state unchanged and workflow enabled.
- Postcheck #7418 / run #49314760649 returned `CORE_READONLY_DIAGNOSIS` PASS at actual SHA `af660c82...`.
- Therefore R5 is historical/test evidence only and MUST NOT be installed. R6 is re-created directly on the new verified preimage.

## R6 exact direct-child target
- Installed preimage: `af660c82d22bf2ebb6b765acbc3490b55f9a39d9`.
- Target: `ecec75e42ba066124c648a66dc590d61947abe86`.
- Git parent: exactly the installed preimage; compare is 1 ahead / 0 behind.
- Exactly four changed paths:
  1. `config/operations.json`
  2. `controller/operations.mjs`
  3. `controller/legacy-core-invocation-readonly.mjs`
  4. `controller/fixed-readonly-bytes.mjs`
- The parent retains the separately installed `controller/core-source-context.mjs` inventory projection (Blob `da6d85b0186cf1716e3b866caed023aef14f02b0`). No rollback or replacement of that unrelated #2258 feature.
- R6 reuses the exact four tested R5 content Blobs because the corresponding base config/dispatcher/helper were unchanged at the new installed preimage. The Reader is an added fixed-path file.
- Latest Control Main snapshot (re-read after the additional Cline communication diagnostic and PC receipt updates; all R6 dependency blobs reverified unchanged): `1db2394d146a29ffb52d7e3e89af5fdda0bdd581`. Current Main Reader and fixed-read Helper blobs remain `930a86e8007362894c5c6a2935a9fa42c8263012` and `44658aa767e66643b2c4472bceb1dd4c87ee3fee`, byte-identical to the R5 tested inputs.
- R6 branch: `codex/6846-legacy-live-proof-overlay-20261214-r6`.
- Manifest fingerprint (same four allow-file SHA256 values): `14869d01a4ebcdf9f550f7b84d5606060ccc10efb9575c8c659b5ee5f3dda821`.
- Rollback: exact installed SHA `af660c82...`.

## R6 TEMP verifier packet
- Path: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261214_R6.ps1`.
- Immutable packet Blob: `fc618cef5861633e115ef1d31e8b5a755831ee72`.
- Packet pin is updated to R6 target `ecec75e42ba066124c648a66dc590d61947abe86`; expected 14 exact blobs, 13 syntax checks, A/light/60s registry+dispatch, 77 completed tests, no failures except the explicitly permitted Windows symlink EPERM skip, zero operational effects.
- **R6 Owner-PC TEMP packet has not yet been run.** R5 PASS is supporting content/test evidence but does not substitute for R6 exact-target packet execution.
- The R6 packet performs no Controller installation, Task start, live receipt read, DB/D1/provider call, Archive mutation, or production data write.

## Approval and operational gates
- PR #7310 remains the approval reference. R6 must pass exact packet execution and exact-head hosted CI, plus independent review/approval, before any B request.
- Before submitting B, re-read actual installed Controller SHA and shared B queue. If actual SHA is not exactly `af660c82d22bf2ebb6b765acbc3490b55f9a39d9`, discard this R6 target for installation and create another direct-child candidate.
- After an approved B installation, verify target=actual, protected state unchanged, workflow enabled, result JSON/TXT and a new `core-status` PASS. Only then submit one unique Grade A/light live Legacy receipt read.
- Do not replay #7184 or any prior request ID. No Archive/R38 retirement, Task/VBS/XML/schedule, DB/D1/provider or production-data effects are part of R6.
