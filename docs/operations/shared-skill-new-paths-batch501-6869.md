# Batch501 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Six full reviews, two selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/independent-cas-engine-authority.test.mjs | 43ee41ed384106b0f3da06eee3fe9eb47fda4352 | Full: isolated Engine fixture binds Watchdog PID/nonce, installed script hash and policy; wrong owner/source/policy denied before Worker, ordinary Supervisor authority preserved, issue cannot inject authority. Actual installed runtime not verified. |
| tests/independent-cas-install.test.mjs | 5db79e4161e6f514c2e1fc2bcc2e5a55803fe2cc | Selected declarations/assertions: exact manifest/Watchdog preimage digest, transitive source pins, operator-only installation, historical ordered module upgrade and refresh pins, readonly receipt not approval. Partial review; no actual installation or refresh. |
| tests/independent-cas-installed-bytes.test.mjs | 80b41c411b3eb2959c2fb6c9a2c18d32418c3c41 | Full: seven runtime files and startup byte verification, hardlink/missing/extra/malformed rejection, repeated reads detect late drift, opt-in hashes only with verified generation. Temporary fixtures not live installed-byte proof. |
| tests/independent-cas-intake.test.mjs | 176ab032824da316a33c768698178d7d8183229b | Full: authenticated exact repository/owner/reader and fixed request schema, reject closed/PR/malformed/oversized/extra input. Admission explicitly not execution authorization. |
| tests/independent-cas-late-install-recovery.test.mjs | 483ac936397803e5a35a8deec0bb0bd53207dc58 | Full: original journal/source/lease/nonce and new owner health binding, exact single verified successor, reconciliation preserves original journal without repeating install or rotation. Synthetic proof not actual recovery authority. |
| tests/independent-cas-local-observation.test.mjs | 8e679cc2f42118fbae543a3f25681366dcdef8f9 | Selected declarations/assertions: installed origin and byte reread, unsafe links, PID reuse, nonce and capture/identify disagreement, lease/recovery guards fail closed. Observation never grants authority; actual receiver unverified. |
| tests/independent-cas-operation-executor.test.mjs | d2dd40da2a77b81e9a6b8fb663e100c557772987 | Full: fixed admitted handler only, unknown/missing handler denied, exceptions and malformed result sanitized to UNKNOWN without execution authorization. Injected handlers not runtime dispatch proof. |
| tests/independent-cas-operation-handlers.test.mjs | e1199bb12fe650389de7cf624d2ebc2ba6f0b83d | Full: frozen four-handler registry and injected identity/path binding. Fixture checks registry shape and argument passing, not actual handler effects or authority. |

## Reuse and authority boundaries
- Candidates: independent owner proof, immutable installed-byte reread, narrow intake, late reconciliation without replay, frozen handler registry and bounded dispatch. Test-only assets, not certified runtime skills. No permission expansion; historical approvals and fixtures do not confer operational authority. Tests executed 0; operational changes 0.
- Prior Batch499/500 duplicate import finding remains recorded; no new remediation or live impact verification in this batch.
- Product MJS 2176/2176; Controller 780/1309; total MJS 2956/3485 (84.82%), remaining 529; total unique assets 2972. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch502.
