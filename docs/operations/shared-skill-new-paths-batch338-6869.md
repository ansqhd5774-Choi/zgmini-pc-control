# Batch338 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| theme-space-satellite-auth-r31.mjs | c560393c7efa92e170f731de4a01a27568ca4365 | Historical credential adapter, core digest and configured source checks, delegated dynamic imports and audit path. |
| theme-space-satellite-auto-r8.mjs | e10e48a262da01eece0f3dbfc62342e34c3fde38 | Retired R8 execution entry calls MarketParquet retirement helper. |
| theme-space-satellite-d1-r29.mjs | 16094b8100b8ec068f959310b1e48cdfefc2977a | Version/key-scoped confirmed storage adapter, overlap history preservation, timestamp CAS and exact readback. |
| theme-space-satellite-operational-r28.mjs | e2a60c3f13b9980a82572343a47db2fe22249796 | Stored-price manifest verification, bounded file and row reads, shared benchmark and approved roster calculation. |
| theme-space-satellite-provisional-d1-r8.mjs | 2b10d338c79523fb797136515de1efd470f256e7 | Residual callable provisional mutation adapter, key scope, timestamp CAS and exact readback; no local retirement guard. |
| theme-space-satellite-provisional-r8.mjs | cb0fd059786e1461885a7e9eabf27910db0e0eed | Supplied-input provisional calculation; archive reader and storage builder explicitly retired. |
| theme-space-satellite-public-r29.mjs | 51250ea5fa779085f762f97614e5c48b33d912ca | Pure opt-in versioned record builder, private candidate shape and lineage checks, public reader eligibility. |
| theme-space-satellite-public-r32.mjs | 2b15c3ffd75b872ee18ea2a8a4a56e8ccb96c3fe | New versioned public record projection with historical single-ETF continuity policy and reader eligibility. |

## Reuse and authority boundaries
- Candidates: version/key isolation, manifest-bound stored-price validation, overlap preservation, explicit versioned projection and reader contract checks.
- Auth adapter verifies a single core digest, not all dynamic dependencies; delegated audit and credential resolution may have effects. Do not retrieve tokens or invoke it. Compare with Batch332 historical auth adapter as a consolidation candidate only, not verified equivalent.
- R8 runner and archive acquisition/build entrypoints are retired. The provisional D1 adapter remains callable without a local retirement guard, analogous to Batch333 DC finding. No evidence of production exposure or actual invocation. Exclude from executable reuse pending authorized retirement coverage/call-graph review.
- Both D1 adapters use timestamp CAS, not full body preimage CAS. Semantic no-op may omit other fields. Transport errors can leave unknown outcomes; exact successful readback does not prove reconciliation after failure. Key checks are not independent token authority.
- Operational price validation bounds individual files and rows, but not necessarily aggregate work or concurrent substitution. Manifest hashes are not independent data licensing or source authenticity.
- R29/R32 builders accept explicit publication flags and supplied candidate digests, not independently verified permission or bytes. Historical fixed-current AUM versus single-ETF continuity policies are distinct contracts; do not merge them as semantic duplicates or promote scoring changes.
- Selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1379; Controller 292; total 1671; MJS 1655/3485 (47.49%); remaining 1830; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch339, next eight unregistered Product MJS.
