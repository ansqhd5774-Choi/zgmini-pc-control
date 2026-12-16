# Batch543 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 3, selected functions 5.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/public-controller-tree-proof.mjs | 7d7fdc077bc144e10c87f4ff81e818762e68912f | Selected functions: bounded Git tree/blob proof, required file inventory, approval ancestry and selective delta, installed digest verification; non-authorizing. |
| tools/public-controller-tree-readonly.mjs | fc1ebfc707d41519f39ab28f1ccce939f3669acb | Selected functions: registered host/manifest and selective pins, Git ancestry and complete tree verification, local file hash comparison; no execution authority. |
| tools/public-pc-job-candidate.mjs | cf1aba1d3e7f0242f675176822b88cc1f204a02f | Selected functions: public A candidate policy and issue identity classification; candidate-only, no self-hosted authority. |
| tools/public-source-ci-guard.mjs | 4960b94d407f3b234b3f8c2fdef2650f1d8a7580 | Full: exact hosted PR event/repository/owner identity and bounded event-file parsing; source-only and non-authorizing. |
| tools/publication-bea-mfg-result.mjs | 0c525f7b452d0b8c89c3c72136f12dea157e0ee6 | Full: bounded strict stdout parser, exact source/key and preflight/apply evidence correlation, no writes. |
| tools/publication-contract.mjs | 87b0c5dd6fd31fdb3cff7bdbb0ab09d58f590be4 | Selected functions: request/manifest and independent approval validation, file digest and source checkpoint binding, duplicate ledger and readback classification. |
| tools/publication-executor.mjs | 0e97197569e2d98ed302135eed05e495e6b61405 | Selected functions: fixed stored-source preflight and apply evidence validation, checkpoint and ledger phase transitions; executor effect not reusable as read-only. |
| tools/publication-preflight.mjs | f7ea549bb09f1d42c529b5b109dc75b739dec742 | Full: independent approval lookup, manifest bytes and separate owner comment, publisher pin output; GitHub output append is an effect, not execution proof. |

- Reuse candidates: bounded Git proof and identity classification, strict result adapters, independent approval and source evidence predicates. Publication executor and output writes remain separately scoped effects. Historical approvals confer no live authority; no reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1116/1309; total MJS 3292/3485 (94.46%), remaining 193; total unique assets 3308. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch544.
