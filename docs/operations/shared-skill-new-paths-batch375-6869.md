# Batch375 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Three longer files selectively reviewed using source excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| iran-r4-maritime-official.test.mjs | a0debb55d982abd701ad84fa77ff49cdc32d611b | Separate route coverage, official-state and freshness guards, missing observations remain null. |
| iran-r4-observed-anchors.test.mjs | 78c0e3f872e56b97093a5a22a1cccaf037243992 | Independent observation constraints, as-of freshness, duplicate exclusion and distinction between consistency and exact calibration. |
| iran-r4-reality-crosscheck.test.mjs | 5f02cdcf330b8a7d4f21baf46e71a2a15d937c0a | Shadow candidate crosscheck, contradiction and missing-input states, production score withheld without calibration. |
| iran-r4-reality-shadow.test.mjs | f4bc16f7521564dcbd0f70c9078d4bd10961abd8 | Versioned shadow scope, explicit phase bands and synthetic input fixture; completeness and conflict test names; selective review. |
| iran-r4-retrospective-backcast.test.mjs | b678e2b1e0a7722d822d5db2953f97d76582ecd4 | Illustrative retrospective proxy versus verified daily replay, null historical gaps, chronological and duplicate guards. |
| iran-r4-seven-day-trial.test.mjs | 9984e79ff77938e02c6410324882d1cfa35e4c91 | Fixed baseline and bounded tuning validation, diagnostic-only variants; cohort immutability and complete-day comparison test names; selective review. |
| iran-r5-publication-runtime-r1.test.mjs | 3013eb5ae18cedea716cde6f12e98b375b5c8915 | Version-compatible stored receipt projection, public payload validation and raw-content exclusion; readback and source gate test names; selective review. |
| iran-reference-flow-r1.test.mjs | 9b2447767c8d370792d279150423ffbbcf6b2a5f | Exact source evidence, negation/proposal exclusion, deduplication, last-valid preservation and independent chart-window semantics. |

## Reuse and authority boundaries
- Candidates: independent evidence crosschecks, strict temporal provenance, missing-input propagation, shadow versus production separation, honest historical replay, bounded diagnostic tuning and versioned public payload validation.
- Synthetic fixtures and stored source references are not independent real-world verification. Compatibility constraints do not establish exact calibration; domain-specific weights, thresholds, dates and coverage windows are not global defaults. Illustrative proxies must not be published as measured history.
- Three longer suites selectively reviewed; unread bodies not certified. Test names alone do not prove trial persistence, publication readback or runtime behavior. No live news or scoring assessment performed.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1675; Controller 292; total 1967; MJS 1951/3485 (55.98%); remaining 1534; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch376, next eight unregistered Product MJS.
