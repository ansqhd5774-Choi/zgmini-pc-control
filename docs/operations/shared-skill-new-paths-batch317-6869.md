# Batch317 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| earnings-r5-cfo-survey-local-import-r2.mjs | 930163d9425986950e2ccf9b2dfc1c9bc912f459 | Local CFO survey importer, flattened visible/source text parsing, official URL validation, release/storage chronology, content hash evidence and merged release file; local writes. |
| earnings-r5-cfo-survey-local-import-r3.mjs | 0ef82435c6a871effa78a5b1e3e0a2afd01a943a | R2 parser reuse plus translated structural table parsing, period/mean-median handling, shared PIT record and evidence persistence; local writes. |
| earnings-r5-cfo-survey-local-import.mjs | 77941dc57402a25483037ea7d8e87b55d968a13a | R1 shared release document merge and HTML table parsing, source URL/hash and revision identity, staged JSON rename and source evidence; candidate for shared importer contract. |
| earnings-r5-g4-pit-ledger-r1.mjs | 282cc354b8f79eddf1f0c5939df120e84412dbd1 | Five-component prospective PIT ledger, source metadata and hash, checkpoint dedupe and retroactive append guard, read-only growth DB, temporary BEA archive extraction using tar, local ledger writes. |
| earnings-r5-production-cycle-r1.mjs | 758c88e47cf212bfca1d60da82b58b915fafc970 | Stored-only E1-R5 candidate computation, input metadata fingerprint and no-op, validated readiness/no reweight, prior trend merge, CFO history/candidate/report writes and failure retaining prior. |
| earnings-r5-production-forward.mjs | 438d93a2c00e16ba6a9043d026357c442033c90a | Stored CFO production history and guidance timeline helpers, source hash checks, availability-time selection and ambiguous guidance rejection; local file reads. |
| employment-r6-auto-collection.mjs | 1b8962e1c029901dc4ead527bd3f2b5d7ace2333 | Disabled-by-default scheduled collection adapter, approved/running source equality, DOL provider routing, bounded diagnostic counts and stored prior-release evidence; provider and DB effects through collector. |
| employment-r6-candidate-locator.mjs | 38342c864c75943d8d1016ff0aafde5f00e5770a | Windows read-only task/launcher discovery, Git source/config/clean checks, canonical candidate and Core DB separation, read-only SQLite table validation; fixed subprocess queries; no promotion authority. |

## Reuse and authority boundaries
- Candidates: shared source parser and revision merge contract, content-addressed evidence, release chronology, prospective ledger checkpoint, stored-input calculation and prior-result preservation, bounded diagnostics, canonical candidate discovery.
- CFO R1/R2/R3 are related versions, not interchangeable exact duplicates. URL validation and locally supplied bytes/date/hash do not independently prove official origin or historical availability. JSON staging/rename is not a multi-writer CAS. G4 ledger invokes tar for local archive extraction and writes temporary files and ledger; archive safety and historical availability require separate review.
- Production-cycle fingerprint includes file size/mtime metadata rather than full source-byte hash; no-op is not proof of unchanged bytes. Separate CFO history and candidate writes are not one atomic transaction. Forward timeline file hashes prove consistency with recorded digest, not external authenticity.
- Employment auto-collection is effectful when enabled; source equality alone is not trusted execution authority. Candidate locator invokes fixed Task/Git read-only commands and verifies candidate DB identity/table shape, not publication or promotion authorization.
- Related test paths mapped: tests/earnings-r5-cfo-import-cmd.test.mjs, tests/earnings-r5-cfo-survey-local-import-r2.test.mjs, tests/earnings-r5-cfo-survey-local-import-r3.test.mjs, tests/earnings-r5-cfo-survey-local-import.test.mjs, tests/earnings-r5-g4-pit-ledger-r1.test.mjs, tests/earnings-risk-production-contract-r3.test.mjs, tests/market-score-earnings-e1-r5-cfo-survey-r1.test.mjs, tests/market-score-earnings-e1-r5-production-domain.test.mjs, tests/market-score-earnings-e1-r5-production-wiring.test.mjs, tests/pc-writer-employment-r6-auto-collection.test.mjs, tests/pc-writer-employment-r6-auto-publication.test.mjs, tests/pc-writer-employment-r6-candidate-locator.test.mjs. Filename mapping only; executed 0.
- Selective static review of long files, not full dependency/security audit. No PC/SQLite/provider/D1/CI/subprocess execution, production changes or global executable skill promotion.

## Inventory
- Product 1211; Controller 292; total 1503; MJS 1487/3485 (42.67%); remaining 1998; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch318, next eight unregistered Product MJS.
