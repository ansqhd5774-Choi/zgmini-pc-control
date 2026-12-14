# #6869 Shared skill survey — Batch250

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch249 commit: `02be394d62d283ac574dff2cec499c42b6c020c1`.
- Previous Batch249 ledger blob: `8496c048738af62b40486faa9ada395ae9f0ee2a`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,231 / 3,485 = 35.32%, Controller 292 / Product 939.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No scripts/tests, provider requests, PC access, database/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch249 ledger; exact Blob SHA: `8496c048738af62b40486faa9ada395ae9f0ee2a`.
- Confirmed dedicated control branch HEAD: `02be394d62d283ac574dff2cec499c42b6c020c1`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 252 #6869 issue comments and Batch245–249 delta ledgers. All eight selected exact paths have zero matches in comments and inspected delta ledgers.
- The eight selected paths are absent from B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the fixed source commit is complete (`truncated=false)); all eight selected paths exist in the pinned tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index, issue comments and Batch245–249 delta ledgers: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned recursive tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-r10-alpaca-source-exclusion.test.mjs` | `318999058db730a7e46f428e9c65bac17fc2e91a` | 2,367 | Proves direct R10 Alpaca collection entry returns EXCLUDED_BY_USER with zero provider calls and no local state; approved breadth source guard rejects ALPACA_IEX and unknown substitute sources; R10 release refuses legacy Alpaca inputs; Core cycle no longer calls Alpaca and collection-health excludes the retired job. | Reusable fail-closed source retirement across direct entrypoint, release and scheduler wiring. A guard at only one call site is insufficient; do not revive legacy saved inputs or substitute a source without a separate approval contract. |
| 2 | `tests/asset-r10-source-vintage-r2.test.mjs` | `b5bc2a06399842905b3f3a35442bc3884272bb65` | 1,900 | Compares Asset R10 source identity/content across daily metadata refreshes. A one-day as-of/stored-time advance can be treated as same content only when exact macro SHA fingerprint remains unchanged; altered digest, forged/inverted/future time, date mismatch, malformed source prefix and older score adopting a newer source are rejected. | Reusable source-content equivalence separate from collection metadata. A same hash does not justify accepting future or regressing timestamps; never allow an older score snapshot to acquire a newer raw/history vintage. |
| 3 | `tests/breadth-r7-pit-universe.test.mjs` | `c57c9cb0d65e104039e6c7545569d51967e64337` | 9,648 | Normalizes S&P official release/effective dates and ticker aliases, extracts membership-only archive links and table/prose changes, prioritizes exact S&P 500 table rows over mixed-index prose, and reverses additions/deletions from a current anchor to reconstruct past universes. It reconciles a lagging current member set with latest official events, records anomaly evidence and asserts builder is research-only/no publish. | Reusable event-sourced PIT universe reconstruction. The current universe must be corrected by verified official events before reverse reconstruction; table scope wins over unrelated index prose. Synthetic HTML fixtures do not prove a complete real archive or official event inventory, and research PIT output must not be promoted. |
| 4 | `tests/collection-publication-policy.test.mjs` | `7242b5659310dced98cc2561f250824bd9beb8ce` | 6,416 | Separates collection outcome from publication permission: explicit opt-in plus independently valid stored market data can publish in a degraded collection state, while missing/duplicate/invalid domains cannot be called complete. CNN minute cycle collects once then publishes saved results once only when receipt/lane/feed scope is verified; unknown/active/failed receipts and uncertain publication are not replayed. Current cycle receipt binds cycle ID, lane and time window. | Reusable two-stage collection/publication policy with receipt binding. Collection failure does not imply stored inputs are invalid, but a valid stored score never waives complete-domain validation or explicit publication opt-in. Unknown outcomes must be reconciled rather than retried. |
| 5 | `tests/company-universe-intake-research.test.mjs` | `6285a8ce0de9d57fd1f1d9f733aec6835170d1aa` | 3,691 | Acquires NASDAQ and other-exchange directory snapshots independently, requires the existing SEC shared quota guard before SEC mapping fetch, reuses verified snapshots on later runs, and reports missing SEC archive inventory instead of pretending acquisition populated it. Invalid consumed attempts require reconciliation, not automatic refetch; dry-run performs no network or file writes. | Reusable multi-source intake with per-source attempt receipts and shared quota guard. Non-SEC captures may remain verified while overall identity snapshot is PARTIAL; no claim of complete issuer mapping or facts archive is allowed. |
| 6 | `tests/d05-lineage-event-contract-r1.test.mjs` | `3f1cd9f8aeb78ecfbc0eb648b41105be6c349662` | 6,522 | Builds a stable local-only D05 evidence event from selected seven source batches, runtime/approved source SHAs and calculation link. Stable digest/event ID excludes receipt-recorded time; append decision is idempotent for same event/evidence, conflicts on changed evidence, and rejects incomplete/unverified source selection, future source timestamp, invalid record time, tampered digest/private fields and malformed/partial/duplicate JSONL. Contract never writes a file or DB. | Reusable deterministic append-ready lineage event. Selected seven batches are not proof of complete D05 input lineage, effective use or public D1 verification. The prepared event is local-only and must not be presented as persisted or publication-verified. |
| 7 | `tests/fund-flow-sec-pit-xlsx.test.mjs` | `c237bebd954e1b2e8177e8613c5b22612dc9f64f` | 10,594 | Parses SEC supporting XLSX Table 3.2 into twelve monthly index/non-index net flow and all-fund outflow ratios; chooses the exact named sheet ahead of lookalike tables, or uses percent-scale evidence when labels are ambiguous. PIT signal builder exposes a later quarterly source vintage only after its availableAt/release date. Collector/backtest remain shadow-only with no D1/publication wiring. | Reusable robust XLSX extraction plus release-vintage PIT signal construction. Sheet choice must rely on explicit title/scale evidence; values before availability cannot influence past signals. Shadow-only data is not a selected formula, weight or production input. |
| 8 | `tests/inflation-research-release-calendar.test.mjs` | `4697a3acdd8ac9d717bc977ca2edd4d2d1e97c77` | 9,152 | Maps sixteen research IDs to matching BLS/BEA/EIA/NYFed event types and official source URLs; chooses earliest future event only from the exact ID/source pair. Separates CONFIRMED, no-event, source-failed-but-last-confirmed, stale, unverified and unconnected states. A 48-hour freshness threshold is a warning boundary; malformed dates, mismatched sources and missing verification cannot create a date. | Reusable schedule mapping and freshness-aware status projection. Never infer a date from a nearby release or different source. Last known official date must remain visibly marked failed/stale; optional source not connected is not the same as no scheduled release. |

## Cross-file conclusions and reuse boundaries

1. **Retired providers require end-to-end exclusion.** Remove calls at direct collector, source-selection guard, release builder and scheduled collection health. A single entrypoint guard does not stop legacy source reuse from another lane.
2. **Source equality is not timestamp equality.** Exact content fingerprints can support metadata-only refresh reconciliation, but dates and stored times must remain monotonic, valid and bound to the same source family.
3. **PIT universe reconstruction is event-sourced.** Official additions/deletions must be resolved to effective dates, the current anchor reconciled, and only then reversed to reconstruct prior membership. Avoid current-universe look-ahead and mixed-index ticker contamination.
4. **Collection and publication are independent stages.** Collection may fail while previously stored inputs remain valid, but publish requires explicit request, verified cycle receipt and independently complete output. Do not retry unknown publication outcomes blindly.
5. **Identity intake has independent per-source states.** Directory snapshots can be verified while SEC mapping is blocked by a shared quota guard. Partial acquisition must stay PARTIAL; no inference that stored issuer facts or full mapping now exist.
6. **Lineage preparation is not lineage persistence.** Stable evidence digest should be independent of receipt time, but event ID conflicts on changed inputs. Local append-ready events still do not prove complete calculation lineage, effective use or public readback.
7. **SEC spreadsheet PIT requires both correct table and release availability.** Exact sheet title/percent-scale selection avoids a plausible lookalike table; later vintages enter only after their public availability date. Research-only evidence cannot silently become a scoring input.
8. **Release schedules are source-scoped evidence.** Map research concepts to exact official source IDs; stale/failing sources may preserve last verified events only with explicit status. Unknown/unconnected data must not fabricate dates.

These are static test-source contracts. No Alpaca source invocation, source-vintage promotion, S&P archive network collection, PIT reconstruction execution, market publication, company identity intake, D05 append, SEC XLSX download/collection, or release-calendar live refresh was run or independently verified in this batch.

## Accounting and resume

- Previous cumulative count: **1,231 / 3,485 = 35.32%**, Controller 292 / Product 939.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 252 returned #6869 issue comments: **0**.
- Exact-path matches against Batch245–249 delta ledgers: **0**.
- New cumulative completed count: **1,239 / 3,485 = 35.55%**.
- New totals: Controller **292** / Product **947**; remaining **2,246**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch250 is static evidence only. No tests/scripts, provider requests, PC access, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch251**. Preserve B75–250 source/ledger pins and exclude every previously indexed or mentioned path.
