# #6846 Legacy live receipt proof — combined selective Controller overlay R8

## Why R8 replaces R7
- R7 target `5f520baa661607d9d47d91d10e892fb756720699` was based on preimage `4989c7cdcdbf8b0b4ad4204ac996f597bc2a7b84`.
- #7446 request `pc-update-7367b01f-4b2c-4e12-9a01-202612150001` SUCCEEDED and installed target=actual `7f97f88c58c8441120dba995a379d0789a597582`; protected state unchanged, workflow enabled, result JSON/TXT verified.
- #7449 postcheck run `49326780804` returned `CORE_READONLY_DIAGNOSIS` PASS at `7f97f88...`, returnContract COMPLETE, protected before/after hashes identical, operational/provider/D1 writes 0, SQLite unopened.
- #7446 added a fixed-path, read-only Controller execution-file hash observer to `controller/operations.mjs`. R7 would overwrite that addition. R8 therefore transplants only the Legacy A import/dispatch onto the actually installed observer source.

## R8 exact direct-child target
- Installed preimage: `7f97f88c58c8441120dba995a379d0789a597582`.
- Target: `dfd49c5b4f116fe02d2bb7a1ddecb79c43e1758e`.
- Git parent: exactly installed preimage; compare 1 ahead / 0 behind.
- Exactly four changed paths: `config/operations.json`, `controller/operations.mjs`, `controller/legacy-core-invocation-readonly.mjs`, `controller/fixed-readonly-bytes.mjs`.
- R8 `controller/operations.mjs` preserves the #7446 `inspectPinnedControllerFileEvidence` function and its `controller-operating-audit-readonly` return field. It adds exactly one fixed Legacy reader import and one fixed `legacy-core-invocation-proof-readonly` dispatch. It does not copy unrelated Main operations.
- #7439 Cline communication overlay remains in the installed parent `7f97...`, unchanged.
- The fixed helper, Legacy reader and config content are reused from the R7-tested inputs. Combined dispatcher is newly constructed and must be validated by R8 TEMP and hosted CI.
- Latest Control Main provenance (Manifest/Pin/this document): `41e58e879f6a4dd789b8a9137a956293b49cb3d3`. #7492 ended BLOCKED / `CONTROLLER_IMPORT_MISSING`; actual SHA remained `7f97f88...`, so no installation superseded R8's preimage. Latest Main provenance refreshed to `41e58e879f6a4dd789b8a9137a956293b49cb3d3`. Main's current `config/operations.json` and `controller/operations.mjs` differ from the R8 custom target by design: R8 preserves the exact installed preimage's #7446 observer and adds only Legacy A registration/dispatch; unrelated Main-only operations are not imported. The remaining 12 non-custom R8 dependency blobs were re-read against latest Main and all 12 match exactly. The two custom paths remain pinned to exact R8 target blobs and parent `7f97f88...`.
- R8 branch: `codex/6846-legacy-live-proof-overlay-20261215-r8`.
- Manifest fingerprint: `3fce26d161bc37c0c4671f5f627e5860802f02d283597043e8d6ae20c5517c52`.
- Rollback: exact installed preimage `7f97f88c58c8441120dba995a379d0789a597582`.

## R8 Owner-PC TEMP verifier
- Path: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261215_R8.ps1`.
- Immutable packet Blob (with explicit #7446 observer-preservation assertion): `180321e8c65f942dc4c3873a25f882a592db3f44`.
- Packet must verify 14/14 exact blobs, 13/13 Node syntax, A/light/60s Legacy registry and dispatch, plus preserved #7446 observer registration/function/call/dispatch/return field exactly once; 77 completed tests, zero failures, junction-race PASS and zero operational effects.
- **R8 Owner-PC TEMP packet has NOT been run.** R5/R6/R7 outputs do not substitute for this exact combined source.
- TEMP-only; no Controller B installation, Task start, live Legacy receipt read, DB/D1/provider or operational writes.

## Approval and operating gates
- PR #7310 is the R8 approval record and remains OPEN/DRAFT until exact R8 TEMP proof and independent review.
- Before any B request, re-read actual installed SHA and shared Controller B queue. If actual is not exactly `7f97f88c58c8441120dba995a379d0789a597582`, discard this target and rebuild a direct child.
- After approved B, verify target=actual, protected state unchanged, workflow enabled, JSON/TXT and fresh `core-status` PASS. Only then submit one unique Grade A/light live Legacy receipt read.
- Do not replay #7184 or any earlier Request ID. No Archive/R38 retirement, Task/VBS/XML/schedule, DB/D1/provider or production-data effects.
