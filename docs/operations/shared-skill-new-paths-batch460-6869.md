# Batch460 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews and four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| inflation-manual-b/core-lock-owner-probe.test.mjs | 30c354c76006b6a9dafd787cd348140559afbdb3 | Full: VM-based WSH/COM/WMI fixtures, task-engine ancestry and lock PID, disabled task and error rejection, sanitized boolean output. Mocked environment only. |
| inflation-manual-b/core-lock-path-evidence.mjs | 6b1c53915102ca8b1fe58f0eb4cfd12635e9ca64 | Selected declarations: bounded bytes, XML decoding, pin validation, checkpoint evidence and path inspection. Full physical-path and attestation implementation not reviewed. |
| inflation-manual-b/core-lock-path-evidence.test.mjs | 3b8866f715523ec4082a0459cf7f5c6729c16353 | Selected tests: Core/Korea task homes, effective home versus runner environment, launcher/source drift, recent checkpoint, missing attestation. Tests not executed. |
| inflation-manual-b/core-task-event-owner-proof.mjs | fd0d25094c209f48377197ba4d9ca662cd628787 | Full: fixed event provider/channel/task/image/PID, process creation and lock timestamp binding, bounded waiting and V1/V2 distinction. Regex extracts first matching field; duplicate-field ambiguity and direct lock-age freshness should be explicitly reviewed. Caller live identity remains independent proof. |
| inflation-manual-b/core-task-event-owner-proof.test.mjs | 84743d8c74e2c68108154929c12f0585e5fd389c | Selected tests: event identity, PID reuse, filtered scheduler visibility, bounded log parsing, WMI witness, Korea wait and exact Core command. No execution. |
| inflation-manual-b/core-task-vbs-chain-proof.mjs | 59958dd1e595690e63be26a4b7534db80ad93c99 | Full: bounded Event129 candidates, fixed VBS launcher hash roster, witness chronology and task/owner matching. Candidate list truncates to six; ordering/completeness and witness-to-candidate PID binding require trusted adapter verification. Hash callback must enforce actual file identity. |
| inflation-manual-b/core-task-vbs-chain-proof.test.mjs | 1ea89123850dfb979aa3be35b4a7a98bf579a879 | Selected tests: allowed launcher image, live witness, pinned fingerprints, intermediate script hashes and sanitized WSH compatibility. Historical PC receipt reference is not fresh proof. |
| inflation-manual-b/fixture.mjs | f12ac28890018921ae71e6c033ffc9e347d035a9 | Full: synthetic manifest/event/request and digest fixture builder; fixed mock hashes, bounded effects and lease mode. Test-only, never production authority. |

## Reuse and authority boundaries
- Candidates: fixed Task identity, live lock-owner and process incarnation evidence, bounded Event129 parsing, pinned launcher chain and isolated fixtures. Review duplicate XML fields, freshness, candidate truncation and witness binding before reuse. No relaxation of existing authority, no tests, simulations, PC execution or operational changes performed.
- Product MJS 2176/2176; Controller 452/1309; total MJS 2628/3485 (75.41%), remaining 857; total unique assets 2644. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch461.
