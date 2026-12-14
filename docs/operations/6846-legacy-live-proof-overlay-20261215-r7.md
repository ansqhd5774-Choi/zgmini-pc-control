# #6846 Legacy live receipt proof — selective Controller overlay R7

## Why R7 replaces R6
- R6 target `ecec75e42ba066124c648a66dc590d61947abe86` was a direct child of installed preimage `af660c82d22bf2ebb6b765acbc3490b55f9a39d9`.
- Subsequent #2258 request #7439 `pc-update-70800000-0000-4000-8000-202612150001` SUCCEEDED and installed target=actual `4989c7cdcdbf8b0b4ad4204ac996f597bc2a7b84`; protected state unchanged, workflow enabled, result JSON/TXT verified.
- #7439 commit is an exact direct child of `af660...` and only adds `controller/cline-communication-readonly.mjs` (69 insertions / 2 deletions). The four files needed by the Legacy proof overlay were unchanged between preimage `af660...` and new installed SHA `4989...`.
- Therefore R6 target is historical and MUST NOT be installed. R7 is re-created as a direct child of the new installed SHA, retaining the #7439 Cline communication overlay.

## R7 exact direct-child target
- Installed preimage: `4989c7cdcdbf8b0b4ad4204ac996f597bc2a7b84`.
- Target: `5f520baa661607d9d47d91d10e892fb756720699`.
- Git parent: exactly installed preimage; compare 1 ahead / 0 behind.
- Exactly four changed paths: config/operations.json, controller/operations.mjs, controller/legacy-core-invocation-readonly.mjs, controller/fixed-readonly-bytes.mjs.
- Current installed `controller/cline-communication-readonly.mjs` from #7439 is retained unchanged.
- The existing fixed-read Helper, Reader, and operations/config preimage files are byte-identical to the prior `af660...` base; R7 reuses the tested four-file content from R6.
- Latest Control Main snapshot used for selective source provenance (re-read after #7446 intake; Main delta since 4e5db consists of observer approval/pin/doc/test, audit workflow and process-inventory result files. All 14 R7 packet input Blobs were individually re-read from latest Main and matched exactly) (re-read after #7439 install; latest Main delta since 68844 is result JSON/TXT only, and all R7 input dependency blobs remain unchanged): `9760a904ff1b3dddaa8e1c40d85f8fdf750d3194`.
- R7 branch: `codex/6846-legacy-live-proof-overlay-20261215-r7`.
- Manifest fingerprint: `14869d01a4ebcdf9f550f7b84d5606060ccc10efb9575c8c659b5ee5f3dda821`.
- Rollback: exact installed preimage `4989c7...`.

## R7 Owner-PC TEMP verifier
- Packet path: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261215_R7.ps1`.
- Immutable packet Blob: `17158724792defb206a9e47c52e0d0bf3c825437`.
- Packet is pinned to R7 target `5f520baa...`; it must verify 14/14 exact blobs, 13/13 syntax, registry/dispatch, 77 completed tests, zero failures and zero operational effects.
- **R7 Owner-PC TEMP packet has NOT been run.** R5/R6 packets/results are not substitutes.
- Packet is TEMP-only; no Controller B install, no Task start, no live receipt read, no DB/D1/provider or operational writes.

## Approval and operating gates
- PR #7310 is the R7 approval record and remains OPEN/DRAFT until independent review.
- Before any B request, re-read actual installed SHA and shared maintenance queue. If actual SHA is not exactly `4989c7...`, discard R7 for installation and create a new direct-child candidate.
- After approved B, verify target=actual, protected state unchanged, workflow enabled, result JSON/TXT and fresh `core-status` PASS. Only then submit one unique Grade A/light live Legacy receipt read.
- Do not replay #7184 or any previous Request ID. No Archive/R38 retirement, Task/VBS/XML/schedule, DB/D1/provider or production-data effects are part of R7.
