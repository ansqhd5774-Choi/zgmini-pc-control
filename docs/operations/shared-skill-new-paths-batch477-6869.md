# Batch477 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Five full source reviews, three selected declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| task-cmd-b/report.mjs | 14d3d9b6687b613bd76bdfe32d49ddf463fbf2b0 | Selected declarations: event-bound report construction, create/readback and publication. Full status projection, remote write ambiguity and origin binding not reviewed. |
| task-cmd-b/source-pin.mjs | f878aaef94046b9d1ca25991cb0af3a256169728 | Full: fixed manifest path, regular Git blob mode, bounded object bytes and exact admission; emits source pin. HEAD is read separately from HEAD-relative tree/blob reads, so concurrent revision changes require isolation; digest still checked by admission. |
| task-cmd-b/windows-adapter.mjs | b712b6cff3feee56c6b764cc7e3965918e8a4291 | Selected declarations: exact file, durable write, normalized Task XML, owner lock, protected probe and pinned execution. Full ownership, restoration, durability and scheduler effects not reviewed. |
| task-create-b/candidate.mjs | 9b59d1ffa6129a8dd9ed08dc369247501c0beea8 | Full: fixed candidate module, tracked/clean source, digest, dynamic import and candidate template verification. Import occurs after separate byte read, so concurrent file replacement and transitive imports require trusted isolation; regex disable conversion relies on approved template. |
| task-create-b/contract.mjs | 11c6cf93f73279a0a31fbdd0a347dd70aad15585 | Selected declarations: fixed Task/wrapper/source and approval schemas, preimage and candidate verification, normalized template. Historical authority and exact effect checks require full review. |
| task-create-b/entry.mjs | da452126308e13609eb4fc9e50fd17943301e543 | Full: Windows-only committed approval, preview preimage, candidate loading and transaction delegation, create-only receipt. Failure records unknown effects rather than success; result persistence can fail separately. Imported IO and transaction semantics not independently proven. |
| task-create-b/finalize-contract.mjs | ac13e7b407e62278f93850c6fabf45a42998f475 | Full: exact historical recovery lineage, separate finalization identity, readiness checks before and after claim, finish/readback and no automatic retry. Depends on supplied proof/IO and exact current protected state; historical request IDs cannot be reused as general authorization. |
| task-create-b/finalize-entry.mjs | 562262e040dcddabf78fb929af9a5daff066ef37 | Full: fixed Windows finalization entry and create-only receipt, delegates approval and port operations. Actual lock/journal effects and zero task-change assertions depend on imported port; result write failure separately affects exit code. |

## Reuse and authority boundaries
- Candidates: immutable approval blob read, pinned candidate loading, receipt separation, recovery finalization and unknown-effect classification. Review HEAD-relative read race, dynamic import after digest verification, imported IO and current recovery evidence before reuse. Historical approvals cannot transfer. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 588/1309; total MJS 2764/3485 (79.31%), remaining 721; total unique assets 2780. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch478.
