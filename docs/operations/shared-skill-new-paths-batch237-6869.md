# #6869 Shared skill survey — Batch237

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch236 commit: `7f2ec1d6682be35196509188c7c3d1da6786441d`.
- Previous Batch236 ledger blob: `1f8dda8b852142d6c2313e34cf74f95c99dbf095`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,127 / 3,485 = 32.34%, Controller 292 / Product 835.
- Eight complete Product test-contract files were reviewed. Each was fetched twice from the fixed Product commit; repeated Blob SHA values matched 8/8 and each matched the pinned recursive tree Blob SHA.
- Static source/test-contract review only. No tests/scripts, provider collection, cycle execution, PC task/scheduler access, data refresh, D1/DB/API access, publication, installation, production edit, workflow or schedule/configuration change was performed.
- Denominator remains the inherited historical survey population 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch236 ledger and confirmed Blob SHA `1f8dda8b852142d6c2313e34cf74f95c99dbf095`.
- Confirmed dedicated control branch HEAD `7f2ec1d6682be35196509188c7c3d1da6786441d`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline: 124 paths; consolidated index: 183 verified asset versions, 0 UNKNOWN, 218 unique verified Product paths including baseline. Consolidated index Blob SHA: `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 239 #6869 issue comments. All eight final paths have zero exact-path matches in comment bodies.
- Re-fetched Batch217–236 delta ledgers (20 files). All eight final paths have zero exact-path mentions in those ledgers.
- All eight paths exist in pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated Product entries, #6869 comments and Batch217–236 delta ledgers. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8; pinned tree SHA verification: 8/8; partial/failed reads: 0.
- Candidate paths `tests/theme-data-center-power-publish-r3.test.mjs` and `tests/theme-data-center-power-r6-gate.test.mjs` were excluded after prior delta-ledger mentions; no credit is claimed for either.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/theme-data-center-power-cycle-r2.test.mjs` | `b02fb0a62788d13a78d60063d35ce16af74bcff5` | 3,941 | Defines an exact bounded collection window from the stored observation-through date to the new day. Private cycle can calculate from SHA-verified stored evidence without provider GET, D1 write or scheduler mutation; optional collection reuses a bounded collector; checkpoint exhaustion stops before score output; private cycle cannot opt itself into publication. | Reusable private-cycle orchestration and bounded-window planning. Distinguish local stored-evidence calculation from an explicitly requested collection; checkpoint incomplete means no score. This is not authorization to invoke a real PC cycle. |
| 2 | `tests/theme-data-center-power-provisional-r8.test.mjs` | `60578baf8a974955898ad7cbd27afeebb816e03c` | 3,405 | Captures a retired R8 provisional contract. The fixture deliberately has commercial rights and derived license unverified, source prices unreconciled and overlap differences present; eligibility rejects it. Read failure leaves the base unchanged. Publication path is blocked with `PROVIDER_REMOVED_MARKETPARQUET_PUBLICATION_DENIED` and no write occurs. | **Negative/retired contract, not a capability to reuse.** Preserve fail-closed evidence: no provisional publication when rights, price reconciliation or provider authority are missing. Never revive removed provider wiring. |
| 3 | `tests/theme-data-center-power-r1.test.mjs` | `7d1bf6c592d3c0ed7ab8d06969f606ba86d06acb` | 4,673 | Calculates DTCR/GRID paired score using the existing R188 50:50 scorer on 252 matching saved sessions with SPY reference. Raw-file hash tampering blocks calculation. Optional collector fetches DTCR/GRID/SPY into private raw storage and keeps D1/public writes at zero; result save is deterministic/idempotent. | Reusable historical-score and provenance pattern. Verify file hashes before use and preserve private-only output. Raw unadjusted hourly bars are explicitly not official closing prices. |
| 4 | `tests/theme-data-inventory.test.mjs` | `88b1e67dd46e090c5b571b8a5489560d794d4cb0` | 2,875 | Manifest inspector detects missing/modified content rather than trusting filename; rejects path traversal, absolute paths and wrong manifest identity. Registry inspection preserves prior nine themes, keeps the tenth data-center-power theme independently unregistered, and performs zero provider/D1 calls. | Reusable content-addressed inventory and safe-path boundary. A registry entry is not permission to activate a theme; unregistered runtime and public-query states remain explicitly unverified. |
| 5 | `tests/theme-detail-redesign.test.mjs` | `a47b72dbbbaa048a115886cc854a419786a7f6b7` | 15,095 | Renders theme detail UI from stored API fixtures and checks dynamic ranking/top-one selection, no fabricated scores for short/failed data, configured themes without a historical catalogue cap, synchronized PC/mobile rank subsets, provisional dashed points, one collapsed investor guide, and an anchored search overlay that closes cleanly on category/outside interaction. | Reusable presentation-only projection and user-interaction contract. Do not invent ranks/scores when required stored history is missing; filtering, ranks and selector must use the same subset. This is local server-render test source, not live-browser proof. |
| 6 | `tests/theme-optional-adaptive-r2.test.mjs` | `3b9ba0beddbd848c9f52e267db5b48e8a49329fa` | 11,781 | Adaptive score equals the mature R188 scorer to machine precision over the last 252 mature observations. Young ETF can receive a provisional real-observation score only after indicator-specific minimum history; original indicators/weights restore progressively and full normalization is reached at 377 rows. Missing sessions remain null without compressing lookback. Private UFO/NASA audit requires real source coverage, rejects raw-byte tampering, and keeps rights/publication/D1/scheduler flags off. | Reusable maturity-aware score transition with explicit per-indicator sample counts. Preserve calendar/session gaps and compare mature output to the established scorer; a private candidate is not a public licensed score. Fixture-generated histories are not live provider records. |
| 7 | `tests/theme-optional-collect.test.mjs` | `a824bc224cd2dc33dca50e72fd35322dfb77f42a` | 5,783 | Collector resumes bounded provider pages from checkpoints without downloading committed pages again; verifies raw manifest hashes; a provider error persists a stop checkpoint and is not automatically retried; a new daily window requests new data while deduplicating identical raw bars; invalid date/out-of-window or gap bars are rejected before raw/manifest commit and require explicit review before any retry. | Reusable resumable collection state machine and immutable raw evidence. Checkpoint resume is not the same as retrying a failed uncommitted page. Bad source rows must not enter raw content or become SHA-verified originals. Tests use injected fixture fetch functions; no provider request was made. |
| 8 | `tests/theme-optional-pair-weight-r3.test.mjs` | `84a9bd4ebcdd3a0fb30569b856e8d7cdd6da265f` | 3,157 | New theme admission prefers legacy R188 when qualified, otherwise permits approved adaptive R2, otherwise remains WATCH_PENDING_REAL_DATA. Mixed-maturity pair weights evolve smoothly from 70:30 toward 50:50 based on actual observations and reverse symmetrically; both-short, insufficient samples and unproven original 252-rank parity are rejected. | Reusable route/weight decision contract. Age alone is not sufficient evidence for adaptive pair eligibility; preserve legacy precedence and explicit approval boundary. |

## Cross-file conclusions and reuse boundaries

1. **Private cycles should not implicitly collect or publish.** Separate stored-evidence computation, bounded collection and publication authorization; incomplete checkpoint state blocks output.
2. **Retired provider paths must stay retired.** The R8 data-center provisional contract is a negative example: unverified commercial rights, derived license and price reconciliation must keep it out of public output; removed provider publication remains denied.
3. **Raw-market evidence needs content hashes and price-mode labels.** DTCR/GRID/SPY calculations use saved raw hourly inputs; verify exact bytes and never relabel unadjusted hourly bars as official closes.
4. **An inventory entry is not operational enrollment.** Path containment, identity and hash checks protect manifests, while runtime registration/public access remain separate permission states.
5. **UI ranks must be derived from the same filtered valid dataset.** Top-one selection, PC/mobile lists and selector entries should share an ordered subset; missing score/history should not create a visible rank.
6. **Maturity-aware scoring must preserve missing sessions.** Adaptive indicator availability grows with actual observations; mature scores must reconcile to the established R188 calculation.
7. **Collection checkpoints distinguish resumable progress from failed attempts.** Commit only valid rows; a failed provider response or malformed bar requires review, not automatic replay.
8. **Pair weights depend on actual sample and parity evidence.** Keep legacy route precedence; adaptive route cannot be admitted from elapsed age alone when 252-rank comparability is unproven.

These contracts are observations from Product tests. They do not certify live market data, commercial rights, provider availability, public publication, PC scheduler state, current registry state or deployed UI behavior.

## Accounting and resume

- Previous cumulative count: **1,127 / 3,485 = 32.34%**, Controller 292 / Product 835.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path overlap with B75 Product baseline: **0**.
- Exact-path overlap with B76–B164 consolidated Product entries: **0**.
- Exact-path matches against #6869's 239 returned comments: **0**.
- Exact-path overlap with Batch217–236 delta ledgers: **0**.
- New cumulative completed count: **1,135 / 3,485 = 32.57%**.
- New totals: Controller **292** / Product **843**; remaining **2,350**.
- Denominator remains inherited historical survey population, not a live repository file count.
- Batch237 is static evidence only. No tests/scripts, provider collection, PC cycle or task scheduler operation, DB/D1/API calls, data refresh, publication, installation, workflow or schedule/configuration change.
- Next: **Batch238**. Preserve B75–237 source/ledger pins and exclude every previously indexed or mentioned path.
