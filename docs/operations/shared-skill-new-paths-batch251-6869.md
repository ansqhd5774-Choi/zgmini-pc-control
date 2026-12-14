# #6869 Shared skill survey — Batch251

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch250 commit: `7bf814b6f5a059e1274fc105dd10f92d1a37b7a1`.
- Previous Batch250 ledger blob: `d3121877fce1c13d459484f1395f37f13003713e`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Product recursive tree: 3,057 entries; `truncated=false`.
- Previous cumulative count: 1,239 / 3,485 = 35.55%, Controller 292 / Product 947.
- Eight complete Product test-contract files were inspected. Each was fetched twice at the fixed Product source commit; repeated Blob SHA values matched 8/8 and matched the pinned recursive tree SHA 8/8.
- Static source/test-contract review only. No tests/scripts, PC access, provider requests, database/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited historical survey population of 3,485, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch250 ledger; exact Blob SHA: `d3121877fce1c13d459484f1395f37f13003713e`.
- Confirmed dedicated control branch HEAD: `7bf814b6f5a059e1274fc105dd10f92d1a37b7a1`.
- Re-fetched B75 Product baseline (124 paths) and B76–B164 consolidated index, Blob SHA `88bf0d514330f701bf518785629468a825225d48`.
- Re-fetched all 253 #6869 issue comments and Batch246–250 delta ledgers. All eight selected exact paths have zero matches in comments and inspected delta ledgers.
- The eight selected paths are absent from B75 Product baseline and B76–B164 consolidated index.
- Product recursive tree at the fixed source commit is complete (`truncated=false)); all eight selected paths exist in the pinned tree.
- Exact-path duplicates against B75 baseline, B76–B164 consolidated index, issue comments and Batch246–250 delta ledgers: 0.
- Two-fetch source Blob SHA verification: 8/8; pinned recursive tree SHA verification: 8/8; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-r10-marketparquet-input.test.mjs` | `b2062101f1e0d0bbcfb6508b30b56c47ff01846a` | 3,374 | Builds one-year MarketParquet quality rows over exactly 200 verified exchange sessions and PIT members. Participation counts only strict close-above-200-session-average; a value equal to the average is not above. At least 98% valid member coverage permits a row; 97% remains null. Missing price, invalid/nonpositive prices, gaps/duplicate dates/universe members are explicit failures. Quarantine keeps the original member denominator; a closure/future price cannot alter the result. | Reusable deterministic breadth/quality denominator and session-window contract. Never shorten 200 sessions, fill missing data, count equality as above, shrink denominator for quarantines or allow future prices into the historical observation. A qualifying quality row alone does not authorize release. |
| 2 | `tests/asset-r10-release-cli-r1.test.mjs` | `254a6296ce3a62caadfb3fc8344315e1e5ef8d0c` | 1,389 | Tests explicit R10 CLI marker recognition across Windows drive aliases, plain import non-execution without marker, legacy Writer junction/realpath entry recognition, and rejection of unrelated imported modules. | Reusable cross-platform CLI entrypoint detection. Keep CLI invocation distinct from module import; canonical path/realpath and explicit marker are part of the contract. This is entrypoint recognition, not approval to run the release. |
| 3 | `tests/asset-r10-release-gate.test.mjs` | `146e46b08959861254ea555a04f566b419ce2688` | 2,334 | Dry-run publication gate validates the composite score and every weighted indicator, exact readiness, finite 0–100 values, rights status, look-ahead state and weighted total parity. Genuine zero is accepted; null is not coerced to zero. Missing breadth, mismatched total and out-of-range components block. A separately labelled user-approved current-vintage/unverified path can pass only with its explicit policy/history/notes preserved; it is not relabelled as PIT. Result is sent=false with zero requests/writes. | Reusable non-sending publication preflight. Keep rights and time validity as separate gates; preserve unverified/current-vintage labels. PASS means dry-run validation only, not remote publication, and must never erase source caveats. |
| 4 | `tests/company-directory-publication.test.mjs` | `ca54f7c676617d8207425646a101d925d1d5c519` | 3,833 | Builds a public company-directory projection from exact issuer-keyed stored submissions and publishes only identities included in an explicit approved scope. Empty scope yields no write; identical scope is a no-op; adding an approved issuer updates the bounded directory. Missing prior issuer readback preserves the existing directory; ambiguous ticker/CIK scope and malformed remote row preserve existing remote state. A SUBMITTING ledger is written before remote mutation; uncertain writes are not replayed, while exact committed content can be verified by readback. | Reusable approved-subset publication with pre-write ledger and readback resolution. Do not infer approval from stored submissions or publish an entire discovered universe. Uncertainty preserves SUBMITTING; no blind retry or removal from incomplete evidence. |
| 5 | `tests/company-directory-publication-store.test.mjs` | `4e7d7e5df52e655992279317fadfce3df02809e6` | 4,051 | Persists local company-directory publication ledger across adapter restarts. Optimistic concurrent ledger edits fail with LEDGER_CHANGED; wrong key scope and hardlink ledger are rejected. No-approved-scope call has no filesystem effects. Failed pending-ledger save prevents D1 mutation; an unknown remote write stays SUBMITTING until exact remote body/timestamp readback matches, then is reconciled VERIFIED without another write. | Reusable local durable ledger + concurrency guard + remote reconciliation. The pending receipt must be durable before remote write. A later retry must not write again until readback resolves the original outcome. |
| 6 | `tests/d05-final-score-output-events-r1.test.mjs` | `3d7c853143a41f7f9fcad1fa093996c08d2b38a6` | 5,790 | Captures only final READY market overall/domain, sector score and theme score events with explicit calculation clock, as-of date, phase and methodology version. Excludes raw indicators, source histories and reconstructed sector curves. Preserves genuine zero and 100; rejects partial/null/negative/overflow/nonnumeric scores, duplicate IDs, invalid dates and raw metadata injection. Identical replays deduplicate; same-clock changed values conflict. Intraday calculations remain separate, while daily view selects latest real calculation in KST and respects requested date window. | Reusable event-sourced final-score history. Do not convert input indicators/history into output scores, invent missing days, merge conflicting same-clock values or conflate source as-of date with KST calculation date. |
| 7 | `tests/d05-private-theme-final-events-r1.test.mjs` | `508e7d54c462989c14d156aee98d04ff8dfcd4eb` | 6,907 | Creates a private local final-theme event only from a verified private stored-body receipt, exact source/registry hashes, confirmed date and actual calculation clock. Stores only final scores, excluding theme history and sensitive indicator/input data. Replays of an exact calculation are idempotent; separate calculation clocks from the same source can create separate events; daily projection chooses latest event. Zero score stays zero. Tampered source/output, conflicting same-clock values, future events and invalid ranges fail readback. | Reusable private-final-output evidence capture and immutable local readback. A private local event is not public publication or D1 evidence. Preserve sensitive raw/theme history outside event body and require exact source/registry/clock binding. |
| 8 | `tests/market-calculation-evidence-hook-r1.test.mjs` | `4fb34d64e0c3bd6a736145ef59135abf0cfc4966` | 5,155 | Tests an opt-in market calculation evidence callback layered after the original stored-input reader. Default calculation issues zero extra provenance queries. Opt-in verifies seven selected source batches at the exact calculation timestamp and emits aggregate source evidence only, without raw observations. Unmatched source becomes UNPROVEN; callback failure cannot change a valid score. Original reader failure propagates and produces no false calculation/evidence event. | Reusable shadow-only evidence hook that must be observational and non-invasive. Seven selected batches are not complete D05 input lineage or effective-use proof; evidence callback must never disable/alter the original calculation, and no raw source bodies should be copied into the event. |

## Cross-file conclusions and reuse boundaries

1. **Quality windows and release gates are separate.** MarketParquet first validates full 200-session prices, PIT denominator and 98% coverage; R10 release preflight then checks composite/domain completeness, weighted parity, rights and time labels. Passing one layer does not satisfy the other.
2. **CLI recognition is not execution authority.** Cross-drive/junction path support prevents a legacy Writer from missing the intended entrypoint, but must remain isolated from import side effects and explicit release approval.
3. **Company directory publication is a recoverable state machine.** Approval scope, issuer-keyed stored evidence, a durable SUBMITTING ledger, remote timestamp guards and exact readback must all align. Unknown writes retain pending state and are reconciled, never blindly replayed.
4. **Final-score history is built from actual outputs only.** Each event records a real calculation clock, source as-of date, phase and methodology; intraday events are retained and daily display is a derived latest-event view. Raw inputs, reconstructed history and same-clock conflicts are excluded.
5. **Private and public evidence have different trust boundaries.** A verified local private-theme event may support a private history, but it does not establish public D1 publication. Hashes and readback prove local immutability, not public availability.
6. **Calculation provenance hooks must not affect scoring.** Optional evidence collection binds selected input receipts to the calculation timestamp and emits sanitized aggregates. Missing selected inputs remain UNPROVEN; reporting failures cannot modify the original score, and seven-batch selection is not complete source lineage.

These are static test-source contracts. No R10 quality calculation or release was run, no CLI release was invoked, no company directory was published, no D05 final-score event was created, no private theme receipt was written/read, and no market calculation or provenance callback was executed in this batch.

## Accounting and resume

- Previous cumulative count: **1,239 / 3,485 = 35.55%**, Controller 292 / Product 947.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8 and pinned tree SHA matches 8/8. Partial reads: 0; unresolved selected paths: 0.
- Exact-path matches against B75 Product baseline: **0**.
- Exact-path matches against B76–B164 consolidated index: **0**.
- Exact-path matches against all 253 returned #6869 issue comments: **0**.
- Exact-path matches against Batch246–250 delta ledgers: **0**.
- New cumulative completed count: **1,247 / 3,485 = 35.78%**.
- New totals: Controller **292** / Product **955**; remaining **2,238**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch251 is static evidence only. No tests/scripts, provider requests, PC access, DB/D1/API operations, production edits, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch252**. Preserve B75–251 source/ledger pins and exclude every previously indexed or mentioned path.
