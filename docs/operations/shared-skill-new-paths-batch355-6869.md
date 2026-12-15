# Batch355 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| dollar-r24-pit-backtest.test.mjs | 81ac6837e35d726676fb5fdfff8cddb0ef608a01 | Equal two-factor weights, strictly pre-external final holdout date selection, warmup refusal and shadow-only contract. |
| dollar-r24-redundancy-diagnostic.test.mjs | 1f2404bcd90f60ec131b7799ac74823431df728b | Aligned paired feature correlation with positive and negative perfect-correlation fixtures; no formula selection. |
| domain-observation-delta.test.mjs | bfb18e1083ed7ceaa38bbe9fb7329a9423d42132 | Distinct observation delta, zero preservation, conflicting duplicate and vintage mismatch refusal, prior stored daily calculation fallback. |
| earnings-api-forward30.test.mjs | bb5e6e4d001813061368580939199c6be5c20cc8 | New York calendar/DST D+30, one attempt per day, source date validation, prior-body preservation, isolated legacy checkpoint and overlapping lease fixture. |
| earnings-bea-manufacturing-public-route-r7.test.mjs | 074dcaf320f48320ace048137be1b6c8d2838392 | Single stored-only route hook before public fallback and read-only DB binding source assertions. |
| earnings-bea-manufacturing-stored-r6.test.mjs | adbead3e0deca74d70b5c66152f3e0ec52aad460 | In-memory SQLite projection validation, freshness, GET-only response, idempotent readback, damaged checkpoint refusal and stale-view race protection. |
| earnings-bea-unit-profit-r1-integration.test.mjs | 7defd22818428692e0d7ade2e59da39afd63b498 | Non-scoring unit-profit integration, existing four-factor score contract, stored reader and explicit writer flags; no schema DDL in source assertion. |
| earnings-bea-unit-site-provenance-r1.test.mjs | 616874d4889a0c5f0a89fe248164ad36ae10542f | Transport/series/source-bound provenance, desktop/mobile disclosure, distinct archive/publication KST timestamps and missing-last spark marker suppression. |

## Reuse and authority boundaries
- Candidates: paired correlation, calendar-day attempt key, source-date validation, checkpoint isolation, distinct-observation delta, compare-and-preserve writer/readback, source-bound labels and missing-current marker suppression.
- R2.4 equal weights and holdout selection are version-specific. Synthetic dates and source assertions do not prove actual unused holdout independence, PIT availability, predictive performance or promotion authority. Perfect-correlation fixtures do not establish missing/constant/unpaired input behavior.
- Stored prior-day calculation and reconstructed distinct observation comparison have different semantics; preserve zero, conflicting duplicate rejection and vintage checks.
- Earnings API mocks and in-memory lease do not prove live provider access, licensing, actual request counts or cross-process mutual exclusion. No redistribution right inferred; preserve existing source-specific contract and legacy checkpoints.
- BEA SQLite fixtures do not establish production D1 behavior or actual write authorization. Same source hash alone is insufficient to prove equivalent projection; retain source checkpoint, conflicting-content refusal and stale-view race checks. Current-vintage data is not PIT; official release date is unknown in fixture.
- Unit-profit is explicitly non-scoring. Route/source regex checks do not prove deployed routing, authorization, source authenticity or actual compliance. Distinguish PC archive time from D1 publication; no fabricated last marker.
- Tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1515; Controller 292; total 1807; MJS 1791/3485 (51.39%); remaining 1694; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch356, next eight unregistered Product MJS.
