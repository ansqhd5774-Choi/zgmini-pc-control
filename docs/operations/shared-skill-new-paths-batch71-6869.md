# #6869 Batch71 rename caller and ownership contracts
Product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022; controller pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Baseline 319 reconstructed from 19 original ledgers. Two new paths, no overlaps.
| Path | Blob | Classification |
|---|---|---|
| scripts/pc-writer/employment-r6-auto-publication.mjs | 8ab687b656789c95c18a7d3ff4adff3b0bfa9319 | digest-addressed persistence, restricted publication |
| scripts/iran-progress/news-analysis-scheduled-r1.mjs | 085423f550813223833846d9e4d96a50c49c1645 | scheduled orchestration, report persistence |
Symbol search returned five paths (definition, three external callers including Supply, one test); not exhaustive fixed-tree search. Both new callers' persistence functions inspected at fixed tree.
D1 renameWithRetrySync (b45c04e05e3f7dd544ad07e9e1b40d42cc9e7b7f): Windows EACCES/EPERM/EBUSY only, eight delays 25/50/100/200/400/800/1600/3200ms, nine maximum attempts, 6375ms scheduled synchronous wait. Other errors/platforms immediate. D1 save fixed .tmp, no exclusive creation or readback.
Controller common writeJson (c30be898dd62daf9413628ba3111991bb8921763): UUID temp, wx, owned flag, single rename, cleanup only after successful temp write, error phase. Supervisor wrapper handles transient failure without replay or fake heartbeat; do not substitute retry indiscriminately.
Employment R6 UUID temp wx, digest path, lstat and JSON semantic hash/date/sourceStoredAt readback; catch unlinks temp without ownership flag. Iran PID temp wx mode0600, finally unlinks existing temp even when exclusive creation fails. Static ownership risk, not reproduced incident; do not import or run scheduler. Supply fixed .next pair remains nontransactional. Separate rename primitive, temp ownership, readback and domain publication authority. No production fixes authorized or made.
Cumulative 321/3485 (199 Controller,122 product), 3164 remaining, historical denominator. No tests/live calls. Next inspect persistence regression tests and ownership failure cases; verify fixed-tree caller inventory when read route available.
