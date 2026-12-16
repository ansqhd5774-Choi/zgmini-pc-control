# Batch490 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Six full reviews, two selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/controller-cline-development-approved-input.test.mjs | e987e2b0bd73d4eef56a9e50538edbe62e134400 | Full: exact request/issue/repository/branch/source and manifest provenance binding, detached snapshot, extra-field rejection and sensitive rejection redaction. Input binding is not execution authority. |
| tests/controller-cline-development-child.test.mjs | b7444b4dc519ba6e24d2ec02c54bbcfcf2027b55 | Selected assertions/declarations: exact four-file SDK integrity, bounded UTF-8/JSON input, approval block in child process, fake agent transcript/cost and patch preimage validation. Named real-process tests not executed; live provider unverified. |
| tests/controller-cline-development-deadline.test.mjs | b4d32f1a94edbd9e0e38ab1e43426be6dbe4fcd7 | Full: total deadline before and between requests, per-HTTP timeout distinction, shared abort signal and invalid approval before network. Injected clock/transport do not establish real cancellation or elapsed latency. |
| tests/controller-cline-development-engine.test.mjs | 726472a40bed3e3c38f5a1f864244910da020302 | Full: temporary Worker fixture verifies approval rejection, release of seat/request leases, evidence files and duplicate denial reuse without execution. Actual installed Worker and concurrent lease durability unverified. |
| tests/controller-cline-development-host-binding.test.mjs | f75eec0352fa3727045778bb4be9459c08208fe1 | Full: invalid workspace rejection, fixed child rejection without provider, executable override refusal and credential environment exclusion. Source assertions do not prove actual process isolation or live Windows host. |
| tests/controller-cline-development-host.test.mjs | 80e890db50a05ac866802ed588a60a98d2eb974d | Selected assertions/declarations: fixed executable and argv, environment allowlist, bounded streams, spawn/exit errors, timeout, unknown termination retains temp, cleanup once and stderr suppression. Mock event order and process termination are not OS-level proof. |
| tests/controller-cline-development-manifest-reader.test.mjs | 02a3dc60866a4630edc3db32572b1fcb468d7571 | Full: authenticated fixed GET, immutable ref and path, single-use reader, strict file/base64/blob digest and bounded response; sanitized failure without retry. Injected fetch does not verify actual API identity or credential state. |
| tests/controller-cline-development-proposal-store.test.mjs | f1725353c1cbe5829a89d1b86e14cac70cf56313 | Full: validated proposal-only artifact hash/size receipt, no raw patch in receipt, invalid proposal and workspace rejection, no overwrite. Temporary fixture and fake agent do not establish production storage durability or effect authorization. |

## Reuse and authority boundaries
- Candidates: immutable approval input binding, bounded child protocol, deadline propagation, denial reuse, process cleanup with unknown termination handling, verified single-use manifest reader and proposal-only storage receipt. Test-only assets, not certified runtime skills. Mock evidence and historical approval do not confer execution authority. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 692/1309; total MJS 2868/3485 (82.30%), remaining 617; total unique assets 2884. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch491.
