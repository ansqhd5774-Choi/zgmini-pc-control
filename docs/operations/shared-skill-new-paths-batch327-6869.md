# Batch327 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| marketparquet-paid-store.test.mjs | fdc77eb8d95eda0de785bdcb2a298f2cde27d221 | Thirteen named tests for bounded resume, asset isolation, entitlement, credential separation, tamper detection, collision preservation and one-time capacity handoff. |
| paid-composite-breadth.mjs | 56aaaa5f47130cd8ca6609622bdee48c0c8d6a27 | Read stored publication evidence and digest-bound derived body; unavailable fallback when validation fails. |
| probe-ici-combined-flows.mjs | 8a7f68133880a60ebf0a77d6b387358e04ccb89b | CLI adapter for live ICI provider probe, summarized observation metadata and latest row, non-ready exit status. |
| provider-task-scope-1980.mjs | f6cb5b204d45ab75a26795822c482a2877c1741c | Dated static five-task action-hash evidence registry; no execution logic. |
| publish-stagflation.mjs | d4ec914221f46a2cf7744ef10a177f0c3ad97d68 | Separate prepare/publish CLI, configuration and selected source checks, exclusive lock, read-only stored inputs, delegated D1 publication and report. |
| publish.mjs | e34bc6f516544f2631bcb9bfd9f8effa45a14fdf | Complete market contract, lease and previous timestamp guard, daily/current and liquidity history plan; claim/release recovery and pending-ledger readback. |
| quota-policy-inflation-candidates.test.mjs | a0b2a75b552fa0ab5e7c4a87b2fd79b9c65680b2 | Three tests for official host routing, spoofed hostname rejection, quota policy and existing mappings. |
| quota-runner.mjs | 08c3938a4b22a5267cb8f61bd0836a90c6e48428 | Plan/observe/enforce CLI, publication compatibility preflight, exclusive process lock, bounded child cycle and publication event ledger. |

## Reuse and authority boundaries
- Candidates: digest-bound result reuse, explicit unavailable fallback, dated task evidence, bounded child process, lease reconciliation, publication preflight and exact provider hostname policy regression fixtures.
- Paid breadth reader trusts a saved report and digest; not a fresh independent remote readback. Files are read without explicit size bounds in this adapter. Paid-store fixtures are not evidence of actual paid entitlement or deployed behavior.
- ICI CLI would invoke a provider and emit the latest observation row; not an offline or necessarily redacted probe. Task action hashes are dated recorded evidence, not current runtime verification or execution authority.
- Stagflation prepare also creates a lock/report, runs Git and opens SQLite; read-only SQLite may still involve sidecars. Top-level CLI is not a side-effect-free import. Publish flag/config and selected dirty checks do not independently certify credentials, all dependencies or approval. Unknown existing locks are preserved.
- Market publication relies on remote batch semantics for lease/timestamp guard and grouped effects. Readback verifies current row, not every historical side effect. Timestamp guard is not full body preimage CAS. Transient lease claim/release recovery uses observed ownership, not blind retry. Pending ledger is not independent proof of a committed mutation.
- Quota runner defaults to observe unless enforce flag is supplied; plan is separate. Publication preflight may block publish while collection still runs. PID liveness is not a robust ownership identity; interrupted-lock rename and final unlink require concurrency review. Child timeout and report files do not independently certify absence of partial effects; existing checkpoints may be stale. Preserve existing controller authorization and shared quota constraints.
- Two test assets; selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1291; Controller 292; total 1583; MJS 1567/3485 (44.96%); remaining 1918; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch328, next eight unregistered Product MJS.
