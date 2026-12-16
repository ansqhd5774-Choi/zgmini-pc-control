# Batch500 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Six full reviews, two selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/gmh-terminal-receipt.test.mjs | 6856d2e9b1ba4ffee996d485f3dad0fa366875cd | Full: bounded terminal JSON and historical suffix compatibility, immutable per-request receipt survives temporary file removal, no overwrite. Temporary fixtures not durable production evidence. |
| tests/helpers/historical-workflow-url.mjs | 0c0013170b1cfaf193baf2b10df21a39995dea2c | Full: test helper routes known retired workflow names to historical fixture URLs and other names to current source paths; no execution or restoration. Caller-controlled names require separate validation for reuse outside tests. |
| tests/helpers/legacy-source-workflow.mjs | 1fe722ea829bd98c632cef1d7ccb220aa9a708ef | Full: fixture base64 decoding and Git blob SHA1 verification against immutable expected hash; historical non-executable bytes, not workflow activation. |
| tests/http32-census-cdn-once.test.mjs | 85c6a830662d53912d6b784bd840a1bb29815ed8 | Full: exact host/owner/request admission, fixed single GET, bounded metadata, body cancellation, redirect and non-CSV rejection, no retry or secret disclosure. Mock fetch and retired intake do not establish live connectivity or authorize a call. |
| tests/http32-two-host-checkpoints-readonly.test.mjs | 4bfdc24062beafb9bb0d359a68f812d2f7a414ae | Selected declarations/assertions: aligned recent cache and checkpoint, stale/deferred/missing/unsafe evidence, Census backfill not D1 proof, separate Core invocation and user exclusion versus outage. Actual host availability unverified. |
| tests/independent-cas-activation-ready.test.mjs | e291a07051ec04d624369396f4849c31f6ec044c | Full: guarded PAUSED versus released HEALTHY, two distinct ready standby processes, freshness and owner identity checks. Injected PID liveness not actual activation proof. |
| tests/independent-cas-bundle-verifier.test.mjs | f1ed34a9b7e04aafadf559935e0b9cb091dda17e | Selected declarations/assertions: full bundle manifest/hash/file set, hardlink/reparse/race rejection, pinned operation dependencies, static import closure and dynamic import review, no execution authority. Partial review; actual installed bundle unverified. |
| tests/independent-cas-compound-launcher.test.mjs | 5c7f09232c84810a6c7a9b1346a604e8f52c9f7f | Full: parity of Controller and independent parser for compound launcher paths with final extension, rejects unsupported trailing extensions. Parser tests do not prove executable provenance. |

## Reuse and authority boundaries
- Candidates: immutable terminal receipt, historical fixture resolution, bounded one-shot HTTP, checkpoint alignment, activation readiness and full bundle integrity. Test assets only; historical approvals and mocks do not confer execution authority. Tests executed 0; operational changes 0.
- Batch499 follow-up: main Contents read returned the same blob 7c5fc460f2baf4037cbb3e4d3c152ca93f2665a2 for tests/er1-nov30-forecast-shadow.test.mjs, with PINNED_SOURCE imported twice in lines 3–5. Duplicate lexical binding remains in main at observation; test parse error expected, not executed; CI scope and installed runtime impact unverified. No code correction in inventory scope.
- Product MJS 2176/2176; Controller 772/1309; total MJS 2948/3485 (84.59%), remaining 537; total unique assets 2964. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch501.
