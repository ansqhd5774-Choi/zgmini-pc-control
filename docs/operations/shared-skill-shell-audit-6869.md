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
