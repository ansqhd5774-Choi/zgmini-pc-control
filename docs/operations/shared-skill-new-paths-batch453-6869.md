# Batch453 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Two full source reviews and six selected declaration/guard/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| direct-writer-b/configured-source-pin.mjs | 404237b78878917bd15c2abac4ec95af2a5153cd | Full: approval loader bridge, mode-specific source SHA and runner-path checks, Windows Actions output append. No operational PC effect authorized by output alone; imported authorization and Git subprocess behavior not certified. |
| direct-writer-b/proof-only-report.mjs | 4f4c0f0324aa8e1b3a4f1fccf691c4525998eccf | Selected transcript/CLI proof sanitation, readback and reporting interfaces. Remote upload/comment effects separate from read-only proof; completeness and sanitization implementation not fully reviewed. |
| direct-writer-b/proof-only.mjs | aefeab6608982f6c3276eb26d42c10b3a81d10d2 | Selected fixed proof issue/approval, Git and file checks, CLI entrypoint evidence, package build without installation and pre/post state checks. Historical proof intake; no live proof or operational authority inferred. |
| direct-writer-b/proof-only.test.mjs | fa202f77cd345db31471a205d1cba41c2a7bb09c | Selected tests for pinned proof, V1/V2 evidence compatibility, isolated CLI child, bounded exit, retired intake, concurrency and paired reporting. Tests not executed. |
| direct-writer-b/report-step-evidence.test.mjs | 7a70e320b1eb8f75f35bf1e02d23fc354da250b8 | Selected tests for first-fail preservation, missing result, process/result contradiction, successful step plus zero exit, checkout failure distinction and create-only TEMP evidence. Historical fixtures only. |
| direct-writer-b/report.mjs | b7fe6e6004c281dae009426e07133b84a9d1993a | Selected process provenance, sanitized report, exact readback and pair completeness checks. Remote write/comment effects; full provenance and idempotence behavior not certified. |
| direct-writer-b/run.mjs | 525f28250df8c20cf2044e17a31237cc1b426194 | Selected approved-once dispatch, injected Native adapter and installed registry capability checks. Effectful receiver; full authority, claim and rollback implementation not reviewed. |
| er1-b-contract-v2.mjs | d2a1d747982dd0c58990c803c99c8a54f71007c9 | Full: bounded raw approval bytes, recomputed manifest SHA256, pinned source/paths and private digests, exact bundle hash comparison. Historical edition only; imported validator and caller-provided readFile/root provenance must be separately verified. |

## Reuse and authority boundaries
- Candidates: approved source pin bridge, proof-only evidence contracts, process/result contradiction classification, paired readback and pinned bundle validation. Separate proof from installation, report delivery from execution, workflow output from authority and historical edition from active policy. Imported authorization, read adapters, root provenance and effectful receiver implementation require review before reuse. No tests, simulation, PC execution, deployment or operational changes performed.
- Product MJS 2176/2176; Controller 396/1309; total MJS 2572/3485 (73.80%), remaining 913; total unique assets 2588. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch454.
