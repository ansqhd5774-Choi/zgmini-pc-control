# Batch483 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Six full source reviews, two selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/calendar-source-d30-windows-b-simulator.test.mjs | 22f50310d521b37e5f9c47f6a12001a915ea4bb5 | Full: exact three-file draft, synthetic approval/provenance, missing lease/quiescence, digest drift and simulated rollback. Simulation only, not live installation or genuine approval. |
| tests/calendar-source-d30-windows-d30-sqlite-readback.test.mjs | 9eb079a288aca7cfd825cd05d9cb2f3327b7d3c9 | Selected test names: NY calendar arithmetic, scoped readback admission, exact current input rows, missing/invalid payload and supplier failure. Actual database freshness, access and no-write behavior not independently verified. |
| tests/calendar-source-d30-windows-preview-host.test.mjs | a1b838f8059baf0b024403898e9c182b0ca275ee | Full: owner/private Issue, exact control SHA and request scope, bounded event parser, non-Windows denial, retired workflow source check. Historical fixture not present-day authority; no live host read. |
| tests/calendar-source-d30-windows-preview.test.mjs | 2f5d044fe0382399935ec4be8c2e2e5cbb7e75d5 | Full: injected trusted control and exact candidate checkout, fixed three-file/two-commit reads, incomplete port and error redaction. Synthetic bytes deliberately stop before provenance; no real merge or installed source verification. |
| tests/calendar-source-d30-windows-stage.test.mjs | c79dc9a86826616ae537b0a46b0eb42082503d89 | Full: isolated three-way merge, conflict and mixed EOL stops, final LF special case, exact scope, pinned bytes and approved after-digest comparison. Small text fixtures do not certify general merge preservation or Windows staging behavior. |
| tests/ci-approval-approval-source-integrity.test.mjs | 2df564b77226dbb8c644aa8612450dfa3c6c13d0 | Full: synthetic immutable source pin, Git blob/SHA256, repository/revision/path/byte mismatch, mutable ref and self-approval rejection; all cases forbid publish/execute. Caller observation and actual repository provenance remain external. |
| tests/ci-approval-completed-run-intake.test.mjs | 55280bbc3324c4ab01008c95b76d52a4e272805d | Selected fixture/test names: exact completed CI and owner-merged source, immutable approval publication, bounded prior inventory, staged exact PR and CAS, uncertain writes/no replay, retired source route. Full transport, authority and concurrent effects not reviewed; tests not executed. |
| tests/ci-approval-contract-adapter.test.mjs | efe69bc69a8ead5d19d1c12cf891f0521d51a047 | Full: shadow-only existing A/B contract checks, preimage/hash and extra-command denial, unapproved candidate construction, excluded C/D1 effects. Synthetic/historical manifests are not transferable approval and shadow match cannot authorize execution. |

## Reuse and authority boundaries
- Candidates: bounded preview and merge preservation fixtures, independent immutable source checks, exact CI/approval lineage and shadow-only contract validation. Test-only assets, not certified runtime skills. Synthetic simulation, historical source/approval and CI matching are not live proof or execution authority; actual DB readback, merge behavior, GitHub concurrency and transport remain unverified. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 636/1309; total MJS 2812/3485 (80.69%), remaining 673; total unique assets 2828. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch484.
