# Batch412 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two Contents reads matched complete text and Blob SHA 8/8; fixed tree Blob SHA matched 8/8. Six shorter files reviewed in full; two longer files reviewed through selected declarations and assertions.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| sector-fear-greed-r3-input-cache.test.mjs | 7e0f8f5f343cf4460c2e746fd2ddc3a135e74ce3 | Canonical input fingerprint, dependency/cutoff invalidation, corrupt cache rejection, moving-input guard and preservation of prior output. |
| sector-fear-greed-r3-operational-wiring.test.mjs | a8a96572771bea0e22b77e1ec2db9d3c5cadf81c | Auxiliary-stage ordering, checkpoint binding, stored-only calculation and guarded refresh. |
| sector-fear-greed-r3-public.test.mjs | 0bbae8dbcd2b23d824eb2f73171fa3b6cbe2c237 | Complete history admission, stored-only public response and observation freshness independent of storage time. |
| sector-fear-greed-r3-rolling.test.mjs | 4b328eaf6af998eb17255879531bb0637f8c037c | Versioned rolling source compatibility, formula invariants and provider/calculation separation. |
| sector-mobile-screenshot-parity-r1.test.mjs | 376d4ee18573f1e7ccc29831051fa9c13c802d60 | Selected assertions: scoped mobile ordering, stored-score ranking, canonical color bands and single-series extrema annotation. |
| sector-paid-core-no-alpaca-dispatch.test.mjs | ebabdd27b9b43042dcc4eddc600c9b87afe3e06b | Approved Core call-site retirement guard, retained historical artifacts and paid projection ownership. |
| sector-provider-revisions.test.mjs | 6218e4e927c0471c77c9cb949d1be3fa4550951a | Explicit revision admission across batches, same-batch conflict denial, feed identity and retired archive preservation. |
| sector-provisional-quota.test.mjs | c5492585131ba0b3f67399b46719c4ae1552c348 | Retired operation denies fetch and input loading regardless of write flag; preserves prior bytes and directory state. |

## Reuse and authority boundaries
- Candidates: cache identity and invalidation, moving-input protection, stage/checkpoint ordering, observation freshness, versioned transform admission, scoped UI regression, controlled revision merge and retired-operation no-effect checks.
- Exact provider ownership, retirement decisions, history lengths, model weights, display geometry and publication permissions remain dedicated contracts. Historical assertions do not certify live operation. Static inspection only; no tests, browser, provider calls or operational changes. Unread assertions and dependencies not certified.

## Inventory
- Product 1971; Controller 292; total 2263; MJS 2247/3485 (64.48%); remaining 1238; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch413, next eight unregistered Product MJS.
