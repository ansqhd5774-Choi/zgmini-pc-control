# #6869 Shared skill survey — Batch206

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch205. Ledger blob `aae79feb6b41c73be6dacbe21cccdcf67c466e05`; cumulative 879/3,485 (25.22%), Controller 292 / Product 587.
- Static source/test-contract review only. No tests or scripts were executed; no DB/provider/API requests, PC access, production source changes, publication, installation, workflow or schedule/configuration changes were made.
- This is an incremental Product path survey. The inherited denominator remains 3,485 historical survey units; it is not a live repository file count.

## Index/checkpoint and prior-path reconciliation

- Product B75 baseline index blob: `48222b8b519b559721101a99e4bd7ea01f05a78c` (the source file's verified prior pin is `48222c9b519b559721101a99e4bd7ea01f05a78c`).
- Consolidated B75–B164 index: `docs/operations/survey-asset-index-b75-b164.json`, blob `88bf0d514330f701bf518785629468a825225d48`; Product baseline contains 124 paths and the Product delta contains 94 indexed entries.
- Checkpoint: `docs/operations/survey-index-checkpoint-b76-b164.json`, blob `2f3302d0303237eea28570b38c8d8693787b2f4a`; COMPLETE with 85 completed ledgers and an indexBlobSha matching the consolidated index.
- Batch205 ledger was re-fetched from the control branch; blob `aae79feb6b41c73be6dacbe21cccdcf67c466e05`, confirming the next Batch206 marker.
- Product source tree was pinned to `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; recursive tree complete, truncated=false, 3,057 entries.
- Batch165–205 delta ledgers were fetched directly from the control branch and their recorded source paths extracted. The eight final candidate paths had zero exact matches across those 41 ledgers.
- All eight candidates exist in the pinned Product tree and are absent from the inherited Product B75 baseline and B76–B164 consolidated Product entries.
- All eight complete files were fetched twice from the fixed Product commit. Each second-read Blob SHA exactly matched its first-read SHA. Failed or partial source reads: 0.
- No previously credited source path is counted again.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/asset-r10-release-gate.test.mjs` | `146e46b08959861254ea555a04f566b419ce2688` | 2,334 | Dry-run release gate accepts a valid zero score without sending; rejects null score, missing breadth, weighted-total mismatch and out-of-range components; evaluates rights and as-of/look-ahead safety as separate gates. Explicit user-approved current-vintage/unverified-source mode retains its evidence labels and cannot be relabeled PIT. | A passing dry run is not a send or publication. Current-vintage, rights-accepted-but-unverified and price-quality caveats remain explicit; no PC/D1 writes or provider requests are part of the test contract. |
| 2 | `tests/company-official-identity-coverage.test.mjs` | `23c6541fd4b3be46c0d12fef950811feb2eb208e` | 2,141 | Reads exchange directory snapshots alongside per-source receipts, validating exact content SHA-256, byte count, source, transport-call evidence and observed timestamp. Candidate denominator separates analyzable, unresolved-identity and exchange counts; appended bytes or a snapshot-date mismatch are rejected. | Receipt identity binds bytes and snapshot date; a superficially valid file does not prove it is the same captured source. Unresolved identity rows remain explicit and should not be silently admitted to a verified universe. |
| 3 | `tests/company-submissions-publication-store.test.mjs` | `3c477606085d8c27234c2726d281a7107a04b434` | 5,248 | Publication reads exact retained raw bytes and checks digest/currentness; missing source or invalid issuer identity prevents ledger creation/write; wrong target, changed ledger, hardlinks and rename failure are blocked. Local SUBMITTING ledger persists ambiguous remote write state across restart and later exact reconciliation prevents a second write. | Durable intent precedes remote publication. Unknown write remains unknown until exact remote body reconciliation; do not replay, repair or replace source/ledger evidence blindly. |
| 4 | `tests/d05-lineage-event-append-r1.test.mjs` | `6af9e615a8fc79b1b5cb7963f54811b9cf002782` | 10,903 | Append-only local score-lineage event storage requires explicit exclusive writer and live local-cycle parent lease. Exact event replay is NOOP; same event ID with changed evidence conflicts; malformed or partial final line, held lock, lost lease, symlink, unapproved path and capacity overflow fail closed; concurrent cooperative callers cannot duplicate an event. | Local lineage append does not verify public D1 effectiveness or complete production input lineage. Lease authority, directory scope and evidence identity must be validated before touching disk; do not repair partial files or steal locks. |
| 5 | `tests/dollar-r21-pit-backtest.test.mjs` | `b319c8c863ab4cb61c70f2b63dc92f1523232c06` | 3,088 | ALFRED request uses explicit vintage dates and real-time-period output; historical reconstruction selects only the revision known at the requested vintage date. PIT trend does not fabricate scores when evidence is insufficient; source/backtest scripts are restricted to stored shadow research. | PIT revisions cannot be replaced by today's latest value. Shadow-only collection/backtest is not production publication or formula activation. Incomplete history stays PARTIAL/empty rather than manufacturing a score. |
| 6 | `tests/earnings-r5-g4-pit-ledger-r1.test.mjs` | `2078eebf5c2eefed844a27ec3f3355aaf2f3b8b3` | 5,926 | G4 PIT ledger is append-only research storage; S1/S2 use approved fiscal common-anchor SEC pairs and filing-time provenance; snapshots preserve null/missing components; same-day unchanged state has stable checkpoint/NOOP; duplicate checkpoint and retroactive writes are controlled. Runner has reader isolation and asserts zero network/DB writes and no production activation. | Research ledger is explicitly not production scoring. It must not backfill retroactively, alter formula/weights/normalization, or convert missing components into zero. Source and filing-time lineage are part of the observation. |
| 7 | `tests/inflation-a401-baseline23-readonly.test.mjs` | `9efd9c674597c21ff4e6259ff089f7c9bde4eb30` | 12,405 | A4-01 validates 19 originals plus exactly four existing candidates as 23 distinct inputs; missing raw-backed original is PARTIAL; duplicate/missing/foreign catalog rows STOP; numeric zero is valid only with valid observation date and stored timestamp. It checks existing SQLite WAL/SHM sidecars and storage symlink boundaries; no private PC data yields no false PASS. | Completeness requires original raw-backed evidence and exact source catalogue. Existing WAL/SHM requirements and symlink-safe path checks prevent a read-only audit from creating/repairing missing DB state. Provider, SQLite, D1, source and task writes remain zero in the defined audit contract. |
| 8 | `tests/iran-news-article-audit-r25.test.mjs` | `493b437e2a3881e1d311a21a8aa26d5d0ac0f15c` | 14,114 | Article auditor reads publisher-specific first publication evidence and article-body scope from GOV.UK, Al Jazeera, BBC, IAEA and UN structures; distinguishes original publication date from later update; validates canonical URL, topic scope, approved source aliases, bounded round-robin probing and per-article outcomes. It reports unchecked articles when probe budget is limited and marks video for a separate workflow. | Article-body accessibility/scope is not independent original-publication verification, license/rights approval or display permission. Headline-only matches, update-only timestamps, unapproved domains and invalid canonical URLs cannot become verified display items. |

## Cross-file conclusions and reuse boundaries

1. **Publication eligibility is multi-gate, not a single READY flag.** R10 release checks composite completeness, rights status and as-of/look-ahead safety separately. A current-vintage approval preserves the unverified source labels; it cannot be silently represented as PIT.
2. **Identity is cryptographically bound to the exact source snapshot.** Exchange/company source receipts must match bytes, size, source, time and snapshot date. Unresolved identities stay outside the verified universe.
3. **Unknown publication outcomes require a durable pending record and exact reconciliation.** Company submissions state is persisted before remote write; ambiguous outcomes must not trigger a second write until remote data is checked.
4. **Append-only lineage requires actual writer authority.** D05 local event appends need the owning cycle lease, approved directory/path and an intact ledger. Same-ID changed evidence, partial JSONL and lost leases are hard stops, not repair opportunities.
5. **PIT is revision- and filing-time-specific.** ALFRED and SEC fiscal anchor examples show that historical values must reflect what was published/known on the requested date; missing lineage must remain PARTIAL/NOOP and cannot be backfilled into a fabricated score.
6. **Read-only audit must not manufacture a clean result.** A4-01 requires exact source population, original raw evidence and existing database sidecars. Missing source/DB state is PARTIAL/STOP, not PASS.
7. **Article scope, publication date, rights and display eligibility are separate.** A readable page with topic-relevant paragraphs is not proof of first-publication date or content rights. Limited probe budgets must explicitly report unchecked articles.
8. These are static source/test-contract observations. No test suite was executed, no runtime defect was reproduced, and no live provider, DB, D1 or PC result is claimed.

## Accounting and resume

- Previous cumulative count reused: **879 / 3,485 = 25.22%**, Controller 292 / Product 587.
- New full-source reviews: **8 Product paths**, all with two matching Blob SHA reads; partial reviews 0; unresolved selected candidates 0.
- Exact-path matches across B75 Product baseline, B76–B164 consolidated index and B165–B205 delta ledgers: **0**.
- New cumulative completed count: **887 / 3,485 = 25.45%**.
- New totals: Controller **292** / Product **595**; remaining **2,598**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch206 is static evidence only. No tests/source scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch207**. Preserve B75–206 source/ledger pins and exclude all previously indexed or mentioned paths.
