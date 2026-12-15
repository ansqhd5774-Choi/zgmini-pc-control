# Batch324 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| ionq-supplemental-publication.mjs | d2b9867a253678422a37eb1cad4cc9eb48874f87 | Existing Writer adapter; process-local active set, bounded ledger, archive fingerprint, delegated publication. |
| korea-publication.mjs | 6bf95547fc32a8d18aedd31b3db9e98f48a0d428 | Completed-date checkpoint and methodology admission; FK-ordered immutable inserts, independent factor/composite readback. |
| korea-publication.test.mjs | 2aa62d2b3f8071473b200f0f8014b4efb50d90cd | Nine tests covering checkpoint mismatch, in-memory FK/idempotence, seven readback scenarios. |
| korea.mjs | 6f7c17a4ddfcc725ac3fc5e8c95b237afafa59e5 | Bounded date count and ten-date query groups; hashed cache, identity/count validation, date metadata drift detection, local result storage. |
| liquidity-r2-refresh.mjs | 4931d30dd65c63227644cda5d9224c1e72eb4824 | Pure methodology-specific display refresh predicate; distinguishes absent fields from valid null/empty history. |
| local-db.test.mjs | 11f15edd29a12bbb5fab0786d550bf86dd38f664 | Temporary SQLite persistence, bind/first and rollback fixtures; encoded environment value preservation and cleanup. |
| market-breadth-us-r1.mjs | f4ad335aad92a1e3f0570f17d66af9a182175d30 | Latest-session audited universe and 98% coverage; paired current/daily publication, preimage CAS, newer-record preservation and dual readback. |
| market-calendar-dec31-er1-score-publish.mjs | 348ca72efcfcbd7460003fb3d8d0ff5013213cd7 | Fixed 38-issuer saved actual-only score, derived contract and size gate, exclusive staging/lock, source HEAD checks, monotonic D1 publication and readback. |

## Reuse and authority boundaries
- Candidates: scoped in-process admission, FK-ordered append-only publication, independent readback, bounded date-group cache, explicit missing-field detection, audited coverage, paired-key reconciliation and source-pinned derived output.
- Supplemental active set is process-local only; retain existing external Writer ownership. Archive fingerprint is metadata, not content hash. Delegated effects and ledger implementation not independently certified.
- Korea readback verifies date, methodology and factor/composite JSON, not every stored column or checkpoint. Conflict-ignore preserves existing rows; do not infer transactional guarantees from statement order. Calculation checks date metadata drift, not a complete immutable DB snapshot; cache and results write local files.
- Breadth preparation reads stored data; publication has separate remote effects. Dual readback checks body equality, not timestamp equality; atomic batch behavior depends on remote implementation. No replay or repair authorized by this survey.
- December ER1 is fixed-purpose, not general execution authority. Staging precedes lock acquisition, and source HEAD checks do not establish clean working-tree bytes. Monotonic timestamp upsert is not exact preimage CAS; an already-equal body takes a no-write path. Git subprocess, local writes, credential-backed D1 and lock cleanup are real effects if invoked; reported counters are not independent proof of absence of effects after errors. No invocation or credential access.
- Two test assets; static review only, tests executed 0. No PC/provider/D1/CI/subprocess execution, operational changes or global executable skill promotion.

## Inventory
- Product 1267; Controller 292; total 1559; MJS 1543/3485 (44.28%); remaining 1942; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch325, next eight unregistered Product MJS.
