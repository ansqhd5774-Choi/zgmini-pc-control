# Batch471 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Two full source reviews, six selected declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| scripts/ci-failure-issue.mjs | 0bd1558b3794061569a4d493cc9d60257747f354 | Selected declarations: fixed workflow roster, public run identity, attempt/job validation, stable failure and case keys, bounded closed issue recurrence lookup. Full dedup, pagination and comment effect handling not reviewed; bounded history is not exhaustive. |
| scripts/ci-job-metrics.mjs | f1cfa4cd92a4610b459ae96e5d74dabc360e5900 | Selected declarations: timestamp and job-state checks, workflow inventory and run/job identity validation, scoped timing aggregation over recent runs. Scope is recent 100 runs, not lifetime coverage; metric definitions and missing timing treatment need full review. |
| scripts/process-inventory-unstarted-receipt.mjs | 5a59377e777af174151f3f08e71ac3147307af81 | Selected declarations: unstarted WP06 inventory receipt with bot identity and exact body readback; unknown result explicitly no retry. Full event binding and duplicate-comment search not reviewed. |
| scripts/public-a-pin-failure-receipt.mjs | 6dd35c2190f077d839ac33561b4909f198629453 | Selected declarations: public A pin-failure receipt reconciliation, fixed marker and exact body/bot readback. Event origin, marker collision handling and delivery completeness not fully reviewed. |
| shared-resource/issue-admission-inflation.test.mjs | 57fca0fc5c11ebeb49822b33450371d48e5095d1 | Full: same-label route discrimination by exact title/schema/path, malformed admission rejection, metadata-only idempotent rejection fixture, forged repository/owner/sender/author denial. Injected transport is not live GitHub or PC admission evidence. |
| shared-resource/issue-admission-report.mjs | 270fb40495ac1f9e770db2422340eecc38754128 | Selected declarations: event authorization, rejection body, injected list/post/get comment interface and API transport. Actual idempotency under concurrent or ambiguous responses requires full review. |
| shared-resource/issue-admission.mjs | 82c8250dc5da88aaf39b79047d5f7b0fa3f49c38 | Selected declarations: fixed approval routes, request validation, issue admission and issue preparation. Route-level authorization versus runtime approval and nested route mutability need full review. |
| sidecar-b/admission.mjs | 03e1c0ce25924cab925d39e7892a3e5f23c566f1 | Full: exact private origin/login/attempt/control SHA, fixed issue title and label presence, exact request keys, manifest path and byte digest, request binding. Request ID only type-checked locally; imported manifest validation and trusted pinned checkout remain required. No operational effects in this file. |

## Reuse and authority boundaries
- Candidates: scoped CI metrics, recurrence keys, exact bot receipt readback, shared-label route discrimination, pinned approval bytes. Bounded history is not exhaustive; transport dedup under concurrent or unknown outcomes, imported manifest contract and runtime authority require independent review. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 540/1309; total MJS 2716/3485 (77.93%), remaining 769; total unique assets 2732. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch472.
