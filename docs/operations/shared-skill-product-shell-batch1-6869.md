# #6869 Product shell audit — batch 1 (root CMD)
Pinned tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Static token inspection; not effect proof. Business wrappers and quota runner retain original scope.

| Path | Blob | Read | Lines | Signals | Script tokens |
|---|---|---|---:|---|---|
| MARKET_CALENDAR_R34_EARNINGS_SYNC.cmd | e47087a048c41c3f0ede97ccbe9dcf147568ee67 | true | 20 | node, guard | scripts\pc-writer\market-calendar-r34-earnings-sync.mjs |
| MARKET_CALENDAR_R43_ANNUAL_INPUT_PREPARE.cmd | a86f44285a20bf59a3e0c7e00542dc6b447bf925 | true | 63 | node, guard, preflight, write | scripts\resolve-local-node.cmd, tools\market-calendar-r43\R43_ANNUAL_INPUT_PREPARE.mjs |
| MARKET_CALENDAR_R43_ANNUAL_PREFLIGHT.cmd | 9e4849462b8191c168332f527a39f9b8809a7750 | true | 39 | node, guard, preflight | scripts\resolve-local-node.cmd, tools\market-calendar-r43\R43_MANUAL_RUN.mjs |
| MARKET_CALENDAR_R43_ANNUAL_PUBLISH.cmd | 651f15a9c410ffab4da6c572a433e4dd49401d24 | true | 56 | node, guard, preflight, write | scripts\resolve-local-node.cmd, tools\market-calendar-r43\R43_MANUAL_RUN.mjs |
| ZGMINI_EARNINGS_R5_CFO_IMPORT.cmd | 2e3e42d8f8fdee288a58d3891f11f27cc4e20da1 | true | 83 | node, guard, preflight, network | scripts\pc-writer\earnings-r5-cfo-survey-local-import-r3.mjs, ZGMINI_EARNINGS_R5_FORWARD_AUDIT.cmd, earnings-r5-cfo-survey-local-import-r3.mjs, dp0scripts\resolve-local-node.cmd |
| ZGMINI_EARNINGS_R5_FORWARD_AUDIT.cmd | 5fd0355dfcf491b176772ff7ef05dd9c3dee187a | true | 47 | node, guard, preflight | scripts\pc-writer\earnings-r5-forward-r2-local-audit.mjs, earnings-r5-forward-r2-local-audit.mjs, dp0scripts\resolve-local-node.cmd |
| ZGMINI_EARNINGS_R5_FORWARD_READINESS_R3.cmd | de5f80638d86c67cfb1d17669ab9566f136048ba | true | 57 | node, guard | dp0scripts\resolve-local-node.cmd, scripts\pc-writer\earnings-r5-forward-readiness-r3.mjs |
| ZGMINI_EARNINGS_R5_FORWARD_READINESS_R4.cmd | d70c5b852d7721a25cdc17a8ecd94accb096b504 | true | 57 | node, guard | dp0scripts\resolve-local-node.cmd, scripts\pc-writer\earnings-r5-forward-readiness-r4.mjs |
| ZGMINI_EARNINGS_R5_FORWARD_SHADOW_SNAPSHOT_R1.cmd | 0776a660899a36e58b58196a3643962c853410e6 | true | 26 | node, guard | dp0scripts\resolve-local-node.cmd, scripts\pc-writer\earnings-r5-forward-shadow-snapshot-r1.mjs |
| ZGMINI_EARNINGS_R5_SEC_CROSS_FILING_AUDIT.cmd | 68bed96d80f91d280ded88e1feff073e45c48397 | true | 57 | node, guard, preflight | dp0scripts\resolve-local-node.cmd, scripts\pc-writer\earnings-r5-sec-cross-filing-audit.mjs |
| ZGMINI_EARNINGS_R5_SEC_HISTORY_BACKFILL.cmd | faea05d209d135e85783b5a984333fc54d454676 | true | 57 | node, guard, preflight | dp0scripts\resolve-local-node.cmd, scripts\pc-writer\earnings-r5-sec-history-backfill.mjs, ZGMINI_EARNINGS_R5_SEC_CROSS_FILING_AUDIT.cmd |
| ZGMINI_EARNINGS_R5_SEC_MATCHING_SAMPLE_R1.cmd | 2f01bbe967426a889690a7f77bb7230c42419432 | true | 29 | node, guard | dp0scripts\resolve-local-node.cmd, dp0scripts\pc-writer\earnings-r5-sec-matching-sample-r1.mjs |
| ZGMINI_EARNINGS_R5_SEC_MATCHING_SOURCE_REVIEW_R1.cmd | d3840a7879a822600160236253ca8a7dc8960b50 | true | 37 | node, guard | dp0scripts\resolve-local-node.cmd, scripts\pc-writer\earnings-r5-sec-matching-source-review-r1.mjs |
| ZGMINI_EARNINGS_R5_SEC_TOPOLOGY_AUDIT.cmd | 1abc6483e65909dd419cf48b0ccb481999ba252c | true | 38 | node, guard, preflight | scripts\pc-writer\earnings-r5-sec-corpus-topology-audit.mjs, earnings-r5-sec-corpus-topology-audit.mjs, dp0scripts\resolve-local-node.cmd |
| ZGMINI_QUOTA_RUNNER.cmd | d53c8159e8a89f601f66987c6971bc71459518e1 | true | 85 | node, guard, write | scripts\pc-writer\quota-runner.mjs, quota-runner.mjs, dp0scripts\resolve-local-node.cmd, ZGMINI_QUOTA_RUNNER.cmd |
