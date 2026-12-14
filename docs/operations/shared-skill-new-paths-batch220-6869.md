# #6869 Shared skill survey — Batch220

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch219 commit: `4462f9a43f1cc9d976b9ea59ac1f66d50b6a76da`.
- Previous Batch219 ledger blob: `c37219ebbf3d9b9c374fd68894986ffb0509e046`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 991 / 3,485 (28.44%), Controller 292 / Product 699.
- Eight Product test-contract files were read in full from the pinned Product commit. Every selected file was fetched twice; the second Blob SHA matched the first.
- Static source/test-contract review only. No tests or scripts were executed; no provider/API/database calls, PC access, production source changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch219 ledger blob `c37219ebbf3d9b9c374fd68894986ffb0509e046`; branch HEAD before Batch220: `4462f9a43f1cc9d976b9ea59ac1f66d50b6a76da`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths; consolidated index blob `88bf0d514330f701bf518785629468a825225d48`; checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Fetched all 222 #6869 issue comments. Selected path exact-match comparison against the comment bodies: 0.
- Product tree pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`, recursive tree 3,057 entries, `truncated=false`.
- All eight selected paths exist in the pinned tree and are absent from the B75 Product baseline, B76–B164 consolidated index and all returned issue-comment paths. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matching; partial or failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/cnn-observed-history-r1.test.mjs` | `7895c1422628f5fdea58a5ae315f5894939eec23` | 9,607 | Merges verified CNN observations into bounded intraday observations and daily first/last/low/high ranges; preserves closing history, deduplicates repeated samples, rejects future/regressing/invalid observations and ensures the US 1D view uses real observed timestamps without adding a Korea period. | Never fabricate missing 15-minute samples or rewrite closing history. Recent intraday detail expiry must not erase retained daily extrema; PC check time is not CNN observation time. |
| 2 | `tests/community-chat-boundary-r1.test.mjs` | `00d138fff2649d49464a3df6a3c23a0e66dced68` | 3,920 | Routes only three exact community-chat paths around the financial API handler; requires a dedicated chat DB; validates origin, Turnstile token/hostname and rate limits; admin moderation requires a distinct bearer secret. | Missing chat binding fails closed for read/write; legacy financial DB must never be used as fallback. Anonymous post limits and moderator authentication are separate controls. |
| 3 | `tests/company-security-identity.test.mjs` | `99603afad4edfbbe98c735240991c1ba77f7c049` | 2,299 | Resolves normalized ticker/exchange/CIK identities; treats share classes as one issuer but distinct securities; preserves symbol aliases; scopes conflicts by exchange; returns MISSING/AMBIGUOUS/INVALID rather than guessing; validates snapshot dates and schema. | Issuer identity and security identity must remain distinct. A ticker alone is not sufficient when the same symbol resolves differently by exchange or issuer. |
| 4 | `tests/company-stored-filing-source.test.mjs` | `3d84761dfbae60eed31c429834a0feb4209021b4` | 2,802 | Reads a retained company-submissions index and supplemental files with deterministic identity resolution; preserves base issuer coverage; rejects duplicate security with different CIK and records conflicting fiscal metadata instead of overwriting. Missing supplemental files do not block unrelated issuers. | Supplemental evidence extends, not replaces, the retained baseline. Fiscal-year metadata disagreement is a separate calendar conflict, not a reason to silently choose one value. |
| 5 | `tests/company-submissions-initial-intake.test.mjs` | `ba4c9f8023f23c4c350e91baa08283e89d366f58` | 3,872 | Generalizes initial filing intake to approved company identities with per-issuer files/claims; preserves legacy IONQ files; requires SEC shared guard and validated identity before fetch; wrong issuer responses remain uncommitted and consumed attempts are not replayed; concurrent claims permit one logical request. | Identity validation and shared quota guard precede provider dispatch. Invalid or wrong-issuer data cannot be stored; a consumed attempt must be reconciled, not automatically repeated. |
| 6 | `tests/company-submissions-publication-store.test.mjs` | `3c477606085d8c27234c2726d281a7107a04b434` | 5,248 | Reads exact raw filing source and hashes it; writes a durable pending publication ledger before the mock D1 mutation; requires exact source digest and read-before-write ledger state; preserves source on errors; uncertain writes remain SUBMITTING and reconcile from exact readback without replay; rejects hard-linked files. | Readback is the only safe resolution for unknown write outcomes. Mutation of source invalidates prior digest; never overwrite changed or unsafe ledger/source files. |
| 7 | `tests/company-universe-intake-research.test.mjs` | `6285a8ce0de9d57fd1f1d9f733aec6835170d1aa` | 3,691 | Captures Nasdaq and other exchange directories independently, then joins SEC mapping only with the shared SEC guard enabled; reuses verified snapshots, does not repeat a consumed invalid-response attempt, and dry-run performs no network or file write. | Provider-call budget and shared guard must be explicit. Snapshot reuse is valid only for verified inputs; missing guard or invalid response must not trigger an implicit retry. |
| 8 | `tests/composite-archive-lineage-link-r1.test.mjs` | `9c3854fb2728bb2fa75b7011ac77ac95677474d8` | 6,918 | Links selected seven-batch market input evidence to a locally stored composite archive only after exact score/date/calculation-time/signature and seven verified source digests match. Unchanged/failed/missing archives, stale rows, timestamp mismatch, duplicate event time, unsupported version and reader failures fail closed. | A successful calculation is not proof of archive persistence or effective use. Only readback-confirmed exact events can link; no synthetic event or write/retry is permitted by the read-only linker. |

## Cross-file conclusions and reuse boundaries

1. **Observed time-series integrity:** distinguish real intraday observations, daily extrema and closing history; preserve observation timestamps, reject regressions and avoid synthetic samples.
2. **Separate application/security boundaries:** community chat must use exact route matching, dedicated storage and its own origin/Turnstile/rate/admin controls; financial API state is not a fallback.
3. **Company identity normalization:** preserve issuer-vs-security keys, exchange-specific ambiguity, aliases and explicit missing states; never guess a CIK from a ticker alone.
4. **Filing intake and publication are separate phases:** verified directory snapshots, shared provider guards, per-issuer claims, durable pending ledgers, exact raw-source hashes and readback reconciliation prevent duplicate or uncertain writes.
5. **Historical supplemental data is additive and conflict-aware:** retain baseline issuer coverage and surface conflicting fiscal calendars rather than silently overriding metadata.
6. **Composite archive lineage needs exact event identity:** link only after independently selected inputs, stored archive readback and exact calculation identity all reconcile. Calculation completion alone is insufficient evidence of publication or effective use.

These are reusable contracts observed in test sources. No test execution, live filing retrieval, production chat/API request, D1 mutation, PC operation or published-state verification is claimed.

## Accounting and resume

- Previous cumulative count: **991 / 3,485 = 28.44%**, Controller 292 / Product 699.
- New full-source reviews: **8 Product paths**; two-fetch Blob SHA matches 8/8. Partial reads 0; unresolved selected paths 0.
- Exact-path matches against #6869's 222 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **999 / 3,485 = 28.67%**.
- New totals: Controller **292** / Product **707**; remaining **2,486**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch220 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch221**. Preserve B75–220 source/ledger pins and exclude every previously indexed or mentioned path.
