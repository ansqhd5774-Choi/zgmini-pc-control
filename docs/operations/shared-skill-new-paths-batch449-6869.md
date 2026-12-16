# Batch449 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Five full source reviews and three selected declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| calendar-source-recovery-b/installer/export.test.mjs | 04f527e422452a3613d98a54da5338b52e87c71a | Full: fixtures for fixed paths, digest/size checks, symlink rejection, secret screening, pinned approval, Git provenance and exact private staging. Historical intake retired; tests not executed. |
| calendar-source-recovery-b/installer/upload.mjs | 6b6a7ec82c90b71a91504cb2f487f6a02ff08b65 | Full: private repository and stage-branch checks, prevalidate all five file digests, exact-byte write/readback and no source reexecution. Raw source transfer is scoped historical authority only. Nested git/files metadata copied from result rather than rebuilt from allowlisted fields; generic helper accepts caller remote/API and is not standalone authority. |
| ci-approval/approval-pr-publisher.mjs | bdbab36907fa8363e08ef87df786395939974ed0 | Selected exact pair, PR and branch identity validation and publication entry point. Publication effect, not a read-only skill; authority and implementation not certified. |
| ci-approval/completed-run-intake.mjs | 969bb49a86294388bdfa45afd224098b4fdebdb0 | Selected completed-run observation, installed policy/workflow provenance, late owner merge, configured preparation, publication ports and receipt/exit mapping declarations. Contains publication and merge effects; not universally read-only. Unread implementation not certified. |
| ci-approval/contract-adapter.mjs | 90ae8183aeb19f1f80026645fbdcc4457e89e8ea | Full: existing contract structural validation, bounded manifest bytes, candidate fingerprint and shadow-only output. Candidate is explicitly not approval; Writer temporary validation status not authorization. Imported validators not independently reviewed here. |
| ci-approval/controller-candidate-review.mjs | c71cbb7c4685410f7b4d2262752eb3388aaefc96 | Selected candidate review and selective publication preparation interfaces. No proof of semantic review or approval from declarations alone. |
| ci-approval/delegation-evidence-reader.mjs | 61dac0673dc7ce4317be5c2fe0396ebed1f75cc3 | Full: bounded exact branch/compare/issue/comment reads, complete commit-chain checks, duplicate paths, second read for drift and shadow-only delegation evidence. Trusted read adapter and independent semantic/authority review required. |
| ci-approval/github-ci-evidence.mjs | 9cb7dea0a855721cb686ab5072ff76118224053e | Full: expected run/workflow/repository/PR/head/base binding, attempt-specific complete job list, runner labels, required steps and repeat run read. CI receipt alone does not certify actual checkout bytes, workflow provenance or business authorization. |

## Reuse and authority boundaries
- Candidates: exact private readback, immutable staging, structural candidate validation, bounded delegation diff reads, attempt-bound CI receipts and drift checks. Separate observation, candidate, approval, publication and execution. Historical export authority and delegation pilots do not establish current permission. Review nested metadata projection and generic upload helper scope before reuse; CI labels/receipt are not runtime checkout proof. No tests, simulations, PC source transfer, publication, merge or operational changes performed.
- Product MJS 2176/2176; Controller 364/1309; total MJS 2540/3485 (72.88%), remaining 945; total unique assets 2556. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch450.
