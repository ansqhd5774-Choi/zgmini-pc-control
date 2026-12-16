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
