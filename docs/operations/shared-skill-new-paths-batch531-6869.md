# Batch531 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 3, selected assertions 5.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/w04-readonly3-after-er1-selective-pin.test.mjs | db36846f36fe4565129fb2e4e6f2ec34643a74cb | Selected assertions: exact three-file overlay, ER1 installed CAS, LF approval bytes and separate product postcheck source. |
| tests/w04-response-hash-selective-b.test.mjs | 308c9ca8f753c8b35978138ebe40c5c263c59960 | Full: response hash one-file manifest, fingerprint, rollback and exact selective source/request pin. |
| tests/w05-2821-operator-readonly-receipt.test.mjs | 034c499290a2f33807fa040e25961e17fff79fa9 | Selected assertions: single POST and exact GET receipt, no retry on uncertainty, independent operator provenance and no rollback authority. |
| tests/w05-cloudflare-deployment-readonly.test.mjs | 37f2019e9f4b41009185337df2529571f0be238a | Selected assertions: fixed GET deployment/version/domain identity, source SHA distinct, permission and shape failures, zero-write scope. |
| tests/w05-cloudflare-rum-readonly.test.mjs | 4b9486c29d0c7091fda49df0451bb91bbdc29afe | Selected assertions: seven complete UTC days, fixed GraphQL read query, redacted errors, percentile observations distinct from site certification. |
| tests/w05-five-key-controller-readonly.test.mjs | c388679560859d782b68ce7a7f01de27335f8ee1 | Selected assertions: fixed A-grade operation, twelve-file source closure, five structural matches not deployment/runtime proof, sanitized receipt. |
| tests/w05-five-key-lib-controller-selective-approval.test.mjs | 04f6104d772882aac866ccc0919d69c6e97e27f6 | Full: immutable one-file library reader overlay, source bytes, rollback and rejection of altered approval or extra paths. |
| tests/w05-five-key-writer-b-threefile.test.mjs | 217826277dfc575e9873b514e0d48ebc8b4a8570 | Full: three scoped new libraries, twelve protected dependencies, exact Writer CAS, prohibited effects and rejection of out-of-scope changes. |

- Test-only reuse candidates: immutable selective approval, one-shot receipt verification, deployment versus source identity separation, read-only metric query and protected dependency validation. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1020/1309; total MJS 3196/3485 (91.71%), remaining 289; total unique assets 3212. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch532.
