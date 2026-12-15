# Batch330 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| theme-biotech-auto-core-r7.mjs | d21e592e187df3bf3fa80869ff6f94fc6b7d79b4 | Bounded collection window, resumable collection, confirmed-history continuation, private candidate staging and separate D1/public API verification. |
| theme-biotech-auto-r7.mjs | 88e6c181acdbffd3a41e1c8677bf7c85cab09d79 | Explicit CLI collection/publication flags, exclusive lane lock, injected adapters and public endpoint readiness checks. |
| theme-biotech-auto-r8.mjs | 8bb0741e4ef62558b18a9f3e16dc12f3e31e83c6 | Retired R8 runner; exported entry immediately calls MarketParquet retirement helper. |
| theme-biotech-connect-r8.mjs | 5c67d874162e17cdc5ee9bdedfb3105bd26eb76c | Manifest-pinned R7/R8 files, exclusive installation and readback, task XML signature preservation and scheduler switch/rollback candidate. |
| theme-biotech-continuation-r6-pc.mjs | d1be491b4c65f6a3e51d48a9bc65747443e06031 | Contained-path shadow lookup, digest and scorer/manifest binding, unique current revision and optional private candidate save. |
| theme-biotech-continuation-r6.mjs | 1c18e93c795002b1f979936ee04201741ad37d82 | 252-point confirmed history reconciliation and content-addressed private output with digest readback. |
| theme-biotech-forensic-r1.mjs | 53427b9328f9bbdd8991d3c6c2cca0f3cc93a333 | Stage-by-stage score comparison, archived input lineage and history drift diagnostics; bounded inventory, public endpoint and task inspection. |
| theme-biotech-pc-install-r7.mjs | 6a155e70107f146c1781af65d7a73c9035c8e044 | Explicit 13-file manifest, source and destination containment/hash checks, inspect/install separation and exclusive file creation. |

## Reuse and authority boundaries
- Candidates: bounded date-window planning, explicit stage admission, exclusive lane admission, unique revision matching, manifest-bound installation and first-stage difference diagnosis.
- R7 stored-only flag is not a no-network guarantee: default public snapshot and D1 adapters may read remote state. Collection/publication flags are not authorization. Lock creation/write failure and cleanup ownership require review. D1 verification is distinct from public reader verification.
- R8 execution entry is explicitly retired. Do not connect its scheduler or reactivate the old provider. R8 installer/task switch remains a historical mutating asset, not an approved route; XML equivalence and rollback claims require independent runtime verification.
- R6 shadow selection binds manifest and scorer digests and a unique revision; filename uses a truncated digest, not independent authenticity. Content-addressed save uses temporary rename; concurrent replacement behavior and filesystem containment races need review.
- Forensic module includes remote public reads, task subprocess inspection and storage adapters; no zero-effect guarantee from report counters. Static inventory limits are not a global resource bound; selected source excerpts only.
- R7 installer checks explicit file list and content hashes, but descriptor authenticity and complete dependency closure require separate proof. Multi-file installation may be partial on failure. No scheduler mutation, credential access or installation authorized by this survey.
- Selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, operational changes or global executable skill promotion.

## Inventory
- Product 1315; Controller 292; total 1607; MJS 1591/3485 (45.65%); remaining 1894; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch331, next eight unregistered Product MJS.
