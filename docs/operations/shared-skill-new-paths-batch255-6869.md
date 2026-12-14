# #6869 Shared skill survey — Batch255

## Pinned source and selection proof

- Product repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Fixed Product recursive tree: `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries; `truncated=false`.
- The existing canonical inventory and all issue-comment path references were checked before selection. Exact repository+path matches for the eight selected test files: **0**.
- Each selected complete test file was fetched twice from the fixed Product commit. Both reads returned the same Blob SHA, and each SHA matches the pinned Product tree: **8/8**. Partial or unresolved selected reads: **0**.
- This batch adds only the eight test paths listed below. Source modules inspected for context are not separately credited as newly reviewed assets in this batch.

## Eight newly reviewed paths

| # | Product path | Pinned Blob SHA | Bytes |
|---:|---|---|---:|
| 1 | `tests/chart-extrema.test.mjs` | `23b9570f04cb8ed5935acb385c1f9e34eb4099dd` | 3,217 |
| 2 | `tests/data-safety.test.mjs` | `67e7c7adddd697fb4e5df9584404d070e27348d5` | 6,723 |
| 3 | `tests/browser-ci-trigger-scope.test.mjs` | `4acdadf773912751bb2652f441fc58238864d5f6` | 1,713 |
| 4 | `tests/ci-actionlint-changed.test.mjs` | `ff1f058042cffa228214befd322b5cd930ce70b0` | 3,310 |
| 5 | `tests/ci-impact-shadow.test.mjs` | `e92e3769b4ae16d3048107ee454411e5e09cf374` | 4,514 |
| 6 | `tests/ci-lint-debt-gate.test.mjs` | `eb6b50534422ed4eea1db1668bae82a770673359` | 3,569 |
| 7 | `tests/diagnostic-layer-assembly.test.mjs` | `94b804e1796421d5d901aa107ce3c71d1ad12577` | 3,614 |
| 8 | `tests/diagnostic-layer-model.test.mjs` | `9504f7a37132aca8ab1749147bb8408e87aa660a` | 4,084 |

## Static source/test contract review

### A. Reusable, narrowly scoped technical patterns

1. **Pure chart geometry / extrema helpers**
   - `chart-extrema.test.mjs` and `lib/chart-extrema.mjs` cover true zero retention, null/NaN omission, latest-tie selection, dated-observation filtering, flat-series behavior, cursor clamping, geometric label placement and deterministic leader routing.
   - Candidate for a pure utility contract only. It accepts already prepared display observations; it is not a chart data provider, does not infer dates, and does not mutate plot bounds.

2. **Conservative Git impact analysis**
   - `ci-impact-shadow.test.mjs` and `scripts/ci-impact-shadow.mjs` cover NUL-delimited Git inventory parsing, base/head tree reads, bounded blob extraction, static import-edge discovery, conservative opaque-dependency propagation, deleted-file handling, and fail-to-full behavior when the graph is incomplete or uncertain.
   - Candidate for a repository-analysis utility under a fixed repo/ref boundary. The shadow result is explicitly advisory: actual mode remains FULL. It must not become permission to skip CI or omit tests.

3. **Strict lint-debt evidence gate**
   - `ci-lint-debt-gate.test.mjs` and `scripts/ci-lint-debt-gate.mjs` restrict eligibility to exact modified top-level test paths and verified base/head Git evidence. Additions, deletions, mixed config/source changes, unsupported events, unknown errors, or unverifiable bytes remain blocking.
   - Reusable as a narrow proof contract, not a general lint bypass. No production or security rules are waived.

4. **Changed-workflow validation**
   - `ci-actionlint-changed.test.mjs` and `scripts/ci-actionlint-changed.mjs` cover changed workflow path filtering, exclusion of deleted/unsafe/non-workflow paths, exact archive digest checks, concurrency queue syntax, and use of the existing Node CI workflow.
   - Reusable as a constrained CI helper. It does not authorize a new workflow, Runner, or changed workflow policy.

### B. Product/domain-specific or repository-bound evidence

5. **Collection and publication input safety**
   - `data-safety.test.mjs` covers complete required input groups, real observation dates, genuine zero values, strict feed input/output guards, safe failure-target projection, and rejection of incomplete market payloads before remote publication.
   - Related sources include `worker/collection-input-safety.mjs`, `worker/public-feed-input-safety.mjs`, `worker/market-publication-validation.mjs`, `scripts/pc-writer/publish.mjs`, and `scripts/pc-writer/local-data-alert.mjs`.
   - The input validators may be reusable as domain-owned predicates. Publication and alert modules are not unrestricted skills: they can construct D1 mutations, write local state, or invoke notification/process effects. Their authority must remain inside existing PC-writer and publication policy boundaries. Tests use negative assertions/stubs for prohibited remote calls; this static review did not execute tests or access a live service.

6. **Retired browser workflow guard**
   - `browser-ci-trigger-scope.test.mjs` checks that the retired Community Chat Browser workflow remains absent and that shared UI imports remain intact.
   - This is a repository-specific retirement regression, not a generic skill. No workflow restoration or CI configuration change is proposed.

7. **Diagnostic assembly and financial score model**
   - `diagnostic-layer-assembly.test.mjs` and `diagnostic-layer-model.test.mjs` check strict fixed-weight aggregation, missing-component PARTIAL propagation without reweighting, no-look-ahead expanding percentile logic, and downside-only overlay capped at seven points.
   - Related sources: `lib/diagnostic-layer/diagnostic-assembly.mjs` and `lib/diagnostic-layer/model.mjs`.
   - These are Product financial-domain semantics, not generic skill candidates. Preserve domain weights, data lineage, vintage boundaries and missing-input behavior; do not port or parameterize them as a general-purpose execution operation.

## Reuse classification

| Classification | Findings |
|---|---|
| General utility candidates | Pure chart geometry; conservative static Git impact graph parser |
| Guarded governance candidates | Exact-scope lint-debt proof; changed-workflow filter and digest validation |
| Product-specific contracts | Collection/feed completeness; financial diagnostic aggregation and overlay |
| Repository-specific tests | Retired workflow / UI dependency guard |
| Explicitly not approved | Any D1 publication, notification, subprocess, CI-skip, authority expansion, or automatic operational dispatch |

The four candidate families are still **static candidates**, not approved or installed skills. A next-stage decision requires import/call-site review, dependency and side-effect classification, negative/failure-case coverage, compatibility analysis and confirmation that existing operation IDs / dispatch contracts remain authoritative.

## Cumulative canonical accounting after Batch255

- Prior canonical unique paths: 999 (Controller 292 / Product 707).
- New unique Product MJS paths in Batch255: **8**.
- New exact-path duplicates: **0**.
- Canonical unique paths: **1,007** (Controller **292** / Product **715**).
- Extension breakdown: MJS **991**, non-MJS **16** (CMD 12 / TS 3 / TSX 1).
- MJS-only denominator: **3,485** (Controller 1,309 + Product 2,176), both pinned trees independently verified and `truncated=false`.
- Comparable MJS survey coverage: **991/3,485 = 28.44%**; MJS paths remaining: **2,494**.
- Duplicate-path reconciliation remains 83 repeated paths / 98 extra occurrences; Batch255 adds no duplicate.

## Boundaries

Static source/test-contract review only. Tests were not executed. No PC access, provider requests, network/API/D1/DB operations, publication, production edits, installation, workflow changes, scheduling, or operational execution occurred. The canonical inventory remains a path/review register, not a count of reusable skills approved for deployment.
