# #6869 — control repository shell script body inventory

Pinned source 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Static body retrieval and conservative keyword triage, not semantic effect proof or execution. No script contents reproduced.

| Path | Read | Lines | Category | Signals (not proof) |
|---|---|---:|---|---|
| tests/pc-work-monitor.test.ps1 | true | 380 | test only | launch, writes, task, test |
| tools/operator-packets/CI_CONTROLLER_B_RECEIPT_ROOT_C1.cmd | true | 16 | restricted operator packet | launch |
| tools/operator-packets/CI_CONTROLLER_B_RECEIPT_ROOT_C1.ps1 | true | 140 | restricted operator packet | test |
| tools/operator-packets/MAINTENANCE_464_PINNED_ONECLICK_V1.cmd | true | 116 | restricted operator packet | launch |
| tools/operator-packets/MAINTENANCE_464_POSTFF_HANDOFF_V2.cmd | true | 100 | restricted operator packet | launch |
| tools/operator-packets/NATIVE_WRITER_B_POLICY_INSTALL_ONCE.ps1 | true | 502 | restricted operator packet | launch, network |
| tools/operator-packets/NATIVE_WRITER_B_SUCCESSOR_POLICY_SWAP_V2.ps1 | true | 414 | restricted operator packet | network |
| tools/operator-packets/NATIVE_WRITER_B_SUCCESSOR_POLICY_SWAP_V3.ps1 | true | 454 | restricted operator packet | network |
| tools/operator-packets/W04_3409_INDEPENDENT_RECOVERY_ONCE_V1.cmd | true | 52 | restricted operator packet | launch |
| tools/operator-packets/W04_3516_INDEPENDENT_RECOVERY_ONCE_V1.cmd | true | 52 | restricted operator packet | launch |
| tools/operator-packets/W04_4938_INDEPENDENT_RECOVERY_ONCE_V1.cmd | true | 52 | restricted operator packet | launch |
| tools/operator-packets/ZGMINI_C1_APPROVED_ONCE.cmd | true | 20 | restricted operator packet | launch |
| tools/pc-work-monitor.cmd | true | 3 | monitor candidate | launch |
| tools/pc-work-monitor.ps1 | true | 2109 | monitor candidate | launch, task |

Monitor candidate requires inspection of actual effects and input/output contract before general use. Operator packets remain restricted to exact scope; no permission changes. Test is not a production skill. Product repository 61 shell-family files still pending body review. Overall 0/6, phase 1 ongoing.

## Batch568 — fixed shell denominator reconciliation (2026-12-16)

Scope: regular Git blobs with .ps1/.cmd/.bat/.psm1/.psd1/.vbs extensions; not embedded shell strings, local untracked assets or all programming languages. Controller fixed tree 4d396279526a9597b614b8ef0211ef4289df976b: 19 (8 CMD, 6 PS1, 5 VBS). Product fixed tree ddf902ad35713fd876843f0aacd2e61fb542e91d: 57 CMD, no other matched extension. Both trees non-truncated. Total 76. Historical Product 61 is superseded for this exact pinned extension scope; old scope not assumed identical.

Controller historical body retrieval 14/19 (8 CMD, 6 PS1); remaining five VBS not credited. Product eight fixed-source files retrieved and SHA matched; selected excerpts only, not full semantic review. Distinguish historical body retrieval from fresh verified retrieval. Product prior twelve CMD canonical path records require overlap reconciliation before combined credit; do not sum blindly.

| Product path | Fixed blob SHA | Preliminary classification |
|---|---|---|
| MARKET_CALENDAR_R34_EARNINGS_SYNC.cmd | e47087a048c41c3f0ede97ccbe9dcf147568ee67 | domain-specific synchronization candidate; effects unverified |
| MARKET_CALENDAR_R43_ANNUAL_INPUT_PREPARE.cmd | a86f44285a20bf59a3e0c7e00542dc6b447bf925 | private annual input preparation; declared local scope |
| MARKET_CALENDAR_R43_ANNUAL_PREFLIGHT.cmd | 9e4849462b8191c168332f527a39f9b8809a7750 | manual annual preflight; declared no provider/D1 writes |
| MARKET_CALENDAR_R43_ANNUAL_PUBLISH.cmd | 651f15a9c410ffab4da6c572a433e4dd49401d24 | restricted manual publishing; not general skill |
| ZGMINI_EARNINGS_R5_CFO_IMPORT.cmd | 2e3e42d8f8fdee288a58d3891f11f27cc4e20da1 | domain import candidate; effects unverified |
| ZGMINI_EARNINGS_R5_FORWARD_AUDIT.cmd | 5fd0355dfcf491b176772ff7ef05dd9c3dee187a | domain audit candidate; effects unverified |
| ZGMINI_EARNINGS_R5_FORWARD_READINESS_R3.cmd | de5f80638d86c67cfb1d17669ab9566f136048ba | domain readiness candidate |
| ZGMINI_EARNINGS_R5_FORWARD_READINESS_R4.cmd | d70c5b852d7721a25cdc17a8ecd94accb096b504 | domain readiness candidate; compare R3 before deduplication |

No runtime tests, no operations, no install. Next: reconcile twelve existing CMD records, then inspect outstanding fixed shell bodies and five Controller VBS files. MJS denominator remains 3485/3485. Overall six workstreams not closed.

## Batch569 — canonical CMD overlap and eight new Product files

Prior canonical Product CMD records 12/12 match fixed tree by path and blob SHA; three overlap Batch568 (FORWARD_AUDIT, FORWARD_READINESS_R3, FORWARD_READINESS_R4), nine incremental historical records. The nine are EARNINGS_CENSUS_QFR_R4_D1_APPLY, EARNINGS_CENSUS_QFR_R4_D1_PREFLIGHT, scripts/resolve-local-node.cmd, FORWARD_SHADOW_SNAPSHOT_R1, SEC_CROSS_FILING_AUDIT, SEC_HISTORY_BACKFILL, SEC_MATCHING_SAMPLE_R1, SEC_MATCHING_SOURCE_REVIEW_R1, SEC_TOPOLOGY_AUDIT. Canonical original paths are retained in JSON. No new execution credit.

| Product path | Fixed blob SHA | Static preliminary classification |
|---|---|---|
| ZGMINI_QUOTA_RUNNER.cmd | d53c8159e8a89f601f66987c6971bc71459518e1 | quota runner wrapper; Node/exit checking signals |
| scripts/iran-progress/IRAN_NEWS_ANALYSIS_R1_INSTALL.cmd | 4d96268a8107c32ec4d8788641458a4cd282d22d | restricted independent task install |
| scripts/iran-progress/IRAN_NEWS_ANALYSIS_R1_RUN_NOW.cmd | b90d5493c668585d05f4057188032fca41482ab2 | domain-specific manual cycle |
| scripts/iran-progress/IRAN_NEWS_R1_READONLY_CHECK.cmd | 0f33477ebf6e81841bc573ea1752d8b125852782 | read-only declared verification, download/filesystem signals |
| scripts/iran-progress/IRAN_NEWS_R2_PREFLIGHT.cmd | 2117bcdd5fb932e8d7ceadb5ea9a9d74d1d1caba | domain-specific preflight; network/filesystem/task signals |
| scripts/iran-progress/IRAN_NEWS_R3_APPLY.cmd | 17cc70a987e36f4e1c6bfe69833601719e01f672 | restricted news cache write |
| scripts/iran-progress/IRAN_NEWS_R42_D1_ONE_SHOT.cmd | 0ebc36ee583070aed8befaad5a1ef10427f2f69c | domain-specific D1 one-shot wrapper; actual effects unverified |
| scripts/iran-progress/IRAN_NEWS_R4B_D1_PUBLISH.cmd | 6bbec8ae1ab420131175d3acb3a2289f281cb86e | restricted single-item D1 publication |

New fixed blob matches 8/8, full bodies retrieved, selected comments and keyword signals inspected; no full semantic effect proof. Product unique recorded CMD 25/57; Controller historical 14/19; shell evidence coverage 39/76 (51.32%), remaining 37 (32 Product CMD, 5 Controller VBS). MJS remains 3485/3485. No runtime tests or operational changes. Next: remaining Product CMD in fixed order and Controller VBS. Preserve retired Iran schedule policy; inventory does not authorize restoration.

## Batch570 — eight Product CMD full-body static reviews

| Product path | Fixed blob SHA | Static classification |
|---|---|---|
| scripts/iran-progress/IRAN_NEWS_R4_D1_PUBLISH.cmd | 9158dcf5386f95e09e148817df84d7fe8216edc8 | restricted historical one-item D1 publish; pinned download URL, prior receipt check, remote preflight, readback and uncertain-outcome stop; no per-download hash check in wrapper |
| scripts/iran-progress/r4-readonly-audit.cmd | ef5b6cab0a4ea8d45bb06329f07e207898fec5a4 | domain read-only audit launcher; fixed runtime/database, TEMP log, exit propagation; callee effects not verified here |
| scripts/iran-progress/r4-seven-day-shadow.cmd | 9b0f65d13ddb1f2269b1c060be3a91246af90e39 | domain shadow launcher; explicit mode allowlist and TEMP evidence; sample mode not assumed read-only |
| scripts/pc-writer/ASSET_R10_1Y_HISTORY_D1_APPLY_R4.cmd | 82ae746daefd667f0bdef89b3b1380b6309017b0 | restricted archived history publication; isolated checkout, selected blob checks, dry-run, main HEAD recheck and no retry |
| scripts/pc-writer/ASSET_R10_RAW_D1_APPLY_R2.cmd | 876be278defc67466eec8672e1ce63fb8ca674e6 | restricted raw publication; isolated checkout, selected blob checks, explicit single effect and no retry |
| scripts/pc-writer/BIOTECH_CONTINUATION_R6.cmd | 3bc357df46fcf6f884accd65e7611cb8da8370de | domain candidate-save wrapper; installed source existence checks and exit propagation |
| scripts/pc-writer/BIOTECH_R7_SCHEDULED.cmd | 7d9ef39f6aecb27acf76c26ce9cad8bb6161a236 | domain scheduled collect/publish wrapper; desktop log and exit propagation |
| scripts/pc-writer/BIOTECH_R7_SCHEDULE_CHECK.cmd | 88795e6c15d3210346783c598a95c09c258bb5f7 | domain task query and last-run log collection; query success alone not proof of job success |

New fixed blob matches 8/8, full returned bodies statically reviewed 8/8, no tests or operations executed. Reuse candidates are bounded input mode validation, approved runtime checks, exit propagation, isolated source validation and uncertain-effect stop; not the historical approval gates, fixed production paths, or publication wrappers themselves. Fixed log filenames may overwrite or collide; full task/log output needs sanitization review before generic reuse. These are design candidates, not proven runtime defects. Preserve retired Iran schedule policy; no restoration or execution authorized.

Product CMD 33/57; Controller historical shell 14/19; combined shell evidence coverage 47/76 (61.84%), remaining 29 (24 CMD, 5 VBS). MJS 3485/3485; combined scoped coverage 3532/3561 (99.19%). This is source evidence coverage, not overall project or semantic effect certification. Next Batch571: remaining Product CMD in fixed order and Controller VBS.

## Batch571 — eight Product CMD full-body static reviews

| Product path | Fixed blob SHA | Static classification |
|---|---|---|
| scripts/pc-writer/BIOTECH_R7_SETUP.cmd | 14e9d08276c4e1ab3fb43067a4ccf0dd416c3de2 | restricted multistage source installation, collection/publication and task registration; per-stage stop codes, no wrapper-level rollback evidenced |
| scripts/pc-writer/BIOTECH_R8_AUTH_BRIDGE.cmd | 7b359c1c2a1effb05de9afade0b0e2a4c7269299 | restricted authorization bridge apply wrapper; not generic skill |
| scripts/pc-writer/BIOTECH_R8_CONNECT.cmd | b9da1fdb648730106b4c7e725ef03f17718978be | domain connection apply wrapper; existence checks and exit propagation |
| scripts/pc-writer/BIOTECH_R8_PARQUET_FIX.cmd | 95b25d67b95710c0871690e089900bcd5ac36c68 | domain repair apply wrapper; runtime existence check; no explicit callee existence check |
| scripts/pc-writer/BIOTECH_R8_SCHEDULED.cmd | 6669f2103a0c040d43d65afc0418f50cfad2b0b3 | scheduled collection/publication; structurally similar to R7 with versioned source path and log; distinct scope retained |
| scripts/pc-writer/BIOTECH_SHADOW_R5.cmd | 3277a24d7d36ab747c5cfe659ce57af4fa24ec38 | domain shadow-save wrapper; local effect not read-only by default |
| scripts/pc-writer/EARNINGS_BEA_UNIT_PROFIT_R1_APPLY.cmd | 0c347608e2f6d6aa241f48e9806c64745f2c16cd | restricted D1 write launcher; approved runtime, runner and operational-root presence checks |
| scripts/pc-writer/EARNINGS_BEA_UNIT_PROFIT_R1_PREFLIGHT.cmd | e24ebf105c306ce4a858e01fb86851f87e64690a | domain dry-run wrapper; local candidate discovery, pinned remote fallback, bounded download timeout, temporary cleanup; selected local candidate and downloaded bytes not independently hash-verified in wrapper |

New fixed blob matches 8/8; full returned CMD bodies statically reviewed 8/8. Reuse candidates: fixed stage exit codes, runtime/source presence checks, exit propagation, bounded source retrieval and temporary-workspace lifecycle. R7/R8 scheduled wrappers and R5/R6 save wrappers show structural duplication, not interchangeable execution authority. Design review candidates: stage-level reconciliation for partial setup effects, source verification parity for local and downloaded fallback, fixed log overwrite/concurrency, cleanup outcome handling. Findings concern the wrapper only, not proven callee defects. No change to authorization, scheduler, source installation, publishing, or operational files. Tests executed 0.

Product CMD 41/57; Controller historical shell 14/19; combined shell evidence coverage 55/76 (72.37%), remaining 21 (16 CMD, 5 VBS). MJS 3485/3485; combined scoped evidence coverage 3540/3561 (99.41%). Historical source-record coverage is not runtime certification or overall project completion. Next Batch572: next outstanding Product CMD bodies, then Controller VBS.

## Batch572 — eight Product CMD full-body static reviews

| Product path | Fixed blob SHA | Static classification |
|---|---|---|
| scripts/pc-writer/EARNINGS_R4_C_D1_MANUAL.cmd | 881dde88593cd3f2882b7d16f43124453c5baee6 | domain manual launcher; PATH Node and unrestricted argument forwarding, no wrapper-level cwd failure check |
| scripts/pc-writer/THEME_NINE_R39_PARQUET_COVERAGE.cmd | a09cac05b6d2571d88acaa08f0ec0925ba0e41fd | read-only declared fixed coverage inspection, bundle checks, PATH Node fallback and exit propagation |
| scripts/pc-writer/theme-data-center-power-cycle-r2.cmd | 0148cb973e64c0c60d157768ce124349ea4ea941 | private collection cycle, fixed runtime and source checks; maps failure to generic code 1 |
| scripts/pc-writer/theme-data-center-power-r1.cmd | 8f0a15300b1f7e85782344124856e3e440879513 | bounded two-call collection and private scoring, stop on failure; provider quota claim depends on callee |
| scripts/pc-writer/theme-data-center-power-r3.cmd | f85679ae76aba0f74b846dd63b0ca6f719faed87 | domain cycle with forwarded options; publication authorization remains callee-specific |
| scripts/pc-writer/theme-data-center-power-r4-bootstrap.cmd | 6315097aabcf69be6485405e83124e4506e2d4f0 | restricted source staging and private collection/score, pinned download, bounded timeout, existing-manifest branch |
| scripts/pc-writer/theme-data-center-power-r5-install.cmd | a15eb4bf70842c62dba7c4b7d750fb21f9c2105d | restricted task installation, pinned tool download, no retry; not a general scheduling skill |
| scripts/pc-writer/theme-data-center-power-r6-publish.cmd | c631b68a8e3893823e7a9ea6bf9f58c8b4ae5b08 | restricted publication and task cutover, explicit historical consent, public readback; mutable-main bootstrap download and downstream stage result parsing |

New fixed blob matches 8/8; full CMD bodies statically reviewed 8/8. Reuse candidates: bounded network timeouts, fail-fast stage transitions, installed source checks, distinct private/public effect reporting. Improvement candidates: verify downloaded bootstrap bytes before execution, pin mutable-main bootstrap, validate returned source SHA and resolved runner path at wrapper boundary, preserve exact child exit codes, explicitly constrain forwarded options where contract requires it, reconcile partial effects without blind retry. No claim of confirmed runtime defect or deficient callee authorization. Historical consent is not current authorization. No runtime tests, publication, collection, task registration or operational change.

Product CMD 49/57; Controller historical shell 14/19; combined shell evidence coverage 63/76 (82.89%), remaining 13 (8 CMD, 5 VBS). MJS 3485/3485; combined scoped coverage 3548/3561 (99.63%). Source evidence coverage only, not overall project completion. Next Batch573: final eight Product CMD, then five Controller VBS.

## Batch573 — final eight Product CMD and five Controller VBS

| Repository / path | Fixed blob SHA | Static classification |
|---|---|---|
| Product: scripts/pc-writer/theme-optional-cycle.cmd | 7aabf743a3ff7c96f0a7af81eda0ba8c98554e23 | two-theme allowlist, runtime/manifest checks and explicit publish mode; domain wrapper |
| Product: scripts/pc-writer/theme-optional-private-check.cmd | e69d8932a6fac7a7d8d5d89240ef207c64709229 | two private cycles, independent recorded exits; no explicit final failure exit |
| Product: scripts/pc-writer/theme-optional-refresh-check.cmd | cd3bef27988bd9448f2889884cbc6509c37213df | source staging and private cycles; input SHA presence only, no wrapper byte verification or final explicit exit |
| Product: scripts/pc-writer/theme-optional-stage.cmd | bbf379f8f23a47f769bfa20202cc5ffc02989460 | mutable-main bootstrap retrieval and execution; source staging effect, not generic |
| Product: scripts/pc-writer/theme-space-satellite-r29-publish.cmd | 1138059ab6b40e7925d8fd17cc1ad584b45975c0 | restricted audit then publication; report must establish public status |
| Product: scripts/pc-writer/theme-space-satellite-r32-publish.cmd | e683448d5c004705ff011b9c2da21289fc047e20 | restricted distinct publication scope; structurally similar R29, not interchangeable |
| Product: tools/market-calendar-r59/MARKET_CALENDAR_R59_1_PUBLISH.cmd | e4ddc09cbc7383569fbf0f5835fcf6e072185186 | annual publisher launcher with dependency presence and exit handling |
| Product: tools/market-calendar-r59/MARKET_CALENDAR_R59_2_PUBLISH.cmd | 739123cd982b83901020c14a20e6dd96b5586176 | near-identical annual launcher, different announcement; actual lock contract delegated to callee |
| Controller: tools/maintenance-ancestry.vbs | 31264aeef971754133697c072561200361777bd4 | read-only bounded WMI process ancestry, identity and creation ordering; specific trust contract |
| Controller: tools/runner-watchdog-startup.vbs | 53b4df603cd1a9dd05619c4e007f5a067839774d | restricted login guardian, pause marker, restart limit; launches fixed process and writes stop marker |
| Controller: watchdog-b/guardian-origin-readonly.vbs | 54f283fe2008429f147f95a339981a9d9b14c55f | diagnostic origin flags, exit zero not equivalent to all flags passing |
| Controller: watchdog-b/guardian-rotate-r4-historical.vbs | 27cf6521b2338ee740cf8001351de9429a0ebc5d | historical restricted guardian probe/attest/rotation; no generic process termination |
| Controller: watchdog-b/guardian-rotate.vbs | a3dbefd5ff33e9e83e9f646077209f60ad949cef | scoped guardian rotation plus read-only installer/recovery-child attestation; preserve policy and exact identities |

Fixed tree matches 13/13; full bodies fetched 13/13, static review of returned bodies/excerpts (long VBS output partially truncated, ancestry tail independently retrieved). No runtime tests. Reuse candidates: explicit mode validation, independent per-stage status, bounded ancestry observations and sanitized proof projection. Improvement candidates: explicit terminal exit on blocked/partial private checks, bootstrap immutability and byte verification, machine-readable per-stage result, wrapper/callee lock distinction, historical/current VBS version separation. No operational change or permission expansion; no guardian execution, rotation, publication or scheduling.

Product CMD 57/57; Controller shell 19/19 including historical 14 body-retrieval records. Shell evidence coverage 76/76 (100%); MJS 3485/3485; combined fixed scope 3561/3561 (100%). This is path/source evidence coverage, not complete semantic review, current installation or overall project completion. Local untracked/chat assets, remaining operation evidence and six design workstreams remain separate. Next: reconcile broader language and evidence scope and consolidate candidate metadata against existing contracts.
