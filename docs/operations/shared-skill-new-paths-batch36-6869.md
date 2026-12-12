# #6869 Batch36 product static survey
Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Twelve new product paths distinct from B32 product ledger (B33–35 control only). Static exports and excerpts.
| Path | Blob | Classification |
|---|---|---|
| scripts/pc-writer/collection-checks.mjs | 217f8b48d63a58c1101469e39eca28c5747a9942 | separate check outcome and last success; cache/deferral not success |
| scripts/pc-writer/collection-health.mjs | 872a59fcca52e418a97c35bc3711e664b7902a57 | shared health aggregation and storage |
| scripts/pc-writer/collection-events.mjs | 77e309971027f56720a369cfb04f349f0ddec4f4 | bounded diagnostic projection and provider deltas |
| scripts/pc-writer/expanded-collection-health.mjs | da75ae83fcdfd52bb7a4ae168c9965e8c4acf822 | date validation candidate; fixed universe domain |
| scripts/pc-writer/additional-collection-health.mjs | db58a6de9ea47c2c500b3d2528cc1558d0140a35 | active lane classification; retired AIS excluded |
| lib/collection-resource-assessment.mjs | 3102264c0097566384d3148f8633d62faf7981d7 | resource diagnostic, not transport verdict |
| worker/collection-health.mjs | 361562c4e5b1b1c7e9af9950972fa971dd891a36 | stored fixed-key summary, eight-day window domain |
| worker/market-collection-jobs.mjs | 9539c3a911301b59ca60e72e7173d1d3ae3ef1a1 | shared registry, 13 core lanes |
| scripts/pc-writer/collect-local.mjs | 078ef0f5f0e14c2c0b5a51f6a2fb37aaefe2f7fe | collection orchestration; restricted runtime |
| scripts/pc-writer/run.mjs | ec4f47222d370cd27a4e1e61f043359747cd445d | pinned source and publication gate |
| scripts/pc-writer/theme-publication-recovery.mjs | 0de4beb5b12cf53bcb72843e584585563e8f13b5 | fixed recovery transformations; exclude generic execution |
| scripts/pc-writer/d1.mjs | b45c04e05e3f7dd544ad07e9e1b40d42cc9e7b7f | JSON digest, bounded Windows rename retry, save/read; credential and D1 binding restricted |
Discovery result company-rpo-publication-store.mjs returned 404 at pin; excluded and replaced with d1.mjs. Fixed .tmp save path does not establish concurrent-writer safety; SQL regex not standalone security boundary. JSON digest distinct from raw byte digest. No runtime tests or production changes. Cumulative 229/3485 (199 control,30 product), remaining 3256. Next inspect D1 diagnostics/transient and local storage helpers.
