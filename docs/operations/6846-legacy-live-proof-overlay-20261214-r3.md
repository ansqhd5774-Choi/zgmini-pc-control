# #6846 Legacy live receipt proof — selective Controller overlay R3

## Immutable installed basis
- Actual installed Controller preimage: `6904ff88b0afb9e17076556b604f0d18c112a067`.
- It was installed by #7353 request `pc-update-22580000-0000-4000-8000-202612140009`, with target=actual SHA `6904ff88b0afb9e17076556b604f0d18c112a067`, protected state unchanged, workflow enabled and result JSON/TXT recorded.
- Post-install read-only `core-status` request #7356 returned PASS on controlSourceSha `6904ff88b0afb9e17076556b604f0d18c112a067`; operationalWrites/providerCalls/D1 writes were 0 and protected state unchanged.
- The previous R2 target `47ab2f422537266a296567070b6596c502ad4685` was parented to the old preimage `8e14ac186acae3c13d2bb9daaa2f350a711430a7` and is history-only. Do not install R2.
- R3 target: `f2acea186aff4d84ed98e39bcc5c5c42b05414ae`; direct single parent is the actual installed preimage `6904ff88b0afb9e17076556b604f0d18c112a067`. No Main merge is included in the Controller target commit.

## Exact four-file install effect
1. `config/operations.json` — add only `legacy-core-invocation-proof-readonly` as Grade A / 60 seconds / light.
2. `controller/operations.mjs` — add only the fixed reader import and fixed dispatch branch, based on the installed preimage.
3. `controller/legacy-core-invocation-readonly.mjs` — fixed-path independent invocation receipt reader.
4. `controller/fixed-readonly-bytes.mjs` — Windows BigInt file-identity and reparse-race hardening.

R3 preserves the separate #2258 producer change already installed in `controller/core-publication-failure-readonly.mjs`. The directly imported runtime reader `controller/core-runtime-source-readonly.mjs` remains unchanged and byte-identical to current Main.

- Current Main provenance snapshot: `9d7dce7793d7b4e86bc0f2f3695cf4cbebca7a99`.
- Selective branch: `codex/6846-legacy-live-proof-overlay-20261214-r3`.
- Four-file manifest fingerprint: `14869d01a4ebcdf9f550f7b84d5606060ccc10efb9575c8c659b5ee5f3dda821`.
- Rollback SHA: `6904ff88b0afb9e17076556b604f0d18c112a067`.
- Approval PR: https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7310

## Exact R3 Owner-PC TEMP verifier
- Packet: `tools/operator-packets/VERIFY_6846_LEGACY_RECEIPT_OVERLAY_20261214_R3.ps1`
- Immutable packet Git Blob: `5086babb2699e7d81e50c53455a23013fe0ca15d`
- Pins target `f2acea186aff4d84ed98e39bcc5c5c42b05414ae`.
- Required: 14/14 immutable blobs, 13/13 Node syntax checks, Grade A/light/60s registry and dispatch, 77 completed tests, zero failures, zero protected/operational effects.
- TEMP-only. It must not install, read live receipts, start Tasks, touch schedules, databases, providers, Archive or production data.
- No Owner-PC stdout/JSON has been received for R3. R2/R1 TEMP results and Hosted CI cannot substitute.

## Acceptance and stop conditions
1. Exact R3 parent and four-file diff reverified.
2. Exact R3 target allowlist and manifest fingerprint independently checked.
3. Exact-head PR CI plus exact R3 Owner-PC TEMP packet pass.
4. Only then obtain independent review and submit a separate B update when the shared Controller queue is clear.
5. Verify installed SHA=R3 target, protected state unchanged, workflow enabled and core-status PASS.
6. Submit one new unique A/light request for the fixed live Legacy receipt read. Never replay #7184.

Archive retirement, Task/VBS/XML/schedule changes, DB/D1/provider calls and production-data writes remain out of scope.
