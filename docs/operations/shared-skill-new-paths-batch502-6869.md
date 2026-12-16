# Batch502 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Six full reviews, two selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/independent-cas-operation-router.test.mjs | 43528bd365e76f868b119113cbf60300337586ae | Full: four fixed operation routes, malformed/prototype key denial and frozen registry. Test-only routing contract, no execution authorization. |
| tests/independent-cas-projection.test.mjs | caa1c3bd2e87366b0bb239aa191fabef4ca3627b | Full: manifest/runtime/startup/receiver freshness and lease/recovery evidence projection; incomplete evidence UNKNOWN and PASS explicitly non-authorizing. Synthetic evidence not live host proof. |
| tests/independent-cas-readonly-dispatch.test.mjs | 4a031cfc1a03853891e775b0680b7fae41721677 | Selected declarations/assertions: durable non-authorizing receipt, missing observer before claim, batch isolation and duplicate identity denial, terminal result reuse and concurrent finalize reconciliation; mixed outcome PARTIAL. Actual persistence/concurrency unverified. |
| tests/independent-cas-receipt-concurrency.test.mjs | 7598a684d88dfc534f5293e990e4c05a669405b4 | Full: sixteen worker-thread claim fixture expects single claim, competing terminal writes retain first result, traversal rejection, non-authorizing results. Tests not executed; no measured concurrency or durability proof. |
| tests/independent-cas-receipt-path.test.mjs | a184f6f9588acd39bcaae8a3e2fb258e42a40bad | Full: invalid identifiers, symlink receipt and junction ancestor denial, component-wise trusted directory creation. Temporary fixture writes only in intended tests; actual ACL and filesystem behavior unverified. |
| tests/independent-cas-receiver-dispatch.test.mjs | 5bbd72653744daf132a427c4fd522fc80caf3e41 | Full: exact installed Watchdog hash and enabled write/system policy required, wrong scope or drift denied. Historical fixture policy not permission to enable or invoke receiver. |
| tests/independent-cas-remote-refresh-contract.test.mjs | de2d1cabe4b732383d5e23a44d59cd7046f09e5d | Full: exact request/runner/source/mode/scope/preimage binding, legacy/current refresh separation, extra fields denied. Ordinary B spec validation permits absent human approval flag by test design; binding alone explicitly not Windows execution authorization. |
| tests/independent-cas-research-execution.test.mjs | e0995415c675594e55796c7a834573870942a208 | Selected declarations/assertions: generic pinned exported function, bounded private/public result separation and duplicate reuse, source/tree/path checks, effect isolation, resource wait and uncertain launch no retry; readonly SQLite and write/ATTACH denial. Partial review; sandbox effectiveness and actual execution not verified. |

## Reuse and authority boundaries
- Candidates: frozen routing registry, non-authorizing evidence projection, durable receipt claim/finalize, trusted path checks, exact refresh binding and research isolation tests. Test-only assets, not certified runtime skills. No permission expansion; contract validation is not execution authority. Tests executed 0; operational changes 0.
- Prior Batch499/500 duplicate import finding remains recorded; no new remediation or live impact verification in this batch.
- Product MJS 2176/2176; Controller 788/1309; total MJS 2964/3485 (85.05%), remaining 521; total unique assets 2980. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch503.
