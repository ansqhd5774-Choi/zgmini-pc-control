# Batch481 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Three full source reviews, five selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/ai-software-v2-register-once.test.mjs | ca0118003333940b13fe9f9c6702254e0385f6f1 | Selected test names: fixed one-shot admission, exact inputs, installed dependency closure, version/source lineage, paired receipt readback and retired trigger. Historical approval and source assertions do not prove current runtime. |
| tests/alpaca-quota-readonly.test.mjs | b88fe90365a60ec58b5d06b39025a5c9cb06c650 | Selected test names: reservation time window, clock skew, bounded ledger, sanitized output and source fingerprints. Stored quota hint is not live account evidence; historical provider fixture only. |
| tests/alpaca-retirement-dispatch.test.mjs | 44057dfbeca5dc341280de1df3304afdd74cc5ce | Full: retired provider dispatch denied with zero declared effects, registry exclusion and normal A admission preserved. Source fixture does not prove deployed registry or actual traffic; retirement limits reuse of provider-specific quota logic. |
| tests/apply-r6-host-overlay-b.test.mjs | 0839073a24744bc8868aa7ab77aac32e4e3da359 | Selected test names: sealed overlay, independent host/lease gates, CAS drift, byte rollback and alias rejection. Actual host mutation/rollback not executed or verified. |
| tests/asset-r10-publication-readonly.test.mjs | 03d9913bf5ffc3e34ca07a22f9bf2acba2d78e9e | Selected test names: scoped publication evidence, unchanged key, independent lane failure, ambiguous/old/dry-run exclusion and bounded malformed evidence. Actual publication freshness not verified. |
| tests/asset-r10-source-readonly.test.mjs | 8bc94d1a503415f172c5737be4718437a8168206 | Full: temp fixture cleanup, exact source digests, historical checkout versus static Task link versus runtime distinction, dirty mismatch, symlink/size/root rejection and privacy checks. Injected source trace and nonstrict platform are fixture-only. |
| tests/automation-status.test.mjs | 109ebe37fc8acf5fb7ad814453bdbbb7a9cf2064 | Selected test names: six-seat and supervisor evidence, permission versus offline, independent watchdog freshness, owner lease/recovery, delayed receipt and scoped local/remote observation. Fixed historical roster and mocked status not current health evidence. |
| tests/c996-r5-acl-boundary.test.mjs | a556a04845e63310614a6acafade0c52f86f206d | Full: fixed ACL path scope, injected PowerShell, deny mutation command patterns, bounded result parser, rejected escape and unavailable query, collector target alignment. Mock command/source checks do not establish real ACL enforcement or authorization to grant access. |

## Reuse and authority boundaries
- Candidates: exact admission/retirement denial fixtures, bounded quota and source evidence, overlay CAS/rollback, publication freshness, supervisor status and ACL projection. Test-only assets, not runtime skills. Retired provider logic, historical approvals and fixed seat/path rosters are not current authority. Actual provider, host, ACL and runtime behavior remain unverified. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 620/1309; total MJS 2796/3485 (80.23%), remaining 689; total unique assets 2812. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch482.
