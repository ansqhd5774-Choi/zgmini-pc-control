# Batch389 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Two longer suites selectively reviewed (E1-R1 calculation and E1-R3 store).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-score-earnings-e1-r1-wiring.test.mjs | 9c6efe2216c395a1d849f911631b568c637fc5b3 | Static wiring checks for stored reader, host allowlist, diagnostic separation and current-only history scope. |
| market-score-earnings-e1-r1.test.mjs | 7d19a29466e153cd9eb6f2eafd42baa0b782670b | Frozen model limits, factor transforms and weighted aggregation; coverage, duplicate and freshness rejection test names. |
| market-score-earnings-e1-r2.test.mjs | 7c8d8f0eebaf38684e93200048822125efe73c97 | Issuer identity uniqueness, frozen point-in-time calibration and missing-factor no-reweight contract. |
| market-score-earnings-e1-r3-parallel.test.mjs | a40df349d06f0cdc28e052a93280b84125cdc2e7 | Static separation of scheduled collection, stored computation and public stored-only response; collection does not calculate. |
| market-score-earnings-e1-r3-partial-period.test.mjs | befbdcf55f52f2c7f61c34273a96609f36d6bf26 | Partial result preserves valid period and coverage evidence; invalid period omitted. |
| market-score-earnings-e1-r3-store.test.mjs | 9f6905d37fd7ddf378eaae15478b53876817699c | Transactional SQLite adapter and cumulative issuer storage; period isolation, null preservation and revision deduplication test names. |
| market-score-earnings-e1-r3-url.test.mjs | 9ef11d27f4aa4869f987ff6118d1b80d7d78d6c3 | Single URLSearchParams encoding; regression assertions against double encoding. |
| market-score-earnings-e1-r4-margin-gate.test.mjs | 5afcb7b46063ef367943ae89c1385935d68ca0c3 | Narrow versioned threshold change with remaining coverage gates and weights preserved; static source assertions. |

## Reuse and authority boundaries
- Candidates: stored-only public access, isolated scheduled collection, issuer identity validation, explicit coverage and period evidence, transactional revision storage, single query encoding and narrow versioned regression checks.
- Historical model weights, gate thresholds, host lists, provider contracts and fixture scores are domain-specific, not global defaults or current market data. Historical removal of a margin coverage gate is not permission to weaken unrelated validation. No authorization to access providers, change formulas or publish.
- Two longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1787; Controller 292; total 2079; MJS 2063/3485 (59.20%); remaining 1422; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch390, next eight unregistered Product MJS.
