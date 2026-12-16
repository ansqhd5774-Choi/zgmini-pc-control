# Batch519 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8; three full reviews and five selected assertions reviews. Text equality not independently asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/s6-4078-backlog-only-transaction.test.mjs | 6afc1d666215851606d3b923fe42379222899145 | Selected assertions: durable POSTING marker, exact single dispatch, independent authority and re-read before effect, no automatic retry, readback before DONE; dispatch not operational success. |
| tests/s6-4078-windows-local-readonly.test.mjs | 8853e06d8d6c5fb1039962ee85e36b8e4bbaae5e | Selected assertions: fixed Windows local read-only double sampling, canonical approval bytes, cross-file snapshot drift and redirect rejection; no replay authority. |
| tests/s6-current-b-cas-approval.test.mjs | 3ab8bd91ec51cf65badb9e4f51bcc2d256cd638f | Selected assertions: current CAS and distinct immutable one-shot approval, stale prior approval rejection, scope and protected evidence drift; no operational authorization inferred. |
| tests/s6-maintenance-handoff-candidate.test.mjs | 86d77bc0df12d87627d78523a0a18ebbe08ac8a6 | Full: exact seven-to-seven source-only three-file handoff, runtime delta allowlist, prior CI policy preserved, candidate not Windows execution proof. |
| tests/s6-next-one-shot-b-approval.test.mjs | 0d7deb8cbf159a8f5868189a1012548e7eec4125 | Full: distinct one-shot manifest, exact current preimage and approval bytes, rejects stale manifest and actor/CAS drift; validation alone grants no execution. |
| tests/sec-core-fourfile-b-approval.test.mjs | ea641815a029daeef18ce686ade5538fc15a8baf | Full: four-file SEC manifest, structural insertion pins and three dependency additions, protected legacy file, no provider/DB/task effects. |
| tests/sec-core-structural-insertion.test.mjs | 7c83f114cf114000f7e02cb34647ff79220cb710 | Selected assertions: unique semantic anchors, CRLF preservation, approved byte hashes, scope and ambiguous anchor rejection, redacted read-only preview. |
| tests/sector-r3-d1-api-readback-readonly.test.mjs | 7f7f31bc65f02c05413491dbe5ec1c8352b54c1d | Selected assertions: exact same-event PC/D1/API evidence with body hash, time and digest, provisional or unavailable states distinguished; one-year PIT not proven. |

- Test-only reuse candidates: durable dispatch reconciliation, stable snapshot CAS, exact handoff manifest and byte pins, semantic insertion preview, same-event data readback. Historical fixtures confer no live authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 924/1309; total MJS 3100/3485 (88.95%), remaining 385; total unique assets 3116. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch520.
