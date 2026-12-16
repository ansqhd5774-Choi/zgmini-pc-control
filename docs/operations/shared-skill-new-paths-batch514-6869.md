# Batch514 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8; three full reviews and five selected assertions reviews. Text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/r181-pinned-route-candidate.test.mjs | d816feb741e41f9e78963d4588d3bb567d83b033 | Full: deterministic in-memory three-byte route candidate, immutable preimage and literal context, duplicate/comment/non-UTF8/oversize rejection, redacted output; no apply. |
| tests/r181-primary-route-b.test.mjs | 562a5467a186195d4b45b0c00ce18fb213a4e72c | Selected assertions: primary route candidate, exact protected size/SHA, private one-time admission, preflight stop before claim, bounded IO profiles and sanitized reporting. |
| tests/r181-protected-b-entry-report.test.mjs | 6ce901620fffb3b4515061fd58fbf55dfe2d54ec | Selected assertions: reviewed code pin and independent admission before IO, reporter rejects fabricated success and private fields, separate workflow routing. |
| tests/r181-protected-b-transaction.test.mjs | fe41880dc01cbd26d6376c989dc777ac0b8fb32c | Selected assertions: opaque authorization, manifest/actor/replay rejection, preimage mismatch before claim or backup, release uncertainty becomes recovery required. |
| tests/r181-protected-b-windows-io.test.mjs | ccb28712abdcfe4ad3e1331b94b5d743cc866b7a | Full: ACL formatting normalization without raw disclosure, fixed Windows target interface, construction no effects, invalid scope denied. |
| tests/r181-saved-ledger-readonly.test.mjs | 83b883ca64a70e4e32e301ed60b17170f0406d90 | Selected assertions: exact one-shot read-only ledger identity, fixed 14-symbol coverage, STOP preserved, reported metadata distinguished from SQLite/raw/checkpoint verification. |
| tests/r181-source-shape-readonly.test.mjs | 68b8094b4ffc0b2a1f3734854e86d80633405c85 | Selected assertions: static route count, pinned source bytes, masked import/literal hints, sanitized report and no runtime URL or provider proof. |
| tests/r47-cmd-approval-bytes.test.mjs | 96538781a0460613408137e07dc4d82e3ee33d79 | Full: Git tracked blob bytes and immutable digest independent of working-tree EOL, exact manifest validation. |

- Test-only reuse candidates: deterministic byte candidate, fixed-scope authorization, lease/recovery state, ACL normalization, saved ledger coverage and Git blob EOL invariance. No live authority inferred.
- Inventory format scan found two prior malformed Product SHA records: B281 lib/market-score/breadth-r2-public-domain-r1.mjs and B286 lib/score-history/d05-lineage-event-append-r1.mjs. Require fixed Product tree verification before correction; no unsupported replacement or count change.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 884/1309; total MJS 3060/3485 (87.80%), remaining 425; total unique assets 3076. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch515 and verify two historical Product SHA records.
