# Batch329 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| sector-provisional-cycle.mjs | 9e45e775011161e866492930af7bcf4032785682 | Provisional session validation, overlap reconciliation, PIT coverage and optional local output; legacy provider acquisition path requires retirement-policy check. |
| seed-local.mjs | f17f583e800987465093fd90a0820afd41c8904c | Allowlisted remote-to-local table seed, rowid checkpoint, checksummed history reuse, bounded row groups and final foreign-key check. |
| stagflation-latest-publication.mjs | 1750f23059b454e674304f8751d8617fa0ed650f | Opt-in stored provisional score, freshness and supersession gates, input signature history, exact preimage CAS and remote readback. |
| stagflation-publication.mjs | 533fb933f5ad7264d9cb46b5d0c7aaad03db634e | Stored confirmed score projection, source digest, freshness and payload validation, CAS, no blind replay after timeout. |
| theme-ai-marketparquet-provisional-r2.mjs | 13d282378c33b52883e267c6972e63b6eb6ea0de | Pure supplied-price historical provisional scoring and overlap/lineage validation; archive entry explicitly retired. |
| theme-ai-marketparquet-readonly-r1.mjs | 725c700b059d00cc3057cfc0499ddb5073a20510 | Retired archive inspector throws through retirement helper; residual decoder is not an approved collection route. |
| theme-ai-task-mirror-r1.mjs | c809890e3be0cbc1b75eccaf8c1ca347c90215df | Task XML mirror planning/verification, release manifest digest and publication evidence admission; scheduler mutation and subprocess boundary. |
| theme-biotech-auth-r7.mjs | 2d06c0035c50f7041ff9cfa90b37ad64fa5dfd7b | Existing credential chain adapter with expiry validation and bounded Wrangler identity refresh; sensitive authentication effects. |

## Reuse and authority boundaries
- Candidates: resumable row-group checkpoints, source/output digest binding, provisional-versus-confirmed separation, supersession and exact preimage CAS/readback, task definition verification.
- Sector provisional source contains a quota-wrapped legacy provider path; active admission and owner retirement must be checked independently. No provider restoration or invocation. Injected snapshots and overlap checks are not independent provenance.
- Seed script is a top-level mutating operation: remote schema reads, local schema execution and INSERT OR REPLACE, temporarily disabled FK enforcement. Rowid progress and row counts do not establish a stable remote snapshot or exact row integrity. Final FK check is not a substitute for source verification; no general migration approval.
- Stagflation modules distinguish confirmed and provisional outputs, preserve newer records and use body/timestamp CAS. Gzip limit is not a plain-text input cap. Publication flags and derived record fields are not independent authorization; remote readback may remain unknown after transport errors.
- Both AI archive entrypoints call the retirement helper. Do not reactivate them; supplied-price pure calculator is a historical research candidate only, dependent on trusted lineage.
- Task mirror can modify Windows scheduling if invoked; release hashes and existing output evidence do not authorize deployment. Authentication adapter handles sensitive credentials and may trigger OAuth refresh via subprocess; never expose tokens or promote as unrestricted skill. No credential access, subprocess or scheduler invocation.
- Selective static review, tests executed 0. No PC/provider/D1/CI execution, operational changes or global executable skill promotion.

## Inventory
- Product 1307; Controller 292; total 1599; MJS 1583/3485 (45.42%); remaining 1902; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch330, next eight unregistered Product MJS.
