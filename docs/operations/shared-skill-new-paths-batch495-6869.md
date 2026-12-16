# Batch495 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Six full reviews, two selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/core-status-employment-r6-readonly.test.mjs | a88004e80284d07cb883452cd78848dfc7a19a4d | Selected declarations/assertions: bounded R6 collection/publication status, scoped failure code, stored result checksum, canonical timestamps and zero versus missing row counters. Prior release distinct from latest NOOP; actual checkpoint and publication unverified. |
| tests/core-task-observation.test.mjs | 54a16aaec855dc59653b43f4e6a579aaf3552b0b | Full: running but invisible instances, changed task state and missing engine PID remain distinct unknowns; VM fixture checks JScript before/after state capture. No actual Windows task observation. |
| tests/core092-completed-lineage.test.mjs | f080af14b08643b9cf138fa0e109f229eff60061 | Full: same-cycle collection/Writer binding, exact source identity and startup proof, chronology and publish outcome; diagnostic one-file manifest protects business files. Lineage does not establish all business data correctness or current runtime. |
| tests/core092-sixfile-writer-b-approval.test.mjs | eebdba691a8ee892b31f03dad9a2b3c98dd1adce | Full: historical six-file manifest, insertion preview preimage/after hashes, task/consumer/protected-file constraints and exact prepared local overlay. Synthetic preimage and candidate evidence not current authorization. |
| tests/d05-lineage-readonly.test.mjs | 88c97b76772a38ed00a49ccc6ff158aa38a29cd1 | Selected declarations/assertions: fixed bounded JSONL reader, missing/partial/duplicate/malformed row and UTF-8 rejection, approved/runtime source witness, sanitized aggregate envelope. ACL and backup explicitly unverified; no live ledger proof. |
| tests/d05-private-final-twofile-2400s-b-approval.test.mjs | f16a32edb384bfbed1b052fa87e9693d5b9f082a | Full: historical extended drain manifest changes only opt-in duration, preserves exact two-file single-run scope and denies unrelated effects. Prior drain approval not reusable operational permission. |
| tests/d05-private-final-twofile-b-approval.test.mjs | dfab9c7f33a6145dbf46530457879e8d43efa86e | Full: historical exact modification/addition manifest, readonly insertion preview, pre/post/candidate hashes and protected files; no unrelated effects. Source contract does not establish current installed state or approval. |
| tests/d05-writer-stage-timing-projection.test.mjs | 80a573452183649b219b7665da972969791cf534 | Full: bounded callback-only timing projection, unknown stage aggregation and sensitive field suppression, missing legacy timing versus invalid evidence. Checkpoint observation is not full Core duration, public D1 verification or recovery eligibility. |

## Reuse and authority boundaries
- Candidates: bounded checkpoint projection, task observation classification, same-cycle lineage, exact Writer overlay/preimage, sanitized JSONL proof and timing projection. Test-only assets, not certified runtime skills. Historical approvals and mock evidence do not confer operational authority. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 732/1309; total MJS 2908/3485 (83.44%), remaining 577; total unique assets 2924. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch496.
