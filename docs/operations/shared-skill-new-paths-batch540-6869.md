# Batch540 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 2, selected functions/assertions 6.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/independent-writer/writer-install-preimage-readonly.mjs | cc3d8c1c68a16434e358d2c213823ec41b48ec2d | Selected functions: bounded preimage reads, approved insertion derivation, native-after preview hashes and source identity; preview not installation. |
| tools/inflation19-writer-source-a/inventory.mjs | 1d5afc24738e18a8bcabfa5dac2acfac3a6bfae4 | Selected functions: task XML and launcher parsing, Windows realpath and source identity observation, sanitized blocked reports. |
| tools/inflation19-writer-source-a/inventory.test.mjs | 699b25671991c6743389cf0926f95afa5dc0cbae | Selected assertions: approved launcher and junction resolution, traversal and malicious content rejection, redaction. |
| tools/inflation19-writer-source-a/transport/contract.mjs | 27902c0860d2878d1f802bb7ac38363b2c9fa48b | Full: exact owner event, request schema, immutable source and request identity binding; fixed A-grade transport. |
| tools/inflation19-writer-source-a/transport/entry.mjs | 7c5283b5938f953655f20cda8f801b114ee37750 | Selected functions: result projection and scoped inventory execution, exclusive local report write; not pure read-only transport. |
| tools/inflation19-writer-source-a/transport/transport.test.mjs | f3379517bbc4db8bb3455bd3938d03fc74a92136 | Selected assertions: event scope, sanitized result, exclusive report, nonzero child exit and fake upload transport. |
| tools/inflation19-writer-source-a/transport/upload.mjs | d54722ac1cfb1d579e479befefd69f4208ce5a96 | Selected functions: sanitized report upload and existing-report detection; remote writes. |
| tools/install-runner-watchdog.mjs | 588d79847d239f05d975116c6f58fb7e6e4bde37 | Full: protected task and configuration snapshots, retired task absence checks, distinct verify and mutating installation/startup paths. |

- Reuse candidates: bounded preimage derivation, launcher parsing and identity verification, exact transport contract and sanitized result fixtures. Local report creation, remote upload and Watchdog installation remain separately scoped effects; historical approvals confer no live authority. No reuse certification implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1092/1309; total MJS 3268/3485 (93.77%), remaining 217; total unique assets 3284. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch541.
