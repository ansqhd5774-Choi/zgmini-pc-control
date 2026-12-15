# Batch380 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Five longer files selectively reviewed using excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-batch-provenance-r1.test.mjs | 48399766928a6d9fff853b848450aff3383870c7 | Exact stored body/time identity, canonical comparison, digest-only immutable provenance, ambiguity rejection and bounded candidates. |
| market-breadth-r1.test.mjs | e814aa37048b579b4018004888c536c30ee1ac4e | Unweighted counts, zero versus missing, explicit coverage denominator and strict date/duplicate guards. |
| market-breadth-trend.test.mjs | 89d7e9337ec164318175da6c44ab07d761a529aa | Trailing observed-session average, reset across data gaps, reject duplicate and invalid samples, no future observations. |
| market-breadth-us-integration-r1.test.mjs | a44801fe73c7b9decde4d45ac973e8406fbde581 | Stored-universe provenance and coverage gate; dated/current readback test names; selective review. |
| market-calendar-dec2026-er1-publish.test.mjs | 24083eec6e33a38f4da08960d94929701754c144 | Historical actual-only scoring, derived public projection; unreported actuals and dedicated-key readback test names; selective review. |
| market-calendar-dec2026-publish.test.mjs | 22f3317f59ca0526efd27a4d69dbbbb35dadf2fc | Sanitized calendar projection, explicit covered days and separate score cohort; source identity and superseding coverage test names; selective review. |
| market-calendar-dec31-symbol-batch-a.test.mjs | e2fc15a98044fd86ba27ccabea791859ce7c4c87 | Bounded unique symbol fixture, private raw archive, quota stop without retry; archive identity/path guards and exact resume test names; selective review. |
| market-calendar-deltascreener-application.test.mjs | b87f5c01857b683eb2159d188db702a6abd5c6fd | Derived-only tiers with dated attribution and as-of gating; version compatibility and signed acquisition test names; selective review. |

## Reuse and authority boundaries
- Candidates: exact stored-row provenance, immutable digest receipts, coverage-aware counts, trailing observation windows, derived-only publication, explicit source vintage, quota-stop preservation and archive validation.
- Fixture dates, issuer counts, market universes, thresholds and provider policies are domain-specific and not current financial facts or global defaults. Calendar coverage is not proof of event confirmation. Derived publication does not establish permission to redistribute raw inputs. Historical source fallback and symbol-specific preflight do not authorize PC or provider execution.
- Five longer suites selectively reviewed; unread bodies not certified. Test names alone do not prove publication readback, archive safety, signed acquisition or runtime correctness.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1715; Controller 292; total 2007; MJS 1991/3485 (57.13%); remaining 1494; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch381, next eight unregistered Product MJS.
