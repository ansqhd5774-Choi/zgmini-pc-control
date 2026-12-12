# #6869 Batch38 quota and execution static survey
Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Seven new paths after dedup B32/B36/B37; core-release-native already listed. Four guessed paths returned 404 and excluded: local-publish, provider-quota, sec-shared-limiter, local-store.
| Path | Blob | Classification |
|---|---|---|
| scripts/pc-writer/quota-fetch.mjs | a3997481f82875776fb4c8d8d6cd2b617f6037b7 | injected fetch wrapper; shared coordinator required |
| scripts/pc-writer/quota-policy.mjs | f0ac0c56d0f4733200fc6d6504f418bf49021ad0 | provider-specific policy, not independently validated current limits |
| scripts/pc-writer/quota-ledger.mjs | 75521c1e58add44dac8d9b17f17d5fb63b4d57b0 | reservation lock candidate; independent from Core lock |
| scripts/pc-writer/sec-request-controls.mjs | 84bde23fa3bc4472a8458ab32461ccababb2847d | bounded shared permit and retry classification; global scope prerequisite |
| scripts/pc-writer/local-cycle.mjs | ddae2942f45cb711478cabb2026e1912f6475f9e | pinned cycle orchestration, restricted |
| scripts/pc-writer/install-local.mjs | 234bdfa6a2d4e576a9acb6a9c4c10d251374594d | verified run prerequisite, scheduler mutation |
| scripts/pc-writer/install.mjs | c078f950220df96ab176d5c4dbf34be2c8cc2da9 | publication enable and verified run prerequisite, scheduler mutation |
Static exports/excerpts only. No runtime tests, production changes or new gate. Cumulative 244/3485 (199 control,45 product), remaining 3241. Next discover exact pinned dependencies from imports instead of guessed paths; inspect reservation and retry contracts.
