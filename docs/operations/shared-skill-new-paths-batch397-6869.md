# Batch397 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Five long suites selectively reviewed; remaining three read in full by retrieval, with output truncation noted for activation excerpt.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| p0-consumer-compatibility.test.mjs | b90b532ef892c11a9bdfb2771702cafad6c13163 | Raw history adapter, exact consumer parity, OFF identity, required observation and cross-series rejection. |
| p0-cpi-required-window.test.mjs | 9af47bbeeb62497c25ce0b72b47d64c1bbe06ea8 | Latest valid anchor, exact four calendar keys, irrelevant gaps tolerated only in scoped policy, zero denominator rejection. |
| p0-dgs10-official.test.mjs | d3751dbc677a6420cbd757cb153fbe7659fc2161 | Native daily percent semantics, actual observation dates, single official request, redacted failure without retry. |
| p0-fallback-activation.test.mjs | 0a045be013a45dbe926a94d35ca55b58bd57a996 | Lazy per-series secondary transport, primary success preservation, semantic gap and missing-key blocking. |
| p0-fallback-integration.test.mjs | ddedcb63a807a61bc11a39951ab620927d63cae3 | Explicit transport, candidate versus applied separation, per-metric request accounting, safe evidence and OFF preservation. |
| p0-fallback-policy.test.mjs | 04eb08496fb2ab489287f12d9ed1e4b593ff2171 | Allowlisted failure origins, semantic equivalence, provenance, time and raw baseline checks; fail-closed selection. |
| p0-fred-api-shadow.test.mjs | 27b4f9cb717d0d17272e1bd153f8fe462c1f9f27 | Bounded native observations, strict dates and numerics, incomplete response rejection, redaction and environment guards. |
| p0-fred-bls-shadow.test.mjs | 79c6a543d20831aa36abb231585bcd8605456bc6 | Shadow-only series normalization, observation versus fetch dates, vintage qualification, gap and freshness rejection, bounded calls. |

## Reuse and authority boundaries
- Candidates: raw consumer compatibility, exact calendar anchors, native unit preservation, lazy secondary requests, explicit transport, fail-closed evidence policy, bounded parsing and shadow isolation.
- Provider mappings, quota, freshness and permitted failure origins remain domain-specific; fixture parity is not live source verification. Explicit OFF simulation and live activation are distinct. No implicit transport, provider calls, credentials, browser, PC or operational change. Tests executed 0. Unread assertions and dependencies not certified.

## Inventory
- Product 1851; Controller 292; total 2143; MJS 2127/3485 (61.03%); remaining 1358; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch398, next eight unregistered Product MJS.
