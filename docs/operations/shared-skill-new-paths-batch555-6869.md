# Batch555 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 1, selected function excerpts 7.

| Path | Blob SHA | Static classification |
|---|---|---|
| w05-r304-service-b/once.mjs | aaa1f17dd80acc2abf69fea8f6a9ccf04c59576a | Selected functions: installed source binding, service snapshot readback, bounded child result validation, one-attempt journal and fixed apply subprocess; effectful provider/SQLite operation. |
| watchdog-b/activation-first-fail-readonly.mjs | 14c3ff10fec0f8456e748ed8f3542e56d4a21816 | Selected functions: claim and runtime stage classification, origin proof parsing, fixed witness diagnostics and receipt delivery; remote publication separate. |
| watchdog-b/contract.mjs | 7de9a6ca25c773ae484cb61f5f8350a69bb66bea | Selected functions: canonical request parsing, exact approval and installed preimage checks, duplicate/source/health state decisions and version-specific validation. |
| watchdog-b/guardian-activation.mjs | 6f91ad424d940d86f2854d5f0212ba0d8e39b30c | Selected functions: activation authorization, runtime readiness, witness and durable ledger, pre-stop CAS and new-process attestation; effectful activation. |
| watchdog-b/guardian-r4-contract.mjs | 6e212e91696e133477b8aaf997c9a11e73934517 | Selected functions: R4 exact request and approval validation, staged source and prior owner readiness checks, new runtime postcheck. |
| watchdog-b/guardian-r5-contract.mjs | fdbdca985ed948c2d333e5a0f92b46eb4ffb26c3 | Selected functions: R5 version-bound request and approval checks, staged source and prior owner readiness, postcheck; similar structure to R4, distinct pins. |
| watchdog-b/guardian-r6-contract.mjs | 3ddacdc3a6ba0bdea6eabb068dfb7f23f4d9f6dd | Selected functions: R6 exact request/approval and installed source binding, prior runtime/owner readiness and new runtime postcheck. |
| watchdog-b/guardian-result.mjs | 7f272568159111877e9092675138b8f548a5910a | Full source: version-bound receipt authorization, result normalization, create-only paired JSON/TXT delivery and byte digest readback; no process activation. |

- Reuse candidates: canonical parsing, preimage/source binding, readiness and evidence projections, create-only receipt delivery. R4/R5/R6 contracts are similar in structure but version-specific pins and authorization must remain distinct; no deduplication by filename similarity. Provider/SQLite apply, activation and publication are separately scoped effects; no new execution authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1212/1309; total MJS 3388/3485 (97.22%), remaining 97; total unique assets 3404. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch556.
