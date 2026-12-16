# Batch466 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Two full source reviews and six selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| r17-writer-b/contract.mjs | 2ad233889f43ccc47b5fdf5a8d73d5bbde63cdd2 | Selected declarations: fixed baseline, patch digest, old/new file roster, event/manifest validation, in-memory patch and overlay assembly. Full parser and exact scope enforcement not reviewed. |
| r17-writer-b/entry.mjs | 6b6870b70c40095aedd8bf34f9d9283da653cf34 | Selected declarations: regular file checks, bounded import closure, read-only preflight, isolated native overlay and report persistence. Actual filesystem effects and closure completeness not certified. |
| r17-writer-b/preflight.test.mjs | ba20e283e8a6ff2ac65c44dee8e04f099b2dc7f7 | Selected tests: exact owner and approval, unique patch context, CRLF/mixed EOL, import closure, source/config/Task drift, native patch no-op and mismatch rejection. Fixtures not executed. |
| r17-writer-b/probe-diag/r17-b-git-stage-diagnostic.mjs | d01d33c3725a7749530767be6236f8b028e5b974 | Selected declaration: injectable Git stage diagnostic with bounded error code. Scratch isolation and command effects require full review. |
| r17-writer-b/probe-diag/r17-b-probe-diagnostic.mjs | 64f9cefa2a315d27796322163d961b73efb5aafd | Selected declarations: diagnostic authorization, encoding and stdout shape, Task XML analysis, fixed digest read, result sanitation and comment delivery. Read-only diagnostic still has reporting effects; implementation not fully reviewed. |
| r17-writer-b/probe-diag/r17-b-probe-diagnostic.test.mjs | 3f69234c35674249125819b3463cb45d808e2ebd | Selected tests: fixed probe digest, UTF8/UTF16LE/BOM and banner classification, bounded Task XML evidence, single comment and safe enum projection. Tests not executed. |
| r17-writer-b/r17-b-claim.test.mjs | 514bc410a76417d233d5a15c368cb43ce9d5c224 | Full: separate prevalidation lock and durable claim, exact owner, contention without request consumption, replay rejection and recovery lock retention. Test fixtures create temp directories; no cleanup visible in this file. No execution or crash-durability proof. |
| r17-writer-b/r17-b-git-stage.mjs | 1aefb3e026e206a05fffca985a611be47dd9abdc | Full: UTF8 CRLF normalization, injected scratch Git object/index/commit, exact diff and blob readback, request-scoped ref verification. Scratch repository identity is delegated to caller; no create-only expected-old ref constraint on update-ref. Caller-provided roster/diff must already be independently approved. CR-only EOL handling not normalized. |

## Reuse and authority boundaries
- Candidates: patch preimage and EOL preservation, transitive import closure, sanitized diagnostics, separate lock/claim and exact staged Git overlay readback. Review scratch repository provenance, create-only ref semantics, approved roster and fixture cleanup before reuse. No authority transfer, tests, simulation, PC execution, staging commands, installation or operational changes performed.
- Product MJS 2176/2176; Controller 500/1309; total MJS 2676/3485 (76.79%), remaining 809; total unique assets 2692. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch467.
