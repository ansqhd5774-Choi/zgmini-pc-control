# #6869 Shared skill survey — Batch199

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch198. Ledger blob `7dcc283e940aa949b5c87c9df4f32fb26cd01dca`; cumulative 823/3,485 (23.59%), Controller 292 / Product 531.
- Static source/test review only. No tests, scripts, browser harness or live providers were run; no DB/API requests, local PC access, source mutation, publication, installation or schedule/configuration changes occurred. Descriptions below are code/test contracts, not test-run evidence.

## Index/checkpoint and prior-path reconciliation

- Re-fetched B75 Product baseline index blob `48222b8b519b559721101a99e4bd7ea01f05a78c`, B76–164 consolidated index blob `88bf0d514330f701bf518785629468a825225d48`, and checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Checkpoint remains COMPLETE with 85 completed records; `indexBlobSha` matches the B76–164 consolidated index.
- Canonical index/checkpoint implementation remains PR #7129 (closed/merged=true) stacked onto `codex/shared-skill-library-20261212`; #7109 remains a closed duplicate draft (merged=false).
- B165–198 delta ledgers were fetched and scanned in bounded groups for all final candidate paths. Exact-path duplicate matches: 0.
- B75 baseline and B76–164 consolidated index were also checked; exact-path matches: 0.
- No previously credited path is counted again.

## Full-source review register

All eight files were fetched from Product commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; the returned Blob SHA was used to fetch each full blob a second time.

| # | Path | Blob SHA | Verified behavior / reusable contract | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | tests/earnings-bea-unit-site-provenance-r1.test.mjs | 616874d4889a0c5f0a89fe248164ad36ae10542f | Confirms official BEA JSON source links are provenance-bound on desktop and mobile help; native BEA non-endorsement disclosure remains while FRED notice is retained; source archive time and D1 publication time are separate KST labels; five-quarter spark geometry uses the true first source value and final plotted marker. | Help attribution is not proof of archive completeness. Keep the native source, intermediary FRED notice, source archive time and publication time semantically distinct; a visual spark must not omit or substitute its first actual point. |
| 2 | tests/earnings-r5-cfo-survey-local-import.test.mjs | 14ab809b869f5bb74673bd4dc37fe2a0c123dea9 | CFO survey local import is explicitly production-inert; Richmond official HTML parser selects published means, not medians; wrong quarter/target year/ambiguous revenue rows fail closed; append-only release documents preserve historical versions and exact replay is NOOP; hash-addressed raw and PIT JSON evidence are imported without network or DB; non-Richmond URL rejected before admission; source inspection asserts no live fetch, database write or publication path. | This is a local import/research candidate only, not the active E1-R5 public score path. Preserve source allowlist, raw hash, release/version immutability and production-inert behavior. The file is a test of an importer contract; no import was executed. |
| 3 | tests/release-calendar-fomc-annual.test.mjs | 8ddbb3610ee16e2db6f6cb80466464e3aa49ee77 | Parses exactly eight official Fed meeting dates per annual section without assuming an unknown decision clock; distinguishes a strategy-only October event from an actual rate decision; rejects unpublished/incomplete years instead of synthesizing dates; existing writer retains all eight 2027 events when a source fails; client accepts only official FOMC source and preserves KST snapshot time/importance; historical monthly collection is bounded, persisted and replayable, and failed months yield to later months during cooldown. | This test covers writer/store paths that can persist calendar data and therefore was not run. Keep strategy-only events distinct from rate decisions, preserve prior official events on source failure, and do not infer an exact announcement time absent source evidence. |
| 4 | tests/release-calendar-treasury-local-failure-code-r1.test.mjs | ce4804102cf3dcec6ce17fd494c87ec94b83722c | Treasury HTTP failure gets a bounded PC-local failure code without changing public source output; malformed XML maps to a known parser code without leaking raw XML; unexpected exception text/secrets are suppressed; success produces exactly two observed events and no diagnostic; a later successful official attempt clears the prior failure code; private diagnostic cache is scoped to the exact attempt timestamp. | Failure diagnostics are attempt-specific and private. Never expose raw XML, exception text or credentials, or let a cached failure from an earlier attempt describe a later successful one. Do not mutate public calendar output merely to report a failed local collection. |
| 5 | tests/market-score-breadth-b1-r3-freshness-audit.test.mjs | 668bc4891845c1df091e395a89ec0523f42777ce | Validates selected/stored US breadth session using ET completed-session rules; pre-close unfinished session is not called stale; post-close session becomes due; weekends/holidays do not create phantom sessions; invalid/future selected date or completed timestamp fails closed; covers Thanksgiving/Christmas early closes, EDT/DST and regular 16:15 ET cutoff; freshness exposes explicit UTC evaluation time and selected/stored aliases. | Keep exchange-session calendar, ET close and early-close overrides together. A wall-clock date is not a completed market session. Invalid selected date must not be labeled fresh; freshness audit must retain its evaluation timestamp and selected-vs-stored distinction. |
| 6 | tests/market-reader-direct-selection-r1.test.mjs | 99bd644becc6e0cd7a537b55b96dfab694978601 | Default validated Reader preserves original SQL, selected payload and return shape; opt-in witness identifies the exact selected valid batch key rather than a rejected newer row; observer/callback failure cannot change calculation or suppress selection; optional witness is passed to seven store reads only when requested; TTL inclusion is separately reported without changing calculation; callback failure does not leak business data. | Witness is optional observability, not an input selector or scoring dependency. Preserve default SQL/output exactly and never let instrumentation failures change selected data. Only report freshness for the actually selected batch. |
| 7 | tests/inflation-chart-extrema-r1.test.mjs | 4029d949a3d322006683ffac1f934d44f5a8a19a | Inflation 1Y detail uses the same extrema overlay as the US dashboard; extrema are calculated only from displayed, dated, finite score points and tie behavior selects the latest tied point; label legibility is adjusted without altering shared extrema-label semantics. | Extrema are a presentation derivative of already-filtered displayed points, not an independent data source. Future, null, non-finite or undisplayed observations must not affect high/low labels. Shared renderer labels must keep consistent semantics. |
| 8 | tests/dashboard-chart-chunks-r9.test.mjs | 17291a78552f5bd41778834c1e2ad7b2d6db9dcf | Static import-graph test resolves local module imports and asserts anonymous dashboard graph excludes Recharts and split renderers, protecting deferred/chunked UI loading. | This is a static dependency-graph assertion, not a browser runtime or visual test. Keep heavy chart dependencies out of the anonymous initial graph; any future import change should update the explicit allow/deny contract rather than silently loading the whole chart stack. |

## Cross-file conclusions and reuse boundaries

1. **Source provenance and publication time are independent clocks.** BEA archive acquisition, D1 publication, FOMC event time and KST display snapshot must retain separate semantics.
2. **Research import remains isolated from production scoring.** CFO local import requires a source allowlist, hash-addressed bytes, append-only release history and no network/DB/publication path.
3. **Official calendar recovery must never invent events or clocks.** FOMC annual sections and Treasury failures require official identity, known failure classification, attempt-specific private diagnostics and preservation of last-good public output.
4. **Market freshness follows completed trading sessions, not dates on a wall clock.** ET close, holiday, early close and DST rules determine whether a session is complete.
5. **Observability must not mutate calculation.** Optional Reader witness reports exact selected batch and TTL but cannot change SQL, chosen payload, return shape or score.
6. **Chart overlays and extrema are derived display geometry.** They use only already-verified finite dated points and must not become source evidence.
7. **Deferred loading is an import-graph boundary.** Static chunk checks are not browser proof; heavy chart libraries remain excluded from the anonymous initial graph.
8. No runtime issue was reproduced and no tests or browser harnesses were executed. Findings are static source/test-contract observations only.

## Accounting and resume

- Previous cumulative completed count reused: **823 / 3,485 = 23.59%**, Controller 292 / Product 531.
- New full-source reviews: **8** Product paths; exact-path matches in B75 Product baseline, B76–164 consolidated index and B165–198 delta ledgers: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **831 / 3,485 = 23.84%**.
- New totals: Controller **292** / Product **539**; remaining **2,654**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch199 is static evidence only. No tests/browser harnesses/source scripts/DB/provider/publication/operating changes.
- Next: **Batch200**. Preserve B75–199 source and ledger pins; exclude all previously reviewed paths; reuse the existing checkpoint/index and select only new Product source candidates.
