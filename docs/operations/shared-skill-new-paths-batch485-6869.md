# Batch485 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Two full source reviews, six selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/ci-approval-shadow-decision.test.mjs | 37db824e3a46a85654c088ef0cd9984ba98693f6 | Full: simulated A/B scope, receiver admission, existing authority, CI freshness, preimage, rollback/postcheck, replay and resource gating; excludes C/D1 and always denies publish/execute. Synthetic trusted inputs do not prove actual authority. |
| tests/ci-approval-writer-candidate-review.test.mjs | 3c80888f03615dfd113da3d924e5df8e14ec1a13 | Selected declarations/test names: source-only review, missing CI logs, changed bytes and invalid supplied live context. Actual API provenance and full review semantics unverified. |
| tests/ci-controller-b-activation-readonly.test.mjs | be17d137c72b18541dfdb364eac3bb4b0a5d5c4d | Selected test names: activation policy shape, nonauthorizing result, exact owner A probe, independent push path and isolated workflow variables. Actual installed activation and workflow permissions not verified. |
| tests/ci-controller-b-c-operator-readonly.test.mjs | 22b36c06cb8416910d2bc647ca57563bfe2b9ac2 | Full: injected bounded service probe, fixed physical receipt paths, redaction, shared-account denial, unknown/malformed states and alias/access rejection. Candidate account and vacant path are not C approval or actual write/durability proof; mock probes not live ACL evidence. |
| tests/ci-controller-b-host-state-readonly.test.mjs | 0e129300008f854c12beaedd94f3af65456cde45 | Selected declarations/test names: absent or aliased host root, exact seven hashes, format-only policy, V2 pin and fixed owner/runner scope. Fixture state cannot certify installation or authorize execution. |
| tests/ci-controller-b-policy-only-proposal.test.mjs | dc02ba4162d3233c390294508d594b37d3a5440f | Selected test names: policy-only proposal, exact historical installed bytes, unchanged runtime files, held recovery and narrowly rotated workflow pin. Hypothetical approval is not actual approval; full effect semantics not reviewed. |
| tests/ci-controller-b-public-workflow-pin-handoff.test.mjs | 3568c10e8b23f66f3fc5c8fb8548192eaf05b8f2 | Selected test names: exact workflow blob pin rotation, nine immutable source hashes, approval PR and no authority widening. Remote bytes and approval lineage not independently verified in this batch. |
| tests/ci-controller-b-receipt-proof.test.mjs | b844c4972a4ac88938025f22244304ca2bdf10ec | Selected fixture/test names: exclusive bounded receipt, flush/readback, cross-run separation, no overwrite, identity/root/activation guards. In-memory fixtures do not establish filesystem durability or actual cross-run proof. |

## Reuse and authority boundaries
- Candidates: shadow decision matrix, source-only review, policy activation/host observation, fixed service/path redaction and cross-run receipt fixtures. Test-only assets, not certified runtime skills. Historical policy pins and simulated approval do not confer authority; actual Windows ACL, installed policy, API and filesystem durability remain unverified. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 652/1309; total MJS 2828/3485 (81.15%), remaining 657; total unique assets 2844. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch486.
