# Batch467 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews and four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| r17-writer-b/r17-b-git-stage.test.mjs | 882524799fc6a50f317fb242d72c8cb75f59a679 | Full: scratch Git commit, exact diff, CRLF normalization, hash mismatch and injected commit failure; source HEAD/worktree assertions. Temporary fixture has no visible cleanup; fetch writes a ref in fixture source, not proof of no Git metadata changes. |
| r17-writer-b/r17-b-windows-probe.test.mjs | c3de35d962c9c87c9f8ee1bd0124701d9b06140a | Full: VM mocked COM/WMI, strict JSON, fixed error, descendant and unknown process classification. No real Windows validation; final test expects one related process despite title suggesting unrelated mentions. |
| r17-writer-b/r17-b-xml.mjs | 9158408b50c364f4ee90d6e549e325a44305ce7b | Full: normalizes Settings.Enabled including omitted default, rejects duplicate/malformed opening tags. Regex is not a namespace-aware XML parser and does not ensure direct-child semantics; whitespace normalization limited to Settings. |
| r17-writer-b/r17-b-xml.test.mjs | daa1f0008bab34794a4c2e6496c976bfba765d37 | Full: enabled toggle, omitted default, trigger/action drift and ambiguous Settings rejection. Fixtures do not cover namespaces or nested Enabled; tests not executed. |
| r17-writer-b/r17-writer-b-install-core.mjs | 418f1561b692dcbfcfee93c92666f7c43d12ff18 | Selected declarations: fixed baseline/candidate/patch/XML hashes, exact key/diff checks, authorization, before/prepared validation and injected install orchestration. Hard-coded request-specific authority and IO effects not reusable without review. |
| r17-writer-b/r17-writer-b-install-core.test.mjs | 4a34abcfa7cc8c5fbd090eafe5eb06a5ae1a21e8 | Selected test names: owner/scope, drain, mutex, claim, rollback, scheduler denial and journal failure after restoration. Mock coverage is not evidence of real scheduler or rollback behavior. |
| r17-writer-b/r17-writer-b-install-upload.mjs | 3ce17bfec387db6fd13c440e7445f4ead4db00cd | Selected declarations/return branches: event validation, request-bound sanitized report, fixed setup STOP, private artifact readback and upload summary. Exact run binding, transport and authorization require full review. |
| r17-writer-b/r17-writer-b-install-upload.test.mjs | 4ae39f45fe070f2809e9421e51b6e9eb9e78237c | Selected test names: strict event, success phase/request/source, private JSON/TXT readback, ambiguous PUT and duplicate create-only handling, unknown sanitization. Mock transport does not prove remote immutability or actual delivery. |

## Reuse and authority boundaries
- Candidates: isolated Git fixture verification, bounded Windows probe projection, narrow Task definition comparison, injected install sequencing and immutable report readback. Regex XML limitations, fixture cleanup, mock scope and request-specific authority require review. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 508/1309; total MJS 2684/3485 (77.02%), remaining 801; total unique assets 2700. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch468.

## Batch515 SHA reconciliation
- Canonical record for r17-writer-b/r17-writer-b-install-core.test.mjs: 4a34abcfa7cc8c5fbd090eafe5eb06a5ae1e21e8 → 4a34abcfa7cc8c5fbd090eafe5eb06a5ae1a21e8; corrected against fixed repository tree and independent Contents SHA. No path count change.
