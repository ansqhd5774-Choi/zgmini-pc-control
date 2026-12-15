# Batch315 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| company-submissions-publication.mjs | f6c968c51f658b5bfda48d52d6e05504a09e72d5 | Identity-scoped D1 publication, source hash rechecks, monotonic comparison, durable SUBMITTING ledger before single CAS, exact readback and uncertain outcome reconciliation. |
| company-submissions-refresh-store.mjs | bdafd0efb3852c5bff9e470baf892c5dc0b78fc5 | Issuer/date-bound exclusive claim, source and validator hash binding, backup and staged replacement with fsync/readback, ownership and result receipts; uncertain claim retained. |
| composite-history-selection.mjs | 355e2693740d83c15a6a6eca4de38f65dea1be34 | Pure historical selection separating comparable inflation lineage from published trend and filtering incompatible paid breadth domain. |
| composite-observed-archive-r1.mjs | d6d38c12312a63145a4d1ce0750f3a96d309e2e1 | Current checkpoint-bound local score archive, duplicate signature plus score check, size guard, D1 timestamp-gated publication and exact readback; not exact preimage CAS. |
| consumption-r4.mjs | b0adc7bf115450306a46fb3cc6681a681be9c98e | PCEC96 CSV parser, daily stored input reuse, timeout, history uniqueness, hash readback and current-vintage calculation. Provider and local DB effects. |
| consumption-r5.mjs | bb765a8d8f0b72fa622de1904dae05d9117f77aa | Nine-group staged BEA/FRED collection, per-group freshness and hashes, pending-to-accepted promotion without timestamp renewal, stored-only no-fetch boundary, read-only overdue job selection; local writes and provider effects. |
| consumption-r65-history-audit-2223.mjs | 1967204b64528c6c055d0b21937b01e0697cc799 | Explicit read-only SQLite snapshot transaction, bounded gzip decoding, accepted/pending/stage lineage audit, saved vs revised history replay, backcast parity and actual-history precedence verification. |
| core-origin-wmi.mjs | ac49a7ea2c3e6d43b819bcd8bfa95363b15d3c55 | Windows WSH JScript fixed scheduler/WMI read-only origin probe, bounded instance/process enumeration, exact command and ancestor time checks, sanitized enum output. Not a normal Node module. |

## Reuse and authority boundaries
- Candidates: durable pending effect receipts, scoped cooperative file claim and backup, lineage-aware historical selection, checkpoint-bound archive, stage freshness and resumable promotion, read-only replay, bounded process-origin evidence.
- Company refresh store explicitly requires existing Core lease and cooperative writer ownership; not OS-wide atomic CAS. Publication requires authenticated caller identity/source/lease. Composite archive writes local and D1 records; its timestamp-only SQL predicate is weaker than exact-body preimage CAS. Default publication batch of 24 is caller configurable without visible strict cap validation. Do not present readback as proof of absence of concurrent overwrite.
- Consumption R5 storedOnly prevents provider fallback but may promote saved pending input, so it is not read-only. Stage freshness differs from historical point-in-time availability. R65 audit explicitly says saved daily rows may be overwritten and current-vintage replay is not PIT. WMI probe is fixed Windows-only WSH code; process ancestry is evidence, not authorization or cryptographic identity. No probe executed.
- Related test paths mapped: tests/company-submissions-core-bridge.test.mjs, tests/company-submissions-initial-intake.test.mjs, tests/company-submissions-publication-store.test.mjs, tests/company-submissions-refresh-store.test.mjs, tests/composite-observed-archive-r1.test.mjs, tests/composite-observed-continuous-r1.test.mjs, tests/consumption-r4.test.mjs, tests/consumption-r5-collection-isolation.test.mjs, tests/consumption-r5-public-minis-1347.test.mjs, tests/consumption-r5.test.mjs, tests/consumption-r65-backcast.test.mjs, tests/consumption-r65.test.mjs, tests/r4-composite-observed-route.test.mjs. Filename mapping only; no dedicated WMI test identified by this targeted search; tests executed 0.
- Selective static review, not full dependency/security audit. No PC/SQLite/provider/D1/CI/WSH execution, production changes or global executable skill promotion.

## Inventory
- Product 1195; Controller 292; total 1487; MJS 1471/3485 (42.21%); remaining 2014; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch316, next eight unregistered Product MJS.
