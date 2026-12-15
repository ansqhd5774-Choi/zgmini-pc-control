# Batch287 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B286, 1,255 records (Controller 292 / Product 963), MJS 1,239; branch HEAD before this batch `9f81c9bfc484e23e98ef210dfdffbae8f859f868`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Seven corresponding tests were inspected statically; tooltip position test path was not found in the fixed tree. Tests executed: **0**. No runtime, CI or operational pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/score-history/d05-lineage-local-record-r1.mjs` | `e7e597a1765ee591fbc115aa0aa468446d1440b0` | Explicit development-only bridge: after archive evidence preparation, calls append adapter with caller-supplied path and exclusive Writer. **Common candidate:** separate prepare/commit responsibilities and explicit caller-owned authority. **High-risk boundary:** local filesystem write; does not choose path or grant lease. |
| `lib/score-history/d05-private-theme-final-events-r1.mjs` | `622833f83cdd06ae8cb589f2f99d2a5f3ef737f6` | Verifies previously stored private theme payload by SHA, source/registry version, confirmed date and event schema; writes/reads bounded private final-event artifacts. **Common candidate:** hash-verified source receipt, schema/lineage binding and bounded private event archive. **Boundary:** theme schemas and filesystem artifact lifecycle; write-capable. |
| `lib/score-history/market-batch-provenance-r1.mjs` | `2a3d645ac38f46067b812cd0517c99988b368621` | Pure comparator matches already-selected body and stored clock to exactly one candidate batch row, rejects 0/multiple matches and returns SHA without raw body. **Strong common candidate:** exact selected-record provenance join and ambiguity rejection. **Boundary:** seven market source keys and caller decoder. |
| `lib/score-history/market-batch-provenance-read-r1.mjs` | `814be972fb9ab2ac1cd9e67c87a832263f910927` | Read-only SQL adapter searches latest ten existing batch candidates for caller-provided selected input; does not select/replace input. **Common candidate:** caller-owned selection plus bounded read-only evidence lookup. **Boundary:** existing D1 table/query and selected source keys. |
| `lib/score-history/market-input-observation-shadow-r1.mjs` | `cc1597324ee1c7706911440d0be3aeecc575d3aa` | Wraps original Reader without changing returned inputs, records selected reads/freshness/direct-selection callbacks and attempts provenance matches; emits partial/UNPROVEN outcomes without affecting score inputs. **Strong common candidate:** side-channel observation and claim-scoped provenance with no mutation of the primary path. **Boundary:** approved market Reader/store and seven-source contract. |
| `lib/sector-tooltip-position.mjs` | `7ae5df94ebc2c2e426f91f6ca591e691722514c8` | Pure finite-input tooltip placement with edge flipping and plot-bound clamping. **Common candidate:** bounded UI overlay positioning and invalid-geometry fallback. **Boundary:** chart coordinate system/padding assumptions; no matching test path found in pinned test tree scan. |
| `lib/supply-r10-stored-display-r4.mjs` | `9e97bbb269e7091f085f6c36a7f2a35170c535d9` | Presentation-only verification of exact five-factor R10 payload, fixed weights, 12 input slots, source clock and 13 adjacent monthly history values; never re-scores or promotes R9. **Common candidate:** verified-payload display gate, exact expected component contract and contiguous history validation. **Boundary:** supply R10 method/factors/weights and current-vintage policy. |
| `lib/theme-chart-day-r62.mjs` | `54649a8308de791d01d1833776489d2d331227f3` | Strict UTC calendar-day validator round-trips parsed dates, rejecting normalized impossible days. **Strong common candidate:** canonical calendar-date validation at UI/data boundary. **Boundary:** theme chart caller only; helper itself is pure. |

## Static test inspection

- `tests/d05-lineage-local-record-r1.test.mjs`: exact archive prerequisite, explicit Writer fixture, local append outcome and refusal/cleanup semantics.
- `tests/d05-private-theme-final-events-r1.test.mjs`: stored payload SHA/source/registry/confirmed date checks, immutable event shape and bounded private daily history.
- `tests/market-batch-provenance-r1.test.mjs`: exact stored-body/time match, property-order independence, duplicate/foreign/corrupt candidate rejection and hash-only evidence.
- `tests/market-batch-provenance-read-r1.test.mjs`: bounded latest-ten read-only SQL, no selection substitution, duplicate ambiguity and caller decoder behavior.
- `tests/market-input-observation-shadow-r1.test.mjs`: all seven selected reads witnessed, reader result identity preserved, unmatched evidence does not alter inputs and no writes.
- `tests/r4-supply-r10-stored-display-48.test.mjs`: five approved factors/weights, true 0/100 handling, rejection of R9/candidate/partial/stale/wrong-vintage payload.
- `tests/theme-chart-day-r62.test.mjs`: leap day validity, impossible day/month rejection and app wiring of confirmed/provisional/header dates.
- No matching `sector-tooltip-position` test file was found by fixed-tree scan. Tests inspected only; **none executed**.

## Reuse decision

- **Extractable design patterns:** separate prepare/commit authority; exact selected-row identity/time/body join; no ambiguous provenance; bounded read-only evidence lookup; side-channel observation that preserves primary Reader outputs; hash-bound private artifact receipts; exact payload/display gate; contiguous history validation; strict UTC calendar-date parsing; finite-coordinate edge clamping.
- **Remain domain-scoped:** D05 theme-event schema and private directory, seven market-source keys and D1 query, Sector Tooltip chart geometry, Supply R10 factors/weights/current-vintage contract and theme-specific display integration.
- **Critical limits:** local lineage record/private event modules are write-capable and require explicit paths/receipts and separate Writer authority. They were inspected only; no file was written and no lock/PC runtime was touched. The observation shadow does not prove raw upstream PIT/effective use beyond its explicit claim scope.
- No code copied into a global skill library; no runtime contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **7**; tooltip test path not found: **1**; tests executed: **0**.
- No filesystem write/append, DB/D1 write, PC lock, provider/network, score generation, publication, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,263** (Controller 292 / Product 971).
- MJS: **1,247**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,247/3,485 = 35.78%**; remaining **2,238**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.
