# Batch536 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 2, selected functions 6.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/ci-controller-b-activation-readonly.mjs | 6e9160954f055786bffba9b558362ddb1e34f52d | Full: bounded configuration shape observation; disabled flag and policy format distinct from live grant, approval and activation. |
| tools/ci-controller-b-c-operator-readonly.mjs | f22d2253010ac312786af064f0fce8586277db3d | Selected functions: read-only operator service code classification and fixed-path receipt inspection; cross-run durability remains unverified. |
| tools/ci-controller-b-host-state-readonly.mjs | 58711fbcdffc25f680254e97eedbc21c59a73ad1 | Selected functions: bounded installed manifest inspection, owner/source context validation and reporting comment; no host mutation authority. |
| tools/ci-controller-b-receipt-proof.mjs | f0f277864b49858513f254a4f2caca468e6c9611 | Selected functions: exact context/request/source checks and receipt write proof; explicitly mutating, not a read-only probe. |
| tools/ci-controller-b-receipt-root-readonly.mjs | 92e03982cce97ee9a035cb22efa88316bb733a18 | Full: Windows absolute path and volatile-root rejection, parent alias checks and directory readability; no write or durability claim. |
| tools/ci-gitleaks-pr.mjs | 2e0ed205c40605bf43a53844d4bd94c08424e859 | Selected functions: pinned scanner release digest, verified PR range, bounded redacted finding metadata and isolated CI scan. |
| tools/ci-native-publisher-local-readonly.mjs | aa22ed3dbd280dc02f7941cff810e9fa167e6b16 | Selected functions: local Native publisher scope candidate and policy-port inspection; execution authority explicitly false. |
| tools/ci-oxlint-changed.mjs | 4a45aed5bbcc1907f74335aead66757ff05a8e84 | Selected functions: pinned lint archive, changed-source selection and scoped isolated PR lint execution. |

- Reuse candidates: bounded read-only policy and receipt-root inspection, redacted diagnostics, pinned isolated CI scanner/linter selection. Receipt write proof and GitHub comment transport are effects, not read-only operations. Historical configuration confers no authority; reuse certification not established.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1060/1309; total MJS 3236/3485 (92.86%), remaining 249; total unique assets 3252. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch537.
