# #6869 Shared skill survey — Batch176

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch175. Ledger blob `595697bebd4f904a7fe1d22ca37cfb390aeb18ad`; cumulative count 640/3,485 (18.36%), Controller 292 / Product 348.
- Static source review only. No source execution, tests, provider requests, database access, model inference, publication, installation or operational configuration changes. Findings are reusable patterns and bounded static candidates, not reproduced incidents or change approvals.

## Prior-path reconciliation

- Fetched and checked **102 prior records** before candidate selection:
  - B75 Controller and Product baseline index: 2 JSON records.
  - B76–164 prior ledger/evidence records: 85 checkpoint-manifest ledgers + 4 separately represented zero-batch records (B81, B83, B89, B98) = 89.
  - B165–175 deltas: 11 Markdown ledgers.
- B75 baseline Product index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`. Controller baseline index blob: `9051c5bae7d9a296f702344b5189242106bdd908`.
- B76–164 consolidated asset index blob: `88bf0d514330f701bf518785629468a825225d48`, containing 183 version entries. Exact path checks were also made against the pinned B75 Product index and every fetched prior ledger above.
- Initial handoff candidate names were `published-domain-trend-r4`, `fund-flow-r3-index-shadow`, `growth-r2-bls-request`, `consumption-r65-backcast`, and `breadth-b1-r3-reader`; Batch174 had mentioned these as future candidate names only, not completed reviews. Batch176 reviewed their full source bodies for the first time.
- Additional candidates `scripts/pc-writer/release-calendar.mjs` and `scripts/pc-writer/local-data-alert.mjs` were excluded because the B75 Product index already mentions them. `lib/market-score/consumption-accepted-display-window.mjs` was excluded because it could not be fetched at the fixed source pin (404); it receives no credit.
- Final unique candidate set: 7 source paths; exact-path mentions among the 102 prior records and B75 baseline: **0**. Changed-blob re-reviews: 0. Partial reviews: 0.

## Full-source review register

| # | Path | Source blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | `lib/market-score/published-domain-trend-r4.mjs` | `597cc204866708b7e4b1028a8b6ddf77dc6c78b4` | Chart-only overlay for an intraday current point. Long-range trends (periodDays ≥180) remain the original daily rows. Current points require a READY 0–100 score, timestamp-form label and later-than-last ordering; identical score does not add a flat duplicate point. Domain-level current timestamp must not exceed the global snapshot timestamp. | Timestamp grammar is shape-checked, then Date.parse is used without exact ISO round-trip. Existing daily rows are not fully sorted/deduplicated/validated by this helper; last-row ordering is delegated to caller. For reuse, validate canonical timestamps and input trend ordering upstream. |
| 2 | `lib/market-score/fund-flow-r3-index-shadow.mjs` | `0be51b69bd81453667e0a9516da078689e573524` | Produces a distinct expanding empirical-percentile index-flow shadow score, with minimum warmup, explicit SHADOW_ONLY mode and no production formula change. Equal values use a midrank. Only the index-flow factor is included. | Numeric coercion via Number can turn null/empty strings into zero. Date grammar is regex-only, duplicate dates are silently overwritten by last input order, and asOfDate is not calendar-validated. Preserve shadow-only boundary; add strict input, real-date and duplicate-conflict tests before reuse. |
| 3 | `lib/market-score/growth-r2-bls-request.mjs` | `26eec06a382430a265f28e3d34beeb0785bbcf9a` | Calls the official BLS v2 endpoint only. Uses a bounded two-attempt policy, retrying only transient HTTP/network failures; quota guards and non-transient errors stop. Retry-After supports seconds and HTTP dates; cooldowns over 10 seconds are deferred to scheduled operation. Requires exact requested series IDs and at least one monthly numeric observation for each. | startYear/endYear/ids are stringified/serialized without local semantic validation; response series may contain extra IDs; one valid observation is sufficient to pass the local minimum. AbortSignal timeout is fixed at 20 seconds and not injected for deterministic cancellation tests. Caller should pin series universe/year range and enforce response bounds. |
| 4 | `lib/market-score/consumption-r65-backcast.mjs` | `e50b8649de23fc6108527ca1139f1aed1fe68774` | Explicitly marks current-vintage release-date reconstruction as NOT PIT. Uses leap-safe one-year start, requires observation/availability date order, clips both dates for each daily evaluation and emits only READY full-coverage points. Current asOf recalculation must exactly match the supplied current score before a trend is returned. | sourceStoredAt is bounded to asOf end-of-day but not bound here to the actual retrieval timestamp of every input series. Release-day-only recalculation assumes score cannot change except on availability dates. The daily loop stops before asOf; callers must keep the separately verified current point distinct. |
| 5 | `lib/market-score/breadth-b1-r3-reader.mjs` | `76f75522c1e5b212b48bae7db2bcd29e8b64e32a` | Stored-only S&P 500 breadth reader. Selects the latest eligible universe with sufficient pair coverage, uses stored price pairs, computes session lag, and returns providerRequests=0 / D1_STORED_ONLY. Missing coverage returns PARTIAL with null score rather than requesting a provider. | asOfDate is regex-only (no calendar round-trip). The loop reads price pairs per universe, so remote store adapters may incur N+1 reads. Trend score is recalculated from advance ratio/value share with clamp; the score formula/provenance should remain explicitly tied to the B1-R1 and R3 version contract. |
| 6 | `worker/public-feed-refresh.mjs` | `fa0a0dca4c5da5dfe15f126337f2f48f8819df6a` | Authenticated scheduler acquires shared public-feeds lease and per-feed attempt claim, applies per-feed cache/cooldown, validates output before stored update, preserves previous good snapshot on failure, and reports bounded failure reason/targets. Optional CNN minute path records one observed HTTP request, respects Retry-After and archives late observations separately. | observeCnnCollector temporarily replaces globalThis.fetch and restores it in finally. It is explicitly documented for a dedicated single-feed process, but parallel feed/collector use in the same isolate could observe the wrapper. Preserve the isolated PC-only boundary or inject fetch at the collector boundary; do not generalize this global interception. |
| 7 | `lib/score-history/composite-archive-lineage-link-r1.mjs` | `b8096c4deb9789be83fbe223969673d3f3c5e6f9` | Development-only, read-only linkage between one stored composite score event and seven same-calculation inputs. Requires exact ordered source identities, verified stored-at/hash/batch-key metadata, exact calculation capture, bounded local archive read and exact event match. Explicitly refuses to claim complete D05 lineage, public D1 proof or effective-use authority. | Stored body SHA-256 is accepted as captured evidence but the seven original input bodies are not re-read here, so this helper links declared prior verification rather than independently reproducing it. Selection witness POST_SELECTION_MATCH_ONLY is weaker than reader-direct identity and is explicitly retained. Keep UNPROVEN failures fail-closed and never promote this development receipt into publication authority. |

## Cross-file conclusions and reuse boundaries

1. Reusable: distinguish intraday display overlay from confirmed daily history; explicit SHADOW_ONLY methodology; bounded official-provider retry with quota stop; current-vintage backcast gated by score parity; stored-only read paths that return PARTIAL rather than fetching; shared lease + per-feed claim + output validation; and read-only lineage receipts with explicit limits.
2. Current-vintage reconstruction is not point-in-time safe. The consumption backcast's policy says so; do not relabel its trend as PIT history.
3. BLS request policy is provider-specific and must not be generalized to other APIs. Keep quota guards, transient status set, retry budget and cooldown behavior separate.
4. The CNN collector monkey-patch is only acceptable within its dedicated single-feed isolation contract. Do not transplant into general parallel workers.
5. The composite lineage function proves a narrow local stored event link, not full seven-input re-fetch, public database publication or business effectiveness.
6. Static findings are not active-runtime incidents. No fix or test was executed in this survey batch.

## Accounting and resume

- Prior cumulative completed count reused: **640 / 3,485 = 18.36%**, Controller 292 / Product 348.
- New full-source reviews: **7** Product paths; existing-path matches 0; changed-blob re-reviews 0; partial reviews 0; unreviewed 0.
- New cumulative completed count: **647 / 3,485 = 18.57%**.
- New totals: Controller **292** / Product **355**; remaining **2,838**.
- The denominator remains the inherited historical survey population, not a fresh count of current repository files.
- Batch176 is static source evidence only. No source/test/DB/provider/publication/operating changes. Findings are not authorization for implementation.
- Next: Batch177. Preserve B75–176 pins and exclude all seven Batch176 paths. Select only not-previously-mentioned Product source candidates; do not re-review this batch.
