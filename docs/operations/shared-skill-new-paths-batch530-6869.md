# Batch530 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 7, selected assertions 1.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/w04-pit0801-minimal-overlay.test.mjs | 7e0559d3b76b8e5bd97a36af30c273cf9c6fc6ea | Full: exact parent and one-file delta, R6 function boundary byte parity and recursive import closure. |
| tests/w04-public-source-ci.test.mjs | 898ff1302a906708926f25229e4dc0be772acada | Full: historical public/private CI fixture scope, read-only permissions and fixture-backed test inventory; not current topology evidence. |
| tests/w04-r1-minimal-source-b-conditional.test.mjs | e66757f53f8f7c97a2b26a6de45fb724ea2928a1 | Full: immutable LF manifest, 18-file source inventory, conditional approval and installed SHA CAS. |
| tests/w04-r54-controller-selective-approval.test.mjs | 5270b22a2314542f9c5100e809f78c3d4cfcd84e | Full: one-file manifest and rollback, selective pin rejects additional files or changed target. |
| tests/w04-r54-public-controller-selective-approval.test.mjs | 180eda65a9b5f07042cb92445a033783dffdc2f3 | Full: exact three-file manifest, rollback and approval binding; rejects extra files and divergent approval. |
| tests/w04-r54-public-d1-api-readback.test.mjs | a95bf2d9066c269bd90e89c05221d9116ddf343d | Full: injected local/D1/API independent comparisons, local prerequisite, redacted output and zero-write fixture assertions. |
| tests/w04-r54-stored-event-inventory-readonly.test.mjs | e16eb5fcb2365f85dca9501f07f3d673926b80d0 | Selected assertions: isolated SQLite current/day event provenance, missing or malformed metadata, unchanged file digest and inventory independence. |
| tests/w04-raw27-lineage-selective-b.test.mjs | 855d12a1e0d77aad15d72818d6bbe04918d3b1e4 | Full: bounded lineage one-file manifest, rollback, immutable source pin and exact request binding. |

- Test-only reuse candidates: minimal overlay boundary, immutable manifest and approval validation, independent readback comparison and isolated SQLite provenance fixtures. Historical approval and topology fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1012/1309; total MJS 3188/3485 (91.48%), remaining 297; total unique assets 3204. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch531.
