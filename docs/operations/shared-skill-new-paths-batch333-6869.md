# Batch333 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| theme-data-center-power-cycle-r2.mjs | cdad6e73ef106bdbccfacc5ae06820250641edac | Bounded collection window, manifest verification before/after collection, resume status and private candidate only; public write rejected. |
| theme-data-center-power-d1-r3.mjs | ae09716d7b5da372c0bde428b3d4720c06ff57c5 | Key-scoped confirmed record writer, overlap history and contract drift checks, timestamp CAS and exact readback. |
| theme-data-center-power-gate-r6.mjs | a47b969039bd9f6d0795e75e1e605bcf5c2168cd | Live main SHA and named production check verification, public core readiness and optional tenth-theme observation. |
| theme-data-center-power-provisional-d1-r8.mjs | 1475d2751d112a7d7837b1c114b57f6c5c0b417e | Residual callable provisional D1 adapter, key restriction, timestamp CAS and readback; retirement boundary not enforced in this adapter. |
| theme-data-center-power-provisional-r8.mjs | 3d9e74312b3543c6a2aabb0bab95fa848a4210e4 | Manifest-bound GMH inputs and supplied-price provisional calculation; MarketParquet acquisition and storage builder retired. |
| theme-data-center-power-public-r3.mjs | e112988e2ab748968aa115c4833545233091c7fc | Pure derived record builder, explicit opt-in/risk acknowledgment, freshness and reader eligibility checks with licensing uncertainty retained. |
| theme-data-center-power-publish-r3.mjs | f4a582e64493708439ed3c97b18ab095dac8b874 | Private-to-public orchestration, candidate hash/manifest binding, separate publish admission, lane lock and distinct D1/public API verdicts. |
| theme-data-center-power-r1.mjs | 59fced5f44ea9e52bf119632ef5f4cd16d7ce53d | Stored-input calculation and content-addressed private artifact with containment and digest readback. |

## Reuse and authority boundaries
- Candidates: private collection/checkpoint separation, explicit publication admission, overlapping-history immutability checks, deployment/source binding, content-addressed artifacts and separate D1/public readback verdicts.
- R2 allows delegated collection only when enabled; private save is a filesystem effect. R3 confirmed and R8 provisional adapters use timestamp CAS, not exact body preimage CAS. Semantic no-op does not certify every field. Transport errors can leave outcome unknown without independent reconciliation. Key restriction and publicationAuthorized field do not establish token authority.
- Important static finding: the R8 runner (Batch332) and storage reader/builder are retired, but dcPowerProvisionalD1R8 remains a callable credential-backed mutation adapter without a local retirement guard. This is a residual path, not evidence it was invoked or externally reachable in production. Exclude from executable reuse; future authorized review should reconcile retirement coverage and call graph. No bypass, credential retrieval or invocation.
- R6 gate makes live public requests and binds named check metadata to main SHA; it does not prove served bytes are that deployment or eliminate subsequent main drift. R3 public record builder explicitly retains unknown licensing/reconciliation flags; acknowledgment is not independent licensing permission.
- Publisher validates candidate bytes and manifest but public API verdict checks history length only, not full equality. Exclusive lock and cleanup require ownership/concurrency review. Content-addressed save uses rename; concurrent replacement safety not proven.
- Selective static review, tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global executable skill promotion.

## Inventory
- Product 1339; Controller 292; total 1631; MJS 1615/3485 (46.34%); remaining 1870; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch334, next eight unregistered Product MJS.
