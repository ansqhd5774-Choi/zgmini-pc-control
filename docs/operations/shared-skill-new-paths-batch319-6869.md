# Batch319 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| growth-r2-saved-factor-history.mjs | ab06fd304d4e33ae02707dc2bb21f5fecf08a050 | Stored score-only trend attachment with same-lineage validation, date alignment and conflicting-day exclusion; mutates supplied object, not disk; no PIT claim. |
| inflation-a401-baseline23-readonly.mjs | 7027e335783ec5a8dc71d189c4b248162933377b | Fixed source scope and exact 23-item baseline validation; read-only SQLite and existing WAL sidecar requirement to avoid sidecar creation. |
| inflation-a407-integrity-readonly.mjs | 4e6b612fc963f01914b68acd9893e82939cdaa77 | Fixed private source integrity inspection, bounded path digest, PIT snapshot hash and checkpoint checks; read-only DB with existing sidecar guard. |
| inflation-causal-bls8.mjs | cf28c092df472260d150d4ed334d2df2d22f4a88 | Quota-injected BLS collection, response bounds, series normalization and quarantine/last-good merge, staged rename and readback; network and local effects. |
| inflation-causal-candidate-bls3.mjs | bd5cb58c53511e65f7060d928c06a2a9bbdd3941 | Group allowlist, strict CPI/PPI parse, redirect denial, bounded stream, raw evidence archive and prior backup; local and provider effects. |
| inflation-causal-candidate-bls3.test.mjs | c350af7a868aa382227226984152087d398f670b | Fixture tests for missing months, duplicates, independent group collection, revision merge, last-good preservation and pre-network guards. |
| inflation-causal-candidate-census-m3.mjs | 32a9d5648d8afad40b1b39509c0d48c846a53337 | Census manufacturing inventory normalization, strict numeric contract, bounded response, year planning, raw archive/backup and atomic file replacement; quota-injected network effects. |
| inflation-causal-candidate-census-m3.test.mjs | d910f8b9c46c13a7c8ec928e21783c437de8c136 | Fixture tests for optional/duplicate headers, missing and conflicting values, partial year recovery, historical coverage planning, invalid prior and credential guard. |

## Reuse and authority boundaries
- Candidates: conflicting observation exclusion, exact baseline cardinality, fixed-scope bounded digest, WAL sidecar precondition, quota-injected bounded provider reads, partial-source quarantine, content-addressed archive and last-good preservation.
- Growth trend helper mutates caller object and does not attest historical source availability. A401/A407 require fixed PC source scope; SQLite readOnly alone does not guarantee no sidecar creation. Existing sidecar checks are not proof of OS-wide immutability.
- BLS and Census collectors require approved quota/credentials and can write local source files. Atomic rename is not multi-writer CAS; retain existing lease. Fixture tests are not live provider evidence or authority to execute.
- Related test paths mapped: tests/growth-r2-saved-factor-trends-1343.test.mjs, tests/inflation-a401-baseline23-readonly.test.mjs, tests/inflation-a407-integrity-readonly.test.mjs, tests/w01-inflation-bls8-partial-recovery.test.mjs. Two additional test assets included above. Tests executed 0.
- Selective static review of long files, not full dependency/security audit. No PC/SQLite/provider/D1/CI/subprocess execution, production changes or global executable skill promotion.

## Inventory
- Product 1227; Controller 292; total 1519; MJS 1503/3485 (43.13%); remaining 1982; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch320, next eight unregistered Product MJS.
