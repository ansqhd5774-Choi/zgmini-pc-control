# Batch566 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 8, selected excerpts 0.

| Path | Blob SHA | Static classification |
|---|---|---|
| writer-config-b/config-two-key-patch.mjs | 6b159978508a9860f3848e93c7bc6533f3e6f685 | Pure two-key JSON patch, bounded UTF-8 and duplicate top-level key validation, unrelated semantic equality and before/after digest; formatting preservation limited to implemented spans. |
| writer-config-b/config-two-key-patch.test.mjs | 8680686ae2638da4e0b873dcd7f01cf98c5db3d2 | Tests for exact opt-in scope, idempotence, malformed inputs and nested key preservation; not executed. |
| writer-config-b/contract.mjs | fd0c5347fe0522d05a5d948d1d4df74268d4f1d5 | Pure scoped one-shot event and raw approval digest binding, exact two opt-in changes and installed source provenance; no operational writes. |
| writer-config-b/contract.test.mjs | 68fbe6e2dc69e13512380e7d33e78d0123c4889b | Tests for exact request, broadened scope denial, tampered manifest, actor, action and retry rejection; not executed. |
| writer-config-b/installed-r6-guard.mjs | bed268faca808e91db2098e3db7c2daaf880a3d6 | Read-only installed Git/config source and 19 postimage hashes via fixed file reader; manifest authorization remains upstream. |
| writer-config-b/installed-r6-guard.test.mjs | 15687903b3dac42cbb561ff0f8f7279729695ce9 | Temporary fixtures for 19 postimages, source/config mismatch and changed/missing file denial; test title mentions symlink but body does not create one; not executed. |
| writer-config-b/proof-only.mjs | 5f724a52b09e416c49d889470683133e28a399cd | Fixed Windows temporary fixture test runner, separate sanitized proof reporter and atomic paired readback; no operational config access claimed by design. |
| writer-config-b/proof-only.test.mjs | a29a3ffa7a42c2ef6d265b92f56ea2f1858c808b | Tests for non-Windows denial, atomic paired receipt readback and concurrent ref rejection; not executed. |

- Reuse candidates: bounded JSON span patch and duplicate-key validation, exact manifest validation, installed byte evidence and atomic receipt fixture patterns. Two-key opt-in authorization and fixture execution/reporting remain operation-specific. Test title/body mismatch: installed-r6-guard.test.mjs claims symlink rejection but does not exercise a symlink in the named case; coverage improvement candidate only, not runtime defect confirmation.
- Prior import findings and preview upload ACK versus byte readback distinction retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1300/1309; total MJS 3476/3485 (99.74%), remaining 9; total unique assets 3492. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch567.
