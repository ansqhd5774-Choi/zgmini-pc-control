# Batch318 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| employment-r6-one-year-stage.mjs | eaa8865eedc86f3513361aee4195ce7764d570c4 | Read-only Core and isolated candidate SQLite staging, path/identity and date checks, public display validation, PIT audit, optional Core-only remote publication and exclusive reports. |
| employment-r6-pit-coverage.mjs | 33082d4ba64d032562b702af116331d2f7e9a76a | Read-only snapshot audit, current/history revision overlap and source lineage comparison, explicit missing evidence and conflict statuses, bounded eight-key review, no promotion approval. |
| er1-monthly-vintage-publication.mjs | 2b0349090ca901423581f2e439d8dfa85ae88207 | Bounded 96-row vintage archive, normalized NY observation day, current archive equality, monotonic remote timestamp predicate, bounded batch and exact readback; remote writes. |
| etf-market-fear-greed-cycle-r2.mjs | f2c69263a3b208e1022290631e0b16b591f9aecd | Approved-runtime check, stored paid ETF calculation, 250-ready-point requirement, content-addressed private artifact and public history preservation, exact D1 preimage CAS and readback. |
| etf-market-fear-greed-stored-r2.mjs | 75a67232a8b354e98d0be9dde0f9c0cc0688e6d6 | Completed-session planning, paid receipt reader and per-symbol/date alignment, calculation-only candidate; separate budget-limited paid backfill reuses existing collector. |
| functional-provider-independent-proof-1980.mjs | a7f178a71f747779628bee3074b1ae0c84ebdebb | Stored report and read-only SQLite evidence inspection, independent candidate roster and failure proof, incomplete inventory explicitly marked; no provider calls. |
| functional-provider-receipt-join-1980.mjs | 9276c8d36cc03f9e0080087980af571b68636a8d | Pure historical audit receipt join, explicit host/method/role roster, 48-hour evidence validity and output-verified distinction; publication ineligible. |
| functional-provider-stored-proofs.mjs | db15e9117f33a942a9b0569f373322c1507be94a | Source-specific stored proof aggregation, freshness, hashes, release evidence, later failure isolation and role-specific conclusions, read-only history DB; does not independently establish live reachability. |

## Reuse and authority boundaries
- Candidates: isolated source staging, read-only lineage reconciliation, bounded archive publication, content-addressed evidence, exact CAS/readback, shared acquisition-budget planning, role-specific stored receipt classification.
- Employment stage allows separate explicit Core-only publication and writes reports; candidate data never authorizes promotion. PIT audit counts and source links are not independent PIT approval. ER1 remote timestamp predicate is weaker than exact-body preimage CAS; missing results defaulting to empty arrays merits fail-closed review.
- ETF stored calculation is not collection, while backfill can invoke the existing paid collector. ETF publication has D1 effects despite providerCalls=0; no invocation performed. Existing history overlap is retained but rolling window can omit older dates.
- Provider proof modules distinguish stored receipts from live transport. Audit roster is incomplete, and historical joins cannot establish current connectivity. Some provider proof branches swallow exceptions and return no evidence; absence must not be treated as success. Independent proof contains nested stored diagnostic objects; review output allowlist before general reuse.
- Related paths mapped: tests/employment-r6-one-year-read-model.test.mjs, tests/etf-market-fear-greed-gf-r1.test.mjs, tests/functional-provider-counts.test.mjs, tests/functional-provider-production-ui-readonly.mjs, tests/functional-provider-publication.test.mjs, tests/functional-provider-runtime.test.mjs, tests/functional-provider-stored-proofs.test.mjs, tests/market-calendar-er1-vintage-publication.test.mjs, tests/pc-writer-employment-r6-pit-coverage.test.mjs. Filename mapping only; eight test files plus one diagnostic script; executed 0.
- Selective static review of long files, not full dependency/security audit. No PC/SQLite/provider/D1/CI/subprocess execution, production changes or global executable skill promotion.

## Inventory
- Product 1219; Controller 292; total 1511; MJS 1495/3485 (42.90%); remaining 1990; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch319, next eight unregistered Product MJS.
