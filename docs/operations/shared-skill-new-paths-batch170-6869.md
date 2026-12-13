# #6869 Batch170 scoring and adapters
Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Tree not truncated. 14 candidates, B75 index + B76–169 ledgers 95/95 checked, one duplicate employment-r54-calculation-event.mjs, zero errors. 13 new full bodies:
- lib/market-score/breadth-b1-r3-history-score-r4.mjs 66335fe62face64a3d399dce8606bb6b97606f93 — retired provider guard; not active reuse.
- lib/market-score/breadth-r2-input-adapter.mjs def821a99b1b05487f9b87f2d150ca35c6257852 — BEA/SEC/CFTC normalization, matching, alignment; quarter duplicates/gaps, CIK format and calendar checks candidates.
- lib/market-score/breadth-r2-stored-score-r2.mjs e2504b559593789399716095b6deb19b8c987d08 — parallel stored-only reads, missing state, zero provider requests; content hash absent.
- lib/market-score/composite-chart-provenance-r4.mjs be98ecccc8ead84e0b973a7b9305ccb0c2336c97 — display provenance and exact current version binding; prefix-only classification.
- lib/market-score/composite-day-delta.mjs 53cc101598c610a23d3e0d19c7d3065f1fbc936d — rounded display delta, period baseline.
- lib/market-score/composite-display-sensitivity-r1.mjs 5079d73ce094e6b19c79b303105308be2549aba9 — bounded display-only amplification.
- lib/market-score/composite-model-r1.mjs 8b7a4ccd38c7cc2f675f72b810c9ea6949731715 — fixed weights, complete coverage, no reweighting, as-of trend; invalid READY status and duplicate domain identity candidates.
- lib/market-score/composite-observed-display-r1.mjs 358df92d5fceb614bddf8dff9a9f67e7e2be0873 — actual archive overlay, cutoff, sampling, no interpolation; permissive timestamps and duplicate points candidates.
- lib/market-score/domain-adapter-r1.mjs 3f14e7e0153d277c4d3e215d8d1c781f7bc8f9b1 — explicit public projection, release/observation separation, gap markers; invalid score can retain READY.
- lib/market-score/growth-r2-score-r1.mjs 444b3d86158255a49343d2381eb05987830fe0e5 — PIT vintage selection, freshness, expanding percentile, versioned input hash; lexical timestamp comparison and hash omits historical values used for scoring.
- lib/market-score/score-arrow.mjs 7b63a38af23940205247c39e02e47ab5c5c08e37 — monotonic event state, method comparability, TTL and cleanup.
- lib/market-score/score-motion.mjs 24249bee500734ce16fc6df682df348b3e82ee51 — rounded change direction; no range check.
- lib/market-score/theme-etf-provisional-score.mjs ad213f3f01f047a4909a3c7c99a82d76bee27af8 — offline candidate, full symbol alignment, baseline recomputation, publication denial; calendar/session continuity and source time ordering candidates.
Static findings only, no runtime tests or production changes. #7109 untouched.
Cumulative 554/3485=15.90%, Controller 292/product 262, remaining 2931. Next survey remaining market-score storage/pipeline/history helpers.
