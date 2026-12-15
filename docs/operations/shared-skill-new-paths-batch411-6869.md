# Batch411 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two Contents reads matched complete text and Blob SHA 8/8; fixed tree Blob SHA matched 8/8. Eight source files reviewed in full.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| sec-breadth-native-protection.test.mjs | 912b4cc20b7b13c32144ec80c5a46798a68d9dc1 | Attested transport injection, destination and method restriction, streaming size limit, preserved response bytes. |
| sec-fund-flow-current-xlsx.test.mjs | 5fdcd57784e32b888b38e11e32ad4686f70e205c | Spreadsheet date conversion, signed percent normalization, zero preservation, sparse/duplicate/period rejection. |
| sector-daily-collection-cache.test.mjs | dd5a7bd4f28ffc55b8d6b3b2348e0d43b128cb7c | Retired collector exclusion, no retry or provider call, unchanged checkpoint and cache bytes. |
| sector-etf-quota.test.mjs | 89524f55313dd754669dc9d475c81af9a35ce6b3 | Explicit retirement takes precedence over injected quota-protected fetch; no filesystem effects. |
| sector-fear-greed-r1-inputs.test.mjs | 847937b8393331a888cd8ab78609480d96ea0197 | Exact GICS mapping, current-universe provenance, coverage and warmup boundaries, duplicate conflict rejection. |
| sector-fear-greed-r1-readiness.test.mjs | e368320c85565088db71f6811143a6eda7456cdf | Component versus final readiness, no benchmark substitution, query-only DB and isolated report outputs. |
| sector-fear-greed-r1-shadow.test.mjs | 09e58bf0ce027c3d74bdd609250fffc35858d72a | Versioned weights, reference history admission, missing option input blocks final score without renormalization. |
| sector-fear-greed-r3-five-axis-complete.test.mjs | 3b584c0f9bbcc044c568862291ddc249227512dc | Approved version-specific rational weight completion, formula equivalence, null/range rejection and ULP monotonicity. |

## Reuse and authority boundaries
- Candidates: attested transport, strict matrix parsing, retired-operation no-effect checks, provenance/coverage admission, component readiness and version-specific numerical regression.
- SEC host/size rules, retirement decisions, GICS mapping, benchmark identities, weights and reference windows remain dedicated contracts. R1 no-renormalization and approved R3 five-axis completion are distinct model versions, not interchangeable. Current-universe history is not point-in-time certified. Static inspection only; no tests, SQLite, provider calls or operational changes. Dependencies not certified.

## Inventory
- Product 1963; Controller 292; total 2255; MJS 2239/3485 (64.25%); remaining 1246; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch412, next eight unregistered Product MJS.
