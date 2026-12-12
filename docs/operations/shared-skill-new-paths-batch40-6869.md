# #6869 Batch40 product dependency survey
Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Nine new paths after B32/B36–39 dedup; collection-input-safety already listed. Actual imports from four seed modules. Static exports/excerpts only.
| Path | Blob | Classification |
|---|---|---|
| worker/public-display-freshness.mjs | c6614ab73d4fe322e7901119b512ba908deb7f6d | display TTL distinct from collection/calculation |
| lib/cnn-observed-archive-r1.mjs | 90bc85af57fde21b2a618b9e1150bdebcf8a96f4 | timestamp validation and append/merge; observed scores only |
| lib/market-calendar-er1-month-key.mjs | 4f1eb4e576f2e70f939253faba5f21f8e6cf2c4a | month validation candidate; key and cutoff domain |
| lib/market-calendar-er1-public-display.mjs | 94b89fb70349d959eb1a539bc0e17e34861cb36f | date and field validation; derived score only |
| worker/market-operational-store.mjs | 8fdd21d293960f701ea2c33112688d43723941ec | private inputs/public outputs separation; stored-only public reads |
| scripts/pc-writer/release-calendar-history-timing.mjs | 90d5d2243549cb95e19549e2f663610d1b591949 | offline replay from official stored evidence |
| scripts/pc-writer/fomc-month-collection-plan.mjs | df431ec884272f712ccbcd39153b5afb64063698 | strict date roundtrip and bounded month planning |
| scripts/pc-writer/earnings-api-local.mjs | 4f7adfa09a7e7401ba373fce498c614f236032bb | private collection and rights boundary |
| lib/release-calendar.mjs | 10b1cb522652ae79b09494ef1574501bc0e76dcd | official source parsers and release timing domain |
Cumulative 262/3485 (199 control,63 product), remaining 3223. No runtime tests or production changes. Next inspect actual storage validation and date/parser dependencies; compare date contracts without collapsing different policies.
