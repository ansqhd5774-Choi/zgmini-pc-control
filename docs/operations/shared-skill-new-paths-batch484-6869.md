# Batch484 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews, four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/ci-approval-controller-candidate-review.test.mjs | 034f494eea8fb6f4ecb2d30b550223a73e69ce8e | Selected test names: source-only review, exact manifest/selective pins, original grant, merge CAS and uncertain merge reconciliation, same-run submission. Actual API effects, authorization and concurrency not verified. |
| tests/ci-approval-delegation-evidence-reader.test.mjs | 4d82a246485ac6ce9ad4a34688d7fcc4766d7c46 | Full: synthetic owner grant, exact observed branch/diff, incomplete commits, rename/scope exclusion and revocation during read. Observation only, never publish/execute; mocked API does not establish live provenance or exhaustive diff. |
| tests/ci-approval-execution-identity.test.mjs | d0384d4873a203c456a9e5ee5cc7048665c8961d | Selected test names: original attempt and issue identity, queued and missing evidence, process-local capability, default disabled policy, recovery-only historical identity. Real installed policy and authentication not reviewed. |
| tests/ci-approval-github-ci-evidence.test.mjs | 3feecc73ac37362414166ee310b8d9918ce2f448 | Full: exact run/workflow/PR/repository/head/base/job/step identity, isolated runner label, incomplete jobs, rerun drift and pending/failed handling. CI observation never grants publication or execution; fixtures not live CI. |
| tests/ci-approval-integration-tree-evidence.test.mjs | 52837428cd4be7a795f166de2faaee75d8836d24 | Full: synthetic checkout log marker, tested commit and ordered parents, workflow blob pin, duplicate marker and missing evidence rejection. Integration-tree match is not authorization; authenticity of retrieved logs/commit depends on caller. |
| tests/ci-approval-owner-delegation.test.mjs | e832792300916521ec37ffa2f4d1bca38fd88ace | Full: owner numeric identity, exact grant digest, expiry, revocation, branch/path/effect/policy boundaries and visibility handling. Scope match is nonauthorizing; historical grants and synthetic timestamps cannot be reused. |
| tests/ci-approval-pinned-manifest-scope.test.mjs | 056e22f2057767150ca9701b9e6950e8c04ca777 | Selected declarations/test names: selective versus nonselective scope, excluded config, integration tree and exact LF approval bytes. Full manifest provenance, authority and normalization behavior not reviewed. |
| tests/ci-approval-request-preview.test.mjs | 5b2124991151d393d6cfffa3bed2ecbc3051f8f0 | Selected declarations/test names: deterministic request envelope/body digest, selective pins, native B receipt-bound local proof and nonauthorizing A preview. Full effect gates, installed policy and runtime behavior not reviewed. |

## Reuse and authority boundaries
- Candidates: exact CI and tested-tree identity fixtures, owner delegation expiry/revocation and observed diff scope, deterministic request previews, uncertain merge reconciliation. Test-only assets, not certified runtime skills. CI success, scope match and preview do not independently grant authority. Mocked provenance, historical grants and live API concurrency remain unverified. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 644/1309; total MJS 2820/3485 (80.92%), remaining 665; total unique assets 2836. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch485.
