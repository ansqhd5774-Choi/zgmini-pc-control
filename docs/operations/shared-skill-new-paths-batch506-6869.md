# Batch506 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Three full reviews, five selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/maintenance-backlog-request.test.mjs | 2902e331f2b5d94ccd875e4313c58f0e1199f01b | Full: scoped optional offset/preimage fields, legacy compatibility, bounded types, path and hash rejection, malformed versus unobservable distinction. Structural validity not replay authority. |
| tests/maintenance-completed-recovery-observation.test.mjs | c701cac25b7e05030112c65611813a3f5391ade4 | Full: historical recovery archive hash binding, original ledger preservation, later installed generation distinguished, active lease and ambiguous completion denial. No current recovery authorization. |
| tests/maintenance-contract.test.mjs | 5d5e65215221598cebf4cf3a38dd9ffa7d6418f0 | Selected declarations/assertions: exact request/manifest and actor, safe chat ID, selective controller-only delta, source-only tests excluded from deployment, protected config and six-seat preservation. Partial review, no installation. |
| tests/maintenance-drain-leases.test.mjs | 6ccb73426d4273fe40cc8b1703582e1f1120b705 | Full: exact archive naming/type versus active and unknown leases, aliases and non-directory entries block, missing inventory rejected. Synthetic entries not live drain evidence. |
| tests/maintenance-failure-fields.test.mjs | 6a646b830f3accf4f925b6e962d7140af58a76dd | Selected declarations/assertions: exact failure stage, mutation and affected-scope classification, partial staging and uncertain intake/postcheck distinguished, no blind retry and safe CLI errors. No live update verified. |
| tests/maintenance-independence.test.mjs | f940ff8e81a2ac032afb11b60819cf72a0228cf4 | Selected declarations/assertions: startup bytes, nonce/PID/boot/WMI creation identity, missing witness denial, simulated ancestry and PID reuse, Windows WSH fixture. No actual process proof. |
| tests/maintenance-installed-recovery-request.test.mjs | 1cf6f8cbe6111d01c9b3e3f83f922d549eedf8c1 | Selected declarations/assertions: fixed original effect and distinct request ID, exact approval and source, isolated child, durable effect claim, ambiguous response no replay, absent source before claim. Historical and mocked authority not current recovery permission. |
| tests/maintenance-postcheck-link.test.mjs | 58ced716a080cb62f3265d31da86bb9404a93ea2 | Selected declarations/assertions: exact run provenance/time window, unique non-skipped run, queue/running/skipped/entry failure/upload missing distinctions, unknown identity and ambiguity fail closed, local receipt linkage without replay. Actual CI and installed runtime unverified. |

## Reuse and authority boundaries
- Candidates: scoped backlog schema, immutable recovery archive, exact maintenance scope, conservative lease and failure classification, independent origin proof, effect claim and postcheck receipt reconciliation. Test-only assets; historical approvals and fixtures do not confer operational authority. Tests executed 0; operational changes 0.
- Prior Batch499/500 and Batch504/505 import findings retained; no new live verification or remediation.
- Product MJS 2176/2176; Controller 820/1309; total MJS 2996/3485 (85.97%), remaining 489; total unique assets 3012. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch507.
