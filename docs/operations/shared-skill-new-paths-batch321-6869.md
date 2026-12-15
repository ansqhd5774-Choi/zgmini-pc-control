# Batch321 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads and pinned tree SHA matched 8/8.

| Path under scripts/pc-writer | Blob SHA | Static classification |
|---|---|---|
| inflation-causal-candidate-manual-official-store-r1.mjs | 9768dac44f2fe00931b8fdba2ffaab9616e1a5ed | Read-only preparation and separately leased Writer-B application, replan inside lease, required PPI preimage, content-addressed archives, exclusive backups and staged readback, explicit partial commit recovery. |
| inflation-causal-candidate-manual-official-store-r1.test.mjs | 35bc1bcbbfceee9445d0c08790f88daad5bc7a1a | Six fixture tests for prepare without writes, lease rejection, required PPI, idempotence, targeted repair and invalid prior preservation. |
| inflation-causal-candidate-once.mjs | b598f8452f226714b65ad63a9697008ca2b8fa9e | Disabled-by-default six-group dispatcher with fixed IDs, credential requirements, per-group request caps, metered fetch and isolated sanitized errors. |
| inflation-causal-candidate-once.test.mjs | b3f77a66fa1028c3e82523a5d97e764aba838126 | Seven fixture tests for scope/approval/quota, grouped calls, missing credentials, per-provider overrun isolation and redacted errors. |
| inflation-causal-candidate-treasury.mjs | 2d67d5b6194a45c2dc0090bc6fbf15d0e770387b | Fixed monthly customs duties selector, exact signed decimal BigInt cent arithmetic and gross-refund=net check, complete bounded pagination, raw archive and local merge/readback. |
| inflation-causal-candidate-treasury.test.mjs | 7dd9f33332b3b4ebdbb9f0c4f9c9573a3b732602 | Five fixture tests for exact decimals, wrong series/date rejection, bounded scoped request, last-good retention and approval guards. |
| inflation-causal-candidates-public-7-auto-publication-r1.mjs | 330c1ce9001e09716313642486c5432f7b9661fa | Research-only seven-row publication adapter, validated read-only preview, stale preservation per row, metadata-only no-op, source regression/version collision guard, delegated D1 writer and exact payload readback. |
| inflation-causal-candidates-public-7-auto-publication-r1.test.mjs | 4b708affb5a93c235f4476740905ee2862cf1c32 | Nine named fixture tests for scoped publication, unchanged/metadata skip, individual row advance, stale and recovery, total outage, invalid previews/checkpoints and comparison semantics. |

## Reuse and authority boundaries
- Candidates: leased prepare/apply separation, preimage preservation, partial commit receipts, per-group quota metering, exact decimal arithmetic, last-good stale projection and validated output readback.
- Writer-B callback scope and requestId shape are not independent authentication; trusted caller must verify actual protected lease. Two-file writes are not transactional; failure returns recovery evidence, not automatic rollback. Archive and backup writes are real local effects.
- Dispatcher approval boolean and injected quota function are not standalone authority. Treasury collector performs a provider request before prior-file validation, and unchanged observations skip new archive capture. Exact cent arithmetic validates accounting consistency, not source authenticity.
- Seven-row publication delegates write semantics to a separate writer; this review does not independently certify CAS or authorization. Zero provider calls does not imply zero D1 writes. Research-only publication is not score activation. Stale preservation relies on validated row ordering; full dependency audit deferred.
- Four paired test assets, 27 named tests identified by source declarations; executed 0. Selective static review of test bodies, not full dependency/security audit. No PC/SQLite/provider/D1/CI/subprocess execution, production changes or global executable skill promotion.

## Inventory
- Product 1243; Controller 292; total 1535; MJS 1519/3485 (43.59%); remaining 1966; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch322, next eight unregistered Product MJS.
