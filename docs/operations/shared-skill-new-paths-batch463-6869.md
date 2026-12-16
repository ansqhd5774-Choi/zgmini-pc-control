# Batch463 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Five full source reviews and three selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| inflation19-public-runtime-readonly-once.mjs | 1608f4b0d351b4c337729f1fb5d17dc191364889 | Selected declarations: request validation, bounded response reading, fixed public fetch, API/HTML inspection and upload. HTML markers alone do not establish browser-rendered behavior. |
| inflation19-public-runtime-readonly-once.test.mjs | b08bfaac17581c8ec22317a5b384e4923ed842f5 | Full: exact owner/ref, fixed input lineage and 19/4 row coverage, HTML markers and streamed body limits. Fixtures only; no actual public fetch or browser test. |
| operator/ER1_PC_OPERATION_V2_ONCE.mjs | 5a675747a786055063bc03a26cdb6db6bbebdffb | Full: historical prototype, pinned source/config, parent reservation record, score then publication, uncertain effects after preflight. Local reservation record asserts remote creation but is not independent remote verification. Preflight reader is called before parent reservation validation; effect boundaries need host review. |
| provider-flags-b/candidate-profile.test.mjs | 0f6b3c7e2007b40aa82e48e61f6c6329ae1b2e9b | Selected tests: disjoint two-key profiles, exact manifest path, preservation of unrelated bytes, idempotence, malformed assignments and sanitized reporting. Tests not executed. |
| provider-flags-b/contract.mjs | f4564007d173591b601eec375545fc87beb04870 | Full: exact manifest fields, fixed two-key profile/path, digest and owner-event admission. Returned authorization object is mutable and no process-local proof identity is established by this module; trusted caller and committed manifest provenance remain required. |
| provider-flags-b/patch.mjs | 60ef4cf808cfcce1aec06ad07fed7eebb3c7bb8f | Full: pure bounded UTF8/BOM/EOL preserving rewrite, exact key roster, duplicate and ambiguous assignment checks, output hashes. Optional independent opening/closing quote pattern may accept mismatched quotes; changedKeys returns whole selected roster even when unchanged. Actual transaction and parser compatibility require separate verification. |
| provider-flags-b/provider-flags-b.test.mjs | e85627008ce9d8b42ff1da6abeeb8dc307a35f20 | Selected tests: exact admission, Git blob/CRLF, ACL and backup handling, CAS drift, rollback and concurrent tampering, paired readback and workflow pin. Fixtures and source assertions not executed. |
| provider-flags-b/report.mjs | 953bd290d977720f1e537f0b9c1346cfa57c1c9d | Full: selected key roster, request/manifest binding, hash syntax, backup evidence and paired remote byte readback. Control SHA syntax is checked but not equality to current env SHA; raw run ID not verified and reporter stamps current run. Success code versus before/after digest equality not enforced. Delivery is not actual effect proof. |

## Reuse and authority boundaries
- Candidates: bounded response reader, exact profile contract, byte-preserving configuration patch, CAS/rollback fixtures and sanitized paired result readback. Review mutable authorization, mismatched quote acceptance, actual changed-key semantics, report control/run binding and parent reservation provenance before reuse. No new operational authorization, tests, simulation, PC execution, provider calls or operational changes performed.
- Product MJS 2176/2176; Controller 476/1309; total MJS 2652/3485 (76.10%), remaining 833; total unique assets 2668. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch464.
