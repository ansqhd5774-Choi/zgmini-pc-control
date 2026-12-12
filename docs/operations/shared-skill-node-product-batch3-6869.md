# #6869 Node.js product module review — batch 3
Pinned product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. 13/13 bodies read; requested paths absent: worker/index.mjs. Static import/export extraction, not full call graph or execution proof.

| Module | Blob | Read | Lines | Exports | Imports |
|---|---|---|---:|---|---|
| scripts/pc-writer/collection-publication-policy.mjs | c618b8ff808f4db97aa77290b4e8e53951af23c1 | true | 58 | currentCollectionReceipt, collectionPublicationPolicy, validDegradedMarket, runCnnMinuteCycle |  |
| scripts/pc-writer/functional-provider-runtime.mjs | 922d99eac5211958332ba604b17e481eb513c4b1 | true | 179 | readProviderTaskScope, matchProviderTaskScope, readConfiguredGmhScope, readFunctionalCollectionEvents, assembleRuntimeProviderEvidence, buildRuntimeProviderEvidence | node:fs, node:path, node:child_process, node:crypto, ../../worker/public-feed-store.mjs, ../../worker/public-display-freshness.mjs, ../../worker/market-collection-jobs.mjs, ../../worker/market-input-validation.mjs, ../../worker/bis-input-policy.mjs, ../../worker/public-feed-input-safety.mjs, node:zlib, ./functional-provider-receipt-join-1980.mjs, ./provider-task-scope-1980.mjs, ./collection-events.mjs, ./functional-provider-stored-proofs.mjs |
| scripts/pc-writer/market-publication-safety.mjs | e63ea8623fe4ca9d301d0c8845cd4c0b4644b4df | true | 2 |  | ../../worker/market-publication-validation.mjs |
| scripts/pc-writer/publication-guard.mjs | 5a408f65ac2bd3412097c8fc7b259a7fac3cb9b5 | true | 55 | affectsPublication, publicationCompatibility, recoverPublication, appendPublicationEvent | node:child_process, node:fs, node:path, ./d1.mjs, ./d1-transient.mjs |
| scripts/pc-writer/independent-publication.mjs | 48141fc18348d9d09fdba6fddd02a67c0061b1e6 | true | 94 | isER1MonthlyFeedKey, er1MonthlyD1Readback, retainRecentER1Readback, assertER1ReadbackConsistent, canReuseER1VintageEvidence, recordOutputStageTiming, attemptOutput | node:crypto |
| scripts/pc-writer/progressive-publication.mjs | 1eeea79d794c1d6b735e27ac25b9c4080faa07c3 | true | 61 | auxiliaryInputCheckpoint, progressivePublication | node:fs, node:path, node:crypto, node:sqlite |
| scripts/pc-writer/read-publication-readback.mjs | bf28ba0d8ab06814d200ac54665c11c492e2629f | true | 19 |  | node:os, node:path, node:url, ./d1.mjs, ../../worker/market-public-projection-store.mjs, ./theme-public-readback-presence.mjs |
| scripts/pc-writer/core-release-native.mjs | 09347ac6e56a331a69e795b762b5620e1eb03683 | true | 149 | assertNativeRootAcl, coreConfigIdentity, readNativeRelease, readCoreConfig, assertPinnedExecutionLive, assertPinnedD1Bindings, acceptPinnedCycleLock, pinnedCycleMetadata, markPinnedCycleOrigin, cycleOwnerAlive, runNativeCoreEntry, coreCompletionLineage | node:fs, node:path, node:url, node:crypto, node:child_process |
| worker/collection-input-safety.mjs | 1c9721898bdd1cdc124dff7598ff4f17aefe1170 | true | 12 | finiteObservation, hasObservations, groupedInputValid |  |
| worker/collection-result-contract.mjs | 6311f4fd0fd23f454d15e174e862bca09d19bb10 | true | 11 | collectionDisposition |  |
| worker/market-publication-validation.mjs | a4526de473eb45c1e8e11a76835dc4f1920aa206 | true | 115 | isRetiredBreadthPartialMarket, isOfficialConsumptionGapPartialMarket, assertCompleteMarket | ../lib/market-score/composite-model-r1.mjs, ../lib/marketparquet-retirement.mjs, ./market-retired-public-snapshot-mask.mjs, ../lib/economic-inflation-stored-display-r4.mjs, ../lib/economic-consumption-stored-display-r4.mjs |
| worker/public-feed-input-safety.mjs | bee757e3bbfd24345c4ae827ee60a3966f649c55 | true | 41 | safeFeedFailureTargets, missingFeedOutputTargets, assertFeedInput, assertFeedOutput | ../lib/cnn-index.mjs |
| scripts/pc-writer/run-local.mjs | 7fe8c6f2a76d666399d7410b9751d9dd2a8e401a | true | 586 |  | ./independent-publication.mjs, ./er1-monthly-vintage-publication.mjs, ./d1-diagnostics.mjs, ./market-calendar-r44-d1-readback.mjs, node:fs, ./core-cycle-id.mjs, node:path, node:os, node:url, node:child_process, ./local-db.mjs, ./local-env.mjs, ./d1.mjs, ../../worker/composite-history.mjs, ./market-snapshot-comparisons.mjs, ./growth-r2-saved-factor-history.mjs, ./publication-guard.mjs, ./korea-publication.mjs, ./asset-r10-projection.mjs, ./asset-r10-refresh-gate.mjs, ./supply-r10.mjs, ../../lib/market-score/live-refresh.mjs, ./score-arrow-publication.mjs, ./recession-r3-refresh.mjs, ./inflation-r2-trend-date-refresh.mjs, ./liquidity-r2-refresh.mjs, ./credit-r2-refresh.mjs, ./debt-history-refresh.mjs, ./stagflation-publication.mjs, ./market-publication-safety.mjs, ./local-data-alert.mjs, ./stagflation-latest-publication.mjs, ./cnn-observed-archive-publication-r1.mjs, ./market.mjs, ./korea.mjs, ../../worker/market-operational-store.mjs, ../../worker/korea-rev7-d1.mjs, ../../worker/projection-source-r52.mjs, ../../worker/projection-checkpoint-r52.mjs, ../../worker/projection-builders.ts, ../../worker/projection-runtime-r52.mjs, ../../worker/market-public-projection-store.mjs, ../../lib/score-history/d05-lineage-event-append-r1.mjs, ./market-breadth-us-r1.mjs, ./composite-history-selection.mjs, ../../worker/consumption-daily-history.mjs, ../../worker/growth-r2-daily-history.mjs, ../../lib/score-history/d05-final-score-local-readback-r1.mjs, ./composite-observed-archive-r1.mjs, ../../lib/score-history/d05-lineage-local-record-r1.mjs, ./rate-sentiment-publication.mjs, ./beginner-projection-cycle.mjs, ./collection-health.mjs, ./api-connection-health.mjs, ../../worker/public-feed-store.mjs, ./market-calendar-er1-auto-output.mjs, ./market-calendar-deltascreener-output.mjs, ./market-calendar-taxonomy-output.mjs, ./market-calendar-sec-taxonomy-output.mjs, ./publish.mjs, ./asset-r10-sidecar-auto-publication-r1.mjs, ./inflation-causal-public-auto-publication-r1.mjs, ./inflation-causal-candidates-public-7-auto-publication-r1.mjs, ./w05-stored-sidecar-publication-r1.mjs, ./ionq-filing-publication.mjs, ./ionq-financial-history-publication.mjs, ./ionq-supplemental-publication.mjs, ./company-submissions-core-bridge.mjs, ./employment-r6-auto-publication.mjs |

## Observed relevant dependency edges
- scripts/pc-writer/functional-provider-runtime.mjs → ../../worker/market-collection-jobs.mjs
- scripts/pc-writer/functional-provider-runtime.mjs → ./functional-provider-receipt-join-1980.mjs
- scripts/pc-writer/functional-provider-runtime.mjs → ./collection-events.mjs
- scripts/pc-writer/functional-provider-runtime.mjs → ./functional-provider-stored-proofs.mjs
- scripts/pc-writer/market-publication-safety.mjs → ../../worker/market-publication-validation.mjs
- scripts/pc-writer/run-local.mjs → ./independent-publication.mjs
- scripts/pc-writer/run-local.mjs → ./er1-monthly-vintage-publication.mjs
- scripts/pc-writer/run-local.mjs → ./publication-guard.mjs
- scripts/pc-writer/run-local.mjs → ./korea-publication.mjs
- scripts/pc-writer/run-local.mjs → ./score-arrow-publication.mjs
- scripts/pc-writer/run-local.mjs → ./stagflation-publication.mjs
- scripts/pc-writer/run-local.mjs → ./market-publication-safety.mjs
- scripts/pc-writer/run-local.mjs → ./stagflation-latest-publication.mjs
- scripts/pc-writer/run-local.mjs → ./cnn-observed-archive-publication-r1.mjs
- scripts/pc-writer/run-local.mjs → ./rate-sentiment-publication.mjs
- scripts/pc-writer/run-local.mjs → ./collection-health.mjs
- scripts/pc-writer/run-local.mjs → ./asset-r10-sidecar-auto-publication-r1.mjs
- scripts/pc-writer/run-local.mjs → ./inflation-causal-public-auto-publication-r1.mjs
- scripts/pc-writer/run-local.mjs → ./inflation-causal-candidates-public-7-auto-publication-r1.mjs
- scripts/pc-writer/run-local.mjs → ./w05-stored-sidecar-publication-r1.mjs
- scripts/pc-writer/run-local.mjs → ./ionq-filing-publication.mjs
- scripts/pc-writer/run-local.mjs → ./ionq-financial-history-publication.mjs
- scripts/pc-writer/run-local.mjs → ./ionq-supplemental-publication.mjs
- scripts/pc-writer/run-local.mjs → ./employment-r6-auto-publication.mjs

## Boundaries and candidate design
Reuse existing publication validation, input safety, provider runtime, readback and result contracts as internal components. Publication and native release remain controlled operations, not unrestricted callable skills. Static imports do not prove invocation or equivalent behavior. No code merger, permission change, or new execution. Next inspect direct call sites and tests, compare overlapping guards by semantics rather than names. Prior targeted Node batches 24 + 13; not full corpus coverage or distinct count across all earlier audits. Overall 0/6.
