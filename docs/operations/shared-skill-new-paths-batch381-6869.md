# Batch381 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Five longer files selectively reviewed using excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-calendar-deployment-r27.test.mjs | 25c3f998c923414efb75c892ca5b875434b2ac18 | DST-aware source release clock, strict dates, KST display conversion, untimed event preservation and stored-feed UI scope. |
| market-calendar-economic-input-283.test.mjs | db8be7891efd709917986d7b91dc4e4925df2203 | Canonical source census and manifest digest, unique versus occurrence counts, explicit eligibility classes; association tests selectively reviewed. |
| market-calendar-economic-input-display.test.mjs | 52010cde7679051abe7a66d9945f5db549e9bc4b | Distinct input coverage, recurring release deduplication, unknown feed remains null, manifest parity and partial coverage test names; selective review. |
| market-calendar-er1-auto-output.test.mjs | 6ec733f3a63735900562418235027da38761bcfd | Calendar-complete month fixtures, stored input/output adapters and isolated clock; missing/archive/PIT and last-good output tests selectively reviewed. |
| market-calendar-er1-eps-only-reader.test.mjs | 853a33f8bf32b697ef0d98a5316f0a8dd47e41ed | Method-specific forecast inputs, missing remains unscored, legacy reader compatibility and explicit method labels. |
| market-calendar-er1-month-legacy-override.test.mjs | 54b96442312fecf541cf4fd4b48d227262aa7c2d | Separate dynamic/legacy monthly keys and dated cohort fixtures; eligible override and historical vintage test names; selective review. |
| market-calendar-fhs-r3-public.test.mjs | cb097036fa5484ca6e237e19903207b6d69dea1f | Derived-only grade projection, null unrated identities, empty/duplicate/tampered rejection, risk-cap and distribution preservation; provisional status is not approval. |
| market-calendar-nov2026-er1-publish.test.mjs | abe9586c21a0ac428fdc3513a0bbc6af5c810147 | Full-cohort manifest and exact content/candidate hashes, explicit unscoreable histories; bounded payload and isolated publication test names; selective review. |

## Reuse and authority boundaries
- Candidates: strict calendar/time-zone conversion, canonical source census and manifest parity, coverage deduplication, complete-cohort validation, dated method compatibility, derived-only projection and exact digest verification.
- Counts and thresholds are fixture/domain contracts, not global defaults or current facts. Missing release dates cannot be inferred; forecasts are not actuals; newer cohorts cannot automatically overwrite dated history. A function named publishable does not authorize publication of provisional unverified inputs. Preserve rights, approval and route gates.
- Five longer suites selectively reviewed; unread bodies not certified. Test names alone do not prove output persistence, temporal correctness or publication safety. No operational calendar or score assessment performed.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1723; Controller 292; total 2015; MJS 1999/3485 (57.36%); remaining 1486; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch382, next eight unregistered Product MJS.
