# Batch492 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Three full reviews, five selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/controller-entry-import-receipt.test.mjs | 6c877a9fb5cc9f1a5d517adab9a74f2642070949 | Selected declarations/assertions: missing engine/preimage dependency, host manifest and policy failures produce BLOCKED uploadable receipts with stage and zero effects; scoped preimage import distinguished. Isolated child fixtures not executed; actual receipt upload unverified. |
| tests/controller-entry-optional-preimage.test.mjs | d5672979b8e28a72d45e6080d242602838a150b3 | Full: source ordering and conditional import checks isolate optional preimage module from ordinary operations while requiring attested staging for scoped requests. Text assertions cannot prove runtime semantics. |
| tests/controller-heavy-only-install.test.mjs | f41eadeac8acd3d569e4f03502df22ddd972893f | Selected declarations/assertions: exact two-file heavy readonly controller-only manifest, protected six-seat policy, selective overlay scope, reject extra files/workflows/infrastructure and policy drift. Historical scope does not confer current effect authority. |
| tests/controller-import-closure.test.mjs | a8ee72b9c0616c07990330baa6f71cf7b06822c9 | Selected declarations/assertions: direct/transitive imports, literal dynamic imports and re-exports, missing dependencies, regex/comment false positives and unchanged runtime roots. Static scanner fixtures do not prove arbitrary dynamic import closure or installation readiness. |
| tests/controller-improvements.test.mjs | b24bc50cfa0bd58cbf6b4453eaeae1630e56582d | Selected declarations/assertions: protected checkout scope, bounded postchecks, resource profile, readonly exact-delta planner, deletion/unclassified handling and temporary Git fixtures. Draft hashes do not authorize installation; live PC check remains separate. |
| tests/controller-intake-recovery.test.mjs | b14079dcc9b7f4b360771fc63e0a280891aa11b3 | Selected declarations/assertions: historical equivalent BLOCKED reconciliation without replay, original journal preservation, fresh CAS, uncertain outcome lease retention, pre-switch coordinator and Writer chain evidence. Historical IDs and mocked transactions are not current recovery authority or durability proof. |
| tests/controller-operating-audit-b-manifest.test.mjs | 83494f35344e8539d6c0e0af7283c6359bbe59a7 | Full: historical exact two-file manifest, source/parent/diff/byte hashes, rollback and selective pin, reject broadened target and existing operation drift. Source PASS is not execution approval; current host unverified. |
| tests/controller-operating-audit-selective.test.mjs | ae7dfe0c867ce01e9f5f77286f8e8049df5f9cea | Full: historical two-file child commit, exact hashes, unchanged common module, tested helper equality, prior A operations preserved and syntax check. Named Git and syntax tests not executed; installed bytes not verified. |

## Reuse and authority boundaries
- Candidates: fail-closed import receipt, scoped optional dependency, exact installation delta, import closure, readonly planner and conservative recovery journal. Test-only assets, not certified runtime skills. Historical approvals, static assertions and mock transactions do not confer operational authority. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 708/1309; total MJS 2884/3485 (82.75%), remaining 601; total unique assets 2900. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch493.
