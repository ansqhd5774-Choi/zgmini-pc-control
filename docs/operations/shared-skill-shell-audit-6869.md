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
