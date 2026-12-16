# Batch497 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; double Contents text/Blob SHA match 8/8; pinned tree SHA 8/8. Four full reviews, four selected assertion/declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/employment-r6-host-cas-readonly.test.mjs | d8c6df51c1352dd5f3009d107b443c518256d2d8 | Full: exact original/proposed host byte hashes, no writes, missing and conflicting registration/path/context rejected. Fixture proposal is not actual host CAS or registration authority. |
| tests/employment-r6-raw-run-light-attestation.test.mjs | c11e4c57e264c16ae25212fe41500ff0e6dbbd39 | Selected declarations/assertions: raw chunk and run link integrity, bounded reason ordinals, missing versus mismatched response hash, legacy canonical BED proof without PIT promotion, per-key missing history. Partial review; actual SQLite coverage and certification unverified. |
| tests/employment-r6-wal-memory-readonly.test.mjs | b5d3ba85298ac5be2c3738b3d3dc1425acd8c5c7 | Selected declarations/assertions: header mode and sidecar state, absent/partial WAL evidence distinct from corruption, independent memory gate, byte/mtime preservation. Actual SQLite/host memory not measured. |
| tests/employment-r6-windows-timeout-fixture.test.mjs | 76dd8025a280b4d52cd5cd90c0c4481e887b6d68 | Full: isolated Windows worker/child/grandchild timeout fixture and protected fixture byte checks; OS-specific termination test not executed, no current process termination proof. |
| tests/er1-b-contract.test.mjs | f83df7b8add7dfe83140e1d8ba79885d464e366a | Selected declarations/assertions: exact one-shot request/manifest/source admission, strict result-file proof, global create-only reservation, unknown outcome without retry and sanitized report upload. Historical B scope and mock reservation not present-day authority. |
| tests/er1-b-independent-publisher-v2.test.mjs | 729ebd8d0410b4285db5b188e0ee323dae9debd1 | Selected declarations/assertions: D1-first approval and legacy Reader gate, source/config/OAuth binding, required global reservation, identical snapshot no-write, conflicting snapshot preservation and create-only readback without retry. Mock remote, OAuth and publication not verified. |
| tests/er1-b-v2-glue.test.mjs | 07549a2dd5541919dc2d8072218bbaebd2e34787 | Full: exact V2 approval bytes, isolated dual-checkout adapter/operator staging and global one-shot fixture; public files only synthetic presence in fixture and candidate mocked. No actual D1 publication or operator execution. |
| tests/er1-dec31-empty-selective-b-pin.test.mjs | e76bb44c44e1059256f678e1ff8642d094676f65 | Full: historical two-file selective target, immutable LF Git approval bytes, exact source/installed/rollback pin and rejection of stale hash or narrowed path mismatch. Source contract not live install or approval proof. |

## Reuse and authority boundaries
- Candidates: immutable CAS proposal, bounded raw/run attestation, WAL preflight, isolated timeout evidence, exact one-shot reservation and create-only publication contract. Test-only assets, not certified runtime skills. Historical approvals and mock evidence do not confer operational authority. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 748/1309; total MJS 2924/3485 (83.90%), remaining 561; total unique assets 2940. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch498.
