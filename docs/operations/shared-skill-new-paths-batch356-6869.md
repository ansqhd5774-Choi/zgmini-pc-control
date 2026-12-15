# Batch356 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of longer suites.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| earnings-bea-unit-stored-source-ci.test.mjs | b43d47cb361704d053f0cdddab116869426bd3d8 | Existing CI glob import wrapper for immutable stored archive test; no independent test logic. |
| earnings-c-service-ui-wiring.test.mjs | 39662b37fd85c88e9ab74ae309516fcabb8ce73e | Atomic optional service pair, schema/source/freshness validation, legacy five-row compatibility and shared desktop/mobile adapter. |
| earnings-credit-parity-r27.test.mjs | 87530f76ed4ef19183908e0bdde62617786cbccb | Peer table column/proportion parity, mobile layout, stored history only and source-specific release date labels with invalid-date refusal. |
| earnings-detail-completeness-r14.test.mjs | ab93c2b48305bb782912c0c315367d300cfdc8a3 | Cross-layer 13-ID parity, beginner layout and separation of composite reconstruction, individual observations and release provenance; three explicit historical TODOs. |
| earnings-e1-r5-asof-connection-r36.test.mjs | a857bcbe82af4838bd0b9cf537120e83ab2bd0ed | Eleven exact as-of series, date/current anchor and provenance checks, normalized S12 vs signed raw inputs, public field filtering and distinct guidance histories. |
| earnings-projection-metadata.test.mjs | 97a7d5b13e4b76fe48277c1adf7f0b8b7800a1ae | Metadata propagation, universe versus issuer count, zero/null preservation, private quality exclusion and distinct score contracts. |
| earnings-projection-observation-r20.test.mjs | 100ec9e26b4d916cef241f7780daab48286f505f | S6/S11 quarterly source-period validation, suppression of inconsistent histories, source-specific schedule expiry and CM-R1 projection continuity. |
| earnings-qfr-public-integration-r1.test.mjs | f95db4d1102aa0058f4a57696754720315d794d1 | Stored-only companion QFR route, desktop/mobile integration, unit and seasonal-adjustment disclosure, existing score isolation. |

## Reuse and authority boundaries
- Candidates: existing CI glob adapter, atomic optional group validation, peer layout comparison, cross-layer ID parity, exact observation/current anchor validation, public metadata allowlisting, source-specific schedule expiry and companion score isolation.
- The CI import wrapper is a distinct path, not an independently verified test suite or new reusable skill. No CI execution or dependency test result inferred.
- Atomic service-pair rule and legacy compatibility are source/schema-specific. Fixture readiness is not real BLS availability or D1 publication. Source regex checks do not prove rendered geometry, accessibility or deployed behavior.
- Preserve separate raw signed indices, normalized S12, reconstructed as-of series and quarterly source-period observations. R1/R2 guidance anchors and E1-R5 weights are version-specific. Current-vintage reconstruction does not prove PIT. Longer R36 suite reviewed selectively; its unreviewed tail is not certified.
- R14 contains three explicit historical TODO tests; these are not completed functionality and are not evidence of current production defects. Do not promote historical source gaps into new operational blockers without current evidence.
- Universe count, eligible issuer count, financial period, evaluation anchor and diagnostic/composite scores are distinct. Preserve null/zero and private-field exclusion. Hardcoded schedule fixtures are historical and must not become current release dates.
- QFR companion is non-scoring and stored-only by source assertions; no live data, publication, provider entitlement or execution authorization inferred. No dynamic Function or transpilation executed.
- Tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1523; Controller 292; total 1815; MJS 1799/3485 (51.62%); remaining 1686; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch357, next eight unregistered Product MJS.
