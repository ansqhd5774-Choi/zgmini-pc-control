# Batch382 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Six longer files selectively reviewed using excerpts and test names (all except annual reader and SEC taxonomy).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-calendar-nov2026-publish.test.mjs | bbf38ed13b2f513dd24d0449fbbf90b3aa63fe11 | Complete saved-day reconstruction, split projection with common batch identity and raw-metric exclusion; readback/replay test names. |
| market-calendar-nov30-er1-full-private.test.mjs | 6c9a92eb0c2b704a9bcde2c72fa99c08eea57135 | Isolated private archive fixture, bounded collection and resume; issuer aliases, missing history and completion marker test names. |
| market-calendar-nov30-er1-probe-publish.test.mjs | afe3361f73e75196d591379af3f8185ffb4ae8d1 | Bounded pilot selection, historical actual-only input and mock isolated output; immutable version, quota stop and newer-remote protection test names. |
| market-calendar-r34-earnings-sync.test.mjs | 8934635a03134192ee89ff98e101996903c77ef8 | Bounded HTML-only contract, unsafe markup rejection, exact digest and timestamp-guarded remote fixture; lock and readback test names. |
| market-calendar-r35-earnings-impact.test.mjs | 8923a5dd8fd72be831d32873385172bb520f52e9 | Unscored display, legacy grade suppression and issuer alias deduplication; conflicting session and safe localization test names. |
| market-calendar-r59-annual-reader.test.mjs | cfec4f01478f9d3ba295a34c3d5c5e1b454e7d42 | Method isolation, no annual-grade fallback into earnings grade, unscored filters fail closed. |
| market-calendar-sec-taxonomy.test.mjs | 7135b12c2c0027d325049263b80bef3fa993763e | Issuer identity and exchange validation, unsafe/conflicting labels excluded, attribution and immutable fallback merge. |
| market-calendar-source-coverage-r2.test.mjs | c12553c0ade90fcc909473083d12b6b600f6c2d3 | Stable release identity, distinct same-day events, cancelled/non-event exclusion, official source attribution and time-zone conversion. |

## Reuse and authority boundaries
- Candidates: complete coverage and batch binding, bounded resumable pilots, immutable archive/output lineage, digest and timestamp guards, safe presentation, method separation, issuer identity and distinct release identity.
- Synthetic calendar records, grades, counts and issuer fixtures are not current financial facts. Domain-specific caps and scoring rules are not global defaults. Private data admission and derived projection do not establish redistribution permission or operational authorization. Historical runner, locks and remote keys remain dedicated references; no reuse that bypasses controller or approval boundaries.
- Six longer suites selectively reviewed; unread bodies not certified. Test names alone do not prove archive safety, lock ownership, readback or runtime behavior. No live calendar or scoring assessment performed.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1731; Controller 292; total 2023; MJS 2007/3485 (57.59%); remaining 1478; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch383, next eight unregistered Product MJS.
