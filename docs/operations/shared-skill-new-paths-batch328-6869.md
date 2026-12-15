# Batch328 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| rate-sentiment-publication.mjs | 8fe008da877f44e1ec8fea7af97317386f6e4b32 | Stored rates decode and score projection, bounded gzip output, local and remote timestamp guards, exact remote readback. |
| recession-r3-refresh.mjs | e46199a3039021f7c0b8de6ab9e376030ad96b76 | Methodology-specific pure shape refresh predicate; preserves valid null/empty histories. |
| sec-dera-zip-r1.mjs | fdc29d72e38439dd9effcb3d31e16854bd0e256b | ZIP central-directory lookup and entry extraction, TSV parsing; declared size check but incomplete decompression bounds. |
| sector-fear-greed-r1-readiness.mjs | 36493b38fbe23d895e39970e130c92c10a0e939d | Stored universe/price/SQLite readiness and component coverage diagnostics; local JSON/text reports. |
| sector-fear-greed-r3-etf-incremental.mjs | edd0a0efaab08f690284340faec70c3654630752 | Retired provider entry: unconditional EXCLUDED_BY_USER return before legacy collection body; legacy overlap/quota code unreachable. |
| sector-fear-greed-r3-input-cache.mjs | 32658b58210fc4741390c360e994e8992e02ae83 | Input metadata and source import-graph fingerprint, output digest verification, pre/post fingerprint drift rejection and staged cache writes. |
| sector-fear-greed-r3-local-cycle.mjs | 4cc6434d9d7158de7ccff809d0ffd72af6bf2a88 | Rolling stored-source calculation, optional local DB output, stale/newer/same-date conflict preservation and canonical readback. |
| sector-fear-greed-r3-rolling-local.mjs | f9937493d264a978f830047a99903eba7a306e50 | Stored rolling stock/ETF and PIT input assembly, paid connection admission, scoped benchmark repair, cache reuse and fixed 252-point parity checks. |

## Reuse and authority boundaries
- Candidates: methodology-specific shape checks, bounded gzip decode, exact output readback, readiness diagnostics, cache fingerprint and output digest, stale/conflict preservation and rolling parity comparison.
- Rate prepare performs local upsert and publish performs remote upsert; equal timestamps can replace differing bodies, not full preimage CAS. Gzip cap does not cap plain input. Current vintage is not PIT proof; caller authority is unverified.
- ZIP reader is not safe for untrusted archives as-is: declared uncompressed size checked but inflateRawSync has no maxOutputLength; compressed and central directory allocations lack independent small bounds, short reads/offsets/CRC and duplicate names require validation. Do not promote as general extraction skill.
- Sector readiness writes reports; SQLite read-only access is not proof of zero filesystem effects. ETF incremental entry is explicitly retired: early return prevents legacy provider calls and writes; do not revive or reuse unreachable collection code as an approved execution path.
- Cache fingerprints data metadata rather than all data bytes; static import regex does not cover all dynamic dependencies. Pre/post checks and output digest improve reuse but do not prove atomic multi-file snapshots or concurrent writer safety. Local cycle can build/write rolling artifacts even without DB write flag; delegated DB writes and evidence callbacks need separate certification.
- Rolling input paid connection metadata is not fresh entitlement verification; fixed benchmark repair and parity checks are domain-specific. Preserve existing source policy and owner-approved retirement.
- Selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1299; Controller 292; total 1591; MJS 1575/3485 (45.19%); remaining 1910; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch329, next eight unregistered Product MJS.
