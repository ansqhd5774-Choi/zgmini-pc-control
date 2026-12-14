# #6869 Shared skill survey — Batch239

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch238 commit: `6d7ccfa3f024042846decdee7f2c42db77ca731f`.
- Previous Batch238 ledger blob: `92dd3fb4056a6da15da306fec7e9ce8e93e805b6`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,143 / 3,485 = 32.80%, Controller 292 / Product 851.
- Eight complete Product test-contract files were reviewed. Each was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched the pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, price collection, provider/API/database/D1 calls, PC access, scheduler operations, publication, installation, production edits, workflow or schedule/configuration changes were performed.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch238 ledger and confirmed Blob SHA `92dd3fb4056a6da15da306fec7e9ce8e93e805b6`.
- Confirmed dedicated control branch HEAD `6d7ccfa3f024042846decdee7f2c42db77ca731f`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline: 124 paths; consolidated index: 183 verified asset versions, 0 UNKNOWN, 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 241 #6869 issue comments. All eight final paths have zero exact-path matches in comment bodies.
- Re-fetched Batch217–238 delta ledgers (22 files). All eight final paths have zero exact-path mentions.
- All eight paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comments and Batch217–238 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.
- Three candidate files already mentioned in Batch230 (`theme-gmh-seven-private-bridge`, `theme-gmh-seven-saved-input`, `theme-space-satellite-auth-r31`) were excluded; `theme-space-satellite-publish-r29` was also excluded after Batch230 mention. No credit is claimed for excluded candidates.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/theme-space-satellite-approved-r27.test.mjs` | `fd992ea4a4e8c8150be3294acf757b059d956285` | 6,778 | Calculates a four-ETF current-AUM basket from actual daily scores and dated AUM evidence; preserves current score when historical data is partial; no zero-filling when observations are missing; may use the longest verified ETF for historical continuity under explicit R32 policy; rejects future AUM, duplicate symbols and missing issuer metadata. Audit consumes pinned private trace/provenance and keeps publication false. | Reusable AUM basket calculation and history-continuity contract. The historical series uses current fixed AUM retrospectively, not point-in-time historical weights; disclose this limitation. Private score is not publication approval. |
| 2 | `tests/theme-space-satellite-d1-r29.test.mjs` | `d12248524ed40ac37458ee1b862edfd473b226b6` | 2,874 | Exercises a single-theme D1 write against only the space-satellite key: read absent record, insert versioned record, exact readback, unchanged retry with same stored_at and rejection of another theme key or published-history drift. | Reusable per-key persistence boundary and immutable-history guard. The test uses an injected fetch fixture; this survey made no D1 request and authorizes no production write. |
| 3 | `tests/theme-space-satellite-operational-r28.test.mjs` | `31af71bc297d11d6e53e2d342c1bd5dd0c00342b` | 3,454 | Operational reader consumes previously collected raw manifest files for exactly the approved four symbols, verifies content digests, ignores excluded symbols, and calculates a private current basket from fresh saved price evidence rather than pinned legacy scores. The fixture records zero provider/D1/public/scheduler side effects. | Reusable raw-only calculation boundary. A saved PC price snapshot must be SHA-verified; exclude unexpected symbols, do not silently use stale precomputed scores. The fixture does not establish live PC or provider state. |
| 4 | `tests/theme-space-satellite-public-r1.test.mjs` | `efadfed81a1267d63b3a307c179c6a4aecda5b9f` | 4,779 | Public reader appends the approved space basket only if stored data passes version, rights, approval, timestamp, source-manifest SHA, ETF/AUM, history and freshness checks. Missing/malformed/unapproved rows preserve the existing seven themes. It supports dynamic ETF roster and 252 session dates with explicitly null unscored values while exposing only theme/ETF/score/history fields. | Reusable isolated public projection and safe additive integration. Explicit null dates are allowed only under consistent scoredDays and real-date alignment; raw/provider fields must not leak. Read path is distinct from collection or publication. |
| 5 | `tests/theme-space-satellite-r12-provider-probe.test.mjs` | `afdb36f267b20bd7e964f5f827ed970f284c130a` | 4,402 | Source-only provider probe checks modern dataset/catalog path and an hourly preview path, preserves the symbol field in returned bar rows, distinguishes catalog absence from HTTP errors, and makes no retry or eligibility claim on 503. Probe output explicitly keeps rights false, final basket unselected and all write counters at zero. | Reusable read-only provider preflight and API-shape compatibility probe. Catalog/preview availability is not commercial rights, a valid 252-score candidate or publication eligibility. Never convert a probe pass into a score approval. |
| 6 | `tests/theme-space-satellite-r18-variable-basket-shadow.test.mjs` | `d51391c1e0e3c2f8f798594b54dc9546d5e2da76` | 5,618 | Pure variable-basket shadow changes contributor count only when real same-day scores exist; no forced equal basket or two-ETF cap; can reduce over 25 ETFs. Integrated audit inspects nine candidates and scores only currently observed ETFs, uses the canonical NY15/early-close-12 price mode, pins source-manifest and shared-SPY hashes, and leaves raw files/publication untouched. | Reusable variable-contributor aggregation with day-specific eligibility. Keep missing actual observations absent and normalize weights only across verified same-day contributors; private shadow remains not authorized for publication. |
| 7 | `tests/theme-space-satellite-r23-aum-shadow.test.mjs` | `6a9c0f8ff1656c09efb2af94f30368ac8dcb778b` | 3,828 | Dated-AUM sensitivity uses only positive real individual scores and issuer AUM no later than scoreAsOf; emits explicit exclusions for missing AUM/score, never zero-fills or retries, refuses a one-ETF basket and detects duplicate/future/invalid evidence. Result remains private with zero writes/provider calls. | Reusable point-in-time AUM evidence validation and transparent exclusion report. Missing AUM must not be inferred or backfilled; dated evidence can be mixed across issuers only with explicit lag disclosure and approved policy. |
| 8 | `tests/theme-space-satellite-r26-roster-audit.test.mjs` | `825cca97e22ed7a42e50fa06c8edfb55ca984266` | 2,394 | Cross-checks an approved current ETF roster against actual source evidence, preserves mixed ROKT-theme disclosure, rejects hard ETF-count caps, absent evidence and hidden mixed exposure, and scales to a ten-ETF roster. It explicitly keeps rights false, publication false and provider/retry counts zero. | Reusable dynamic-roster audit and theme-exposure disclosure. Basket selection is not legal/commercial rights approval; preserve excluded/mixed-theme disclosure and fail closed when any selected symbol lacks actual evidence. |

## Cross-file conclusions and reuse boundaries

1. **Current basket and historical series are different views.** A current AUM basket can be computed from current evidence; using that fixed basket retrospectively is not the same as historical point-in-time AUM weighting. Label this explicitly.
2. **AUM inputs need date and issuer provenance.** Do not look ahead beyond scoreAsOf, duplicate tickers are invalid, and missing AUM or score means exclude rather than zero-fill or automatically retry.
3. **Dynamic ETF rosters should be evidence-bounded, not hardcoded by count.** Roster expansion is acceptable only when each symbol has actual score/AUM evidence and mixed-theme exposure is disclosed.
4. **Provider preflight is not score or rights approval.** Catalog presence and one hourly preview prove limited API reachability only; rights, derived-license permission, data window completeness and independent score verification remain separate gates.
5. **Variable basket scoring should count only real same-day contributors.** Normalize weights over valid observations, retain missing entries, and do not force two members or carry a previous day's value into an absent observation.
6. **Raw price calculation should be reproducible from content-addressed local evidence.** Verify manifest SHA and use the canonical price mode; stale precomputed score payloads cannot substitute for raw provenance.
7. **D1 writes are key-scoped and readback-controlled.** Write only the new theme key, compare immutable published history, and verify exact stored content; no unrelated feed key may be modified.
8. **Public integration is an allowlisted read projection.** The new theme is additive only after rights/approval/freshness validation; missing or invalid data must preserve established public themes without fabricated data.

These are contracts observed in Product tests. They do not establish live provider availability, current issuer AUM, commercial rights, current D1 state, actual PC raw-price integrity or current public output.

## Accounting and resume

- Previous cumulative count: **1,143 / 3,485 = 32.80%**, Controller 292 / Product 851.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 241 returned comments: **0**.
- Exact-path overlap with Batch217–238 delta ledgers: **0**.
- New cumulative completed count: **1,151 / 3,485 = 33.03%**.
- New totals: Controller **292** / Product **859**; remaining **2,334**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch239 is static evidence only. No tests/scripts, price/provider collection, DB/D1/API operations, PC access, scheduler operation, public publication, installation, production edits, workflow or schedule/configuration changes.
- Next: **Batch240**. Preserve B75–239 source/ledger pins and exclude every previously indexed or mentioned path.
