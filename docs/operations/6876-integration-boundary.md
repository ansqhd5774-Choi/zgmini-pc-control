# #6876 R05 integration boundary
Status: research only; no authorized operational change.
Actual route: Task -> archive VBS -> R38 VBS -> fixed leaf -> core-release-entry.mjs -> selected immutable release local-cycle.mjs. Outer archive invocation is outside the release child. 
Evidence: writer-b/native-core-release.mjs main lines 78-82,108-116,166-178: existing effect modes BOOTSTRAP/ACTIVATE/RESTORE/RESTORE_LEGACY; nativeEntrySha256 fixed after bootstrap; installed entry and leaf hashes checked on subsequent activation. controller/task-vbs-chain.mjs fixed R17 outer/inner VBS hashes. sidecar-b/contract.mjs V3 permits pin-only successor from V2, not executable change.
Consequences:
- Ordinary release overlay cannot remove outer archive invocation.
- Changing stable entry or wrapper without coordinated approval breaks existing integrity checks; do not weaken them.
- R03 pure routing helper is not a runtime authority and cannot be installed alone.
- Preferred next candidate: explicit, narrow archive retirement policy at the actual outer dispatch owner, coordinated with exact launcher identity transition and legacy restoration semantics; preserve prior hashes as historical evidence. Alternative single-file archive successor requires independently authenticated actual invocation context not presently available.
- No current-selector-only bypass, no blanket success, no broad changes to native installer. Preserve core exit and all data.
Before any implementation of integration, identify exact supported launcher transition or define reviewed successor effect with old/new hashes, lock, backup, readback, rollback and compatibility checks. R04 unit test record is research evidence only. No operational changes this stage.
