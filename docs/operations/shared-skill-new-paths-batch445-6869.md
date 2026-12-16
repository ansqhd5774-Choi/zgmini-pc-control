# Batch445 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Six sources fully reviewed, two longer sources selected declarations only.

| Path | Blob SHA | Static classification |
|---|---|---|
| calendar-cache-hotfix/installer/upload.mjs | eb919051c299f21c0a790849437b8c7d73fa0102 | Full: bound request and approval, allowlisted result pair, exact byte readback, delivery uncertainty separated from installation. PUT/POST effects; comment deduplication not demonstrated. |
| calendar-cache-hotfix/payload/scripts/pc-writer/release-calendar.mjs | 4eda793bea8b2ff5062eda68800fa4a5688016c2 | Selected collector declarations for multiple providers, request count, private diagnostics and DB collection entry. Actual provider freshness/cache semantics and persistence effects not certified. |
| calendar-cf43-b-windows-adapter/contract.mjs | 43f30680b0b5e007176b8dab8ea898e34353443a | Full: exact baseline/dirty-file/commit checks, protected blob comparisons, source-only JSON pointer replacement with semantic comparison. Fixed historical scope; supplied evidence provenance and missing protected-blob equality require separate verification. |
| calendar-cf43-b-windows-adapter/contract.test.mjs | 27fb0f987c54ca83ce007501269f6b2575174c44 | Full: baseline drift, dirty hash, staged state, protected blob, pointer replacement and retired workflow fixtures. Test source only. |
| calendar-cf43-b-windows-adapter/git-transaction.test.mjs | e3da8af53b4e464a9a95aa74d7d785384ae7c851 | Full: temporary Git repository simulation definition for two-file commit, protected blobs and preserving unrelated owner edits. Not executed. |
| calendar-cf43-b-windows-adapter/install.mjs | 2c36d49baf532e29fca580735611b70e54c54ee1 | Selected process/Git execution, file checks, probe/drain, authorization, storage/replacement, journal and observed commit declarations. Historical mutation adapter; no authority or live safety certified. |
| calendar-cf43-b-windows-adapter/recovery-plan.mjs | dbe1abaaf693ff7c2beb206f462ce3333c8c3396 | Full: pure recovery state classifier; unknown state or unmatched approved bytes requires recovery; disabled/drained known state permits rollback classification only. Caller observation validity not established. |
| calendar-cf43-b-windows-adapter/recovery-plan.test.mjs | 9ae2e5f112382579c51bbdc48a26a31e67a98180 | Full: task disable, Git branch, config rename and re-enable uncertainty cases; unknown state rejects blind rollback. Tests not executed. |

## Reuse and authority boundaries
- Candidates: exact-byte delivery, effect/delivery separation, narrow source pointer change, protected-file comparison, observed-state recovery classification and isolated Git transaction fixture. Historical fixed paths, approval hashes and retired intake are not active authorization. Verify actual evidence provenance and presence of protected blobs before adopting contract; equality of absent values is not proof. No live adapter, provider call, DB change, task operation, test or simulation executed. Unread implementation not certified.
- Product MJS 2176/2176; Controller 332/1309; total MJS 2508/3485 (71.97%), remaining 977; total unique assets 2524. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch446.
