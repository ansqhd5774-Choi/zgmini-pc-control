# Batch476 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews, four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| sidecar-b/w06-r3-sevenmin-approval.test.mjs | 9b0bf892fca4fc83978121c4a2274a65d80eb4c7 | Full: historical successor request identity, unchanged effect scope, exact candidate bytes and prior failure/readiness receipts. Later resource sample differs from earlier idle sample; historical observations cannot establish current readiness. |
| sidecar-b/w06-v2-to-v3-pin-only.test.mjs | 6c0f3b502c7e2b3a56585e376cdf4d36f8c821fe | Selected test names: draft not approval, exact successor preimage, pin-only mutation, drift rejection and atomic readback. Tests not executed; live authorization and transaction behavior unverified. |
| sidecar-b/windows-file-adapter.mjs | cf12af1438d6e3c5e3d854f8dad7a3790b1c85be | Selected declarations: target checks, durable write, atomic swap and production/isolated IO factories. Full filesystem confinement, lock ownership, durability and rollback behavior require review. |
| sidecar-b/windows-file-adapter.test.mjs | 9019c355eb4a4d2330003ffbe9fa12d5d7a57eb2 | Selected test names: isolated Windows IO, backup/CAS, second preimage check, rollback, recovery backup missing and foreign owner protection. Test names do not establish executed Windows results. |
| task-cmd-b/approval-intake.mjs | d92d541ae7b03631fc63159b77f3476ce8596bf1 | Full: exact owner issue, UUIDs, fixed path, manifest digest and request binding; WeakSet-sealed authorization object. Object.freeze is shallow; imported manifest contract and trusted event/checkout evidence remain prerequisites. |
| task-cmd-b/candidate-source-provenance.mjs | 129e7e325915405e31f5dcc2c3820e55a3d05e22 | Full: exact regular Git blob entry, initial/final HEAD, path status, bounded SHA256 and worktree equality. Blob OID and observation authenticity delegated to caller; no direct Git read or independent Git object hash verification here. |
| task-cmd-b/r47-onefile-cas.mjs | 59ef52fb65cd0a5f64599c2c3e2283958aad2906 | Selected declarations: versioned fixed CMD contracts, preimage/candidate/paused checks and one-file CAS application. Full task restoration, approved effects and recovery semantics not reviewed. |
| task-cmd-b/r47-task-chain.mjs | 11561012bf92921da773b3dfdb5bfe9e8389ea16 | Full: fixed direct route or pinned launcher chain, normalized case-insensitive path comparison, arguments/working directory and exact digest roster. Consumes supplied observation rather than proving actual files or process chain; direct path branch does not check arguments here. |

## Reuse and authority boundaries
- Candidates: exact source provenance, sealed approval, fixed launcher chain, one-file CAS and isolated IO fixtures. Review shallow freeze, caller-provided Git/route evidence, direct route argument coverage and actual Windows durability. Historical approvals and observations are not transferable. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 580/1309; total MJS 2756/3485 (79.08%), remaining 729; total unique assets 2772. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch477.
