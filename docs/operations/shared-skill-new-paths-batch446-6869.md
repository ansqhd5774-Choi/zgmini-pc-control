# Batch446 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. All eight source texts reviewed.

| Path | Blob SHA | Static classification |
|---|---|---|
| calendar-cf43-b-windows-adapter/upload.mjs | 55b829f16bb672ccea74c03f8d065681408bde4c | Bounded private result projection, event admission, branch-pinned exact-byte readback, collision refusal. Writes results/comments; raw result request/schema is not independently bound before projection; hardcoded zero counters are not observed runtime proof. |
| calendar-cf43-b-windows-adapter/upload.test.mjs | 5b477885b4a9080b00f677ea0896ea294ee8ee34 | Sanitization fixture for status, digest, bounded count and removal of private fields. Does not establish event binding or network behavior. |
| calendar-source-b-install-20261107/candidate-delta.mjs | 89781886a9704b34868ab460f7b85477d0fb5cbd | Pure NUL-delimited Git name/status parser, bounded token count, scoped paths, duplicate and traversal rejection. Does not itself open or validate filesystem targets. |
| calendar-source-b-install-20261107/candidate-delta.test.mjs | 1236f7bd704daf2bbd526bf1d85d308a90e87b76 | Fixtures for exact dirty paths, malformed records, renames, traversal and duplicate rejection. |
| calendar-source-b-install-20261107/contract.mjs | 479908ea253ad7246a6ec254c888cef256281fa9 | Pure preflight/prepared/after and one-file contracts for active task proof, pinned target blobs, narrow diff and protected state. Historical fixed scope and caller assertions are not current authorization or live proof. |
| calendar-source-b-install-20261107/contract.test.mjs | 488b1ff754c23d82f0fd8ff6cbd443482474f920 | Fixtures for active task source, dirty overlay, staged index, source pin, permitted diff and incomplete readback; not evidence of execution. |
| calendar-source-b-install-20261107/cycle-checkpoint-summary.mjs | 3395013fb96ae6b5dc81e1750644fdba8725dff4 | Pure allowlisted checkpoint projection, bounded exit codes and normalized status/reason enums. Caller-supplied digest is format-checked not recomputed; input bytes not size-limited by this function. |
| calendar-source-b-install-20261107/cycle-checkpoint-summary.test.mjs | aa11e44c63f4246792a8da49dc732a98de878a51 | Fixtures for publication failure projection and exclusion of arbitrary error/path strings; no test execution. |

## Reuse and authority boundaries
- Candidates: bounded NUL parser, strict diff scope, pinned source contract, private result projection and checkpoint normalization. Distinguish raw-result identity binding from event-supplied identity; zero constants from observed counters; digest syntax from actual hash verification. Historical approvals do not authorize new effects. No tests, simulation, network collection, PC or operational changes performed.
- Product MJS 2176/2176; Controller 340/1309; total MJS 2516/3485 (72.20%), remaining 969; total unique assets 2532. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch447.
