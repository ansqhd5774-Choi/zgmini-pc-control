# Batch525 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8; three full reviews and five selected assertions reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/us-breadth-r17-source-preflight.test.mjs | 47bb4cb3d8078c726f32a02af614dbfe686e791c | Selected assertions: tracked-source cleanliness, bounded patch failure classification, verified source context and secret suppression, structural/fuzzy alignment and dispatcher diagnostics. |
| tests/us-breadth-r2-private-readonly.test.mjs | be966b37d2e5fe7d5b39f24050b4e0b8ccbbdbb9 | Selected assertions: fixed private receipt inventory, immutable output hash, ambiguous date and corrupt output handling, recorded Nasdaq/Dow evidence distinguished from raw or live verification. |
| tests/w01-infl19-d1-controller-selective-approval.test.mjs | 0856126b527c0d1710f726a8f36a36b20ac440dd | Full: exact selective three-file W01 manifest and rollback pin, fingerprint, owner approval and out-of-scope delta rejection. |
| tests/w01-inflation-r2-d1-readback.test.mjs | 5c0b134f85febdf27340b7d53b24b67698cd61fc | Full: fixed A light D1 readback contract, independently verified local reference comparison, date/value/body mismatch and malformed row handling. |
| tests/w01-inflation-r2-local-readonly.test.mjs | e9b3319b403ee027d51c8a7245a398be3c0e7672 | Full: fixed local inflation row contract, last trend point date/value comparison without mutation, explicit mismatch and malformed/missing states. |
| tests/w01-inflation7-writer-ledger-existing-a.test.mjs | f3d38a791532960c098ad65b612d3ec6dde946a6 | Selected assertions: bounded stored writer receipt, per-key and overall status consistency, writer-time evidence distinct from current D1, no provider or DB writes by inspection. |
| tests/w03-gmh-seven-collection-time-a.test.mjs | baf073d8da75f49e0e2a05aba1b4693b98928043 | Selected assertions: owner/source and one-shot admission, protected-file ancestry check, bounded saved manifest timestamp attestation, sanitized report and exact delivery readback. |
| tests/w03-gmh-seven-d1-seed-a.test.mjs | 2ccfc07bb5c22c783a7192bf2ccd60fd4662a5f3 | Selected assertions: exact read-only seed request and source preflight, 7x252 score comparison without raw output, separate R32 metadata not nonregression proof, stale/missing seed and fixed SELECT scope. |

- Test-only reuse candidates: bounded source diagnostics, private receipt evidence, selective manifest validation, date/value/hash readback, writer-time versus live evidence separation and fixed seed comparison. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 972/1309; total MJS 3148/3485 (90.33%), remaining 337; total unique assets 3164. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch526.
