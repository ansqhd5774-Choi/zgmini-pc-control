# #6869 Shared skill survey — Batch188

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch187. Ledger blob `2e5d01a926be7d9abeae96fcee1ddc9f63b03e4f`; cumulative 735/3,485 (21.09%), Controller 292 / Product 443.
- Static source review only. No source execution, tests, provider requests, database access, public checks, score calculation, publication, installation, PC operation or schedule/configuration changes. Findings below are static observations and improvement candidates, not reproduced runtime incidents or implementation approval.

## Index/checkpoint and PR lineage verification

- B75 Product baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- B76–164 consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`.
- Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`; manifest 85/85 COMPLETE, nextSequence=85, nextLedger=null, status=COMPLETE; indexBlobSha equals the consolidated B76–164 index.
- Correct canonical implementation lineage: PR #7109 is a closed duplicate draft (merged=false); its implementation was stacked into PR #7129 against `codex/shared-skill-library-20261212`. PR #7129 is verified closed/merged=true. Do not describe PR #7109 itself as merged.
- B75 and B76–164 Product indexes were fetched by their pinned blob SHAs. Candidate exact-path strings were absent from both.
- Batch delta path reconciliation: all available B165–187 per-batch ledgers were fetched from the target branch and scanned for the eight final candidate paths. Exact-path matches: 0. B175 contained the rejected `worker/sector-fear-greed-r3-public.mjs`; it was excluded. `worker/market-input-validation.mjs` was excluded because it already appears in B75 and the B76–164 consolidated index.
- The checkpoint and consolidated index are reused as evidence; no new index implementation, manifest mutation or global gate was created.

## Full-source review register

Product source files were fetched at the fixed commit above; each entry records the returned Git Blob SHA.

| # | Path | Blob SHA | Verified behavior / reusable technology | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | worker/market-score-r1.mjs | ea20324b49e62237b404c3dc78777ebf21a8be89 | Composes a market-score response from injected collection/orchestration functions and independently settled stored domains. It uses a progressive computation cache, per-domain fallbacks, and a safe response envelope. | Collection may run alongside stored reads and uses injected fetch; review caller-level provider budgets and collection guard semantics before reuse. Several component failures are intentionally converted to partial results. The output explicitly propagates CURRENT_VINTAGE_ONLY/lookAheadSafe=false in the diagnostic/data-quality lane; this is not PIT-safe evidence. Progress updates use a short timer and must not be mistaken for durable completion. |
| 2 | worker/score-arrow-public.mjs | 38c7af78597507f766ff73b87d1a32e3038388cd | Small read-only public GET handler. Reads two named snapshot keys, checks methodology version, merges entries and emits no-store/noindex/nosniff headers; failures return 503 with an empty payload. | No local validation of row shape, entry-key collisions, publishedAt type/range or monotonicity is visible in this adapter. Validate the persisted envelope and duplicate-key policy at the owning write boundary; do not treat the empty 503 payload as a valid score. |
| 3 | worker/consumption-r4-reader.mjs | d3941bcacd12c7f7eaae89d56fe24b0773f6ea48 | Read-only stored-input adapter. Requires DB binding and stored input; rejects inputs more than seven days old or future-dated, calculates the R4 series, rejects observations older than 120 days and returns source storage/version metadata. | `asOf` is not strictly validated before Date.parse; malformed values can produce NaN and bypass the numeric freshness comparisons. Validate canonical calendar date and finite storedAt before freshness checks. The catch-all fallback appropriately fails closed to PARTIAL. |
| 4 | worker/rate-sentiment-public.mjs | e80f45751713755083550f716fcadbbe121a600f | Stored-only public handler checks method/DB availability, stored_at freshness, JSON parsing, observation-calendar lag and the verified stored-view contract. Returns 503 for pending/stale/invalid data and exposes observation date separately. | Validate `now` as a finite safe timestamp and validate canonical observation date explicitly at this boundary. The lag-based reason ternary can classify null lag through the generic invalid reason; preserve precise failure reasons. No live provider fallback is performed. |
| 5 | worker/employment-r6-producer.mjs | 3c536a8e824428e02f24e46436f64331d7fab7f3 | Injected collector/precompute orchestration. Computes sorted unique changed series IDs, skips without a DB binding, avoids precompute on explicit collection FAIL, and returns precompute/read-pointer metadata. Contract explicitly assigns scheduler authentication to the existing Korea Rev7 external scheduler and says the public path makes zero provider calls. | Collector exceptions are not caught at this layer, whereas precompute exceptions become structured ERROR. Normalize the outer failure contract if callers require status-only handling. A non-FAIL partial/unknown collection result still reaches precompute; define and test the allowed collection states at the producer boundary. providerRequests is inherited from the collector result, not an independently measured physical wire count. |
| 6 | worker/consumption-r3-refresh.mjs | 0034336a7127f94974ab9b785fe56042e199c096 | Stored-fixture-only refresh: selects completed source fixtures through asOf, calculates from a current fixture plus prior fixtures, requires READY and exactly 95 rows, then persists the calculated rows. Contract states zero network/provider calls and no live-response scoring. | Date validation is regex-only and does not round-trip the calendar. Correctness depends on fixture ordering/uniqueness from the store. Persisted `sourceSnapshotSha256` is explicitly null, weakening direct linkage from output to exact source snapshot bytes; strengthen lineage before treating the result as independently reproducible. |
| 7 | components/use-stored-index.ts | 621256397a35f966ff3107a83e604ae38cbaf8b2 | Reusable React stored-refresh hook: abortable refresh lifecycle, live/unmount guard, HTTP error handling, strict ISO publication-header validation, publication/source ordering helper, accepted-update check, and transition-based UI state updates. | The source timestamp headers are passed to the ordering helper without local validation in this component; verify the helper's contract and ensure source time cannot override a verified publication instant. Stale clearing depends on a 503 reason matching STALE/EXPIRED. Initial payload is retained as the accepted baseline until a qualifying update arrives. |
| 8 | components/live-score-value.tsx | 42d550737b2c30ae02df6973e42052e08cd607e7 | Small client presentation component that compares the previous numeric score with the next value through the shared `scoreMotionChange` helper and exposes direction/cycle in a data attribute. | Initial null-to-value transition and repeated direction/cycle behavior are delegated to the helper; verify helper semantics and accessibility/reduced-motion expectations before reusing as a visual primitive. It is presentation-only and has no data-fetch or persistence responsibility. |

## Cross-file conclusions and reuse boundaries

1. **The market score handler is orchestration, not an independent source of truth.** Reusable structure: injected domain loaders, settled component reads, progressive emission and explicit partial fallbacks. Its current-vintage and look-ahead limitations remain material; the response must not be relabeled as PIT-safe.
2. **Public stored readers share a fail-closed pattern but not a complete common contract.** Score-arrow, consumption R4 and rate-sentiment readers each have distinct freshness/schema checks. A future shared utility should standardize canonical date validation, finite timestamp validation, persisted-envelope validation and explicit stale/invalid reasons without erasing domain-specific requirements.
3. **Collection and precompute must remain separate.** Employment R6 producer can reuse the injected sequencing pattern, but caller-level collection exception/partial-state policy and provider-request accounting require explicit contracts. Do not infer physical network attempts from a logical counter.
4. **Stored consumption refresh needs stronger source lineage.** The R3 calculation uses retained fixtures and has no provider calls, but a null source snapshot SHA prevents a direct output-to-input byte reference. It is a provenance improvement candidate, not proof of a live defect.
5. **Client refresh ordering and score animation are separable UI primitives.** The stored-index hook owns polling/acceptance/publication ordering; the score-value component owns presentation motion. Neither should be coupled to a new global execution gate.
6. No active runtime incident was reproduced. No tests, DB/provider requests, browser/public UI checks, installation, PC operation or public publication were performed.

## Accounting and resume

- Previous cumulative completed count reused: **735 / 3,485 = 21.09%**, Controller 292 / Product 443.
- New full-source reviews: **8** Product paths; exact-path matches in B75 Product baseline and B76–164 consolidated index: 0; exact-path matches in B165–187 delta ledgers: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **743 / 3,485 = 21.32%**.
- New totals: Controller **292** / Product **451**; remaining **2,742**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch188 is static evidence only. No code/test/DB/provider/publication/operating changes.
- Next: **Batch189**. Preserve B75–188 source and ledger pins; exclude all prior-mentioned paths, verify the index/checkpoint lineage as needed, and select only new Product source candidates.
