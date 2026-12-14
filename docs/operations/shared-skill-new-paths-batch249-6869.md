# #6869 Shared skill survey — Batch249

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch248 commit: `0c22dd90a734380ce5e1c7a7595db62b9cb2a169`.
- Previous Batch248 ledger blob: `2e5086ec5bc693b32a48bbd084e65263be5a40a3`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,223 / 3,485 = 35.09%, Controller 292 / Product 931.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No tests/scripts, PC access, provider requests, D1/DB/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch248 ledger; exact Blob SHA: `2e5086ec5bc693b32a48bbd084e65263be5a40a3`.
- Confirmed dedicated control branch HEAD: `0c22dd90a734380ce5e1c7a7595db62b9cb2a169`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 251 #6869 issue comments and Batch244–248 delta ledgers. All eight selected exact paths have zero matches in comments and inspected delta ledgers.
- The eight selected paths are absent from B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the fixed source commit is complete (`truncated=false)); all eight selected paths exist in the pinned tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index, issue comments and Batch244–248 delta ledgers: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned recursive tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-r10-release-lineage-gate-r1.test.mjs` | `f35ad8fdab2d264ef1a0f7aebbe8f569021fa2b6` | 12,856 | Assesses whether a candidate Asset Bubble R10 release can enter review using approved-release baseline, candidate score/B history, quarterly maturity, time-effective PIT identity, staged research readback, independent rights/price-basis proof and independent formula replay. Rejects changed prior scores/nulls, stale or regressing checkpoints, quarter gaps, incomplete 200-session/252-pair/98%-coverage evidence, unverified PIT, missing research receipt, mismatched rights/price lineage and score replay drift. Even a valid packet returns REVIEW_PACKET_READY_NOT_AUTOPROMOTABLE and zero writes/provider calls. | Reusable multi-gate release evidence reconciliation. A fully valid candidate is still review-only; never treat a review packet as a promotion permit, rewrite prior approved history or bypass the PIT/rights/source/maturity requirements. |
| 2 | `tests/cnn-observed-reader-integrity-r1.test.mjs` | `81573fc74a16387a6f194b1545ad595714550370` | 2,609 | Reader helpers separately deduplicate source observations by observedAt and verified checks by checkedAt. Exact replays are idempotent; conflicting score/source observation at an existing key is rejected without mutating the retained map. Different PC check instants can reference the same source observation without becoming new source points. | Reusable two-clock integrity contract. Never substitute checkedAt for observedAt, overwrite a conflict, or count a check as a new CNN source observation. |
| 3 | `tests/company-submissions-refresh-store.test.mjs` | `e4fc0b32c1c3637268d97eb8752f373826aed2e6` | 8,605 | Issuer-scoped submissions refresh store verifies exact existing bytes without creating state, validates CIK/date/digest before claim, and persists a durable same-day exclusive claim across store instances/processes. Compare-and-replace is source-SHA CAS; successful replacement preserves byte-exact backup, validator and result receipt before claim release. HTTP failure preserves old bytes and consumes the attempted date; uncertain replacement keeps the issuer-local claim active; external successor, unsafe links/hardlinks, corrupt markers, ownership mutation and receipt collision fail closed. | Reusable per-issuer durable claim + CAS + backup/receipt pattern. Unknown replacement must not be retried or release ownership; one issuer's uncertainty must not block another issuer. Never follow unsafe paths, overwrite external successors or reset failed-attempt markers. |
| 4 | `tests/company-retained-coverage-summary.test.mjs` | `fff5f08e187f0a6a2e2f3a6d483791d5e02daa4f` | 1,692 | Summarizes retained-submission coverage over a specifically scoped user-selected security universe. Ratios use security counts, not issuer count or archive size; separate price, facts and ten financial-field recent/historical coverage metrics are calculated. Inconsistent field/accounting totals or changed scope are rejected; publicationAllowed stays false and provider/operational writes are zero. | Reusable denominator-safe coverage report. Always label the actual universe scope and calculate against securities; do not present a retained-submissions subset as the official listed universe or imply publication eligibility. |
| 5 | `tests/earnings-bea-manufacturing-archive-r6.test.mjs` | `d847c3d1f16df4d0eb67e7188fe006679b4cea6a` | 9,642 | Reads a pinned BEA manufacturing-profits CSV and metadata only after SHA, source identity, timestamp, path and contiguous quarterly history validate. Rejects modified bytes, metadata conflict/staleness, symlinked/dangling archive/ancestor paths, duplicate or missing quarters, malformed values and nonpositive YoY base. Preserves genuine current zero as numeric -100% YoY; exposes source vintage and exact observation period. Source preflight pins source version/stored time/observed-through before importing D1. | Reusable raw-archive preflight and immutable source-vintage calculation. Hash match does not make an archive PIT; test explicitly labels CURRENT_VINTAGE_NOT_PIT. Do not import D1 or attempt writes before source pins match; zero is valid current data but zero base is invalid for percentage calculation. |
| 6 | `tests/earnings-risk-r4-pc-stored-replay-r1.test.mjs` | `7c0d89a4c1c018ba619b9c3447509f259cd7f3e0` | 6,773 | PC-only stored replay derives E1-R4 four-factor earnings-risk score from persisted issuer rows using the original scorer, without writes or raw issuer/fact leakage. Missing/early/invalid source remains PARTIAL with null score, never a substituted legacy score. Optional raw payload is a separate opt-in view, preserves current-vintage-not-PIT label, and chart marks missing quarters explicitly without connecting or fabricating scores; wiring leaves the E1-R5 twelve-domain contract intact. | Reusable read-only replay and gap-preserving chart contract. It is retrospective current-vintage reconstruction, not point-in-time history; do not infer missing quarters, change the source methodology or expose raw issuer rows by default. |
| 7 | `tests/iran-news-analysis-publication-r1.test.mjs` | `0ef37802fd9e5bb3bc45a431f67ba360efcc9146` | 4,370 | Publishes a validated Iran-news analysis payload only under a separate public snapshot key in CORE D1; uses newer-row preservation, identical-payload no-op and exact authoritative readback. If transport errors after the write, readback resolves the outcome without retry. Invalid payload or same-time conflicting content fails before mutation. A staged dry-run validates an absolute file path without D1 credentials or write attempt. | Reusable separate-key, monotonic timestamp and readback reconciliation pattern. A transport timeout is unknown until authoritative readback; never blindly replay. Dry-run validation is not publication, and analysis interpretation must not overstate evidence. |
| 8 | `tests/market-calendar-er1-vintage-publication.test.mjs` | `8cc7fbebc59b64082f091bf5a8148834a71330e4` | 9,466 | Stores ER1 monthly vintages by New York as-of date rather than UTC snapshot date. Migrates legacy UTC-date collisions oldest-first while preserving original as-of labels, publishes dated snapshots with exact D1 readback, bounds daily backlog and resolves unknown write outcomes by readback without blind retry. Current monthly row cannot be replaced without its exact local dated archive; newer remote rows are retained and equal-time body conflicts fail closed. | Reusable timezone-aware vintage keys and archive-before-current publication. Do not relabel UTC rows as NY dates, skip older backlog, write current before archive parity, or overwrite newer/conflicting remote history. |

## Cross-file conclusions and reuse boundaries

1. **Release promotion is a conjunction of independent proofs.** Asset R10 combines approved baseline immutability, quarter maturity, PIT identity, research receipt, source rights/price basis and formula replay. Passing the audit only produces a review packet, never automatic promotion.
2. **Observation and check clocks must be modeled independently.** CNN source observations are keyed by observedAt; PC validations are keyed by checkedAt. Replay idempotence and conflict rejection protect both histories without fabricating observations.
3. **Durable source refresh requires issuer-local ownership and uncertainty retention.** Claims survive process restart; source-hash CAS protects external changes; exact backups and receipts preserve lineage. Uncertain outcomes remain blocked until explicit reconciliation.
4. **Coverage summaries need explicit populations and internally consistent denominators.** A selected stored-submission subset is not an official market universe. Ratios must use the declared security population, not issuer counts or archive size.
5. **Raw financial archives need byte, path, metadata and period validation before any D1 boundary.** SHA, source identity, storage time, symlink/hardlink safety, contiguous quarters and meaningful zero handling are separate checks. A valid current-vintage archive is not PIT evidence.
6. **Stored-score replay must preserve provenance and gaps.** Reusing the approved scorer on saved rows is read-only, but a current-vintage backcast must remain labelled as such; missing periods remain null/visible and do not borrow legacy scores.
7. **Publication should be archive-first, monotonic and readback-resolved.** Separate keys avoid clobbering other data; newer snapshots are preserved; same-time conflicts fail; uncertain transport is resolved from authoritative readback rather than retry.
8. **Time-zone conversion is part of data identity.** ER1 vintages use New York as-of dates. Legacy UTC collisions require deterministic migration without losing days or changing original observation dates.

These are static test-source contracts. No Asset R10 release was promoted, no CNN observation was retrieved, no SEC refresh was run, no coverage was recalculated against live data, no BEA file was downloaded, no earnings-risk score was published, no Iran analysis was sent to D1, and no ER1 vintage publication or live D1 operation was performed in this batch.

## Accounting and resume

- Previous cumulative count: **1,223 / 3,485 = 35.09%**, Controller 292 / Product 931.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 251 returned #6869 issue comments: **0**.
- Exact-path matches against Batch244–248 delta ledgers: **0**.
- New cumulative completed count: **1,231 / 3,485 = 35.32%**.
- New totals: Controller **292** / Product **939**; remaining **2,254**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch249 is static evidence only. No tests/scripts, provider requests, PC access, database/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch250**. Preserve B75–249 source/ledger pins and exclude every previously indexed or mentioned path.
