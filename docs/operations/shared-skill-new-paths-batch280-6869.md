# Batch280 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B279, 1,199 records (Controller 292 / Product 907), MJS 1,183; branch HEAD before this batch `840abab043a616a57e4fa51d1d52373de077cf3c`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Eight corresponding tests were inspected statically; tests executed: **0**. No runtime pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/market-calendar-nov2026-display.mjs` | `b6c8a526b4916b35bb78acb03b25e75d56cc9a73` | Validates paired HTML-only half snapshots, matching batch/check time, full day coverage and per-record shape; merges saved/current rows by ticker. **Common candidate:** paired-snapshot atomicity and deterministic keyed merge. **Domain boundary:** fixed November 2026 day partition, vendor HTML schema and non-redistribution policy. |
| `lib/market-calendar-r43-display-overlay.mjs` | `d3c3af10fd3a68e53687139daa9ebe0794ef6c12` | Public-safe allowlist projection from a prevalidated full-universe ranking; strict coverage/freshness/read-side validator; independent badge overlay. **Common candidate:** minimum-data public projection, bounded snapshot validation and additive overlay. **Domain boundary:** R43 model, 5% selection quota and market-importance fields. |
| `lib/market-calendar-r43-issuer-rank.mjs` | `eeeb15e1f7d52feaf1a9d6fa0dc1205e412d3934` | Pure offline issuer grouping and share-class canonicalization, finite-value normalization, percentile/ranking model. **Common candidate:** canonical identity grouping and deterministic percentile handling. **Domain-only:** features, coefficients, reviewed exceptions and ranking model; comments explicitly state exploratory weights are not out-of-sample validated. |
| `lib/market-calendar-r44-marketcap.mjs` | `c4c356f0835eddb7e946bc833e0b732c9f34df20` | Validates HTML-only calendar display, verified USD issuer-level caps, duplicate/conflict handling across tickers and share classes, and coverage projection. **Common candidate:** fail-closed data validation and conflict quarantine. **Domain-only:** USD tiers, market-cap evidence contract and earnings HTML schema. |
| `lib/market-score/breadth-b1-r3-gap-audit.mjs` | `4d79ed70980b86ebbbbfdf72fb84762d0af5bc69` | Offline stored-session continuity and freshness diagnostics with explicit calendar dependency, bounded missing-date output/span, and no provider/storage/publication effect. **Common candidate:** bounded gap audit with injected calendar policy. **Domain boundary:** trading-session calendar semantics and B1-R3 statuses. |
| `lib/market-score/breadth-b1-r3-provider.mjs` | `c127cbda0e3f4e1e147f09cf03127c5b27ea744c` | CSV symbol parser with duplicate/count checks, catalogue-based date selection and provider response contract. **Common candidate:** strict CSV parsing, bounded universe validation and coverage-based date selection. **Domain-only:** S&P 500 membership, IEX bars, attribution and provider endpoints. The module has network-capable fetch helpers; it is not an unrestricted generic fetch skill. |
| `lib/market-score/breadth-b1-r3-semantic-r5.mjs` | `5f90c43a04b358edc73cf901b7d9bb77a30bd2d1` | Canonicalizes ordered dates, unique members, bounded rows and numeric fields into stable JSON, then computes SHA-256. **Strong common candidate:** deterministic schema normalization and digest binding. **Domain boundary:** B1-R3 semantic contracts, ticker universe bounds and price-field schema. |
| `lib/market-score/breadth-b1-r4-reader.mjs` | `1a96787a4f1f11f271d0808d86b93bf9da5f5cbf` | Builds score series from stored observations, resets EMA over market-session gaps, reads D1-backed snapshots and separates stored source provenance. **Common candidate:** continuity-aware time-series aggregation and explicit provenance. **Domain-only:** B1-R4 weights, EMA periods, calendar, D1 store and public projection contracts. |

## Static test inspection

- `tests/market-calendar-nov2026-publish.test.mjs`: November halves and paired publication/display integration; validates saved-day coverage and HTML-only boundary.
- `tests/market-calendar-r43-display-overlay.test.mjs`: output allowlist, separation from annual FHS grade, additive badge and selection validation.
- `tests/market-calendar-r43-annual-offline-input.test.mjs`: offline input preparation, issuer membership and reviewed-session evidence.
- `tests/market-calendar-r44-marketcap.test.mjs`: USD thresholds, event-vs-ticker counts, issuer-cap conflicts and missing coverage.
- `tests/market-score-breadth-b1-r3-gap-audit.test.mjs`: internal missing sessions, weekends/holidays, duplicates, deterministic ordering, bounded output and invalid spans.
- `tests/market-score-breadth-b1-r3.test.mjs`: CSV universe parsing, catalogue trade-date selection and integrated stored-score workflow.
- `tests/market-score-breadth-b1-r4.test.mjs`: exact daily/EMA weighting, EMA reset after a session gap, D1-only read and source provenance.
- `tests/market-score-breadth-b1-r3-freshness-audit.test.mjs`: completed-session freshness semantics, including pre/post close and weekend behavior.
- Tests were inspected only; **none were executed**. No CI result or runtime success is inferred.

## Reuse decision

- **Extractable design patterns:** same-batch/same-time paired snapshot validation; keyed merge and conflict quarantine; public allowlist projection; bounded gap diagnostics with injected calendar policy; strict CSV/count/coverage checks; deterministic normalization plus digest; provenance-preserving time-series aggregation.
- **Remain domain-scoped:** November dates and vendor HTML; R43 issuer ranking weights/exceptions; R44 thresholds; S&P 500/IEX provider and attribution; B1-R3/R4 scoring schemas, calendar and storage contracts.
- No code is copied into a global skill library and no runtime contract is changed. Extraction requires a separate skill schema, least-privilege boundary, standalone tests and compatibility review.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **8**; tests executed: **0**; live/provider behavior verified: **0**.
- No network/provider invocation, score generation, publication, D1/DB write, PC operation, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,207** (Controller 292 / Product 915).
- MJS: **1,191**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,191/3,485 = 34.18%**; remaining **2,294**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
