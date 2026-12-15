# Batch349 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of longer suites, not exhaustive execution.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| consumption-r5-collection-isolation.test.mjs | e5de5f1b4ded617b4117b4c88622aa802724b002 | Temporary SQLite and mock provider fixtures: independent group failure/resume, atomic source pair, expiry/tamper rejection, accepted snapshot preservation and stored-only pending promotion. |
| consumption-r5-public-minis-1347.test.mjs | cd346265ded0b2bf0f4e699656c9066073df57c9 | Pure public projection of thirteen scored factors and two diagnostic rows, nonmutating history, zero/null distinction, exact source availability and private row exclusion. |
| consumption-r5.test.mjs | c2b9eeab058d020192d7140a40c56ad27c53eaa2 | Weight conservation, midpoint ranks, release-aware observation admission, missing-input refusal and scoped official prior-gap recovery fixtures. |
| consumption-r65-backcast.test.mjs | 0f63dc49d752773d586c5447b14911ef1dc67cfb | Bounded daily reconstruction, current-score/source-time validation, direct calculation equivalence and leap-day handling; explicitly not look-ahead-safe. |
| consumption-r65.test.mjs | 4b0d7b4e4ddb66b4b9e2ab993ae660330c498ccb | Normal R5 parity, official-gap alternative lags, partial coverage, independently released headline update, actual daily snapshot history and distinct optional backcast. |
| core-pce.test.mjs | c0455ebf6edd65bfcabead2c1609ea10a97ebea7 | Monthly normalization rejection, exact period length, UTC official calendar conversion to KST day boundary. |
| credit-current-score-anchor-r1.test.mjs | a0ae629407827ca8dbc61b7d6e0866214965e243 | Verified current snapshot anchors display trend, sufficient dated comparisons, no unverified injection and one-time scoped refresh predicate. |
| credit-input-preservation.test.mjs | 938bb5194b1a2d9e9fa25014205d7d73331cb26b | Three-source completeness, zero admission, last-valid compressed snapshot selection, original timestamp and exact TTL preservation. |

## Reuse and authority boundaries
- Candidates: isolated incremental source recovery, atomic paired inputs, expiry/digest admission, nonmutating public projections, official-gap versus collection-failure classification, distinct backcast and observed history, timezone conversion, verified current anchor and original TTL retention.
- Collection isolation uses temporary real SQLite and mock provider responses; resume counts and pending promotion are fixture expectations, not live collection or concurrency evidence. Fixture keys are synthetic. Do not schedule extra work or assume generic authorization from pending state.
- R5 public mini projection excludes private raw rows and uses stored availability metadata, not forecast or GET date. Fixed factors/weights and availability contract are version-specific. Actual zero is not missing. R5/R65 official prior-gap exceptions are scoped; actual collection failures and unexplained nulls must not inherit renormalization or alternative-lag authority. Private PARTIAL arithmetic is not READY public score.
- Backcast reconstruction explicitly carries lookAheadSafe=false; date-aligned replay over retained vintage does not prove actual historical publication or PIT validity. Actual observed daily snapshots take precedence and period comparisons remain distinguished. No historical observation fabrication or score formula change.
- PCE calendar fixture checks one UTC-to-KST case, not all timezone/calendar formats or current official schedule. Credit current-point anchor is conditional on verified current score and actual date; no extrapolation or new raw observation from display geometry. Refresh predicate and static regex do not prove actual writer behavior.
- Credit input fixtures preserve original valid timestamp and exact expiry despite invalid newer input. Mock SQL and decompression tests are not live DB or aggregate-resource-bound proof.
- Selective static review; tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1467; Controller 292; total 1759; MJS 1743/3485 (50.01%); remaining 1742; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- MJS inventory survey crossed 50%; this is not overall project implementation completion.
- Next: Batch350, next eight unregistered Product MJS.
