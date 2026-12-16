# Batch461 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Five full source reviews and three selected declaration/guard reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| inflation-manual-b/report.mjs | 9993b2c39c4120bc50edb5785722623758be9845 | Full: bounded status/hash projection, request identity, create-only result pair and independent byte readback. Raw result is not bound to its own run ID; current run ID is supplied by reporter. Success shape accepts empty committed map; status-specific completeness requires review. Delivery is distinct from actual execution. |
| inflation-manual-b/report.test.mjs | ad16a12283aec20d48d72fe31425c82478538414 | Full: sensitive field exclusion, request mismatch, incomplete pair downgrade and exact paired readback fixtures. Mock transport only. |
| inflation-manual-b/windows-adapter.mjs | 45c00094ef590a042f52f56e580f4f09dce8935d | Selected declarations/guards: fixed file and source provenance, Task/Event129 observation, shared lease and claim ownership, write readback. Actual Windows identity and race behavior not fully reviewed. |
| inflation-manual-b/workflow.test.mjs | 8dfc11e9e462744c5dbe7e9f707a8b8766e0d2d0 | Full: source text assertions for off-by-default issue admission, pinned checkout, separate reporter token, timeout and read-only probe. Text assertions do not certify live workflow policy. |
| inflation-sce31-b-once.mjs | 97aa661e74bb2c767ddb1d8ca1fa37a59f5fcca1 | Selected declarations: fixed source/manifest, file guards, child environment, execution/upload. Historical one-shot; actual effects and admission not certified. |
| inflation19-gas-refresh-b/gas-refresh.mjs | 725d6934fdb9cb81a500686c6d367910ff7b803f | Full: fixed historical preimage, realpath guards, one scoped GET wrapper, collector result and stored readback. Query parameter uniqueness and exact allowlist are not enforced by wrapper; injected collector and quota adapter require independent trust. Post-write mismatch throws without proving rollback; fixed zero counters are not telemetry. |
| inflation19-gas-refresh-b/gas-refresh.test.mjs | 35b0a0c77c0292294a59148f223ce60cbfec7908 | Full: isolated fixture for single provider call, stale observation, expected value, preimage drift, missing key, wrong endpoint/second request, symlink and regression. Mismatch fixture writes before rejection; test is not recovery proof. Not executed. |
| inflation19-gas-refresh-b/receiver.mjs | a25057b52c2589064604ca8a6f5489328667941d | Selected declarations: request/manifest validation, source module, baseline, reservation and execution. Historical receiver; claim and rollback implementation not fully reviewed. |

## Reuse and authority boundaries
- Candidates: bounded report projection, create-only paired readback, isolated token scope, fixed preimage, scoped provider transport and stored-data validation. Review raw run binding, status-specific report completeness, exact query scope and post-write recovery before reuse. Historical approvals do not transfer. No tests, simulation, PC execution, provider requests or operational changes performed.
- Product MJS 2176/2176; Controller 460/1309; total MJS 2636/3485 (75.64%), remaining 849; total unique assets 2652. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch462.
