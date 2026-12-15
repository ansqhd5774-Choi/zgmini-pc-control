# Batch377 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Three longer files selectively reviewed using excerpts and available test names; output truncation affected backfill excerpts.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| kfg-v2-postcheck.test.mjs | 13ef48eb005695905a256772596e4c64a08cf328 | Read-only authenticated diagnostics, coverage and readiness summaries, bounded audit versus incremental window, current publication versus historical backtest eligibility. |
| korea-composite.test.mjs | e4bf7a42edd895bb3b310adc0a6949e84e432806 | Strict common-date join, null gaps, exact duplicate/conflict handling, fixed weights, historical stability and versioned cache identity. |
| korea-funds-v2.test.mjs | 2a0e890381e884ffc6a88b98f50bb7e6d4547080 | Legacy configuration cannot activate obsolete methodology; explicit version and factor allowlist. |
| korea-funds.test.mjs | bbafe5e91f48db722ac4f727f682297615e407a9 | Bounded stored history, in-flight coalescing, fail-closed readiness, public payload redaction, previous-observation parity. |
| korea-market-backfill.test.mjs | 414cafd659aac0a15fe5594fa73a680f18fb6100 | Bounded backward calendar traversal, durable checkpoint recovery without refetch, corrupt-date hold and concurrency guard; selective review. |
| korea-market-d1.test.mjs | 7d009171a32a2c4c7e9e705063542af0c1e196df | Local Miniflare migration isolation fixture; bounded statements, durable resume, lease fencing and unknown write metadata test names; selective review. |
| korea-market-v2.test.mjs | 328b78beab9889db1f624e1fcb73294c466aff45 | Exact-date universe normalization, independent coverage denominators, zero/null distinction, duplicate conflicts, bounded pagination and safe errors; selective review. |
| korea-mobile-score-parity-r2.test.mjs | ffe5cd595ae3ceb271da22494ed7d07d2a891afb | Detail-only mobile opt-in, minimum historical coverage, missing-baseline handling and scoped desktop preservation. |

## Reuse and authority boundaries
- Candidates: authorization before reads, bounded diagnostic summaries, common-date joins, strict null handling, versioned caches, coalesced requests, durable checkpoint recovery, lease fencing and scoped UI parity.
- Reconstructed current-vintage history is not verified point-in-time history. Current publication eligibility is distinct from historical backtest eligibility. Fixture counts, weights, coverage thresholds and request caps are domain-specific, not global defaults. Local Miniflare fixtures do not demonstrate production database migration or runtime correctness.
- Three longer suites selectively reviewed; unread bodies not certified. No actual credentials, live data, provider calls, leases or migrations used. Source UI assertions do not certify rendered behavior.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1691; Controller 292; total 1983; MJS 1967/3485 (56.44%); remaining 1518; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch378, next eight unregistered Product MJS.
