# #6869 Batch73 Controller ownership regression
Controller pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Controller baseline 199 reconstructed from B32–35 (all later credited paths product-only). Two new Controller paths, zero overlaps. Prior total 323 per B72. Full 21-ledger reconstruction exceeded per-call tool limit; repository-partitioned dedup used instead.
| Path | Blob | Classification |
|---|---|---|
| tests/supervisor-status-write.test.mjs | 673ba908654d45bc74b46db03fd11e20d2031630 | five full regression bodies |
| tests/controller-a-operation-effects.test.mjs | f89c4b7ec2499e5568223d59354f74106fa04f58 | five lexical source assertion bodies |
Supervisor tests cover injected sharing failure preserving old bytes, next tick recovery, report suppression/reset, EACCES/EPERM/EBUSY, strict unexpected failures, real fixture directory destination rename failure and cleanup, phase classification and redaction. No exclusive-create collision fixture or real Windows lock proof. Controller common writeJson ownership flag is stronger than unconditional cleanup in B71, but partial write failure and durability not certified.
Operation-effects tests use substring slicing and regex assertions, not execution or full effect proof. Repeated identical approval assertions do not add coverage. Fixed source-audit two fetch calls and entry denial before engine import are lexical checks. Do not interpret A-grade as no local writes.
Uncredited maintenance-apply.test.mjs blob d1fae3a673ce8b6549f2311fe20eeda1a8038a4b (95552 chars): selected declaration scan only; no overlap in Controller baseline, full relevant bodies pending. Digest store discovery deferred.
Cumulative 325/3485 (201 Controller,124 product), 3160 remaining, historical denominator. Ten full test bodies inspected, not run. No live calls or production changes. Next inspect selected maintenance ownership/isolation bodies, discover digest stores, use repository-partitioned dedup with consolidated index for future batches.
