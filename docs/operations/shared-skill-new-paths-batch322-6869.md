# Batch322 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| inflation-causal-candidates-public-7-preview-r1.mjs | cffbdff99d489d9ad852b663cd712f3550e34c40 | Fixed-home stored-source projection, seven-row research display, strict numeric/date parsing, per-row missing diagnostics and public schema validation; optional history callback. |
| inflation-causal-gas-electric.mjs | 42fbde719eba08067524030c10897e05604df13a | Quota-injected bounded FRED gas and EIA industrial electricity acquisition, facet confirmation, daily/monthly normalization, source archive and staged local readback. |
| inflation-causal-public-auto-publication-r1.mjs | 58a6691514fc6080c850e961ce34580c8cc75d25 | Full 19-row validated preview, remote checkpoint regression/conflict and metadata-only no-op checks, local staged projection readback, delegated D1 write and remote equality verification. |
| inflation-causal-public-auto-publication-r1.test.mjs | 4bfc861d6a3d4a81522a7d1a011c8f839f687ba5 | Ten named tests for wiring, canonical home, incomplete source, metadata no-op, actual data advance, remote regression/conflict and staging readback. |
| inflation-causal-public-preview-r1.mjs | 497681a45417986395d3f812d0da555a3e24755d | Stored 19-source summary projection, bounded file validation, PIT chunk metadata, read-only SQLite, per-series errors and optional history capture. |
| inflation-causal-public-publish-r1.mjs | 81ae7918b0d767733a013d2875b9f7ee564ac71d | Explicit dry-run/apply CLI, complete preview requirement, dual-source gate and isolated delegated D1 publication; fixed confirmation flags. |
| inflation-causal-recurring-r1.mjs | 14b13014e375c94225ae7382380cfdf51cf15153 | Default-disabled release-driven collection, separate daily gas approval, checkpoint and cooldown, metered quota, last-good partial preservation and calendar evidence filtering. |
| inflation-causal-recurring-r1.test.mjs | b9828fb312c362c2c8b9a92b78a4b5b7b659c0eb | Fixture tests for release timing, checkpoint monotonicity, quota bounds, independent failures, partial preservation, trusted calendar fallback and recurring retry policy. |

## Reuse and authority boundaries
- Candidates: bounded stored-source projection, exact source cardinality, facet confirmation, staged projection readback, semantic no-op comparison, monotonic checkpoint, dry-run/apply separation, scoped recurring admission and cooldown.
- Preview modules use stored inputs; read-only SQLite may still have WAL sidecar effects, and callbacks are caller-controlled. Zero declared writes is not independent runtime proof. Gas/electric collectors have provider and local filesystem effects; preserve quota and lease boundaries.
- Auto publisher writes a local staged artifact before delegated D1 publication. Manual publisher checks dual source and explicit CLI confirmation, neither is independently audited here. Delegated writer semantics and actual authorization not certified. No runtime invocation.
- Recurring collector requires existing approved Core lane and quota; configuration flag alone is not execution authentication. Failed-calendar fallback checks source state and official origin; these fields alone do not establish external authenticity. Distinguish unchanged monthly release from daily gas closure and partial last-good storage.
- Two included test assets; selective static review of long modules and test bodies, tests executed 0. No PC/SQLite/provider/D1/CI/subprocess execution, production changes or global executable skill promotion.

## Inventory
- Product 1251; Controller 292; total 1543; MJS 1527/3485 (43.82%); remaining 1958; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch323, next eight unregistered Product MJS.
