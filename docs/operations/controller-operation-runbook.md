## 승인된 개발 업무 연속 실행 (#8656)

CI·병합·정확한 설치 요청·운영 검증·원장·종결은 [이벤트 연속 실행 지침](event-orchestration.md)을 재사용한다. 최초 고정 정책 이후에는 기존 Workflow와 Owner 요청을 재사용하며 동일 설치를 중복 요청하지 않는다. Controller-only 범위, 정확한 SHA/manifest, 실제 영수증과 #8074 검증은 유지한다.

## 개발·운영·복구 경로 분리

기능별 API·HTTP 집계는 [#1980 실제 운영 정본](functional-provider-health-1980.md)의 기존 A/B, Native 실행, SQLite→D1→API, PC·모바일 증거와 재사용 가능한 검증 스크립트를 따른다. 동일 source·설정의 완료 증거를 재사용하고 설치·미확인 데이터·공개 조회 도구 한계를 전체 장애로 확대하지 않는다.

**Writer 준비 실행:** 기존 로컬 `--prepare` 결과가 필요하면 [독립 준비 요청](writer-b-execution-routes.md#독립-읽기-전용-준비-요청)을 사용한다. 일반챗의 로컬 세션 부재를 곧바로 사용자 수동 실행 대기로 바꾸지 않는다. 설치와 준비의 권한·실행 결과는 구분한다.

**Writer B 경로 선택:** [Writer B 실행 경로 정본](writer-b-execution-routes.md)에 독립 경로의 미구현 범위, 기존 Workflow 접수 조건, 일반 ChatGPT의 기능별 판단 기준을 명시한다. 독립 B 전체 허용과 개별 설치 어댑터 구현을 혼동하지 않는다. 기존 경로가 사용 가능하면 새 어댑터 구현을 해당 업무의 추가 선행조건으로 만들지 않는다.

**운영 적용 확인:** [실제 성공 사례](independent-recovery-lanes.md#실제-운영-적용성공-사례--2026-12-03)와 [증거](../../results/independent-recovery-lanes-20261203.json)를 재사용한다. Controller/Receiver 설치본을 바꾸지 않고 #5363 잠금 복구를 독립 실행했다. 일반 ChatGPT는 등록된 Issue 요청을 사용하고 사용자 수동 Windows 실행을 먼저 요구하지 않는다.

[독립 복구 계약](independent-recovery-lanes.md)을 따른다. 일반 Watchdog 상태 PAUSED를 모든 작업의 중단으로 확대하지 않는다. 독립 복구 수신은 별도 프로세스의 INDEPENDENT_RECOVERY_STATUS.json에서 source·PID·heartbeat·요청별 결과를 확인한다. Controller 설치 잠금이 있어도 인증된 복구 조회/재조정 경로는 유지하며 기존 CAS와 실제 Windows 운영자 출처 검증을 실행기 안에서 수행한다. 구버전 Receiver의 사건별 지원 여부를 새 전역 승인/수동 실행 조건으로 복원하지 않는다.

## GitHub 연결 도구의 일부 기능 미지원

현재 기능별 지원 여부를 판정하고 [GitHub 대체 실행 절차](github-capability-fallback.md)를 따른다. 신규 Workflow 실행 미지원은 연결 부재나 Controller 장애가 아니다. W06은 기존 CLI 실행 및 고정 Issue #1813 Run 46938073095의 실제 실행·결과 회수가 검증됐다. PC Controller 갱신을 선행조건으로 요구하지 않고 미검증 경로를 실행 가능으로 보고하지 않는다. 전송 결과가 불명확하면 원본 상태를 확인하고 경로를 바꿔 중복 실행하지 않는다.

# Controller 운영·갱신 재사용 절차

**2026-12-02 현행 우선:** [Owner 승인 면제·조건부 승인 정본](owner-approval-policy.md)을 적용한다. 코드·PR·Issue·A/B 작업의 추가 승인 조건은 폐기하며 기술적 인증·정확한 실행 명세·CAS·단회 실행·백업/복구는 유지한다. 아래 과거 승인 보류는 현행 면제 작업의 선행조건이 아니다.

이 문서는 독립 Controller의 반복 작업에서 사용하는 현행 진입점이다. 실행 계약은 [A·B·C 실행](independent-controller-abc.md), 승인 범위는 [개발·실행 적용 기준](development-unblock-standard.md)을 따른다. 한 대의 운영 PC와 기존 Watchdog·Maintenance Receiver를 재사용한다.

## 먼저 확인할 것

1. 이 문서에서 기존 경로·도구를 선택한다. 매번 과거 이슈·전체 대화에서 구현 방법을 다시 발굴하지 않는다.
2. 이번 작업의 마지막 유효 원장/영수증과 실제 변경 대상만 확인한다. 기존 검증을 취소하거나 처음부터 반복하지 않는다.
3. 설치가 필요한 경우 실제 설치 manifest의 source SHA와 바이트, 새 목표의 정확한 변경분을 대조한다. 아래의 날짜가 있는 증거를 현재 설치 preimage로 복사하지 않는다.

Source Main 병합, PC 설치, 실제 operation 실행은 서로 다른 완료 상태다. 문서·CI 통과만으로 운영 반영을 선언하지 않는다.

## 복구·장애 개선은 실제 실행 결과까지 이어간다

사용자가 문제 해결·복구·운영 적용을 요청한 작업의 종료 조건은 해당 목표의 실제 결과다. 지침 확인·기존 조사 반복·상태 보고·소스 PR 병합을 운영 복구 완료로 대신하지 않는다. 문서만 고치는 요청이나 명시적인 소스 전용 요청은 그 범위에서 종료할 수 있다. 운영 해결 요청을 담당자가 임의로 소스 전용으로 축소해서는 안 된다.

1. **마지막 완료점부터 실행한다.** 원본 이슈·진행 중 requestId/Claim/checkpoint·유효한 결과를 재사용하고 지금 남은 다음 필수 행동 하나를 수행한다. 이미 원인이 입증됐다면 같은 조사·집계·Manifest 구조 확인을 반복하지 않는다.
2. **진단은 기존 독립 경로로 실제 수행한다.** 대상 사건과 고정 읽기 범위가 확인되면 설치된 독립 Controller/Watchdog의 등록 A 진단을 우선 사용해 원본 결과·영수증을 회수한다. 접근 도구만 막히면 기존 무료 인증 경로·기존 실행기로 전환한다. 실제 진단을 수행하지 않고 경로가 있다는 사실만 보고하지 않는다.
3. **사건별 제한을 발견하면 개선한다.** 실행기가 과거 한 사건만 지원해 현재 목표를 처리하지 못하면, 그 제한과 유지할 기술적 보호를 구분한다. 현재 사건의 정확한 명세·식별자·source/preimage·결과 연결을 처리하도록 필요한 최소 계약/어댑터를 구현하고 관련 회귀를 수행한다. 코드 수정 권한이 있는 면제 업무를 추가 Owner 승인이나 일반적인 “사용자 수동 실행 필요”로 돌리지 않는다. 과거 고정 SHA를 현재 사건에 복사하거나 allowlist·인증·CAS를 끄고 임의 명령 실행으로 우회하지 않는다.
4. **필요한 운영 반영까지 진행한다.** 실제 목표를 막는 결함을 고쳤고 그 수정이 PC 실행기에 필요하면 기존 단회 B 갱신/인계와 정확한 효과·무결성·CAS·Claim·백업/복구로 적용한 뒤 실제 실패 경로에서 확인한다. “Main 병합은 설치가 아니다”는 다음 필요한 설치·검증을 계속하라는 구분이며 여기서 멈출 사유가 아니다. 반대로 현재 목표와 관계없는 정상본 재설치나 증거용 가짜 장애·복구는 만들지 않는다.
5. **실제 결과를 원본에 반환한다.** 실제 상태와 변경/무변경·결과 위치·미해결 범위를 기록한다. 이미 실행 중이거나 결과 불명인 효과는 기존 원장 조회/reconcile/resume부터 수행한다. 같은 효과를 재제출하지 않는다.

operator-only/Windows-only는 기존 인증된 실행 환경의 조건이지 자동으로 사용자 수동 실행을 요구하는 규칙이 아니다. 담당자가 그 환경의 공식 도구를 사용할 수 있으면 직접 수행한다. 실제 사람만 가능한 인증·물리 조작, 사용자에게 남겨 둔 조건부 시스템 결정 또는 유효한 실행 수단의 부재가 확인된 단계만 구체적인 근거와 필요한 행동을 설명한다. Windows/도구 보안 제한을 우회하지 않는다.

지원 작업자는 배정받은 공통 병목의 구현·검증과 필요한 기존 경로의 실제 진단/적용을 수행할 수 있다. 진행 중인 원담당자의 요청을 중복 실행하거나 무단으로 인수·종결하지 않는다. 공통 병목 해소와 원담당자의 개별 업무 완료는 구분하며, 실제 동시 작업 충돌만 해당 효과에 한정해 조정한다.

실제 결과가 없으면 새 작업 완료를 보고하지 않는다. 단계·분모·완료 증거가 없는 “90% 유지” 같은 진행률은 반복하지 않고 마지막 완료점·이번 수행/결과·현재 미해결 원인·실제 cwd와 다음 완전한 명령 또는 정확한 요청 명세를 남긴다. 진단 대상 사건이 아직 특정되지 않았다면 관련 원본에서 먼저 식별하고, 끝내 확인되지 않는 값만 구체적으로 요청한다. 대상을 추정해 복구를 실행하지 않는다.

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

## #5259 사후검사 진입 거부의 실제 진단 — 2026-12-02

원본 #5259의 대상/현재 설치는 86c4d6a…이며, 원래 #5262 / Run46720104382 / Job142903021388은 실제 실행됐지만 첫 Public A 설치 검증에서 종료코드2로 거부됐다. Entry·결과 업로드는 실행되지 않았다. PC 원장의 기존 postcheckLink=NO_RUN은 그 Run 생성 전 관측이므로 최신 실행 사실을 대신하지 않는다.

기존 독립 Windows 복구 도구의 inspect를 원본 requestId와 실제 checkout의 git rev-parse HEAD로 실행했다. RECOVERY_REQUIRED, DEAD_INSTALL_OWNER=true, MAINTAINER_BYTES=true, 현재 설치 target일치를 읽기 전용으로 확인했으며, 전환이 이미 있어 PREVALIDATION_ONLY=false였다. 이 상태는 abort-untouched나 잠금 삭제 대상이 아니다. generic inspect와 사건 전용 inspect-installed/reconcile-installed의 지원 범위를 구분한다.

공통 결함은 Public A preflight의 과거 고정 SHA 목록에 정상 신규 설치가 없다는 점이었다. 기존 핀 경로는 유지하고, 새 설치는 Main의 정확한 실행 명세·selective pin·불변 Git commit/tree/blob과 설치된 모든 파일의 SHA-256/Git blob을 대조한다. 검증기는 Workflow에 고정한 불변 Blob SHA를 검증한 뒤 로드하며 API는 기존 토큰의 고정 저장소 GET만 사용한다. 인증·파일 무결성·원본 lease/Claim·사건별 복구 보호를 해제하지 않는다.

이 진단과 preflight 검증 성공은 원본 B의 성공 또는 lease 복구 완료가 아니다. 원래 UNKNOWN/실패 Run/원장은 보존하고 원담당자의 실제 복구·재개 결과와 구분한다. #5259/#5262를 재제출하거나 당시 실패한 Workflow를 무작정 재실행하지 않는다.

## 복구 실행 경로 카드 — 2026-12-02

이 절은 실제 성공 사례와 현재 지원 범위를 연결한다. 새 승인 또는 필수 전역 검사가 아니다. 원본 사건이 다른 경우 과거 requestId·SHA·CAS·proof를 복사하지 않는다.

| 상태 | 기존 실행 경로 | 실제 근거 / 경계 |
| --- | --- | --- |
| 사후검사 결과 불명 | 원본 B 영수증과 기존 postcheck Issue, Run/Job, 운영 원장 대조 | [#5259 진단](../../results/controller-postcheck-5259-diagnostic-20261202.json), Run 46720104382 / Job 142903021388. NO_RUN 관측시각과 실제 Run 생성시각 구분. |
| 전환 여부 불명 | 기존 독립 Windows의 generic inspect | #5259 실제 읽기 전용 실행, RECOVERY_REQUIRED, operationalWrites=0. |
| 설치 목표 일치 + 사후검사 UNKNOWN | 설치 상태 재조정 후보; 기존 사건 지원 여부 및 정확한 proof 확인 | [#4938 실제 완료](../../results/development-unblock-20261201.json): RECOVERED_INSTALLED_STATE, 원본 역사 보존, lease archive, 15항목 확인. |
| 사전검증 전 무변경 실패 | 기존 abort-untouched 계약 | CONTROLLER_AUTO_UPDATE.md의 #319 실제 성공 사례. 전환된 #5259에는 적용 불가. |
| 알려진 실제 진단 FAIL | 기존 백업 및 rollback 계약 | UNKNOWN만으로 rollback 하지 않는다. |

### 실행 명령과 환경

기존 인증된 독립 Windows 운영 환경의 실제 checkout에서 수행한다. 아래는 일반챗 Linux나 Actions runner에서 실행하는 명령이 아니다. 직접 접근 불가이면 [독립 A/B/C 계약](independent-controller-abc.md)의 등록된 요청 경로 및 [무료 대체 실행 절차](../FREE_TOOL_FALLBACK_RUNBOOK.md)를 사용한다. 실제 등록 operation이 없으면 정확한 범위의 어댑터 개선 대상으로 처리하며 임의 원격 명령 또는 사용자 수동 실행을 기본값으로 만들지 않는다.

PowerShell 문법 예시(기존 운영 세션에서만; 새 설치나 권한 상승 없음):

```powershell
Set-Location 'E:\ZGmini\projects\zgmini-pc-control'
$source = (git rev-parse HEAD).Trim()
# $requestId: 원본 B 영수증의 정확한 requestId를 먼저 설정한다.
& 'E:\ZGmini\runtime\node.exe' 'tools/maintenance-recovery.mjs' inspect --request-id $requestId --source-sha $source
```

[maintenance-recovery.mjs](../../tools/maintenance-recovery.mjs)의 main은 Windows 독립 환경, source ancestry, 실행기 원본 바이트를 검사한다. inspect는 읽기 전용이다. 출력이 NO_ACTIVE_INSTALL_LEASE이면 기존 완료 archive와 영수증을 확인하고 새 복구를 실행하지 않는다. inspect-installed 및 reconcile-installed는 fixedInstalledRecoveryCase(id)와 정확한 실행 명세/증거를 요구한다. generic inspect의 성공을 신규 사건의 installed reconciliation 지원으로 간주하지 않는다.

### CAS 및 운영 증거 지도

아래는 기존 reconcileInstalledRecoveryFixed의 일곱 입력이다. 운영 PC의 보호된 읽기 전용 관측으로 원본 바이트를 해시하고 공개 기록에는 비밀 원문 대신 허용된 digest/상태만 남긴다. 경로는 현재 코드의 고정 root 기준이며 현재 사건의 id로 해석한다.

| CAS | 상대 경로 / 기준 root |
| --- | --- |
| ledger | pc-maintenance/ledger/<id>.json |
| owner | pc-maintenance/leases/controller-install/owner.json |
| marker | pc-maintenance/leases/controller-install/RECOVERY_REQUIRED.json |
| backlog | pc-maintenance/backlog/<id>.json |
| snapshot | pc-control/backups/controller-update-<id>/snapshot/host.json |
| protection | pc-control/backups/controller-update-<id>/PROTECTED_BEFORE.json |
| writer | E:/ZGmini/data/pc-writer/config.json |

root는 E:/ZGmini/automation이다. 기존 #4938 관측 함수와 classifyInstalledReconciliationProof를 참고한다. CAS 외에도 dead owner 및 marker 연결, 실제 전체 Controller/maintenance 바이트, active Workflow, backlog reconciliation, Supervisor/Runner, protected Writer, 실제 A receipt를 검증한다. 오래된 관측치를 실행 직전 CAS로 사용하지 않는다.

### 등록 실행기와 재개

- 독립 A: 제목 pc-independent-job, 라벨 pc-independent, ZGMINI_PC_JOB_V1 본문(등록 operation 및 정확한 source). [#5150 실제 PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5150). 독립 B: pc-controller-update, pc-maintenance + pc-independent, 공식 prepare/submit/reconcile/verify. [#5147 실제 PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5147).
- 설치 상태 복구의 기존 등록 제목은 pc-controller-installed-recovery 및 pc-independent-installed-recovery이다. [독립 실행 계약](independent-controller-abc.md)을 참조하되 실제 설치된 handler의 schema·필수 라벨·case 지원을 확인하기 전에는 추정 JSON을 제출하지 않는다. #4938 전용 [운영자 패킷](../../tools/operator-packets/w04-4938-recovery-once.mjs)은 해당 사건에만 고정되어 있으며 현재 #5259 명령으로 재사용할 수 없다. 과거 패킷 준비 기록과 최종 완료 증거의 source SHA를 혼동하지 않는다.
- 신규 사건 미등록이면 maintenance-recovery.mjs의 fixedInstalledRecoveryCase/reconcileInstalledRecoveryFixed 및 maintenance-agent.mjs의 INSTALLED_RECOVERY_CASES, 해당 독립 Watchdog handler의 scope와 proof binding을 검토한다. 필요한 최소 변경과 관련 회귀를 수행하고, 활성 lease를 임의 해제하지 않는다. 기존 설치/인계 경로가 lease에 의해 거부되는 경우 현재 설치된 독립 복구 실행기의 실제 지원 여부를 확인하고 그 경로가 없으면 어댑터 개선 및 운영 반영을 계속한다. 검증되지 않은 대체 경로를 운영 가능으로 기록하지 않는다.
- 정확한 복구 명세는 approvals/maintenance-recoveries/<id>.installed.json의 현재 계약을 따른다. 과거 #4938 명세의 승인 값을 현재 사건에 복사하지 않는다. 사람의 추가 승인은 현행 정책의 조건부 효과에만 적용한다.
- 결과 회수: 원본 B/사후검사 댓글과 results/maintenance-<id>.json/.txt, 독립 durable receipt independent-job-<Issue 번호>.json, PC 복구 완료 기록을 대조한다. RECOVERED_INSTALLED_STATE 및 archive owner/marker readback, 원본 ledger 보존, 현재 잠금/Claim 상태와 실제 runtime을 확인한다. 역사적 UNKNOWN을 PASS로 덮어쓰지 않는다.
- 재개 기록에는 원본 Issue/requestId, 마지막 유효 증거, 실제 환경/cwd, 다음 정확한 명령 또는 검증된 요청 본문, CAS drift/동시 Claim/UNKNOWN 중단 기준을 남긴다. 기존 요청을 반복 제출하지 않는다.

**현재 #5259 경계:** generic inspect와 85파일 Tree/Blob 진단은 실제 확인됐다. 현재 사건 전용 복구 명세, fresh seven-value CAS, 설치된 복구 handler 지원, 실제 archive 완료는 아직 입증되지 않았다. 위 절은 문서화된 실행 경로이며 #5259의 복구 성공이나 원본 B PASS를 선언하지 않는다.

## 불변 Core 버전 준비·전환 (#5900)

[정확한 실행 경로와 Native effect 계약](immutable-core-release.md)을 따른다. 실행 중인 Core의 버전은 유지하고 다음 Task만 새 불변 버전을 선택한다. 등록 영수증과 실제 작업 성공을 구분한다. 일반챗은 #6038의 독립 B 7필드 성공 요청을 재사용하되 신규 작업에는 자신의 정확한 A/효과/고유 ID를 사용한다. Native의 준비·전환·복원에 Legacy drain 또는 mutable helper 선설치를 기본 요구하지 않는다. 조회는 선택/실행 pin/Legacy source를 구분하며 092의 Legacy 비교를 Native 검사로 사용하지 않는다. 공유 last-run은 PID/source/시각/계보와 publication event를 대조한다. 정확한 원격 Native 조회가 지원되는지는 실제 설치 계약에서 확인한다.


## 무변경 실패 후 동일 승인 효과 재처리

CONTROL_DIRTY로 실제 변경 전에 중단된 설치는 [원본 증거·후속 Owner 요청 이어받기](controller-untouched-successor.md)를 사용한다. 원본 claim/ledger 삭제·직접 apply·Manifest 변경 없이 기존 Receiver가 판정한다.
