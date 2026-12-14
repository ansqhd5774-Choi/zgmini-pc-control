# #6869 Shared skill survey — Batch197

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch196. Ledger blob `4c49c923154dee21ba0e669605879c1d4ed04206`; cumulative 807/3,485 (23.16%), Controller 292 / Product 515.
- Static source/test review only. No tests or source scripts were executed; no provider/API/DB calls, local PC access, source mutation, publication, installation or schedule/configuration changes occurred. Test assertions are code contracts, not execution evidence.

## Index/checkpoint and prior-path reconciliation

- Re-fetched B75 Product baseline index blob `48222b8b519b559721101a99e4bd7ea01f05a78c`, B76–164 consolidated index blob `88bf0d514330f701bf518785629468a825225d48`, and checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Checkpoint remains COMPLETE with 85 completed records; `indexBlobSha` matches the B76–164 consolidated index.
- Canonical index/checkpoint implementation remains PR #7129 (closed/merged=true), stacked onto `codex/shared-skill-library-20261212`. #7109 remains a closed duplicate draft (merged=false).
- B165–196 ledgers were scanned in bounded groups. All eight final paths have zero exact-path matches across the prior delta records.
- B75 baseline and B76–164 consolidated index also have zero exact-path matches for all eight candidates.
- No previously credited source/test path is counted again.

## Full-source review register

All eight files were fetched from Product commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; each returned Blob SHA was then used to re-fetch its full body.

| # | Path | Blob SHA | Verified behavior / reusable contract | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | tests/market-score-employment-r4-history-worker-domain.test.mjs | 671b7a9e6b77b48367aa1990644cb65183121286 | Claims history worker contract selects the oldest missing bounded batch and keeps at most 408 rows; skips providers when 108 complete weeks already exist; geographic lane requires a stored forward anchor; combined worker keeps claims/geography as separate locked lanes with at most two provider requests; failed family lease remains until TTL as a bounded retry throttle; history backfill does not calculate scores or change forward RUN cadence. | History maintenance is not score calculation. Geographic history must not backfill before an actual forward anchor exists. Keep independent family leases, request cap and bounded retry throttling; never use a backfill step to alter forward scoring cadence. |
| 2 | tests/market-score-earnings-e1-r4-stored-runtime.test.mjs | 073f93677fa0d6d96f88401d6ce3a78989f39f39 | E1 stored periods accumulate in the D1 store; R4 score reader is provider-free. Scheduling and collection are kept independent of page reads, with local SQLite fixtures covering persistence/runtime wiring. | A visitor/page read must not trigger SEC/provider collection. The stored-score reader must remain separate from the scheduled ingestion path; tests use in-memory SQLite and static schedule wiring, not production execution proof. |
| 3 | tests/market-calculation-evidence-hook-r1.test.mjs | 4fb34d64e0c3bd6a736145ef59135abf0cfc4966 | Default calculation retains original reader behavior with zero provenance queries; opt-in hook binds seven selected batches to exact calculation timestamp; unmatched batch becomes UNPROVEN without changing result or disabling score; optional reporting callback failure cannot change verified score; original reader failures propagate and cannot produce false calculation evidence; paid breadth hook remains intact in isolated integration. | Evidence hook is opt-in and non-interfering. Do not make provenance reporting a prerequisite for the existing score calculation or change output when its optional callback fails. Timestamp binding must be exact; unmatched evidence remains UNPROVEN rather than guessed. |
| 4 | tests/breadth-v9-one-year-history.test.mjs | 390047cf627c4c69ff85f749647bfe253968e311 | Legacy engine can generate 253 candidate dates from 312 sessions while preserving 60-session formula window; all public projection/publisher tests assert retired-provider contract: candidate projection returns null, publisher rejects INVALID_CANDIDATE, history-only changes cannot publish and missing old dates are never invented. | V9's old one-year history/provider publication path is explicitly retired. Do not treat engine output as permission to reactivate the publisher; preserve null/no-publication boundary and avoid synthetic historic dates. |
| 5 | tests/earnings-projection-observation-r20.test.mjs | 100ec9e26b4d916cef241f7780daab48286f505f | Earnings projection accepts only S6/S11 verified current-vintage source-period metadata; suppresses arbitrary evaluation-anchor series, inconsistent current state and synthetic next release; shows source-specific official S6/S11 dates only before scheduled release and never assigns PPI date to S10; CM-R1 storage projection retains quarterly S6 provenance despite domain asOfDate omission. | Projection metadata must be source-specific, not copied across sibling indicators. Current-vintage status must not be represented as PIT proof. Do not manufacture next-release dates or use evaluation anchors as source observations. |
| 6 | tests/r4-recession-stored-display-42.test.mjs | 10f0874d65736a292d5b0d992aec2dbeed3efc1f | R13 verified display accepts genuine 0/100 but rejects PARTIAL/STALE/failed values, methodology/vintage mismatch and missing PIT marker/asOf; sorts valid historic points and excludes future/malformed/null rows; rejects conflict between end-of-period chart point and current card; removes conflicting duplicate dates; requires independently verified current score before chart; panel performs no provider fetch/calculation; calendar tail remains UNKNOWN/dashed and cannot certify source availability. | Visual projection is downstream of source verification. A dashed expected tail is not a data observation or evidence of availability. Keep card/chart parity, explicit UNKNOWN status and no-provider behavior in UI. |
| 7 | tests/chart-time-window-retention-r1.test.mjs | 625e48e0f77484b718572d40b747b0e7da0f3243 | Defines observed-only chart calendar window and OFFICIAL_GAP retention projection; validates retained flat segments only when domain, constant score, sourceAt and kind match; coordinate inspection never reports retained geometry/null as actual observation; legacy renderer stays default and retention does not suppress real line; calendar axis remains fixed and inferred release coverage is prohibited; predecessor coverage is separate left-edge geometry, not an observation. | Retained segments are visual continuity aids, not fresh observations. Keep explicit provenance and fixed domain; coordinate inspection must not promote retained/null positions to observed data. |
| 8 | tests/r4-economic-growth-stored-display-53.test.mjs | 1fb569fd847837eaad91bc27a38bbc7cd58c3a72 | G16 growth contract requires exact 24 feature identities/order and approved family weights; 24/24 valid published current scores needed for READY; legacy D2 fallback cannot masquerade as G16; a new factor cannot promote other 23; provider ID, freshness, methodology and provenance are verified; missing/future/expired availableAt fails; genuine 0/100 remain numeric; exact weighted total required; chart uses actual dated history, suppresses contradictory same-day points, collapses identical repeats and rejects synthetic asOf/future/history. | G16 is an all-or-partial gate. Preserve exact 24-feature contract and same-method weighted score. Never use a new eligible factor to promote missing siblings or backfill chart points from evaluation date. |

## Cross-file conclusions and reuse boundaries

1. **History collection is independent from forward scoring.** Employment claims/geographic backfill requires bounded batches, actual forward anchor, separate locks and request caps; it does not update the score cadence.
2. **Stored earnings reads must remain provider-free.** E1 collection is scheduled; public R4 score projection consumes already stored periods without triggering provider requests.
3. **Provenance instrumentation must not alter the calculation path.** Optional evidence hook binds exact calculation time and can report UNPROVEN, but callback failure cannot alter verified score output.
4. **Retired breadth providers remain disabled.** V9 candidate history and publisher must remain rejected; an existing implementation artifact is not activation authority.
5. **Projection dates are source-specific and current-vintage unless separately proven PIT.** S6/S11 official dates cannot be borrowed by sibling S10; evaluation/asOf time cannot stand in for source observation.
6. **Chart retention is not data.** Dashed/retained visual continuity remains distinct from actual observed values and must not be used as source freshness or release proof.
7. **Growth G16 requires all 24 approved factors.** Fixed weights, source IDs, provenance and actual observation chronology are mandatory; no missing-factor reweighting or synthetic chart points.
8. No runtime issue was reproduced and no tests were executed. All findings are static source/test-contract observations only.

## Accounting and resume

- Previous cumulative completed count reused: **807 / 3,485 = 23.16%**, Controller 292 / Product 515.
- New full-source reviews: **8** Product paths; exact-path matches in B75 Product baseline, B76–164 consolidated index and B165–196 delta ledgers: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **815 / 3,485 = 23.39%**.
- New totals: Controller **292** / Product **523**; remaining **2,670**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch197 is static evidence only. No tests/source scripts/DB/provider/publication/operating changes.
- Next: **Batch198**. Preserve B75–197 source and ledger pins; exclude all prior-mentioned paths; reuse the existing checkpoint/index and select only new Product source candidates.
