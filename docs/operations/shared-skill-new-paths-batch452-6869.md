# Batch452 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews and four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| controller/inflation7-d1-readback-readonly.test.mjs | 294a39ff1e14c4f3da6f5e8c4a681c645f285c6f | Full: fixed D1 key, legitimate zero vs pending null, digest, checkpoint drift and future timestamp rejection fixtures. No live D1 observation. |
| controller/native-after-preview-readonly.test.mjs | 1c81d7c474fae09471c5079a0ce8f4dbd3d93444 | Selected test names: insertion intent, exact immutable root, derived AFTER digest, stale inventory, ambiguous anchors and duplicate insertion rejection. |
| controller/native-candidate-after-preview.test.mjs | 8566c36da63d4f297967fddd338be7f0f092c64c | Full: temporary Native/candidate trees, injected Git identity, before/candidate/after digest assertions, dirty checkout and inventory drift rejection; approval pins intent not caller digest. Synthetic fixture only. |
| controller/theme-r47-task-action-readonly.test.mjs | 02ec815a184a46754974ed10ed452f113154a12d | Selected tests: exact CMD task target vs wrapper, task/preimage hashes, bounded chain evidence, missing/ambiguous/encoded XML and redacted errors. Historical task observation not execution proof. |
| direct-writer-b/approval-contract.mjs | ab80b734e2468b1a73e4306fb89bdab8ec7844ab | Selected request admission, approval path, fixed Git blob, raw/worktree identity and source checkout checks. Historical approval is not transferable; full authorization implementation not reviewed. |
| direct-writer-b/approval-cycle.test.mjs | f34ee12449b51f2b11da55311f8691f05a100686 | Full: isolated child CLI fixture with mocked Git and platform, bounded timeout, expected safe stop and exit 1 rather than unresolved top-level await exit 13. Not executed; not actual Windows proof. |
| direct-writer-b/capture-apply-exit.mjs | 999e4feb695f08fbd3035d674929331544c40b11 | Full: bounded run/job/exit validation and create-only TEMP JSON evidence. Diagnostic not effect proof; no run-attempt or request ID binding in this record and absolute TEMP alone does not establish trusted root. |
| direct-writer-b/configured-direct-b.test.mjs | b26da341bde88ff64e695885f2b6ad520a8f26a0 | Selected fixtures: owner approval and source pin, bounded JSON/TXT evidence, untrusted fixture stripping, incomplete local or remote pairs cannot claim success. Tests not executed. |

## Reuse and authority boundaries
- Candidates: zero/null distinction, immutable AFTER preview, fixed task-action evidence, exact approval pin, bounded CLI exit diagnostics and paired result completeness. Distinguish fixtures from actual Windows evidence, exit status from effect success, and source observation from authorization. Exit record lacks attempt/request binding; TEMP trust requires existing host contract. No tests, simulation, PC execution, D1 access or operational changes performed.
- Product MJS 2176/2176; Controller 388/1309; total MJS 2564/3485 (73.57%), remaining 921; total unique assets 2580. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch453.
