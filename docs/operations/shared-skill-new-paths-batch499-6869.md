# Batch499 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Five full reviews, three selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/er1-nov30-entry.test.mjs | eda47d713b0046764ae11d323e0bf75abc71037b | Full: exact historical owner/repository/sender/author and Main admission, immutable dates/source, extra command refusal. Historical scope not current authorization. |
| tests/er1-nov30-forecast-shadow.test.mjs | 7c5fc460f2baf4037cbb3e4d3c152ca93f2665a2 | Full: fixed owner/source and 30-day private/Core aggregate, partial coverage not verified score, no raw rows or effects. Duplicate PINNED_SOURCE import binding visible; potential parse failure, not executed; flag for later validation. |
| tests/er1-nov30-original-vintage.test.mjs | 240eff38650289b22ba13f82b80a2e6bae1f5fa3 | Selected declarations/assertions: original date-keyed vintage, no current substitution, chronology and cohort hash, bounded nearby archive scan and dedup, sanitized aggregate. Actual historic data unverified. |
| tests/er1-nov30-saved15-readonly-entry.test.mjs | 3c252f1567e2d3d68039bc17dab25744e4c1aed7 | Full: frozen as-of owner/source request, zero provider/private/Core/D1 effects, retired workflow and exact source pins. No authority to reactivate. |
| tests/er1-nov30-saved15-recovery-readonly-entry.test.mjs | b2459e1b7b3cc6bb8d96ceb9cabd77df64bfe0b1 | Full: recovery-specific immutable source/as-of and owner admission, no writes/provider calls, retired workflow and no one-shot marker. Not current recovery authority. |
| tests/fear-greed-archive-status.test.mjs | d5148282279b9def9ef6fef25e666651fec580e8 | Selected declarations/assertions: bounded archive diagnosis and byte preservation, missing DB blocker, unattested sidecar and unknown divergence cause, fixed error site mapping without attribution, changed/unsafe scripts denied. Actual DB/process evidence unverified. |
| tests/fixtures/independent-cas-receipt-claim-worker.mjs | 6bb27f16cd36d64fceaed45a1fc08ec3afe6e501 | Full: worker_threads fixture invokes claimIndependentCasReceipt with workerData and posts result; not standalone runtime skill, may write through imported claim function; no concurrency or durable claim proof from source alone. |
| tests/gmh-task-retire.test.mjs | 6f946f5e9e9b4aed538c11c8f05eec90dcdf09ce | Selected declarations/assertions: exact XML hash/readback and backup before disable, pre-effect drift rejection, unknown outcome retains lock without retry, protected task comparison and sanitized receipt. Historical approval and mocked ports do not authorize task mutation; Windows tests not run. |

## Reuse and authority boundaries
- Candidates: immutable vintage and owner admission, bounded archive evidence, receipt claim concurrency fixture and conservative task retirement CAS. Test-only assets, not certified runtime skills. Historical approvals and mock evidence do not confer operational authority. Tests executed 0; operational changes 0.
- Finding: forecast-shadow test has duplicate PINNED_SOURCE import binding in pinned source; potential syntax error. Record for validation, not repaired in inventory-only scope.
- Product MJS 2176/2176; Controller 764/1309; total MJS 2940/3485 (84.36%), remaining 545; total unique assets 2956. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch500.
