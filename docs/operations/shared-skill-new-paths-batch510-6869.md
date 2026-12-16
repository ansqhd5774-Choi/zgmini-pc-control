# Batch510 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source fetches matching fixed tree SHA 8/8; two full reviews and six selected assertions reviews. Second fetch SHA compared, text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/pc-host-inventory-public-source-ci.test.mjs | fcc96b191d74b35210b187449b954dad704a0f87 | Full: exact owner/repository hosted read-only source CI; path filters and host-native probe skips; operational jobs separate. |
| tests/pc-host-inventory-readonly.test.mjs | 2b3102d1ddc68ce4e0d133788d0ef56db6d88c61 | Selected assertions: authenticated role and scope, fixed-path VM presence probe, identity separation, bounded non-sensitive report; presence is not boot proof. |
| tests/pc-job-late-label-intake.test.mjs | 04bfca0e7dfcf27c079b82f419f6b657e8ca30f3 | Selected assertions: owner opened/labeled admission, pinned installed Controller preflight, immutable provenance and duplicate result reuse; not execution authorization. |
| tests/pc-job-request-client.test.mjs | 0adac9c8d4f3ffd4c68d38772b9c034e552f162c | Selected assertions: canonical request title/label/body, owner/source validation, existing request reconciliation, single POST and ambiguous response no retry, scoped manifest checks. |
| tests/pc-process-inventory-public-source-ci.test.mjs | 59e33c9a06d8f0eeec3e332c9f2c59ad8cdfa611 | Full: hosted process source CI exact owner/repo, input paths, read-only permissions and separate operational snapshot jobs. |
| tests/pc-source-r2-readonly.test.mjs | 937b8981b7cc69554a8a4de76de4d60284183551 | Selected assertions: static nested VBS launcher trace, bounded module digests, missing/unsafe/oversized source handling and no runtime proof. |
| tests/pc-volume-identity-readonly.test.mjs | dc0630d051ae573c5b7aba69a3abee5056a50d14 | Selected assertions: fixed role/host scope, bounded read-only native volume/file IDs, sanitized output and isolated fixture; not offline volume proof. |
| tests/pc-winpe-vm-firmware-readonly.test.mjs | e5758a9aecdbd347eab018cf402b80daccfd25c3 | Selected assertions: fixed WMI and executable discovery, host role separation, unknown vs absent, metadata-only VM evidence; no boot or C authorization. |

- Test-only reuse candidates: bounded host/source inventory, authenticated admission, duplicate-safe submission, isolated native probes and evidence scope. No live host or operational authorization inferred.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 852/1309; total MJS 3028/3485 (86.89%), remaining 457; total unique assets 3044. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch511.
