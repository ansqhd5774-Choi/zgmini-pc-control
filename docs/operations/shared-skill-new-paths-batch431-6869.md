# Batch431 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Three shorter sources reviewed in full; five longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/kfg-rev7-canary.mjs | 3b767d2f71f06c5fa5a19458f03333e01c15ada8 | Temporary research-only handler, POST and operator admission, bounded inputs, credential presence and explicit execution summary. Not production authorization. |
| worker/kfg-v2-canary.mjs | 6cb1b384bd0d2e83408216ae93108e5e62e64f36 | Temporary operator-gated handler with requested limits on dates, requests, concurrency and retries; reported lease release is not independently verified. |
| worker/kfg-v2-postcheck.mjs | 9d41368fdeb6bbe4613991e44da655ec45de2df2 | Selected declarations and queries: coverage/readiness summary, distinct dates, duplicate pairs, persisted checkpoint and date range admission. |
| worker/korea-composite-v2.mjs | b34bb37d69b1472c559698b270ad7726011ad3d1 | Selected helpers for series deduplication, ratio, rolling normalization, smoothing, event normalization and cached input acquisition; dedicated formula not approved for reuse. |
| worker/korea-composite.mjs | 1f68d393fedc1e946daa22b83c4749e77ab6aa84 | Score range and weight checks, common-date component pairing, duplicate-conflict handling attempt, bounded history and stale-state classification. Conflict persistence across repeated duplicates not certified. |
| worker/korea-funds.mjs | 7c5c4f279a3f2fb65d45a1746a16713c3a58eed2 | Selected stored snapshot normalization, progress/history reader and explicit unavailable/public response entry points. |
| worker/korea-market-backfill.mjs | 67bb1c0989eb833515bd06125df646a8beecc4be | Selected checkpoint shape/order checks, bounded run configuration, process-local store reentry guard and request hard cap. |
| worker/korea-market-d1.mjs | 9b07ae7c203598b807a982d03bad357dba07dd25 | Selected research freshness, write-usage aggregation and stored snapshot/checkpoint validation declarations and predicates. |

## Reuse and authority boundaries
- Candidates: bounded operator admission, persisted postcheck summaries, normalized series handling, common-date score admission, stored snapshot readers, checkpoint validation and request/write accounting.
- Temporary Canary routes are historical research references, not deployment or execution authorization. Existing Korean market methodology, provider rights, operator permissions, collection ownership, schedules and storage/publication authority remain unchanged.
- Security effectiveness, actual request limits, lease release, duplicate conflict persistence and multi-process exclusion are not independently certified. No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2123; Controller 292; total 2415; MJS 2399/3485 (68.84%); remaining 1086; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch432, next eight unregistered Product MJS.
