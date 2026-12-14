# #6869 Shared skill survey — Batch224

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch223 commit: `0f0199b679c0650535eb17916b59f5e753bcde79`.
- Previous Batch223 ledger blob: `f909ae10bed8ec898c2ff84970849a8f63278dd1`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,023 / 3,485 (29.35% by direct calculation; prior Batch223 ledger rounded this as 29.36%).
- Eight complete Product test-contract files were inspected in full. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8.
- Static source/test-contract review only. No tests/scripts were executed; no provider/API/database calls, PC access, production source changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch223 ledger blob `f909ae10bed8ec898c2ff84970849a8f63278dd1`; control branch HEAD before Batch224: `0f0199b679c0650535eb17916b59f5e753bcde79`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob `88bf0d514330f701bf518785629468a825225b48`? [see note below].
- Re-fetched checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 226 #6869 issue comments. Selected exact-path comparison against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries, recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from the B75 Product baseline, B76–B164 consolidated index and all 226 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial or failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/market-calendar-r43-annual-input-prepare.test.mjs` | `7c5c4b006adc42708f34748613992aea65992c52` | 8,156 | Preflights existing reviewed R45 inputs and performs an explicitly confirmed private annual-input write with exact readback; failed readback removes only the file created by that invocation. Enforces reviewer rights, 21-day history, source SHA and explicit write flags; manual Parquet input is hash-verified and decoded offline. | Preflight is read-only; private derived input creation requires explicit confirmation and rights review. No D1/public mode or provider call may be introduced by the prepare command. |
| 2 | `tests/market-calendar-r43-annual-offline-input.test.mjs` | `7b8c45da87ec9dde9578a971bf2a77207b529f08` | 8,703 | Transforms stored annual price snapshots into private 20-session relative-volume input; blocks incomplete histories, duplicate dates and invalid hashes without fallback. Preserves fractional split-adjusted volume, resolves ticker aliases, enforces reviewer rights and five issuer exceptions, and supports only locally hash-verified optional Parquet decoding. | Offline transform must not access providers or substitute weaker data when required history fails. Preserve corporate-action-adjusted precision and reviewed issuer coverage. |
| 3 | `tests/market-calendar-r43-display-composition.test.mjs` | `649ee9905c3c33e548fb8a393e9f07bc03489071` | 3,902 | Prevents historical R43/FHS objects from creating earnings stars after ER1 transition; missing ER1 data displays no grade even for former R42 priorities. Historical R43 selection cannot enter ER1 star filters, including a large issuer roster. | Earnings grade and market importance are distinct signals. Do not infer current ER1 grade from historic ranks or legacy FHS data. |
| 4 | `tests/market-calendar-r43-display-overlay.test.mjs` | `82994df82740af8323d4d55c4fd0d1de50fc791f` | 5,109 | Keeps R43 output in a separate public key and reduces selected entries to issuer/ticker identity only; excludes prices, volume, scores, financial health and provider data. Badge overlay is additive to FHS stars; stale/tampered/missing compact output yields no badge; reviewed exceptions survive a 132-slot quota. | Public rank output is a narrow projection, not the underlying financial evidence. Overlay must never overwrite the original FHS financial-health star or publish raw vendor details. |
| 5 | `tests/market-calendar-r43-five-issuer-coverage.test.mjs` | `1ebc01a80b957bd47a4554f709785b3fe457be56` | 3,217 | Freezes ensemble coefficients and verifies issuer-level deduplication across share classes and source IDs, while allowing reviewed names such as BRK, ARM, ANET, SHOP and DE into scoring without auto-assigning the maximum importance tier. | Security rows must collapse by issuer identity before denominator/ranking. Inclusion in the universe does not confer automatic top-tier status. |
| 6 | `tests/market-calendar-r43-manual-publish.test.mjs` | `a11e1d6e6961ef482602f1d1df34b2b024184702` | 12,692 | Manual publisher writes only one compact R43 D1 output with readback/idempotency. It blocks missing rights, local source SHA mismatch, blocked public reader, incomplete universe, unreviewed dynamic denominators, invalid 21-session roster and unverified precomputed relative-volume source before publication. | Publisher requires approved private source and exact roster/hash attestation; it must not touch the separate FHS key or publish from benchmark-only/incomplete evidence. |
| 7 | `tests/market-calendar-r43-reviewed-exceptions.test.mjs` | `a951f348e9af10d05efdbc53df05d15f1ab97f6e` | 3,867 | Applies five reviewed exceptions within a fixed 5% quota without changing base ranks or scores; rejects absent tickers, modified quotas/reasons and cases where the universe is too small. | Exception rules are additive, fixed and auditable. They cannot create missing entities, alter base scores/ranks or exceed the eligible-universe quota. |
| 8 | `tests/market-calendar-r44-d1-readback.test.mjs` | `c8dbf24c0d6003a46b7eedc13307aa20e56fc905` | 1,621 | Confirms a matching R44 D1 row only when both stored timestamp and exact local-body SHA match. Distinguishes same-time altered body, newer remote row, missing row, invalid timestamp and unrelated feed key. | Timestamp alone is insufficient publication proof. Preserve a newer remote row but do not mislabel it as the exact local publication; other feed keys remain untouched. |

## Cross-file conclusions and reuse boundaries

1. **Annual derived input preparation is a controlled offline pipeline.** Preflight, explicit write confirmation, reviewer rights, fixed source hashes, 21-session coverage and readback are separate requirements. Failed invocation cleanup must be limited to its own newly created artifact.
2. **Private annual model inputs must remain separate from public output.** Preserve complete issuer coverage, fractional volume and corporate-action adjustments; never fall back to provider calls or incomplete history.
3. **Financial health and market importance are different product concepts.** A historical market-ranking model cannot supply current earnings grades; display overlays must be additive and narrowly scoped.
4. **Issuer identity, not ticker-row count, determines coverage and quota.** Collapse share classes and source aliases before ranking; reviewed exceptions alter selection only within a fixed quota and never alter original scores/ranks.
5. **Public compact outputs must be minimal and independently keyed.** Publish only reviewed identifier projections; keep raw price/volume/provider and financial-health data private; read back the exact key and body.
6. **Publication eligibility requires source and denominator attestation.** Rights review, local source SHA, full universe, roster chronology and relative-volume evidence must be confirmed before any D1 operation.
7. **Exact readback proof requires both timestamp and body digest.** A newer or same-time-different remote row is not a match and must be preserved, not overwritten or misrepresented.

These are reusable contracts observed in test sources. No annual input was generated, no D1 publisher was run, no provider request was made, no database or PC was accessed, and no public output was changed during this batch.

## Accounting and resume

- Previous cumulative count: **1,023 / 3,485 = 29.35%** (correct rounded result; previous Batch223 ledger percentage 29.36% was 0.01 percentage point high), Controller 292 / Product 731.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path matches against #6869's 226 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,031 / 3,485 = 29.58%**.
- New totals: Controller **292** / Product **739**; remaining **2,454**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch224 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch225**. Preserve B75–224 source/ledger pins and exclude every previously indexed or mentioned path.
