# Batch270 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B269, Blob SHA `26088a5832acb8504e76e2598ff919b691e43c03`; exact `repository + path` exclusion applied before selection.
- Selected 8 Product `.mjs` paths absent from all 1,119 prior canonical records. Exact-path duplicates: **0**.
- Each source fetched twice from the same pinned Product commit. Blob SHA repeatability **8/8**; each source SHA equals its pinned recursive-tree entry SHA **8/8**.
- Eight supporting test files inspected statically; **no tests executed**. Tests cover mini-chart date/geometry, research release mapping and table rows, SEC filing candidate/public projection/reference collection, public financial history and raw CompanyFacts extraction.

## Selected assets

1. `lib/inflation-mini-chart-geometry.mjs` — Shared date parsing, ordering and SVG path geometry for small inflation/economic trend charts. Rejects impossible calendar dates and nonfinite values; honors explicit break-before gaps and uses actual UTC time intervals rather than array position.
   - Source Blob SHA: `ebeaee06f0be768bb958b86044aa2dd8c14ccbc1`
   - Test: `tests/inflation-mini-chart-dates-r60.test.mjs` (Blob SHA `0eb26a3ed0769e08cee4a42788a2769964f3f5fc`; inspected only).
2. `lib/inflation-research-release-calendar.mjs` — Maps 19 inflation research input IDs to existing stored BLS/BEA/EIA/NYFed release events, distinguishes unscheduled spot/daily series, and retains prior verified dates only with explicit stale/failed labels. Does not collect or write calendar data.
   - Source Blob SHA: `36c98f7cfba6770650ce271a66f4af4094198395`
   - Test: `tests/inflation-research-release-calendar.test.mjs` (Blob SHA `4697a3acdd8ac9d717bc977ca2edd4d2d1e97c77`; inspected only).
3. `lib/inflation-research-table-rows.mjs` — Builds UI-only rows from a separately stored 19-candidate schema, verifies ID/series/unit and bounded history, preserves actual zero observations and outputs no score. Reading criteria are descriptive directions, not weights, thresholds or investment signals.
   - Source Blob SHA: `f15bf3f99ba496f17405ed5009a34e349c36c474`
   - Test: `tests/inflation-research-table-rows.test.mjs` (Blob SHA `22e902bbbefcbb8951864e4571fc78d176a62e9f`; inspected only).
4. `lib/ionq-filing-candidate.mjs` — Adapts fixed IONQ identity to the shared SEC CompanyFacts fiscal-period candidate builder, validates filing accession/period and matching facts, and marks output nonpublishable. Uses an already supplied CompanyFacts archive; no network or operational write in the pure candidate path.
   - Source Blob SHA: `22999f900da254c4678d8d4d47c8baa2802a4382`
   - Test: `tests/ionq-filing-candidate.test.mjs` (Blob SHA `2a90b580044e3985244c03759934f48d1c53299c`; inspected only).
5. `lib/ionq-filing-public.mjs` — Canonical public filing projection for IONQ SEC facts. Validates issuer/accession/form/period, all twelve reported fields and the baseline floor; strips arbitrary candidate metadata and reads a stored public snapshot without provider collection.
   - Source Blob SHA: `ae303a2890ef821648cb760e844dd8d665a21837`
   - Test: `tests/ionq-filing-publication.test.mjs` (Blob SHA `6d4ca7a3b8620d70bd606246a3bca5519c687564`; inspected only).
6. `lib/ionq-filing-references.mjs` — Extracts unique, date-valid SEC filing references from already validated canonical history (and only matching-anchor supplemental data), drops conflicting accession metadata and sorts by filing date. It explicitly is not a complete SEC submissions inventory.
   - Source Blob SHA: `b9f3cfb9478fbbe6d93cf861c453051c30493ee3`
   - Test: `tests/ionq-filing-references.test.mjs` (Blob SHA `1bc1599e15a2dc6d979dfa4b90a4d5db6a35041e`; inspected only).
7. `lib/ionq-financial-history-public.mjs` — Validates the strict 12-series IONQ/company public financial history schema, period-vintage provenance and filing accession lineage. Projects a minimal public payload and reads stored snapshot only; no facts fetching or DB writes in projection/reader.
   - Source Blob SHA: `af8229f393c4b2d18ea9bc3ee24c69c93745eed1`
   - Test: `tests/ionq-financial-history-public.test.mjs` (Blob SHA `ade9caaae87d162d70efc0014e68f025e071798b`; inspected only).
8. `lib/ionq-financial-history-source.mjs` — Parses supplied SEC CompanyFacts vintages into normalized issuer financial observations and delegates to the shared fiscal-period history calculator. Filters invalid/future filings, preserves accession and fiscal-period context, and leaves result nonpublishable.
   - Source Blob SHA: `da74fa0a7ed514234ee29514ad3bf73ca3566389`
   - Test: `tests/ionq-financial-history-source.test.mjs` (Blob SHA `38faf6701be6ebde74dae76b1edae4ac25c165b0`; inspected only).

## Reuse and constraints

- Narrow general candidates: strict calendar date parsing, UTC time-based chart geometry, schema allowlist projection, accession conflict rejection and separation of source observation/vintage from retrieval timestamp.
- Inflation research release mapping/table rows remain research-only display helpers; no score/weights/thresholds are created, and stale/failing official release dates must not be rendered as newly confirmed.
- IONQ modules share common issuer/fiscal/SEC concepts but hard-code IONQ identity, baseline and SEC fact identities. Generalization belongs in existing shared company SEC/fiscal modules; do not copy the IONQ adapter into unrelated issuers without identity tests.
- Public filing/history modules remain strict allowlist projections of SEC facts. No candidate becomes publishable merely because all fields exist; public publication authority remains owned by the existing writer and explicit release gate.
- No common skill is approved or deployed by this static review; no SEC/provider request, PC access, DB/D1 write, publication or operational authority change was made.

## Reproducibility

| Check | Result |
|---|---:|
| New MJS paths | 8 |
| Exact path duplicates vs prior inventory | 0 |
| Source SHA double-fetch | 8/8 |
| Pinned Product tree SHA | 8/8 |
| Supporting test files inspected | 8 |
| Tests executed | 0 |

## Cumulative canonical coverage after Batch270

- Unique reviewed paths: **1,127** (Controller **292**, Product **835**).
- MJS reviewed: **1,111**; non-MJS: **16**.
- Duplicate register remains **83 paths / 98 additional occurrences**.
- MJS denominator: **3,485** (Controller 1,309 + Product 2,176).
- Comparable MJS coverage: **1,111 / 3,485 = 31.88%**; remaining **2,374 MJS**.
- Reviewed source paths are not the count of approved reusable skills or deployed skills.

Static-only. No tests, PC access, SEC/provider/network calls, DB/D1/API operations, local writes, production edits, publication, installation, workflow, schedule or configuration changes.
