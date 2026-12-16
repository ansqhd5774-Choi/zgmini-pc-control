# Batch451 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews and four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| ci-approval/request-preview.mjs | 40a0bcd16689f5d726b6c29b3083eb485a2ed6e1 | Selected scoped request, existing approval, public Writer policy and Native A preview entry points. Preview is not submission or execution authority; implementation not fully reviewed. |
| ci-approval/shadow-decision.mjs | 44451bb808cf3a2353dd6d84674814f32f68b87b | Full: exact request and synthetic authority binding, request-state reconciliation, CI/base/rollback/resource/receiver checks. Shadow-only output; simulated facts never constitute operational proof. |
| ci-approval/source-ci-contract.mjs | 7d2f6742a1a3d829d4dd97467bea532bd1fe254b | Selected workflow identity, regression contract digest, attempt evidence, artifact verification and discovery interfaces. Actual artifact integrity, freshness and completeness implementation requires full review. |
| ci-approval/writer-candidate-review.mjs | b6770a288d60205818e568e4c06c72f6285f8056 | Full: exact push CI run/job/steps and checkout log binding, delegation/diff equality, optional live preimage roster and target byte SHA256 verification. Source-only explicitly defers live checks; trusted input and imported validators not independently certified. |
| controller/inflation-census-m3-archived-headers-readonly.test.mjs | c7b48b3ffa0395ab26b0e1383285f9640008917e | Full: fixed-year archive header fixture, consumed vs unused duplicate headers, missing years, hash mismatch, symlink and strict platform admission, safe projection. Tests not executed. |
| controller/inflation-core-lock-observation-readonly.test.mjs | 51a76a59d3b0ade9550764a74f56536089ee3916 | Full: injected clock/task/sample fixture, bounded observation, active lineage vs absent engine, canonical path and unknown/error handling. No live lock observation or authority granted. |
| controller/inflation-event129-evidence-readonly.test.mjs | cea76072a5024eb405315dba280975c5a1462501 | Selected test names for Event129/WMI/Task lineage, encoding and reader shapes, lock races, first failed stage and sanitized uncertainty. Historical incident scope; no execution. |
| controller/inflation19-d1-readback-readonly.test.mjs | 8e6e83374846c8b5de14981d2e1940dda05f46c2 | Selected test names for fixed-key D1/local value/date/version/SHA comparisons, historical points, metadata drift, missing local stage and D1-only evidence. No actual D1 access or test execution. |

## Reuse and authority boundaries
- Candidates: shadow decision separation, source CI evidence contracts, target-byte verification, consumed-header classification, bounded lock observation and readback comparison fixtures. Distinguish source-only from live verification, synthetic facts from actual authority, absent observation from proven failure, D1-only from local match. Artifact verification and selected test/implementation behavior remain unverified. No tests, simulation, PC execution, D1 access, publication or operational changes performed.
- Product MJS 2176/2176; Controller 380/1309; total MJS 2556/3485 (73.34%), remaining 929; total unique assets 2572. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch452.
