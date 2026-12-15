# Batch434 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Seven shorter sources reviewed in full; one longer source reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/market-score-progressive-inputs.mjs | 74cc27ee8f820947d6bfb24f69587c467d2e4b69 | Independent collection groups via allSettled, progressive merged snapshots, explicit all-failed rejection; partial failures and merge precedence need review. |
| worker/market-score-r1.mjs | ea20324b49e62237b404c3dc78777ebf21a8be89 | Selected stored-domain adapters, injected collection/orchestration admission, computation cache, partial states and throttled progress declarations. |
| worker/market-score-stream.mjs | ee465fac4b9af0f6146f14cf6139970fbc9c8aed | NDJSON start/snapshot/heartbeat/complete/error events and timer cleanup; client cancel does not explicitly abort upstream work, no demonstrated backpressure. |
| worker/nasdaq-fg-public-r1.mjs | 037d0db5875d8c78acc7f270823ef6395858a88a | Revision-specific stored score admission, history completeness, freshness and limited public projection; historical MarketParquet dependency must not be restored. |
| worker/p0-bls-diagnostic.mjs | 93bba51df7275d06797fc43b7e84df935479f537 | Expired diagnostic reference: method/runtime/expiry admission, semantic checks, error classification, cache and in-flight coalescing; not current provider validation. |
| worker/p0-fred-api-shadow.mjs | 0ebd95ef4394fa8d24157985c643c63c078abc81 | Expired diagnostic reference: parallel series checks, freshness-aware cache and coalescing, explicit semantic versus freshness distinction; no public fallback. |
| worker/p0-fred-bls-shadow.mjs | e44c1db96a3c1f570e3328502a00d57af684a7ef | Expired shadow-only reference: runtime/expiry admission, parallel diagnostic collection and shared in-flight cache; no public fallback. |
| worker/p0-fred-transport.mjs | 32952cc30df2d793c5bf9d7e5d66af84b933aee6 | Expired transport diagnostic reference: bounded response measurement, timeout cleanup, control-endpoint comparison and failure classification. |

## Reuse and authority boundaries
- Candidates: independent collection, progressive status and partial results, streaming cleanup, revision-bound stored projections, diagnostic classification, request coalescing, bounded transport measurement.
- P0 transport policy expired 2026-09-19T23:59:59Z. Do not reactivate expired diagnostics or change expiry, restore MarketParquet, enable public fallbacks, or modify methodology, provider rights, credentials, scheduling or publication authority.
- Streaming cancellation does not explicitly cancel upstream work; cache isolation, request accounting, backpressure, concurrency and actual performance not certified. Research observations are not runtime findings or authorization to change production.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2147; Controller 292; total 2439; MJS 2423/3485 (69.53%); remaining 1062; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch435, next eight unregistered Product MJS.
