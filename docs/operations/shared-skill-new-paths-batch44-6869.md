# #6869 Batch44 optimized percentile and test evidence
Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Seven paths absent from B32 and B36–42 ledgers (B33–35 controller only). Static source/excerpts, not executed.
| Path | Blob | Classification |
|---|---|---|
| worker/projection-builders/liquidity-optimized-components.mjs | 43fe3d31c7e65c26f565e200e99b95450d23d359 | Fenwick prefix rank O(N log N), finite dense array contract, null placeholders, same tie formula; domain transforms separate |
| tests/liquidity-percentile-r56.test.mjs | 4383a817993f1a4557f0a3309e9abda26f5d031a | legacy comparison ties NaN inverse warmup; duplicate-date title not supported by fixture |
| tests/diagnostic-layer-batch-a-components.test.mjs | 0a7ace05b250f2657478000f6eba71782ef96840 | exact calendar lag, shared dates, prefix stability, quarter completeness |
| tests/market-calendar-er1-earnings-score.test.mjs | d35bfc8915de5880c756be7ea120a797f8bf6806 | actuals, zero vs null, missing metrics, fixed threshold |
| tests/market-calendar-er1-forecast-score.test.mjs | 5107e839bb064f7e7a8283a1eaa6302eeb31fad2 | estimate-only, future actual exclusion, missing EPS, alias rejection |
| tests/diagnostic-layer-bis.test.mjs | c1f2732c4c0085054d3b8e26bc0e85aa08b11a96 | quotes, country filter, quarter dates, selector ambiguity, numeric and column rejection |
| tests/diagnostic-layer-bis-debt.test.mjs | 5ae458f76f26202b984b69436718db523846c30a | P not N sector, 12/20 quarter warmup, current vintage not look-ahead certified |
Optimized rank coordinate compression uses full value universe but counts only prefix. No measured speedup or runtime equivalence claimed. Observation-count lag differs from exact calendar lag. Current vintage remains distinct from point-in-time safety. Preserve ER1 actual/forecast separation, BIS metadata and domain error codes. No generic CSV multiline support established.
Cumulative 287/3485, controller 199/1309, product 88/2176, remaining 3198. Gates 0/6. No production changes. Next inspect actual dependencies model.mjs, score-transform-r1.mjs, batch-a-components.mjs, batch-b-components.mjs and other callers after dedup; audit B36 historical count.
