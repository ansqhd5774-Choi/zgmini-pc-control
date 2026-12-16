# Batch534 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 6, selected assertions 2.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/watchdog-protected-drift.test.mjs | d2fe003bcc5e254f868cb6a1c2fdf199715987ce | Full: bounded drift categories, unknown fields rejected, fixed incident authentication and redacted evidence. |
| tests/wp06-recovery-evidence-precheck.test.mjs | 95f453b8fe6b786ff1adabda7bedb81cea724e36 | Full: correlated issue/run/job identities, receipt digest, backup and CAS lineage; evidence precheck explicitly non-authorizing. |
| tests/writer-b-1063-recovery-readonly.test.mjs | 877decc684277ff4e529922f8901d2852ac385b6 | Selected assertions: prepared source pair, backup preimage and journal provenance, disabled Core snapshot, no recovery authority, unsafe paths rejected. |
| tests/writer-b-git-environment.test.mjs | 9cdca65e1e2a485e81a2b906d871c17111a63e24 | Full: isolated temporary Git repositories, inherited environment redirection rejected and explicit identity overrides scoped. |
| tests/writer-b-recovery-proof.test.mjs | c48246c6901f1e7aca8067fd92da506a1d5f6c48 | Full: exact original evidence required for restored status, preclaim distinct from rollback, recovery-required status preserved. |
| tests/writer-b-shared-25-regression.test.mjs | 06de40013fabce56eb4a564a5401b98893f5145f | Full: 25 unique scoped file fixtures, preimage and candidate hash checks, prepared overlay and conflicting duplicate rejection. |
| tests/writer-insertion-contract-parity.test.mjs | a9cd239178a7b07055e7d8e54f88db57d73161aa | Full: shared insertion validator identity, independent mirror byte parity, bounded insertion verdict and redacted failure subcondition. |
| tests/writer-publication-evidence-readonly.test.mjs | 909e893e25b6e2efaaa56cea9e80eb8dc777ca3c | Selected assertions: fixed SQLite output digests, WAL fixture invariance, per-key publish-time evidence distinct from current production proof. |

- Test-only reuse candidates: protected drift projection, correlated recovery evidence, isolated Git environment, scoped manifest and insertion parity, and publication evidence separation. Historical approvals confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1044/1309; total MJS 3220/3485 (92.40%), remaining 265; total unique assets 3236. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch535.
