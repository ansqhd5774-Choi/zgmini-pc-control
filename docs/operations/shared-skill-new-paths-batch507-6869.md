# Batch507 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Three full reviews, five selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/maintenance-postcheck-reconciliation.test.mjs | ebe7ec3a8120d25e8660d47529c7964f7087f262 | Selected declarations/assertions: authenticated existing report, exact run-name and original ledger, bounded read budget, uncertain network/postcheck outcome prohibits retry or rollback. Actual CI/runtime not verified. |
| tests/maintenance-preflight-readonly.test.mjs | 2d0c6972817bfc970da5d5f9ea01356bbae815ea | Selected declarations/assertions: exact installed identity and seven runtime files, readonly filesystem interface, hardlink/drift/handoff rejection, startup and receiver identity observations separate from authorization. Partial review; no live ACL/backup/runtime proof. |
| tests/maintenance-r6-host-registration.test.mjs | 13f8bbb6d746701b845979613ce41abb53b71f50 | Selected declarations/assertions: recovery reentry without duplicate rollback/rename, exact evidence claim, host-only request and immutable B manifest, scope and rollback pins. Historical approval not current authority. |
| tests/maintenance-reconnect.test.mjs | 2d2966737eadd0d9a312f2957e1026e020fe52f9 | Full: bounded reconnect wait, cooperative stop binds PID/nonce/source and avoids install lease, six fresh listener logs distinguished from API online. Temporary fixtures not live process or connectivity proof. |
| tests/maintenance-recovery-5259.test.mjs | 8a20629ea1067261b252dce1fa00052bb2e2f861 | Full: exact historical receipt/run/job/backup/CAS and failed postchecks, stale or changed evidence rejected, static same-user desktop ancestry and Runner exclusion assertions. Not current recovery permission. |
| tests/maintenance-recovery.test.mjs | e87e226e7d00e11cbcaf2118ee0421b862b8a86e | Selected declarations/assertions: exact historical case identity, result hash handling, fixed original and independent operating proof binding, frozen case registry. Highly partial review; no actual recovery or archive verification. |
| tests/maintenance-request.test.mjs | 81f890da3ec18601c3cda86d4e3298ac92392dac | Selected declarations/assertions: fixed issue envelope and manifest, persist before POST, exact one creation and independent readback, lost response reconcile without repost, identity/state substitution denial. Mock ports not actual submission proof. |
| tests/maintenance-runner-seats.test.mjs | 26287f6092852fc6cb42640f08373c8ec8826381 | Full: six dedicated unique seats, separate spare, complete inventory and strict busy flags, rollback preflight before intake mutation. No actual Runner inventory or workflow change. |

## Reuse and authority boundaries
- Candidates: exact postcheck reconciliation, readonly installed-byte preflight, recovery reentry, bounded reconnect, historical proof identity, persist-before-submit and complete Runner inventory. Test-only assets; historical approvals and fixtures do not confer operational authority. Tests executed 0; operational changes 0.
- Prior Batch499/500 and Batch504/505 import findings retained; no new live verification or remediation.
- Product MJS 2176/2176; Controller 828/1309; total MJS 3004/3485 (86.20%), remaining 481; total unique assets 3020. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch508.
