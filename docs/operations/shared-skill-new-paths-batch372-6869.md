# Batch372 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Two longer files selectively reviewed using source excerpts and test names. Two archived fixtures are historical reference only.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| iran-flow-sensitivity.test.mjs | aa34fc33cca04a210e374e9950cdecd98df30242 | Event sensitivity before domain clipping, fixed weights, recovery path and invalid setting rejection. |
| iran-intraday-history-r1.test.mjs | 69a9152b646be5da908951773467498848ef353a | Immutable verified publication history, idempotency, KST window, method isolation, exact hash readback and remote timeline recovery. |
| iran-news-analysis-public-r1.test.mjs | cd1821cb702abff49f59d113beb77497c15dc710 | Separate provisional analysis key, backward-compatible schema, evidence and identity validation, pending/partial/stale status, read-only fail-closed response. |
| iran-news-collect-publish-r46.test.mjs | 963838efc229c767c3c8d37e3fd50556a70ee79d | Editorial-container evidence, recent verified metadata, idempotent writes, public readback gate, uncertain-write reconciliation and cache preservation. |
| iran-news-d1-once-r42.archived.mjs | fed725659d196432c86d34e3755784519a422c8a | Archived one-time migration fixture: read-only preflight, isolated legacy identity, full row readback, storage versus public readiness, partial outcome preservation. |
| iran-news-display-r1.test.mjs | 1fa2036a2a6794d9c48a3ab36256bc2ec4fb0a91 | KST inclusive windows, item rights/source gates, immutable retention preview, deduplication; readback and maintenance test names; selective review. |
| iran-news-display-r4.test.mjs | 727178695a4f9d742757abb7871e2cf5f456c5c2 | Exact approved cache identity, read-only preflight, isolated first publication and refusal of duplicate publication. |
| iran-news-metadata-r41.archived.mjs | d3aaf573b8d2e3aa544af3328212e83890d29834 | Archived separate metadata table fixture, unique article identity, monotonic upsert/readback, no fabricated content; selective review. |

## Reuse and authority boundaries
- Candidates: immutable hash-verified publication ledger, method-specific time windows, idempotent writes, source/evidence validation, explicit freshness and uncertainty states, exact remote readback, cache preservation and separate preflight/publication gates.
- Storage success alone does not establish public API readiness; unknown write outcomes require reconciliation, not automatic retries. Mock remote, SQLite and synthetic records are not actual operational evidence. Rights and article evidence are item-specific; fixture metadata cannot authorize content reuse or factual claims. Domain weights and sensitivity are not global defaults.
- Archived R41/R42 fixtures do not authorize migration, execution or resurrection of retired routes. Longer display R1 and archived metadata R41 suites selectively reviewed; unread bodies not certified.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1651; Controller 292; total 1943; MJS 1927/3485 (55.29%); remaining 1558; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch373, next eight unregistered Product MJS.
