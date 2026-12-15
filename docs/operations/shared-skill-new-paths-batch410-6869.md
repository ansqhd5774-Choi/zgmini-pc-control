# Batch410 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two Contents reads matched complete text and Blob SHA 8/8; fixed tree Blob SHA matched 8/8. Seven shorter sources reviewed in full; longer score-arrow suite reviewed via selected declarations and assertions.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| risk-mobile-comparisons-r3.test.mjs | 2ee17107ef8b7269e351655986ea6daecadfdeb9 | Scoped responsive parity, publisher-first stored comparison fallback, incompatible or missing history stays null. |
| rss-feed.test.mjs | 931a1f87fc41a34c220d67b41ebb070810f17033 | Alias parity, HEAD semantics, write rejection, route isolation and no fabricated publication dates. |
| score-arrow-24h.test.mjs | 4c4827558968adafb795bbd02465b369f59e305c | Actual change timestamps, exact TTL expiry, stale/future input rejection, partitioned publication and exact readback. |
| score-motion.test.mjs | aa1a760f4f6a33f3c04d7c7dcb841b51bcb981ed | Visible rounded-score change detection; zero valid and nonfinite/missing inputs excluded. |
| search-guide-render.test.mjs | bb257909524a7e49d19f9ecb20076fcbebcefaa9 | Local renderer integration harness, initial HTML metadata, linked routes, dated snapshot and structured data checks. |
| search-guide-snapshot-r2.test.mjs | 6e6870bdee0c446fb0a145fc9201b9adef09006b | Pinned source snapshot, explicit observation periods, release provenance and unchanged unrelated rows. |
| search-intent-seo-r3.test.mjs | b0c91b990eaf603c145061d51a4aede45d7a87fb | Per-route metadata contracts, specific search descriptions and avoidance of unsupported claims. |
| search-term-coverage-r2.test.mjs | 5260439680fdec30c1e00bc60e90eaf97c5d6316 | Catalog terminology coverage, planned versus available data distinction and sitemap-to-document completeness. |

## Reuse and authority boundaries
- Candidates: stored comparison admission, HTTP method/alias isolation, event-time expiry, display-level change detection, local HTML integration checks, pinned source provenance and coverage reconciliation.
- Exact TTL, score precision, route sets, historical snapshot values, thresholds and publication permissions remain dedicated contracts. Historical fixture values are not current data. No tests, renderer, browser, SQLite, provider requests or operational effects executed. Unread assertions and dependencies not certified.

## Inventory
- Product 1955; Controller 292; total 2247; MJS 2231/3485 (64.02%); remaining 1254; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch411, next eight unregistered Product MJS.
