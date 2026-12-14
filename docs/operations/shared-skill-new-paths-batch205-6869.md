# #6869 Shared skill survey — Batch205

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch204. Ledger blob `b7453b9a06b4c131d0b9ea81b215c4271e40cfcf`; cumulative 871/3,485 (24.99%), Controller 292 / Product 579.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- This batch continues the Product-only incremental path survey. The inherited denominator remains fixed at 3,485 historical survey units; it is not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline includes 124 paths and the Product delta includes 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`. It remains COMPLETE with 85 completed ledger records and its indexBlobSha matches the consolidated index.
- Batch204 ledger was re-fetched from `codex/shared-skill-library-20261212`; blob `b7453b9a06b4c131d0b9ea81b215c4271e40cfcf`, confirming the resume marker for Batch205.
- Product source tree was pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022` (recursive tree complete; truncated=false).
- Batch165–204 delta ledgers were each fetched directly from the control branch. Their actual path rows were extracted and compared with the eight final candidates. Exact path matches: 0.
- The Product baseline and consolidated index were used to exclude previously indexed assets before candidate selection. All eight final paths were present in the pinned source tree and absent from the inherited Product baseline/index and the B165–204 delta ledger path records.
- The source files were fetched twice each from the fixed Product commit. Every second-read Blob SHA matched the first-read SHA. No partial or failed source readbacks.
- No previous survey path is counted again.

## Full-source review register

All eight files below are Product source tests at commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`. Blob SHA values are the exact values returned by two matching remote reads.

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-bubble-full-parity-r1.test.mjs` | `486970672f277da5915e6e22bd2132f9c414f525` | 3,098 | Verifies R9/R10 source and candidate publication metadata remain isolated from display; checks full-page parity from gauge through reading guide; confirms ten-column table/mobile cards preserve six live identifiers, four pending entries and absent data; keeps current-vintage unverified rights/source metadata explicit. | Candidate or current-vintage metadata must not be mistaken for verified public score history. Display parity does not grant publication authority or prove raw/PIT parity. |
| 2 | `tests/asset-r10-archive-backfill.test.mjs` | `48232d9709df2cc1e86b66dc49bb3a9eb746165d` | 1,065 | Backfill uses only remaining shared download budget after existing ETF work; bounds the request to the actual missing interval and approved asset type; exhausted, partial, failed-prior-input-preserved or concurrently-running consumer state prevents another collection. | Shared quota is a cross-consumer resource. An unknown/prior side effect must not be treated as unused budget; no new collection should start until prior outcome is resolved. |
| 3 | `tests/asset-r10-history-route-ui-r1.test.mjs` | `3852e2de4ba040afb7805d395075303f43cc827e` | 6,746 | R10 history payload preserves PARTIAL status and null factor gaps, merges only matching lineage into current UI, validates independent stored GET envelopes, rejects invalid query/method, and scopes D1 writer to the dedicated history key with exact readback. One-shot publisher requires explicit confirmation and does not mutate the raw key. | Current score and historical sidecar are separate products. Mismatched sourceVersion, invalid lineage or invented/misdated observations cannot replace the raw pair; PENDING is not an outage. |
| 4 | `tests/asset-r10-marketparquet-stored.test.mjs` | `af4374881048a827e3db3baafbee6595406ee638` | 2,770 | Stored paid MarketParquet projections resolve class/delisted aliases, require full sessions, reject failed receipts and ambiguous aliases, and identify PIT gaps without reading unavailable prices. It reports 200 verified sessions and 500-row universe coverage only for the complete fixture; provider requests remain zero and publicationAllowed remains false. | A complete paid-data projection is not a publication permit. Missing session/PIT dates remain explicit; do not shorten history, pick an arbitrary alias, or convert absent rows into zero prices. |
| 5 | `tests/asset-r10-source-vintage-r2.test.mjs` | `b5bc2a06399842905b3f3a35442bc3884272bb65` | 1,900 | Source/vintage compatibility accepts exact source/date/storage identity or identical macro content fingerprints for metadata refresh; rejects changed fingerprints, future/inverted/forged dates, unknown sourceVersion formats and attempts to pair an older score source with a newer raw/history vintage. | Vintage continuity is content-and-time bound. A date-only or newer stored timestamp is insufficient to merge observations across source revisions. |
| 6 | `tests/breadth-r7-pit-backtest.test.mjs` | `d01c4084cb5cf28c19de86405fd1746c5efd3ff8` | 2,143 | PIT helper selects historical constituents rather than present-day members; month-end boundaries choose the last actual stored market session; deficient tickers are evaluated against the appropriate historical membership. Backfill/backtest source guards require noPublish and reject production formula promotion or schema writes. | Membership and price availability must be evaluated as-of each historical date. PIT research/backtest results stay isolated from live formula/publication and cannot use today's universe as historical truth. |
| 7 | `tests/collection-publication-policy.test.mjs` | `7242b5659310dced98cc2561f250824bd9beb8ce` | 6,416 | Allows publication from independently validated stored inputs despite provider transport failure or quota exhaustion; keeps publication opt-in; validates degraded domains before producing a complete score; CNN minute cycle collects once, publishes once only on verified current scope, and never blindly replays unknown/failed publication outcomes. Collection receipt identity, lane, timestamps and child evidence are validated. | Collection success/failure and publication eligibility are separate state machines. A degraded fetch can still permit publication of already validated stored evidence, but must remain degraded and cannot fabricate missing/duplicate/invalid domains as a complete score. |
| 8 | `tests/company-directory-publication-store.test.mjs` | `4e7d7e5df52e655992279317fadfce3df02809e6` | 4,051 | Durable pending/verified publication ledger survives adapter restart; rejects concurrent ledger modification, wrong scope and hardlinks; blocks remote write when pending local persistence fails; after unknown outcome, keeps SUBMITTING state and later reconciles only exact committed remote data without a second write. | Local durable intent must precede remote publication. Ambiguous outcomes are reconciled against exact stored bytes/identity; never blindly replay an unknown write or mark it VERIFIED from a successful call alone. |

## Cross-file conclusions and reuse boundaries

1. **Current score and historical sidecar are separate evidence layers.** Asset R10 history keeps the current score intact while adding only lineage-matched historical points. Partial histories retain null gaps rather than inventing values.
2. **PIT backtests require both historical universe and actual market-session identity.** Present-day membership and convenient calendar month-end dates are not valid substitutes for constituents and stored sessions at the historical as-of point.
3. **Collection and publication are independent state transitions.** A provider failure/quota guard does not automatically prohibit publication from independently validated stored inputs; however, degraded collection status must remain visible and unverified payloads must not become a complete score.
4. **Shared quotas and ambiguous prior effects require fail-closed reservation logic.** Another consumer's completed, partial, failed or running job can consume shared capacity. Uncertain prior effects must not be counted as free capacity.
5. **Publication requires durable intent plus exact reconciliation.** Company directory publication demonstrates local SUBMITTING ledger persistence before remote write, with restart-safe reconciliation after unknown outcome. Exact content/key identity, not a single successful response, determines VERIFIED.
6. **Source vintage is a content lineage contract.** Identical fingerprints may permit a controlled metadata refresh; a changed fingerprint, future timestamp or older score paired with newer raw history must remain a mismatch.
7. The eight findings are static source/test-contract observations. No runtime defect was reproduced and no test suite was run during Batch205.

## Accounting and resume

- Previous cumulative completed count reused: **871 / 3,485 = 24.99%**, Controller 292 / Product 579.
- New full-source reviews: **8 Product paths**, all with two matching Blob SHA reads; partial reviews 0; unreviewed selected paths 0.
- Exact-path matches across B75 Product baseline, B76–B164 consolidated index and B165–B204 delta ledgers: **0**.
- New cumulative completed count: **879 / 3,485 = 25.22%**.
- New totals: Controller **292** / Product **587**; remaining **2,606**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch205 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch206**. Preserve B75–205 source/ledger pins and exclude every prior-indexed or previously mentioned path.
