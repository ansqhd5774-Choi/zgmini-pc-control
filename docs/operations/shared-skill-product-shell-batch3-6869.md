# #6869 Product shell audit — batch 3
Pinned tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Static token inspection; not effect proof. Business and authorization scope retained.

| Path | Blob | Read | Lines | Signals | Script tokens |
|---|---|---|---:|---|---|
| scripts/pc-writer/BIOTECH_CONTINUATION_R6.cmd | 3bc357df46fcf6f884accd65e7611cb8da8370de | true | 20 | node, guard, install | theme-biotech-continuation-r6-pc.mjs |
| scripts/pc-writer/BIOTECH_R7_SCHEDULED.cmd | 7d9ef39f6aecb27acf76c26ce9cad8bb6161a236 | true | 16 | node, guard, write | \themes\biotech\source-r7\scripts\pc-writer\theme-biotech-auto-r7.mjs |
| scripts/pc-writer/BIOTECH_R7_SCHEDULE_CHECK.cmd | 88795e6c15d3210346783c598a95c09c258bb5f7 | true | 25 | guard, schedule |  |
| scripts/pc-writer/BIOTECH_R7_SETUP.cmd | 14e9d08276c4e1ab3fb43067a4ccf0dd416c3de2 | true | 39 | node, guard, write, install | theme-biotech-pc-install-r7.mjs, \themes\biotech\source-r7\scripts\pc-writer\theme-biotech-auto-r7.mjs |
| scripts/pc-writer/BIOTECH_R8_AUTH_BRIDGE.cmd | 7b359c1c2a1effb05de9afade0b0e2a4c7269299 | true | 13 | node, guard, write | dp0theme-biotech-r8-auth-bridge-apply.mjs |
| scripts/pc-writer/BIOTECH_R8_CONNECT.cmd | b9da1fdb648730106b4c7e725ef03f17718978be | true | 13 | node, guard, write | dp0theme-biotech-connect-r8.mjs |
| scripts/pc-writer/BIOTECH_R8_PARQUET_FIX.cmd | 95b25d67b95710c0871690e089900bcd5ac36c68 | true | 15 | node, guard, write | dp0theme-biotech-r8-parquet-fix-apply.mjs |
| scripts/pc-writer/BIOTECH_R8_SCHEDULED.cmd | 6669f2103a0c040d43d65afc0418f50cfad2b0b3 | true | 16 | node, guard, write | \themes\biotech\source-r8\scripts\pc-writer\theme-biotech-auto-r8.mjs |
| scripts/pc-writer/BIOTECH_SHADOW_R5.cmd | 3277a24d7d36ab747c5cfe659ce57af4fa24ec38 | true | 20 | node, guard, install | theme-biotech-shadow-r5.mjs |
| scripts/pc-writer/EARNINGS_BEA_UNIT_PROFIT_R1_APPLY.cmd | 0c347608e2f6d6aa241f48e9806c64745f2c16cd | true | 19 | node, guard, write | dp0EARNINGS_BEA_UNIT_PROFIT_R1_ONCE.mjs |
| scripts/pc-writer/EARNINGS_BEA_UNIT_PROFIT_R1_PREFLIGHT.cmd | e24ebf105c306ce4a858e01fb86851f87e64690a | true | 113 | node, guard, preflight, network | EARNINGS_BEA_UNIT_PROFIT_R1_ONCE.mjs, scripts/pc-writer/EARNINGS_BEA_UNIT_PROFIT_R1_ONCE.mjs, \scripts\pc-writer\EARNINGS_BEA_UNIT_PROFIT_R1_ONCE.mjs, scripts/pc-writer/EARNINGS_R4_C_D1_DUAL_SOURCE_GATES.mjs, \scripts\pc-writer\EARNINGS_R4_C_D1_DUAL_SOURCE_GATES.mjs, lib/market-score/earnings-bea-unit-profit-source-r1.mjs, \lib\market-score\earnings-bea-unit-profit-source-r1.mjs, worker/earnings-bea-unit-profit-r1.mjs |
| scripts/pc-writer/EARNINGS_CENSUS_QFR_R4_D1_APPLY.cmd | 0fc0658ba29023317b2a7e1d7e4c06c0c5122d4e | true | 28 | node, guard, write | dp0EARNINGS_CENSUS_QFR_R4_D1_ONCE.mjs |
| scripts/pc-writer/EARNINGS_CENSUS_QFR_R4_D1_PREFLIGHT.cmd | 0b54aa83793d89ddd7580a202aead39338b8ce79 | true | 21 | node, guard, preflight | dp0EARNINGS_CENSUS_QFR_R4_D1_ONCE.mjs |
| scripts/pc-writer/EARNINGS_R4_C_D1_MANUAL.cmd | 881dde88593cd3f2882b7d16f43124453c5baee6 | true | 6 | node, guard | scripts\pc-writer\EARNINGS_R4_C_D1_MANUAL.mjs |
| scripts/pc-writer/THEME_NINE_R39_PARQUET_COVERAGE.cmd | a09cac05b6d2571d88acaa08f0ec0925ba0e41fd | true | 23 | node, guard, preflight | theme-nine-r39-parquet-coverage.mjs |
