# #6869 Batch46 historical ledger reconciliation
Audit scope: B32 consolidated path ledger, B36–42, B44–45, B43 contract evidence at branch codex/shared-skill-library-20261212.
- B32 rows: 163 controller + 18 product = 181 paths (9 controller rows are P1 prior evidence labels, not independently rehashed).
- B33–35: their detailed ledgers are absent at the named paths; historical cumulative controller count 199 implies 36 additional entries beyond B32. Those 36 are retained as historical reported credit, not independently enumerated in this audit.
- Product batches B36–42: 63 entries. B44: 7. B45: 7. One duplicate across B44/B45: tests/diagnostic-layer-batch-a-components.test.mjs, same blob 0a7ace05b250f2657478000f6eba71782ef96840.
- Product unique new entries B36–45 = 76, not 77. Product cumulative = 18 + 76 = 94.
- Controller historical cumulative = 199. Total cumulative = 199 + 94 = 293, not 294. Corrected total = 293/3485 = 8.40746%, displayed 8.41%. Remaining = 3192.
- B43 contract ledger contributes semantic evidence only; no unique path count.
- B32+ B36–45 raw path table has one duplicate. B33–35 detailed path list unavailable in this branch, so cannot claim exhaustive global uniqueness.
- Gates 0/6. Static reviews only; no runtime tests executed, no production code changed.
Next: retrieve missing B33–35 detailed records from Git history/branch commits; enumerate repository tree at pinned SHAs and classify exact candidate denominator before asserting full inventory completeness.
