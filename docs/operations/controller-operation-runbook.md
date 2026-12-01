# Controller 운영·갱신 재사용 절차

**2026-12-02 현행 우선:** [Owner 승인 면제·조건부 승인 정본](owner-approval-policy.md)을 적용한다. 코드·PR·Issue·A/B 작업의 추가 승인 조건은 폐기하며 기술적 인증·정확한 실행 명세·CAS·단회 실행·백업/복구는 유지한다. 아래 과거 승인 보류는 현행 면제 작업의 선행조건이 아니다.

이 문서는 독립 Controller의 반복 작업에서 사용하는 현행 진입점이다. 실행 계약은 [A·B·C 실행](independent-controller-abc.md), 승인 범위는 [개발·실행 적용 기준](development-unblock-standard.md)을 따른다. 한 대의 운영 PC와 기존 Watchdog·Maintenance Receiver를 재사용한다.

## 먼저 확인할 것

1. 이 문서에서 기존 경로·도구를 선택한다. 매번 과거 이슈·전체 대화에서 구현 방법을 다시 발굴하지 않는다.
2. 이번 작업의 마지막 유효 원장/영수증과 실제 변경 대상만 확인한다. 기존 검증을 취소하거나 처음부터 반복하지 않는다.
3. 설치가 필요한 경우 실제 설치 manifest의 source SHA와 바이트, 새 목표의 정확한 변경분을 대조한다. 아래의 날짜가 있는 증거를 현재 설치 preimage로 복사하지 않는다.

Source Main 병합, PC 설치, 실제 operation 실행은 서로 다른 완료 상태다. 문서·CI 통과만으로 운영 반영을 선언하지 않는다.

## 여섯 단계의 재사용 기준

| 단계 | 이미 정해진 공통 방법 | 이번 변경에서만 수행할 일 |
| --- | --- | --- |
| 1. Manifest 구성 | 아래의 기존 계약·함수·파일 형식을 재사용한다. 생성 구조를 새로 연구하지 않는다. | 실제 installedSha, targetSha, 변경 파일/해시, 기존 승인 범위, 복귀 대상을 채운다. |
| 2. 의존성 | 기존 import closure와 설치 delta 검사를 재사용한다. | 바뀐 모듈의 전이 의존성과 실제 설치될 Git tree를 확인한다. |
| 3. 최소 변경·검사 | 설치된 정상 모듈을 보존하고 관련 기존 검사·CI를 사용한다. | 새 기능/실제 차이에 해당하는 파일과 회귀만 검증한다. |
| 4. 운영 반영 | 기존 Maintenance Receiver와 독립 Watchdog 경로를 재사용한다. | 필요한 정확한 변경만 단회 요청으로 적용하고 원장을 관찰한다. |
| 5. 실제 기능 확인 | 요청 저장·접수·설치·실행 결과를 구분하는 기존 증거 형식을 쓴다. | 새 인벤토리 등 이번 기능을 실제 실행해 결과와 무변경/효과 범위를 확인한다. |
| 6. 기록 | 원본 업무 이슈와 중앙 #68을 사용한다. | 결과 ID/해시/남은 범위를 남기고 공통 계약이 달라진 경우에만 이 문서를 갱신한다. |

이 표는 새 승인 Gate가 아니다. 단순 조회·문서 수정·이미 완료된 항목에 설치 단계를 강제하지 않는다. 15/20/25/25/10/5 같은 작업 비중은 특정 작업의 예상치일 뿐 공통 완료율이나 필수 검사 수가 아니다. 이미 완료된 단계를 다시 미완료로 계획하지 않는다.

## B급 Controller 갱신의 공식 구현 위치

| 용도 | 기존 정본 |
| --- | --- |
| 변경 후보·Git 바이트 해시 분석 | [tools/controller-update-plan.mjs](../../tools/controller-update-plan.mjs): analyzeControllerDelta(), planFromGit() |
| 설치 Manifest | approvals/controller-updates/<targetSha>.json, schema ZGMINI_PC_UPDATE_V1 |
| 선택 설치 source 핀 | approvals/controller-selective-targets/<targetSha>.json, validateControllerSelectivePin() |
| 파일 목록 fingerprint·입력 검증 | [tools/maintenance-contract.mjs](../../tools/maintenance-contract.mjs): manifestFingerprint(), validateUpdateRequest() |
| 요청 본문 생성 | maintenance-contract.mjs의 prepareControllerUpdateRequest(), [tools/maintenance-request.mjs](../../tools/maintenance-request.mjs)의 prepareMaintenanceIssue() |
| 전이 의존성·설치 범위 | maintenance-contract.mjs의 controllerImportScanRoots(), validateControllerImportClosure(), validateControllerOnlyInstallDelta() |
| 제출·응답 유실 회수 | maintenance-request.mjs의 prepare / submit / reconcile / verify; [기존 상세 절차](../CONTROLLER_AUTO_UPDATE.md) |
| 실제 갱신·백업·복구 | [tools/update.mjs](../../tools/update.mjs)와 기존 Maintenance 원장; Watchdog는 같은 요청의 결과를 추적한다. |

controller-update-plan은 읽기 전용 변경 분석이며 완성된 승인 Manifest를 발행하거나 설치하지 않는다. maintenance-request의 prepare는 기존 Manifest에서 요청을 만드는 도구이며 Manifest 생성기나 설치기가 아니다. 이 둘을 혼동해 새 구현이 필요하다고 판단하지 않는다.

Manifest는 최소한 installedSha/targetSha, allowFiles의 정확한 경로·SHA-256, approval의 업무 범위·참조, checks의 target/fingerprint, backup/rollback, postOperation/source를 기존 검증 함수의 형식에 맞춘다. 선택 설치라면 selectiveSource와 해당 source 핀을 함께 일치시킨다. 세부 필드의 허용 여부는 현재 maintenance-contract.mjs가 정본이다.

검증된 구조 예시는 [d3cdc35a 갱신 Manifest](../../approvals/controller-updates/d3cdc35afaf0d741b51ff29e7890b2a2372372a6.json)와 [동일 목표의 선택 설치 핀](../../approvals/controller-selective-targets/d3cdc35afaf0d741b51ff29e7890b2a2372372a6.json)이다. 이는 구조·과거 증거의 예시이며 새 작업에 그 SHA·해시·승인을 복사하거나 같은 요청을 재실행하지 않는다.

## 독립 경로와 완료 판정

- A: pc-independent-job + pc-independent 라벨, 기존 ZGMINI_PC_JOB_V1 본문과 설치된 등록 operation. 실제 결과의 executionRoute=INDEPENDENT_WATCHDOG를 확인한다.
- B Controller 갱신: pc-controller-update의 기존 pc-maintenance 라벨·본문을 유지하고 pc-independent 라벨을 추가한다. 제출 도구의 반환 봉투를 사용하고 requestId/본문/manifest 해시를 임의 조립하거나 바꾸지 않는다. 기존 Windows 출처가 확인된 Maintenance Receiver가 효과를 실행하고 Watchdog는 원장을 추적한다.
- C: [A·B·C 실행 계약](independent-controller-abc.md)의 등록 경로를 따른다. 모든 개별 시스템 작업의 운영 검증이 끝났다는 뜻은 아니다.
- Owner 인증·정확한 효과·실제 CAS·공유 잠금·단회 Claim·백업/복구를 해당 효과에 적용한다. 등급만으로 새 승인을 반복 요구하거나 Candidate/Standing Policy/15분 Preflight 연쇄를 되살리지 않는다.
- 요청 저장 확인은 설치 성공이 아니다. B 원장 완료와 사후검사, 새 operation의 실제 결과를 각각 확인한다.
- 응답 유실은 기존 요청·원장·영수증을 조회해 회수한다. RUNNING/UNKNOWN/BLOCKED 요청을 결과 확인 없이 반복하지 않는다. 완료된 복구 lease를 다시 만들거나 과거 효과를 반복하지 않는다.

## 확인된 운영 기준과 후속 범위

아래는 **2026-12-01에 확보한 유효 증거**다. 향후 설치가 바뀌면 새 증거로 이 절을 갱신하되 과거 증거는 이력으로 유지한다. 과거 SHA와 현재 설치가 다르다는 이유만으로 장애로 판정하지 않는다.

| 항목 | 확인된 결과·근거 |
| --- | --- |
| A/B/C 정책 및 설치 | Controller d3cdc35a…, Maintenance/Watchdog ea292662…, 독립 번들19개. [실PC 설치·검증 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7302630765) |
| 실제 독립 A | [#5150](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5150), PASS / RUNNER_COMMAND_EXECUTED, INDEPENDENT_WATCHDOG |
| 실제 승인 B | [#5147](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5147), PASS / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED; [#5148](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5148) 사후검사 PASS |
| 진단 정확성 | [PR #5151](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5151): 완료 archive projection, 정확한16/19개 관측, CI PR 연결 보정. [종합 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7303168837) |
| WP-06 새 인벤토리 | [#5064](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5064)에 설치·실행의 미검증 범위를 유지한다. 기존 #5069 일반 Runner 결과가 새 독립 operation의 실실행을 대신하지 않는다. |

WP-06의 과거 3524743d… 3파일 overlay는 이전 Controller 0323d475… 기반이다. 새 설치에 그대로 적용하지 않고 실제 설치 정상본과의 필요한 차이만 구성한다. 새 기능의 설치·실행 미완료와 이미 검증된 독립 Controller 경로 전체의 장애를 구분한다. Manifest 구조 조사·Watchdog 재설치·전체 과거 이슈 검색을 반복 선행조건으로 만들지 않는다.

## #5064 운영 수용 증거 갱신 — 2026-12-02

[범위별 실제 확인 결과](../../results/5064-operational-acceptance-20261202.json)를 재사용한다. 기존 실제 작업 #5183·독립 A/B와 #4938 완료 archive를 대조했고 Runner6개 online/idle, Main 보호 비활성·Ruleset 없음·Environment0개를 공식 API로 확인했다. 별도 운영 작업·복구·설정 변경은 수행하지 않았다.

P2/P5 전체 경로는 실제 정상 업무가 생기는 범위에서 이어 확인하며 새 WP-06 operation 설치 성공으로 확대하지 않는다. Runner group은 실제 Job의 Default 관측과 현재 API roster를 구분하며 전체 현재 그룹 구성원은 미검증이다. 이 잔여 항목은 개발 Gate가 아니며 해당 라우팅 변경·장애/설정 변경 때 필요한 범위만 조회한다. Recovery는 실제 승인 source f4099d24…의 완료 증거이며 모든 이후 버전의 실실행을 의미하지 않는다.
