# Batch515 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8; five full reviews and three selected assertions reviews. Text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/r47-cmd-approval-intake.test.mjs | 4b445e8aac8d3b8ac7cb2dfb18e8c89af7afb837 | Full: exact private B issue and raw manifest digest, opaque authenticated proof, pinned calendar-safe transition, rejects actor/replay/scope drift. |
| tests/r47-cmd-onefile-cas.test.mjs | d443d0ae749791dad31abc2815eb5be8bc107b56 | Selected assertions: one-file CAS pinned manifest and installed task action, disabled/drained precondition, candidate hash and owned lease release, approved transition variants. |
| tests/r47-cmd-report.test.mjs | 0ea3440da514f21efed171aa5d88702678b19780 | Full: report requires all workflow steps and exact local receipt; known stop distinct from unknown; create-only report recovery reads identical bytes. |
| tests/r47-cmd-windows-boundary.test.mjs | 3790a280bb8cdfb95729f2ffd72eccd21b55e57a | Selected assertions: exact Git blob and clean approved CMD path, immutable HEAD before/after, rejects mode/path and byte drift; unrelated dirty siblings not authority. |
| tests/r47-existing-task-once.test.mjs | 0f402fc8d39234c6b1188bb42f7516558dc21013 | Selected assertions: fixed one-shot task admission, source pins, scheduler acceptance not collection proof, unknown launch retains claim without retry. |
| tests/r47-task-chain.test.mjs | 3b8425759315e6c7d8fd4bea537490d2dfceae5b | Full: direct or pinned task-chain route, exact members and target, rejects changed arguments, working directory, missing and extra proofs. |
| tests/r47-task-probe-wsh.test.mjs | 534893dff49a1284668d5b9f8ee9e41e30c1b8d0 | Full: WSH sandbox fixture validates fixed task and WMI namespace, counts related/unknown processes and redacts command lines and errors. |
| tests/r54-b-connector-last-live.test.mjs | 1ea14c5a9fc848790080d3e7d858a52034a8a688 | Full: six pinned candidate files, connector-last swap and rollback, collision detection, unknown concurrent bytes keep connector closed for recovery; temporary fixtures only. |

- Prior SHA reconciliation: Product B281/B286 and Controller B467 corrected against fixed trees and independent Contents. Product fixed commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. No count change. All nonempty canonical source SHA fields now have 40 hex characters.
- Test-only reuse candidates: exact manifest and source CAS, scoped task route, bounded WSH inspection, receipt recovery, connector-last transaction. No live authority inferred.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 892/1309; total MJS 3068/3485 (88.03%), remaining 417; total unique assets 3084. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch516.
