# Batch529 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8 after recheck of first path (initial comparison failed; repeated reads and tree agreed). Full source 6, selected assertions 2.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/w04-history-repair-selection-readonly.test.mjs | 7886fb33a7baf99690c8b186cb9ff9bf8069919 | Full: explicit preview mode, partition/digest projection, no repair authority, forged receipt rejected. |
| tests/w04-history-repair-selection-selective-b.test.mjs | a73c3a1defb36ab0f19957eea45e433be55aa459 | Full: one-file selective Controller manifest, source pin, rollback and installed SHA drift rejection. |
| tests/w04-memory-recheck-installed57d-selective-pin.test.mjs | 7c29cf737dc531192fc4b96c5764bed16a0e8630 | Full: bounded memory recheck retains threshold; one-file overlay and original LF evidence bytes. |
| tests/w04-pit-readonly-report-selective-controller-b.test.mjs | 17717077f00ad97efebcf7dccf1cf1064fcfb057 | Full: report projection one-file manifest, exact CAS and unrelated file rejection. |
| tests/w04-pit0408-private-ledger.test.mjs | f4b0808ce4cf8b025d7b33202f539772e82e8873 | Selected assertions: explicit private mode, conflict and overlap checks, digest readback and no leaked fields. |
| tests/w04-pit0408-selective-controller-b.test.mjs | 7b4262c1479fdee4577c92911638eede68e5c7c1 | Selected assertions: exact selective overlay and successor pins, installed SHA and file-scope rejection. |
| tests/w04-pit0605-controller-private-evidence.test.mjs | 13138391d59477f6fdc9b7620c4259d25c530868 | Full: aggregate partition, protected private evidence, exclusive retention and digest mismatch rejection. |
| tests/w04-pit0605-selective-controller-b.test.mjs | 0e84a9f9023422ff0f7b3576fd14bb1539edef96 | Full: two-file selective manifest, source pin, rollback and scope drift rejection. |

- Test-only reuse candidates: explicit preview projection, bounded memory admission, selective manifest validation, private evidence partition and digest readback. Historical approval fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1004/1309; total MJS 3180/3485 (91.25%), remaining 305; total unique assets 3196. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch530.
