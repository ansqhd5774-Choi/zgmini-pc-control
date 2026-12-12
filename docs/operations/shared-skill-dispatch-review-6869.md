# #6869 — dispatcher and script inventory checkpoint
2026-12-12; pinned source 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Static inspection only, not runtime verification.

77/77 explicit request.operation branches located. Remaining 70 beyond P1 inspected at dispatch level, not complete callee/evidence review. Resource classification: {"light":70,"heavy":7}.

| ID | Dispatcher line | First visible return call (not full call graph) | Resource | Timeout s |
|---|---:|---|---|---:|
| ci-controller-b-policy-cas-readonly | 545 | inspectPolicyCas | light | 60 |
| runner-smoke | 547 | inline/multistage | light | 60 |
| w06-fixed-receipt-readonly | 544 | inspectW06FixedReceiptsReadonly | light | 60 |
| controller-operating-audit-readonly | 543 | inspectControllerOperatingAuditReadonly | light | 60 |
| controller-s6-4069-journal-readonly | 546 | inspectS64069ReconciliationReadonly | light | 60 |
| core-status | 548 | inline/multistage | light | 60 |
| d05-lineage-readonly | 574 | inline/multistage | light | 60 |
| sector-r3-dated-ledger-readonly | 580 | inspectSectorR3DatedLedger | light | 60 |
| sector-r3-d1-api-readback-readonly | 581 | inspectSectorR3D1ApiReadback | light | 90 |
| core-runtime-source-readonly | 582 | inspectCoreRuntimeSource | light | 60 |
| inflation-core-lock-observation-readonly | 583 | inline/multistage | heavy | 240 |
| inflation-event129-evidence-readonly | 585 | inline/multistage | light | 90 |
| shared-resource-release-readonly | 587 | inspectSharedResourceReleaseReadonly | light | 60 |
| writer-b-1063-recovery-readonly | 588 | inspectWriterB1063Recovery | light | 60 |
| pc-source-preflight | 593 | inspectPcSource | light | 60 |
| writer-install-preimage-readonly | 594 | inspectWriterInstallPreimage | light | 60 |
| writer-publication-evidence-readonly | 595 | inspectWriterPublicationEvidence | light | 60 |
| employment-r6-d1-readback-readonly | 596 | inspectEmploymentR6D1Readback | light | 90 |
| market-r54-d1-api-readback-readonly | 597 | inspectR54PublicReadback | light | 90 |
| w05-five-key-d1-api-readback-readonly | 598 | inspectW05FiveKeyD1ApiReadback | light | 90 |
| ionq-d1-readback-readonly | 599 | inspectIonqD1Readback | light | 90 |
| consumption-r5-d1-api-readback-readonly | 600 | inspectConsumptionR5D1Api | light | 90 |
| w05-cloudflare-deployment-readonly | 601 | inspectW05CloudflareActive | light | 90 |
| w05-cloudflare-rum-readonly | 602 | inspectW05CloudflareRum | light | 60 |
| inflation7-d1-readback-readonly | 603 | inspectInflation7D1Readback | light | 90 |
| inflation19-d1-readback-readonly | 604 | inspectInflation19D1Readback | light | 90 |
| us-breadth-r17-preflight | 613 | inspectR17Windows | light | 60 |
| us-breadth-r17-runtime-readonly | 614 | inspectUsBreadthR17Runtime | light | 60 |
| r17-268-postcancel-readonly | 605 | inline/multistage | light | 90 |
| pc-source-origin-readonly | 615 | inspectPcSourceOrigin | light | 60 |
| r54-sixfile-inventory-readonly | 616 | inspectR54SixFileInventory | light | 60 |
| r54-runtime-binding-readonly | 617 | inspectR54RuntimeBinding | light | 60 |
| r47-task-action-readonly | 618 | inspectR47TaskActionReadonly | light | 60 |
| release-calendar-runtime-readonly | 619 | inline/multistage | light | 60 |
| company-universe-sources-readonly | 623 | inspectCompanyUniverseSources | light | 90 |
| source-inventory-runtime-readonly | 624 | inspectSourceInventory | light | 60 |
| provider-activity-runtime-readonly | 625 | inspectProviderActivity | light | 60 |
| fear-greed-archive-status | 589 | inspectFearGreedArchive | light | 60 |
| cnn-public-d1-api-readback-readonly | 590 | inspectCnnPublicReadback | light | 90 |
| market-calendar-r44-runtime-readonly | 626 | inspectDeltaR44CheckpointEvidence | light | 60 |
| market-calendar-r44-input-audit-readonly | 627 | inspectR44ExistingInputAudit | light | 60 |
| market-calendar-r44-production-readonly | 628 | inspectR44ProductionReadonly | light | 60 |
| market-calendar-er1-saved-status | 629 | inspectER1SavedInput | light | 60 |
| market-calendar-er1-nov30-availability | 631 | inspectER1NovemberAvailability | light | 60 |
| asset-r10-publication-status | 632 | inspectAssetR10Publication | light | 60 |
| asset-r10-source-readonly | 633 | inspectAssetR10SourceBytes | light | 60 |
| source-audit | 670 | inline/multistage | light | 60 |
| theme-common-tests | 706 | inline/multistage | heavy | 180 |
| theme-platform-shadow-readonly | 694 | inline/multistage | heavy | 240 |
| theme-l7-runtime-readonly | 676 | inspectThemeL7RuntimeReadonly | light | 60 |
| theme-nine-r32-raw-coverage-readonly | 677 | inline/multistage | heavy | 240 |
| inflation-a401-private23-readonly | 687 | inspectA401Private23 | light | 60 |
| inflation-a407-integrity-readonly | 688 | inspectA407IntegrityReadonly | light | 60 |
| inflation-causal-saved-status | 630 | inspectInflationCausalSaved | light | 60 |
| inflation19-runtime-readonly | 689 | inspectInflation19RuntimeReadonly | light | 60 |
| inflation-r2-local-readonly | 690 | inspectInflationR2LocalReadonly | light | 60 |
| inflation-r2-d1-readback-readonly | 691 | inspectInflationR2D1Readback | light | 90 |
| inflation-census-m3-archive-headers-readonly | 692 | inspectInflationCensusM3ArchivedHeaders | light | 60 |
| inflation-candidates-runtime-readonly | 693 | inspectInflationCandidatesRuntimeReadonly | light | 60 |
| isolation-proof | 663 | inline/multistage | light | 90 |
| core-conflict-proof | 657 | inline/multistage | light | 30 |
| failure-proof | 668 | inline/multistage | light | 30 |
| timeout-proof | 669 | inline/multistage | light | 5 |
| employment-r6-wal-memory-preflight | 635 | inspectEmploymentR6WalMemoryPreflight | light | 60 |
| employment-r6-candidate-stage-readonly | 648 | inline/multistage | heavy | 240 |
| employment-r6-host-cas-readonly | 634 | inspectEmploymentR6HostCas | light | 60 |
| employment-r6-collection-evidence-readonly | 636 | inspectEmploymentR6CollectionEvidence | light | 60 |
| employment-r6-raw-run-attestation-readonly | 643 | inspectEmploymentR6RawRunLight | light | 90 |
| earnings-bea-mfg-archive-readonly | 644 | inspectBeaMfgArchiveReadonly | light | 60 |
| earnings-bea-unit-archive-readonly | 645 | inspectBeaUnitArchiveReadonly | light | 60 |
| earnings-bea-nipa-capture-readonly | 646 | inspectBeaNipaCaptureReadonly | light | 60 |
| w05-wpsfd42-service-readonly | 647 | runW05ServiceStoredReadonly | light | 90 |
| process-inventory-readonly | 332 | inline/multistage | light | 60 |
| process-service-task-inventory-readonly | 333 | inspectServiceTaskInventoryReadonly | light | 60 |
| cline-communication-readonly | 541 | inspectClineCommunicationReadonly | light | 60 |
| cline-fixed-communication | 542 | runClineFixedCommunication | heavy | 240 |
| cline-development-proposal | 334 | inline/multistage | heavy | 240 |

## Reuse boundaries
- Existing registered ID is the proposed reference; do not duplicate executable code. Fixed scope and source authorization preserved.
- isolation-proof/core-conflict-proof/failure-proof/timeout-proof are fixtures, not production skills. r17-268-postcancel-readonly explicitly requires one-shot request ID; exclude from general invocation. No deletion.
- theme-common-tests requires approved source and matching branch; theme-platform-shadow and heavy operations retain memory admission. Cline three entries remain dependent on #6568 evidence; no claim of operating readiness.
- Business-specific D1 readbacks, archive inspections, task/runtime evidence and source inventory are candidates for common underlying helpers, not permission to merge contracts or substitute one business result for another.
- A grade alone is not proof of zero local writes or no external calls. Do not combine effects until contracts and recovery semantics reviewed.

## Script inventory
Pinned control tree 4d396279526a9597b614b8ef0211ef4289df976b: 14 shell-family files (6 PS1, 8 CMD). Path-based groups: 1 monitor test, 2 monitor implementation/launcher, 11 operator packets (case-specific, do not generalize). Product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022: 61 shell-family files (57 CMD, 4 SH). Path-based groups: root 15 CMD, iran-progress 10 CMD, pc-writer 29 CMD, resolve-local-node 1 CMD, tools market-calendar 2 CMD, build/CI/environment 4 SH. These groups are path classification, not content audit. Prior total 3681 includes all listed code extensions and tests.

Next: inspect 75 script bodies with bounded batches, then common Node modules/call graphs and relevant receipts; remaining 70 operation callee and historical evidence review still open. No local/chat inventory access verified. Overall 0/6, phase 1 ongoing. No runtime changes, installations, PR, or execution.
