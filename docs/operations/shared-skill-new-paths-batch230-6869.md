# #6869 Shared skill survey — Batch230

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch229 commit: `5a52cb2b599060aedc71114ef2f3068f3fcaa2d3`.
- Previous Batch229 ledger blob: `b7c741ecb92c8de07e42e9655bbd9e1d37007772`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,071 / 3,485 = 30.73%, Controller 292 / Product 779.
- Eight complete Product test-contract files were inspected. Each was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8 and agreed with the pinned tree.
- Static source/test-contract analysis only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch229 ledger blob `b7c741ecb92c8de07e42e9655bbd9e1d37007772`; control branch HEAD before Batch230: `5a52cb2b599060aedc71114ef2f3068f3fcaa2d3`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`. Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 232 #6869 issue comments. Selected exact-path comparisons against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries; recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated index and all 232 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial or failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/theme-etf-provisional-r158.test.mjs` | `3cf53c142d927b25b9c9161037fb51aa1ce12f9e` | 5,829 | Reads licensed two-day provisional score output without mutating the original 252 confirmed days. Requires explicit publication, upstream commercial-rights and derived-license authorization, valid source dates and aligned seven-theme scores; missing or unapproved provisional data falls back to the exact confirmed response. Incomplete appended points are rejected. | Provisional extension must remain separate from confirmed history and be bounded to the approved two-day interval. Never synthesize missing scores or rewrite confirmed observations. |
| 2 | `tests/theme-etf-rolling-r178.test.mjs` | `c47b37b8811375d8d8d495b0a71eccbeb73a95bd` | 7,014 | Accepts only confirmed GMH-primary rolling input, an unchanged immutable seed, verified rights/provenance, no more than two provisional dates, and source-request freshness. Rejects old mixed-provider evidence, corrupt nested scores, stale source requests and publication timestamps that disguise stale data. | Publication time cannot refresh stale source evidence. Preserve source priority, seed hash and provisional date caps; optional rolling overlay fails closed without blocking its base read. |
| 3 | `tests/theme-gmh-seven-manual-backfill.test.mjs` | `8914e83a60b28bf2d20b686ebb7f4d52d486a3e3` | 5,516 | Provides manual-only paginated one-hour GMH retrieval with a fixed official host/path, GET-only/no-redirect behavior, bounded source pages and cursor-cycle detection. Retains every returned bar, records 404/transport failure without retry, and does not equate all 14 source batches with a scored 252-day result. | Manual backfill must not create schedules or automatic retries. Provider pages complete is distinct from validated score readiness; cyclic cursor or incomplete pages remain explicit. |
| 4 | `tests/theme-gmh-seven-pc-parity-r1.test.mjs` | `83002f7221b6329d46749ca12c399439467c6826` | 7,515 | Reconciles a local manifest, checkpoint and 14 source pages into exact seven-theme × 252-point private parity (1,764 points), with immutable private storage. Rejects tampered pages, incomplete checkpoints, wrong provenance, unsafe paths and untrusted price fields; performs zero provider/DB/D1/public/scheduler writes. | Local parity does not prove source rights or publication authority. Require manifest/checkpoint SHA and every raw-page digest; do not regenerate missing windows or promote private output. |
| 5 | `tests/theme-gmh-seven-private-bridge.test.mjs` | `ccfdf2bc7702385915c26ad9e13362f657688da6` | 6,905 | Computes seven private 252-day scores from the approved 14-symbol GMH source set with 628 common sessions, verifies source provenance and price quality, and rejects missing history/SPY, wrong hashes, conflicting overlaps and unusable bars. Result explicitly remains research-ready/private with zero provider, DB, D1 or public writes. | Preserve source-only GMH provenance and skip unusable/gap bars without manufacturing values. Private research readiness is not license verification or publication permission. |
| 6 | `tests/theme-gmh-seven-saved-input-r1.test.mjs` | `c77fa80135056d568629f421aba2059682cd5e5e` | 7,740 | Computes private 7×252 scores only from 14 stored SHA-bound pages and matching manifest/checkpoint. Requires all request receipts to be bound to raw hashes and nonfuture, valid timestamps; rejects page drift, path redirection, incomplete checkpoints and a new provider dependency. Zero provider/D1/scheduler writes. | A saved-input calculation is reproducible only when page bytes, manifest, checkpoint and request-time receipts reconcile exactly. Current wall clock cannot substitute for source request time. |
| 7 | `tests/theme-space-satellite-auth-r31.test.mjs` | `4fb62ceaefd448b71b32ba89665c721831459f06` | 3,476 | Obtains the existing D1 credential only after verifying the exact approved seven-theme source identity and pinned core SHA. Stops on unknown source/core drift before credential access and classifies existing credential failure without exposing the token. | Credential retrieval is downstream of source authorization. Do not probe D1 or read credentials for an unknown or changed source; never log or return token material. |
| 8 | `tests/theme-space-satellite-publish-r29.test.mjs` | `68e9085f539811fdaa5e6d30fe7100d426ba8e69` | 5,499 | Validates a private data-center/space candidate and publishes only derived output on explicit `--publish` opt-in, with CAS, exact readback and public API verification. Missing actual history blocks publication; 105 scored observations in a 252-date series may retain null gaps rather than fabricated values. | Private candidate generation cannot touch D1/public endpoints. Publication must use verified source and exact key; sparse history is explicit, and unobserved dates remain null. |

## Cross-file conclusions and reuse boundaries

1. **Confirmed and provisional ETF history are separate timelines.** Keep the original 252 confirmed observations immutable; permit only licensed, rights-approved, date-aligned provisional extensions within the explicit short window.
2. **Rolling public output is anchored to source-request time and immutable seed identity.** Fresh D1 storage/publication timestamps cannot disguise stale or mixed-provider source evidence; reject altered seed, rights or nested scores.
3. **Manual source backfill, source-page completeness and model readiness are distinct states.** Use bounded GET-only pagination, record failed requests without blind retries, detect cyclic cursors and never treat 14 retrieved pages as a scored historical series by themselves.
4. **Private GMH parity requires full byte-level lineage.** Verify all 14 raw page SHAs, manifest/checkpoint identities, 628 shared sessions and 1,764 output points; keep result private and do not infer source licensing/publication permission.
5. **Saved-source computations must be reproducible without a new provider request.** Bind every source request receipt to stored raw bytes and a valid source-request timestamp; reject drift, future receipts, redirected paths and incomplete checkpoints.
6. **Credential access is gated by approved source identity.** Confirm the pinned source/core before accessing the existing D1 credential; unknown or drifted sources must fail before credential retrieval.
7. **Public publication is a separate explicit authority.** Verify source rights, actual history, CAS and exact readback; preserve missing sessions as null, and do not let private preparation access public D1.

These are reusable contracts observed in test sources. No GMH backfill, private score computation, D1 credential retrieval, public publication, scheduled-task change, database/provider call or PC access was performed in this batch.

## Accounting and resume

- Previous cumulative count: **1,071 / 3,485 = 30.73%**, Controller 292 / Product 779.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path matches against #6869's 232 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,079 / 3,485 = 30.96%**.
- New totals: Controller **292** / Product **787**; remaining **2,406**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch230 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, public publication, installation, workflow or schedule/configuration changes.
- Next: **Batch231**. Preserve B75–230 source/ledger pins and exclude every previously indexed or mentioned path.
