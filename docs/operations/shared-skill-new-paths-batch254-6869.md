# #6869 Shared skill survey — Batch254

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch253 commit: `f3b8158b82a5c13013f8bb6b23963e5e306251c2`.
- Previous Batch253 ledger blob: `ada7f064d3ecc044cb63038b13a1b792bb8c20e8`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No tests/scripts, PC access, provider requests, database/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485; however the previously reported cumulative numerator is now **unverified and withdrawn pending deduplication**.

## Historical duplicate-integrity finding and accounting correction

A broader reconciliation was run because recent batch selections were at risk of relying on only the last few batches.

- Re-fetched Batch253 ledger; exact Blob SHA: `ada7f064d3ecc044cb63038b13a1b792bb8c20e8`.
- Confirmed dedicated control branch HEAD before work: `f3b8158b82a5c13013f8bb6b23963e5e306251c2`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 256 #6869 issue comments.
- Inspected Batch165–253 delta ledgers in bounded groups and extracted exact source paths wherever the ledger contained them.
- Confirmed that several paths presented as new in Batch249–253 had already been recorded in older batch ledgers. In particular, Batch252 and Batch253 repeat the same eight exact paths. Other recent batches also contain paths previously recorded in earlier batches.
- Therefore the previously reported cumulative series (including 1,263/3,485) cannot be treated as a verified unique-asset count. It is withdrawn and must not be incremented mechanically.
- For Batch254, selected paths were checked against the available Batch165–253 ledgers, all 256 issue comments, B75 baseline and B76–B164 consolidated index. Exact-path matches for the eight selected paths: 0.
- Exact-path verification scope is explicit: paths actually present in retrieved historical ledger bodies, comments and retrieved indexes. This does not yet constitute a full re-audit of every earlier batch's source contents or every source family outside these ledgers.
- The project-wide unique count and completion percentage remain **UNVERIFIED / NOT REPORTED** until a canonical all-batch path inventory is generated and deduplicated.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/economic-ready-calendar-display-r1.test.mjs` | `5758bd9b3cb5e58659872ddf29d1b4af3610e328` | 1,173 | Restricts READY economic calendar display windows to four explicitly approved groups: growth, earnings, liquidity and fundFlows. Invalid, partial, non-target and inverted windows return null. | Reusable domain allowlist for ready-calendar display. Do not infer that other economic domains are calendar-ready merely because their stored score is READY; preserve explicit domain ownership. |
| 2 | `tests/economic-score-trend-calendar-day-r62.test.mjs` | `7289aba6636bd54d8f0683c26d5bfd22b8006f27` | 5,448 | Validates real YYYY-MM-DD UTC dates, including leap days and month boundaries; rejects impossible dates that JavaScript Date would normalize. Filters malformed points before latest-point selection, preserves null gaps and zero scores, and keeps monthly labels distinct from daily score history. | Reusable strict score-date parser and gap-preserving timeline. Never normalize invalid dates into later dates, treat YYYY-MM as daily evidence, forward-fill null values or let malformed last records hide the latest valid observation. |
| 3 | `tests/iran-axis-calendar-r60.test.mjs` | `43ed59920f618046588e7df21cad58dd3069683d` | 1,557 | Supplies actual date endpoints to Iran's compact 14-day chart axis, calculating the start from 13 elapsed days. Shared axis component accepts caller labels while retaining 0/14 defaults for unaffected charts; fixed Y scale and 14 positions remain unchanged. | Reusable chart-axis labelling without modifying data or scale semantics. Endpoint labels must derive from the real date window; do not imply equal spacing changes the underlying observation cadence or rewrite common defaults. |
| 4 | `tests/market-calendar-r36-multiselect.test.mjs` | `c2e87d63f06c9c3e140ae364ea0a3730cd3c4c74` | 3,217 | Calendar defaults to all event kinds and all importance levels. Importance selection supports independent toggling of levels 1/2/3 and returns to unrestricted state when empty. Earnings display API validates comma-separated filter syntax and excludes unverified historical stars even when a private vendor snapshot contains them. | Reusable multi-select filter semantics and validation. UI filter choice cannot promote unverified private earnings data or restore stars that have not passed the public scoring contract. |
| 5 | `tests/market-calendar-r41-cross-source-dedupe.test.mjs` | `de9720f8eeaf79c3b5bb2abf2a0bef55be6eb3c0` | 2,437 | Collapses BEA/Census trade-release duplicates only when source pair, exact reporting period and date match. Preserves different periods on the same date, different dates, unrelated Census events and spoofed identifiers/titles. Client applies the change only to display events and preserves existing filters. | Reusable narrow cross-source dedupe key. Do not dedupe on date alone or fuzzy title similarity; exact period/source identity is required, and display collapse must not mutate source records. |
| 6 | `tests/market-calendar-r42-kind-badges.test.mjs` | `b5fa3c96c56e25a96c0f407e17ad11a917dad85d` | 3,430 | Adds event-kind badges at render time without mutating stored HTML. Three-star earnings importance requires a valid public ER1 score at the configured threshold; priority flags or private vendor data alone are insufficient. Rejects inconsistent score snapshots and checks separate indicator/earnings badge presentation. | Reusable presentation-only classification with a validated scoring gate. A visual priority marker must not substitute for a verified public score or expose raw vendor payloads. |
| 7 | `tests/market-calendar-r44-marketcap.test.mjs` | `ac1f5ecae4f1f03d38659fe8a01159ecc60c3913` | 3,346 | Defines strict USD market-cap classes at 50B and 20B thresholds, returning unknown for missing, nonnumeric, nonpositive or infinite values. Separates event count from unique ticker count; conflicting issuer values and unvalidated/non-USD inputs are excluded. Read-only analysis does not infer market-cap coverage from display HTML or call providers/write databases. | Reusable issuer-level market-cap coverage and classification. Do not infer capitalization from event count, parse display HTML as a verified input or silently pick between conflicting issuer measurements. |
| 8 | `tests/market-calendar-r59-2-lock-isolation.test.mjs` | `d46441326ba813a4175618ad387b551bff631339` | 4,471 | Shows annual FHS D1 publication can proceed independently of the Core five-minute lock while preserving that lock byte-for-byte. A dedicated annual-lane lock blocks conflicting ownership, exact same-body publication is idempotent, and local same-date conflict prevents overwrite. | Reusable lock-scope isolation for independent publication lanes. Never remove or replace another lane's lock; keep per-lane ownership and local/remote conflict checks separate. This test contract does not authorize a live annual publication. |

## Cross-file conclusions and reuse boundaries

1. **Calendar display eligibility is an explicit allowlist.** A stored READY score does not automatically make every domain eligible for a future release-calendar window.
2. **Chart dates must be real observations.** Validate Gregorian dates before ordering, retain null gaps and zero values, and never use JavaScript date normalization to invent a valid score day.
3. **Chart axes are presentation metadata, not data transformation.** Date labels should mirror the actual range while leaving sampling positions and Y-scale unchanged.
4. **Importance filters and badges do not grant evidence status.** Multi-select UI can narrow displayed records but must not promote private/unverified vendor scores to public stars.
5. **Cross-source deduplication requires full event identity.** Match source, period, and date; do not collapse different periods or unrelated events that happen on the same day.
6. **Market-cap tiers require validated issuer-level USD facts.** Missing or conflicting measurements stay unknown; display HTML is not an authoritative source for cap coverage.
7. **Publication locks are lane-scoped.** An independent annual lane may proceed without taking over the Core lock, but its own lock remains exclusive and all conflicting local/remote state must fail closed.

These are static test-source contracts. No economic calendar, Iran chart, market calendar, earnings score, market-cap assessment or annual FHS publication was executed.

## Accounting and resume

- New full-source reviews in Batch254: **8 Product paths**.
- Repeated Blob SHA matches: **8/8**.
- Pinned recursive-tree SHA matches: **8/8**.
- Partial reads / unresolved selected paths: **0 / 0**.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index, retrieved Batch165–253 ledger paths and all 256 returned #6869 issue comments: **0 for the eight Batch254 paths**.
- **Batch254 adds eight verified unique paths within the checked historical evidence scope.**
- Project-wide cumulative unique count: **UNVERIFIED / NOT REPORTED** due historical duplicate batch records, including exact duplicate paths across earlier batches.
- Previous claimed cumulative 1,263/3,485 is withdrawn pending canonical reconciliation; do not add Batch254 to it.
- Next: build a canonical path inventory across B75–254, normalize exact repository paths, deduplicate globally, retain first-seen batch and source Blob SHA, and regenerate unique Controller/Product totals before resuming percentage reporting.
- Batch254 remains static evidence only. No tests/scripts, provider requests, PC access, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
