# Batch526 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8; five full reviews and three selected assertions reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/w03-gmh-seven-manual-once.test.mjs | 0afad990234dcf3fa33d128674935e0b86b6d888 | Full: historical owner-scoped one-shot source pin, bounded request and receipt contract, no scheduling or public writes; injected launch fixture not live execution. |
| tests/w03-gmh-seven-private-score-once.test.mjs | dcbe8da23c0775166f08c24ebc0a7d5cc30e84ba | Full: distinct authenticated private score operation, exact 7x252 and input/artifact digest checks, no provider or public writes, sanitized receipt. |
| tests/w03-gmh-seven-public-compat-a.test.mjs | b63bfb91ec8d18dc73ec60af6f10ea2684c87fc1 | Selected assertions: fixed public read-only comparison of private score, date alignment and bounded differences, exact source provenance; no publication or D1 seed authority. |
| tests/w03-gmh-seven-saved-score-v2.test.mjs | 76b2d072c411183c411440415322b9aa45cf8e53 | Selected assertions: saved V2 evidence and artifact/checkpoint hashes, ancestor-compatible unchanged control source, redacted STOP receipt and no public effects. |
| tests/w03-paid-private-readonly.test.mjs | aeecfee48280d4036c182eb0ab34e4924894b96d | Selected assertions: private 252-point history and raw-byte digest validation, partial and corrupt states, D05 approved roster coverage distinguished from dashboard count and one-year completeness. |
| tests/w03-paid-source-coverage-readonly.test.mjs | d068c16245ec41511898ee7764b0e27e00d55fab | Full: exact stored source receipt lineage and bounded per-symbol coverage metadata, continuous observed SPY session counts, tampered or missing source rejected. |
| tests/w03-r179-guard-shape.test.mjs | 65702150e7f0f2248c27f67f3bb5dd7696474c40 | Full: exact private source pin and bounded static guard-shape classification, duplicate/ambiguous conditions distinguished, redacted output and no patch authority. |
| tests/w03-r179-seven-readback-approval.test.mjs | 45813ad5affa8b487abfa73eeec6d9995dec4208 | Full: historical immutable approval manifest digest, exact source/target/preimage and one-attempt scope, prohibited provider/database/task/other-source effects. |

- Test-only reuse candidates: immutable source admission, bounded private receipt and history evidence, saved artifact validation, coverage lineage, redacted source-shape diagnosis and exact approval scope. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 980/1309; total MJS 3156/3485 (90.56%), remaining 329; total unique assets 3172. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch527.
