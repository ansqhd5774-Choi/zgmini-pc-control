# Batch567 — Controller MJS 정적 조사 완료

- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 9, duplicate 0, two source SHA checks and returned-content equality 9/9. Selected excerpts reviewed 9; tests executed 0.
 
| Path (writer-config-b/) | Blob SHA | Classification |
|---|---|---|
| report.mjs | 1e3c4c6ef1280c3000c910e356b63cbdfd7489cf | Sanitized report and authorized paired delivery |
| report.test.mjs | 6cca04fd9ed9448896e4daa734da89b521ccfe10 | Report and race fixtures |
| result-pair-atomic.mjs | 1b89a7232d931ad8d6b185ca67f941fada16e6f7 | Atomic result pair and byte readback |
| result-pair-atomic.test.mjs | dd120bdc5bf7032792fa56cdce9fb1e9646b9474 | Conflict and lost response fixtures |
| result-pair-test-fixture.mjs | 93467debe21218b3c8ed870339ac99267d14b021 | Mock Git API fixture |
| run.mjs | ecc6def733fe804eadf37454b89b297ed67de4a8 | Pinned manifest authorization |
| run.test.mjs | cb3c7e7f52f4edbd71b594907b09fb8c6ade56f6 | Manifest drift and CRLF tests |
| transaction.mjs | db21fa5c86d6ac26a63f2644368857a9c5de9a70 | Scoped CAS, backup, ACL, lock and rollback |
| transaction.test.mjs | 296c695e8b8520d7b2a94c770f04631334b30d44 | Rollback, contention and recovery fixtures |

- Controller 1309/1309; Product 2176/2176; MJS 3485/3485; total unique paths 3501 including 16 non-MJS. Prior duplicate register unchanged.
- Reuse candidates: atomic paired result delivery, byte verification and conflict reconciliation; authorization and config effects remain operation-specific.
- Existing import, preview ACK/readback and symlink coverage findings retained. No operational changes or runtime validation. MJS completion is not project completion.
