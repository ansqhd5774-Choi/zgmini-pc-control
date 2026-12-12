# #6869 Batch42 semantic and dependency survey
Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Nine new paths deduplicated against B32/B36–41; actual imports from four B41 seeds.
| Path | Blob | Classification |
|---|---|---|
| worker/credit-input-policy.mjs | e41f25cf0ca257aa48bc5e40e3bc8e47866cef8a | last valid read limit 10, acquisition policy |
| lib/market-score/rate-r2-provider.mjs | 678e3d0aed5cfc9129ecb952698c4f4dfeb7d0e3 | strict date and numeric coercion; provider domain |
| lib/diagnostic-layer/bis-bulk-parser.mjs | a2620b404498ed854f841ad249932e6f14a60c74 | CSV line parser candidate; schema errors domain |
| lib/diagnostic-layer/bis-debt-components.mjs | 571e654306f2618e4fb05081bdf93ebd52de4867 | BIS selectors and scoring domain |
| lib/diagnostic-layer/series-math.mjs | ad8accb7b7a64b93a8e446c783b7772720c13d64 | normalization, exact lag and alignment; duplicate conflict |
| worker/breadth-paid-contract.mjs | 30bc824071645806f3659b2e5698cbb573882263 | strict date, score and digest shape; paid-source contract |
| lib/market-score/breadth-b1-r3-calendar.mjs | 41263f3b9ddecdbea02bb50e060897c0c6286093 | trading session calendar domain |
| worker/market-retired-public-snapshot-mask.mjs | 030cdbd3a15b60a937016344d2fc600ba1644643 | retirement mask, preserve history and approved weights |
| worker/projection-input-manifest-r60.mjs | 0d1237c5c583fd7c7d9bd87369b429fefaeb6b00 | immutable projection registry domain |
Full helper comparison: ER1 earnings and forecast midrankPercentiles both sort ascending with original index tie break, group exact equal values, assign (start+end)/(2*n), restore original order; empty array returns empty. Same strict 20xx date regex and UTC roundtrip. Candidate extraction only for finite dense numeric arrays; no broadened contract or scoring change. Other date validators differ in year scope and strictness. New paths static excerpts only; no tests inspected/executed this batch. Cumulative 280/3485 (199 control,81 product), remaining 3205. No production changes. Next inspect existing tests and series-math/CSV contracts.
