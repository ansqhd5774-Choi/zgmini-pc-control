# Batch508 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified in preceding turn, tree not truncated.
- New paths 8, duplicate 0; preceding turn double Contents text/Blob SHA and pinned tree SHA 8/8, rechecked tree SHA 8/8 this turn. Five full source reviews, three selected assertions/declarations reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/maintenance-s6-safety-handoff.test.mjs | cf3511eeda68b04cef30d12557fe7e136316ab49 | Full source: seven-to-seven handoff pins four changed modules, validates source bytes and preserves CI B identity without granting native B authority. |
| tests/maintenance-source-packet.test.mjs | b6ba4f781f55dd1f5cb858d248ec687d7c3c8e8b | Full source: immutable Git bytes, independently verified ancestry, source set/CAS/size/hash restrictions and source-only CI boundary; historical receipt not current approval. |
| tests/market-calendar-er1-dec31-evidence-readonly.test.mjs | 68e1006aa50ee0c032c7bb79bcf3e5d4674dbfa0 | Selected assertions: independent 31-day SQLite/archive coverage, missing versus invalid versus empty, symlink rejection, WAL/SHM metadata stability, no raw disclosure or actual value proof. |
| tests/market-calendar-er1-nov30-availability-readonly.test.mjs | 1b7a10185f13e1ca72a0633ee2de564b205fa7a2 | Selected test declarations: November coverage separated from actuals and scores, invalid/missing days, fixed root, bounded old archive and deduplicated future candidates. |
| tests/market-calendar-er1-saved-status.test.mjs | b51d82a8f5031410c2830f57fc98e46de4d03ba4 | Selected assertions: zero actual values valid, invalid/conflicting day quarantine, bounded input, binding fingerprint, share-class collisions and symlink rejection; no raw values. |
| tests/market-calendar-r44-input-audit-readonly.test.mjs | 6b54413b1ce7fd779f679ebac7776096a50b07e9 | Full source: strict CSV, metadata exclusions, duplicate and share-class conflicts, exact USD threshold, missing reason partition and invalid root zero effects. |
| tests/market-calendar-r44-production-readonly.test.mjs | 23de5b9254bbe5f4f6434f1c6f6b35fe57f495d0 | Full source: mocked fixed public GETs, expected header/ticker/grade, redirect rejection, network unknown distinct from failure; no live UI proof. |
| tests/market-calendar-r44-runtime-readonly.test.mjs | 3c043ebfc98e84381d0d97206b76fd2b554f3883 | Full source: bounded sanitized checkpoints, malformed counts and invalid root, exact D1 key/epoch/hash receipt at publish time distinct from independent current readback. |

## Reuse and authority boundaries
- Candidates: immutable source packaging, approval byte pinning, missing/invalid/empty discrimination, strict CSV audit, bounded public GET and exact publication receipt reconciliation. Test fixtures only; no current operational authority.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 836/1309; total MJS 3012/3485 (86.43%), remaining 473; total unique assets 3028. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch509.
