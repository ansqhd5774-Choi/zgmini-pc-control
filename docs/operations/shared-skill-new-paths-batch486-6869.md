# Batch486 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews, four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/ci-controller-b-receipt-root-c.test.mjs | d140f3e5b140adbb7ac1596f072a530e2fcba8e1 | Selected test names: fixed isolated host and receipt root, separate operator identity, restrictive ACL, interactive C-grade boundary, exact PowerShell bytes and parse-only check. No live ACL, provisioning, approval or durability proof. |
| tests/ci-eight-area-standard.test.mjs | 99f1d6f0ae8ecd61e81cb6934db5dbb2621132d1 | Full: eight-area standard text, representative isolated integration references, explicit nonapplicability, source workflow tool/runner references. String assertions do not establish executed CI coverage or actual E2E behavior; pinned historical workflow references may differ from current topology. |
| tests/ci-er1-workflow-pr-boundary.test.mjs | 900c3a5cdd4ac2d8d62923c7fea59e1e95e9392e | Full: owner-issued operational lane versus hosted offline PR lane, per-job scoped permissions, queue mapping, trigger paths and isolated concurrency. Static YAML/regex checks do not prove actual actor authentication or deployed workflow effects. |
| tests/ci-failure-issue-replay.test.mjs | eca5bd30ff1abc2afc2592229dad1afd67cf327f | Full: mocked exact run/attempt/job/step receipt reuse across open and closed bot Issues, rejects lookalikes, avoids redundant comments reads. Actual GitHub authorship, pagination completeness and concurrent idempotency remain unverified. |
| tests/ci-failure-issue.test.mjs | 13fa2e6b364bfba91ea0e86f54d0fcadaa459bfd | Selected test names: exact-attempt failure intake, authenticated public/native routes, complete paginated jobs/comments, scoped recurrence candidates, remote receipt readback and sanitized API metrics. Mock transport, real concurrent writes and production evidence not reviewed. |
| tests/ci-gitleaks-pr.test.mjs | 50774027789274b0ed70a893ba876b541d55ae49 | Selected test names: exact PR range, pinned scanner digest, bounded finding metadata, failed scanner and merge checkout parent checks. Scanner execution and actual secret detection coverage not verified. |
| tests/ci-job-metrics.test.mjs | a81d1ae92d76392d03737968df1ca50a4d68df37 | Selected test names: queue versus execution duration, cancelled/missing/invalid timestamps, workflow-specific inventory and bounded GET scope. No actual current metrics; incomplete source inventory cannot imply zero. |
| tests/ci-native-4773-publisher-route.test.mjs | c6cc7a1139e27d28c3dae3870599de6d1862421b | Full: explicitly retired two-PC workflow fixture, generation-specific source completion, exact workflow/head and activation gate. Historical routing fixture is not current topology, runtime activation or approval. |

## Reuse and authority boundaries
- Candidates: CI lane isolation, authenticated receipt replay detection, bounded failure intake and metrics, exact scanner pin and event routing fixtures. Test-only assets, not certified runtime skills. Historical two-PC routing is explicitly retired; static source assertions cannot establish current topology, actual CI coverage, ACL or concurrent API idempotency. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 660/1309; total MJS 2836/3485 (81.38%), remaining 649; total unique assets 2852. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch487.
