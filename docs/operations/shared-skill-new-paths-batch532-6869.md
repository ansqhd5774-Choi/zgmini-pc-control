# Batch532 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 5, selected assertions 3.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/w05-publication-public-source-ci.test.mjs | 05bdb3d98ca66f0cbf2eaaf3879bbcf3d1f7e63b | Full: historical source CI fixture, least-privilege read-only workflow, fake transport, no deployment; not current topology proof. |
| tests/w05-qfr-publication-draft.test.mjs | c1b5d53f25975fd6098186fc5f591a7f303c39c3 | Full: one-key publication draft, ten publisher file pins, stored-only input, zero automatic retries and separate approval. |
| tests/w05-wpsfd42-controller-selective-2f3-approval.test.mjs | b3a3dfeb33b2a6e80de9660a18deb34102b05945 | Full: three-file selective manifest, exact installed preimage and source digest, rollback and extra-scope rejection. |
| tests/w05-wpsfd42-service-readonly.test.mjs | f73eebab5c6f70e02dbddd4af34d1c2fe0410ffd | Selected assertions: approved two-module bundle, bounded service-only result, staged workspace and no operational DB writes. |
| tests/w06-cnn-task-cadence-readonly.test.mjs | b211c7c62523cedcc15ade84ab971b443f76b77e | Selected assertions: bounded scheduler metadata, fixed read-only probe, redacted XML/run-level assessment, cadence observation not natural execution proof. |
| tests/w06-composite-writer-evidence-readonly.test.mjs | abcc0c2e5537bfd275fb6933a4f31a34ef3afe26 | Selected assertions: sanitized checkpoint, fixed local two-key digests, SQLite file invariance, publication status distinct from D1 readback. |
| tests/w06-controller-a-selective-pin.test.mjs | b5a7d127967d91fe7e955e3a147aacd7a9dc9fcc | Full: one-file preimage contract, exact predecessor and manifest fingerprint, rollback and installed drift rejection. |
| tests/w06-fixed-receipt-readonly.test.mjs | 7466066cf689e19ee24b7d6988af335f1c343df6 | Full: fixed receipt identities, bounded outcome classes, missing evidence stays unknown, raw diagnostic fields excluded. |

- Test-only reuse candidates: bounded publication contract, selective manifest validation, service-only workspace staging, read-only scheduler and checkpoint projections, fixed receipt identity classification. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1028/1309; total MJS 3204/3485 (91.94%), remaining 281; total unique assets 3220. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch533.
