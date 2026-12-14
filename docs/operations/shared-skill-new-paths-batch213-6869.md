# #6869 Shared skill survey — Batch213

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch212. Ledger blob `584c60caf44c9165061f621be87a7d4e7237a960`; cumulative 935/3,485 (26.83%), Controller 292 / Product 643.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch212 ledger was re-fetched from the control branch; blob `584c60caf44c9165061f621be87a7d4e7237a960`, confirming Batch213 as the next batch.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- Batch165–212 delta ledgers were individually fetched in six groups (48 ledgers total); no fetch errors occurred. All eight final selected paths had zero exact-path matches across these ledgers.
- All eight final paths exist in the pinned Product tree and are absent from the B75 Product baseline and B76–B164 consolidated Product entries.
- The selected files were each fetched twice from the fixed Product commit. Every second-read Blob SHA exactly matched the first-read SHA. Failed or partial source reads: 0.
- No previously credited path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/korea-rev7-public.test.mjs` | `98d8930fd877fc515b4c01ba43ff298636bb2b9e` | 6,865 | Public snapshot is Revision 7 only, preserves approved display thresholds and exposes seven indicator scores/components while stripping raw factor values and confidential formula metadata. Incomplete backfill returns null/NOT READY without V1/V2 fallback; sparse public history remains read-only even if materialization is requested; HTTP handler enforces method/query contract and strips confidential metadata in fresh, cached and unavailable responses. | Explicitly research-only and not production-eligible; reconstructed current-vintage history is not PIT verification. Public projection must never leak raw factor data or trigger history materialization. |
| 2 | `tests/korea-rev7-d1.test.mjs` | `f52c6df2e23ee90fba954c52d9c89c82e69aa9b3` | 3,747 | Additive migration creates only Rev7-specific tables; one date persists all primary raw inputs atomically; duplicate date is fenced without overwriting; bounded batch insert stays under D1 bind-variable limits; deterministic stored-history reader feeds the pure Rev7 engine. | Storage namespace and migration are Rev7-specific. Duplicate snapshots cannot be corrected by overwrite; historical data read and deterministic computation are separate from a public production-eligibility claim. |
| 3 | `tests/market-breadth-history-r2.test.mjs` | `43c68c9a1e910e979e6c0a39d7972976fadc2c40` | 2,385 | Defines a fixed one-year range ending at latest completed session; selects only verified daily snapshot keys in chronological order; rejects duplicate keys, out-of-range dates, partial snapshots, mismatched observation dates, invalid timestamps/bodies and future stored times; public response exposes only date, counts and eligible count. | Missing history stays empty and raw constituent data remains private. It does not synthesize missing sessions or expose member/ticker-level details. |
| 4 | `tests/market-score-progressive.test.mjs` | `f03c073b5fa7418f07d708b48b6e291e843083b0` | 7,749 | Streams stored and independently collected domains before unrelated slow sources complete while keeping overall score/null gates unchanged; rates survive macro failure; concurrent subscribers share one collection and late subscribers receive latest progress; fragmented UTF-8/Korean stream and numeric zero survive; incomplete stream is rejected; disconnect does not cancel shared collection; memoized progress invalidates when source histories change. | Partial domain progress must not be mislabeled as final overall score or reweighted data. Shared work lifetime is decoupled from one subscriber disconnect; failed stream termination cannot erase already delivered verified snapshots. |
| 5 | `tests/market-score-response-store.test.mjs` | `0dbc339f3c0050c01737e54da43cf381a829f9d2` | 1,571 | SQLite response cache survives independent handler instances; writes cache once, subsequent handler returns HIT without provider recomputation; expiry transitions to MISS; unrelated tables remain intact. | Cache key/TTL and unrelated schema must remain isolated. Cached partial response is not transformed into a completed score; expiry causes a fresh calculation rather than stale reuse. |
| 6 | `tests/market-score-growth-r2-forward-runtime-probe.test.mjs` | `26489b559963ac5725f5df00e9fe5754729643c0` | 10,286 | Runtime probe handler factory preserves route contract; authentication, owner check and required operator binding happen before any provider call; owner-only path executes exactly the approved eight-request diagnostic ceiling; classifies Census/Fed/BLS stages; returns summary-only sanitized diagnostics with stage/error code and no secret URL; missing key/owner fails before requests; generic errors are reduced to name/code. | The tool is a diagnostic-only probe with no DB writes or persistence. Provider request ceiling and owner check are hard gates; secrets, API keys and full upstream URLs must never enter public error payloads. |
| 7 | `tests/market-score-growth-r2-production-r1.test.mjs` | `e1c66595d9321fd5028011285b844d1082a0cff2` | 12,224 | Stored Growth R2 replaces D2 only when READY; requires exactly 24 non-stale features and deterministic score/input snapshot; public reader is read-only and never performs schema writes; historical seed uses bounded inserts beneath D1 bind limit; forward provider uses defined Census selectors/series mapping and validates comma-formatted source cells. | NOT READY/PARTIAL/UNAVAILABLE does not replace existing D2. Public read path cannot initialize schema. PIT eligibility, source hash and availability date are required for each feature; provider collection is distinct from stored-domain publication. |
| 8 | `tests/market-calendar-census-2027-annual.test.mjs` | `cecf74625037116d3c2c8732ead347f794d21f21` | 5,558 | Parses a whole-year 2027 Census BFS and M3 schedule into 24 distinct official events/10 model inputs; release calendar coverage distinguishes official/stored events and creates no synthetic dates; a failed next-year refresh retains already-confirmed 2027 dates and historical dates while coveredYears reflects only freshly confirmed years. | Retained prior official dates are not proof that the latest refresh succeeded. Preserve provenance and year coverage separately; never create substitute/synthetic release events for missing official dates. |

## Cross-file conclusions and reuse boundaries

1. **Public Korean Rev7 projection is an allowlisted research surface.** It exposes scores and seven components only, strips raw factor values/formula metadata, and must not materialize history on a public read. Current-vintage reconstruction is not PIT verification.
2. **D1 storage uses additive, versioned namespaces and append protection.** Rev7 data is stored separately; atomic per-date persistence and duplicate-date fencing protect historical evidence.
3. **US breadth one-year history is verified-snapshot-only.** The window ends at the latest completed market session; partial, duplicate, future, mismatched or malformed records are excluded. Missing history remains empty and constituent identities stay private.
4. **Progressive streaming and final scoring are separate states.** Early domains may be delivered while collection continues, but overall score/null and quality gates remain unchanged. Shared collection must outlive an individual subscriber disconnect, and late subscribers must receive current progress without initiating duplicate work.
5. **Response cache is durable but bounded by explicit expiry.** Independent handlers can reuse stored response within TTL; expiry returns to calculation. Cache presence does not change status completeness or unrelated SQLite data.
6. **Growth R2 runtime probe is privileged and non-persistent.** Authenticate and verify configured owner before any request; enforce the eight-request ceiling and sanitized stage-only diagnostics; no secret URL, key or persistence belongs in the probe response.
7. **Growth R2 production domain is gated by exact feature completeness and PIT.** Only exactly 24 non-stale, source-hashed, available features can produce READY and replace D2. Read-only public D1 access must not create schema or seed data.
8. **Census annual schedule data needs year-specific freshness provenance.** Retained official dates survive failed refresh but the source's latest confirmed coverage must not be overstated; synthetic calendar events are prohibited.
9. Findings are static source/test-contract observations. No tests were run, no live D1/SQLite/provider/PC behavior was reproduced, and no runtime readiness or release success is claimed.

## Accounting and resume

- Previous cumulative count reused: **935 / 3,485 = 26.83%**, Controller 292 / Product 643.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected paths 0.
- Exact-path matches across B75 Product baseline, B76–B164 consolidated index and B165–B212 delta ledgers: **0**.
- New cumulative completed count: **943 / 3,485 = 27.06%**.
- New totals: Controller **292** / Product **651**; remaining **2,542**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch213 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch214**. Preserve B75–213 source/ledger pins and exclude every previously indexed or mentioned path.
