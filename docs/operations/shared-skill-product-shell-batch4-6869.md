# #6869 Product shell audit — batch 4
Pinned tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Static token inspection; not effect proof. Existing business/installation/environment scope retained.

| Path | Blob | Read | Lines | Signals | Script tokens |
|---|---|---|---:|---|---|
| scripts/pc-writer/theme-data-center-power-cycle-r2.cmd | 0148cb973e64c0c60d157768ce124349ea4ea941 | true | 23 | node, guard | dp0theme-data-center-power-cycle-r2.mjs |
| scripts/pc-writer/theme-data-center-power-r1.cmd | 8f0a15300b1f7e85782344124856e3e440879513 | true | 34 | node, guard | dp0theme-optional-collect.mjs, dp0theme-data-center-power-r1.mjs |
| scripts/pc-writer/theme-data-center-power-r3.cmd | f85679ae76aba0f74b846dd63b0ca6f719faed87 | true | 25 | node, guard, write | dp0theme-data-center-power-publish-r3.mjs |
| scripts/pc-writer/theme-data-center-power-r4-bootstrap.cmd | 6315097aabcf69be6485405e83124e4506e2d4f0 | true | 60 | node, guard, write, network, install | dp0theme-optional-stage-r4-tool.mjs, /scripts/pc-writer/theme-optional-stage.mjs, \theme-optional-collect.mjs, \theme-data-center-power-r1.mjs, \theme-data-center-power-publish-r3.mjs |
| scripts/pc-writer/theme-data-center-power-r5-install.cmd | a15eb4bf70842c62dba7c4b7d750fb21f9c2105d | true | 28 | node, guard, write, network, install | dp0theme-data-center-power-r5-tool.mjs, dp0DATA_CENTER_POWER_R5_SCHEDULED.cmd, /scripts/pc-writer/theme-data-center-power-task-r5.mjs |
| scripts/pc-writer/theme-data-center-power-r6-publish.cmd | c631b68a8e3893823e7a9ea6bf9f58c8b4ae5b08 | true | 88 | node, guard, write, network | dp0theme-optional-stage-r6-tool.mjs, //raw.githubusercontent.com/ansqhd5774-Choi/zgmini/main/scripts/pc-writer/theme-optional-stage.mjs, \theme-data-center-power-gate-r6.mjs, \theme-data-center-power-cutover-r6.mjs, \theme-data-center-power-publish-r3.mjs |
| scripts/pc-writer/theme-optional-cycle.cmd | 7aabf743a3ff7c96f0a7af81eda0ba8c98554e23 | true | 25 | node, guard, write | dp0theme-optional-cycle.mjs |
| scripts/pc-writer/theme-optional-private-check.cmd | e69d8932a6fac7a7d8d5d89240ef207c64709229 | true | 40 | node, guard, write, install | \scripts\pc-writer\theme-optional-cycle.cmd |
| scripts/pc-writer/theme-optional-refresh-check.cmd | cd3bef27988bd9448f2889884cbc6509c37213df | true | 62 | node, guard, write, network, install | \theme-optional-stage.mjs, /scripts/pc-writer/theme-optional-stage.mjs, \scripts\pc-writer\theme-optional-cycle.cmd |
| scripts/pc-writer/theme-optional-stage.cmd | bbf379f8f23a47f769bfa20202cc5ffc02989460 | true | 37 | node, guard, network, install | \ZGmini\projects\zgmini-theme-optional\theme-optional-stage.mjs, //raw.githubusercontent.com/ansqhd5774-Choi/zgmini/main/scripts/pc-writer/theme-optional-stage.mjs |
| scripts/pc-writer/theme-space-satellite-r29-publish.cmd | 1138059ab6b40e7925d8fd17cc1ad584b45975c0 | true | 47 | node, guard, preflight, write | dp0theme-space-satellite-publish-r29.mjs, dp0..\..\worker\theme-space-satellite-r1.mjs, dp0theme-space-satellite-operational-r28.mjs |
| scripts/pc-writer/theme-space-satellite-r32-publish.cmd | e683448d5c004705ff011b9c2da21289fc047e20 | true | 39 | node, guard, write | dp0theme-space-satellite-publish-r32.mjs, dp0..\..\worker\theme-space-satellite-r2.mjs |
| scripts/resolve-local-node.cmd | 9c3e73c936cacd7e6a984a9235714933f733b8cc | true | 31 | node, guard, write, install |  |
| scripts/sites-env.sh | 728416424d5d2f4c9a746d53621668225645356c | true | 53 | guard, preflight, network | scripts/sites-env.sh |
| tools/market-calendar-r59/MARKET_CALENDAR_R59_1_PUBLISH.cmd | e4ddc09cbc7383569fbf0f5835fcf6e072185186 | true | 29 | node, guard, write | dp0R59_FIND_SOURCE.mjs, dp0market-calendar-fhs-r3-public.mjs, dp0R59_PC_ANNUAL_PUBLISH.mjs |
| tools/market-calendar-r59/MARKET_CALENDAR_R59_2_PUBLISH.cmd | 739123cd982b83901020c14a20e6dd96b5586176 | true | 29 | node, guard, write | dp0R59_FIND_SOURCE.mjs, dp0market-calendar-fhs-r3-public.mjs, dp0R59_PC_ANNUAL_PUBLISH.mjs |
