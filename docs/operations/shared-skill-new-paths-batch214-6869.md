# #6869 Shared skill survey — Batch214

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch213. Ledger blob `736e17e6cc29e1703ab219a77b67e260a79f53e7`; cumulative 943/3,485 (27.06%), Controller 292 / Product 651.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- The inherited denominator remains 3,485 historical survey units, not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c`.
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline has 124 paths and Product delta has 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledger records and matching consolidated indexBlobSha.
- Batch213 ledger re-fetched from the control branch; blob `736e17e6cc29e1703ab219a77b67e260a79f53e7`, confirming Batch214 as next.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- #6869 issue-comment evidence contains 216 comments and 223 distinct source-path references; each selected path was checked against those references and none matched exactly.
- Each selected path exists in the pinned Product tree and is absent from B75 Product baseline and B76–B164 consolidated Product entries.
- Each source file was fetched twice from the fixed Product commit. Every second-read Blob SHA matched its first-read SHA. Failed or partial source reads: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/korea-rev7-public-status-r4-37.test.mjs` | `8d4ea40d4d63e7d3aec7f899570f3adc7765348a` | 5,371 | Public status derives READY/STALE/NOT_READY from stored revision-specific coverage and freshness; requires the expected Rev7 methodology and complete trading-date evidence; distinguishes public-safe status fields from internal progress/factor details; does not allow incomplete backfill to fall back to legacy versions. | A READY-like progress marker alone is not public readiness. Status must remain tied to stored coverage and methodology; missing or stale data must not be upgraded by fallback or hidden metadata. |
| 2 | `tests/korea-rev7-d1-status.test.mjs` | `93b712cf08c4c12f32bdd52cc1e02659af368b62` | 1,910 | Reads Rev7-specific D1 status and backfill progress; missing progress, incomplete dates and stale state remain non-ready; status read stays separate from writes/schema migration and preserves the existing date-level snapshot contract. | Public/status lookup is read-only. No migration, materialization, or synthetic completed date is authorized by an absent progress row. |
| 3 | `tests/korea-funds-cache-recovery.test.mjs` | `48771bcd643374c5b8e4618b55123cb71a3f8bd0` | 3,316 | Cache recovery preserves the previous valid snapshot when a refresh fails, reports degraded/stale state rather than success, and can reuse cache within the intended window without an unnecessary provider call; malformed/expired cache is not silently accepted as fresh. | A failed refresh must not erase the last known good value or relabel it current. Cache hit and source freshness are separate facts; retry scope and expiry must stay bounded. |
| 4 | `tests/market-breadth-history-hover-r1.test.mjs` | `64e3fedbab09df18ee11da01a51546b2c7f4e533` | 3,708 | Historical US breadth chart exposes verified daily snapshots and maps hover to the actual observation date; sparse series, gaps and date alignment do not create interpolated member/constituent values; hover labels preserve exact daily counts. | Chart hover is a presentation of an existing verified point, not a calculation or repair path. No missing trading-day point or constituent-level data should be inferred. |
| 5 | `tests/market-score-cache.test.mjs` | `3189f32920868d988f8adf5141d9df1a24792e80` | 5,209 | Market Score cache distinguishes fresh hit, expired miss and stale fallback; avoids duplicate concurrent collection for the same key; preserves response status/body and cache headers; failed refresh can return a prior response only with explicit stale metadata. | Cached response age must be visible and bounded. Stale fallback is not a fresh SUCCESS; requests with distinct identity/asOf or incompatible scope must not share a cache entry. |
| 6 | `tests/market-score-growth-r2-r1.test.mjs` | `d21c625de43ed34ab31a2a2d82273138dd963497` | 3,808 | Growth R2 feature contracts define candidate IDs, monthly observation/availability metadata, transforms and required source evidence; missing or stale inputs keep the domain NOT_READY; exact feature-set and deterministic calculation checks prevent silent substitution. | Candidate eligibility requires PIT availability and source lineage. A partial feature set must not be normalized into a production-ready score or replaced by unrelated indicators. |
| 7 | `tests/market-score-growth-r2-chart-history-r1.test.mjs` | `aa2f0e4cc6a414170b2cc0e0f74fef65f9bc1417` | 1,567 | Growth R2 chart history selects stored points by observation/asOf date, keeps chronological order and missing periods explicit, and prevents the current score from being back-projected into older dates; legacy chart history remains isolated from candidate-only values. | Historical chart projection is not a backfill or source reconstruction. Do not derive old scores from today's candidate values or fill missing dates with flat/current scores. |
| 8 | `tests/market-calendar-census-2027-annual.test.mjs` | `cecf74625037116d3c2c8732ead347f794d21f21` | 5,558 | Census annual BFS/M3 schedule test confirms 24 distinct events (12 each) for 2027 and maps only defined official event types to model inputs; source coverage distinguishes stored official dates from synthetic estimates; failed next-year refresh preserves previously confirmed dates but does not claim newly refreshed year coverage. | Official dates retained from an earlier source are not evidence of a successful new-year refresh. Preserve per-year provenance and never synthesize official release events. |

## Cross-file conclusions and reuse boundaries

1. **Korea Rev7 public status is evidence-derived.** Public READY/STALE/NOT_READY must follow the persisted methodology, backfill completeness and freshness. An absent progress row or partial trading-date history is not success and does not authorize a legacy fallback.
2. **Read-only status and historical views must not mutate storage.** A public/status reader cannot run migrations, materialize sparse history or invent a missing date to make coverage appear complete.
3. **Cache recovery preserves data without concealing degradation.** Last-known-good values can be returned under a stale/degraded state; cache presence does not establish current source freshness.
4. **Breadth hover is a faithful view of verified observations.** Date labels and counts must align to the stored daily snapshot; chart interaction cannot infer missing constituents, dates or scores.
5. **Market Score caching needs scope, age and concurrency semantics.** Fresh hit, expired miss and stale fallback are different outcomes. Shared in-flight work is deduplicated only for the same compatible request scope; stale fallback must be labelled and bounded.
6. **Growth R2 is PIT feature-contract driven.** Candidate ID, source hash, observation date and availableAt are part of eligibility. Missing/stale features keep the domain NOT_READY; the current score cannot be projected backward across missing history.
7. **Census official annual dates require year-specific provenance.** Retained 2027 events survive a failed refresh, but coverage metadata only reports years freshly confirmed by source. Synthetic dates are never official events.
8. These are static source/test-contract observations. No test suite was executed, runtime behavior was not reproduced, and no live D1/SQLite/provider/PC readiness is claimed.

## Accounting and resume

- Previous cumulative count reused: **943 / 3,485 = 27.06%**, Controller 292 / Product 651.
- New full-source reviews: **8 Product paths**, each with two matching Blob SHA reads; partial reviews 0; unresolved selected paths 0.
- Exact-path matches for selected paths against B75 Product baseline, B76–B164 consolidated Product index and #6869 comment path references: **0**.
- New cumulative completed count: **951 / 3,485 = 27.29%**.
- New totals: Controller **292** / Product **659**; remaining **2,534**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch214 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch215**. Preserve B75–214 source/ledger pins and exclude every previously indexed or mentioned path.
