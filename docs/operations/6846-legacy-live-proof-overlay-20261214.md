# #6846 Legacy live receipt proof — selective Controller overlay

## Immutable installation source
- Installed preimage: `f7bbc855bf56d46f23e134365a9663b18959ff09` (confirmed by successful #7297 request `pc-update-2258a1b2-c3d4-4e5f-8a6b-14d61214a001`).
- Exact target: `ce65fac80c9a5b30389bdba6d526b2a3fc695e78`, a single-parent child of the installed preimage.
- Selective source branch: `codex/6846-legacy-live-proof-overlay-20261214`.
- Source Main snapshot used for the approval manifests: `a44e3a544378bc673e8b54ca9c0a5a1131ba310c` (approved reader/helper/core-runtime blobs were rechecked byte-identical at this snapshot and again at current Main `afc3f2b6ede23e56b91b7fc5e899998be9f249b2`).

## Exact four-file effect
- `config/operations.json`: add only `legacy-core-invocation-proof-readonly` as Grade A / 60 seconds / light.
- `controller/operations.mjs`: add only the fixed reader import and the single dispatch branch; preserve every other installed operation.
- `controller/legacy-core-invocation-readonly.mjs`: add the merged #7140 fixed-path independent receipt reader.
- `controller/fixed-readonly-bytes.mjs`: synchronize the #7202-merged Windows BigInt file-identity and reparse-race hardening.

The reader's direct dependency `controller/core-runtime-source-readonly.mjs` is byte-identical at the installed preimage and current Main (`2f2b6c883561cb773441e56e56d455e9f03a1e19)); it is therefore not an allowed changed path. The operations module was patched against the exact installed preimage, not copied wholesale from Main.

## Verification boundary
- Source overlay commit is exact parent + four paths only.
- Existing Hosted Windows/Owner TEMP evidence from #7140 and #7202 is reusable only for the source modules/tests those runs actually pinned. The exact combined overlay still requires its own exact-head CI and exact-target verification.
- No Task start, schedule/Task/VBS/XML/config beyond the approved Controller registry, DB/D1/provider access, Archive retirement, Writer operation, or production data write is authorized.
- Installation requires this exact B manifest and a separate maintenance request. After installation, use a new requestId for one A/light read-only live receipt proof. Never replay #7184.

## Acceptance
1. Exact parent and four-file diff reverified.
2. Exact target source hashes match the manifest fingerprint.
3. Exact-head Windows CI and Owner PC TEMP packet pass independently.
4. B request succeeds with actual SHA = target, protected state unchanged, workflow enabled and `core-status` postcheck PASS.
5. New A request returns `LEGACY_CORE_INVOCATION_PROOF_VERIFIED` or a bounded UNKNOWN reason; no inference from fixtures.


## Exact Owner PC TEMP verifier
- Packet: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261214.ps1`
- It pins 14 immutable Git blobs from target `ce65fac80c9a5b30389bdba6d526b2a3fc695e78` and the already reviewed supporting test blobs.
- Requires 13 Node syntax checks, exact Grade A/light/60s registry and fixed dispatch checks, helper 10 (one narrowly permitted Windows symlink EPERM skip), Reader 11, Hybrid 43, Adapter 9, A-operation projection 4; total 77 completed.
- It uses only a unique TEMP directory, verifies local Git blob hashes, runs tests, and deletes TEMP. It does not read the live receipt, start a Task, access production DB/provider, or change operating files.
- Owner PC execution is still required; packet preparation is not a PASS result.

Packet Blob SHA-1 (Git): `9f2e9091062b83ad64b5072691f70229ee894717`.