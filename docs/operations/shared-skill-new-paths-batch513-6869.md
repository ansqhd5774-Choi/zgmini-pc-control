# Batch513 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8; three full reviews and five selected assertions reviews. Text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/public-source-ci-windows-migration.test.mjs | 4f632a3d8173ce7b79c307b3ebc4c608d42675e5 | Full: exact owner and same-repository hosted Windows source CI, immutable PR SHA, no host secrets or operational runner; audit itself hosted read-only. |
| tests/public-writer-b-failure-observe.test.mjs | 3c6f0d06fe4631336b853e9d758080ddb136dbfd | Selected assertions: public Writer B run and receipt observation, skipped reporter distinction, exact attempt and origin, pair consistency separate from provenance. |
| tests/publication-bea-mfg-result.test.mjs | a303e7ac298687f4123476341a5fd76868b5f335 | Full: manufacturing publication preflight and apply parser with immutable CSV hash, quarter, exact key and single-key D1 readback. |
| tests/publication-contract.test.mjs | f36583495664f795b60c28e26fa4bc54065dfe48 | Selected assertions: fixed publication allowlist, actor/request/manifest binding, explicit approval, publisher digest and ancestry, one-shot ledger and exact readback. |
| tests/publication-executor.test.mjs | 7002bfbea4372b8b18e32d3d170dc6a536dd7dc4 | Selected assertions: publication result parser, timestamp fence, fail-closed ledger, pinned source, isolated result directory, no retry after uncertain effect. |
| tests/publication-preflight.test.mjs | 2fce79260885bb54ea2734180262ce43cc811d38 | Full: paginated approval discovery, exact reviewed SHA checkout and opt-in ordering. |
| tests/r17-268-postcancel-readonly.test.mjs | 2f75246b359bf746005221d7da78b9189485d5b5 | Selected assertions: in-memory patch comparison and context verification, protected state evidence, active process/lease stop, no attribution without proof. |
| tests/r181-existing-task-once.test.mjs | d7e38f18cd4bc4e63daebba534ec3d24c7ebc509 | Selected assertions: one-shot existing task admission, preflight source pin, scheduler acceptance distinct from collection, retained claim on ambiguous launch and no retry. |

- Batch512 SHA transcription omission corrected in canonical inventory and prior detail; seven other prior records matched on re-fetch. No new count for correction.
- Test-only reuse candidates: hosted source CI, receipt verification, exact publication contracts, bounded postcancel assessment and existing-task one-shot admission. No live authority inferred.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 876/1309; total MJS 3052/3485 (87.58%), remaining 433; total unique assets 3068. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch514.
