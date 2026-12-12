# #6869 test and historical evidence batch 5
Product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022.
| Test path | Blob | Direct test declarations observed |
|---|---|---:|
| scripts/pc-writer/publication-guard.test.mjs | ab94ab269fa318cff0650db5d7fada329b370232 | 3 |
| tests/functional-provider-counts.test.mjs | d47213e4a333ba47c9e954940e693874bc2bd148 | 10 |
| tests/functional-provider-publication.test.mjs | 31adf1953e9882d47a669fedc91cb727c2e82050 | 3 |
| tests/functional-provider-runtime.test.mjs | 98ea79a97ba41a6d2c34422a8c66a050d5d9f043 | 8 |
| tests/functional-provider-stored-proofs.test.mjs | 94bd7d633f57561272bee4918aad8baae40f1878 | 6 |
30 direct declarations, not full test count or executed results. Source compatibility, failure isolation, freshness, exact anchor, duplicate/conflict rejection, shutdown distinction and bounded diagnostics are covered by existing test definitions.
Historical evidence: product issue #1980 closed; control results/http-three-1980-20261208.json blob 53fa059868dd8f7f05c0b26424c4ef894fbaeec0 read. Recorded 55 tests and 4 CI passes, 3 installed file matches, verified upload, API 14/14 HTTP 22/22 at 2026-12-08T06:05:21.289Z. Functional counts differ from legacy transport counts in same UI response; preserve scope. Historical evidence is not current health or proof all five pinned test files ran at same revision. Source d8e970dffb272c7cd9d0d71127ebce21d445064f, native 01b0bb6f13cdda62d36d216999a167057513ad07; exact test lineage and receipt pair still pending.
Targeted body reads 37+5=42/3495 including tests. Overall 0/6. No production change.