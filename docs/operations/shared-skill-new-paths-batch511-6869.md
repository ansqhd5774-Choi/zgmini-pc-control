# Batch511 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source fetches matching fixed tree SHA 8/8; two full reviews and six selected assertions reviews. Second fetch SHA compared, text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/policy-cas-readonly.test.mjs | 068a146019d72a943454ba8730a7c51fbdeb8a4e | Selected assertions: read-only CAS observation and comparison, installed policy validation, public projection redaction, deterministic fingerprint, file identity drift rejection; no authority. |
| tests/policy-cas-windows.test.mjs | eea3daaaa00965a5fb02ff59b5bdcb2f3744ddac | Full: isolated Windows filesystem CAS fixture detects hardlinks, junctions and mid-read mutation; no operating host proof. |
| tests/pr-review-risk.test.mjs | 38f3830be9aff4367bb783d54063cc78025a5bcd | Selected assertions: advisory PR risk, exact diff base/head, missing or capped evidence, sensitive path effect review without automatic owner gate, listed authority delta. |
| tests/preimage-manifest-contract.test.mjs | 4d6cf77d657d16b9b0ab5fe14b3c6aca6b90995e | Selected assertions: approved manifest hash/path/effect scope, immutable event SHA, credential isolation, bounded stage failure and worker input. |
| tests/process-inventory-timeout.test.mjs | 052449682902a9ce7d189b147618b6cd9b987f31 | Full: mocked fixed PowerShell timeout and output cap settle even without close; normal output preserved; no real child execution proof. |
| tests/process-inventory-unstarted-receipt.test.mjs | f4d24bd75c199ec6ea3c9ce375933d5368f47d7c | Selected assertions: original unstarted observation receipt, idempotent bot marker, exact identity and workflow job evidence, hosted reporting separate from PC execution. |
| tests/provider-activity-runtime-readonly.test.mjs | d89c4ba1da2f43cdcef93a3b619ce7aac03028b8 | Selected assertions: bounded historical provider activity, explicit unknown/missing status, duplicate suppression, KST date boundaries, status counts and redaction; no live provider calls. |
| tests/public-a-controller-selective-source.test.mjs | 96a717e035e36c1d0a8b26a865f6909adc3a5e6c | Selected assertions: selective source exact parent and four-file overlay, pinned bytes and import closure, unchanged private configuration, source-only candidate not approved or installed. |

- Test-only reuse candidates: CAS identity checks, advisory risk classification, immutable preimage scope, bounded subprocess handling, idempotent failure receipts, provider evidence aggregation and selective source verification. No live operational authorization inferred.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 860/1309; total MJS 3036/3485 (87.12%), remaining 449; total unique assets 3052. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch512.
