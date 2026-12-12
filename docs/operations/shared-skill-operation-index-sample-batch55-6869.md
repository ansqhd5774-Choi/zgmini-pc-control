# #6869 Batch55 read-only operation index sample
Generated from pinned sources on codex/shared-skill-library-20261212.
- Registry: config/operations.json blob 1bdf831c7c6f57b19f57bb2da9d7f8112bb79d11
- Dispatch: controller/operations.mjs blob 56d08ee9fe8d7fd5192f93931ab429443246996d
- Entries: 77; every registry ID matched an exact request.operation branch (77/77).
- Index is documentation only. It conveys no permission and is not consumed by Controller.
| Operation ID | Grade | Resource/timeout | Handler mapping |
|---|---|---|---|
| `ci-controller-b-policy-cas-readonly` | A | light/60s | `./policy-cas-readonly.mjs#inspectPolicyCas` |
| `runner-smoke` | A | light/60s | `inline/composite/manual` |
| `w06-fixed-receipt-readonly` | A | light/60s | `./w06-fixed-receipt-readonly.mjs#inspectW06FixedReceiptsReadonly` |
| `controller-operating-audit-readonly` | A | light/60s | `inline:inspectControllerOperatingAuditReadonly` |
| `controller-s6-4069-journal-readonly` | A | light/60s | `./s6-journal-readonly.mjs#inspectS64069ReconciliationReadonly` |
| `core-status` | A | light/60s | `inline/composite/manual` |
| `d05-lineage-readonly` | A | light/60s | `./d05-lineage-readonly.mjs#summarizeD05LineageOperation` |
| `sector-r3-dated-ledger-readonly` | A | light/60s | `./sector-r3-dated-ledger-readonly.mjs#inspectSectorR3DatedLedger` |
| `sector-r3-d1-api-readback-readonly` | A | light/90s | `./sector-r3-d1-api-readback-readonly.mjs#inspectSectorR3D1ApiReadback` |
| `core-runtime-source-readonly` | A | light/60s | `./core-runtime-source-readonly.mjs#inspectCoreRuntimeSource` |
| `inflation-core-lock-observation-readonly` | A | heavy/240s | `./inflation-core-lock-observation-readonly.mjs#observeInflationCoreLock` |
| `inflation-event129-evidence-readonly` | A | light/90s | `./inflation-event129-evidence-readonly.mjs#inspectInflationEvent129Once` |
| `shared-resource-release-readonly` | A | light/60s | `./shared-resource-release-readonly.mjs#inspectSharedResourceReleaseReadonly` |
| `writer-b-1063-recovery-readonly` | A | light/60s | `./writer-b-1063-recovery-readonly.mjs#inspectWriterB1063Recovery` |
| `pc-source-preflight` | A | light/60s | `./pc-source-readonly.mjs#inspectPcSource` |
| `writer-install-preimage-readonly` | A | light/60s | `./writer-install-preimage-readonly.mjs#inspectWriterInstallPreimage` |
| `writer-publication-evidence-readonly` | A | light/60s | `./writer-publication-evidence-readonly.mjs#inspectWriterPublicationEvidence` |
| `employment-r6-d1-readback-readonly` | A | light/90s | `./employment-r6-d1-readback-readonly.mjs#inspectEmploymentR6D1Readback` |
| `market-r54-d1-api-readback-readonly` | A | light/90s | `./market-r54-d1-api-readback-readonly.mjs#inspectR54PublicReadback` |
| `w05-five-key-d1-api-readback-readonly` | A | light/90s | `./w05-five-key-d1-api-readback-readonly.mjs#inspectW05FiveKeyD1ApiReadback` |
| `ionq-d1-readback-readonly` | A | light/90s | `./ionq-d1-readback-readonly.mjs#inspectIonqD1Readback` |
| `consumption-r5-d1-api-readback-readonly` | A | light/90s | `./consumption-r5-d1-api-readback-readonly.mjs#inspectConsumptionR5D1Api` |
| `w05-cloudflare-deployment-readonly` | A | light/90s | `./w05-cloudflare-deployment-readonly.mjs#inspectW05CloudflareActive` |
| `w05-cloudflare-rum-readonly` | A | light/60s | `./w05-cloudflare-rum-readonly.mjs#inspectW05CloudflareRum` |
| `inflation7-d1-readback-readonly` | A | light/90s | `./inflation7-d1-readback-readonly.mjs#inspectInflation7D1Readback` |
| `inflation19-d1-readback-readonly` | A | light/90s | `./inflation19-d1-readback-readonly.mjs#inspectInflation19D1Readback` |
| `us-breadth-r17-preflight` | A | light/60s | `./us-breadth-r17-preflight.mjs#inspectR17Windows` |
| `us-breadth-r17-runtime-readonly` | A | light/60s | `./us-breadth-r17-runtime-readonly.mjs#inspectUsBreadthR17Runtime` |
| `r17-268-postcancel-readonly` | A | light/90s | `./r17-268-postcancel-readonly.mjs#inspectR17PostCancel` |
| `pc-source-origin-readonly` | A | light/60s | `./pc-source-origin-readonly.mjs#inspectPcSourceOrigin` |
| `r54-sixfile-inventory-readonly` | A | light/60s | `./r54-sixfile-inventory-readonly.mjs#inspectR54SixFileInventory` |
| `r54-runtime-binding-readonly` | A | light/60s | `./r54-runtime-binding-readonly.mjs#inspectR54RuntimeBinding` |
| `r47-task-action-readonly` | A | light/60s | `./theme-r47-task-action-readonly.mjs#inspectR47TaskActionReadonly` |
| `release-calendar-runtime-readonly` | A | light/60s | `./release-calendar-runtime-readonly.mjs#inspectReleaseCalendarRuntime` |
| `company-universe-sources-readonly` | A | light/90s | `./company-universe-sources-readonly.mjs#inspectCompanyUniverseSources` |
| `source-inventory-runtime-readonly` | A | light/60s | `./source-inventory-runtime-readonly.mjs#inspectSourceInventory` |
| `provider-activity-runtime-readonly` | A | light/60s | `./provider-activity-runtime-readonly.mjs#inspectProviderActivity` |
| `fear-greed-archive-status` | A | light/60s | `./fear-greed-archive-readonly.mjs#inspectFearGreedArchive` |
| `cnn-public-d1-api-readback-readonly` | A | light/90s | `./cnn-public-d1-api-readback-readonly.mjs#inspectCnnPublicReadback` |
| `market-calendar-r44-runtime-readonly` | A | light/60s | `./market-calendar-r44-runtime-readonly.mjs#inspectDeltaR44CheckpointEvidence` |
| `market-calendar-r44-input-audit-readonly` | A | light/60s | `./market-calendar-r44-input-audit-readonly.mjs#inspectR44ExistingInputAudit` |
| `market-calendar-r44-production-readonly` | A | light/60s | `./market-calendar-r44-production-readonly.mjs#inspectR44ProductionReadonly` |
| `market-calendar-er1-saved-status` | A | light/60s | `./market-calendar-er1-saved-readonly.mjs#inspectER1SavedInput` |
| `market-calendar-er1-nov30-availability` | A | light/60s | `./market-calendar-er1-nov30-availability-readonly.mjs#inspectER1NovemberAvailability` |
| `asset-r10-publication-status` | A | light/60s | `./asset-r10-publication-readonly.mjs#inspectAssetR10Publication` |
| `asset-r10-source-readonly` | A | light/60s | `./asset-r10-source-readonly.mjs#inspectAssetR10SourceBytes` |
| `source-audit` | A | light/60s | `./theme-l7-runtime-readonly.mjs#inspectThemeL7RuntimeReadonly` |
| `theme-common-tests` | A | heavy/180s | `inline/composite/manual` |
| `theme-platform-shadow-readonly` | A | heavy/240s | `inline:runApprovedShadowReadOnly` |
| `theme-l7-runtime-readonly` | A | light/60s | `./theme-l7-runtime-readonly.mjs#inspectThemeL7RuntimeReadonly` |
| `theme-nine-r32-raw-coverage-readonly` | A | heavy/240s | `./inflation-a401-private23-readonly.mjs#inspectA401Private23` |
| `inflation-a401-private23-readonly` | A | light/60s | `./inflation-a401-private23-readonly.mjs#inspectA401Private23` |
| `inflation-a407-integrity-readonly` | A | light/60s | `./inflation-a407-integrity-readonly.mjs#inspectA407IntegrityReadonly` |
| `inflation-causal-saved-status` | A | light/60s | `./inflation-causal-saved-readonly.mjs#inspectInflationCausalSaved` |
| `inflation19-runtime-readonly` | A | light/60s | `./inflation19-runtime-readonly.mjs#inspectInflation19RuntimeReadonly` |
| `inflation-r2-local-readonly` | A | light/60s | `./inflation-r2-local-readonly.mjs#inspectInflationR2LocalReadonly` |
| `inflation-r2-d1-readback-readonly` | A | light/90s | `./inflation-r2-d1-readback-readonly.mjs#inspectInflationR2D1Readback` |
| `inflation-census-m3-archive-headers-readonly` | A | light/60s | `./inflation-census-m3-archived-headers-readonly.mjs#inspectInflationCensusM3ArchivedHeaders` |
| `inflation-candidates-runtime-readonly` | A | light/60s | `./inflation-candidates-runtime-readonly.mjs#inspectInflationCandidatesRuntimeReadonly` |
| `isolation-proof` | A | light/90s | `inline/composite/manual` |
| `core-conflict-proof` | A | light/30s | `inline/composite/manual` |
| `failure-proof` | A | light/30s | `inline/composite/manual` |
| `timeout-proof` | A | light/5s | `./theme-l7-runtime-readonly.mjs#inspectThemeL7RuntimeReadonly` |
| `employment-r6-wal-memory-preflight` | A | light/60s | `./employment-r6-wal-memory-readonly.mjs#inspectEmploymentR6WalMemoryPreflight` |
| `employment-r6-candidate-stage-readonly` | A | heavy/240s | `./employment-r6-candidate-readonly.mjs#inspectEmploymentR6Candidate` |
| `employment-r6-host-cas-readonly` | A | light/60s | `./employment-r6-host-cas-readonly.mjs#inspectEmploymentR6HostCas` |
| `employment-r6-collection-evidence-readonly` | A | light/60s | `./employment-r6-collection-evidence-readonly.mjs#inspectEmploymentR6CollectionEvidence` |
| `employment-r6-raw-run-attestation-readonly` | A | light/90s | `./employment-r6-raw-run-attestation-readonly.mjs#inspectEmploymentR6RawRunLight` |
| `earnings-bea-mfg-archive-readonly` | A | light/60s | `./earnings-bea-mfg-archive-readonly.mjs#inspectBeaMfgArchiveReadonly` |
| `earnings-bea-unit-archive-readonly` | A | light/60s | `./earnings-bea-unit-archive-readonly.mjs#inspectBeaUnitArchiveReadonly` |
| `earnings-bea-nipa-capture-readonly` | A | light/60s | `./earnings-bea-nipa-capture-readonly.mjs#inspectBeaNipaCaptureReadonly` |
| `w05-wpsfd42-service-readonly` | A | light/90s | `./w05-wpsfd42-service-readonly.mjs#runW05ServiceStoredReadonly` |
| `process-inventory-readonly` | A | light/60s | `./process-inventory-readonly.mjs#inspectServiceTaskInventoryReadonly` |
| `process-service-task-inventory-readonly` | A | light/60s | `./process-inventory-readonly.mjs#inspectServiceTaskInventoryReadonly` |
| `cline-communication-readonly` | A | light/60s | `./cline-communication-readonly.mjs#inspectClineCommunicationReadonly` |
| `cline-fixed-communication` | A | heavy/240s | `./cline-fixed-communication.mjs#runClineFixedCommunication` |
| `cline-development-proposal` | A | heavy/240s | `inline:blocked` |
## Limits and manual-review flags
- Handler mapping uses a bounded static excerpt after each exact dispatch branch. "inline/composite/manual" means the branch is inline, multi-step, or not safely resolved by this simple extractor; it is not missing dispatch.
- Some branches make multiple calls, query Windows tasks, local files, D1/API or Cloudflare. Grade A is not a guarantee of no network or read effects.
- Registry does not declare input/output schemas, filesystem/network effects, dependency closure, idempotency, test evidence or failure codes. These must be linked to the actual validator/handler/test source before claiming a complete skill.
- The extra unregistered `alpaca-quota-readonly` branch remains an explicit BLOCKED tombstone and is intentionally omitted from this registry index.
- B33–35 detailed ledgers remain unrecovered. Historical 293/3485 (8.41%) remains provisional; 36 Controller entries and denominator unverified. No path count credit for this generated mapping.
No runtime generator, code changes, operation invocation or tests executed. Next recover B33–35 original records and obtain a repository tree inventory to validate denominator; then add schema/effects/test references to the index with conservative UNKNOWN values where not established.
