# ZGMINI GitHub Open 이슈 누적 정리 진행 원장 — 2026-11-18

- 담당 브랜치: `codex/issues-lifecycle-manager-20261118`
- 기준: [ISSUE_LIFECYCLE_MANAGEMENT_STANDARD_20261118.md](ISSUE_LIFECYCLE_MANAGEMENT_STANDARD_20261118.md) R1
- 우선순위(2026-11-18 전환): **최신 실제 장애·차단(P0) → 최신 완료 요청 검증·종료(P1) → 최근 중복·미확정(P2) → 과거 누적 잔량(P3)**. 신규 자동 종료 코드는 기존 누적 정리의 선행 조건이 아니다. 상세 계약은 기준서 1A를 따른다.
- 관측 기준: 사용자 최초 화면 Open 1,198 / Closed 19(시점성 과거 수치). 1차 완료 뒤 Closed 48건을 조회했고, 이번 2차 배치 뒤 Closed **81건**을 조회했다. GitHub 검색 응답의 Open 쪽은 100건 제한이 있어 실시간 Open 총수는 미확정이다.
- 변경 효과: 이번까지 GitHub 이슈 상태 전환 **직접 누적 207건**(1차 28건 + 2차 33건 + 3차 43건 + 4차 32건 + 5차 11건 + 최신 전환 2건 + 6차 18건 + 7차 21건 + 8차 19건). #2128은 동시 다른 작업 종료로 **우리 직접 종료 건수에 포함하지 않음**. 운영 PC/Controller/Runner/DB/D1/Task/예약/source 변경 0건, Issue 삭제·PC 재실행 0건.

## 1. 1차에서 Closed한 28건

아래는 소유자 원본 Issue를 재조회하고, `pc-job` schema·requestId, 실제 Run의 최종 성공, `results/*.json` 및 `results/*.txt` **양쪽 원격 readback**, status/code/내용 일치 검증 후 Close한 **단회 실행 요청**이다. 이것은 관련 기능 자체가 Production 배포까지 완료됐다는 뜻이 아니다.

| Issue | 기존 PC Run | 작업 결과 코드 | 최종 GitHub |
| --- | --- | --- | --- |
| [#1](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1) | [41446967748](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41446967748) | `RUNNER_COMMAND_EXECUTED` | `Closed / completed` |
| [#2](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2) | [41447177390](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41447177390) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#3](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3) | [41447177999](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41447177999) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#5](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5) | [41447180327](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41447180327) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#7](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7) | [41447187389](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41447187389) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#11](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/11) | [41447535282](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41447535282) | `CORE_WRITE_GATE_BLOCKED_WITHOUT_LOCK_CHANGE` | `Closed / completed` |
| [#13](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/13) | [41447531346](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41447531346) | `DUPLICATE_REUSED_NO_EXECUTION` | `Closed / completed` |
| [#14](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/14) | [41448688985](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41448688985) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#15](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/15) | [41448687779](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41448687779) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#16](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/16) | [41448691603](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41448691603) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#17](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/17) | [41448693958](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41448693958) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#18](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/18) | [41448695720](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41448695720) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#19](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/19) | [41448698805](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41448698805) | `ISOLATED_WORKSPACE_VERIFIED` | `Closed / completed` |
| [#20](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/20) | [41448700606](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41448700606) | `APPROVED_TESTS_PASS` | `Closed / completed` |
| [#21](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/21) | [41448703538](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41448703538) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |
| [#22](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/22) | [41451548684](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41451548684) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |
| [#23](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/23) | [41452078442](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41452078442) | `APPROVED_TESTS_PASS` | `Closed / completed` |
| [#24](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/24) | [41452080240](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41452080240) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |
| [#25](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/25) | [41452506875](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41452506875) | `SOURCE_COMMIT_READONLY_VERIFIED` | `Closed / completed` |
| [#26](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/26) | [41452530736](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41452530736) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |
| [#27](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/27) | [41453641804](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41453641804) | `SOURCE_COMMIT_READONLY_VERIFIED` | `Closed / completed` |
| [#29](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/29) | [41453727959](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41453727959) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |
| [#31](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/31) | [41455600390](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41455600390) | `SOURCE_COMMIT_READONLY_VERIFIED` | `Closed / completed` |
| [#34](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/34) | [41463781746](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41463781746) | `SOURCE_COMMIT_READONLY_VERIFIED` | `Closed / completed` |
| [#35](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/35) | [41465678618](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41465678618) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |
| [#36](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/36) | [41479728374](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41479728374) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |
| [#38](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/38) | [41497943158](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41497943158) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |
| [#39](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/39) | [41501509843](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41501509843) | `CORE_READONLY_DIAGNOSIS` | `Closed / completed` |

- 예외 #13: 중복 요청 차단 fixture `DUPLICATE_REUSED_NO_EXECUTION`의 `PASS` 및 원본 #1의 성공·종료를 확인. **중복 실행을 수행하지 않았다는 것이 검증 목표**이며 새로운 PC 작업 성공으로 계산하지 않음.
- 예외 #11: `CORE_WRITE_GATE_BLOCKED_WITHOUT_LOCK_CHANGE`는 의도된 충돌 보호 fixture의 **PASS**로서 Core 쓰기·잠금 변경 성공이 아님.
- 종료 직전 각 Issue의 Open·요청 ID·댓글 수·`pc-job` 라벨을 재조회했고, 종료 후 전체 Closed 목록에서 28건을 다시 확인함.

## 2. 2차 누적 정리: 이번 후속 작업에서 Closed한 33건

- 범위: 이슈 #40~#101 중 **원본 단회 실행/설치 결과를 최종 검증한 건만** 종료. 기존 28건의 증거·상태는 재사용하고 재실행하지 않음.
- 검증 결과: **PC A급 단회 조회·진단 22건 + 정규 Controller 유지보수 11건 = 33건** 신규 `Closed / completed`, 전부 GitHub Closed 재조회 PASS.
- 2026-11-18 조사 시점 GitHub `is:issue is:closed` 검색은 **81건**(이전 원장 48건 이후 본 배치 33건 추가), 아래 전체 33건을 포함. 실시간 Open 전체 개수는 계속 미확정.
- 운영 효과: 이 회차에 **운영 PC·DB·D1·Task·Controller 수정/재실행 0건**, GitHub Issue 상태 전환 33건, 실제 결과 데이터 삭제 0건.

### 2.1 단회 `pc-job` 정상 완료 22건

모든 행은 정확한 Issue schema/`requestId`, 댓글의 고유 Run/seat/attempt, `results/*.json` + `results/*.txt` **2/2**, JSON/TXT status·code·operation, 완료된 Actions Job 결론 `success`, 종료 직전 Open/댓글 수/라벨 재조회를 통과했다.

| Issue | 최종 실행 Run | 검증된 결과 |
| --- | --- | --- |
| [#40](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/40) | [41503928265](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41503928265) | `SOURCE_COMMIT_READONLY_VERIFIED` |
| [#43](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/43) | [41508297091](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41508297091) | `FEAR_GREED_ARCHIVE_READONLY_DIAGNOSIS` |
| [#45](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/45) | [41510318443](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41510318443) | `FEAR_GREED_ARCHIVE_READONLY_DIAGNOSIS` |
| [#47](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/47) | [41514524739](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41514524739) | `CORE_READONLY_DIAGNOSIS` |
| [#48](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/48) | [41514532579](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41514532579) | `SOURCE_COMMIT_READONLY_VERIFIED` |
| [#51](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/51) | [41516118153](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41516118153) | `CORE_READONLY_DIAGNOSIS` |
| [#55](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/55) | [41517737829](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41517737829) | `CORE_READONLY_DIAGNOSIS` |
| [#56](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/56) | [41517980058](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41517980058) | `ER1_SAVED_INPUT_READONLY` |
| [#58](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/58) | [41518719291](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41518719291) | `FEAR_GREED_ARCHIVE_READONLY_DIAGNOSIS` |
| [#61](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/61) | [41519837144](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41519837144) | `CORE_READONLY_DIAGNOSIS` |
| [#67](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/67) | [41541055596](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41541055596) | `CORE_READONLY_DIAGNOSIS` |
| [#71](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/71) | [41594042670](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41594042670) | `CORE_READONLY_DIAGNOSIS` |
| [#72](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/72) | [41594237276](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41594237276) | `PC_SOURCE_READONLY_DIAGNOSIS` |
| [#73](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/73) | [41594245590](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41594245590) | `PC_SOURCE_READONLY_DIAGNOSIS` |
| [#76](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/76) | [41595480896](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41595480896) | `FEAR_GREED_ARCHIVE_READONLY_DIAGNOSIS` |
| [#82](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/82) | [41597423589](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41597423589) | `FEAR_GREED_ARCHIVE_READONLY_DIAGNOSIS` |
| [#85](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/85) | [41598874529](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41598874529) | `FEAR_GREED_ARCHIVE_READONLY_DIAGNOSIS` |
| [#86](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/86) | [41599044283](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41599044283) | `PC_SOURCE_ORIGIN_CANDIDATE_INVENTORY` |
| [#90](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/90) | [41600750246](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41600750246) | `CORE_READONLY_DIAGNOSIS` |
| [#91](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/91) | [41601296622](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41601296622) | `PC_SOURCE_READONLY_DIAGNOSIS` |
| [#97](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/97) | [41602241390](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41602241390) | `FEAR_GREED_ARCHIVE_READONLY_DIAGNOSIS` |
| [#101](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/101) | [41604668000](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41604668000) | `CORE_READONLY_DIAGNOSIS` |

### 2.2 정규 `pc-maintenance` Controller 업데이트 완료 11건

단순 postcheck 성공만 근거로 삼지 않았음. 각각 원본 요청 schema/`requestId`, 운영 유지보수 결과 JSON/TXT **2/2**의 `SUCCEEDED/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, target SHA=actual SHA, `protectedStateUnchanged=true`, `workflowEnabled=true`, 원본 댓글 `REPORT_UPLOAD: VERIFIED`, 연계 사후 읽기 진단(이미 위 A급에서 검증)을 대조한 뒤 해당 **과거 단회 요청의 수명주기만** 종료. 이들이 현행 Controller 활성 SHA라는 뜻이 아니며 재설치하지 않는다.

| Maintenance Issue | 정확한 결과 requestId | 연계 postcheck |
| --- | --- | --- |
| [#49](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/49) | `pc-update-986a7ef8-98e9-476d-8af8-250c9daf61c1` | [#51](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/51) |
| [#54](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/54) | `pc-update-5e97310f-b7e6-45d3-947c-ccca28fef3cc` | [#55](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/55) |
| [#57](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/57) | `pc-update-07f19c64-3c24-4a06-9bd9-f00e3847df81` | [#58](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/58) |
| [#60](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/60) | `pc-update-f4f5e231-e262-4ec8-a477-92295e7e032c` | [#61](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/61) |
| [#70](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/70) | `pc-update-2c7b6947-afa2-4a9b-9254-5ae00cc79bea` | [#71](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/71) |
| [#74](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/74) | `pc-update-b238e4d2-fd94-4108-881c-5084219aef4a` | [#76](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/76) |
| [#80](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/80) | `pc-update-e17b6782-81ba-4cec-b5e0-0261302348dd` | [#82](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/82) |
| [#84](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/84) | `pc-update-aa7e9032-aee5-4656-bdcb-1da2215a7d26` | [#85](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/85) |
| [#89](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/89) | `pc-update-54b802be-b1ca-4cdb-8f42-7682c3f5e71a` | [#90](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/90) |
| [#94](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/94) | `pc-update-b4d22705-4bfd-44ba-bf55-e9b5eab0fa84` | [#97](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/97) |
| [#100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/100) | `pc-update-0e6cc5d8-86f5-4199-a3c2-b76275e38dbe` | [#101](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/101) |

### 2.3 보존한 실제 미해결·미확정 항목

- [#52](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/52) `BLOCKED / ALPACA_LEDGER_ABSENT`: 요청은 종료됐다는 추정으로 닫지 않고, 해당 담당자의 실제 원장 상태·후속 증거를 기다림
- [#62](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/62)·[#63](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/63) `FAIL / ERR_INVALID_ARG_TYPE`: 기존 실패 기록·후속 수정/인수 근거 확인 전 Close 금지
- 기존 [#4](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4)·[#6](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6) 한쪽 결과쌍 결손 및 #8/#9/#10/#12, 중앙 [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68)은 원래 보존 판정을 유지
- **미확정은 PC 실행을 재실행하여 보정하지 않는다.** 원본 자료 재조회 또는 담당 인수가 필요한 범위만 추적

## 3. 3차 작업 — 실증 완료 이슈 43건 추가 종료

- 범위: 이슈 #102~#220의 원본 요청 중 **단회 `pc-job` 32건 / `pc-maintenance` Controller 유지보수 11건**만 이번에 Close
- 누적 직접 종료: **104건** = 1차 28 + 2차 33 + 3차 43
- 종료 전 요청 schema/requestId/operation/원본 댓글, 결과 JSON+TXT `2/2`, Actions Run 최종 성공(`pc-job`), 유지보수 target SHA=actual SHA와 보호 상태 유지(`pc-maintenance`), 최신 이슈 Open/라벨/댓글 일치 확인
- 종료 후 GitHub `is:issue is:closed` 최신순 100건 목록에서 신규 **43건 전부 Closed 재조회 PASS**. Closed 전체는 생성일 구간별 독립 검색(11/02 47건, 11/03 53건, 11/04 9건, 11/06~10 12건, 11/16~19 3건; 다른 기간 0건)으로 **124건** 확인. Open 전체는 100건 조회 상한으로 미확정
- PC/Controller/SQLite/D1/Task/예약 변경, 원본 재실행, 증거 삭제 0건. 이슈 Close는 **과거 단회 요청의 수명주기 종료**이며 기능 전체의 성공과 구분

### 단회 진단·조회·사후 확인 32건

| Issue | 검증한 Run |
| --- | --- |
| [#102](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/102) | [41604809756](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41604809756) |
| [#107](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/107) | [41613295348](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41613295348) |
| [#108](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/108) | [41613571172](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41613571172) |
| [#109](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/109) | [41613644238](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41613644238) |
| [#111](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/111) | [41616217717](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41616217717) |
| [#113](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/113) | [41626464872](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41626464872) |
| [#117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/117) | [41649418304](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41649418304) |
| [#119](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/119) | [41650475079](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41650475079) |
| [#121](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/121) | [41651973237](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41651973237) |
| [#124](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/124) | [41657164974](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41657164974) |
| [#125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/125) | [41658114507](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41658114507) |
| [#131](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/131) | [41682083909](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41682083909) |
| [#135](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/135) | [41685614927](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41685614927) |
| [#137](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/137) | [41686142853](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41686142853) |
| [#141](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/141) | [41688113905](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41688113905) |
| [#142](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/142) | [41688297709](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41688297709) |
| [#147](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/147) | [41691604831](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41691604831) |
| [#150](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/150) | [41692089868](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41692089868) |
| [#160](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/160) | [41694567252](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41694567252) |
| [#164](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/164) | [41696452596](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41696452596) |
| [#174](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/174) | [41698893881](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41698893881) |
| [#180](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/180) | [41699968514](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41699968514) |
| [#181](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/181) | [41700101034](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41700101034) |
| [#186](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/186) | [41700816223](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41700816223) |
| [#188](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/188) | [41701583808](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41701583808) |
| [#190](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/190) | [41702404095](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41702404095) |
| [#191](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/191) | [41702558766](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41702558766) |
| [#198](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/198) | [41772898398](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41772898398) |
| [#200](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/200) | [41773465574](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41773465574) |
| [#201](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/201) | [41773483870](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41773483870) |
| [#208](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/208) | [41774477791](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41774477791) |
| [#214](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/214) | [41775433207](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41775433207) |

### Controller 유지보수 11건

요청의 `ZGMINI_PC_MAINTENANCE_RESULT_V1` 원격 JSON/TXT 2/2에서 `SUCCEEDED/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, 목표=실제 SHA, `protectedStateUnchanged=true`, `workflowEnabled=true`를 확인. 표의 사후 검사 Issue는 위의 별도 `pc-job` PASS를 검증한 건이다.

| Maintenance Issue | 후속 사후검사 |
| --- | --- |
| [#123](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/123) | [#124](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/124) |
| [#134](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/134) | [#135](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/135) |
| [#140](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/140) | [#141](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/141) |
| [#146](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/146) | [#147](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/147) |
| [#159](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/159) | [#160](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/160) |
| [#163](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/163) | [#164](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/164) |
| [#171](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/171) | [#174](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/174) |
| [#177](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/177) | [#180](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/180) |
| [#197](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/197) | [#198](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/198) |
| [#204](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/204) | [#208](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/208) |
| [#213](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/213) | [#214](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/214) |

### 미완료·추가 확인이 필요한 사례

- [#103](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/103) `ALPACA_LEDGER_ABSENT`, [#122](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/122) `CONTROL_DIRTY`, [#136](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/136)·[#148](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/148) 소스 미검증, [#185](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/185) 메모리 부족, [#217](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/217) WAL 사전조건 등 실제 `BLOCKED`
- [#106](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/106), [#118](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/118), [#120](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/120)의 과거 유지보수 `UNKNOWN`은 후속 복구 댓글과 별개로 원본의 정확한 최종 상태·인수 확인 필요
- [#126](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/126) B 결과 불일치. [#129](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/129), [#145](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/145), [#182](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/182), [#192](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/192), [#194](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/194), [#210](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/210), [#215](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/215) 등 별도 수집·게시·등록 계약은 해당 결과 pair와 실제 효과를 개별 확인하기 전 보류
- **반례 [#155](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/155):** 자동 댓글은 `PASS`지만 후속 원담당 댓글에 `records=0`·실제 일정 확보 미완료/`PARTIAL` 명시. 결과 외피 PASS만 보고 종료하면 안 됨
- [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68) 중앙 공유 조정 원장은 계속 Open 유지

## 4. 4차 작업 — 원격 증거 확인 후 32건 Closed

- 2026-11-18 KST 기준 후속 정리: 기존 직접 종료 104건 재사용, 이번 **32건**(일반 `pc-job` 25건 + 정규 Controller `pc-maintenance` 7건) 상태 전환 완료
- 직접 종료 누적: **136건** = 1차 28 + 2차 33 + 3차 43 + 4차 32
- 2026-11-18 KST GitHub `is:issue is:closed` 생성일 범위 분할 조회: 11/02 47건, 11/03 53건, 11/04~06 43건, 11/07~19 14건, 합계 **Closed 157건**. 모든 구간 100건 미만·중복 없는 Issue 번호로 집계, 이번 32건 전부 Closed readback PASS. 이번 직접 종료 외 타 작업의 Closed는 분리
- 증거 일치: 원본 Issue schema·requestId·operation·단일 댓글, Actions Run 최종 `completed/success`, 결과 원격 JSON/TXT 2/2 및 status/code/seat/jobId 일치. Maintenance는 별도 `SUCCEEDED/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, target=actual SHA, 보호 상태·Workflow 활성, 연결된 postcheck 확인
- PC 실행·배포·source 교체·SQLite/D1·Task·원본 Issue 삭제 **0건**. 수명주기 종료는 개별 단회 요청의 과거 성과만 의미하며 연결 기능 전체 완료가 아님

### 4.1 일반 단회 실행 25건

| Issue | 원본 GitHub Actions Run |
| --- | --- |
| [#222](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/222) | [41777944196](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41777944196) |
| [#228](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/228) | [41781136618](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41781136618) |
| [#229](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/229) | [41781137867](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41781137867) |
| [#241](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/241) | [41782254756](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41782254756) |
| [#242](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/242) | [41782409948](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41782409948) |
| [#270](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/270) | [41792103468](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41792103468) |
| [#275](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/275) | [41795874903](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41795874903) |
| [#346](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/346) | [41898736066](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41898736066) |
| [#347](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/347) | [41900011696](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41900011696) |
| [#349](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/349) | [41905147261](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41905147261) |
| [#390](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/390) | [41923602585](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41923602585) |
| [#395](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/395) | [41925521146](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41925521146) |
| [#398](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/398) | [41925818546](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41925818546) |
| [#399](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/399) | [41925821772](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41925821772) |
| [#400](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/400) | [41925977826](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41925977826) |
| [#406](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/406) | [41927370388](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41927370388) |
| [#407](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/407) | [41927531192](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41927531192) |
| [#408](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/408) | [41927838012](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/41927838012) |
| [#432](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/432) | [42019572689](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42019572689) |
| [#444](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/444) | [42074412544](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42074412544) |
| [#446](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/446) | [42075344610](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42075344610) |
| [#447](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/447) | [42075710849](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42075710849) |
| [#450](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/450) | [42078874438](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42078874438) |
| [#451](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/451) | [42079358716](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42079358716) |
| [#455](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/455) | [42083302971](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42083302971) |

### 4.2 Controller 유지보수 7건

| 요청 Issue | 독립 검증된 사후 진단 |
| --- | --- |
| [#220](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/220) | [#222](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/222) |
| [#226](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/226) | [#229](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/229) |
| [#236](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/236) | [#241](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/241) |
| [#345](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/345) | [#346](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/346) |
| [#445](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/445) | [#446](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/446) |
| [#449](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/449) | [#450](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/450) |
| [#454](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/454) | [#455](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/455) |

### 4.3 계속 Open으로 보존한 사례

- [#227](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/227)는 유지보수 일시 정지 중 #228에 연결된 backlog replay 안내만 존재. 원본 요청과 대체 작업의 **실제 operation 일치·효과**가 충분히 입증되지 않아 원본 종료 보류
- [#240](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/240) `UPDATE_INSTALLED_SOURCE_DRIFT`, [#319](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/319) `UPDATE_UNEXPECTED_FAILURE/UNKNOWN`, [#339](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/339) `UPDATE_ENVIRONMENT_ERROR`, [#428](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/428) `R54_B_ORIGINAL_SOURCE_SHA_DRIFT`: 원담당 복구·효과 확인 전 Close 금지
- [#452](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/452) `PASS/R54_SIXFILE_INVENTORY_COMPLETE`는 파일 6개 **존재** 증거. [#428](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/428) 후속 댓글에 승인 해시와 불일치 기록이 있으므로 승인된 6파일 **설치 완료**로 확대 해석하지 않고 보류
- [#258](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/258)은 최초 자동 실패 댓글에 대한 후속 정정이 존재. 댓글의 단일 결과 상태만 사용하지 않고 최종 Run·원장 검증 필요
- [#371](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/371)처럼 B급 전용 요약 `PASS`·`RESULT_UPLOAD: 2/2`가 있는 경우도 별도 결과 경로·실제 계약 및 현재 Issue 범위까지 확인해야 함
- [#155](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/155) `PASS`지만 `records=0`·목표 미달 정정, 중앙 [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68) 유지 등 기존 보류 유지

## 5. 5차 작업 — 기존 Open 11건 추가 종료

- 작업 대상: 이슈 #468~#495 중 **검증 완료된 일반 `pc-job` 10건**, Controller 유지보수 **1건**만 `Closed / completed`
- 2026-11-18 KST 누적 직접 종료: **147건** = 28 + 33 + 43 + 32 + 11. 과거 최초 Open 1,198건 대비 직접 정리 약 12.3% (현재 Open 총수와 다름)
- 정합성: 일반 요청의 `schema/requestId/operation`, Run `completed/success`, 원격 JSON/TXT 2/2, `PASS`·code·jobId 일치 확인. 정규 유지보수 #476은 `SUCCEEDED`·target=actual Controller SHA·보호 상태·Workflow 활성과 연계 #477 사후검사를 검증
- GitHub Closed 생성일 분할 재조회: 11/02 47건, 11/03 53건, 11/04~06 54건, 11/07~19 14건, **총 Closed 168건**. 모든 조회 구간 100건 미만이고 이번 11건 전체 Closed 일치
- GitHub 이슈 상태 외의 PC 실행·설치·SQLite/D1·예약·공개 게시 변경 0건. 원본 댓글·결과·실행 이력은 보존

| 분류 | 이슈 | 원본 근거 |
| --- | --- | --- |
| `pc-job` | [#468](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/468) | [Run 42216452150](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42216452150) |
| `pc-job` | [#469](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/469) | [Run 42217648660](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42217648660) |
| `pc-job` | [#470](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/470) | [Run 42218229009](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42218229009) |
| `pc-job` | [#477](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/477) | [Run 42222240510](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42222240510) |
| `pc-job` | [#478](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/478) | [Run 42222496073](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42222496073) |
| `pc-job` | [#479](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/479) | [Run 42222523422](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42222523422) |
| `pc-job` | [#489](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/489) | [Run 42233076653](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42233076653) |
| `pc-job` | [#492](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/492) | [Run 42235267871](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42235267871) |
| `pc-job` | [#493](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/493) | [Run 42237932188](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42237932188) |
| `pc-job` | [#495](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/495) | [Run 42240944697](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/42240944697) |
| `pc-maintenance` | [#476](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/476) | 실제 Controller 유지보수 결과 JSON/TXT + [#477](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/477) 사후 PASS |

### 다음 조사에서 유지할 보류 조건

- [#504](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/504) 원격 결과 댓글 부재, [#521](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/521) `ALPACA_LEDGER_ABSENT/BLOCKED`는 이번 종료 대상에서 제외
- [#227](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/227) backlog replay 안내는 대체 #228의 `runner-smoke` 결과만으로 원본 업무 목표 달성이 입증되지 않으므로 Open 유지
- [#452](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/452) 6개 파일 존재 결과와 승인된 목표 SHA 정합성이 다를 수 있다는 원담당 기록을 우선 적용, Open 유지
- 실제 기능 수집·게시·승인 대기는 담당자의 최종 효과 검증 없이 일반 단회 읽기 요청과 함께 일괄 종료하지 않음

## 6. 최신 이슈 우선 전환 — 2026-11-18 KST

- 기존 **과거 #502 이후 오래된 순서** 정리는 즉시 **P3 보조 대기열**로 전환. `created desc` + `updated desc` 상위 Open을 각각 조회해 최신 활동 이슈 및 오래된 활성 장애를 함께 확인.
- 최신 Open 확인: [#2130](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2130), [#2129](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2129), [#2128](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2128), [#2125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2125), [#2124](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2124), [#2122](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2122) 등. 중앙 [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68)도 updated 상위에 있으나 영속 원장으로 보존
- **이 대화 직접 Close 2건**: [#2124](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2124) (L7 `PASS/L7_RUNTIME_READONLY_INVENTORY`, Run 44249899179)와 [#2122](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2122) (Census runtime `PASS/INFLATION_CANDIDATES_RUNTIME_READONLY_EVIDENCE`, Run 44248897539). 각 원격 JSON+TXT 2/2, requestId/operation/jobId, Actions `completed/success` 확인 후 Close. 단회 **조회 요청 종료**이지 실제 테마 점수/물가지표 전체 완료 아님
- [#2128](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2128): 원격 JSON+TXT 2/2 및 Actions 성공 검증까지 통과했으나 **종료 직전 재조회에서 이미 `closed`이고 댓글이 2개로 변경**됨. 동시 변경으로 판단하여 no-op. 우리 직접 종료 149건에는 미포함
- [#2129](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2129)·[#2125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2125): 최신 Writer B 요청에 **결과 댓글 0건**. 실제 Run·저장·수신 여부 확인 전 완료로 간주하지 않고 Open 유지
- [#2130](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2130): `PASS/PC_SOURCE_READONLY_DIAGNOSIS` 댓글이지만 **`SUMMARY_ONLY`—원격으로 전체 파일 inventory/해시 검증 불가**. 요약 증거와 실제 요청 목표를 구분하여 추가 검증 전 Open 유지
- 총계 주의: 이전 5차 종료 때의 GitHub 전체 Closed **168건**은 그 시점의 스냅샷이다. 이번 동시 타 작업 Close가 발생했으므로 이를 실시간 현황이라고 반복 표기하지 않음. `openTotal` 최신 전체 집계는 별도 독립 분할 조회 전 미확정
- 현재 이번 전환 과정에서 **운영 PC·Controller·원본 DB/D1/Task 변경 0건**, 전체 재실행 0건

## 7. 6차 최신순 직접 정리 — 18건 종료 (2026-11-18 KST)

- **사용자 승인 우선순위**: 신규 Open·최근 갱신 중 실제 P0 장애 먼저 분류 → 최신 단회 PASS 수명주기 완료 검증 후 종료 → 과거 이슈는 P3로 유지
- 이번 대화에서 **18건만 직접 Close**. 누적 직접 종료 **167건** = 28 + 33 + 43 + 32 + 11 + 최신 전환 2 + 이번 18. 다른 대화가 닫은 [#2128](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2128), [#2130](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2130) 등은 직접 실적에 포함하지 않음
- **완료 증거**: 표의 각 요청은 GitHub 원본 Issue의 고유 requestId·schema·operation, 원격 `results/*.json` 및 `*.txt` **2/2**, 기록된 Run 성공, 현재 상태를 대조했고, 실제 이번 18건 전부 `Closed` 재조회 PASS. Host/Process는 별도의 결과 schema와 역할 operating/handoff·관측 ID·0 operationalWrites를 확인
- 최신 [#2133](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2133)은 **기존 D1 seed 읽기 전용 비교 1,624개 중 불일치 0**의 범위로만 PASS. 결과에 `publicationAuthorized=false`, `d1SeedCasVerified=false`, `r32NonRegressionVerified=false`이므로 신규 게시·승인된 공개 성공으로 표현하지 않는다
- GitHub Closed **191건**: 생성일 기준 11/02 47, 11/03 53, 11/04~06 54, 11/07~10 10, 11/11~15 0, 11/16~17 2, 11/18 25건. 검색 7구간 모두 100건 이하, 중복 없는 Issue 번호 기준. **Open 전체 수는 아직 미확정**이다
- GitHub 이슈 상태 외 운영 PC·Controller·SQLite/D1·Task·배포·원본 결과 삭제·PC 작업 재실행 **0건**

### 7.1 표준 `pc-job` 성공 10건

| 이슈 | 원본 Run |
| --- | --- |
| [#2117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2117) | [44245593729](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44245593729) |
| [#2100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2100) | [44238822587](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44238822587) |
| [#2099](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2099) | [44238275189](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44238275189) |
| [#2096](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2096) | [44236563194](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44236563194) |
| [#2095](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2095) | [44236404405](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44236404405) |
| [#2091](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2091) | [44235695757](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44235695757) |
| [#2090](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2090) | [44233733220](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44233733220) |
| [#2088](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2088) | [44230284284](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44230284284) |
| [#2081](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2081) | [44226161984](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44226161984) |
| [#2080](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2080) | [44224927060](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44224927060) |

### 7.2 Host/Process 인벤토리 읽기 전용 5건

| 이슈 | 원본 Run | 유형 |
| --- | --- | --- |
| [#2114](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2114) | [44243383920](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44243383920) | `process-inventory-readonly` |
| [#2108](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2108) | [44240685942](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44240685942) | `process-inventory-readonly` |
| [#2086](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2086) | [44226960547](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44226960547) | `host-inventory-readonly` |
| [#2085](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2085) | [44226841374](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44226841374) | `host-inventory-readonly` |
| [#2084](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2084) | [44226687240](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44226687240) | `process-inventory-readonly` |

### 7.3 W03 전용 결과 계약 3건

| 이슈 | 원본 Run | 검증 완료 범위 |
| --- | --- | --- |
| [#2133](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2133) | [44251904069](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44251904069) | W03 D1 seed read-only / 1,624 scores, mismatch 0 |
| [#2121](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2121) | [44248537680](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44248537680) | W03 R51 stored-date read-only |
| [#2119](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2119) | [44246366950](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44246366950) | W03 R48 private SHA readback |

### 7.4 최신 보류 및 다음 판단

- [#2129](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2129), [#2125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2125): W03 D1 seed 별도 고유 요청으로 댓글 **0건**. #2133이 성공했어도 다른 requestId를 동일 결과로 재사용하지 않음. 실제 Run/저장/수신 증거 확인 전 Open
- [#2115](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2115): 최초 **`EXACT_ISSUE_TITLE_REQUIRED` 미접수** 댓글과 이후 `PRIVATE_RESULT_PAIR_AND_MANIFEST_SHA_VERIFIED` 전용 readback 결과가 모두 있음. 대체 경로의 정확한 수신·원본 효과/담당 인수 확인 전 Open
- [#2107](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2107): 원본 `BLOCKED/RESOURCE_WAIT_MEMORY`, 기능 진입 전 중단. 1차 admission 통과 후 2차 메모리 검사에서 거부되는 소스 구조가 공통 담당자에 의해 조사됨. 완료로 위장하거나 임의 실행하지 않음
- [#2106](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2106): Task RUN_REQUEST_ACCEPTED와 Task/DB 실제 완료는 구별. 수집·DB 후속 증거 없이 Closed 금지
- 최신 [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68) 중앙 Controller 조정 원장, [#1818](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1818) Census M3 등 최근 갱신된 오래된 업무는 P0/P2 활동 여부를 별도로 검토하며 자동 Closed 금지

## 8. 7차 최신순 직접 정리 — 21건 종료 (2026-11-18 KST)

- **이번 신규 종료 21건**: 표준 단회 `pc-job` 11건, Host/Process 읽기 전용 인벤토리 10건. 직접 종료 누적 **188건**(전 회차 167 + 이번 21).
- 원본 요청 `requestId`/schema/operation, 실제 `runId/seat`, 원격 JSON/TXT 결과쌍 **2/2**, 상태·코드·Job 성공을 검증. Host/Process는 저장된 `issueNumber`, role, `operationalWrites=0`을 추가 대조하고 종료 직전 Open/댓글 수를 재조회
- 현재 GitHub Closed는 **212건**: 생성일 구간별 11/02 47건, 11/03 53건, 11/04~06 54건, 11/07~10 10건, 11/11~15 0건, 11/16~17 17건, 11/18 31건; 모든 구간 검색 상한 100건 미만. **이번 21건 전원 Closed readback PASS**. 다른 작업의 종료 기록은 직접 종료 실적에서 제외
- 표준 요청 성공은 **그때의 읽기 전용 진단 완료**만 의미. [#2055](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2055) `R32_SAVED_RAW_SHA_CHECKPOINT_VERIFIED_NOT_CURRENT`를 최신 보강 원자료 완성이나 게시 완료로 주장하지 않음
- PC 작업 재실행·Controller 설치·Task 예약·SQLite/D1/웹 게시·원자료 삭제 **0건**

### 8.1 일반 PC 단회 진단 11건

| Issue | GitHub Actions 원본 |
| --- | --- |
| [#2072](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2072) | [Run 44221858034](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44221858034) |
| [#2060](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2060) | [Run 44212106863](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44212106863) |
| [#2058](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2058) | [Run 44211834183](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44211834183) |
| [#2055](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2055) | [Run 44210472996](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44210472996) |
| [#2054](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2054) | [Run 44202609250](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44202609250) |
| [#2041](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2041) | [Run 44088646624](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44088646624) |
| [#2027](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2027) | [Run 44084002310](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44084002310) |
| [#2024](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2024) | [Run 44083636847](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44083636847) |
| [#2019](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2019) | [Run 44081956387](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44081956387) |
| [#2018](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2018) | [Run 44081708642](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44081708642) |
| [#2016](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2016) | [Run 44080920562](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44080920562) |

### 8.2 Host/Process 별도 계약 10건

| Issue | GitHub Actions 원본 | 범위 |
| --- | --- | --- |
| [#2076](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2076) | [Run 44223582023](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44223582023) | `process-inventory-readonly` |
| [#2074](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2074) | [Run 44222297628](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44222297628) | `process-inventory-readonly` |
| [#2048](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2048) | [Run 44091319308](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44091319308) | `process-inventory-readonly` |
| [#2047](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2047) | [Run 44091313042](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44091313042) | `process-inventory-readonly` |
| [#2040](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2040) | [Run 44087820370](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44087820370) | `process-inventory-readonly` |
| [#2035](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2035) | [Run 44086438586](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44086438586) | `process-inventory-readonly` |
| [#2029](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2029) | [Run 44084257054](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44084257054) | `process-inventory-readonly` |
| [#2028](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2028) | [Run 44084251128](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44084251128) | `process-inventory-readonly` |
| [#2026](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2026) | [Run 44083848852](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44083848852) | `host-inventory-readonly` |
| [#2025](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2025) | [Run 44083842514](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44083842514) | `host-inventory-readonly` |

### 8.3 보존한 실제 장애 및 미완료 요청

- [#2079](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2079): `STATE_UNKNOWN / CORE_TASK_RUNNING_INSTANCE_UNOBSERVABLE`; 실행 인스턴스의 실제 소유권이 확정되지 않아 Open 유지
- [#2077](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2077): `BLOCKED / R32_CHECKPOINT_INCOMPLETE_OR_FAILED`; 원본 checkpoint 상태 확인 전 Open 유지
- [#2071](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2071)·[#2064](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2064): `RESOURCE_WAIT_MEMORY` 차단. 안전 기준 임의 완화·재실행 금지
- [#2069](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2069): SPY/ETF 원자료 지정 구간 수집 64/64 완료 기록과 **후속 R47 계산 실패**가 공존. 별도 후속 계산이 실제 해결됐는지 원담당 확인 전 Open 유지. [#2066](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2066) 원본은 공급자 `HTTP 502 / STOP_NETWORK_OR_TIMEOUT`으로 저장 0
- [#2059](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2059)·[#2021](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2021)·[#2017](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2017): 유지보수 승인/manifest `BLOCKED`. [#2052](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2052)·[#2023](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2023) 등 `BUNDLE_REGISTERED`는 일반 진단과 달리 고유 source/승인·실제 효과 확인이 필요해 보류
- [#2034](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2034): 원본 `CONFIG_B_PAIR_INPUT_STOP`, 후속 source 수정은 존재하나 같은 요청 ID를 성공으로 덮어쓰지 않음
- 최신 [#2129](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2129)·[#2125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2125) W03 D1 별도 요청 댓글 0건, [#2107](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2107) 메모리 이중 검사 차단을 보존
- 최근 갱신된 [#1818](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1818)의 물가 Census #28는 PR #1325까지의 source 수정에도 **실PC 미완료**로 원담당 기록. [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68) 중앙 인계는 영속 유지

## 9. 8차 최신순 정리 — 19건 직접 종료 (2026-11-18 KST)

- **직접 Closed 19건** = 표준 PC 단회 읽기·진단 16건 + Process 인벤토리 1건 + 당시 Controller 정규 유지보수 완료 2건. 직접 종료 누적 **207건**(기존 188 + 이번 19)
- 증거: Issue 원본 schema·requestId·operation, 결과 JSON/TXT 2/2, 원본 Actions `completed/success` 및 정확 run/seat, `PASS`·code·`jobId` 대조. 별도 인벤토리는 role/`operationalWrites=0`, Controller 유지보수는 `SUCCEEDED/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, 목표·실제 SHA 동일·Workflow 활성·보호 상태 유지 확인
- **GitHub Closed 232건**: 생성일 범위 분할 조회 11/02 47건, 11/03 53건, 11/04~06 54건, 11/07~10 10건, 11/11~15 0건, 11/16~17 36건, 11/18 32건. 각 범위 100건 상한 미만, **신규 19/19건 Closed 재조회 PASS**
- 최신 [#2135](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2135) `PASS/INFL19_RUNTIME_READONLY_EVIDENCE` JSON/TXT·Actions 검증 후 최종 재조회 시 이미 `closed`였으므로 중복 종료/직접 실적 미산입
- 운영 PC·Controller·Task·SQLite/D1·공개 배포·원본 재실행·이슈 삭제 변경 **0건**. 이 수치는 과거 고유 **요청 종료**이며 기능의 실시간 운영 성공률을 나타내지 않는다

### 9.1 PC 단회 조회·진단 16건

| Issue | 원본 GitHub Actions Run |
| --- | --- |
| [#2015](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2015) | [Run 44080605640](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44080605640) |
| [#2013](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2013) | [Run 44078419594](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44078419594) |
| [#2012](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2012) | [Run 44078380837](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44078380837) |
| [#2011](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2011) | [Run 44078195609](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44078195609) |
| [#2010](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2010) | [Run 44077954012](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44077954012) |
| [#2009](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2009) | [Run 44077269668](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44077269668) |
| [#2006](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2006) | [Run 44075649819](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44075649819) |
| [#1999](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1999) | [Run 44073203105](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44073203105) |
| [#1998](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1998) | [Run 44072645136](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44072645136) |
| [#1985](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1985) | [Run 44061200201](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44061200201) |
| [#1983](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1983) | [Run 44059955409](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44059955409) |
| [#1980](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1980) | [Run 44058286894](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44058286894) |
| [#1977](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1977) | [Run 44057529108](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44057529108) |
| [#1975](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1975) | [Run 44056775046](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44056775046) |
| [#1971](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1971) | [Run 44055885473](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44055885473) |
| [#1966](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1966) | [Run 44053884294](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44053884294) |

[#2013](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2013)의 `R32_SAVED_RAW_SHA_CHECKPOINT_VERIFIED_NOT_CURRENT`는 과거 무결성 PASS로만 처리. 원담당 후속 댓글의 `currentnessVerified=false`·`publicationAuthorized=false` 및 증분 저장 미관측을 그대로 보존한다.

### 9.2 Process 인벤토리 1건

| Issue | Run | 결과 |
| --- | --- | --- |
| [#1988](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1988) | [44065225067](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/44065225067) | operating, `PROCESS_INVENTORY_COLLECTED`, operationalWrites 0 |

### 9.3 Controller 정규 유지보수 2건

| Maintenance Issue | 별도 완료 증거 |
| --- | --- |
| [#2004](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2004) | 원격 유지보수 결과 JSON/TXT 2/2 + [#2006](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2006) postcheck |
| [#1992](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1992) | 원격 유지보수 결과 JSON/TXT 2/2 + [#1998](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1998) postcheck |

### 9.4 그대로 Open으로 유지한 실제 미해결·범위 미확정

- [#2129](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2129)·[#2125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2125): W03 D1 별도 요청 결과 댓글 미수신. 이슈별 원본 requestId로 별도 추적하며 신규 실행 금지
- [#1995](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1995)·[#1997](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1997): maintenance pause backlog/replay와 `STATE_UNKNOWN/CORE_TASK_RUNNING_INSTANCE_UNOBSERVABLE` 공존. 대체 요청 결과만으로 원본 성공 주장 금지
- [#1994](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1994): R47 CMD 단회 B `STOP/TASK_CMD_B_CANDIDATE_SOURCE_DRIFT_STOP`, 원담당 기능 B 미설치 판정, 후속 작업 확인 전 유지
- [#1979](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1979): Controller maintenance·backlog recovery 복수 댓글·사후 보호 기록. 명시적 동일 요청 범위 완료/효과 재확인 전 일괄 종료 금지
- [#1982](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1982)·[#1981](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1981): `PREIMAGE_MANIFEST_PATH`·부적합 원본. 정상 독립 #1983이 있어도 부적합 원본을 성공으로 바꾸지 않는다
- [#2023](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2023), [#2052](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2052), [#2002](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2002): `BUNDLE_REGISTERED`의 고유 source/승인/효과 계약은 일반 단회 조회와 구분
- 최근 갱신된 [#1818](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1818) Census #28 MISSING, [#2107](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2107) 메모리 이중 검사, [#2079](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2079) Core Task 인스턴스 미확정, [#2077](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/2077) R32 checkpoint, 중앙 [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68)은 원담당/총괄 활성 영역으로 보존

## 10. 확인했지만 닫지 않은 사례

| Issue | 실제 확인 | 보존·후속 |
| --- | --- | --- |
| [#4](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4) | Run 41447178996 PASS 및 TXT 존재, **원격 JSON 404** | `STATE_UNKNOWN/RESULT_PAIR_INCOMPLETE`; Close 금지. 기존 결과 게시/원장과 대조 |
| [#6](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6) | Run 41447183444 PASS 및 JSON 존재, **원격 TXT 404** | `STATE_UNKNOWN/RESULT_PAIR_INCOMPLETE`; Close 금지 |
| [#8](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8) | `FAIL/ENOENT` | 후속 조치 확인 전 Close 금지 |
| [#9](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/9) | 의도된 실패 fixture `FAIL/CONTROLLED_FIXTURE_FAILURE` | fixture 성공 판정/결과 인수 확인 전 자동 종료 금지 |
| [#10](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/10) | `FAIL/JOB_EXECUTION_TIMEOUT` | timeout 결과와 후속 확인. PC 재실행 금지 |
| [#12](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/12) | `BLOCKED/OPERATION_NOT_ALLOWED` | 보호 거부 자체가 요구한 시험인지 원담당 인수 후 개별 판정 |
| [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68) | 공유 Controller 중앙 원장, 다수 조정 댓글 | 영속 조정 원장으로 유지. 일괄 Close 금지 |

## 11. 다음 필수 작업

1. 최신 P0 장애 #1818 Census #28, #2107 메모리 중복 검사, #2079 Task 인스턴스 미확정, #2077 R32 checkpoint를 원담당/총괄 증거와 대조한다. 신규 Open은 최신순으로 우선 조회하고, 다음 완료 후보 #1965 이하를 JSON/TXT·Actions·정규 B 효과로 개별 검증한다. #2129/#2125 결과 미수신, #1979 다중 복구, #1995/#1997 중복·미확정은 보호하고 임의 재실행하지 않는다.
2. 결과쌍 결손(#4/#6)은 기존 Run/댓글·결과 게시 저장소를 읽기 전용으로 대조. 한쪽이 없어도 실행을 재시도하거나 성공으로 위장하지 않는다.
3. 실패/차단(#8/#9/#10/#12)은 원담당의 실제 처리·후속 이슈 확인 후 별도 정리. Core/실행기 오류를 이슈 담당자가 임의 수리하지 않는다.
4. 같은 작업의 원격 결과를 반복 검사하지 않도록 이 원장과 Close 상태를 재사용하고, 정리 결과가 충분히 축적된 뒤 신규 요청 자동 Close를 개발한다.
5. 완료 시 실제 `open/closed` 건수와 이번 `closedReadbackVerified` 건수, 진짜 미해결·보류 수를 별도 보고한다.


## 2026-11-28 추가 확인 — 최신 미해결 이슈 및 PR 분리 판정

- 조사 기준: GitHub 연결 계정의 원본 Issue/댓글, PR 검색, 최신 `main@da52580380885ea6c4ba3d68757b79cbe848ac0b` 비교. 본 전용 브랜치는 `main` 대비 `diverged`(ahead 23 / behind 3701). 본 기록 추가는 운영 소스 통합/배포가 아니다.
- [#4164](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4164): 원본 Run 45909216646 `BLOCKED/SUPERVISOR_OWNERSHIP_LOST`, 동일 요청 replay 금지. 후속 독립 [#4270](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4270) Run 46056098322는 비공개 조회로 `STATE_UNKNOWN/CNN_LOCAL_DAY_INCOMPLETE`, `local=DAY_INCOMPLETE`, `d1=NOT_CHECKED`, `api=NOT_CHECKED` 확인. 실패 단계가 달라 두 Issue 모두 OPEN 보존. 날짜별 로컬 원본/checks 정합성은 W06 소유 범위.
- [#4270](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4270): 별도 UI 1D 검증 및 #4288 소스 main 병합이 기록돼 있으나, V3 단일 B 효과의 승인/운영 설치/신규 동일 관측 SQLite→D1→API/UI 종단은 미확인. 기존 결과쌍 및 이전 실패를 소급 성공으로 취급하지 않는다. OPEN 보존.
- [#4117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117): 원본 Run 45899164961의 `RESULT_PAIR_REF_CONFLICT_UNTOUCHED`, 공개 JSON/TXT 0/2 유지. #4285의 추가 부정 회귀 17/17 PASS·main 병합, 테스트용 #4286 closed/unmerged는 기존 댓글에 증거가 있다. 소스 회귀 완료와 원본 요청 결과 완료를 분리하여 #4117 OPEN 보존.
- [#4156](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4156): 과거 Supervisor/Watchdog 회복 증거와 별도로 Public B 설치 및 추가 read-only 감사의 실제 결과는 미확인. 기능 종단 완료로 종료하지 않는다.
- [#4276](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4276): Public B 소스 Draft/미병합 및 고정 checkout `4d3fe664...`의 `main` 조상 조건 불충족. PR 본문에 #4283/#4287 사용자 승인 및 main 병합 정정 기록 있음. 이슈 담당자가 실행 SHA를 임의 재핀하거나 운영 B 발행·Windows 설치를 수행하지 않는다. 해당 소스 담당자의 정규 pin/검증 후 별도 인증·설치가 필요하다.
- 이번 회차 신규 Issue Close 0, PR merge 0, PC 요청·실행 0. 이전 207건 누적 직접 종료 실적은 과거 원장 기록이며 이번 회차 실적에 가산하지 않는다. 전체 Open/Closed 현행 총수는 이 제한 조회만으로 산정하지 않는다.


## 2026-11-28 후속 배치 — 최근 운영 Open 6건 원본 판정

- 본 배치는 진행 원장의 직전 2026-11-28 기록 후 별도의 원본 Issue + 전 페이지 댓글 재조회에 의한 상태 판정. `main`·운영 Runtime·결과 증거를 새로 생성하지 않았음.
- [#4159](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4159): Run 45908087228 결과 JSON/TXT 2/2 확인 댓글이 있으나 `STATE_UNKNOWN/STANDBY_WMI_EXECUTABLE_PATH_UNVERIFIED`. 현재 Controller 프로세스 출처 미확인 범위를 남김. **OPEN 유지**.
- [#4140](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4140): Run 45902843072 결과쌍 확인 댓글 존재, `STATE_UNKNOWN/WATCHDOG_R6_NATURAL_RESTART_PENDING`. 읽기 완료와 Watchdog 정상 완료 구분. **OPEN 유지**.
- [#4110](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4110): Run 45898382780 `STATE_UNKNOWN/R6_D1_QUERY_FAILED`, result `d1StoredAt=null`, `matchedToLocal=false`. D1 결과가 실제 정상인 것으로 닫지 않음. **OPEN 유지**.
- [#4082](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4082): CNN 기능의 후속 V2/V3 source 후보·CI·UI 증거는 많지만 신규 B 실제 설치/동일 관측 종단 `0/1`. 관련 #4270 후속과 결과 분리. **OPEN 유지**.
- [#4078](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4078): 승인된 read-only #4105에서 원본 요청이 S6 pause window 내 접수, `replayLedgerStatus=NOT_RECORDED`, `executionEstablished=false`; 원본 Workflow Run 및 결과 없음. **OPEN 유지**, 중복 replay 금지.
- [#3767](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3767): 과거 `STANDBY_WMI_EXECUTABLE_PATH_UNVERIFIED`와 이후 R5 소스/설치/READY 증거가 각각 확정됐으나 원래 독립 probe나 실제 S6 승격 검증 아님. 대표 추적 **OPEN 유지**.
- 이번 검토 대상 6/6 현재 Open; 완료/종료 조건을 충족하는 신규 단회 요청 **0건**. 신규 Close 0, PR merge 0, PC 재실행 0. 제한 검색으로 저장소 전체 Open 총수 확정하지 않음. 종료 누적 실적 207건은 기존 역사 기록 그대로.
- 다음: 새로 종료 가능한 후보는 `is:open`만 일괄 검색해 추정하지 말고 원본 requestId별 실제 결과쌍/Run/원장에 기반하여 확인. 위 운영 미해결은 원담당의 실제 수정/인증 이후 재판정.


## 2026-11-28 단회 실행·인계 후속 판정 — Writer/Watchdog/Backlog

- 원본 Issue와 댓글 전체를 기준으로 최신 생성 이슈의 유일한 검증용 [PR #4286](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4286)은 이미 `closed`; 재종료하지 않는다. 동일 소스 [#4285](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4285)는 이전 병합 증거를 재사용한다.
- [#4135](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135): Writer B 결과쌍 2/2, `WRITER_B_PREFLIGHT_STOP/WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED`, 167/167 ACTIVE/READY 0. 설치 자체는 하지 않았으므로 Open.
- [#4131](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4131): Watchdog B Run 45901271597 `STAGED/WATCHDOG_B_APPROVED_SOURCE_STAGED_AWAITING_NATURAL_RESTART`; 두 파일 staged와 실제 R6 활성화 구별. Open.
- [#4122](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4122): Watchdog 원본 B `BLOCKED/WATCHDOG_B_APPROVED_CONTROLLER_SHA_DRIFT`, writes 0. 후속 다른 승인 대상과 원본 효과 혼합 금지. Open.
- [#4055](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4055): Writer B `WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP`; 승인 4파일 후보와 두 개 실제 import closure 경로 불일치. Open.
- [#4068](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4068): 뒤이은 Writer B `WRITER_B_CORE_NATURAL_DRAIN_TIMEOUT_STOP`; #4055와 원인 다른 소진 요청. Open.
- [#4079](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4079), [#4075](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4075), [#4061](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4061): 각 agent-handoff 진단은 `VERIFIED_CANDIDATE_ONLY` 또는 `INSUFFICIENT_EVIDENCE`이며 원본 PC 작업 완료·타 대화 수신·운영 적용 증거가 없음. 원본 #4078/#4068/#4055의 미해결 결과와 연결 유지하고 인계 자동 종결하지 않음.
- [#3947](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3947), [#4069](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4069): Supervisor/Runner 별도 회복 readback은 존재하나 원래 S6 `RECOVERY_REQUIRED`의 Watchdog promotion·backlog reconciliation 성공은 미입증. Open.
- 이 배치 신규 종료/병합 0; 독립 운영 효과/재실행 0. 단순 과거 성공, 후속 소스 CI, stage 또는 요약 bot 댓글만으로 원본 실패 단회 요청을 완료로 바꾸지 않는다.


## 2026-11-28 최신 정정 — #4276 소스 병합 확인 및 Open 범위 재판정

- 이전 2026-11-28 기록의 **#4276 Draft/미병합 및 Public checkout ancestry 차단은 당시 관측**이다. 현재 원본 PR 댓글 [#7227708327](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4276#issuecomment-7227708327)과 GitHub commit compare를 대조한 결과, PR #4276은 원본 HEAD `d4e7b7130a558a380ae0be80bc8a20fc8031a86f`가 merge commit `da52580380885ea6c4ba3d68757b79cbe848ac0b`로 **main 병합 완료**. Public checkout `4d3fe664a90f2e8c3dea885559b1ec263df66a24` → main 비교는 `ahead 46 / behind 0`로 조상 조건 충족. 해당 이전 차단 항목을 현재 미해결로 반복 보고하지 않는다.
- **남은 단계는 별개:** 승인·설치 V2 Windows 정책 및 실제 7파일/설치 SHA·baseline CAS·lease·백업/복구, 단일 B 효과와 workflow ID/blob 연결, 실제 Public B 발행/수신 JSON/TXT readback은 **미완료**. 소스 병합과 운영 적용 성공을 혼동하지 않는다.
- 현재 GitHub `is:issue is:open` 검색 반환 24건, `is:pr is:open` 검색 반환 2건: [#4229](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4229) orphan-six 회복 Draft HOLD, [#4152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152) Controller B 정책 Draft HOLD. 두 후보는 현재 보류 지시/운영 조건을 해제하지 않고 Open 유지.
- 기존 최근 운영 단회 #4270/#4164/#4159/#4156/#4140/#4135/#4131/#4122/#4117/#4110/#4082/#4078/#4069/#4068/#4055/#3947/#3767은 앞 절의 정확한 개별 완료조건을 충족하지 않아 임의 종료하지 않았다. #4079/#4075/#4061 인계 기록과 #2427/#2426/#1743/#68 장기 원장도 목적상 Open 유지.
- 이번 배치 신규 Issue close **0건**, PR merge **0건**(기존 #4276 병합은 다른 담당자가 앞서 완료), 운영 파일 변경 **0건**. 기존 직접 종료 누적 207건 기록 보존. 후속은 새로운 원본 결과가 생긴 각 문제에서 필요한 정확 한 범위만 갱신한다.


## 2026-11-28 브랜치 권한 실측 및 최신 운영 대상 정정

- **권한/소속:** 역할 정본 `AGENTS.md`에 이슈 담당자 소속이 `zgmini-pc-control / codex/issues-lifecycle-manager-20261118`로 지정돼 있다. GitHub 연결에서 브랜치가 실제 존재함을 조회했고, 이 원장 파일을 기존 blob CAS로 갱신하는 방식으로 **해당 브랜치 파일 쓰기 권한만** 검증한다. 이 사실은 `main` 보호 우회, PR 병합 승인, B/C 운영 효과 승인 또는 PC 파일 접근 권한을 뜻하지 않는다.
- **main 대비 분기:** 조회 기준 `main@54491e25856c603b993fc3ea3bc5ad868dad2dee`; 이 담당 루트 브랜치는 `diverged`, ahead 27 / behind 3750. 다수 기존 고유 변경이 있으므로 `reset/force/rebase`로 소거하지 않고 대상별 최신 전용 브랜치와 PR을 유지한다.
- **PR #4312:** 실제 작업 전용 브랜치 `codex/issues-lifecycle-manager-20261128-s6-4078-plan`의 최신 HEAD `d90647a13766cc04ddd6be0bb66f27e616e73fe5`, 현재 main 대비 ahead 37 / behind 0. [정확 HEAD Actions #46085067931](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46085067931) hosted `public-source-only` SUCCESS, 43/43 PASS; Windows `source-only` SKIPPED. PR은 Draft/HOLD, #4078 원본 실제 backlog replay/PC JSON-TXT 영수증 없음.
- **#4078 승인 실측:** 기존 `approvals/controller-s6/1fceeba061f7f8731811220b27cac245bd91d44e87d68935cd8475117f094141.json` 승인 효과는 `EXACT_ONE_SUPERVISOR_TREE_STOP_WITH_WATCHDOG_AUTO_PROMOTION`뿐. 새 `S6_4078_BACKLOG_ONLY_REPLAY`는 별도 정확 승인과 독립 Owner 운영 포트 미확보. 원본 #4069 RECOVERY_REQUIRED 및 #4078 OPEN 보존. [원본 이슈 판정](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4078#issuecomment-7230518770).
- **#4135 Writer B:** 원본 Run 45901622751 `WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED` (167/167 ACTIVE), 설치 전 중단. 소스 수정 PR #4314, #4315는 이미 main 병합돼 있어 중복 수정하지 않는다. 공개 저장소에서 기존 private-only B 실행 계약이 활성화되지 않고, 원본 4파일 manifest의 Runtime 효과와 최신 기능 승인/공급자 계약도 별도로 대조해야 한다. 운영 설치는 NOT DONE, 원본 요청 재실행 없음.
- **#3767:** #4156의 후속 운영 정상 감사(83/83 파일 CAS, Standby 2/2 READY)와 독립 WMI 승격 분류 검증은 다른 범위다. [대표 추적 정합 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3767#issuecomment-7230529772) 유지, 원래 #3767 R3 실패를 PASS로 소급하지 않음.
- **완료 판정:** 이 항목은 역할·브랜치·원장 정합 및 GitHub 파일 쓰기 권한의 확인이다. 신규 원본 Issue 종결/PR 병합/Windows 설치·재발행/DB·D1 변경은 0. 다음 필수 행동은 승인된 기존 실제 효과가 있는 독립 Issue를 우선 처리하고, #4078은 정확 효과 승인·운영 포트 확보 후에만 이어간다.


## 2026-11-28 #4312 최신 소스 회귀 및 운영 경계

- 이슈 담당 전용 PR [#4312](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4312)의 최신 관측 HEAD는 `404c8de4a5c6e6e1297765007973b37b29e4634c`, `main@54491e25856c603b993fc3ea3bc5ad868dad2dee` 대비 `ahead 42 / behind 0`. PR 변경 범위는 고정 S6 source/test 7파일이며 Draft/HOLD다. 동일 브랜치를 기초 없이 다시 합치거나 영구 담당 브랜치의 과거 28개 커밋을 재작성하지 않는다.
- 기존 #4078 source-only 실패 입력 결함 수정: `original.labels` 비배열/원소 null은 예외 대신 `BLOCKED/BACKLOG_4078_ORIGINAL_CAS_FAILED`로 처리. 테스트 진입점을 `tests/maintenance-agent.test.mjs`에 연결해 부정 케이스 실제 실행. 정확 HEAD 이전 [Actions #46085503666](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46085503666) hosted SUCCESS, 관련 통합 그룹 155/155 PASS.
- 최신 #4078 read-only adapter에서 승인·Supervisor owner 파일의 부모 디렉터리 심볼릭 링크 우회를 차단하도록 동일 `safeDir` 검사를 연결. [Actions #46085704726](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46085704726) 정확 HEAD `completed/success`; 운영이 아닌 GitHub hosted `public-source-only` Job #140794671042에서 신규 경로 부정 시험 **2/2 PASS**, 관련 통합 테스트 그룹 **157/157 PASS, fail 0**. Windows `source-only`는 SKIPPED.
- 승인 정본 #4069은 `EXACT_ONE_SUPERVISOR_TREE_STOP_WITH_WATCHDOG_AUTO_PROMOTION` 단회 stop만 승인. #4078 `S6_4078_BACKLOG_ONLY_REPLAY` 운영 효과·독립 Windows B/C Owner 포트의 별도 승인 및 원본 원장/lease CAS 입증 없음. #4313 현행 다른 A PASS는 원본 #4078 역사적 replay 영수증이 아님. #4078 OPEN/PR Draft 유지, 기존 원본 S6 재발행·Workflow/Task/Runner/DB/D1 변경·원본 Issue 부당 종결 0.
- 이 기록은 이미 완료된 GitHub source-only 검증의 이슈 담당 원장 정합화다. 추가 진단/새 gate/중복 CI를 완료 조건으로 만들지 않고, 새로운 정확 승인과 정규 운영 권한이 생길 때에만 해당 운영 단계에 진입한다.


## 2026-11-28 #4135 현행 R2 Core 중복 overlay 정합성

- 현행 기능 저장소 `ansqhd5774-Choi/zgmini/main@c2b61c1f3317ca71e8aff28179b43f0fd4d7a1c7`의 `scripts/pc-writer/local-cycle.mjs` Git blob `fbe255234059d8bdc49d4fc56abb4dfea9450442`를 #4135 승인 4파일 manifest와 직접 비교했다. 승인 후보의 두 번째 삽입 anchor `// Paid US full-market R2 reuses the same Core lock and previously` 앞에 현행 main의 기존 `US_BREADTH_PAID_R2_BACKFILL` 블록이 이미 존재하고 `planStoredPaidUsR2Backfill` 및 `collectPaidDaily`를 호출한다. 기존 승인 overlay를 이 main에 무검증 적용하면 유사 backfill 블록을 중복 삽입할 수 있는 **정적 구조 차이**가 있다.
- 별도 현재 MarketParquet 제외 지침 및 등록된 승인·CAS를 우선한다. 과거 #4135는 167/167 ACTIVE로 실제 overlay 시작 전 중단돼 이 **중복 실행이 운영에서 발생했다는 증거는 아니다**. 원본 요청 재실행·옛 manifest 재적용 없이 [#4135 직접 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7230648044)에 정확 소스 비교와 해결 범위를 남김.
- #4312 PR은 최신 source CI 검증 완료 후 Draft/HOLD를 보존하며 별도 운영 승인 부재 상태가 변하지 않았다. 이 회차 신규 병합·Issue 종료·PC 실행/원자료 공급자/DB·D1 변경 0.


## 2026-11-28 #4135 Writer B 원본·후보 분리 검증 및 중복 위험 판정 정정

- 이전 절의 현행 `zgmini/main` R2 backfill 존재 관측은 맞지만 이를 근거로 **정규 Writer B가 그 파일에 삽입을 중복 수행한다고 판단한 설명은 정정한다.** `writer-b/windows-adapter.mjs::readCandidate`는 승인 후보 checkout과 **PC 원본 바이트**를 각각 읽으며 `materializeApprovedWriterFile`은 운영 원본에만 `insertions`를 적용한다. 현재 기능 `main` 후보 파일에 직접 삽입하는 코드가 아니다.
- `writer-b/insert-only-patch.mjs`의 필수 3중 고정 검증: `candidateSha256`→`beforeSha256`→`afterSha256`; 각각 `WRITER_B_INSERT_CANDIDATE_DRIFT_STOP`·`WRITER_B_INSERT_PREIMAGE_DRIFT_STOP`·`WRITER_B_INSERT_AFTER_SHA_STOP`으로 거부한다. `writer-b/insert-b-mode.test.mjs`에 3개 부정 fixture 존재. 기존 실제 운영 PC 원본이 승인 해시와 달라졌다면 정규 경로는 설치 전 차단한다. 현재 소스에서 실제 중복 설치 결함은 입증되지 않았다.
- 승인 manifest의 후보 `f7ea89305df8471ffb1827d974fc2e0c223d0b09` `local-cycle.mjs`는 현행 `zgmini/main`과 동일 Git blob `fbe255234059d8bdc49d4fc56abb4dfea9450442`이며, `paidCurrentResult`가 있지만 승인 삽입문 `paidR2DailyStart`는 없다. 후보 파일을 PC 승인 원본이나 설치 영수증으로 혼동하지 않는다.
- 실제 후속은 **MarketParquet 제외 지시와 별개 승인 효과 불일치, private-only Writer B 실행 조건, 인증된 PC Owner/원본 CAS/자연유휴 검증**이다. 원본 #4135의 설치 전 STOP 및 167/167 ACTIVE 원장을 유지하고 작업 완료를 소급하지 않는다. [#4135 정정 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7230667044). 승인 변경·신규 B/운영 설치·원장·DB·D1 변경 0.


## 2026-11-28 #4068 구형 실행 대체 종결 및 최신 Open 집계

- GitHub 연결 계정 권한 `admin` 확인. 역할 정본 §5-1의 사용자 승인된 B급 변경/독립 Windows Owner 인증 업무 권한은 유지하되 실제 PC 인증·효과별 승인과 구분한다. 담당 브랜치 `main@4fe6fc0705be0802b1674cb2cd8bec89f18f0b6d` 대비 ahead 33 / behind 3751 (쓰기 전 관측), 이력 재작성 없음.
- [#4068](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4068) Run 45880411492 원격 JSON/TXT 2/2에서 동일 requestId, `WRITER_B_INSTALL_STOP_RESTORED / WRITER_B_CORE_NATURAL_DRAIN_TIMEOUT_STOP`, `ORIGINAL_VERIFIED`, sourceSha=null, `READ_ONLY_RECONCILE_NO_REEXECUTE` 직접 대조. 후속 #4135로 대체된 소진 구형 실행만 [종결 근거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4068#issuecomment-7230885990)를 남기고 `closed/not_planned` 처리 및 재조회 확인. 기능 설치 성공 아님. MarketParquet 제외 지시 보존.
- [PR #4312](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4312) 실제 merged=true, HEAD `404c8de4a5c6e6e1297765007973b37b29e4634c`, merge `4fe6fc0705be0802b1674cb2cd8bec89f18f0b6d` 직접 조회. #4078 closed/completed 상태이나 마지막 원본 댓글은 `SOURCE_MERGED / OPERATING_REPLAY_NOT_EXECUTED`로 기록, 실제 backlog 재발행 성공 증거로 간주하지 않는다. 현재 source 병합을 다시 수행하지 않음.
- 검색 `is:open` 반환 8→7건(신규 close 1건), Open PR 0. 실제 미해결 3건: #4135 대체 공급자 적법 입력/새 명세/설치, #4069 원래 S6 RECOVERY_REQUIRED·최신 로컬 원장 정합, #3767 실제 승격 WMI 분류 미확인. 영속 원장 #68/#1743/#2426/#2427 유지. 다음은 기존 정상 읽기 경로에서 #4069/#3767의 정확한 로컬 증거 확보, #4135는 대체 입력이 확인될 경우 정확 B 명세와 정규 적용. #4313 공개 SUMMARY_ONLY 결과로 로컬 원장 성공을 추정하지 않는다.
- 이번 신규 PR 병합 0, 원본 재실행/신규 PC 작업/Windows/DB/D1/공급자 변경 0. 기존 완료 증거 보존.


## 2026-11-28 #4078 원본 완료 상태 정정 및 직접 읽기 경계

- [#4078 정정 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4078#issuecomment-7230923109): `closed/completed`는 마지막 `SOURCE_MERGED / OPERATING_REPLAY_NOT_EXECUTED` 및 #4105 `NOT_RECORDED / executionEstablished=false`와 상충. #4312 병합 소스 `inspectS64078BacklogOnly`는 원본 `state==='open'`을 요구. 이슈 추적 상태만 `open/reopened`로 정정 후 원격 재조회. 본문·라벨·requestId 불변. pc-job workflow는 opened/labeled만 수신하므로 reopen은 실행 요청 아님. PR 병합 보존.
- 직접 기술 차단: 운영 저장소와 기능 저장소 모두 public; 기존 S6 journal/WMI process inventory Workflow는 private 전용. 설치 증거 SHA `d3764580fdb08ecddd5f9b1064051eec30f90492`의 `config/operations.json`에 해당 S6/WMI 직접 연산 없음. `controller/common.mjs::publicPcReportProjection`은 status와 고정 redacted code만 내보내며 로컬 원장 상세는 전송하지 않음. 기존 #4313 같은 공개 A 재실행은 필요한 증거를 회수하지 못함. 실제 Windows Owner/승인된 비공개 결과 회수 경로 확보가 남음. 보호조건 변경 없음.
- 신규 reopen 1건, 신규 close/merge/PC 요청/운영 변경 0. 현재 검색 Open 8건(영속 원장 4건), Open PR 0건. #4069/#4078/#3767 운영 증거와 #4135 대체 데이터 입력을 각각 분리.


## 2026-11-28 #3767 WMI 분리 관측 source 병합

- PR #4317, 정확 HEAD `eb9b4e3cd8d2ec8f5148523f18e44c581a5e448b`, 기존 Watchdog classifier 재사용, R3 원본 상태 유지, 동일 표본 JSON/TXT 고정 분류값 기록 및 직접 서비스 PID 관측 일치. 2파일만 변경. [Actions 46088307092](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46088307092) public-source-only SUCCESS, 통합 158/158 PASS, Windows skipped. squash `7d31c585a8805e686104ac4c3e2f459ce8a130cb`, 2파일 blob readback. #3767 OPEN: 실제 운영 승격 WMI 분류·계보 미확인, 기존 private 전용 Workflow/공개 summary-only 경계 유지. 신규 PR 병합 1건, PC/설치/DB/D1/Runner 변경 0. #4069/#4078/#4135는 별도 미완료.


## 2026-11-28 독립 Owner S6/WMI 로컬 읽기 경로 통합

- [PR #4319](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4319) HEAD `1b25baf12c77925549f3ab3d4013f5bd4e090063`, [Actions 46088894859](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46088894859) public-source-only SUCCESS, 통합 159/159 PASS, Windows skipped. squash main `a879f8e81049cefce9a3733d0b88544923501c57`, 2파일 blob readback. `tools/s6-local-owner-readonly.mjs`는 기존 local S6 bytes/Watchdog WMI scanner 재사용, GH Owner/Windows OPERATOR ancestry/main source byte pin, 로컬 고정 enum·boolean만 출력. 운영 쓰기/공개 raw 원장/POST/lease/설치/재발행 0. 실제 PC 실행 전임.
- 병행 [PR #4318](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4318) main `edf29d1fe748fb542b30f4096c63d81d1c016447` #4069 Public A 등록 확인. 설치 후보 `66b8a66c...`는 별도 정확 운영 승인/설치/사후 pin 미확보, 기존 설치 증거 `d3764580...` 재사용. 새 A와 독립 로컬 상세 관측의 목적 분리, 중복 설치 금지.
- [#4078 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4078#issuecomment-7231108657). #4069 동시 종결 상태 closed/completed는 마지막 원본 댓글 `7231087788`의 설치 미완료·원본 성공 미입증과 상충. 원본 B의 polling/claim 때문에 성공 판정 또는 자동 재접수 없이 상태 불일치 보존. #4078/#3767 OPEN. #4135 독립 미해결. 다음은 기존 정상 checkout/독립 Windows Owner local-only entry 1회 관측, 실제 로컬 결과 기반 정합 및 정규 A 설치와 중복되지 않는 조치. 새로운 원본 S6 실행 금지.


## 2026-11-28 09:38 KST — R4 후속 종결 근거 및 #4319 CI 정합

- #4166/#4167은 각각 [폐기 종결 근거 #7226364996](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4166#issuecomment-7226364996), [#7226363511](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4167#issuecomment-7226363511)에 따라 closed/not_planned. 동일 실패 HEAD 72f3e640276bcf1a6998dcf62a817ba52e84fd05의 PR #4162 미병합 폐기이며 원본 CI FAIL 보존. 이전 파일 404를 해결되지 않은 main 결함으로 해석하지 않고 후보를 재생성하지 않음.
- #4319 merged=true, 정확 PR HEAD 1b25baf12c77925549f3ab3d4013f5bd4e090063, main 병합 a879f8e81049cefce9a3733d0b88544923501c57. [Run 46088894859](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46088894859) public-source-only Job 140804892734 원본 로그에서 신규 S6 local readback 회귀 ok 159 및 159/159 PASS, fail 0 확인. Windows source-only SKIPPED, C996/Secret Scan 해당 PR 실행도 SKIPPED. 고정 독립 Windows Owner 읽기 전용 source 통합이며 실제 PC 실행/역사적 승격/설치/재발행 증거 아님.
- #4069 원본 GitHub state=closed/completed(00:36:41 UTC), 최신 #7231087788은 신규 3파일 selective 후보 66b8a66c6112441576917e0ac9fbe4d39cbd5eea의 설치 미완료 및 OPEN이라는 설명과 상충. 원래 RECOVERY_REQUIRED 및 별도 6 Runner 복구 기록 보존, 현재 closed를 원래 S6 성공으로 집계하지 않음. 원본 상태는 추가 완료 근거/기존 담당의 종결 범위를 확인하기 전 임의 재변경하지 않음.
- #4078 open/reopened: #4312 source 병합 유지, backlog replay 효과 승인·독립 인증 포트 및 실제 원장 CAS/결과 미확인. #3767 open: #4317 source 병합 및 #4319 source-only 읽기 경로는 실제 승격 WMI 증거 아님. #4135 open: 비-MarketParquet 전체시장 적법 원자료·새 효과 승인/정규 설치 미확보. 원본 요청 재실행 0.
- 두 저장소 검색 반환: pc-control OPEN 7건(3개 운영 추적+4개 영속 원장), zgmini OPEN 0건; 양쪽 OPEN PR 0건. 검색 결과 범위 한정. 담당 루트 브랜치 main 대비 ahead 36/behind 3754(쓰기 전), 이력 재작성 없음. 신규 직접 소스 수정/테스트 실행/병합/종결/운영 변경 0, 타 담당 완료 증거는 신규 실적 미집계.
- 다음 실행: 기존 독립 Owner 로컬 읽기 경로 #4319의 실제 고정 소스 및 Windows 인증으로 journal/WMI 결과를 회수할 수 있는지 확인; #4069의 기존 3파일 후보 설치는 정확 승인·CI/정규 B 포트 확인 후에만 진행. #4078 별도 replay 승인 없이 POST 금지. #4135 적법 입력 확보 전 기존 공급처 재사용/재설치 금지.


## 2026-11-28 #4323 공통 S6 원장 projection 재사용

- PR #4323 HEAD `fd5bb716069432c0b75f033d239a80378e805bbf`, [Run 46089786773](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46089786773) public-source-only SUCCESS, 159/159 PASS, Windows skipped. squash `a561b739a45ec17ee887c1e7c29305d2ebc00343`, main source blob 일치. 기존 local projection의 legacy window/replays 부재/상한 불일치 수정, #4318 공통 함수 재사용 및 source closure pin. 운영 변경 없음.
- 병행 #4321 승인 및 #4322 exact Owner B operator/public A successor pin 병합 확인. [#4069 원장](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4069#issuecomment-7231192690): `66b8a66c6112441576917e0ac9fbe4d39cbd5eea` 실제 설치 및 readback 미완료. 중복 설치/원본 재접수 없음. 다음은 정확 승인 독립 Owner 실행 이후 고유 #4069 A job 및 JSON/TXT 결과 대조. #4078/#3767/#4135 운영 미완료.


## 2026-11-28 #4324 및 #4326 현재 설치 계보 확인

- [PR #4324](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4324) HEAD `ce900f8a63002a0f3410aecfa44b044e476b4a03`, [Run 46090285610](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46090285610) public-source-only SUCCESS, 유지보수 회귀 159/159 PASS, fail 0. squash `adfd7f954d5289923d185b359d26d780c7b37b48` 및 두 변경 blob readback 일치. 미종료 pause의 resumedAt 누락을 명시 null과 동일하게 판정. [#4078 결과](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4078#issuecomment-7231280049). Windows source-only skipped, 원본 replay/설치/승인 변경 없음.
- 승인된 기존 selective target `66b8a66c6112441576917e0ac9fbe4d39cbd5eea`의 manifest/pin 두 blob이 승인 #4321 병합본과 현재 main에서 일치. 독립 Owner 실행기 의존 6파일도 #4322 병합본과 main 일치. updater는 이동하는 main의 파일이 아니라 고정 selective.mainSha에서 승인 bytes를 검사한다. #4324 후속 수정은 승인 target에 포함되지 않으며 이를 소급 적용하지 않는다. 기존 승인 효과는 보존, 설치·lease·실제 Owner 인증은 미확인.
- 병행 자동화 담당 [PR #4325](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4325) HEAD `8c5323bd7d68da6e2e6ac60e0b5edd16ed6f66fa`, [Run 46090349868](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46090349868) public-source-only SUCCESS. 로그에서 effect key 신규 부정 5/5, 통합 74/74 PASS. 병합 `d9114b2156f6415930dc1f5e439bd5cb613622b2` 확인. 다른 담당의 병합으로 직접 실적에 포함하지 않음.
- 신규 승인 고정 A 조회 [#4326](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4326) 생성·readback 확인. 목적은 #4321/#4322 승인 이후 현재 실제 Controller 설치 SHA 확인이며 과거 S6 실행 또는 신규 설치 명령이 아니다. requestId `pc-issues-s6-install-readback-20261128-01`. 기존 요청 결과 대기 중; 같은 ID 재발행 금지. 실제 결과에 따라 고정 #4069 A 지원 여부 판단. #4069의 closed/completed와 RECOVERY_REQUIRED 이력 불일치, #4078/#3767/#4135 미완료 유지. 원본 B 재접수·Windows 쓰기 0.

- #4326 실제 운영 결과: [Run 46090590261](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46090590261) seat3 public-approved-a SUCCESS, installed guard/allowlist/upload 성공. 원격 JSON/TXT 2/2 재조회에서 core-status PASS, actualExecutionSha=d3764580fdb08ecddd5f9b1064051eec30f90492, 요청 일치. 신규 66b8a66c 미사용 확인. [종결 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4326#issuecomment-7231323796), closed/completed. 이 조회는 현재 실제 설치 계보 확정이며 S6 복구나 신규 B 설치 완료가 아님. SUMMARY_ONLY; 독립 Owner inspect/apply와 사후 #4069 A 및 로컬 원장은 남음. 원본 B 재발행 0.


## 2026-11-28 10:04 KST — #4327 CI 후보와 #4069 실제 실행 권한 분리

- 두 저장소 실제 Open PR collection 0건씩, pc-control Open Issue 7건(운영 #4135/#4078/#3767 3건, 영속 #68/#1743/#2426/#2427 4건), zgmini 검색 Open Issue 0건. #4069 closed/completed이나 원본 #7231330159의 설치 미완료 및 #4326 d3764580 실제 실행과 구분; 임의 reopen 및 재접수 없음.
- 병행 PR [#4327](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4327), exact HEAD 3127dcf0fbc095bd7bc9cc55cdd6601abe4deeb6, squash 7c9736b7e018fc9ba5226463384d4546108215c5, main 3/3 blob 일치. [Run 46091102308](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091102308) attempt 1 hosted public-source-only Job 140811931943 SUCCESS, 원본 로그 관련 94/94 PASS, fail 0; Windows source-only skipped. 다른 담당 병합이며 직접 실적 미집계.
- 새 public-native-a-candidate는 승인/설치 영수증/정확 Run·Job·workflow bytes만 확인하고 허용 operation도 runner-smoke/core-status 한정. 반환 CANDIDATE_ONLY, canPublish/canExecute/canInstall/selfHostedAuthorized 모두 false. 기존 native receiver private-only. #4327을 #4069 신규 A 활성화나 B 설치 승인/실행으로 해석하지 않음.
- 현행 main의 정확 신규 B operator는 tools/controller-s6-4069-public-b-operator-once.mjs, TARGET=66b8a66c6112441576917e0ac9fbe4d39cbd5eea. 실제 코드에서 GITHUB_ACTIONS/RUNNER_NAME/GITHUB_RUN_ID 존재 시 거부 및 verifyRecoveryOperator 요구 확인. 기존 tools/s6-local-owner-readonly.mjs도 같은 독립 Windows 조건을 요구. Workflow 추가/환경변수 제거로 인증을 우회하지 않음. #4326의 유효 설치 계보 재사용; 현재 독립 인증 Windows 실행 수단 미확보로 inspect/apply 및 로컬 결과 미실행.
- 다음: 실제 독립 Owner 경로에서 현재 main 검토 바이트 일치 확인 후 기존 local read 및 exact successor operator inspect, PASS일 때 승인된 apply 단회, 새 고정 A 결과/설치 SHA 대조. #4078 별도 replay 효과 승인과 원장 CAS, #3767 실제 승격 WMI, #4135 대체 적법 입력은 독립 미완료. 이번 직접 신규 PR/Issue 종결/운영 쓰기/재실행 0건.


## 2026-11-28 — #4329 S6 로컬 조회 실패 분류 보존

- 직접 수정 [PR #4329](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4329) HEAD 6798e557ebe1784b0984b8d932a55bf8c98b6517: 기존 독립 로컬 reader가 원본 claim/승인/CAS/교차 snapshot 거부 이유를 STATE_UNKNOWN으로 일괄 손실하는 결함. 고정 adapter 코드 8종과 projection 실패 분류만 보존. 기존 STATE_UNKNOWN·null 증거·원본 비공개·운영 효과 차단 불변. 2파일 변경, 신규 assertion 추가.
- [Actions 46091793542](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091793542) exact HEAD, attempt 1, public-source-only Job 140814156935 SUCCESS, 원본 로그 유지보수 통합 159/159 PASS, fail 0, Windows source-only skipped. 병행 #4328은 다른 담당의 Public Writer B 후보 source-only 병합으로, 실제 실행 권한 아님. #4329 squash 9f21b5e2987e144c5d9b081ec6682d9613111389, 정확 2파일 HEAD/merge/main blob 2/2 일치. [#4078 원본 회신](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4078#issuecomment-7231492288).
- 승인된 #4069 selective Controller target 66b8a66c 불변. 독립 Owner 인증 Windows 실행 수단은 여전히 미확보이며, #4078 실제 원장/재발행, #3767 승격 WMI, #4135 적법 비-MarketParquet 원자료 미확보. 기존 R17 IEX reader는 SP500 잠정치, source inventory는 고정 DB 메타데이터이며 현재 공개 A 출력은 SUMMARY_ONLY이므로 R2 전체시장 251일 원자료/권리를 입증하지 못함. 신규 Windows/DB/D1/공급자 작업/원본 재실행 0. 직접 PR 병합 1건, Issue 종결 0건. 다음은 독립 Owner 실제 읽기 및 승인 설치/사후 A 검증.


## 2026-11-28 — 독립 Windows 실제 로컬 관측 및 설치 사전검사 반영

- 신규 실제 증거 [#4069 사용자 Windows 실행 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4069#issuecomment-7231511752): checkout clean, HEAD 9f21b5e2987e144c5d9b081ec6682d9613111389, 실제 2026-11-28T01:12:45.264Z 독립 Owner local read READ_ONLY_OBSERVED. RECOVERY_REQUIRED / WATCHDOG_RELEASE_OUTCOME_UNVERIFIED, leaseReleaseAcknowledged=true, originalOwnerMatchesCurrent=false, pauseWindowContainsIssueOpenedAt=true, NOT_RECORDED. 현재 WMI ACTIVE_RUNNER_PROCESS, installedSourceMatch=true, historicalPromotionVerified=false, liveWatchdogExecutionVerified=false. 기존 MODULE_NOT_FOUND 해소 및 실제 조회 완료. 직접 화면은 본 대화가 아닌 사용자 실행 원장으로 확인; 재실행 없음.
- [독립 Owner inspect 실제 PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4069#issuecomment-7231523637): PUBLIC_B_OPERATOR_PREFLIGHT_READY_ONLY, target 66b8a66c6112441576917e0ac9fbe4d39cbd5eea, operationalWrites=0, issueCreated=false, installed=false. 총괄 원본 3/5 (조회/정합/사전검사) 완료. 다음은 explicit interactive apply 단회 및 실제 설치/사후 readback; 본 대화의 GitHub 도구는 독립 Windows 실행 불가, Actions origin 거부 우회 금지. 기존 승인/target 불변.
- #4078 [원본 관측 갱신](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4078#issuecomment-7231532624), #3767 [원본 관측 갱신](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3767#issuecomment-7231532987). #4078 별도 replay 효과 및 open-state CAS/현재 Owner·lease/중복검사, #3767 실제 과거 승격 증거는 여전히 미완료. #4069 closed/completed와 과거 실패 불일치 보존, 원본 B reopen/replay 금지. #4135 별도 적법 입력 미확보. 신규 직접 PR/종결/Windows/DB/D1 쓰기 0, 기존 원본 댓글 2건 및 원장 갱신. #4329까지 main 9f21b5e2, 양 저장소 Open PR 0, pc-control Open Issue 7(영속 4), app Open Issue 0 관측.


## 2026-11-28 — #4069 후속 실제 설치 및 고정 A 검증 5/5

- #4330 사용자 독립 Owner 실제 설치 PASS/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED, 2026-11-28T01:20:33.243Z, actualInstalledSha 66b8a66c6112441576917e0ac9fbe4d39cbd5eea, 보호/Runner/postSource/workflow true. 원본 [#4069 결과](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4069#issuecomment-7231621493). #4331 Run 46092550651 seat2 core-status PASS, #4332 Run 46092679070 seat3 controller-s6-4069-journal-readonly PASS, 두 public-approved-a Job success 및 JSON/TXT 4/4 직접 재조회로 동일 실제 실행 SHA와 요청/operation 일치. SUMMARY_ONLY, 원시 원장/설치 해시 원격 회수 아님. 후속 5/5 완료; 이전 설치 미완료 정정. 과거 S6 성공 및 무인 B 자동 실행 미입증. 기존 완료 요청 재실행 없음.
- [#4078 후속 정합 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4078#issuecomment-7231643750). 정확 replay 승인/독립 9개 포트, 원본 #4069 open-state CAS(실제 closed), 현재 Owner/lease/중복 확인 미해결. 코드 검색에서 효과 이름은 transaction 및 fixture만 확인. 원래 A는 2시점 유휴 후보일 뿐 release 승인 아님. 과거 시간창 재현 불가. #3767 현재 WMI 실측 완료, 과거 승격 미입증. #4135 적법 비-MarketParquet 원자료 미확보. 두 저장소 PR 0, 제어 Issue 7(영속 4), 직접 신규 병합/종결/운영 변경 0. 다음은 #4078 별도 효과 승인/정규 포트와 CAS 상태 해결, 독립 #4135 적법 입력 확보. #4069 후속 설치 재실행 금지.


## 2026-11-28 — #4333 실제 운영 감사 A 종결 및 #4078 효과 구분

- [#4333](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4333) 신규 Open 단회 A 확인, 원본 owner/pc-job/requestId 일치. [Run 46092941676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46092941676) completed/success, public-approved-a Job 140817784680 success, seat2 JSON/TXT 2/2 직접 readback: controller-operating-audit-readonly PASS, actualExecutionSha 66b8a66c6112441576917e0ac9fbe4d39cbd5eea. SUMMARY_ONLY, 파일별 inventory/과거 승격/공유 자원 release 승인 아님. [직접 종료 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4333#issuecomment-7231657739), closed/completed 직접 변경 및 원격 재조회 확인. 기존 실행 재발행 0.
- #4079 원본 인계 종료 not_planned의 이유는 중복 인계 제거이며 원본 #4078 취소 승인이 아님. #4313/Run 46080544017에서 이미 동일 A 연산의 현재 관측이 PASS로 완료된 사실을 재사용; 과거 시간창과 원본 requestId 실행은 복원하지 못함. #4068 소진 구형 B는 not_planned로 종결됐으나 #4135 대체 적법 입력/효과 미완료. #4078은 별도 exact replay 승인/포트/CAS 없이는 기존 ledger 재발행 금지, 동일 A 재요청도 불필요. 원본 미입증 유지. #3767 과거 승격 미입증. 독립 운영 설치 #4069 후속 5/5 유지.
- 직접 종결 1건, 신규 PR/운영 변경/재발행 0. 다음은 #4078의 정확 역사적 backlog 복구 필요 및 승인 확인(현재 A 기능 정상과 구분), 독립 #4135 적법 입력 확인. 기존 영속 관리 원장 유지.


## 2026-11-28 — #4334 공통 Public A replay 후속 소스 후보

- [Draft PR #4334](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4334): 3파일, 공통/R6 Public A 정확 제목·등록 grade A·원본 bytes·완전 범위 조회 한계·durable POSTING·exact Issue readback·ACK 유실 단회 대조 구현. Private 기존 marker 보존. 기존 정책/Workflow/승인 변경 없음. 정확 HEAD 368e7a59f898bf36d1352eabef30832d3fd947a1 / [Run 46093484213](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46093484213) completed/success, public-source-only Job 140819512209, 원본 로그 신규 fixture ok 160 및 통합 160/160 PASS, fail 0. Public fixture success/중복/grade B/잘못된 repo/조회 한계/ACK 유실/POST 불명/잘못된 readback 확인. Windows/private source-only skipped, 실제 Runtime 및 전체 history 조회 비용 미검증. Draft 유지: update.mjs는 #4322 포함 기존 immutable operator closure의 일부이므로 후속 source pin과 현재 설치 preimage 정합화 필요. 기존 #4069 완료 효과 유지; #4078 실제 재발행 및 운영 변경 0.


## 2026-11-28 — #4334/#4335 통합 인계 후보 (NOT APPROVED / NOT INSTALLED)

- #4334 merged 313914d5ee49dd65cc7af5febc8d4463ae87119c; #4335 merged 8c6bc16fe5160ddc78608c4392ac16125187a8e5. Exact #4335 HEAD b84a6dda99c8525f9544d47ecef90b6ad8f0a843 / Run 46094030208 / Job 140821194283, 161/161 PASS, Windows skipped.
- 기존 #4263/#4299/#4307/#4330 설치 및 #4266/#4301/#4308/#4331 사후검사 PASS 확인, 4/4 승인 효과 소진. 역사 승인 재사용/재설치 금지.
- 비교 기준: 과거 설치 확인 3bed26ecabde1ac9046e000b1b32d912fa1ab53b (PR #4251/#4252). 과거 manifest의 9개 SHA-256과 해당 Git 원문 직접 산출 9/9 일치; 현재 Windows 실측 아님. 고정 target 8c6bc16fe5160ddc78608c4392ac16125187a8e5의 Git 원문 해시 산출 완료. 별도 #4336 Native A 변경과 혼합하지 않음.
- 비실행 후보이며 approved=true, 실행 가능한 승인 JSON, PC 요청을 생성하지 않는다. 현재 설치 원본과 7-file CAS, 기존 policy 및 독립 Windows 권한 검증 후 정확한 V2 효과 범위 확정. #4078 과거 replay 승인 아님.

| 파일 | 과거 비교 SHA-256 | target SHA-256 | 변경 |
|---|---|---|---|
| tools/maintenance-contract.mjs | 19bf293ab2647996fafd2a8380d463a525f2ecc9801c20de8fc437e08a9ed70a | 6ded3471eaa5c5caa661595bdce95676a665d2a30b7122474cd6a293f99b4441 | 변경 |
| tools/maintenance-apply.mjs | cf0d9c82fa25c343c0d540b6c432c3e6d090c9924474851c22c277867d841096 | cf0d9c82fa25c343c0d540b6c432c3e6d090c9924474851c22c277867d841096 | 동일 |
| tools/maintenance-agent.mjs | 7c3f6318b07844aaba68cc6f24d5bc82a45d4cde9bd5291cd3e9948778c945c2 | 219e5f2b86d615a79106fa9309ed34e34768beb5885e00c7d0cd2a358d20405e | 변경 |
| tools/maintenance-lock.mjs | d53be9486c2c86c816969cc80a3f1c97623f2ee10aae6882ae9fc7ed4dc5fecd | d53be9486c2c86c816969cc80a3f1c97623f2ee10aae6882ae9fc7ed4dc5fecd | 동일 |
| tools/update.mjs | 3a48d18dd6e58650ed351b5a54e3a91aa616d2d9bd995909ca1f3c1659594 | 3460e387f31630239bc6ddb17f3d4b63fab59a1cfc21a7221a53fb30944a4004 | 변경 |
| tools/maintenance-ancestry.vbs | 0af210b7003347a6c0ee6dcde20c1e74ecb3a8cbcfc9a9a6667702c7d794c516 | 0af210b7003347a6c0ee6dcde20c1e74ecb3a8cbcfc9a9a6667702c7d794c516 | 동일 |
| tools/source-bundle-register.mjs | af31ab1f6a159aa1d8467d2585eb16750e8a1a293f9ecfb90b85c388d8640d70 | af31ab1f6a159aa1d8467d2585eb16750e8a1a293f9ecfb90b85c388d8640d70 | 동일 |
| tools/bootstrap-maintenance.mjs | 6b8eba1982b74a344138fa856066e9eba2bad9fc8f6dcfedcc3ef56d788ff1ac | 6b8eba1982b74a344138fa856066e9eba2bad9fc8f6dcfedcc3ef56d788ff1ac | 동일 |
| tools/handoff-maintenance.mjs | 23f3709ed0387cfb0132d9546f0fd6e2f10eabfad4212a67a170d5201a4a5de0 | e58528d27aa529d8dfea4f4fe8352a644590617ba9fda66630c21fc3a70244b4 | 변경 |

운영 7파일 중 3개 변경, 인계 helper 1개 변경. 과거 기준 비교이므로 실제 설치 전 CAS 필수. 운영 효과 확대 자동 추정 금지. 운영 변경·재발행 0건.


## 2026-11-28 — #4345 복구 및 #4339 종결 후속 정합

- #4345 closed/not_planned: [원본 복구 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4345#issuecomment-7237569799) 및 [rollback receipt](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4345#issuecomment-7237515095)에서 #4352 ROLLED_BACK/INTERRUPTED_ROLLBACK_VERIFIED, 기존 66b8a66c… 유지, 보호 상태 유지, lease 보관, pc-job active 및 Runner 7 Online 확인 기록. 원본 설치 실패 보존, 재실행 금지.
- #4339 closed/completed: [종결 근거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4339#issuecomment-7237747418). 격리 호스트 ABSENT 관측은 유효하며 후속 #4356 설치와 구분. #4357 [실제 공개 A 결과](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4357#issuecomment-7237655768) JSON/TXT PASS, actualExecutionSha=15c109dcc2e64a9d2d443f50efc7fe4ce06ff807, SUMMARY_ONLY; 전체 파일 해시 원격 검증 아님.
- 두 저장소 검색 반환: pc-control OPEN 7(운영 #4135/#4078/#3767 및 영속 원장 4), zgmini OPEN 0, 양쪽 OPEN PR 0. 이전 5개 운영 추적 중 #4345/#4339 종결 확인(2/5), 직접 종결 실적 아님.
- #4078 역사적 replay는 #4334/#4335 source CI와 별개, 정확 승인/실제 원장 CAS 및 설치 증거 필요. #3767 현재 WMI ACTIVE 관측 완료, 역사적 승격 미검증; 정상 운영 강제 장애 시험 금지. #4135 적법 대체 입력 미확보. 신규 운영 변경·재발행·PR 병합 0.


## 2026-11-28 19:23 KST 이후 사용자 명시 정정 — MarketParquet 유료 사용 유지 (현재 결정)

사용자는 현재 MarketParquet를 결제하여 유료 사용 중이며 제외할 이유가 없다고 정정하고 관련 내용을 수정하라고 지시했다. 기존 2026-11-20 Complete Archive/Keep Current 재승인 및 공개 이용권 해결 기록(앱 main docs/MARKETPARQUET_REMOVAL.md)을 재사용한다. 11/16 무료 사용 중단 및 R6.1의 과거 의존성 제외 문구를 현재 승인된 유료 계약 금지로 해석한 것은 GPT 판단 오류다. 이전 #4135 댓글/원장의 '비-MarketParquet 대체 공급처·251일 신규 입력·신규 권리 확보' 필수 조건과 APPROVAL_EFFECT_CONFLICT(공급자 제외 사유)는 현재 결정으로 대체한다. 과거 실행 기록은 삭제하지 않는다.

#4135 OPEN 유지. 기존 유료 저장 원자료 251거래일 및 250개 비교 결과의 실제 충족 여부, 승인된 R2 source/유니버스/파생 공개 범위, 원본 단회 요청의 STOP 및 복구 원장, 정확한 Writer 설치 전 CAS/자연유휴/lease/백업, Public 환경의 독립 승인 실행 경로를 검증하여 실제 기능을 정상화한다. 과거 167/167 ACTIVE 및 설치 전 STOP은 유효하다. 새 공급자·추가 결제·무료 공개 경로 복원·원본 요청 무단 재실행 금지. 기존 유료 사용을 중단하거나 대체 공급처 확보를 완료조건으로 요구하지 않는다. 현재 PC의 계약/파일/데이터/게시 실측은 아직 별도 미확인. 이번 정정은 운영 변경이 아니다.

Issue 정정 댓글: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7237898271


## 2026-11-28 #4078 지원 완료 범위 및 외부 종결 상태

- 직접 #4359 Draft 해제·squash merge `e08dfc1d88245e5be1aa11f9f94032dc3f6ffcd3`, exact HEAD `52cae07435b27e7d11514547094c464288d78d64`, Run 46136611130 Job 140953226236 public-source-only SUCCESS, 미해결 리뷰 0, 병합 3파일 blob 3/3 직접 일치. Windows source-only SKIPPED. 전용 POSTING/DONE 공통 publicReplay/postingAt 계약 및 회귀 완료. #4358 기존 선행 완료 상태 수정 유지.
- #4078은 별도 Owner 종결 이벤트(2026-11-28T10:45:53Z)로 현재 closed/completed. 본 담당자가 종결하거나 실제 원본 replay를 수행한 것이 아님. 실제 원본 requestId 실행/새 독립 승인·9개 실행 포트/로컬 replay ledger DONE 증거는 회수되지 않음. #4313 별도 현재 시점 A PASS는 기존 역사적 #4078의 실행 증거가 아님. Owner의 종결을 존중해 재개·중복 실행하지 않고 역사적 미입증을 별도 보존한다.
- #3767 원본 읽기 진단은 직접 closed/not_planned로 종결 및 재조회 확인. 과거 승격 미입증 보존. #4135 유료 MarketParquet 정상화는 OPEN. #4360 별도 보안 효과를 포함하는 Draft는 실제 정확 승인/설치 readback 없는 병합·활성화 금지. 이번 운영 쓰기/원본 replay 0.



## 2026-11-28 #4135 독립 지원 — 기존 승인 Writer 후보 실제 내용 검산

- 앱 승인 후보 f7ea89305df8471ffb1827d974fc2e0c223d0b09의 4개 파일 직접 UTF-8 바이트 SHA256 재계산(표준 abc self-test 통과): local-cycle.mjs candidateSha256 365a29ccabb34cf42b4c2eee83b2c63e703d6cdf18e7eff836fc3515113e3998, marketparquet-paid-store.mjs afterSha256 40165c909392c9dd69fa5df49c2793e5361c2016a72ca6da8b0067d497e2c1c4, us-breadth-paid-r2-cycle.mjs afterSha256 6f194b20a13c21e1c458094069a3f709f4833ab5fd10fc522844581fae191ea1, us-breadth-paid-r2-stored.mjs afterSha256 be18875730948bbdcc0fca49f9de95a6c6e84022d3ba255cdb155c5ad51f7dae. 기존 승인 manifest와 4/4 일치. 앱 main c50439c8e88e9426f865ade57fa6d9b9621afe67 해당 4 Git blob도 후보와 4/4 동일. local-cycle은 insert-only candidateSha256이며 PC original/after CAS와 혼동 금지. baseHead c8ed53a3… 원격 조회 미확보는 로컬 원본 손상 증거가 아니다. 실제 PC 4 preimage, Task XML/launcher, 데이터/게시 검증 미완료.
- 기존 maintenance-contract의 ciNativeApproval은 Owner 직접 승인된 selective controller maintenance만 허용하며 maintenance-agent attachApprovedNativeBReceipt는 결과에 effect/policy hash를 부착한다. 이 함수만으로 독립 host scope/proof가 설치되지 않는다. 기존 #4356 Controller B 성공을 Writer B 승인으로 확대 금지. #4360 latest 7840608c3fb19c6fedee2b05f1edce3e923708d5, Draft=true, 관련 Run 46137519026 status=completed, conclusion=success. 기존 Paid MarketParquet과 4파일 승인 유지. 다음 필수는 실제 PC 원본과 independent policy 설치 경로·정확 승인 확인, 정규 단회 실행 및 readback. 운영 변경 0.


## 2026-11-28 KST 사용자 명시 승인 — #4135 Public Native Writer B 단회 전용

사용자 원문: "Public Native Writer B 독립 실행 정책 설치 및 활성화를 승인한다. #4135 기존 승인 4파일 단회 설치에 한정하고 CAS·lease·백업·복구 조건을 유지한다. 다른 기능의 실행 권한은 확대하지 않는다."

이 명시 승인으로 앞선 Public B 보안 효과 사용자 승인 대기는 해소된다. 실행 범위는 #4135 기존 승인 manifest approvals/writer-updates/us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json, SHA256 c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda, 기존 4파일, 단회. 원본 d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8는 소비됨/재실행 금지, 새 고유 요청은 정규 실행 명세 완성 시 한 번 발행. 기존 A/Controller B/다른 Writer B/Task/공급자/DB/D1 권한 확대 금지.

검증된 현재 소스 후보: PR #4360 HEAD 473e823cedb88f1916e5d7e2f96b977ccd949d0a, Run 46138141292 SUCCESS, source workflow id 416355595/blob a8f49337200d2e7ce902ab3ecf23d42c811fabe2, receiver blob 18f84a748eaeae8488bf7d65395955ca37a4de80, adapter blob a7c85275ca90f6bac8909937b9a009396ecb6722, publisher blob 905710e6afd59ef983572ccc94a1dc9184601376. 이는 검토 소스의 pin이며 최종 main/nativeWriterBControlSha 및 현재 installed proof의 대체가 아님. 사용자 승인을 신규 범위 재승인 대기로 되돌리지 않는다. 실제 승인 명세의 정합화/해시 완성은 담당자 책임.

실행 제약: 기존 handoff-maintenance는 Controller B 정책만 설치하며 attachApprovedNativeBReceipt는 결과에 hash만 붙임; native scope/proof를 실제 배치하는 검증된 기존 쓰기 포트가 없음. GitHub connector에 repository Actions variables 쓰기 action 없음. 기존 C급 독립 운영자 권한/ACL·실제 두 호스트의 scope/proof/receipt root preimage readback 필요. 기존 Controller B receipt C1은 별개 효과이므로 재사용 실행 금지. 임의 shell/Runner/Workflow로 이 제약 우회 금지. 승인 기록 자체를 정책 설치·실행 proof로 사용하지 않음. 현재 운영 변경 0. #4360 Draft는 실제 설치 경로/정확 pin readback까지 유지.


## 2026-11-29 — Public Controller B CI pin RCA 및 최신 PR 수명주기

- 담당 브랜치 HEAD: `9aa68cf43f85f5cde148be667c1bf1a4c8930414`. 현재 Main: `b90b4b3bc4d1d497dcdfdd6b9d1b37e1e0bd202c`. Compare는 diverged이며 담당 브랜치 58 ahead / 4,464 behind. 기존 브랜치 변경을 보존하고 이 작업에서 reset/rebase/강제 push하지 않았다. 최신 Main과 통합할 때는 해당 변경의 목적·의존성을 파일별로 대조해야 한다.
- [#4785](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4785) Run 46268142196 및 [#4786](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4786) Run 46268148615의 Windows 로그에서 동일한 `EVIDENCE_MISSING / CI_PUBLICATION_PUBLIC_GATE_UNVERIFIED`를 확인. Public B 설치 handoff manifest `e588d2f42e49d5cad734ce6137ada510387810d4`의 승인 Workflow blob pin은 `096ed86c8ce75bc5a3a71d638ea57606d6b1d820`; 실행 시점 및 최신 Main Workflow blob은 `de8959f3bca02f50da5d1459290d21410bac1f5d`. 정확한 Workflow identity mismatch가 실제 차단 조건이다. Runner 장애로 분류하지 않는다.
- #4785에 원인·증거·정규 해결 조건 및 최신 Main 재확인 결과를 댓글로 기록하고 OPEN 유지. #4786은 동일 원인임을 독립 로그로 확인한 후 원본 Run 이력을 보존한 채 duplicate로 종결. 실행 재시도·Issue 생성·PR 병합·PC 효과 요청 없음.
- [PR #4770](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4770)은 Draft 유지. 설치 정책 pin과 Workflow 변경 정합화 전 병합/활성화 금지 근거를 댓글로 연결. Public B 운영 정책·설치 권한을 변경하지 않는다.
- [PR #4784](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4784)은 별도 작업에서 Main에 병합된 사실을 재조회: merge SHA `c8f82152a9cf67e194d7f741dc5fec390a2020cc`, exact head `8ab173b2cef6bee40bf3cdd25159faadff46328c`, Deep Inventory Source Tests / Group D Ledger Source Tests / Intake focused regression 3개 성공. 본 담당자의 병합 실적으로 계산하지 않는다.
- 잔여 PR 재조회: #4772 Draft, 최신 head `4baa12b1049fcf4c38aae4d6eec00cbca648c2bd`, exact-head workflow run 미확인, Main 대비 64 behind / compare diverged, mergeable=false. #4774 Draft, head `3ee414c28d07439956a3ea5bdc6416f737a2ce3a`, Intake focused regression 및 Independent CAS Source Tests 2/2 성공, Main 대비 64 behind / mergeable=true; 순수 계약·source CI 범위로 운영 복구 완료가 아니다. 두 PR 모두 타 담당 브랜치의 변경을 무단 수정·병합하지 않고 Draft/미완료 유지.
- 연계 `zgmini`는 현재 Open Issue 0 / Open PR 0으로 재조회. 이력 유지.


## 2026-11-29 — #4772/#4774/#4744 추가 독립 검토

- #4774 exact HEAD `3ee414c28d07439956a3ea5bdc6416f737a2ce3a`에서 Intake focused regression 및 Independent CAS Source Tests 2/2 성공을 재확인. 단, source review에서 terminal receipt 회수 누락(`finalizeIndependentCasReceipt`가 `.result.json`을 기록하나 claim/replay 경로가 terminal 파일을 읽지 않음)과 receiver identity가 PID + non-empty nonce + liveness만으로 판단되어 origin-bound proof를 검증하지 않는 문제를 추가 발견. PR #4774 및 #4773에 상세 기록. Draft 유지, 실제 host/운영 복구 증거 아님.
- #4772 최신 HEAD가 `23aa4ca42265c93334c27a78363fe7dfb19d8d3d`로 이동한 것을 확인. Run 46268548346 / Job 141363981827 exact-head SUCCESS: Intake focused regression 201/201, maintenance preflight 25/25. 추가 검토에서 CLI 진입부가 `inspect()` fail-closed 경로에 들어가기 전 MAINTENANCE_INSTALL.json을 직접 JSON.parse하여 누락/손상 manifest에서 구조화된 STATE_UNKNOWN 대신 uncaught exception을 낼 수 있음을 발견. PR에 수정 방향 및 fixture 요구를 기록. CI 성공은 유지하되 이 미검증 경로 때문에 Draft 유지.
- #4744는 `RUNNER_ENVIRONMENT` 검사를 호출 Workflow가 정적으로 주입하는 `ZGMINI_OBSERVER_RUNNER_ENV`로 바꾼 사실을 검토. 현재 두 Workflow는 ubuntu-24.04를 지정하지만 해당 env는 caller assertion이므로 모듈 재사용 경로에서 실제 Runner provenance를 증명하지 못할 가능성. 호출 범위와 trust boundary 확인을 요청하는 PR 코멘트 기록. 취약점으로 단정하지 않으며 independent review/merge 판정 보류.
- #4770 기존 installed Public B workflow pin 불일치와 연계하여 Draft/비활성 유지. #4785 OPEN 및 #4786 duplicate 종결 상태 보존.
- 운영 PC/Controller/Writer 변경 0, B/C 실행 요청·재실행 0, PR 병합 0. 본 회차는 source review·CI evidence 및 Issue/PR 기록만 수행.


## 2026-11-29 — #4769 문서 PR과 Public B RCA 연계

- PR #4769 exact HEAD `53abd85e58c58823aade33331fc6a17da2e11563`의 Intake focused regression Run 46265065641 SUCCESS 확인. 변경 파일은 `docs/operations/controller-b-executor-recovery-boundary.md` 1개. Main 대비 1 ahead / 92 behind, GitHub mergeable=true. 문서 내용은 과거 Public B grant를 재사용 가능한 실행 권한으로 보지 않고, 정확한 successor policy/효과와 별도 설치/readback을 요구한다. #4785의 현재 installed workflow pin 불일치와 일치함을 PR 코멘트로 연결. 독립 리뷰/기존 PR 승인 증거가 없어 이번 회차 병합하지 않음.
- #4769 문서 반영 외 운영 효과 0. 담당 브랜치 원장만 갱신.


## 2026-11-29 — 완료 Issue 종결 및 CI 사건 중복 정리

### 완료로 종결
- #4481: 요청 `pc-4135-post-preflight-cas-20261128-01` / `writer-install-preimage-readonly`; Run 46155089070, seat 5의 requestId·operation·actualExecutionSha `15c109dcc2e64a9d2d443f50efc7fe4ce06ff807`·PASS를 확인. 해당 읽기 전용 preimage 작업만 completed로 종결. 결과 전송은 SUMMARY_ONLY이므로 파일별 inventory/해시, #4135 Writer 설치 완료로 확대하지 않음.

### 동일 Public B gate 실행별 사건 종결 (원본 이력 보존)
- #4780, #4778, #4776, #4771, #4768, #4766, #4763, #4762, #4761, #4759, #4757, #4756, #4753, #4750, #4731의 원본 Job 로그를 이번 회차 재조회. 모두 `EVIDENCE_MISSING / CI_PUBLICATION_PUBLIC_GATE_UNVERIFIED`, `results=[]`로 종료됨.
- #4733, #4738은 개별 Issue의 기존 원본 로그 대조 기록에서 동일한 exact result 및 Public B pin 불일치 근거를 확인. 각 실행 Issue에 대표 추적 #4785 및 근본 운영 이슈 #4654 연결 댓글을 남기고 duplicate 종결.
- #4786은 앞선 회차에서 동일 근본 원인의 별도 실행 로그를 확인한 후 #4785 중복으로 이미 종결됨.
- 이들 17개 run별 Issue 종결은 개별 사건 기록/중복 bookkeeping 종료이며 운영 장애 복구 완료가 아님. #4785와 #4654는 계속 OPEN.

### 대표 장애가 계속 열려 있는 이유
- 현재 Main `626476f08aef34e96db967b1238936470d5f836a`의 Controller B Workflow blob은 `de8959f3bca02f50da5d1459290d21410bac1f5d`.
- 기존 installed manifest `approvals/maintenance-handoffs/e588d2f42e49d5cad734ce6137ada510387810d4.json`은 여전히 `096ed86c8ce75bc5a3a71d638ea57606d6b1d820`을 pin. PR #4764는 policy-only successor handoff proposal을 Main에 병합했지만, live Windows CAS/설치/readback 및 후속 자연 Publisher 검증은 증거가 없다. 따라서 #4785/#4654는 닫지 않음.

### 기타 열린 범위 — 미완료 증거 유지
- #4135 Writer B 실제 설치 및 사후 검증, #4734 host process inventory readback, #4661 자연 Schedule 이벤트, #2427/#2426/#1743 Group D 운영 증거/원장, #4751 A/B/C live admission 통합, #4653 저장소 보호 정책 정합성은 완료 증거 부족으로 OPEN 유지.
- Open PR #4774/#4772/#4770/#4769/#4717/#4724/#4655는 모두 unmerged. Draft·stale base·merge conflict·미완료 운영/독립 검토 계약이 각각 존재하므로 이번 회차에서 임의 종결하지 않음. #4764는 이미 merged/closed 상태를 확인.
- 이번 회차에서 타 담당자의 PR 소스나 운영 설정은 수정하지 않음. #4654에 정리 결과와 제한사항을 기록.


## 2026-11-29 — 최신 Main 재조회 및 신규 Watchdog PR 중복 분석

- 최신 재조회 Main HEAD: `dcef1082c9bad18ea24f31f599b0041421f62783`. 담당 브랜치 원장 HEAD는 이전 기록 커밋 `4fca7ed5a00264c1719b17b0596efafed335e7b2`에서 갱신 예정이며, Main 동기화/리베이스는 수행하지 않음.
- 현재 Main에서도 Controller B Workflow blob `de8959f3bca02f50da5d1459290d21410bac1f5d`, 기존 installed manifest `e588d2f42e49d5cad734ce6137ada510387810d4` pin `096ed86c8ce75bc5a3a71d638ea57606d6b1d820`으로 불일치가 지속. PR #4764 merge는 policy-only handoff candidate의 승인 근거이며 live Windows 설치/readback을 대체하지 않는다.
- 새로 열린 PR #4792/#4795가 동일한 26개 파일을 변경하는 Independent CAS Watchdog 통합 작업임을 확인. #4792 exact HEAD `d4aa68b43add4a5b57bdb1c869a411eda75b5b64`는 Windows/Ubuntu Source Tests 105/105 및 Intake/Automation Status CI 3/3 PASS. 다만 GitHub Issue 조회가 단일 100개 페이지라 이슈 수가 100개 이상이면 잘못된 IDLE 판정 위험.
- #4795 exact HEAD `c045f76b418a63b2316b32be346cb8f9c33c6e5a`는 `--paginate --slurp`로 pagination을 개선하지만, `proof.created` timestamp regex를 잘못 escape하고 실제 Startup VBS 대신 `maintenance-agent.mjs`를 전달해 local observer fixture가 Windows/Ubuntu 모두 실패 (Run 46269809245, 107 PASS / 1 FAIL). #4792의 검증된 두 구현을 되돌린 회귀임을 코드 blob 비교로 확인.
- 두 PR에 동일 파일 중복 병합을 방지하고 하나의 canonical PR로 통합하되 pagination 개선은 보존하고 timestamp/Startup VBS 수정은 복원하라는 exact evidence 코멘트를 남김. 둘 다 Draft 유지, 본 담당자가 타 브랜치에 직접 수정/병합하지 않음.
- 최종 열린 Issue 목록은 13개로 재조회됨: #4773, #4654, #2427, #4785, #4734, #4135, #4661, #4751, #1743, #2426, #4653, #4533, #68. 최종 열린 PR 목록은 9개: #4792, #4795, #4774, #4769, #4772, #4770, #4717, #4724, #4655. 이는 조회 시점 상태이며 Main/다른 담당자 변경에 따라 변동 가능.


## 2026-11-29 — Issue/PR lifecycle 후속 정리

### 완료한 생명주기 조치
- PR #4792는 PR #4798과 동일한 Independent CAS Watchdog 통합 핵심을 공유하고 #4798이 후속 v3 구현 및 추가 Observer/회귀시험을 포함하는 것을 변경 파일로 대조했다. #4792에 대체 관계와 비운영 완료 경계를 기록한 뒤 CLOSED 확인. 병합·설치 완료로 계산하지 않는다.
- PR #4799의 exact HEAD `18b39d21fa2ceb9310422d86a52ecbe3aa8062f8`에서 Retry-After가 5초 초과 시 5초로 잘리는 결함을 추가 발견했다. 지연 계산을 `retryDelayMs()`로 분리하고 서버 지정 6초/30초 값을 축소하지 않는 회귀시험을 추가했다. Deep Inventory Source Tests, Group D Ledger Source Tests, Intake focused regression 3/3 PASS 후 merge `206f95756a2d7bc273154a43d8a6d5bf4e8c4e64`. Main에서 함수 및 테스트 반영 readback 확인. 실제 7일 inventory 완전성은 별도 미검증.
- #4785와 #4654에 현재 Main의 Controller B Workflow blob SHA `de8959f3bca02f50da5d1459290d21410bac1f5d`와 기존 설치 handoff manifest pin `096ed86c8ce75bc5a3a71d638ea57606d6b1d820` 불일치가 계속됨을 재기록하고 교차 연결했다. 두 Issue 모두 OPEN 유지.

### Open PR의 현재 수명주기 판단
- #4798: 최신 HEAD `d6db0bca4c3a416f108f21cc4eff03c244c91696`의 Independent CAS Source Tests, Intake focused regression, Automation Status Readonly Source Tests 3/3 성공. Draft·독립 리뷰·운영 설치/readback 미완료이므로 OPEN.
- #4797: 최신 HEAD `c429fb6411c2639e774d322357471555d64c8863`는 Main 대비 2커밋 뒤처짐. 이 exact HEAD에 연결된 Workflow Run을 찾지 못했고 ZIP download/decompression 검증의 live Observer 연결도 PR 본문상 미완료. OPEN 유지.
- #4655: 58 Workflow matrix의 과거 exact-head CI 3개는 성공했으나 현재 Main 대비 372커밋 뒤처짐. workflow blob SHA 및 분류의 현행성을 보장할 수 없어 PR에 Main 재기준화와 CI 재실행 요구 기록. OPEN 유지.
- #4769/#4724는 각각 문서 1개짜리이나 mergeability/독립 검토 상태가 확인되지 않아 자동 종결하지 않음.
- #4770/#4772/#4717은 기능 담당자의 구현·운영 증거가 필요한 PR로 분리. Issue lifecycle 담당자는 타 기능 소스를 대신 수정하거나 운영 효과를 활성화하지 않음.

### 현재 남은 대표 추적
- #4785/#4654: Controller B workflow pin 전이, 정규 설치/readback, 후속 실행 증거.
- #4135: Native Writer B 실제 설치·사후 검증. 과거 consumed request 재실행 금지.
- #4734: host process inventory readback.
- #4661: 자연 Schedule 이벤트 증거.
- #2427/#2426/#1743: 영속 진단 원장 및 운영 증거.
- #4751/#4653: A/B/C admission 통합 및 저장소 보호 정책 정합성.

### 작업 경계
- 본 회차에서 Issue/PR 댓글 및 상태 정리, PR #4799 소스 수정·회귀검증·병합만 수행했다.
- 운영 PC, Runner, Secret, Actions variable, schedule, installed policy, DB/D1 변경 및 과거 실패 Run 재실행은 0건.
- #4799 병합은 소스 개선 완료이며 실제 inventory 수집 운영 검증 완료가 아니다.


## 2026-11-29 — 후속 CI/PR 생명주기 분류

### 오래된 PR 종결
- PR #4655 CLOSED (unmerged). 58-workflow matrix는 baseline `8b00421d8da093138b4a67b86afe8819a450d2a9`에 고정되어 현행 Main 검증으로 재사용할 수 없다. 변경분에 Deep Diagnostics, Proactive Diagnostics, Queue Board, Wide Scout의 cron 및 runtime schedule 상수 변경이 함께 포함되어 matrix 문서 목적과 범위가 혼합됨. 이 PR을 병합하지 않고 이력 보존 종료. 후속 필요 시 최신 Main 기반 matrix-only PR로 재작성. 기존 Schedule은 변경하지 않음.
- PR #4797 CLOSED, successor #4802. PR #4798 CLOSED, successor #4801. 이전 원장에 OPEN으로 남아 있던 상태를 최신 GitHub 메타데이터로 정정.
- #4653의 전역 독립 승인 Gate 제안은 #4726~#4729 후속 정책으로 대체. 전역 required check를 새로 만들지 않음. 현행 Ruleset readback의 잔여 보호 정합성만 미확정으로 보존.

### 최근 CI 실패 원본 로그 분류
- PR #4802 Run 46272205077, predecessor HEAD `65ca7d9ede96a30128d7f1877937c9fcb2c0c1d5`: 3개 regression 실패. receipt outcome 기대값 불일치 및 테스트 Response mock의 `arrayBuffer()` 누락. 후속 exact HEAD `3f83b7c0d137a06de4adb709b694d8c61bd7bedc`에서 Observer Source CI 46272299078, Intake 46272299071, Group D Ledger 46272299073 3/3 SUCCESS. 해당 실패는 superseded historical SHA.
- PR #4798 predecessor Runs 46271563156 / 46271658269 / 46271666911: Ubuntu/Windows source test의 invalid regex literal(`SyntaxError: Invalid regular expression flags`), Windows fixture의 BLOCKED/IDLE 기대값 불일치. 이 PR은 #4801로 대체됨. 현재 #4801 HEAD `a5acc6392e5bb3701f858a1dc0c8f40f505237d5`의 Intake Run 46272502448 SUCCESS, Independent CAS Run 46272502465 진행 중, Deep Inventory Run 46272502366 pending 시점으로 확인. exact-HEAD 최종 결과 전까지 PASS/완료 판정 보류.
- 원본 실패 Run 재실행·삭제 없음. predecessor SHA 실패를 최신 HEAD 실패로 계산하지 않음.

### 최신 생명주기 조치
- #4533에 위 CI 사건별 원인, exact SHA, 후속 검증 결과 및 남은 pending 검증을 기록.
- #4801/#4802 PR에 이전 실패와 최신 HEAD 검증의 구분을 기록.
- #4655를 stale/scope-mixed 근거로 CLOSED 확인.
- 운영 PC/Runner/Writer/Controller, 설치 정책, Actions 변수/Secret, Schedule 및 Ruleset 변경 0건.


### 2026-11-29 23:xx KST — #4801 exact HEAD 최신 상태 보정
- #4801 HEAD `a5acc6392e5bb3701f858a1dc0c8f40f505237d5` 재조회: Intake regression Run 46272502448 SUCCESS, Independent CAS Source Tests Run 46272502465의 Ubuntu `source-only`와 Windows `windows-source` 모두 SUCCESS. Deep Inventory Run 46272502366은 source-only Job IN_PROGRESS로 전환되어 최종 완료 미확정.
- 따라서 #4801은 CI 일부 통과, Deep Inventory pending/in progress 상태로 OPEN 유지. 이전 문구의 단순 pending 표기를 보정하며 아직 전체 exact-HEAD CI PASS로 판정하지 않음.


## 2026-11-29 — 최신 Main 비교 및 열린 PR 생명주기 후속

### 현재 Main / 검증
- Main HEAD: `fe49c469af75cefa0353dc3cdd33c8eae2374d25`.
- PR #4801 최신 HEAD: `47f34c068819a0ab931efde9fc0f952671b0a85b`; Main 대비 35 ahead / 0 behind. Exact-HEAD check-runs 4/4 SUCCESS: Independent CAS Ubuntu + Windows (46272915164), Intake Regression (46272915479), Automation Status Readonly Source Tests (46272915076). Independent review 제출 없음. OPEN 유지.
- PR #4802 HEAD: `dfef60a54cb00adb5148150402ba9f1ede09c839`; exact-HEAD CI 3/3 SUCCESS (46272544121, 46272544105, 46272544144)이지만 Main 대비 12 ahead / 1 behind. Independent review 제출 없음. Main 동기화 후 3개 CI 재실행 필요. OPEN 유지.
- PR #4801은 Raw GitHub mergeable=true / mergeable_state=unstable로 조회됨. normalized connector mergeable=false 값과 상충하므로 병합 가능 판정은 보류.

### 오래된 열린 PR — 병합 금지, 담당 후속 필요
| PR | Main 대비 | 확인된 범위 | 조치 |
|---|---:|---|---|
| #4772 | 24 ahead / 77 behind | local maintenance preflight CLI, Windows 테스트 미완 | OPEN, Main 재구성 및 Windows source 회귀 필요 |
| #4770 | 3 ahead / 104 behind | Controller B Workflow admission 변경 | Draft/OPEN 유지, 정책 전이 계약 전 병합 금지 |
| #4769 | 1 ahead / 104 behind | Controller B recovery boundary 문서 | OPEN, 최신 source 대조 후 문서 중복 여부 결정 |
| #4717 | 9 ahead / 292 behind | Deep Inventory 및 여러 승인/CI 파일 | OPEN, Main 재구성 필요. #4799의 transient retry 병합 보존 |
| #4724 | 1 ahead / 346 behind | retired source transition 문서 | OPEN, #4769와 중복 검토 후 최신 Main에서 재작성 또는 종료 |

각 PR에 exact behind 수치, 기존 CI의 유효 범위, 재작업 조건을 코멘트로 기록. stale branch 병합·force-push·무조건 close 없음.

### 실제 미해결 이슈 유지
- #4785: Public B installed policy의 workflowBlobSha `096ed86c8ce75bc5a3a71d638ea57606d6b1d820`와 Main workflow blob `de8959f3bca02f50da5d1459290d21410bac1f5d` 불일치. 실패 Run 46268142196, receipt step 실패. Runner 오류가 아닌 승인/설치 정책 pin mismatch. 새 실행·정책 변경 없이 OPEN 유지.
- #4653: 전역 mandatory review gate 제안은 폐기/대체. 현재 정책과 Ruleset 정합성 잔여 검증만 OPEN.
- #4654: Public migration matrix/Private-only 경로 조정 원장 OPEN. PR #4655는 stale baseline 및 무관한 Schedule 변경 혼입으로 CLOSED unmerged.

### CI ledger
- #4533에 위 exact HEAD CI, Main 비교, stale PR, #4785 blocker 분류를 기록.
- 실패·cancelled·skipped를 서로 다른 상태로 유지. 과거 SHA 실패를 최신 HEAD 실패로 계산하지 않음.
- 운영 PC, Runner, Writer, Controller, Actions variables/secrets, installed policy, Schedule, Ruleset 변경 0건.


### #4785 — Controller B Public V2 policy handoff 후속 상태 정정
- #4764 Owner-approved exact policy-only handoff PR is MERGED. Main manifest: `approvals/maintenance-handoffs/3bef39966e43994152950dd821c24871cd83a1bc.json`, blob `f38ea8e64ab4461da164764ba57a7db8d733382f`.
- Independently read current Main branch `fe49c469af75cefa0353dc3cdd33c8eae2374d25` Git tree: actual `.github/workflows/ci-approval-controller-b.yml` blob `de8959f3bca02f50da5d1459290d21410bac1f5d`, matching the new handoff's target workflow pin.
- This resolves the source-side identity target and supplies the already approved handoff manifest, but does **not** prove host installation. The manifest explicitly records fresh Windows preflight NOT PERFORMED and installed MAINTENANCE_INSTALL.json/runtime/startup/ACL/backup/receiver/lease/recovery-marker state NOT re-read.
- #4785 remains OPEN for the exact Windows operator preflight, existing CAS/backup checks, one authorized handoff execution, and independent installed-policy/runtime/ACL/backup/receiver readback. No Publisher dispatch, old Run retry, Actions variable change, or policy edit performed in this lifecycle task.


### PR #4801 — 최신 HEAD `938325a82fb276d2a5ec7c32e41dc122717ac6e9` CI 장애 RCA (2026-11-29)
- Exact-head Run `46273445260`: Ubuntu Source and Windows Source both FAILED; Intake Regression `46273445003` and Automation Status Readonly `46273444978` PASS.
- Ubuntu: 120 tests, 112 PASS / 8 FAIL. Windows ran the same fixed test suite and also failed.
- Confirmed source-level common cause in `tools/independent-cas-receipt-store.mjs`: running and terminal receipt serialization append literal backslash+n (`'\\\\n'`) rather than an LF newline. Subsequent `JSON.parse` in `readReceipt` rejects both receipts. This explains terminal receipt finalization/reconciliation returning UNKNOWN, dispatch replay failures, and concurrent terminal result file ENOENT.
- Exact failure logs and root cause were added to PR #4801 comment. Suggested minimal fix: use actual LF suffix (`'\\n'`) at both serialization sites; retain fail-closed behavior for malformed prior receipts; rerun Ubuntu/Windows CAS Source Tests plus Intake regression on exact new HEAD.
- Lifecycle role did not commit to another feature owner's branch, did not merge, and did not modify any PC/Watchdog installation or policy.
- PR #4801 is now 38 commits ahead / 0 behind current Main at last read, but exact latest HEAD has two failed source jobs and no independent review. Keep OPEN / do not merge until source fix, exact-head CI, and independent review.
- PR #4802 remains 12 ahead / 1 behind Main with 3/3 old-head CI PASS and no independent review. No update-branch action is exposed by the connected GitHub tool set; do not claim synchronized. Keep OPEN pending current-Main reconstruction and exact-head rerun.


### 2026-11-29 후속 lifecycle 점검 — Main `fe49c469af75cefa0353dc3cdd33c8eae2374d25`

#### 최신 PR 상태
- **#4801** HEAD `c4837b50ad4ce41244a3eb8f58c453db955beeef`, 42 ahead / 0 behind. Exact-head Run `46273797791`: Ubuntu + Windows Independent CAS Source Tests FAILED; Run `46273797797` Intake PASS; Run `46273797799` Automation Status Readonly PASS. Windows 120 tests: 112 PASS / 8 FAIL. Independent review 0. OPEN, merge hold.
- #4801 exact-head source re-read found the root-walk trust-anchor issue and invalid receipt JSON serialization are distinct. At current HEAD, both running and terminal receipt writers still append literal backslash+n (`'\\\\n'`) rather than an LF (`'\\n'`); this makes the subsequent JSON.parse fail and accounts for dispatch/replay, terminal finalize/reconcile, and concurrency failures. Added correction comment #7257483160; corrected the prior incomplete attribution. Feature owner must patch and rerun both OS suites.
- **#4802** HEAD `dfef60a54cb00adb5148150402ba9f1ede09c839`, 12 ahead / 1 behind Main, 3/3 exact-head checks SUCCESS, no independent review. Added current-Main compatibility hold comment #7257483682. OPEN.
- **#4803** HEAD `79f3465a13e9a408461ff2e5dd6e6b6c0618b42a`, 3 ahead / 0 behind, exact-head A/B/C policy CI + Intake Regression 2/2 SUCCESS. The observer reports advisory DENY when installed host registration/hash evidence is absent and grants no execution authority. No independent review; added lifecycle hold comment #7257484805. OPEN.
- **#4772** HEAD `23aa4ca42265c93334c27a78363fe7dfb19d8d3d`, 24 ahead / 77 behind Main, Draft, no independent review. Added stale-base / CLI error-path / missing Windows coverage note #7257484157. OPEN; do not merge.
- #4770 (3 ahead / 104 behind), #4769 (1 ahead / 104 behind), #4724 (1 ahead / 346 behind), #4717 (9 ahead / 292 behind; mergeable_state dirty) remain stale; prior lifecycle comments remain applicable. No stale branch merged or force-pushed.

#### PR review/lifecycle rules applied
- No PR above has a submitted independent review in the live reviews endpoint.
- CI success is not used as substitute for independent review or operational evidence.
- No source branch owned by a feature maintainer was directly modified; lifecycle findings were posted as PR comments.
- No PC/Runner install, policy activation, schedule, Actions secret/variable, request consumption, or runtime write performed.


### 2026-11-29 추가 회수 — PR #4801 CI 복구 및 #4805 테스트 누락

- **PR #4801** 담당자가 receipt newline serialization을 commit `748b6626e504737984482f7c851991f5aaf73d20`에서 수정. exact-head CI:
  - Independent CAS Source Tests `46273888409`: Ubuntu + Windows SUCCESS
  - Intake Regression `46273888461`: SUCCESS
  - Automation Status Readonly `46273888421`: SUCCESS
  - 기존 8개 회귀 실패는 수정 후 exact-head 기준 해소됨. 이전 원인 RCA/보정과 최신 PASS를 PR 및 #4773에 함께 기록. Independent review 0건이므로 OPEN/merge hold.
- **PR #4805** exact HEAD `40c7cf57c3bbccf0b2039c067bf857d8a088e792`, Intake Regression Run `46274098561` SUCCESS. 그러나 로그의 실제 Node test command는 기존 6개 파일만 실행하고 신규 `tests/maintenance-preflight-readonly.test.mjs`는 실행하지 않음. 신규 테스트 3건은 현재 green CI의 검증 범위 밖. PR comment #7257515934로 테스트 명령/path filter 연결 및 exact-head 재검증 요청. Independent review 0건, Windows operator-host 실행 없음. OPEN.
- **Issue #4804** read-only 진단 요청은 격리 Publisher host에서 SUCCESS였으나 maintenanceRoot ABSENT, manifest NOT_READ, policy UNVERIFIED, 실행 권한/쓰기 0. 운영 PC 증거가 아니며 요청 Issue는 담당자가 진단 결과 복사 후 CLOSED 처리. #4785에 복사된 결과를 근거로 #4785는 OPEN 유지.
- **#4785** 승인된 #4764 정책 전이 source manifest는 Main에 존재하고 Workflow blob pin도 소스 기준 일치. 그러나 실제 운영 Windows 설치·CAS·ACL·backup·receiver·lease readback 미확보. 기존 실패 Run 재실행 금지.
- **#4734** 원래 issue-open request는 다섯 Job SKIPPED / Artifact 0이며 replay 금지. #4805는 새 read-only preflight source candidate이나 신규 test file 미실행 및 independent review 미완.
- #4801/#4805/#4773에 최신 근거와 lifecycle 상태를 댓글로 반영. Feature branch 직접 수정, merge, 운영 설치/정책 변경 없음.


### 2026-11-29 최신 브랜치 전수 재조회 — PR #4806/#4803 후속

- Main remains `fe49c469af75cefa0353dc3cdd33c8eae2374d25`.
- **#4801** latest canonical HEAD `748b6626e504737984482f7c851991f5aaf73d20`, 43 ahead / 0 behind. Independent CAS Ubuntu+Windows, Intake, Automation Status all PASS. No independent review; OPEN.
- **#4803** latest HEAD `bacc5177893edbd5b8f0f525770c9a7308f8cc5d`, 8 ahead / 0 behind. A/B/C Policy CI `46274366020` + Intake `46274366007` PASS. Advisory-only DENY on missing installed host/hash evidence. No independent review; OPEN.
- **#4806** new Draft successor for #4734 preflight; HEAD `102ac574d1d044f02423790b291d74f18849eaf8`, 5 ahead / 0 behind. Exact-head Intake `46274278979` and Windows Source `46274278992` PASS. Direct log read confirms preflight tests 30/30 PASS on Ubuntu and 30/30 PASS on Windows. Source-only; no operator host/ACL/live backup proof. No independent review; Draft/OPEN.
- **#4805** predecessor preflight PR HEAD `7062b5afd45c30e49cedbfa71655d49c681cb361`, 2 ahead / 0 behind. Its green Intake run `46274260617` omitted its new `maintenance-preflight-readonly.test.mjs`; it is not a valid test result for that new module. #4806 overlaps/rebuilds its implementation and adds the missing test execution. Keep #4805 open temporarily as predecessor; close as superseded only after #4806 independently reviewed and merged and unique changes reconciled.
- **#4802** remains 12 ahead / 1 behind Main, CI 3/3 pass, independent review absent; do not merge until synchronized and rerun.
- **#4772** remains 24 ahead / 77 behind Main; Draft, hosted source only; do not merge.
- **#4770/#4769/#4724/#4717** remain stale (104/104/346/292 commits behind respectively); preserve open status pending owner disposition/reconstruction.
- #4785 operating-host policy install remains unverified; #4804 isolated Publisher read-only diagnostic is closed and is not operating-host proof.
- All relevant latest findings were added to PR #4803, #4805, #4773 and issue #4734. No merge, host write, policy activation, Runner change, request replay, or branch owned by another feature maintainer modified by lifecycle manager.


### 2026-11-29 후속 — #4806 CI 회복 후 실사용 경로 결함 발견

- #4806 latest HEAD `07cd2903e35d606e66183ec8b281ab9ef086c137`: Intake `46274748348` + Windows source `46274748382` SUCCESS, 신규 preflight suite 33/33 PASS on both platforms.
- CI PASS 이후 source review에서 실제 handoff backup generation과 preflight verifier 간 불일치 확인. handoff는 새 설치 전에 구 manifest·구 runtime·구 startup을 backup으로 저장한 뒤 live root의 manifest를 target SHA로 교체한다. 그러나 preflight는 backup SNAPSHOT의 `MAINTENANCE_INSTALL.json` hash를 현재 live manifest hash와 비교한다. 실제 유효 backup은 구 manifest bytes이므로 이 비교는 불일치하며 CLI는 STATE_UNKNOWN으로 끝난다.
- 신규 test fixture는 live manifest를 backup에도 그대로 복사해 실제 before/after 전이를 모델링하지 못한다. PR #4806 comment `7257613638`에 코드 근거·수정안 기록. 백업 검증은 archived manifest의 sourceSha/runtime hashes/startup pin에 대조해야 하며, #4764 prior SHA `e588d2f42e49d5cad734ce6137ada510387810d4`와 결속 필요. Fail-closed 유지.
- #4806은 CI 녹색이어도 위 결함으로 Draft/OPEN 및 merge/운영 사용 보류.
- #4805는 canonical successor #4806으로 superseded 되어 CLOSED 확인.
- #4802는 current Main 대비 12 ahead / 1 behind, 3 green checks는 stale HEAD; sync 후 exact-head CI 필요. Independent review 0.
- 저장소 `ansqhd5774-Choi/zgmini`: open Issues 0, open PRs 0 (조회 시점).
- #4734에 lifecycle follow-up 기록. 운영 PC 접근·설치·정책·Runner 변경 없음.


### 2026-11-29 23:55 KST — 최신 Main/PR lifecycle 재점검

- Current Main `bee6395ca2e9a36a7c9fbc48e96503ee875dbbdf`.
- **#4808** new public Controller B owner-submission resolver: HEAD `b86c65369913ba4121020e7f052b22a25e1fbd8b`, 4 ahead / 0 behind Main, Ready for review (not Draft), Intake Run `46275352904` SUCCESS. Actual log: 500 tests / 495 pass / 0 fail / 5 skipped, then 210 tests / 210 pass / 0 fail. Code enumerates Main handoff manifests, checks listing/blob SHA, matches installed source + exact active workflow pin, then reauthenticates selected immutable Owner merge. No independent review submitted; lifecycle comment `7257694505`; OPEN.
- **#4806** latest HEAD `4f1e67a32404727c0efc4d971e0d7f24b5e7e45f`, base still `fe49c469...`, compare current Main 13 ahead / 2 behind. Intake Run `46275314870` and Windows Source `46275314902` both FAILED; preflight suite 30 PASS / 4 FAIL on each platform. Failures: normal installed manifest, read-only FS port, startup verification, backup path resolver. Cause: current source requires live manifest sourceSha = prior SHA e588..., but actual handoff writes target SHA 3bef...; backup path is keyed by target SHA, archived manifest carries prior SHA. New target constant is unused. Exact finding comment `7257673349`; keep Draft/OPEN, no merge/host run.
- **#4801** latest HEAD `27355c5b...`, 49 ahead / 0 behind; exact-head Independent CAS Source, Automation Status Readonly, Intake all SUCCESS (Runs `46275302878`, `46275302915`, `46275302910`). Independent review 0; OPEN.
- **#4802** head `dfef60a5...`, base stale `206f9575...`; current Main compare 12 ahead / 3 behind, diverged. Old 3/3 checks do not validate current Main. Independent review 0; OPEN.
- **#4803** merged into Main via `ed94c193...`; #4807 subsequently merged `bee6395...` to add Main push verification. #4751 remains OPEN because natural Owner A event/advisory receipt is still not observed.
- **#4805** CLOSED as superseded by #4806.
- Open backlog snapshot: 13 non-PR Issues and 8 PRs. #4785/#4135 operational host proof outstanding; #4773 Watchdog install/host receipt outstanding; #4734 read-only preflight source remains blocked by #4806; #4661 natural Schedule recurrence not stable; #4654 migration reconciliation; #4653 independent PR review enforcement; #4533 CI ledger; #2427/#2426/#1743 Group D. These are not auto-closed because live completion evidence is absent or a separate operational deliverable remains.
- Latest comments posted to #4808, #4801, #4802, #4806. No branch merge, host install, policy activation, request replay, schedule modification, or operational write performed.


### 2026-11-29 23:58 KST — PR #4808 및 #4785 CI incident 연결 정정

- #4808 is **Ready for review (non-Draft)**, HEAD `b86c65369913ba4121020e7f052b22a25e1fbd8b`, 4 ahead / 0 behind Main `bee6395ca2e9a36a7c9fbc48e96503ee875dbbdf`.
- Exact-head Intake `46275352904`: SUCCESS; 500 tests / 495 pass / 0 fail / 5 skipped, plus 210 / 210 pass. No independent review, no merge. Lifecycle source review found bounded candidate enumeration + blob integrity + exact active workflow pin + immutable Owner merge verification; ambiguity fails closed. Publication scope only; not Windows execution authority.
- #4785 incident now explicitly linked to #4808: old `maintenanceSourceSha=e588d2f...` is installed baseline, not handoff manifest filename. The correct Owner-approved manifest target is `3bef399...` and carries active Publisher workflow blob `de8959f...`. Comment `7257720228`; #4785 stays OPEN until reviewed merge and fresh exact-path Publisher run.
- #4806 remains independent #4734 preflight track; latest HEAD `4f1e67a...` has Ubuntu and Windows both fail 30/34 due prior-vs-target SHA identity contract. It is not superseded by #4808; no conflation.


### 2026-11-30 KST — Issue Manager R2 lifecycle batch

- 최신 생성 정렬 검색 결과: zgmini-pc-control Open Issues 11건 / Open PRs 9건. Supporting repo zgmini는 Open Issues/PRs 0건. 이는 이번 검색 결과 집합에 대한 수량이며 저장소의 모든 과거 backlog 완료율로 확대하지 않는다.
- 지정 브랜치 codex/issues-lifecycle-manager-20261118는 Main 097836406f9f3fb6abb1a4ad8e34a97708af51f8 대비 75 ahead / 4,488 behind, diverged. reset/rebase/force sync/대규모 Main 병합은 수행하지 않았다.
- PR #4827 / Issue #4734: 운영 PC의 완전한 DACL 로그와 ACL policy source를 대조해 Startup VBS 파일에 디렉터리 전용 OI/CI 플래그를 잘못 적용한 결함을 발견했다. 실제 Startup ACE는 CodexSandboxUsers (I)(RX), SYSTEM / Administrators / PC c06 (I)(F)다. 기존 PR 브랜치에 source commit 72cf1a20e6810f74c70a25b7211073d39add1dd1 및 독립 fixture test commit 714c4eb512b0b2277360a04394af2fc943527e87 반영. 정확 HEAD Windows Source Run 46287182748 SUCCESS 53/53 PASS; Intake Run 46287182853 SUCCESS, focused 501 total / 496 PASS / 0 FAIL / 5 SKIP, Controller evidence 210/210 PASS, Maintenance Preflight 53/53 PASS. Comments: PR #4827 7259353855 / 7259370370; Issue #4734 7259357098 / 7259373350. PR remains OPEN; merge and actual Main/operator-host preflight are separate. No PC ACL or installation change.
- PR #4826 / Issue #4654: existing PR branch head 86ce0105968ef1736bdccecf78429944a9465796, Main +10 / -0. Public Host Inventory Run 46286660656, Process Inventory Run 46286660593, Intake Run 46286660607 and Windows Migration Run 46286660654 all SUCCESS; Process Inventory job steps read back success. New lanes are hosted/read-only and do not modify existing Private operational workflows. Comments: PR #4826 7259370860; Issue #4654 7259373845. PR remains OPEN; formal reviews 0 and full 58-workflow migration matrix remains incomplete.
- Issue #4653: visible ruleset only exposes deletion/non-fast-forward protections; classic branch-protection read remains 403. Global independent-review gate is superseded. Keep OPEN for authorized classic protection readback.
- Issue #4751: A/B/C operational rollout remains incomplete; PR #4823 needs separate Owner source-only merge decision and operational approval/receipt. Keep OPEN.
- Issue #4533: #4531 merged; post-merge observer acceptance and remaining 23/31 Source failure classifications are outstanding. Keep OPEN.
- Issue #4773: independent Controller/Watchdog ACL policy and installed host receipt remain incomplete; do not conflate with #4734 DACL baseline.
- Issue #4135: consumed Writer B request is not replayable; actual installation receipt remains absent. Keep OPEN.
- #2427/#2426/#1743/#68 remain persistent ledgers/queues with independent completion conditions; no archival or closure.
- PR #4825: W05 exact-head source CI and Intake passed; review/owner disposition remains. PR #4823: handoff 32/32, Preflight 49/49 and Intake suites passed; Draft/HOLD and candidate manifest approved=false. PR #4802: 12 ahead / 11 behind Main, prior tests stale; keep OPEN. PR #4801: exact-head source suites passed but approved live ACL pin and host CAS receipt absent; keep OPEN. PR #4770/#4717 remain stale diverged Drafts owned by other workflows; PR #4824 is the automation branch sync; none were modified.
- Batch result: this latest-created search set (11 Issues / 9 PRs) was lifecycle-triaged. Two existing PR branches were advanced or corrected and original Issue/PR threads updated. Issue close 0, PR merge 0, operational PC/Runner/ACL/Writer/Controller/Publisher/Actions-variable/schedule/DB/D1 changes 0, consumed-request replay 0. No item was closed without its actual completion evidence.
- Next actions: obtain the applicable merge/Owner decisions for #4827/#4826, complete the remaining #4654 workflow disposition matrix and authorized #4653 classic protection readback. Feature owners' PC execution remains outside this lifecycle batch.


### 2026-11-30 KST — PR #4827 subsequent exact-head readback

- PR branch advanced after the previous lifecycle update with commit `0adfb973c206fbd776d5c271819af335a4f557e2`, adding an independent regression that pins all observed DACL ACE literals and operator SID. The earlier 714c4eb exact-head test results are historical for that SHA; they are not used to represent the newer HEAD.
- Current PR #4827 HEAD: `0adfb973c206fbd776d5c271819af335a4f557e2`, Main +7 / -0.
- Current exact-head Windows Source Run `46287311913`: SUCCESS, 54/54 PASS / 0 FAIL / 0 SKIP.
- Current exact-head Intake Run `46287311897`: SUCCESS; focused 501 / 496 PASS / 0 FAIL / 5 SKIP; Controller evidence 210/210 PASS; Maintenance Preflight 54/54 PASS / 0 FAIL / 0 SKIP.
- Both job logs read back; the added literal-pinning test passed on Windows and Intake. PR comment `7259403811`, Issue #4734 comment `7259405435`. PR remains OPEN pending its scoped review/merge decision; no live operator-host mutation or installation.


### 2026-11-30 KST — #4654 W05 candidate consolidation

- PR #4826 advanced to current HEAD `8c745b9fa477668cd871d3e7eae53692e48417bb`, Main +20 / -0.
- Current exact-head matrix all SUCCESS: W05 `46287652433`; migration parity `46287652442`; CNN `46287652757`; W06 `46287652538`; Intake `46287652468`; PC Process `46287652491`; PC Host `46287652428`; W04 `46287652457`.
- Intermediate CNN parity failure on HEAD `2ca4d7...` was isolated to a source-path assertion that did not match the workflow's module-name array. Commit `8c745b9...` corrected the assertion; the eight current-head lanes completed green.
- PR #4826 includes the W05 path-filter correction from PR #4825 and the parity regression checks the full W05 approval/workflow input list, Public/Private gates, and hosted test contract. The W05 contract test in the integrated lane exercises its injected fakeFetch path.
- PR #4825 comment `7259451882` records the duplicate/superseded disposition; PR #4825 was closed UNMERGED. PR #4826 comment `7259455878` and Issue #4654 comment `7259457662` record canonical candidate and exact-head evidence. #4654 remains OPEN for the remaining 58-workflow matrix and final review/Owner disposition.


### 2026-11-30 KST — Issue/PR lifecycle R3 live repository audit

#### 조사 범위와 기준
- GitHub live search 기준으로 `ansqhd5774-Choi/zgmini-pc-control`의 Open Issue **10건**, Open PR **11건**을 확인했다. 검색 한도 100보다 적게 반환된 전체 결과다.
- `ansqhd5774-Choi/zgmini`는 Open Issue **0건**, Open PR **0건**이다. 이는 현재 검색 결과에 대한 수치이며, 과거 전체 업무 완료율로 확대하지 않는다.
- 저장소 권한 readback: 두 저장소 모두 연결 계정에 admin/push 권한이 보인다.
- 지정 브랜치 `codex/issues-lifecycle-manager-20261118`는 존재한다. Main `097836406f9f3fb6abb1a4ad8e34a97708af51f8` 대비 **78 ahead / 4,488 behind, diverged**. 기존 이력을 보존하며 reset/rebase/force-push 또는 대규모 Main 동기화는 실행하지 않았다.

#### Open Issue 현황 — 종결 여부 판단
| Issue | 현재 판정 | 미완료 이유 / 종결 판단 |
|---|---|---|
| #4751 | OPEN 유지 | A/B/C 분류기는 advisory 상태이며 실제 admission 연결·운영 증거가 아직 완료되지 않았다. B의 #4654 pin drift 및 승인된 운영 readback 선행조건이 남아 있다. |
| #4533 | OPEN 유지 | #4531은 MERGED이고 Main observer 후속 검증도 성공했으나 Controller B 두 번의 결과는 명시적 IGNORED였다. 원래 원장의 나머지 23개 Source 실패 분류가 남아 있다. |
| #4654 | OPEN 유지 | #4826의 8개 Public/Private source CI lane과 #4829 observer identity CI는 통과했지만 58개 Workflow 전체 disposition matrix와 잔여 Private-only 경로 판정은 미완료다. |
| #4734 | OPEN 유지 | 승인된 DACL 기준 구현 PR #4827의 현재 HEAD CI는 통과했지만 아직 Main 병합·실제 운영 PC의 새 read-only preflight가 없다. |
| #4773 | OPEN 유지 | 독립 Controller/Watchdog 회복의 실제 설치·CAS 영수증·운영 호스트 검증이 남아 있다. #4734 DACL 검증과 동일한 완료 항목으로 취급하지 않는다. |
| #4135 | OPEN 유지 | Writer B 승인 요청/효과는 과거에 소비되었고 재실행 금지다. 실제 설치 완료 영수증이 없어 source 변경만으로 종결할 수 없다. |
| #2427 / #2426 / #1743 / #68 | OPEN 유지 | Wide Scout·진단·공용 큐의 영속 원장이다. 각각의 보존/후속 조건이 남아 있어 Open 수 축소 목적으로 닫지 않는다. |

#### Open PR 11건 — 최신 metadata / exact-head CI readback
| PR | 상태 | 최신 확인 결과 | 처리 판단 |
|---|---|---|---|
| #4829 | OPEN, Ready | exact HEAD `1102a939`; 6/6 Workflow SUCCESS | observer identity hardening 소스 검증 통과. formal review 0; 소유 Issue #4654의 전체 migration 완료로 간주하지 않는다. |
| #4827 | OPEN, Ready | exact HEAD `0adfb973`; Windows 54/54 PASS + Intake SUCCESS | DACL policy source 검증 통과. Main 반영 및 운영 PC preflight 미완료. |
| #4823 | OPEN, Draft | exact HEAD `db03d417`; Maintenance Source + Intake 2/2 SUCCESS | backup-before-write 수정 검증 통과. Draft 및 별도 merge/운영 결정 상태를 보존한다. |
| #4830 | OPEN, Draft | exact HEAD `e4d256b3`; Maintenance Source + Intake 2/2 SUCCESS | #4823 + #4827 결합 후보. 별도 통합 후보이며 중복 병합/임의 승격 금지. |
| #4828 | OPEN, Ready | exact HEAD `2a95d0fa`; Intake SUCCESS | Source completion observer source 테스트 통과. 후속 Main event 관측은 별도다. |
| #4826 | OPEN, Ready | exact HEAD `8c745b9f`; 관련 8개 Workflow SUCCESS | Public hosted source/parity 범위 통과. 전체 #4654 수용 조건은 미완료. |
| #4824 | OPEN, Draft | head `main`, base `codex/pc-automation-process-improvement-20261119`, mergeable=false | 자동화 담당 브랜치 동기화 PR. 이슈 담당자가 타 담당자 브랜치의 통합을 대신하지 않는다. |
| #4717 | OPEN, Draft | exact HEAD `b20fef65`; Source + Intake SUCCESS; Main 대비 9 ahead / 302 behind, diverged | 오래된 Wide Scout 작업. 최신 Main 재동기화와 담당자 결정이 필요하나 해당 담당자 작업을 대신하지 않는다. |
| #4770 | OPEN, Draft | exact HEAD `32359da7`; Main 대비 3 ahead / 114 behind, diverged; mergeable=false | Public Controller B 변경. workflow pin/운영 정책 경계를 유지하며 이슈 담당자가 임의 병합하지 않는다. |
| #4802 | OPEN, Ready | exact HEAD `dfef60a5`; 3/3 Workflow SUCCESS | ZIP/artifact observer source 검증 통과. 실제 다음 자연 발생 이벤트 관찰 조건은 별도다. |
| #4801 | OPEN, Ready | exact HEAD `265a3a48`; 4/4 Workflow SUCCESS | source 검증 통과. 독립 운영 PC CAS/ACL readback 및 설치/활성화 증거가 없어 운영 완료가 아니다. |

- PR 11건 모두 formal review submission **0건**, inline review thread **0건**으로 조회됐다. 이는 모든 PR에 새로운 전역 승인 조건을 추가해야 한다는 뜻이 아니다. 각 PR의 Draft/운영 승인/민감 권한 변경 조건을 개별적으로 보존한다.
- #4717은 현재 PR HEAD의 Source + Intake 두 Workflow가 통과했지만 Main과 302 commits diverged이므로 현 Main 통합 검증으로 승격하지 않는다. #4770은 Main과 114 commits diverged이며 이번 점검에서 exact-head CI 결과를 새로 확인하지 못했으므로 CI 통과로 간주하지 않는다.
- #4531은 실제 MERGED 확인(merge SHA `766f068f28e84fd9bf23f37f33a429952b213ff3`). #4533의 기존 댓글에서 Main observer 성공 및 Controller B의 명시적 IGNORED 결과가 이미 확인된다. 따라서 #4533의 남은 원장 분류를 지우거나 Issue를 닫지 않는다.
- #4653은 최신 댓글 `7259397004`에서 live Main branch summary와 Ruleset readback, 현행 선택형 review verifier 정책 정합성을 재확인하고 완료 종결했다. 최초 전역 필수 승인 Gate 목표는 superseded된 상태이므로 reopen하지 않는다.

#### 이번 담당자 처리 결과 / 경계
- 두 저장소의 현재 Open Issue/PR 수량과 지정 브랜치의 정확한 divergence를 확인했다.
- 11개 PR의 metadata, exact HEAD CI, 정식 리뷰 제출, inline thread를 대조했다.
- 원본 Issue의 최신 진행 댓글을 교차 확인해 source 완료와 실제 운영 완료를 분리했다.
- 이번 조사에서 **근거가 충족된 채 열려 있는 Issue/PR 종결 후보는 확인되지 않았다**. 따라서 Issue close 0, PR merge 0은 미처리가 아니라 오종결·승인 경계 위반을 피한 결과다.
- 다른 담당자 소유의 기능·자동화·독립 Controller 작업 브랜치, 운영 PC/ACL/Runner/Writer/Controller/Publisher 상태, Actions 변수/스케줄은 변경하지 않았다. 소비된 요청 replay, workflow rerun도 수행하지 않았다.

#### 다음 실행 순서
1. 신규 생성/갱신 Open Issue와 Open PR을 기존 R2의 **생성 시각 내림차순** 규칙으로 계속 처리한다. 현재 #4751/#4533/#4654/#4734/#4773/#4135는 각각 실제 수용 조건이 남아 있으므로 종결하지 않는다.
2. PR 자체의 완료 조건이 충족되면 해당 원본 PR에서 검증·병합·Main 반영 SHA를 확인하되 Draft/HOLD 및 별도 운영 증거 조건을 먼저 해제하지 않는다.
3. 지정 브랜치는 4,488 commits behind 상태이므로 우선 브랜치 이력과 현재 Main 간 변경 범위를 분리 평가한다. 일괄 병합·강제 동기화는 사용하지 않는다.

### 2026-11-30 15:14 KST — lifecycle delta

- Live typed search (limit 50 each): PC control 10 Issues / 13 PRs; zgmini 0 / 0. Newly present relative to R3: #4831 and #4832. Search results use canonical `/issues/` and `/pull/` URLs; do not depend on absent `number` or `pull_request` fields.
- Main `097836406f9f3fb6abb1a4ad8e34a97708af51f8`; lifecycle branch 81 ahead / 4488 behind, diverged. Compare reports 10 changed paths including lifecycle documents and shared-resource/controller source. Preserve all existing history; no bulk merge or force update.
- Next: review #4832/#4831 exact HEAD and applicable disposition; compare #4830 against #4823/#4827 before any supersession. No closure or operational approval inferred from search.


### 2026-11-30 KST — PR #4832 merge / #4654 P3 closure confirmation

- 최신 생성순 Open PR 확인에서 #4832가 신규 최상위 작업이었다. 대상은 Public Owner Issue/Handoff broker의 중복·충돌·불확실한 POST readback 회귀 테스트를 Group D PR CI에 연결하는 단일 Workflow 변경이다.
- Exact HEAD `acbc106341bd5edcbf15850d7ba5acc58ee02299`: Group D Ledger Source Tests Run `46289174757` SUCCESS, 105/105 PASS / 0 FAIL / 0 SKIP; Intake focused regression Run `46289174756` SUCCESS, 496 PASS / 0 FAIL / 5 기존 SKIP; Controller approval evidence 210/210 PASS; maintenance preflight 48/48 PASS.
- PR #4832는 squash merge commit `3217b31434e5221727ddff89b4af1e69af248e35`로 실제 병합됐다. PR metadata readback에서 CLOSED / merged=true를 확인했고, Main의 `.github/workflows/group-d-ledger-source-tests.yml`를 다시 fetch하여 `.github/workflows/agent-handoff.yml` path filter와 `tests/agent-handoff-result.test.mjs` 실행 진입점의 반영을 확인했다.
- Issue #4654에 merge SHA, exact-head CI, P3 및 P4 구분을 댓글 `7270631101`로 기록했다. P3은 기존 원장에 이미 4/4 DONE으로 판정되어 있었고 이번 병합은 해당 최종 테스트 연결을 Main에 반영한 것이다. P4는 1/4, P5 final migration audit는 미완료다.
- 다음 신규 PR #4831은 Public CI failure intake의 actor ID/login 및 head_branch exact-attempt provenance readback 변경이다. Exact HEAD `7327dc18b4de8a4cecef80f993e0b8bdb355791d` Intake Run `46288926689` SUCCESS; 497 PASS / 0 FAIL / 5 기존 SKIP, approval 210/210, maintenance preflight 48/48. 그러나 provenance 신뢰 경계 변경이며 formal review 0, inline thread 0이다. 독립 리뷰 증거가 없으므로 이 PR은 병합하지 않고 OPEN 유지했다.
- #4654 P4 재검토 결과, 연결 GitHub API 도구는 현재 Runner/Runner Group 행정 목록을 읽는 작업을 노출하지 않으며 과거 per-run job assignment는 현재 roster 증거가 아니다. P4는 기존 경계대로 1/4; Private-only 실제 host workflow guard를 완화하지 않는다.
- 담당 브랜치 변경은 이 진행 원장에 한정한다. Main, 다른 담당자 브랜치, PC/Runner/ACL/설치/Publisher/Writer/Controller 상태 및 Actions variable/schedule은 변경하지 않았다. workflow rerun과 소비된 요청 replay도 하지 않았다.
- 현재 Open PR은 #4832 병합 후 **12건**이며, Open Issue는 **10건**이다. zgmini 보조 저장소는 이전 live search에서 Open Issue/PR 0건이었다; 이번 실행에서 다시 전체 검색한 것으로 과장하지 않는다.

#### 다음 작업
1. #4831의 provenance 검증을 계속 검토하되, 독립 리뷰가 필요한 신뢰경계 변경이므로 formal review evidence 확보 전 병합하지 않는다.
2. #4654 P4의 현재 Runner admin readback 및 최신 operating/handoff receipt는 지원되는 경로가 생기거나 원본 읽기 전용 증거가 제공될 때만 진행한다. 이를 public runner/host 작업으로 대체하지 않는다.
3. 다음 Open Issue/PR은 현행 R2 기준으로 생성 시각 내림차순으로 선택한다. 다른 담당자의 작업 브랜치를 대신 동기화하거나 운영 적용하지 않는다.

### 2026-11-30 KST — PR #4831 missing-origin fail-open guard hardened

- PR #4831's initial actor/branch equality check allowed absent values on both the event and exact-attempt readback to compare equal. This did not establish that the provenance fields were present. The Public identity validator now requires a positive actor ID, non-empty actor login and non-empty head branch on both the triggering event and independently fetched exact attempt.
- New negative regression cases cover absent/invalid actor and branch on the triggering event (must be IGNORED before any API read) and on exact-attempt readback (must fail after only the one exact-attempt GET, before jobs/Issues/writes).
- First exact-head CI on 872c658c179f2cafec9b9a71bf6fbaac44cc512f failed one existing synthetic Controller B fixture because it omitted actor/head_branch. The source guard was preserved; the fixture was updated with explicit actor and branch values.
- Final exact HEAD 20cb82a59625e019dc4d050ba3af9fb8aec586d5, Intake focused regression Run 46366478161: SUCCESS; 498 PASS / 0 FAIL / 5 existing SKIP; Controller approval evidence 210/210 PASS; Maintenance Preflight 48/48 PASS.
- PR #4831 description now documents the initial failure, fixture correction, final exact-head evidence and missing-origin regression. Issue #4654 received update comment 7270686968.
- PR #4831 remains OPEN/unmerged. Formal reviews: 0; inline review threads: 0. This changes Public run-origin/provenance validation, so it is retained pending independent formal review; no self-approval or fabricated reviewer identity.
- PR #4832 is merged (Main SHA 3217b31434e5221727ddff89b4af1e69af248e35) and its test workflow change was verified in Main. Issue #4654 P3 remains 4/4 DONE; P4 remains 1/4 and P5 remains pending.
- No workflow rerun, PC/Writer/Controller effect, Runner/ACL/Actions permission or variable change, Issue intake dispatch, or consumed-request replay was performed.


### 2026-11-30 20:12 KST — lifecycle delta

- Typed open search: PC control 11 Issues / 11 PRs; zgmini 0 / 0. New open PR #4847; #4773 remains open.
- #4843: closed, merged=true, merge SHA 2e90735ca1cdf053da7ade47ff993ec68a94a53e
- #4845: closed, merged=true, merge SHA cf1f6697eb0e25e96f50ca4c5dfe90760e3c40db
- #4846: closed, merged=true, merge SHA 638c815bd0d17138cb2f3bf43fd28d1bdda5bc39
- #4847 HEAD `dd77c07147de329d84d3467523844c924f60bf23`: Draft, mergeable, 5 ahead / 0 behind current Main `638c815bd0d17138cb2f3bf43fd28d1bdda5bc39`. Intake run 46407129758 SUCCESS; Independent CAS run 46407129765 in progress at observation. Formal reviews 0. No promotion or merge while Draft and CI incomplete.
- #4773 comment 7276373658 records Writer A read-only receipt PASS, but taskLinked=false and Writer B remain unproven. Comment 7276549342 records #4846 parser source tests, not operational deployment. #4847 requires separate fresh 16-to-16 preimage and approval after source merge. Keep #4773 open; no inferred overall completion percentage.
- #4823/#4830/#4829/#4831 individually still open and mergeable=false. #4830 explicitly preserves pending Owner ACL approval; no approval transfer from closed #4827. No force sync or closure based solely on overlap.
- Lifecycle branch before this update: 84 ahead / 4615 behind. Preserve history. Next: recheck #4847 exact HEAD CI and draft disposition, then stale PR mergeability against current Main. No operational changes or other branch writes.


### 2026-12-03 08:09 KST — lifecycle readback

- Current open REST issue collections (per_page=100, fewer than 100 returned): PC-control 5 Issues / 0 PRs; zgmini 3 Issues / 1 PR. Persistent PC ledgers #68/#1743/#2426 remain open intentionally. Do not close for count reduction.
- PC #5440 closed; completion evidence https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5440#issuecomment-7361314744. #5449 closed as consolidation, not an independent implemented fix. Actual #5472 Watchdog install, #5467 Receiver install, #5473 independent A and #5474 read-only recovery inspection passed per existing completion receipt. Historical #5442 UNKNOWN preserved. No new normal B install evidenced; no artificial reinstall or fault injection required.
- PC #5450 remains OPEN: #5461 merged, exact HEAD CI 5/5 PASS; existing natural eligible follow-up not observed (recent sampled PC Failure Intake runs skipped). Preserve original event uncertainty; do not replay a PC job. #5435 active Workflow owner, latest #5471 merge and CI 4/4 success recorded; do not take over owner work.
- zgmini #1837 active process owner, #1832 active inflation owner, #1786 open policy work. PR #1838 OPEN, non-Draft, mergeable=true, exact HEAD 8f94e46bb95e06c18666feb841a58da116bbf51a: Source Secret Scan 46991588846 and Node.js CI 46991588952 both SUCCESS. No observed PR blocking condition; preserve active owner's merge scope.
- Lifecycle branch compared with main before this ledger update: diverged, 89 ahead / 5350 behind; no wholesale merge, reset, or forced synchronization. Current main AGENTS.md and 2026-12-03 independent-recovery and GitHub capability fallback rules take precedence over historical role/PC instructions.
- Next: inspect actual new #5450 eligible event evidence when present; independent task triage continues. No issue closure, PR merge, workflow replay, operating-PC write, or other owner task takeover performed during this readback.


### 2026-12-03 16:37 KST — lifecycle completion delta

- Cumulative reported lifecycle outcomes: 14 closed issues (PC #5440/#5449/#5476/#5500/#5497/#5522/#5563; web #1840/#1842/#1847/#1845/#1862/#1863/#1865), 4 merged PRs (PC #5486/#5556; web #1860/#1844). #5440/#5449 already closed at morning readback; counts include those outcomes, not all independent fixes.
- PC #5486 merge 76e612dd6e9883fe734926e920336988ebab3ed1; #5556 merge 182dc012809c54e0c4f99260fac56778b2b44e3e. Web #1860 merge 3c6ae96e085dfab7ff6919039e375a14b4d8086e, #1844 merge 15d70ca2294dc24be43cfaf1fee9bc0fb5667149. #1844 exact HEAD b87fd142 CI 4/4, browser 47046436365 local SUCCESS/live SKIPPED by explicit opt-in. Existing W06 DONE preserved; actual PENDING cause and live acceptance after change unverified. #1845/#1862/#1863/#1865 individually closed with original failure evidence, no replay.
- #5563 actual maintenance JSON 9957b6837386e67b4afd2d341813d96adfec07b8 / TXT 9d61213000c8a2563d9ceed2248432323a62029d match SUCCEEDED and target/actual SHA 4b96d79b30e56e3f8afad146bf28ed1243f1fcd8, protected state and workflow true; closed. #5567 summary PASS only; #5571 owner cleanup improvement independent.
- #5450 source fix #5461 remains merged, 14 sampled PC Failure Intake events all SKIPPED in latest 100 workflow_run sample, no eligible follow-up observed. No new failure injection, replay or global gate. #5545/#5506/#5504 independent PASS redacted; #5546 BLOCKED redacted. #5559 owns authorized detail recovery for #5545/#5546; no duplicate execution. #5589 owner Main/CI done, #5598 operating handoff pending at observation. #5599 closed with CI 3/3; merge disposition not verified. Preserve active owners.
- Next: review newly actionable issues/PRs, not repeat unchanged diagnostics. No operational writes during this ledger update.


### 2026-12-04 KST — lifecycle completion delta
- Direct cumulative: 19 issue closures, 6 PR merges, 1 superseded PR closure (26 total). Since previous ledger: PC #5563; web #1871/#1868/#1870/#1876; PC #5523 closed; #1844/#1872/#1873 merged; #1867 closed superseded. Earlier counts retained; owner-completed work excluded.
- #1873 exact head 6d9d0228 CI 4/4, squash d338d8d3; production observation Run 47131408015 predates merge, 2 lines/0 extrema at both viewports. #1867 comment 7382263897. #1877 owner closed; exact deployment ID remains unverified.
- #1876 original regression failed literal margin; existing fix e5995374 CI 3/3, exact test PASS Job 144374750795, comment 7383720672. #5523 JSON/TXT readback PASS, comment 7384914694, no writes/replay.
- #5571 candidate stale relative to #5613 observed execution 164262a; support comment 7384821913, no install. #5450 four natural successful Board runs, Selector skipped, comment 7385011163; nonblocking.
- #5504/#5506/#5545 PASS redacted; #5546 BLOCKED redacted. Detailed outcomes remain unverified; existing #5559 recovery scope, no replay. #5610/#5613/#5567/#5515 summary only, no full inventory claim. Active owners retained.


### 2026-12-04 KST — lifecycle delta
- Direct cumulative 28: 20 issue closures, 7 PR merges, 1 superseded PR closure. Web #1878 merged 856242231824c06fd552526ac5c503280920d576; #1879 closed. Exact deployment identity remains unverified.
- PC #5617 owner merged f3ab67afc5205fba3468bc42ff6aab507e22236e; exclude from direct totals. Operational installation and warning diagnosis remain unverified.
- #1786 additional Writer hardening DEFERRED by lifecycle prioritization; existing retirement preserved, no new installation or provider replay. No demonstrated active dependency failure.

- Direct cumulative 30: 22 issue closures, 7 PR merges, 1 superseded PR closure. #5613 and #5567 closed after exact Main JSON/TXT readback (8 files), request/job/status/execution SHA matched. Closure comments 7386460807 and 7386463804. SUMMARY_ONLY preserved; no full inventory assertion or replay. #5571 owner DONE with actual #5620/#5621 installation and cleanup evidence; excluded from direct totals.

- Direct cumulative 31: 22 issue closures, 8 PR merges, 1 superseded PR closure. #5826 exact head d986e5d2414f313446dfdb8caf4534c38dc6e4ca CI 3/3, mergeable clean on refreshed read, squash 8d35a8dcd08a1b148659e4265cfdf61160ad8dfa. Source only, no installation. #5827 owner merged, CI 4/4, excluded from direct count.

- Direct cumulative 32: 22 issue closures, 8 merges, 2 superseded PR closures. Web #1958 closed after explicit replacement #1960 exact head 0923f3e711797d8c7547bd003c734dd11136fd90 CI 3/3 success; comment 7407899731. Original scan finding not classified; no production approval or installation. PC #5648 closed by owner. #1898 current main regression command restored inline; initial stale assertion mismatch no longer reproduced by current command shape; exact historical fix verification pending.
