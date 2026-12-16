# Batch286 — Product MJS 자산 8개 정적 조사

- Fixed Product source: `ansqhd5774-Choi/zgmini@584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`; 3,057 entries, `truncated=false`.
- Starting canonical inventory: B75–B285, 1,247 records (Controller 292 / Product 955), MJS 1,231; branch HEAD before this batch `b80a3e7a393f682cdbdff9005b887188d66fd58d`.
- Selected 8 previously unrecorded Product MJS paths. Exact `repository + path` duplicates: **0**. Source double-fetch SHA repeatability: **8/8**. Pinned Product tree-entry SHA match: **8/8**.
- Eight corresponding tests inspected statically; tests executed: **0**. No runtime, CI or operational pass is claimed.

## Selected paths and findings

| Source path | Pinned Blob SHA | Static role and reuse classification |
|---|---|---|
| `lib/score-history/d05-final-score-local-readback-r1.mjs` | `eb532b666e79e933912ab5f0437a54686cee20cc` | Read-only exact current/day market snapshot comparison, output validation and bounded daily history extraction. **Common candidate:** immutable receipt readback, exact-clock/body checkpoint match and bounded range/row ceilings. **Boundary:** specific market snapshot table/shape and KST/UTC calendar policy. |
| `lib/score-history/d05-final-score-output-events-r1.mjs` | `f8f012ab294d6ddbe878fe42d436959c834af188` | Converts only actual final READY scores into minimal events; validates identity/score/date/clock/phase, computes deterministic SHA event IDs and merges/deduplicates. **Strong common candidate:** minimal event envelope, deterministic identity fingerprint, duplicate rejection and append-only snapshot model. |
| `lib/score-history/d05-final-sector-local-readback-r1.mjs` | `54deed227e81ce0936ac95aa4dabef25192c6755` | Read-only existing sector public output validation; verifies stored clock, history length and final sector values against latest history row before event projection. **Common candidate:** cross-check redundant aggregate/detail representations and exact stored receipt. **Boundary:** sector R3 schema/feed key and 252-point output contract. |
| `lib/score-history/d05-final-theme-candidate-readback-r1.mjs` | `f7c882bae3397d4a1dcf03b962a0adc749d11b8c` | Reads immutable hash-named theme candidate with file-count/byte bounds, verifies content SHA and paid-theme record, preserves confirmed vs provisional phase and emits daily history only from actual receipts. **Common candidate:** content-addressed artifact verification, bounded archive enumeration and phase-preserving evidence. **Boundary:** paid-theme schema, path convention and filesystem contract. |
| `lib/score-history/d05-independent-input-selector-witness-r1.mjs` | `76731c8adecb5741c7b5692dfa7a60f841363458` | Witnesses selected E1-R5 and paid breadth domains by identity/fingerprint and correlates final outputs. Explicitly reports raw PIT, effective use, complete lineage and public D1 as unverified. **Strong common candidate:** claim-scoped attestations, identity-safe correlation and explicit non-claims. **Boundary:** E1-R5/paid breadth schemas. |
| `lib/score-history/d05-lineage-after-archive-r1.mjs` | `5f5d9d8c68b3e20a242769accc5f612229c30ebe` | Read-only bridge prepares private lineage event only after exact local archive link returns selected-seven-batches-only. Never appends/publishes/mutates. **Common candidate:** gated evidence handoff after durable archive readback. **Boundary:** composite archive and D05 event contract. |
| `lib/score-history/d05-lineage-event-append-r1.mjs` | `edc743365d96e76024a5d614854ef62b0bea49c4` | Development-only append adapter demands explicit local path and independent exclusive Writer lease, checks parent process lock identity, no-follow/symlink guards, exact approved directory/file, whole-ledger size ceiling and same-event NOOP. **Common candidate:** lease-attested append, path confinement, TOCTOU checks and bounded durable ledger. **High-risk boundary:** PC-local Writer authority and filesystem mutation; not general-purpose. |
| `lib/score-history/d05-lineage-event-contract-r1.mjs` | `08e329d90a8bdf51bfe1696fbc985c154a543a76` | Builds schema-versioned local-only lineage receipt from exact archive checkpoint, seven ordered source batches, source/runtime SHA and timing; rejects late/missing/unproven evidence and computes stable digest. Explicitly keeps complete lineage/public D1/effective use false. **Common candidate:** strict provenance schema, chronological evidence gate, stable digest and bounded claims. **Boundary:** D05 selected-source keys and archive contract. |

## Static test inspection

- `tests/d05-final-score-local-readback-r1.test.mjs`: exact current/day equality, stored clock, no writes/providers, bounded range and missing checkpoint failure.
- `tests/d05-final-score-output-events-r1.test.mjs`: actual READY-only score event extraction, minimal event fields, deterministic event identity, no synthetic output.
- `tests/d05-final-sector-local-readback-r1.test.mjs`: feed-key constrained read-only SQL, exact clock/body match, required history length and final-value consistency.
- `tests/d05-final-theme-candidate-readback-r1.test.mjs`: file SHA/name match, paid-theme schema validation, confirmed/provisional phase and archive/file bounds.
- `tests/d05-independent-input-selector-witness-r1.test.mjs`: selected identity/fingerprint matching and explicit raw PIT/effective-use/complete-lineage false claims.
- `tests/d05-lineage-after-archive-r1.test.mjs`: exact local archive readback prerequisite and no preparation for unchanged/failed archive.
- `tests/d05-lineage-event-append-r1.test.mjs`: exclusive Writer authority, path/symlink protections, append durability and same-event NOOP.
- `tests/d05-lineage-event-contract-r1.test.mjs`: seven-source schema, chronology, stable digest and direct-reader vs retrospective-match distinction.
- Tests were inspected only; **none executed**. No CI or runtime outcome is inferred.

## Reuse decision

- **Extractable design patterns:** immutable stored-output readback; exact checkpoint/body equality; minimal deterministic event records; hash-addressed artifact verification; cross-representation consistency; bounded history/archive scans; claim-scoped attestations with explicit non-claims; archive-gated metadata handoff; lease-attested and path-confined append; chronological source evidence and stable digest.
- **Remain domain-scoped:** market/sector/theme schemas and feed keys, paid theme contract, E1-R5/paid breadth input claims, seven D05 batch names, composite archive key and PC Writer lock contract.
- **Critical limitation:** this work did not prove full raw-source PIT lineage or effective use. Modules explicitly state completeD05InputLineage=false, publicD1Verified=false and/or raw PIT verification false. Do not describe a local selected-seven evidence receipt as complete lineage.
- The append adapter is write-capable and requires separately approved owner/lease; it was only inspected. No local file was appended, no runtime hook enabled, no PC lock touched.
- No code copied into a global skill library; no runtime contract changed.

## Evidence and boundaries

- Product source fixed to commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; tree SHA `ddf902ad35713fd876843f0aacd2e61fb542e91d`, 3,057 entries, not truncated.
- Source double-fetch SHA: **8/8**; pinned tree-entry SHA match: **8/8**; canonical exact-path duplicate: **0**.
- Tests inspected: **8**; tests executed: **0**; filesystem append, DB/D1, PC lock, provider/network, publication and runtime invocation: **0**.
- No DB/D1 write, PC operation, score generation, publication, production, workflow, schedule or configuration change.

## Updated cumulative inventory

- Unique paths: **1,255** (Controller 292 / Product 963).
- MJS: **1,239**; non-MJS: **16**.
- Fixed MJS denominator: **3,485**; coverage **1,239/3,485 = 35.55%**; remaining **2,246**.
- Duplicate register remains 83 paths / 98 additional occurrences.
- [Canonical inventory](./shared-skill-canonical-inventory-b75-254-6869.md)
- [Machine inventory](./.shared-skill-canonical-inventory-work.json)

Static-only; tests not executed; no operational or production changes.

## Batch515 SHA reconciliation
- Canonical record for lib/score-history/d05-lineage-event-append-r1.mjs: edc743365d96e76024a5d614854ef62b0bea49c → edc743365d96e76024a5d614854ef62b0bea49c4; corrected against fixed repository tree and independent Contents SHA. No path count change.
