# Batch392 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Six longer suites selectively reviewed (PIT rollover, release calendar, both Equibles providers, fund flow presentation, liquidity public domain).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-score-employment-r6-pit-rollover.test.mjs | 6bda054328b69238f56a38378e6b3f507cadda8e | Transactional SQLite and canonical hash fixtures; unchanged latest-to-history rollover and independent-release revision isolation in test names. |
| market-score-employment-r6-release-calendar.test.mjs | a3ed3546837a0de833c7f246a1f0e301284f2fe0 | Explicit release calendar exceptions and collection-window boundaries; proof of stored release, no speculative dates, strict period parsing test names. |
| market-score-equibles-b1-r1-provider.test.mjs | 95bb1fa66196c81856755db2420ae1bf7123b99f | Mock entitlement and pagination fixtures; provenance, price-basis and coverage validation, derived-only output and separate display-rights evidence test names. |
| market-score-equibles-e1-r1-provider.test.mjs | 34a6d3e2160775cb822c0ee429d26b860312411c | Pinned CSV header parsing, missing-key zero calls, entitlement and pagination completeness, stale and duplicate rejection test names. |
| market-score-fund-flow-presentation.test.mjs | e561e34259b844fed38af58f30ee0acff033950e | Stable factor IDs and score/trend agreement, observation vs release dates, bounded mini histories and gap/null preservation test names. |
| market-score-liquidity-active-history.test.mjs | e2d74b55419409d5010488b5a5ac58b5c97fefaf | Stored-only chronological history and empty result on unavailable storage. |
| market-score-liquidity-active-public-domain.test.mjs | a728eba7d537ff1f8409cf146ef91306f9720f5d | Explicit producer precedence, stored points overriding reconstructed history, dated factor histories and license-notice placement test names. |
| market-score-liquidity-history-diagnostic.test.mjs | 8777ebaeaa2326a99aaff5579bc4f3d0d90d314e | Coverage diagnostic identifies latest-starting required component and reports insufficient history without inventing observations. |

## Reuse and authority boundaries
- Candidates: canonical revision identity, release-window scheduling, independent entitlement/provenance/rights validation, complete pagination, stored history precedence, gap-aware presentation and required-component coverage diagnostics.
- Historical release dates, quotas, license rules, scoring methods and fixture values are domain-specific and not current verified data or general permission to call providers, publish or alter schedules. Mock entitlement/freshness evidence does not prove actual rights. No new paid infrastructure or operational effects.
- Six longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1811; Controller 292; total 2103; MJS 2087/3485 (59.89%); remaining 1398; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch393, next eight unregistered Product MJS.
