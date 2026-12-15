# Batch385 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Six longer suites selectively reviewed (all except projection queue and public projection store).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-operational-native-cron.test.mjs | c306f5158fe1c481785c580683d0b912ca7a9195 | Stored provider-free precompute before collection; scheduled-time propagation and bounded scheduling source assertions; backlog/retired jobs test names. |
| market-operational.test.mjs | 071173e3d4c23f8782cc794a3af919f12ae9540e | In-memory SQLite transactional fixture, safe source failure metadata and last-good preservation; lease, freshness, compression and persistence test names. |
| market-projection-queue.test.mjs | d1191b6e4c4ce33b54bd8ed1e198831cb398e146 | Fixed job ID validation, build/write before ACK, failure retries without ACK in mocked queue. |
| market-public-projection-store.test.mjs | b76928a785b1e4dc8a43153d6e3135a15e1c43df | Bounded keyed SELECT, allowlisted projection keys and truthful stale 503 with stored-only response. |
| market-reader-direct-selection-r1.test.mjs | 99bd644becc6e0cd7a537b55b96dfab694978601 | Opt-in exact selected valid batch witness without raw body exposure; observer failure/TTL isolation test names. |
| market-retired-breadth-partial-publish.test.mjs | 088d16dbf62b2fd4f844c19b3deea2348055c30d | Explicit unavailable retired-source tombstone; narrow partial publication and no reweight; exact exception and rights boundaries test names. |
| market-score-api-r1.test.mjs | f219d81b0958623bbca5763877cc0542e3615c1d | Truthful PARTIAL with null aggregate and no reweight, explicit producer requirement, no fabricated zero; test names. |
| market-score-breadth-b1-r1-integration.test.mjs | 4602dba16816777b39ad572a009e646d8b9e2cf3 | Explicit breadth domain adapter, no proxy/reweight, partial/null preservation and stored-reader priority test names. |

## Reuse and authority boundaries
- Candidates: stored-first computation, transactional test fixtures, last-good preservation, fixed-key reads, acknowledgement after persisted result, exact selected-row witnesses, explicit unavailable state and complete-factor validation.
- Historical cron, domain weights, provider retirement/rights exceptions, queue retry contract and freshness rules are dedicated references, not new global defaults or operational authority. Queue fixture retry is not permission to repeat PC effects. No real provider, scheduler, queue, or database was exercised. Synthetic scores are not current market data.
- Six longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1755; Controller 292; total 2047; MJS 2031/3485 (58.28%); remaining 1454; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch386, next eight unregistered Product MJS.
