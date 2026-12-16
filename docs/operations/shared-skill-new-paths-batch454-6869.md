# Batch454 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Two full source reviews and six selected declaration reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| er1-b-contract.mjs | 66793c3882d16c820527d599a47ef52df630f7a6 | Full: exact issue/request scope, bounded approval bytes and SHA256, pinned bundle roster, result/exit classification. Historical operation only. Result parser collapses duplicate keys and accepts selected fields without full schema validation; blocked result does not independently prove absence of effects. |
| er1-b-entry.mjs | 69b415c3452e619a6b8e1fb4ce75fc267232c62a | Selected declarations: global one-shot reservation, sanitized environment, fixed path/file checks, checkout identity, execution and result persistence. Effectful historical receiver; atomicity, reservation and recovery implementation not certified. |
| er1-b-independent-publisher-v2.mjs | 72b85547a1c6c70794a465f5d8e12b40802cdf54 | Selected declarations: approval and config binding, pinned source hashes, OAuth inspection, legacy reader verification and independent publication. Actual D1 effects and credential handling not certified. |
| er1-b-upload.mjs | 74e0b251d960aa7e17a788944f634fbd2c697c2b | Full: request-bound sanitized result, bounded status/code/write values, JSON/TXT upload and issue comment. Counts successful PUT responses without byte readback and can report incomplete pair; fixed zero counters and BLOCKED-to-zero mapping not independent telemetry. |
| er1-dec31-derived-score-v1-entry.mjs | 9c831512f73fdae842df53fb42b0414ecf152fbc | Selected declarations: request validation, approved file, verified source, execution and upload entry points. Historical derived-score V1 adapter; detailed effect and scope not certified. |
| er1-dec31-derived-score-v2-entry.mjs | c5d7a1f2c4b88b4eab5d9b956e20ff35fe658496 | Selected declarations: request/approval/source verification, execute and upload interfaces. Separate V2 historical source; equivalence to V1 and supersession not established. |
| er1-dec31-entry.mjs | 53121af420a9ca26819ea8e6197589bf47c6242f | Selected declarations: request, source and approval verification, execution and upload. Historical dated entry; no operational authority or currentness inferred. |
| er1-dec31-html-publish-entry.mjs | 725ada1086085b74ea06ad9f325463c8dfd2b10a | Selected declarations: request, approval and source checks, execution and upload. Historical publication entry; actual HTML publication effects and verification not certified. |

## Reuse and authority boundaries
- Candidates: exact request admission, bounded manifests, pinned bundle digests, one-shot reservation interfaces, sanitized reports and effect/result separation. Review duplicate-key handling, actual observed write counters, remote byte readback and incomplete result pairs before reuse. Historical V1/V2 and dated adapters are not active authorization or proven equivalent. No tests, simulation, PC execution, provider requests, publication or operational changes performed.
- Product MJS 2176/2176; Controller 404/1309; total MJS 2580/3485 (74.03%), remaining 905; total unique assets 2596. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch455.
