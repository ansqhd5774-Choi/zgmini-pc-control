# Batch516 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8; four full reviews and four selected assertions reviews. Text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/r54-b-fixed-windows-readonly.test.mjs | 505e4b71d164ad70a8f22424423ab14ca8d3980a | Full: fixed Windows read-only ports, scoped process descendants, encoding and visibility checks; observation is not exclusive start freeze. |
| tests/r54-b-one-shot-command.test.mjs | b84881cb701e2d579c08c60bf453cf12d56d4d1c | Full: mocked approved one-shot task disable/drain/apply/restore, original-state recovery, ambiguous disable or restore retains recovery state without retry. |
| tests/r54-b-original-inventory.test.mjs | 7646bda8dface7f11f3466c248c78593480980b9 | Full: six-file original inventory, old/next/unknown/missing distinctions, root redirect denial, prevalidation before effects, bounded result rows. |
| tests/r54-b-source-lease.test.mjs | 40c604432cf1137b2190e5dd627bd36c746d0253 | Full: atomic exclusive lease, busy preserves owner, owner drift prevents deletion, uncertain persistence retains lock, no fallback. |
| tests/r54-runtime-binding-readonly.test.mjs | de68004a314b276bde2a14b8311e47c4ce401311 | Selected assertions: fixed scheduler action and byte binding, XML encoding and scope, workdir uncertainty, missing vs unavailable, symlink and mid-read drift. |
| tests/r54-sixfile-inventory-readonly.test.mjs | a87e944d765ce6c37603ec178a110259c5e6eeee | Selected assertions: fixed six-path SHA inventory, explicit missing/null versus unknown root, bounded size and redirect rejection; no install authorization. |
| tests/r6-candidate-isolated-recovery.test.mjs | dd314f3c385e53c138cc4ed1a10bb893112df741 | Selected assertions: bounded candidate scan, incomplete absence proof, isolated SQLite quick check and hash, new isolation root and no overwrite. |
| tests/release-calendar-runtime-readonly.test.mjs | 0d9ae52dafcbbde5de288468042985f20a04ce25 | Selected assertions: bounded release-calendar source inventory, redacted collector metadata, candidate truncation and explicit absence, static source distinct from runtime or provider evidence. |

- Test-only reuse candidates: bounded native observation, one-shot recovery state machine, source inventory, atomic lease, fixed task binding, isolated candidate validation and release-calendar metadata. No live authority inferred.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 900/1309; total MJS 3076/3485 (88.26%), remaining 409; total unique assets 3092. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch517.
