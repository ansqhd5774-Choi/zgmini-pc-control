# Batch479 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Five full source reviews, three selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| task-create-b/report.mjs | c134de2dc499372edb7e9f8135313c597d9d8781 | Selected declarations: request extraction, sanitized status projection and paired result publication. Full event binding, independent verification and delivery ambiguity handling not reviewed. |
| task-create-b/transaction.mjs | 9ed8476c8f7099a2465f7f367105326c31e7f25c | Full: lease, claim, backup, repeated preimage, exclusive wrapper, disabled registration, enable/readback and guarded rollback. Unknown create/enable outcomes retain ownership and forbid replay. Lease acquisition ambiguity and exceptions in finally release can obscure prior outcome; adapter semantics require independent review. |
| task-create-b/trusted-approval.mjs | 8ffaa1eec9a9e2b8732db5ab048604dd3c674840 | Full: exact HEAD, fixed manifest path, bounded type/realpath and tracked/clean checks, delegated byte authorization. Separate filesystem validation and read permit a race unless checkout isolated; Git executable and IO trust external. |
| task-create-b/windows-adapter.mjs | f52a6f2ed9caf99f545a81625cfe1a02fcb4f637 | Selected declarations: durable markers, native task existence/enabled/least-privilege checks, XML single action/minute trigger and fixed operating port. Actual XML parsing, scheduler semantics and lock ownership not fully reviewed. |
| tests/abc-operation-dispatch-audit.test.mjs | 93ea253df8bf7ff42cad9fdd7e9d7c9b9f90f26e | Full: registry declaration/dispatch counts, bounded A-grade resource policy, public mutation/retry prohibition and dedup source checks. Regex matches do not establish runtime reachability, semantic uniqueness or actual enforcement. |
| tests/active-task-action-fingerprint-readonly.test.mjs | f238179c11734fc5d47ed83a4b7c3750f238efe9 | Full: fixed eight-task inventory, redaction, ordering/duplicate/malformed rejection and injected PowerShell outputs with partial state. Mock observation does not prove current installed task list or actual process/OS safety. |
| tests/agent-handoff-actionable-summary.test.mjs | aef4eed66d20235046b80d26bad5e3acde06b701 | Full: actionable bounded diagnostics, privacy redaction, installation versus publication, delivery failure/rollback/unknown distinction, queue-state next actions and no forced Core termination. String assertions are not end-to-end workflow proof. |
| tests/agent-handoff-cross-chain.test.mjs | 9762847ace92f731329fbf667b3a8c78e0287a56 | Selected fixture/test declarations: authenticated PC FAIL and Writer B STOP through incident routing, dedup and owner readback, unknown/missing evidence rejection. Mock API and temporary environment token restoration visible; full fixture isolation and live integration not reviewed. |

## Reuse and authority boundaries
- Candidates: guarded one-shot transaction, committed approval provenance, registry audit, redacted task fingerprints and handoff outcome projection. Review lease acquisition/release ambiguity, concurrent file reads, regex-only assertions and mock transport before reuse. Historical approval cannot transfer. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 604/1309; total MJS 2780/3485 (79.77%), remaining 705; total unique assets 2796. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch480.
