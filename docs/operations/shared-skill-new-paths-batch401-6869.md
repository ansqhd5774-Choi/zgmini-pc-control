# Batch401 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Five longer suites selectively reviewed; three shorter sources reviewed in full.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| phase2-sensitivity.test.mjs | 1205694b1fd71a59fed5ceceff69d85dfe0f20a4 | Trailing smoothing, full warmup, missing-slot propagation, future invariance, aligned-date evaluation and contribution reconciliation. |
| phase3-stock-price.test.mjs | 734190b4b7568757524b3ffbb58cb6697555f5c8 | Zero-preserving market summary, missing-key and expiry gates, safe upstream error extraction and key canonicalization. |
| phase6-accessibility-data-honesty.test.mjs | e189a38fe5a6100360500573b8db6de2c8f7c2a3 | Keyboard and reduced-motion source contracts, stored-only data and verified change baselines without fabricated fallback. |
| production-assets-network-r1.mjs | f696e2a2f50a63710d536c7ea71d83fa52d6a39d | Selected browser harness assertions for route/viewport coverage, retired assets, first-party failures and UI/API health parity. |
| progressive-publication.test.mjs | 9cdd97e7ad468b4d4409ce2eb43d5e49e93e5610 | Early publication, unchanged checkpoint deduplication, normal recovery on unknown/failed checkpoint and monotonic stage timing. |
| projection-checkpoint-r55.test.mjs | 6180c619b0399b687803b7872d0bdca5caec08a6 | Source-shard selective reads, builder-versioned checkpoint and batched read deduplication. |
| projection-input-r60.test.mjs | 16a087c7899f0fe921aea3ed5d9a14e31c5546eb | Explicit dependency manifest, sliced/full output parity, absence/zero/null preservation, authority readback and bounded legacy fallback. |
| public-display-freshness.test.mjs | f749f16ba541a97928d40bf3d08d14b3f214a8ed | Stored score retention, exact expiration boundary, genuine zero and JSON/NDJSON response parity. |

## Reuse and authority boundaries
- Candidates: gap-safe smoothing, expiry admission, accessible stored-only display, browser evidence matrix, checkpoint-based publication deduplication, versioned shard selection and dependency-sliced input parity.
- Existing expiry, freshness durations, smoothing windows, publication permissions and build IDs are domain-specific contracts, not global defaults. Static browser and publication tests do not certify runtime execution or authorize publishing. No live API, PC/database access, browser, credential access or operational change. Tests executed 0. Unread assertions and dependencies not certified.

## Inventory
- Product 1883; Controller 292; total 2175; MJS 2159/3485 (61.95%); remaining 1326; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch402, next eight unregistered Product MJS.
