# #6869 Batch41 storage and validation survey
Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Nine new paths deduplicated against B32/B36–40; market-publication-validation excluded. Actual imports from B40 modules. Static exports/excerpts only.
| Path | Blob | Classification |
|---|---|---|
| worker/breadth-paid-public.mjs | a58b72f66a1f053287d91aa7559ef3e61c374e02 | derived-only projection; timestamp and trading-session freshness |
| worker/market-input-validation.mjs | fc54d156a4a5979e64cd798b367d9e4e751a3914 | domain validation registry; retain acquisition clock |
| worker/market-score-response-store.mjs | 8e61ce5b42b2730f5cc819be3f8a3163d5bf8d31 | derived score storage; regex-only date |
| worker/liquidity-active-history-reader.mjs | 69fb92759aca1635c70310ddd2002d2e89d86db4 | bounded read up to 5000; regex-only date |
| worker/candidate-market-operational-store.mjs | d2efc8ec701f0cbdf03ba80a70392913b7916cd7 | SELECT-only, gzip decode maxOutputLength 32000000; preserve input clocks |
| worker/bis-input-policy.mjs | 903ed7299663220769aa8dcc1a1504c783814740 | last valid input search limit 10; domain TTL |
| lib/market-score/employment-r54-calculation-event.mjs | 50b5df128d413d48f51cf35bdb0c61cffb9b1d09 | strict date roundtrip; stored calculation evidence domain |
| lib/market-calendar-er1-earnings-score.mjs | f88fbe5b4311c16d739681ccded5d3a0421f7b75 | strict date and midrank candidate; scoring and PIT domain |
| lib/market-calendar-er1-forecast-score.mjs | c030efe62856a06ebb02a1abcf15fd3645ae8431 | strict date and midrank candidate; forecast methodology distinct |
Date regex-only versus calendar roundtrip are not equivalent. ER1 midrank bodies require full comparison and tests before extraction. Gzip output bound is not proof of full input/resource bounds. Cumulative 271/3485 (199 control,72 product), remaining 3214. No runtime tests or production changes. Next follow actual imports and inspect complete candidate helper bodies.
