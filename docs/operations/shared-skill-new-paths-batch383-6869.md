# Batch383 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Three longer suites selectively reviewed (source links, taxonomy display, USDA NASS).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-calendar-source-links-283.test.mjs | ca52b1dd05e6c60b2fa71df9882a0754145f2c79 | Provider-qualified source identity, many-to-one release coverage, no invented dates or observations; fail-closed test names. |
| market-calendar-taxonomy-display.test.mjs | 66ef2c073f7b325a85f16729df796c6f01ebd83e | Taxonomy display preserves ticker/name, cohort filtering and missing classification; unvalidated inputs rejected in test names. |
| market-calendar-taxonomy-ko.test.mjs | 6a02b481e8d9c6ab67a3a071366f957f8076ac6f | Korean presentation mapping preserves source labels and unknown-label fallback. |
| market-calendar-taxonomy-output.test.mjs | acfd1189cafc1acb518781c8322156a62fb8c0c4 | Missing or invalid pinned input preserves prior output and avoids provider calls and raw disclosure. |
| market-calendar-taxonomy-public.test.mjs | 07deba1bd295679b4472406e654b3356da303479 | Eligible cohort label-only projection, strict validation, duplicate conflict and unsafe row exclusion; separate financial and taxonomy admission. |
| market-calendar-ui-r1.test.mjs | cb413f2174d1d5c6118e0668b83827eae1f15768 | Stored official feed, source attribution, route and responsive UI assertions; KST versus US Eastern date semantics. |
| market-calendar-usda-nass.test.mjs | 3e9c074a3ac6f43c2a1bee0b7b981a7580b7ac72 | Explicit official dates, bounded parsing, exact saved readback and failure handling; collector test names only. |
| market-composite-stored-history.test.mjs | d34a3e0d93a42fbf8c5b5db6a0b37372e5506ff9 | Stored historical score precedence, deterministic order, partial-history rejection, zero preservation and UTC date window. |

## Reuse and authority boundaries
- Candidates: provider-qualified identities, coverage without synthetic events, label-only projections, localization separated from source identity, fail-closed pinned input, exact readback and deterministic stored-history precedence.
- Calendar dates, scores and issuer fixtures are synthetic examples, not current market facts. Provider rules, licensing and publication authority are not generic skill permissions. UI regex tests are not browser verification. Longer suites were selectively reviewed; unread bodies and runtime behavior are not certified.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1739; Controller 292; total 2031; MJS 2015/3485 (57.82%); remaining 1470; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch384, next eight unregistered Product MJS.
