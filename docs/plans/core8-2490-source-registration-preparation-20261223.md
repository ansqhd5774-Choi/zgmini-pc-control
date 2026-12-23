# Core8 B approval preparation — NOT AUTHORIZED FOR EXECUTION

Candidate installed SHA is the target of #8448, not an observed installation. Finalize only after successful receipt and #8074 readback. Replace approval.ref with actual approval PR, hash exact JSON bytes, and commit under the existing approval path. Do not submit this draft.

```json
{
  "schema": "ZGMINI_PC_SOURCE_BUNDLE_B_APPROVAL_V2",
  "operation": "pc-source-bundle-register",
  "scope": "HOST_APPROVED_SOURCES_SINGLE_CAS_ONLY",
  "sourceRepository": "ansqhd5774-Choi/zgmini",
  "sourceBranch": "feat/2490-us-fund-flows-core8-20261222",
  "sourceSha": "cb0435e798d6c0a7bb70a148eea8b93e04164040",
  "sourceManifestPath": "approvals/source-bundles/manifests/cb0435e798d6c0a7bb70a148eea8b93e04164040.json",
  "sourceManifestSha256": "3a3fcafc9692e66f708b9b1cc0b6611fb5605880e437a995ff7a3d975fb6278b",
  "entrypoint": "scripts/pc-writer/fund-flow-core8-cli.mjs",
  "installedControllerSha": "ef1dfeda4177987d36e1fed9f7c8daa856ff37dc",
  "hostPath": "E:/ZGmini/automation/pc-control/host.json",
  "stageBundle": "E:/ZGmini/automation/pc-control/source-bundles/source-cb0435e798d6c0a7bb70a148eea8b93e04164040",
  "backupDirectory": "E:/ZGmini/automation/pc-control/backups/source-pc-24900000-2490-4e7c-9a51-202612230016",
  "approval": {
    "grade": "B",
    "scope": "HOST_APPROVED_SOURCES_SINGLE_CAS_ONLY",
    "ref": "PENDING_APPROVAL_PR"
  },
  "backup": {
    "strategy": "VERSIONED_SNAPSHOT",
    "rollback": "RESTORE_HOST_SHA256"
  }
}
```
