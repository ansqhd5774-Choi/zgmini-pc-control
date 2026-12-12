# #6869 Batch34 new static paths
Pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Twelve paths fetched and deduplicated against B32/B33. Static exports and excerpts only.
| Path | Blob | Classification |
|---|---|---|
| agent-handoff/contract.mjs | aa18f76c92b6ad30660604fa9260b9f24182e370 | fingerprint candidate; identity and transitions domain |
| agent-handoff/route.mjs | 1280b2f71e5963090888f7906a90d635a7890be5 | deterministic duplicate detection |
| agent-handoff/queue-priority.mjs | 5178eb3b531e9f48c7f4ac9bc13888219425ed6a | timestamp parsing candidate; advisory weights domain |
| agent-handoff/work-progress-contract.mjs | fbc1240def07782ea9988dcfd5a554ae1593c641 | exact schema and receipt domain |
| agent-handoff/queue-board-runner.mjs | 331666b70e4dd1f9a5d01b9ee82e5ca2da569709 | bounded map and pagination candidates |
| agent-handoff/work-progress-broker.mjs | c59d08a8ad1d2e7f13bd44d211e588528dea53d6 | authenticated comment mutation domain |
| writer-b/contract.mjs | 7688a5b156cdb7a6332ef8c4337e9699d6aee1d0 | digest candidate; authorization excluded |
| writer-b/import-availability.mjs | a2d9f03151567c6abeb8efd6eff607d705f420cf | literal relative import analysis only; computed imports/package resolution not covered |
| writer-b/installer.mjs | f2927b3cc69ac0574b822573dc052ade4602aec3 | preimage and candidate verification; authorized transaction not generic |
| tools/handoff-maintenance.mjs | 26046a9d00dff1e65833dfce115de8c116b84141 | backup/identity checks; operator-only mutation |
| tools/controller-update-plan.mjs | 086577bc6a5be8a92367ff4f9d70db66054996fc | safe path and delta planning; no approval |
| tools/independent-cas-bundle-verifier.mjs | 279c7168ae5859b34e2d0c0912f9d59dc19a3a4a | bundle integrity and static closure candidates |
Cumulative 205/3485 (187 control,18 product), remaining 3280. No semantic equivalence, runtime tests or production changes. Next dedup B32–34 and survey additional CAS/product modules.
