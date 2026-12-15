# Batch306 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit and returned recursive tree SHA: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; not truncated.
- Eight newly registered paths; exact-path duplicates 0. Two fetched contents and SHA matched pinned tree for all eight.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| EARNINGS_BEA_MFG_PROFIT_R6_D1_ONE_SHOT.mjs | d37b747850823e51c2fcbba3d0b0167a882dd723 | Archived BEA manufacturing profit CSV/metadata SHA verification; bounds, symlink rejection, source checkpoint pinning and freshness; optional D1 sidecar write under explicit apply and dual-source gates; no existing score write. |
| EARNINGS_BEA_UNIT_STORED_RAW_R1.test.mjs | c0370701f6cb8c05c73a16239a43d9b1f7bb3ca1 | 14 named tests: raw HTTP bytes, hash-pinned offline reread, UTF-8/length/provenance checks, archive size and symlink rejection, preservation of half-written archive. Fixture test asset, not runtime skill. |
| EARNINGS_CENSUS_QFR_R4_D1_ONCE.test.mjs | 33f08188b38ffdd2b83358df893c2dc14530c825 | 5 named tests: dry-run/apply confirmation, separate QFR schema and key, stored lineage, freshness, three preflight pins and per-request result directory. Current-retrieval data is not PIT. |
| EARNINGS_R3C_BLS_STORE_ONCE.mjs | c5f502a99a4cb51338c3be65199c28f2e3bd708a | Manual BLS POST capture and append-only transaction in existing SQLite; schema and lineage checks, rollback, no D1 or score changes. Default no-argument mode writes; service-only dry-run still calls provider and writes TEMP receipt. Service apply has explicit confirmation. |
| EARNINGS_R4_C_D1_MANUAL.mjs | 916bc9748bb20794f323693c0a42ab0c69457059 | Dry-run default, SQLite readOnly/query_only preview, revalidation of stored cohort and freshness; apply requires confirmation, main branch, approved config HEAD and tracked source diff check; writes D1 companion key. Always attempts TXT receipt. |
| EARNINGS_R4_C_D1_MANUAL.test.mjs | ec7f859bc4ea49689cd7218c6b326e2ebefe6be1 | 4 subprocess smoke tests with missing fixture PC source, checking argument parsing, no D1 attempts and timestamped TXT error receipt. Not live publication proof. |
| EARNINGS_R4_C_READ_MODEL_PREVIEW_READONLY.test.mjs | fa631e7f84bce009b260476c26b13f6500fd871d | 21 named tests: isolated SQLite fixtures, source cohort integrity, optional independent WPSFD42 service input, missing/zero base handling, stable source version, conflicting revision and older lineage corruption rejection; fixture writes and child process tests, no live PC access. |
| EARNINGS_R4_RISK_RAW_R1_D1_ONE_SHOT.mjs | 4e0b903124897d0cfb1e74055577a49caf65c761 | Read-only SQLite SELECT adapter, READY replay and four-factor raw sidecar payload; apply needs explicit confirmation and dual-source gate; D1 readback required. No PC SQLite or existing score write. |

## Authority and reuse boundaries
- Separate archive byte integrity from provenance, path ownership, source freshness and publication authorization. Digest checks alone do not establish upstream authenticity or PIT.
- BLS default runner is write-capable. Even service-only dry-run performs a provider request and emits a local receipt. Append-only transactional readback and rollback are reusable concepts, not blanket authority.
- D1 one-shot wrappers remain domain-specific: source pins, exact approved keys, explicit confirmation, source identity and authoritative readback. Dry-run may read protected local data and emit receipts. No wrapper executed.
- Manual C tracked diff guard is not a complete untracked-file or remote deployed identity audit. Static source identity checks are not production authorization.
- Four test assets contain 44 named test declarations in total. Test fixture writes, child processes and simulated adapter results do not establish production execution.

## Related tests at fixed commit
- tests/earnings-bea-manufacturing-archive-r6.test.mjs: archive hash, unsafe path, lineage, revisions, zero/missing values and B preflight pins.
- tests/earnings-r3c-bls-service-once.test.mjs: existing schema, append-only/idempotence, rollback, service isolation, receipt location.
- tests/earnings-risk-four-raw-pc-source-r1.test.mjs: fixture PC SQLite unchanged and missing DB fail-closed.
- Test names and source excerpts inspected; tests executed 0. Full line-by-line audit of long files was not performed; static classification only.

## Inventory
- Product 1123; Controller 292; total 1415; MJS 1399/3485 (40.14%); remaining 2086; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- No production code modification, PC/SQLite/provider/credential/D1/CI execution or publication. No global executable skill promoted.
- Next: Batch307, next eight unregistered Product MJS.