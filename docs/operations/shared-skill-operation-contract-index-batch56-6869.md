# #6869 Batch56 input-contract and effects linkage
Pinned branch codex/shared-skill-library-20261212.
Sources:
- Registry `config/operations.json`: 1bdf831c7c6f57b19f57bb2da9d7f8112bb79d11
- Dispatch `controller/operations.mjs`: 56d08ee9fe8d7fd5192f93931ab429443246996d
- Validator/helpers `controller/common.mjs`: c30be898dd62daf9413628ba3111991bb8921763
- Public return-contract tests `tests/required-result-return-contract.test.mjs`: 60231ffa58c290d426f9624ab0967ed4c097d555
## Request contract
All 77 registered operations share the exact base envelope:
`schema, requestId, chatId, operation, sourceRepository, sourceBranch, sourceSha`.
The validator checks exact allowed keys, schema `ZGMINI_PC_JOB_V1`, request/chat ID syntax, operation membership in installed policy, repository equality, branch safety and 40-hex source SHA.
Three operation-specific extensions:
- `writer-install-preimage-readonly`: exactly `preimageManifestPath` and `preimageManifestSha256` in addition to base keys, with constrained approvals path and 64-hex digest.
- `cline-development-proposal`: exactly `developmentManifestPath` and `developmentManifestSha256`, request-bound approval path, 64-hex digest and constrained `codex/*` branch.
- `employment-r6-candidate-stage-readonly`: optional PIT04 offset (integer 0..50000), PIT0605 true, or PIT0408 private true with offset zero; mutually exclusive combinations are rejected as coded.
## Per-operation index
Columns: grade/resource/timeout from policy; request contract class from validator; handler symbol resolved from the exact dispatch branch where static extraction was unambiguous. Effect is intentionally UNKNOWN until handler dependency closure is audited. Do not infer no-network/no-write from grade A.
| Operation | Policy | Request contract | Handler | Effect |
|---|---|---|---|---|
| `ci-controller-b-policy-cas-readonly` | A | light/60s | base envelope | `./policy-cas-readonly.mjs#inspectPolicyCas` | UNKNOWN—handler review required |
| `runner-smoke` | A | light/60s | base envelope | `inline/composite` | UNKNOWN—handler review required |
| `w06-fixed-receipt-readonly` | A | light/60s | base envelope | `./w06-fixed-receipt-readonly.mjs#inspectW06FixedReceiptsReadonly` | UNKNOWN—handler review required |
| `controller-operating-audit-readonly` | A | light/60s | base envelope | `inline:inspectControllerOperatingAuditReadonly` | UNKNOWN—handler review required |
| `controller-s6-4069-journal-readonly` | A | light/60s | base envelope | `./s6-journal-readonly.mjs#inspectS64069ReconciliationReadonly` | UNKNOWN—handler review required |
| `core-status` | A | light/60s | base envelope | `inline/composite` | UNKNOWN—handler review required |
| `d05-lineage-readonly` | A | light/60s | base envelope | `./d05-lineage-readonly.mjs#summarizeD05LineageOperation` | UNKNOWN—handler review required |
| `sector-r3-dated-ledger-readonly` | A | light/60s | base envelope | `./sector-r3-dated-ledger-readonly.mjs#inspectSectorR3DatedLedger` | UNKNOWN—handler review required |
| `sector-r3-d1-api-readback-readonly` | A | light/90s | base envelope | `./sector-r3-d1-api-readback-readonly.mjs#inspectSectorR3D1ApiReadback` | UNKNOWN—handler review required |
| `core-runtime-source-readonly` | A | light/60s | base envelope | `./core-runtime-source-readonly.mjs#inspectCoreRuntimeSource` | UNKNOWN—handler review required |
| `inflation-core-lock-observation-readonly` | A | heavy/240s | base envelope | `./inflation-core-lock-observation-readonly.mjs#observeInflationCoreLock` | UNKNOWN—handler review required |
| `inflation-event129-evidence-readonly` | A | light/90s | base envelope | `./inflation-event129-evidence-readonly.mjs#inspectInflationEvent129Once` | UNKNOWN—handler review required |
| `shared-resource-release-readonly` | A | light/60s | base envelope | `./shared-resource-release-readonly.mjs#inspectSharedResourceReleaseReadonly` | UNKNOWN—handler review required |
| `writer-b-1063-recovery-readonly` | A | light/60s | base envelope | `./writer-b-1063-recovery-readonly.mjs#inspectWriterB1063Recovery` | UNKNOWN—handler review required |
| `pc-source-preflight` | A | light/60s | base envelope | `./pc-source-readonly.mjs#inspectPcSource` | UNKNOWN—handler review required |
| `writer-install-preimage-readonly` | A | light/60s | base envelope + preimageManifestPath/SHA256 (scoped exact shape) | `./writer-install-preimage-readonly.mjs#inspectWriterInstallPreimage` | UNKNOWN—handler review required |
| `writer-publication-evidence-readonly` | A | light/60s | base envelope | `./writer-publication-evidence-readonly.mjs#inspectWriterPublicationEvidence` | UNKNOWN—handler review required |
| `employment-r6-d1-readback-readonly` | A | light/90s | base envelope | `./employment-r6-d1-readback-readonly.mjs#inspectEmploymentR6D1Readback` | UNKNOWN—handler review required |
| `market-r54-d1-api-readback-readonly` | A | light/90s | base envelope | `./market-r54-d1-api-readback-readonly.mjs#inspectR54PublicReadback` | UNKNOWN—handler review required |
| `w05-five-key-d1-api-readback-readonly` | A | light/90s | base envelope | `./w05-five-key-d1-api-readback-readonly.mjs#inspectW05FiveKeyD1ApiReadback` | UNKNOWN—handler review required |
| `ionq-d1-readback-readonly` | A | light/90s | base envelope | `./ionq-d1-readback-readonly.mjs#inspectIonqD1Readback` | UNKNOWN—handler review required |
| `consumption-r5-d1-api-readback-readonly` | A | light/90s | base envelope | `./consumption-r5-d1-api-readback-readonly.mjs#inspectConsumptionR5D1Api` | UNKNOWN—handler review required |
| `w05-cloudflare-deployment-readonly` | A | light/90s | base envelope | `./w05-cloudflare-deployment-readonly.mjs#inspectW05CloudflareActive` | UNKNOWN—handler review required |
| `w05-cloudflare-rum-readonly` | A | light/60s | base envelope | `./w05-cloudflare-rum-readonly.mjs#inspectW05CloudflareRum` | UNKNOWN—handler review required |
| `inflation7-d1-readback-readonly` | A | light/90s | base envelope | `./inflation7-d1-readback-readonly.mjs#inspectInflation7D1Readback` | UNKNOWN—handler review required |
| `inflation19-d1-readback-readonly` | A | light/90s | base envelope | `./inflation19-d1-readback-readonly.mjs#inspectInflation19D1Readback` | UNKNOWN—handler review required |
| `us-breadth-r17-preflight` | A | light/60s | base envelope | `./us-breadth-r17-preflight.mjs#inspectR17Windows` | UNKNOWN—handler review required |
| `us-breadth-r17-runtime-readonly` | A | light/60s | base envelope | `./us-breadth-r17-runtime-readonly.mjs#inspectUsBreadthR17Runtime` | UNKNOWN—handler review required |
| `r17-268-postcancel-readonly` | A | light/90s | base envelope | `./r17-268-postcancel-readonly.mjs#inspectR17PostCancel` | UNKNOWN—handler review required |
| `pc-source-origin-readonly` | A | light/60s | base envelope | `./pc-source-origin-readonly.mjs#inspectPcSourceOrigin` | UNKNOWN—handler review required |
| `r54-sixfile-inventory-readonly` | A | light/60s | base envelope | `./r54-sixfile-inventory-readonly.mjs#inspectR54SixFileInventory` | UNKNOWN—handler review required |
| `r54-runtime-binding-readonly` | A | light/60s | base envelope | `./r54-runtime-binding-readonly.mjs#inspectR54RuntimeBinding` | UNKNOWN—handler review required |
| `r47-task-action-readonly` | A | light/60s | base envelope | `./theme-r47-task-action-readonly.mjs#inspectR47TaskActionReadonly` | UNKNOWN—handler review required |
| `release-calendar-runtime-readonly` | A | light/60s | base envelope | `./release-calendar-runtime-readonly.mjs#inspectReleaseCalendarRuntime` | UNKNOWN—handler review required |
| `company-universe-sources-readonly` | A | light/90s | base envelope | `./company-universe-sources-readonly.mjs#inspectCompanyUniverseSources` | UNKNOWN—handler review required |
| `source-inventory-runtime-readonly` | A | light/60s | base envelope | `./source-inventory-runtime-readonly.mjs#inspectSourceInventory` | UNKNOWN—handler review required |
| `provider-activity-runtime-readonly` | A | light/60s | base envelope | `./provider-activity-runtime-readonly.mjs#inspectProviderActivity` | UNKNOWN—handler review required |
| `fear-greed-archive-status` | A | light/60s | base envelope | `./fear-greed-archive-readonly.mjs#inspectFearGreedArchive` | UNKNOWN—handler review required |
| `cnn-public-d1-api-readback-readonly` | A | light/90s | base envelope | `./cnn-public-d1-api-readback-readonly.mjs#inspectCnnPublicReadback` | UNKNOWN—handler review required |
| `market-calendar-r44-runtime-readonly` | A | light/60s | base envelope | `./market-calendar-r44-runtime-readonly.mjs#inspectDeltaR44CheckpointEvidence` | UNKNOWN—handler review required |
| `market-calendar-r44-input-audit-readonly` | A | light/60s | base envelope | `./market-calendar-r44-input-audit-readonly.mjs#inspectR44ExistingInputAudit` | UNKNOWN—handler review required |
| `market-calendar-r44-production-readonly` | A | light/60s | base envelope | `./market-calendar-r44-production-readonly.mjs#inspectR44ProductionReadonly` | UNKNOWN—handler review required |
| `market-calendar-er1-saved-status` | A | light/60s | base envelope | `./market-calendar-er1-saved-readonly.mjs#inspectER1SavedInput` | UNKNOWN—handler review required |
| `market-calendar-er1-nov30-availability` | A | light/60s | base envelope | `./market-calendar-er1-nov30-availability-readonly.mjs#inspectER1NovemberAvailability` | UNKNOWN—handler review required |
| `asset-r10-publication-status` | A | light/60s | base envelope | `./asset-r10-publication-readonly.mjs#inspectAssetR10Publication` | UNKNOWN—handler review required |
| `asset-r10-source-readonly` | A | light/60s | base envelope | `./asset-r10-source-readonly.mjs#inspectAssetR10SourceBytes` | UNKNOWN—handler review required |
| `source-audit` | A | light/60s | base envelope | `./theme-l7-runtime-readonly.mjs#inspectThemeL7RuntimeReadonly` | UNKNOWN—handler review required |
| `theme-common-tests` | A | heavy/180s | base envelope | `inline/composite` | UNKNOWN—handler review required |
| `theme-platform-shadow-readonly` | A | heavy/240s | base envelope | `inline:runApprovedShadowReadOnly` | UNKNOWN—handler review required |
| `theme-l7-runtime-readonly` | A | light/60s | base envelope | `./theme-l7-runtime-readonly.mjs#inspectThemeL7RuntimeReadonly` | UNKNOWN—handler review required |
| `theme-nine-r32-raw-coverage-readonly` | A | heavy/240s | base envelope | `./inflation-a401-private23-readonly.mjs#inspectA401Private23` | UNKNOWN—handler review required |
| `inflation-a401-private23-readonly` | A | light/60s | base envelope | `./inflation-a401-private23-readonly.mjs#inspectA401Private23` | UNKNOWN—handler review required |
| `inflation-a407-integrity-readonly` | A | light/60s | base envelope | `./inflation-a407-integrity-readonly.mjs#inspectA407IntegrityReadonly` | UNKNOWN—handler review required |
| `inflation-causal-saved-status` | A | light/60s | base envelope | `./inflation-causal-saved-readonly.mjs#inspectInflationCausalSaved` | UNKNOWN—handler review required |
| `inflation19-runtime-readonly` | A | light/60s | base envelope | `./inflation19-runtime-readonly.mjs#inspectInflation19RuntimeReadonly` | UNKNOWN—handler review required |
| `inflation-r2-local-readonly` | A | light/60s | base envelope | `./inflation-r2-local-readonly.mjs#inspectInflationR2LocalReadonly` | UNKNOWN—handler review required |
| `inflation-r2-d1-readback-readonly` | A | light/90s | base envelope | `./inflation-r2-d1-readback-readonly.mjs#inspectInflationR2D1Readback` | UNKNOWN—handler review required |
| `inflation-census-m3-archive-headers-readonly` | A | light/60s | base envelope | `./inflation-census-m3-archived-headers-readonly.mjs#inspectInflationCensusM3ArchivedHeaders` | UNKNOWN—handler review required |
| `inflation-candidates-runtime-readonly` | A | light/60s | base envelope | `./inflation-candidates-runtime-readonly.mjs#inspectInflationCandidatesRuntimeReadonly` | UNKNOWN—handler review required |
| `isolation-proof` | A | light/90s | base envelope | `inline/composite` | UNKNOWN—handler review required |
| `core-conflict-proof` | A | light/30s | base envelope | `inline/composite` | UNKNOWN—handler review required |
| `failure-proof` | A | light/30s | base envelope | `./theme-l7-runtime-readonly.mjs#inspectThemeL7RuntimeReadonly` | UNKNOWN—handler review required |
| `timeout-proof` | A | light/5s | base envelope | `./theme-l7-runtime-readonly.mjs#inspectThemeL7RuntimeReadonly` | UNKNOWN—handler review required |
| `employment-r6-wal-memory-preflight` | A | light/60s | base envelope | `./employment-r6-wal-memory-readonly.mjs#inspectEmploymentR6WalMemoryPreflight` | UNKNOWN—handler review required |
| `employment-r6-candidate-stage-readonly` | A | heavy/240s | base envelope + one validated PIT04/PIT0605/PIT0408 flag | `./employment-r6-candidate-readonly.mjs#inspectEmploymentR6Candidate` | UNKNOWN—handler review required |
| `employment-r6-host-cas-readonly` | A | light/60s | base envelope | `./employment-r6-host-cas-readonly.mjs#inspectEmploymentR6HostCas` | UNKNOWN—handler review required |
| `employment-r6-collection-evidence-readonly` | A | light/60s | base envelope | `./employment-r6-collection-evidence-readonly.mjs#inspectEmploymentR6CollectionEvidence` | UNKNOWN—handler review required |
| `employment-r6-raw-run-attestation-readonly` | A | light/90s | base envelope | `./employment-r6-raw-run-attestation-readonly.mjs#inspectEmploymentR6RawRunLight` | UNKNOWN—handler review required |
| `earnings-bea-mfg-archive-readonly` | A | light/60s | base envelope | `./earnings-bea-mfg-archive-readonly.mjs#inspectBeaMfgArchiveReadonly` | UNKNOWN—handler review required |
| `earnings-bea-unit-archive-readonly` | A | light/60s | base envelope | `./earnings-bea-unit-archive-readonly.mjs#inspectBeaUnitArchiveReadonly` | UNKNOWN—handler review required |
| `earnings-bea-nipa-capture-readonly` | A | light/60s | base envelope | `./earnings-bea-nipa-capture-readonly.mjs#inspectBeaNipaCaptureReadonly` | UNKNOWN—handler review required |
| `w05-wpsfd42-service-readonly` | A | light/90s | base envelope | `./w05-wpsfd42-service-readonly.mjs#runW05ServiceStoredReadonly` | UNKNOWN—handler review required |
| `process-inventory-readonly` | A | light/60s | base envelope | `./process-inventory-readonly.mjs#inspectServiceTaskInventoryReadonly` | UNKNOWN—handler review required |
| `process-service-task-inventory-readonly` | A | light/60s | base envelope | `./process-inventory-readonly.mjs#inspectServiceTaskInventoryReadonly` | UNKNOWN—handler review required |
| `cline-communication-readonly` | A | light/60s | base envelope | `./cline-communication-readonly.mjs#inspectClineCommunicationReadonly` | UNKNOWN—handler review required |
| `cline-fixed-communication` | A | heavy/240s | base envelope | `./cline-fixed-communication.mjs#runClineFixedCommunication` | UNKNOWN—handler review required |
| `cline-development-proposal` | A | heavy/240s | base envelope + developmentManifestPath/SHA256 + codex branch | `inline:blocked` | UNKNOWN—handler review required |
## Existing public evidence test linkage
The pinned return-contract test file has 8 test cases covering technical evidence projection, missing-field INCOMPLETE while execution stays PASS, large paged report assembly, missing/reordered/tampered chunks, redaction and source immutability. This is a source-level link, not a test execution claim.
## Effect classification rules
Use separate flags: filesystem read/write, SQLite/D1 read/write, HTTP/API read/write, process/task observation or launch, secret/config access, public publication. Mark UNKNOWN unless proven from the full handler and imported dependency closure. Grade A only establishes policy class and must not substitute for effect analysis.
## Integrity limits
- All 77 registry IDs have dispatch branches; dispatch file contains 78 exact operation branches including the explicit unregistered Alpaca BLOCKED tombstone.
- This generated index is non-authoritative documentation only.
- Batch33–35 original records not recovered; do not invent 36 missing controller credits.
- 293/3485 remains provisional; denominator unverified. No new unique-path credit.
- No operations invoked, tests executed, or production files changed.
Next: recover original B33–35 records from Git history/tree; then inspect each handler's import dependency closure to replace UNKNOWN effects with evidence-backed classifications. Do not add a new execution gate or generic runner.
