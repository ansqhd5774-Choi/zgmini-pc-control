# Batch535 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 1, selected functions/assertions 7.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/writer-request.test.mjs | 3d65a895196fb6a64b818724758e1dc8a6bcb55a | Full test: submission identity, manifest and CAS checks, exclusive receipt and reconciliation without repeated POST. |
| theme-generic-a/controller/approved-runtime-inventory-readonly.mjs | ad52d6b129d9f03ca111e0755cc1f454039dbd8d | Selected functions: reusable read-only profile registry with pinned manifest, safe path resolution, bounded hashes and task metadata projection. |
| theme-generic-a/tests/approved-runtime-inventory-readonly.test.mjs | cd831790255665c55c8eaf032d5d7615daca5e26 | Selected assertions: isolated fixtures, missing paths, malicious selectors, symlink rejection, output bounds and registry selection. |
| tools/ai-software-v2-register-once.mjs | a7e02600f4258263faec042cd3bea644f334e303 | Selected functions: task-specific one-shot registration with source validation, exclusive reservation and result upload/readback. Mutating, not generic execution. |
| tools/apply-r6-host-overlay-b.mjs | 534f30f39cd0a15034c533f7a9870ca89b6517ad | Selected functions: task-specific approved host overlay with fresh idle observation, exact CAS, backup, readback and rollback. Mutating. |
| tools/automation-status.mjs | 1ad66db7b35d8f185847e44747c1effd96992d8c | Selected functions: read-only status aggregation, bounded local observations and remote runner/workflow queries; evidence scope and unknown states separated. |
| tools/bootstrap-maintenance.mjs | 3145686a2818bc64ddb550bb883e62b1ab836402 | Selected functions: Windows-specific maintenance bootstrap, pinned checkout and self-tests, installation and startup creation. Mutating, one-off. |
| tools/c996-source-checks.mjs | 4038dd5738aae914f78d91c16907fdf0c91c0e7d | Selected functions: change-based CI group selection, bounded comparison retrieval and scoped test execution; development-only candidate. |

- Reuse candidates: bounded approved inventory and status projection, scoped CI selection, receipt reconciliation fixtures. Mutating registration, host overlay and bootstrap remain task-specific; historical approvals confer no live authority. No reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1052/1309; total MJS 3228/3485 (92.63%), remaining 257; total unique assets 3244. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch536.
