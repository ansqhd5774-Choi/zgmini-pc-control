# Batch528 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8; selected assertions reviewed 8/8.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/w04-3409-observed-cas-contract.test.mjs | a479a044f88d7474f1791068e359374617daa346 | Selected assertions: Immutable historical receipt, six unchanged CAS members, Writer-only delta requires verified bridge; separate V2 approval. |
| tests/w04-3409-operator-file-safety-readonly.test.mjs | 19355d5bbd8eb80d9066087da8a6f6749d936cfe | Selected assertions: Bounded read-only file predicates, link count and symlink rejection, fixed manifest scope, redacted first failure. |
| tests/w04-3409-operator-once.test.mjs | 8490ff076cbb8e49d985ff176a7beec14ce8a2ba | Selected assertions: Pinned driver bytes, independent Windows scope, sanitized child environment and trusted Git path fixtures. |
| tests/w04-3409-post-writer-recovery.test.mjs | ef242068724434ce5d0a0a3cd98d81c25d12ca99 | Selected assertions: Specific approved Writer B bridge, unchanged six CAS members, forged proof and CRLF hash rejection. |
| tests/w04-3409-source-preflight-readonly.test.mjs | 2584a38b9ac30970d1cf58e06bbdbebe31dc2cfe | Selected assertions: Fixed source ancestry and local object presence, read-only probe, missing object short-circuit and redacted errors. |
| tests/w04-3516-archive-receipt-readonly.test.mjs | 6273bfd0518a8c91177501f49745151a4e1219be | Selected assertions: Exact archived original lease and approved receipt; unknown historical postcheck, ambiguous or absent receipt rejection. |
| tests/w04-3516-operator-once.test.mjs | c46e6649f9977c874bcd8cd3d2f53a7b44cb583b | Selected assertions: Issue-specific approval and source binding, independent operator scope, seven-file CAS and four staged source checks. |
| tests/w04-4938-operator-once.test.mjs | daeab06ef532aa4b45d9dc75ebdd3a0043f2ae71 | Selected assertions: Separate issue-specific approval and source binding, same reusable CAS and staged-source fixture pattern. |

- Test-only reuse candidates: exact CAS evidence, bounded read-only file safety, isolated operator scope, archive receipt reconciliation and source preflight. Similar fixtures are not interchangeable approvals. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 996/1309; total MJS 3172/3485 (91.02%), remaining 313; total unique assets 3188. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch529.
