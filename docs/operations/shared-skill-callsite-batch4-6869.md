# #6869 direct callsite and semantic review
Pinned product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Static source only.
- run-local.mjs (7fe8c6f2a76d666399d7410b9751d9dd2a8e401a): publicationCompatibility L48; assertCompleteMarket L172; recoverPublication L373; assertER1ReadbackConsistent L529/540; appendPublicationEvent L582; 27 direct attemptOutput call sites (L113–573; excludes comment/import).
- functional-provider-runtime.mjs L177 calls assembleRuntimeProviderEvidence from buildRuntimeProviderEvidence.
- attemptOutput catches callback failures, records bounded error and timing, returns boolean; not a generic authorized executor or rollback.
- publicationCompatibility compares approved and executing source; recoverPublication checks remote lease and preserves readback evidence, does not claim VERIFIED. Keep separate.
- collection-input-safety validates ISO observationDate and finite value for grouped acquisition; public-feed-input-safety validates feed-specific date/value and required input/output targets. Not interchangeable, do not merge.
- ER1 readback is exact-key and timestamp/hash scoped; do not generalize without contract.
New bodies: zero (reinspection of 6 previously reviewed paths). Targeted cumulative 37/3495. Test execution and historical receipts not verified. Next: locate tests and evidence, then inventory remaining operations. No production changes.