# #6869 Shared skill survey — Batch178

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch177. Ledger blob `872846375bcee839853bee41d4d3357244286631`; cumulative 655/3,485 (18.79%), Controller 292 / Product 363.
- Static source review only. No source execution, tests, provider requests, database access, model inference, publication, installation or operating configuration changes. Findings are bounded static candidates, not reproduced incidents or authorization to implement.

## Prior-path reconciliation

- Fetched and checked **104 prior records**:
  - B75 Controller and Product baseline indexes: 2 JSON records.
  - B76–164 checkpoint manifest: 85 ledger records.
  - Separately represented known-zero evidence/receipt records: B81, B83, B89, B98 (4 records).
  - B165–177 delta ledgers: 13 Markdown records.
- All 85 B76–164 manifest ledgers were fetched in six bounded groups and each checked for exact occurrences of the eight selected paths. Result: 0 matches.
- B81/B83/B89/B98 special evidence/receipt records were separately checked; 0 matches.
- B165–177 ledgers were all fetched and checked; 0 matches.
- B75 Product baseline blob `48222b8b519b559721101a99e4bd7ea01f05a78c`, Controller baseline blob `9051c5bae7d9a296f702344b5189242106bdd908`, and consolidated asset index blob `88bf0d514330f701bf518785629468a825225d48` were re-read; no selected path appears in the B75 indexes or B76–164 index.
- One candidate, `lib/market-score/earnings-risk-four-raw-source-r1.mjs`, was excluded because Batch174 already explicitly reviewed it. No credit is assigned to it.
- Final selected set: 8 exact source paths; prior-path matches 0, changed-blob re-reviews 0, partial reviews 0.

## Full-source review register

| # | Path | Source blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | `app/asset-bubble/asset-r10-raw-ui-r1.mjs` | `d1466917e8e04d2633500696a657fb980b7972a9` | Presentation-only join of scored R10 payload and a validated raw sidecar. Requires the same stored source/content identity, matching score quarter and diagnostic score, exact six factor IDs/order/units, and valid values. Displays only actual current/prior observations, never interpolation or invented history. Latest observation is appended only after exact parity checks. | A row-level conflict encountered while adding a latest point causes that factor row to remain unchanged while other rows may still update. This is fail-safe but can yield mixed display freshness; callers should expose per-factor merge status or tests should assert that partial retention is intentional. Score/history are deliberately not modified. |
| 2 | `app/asset-bubble/asset-bubble-panel.tsx` | `3a59a269f924838557082d33703a00b0570216c1` | Client presentation layer fetches scored payload, raw sidecar and history separately, then applies history/raw joins. Uses memoized derivations, saved score comparisons, calendar-aware display window, and explicit candidate/current-vintage status. It labels current-vintage and user-accepted-unverified-source state rather than claiming PIT or fully published evidence. | Several display fields are derived by fallback helpers. Ensure the helper contracts preserve intentional null comparisons instead of treating null as missing; the file already gives saved comparison object precedence. Any new factor additions must update the six-ID order, labels, units, weights and detail/help definitions together. UI-only change; no source score calculation here. |
| 3 | `worker/asset-bubble-r10-raw-r1.mjs` | `241f8183d1b3e32b7207ec7b581fc30b37e4e7a9` | Defines a separate raw sidecar key/route/schema and validates exact six-factor identity, source, unit, score bounds, quarter alignment, dates, source vintage and current-vintage-not-PIT label. Does not rewrite scored projection, weights or score values. Latest observation is constrained to a later quarter and prior-quarter alignment. | Top-level sourceVersion is length-bounded but this validator does not itself recompute it from source bytes. Source-vintage binding is delegated to the paired scored projection and writer checks. Keep sidecar independently stored and never promote raw values to public scores. |
| 4 | `scripts/pc-writer/asset-r10-sidecar-auto-publication-r1.mjs` | `21bb47151363c4d6b15aa2f653540d038879fdcc` | Publishes only on the existing approved PC Writer --publish lane. Performs local raw/history audits, validates raw and history sidecars, checks exact scored/raw/history lineage and factor parity, reads prior remote state before each write, and stops on unknown outcome. Metadata-only refresh is skipped only when digest/quarter/score/history content remains equivalent. | A two-key publication sequence can encounter partial success if one write succeeds and the next has unknown outcome; it must not be treated as an atomic transaction. Recovery relies on next-cycle remote readback before deciding what was actually stored. Do not introduce parallel write/retry behavior or broaden the approved lane. |
| 5 | `scripts/pc-writer/inflation30-stored-domain-v1.mjs` | `99fb91502aca31cf0a2f5a791bbb16850d25dd98` | PC-only W01 stored calculation. Reads legacy and established causal preview histories without provider fallback, normalizes mixed-method inputs with explicit provenance, verifies previous methodology before retaining it, and reconstructs backcast only from inputs whose stored timestamps prove availability. Missing historic observations do not block a separately READY current score. | `remember` accepts sourceStoredAt when Date.parse is finite but no canonical UTC round-trip is enforced locally. `earliestComplete` uses Math.min over history arrays and can become Infinity for empty sources; review downstream comparison behavior. The mixed-method backcast's history remains current-vintage bounded, not a substitute for fully preserved PIT observations. |
| 6 | `worker/consumption-r5-reader.mjs` | `4846058c14960cd41d77c3f6491440a1c9c857e4` | Projects only calculated monthly scores and source release eligibility; raw bulk rows, ratios and percentile distributions remain private. Uses saved R5 inputs, strict calendar-day round-trip, exact source references and asOf cutoff. Stale current input returns PARTIAL; a pending official gap display is separately gated and never promoted to READY. Optional backcast requires matching sourceVersion hash and current-score parity. | Reader uses a candidate storage adapter and relies on underlying stored-input integrity/version semantics. Some optional historical reconstruction errors are intentionally swallowed to protect the current READY result; diagnostics must remain separately observable. Keep pending gap and accepted prior score distinct; never refresh acquisition timestamps during display projection. |
| 7 | `lib/market-score/breadth-b1-r3-worker-domain.mjs` | `198a90b56614c5d2b77f060ae9ab0ec5807ef849` | Separates a bounded store-only collector from a stored-score reader/public projector. Avoids repeat collection when a prior successful run remains eligible, applies stale-session cooldown, limits collector attempts to one, reports providerRequests=0 on skip/read paths, and returns an exact four-detail PARTIAL contract with null score when unavailable. | `validDate` is syntax-only at this layer; it does not calendar-round-trip. A finite lag is coerced with Number, so null-like values can become zero and appear CURRENT if upstream omits lag. Public detail percentages clamp values; preserve contract-level bounds upstream so invalid values are not silently made valid. |
| 8 | `lib/market-score/breadth-b1-r4-worker-domain.mjs` | `f907733d0b386a7f821a5ad2fbe95b9af76b6cf8` | Stored-only R4 worker-domain adapter maps one validated score into fixed public factor IDs, preserves PARTIAL/null behavior, includes explicit smoothing/sourceList metadata, and asserts identity/order/status contract before returning. Reader errors become a bounded unavailable envelope. | As in R3 adapter, local asOf validation is regex-only and finite lag coercion may turn null into zero. The R4 contract includes smoothing/sourceList, while R3 exposes attribution; do not collapse the two versions into a generic shared adapter without exact output parity. |

## Cross-file conclusions and reuse boundaries

1. R10 raw evidence is appropriately separated from the scored projection: strict six-factor identity and source parity control the UI join, while publication is confined to an existing approved writer lane. Do not treat a UI sidecar as a new scoring formula.
2. Asset R10 publication is a multi-key operation, not an atomic transaction. A partial/unknown outcome requires readback before retry; never add blind retries or parallel writes.
3. Inflation30 and Consumption R5 both separate current READY score from optional historical reconstruction. A missing/invalid backcast should not fabricate a series or invalidate a proven current score. Preserve sourceStoredAt, availableAt and observationDate separately.
4. B1 R3 and R4 public adapters look structurally similar but have version-specific metadata and reader contracts. Keep method version, smoothing, attribution and source-list semantics distinct.
5. These are static improvement candidates only. No active runtime incident, corrupt DB, unauthorized publication or live score regression was demonstrated or reproduced in this batch.

## Accounting and resume

- Prior cumulative completed count reused: **655 / 3,485 = 18.79%**, Controller 292 / Product 363.
- New full-source reviews: **8** Product paths; exact-path matches among 104 fetched prior records and B75 indexes: 0; changed-blob re-reviews: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **663 / 3,485 = 19.03%**.
- New totals: Controller **292** / Product **371**; remaining **2,822**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch178 is static source evidence only. No source/test/DB/provider/publication/operating changes.
- Next: Batch179. Preserve B75–178 pins and exclude all eight Batch178 paths; select only paths not mentioned in previous ledgers.
