# Batch505 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Two full reviews, six selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/infrastructure-evidence.test.mjs | 90b69030dc993d01059daa68b0cd5fcee698ee7b | Full: exact separate infrastructure acknowledgment and file hashes; missing or extra changed path denied. Evidence does not authorize deployment. |
| tests/installed-recovery-readiness-5259.test.mjs | 182dc555ef52e56e4c40a645a7cebc47eac625f9 | Selected declarations/assertions: installed health distinct from recovery authority, original postcheck unknown, exact backup/lease/case/approval/operator evidence. Historical receipt fixture not current recovery permission. |
| tests/interrupted-rollback.test.mjs | bd6fede3bd8ba6ab301ee20308b8638760228709 | Selected declarations/assertions: verified backup, protected-state guard, original journal preservation, uncertain postcheck wait, durable mutation marker and old runtime verification before intake resume. Mock ports not actual rollback proof. |
| tests/ionq-d1-readback-readonly.test.mjs | 33c7b3d5a93ec4e7bffef92ddb6c63f1199a3378 | Selected declarations/assertions: three fixed snapshot keys, valid zero distinct from null, duplicate/query/contract failure, native manifest parser pins and separately approved legacy client. No actual D1 queries or data verification. |
| tests/issue-lifecycle-eligibility.test.mjs | d8157868428fbe2a9e88b2c90527410be065776e | Selected declarations/assertions: exact allowlisted diagnostic objective permits frozen closure decision, unapproved operation denied. Historical classifier contract not general issue closure permission. |
| tests/issue-lifecycle-github-reader.test.mjs | 3470749df4e14d4133d56455e71f539446a05a27 | Selected declarations/assertions: pinned receipt pair and independent objective, repeated issue/run read detects body/state/timestamp/rerun changes, unavailable second read fails closed. Mock GitHub evidence not actual closure verification. |
| tests/maintenance-464-postff-eol.test.mjs | 737ba4098d2a34b698c7a5152f9dd0c150219f5f | Full: bounded JSON newline normalization, executable raw-byte pin preserved, CMD static checks for no fetch/merge and validation-before-handoff. No actual CMD invocation or handoff. |
| tests/maintenance-agent.test.mjs | b5d3c729466b7b834370010fed9363e1f73cb356 | Selected declarations/assertions: exact owner-approved continuation with original bytes and absent artifacts, CAS archive and consume once, retain original effect claim/result, unknown outcomes not untouched state, sanitized execution context. Highly partial review of large file; no actual maintenance effects. |

## Reuse and authority boundaries
- Candidates: infrastructure evidence, conservative recovery classification, pinned readonly snapshots, exact issue receipt and bounded EOL validation, continuation CAS. Test-only assets, not certified runtime skills. No permission expansion. Tests executed 0; operational changes 0.
- Batch504 follow-up at observed main commit 103aaecfc5825175f148344e91e09b5f7d07e493: BLS8 test same blob d56e166c4785acc1dab61d3063aaa3b848e20a61 with ./inflation-bls8-b-once.mjs; tests/ target returned HTTP 404; root module returned blob ea0070a5b2ae65a82cb758527650829a84551743. Relative resolution defect remains at observed main; actual test/CI impact not executed or verified. Prior duplicate import finding retained. No source fix in inventory scope.
- Product MJS 2176/2176; Controller 812/1309; total MJS 2988/3485 (85.74%), remaining 497; total unique assets 3004. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch506.
