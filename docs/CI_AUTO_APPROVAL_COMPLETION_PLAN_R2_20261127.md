# ZGMINI A/B 자동 승인 시스템 — 전체 잔여 작업 실행계획 R2

- 최초 작성: **2026-11-27 KST**
- 담당: 자동화 프로세스 전문가
- 관리 저장소: `ansqhd5774-Choi/zgmini-pc-control`
- 전용 계획 브랜치: `codex/pc-automation-process-improvement-20261119`
- 소스 기준: 수정 직전 양쪽 최신 `main`; 공통 지침 `AGENTS.md`, `docs/PC_AUTOMATION_STANDARD.md`
- 최초 설계: [`docs/CI_AUTO_APPROVAL_DESIGN_R1.md` (`main`, 2026-11-25 최초 작성)](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/CI_AUTO_APPROVAL_DESIGN_R1.md)
- 본 문서의 역할: 원본 설계 5·6단계의 Controller B 파일럿을 **전체 A / Controller B / Writer B 운영 완료**까지 연결하는 실행 관리 원장. 원본 승인/설치/완료 기록을 초기화하거나 새 운영 권한을 생성하지 않는다.
- **최종 목적:** 기존 승인된 A급 및 두 B급을 GitHub CI 이벤트로 자동 검증·명세 발행·정규 제출·PC 실행·결과 회수까지 운영한다. Controller B 1건 성공은 중간 실증일 뿐 전체 완료가 아니다.

## 1. 검증된 현재 기준과 진행률

| 영역 | 기존 확보한 사실 | 운영 잔여 |
|---|---|---|
| 원본 R1 설계 | 2026-11-25 작성. CI 주체·기존 승인 재사용 확정 | 전체 A/B 종단 결과 필요 |
| Controller B 소스 | CI publisher `PR #3970` 병합, 정책-only 유지보수기 `#4024` 및 읽기 검증 `#4025` 완료 | **자동 발행·정규 제출·Windows 실행 증거 미확보** |
| Controller B 설정 | #4029: `ZGMINI_CI_CONTROLLER_B_ENABLED=false`, `ZGMINI_CI_CONTROLLER_B_POLICY` 미구성 | 승인 원본/독립 신뢰 정책 검증 및 정규 활성화 |
| 중복 방지 | R2 기존 Controller B `#4036`이 수동 접수됨 | 기존 요청 재발행·가짜 무인 성공 금지 |
| 수동 Owner 댓글 | `#4038`은 불필요한 수동 Gate로 2026-11-27 종결 | 재개·재요구하지 않음 |
| A 자동 발행 | 기존 `pc-job`/Runner·허용 operation 존재 | CI 무인 자동 발행·결과 회수의 실제 증거 필요 |
| Writer B 자동 발행 | 기존 Writer B 검증기/신뢰 수신기 존재 | CI 무인 자동 발행·설치·결과 회수의 실제 증거 필요 |

과거 **75%는 개발 진행 추정치**이며 운영 완료율이 아니다. 현재 A·Controller B·Writer B 각각의 **신규 CI 무인 종단 완료 증거는 미확인**이다. 별도 증거 없이 정량적 완료율을 부여하지 않는다.

## 2. 작업 패키지 및 순서

### P0 — 마지막 유효 완료점·자동화 권한 지도

1. 원본 설계 5·6단계, 최신 main과 실제 설치된 Runtime, 기존 승인/요청/영수증을 비교한다.
2. A / Controller B / Writer B별 자동 발행 진입점, 인증된 제출 주체, 기존 수신기, 단회 원장, 현재 장애 입력을 도식화한다.
3. 기존 PASS·설치·CI 증거를 재사용하고, 동일 A 조회·소스 검사를 반복하지 않는다.
4. 완성된 코드와 실행하지 못한 코드를 구분한다. 단순 권한·정책 미구성을 설치 결함으로 단정하지 않는다.

**종료 증거:** 세 효과의 연결/미연결 지점과 정확한 원본 코드 조건.

### P1 — 기존 승인 원본·공통 인증 검증

1. 기존 Owner 업무 승인, 보호된 승인 핀, SHA256, 범위·파일·브랜치·버전, 실제 CI 계보를 필요한 효과별로 검증한다.
2. CI 자체를 Owner로 가장하지 않고 기존 정규 수신기·auth·manifest·CAS·lease·복구 계약을 보존한다.
3. `owner-delegation.mjs`의 특정 댓글 증거 형식을 전 업무의 유일한 필수 신규 Gate로 전제하지 말고, **기존 승인 증거의 신뢰성 있는 공급 방식**과 독립 검증 가능한 실제 경로를 구분한다. 검증기 삭제, 위조, 임의 정책 pin 발급은 금지한다.
4. 기존 권한 내 해결 가능한 부분을 최소 코드 변경 및 회귀시험으로 해결한다. 새로운 관리자·보안 권한이 필요한 정확한 효과만 별도 BLOCKED로 둔다.

**종료 증거:** 범위 내 업무 PASS / 범위 밖·위조·누락 REJECT 회귀 및 실제 원본.

### P2 — Controller B 단회 자동 발행 파일럿

1. 현재 CI publisher/Workflow/정규 유지보수기를 재사용한다.
2. 정확한 `ZGMINI_CI_CONTROLLER_B_POLICY`와 `ENABLED`의 신뢰 출처·권한·변경 효과를 검증한다. 허가 없이 변경하지 않는다.
3. 새 자연 CI 이벤트의 승인 업무만 정확한 명세 발행 → 원본 readback → 기존 B 요청 단회 제출한다.
4. 독립 유지보수기 Windows 수신, 설치 CAS·lease·백업·rollback·사후검사 및 JSON/TXT 원장을 확인한다.
5. **#4036 수동 제출을 신규 자동 실증으로 계산하거나 재발행하지 않는다.**

**종료 증거:** GitHub CI 무인 발행 Run과 실제 Controller B 설치/영수증, 중복 0.

### P3 — A급 자동 승인·실행

1. 등록된 기존 고정 `pc-job` operation을 CI 이벤트에 연결한다.
2. A는 업무에 필요한 허용목록·인증·범위만 검사하고 Controller B 전용 설치 게이트를 강제하지 않는다.
3. 신뢰된 단회 발행, 기존 Runner 실행, JSON/TXT readback, 취소/중복/불명 상태 reconcile을 구현한다.

**종료 증거:** 승인된 실제 A급 업무의 CI 무인 요청 → Runner 실행 → 결과 검증.

### P4 — Writer B 자동 승인·설치

1. 기존 Writer B manifest 검증·제출기·운영 수신기 계약을 사용한다. Controller의 auth를 Writer에 무조건 복제하지 않는다.
2. 실제 Writer 소스·CI·overlay·preimage·설치/복귀 조건을 독립 검증한다.
3. 자동 명세 발행 → 정규 단회 제출 → Windows Writer 설치 → 사후 검사·영수증 readback을 구현한다.

**종료 증거:** 승인된 실제 Writer B 업무의 CI 무인 설치·결과 검증.

### P5 — 공통 결과·단회성·오류 관리 통합

- 기존 등록기·수집기·계산기·게시기·Runner를 재사용하고 새 예약/상주 서비스/Runner를 생성하지 않는다.
- 요청 및 효과 단위 중복을 막고, 수신 후 `RUNNING`·`STATE_UNKNOWN`·`BLOCKED`·`RUNTIME_FAILED`·`DONE`을 구분한다.
- 공유 쓰기·설치만 lease로 직렬화한다. 독립 작업을 무관한 전체 Runner 상태에 묶지 않는다.
- 승인 외 업무 실행 0, 운영 결과 불명 시 새 POST 0, 기존 영수증/체크포인트 보존.

**종료 증거:** A·Controller B·Writer B의 정상/위조/중복/취소/실패/불명 회귀와 실제 대표 경로.

### P6 — 전체 운영 종단 검증 및 인수

| 합격 항목 | A | Controller B | Writer B |
|---|---|---|---|
| 원본 업무 승인·정확 범위 검증 | [ ] | [ ] | [ ] |
| GitHub CI 무인 발행·정규 제출 | [ ] | [ ] | [ ] |
| 실제 PC 실행·영수증 readback | [ ] | [ ] | [ ] |
| 설치 SHA·사후검사/복귀 | 해당 없음 | [ ] | [ ] |
| 중복·권한 범위 밖 실행 차단 | [ ] | [ ] | [ ] |

각 효과의 명세 발행·단회 접수·실제 실행 증거를 구분한다. 관련 정확 HEAD CI, merge SHA, 운영 설치 SHA, JSON/TXT, Runtime과 시간·버전이 맞아야 합격한다. 하나라도 미입증이면 전체 자동 승인 운영 DONE을 선언하지 않는다.

## 3. 실행·소스 보호

- 관리 문서는 이 전용 브랜치에 보존한다. 코드 변경은 **해당 시점 최신 `main` 기반 별도 최소 작업 브랜치**에서 수정하고 관련 CI를 통과한 PR만 정규 통합한다. 오래된 관리 브랜치를 main에 통째로 병합하지 않는다.
- 사용자·다른 담당자의 수정, 유효 승인·설치 이력, 기존 DB/D1·DNS·배포·원자료·예약을 보호한다.
- 사용자에게 수동 JSON 댓글을 작성하게 하거나 새 승인 Gate를 반복 만들지 않는다. 신규 운영 권한/보안 변경은 정확한 대상만 별도 승인으로 분리한다.
- 보안 검사 삭제, GitHub App의 Owner 위장, 가짜 승인값/가짜 PASS, 동일 효과의 중복 설치는 금지한다.
- 수집/계산/저장/게시 등 승인 범위 밖 효과를 자동 승인 계정에 추가하지 않는다.
- 모든 변경은 관측 사실 → 재현된 실패 조건 → 최소 수정 → 정확한 시험/Runtime 검증 순으로 진행한다.

## 4. 최초 실행과 상태 관리

1. 본 문서 관리 브랜치 커밋 후, 실제 구현은 최신 main의 소스와 승인된 증거에서 시작한다.
2. 우선 공통 P1의 **기존 승인·신뢰 원본 자동 연결이 실패하는 정확한 코드 조건**을 판별한다. 시험으로 구분 가능한 최소 실패를 수정하고 CI를 확인한다.
3. 조건이 충족된 효과는 P2/P3/P4를 독립 병렬 진행한다. 신규 권한 변경만 해당 효과에 한정해 대기한다.
4. 현재 작업 완료율은 **P0~P6 7패키지 가운데 확정 종단 PASS 건수 기준**으로만 계산하며, 미확인 항목은 UNKNOWN으로 표시한다. 실행할 때마다 `관측/수정/검증/미완료/다음 행동`을 간단히 원장에 기록한다.
5. **최종 종료 조건은 세 A/B 유형의 실제 CI 무인 운영**이며, Controller B 1건 실증만으로 종료하지 않는다.

## 5. 첫 실행 기록 — 2026-11-27 KST

### 실제 확인한 첫 차단 조건

- **A급:** `.github/workflows/pc-job.yml`의 `approved-pc-job`는 `github.actor`와 `github.event.issue.user.login`이 모두 `ansqhd5774-Choi`인지 검사한다. 일반 `github-actions[bot]`이 생성한 Issue는 기존 Owner-only 경로에 직접 진입하지 못한다.
- **Writer B급:** `.github/workflows/pc-writer-b-source-once.yml`도 `github.actor`, `github.event.sender.login`, `github.event.issue.user.login`이 Owner여야 한다. CI 봇 Issue를 기존 Writer 소유자 요청처럼 취급하는 방식은 승인 범위 외 인증 변경이다.
- **Controller B급:** 고정 CI 수신 영수증 경로가 별도로 개발되어 있으나 운영 자동 발행 정책은 #4029 시점에 미구성이었으며, CI 코드를 병합한 사실만으로 Windows 설치 성공을 주장할 수 없다.
- **공통 오판:** 기존 `ci-approval/shadow-decision.mjs`의 합성 PASS는 **수신기가 실제 CI 발행자를 인증하는지** 확인하지 않고 `WOULD_MATCH_EXISTING_AUTHORITY`를 낼 수 있었다. 이 상태를 자동 발행 준비 완료로 해석해서는 안 된다.

### 직접 수정한 범위

- 실제 소스 브랜치: `codex/ci-auto-approval-receiver-admission-failclosed-20261127` (최신 main `0560970d0bcca0d223ef12a61a9ee1fd36290e1d` 기반).
- [PR #4044](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4044): 합성 판정의 수신기 인증 증거 누락 시 `EVIDENCE_MISSING/CI_RECEIVER_ADMISSION_NOT_PROVEN`으로 반환. A / Writer B / Controller B 음성 회귀 4건 추가.
- 코드 HEAD `85066e3ca47864229a81e38fb457e2b8e8d047e6`, 변경 파일 2개. **관련 정확 HEAD CI 3/3 SUCCESS**: C996 [45875962218](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45875962218), PC Secret Scan [45875962227](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45875962227), Controller Maintenance Source Tests [45875962206](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45875962206). [PR #4044](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4044) `main` 병합 SHA **`422cd4044973154038fa0575ad30cc1bd8791c1c`**; main 실제 파일 두 개 blob `44451bb808cf3a2353dd6d84674814f32f68b87b` 및 `37db824e3a46a85654c088ef0cd9984ba98693f6` readback 완료.
- 실제 Owner-only Workflow, Writer 수신기, A 허용목록, CI 인증 정책, GitHub 변수, PC Runtime **변경 0**. PR #4044의 모의 판정 개선을 실제 무인 실행 완료로 세지 않는다.

### 다음 필수 코드 작업

1. A·Writer B 각각의 기존 Owner 인증과 신규 CI 제출 주체를 **동일한 신원으로 가장하지 않고** 분리할 실제 허용 수신·서명/영수증 계약을 특정한다.
2. 독립 검증·계정 범위·단회 요청/기존 영수증·재생 방지를 만족하는 공식 경로만 최소 변경한다. 인증/관리자 권한 변경이 필요한 범위는 별도 근거로 분리한다.
3. PR #4044 정확 HEAD CI·병합·main readback은 완료. **운영 동작이나 자동 승인 활성화를 변경하지 않았다.** 실제 A·Writer 종단 실증 0건으로 보존하고, 다음 구현의 검증된 코드 결과와 분리한다.

## 6. 두 번째 실행 기록 — 2026-11-27 KST

### 확인된 실제 원인과 완료 증거

- 일반 `GITHUB_TOKEN`으로 생성한 Issue가 후속 `issues` workflow를 시작하지 않는다는 GitHub 공식 실행 계약을 확인했다. 기존 A `.github/workflows/pc-job.yml`, Writer B `.github/workflows/pc-writer-b-source-once.yml`의 Owner-only 이벤트·요청자 인증은 보호한다.
- 별도 R2 Controller B 사용자 요청 [#4036](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4036#issuecomment-7200174075)은 `SUCCEEDED/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, 실제 Controller `3c7d4cfefacf072fd35cb19706b352c64c5e4fd2` 설치, 백업/보호 상태 유지, JSON/TXT 업로드 확인. 이 요청은 **수동 제출**이므로 자동 승인 종단 1건으로 계상하지 않는다.
- 사용자 직접 댓글은 필요하지 않으며 #4038 수동 Gate를 재개하지 않는다.

### 소스 변경 및 범위

- 새 소스 브랜치: `codex/ci-a-writer-native-dispatch-20261127`, 최신 당시 main `aed6469b65940d59813daf290106c819cd2737ba` 기준.
- [PR #4050](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4050): `ci-approval/native-dispatch.mjs`에 **A·Writer B 전용, 정확한 수신 workflow_dispatch 호출 계약**을 분리 구현. 임의 경로·C 효과 제외, 소스 Run/수신 workflow Blob/설치된 독립 수신 정책 대조 후 A·Writer B 전용 영구 효과 원장에 배타 claim → 단회 API 호출 → 204 확인. 독립 저장기 재생성·손상 원장·volatile 경로를 구분하며 Controller B 원장 스키마는 변경하지 않는다. POST 상태 불명은 재발행 금지. **PC 설치나 승인 판정은 하지 않는다.**
- 현행 Owner-only 운영 Workflow, A 실행기, Writer 설치기, Controller B 정책, GitHub 변수, PC Runtime, DB·D1·예약 **변경 0**.
- 정책 Revision 변경에도 동일 승인 효과를 재발행하지 않도록 효과 키를 `effect + businessApprovalSha256 + approvedRequestSha256`로 고정. 추가한 단일 회귀까지 로컬 Node 시험 **22/22 PASS**.
- HEAD `e0c68781f10e5b66908285778a357dde88507fe6`; 해당 HEAD의 CI Run: Controller Maintenance `45877724129`, C996 `45877724163`, Secret Scan `45877724130` (**최종 결과 확인 전 QUEUED/PENDING**), 현재 소스 PR 작성이 운영 적용은 아니다.

### 다음 필수 실행

1. PR #4050의 정확 HEAD 소스 CI 결과를 회수하여 정상 검증된 코드만 병합하고 원장에 SHA를 남긴다.
2. A·Writer B 각각의 **독립 CI 전용 수신 workflow 및 PC측 인증·효과 원장·사후검사**를 기존 공통 엔진과 연결한다. owner-only 경로를 우회하지 않는다.
3. 실제 인증된 발행 주체가 기존 승인 원본을 독립 검증한 뒤 정규 단회 호출하도록 연결한다. 새 권한이 필요한 경로는 정규 승인 없이 활성화하지 않는다.
4. A / Controller B / Writer B 실제 CI 무인 종단 검증은 여전히 **0/3**이다. 이 PR을 운영 DONE으로 계산하지 않는다.

## 7. 세 번째 실행 기록 — 2026-11-27 KST

### 기존 완료·운영 근거

- 직전 [PR #4044](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4044)는 CI 3/3 SUCCESS 후 `main@422cd4044973154038fa0575ad30cc1bd8791c1c` 병합되었으며 shadow-only receiver admission 증거 누락 오판을 차단했다. 운영 활성화 효과는 없다.
- [#4036 수동 B](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4036#issuecomment-7200174075)는 `SUCCEEDED`, 실제 설치 SHA `3c7d4cfefacf072fd35cb19706b352c64c5e4fd2`, 결과 JSON/TXT VERIFIED. 무인 CI 자동발행 실증으로 오인하지 않는다.
- [GitHub 공식 GITHUB_TOKEN 이벤트 계약](https://docs.github.com/en/actions/concepts/security/github_token): 토큰-created Issue가 다른 `issues` workflow를 실행하지 않으므로 A·Writer B에는 `workflow_dispatch`의 별도 정규 호출·수신 인증이 필요하다. 사용자 수동 댓글 Gate #4038은 폐기 유지.

### 현재 소스·위험 구분 및 실제 변경

- [PR #4050](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4050) — 실제 대상 코드 브랜치 `codex/ci-a-writer-native-dispatch-20261127`, `ci-approval/native-dispatch.mjs`, `tests/ci-native-dispatch.test.mjs`, 기존 Controller CI workflow의 테스트 연결 3파일.
- **이번 실행에서 실제 수정한 문제:** 소스 Run 성공만 보고 소스 Workflow Git Blob을 독립 검증하지 않던 문제와, 설치된 receiver 정책을 업무 승인 SHA·source run·원본 branch·receiver 경로까지 전부 비교하지 않는 문제를 확인해 모두 fail-closed로 보완했다.
- 원본 source Workflow의 SHA-1 Git blob 및 raw content를 해당 `head_sha`에서 다시 읽어 고정한다. 신뢰 설치 readback의 12개 주요 필드와 기 설정 정책을 대조하며 위조 승인·source run·path를 거부한다.
- `workflow_dispatch` 응답은 구형 204(실행 ID 없음) 및 2026-03-10 API의 200(정확 `workflow_run_id`, API URL, HTML URL)만 허용한다. 발행 결과가 확인되어도 **PC 실행 성공은 별도 증거**다. [공식 GitHub 변경 기록](https://github.blog/changelog/2026-02-19-workflow-dispatch-api-now-returns-run-ids/).
- 기존 A/Writer Owner-only workflow·PC Runner 권한·설치 정책·운영 DB·D1·예약 **변경 없음**. 신규 readback 전송 함수는 실제 Workflow/PC측 receiver 연결이 없으므로 운영 호출 0.
- 이번 HEAD **`dee4fa414b94777156817a28dd9a95872b2bd00a`**, 신규 GitHub CI Run C996 **#45878463061**, Controller Source **#45878463073**, Secret Scan **#45878463236** (2026-11-27 KST 최신 확인: Secret Scan **SUCCESS**, C996·Controller Source는 **QUEUED**; 3/3 확인 전 병합·운영 완료 주장 금지). 로컬 기존 22개 시험에 추가로 소스 Pin·설치 인수 인증 등 9개 테스트를 추가했다. **GitHub CI 전체 결과를 이 파일럿의 합격 기준**으로 사용한다.

### 남은 실제 구현 순서

1. 정확 HEAD CI 3종 완료와 오류 코드를 대조하여 PR #4050의 문제를 수정·검증 후 안전한 경우만 병합.
2. 실질적인 CI A/Writer B receiver workflow·PC측 독립 인증·업무 승인·파일 원본 CAS·실제 실행 계약을 기존 권한 범위에서 구현/검증. 테스트용 transport 신호만으로 운영 완료 처리 금지.
3. Controller B 기존 인증·정본 정책의 미구성과 겹치는 인증 변경은 효과별로 분리하며, 기존 승인된 실제 신규 업무가 확인된 경우에만 자연 CI 이벤트·단회 요청·PC 결과로 실증.
4. 세 지원 유형 **운영 종단 0/3 확인 상태 유지**, 정확한 다음 미완료 구간 이외에 새 Gate나 예약을 추가하지 않는다.

## 8. 네 번째 실행 기록 — 2026-11-27 KST

### 검증 및 정규 통합

- [PR #4050](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4050) 정확 HEAD `dee4fa414b94777156817a28dd9a95872b2bd00a`: C996 [#45878463061](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45878463061), Controller Maintenance Source [#45878463073](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45878463073), Secret Scan [#45878463236](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45878463236) **3/3 SUCCESS**.
- `main` 병합 SHA: **`df779b037b5847574385104a9015c8eb33714edf`**. 병합 후 `main` 재조회 및 모듈 blob `122a048dcd9f3f730abfb5d3384881db27cea3e2`, 회귀시험 blob `e7c0f91eb324e482ee027fbbca167093ff57bb40` 일치 확인. 운영 실행 권한을 추가하지 않은 **자동 전송 소스 통합 완료**.

### 다음 실제 수신 측 코드 연결

- 신규 최소 소스 브랜치 `codex/ci-native-receiver-contract-20261127`: 실제로 발행할 때 기존 Owner-only Workflow를 호출하는 방식을 사용하지 않고, **CI 전용 수신기의 별도 독립 검사**를 구현한다.
- [PR #4065](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4065): `ci-approval/native-receiver-contract.mjs` + `tests/ci-native-receiver-contract.test.mjs` + 기존 Controller source-only CI 시험 연결(3파일). `workflow_dispatch` 입력·Bot ID·private 저장소·main/attempt, source CI Run과 raw Git blob, 현재 receiver workflow raw Git blob, 독립 설치된 승인 원문·요청 원문의 해시, A 읽기 전용 operation 및 Writer B 승인 manifest 기존 계약을 **독립 대조**. C급/위조·범위 밖 입력은 거부한다.
- 수신 측 검사 결과는 **`CONTRACT_MATCH_ONLY`, `canExecute=false`**로 고정. 독립 승인 주체 신원·설치 상태·PC 작업 효과를 자가 발급하지 않는다.
- PR #4065 신규 20개 사례를 정확 source-only CI에 연결했다. HEAD `9a82695e1683c62549a22758b2a8457fffe93a66`에서 **CI 3/3 SUCCESS**: Controller Maintenance Source [#45879612417](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45879612417), C996 [#45879612516](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45879612516), Secret Scan [#45879612421](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45879612421). [PR #4065](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4065) **`main` 병합 SHA `9470859403d9bc0cb706797b7fdab61fcb28806c`**, 병합 소스·시험 파일 blob `64565d72b77f44fc3f0c0efcb7bf5cce4c5defc4` / `1f256cbde27a4028d113cd70e83549948835e72f` readback 완료.
- 기존 Owner-only A/Writer workflow, Controller 설치기, Worker/Runner, 운영 PC 설정, GitHub 변수, 공급자/DB/D1, 예약 **변경 0**.

### 지금 남은 종단 필수 작업

1. PR #4065 소스·시험 CI·병합은 완료. **다음 실제 코드 대상은 수신 Workflow 실행 진입점과 고정 권한·현재 PC preimage·효과 원장 사이의 미연결 구간**이다. 정확한 신뢰 설치·권한 근거와 실제 Runtime을 구분한다.
2. **실제 수신 Workflow와 인증된 호스트의 설치·정규 실행 진입점을 연결한다.** 이벤트·읽기 전용 검증 PASS만으로 PC 실행 권한이 되지 않도록 수신기 독립 policy/CAS/claim/backup/postcheck를 유지한다.
3. CI 발행자 인증의 독립 증거 및 기존 승인 원본 공급과 실제 운영 정책 활성화는 기존 승인 범위와 추가 권한 효과를 분리해 진행한다. #4038 사용자 댓글 재요구나 Owner 위조는 금지한다.
4. A / Controller B / Writer B **실제 무인 CI 실행 종단 완료 0/3**을 유지한다. PR 병합은 운영 완료와 구분한다.

## 9. 다섯 번째 실행 기록 — 2026-11-27 KST

### 실제 연결 지점 발견

- Controller B 기존 운영 B 설치 #4036은 성공, A/Writer B 무인 종단 인증은 아직 미완료인 상태를 보존한다.
- [PR #4050](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4050) 전송 모듈과 [PR #4065](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4065) 독립 수신 검증 모듈은 CI 3/3 성공 후 각각 병합됐다.
- 하지만 두 모듈이 지칭한 `.github/workflows/ci-approved-a-once.yml`, `.github/workflows/ci-approved-writer-b-once.yml`은 실제 `main`에 없고, 실 GitHub 이벤트·REST evidence·PC 설치 Scope를 읽는 실행 진입점도 없어 전송→수신이 동작하지 않는 **직접 미연결 코드 조건**을 확인했다.

### 실제 변경

- 최신 당시 `main@42436298d20d8828bf5dcd4900a8b14fff791849`에서 새 소스 브랜치 `codex/ci-native-receiver-runtime-20261127` 생성.
- [PR #4070](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4070): 수신 Workflow 2개를 각각 **`workflow_dispatch` 전용, 실제 Bot ID/repo private/main 확인, 효과별 기본 비활성**으로 등록.
- `ci-approval/native-receiver-observe.mjs`: 실제 이벤트 바이트와 독립 설치된 **고정 경로**의 로컬 읽기 전용 Scope, 과거 Source Run, 원본 Workflow 및 현재 Receiver Workflow Git blob을 읽어 기존 `inspectNativeReceiver`에 전달. 응답은 `CONTRACT_MATCH_ONLY` 또는 실패 상태일 뿐 PC 실행·설치·추가 Github POST 권한이 아니다.
- `tests/ci-native-receiver-observe.test.mjs`와 기존 Windows Source CI 단계 연결. 위조 Bot, Source/Receiver 경로 변조, 설치 Scope 누락, symlink, CRLF Workflow 검증을 포함한다.
- 최초 HEAD `d5b91b5b4210ec953ee2b64cd9e533f667b56b6b`의 C996는 Windows CRLF 줄바꿈을 고려하지 않은 **시험 코드 오판**으로 실패했다. 소스/권한 완화 없이 정적시험의 CRLF 정규화만 수정해 새 HEAD `831a2c0ef8f65ae1291a1f37ae0dd05f5253da94`로 교체. 최초 실패 증거는 보존한다.
- 신규 HEAD의 GitHub CI: C996 [#45881264817](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45881264817), Source Tests [#45881264798](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45881264798), Secret Scan [#45881264858](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45881264858) **정확 HEAD 모두 SUCCESS (3/3)**. [PR #4070](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4070) **`main` 병합 SHA `dea24f5a3b91dc088a1273c25f6e9d25ace2fe8c`**. 실제 `main`의 수신기 observer blob `70ff3dc091cecfd33e042a4b00d08a8ac4581863`, A Workflow `56d9b02df7c3157009afefad646077fdd9257c36`, Writer Workflow `18aff117556598da8a4ce77d42c20240a9c07419`, 시험 `38ea39f79cb17e7c2db5dc6247156deae82acb99` readback 완료.

### 정확한 이후 작업

1. #4070 소스 CI·병합은 완료. **다음 직접 구현:** GitHub CI 발행자 → 신규 수신 Workflow의 인증된 호출 및 설치 증거를 사용한 PC 실행 어댑터. 수신기 관측 PASS만으로 실제 PC 실행 완료로 계산하지 않는다.
2. 기존 인증된 운영 PC에 정확한 설치/원본 권한/CAS가 실제 존재하는지를 확인한다. **새 Scope 파일 생성·GitHub 변수 활성화·PC 실행은 별도 정규 승인 범위와 실제 해시/영수증 확인 전까지 하지 않는다.**
3. 수신기의 실제 PC A 작업·Writer B 설치 실행 인계에는 독립 인증/효과 claim/Engine 안전 계약을 구현한다. 검증 Workflow가 깨어나는 것을 기능 종단 성공으로 세지 않는다.
4. Controller B는 기존 CI 자동 발행 정책·인증 신뢰근거의 정확한 미구성을 분리해 정상 경로로 해결한다. 종결한 #4038 수동 댓글 요구는 복원하지 않는다.
5. A / Controller B / Writer B **무인 종단 완료율 0/3 확인 상태 유지**, 새 결과 확인 시 유형별로 실제 영수증이 있는 항목만 반영한다.

## 10. 여섯 번째 실행 기록 — 2026-11-27 KST

### 기존 완료 검증

- [PR #4070](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4070), 정확 HEAD `831a2c0ef8f65ae1291a1f37ae0dd05f5253da94`: C996 [#45881264817](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45881264817), Controller Maintenance Source [#45881264798](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45881264798), Secret Scan [#45881264858](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45881264858) **3/3 SUCCESS**, `main` 병합 SHA **`dea24f5a3b91dc088a1273c25f6e9d25ace2fe8c`** 및 main의 4파일 Git blob readback 완료.
- A·Writer B `workflow_dispatch` 수신기와 실제 source run·Workflow·고정 로컬 승인 원본 조회 진입점을 정규 등록했다. 해당 결과의 `CONTRACT_MATCH_ONLY`는 PC 실행/설치 허가가 아니다.

### 새 발행 코드 연결

- 당초 4050 전송 모듈과 4070 수신 Workflow 사이의 **운영 CI 발행 진입점 부재**를 확인했다. 신규 소스 브랜치 `codex/ci-native-publisher-runtime-20261127` 기준 당시 main `47d9a2c2c151e9bfde589ebff59cc22b6d472ba1`.
- [PR #4077](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4077): `.github/workflows/ci-native-auto-publish.yml`에서 승인된 소스 CI `workflow_run.completed` 이벤트를 A/Writer B effect별로 독립 받아, **기존 `dispatchApprovedCiEffect`에 실제 GitHub REST 발행 포트·독립 설치 결과 대조·영구 효과 receipt**를 연결한다.
- 정책·Scope는 이벤트나 생성된 PR에서 받지 않는다. 기존 B 설치 결과를 CI native 승인 근거로 사용할 때에는 **정확 효과와 정책 SHA가 포함된 명시적 결과 증거**가 필요하다. 과거 수동 설치 #4036의 성공만으로 새로운 Bot 권한이 생기지 않는다.
- 기존 `GITHUB_TOKEN`은 발행 Workflow job의 `actions:write`에만 한정, 실제 flag·정규 설치 정책이 없으면 호출 불가. 외부 Runner·새 Controller·예약·PC Task/DB/D1 효과 없음.
- 테스트 `tests/ci-native-publisher-entry.test.mjs`, 기존 Windows Source CI 단계 연결. 최신 HEAD `cd43e06c0f174d73fba6f28060d332792a1fc0c9`. 무관한 Source CI 완료를 `IGNORED`로 처리하고 잘못된 실패 표시/중복 POST를 방지하는 수정까지 반영했다. 정확 HEAD Controller Maintenance Source Tests [#45882290338](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45882290338) **SUCCESS**, C996 [#45882290310](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45882290310) **QUEUED**, Secret Scan [#45882290376](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45882290376) **QUEUED** (관측 시점). 아직 전체 CI/병합/운영 적용 아님.

### 다음 필수 실행

1. #4077 정확 HEAD의 C996/Secret/Windows Source CI를 끝까지 확인하고 실패 시 구분 증거로 최소 수정 후 3/3 확인·병합/원장 readback을 진행한다.
2. **새 운영 권한·신뢰 설치 증거가 실제로 존재하는지** 정규 B 결과와 현재 호스트 설정을 대조한다. 필요한 파일·변수·B 정책을 임의 생성하거나 사용자를 수동 댓글 Gate로 돌려보내지 않는다.
3. A·Writer B 각 지원 유형의 실제 PC 실행 어댑터/사후검사/JSON/TXT 영수증은 별도 미완료. Controller B 자동 발행 정책도 미입증으로 남긴다. 종단 완료는 여전히 **0/3**.

## 11. 일곱 번째 실행 기록 — 2026-11-27 KST

### 기존 전송 경로 통합

- [PR #4077](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4077)의 소스 HEAD `cd43e06c0f174d73fba6f28060d332792a1fc0c9`에서 C996 [45882290310](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45882290310), Windows Source [45882290338](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45882290338), Secret Scan [45882290376](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45882290376) **3/3 SUCCESS** 후 `main` 병합 SHA **`323f672335b799f830333230589042ea837733b8`**.
- `main` readback: 발행 모듈 `8feb9c369c619a3e87d51e4e794e8beb160990c9`, 발행 Workflow `9d6f5eadfb5c362a30b6bc3fe1fab584eb194c6c`, 회귀시험 `de3759e1e66bc4ed277cdcd4b41a8eaa769d7336`. **기존 CI 완료 이벤트→고정 A/Writer 수신 Workflow 전송 소스 통합은 완료**, 운영 자동 승인 실증 아님.

### 실제 PC A급 실행 연결

- 확인한 다음 원인: 신규 `ci-approved-a-once.yml`은 검증기를 실행하고 종료하며, PC에서 기존 A 엔진을 호출하지 않으므로 **무인 PC 실행 경로가 없었다**.
- [PR #4081](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4081), 소스 브랜치 `codex/ci-native-a-execute-readonly-20261127`: `ci-approval/native-a-execute.mjs`와 회귀시험 `tests/ci-native-a-execute.test.mjs`; A 수신 Workflow에 별도 명시적인 `ZGMINI_CI_NATIVE_A_EXEC_ENABLED` 활성화 조건 및 bounded JSON/TXT artifact를 연결.
- 범위: 기존 `observeNativeReceiver`의 실제 Workflow/발행/정책/원문 검증을 재수행한 다음, **독립 설치된 A 실행 허용+어댑터 SHA256+설치 Controller SHA**, 실제 9개 필수 파일 및 모든 설치 파일 원문 SHA, 로컬 `config/operations.json`과 승인 바이트를 대조한다. 기존 `controller/engine.mjs`를 설치 파일에서만 불러 `runner-smoke`, `core-status` 읽기 전용 고정 A 두 operation만 수행한다.
- 기존 엔진의 requestId 중복 원장·Supervisor 소유·lease·보호상태·Worker 실행 안전 계약을 그대로 유지한다. 결과가 PASS여도 providerCalls/d1Writes/operationalWrites가 **0이 아니면 성공으로 인정하지 않는다**. artifact는 allowlist에 든 상태·code·requestId·실행 SHA 등 요약만 담고 원자료/키/Worker raw는 포함하지 않는다.
- Owner-only `pc-job.yml`, 설치 Controller·Writer, DB·D1·수집·예약 **변경 0**. **새 GH 실행 flag·정규 B 설치 Scope·Controller SHA를 실제 확인하지 않은 상태로 운영 실행하지 않는다.**
- 개발 HEAD `07466ae3212e2109523012297463836323257287`에서 Windows Source [45883703273](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883703273), C996 [45883703340](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883703340), Secret Scan [45883703261](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883703261) **정확 HEAD 3/3 SUCCESS**. [PR #4081](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4081) **`main` 병합 SHA `c118db43f553dd62c6735b238e61c5d8df0d939c`**. 병합 소스·시험·A Workflow blob 각각 `3d9c219e5dd2edf8211a724554052f91ef7355cc`, `7ca1c949575d8d0654374af5713837175db5a4fd`, `fd611306443931a0859da05b869f9150e6f9f63e` readback 완료. **실제 A 운영 활성화·실PC 실행 증거는 없음.**

### 미완료 및 다음 실제 실행

1. #4081 CI·병합 완료. **정확한 다음 필수 단계:** 기존 승인된 실PC 실행 Scope, Adapter SHA, Controller SHA, 활성화 변수, 원장과 GitHub Actions Run을 각각 정규 경로에서 확인하여 실제 A 자동 실행을 실증한다. 현재 원장에 그 증거가 없으므로 소스 통합과 구분한다.
2. 이미 승인된 A 업무의 **실제 설치 정책/어댑터/호스트 원본 및 신뢰 실행 주체**를 기존 정규 B 계약으로 확인하고, 가능한 실제 A Runner 실증을 진행한다. 부재 시 해당 효과에만 차단 상태를 표시한다.
3. Writer B는 검증·전송과 실제 기존 Writer CAS 설치 연결 미완료, Controller B는 자동 발행 정책/신뢰 원본 활성화 미입증. 독립 작업 중단 금지.
4. **A/Controller B/Writer B 실제 무인 종단 완료율 0/3 유지**, 코드를 병합했다고 완료로 계상하지 않는다.

## 12. 여덟 번째 실행 기록 — 2026-11-27 KST

### Writer B 기존 설치기 연결 구현

- 기준: `main@c118db43f553dd62c6735b238e61c5d8df0d939c`의 A급 실행 소스와 별도 미연결 Writer B workflow를 확인했다. 새 코드 브랜치는 `codex/ci-native-writer-b-execute-20261127`.
- [PR #4083](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4083): 기존 Owner-only Issue 신원을 위조하지 않고 Writer B 원래 manifest validator와 독립 CI 수신 증거를 함께 검사한 후 인프로세스 B 인증 seal을 발급하도록 분리. `native-writer-b-execute.mjs`의 실제 GitHub 원본 조회 → 설치된 정확 승인/요청 원문 → native adapter SHA 및 **하위 설치기 전체 control commit SHA** 확인 → 후보 SHA checkout → 기존 `performWriterBInstall` / `makeWindowsBAdapter` 공유 lease·CAS·복귀 계약에 연결.
- `ci-approved-writer-b-once.yml`에 별도 `ZGMINI_CI_NATIVE_WRITER_B_EXEC_ENABLED` 조건을 추가. 기존 독립 설치 정책의 `nativeWriterBExecutionEnabled`와 `nativeWriterBAdapterSha256`, `nativeWriterBControlSha`까지 일치해야만 설치 진입. 실제 GitHub 변수·운영 PC 파일은 **변경하지 않음**.
- 초기 범위는 기본 Writer 소스 오버레이이며 `coreMaintenance` 연장 대기·Task 변경·DB/D1/Provider/Controller 변경은 포함하지 않음. 기존 Owner-only Workflow와 중복/lease/CAS/복귀 원장은 그대로 보존. 표준 CI 새 Workflow/Runner/예약 생성 없음.
- 회귀시험 `tests/ci-native-writer-b-execute.test.mjs` 13개(정상 합성 인가 및 가짜 객체/Source drift/Runner 오류/재실행/명세 변조/연장 승인 거부)와 기존 Windows Source CI 연결. **정확 소스 HEAD `4a392e1c7c8335e041da72e9950156d0b636be00`의 C996 [45885097758](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45885097758), Windows Source [45885097924](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45885097924), Secret Scan [45885098120](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45885098120) 3/3 SUCCESS.** C996 실제 로그에서 신규 Writer B 보안 회귀 13/13 PASS. [PR #4083](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4083) 정규 main 병합 SHA **`d7b0400b20d8091341e57881554f3517e6ccb8eb`**; main HEAD 및 5파일 실제 blob readback 완료: `writer-b/contract.mjs` `1b809cfd43f692648adff52e2ee6dac4ce9f6b85`, 실행기 `f86f28257cfd7d534a18483efbb255327b40db32`, 수신 Workflow `b1af2c63c67def7460579346d7eaede8369fe2b0`, Source CI `1d368076e96c1f20e4ba42a348b0e66cf72d823a`, 신규 회귀시험 `1b5398f4efe773470174cfc84cb673fcc3b44b27`. 실제 PC 무인 설치·영구 원장 검증은 여전히 미완료.
- 현행 아티팩트는 bounded JSON/TXT 단기 전달이며 실제 PC 영구 readback과 원본 effect 영수증의 대조는 미완료. 코드 경로 존재, CI, 병합, 운영 설치, PC 성공을 분리한다.

### 남은 실행 순서

1. PR #4083 최신 HEAD C996·Windows Source·Secret Scan **3/3 정확 결과**를 직접 회수하고 실제 실패 시 해당 조건만 수정하여 재검증한다. 안전하게 통합 가능한 경우만 병합 후 source/Workflow readback한다.
2. 기존 승인 자료의 PC 설치/정확 manifest와 native policy 원본, 운영 Runner/CI 수신 실제 상태를 대조한다. 신뢰된 설치와 새 승인 Scope가 없는 효과는 **임의로 활성화하지 않는다**.
3. A/Writer B 각각 실제 승인된 자연 CI 이벤트 → 수신 → PC 단회 실행 → 영구 결과 JSON/TXT 및 실행 SHA readback 검증. B의 source-only 병합은 설치로 오인하지 않는다.
4. Controller B 기존 승인 자동 발행/제출/Windows 설치의 독립 파일럿을 같은 식으로 완료. 새 운영 권한·정책 효과가 필요한 경우 정확한 대상만 분리해 확인한다.
5. 세 유형의 실제 무인 종단 완료 증거가 생길 때만 0/3을 갱신한다. **현재 운영 완료율 0/3 유형.**

## 13. 아홉 번째 실행 기록 — 2026-11-27 KST

### 운영 승인 원본·GitHub 실제 실행 대조 (P1)

- 최신 조회 main 기준 `0ca88b407da8fff2782f9cd802fcd8c86b68e8ed`. Native A/Writer 발행 [Run 45885408073](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45885408073)의 두 job은 실제 `skipped`(steps 0); Controller B 발행 [Run 45885408234](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45885408234)도 `skipped`. `skipped`만으로 정확한 GitHub 변수 원인을 확정하지 않는다.
- Controller B 실제 최신 공개 진단 근거는 과거 #4029/Run 45871432737의 `PARTIAL/CI_CONTROLLER_B_AUTO_POLICY_NOT_CONFIGURED`; 이후 현재 PC 설정·로컬 Native Scope와 CI 활성화 변수 값은 직접 실측되지 않았다.
- **독립 설치 증명 생성 경로 누락 확인:** `ci-approval/native-publisher-entry.mjs::verifyNativeInstalledProof`는 기존 B 결과 `ZGMINI_PC_MAINTENANCE_RESULT_V1`에 `ciNativeEffect`·`ciNativePolicySha256`를 요구하지만, 현재 운영 생성 경로 `tools/maintenance-agent.mjs::normalizedResult`는 해당 필드를 생성/보존하지 않는다. 저장소 코드 검색에서도 두 필드는 verifier와 합성 시험에만 나타나 실제 producer가 없다. 따라서 기존 성공한 B 영수증을 그대로 사용해도 이 native proof 검증을 통과할 수 없다. **검사를 삭제하거나 과거 설치를 자동 위임으로 승격해서는 안 된다.** 정확한 기존 B manifest/원문 해시와 실제 native policy 설치를 독립적으로 묶는 producer/readback 구현이 잔여 핵심 코드 과제다.

### 실제 최소 수정 — A급 성공 영수증 증명 강화

- 새 소스 브랜치 `codex/ci-native-a-result-proof-20261127`, 당시 main `0ca88b407da8fff2782f9cd802fcd8c86b68e8ed`.
- [PR #4085](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4085) HEAD `79cf7661e4e3c3fa3b6969ef4a71eea8d0e1fe54`: 기존 native A `PASS`의 provider/D1/operational write 0 조건에 더해 **실제 설치 Controller SHA, 보호 상태 불변, 정확한 run/attempt/seat Job ID**를 필수 대조. 기존 2파일 수정, 위조·누락 5개 회귀 사례 추가. A 작업의 다른 승인·설치·실행 권한 추가 없음.
- 정확 HEAD C996 [45886304905](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886304905), Windows Source [45886304836](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886304836), Secret Scan [45886304824](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886304824) 최초 확인 시 3/3 `queued`, 따라서 **병합·운영 적용 아님**.
- PC·GH 활성화 변수·새 Scope 파일·운영 DB/Task 변경 0. **실제 CI 무인 실행 종단 완료 0/3 유지.**

### 다음 실행

1. #4085 정확 HEAD CI 3/3 종료를 실제 readback하고, 성공 시에만 main 병합/소스 확인, 실패 시 실제 원인만 수정한다.
2. Native A/Writer의 실제 사용 가능한 **정규 설치 승인 원본**에 per-effect 정책·원문 해시를 결합하는 **운영 영수증 producer/검증**의 미연결 지점을 최소 구현한다. 단지 verifier가 기대하는 두 필드를 임의 채우거나 새 로컬 정책 파일을 스스로 생성해서는 안 된다.
3. 각 효과의 현재 PC native scope·설치 SHA·활성화 변수·CI Run을 기존 정규 읽기 경로로 확인한다. 확인한 허가 효과부터 자연 이벤트→수신→PC 단회 실행→지속 JSON/TXT readback; Controller B 독립 파일럿을 병행하되 자원 쓰기만 직렬화한다.
4. 확실한 운영 영수증이 생기기 전까지 유형별 0/3을 유지한다.

## 14. 열 번째 실행 기록 — 2026-11-27 KST

### #4085 CI 및 실제 main 변동

- A 결과 증명 강화 [PR #4085](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4085), HEAD `79cf7661e4e3c3fa3b6969ef4a71eea8d0e1fe54`: Run 45886304836 Windows Source 진행(관측 시 91단계 중 90 완료), C996 45886304905 / Secret Scan 45886304824는 queued. 신규 native A 관련 Windows Source 단계 PASS. **3/3 최종 성공 전 병합 보류**.
- 다른 담당자의 S6 PR #4084가 최신 main `9aa64971ecac09f3832f77ad3b377f93a021de94`에 병합됨. 변경 2파일(`tools/pc-process-inventory-readonly.mjs`, 해당 시험)이고 이번 범위와 분리·보존한다.

### #4086 — B 명시 승인 정책과 실행 결과 영수증 생산 경로 연결

- 신규 소스 브랜치 `codex/ci-native-b-approved-receipt-20261127` (당시 main `0ca88b407da8fff2782f9cd802fcd8c86b68e8ed`) 및 [PR #4086](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4086). HEAD `076d7a46893fff8e44bdd8c979954c6e926f2b87`, 현재 main 대비 mergeable.
- 정확 원인: native publisher는 B 결과 `ciNativeEffect`·`ciNativePolicySha256`를 반드시 확인하지만 기존 maintainer는 해당 값 producer가 없었다. 기존 B 성공 증거를 임의 native 효과로 승격할 수 없어 소스상 연결 결함.
- `tools/maintenance-contract.mjs`: **기존 Owner가 직접 승인한 정확 B manifest에 한해** 선택적 `ciNativeApproval`(schema/effect/policy SHA256)을 검증한다. `A_READONLY` 또는 `B_WRITER_SOURCE`만 가능, `pc-controller-maintenance` + `controllerOnlyInstall` + `selectiveSource` 한정. CI bot 자체에 권한 부여 불가. 원문 SHA와 기존 인증·CAS·복귀 계약 보존.
- `tools/maintenance-agent.mjs`: 검증된 Owner B manifest와 실제 동일 request/target의 `SUCCEEDED`, `protectedStateUnchanged=true`, 설치 SHA 일치 시에만 기존 유지보수기 영구 결과 JSON에 native effect/policy hash를 첨부. updater stdout, 과거 B 영수증, 일반 승인 manifest는 이 권한을 생성할 수 없다.
- `tests/maintenance-contract.test.mjs`, `tests/maintenance-agent.test.mjs`: 범위 밖, 변조, Bot, 설치 SHA drift, 실패·UNKNOWN, 중복 실행, 업데이터 위조 입력을 거부하는 회귀시험 추가. 정확 4파일 blob readback 완료.
- 정확 HEAD CI 등록: C996 [45886695741](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886695741), Windows Source [45886695686](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886695686), Secret Scan [45886695672](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886695672). 관측 시 **3/3 queued**, 병합·운영 설치 전.
- 이 소스 수정은 새 Owner 승인 원본, 로컬 독립 native Scope/proof, GitHub 변수 권한 및 설치 영수증의 실제 존재를 **자동 생성하지 않는다**. PC·GH 변수·업무 쓰기·새 Issue/Runner/예약 변경 0.

### 다음 필수 실행

1. #4085, #4086 각각 정확 HEAD의 CI 3/3 결과를 회수하고, 실패에 해당하는 최소 코드만 정정한다. 정상일 때만 main 병합 및 실제 blob 확인.
2. 실제 승인된 개별 A/Writer/Controller 업무에서 동일 B 명세의 명시 native 정책 해시, 독립 로컬 Scope/proof 설치, 활성화 변수와 실제 PC 버전을 **현재 Runtime으로 검증**한다. Source-only 개발을 실행 완료로 세지 않는다.
3. A, Writer B, Controller B의 실제 자연 CI 이벤트 → 원본 인증 → PC 단회 실행 → JSON/TXT 지속 영수증 및 설치 SHA readback. 특히 Controller B 기존 미구성 정책은 무단 활성화하지 않는다.
4. 운영 무인 완료 증거 없음: **0/3** 유지. 구형 성공·CI PASS·PR 자체를 신규 무인 성공으로 승격하지 않는다.

## 15. 열한 번째 실행 기록 — 2026-11-27 KST

### PR #4086의 종단 보고 누락 조건 재현 및 최소 보완

- 초기 4파일 변경 검토 중 실제 `tools/maintenance-agent.mjs::deliverReports`가 `persistResult` 원장 `entry.result`를 다시 `normalizedResult`에 넣어 GitHub JSON/TXT를 생성하며, 처음 첨부한 `ciNativeEffect` 및 `ciNativePolicySha256` 두 필드를 제거하는 **후단 직접 결함**을 발견했다. 원장에만 증명을 남겨서는 native publisher의 외부 결과 조회에 도달하지 않는다.
- 같은 [PR #4086](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4086)에서 **원장에 먼저 저장된** Owner 요청, 동일 operation, 안정적인 body/fingerprint SHA, 정확 requestId, `SUCCEEDED`, 설치 SHA 일치 및 `protectedStateUnchanged=true`를 확인한 경우에만 최종 JSON/TXT를 생성하는 시점에도 해당 두 필드를 제한적으로 보존한다.
- `tests/maintenance-agent.test.mjs`가 실제 create-only 원격 두 파일의 JSON native effect/policy hash, TXT 대응 값, reportUploadStatus VERIFIED, 중복 apply 0을 검사. 일반 B/업데이터 임의 stdout는 원래 필터에서 제외하는 시험 유지.
- 최종 소스 브랜치 HEAD **`0a586c1416cf27180a9071ddd71be579ceb5cf60`**. [C996 45886928744](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886928744), [Windows Source 45886928698](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886928698), [Secret Scan 45886928655](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886928655)은 최종 HEAD 기준 관측 시 **queued/pending**, CI 완료·병합·운영 적용 아님.
- PR #4085 HEAD `79cf7661e4e3c3fa3b6969ef4a71eea8d0e1fe54`: Windows Source Run 45886304836 **SUCCESS**, Secret Scan 45886304824 **SUCCESS**, C996 45886304905 **queued**; CI 2/3 통과로 병합 보류.
- Runner 관련 직접 관측: C996 Job 140137746766은 `queued`/runner_name 미배정이고 요구 label은 `self-hosted, Windows, X64, zgmini-handoff-ci-isolated`. GitHub API로 Runner 등록 실시간 조회는 권한/지원 미확보. 소스 실패·운영 PC 실패로 단정하지 않는다.

### 정확한 이후 작업

1. #4085와 #4086 각각 현재 정확 HEAD CI 3/3 결과 회수 및 성공 시 정규 병합 후 main readback. CI 대기는 중복 재실행·Gate 삭제 없이 원래 Run을 재조회.
2. 실제 승인된 native policy·B 명세와 독립 설치 Scope/proof의 설치 여부를 현재 PC 정규 읽기 경로에서 확인한다. #4086의 source producer 구현은 실제 승인 manifest/정규 B 설치/현재 GitHub 변수 활성화가 아니다.
3. 권한이 확인된 A/Writer B/Controller B의 자연 CI 무인 작업과 결과 JSON/TXT, SHA 및 중복 효과 0 검증. **실제 운영 완료율 0/3 유지**.

### #4085 완료 반영 — 정확 HEAD CI 및 main 읽기 확인

- #4085 HEAD `79cf7661e4e3c3fa3b6969ef4a71eea8d0e1fe54`의 C996 [45886304905](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886304905), Windows Source [45886304836](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886304836), Secret Scan [45886304824](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886304824): 모두 **SUCCESS 3/3**.
- #4085 정규 merge SHA **`f4a1152f77419a5737fd3b8ba167c3481a99a8e6`**, latest main 일치. `ci-approval/native-a-execute.mjs` blob `82980e54423bf99d65212324489d757205bfeb1f`, `tests/ci-native-a-execute.test.mjs` blob `b4584e1a06357b5d54fbd0efa6a221faee86b251` readback 완료.
- 병합은 **A 결과 증명 소스 검증 완료**이고 native scope 설치·활성화 및 실제 PC 무인 완료가 아니다.
- PR #4086 최신 HEAD는 `0a586c1416cf27180a9071ddd71be579ceb5cf60`. 선행 main 이동은 다른 병합을 보존하여 검증하고, 정확 HEAD CI 완료 이전 병합하지 않는다.

## 16. 열두 번째 실행 기록 — 2026-11-27 KST

### Native A / Writer B 정책 증명 연결 소스 최종 통합

- [PR #4086](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4086), 정확 HEAD `0a586c1416cf27180a9071ddd71be579ceb5cf60`: Windows Source [45886928698](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886928698), C996 [45886928744](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886928744), Secret Scan [45886928655](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45886928655), **정확 HEAD CI 3/3 SUCCESS**.
- 정규 병합 `main=a9c974ff32f91878fcf7f42c4afb2e997973a0a6`. PR 상태 `closed/merged`, main HEAD 및 4파일 Git blob 재조회 확인:
  - `tools/maintenance-contract.mjs`: `caa5209ad1a84fb6cc299c7a5d3c0805ad191dc4`
  - `tools/maintenance-agent.mjs`: `2fcd599f3b5755b05d0ec45a00c1dcdee921b538`
  - `tests/maintenance-contract.test.mjs`: `0d41dd376bb2c9c3dd92d99ba1d02f6e02e38640`
  - `tests/maintenance-agent.test.mjs`: `d024f4a579356ebef1ea28b8ed41f7cc39d7f1fb`
- 직접 결함 해결 범위: 새 Native B policy effect가 기존 B Owner 승인 명세와 실제 독립 설치 성공에 정확히 연결될 때만 `ciNativeEffect`·`ciNativePolicySha256`를 원장 및 원격 JSON/TXT에서 보존. 과거 B 성공/임의 updater 응답은 자동 위임으로 승격 불가.
- 코드 병합은 실제 운영 PC 유지보수기 source 교체·별도 local native Scope/proof 설치·권한 활성화·실제 무인 발행을 포함하지 않는다.

### 잔여 실제 실행 증거·비충돌 범위

- 운영 A [Run 45883221676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883221676) 조회 시 `operating-process-snapshot` Job 140127435932는 `queued`, runner_id=0/runner_name 없음. 따라서 현재 native scope·PC 설치 버전 readback과 3종 무인 실증 아직 미확보; 원래 요청 재발행/새 승인 우회 금지.
- 별도 S6 [Draft PR #4087](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4087)에서 `tools/maintenance-agent.mjs` 변경 중이므로 후속 수정 시 이 공유 파일 병합 충돌을 독립 보호한다. S6 실제 UNKNOWN의 원인을 이번 CI 작업 완료로 전환하지 않는다.
- 자동 승인 관련 현재 `approvals/` 코드 검색에서 `ciNativeApproval`의 실제 승인된 manifest 증거를 확인하지 못했으며(검색 인덱스 범위 한계), Controller B #4029의 마지막 PC 정책 `false/not configured`는 과거 실증이다. **새 수동 Owner JSON 댓글 Gate를 추가하지 않는다.**
- 실제 완료율 **0/3** 유지.

### 다음 실행 (즉시 필요한 순서)

1. 기존 현재 운영 PC 읽기 전용 Run 및 원장을 회수해 설치 유지보수기 `tools/maintenance-agent.mjs`의 실제 런타임 SHA, 독립 Native Scope/proof, GH 활성화 변수, effect별 기존 업무 승인 원문을 확인한다. 현재 미접수 Runner Job은 중복 발행하지 않는다.
2. 인증된 PC B 설치·Scope 설정이 기존 승인 범위와 정확히 맞는 경우에만 기존 정규 승인/CAS/백업/복귀 절차로 적용하고 설치·결과 JSON/TXT readback 후 운영 소스 버전을 확정한다. C/새 보안 권한/승인 외 효과는 사용자 추가 승인 없이는 실행하지 않는다.
3. A/Writer B/Controller B의 자연 CI 완료→기존 승인 판정→정규 단회 제출→PC 실행→저장·영수증 종단 검증. 현재 실증이 없는 유형은 미완료로 유지한다.

## 17. 열세 번째 실행 기록 — 2026-11-27 KST

### 현재 운영·CI 진단

- 운영 A Run [45883221676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883221676) Job 140127435932 `queued`, runner_id=0, runner_name 없음. PC Runtime 설치 SHA·Native Scope·활성화 설정은 아직 실측 불가. 원래 A 요청을 중복 발행하지 않음.
- #4078은 `pc-job` Workflow Run 미생성, #4082는 Run 생성 뒤 `queued/pending`; 둘을 동일 장애 원인으로 합치지 않으며 S6의 workflow pause는 journal 없이는 미입증.
- 최신 main에서 시작: `a9c974ff32f91878fcf7f42c4afb2e997973a0a6`; 다른 담당자의 S6 #4087 공유 쓰기와 무관한 Native 소스만 변경.

### 신규 실제 코드 결함 — 미래 CI Run ID 사전 고정 불가능

- 기존 Native A/Writer 발행 정책은 설치 시 `sourceRunId`를 요구하면서 오직 **CI 완료 이벤트**에서 자동 발행한다. 새 Run ID는 실행 생성 이후에 결정되므로, 이미 지난 완료 이벤트에 맞추어 정책을 설치하는 방식으로는 완전 자동 운용이 연결되지 않는다.
- [PR #4088](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4088), 전용 소스 브랜치 `codex/ci-native-event-run-bind-20261127`, HEAD `fb0fe5fedf337b5f509ab920aaa2e80e54af0142`.
- 기존 고정 Run-ID 모드는 유지하고 명시 사전 설치 승인 정책 `sourceRunMode: EVENT_COMPLETION_V1`에서만 Run ID를 제외한다. source commit SHA, CI Workflow ID/path/blob, 승인 원문 SHA256, 요청 SHA256, receiver blob/revision은 독립 B 승인 정책에 고정한다.
- 실제 `workflow_run.completed`의 repository/actor/commit/workflow/first attempt/success를 먼저 검증한 뒤 실제 Run ID를 메모리에서 바인딩한다. 기존 REST 원문 재조회·독립 설치 proof·단회 effect-key 영구 claim을 사용하고 receiver에서 GitHub Bot 원본·입력·소스 Run과 workflow blob을 재검증한다. 허위·범위 외·중복 효과는 거부.
- 변경 8파일(기존 Native 발행·디스패치·수신 4 + 관련 회귀시험 4), GitHub 변수, 운영 소스, PC Task, DB, 예약, 신규 승인·요청 없음.
- 정확 HEAD CI: Windows Source [45888064051](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888064051), C996 [45888063831](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888063831), Secret Scan [45888063915](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888063915), 최초 확인 시 `queued`, 병합 아님.

### 다음

1. #4088 정확 HEAD CI 3/3 확인; 실패 시 실제 원인 최소 수정, 성공 시 main 병합 및 blob readback.
2. 기존 정규 A 운영 Run에서 PC 설치/정책 source를 확보하고 사용 가능한 승인 Scope만 실제 활성화; 정책 코드가 자동으로 승인 원본을 생성하는 것으로 해석하지 않는다.
3. 승인된 A/Writer/Controller B 각 자연 CI 완료→정규 단회 제출→PC 실행·사후 검사→원격 JSON/TXT readback. 현재 무인 운영 완료율 **0/3**.


### #4088 후속 — 전 필드 설치 권한 대조 및 정확 HEAD 갱신

- 처음 구현의 `dispatchApprovedCiEffect`는 정책 설치 proof와 발행 Scope 사이에 Workflow/업무 해시 등 주요 필드만 비교하고, `nativeAExecutionEnabled`, `nativeWriterBExecutionEnabled`, `nativeAAdapterSha256`, `nativeWriterBAdapterSha256`, `nativeWriterBControlSha`, `installedControllerSha` 같은 **실제 실행 권한 필드**는 별도로 비교하지 않았다. 실행 권한이 다른 로컬 Scope를 일부 필드 일치만으로 승인하면 독립 B proof 결합이 약해질 수 있다.
- 기존 effect-key/receipt-claim 및 Runtime origin 검증과 함께, 이제 `JSON.stringify(installedPolicy)`와 현재 정책 전체를 대조한다. `EVENT_COMPLETION_V1`에서는 검증한 현재 Run ID **하나만** 제거하고 비교하며 나머지 모든 권한·어댑터/설치 SHA 항목은 정확히 일치해야 한다. 기존 고정 모드의 sourceRunId 검증도 유지한다.
- 고정/이벤트 모드별 각 실행 플래그·어댑터/Controller SHA 변조를 차단하는 회귀 12가지 사례 추가. [PR #4088](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4088)의 **최신 HEAD는 `0cd02981418984d7392537b0e45f56040656c1b1`**, 이전 `fb0fe5fe...` CI를 새 HEAD 합격 증거로 재사용하지 않는다.
- 신규 정확 HEAD CI: [C996 45888305188](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888305188), [Windows Source 45888305199](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888305199), [Secret Scan 45888305340](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888305340), 최초 관측 `queued/pending`. 병합·운영 활성화·PC 설치는 실행하지 않았다.

### #4088 후속 보완 — 전체 설치 정책 구조 동등성 검증

- 정확 비교 조건의 추가 확인: 독립 설치된 `proof.policy`와 `scope.policy`는 동일 권한이더라도 JSON 객체 필드 순서가 다를 수 있다. 원문 `JSON.stringify` 비교는 유효한 승인을 오탐 거절한다. `isDeepStrictEqual`로 구조·자료형·추가 권한 필드까지 정확 비교하도록 수정하고 JSON 필드 순서 차이의 정상 통과 회귀시험 2건 추가. 기존 권한 변조 12종 차단 시험 유지.
- [PR #4088](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4088)의 **최신 HEAD `cd20a96ac6f71dd079014135e991102df0223768`**. 정확 HEAD 테스트 세 종류: Windows Source Run [45888649625](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888649625), C996 [45888649626](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888649626), Secret Scan [45888649590](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888649590), 관측 시 3종 `queued`. 이전 HEAD 시험 결과 재사용하지 않음.
- 이 조치는 승인 정책 설치/승인 확대가 아닌 읽기 정확성 수정이다. C996/Windows/Secret 3/3 결과 전에는 병합하지 않고, 실제 PC 운영 무인 완료는 **0/3**을 유지한다.

### #4088 추가 실제 결함 및 현재 최신 HEAD — 2026-11-27 KST

- 기존 `dispatchApprovedCiEffect`의 설치 정책 비교가 transport 주요 필드만 포함해 Writer/A 실제 실행 활성화·어댑터 SHA·Controller SHA 권한 차이를 거르지 못할 수 있었다. 전체 정책 구조 동등성(`isDeepStrictEqual`) 검사로 보강하여 출처/필드 순서가 달라도 동일 정책은 수락, 실행 권한 drift는 거부. 기존 `sourceRunId` 고정 방식 유지, `EVENT_COMPLETION_V1`만 GitHub에서 재검증한 동적 Run ID 한 필드를 제외한다.
- 또 `publishNativeCompletion`이 B-signed 승인 원문과 현재 로컬 `approvalBytes`의 SHA-256을 검사하기 전에 단회 dispatch claim을 소모할 수 있음을 확인했다. 수신기에서 실패할 변경된 승인 bytes를 발행 단계에서 `CI_NATIVE_PUBLISH_APPROVAL_BYTES_DRIFT`로 막고, 단회 POST 0회 유지하도록 수정. 해당 코드와 정확 회귀시험을 기존 #4088에 통합.
- [PR #4088](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4088) **현재 HEAD `535f38c3584ec81d4f4eddfd33ecdd6599a62ff5`**. 정확 HEAD CI: Windows Source [45888855283](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855283), C996 [45888855342](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855342), Secret Scan [45888855329](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855329), 모두 최초 관측 시 `queued`. **이전 HEAD의 실행 결과로 병합하지 않는다.**
- 같은 시간 다른 S6 담당자의 main 변경 HEAD `d2e8fece77c8aa01cf54669800e0a36154e8e2d1`가 들어왔다. `maintenance-agent.mjs`, `maintenance-apply.mjs`와 두 관련 시험 파일만 변경되었으며 #4088의 native 8파일과 겹치지 않는다. shared source 보존 및 추후 mergeability 재검증.
- 기존 운영 PC A Run 45883221676 `queued`, runner_id 0; A/Writer B/Controller B 실제 무인 작업 증거 **0/3** 유지. 변경은 소스·시험·Plan만이며 PC install/승인 flag/정책 원본 운영 효과 0.

다음 필수 실행: #4088 최종 CI 3/3 결과 → 성공 시 정확 SHA로 병합/main blob readback, 아니면 실패한 테스트만 최소 수정 → 실제 PC 승인 Scope 확인 및 효과별 자연 무인 종단 증거 회수.

### #4088 검증 원장 갱신 — 최종 소스 HEAD의 실행 증거

- 최종 PR HEAD `535f38c3584ec81d4f4eddfd33ecdd6599a62ff5`의 [Windows Source Run 45888855283](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855283) Job 140146244434, **completed/success**, 전체 source-only 단계 및 native publisher/dispatch/receiver 회귀시험 PASS.
- [Secret Scan Run 45888855329](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855329) **completed/success**.
- [C996 Run 45888855342](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855342) 마지막 관측 `queued`, runner 아직 미배정. 따라서 **2/3 성공, #4088 병합 전**. 다른 SHA의 C996 결과 재사용 금지.
- 별도 S6 소스 main 변경 `d2e8fece77c8aa01cf54669800e0a36154e8e2d1`은 4개 maintenance 파일이고 native PR 변경 8파일과 분리 확인; 변경 보존.
- 기존 PC 운영 A [Run 45883221676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883221676) Job 140127435932도 `queued`/runner_id 0으로 실제 Native 설치·활성 Scope readback 불가; 무인 운영 완료 **0/3** 유지.
- 다음 필수 실행: 같은 C996 정확 HEAD 종료 확인 → 3/3 성공 시 #4088 squash merge 및 main blob 재조회 → 유효 기존 승인 정책과 실제 Runtime에서의 각 효과 종단 실증. `queued` 상태에서 수동 검사 완화나 중복 작업 생성 금지.

## 18. 열네 번째 실행 기록 — 2026-11-27 KST

### 이벤트 기반 A/Writer B 자연 CI 발행 소스 통합 완료

- [PR #4088](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4088) 정확 최종 HEAD **`535f38c3584ec81d4f4eddfd33ecdd6599a62ff5`**.
- 세 CI의 정확한 commit `head_sha`, `completed/success`를 각각 GitHub Actions Run 원본으로 확인:
  - Windows Source [45888855283](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855283) **SUCCESS**, native Publisher/Dispatch/Receiver 정규 회귀시험 포함
  - Secret Scan [45888855329](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855329) **SUCCESS**
  - C996 [45888855342](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855342) **SUCCESS**
- 정확 HEAD CI 3/3 이후 정규 squash **main 병합 `5b8c751d4c8b711797c36b1a461b543abc11298e`**, PR `closed/merged` 및 main HEAD 확인. S6 변경 `d2e8fece77c8aa01cf54669800e0a36154e8e2d1` 보존.
- main 8개 파일 readback blob:
  - `ci-approval/native-publisher-entry.mjs` `d2a6f9c33ba45a78dcff09460ea0042791baad47`
  - `ci-approval/native-dispatch.mjs` `c32743e9c8db2c7b5b4b94064976bbb591a22b76`
  - `ci-approval/native-receiver-observe.mjs` `c924982ba0766fd3e2341429952d3b54b473bb25`
  - `ci-approval/native-receiver-contract.mjs` `b9690c22cffd1e18ea529c210bb7fe6bcb8854dc`
  - `tests/ci-native-dispatch.test.mjs` `43c6f96e1dc7b7f3e1f3eeee6908d181dced4618`
  - `tests/ci-native-publisher-entry.test.mjs` `b3b827da64613a43f673e2c12ac88b4f381695a4`
  - `tests/ci-native-receiver-observe.test.mjs` `da867bd629f5c468f4dd8b11690331b931472535`
  - `tests/ci-native-receiver-contract.test.mjs` `45f99107adbfbf5b7304770fc3c663631c7ee069`

### 변경 경계 및 운영 잔여

- 기존 고정 source Run 방식 및 Auth/Controller/Writer 효과·lease·CAS·rollback은 유지. 사전 승인 scope에서 선택한 `EVENT_COMPLETION_V1`에만 실제 완료 Run ID를 인증 결합해 매번 신뢰된 source SHA/workflow/approval/receiver pin을 검사한다.
- 전체 설치된 B-native 정책의 실행 플래그·어댑터 SHA 등 필드와 발행 scope의 동등성 검증(`isDeepStrictEqual`). 승인 원문 SHA drift는 발행 **이전** 거부하여 단회 claim을 소모하지 않는다. 별도 승인 없이 새 권한 생성/활성화하지 않는다.
- 운영 PC 설치·변수·독립 정책의 현재 readback은 미입증. 기존 운영 A [45883221676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883221676)는 앞선 관측에서 계속 `queued`/runner_id 0이었으며, 해당 실행을 다시 발행하지 않는다.
- **종단 운영 완료율 A/Writer B/Controller B = 0/3**. PR·CI·GitHub 병합을 실PC 무인 실행 영수증으로 계산하지 않음.

### 다음 필수 작업

1. 기존 운영 A Run 및 실제 PC Native scope/독립 proof/승인 원문/설치 소스를 readback. 불가능하면 해당 효과의 미확인만 보류.
2. 이미 승인된 운영 설치 권한이 정확히 입증되는 범위에서만 기존 정규 B(lease/CAS/백업/복구)로 실제 필요한 파일/정책을 설치하고 SHA·영구 결과 확인. 승인 없이 보안 변수나 C급 변경 금지.
3. A, Writer B, Controller B의 자연 CI 완료→독립 승인 판정→정규 단회 발행→Windows 수신/실행→JSON/TXT 영구 영수증·원본 readback. 다른 범위의 S6 장애를 전역 완료 조건으로 확대하지 않음.

## 19. 열다섯 번째 실행 기록 — 2026-11-27 KST

### 운영 PC Runner 배정과 CI 활성화의 독립 장애 구분

- 최신 `main` `5b8c751d4c8b711797c36b1a461b543abc11298e`, PR #4088 완전 병합 상태 보존. 새 코드/운영 설정 변경은 필요 증거 없이 수행하지 않음.
- 정상 운영 PC A 원본 [Run 45881716545](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45881716545) Job 140122406010: `zgmini-pc-03`, 레이블 `self-hosted, Windows, X64, zgmini-pc-control`, **2026-11-26 19:11:12~19:11:44 UTC SUCCESS**.
- 그 뒤 기존 운영 PC A [Run 45883221676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883221676) Job 140127435932: **queued, runner_id=0, runner_name 공백**. 별도 W06 PC Job [45884082348](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45884082348)도 `queued`, 같은 운영 label. S6 #4069 정확 `pausedAt/resumedAt`와 Runner Online·Busy·Watchdog 상태는 여전히 미확인. '오프라인' 또는 'S6가 원인'이라고 확정할 증거 없음.
- **격리 CI는 별도 정상:** PR #4088 C996 [Run 45888855342](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855342) Job 140146247627이 격리 Runner **`zgmini-handoff-ci-spare-01`, runner_id=27**, `zgmini-handoff-ci-isolated` label에서 **2026-11-26 20:12:19~20:12:47 UTC SUCCESS**. 따라서 GitHub 전체 CI 중단이나 모든 Windows Runner Offline이라는 주장은 반증됨. 격리 Runner를 운영 PC A/B 대체 실행기로 오인하지 않는다.
- 자동 승인 이벤트 실행도 구분: Native A/Writer 발행 [Run 45889169501](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45889169501) 두 Job **skipped**; Controller B 제출 [Run 45889409938](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45889409938) **skipped**. 반면 기존 Approval Event Intake [Run 45889169522](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45889169522)는 SUCCESS. CI 트리거 인프라 전체 실패가 아니라 독립 활성화/업무 승인 Gate를 계속 확인할 필요가 있다.
- 연결된 GitHub Actions Variables 사용자 세션의 **이전 브라우저 탭 스냅샷**(마지막 열람 2026-11-26 14:37 UTC)에서 `ZGMINI_CI_CONTROLLER_B_ENABLED=false`; `ZGMINI_CI_NATIVE_A_ENABLED`, `ZGMINI_CI_NATIVE_WRITER_B_ENABLED` 및 효과 실행 플래그는 목록에 보이지 않음. 이것은 **과거 UI 스냅샷이고 최신 변수의 실시간 조회가 아님**. GitHub Connector에서 repository runner/settings read 경로가 지원되지 않아 현시점 Online/Busy와 변수 값을 현재 시점으로 확정하지 않는다. 새 보안 권한/활성화 변수를 임의 설정하지 않는다.
- 과거 격리 PC 진단 [Run 45871432737](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45871432737) `2026-11-26T17:56:54Z`는 `CI_CONTROLLER_B_AUTO_POLICY_NOT_CONFIGURED`; 그때 독립 Owner Scope와 installed receiver 미입증. 최신 정책 생성/설치는 아직 증거 없음.
- #4078 Workflow Run **미생성**(19:14:52 UTC)과 #4082/4080 **Run 생성 후 운영 Runner 미배정**은 서로 다른 실패 단계다. #4069의 S6 중지창과 #4078 공백 연계는 실제 local journal 없이 가능성만 유지하며, 이미 별도 S6 담당 Issue에서 조사 중인 범위에 중복 운영 쓰기를 만들지 않는다.

### 판정·다음 직접 실행

1. **소스 개선 완료:** native A/Writer B 사전 승인 결합, Owner B installed-result proof, 영구 effect claim, 이전 #4085/#4086/#4088 정확 CI 3/3 및 main 병합 유효. 해당 부분 추가 소스 재작성은 새 실패 증거 없이는 하지 않는다.
2. **현재 필수 원인 관측:** 기존 공식 경로에서 6개 `zgmini-pc-0{1..6}` 등록·Online/Busy 및 현장 Watchdog/Supervisor S6 journal phase, 승인된 Native Scope/proof·정확 설치 SHA 확인. 운영 PC 연결이 없어 A Run 재발행/격리 Runner로 PC 실행 대체 금지.
3. **CI 권한 활성화:** 현재 Actions vars와 실제 Owner-승인 business grant/independent B policy installer의 정확 원문을 대조한다. 이전 UI false/absent와 CI skipped를 원인 후보로 구분한다. 새 권한·보안 변경은 승인 없는 설정 변경 금지.
4. 권한과 실행기가 검증된 효과만 자연 CI→단회 dispatch→PC A/Writer B/Controller B→JSON/TXT 원본 readback. **무인 실운영 완료 0/3**을 유지한다. 각 고유 효과는 독립적으로 다음 단계 진행.

## 20. 열여섯 번째 실행 기록 — 격리 Publisher 정책 경로 불일치 확인 (2026-11-27 KST)

### 근거와 실패 조건

- 최신 main `5b8c751d4c8b711797c36b1a461b543abc11298e`, Native Publisher는 분리된 물리 PC의 `zgmini-handoff-ci-isolated` Runner에서 실행한다. 실적: 격리 `zgmini-handoff-ci-spare-01` C996 Job [45888855342](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45888855342) PASS.
- 그런데 `ci-approval/native-publisher-entry.mjs::main`은 `readNativeScope(effect)`와 `readNativeInstalledProof(effect)` 기본 경로를 그대로 호출하여 **운영 PC용 `E:\\ZGmini\\data\\pc-writer\\ci-native`**를 격리 PC에서 찾는다. `docs/PC_OPERATING_SYSTEMS_CANONICAL.md` 2026-11-12 원본 실측에서 격리 장비에는 `E:\\ZGmini` 운영 루트가 없음. **현재 2026-11-27의 해당 경로가 여전히 없는지 현장 재실측은 불가**; 이전 장비 구조와 최신 소스 기본값의 불일치는 확정.
- 실제 C급 영수증 저장소는 격리 PC의 기존 `C:\\ProgramData\\ZGMINI-CI\\ControllerBReceipts`에서 2026-11-26 승인된 독립 파일 [#3925](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3925) write 및 [#3926](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3926) 다음 Run readback PASS 이력이 있다. 이는 **CI Native 전용 scope/proof 설치나 Controller B 활성화 증명이 아니다**.

### 최소 소스 수정 — PR #4089

- 대상 브랜치 `codex/ci-native-isolated-policy-root-20261127`. [PR #4089](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4089), 정확 최초 HEAD `d265e6c01a82293555584f06c8ad03a13b08643f`.
- 격리 Publisher의 Owner-B 승인 Scope/Proof read-only 위치를 **별도 사전 준비된 `ZGMINI_CI_NATIVE_SCOPE_ROOT`**로 받는다. 기존 쓰기 가능한 영구 단회 발행 영수증 `ZGMINI_CI_NATIVE_RECEIPT_ROOT`는 그대로 사용하고, 두 root의 같음·상하위 포함·symlink/reparse·실경로 치환·TEMP/Runner Checkout policy 위치를 거부. 디렉터리 자동 생성·파일 복제·새 승인 원본 생성 없음.
- 모든 B 증명 보호(`nativePolicySha256`, 완료 영수증 `requestId/effect/actualControllerSha/protectedStateUnchanged` 일치) 및 업무 승인 byte hash, 독립 workflow/run/blob 검사는 유지. 기존 Controller/Writer 효과·Runner 라벨·실행 옵션·데이터 변경 0.
- `tests/ci-native-publisher-entry.test.mjs`: 두 effect 격리 local scope+proof readback, 사용하지 않는 receipt root, 정책 위치 겹침·임시/미존재/root 없는 경우 거부, workflow disabled opt-in 회귀 추가. 정확 HEAD CI [Windows Source 45890326250](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45890326250), [C996 45890326238](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45890326238), [Secret Scan 45890326194](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45890326194), 최초 관측 queued/in_progress로 **병합 전**.

### 다음 실제 완료 의존성

1. #4089 정확 HEAD CI 3/3을 확인하여 source 실패 시 원인 최소 정정, 성공 시 main 병합 및 3파일 readback. 사전 승인 없는 runtime 설치로 해석 금지.
2. **별도 격리 PC의 Native 읽기 전용 정책·B-installed proof 위치와 파일 바이트/권한/출처**를 실제 독립 승인 경로에서 설치하고 `ZGMINI_CI_NATIVE_SCOPE_ROOT` 설정; 새 보안 권한/수동 관리자 변경은 별도 승인 없이 자동 수행하지 않는다. 기존 receipt root 영수증 파일을 정책 원본으로 승격하지 않는다.
3. 운영 PC 6 Runner 현재 실제 Online·Busy/Watchdog/S6 journal readback은 여전히 공식 조회 미지원, 기존 `#4080` queued 요청을 재발행하지 않음. A/Writer B/Controller B 실제 무인 종단 완료 **0/3**.

### #4089 완료 증거 — 정확 HEAD CI 및 main 반영

- [PR #4089](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4089) 최종 HEAD `d265e6c01a82293555584f06c8ad03a13b08643f` 원본 3 CI의 `head_sha`, `completed/success` 재검증:
  - Windows Source [45890326250](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45890326250) **SUCCESS**, 신규 Native isolated scope/proof readback 및 경로 겹침/임시 root 차단 시험 포함
  - C996 [45890326238](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45890326238) **SUCCESS**
  - Secret Scan [45890326194](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45890326194) **SUCCESS**
- **CI 3/3 후 main squash 병합 `d73340a799162eb74060374f5f43170f65b4fe76`**, PR 상태 `closed/merged`, main HEAD와 변경 3파일의 Git blob 원본 재조회:
  - `.github/workflows/ci-native-auto-publish.yml` `4f8babf82910d3286d975bfbbb9218c193137759`
  - `ci-approval/native-publisher-entry.mjs` `93fdf1585c10c70229fec2987b05228450f1da5b`
  - `tests/ci-native-publisher-entry.test.mjs` `a7365b6c26f68a0767822d26fb4bf13f908411ca`
- **기능 범위 완료:** 이전 운영-PC E: 기본경로를 별도 격리 PC Publisher에서 무조건 사용하던 source 결함 수정. `ZGMINI_CI_NATIVE_SCOPE_ROOT`는 **독립적으로 설치·관리하는 읽기 전용 B-approved 정책 루트**이고, 기존 `ZGMINI_CI_NATIVE_RECEIPT_ROOT`는 단회 발행 영수증 전용 쓰기 root로 유지. 두 path의 포함/중첩·symlink·checkout/TEMP 정책 사용 거부. 실제 Owner-B 승인 증명 및 A/Writer receiver 기존 source/실행/권한 검사 유지.
- **운영 적용 미완료:** 해당 새 변수의 실제 등록·격리 PC 경로/ACL/정확한 Owner-approved Scope·proof 설치를 소스 변경만으로 단정하지 않는다. 정책·파일·GH 변수·Controller·Core·DB를 운영 변경한 적 없고 신규 A/B 요청도 발행하지 않았다. Native/Controller B 활성화 여부와 실제 운영 Windows Runner 6개 상태는 여전히 직접 실측하지 못했다. 운영 무인 완료율 **0/3** 유지.
- **다음 직접 필수 실행:** 기존 독립 승인 계약에서 격리 PC의 승인 정책 root를 실제 준비/검증하고 `ZGMINI_CI_NATIVE_SCOPE_ROOT` 변수를 허가된 범위에서 연결 → 운영 PC Runner와 설치 승인 SHA 확인 → A/Writer B/Controller B의 각 실제 단회 원본 결과 JSON/TXT까지 확인. 새 관리자/보안 범위 승인이 필요하면 효과·정확 경로/해시를 분리해 처리하고 설정 변경으로 승인 증거를 대체하지 않는다.

## 21. 열일곱 번째 실행 기록 — 운영 Runner 6/6 실제 복구 및 Native 활성화 계약 분리 (2026-11-27 KST)

### 현장 Runner/기존 A 완료 증거

- 사용자 제공 GitHub Runners 화면(2026-11-27 오전): `zgmini-pc-01..06` 6/6 **Idle**, 격리 `zgmini-handoff-ci-spare-01` **Active**. UI 스냅샷을 전 기간의 동작으로 확대하지 않음.
- 기존 원본 [#4080 A Run 45883221676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883221676), Job 140127435932가 운영 `zgmini-pc-03`에서 **completed/success** (2026-11-26 21:09:46~21:11:18 UTC). 기존 #4080 Issue 댓글 [7203475101](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4080#issuecomment-7203475101)에서 고유 원격 결과 `results/pc-process-inventory-45883221676-1-operating.json/.txt` 2/2 readback PASS.
- 원본 JSON blob `9c204f8a5d427826d8d5b82777432967049ac2de` / TXT `801ac65dc0a20a2f5fd54e25b436481f80e47465`: `PROCESS_INVENTORY_COLLECTED`, 실제 `observedAtUtc=2026-11-26T21:10:54.821Z`, `maintenance.runtimeState=HEALTHY`, `automationState=HEALTHY`, `workflowState=active`, `runtimeSignals` Controller source verified/Supervisor identity·fresh heartbeat/6 children/allSixOnline **각 true**, `installLockHeld=false`. Runner roster `QUERY_RETURNED`: 6/6 online, 당해 실행 중 03만 Busy. 0 operational writes/retries.
- 실제 설치 `actualControllerSha=3c7d4cfefacf072fd35cb19706b352c64c5e4fd2`, `maintenanceSourceSha=5a85f803fd9cb280561395f88a3544ee8e7d4660`. **main 최신 SHA와 운영 설치 SHA를 혼동 금지**.
- 기존 [#4082 W06 Run 45884082348](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45884082348) Job 140130350496 `zgmini-pc-01`에서 **completed/success**, 단 실제 JSON/TXT `results/45884082348-1-seat-1.json/.txt` (blob `86a310ecefbe9e7c39f76e91436297dc699203f0` / `528a850e66df6ffaea4faee6f490c26c21df8fbe`)는 **STATE_UNKNOWN / CNN_APPROVED_D1_READ_UNVERIFIED**, `firstFail=ALLOWLISTED_OPERATION`, SQLite opened/보호 hash 불변, D1/API NOT_CHECKED. W06 원담당 범위로 분리; 동일 요청 재실행하지 않는다. #4082 opened+labeled 이중 Run 중 후발 [45884083567](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45884083567)은 skipped.

### Runner 복구와 Native 무인 승인 0/3의 분리

- 기존 S6 #4069은 원본 `UNKNOWN`; 소스/수동 읽기 원장에서 `RECOVERY_REQUIRED`, `failedAt=WATCHDOG_RELEASE_OUTCOME_UNVERIFIED` 확인 이력이 있으며, 새로운 운영 Runner 정상화만으로 **원래 S6 승격 종단 성공/원장 소급 완료로 판단하지 않는다**. S6 총괄이 담당하는 원본 CAS/lease 보존. main 최신 `b08f3a482e9bb39523f47675ae06bc6e02e01d2d`는 신규 S6 시작 전 독립 crash-safe 복구 증명을 요구하는 fail-closed 소스 병합, 기존 운영 설치와 구분.
- **Native Controller B 실측 미승인**: #4080 JSON의 `ciControllerBReceiver.policyState=PRESENT_FORMAT_ONLY`, `approvedV2PinMatches=false`, `approvedReceiptGuardPinMatches=false`, `executionAuthorized=false`, `installedSourceIntegrityAsserted=false`. 이것은 단순 Runner OFFLINE 문제가 아니라 **독립 설치 승인/pin이 실제로 안 맞는 별도 실행 경계**. 임의 GitHub 설정 true/미승인 재설치 금지.
- Native A/Writer Publisher [Run 45890646874](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45890646874) 2개 Job 모두 skipped, Controller B [45890736341](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45890736341) skipped. CI opt-in bool의 현재 값은 GitHub 연결에서 조회 불가; skipped를 승인 증명으로 해석하지 않는다.
- 지난 PR #4085/#4086/#4088/#4089의 source-only 3/3 및 main 병합은 유효. 그러나 격리 PC의 `ZGMINI_CI_NATIVE_SCOPE_ROOT`·영구 claim root 및 B-installed proof/업무 원문 실측은 미확인. 원본 Owner-B 정책/영수증 외 다른 파일을 승인 source로 대신 쓰지 않는다.
- 무인 실제 A·Writer B·Controller B **0/3 (0%)** 유지. 운영 Runner 복구를 이 분모에 자동 추가하지 않는다. 새 A/B 요청·CI 재실행·정책 발행·GitHub 변수/파일/DB/Task 변경 **0건**.

### 다음 필수 실행

1. 운영 Runner 재배정은 **회복됨**으로 최신 결과 반영하고 불필요한 Runner 복구/재등록 조사 중단.
2. A·Writer B: 격리 PC native read-only scope + Owner-B installed proof + 저장된 request/approval SHA + 발행 영구 receipt root의 실존/신뢰/원본 readback 확인. 없으면 허위 정책 생성 금지; 해당 효과의 승인 범위/원본이 갖춰진 뒤에만 기존 Workflow 조건을 허용.
3. Controller B: 현재 `approvedV2PinMatches=false`·`approvedReceiptGuardPinMatches=false`의 **설치/원본 정확 SHA 차이**를 승인된 읽기 경로로 구분하고 기존 Owner B 설치/승인 계약으로만 처리. 다른 B 효과와 공유 lease가 실제 충돌할 때만 직렬화.
4. 검증 가능한 효과부터 자연 CI 완료 → exact dispatch/원장 → 운영 A·Writer/Controller B 실행 → 설치 SHA와 JSON/TXT remote 결과를 동일 requestId/effect에 대조. 각 효과 종료 PASS만 실제 1/3 카운트.

## 22. 열여덟 번째 실행 기록 — 운영 A 정책 CAS 실측 및 이전 핀 판정 정정 (2026-11-27 KST)

### 운영 Runner 복구 후 추가 원본 증거
- 기존 총괄의 독립 A #4092 [Run 45896563100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45896563100) `results/pc-process-inventory-45896563100-1-operating.json/.txt`: `READ_ONLY_OBSERVED/S6_ONCE_JOURNAL_PHASE_OBSERVED`, 운영 `zgmini-pc-05`, 원본 claim 존재, journal `RECOVERY_REQUIRED`/`WATCHDOG_RELEASE_OUTCOME_UNVERIFIED`/`S6_PORT_PROMOTION_UNVERIFIED`, `leaseReleaseAcknowledged=true`, `backlogState=RESUMED`, `successEstablished=false`, `originalRequestRetried=false`. Git blob JSON `681976a4681d44f34f831b57bc231b2e507c8a8f`, TXT `9343616c9a498675eef3e1303c0deeacd369cbcd`. Runner 재연결과 S6 과거 승격 완료 구분, 총괄 원본 CAS 복구 권한 보존.
- 운영 복구 뒤 실제 #4080 [Run 45883221676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45883221676) `PASS/PROCESS_INVENTORY_COLLECTED`: `zgmini-pc-01..06` 6 Online, Supervisor heartbeat/identity 정상, Controller SHA `3c7d4cfefacf072fd35cb19706b352c64c5e4fd2`, 유지보수기 source `5a85f803fd9cb280561395f88a3544ee8e7d4660`, lease 없음, Workflow active. 이 증거는 Native 자동화 B 승인 영수증이 아니다.

### Controller B 설치 승인 진단 오류의 정확한 구분
- 이전 §21에 적힌 `#4080 ciControllerBReceiver.approvedV2PinMatches=false`, `approvedReceiptGuardPinMatches=false`는 **현재 설치 정책의 무효 판정이 아니며**, `tools/pc-process-inventory-readonly.mjs::inspectCiControllerBReceiverReadOnly`에 하드코딩된 **두 과거 설치 버전** `08c0df1c...`/`73f70de9...` 및 당시 Workflow blob을 대상으로 하는 비교값이다. `executionAuthorized=false`는 이 **읽기 전용 응답의 고정 필드**이지 검증된 실제 보안 권한 무효 사건의 리턴이 아니다.
- 앞선 독립 A #4025 [Run 45870801994](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45870801994), 원본 `results/pc-process-inventory-45870801994-1-operating.json/.txt`: `PASS/CI_POLICY_CAS_READONLY_OBSERVED`; 실설치 maintainer `5a85f803fd9cb280561395f88a3544ee8e7d4660`, 설치 manifest SHA256 `0e1903fd9052b1e2c72812fde07c6338a79287e673a4cd9e715dedf23883f589`, workflowId `430972394`, 설치 정책 blob `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3`, enabled shape PASS. 같은 blob은 현재 `main`의 `.github/workflows/ci-approval-controller-b.yml`과 정확 일치하며 승인 명세 `approvals/maintenance-handoffs/5a85f803fd9cb280561395f88a3544ee8e7d4660.json`과도 일치한다.
- 다만 #4025은 S6 #4069 이전이므로 **현재 설치 manifest 바이트 동일성은 미확인**. 사용자 지시 범위의 고정 A [#4100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4100), requestId `62d2bc4c-412a-4c56-a943-bdfc0479f019`, operation `process-inventory-readonly`, probe `ci-controller-b-policy-cas-readonly`를 **1회** 발행. [Run 45897081642](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45897081642) 등록, 운영 Reader 실제 실행 확인, 최초 조회 당시 `in_progress`; 최종 JSON/TXT·현재 manifest SHA 결과는 아직 반환되지 않았으므로 PASS/FAIL을 만들지 않는다. 중복 요청·재시도 금지.
- 별도 격리 PC 자동 발행 진단 #4029 [Run 45871432737](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45871432737): `CI_CONTROLLER_B_AUTO_POLICY_NOT_CONFIGURED`, `ZGMINI_CI_CONTROLLER_B_ENABLED=false`, `policyConfigured=false`, 독립 Owner 업무 허가 미입증. 이는 **현재 검증 가능한 자동 B 발행 차단 범위**로, 설치 정책 CAS PASS와 별개의 효과다. 현 시점 활성화 변수 값 직접 readback은 없으며 과거 결과와 Source skip만 이용해 현재 상태를 단정하지 않는다.
- Native A·Writer B 별도 격리 `ZGMINI_CI_NATIVE_SCOPE_ROOT`/영구 영수증 root의 실제 설치 원본과 독립 B proof readback은 미확인. GitHub `main`의 자동화 Source 병합·CI PASS는 보존하며 별도 새로운 비즈니스 권한/설치 증명을 제조하지 않는다.

### 다음 실제 실행
1. **기존 #4100 Run 45897081642** 완료를 확인해 소진된 A의 JSON/TXT·source SHA·raw manifest SHA와 #4025를 대조하고 변경이면 원본 설치 계약으로만 분기한다.
2. Controller B Publisher: 기존 owner-approved business grant와 정확 GitHub 변수 및 격리 PC 정책 구성의 readback을 공식 승인 경로로 확인, 새 효과/보안 권한을 임의 생성하지 않는다.
3. Native A/Writer B: 격리 PC read-only 정책/설치 proof/claim roots의 실제 preimage가 확보된 뒤에만 독립 실행 권한 평가; 동일 Run 재발행 금지. 각 효과별 자동 CI→단회 발행→Windows 실행→JSON/TXT 결과가 실제로 성립할 때에만 운영 0/3을 올린다.

### #4100 최종 영수증 — S6 이후 설치된 승인 정책 불변 입증

- 단회 [Issue #4100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4100) / [Run 45897081642](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45897081642) Job `operating-process-snapshot` `completed/success`; 실제 `zgmini-pc-04`, observedAtUtc `2026-11-26T21:19:57.158Z`.
- `results/pc-process-inventory-45897081642-1-operating.json` blob `cd2606983db3726538bb693acdef4f55bad5ee29`, 동일 stem TXT blob `8cbc04bc3657d2310af7d301d64daa76995bbfc7`. 실제 `PASS / CI_POLICY_CAS_READONLY_OBSERVED`, 0 operational writes/retries/provider calls.
- `sourceSha=5a85f803fd9cb280561395f88a3544ee8e7d4660`, `installedManifestSha256=0e1903fd9052b1e2c72812fde07c6338a79287e673a4cd9e715dedf23883f589`, `workflowId=430972394`, `workflowBlobSha=27e48ecde81bdf6f15cccffcffd9b3e70482a5f3`, fixed Workflow path/설치 정책 형식 PASS. 기존 S6 전 [#4025](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4025)의 **동일 4개 값과 현재 설치 정책 manifest SHA까지 정확 일치**. 현재 main Workflow blob과 승인된 #4024 B manifest pin도 일치.
- **검증 결론:** 이 범위에 한해 S6 이후 Controller B 독립 설치 정책을 다시 B로 설치할 필요 없음. `ciControllerBReceiver.approvedV2PinMatches=false`는 구형 두 설치의 비교 필드일 뿐이고 현재 설치 무결성 위반이 아님. `executionAuthorized=false`는 A 읽기 응답 고정값이므로 Publisher에 실제 business grant가 있는지 판단하지 못함.
- [Issue #4100 결론 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4100#issuecomment-7203640152) 게시 후 `closed/completed` 확인. 기존 요청을 반복 발행하지 않는다.
- **남은 실제 자동화 범위:** 격리 CI Controller B의 `ZGMINI_CI_CONTROLLER_B_POLICY`와 `ENABLED` 변수는 기존 #4029에서 미구성/비활성이고 현재 재설정 증거 없음. 새 Owner 업무 위임·실제 A/B 후보 승인·본래 business effect가 독립적으로 검증된 경우에만 정규 자동 발행을 할 수 있다. Native A/Writer B의 Owner-B-installed scope/proof root도 현장 확인되지 않았다. **A·Writer B·Controller B 실제 무인 종단 완료율 0/3 유지**. S6 0/1도 과거 journal 원본 보존.

## 23. 열아홉 번째 실행 기록 — Native 격리 PC 고정 A 조회 개선 (2026-11-27 KST)

### 관측 필요성과 기존 완료점

- Native A/Writer B source PR #4085/#4086/#4088/#4089는 정확 CI 및 main 병합 완료. Runner 6/6 정상 복구·공통 A #4080 PASS와 Controller B 정책 CAS #4100 PASS는 별개 실제 증거로 보존. 자동 무인 A·Writer B·Controller B 종단은 **0/3**.
- 격리 PC에 설치된 Native 정책·B-installed proof 및 단회 receipt root의 현재 상태를 읽는 기존 Owner A probe가 없었다. CI의 Native 발행 Job skipped는 실행 조건 불충족만 나타내고 실제 PC 설정/파일 존재를 입증하지 않는다. 읽기 결함을 신뢰된 기존 장비 조회기로 최소 보완.
- 별도 S6 담당자의 [PR #4098](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4098)은 공통 `tools/pc-process-inventory-readonly.mjs`의 S6 원장 3003·3056 부근을 수정 중이나, 아래 Native 수정과 hunk가 겹치지 않는다. 타 담당 파일 변경 보존, 강제 reset/rebase 없음.

### Native A/Writer 독립 로컬 정책 관측 PR #4107

- 신규 브랜치 `codex/ci-native-local-preflight-a-20261127`. [PR #4107](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4107) 최초 HEAD `48fa90d729e5bad1a5de4ce558d85138328bde76`.
- 기존 Owner 인증 고정 A `pc-process-inventory-readonly`의 격리 PC `role=handoff`에 `probe=ci-native-publisher-local-readonly`를 추가. 임의 path/command/추가 Issue 필드 수용 없음.
- `tools/ci-native-publisher-local-readonly.mjs`는 이미 구현된 공식 `createNativePublisherLocalPolicyPorts` 및 `readNativeScope/readNativeInstalledProof`를 재사용한다. Native A 및 Writer B 두 효과에 대해 정책·원문 SHA·별도 proof 형식과 일치성, 설정된 policy/receipt 루트의 분리·심볼릭 링크·임시 경로 차단을 읽기 전용으로 관측한다.
- 결과는 루트 구성/분리 여부, 두 효과의 `CI_NATIVE_LOCAL_*` 고정 상태 코드와 불리언, Native publisher/execution flag의 ENABLED/DISABLED/UNSET_OR_INVALID 값만 포함. 실제 경로·환경변수 원문·승인 JSON/base64 bytes·secret·실행 인증정보는 반환하지 않는다.
- **이 읽기 진단은 독립 GitHub B 설치 영수증을 확인하지 않음.** `independentGitHubInstallationReceiptVerified=false`, `canPublish/canExecute/canInstall=false` 고정. 실제 발행·설치·승인 효과 없음.
- 변경 4파일: 기존 `.github/workflows/pc-process-inventory-readonly.yml`, `tools/pc-process-inventory-readonly.mjs`, 신규 `tools/ci-native-publisher-local-readonly.mjs`, `tests/ci-native-publisher-local-readonly.test.mjs`. 배정된 Runner/업무 스키마/DB/D1/운영 설정/Native 수신기는 불변.
- 테스트: 정상 2효과·루트 누락/불신·scope/proof 누락·승인 바이트 변조·비활성 정책·Owner/role/입력 범위·TXT/JSON 기밀 redaction 및 기존 발행 gate 유지.
- 정확 HEAD CI [Process Source 45897985942](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45897985942), [C996 45897985931](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45897985931), [Secret 45897985992](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45897985992). 최초 조회 queued 3건으로 병합 전; 이전 HEAD 성공 재사용 금지.

### 다음 필수 실행

1. #4107 정확 HEAD CI 실제 결과 회수, 관련 시험 실패면 최소 수정 후 재검증. 3/3 성공 시 최신 main 및 동시 작업 원문 보존해 병합·변경 blob 확인.
2. 기존 정규 Owner A로 격리 PC fixed probe 1회 Issue→실행→JSON/TXT 원본 readback, 현재 Native 설정과 설치된 파일의 존재·동등성 대조. 중복 Job 생성 금지.
3. 별도 검증된 B 승인 원본·독립 설치 영수증·원자 단회 receipt 및 실제 Owner 범위가 정확히 갖춰진 효과만 자동 CI 발행/PC 실행으로 연결. 현행 운영 종단 0/3 유지; 새 보안 권한/승인 원본/설치 파일을 진단 결과로 자동 생성하지 않는다.

## 24. 스무 번째 실행 기록 — #4107 병합 및 격리 PC 실제 Native 설치 경로 판정 (2026-11-27 KST)

### 정확 HEAD 소스·CI 통합

- [PR #4107](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4107) 최종 HEAD `48fa90d729e5bad1a5de4ce558d85138328bde76`: 세 개의 실제 GitHub Actions Run이 같은 `head_sha`에서 `completed/success`인 것을 확인.
  - [C996 Run 45897985931](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45897985931) SUCCESS
  - [Process Source Run 45897985942](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45897985942) SUCCESS (기존 고정 A 검증 및 신규 Native 격리 정책 진단 회귀시험 포함)
  - [Secret Scan Run 45897985992](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45897985992) SUCCESS.
- 정규 squash **main 병합 `524dd05f42fa921ff80a09b2a9a65d4ee729b99e`**. PR closed/merged·main HEAD 및 4개 파일 Git blob readback 완료:
  - `.github/workflows/pc-process-inventory-readonly.yml` `cec9d983dec0bcc816ada5f063a8aa21315cce50`
  - `tools/ci-native-publisher-local-readonly.mjs` `c77c0f58d78827634a8e66a3181e1f5e332168ee`
  - `tools/pc-process-inventory-readonly.mjs` `4340c884dd3ca1e0c06b3ba8031a695ad5c4c88a`
  - `tests/ci-native-publisher-local-readonly.test.mjs` `0795f629dd1775e85bb5c8c75cbafb059ab9415`.
- 동시 S6 Watchdog #4095 main 변경 및 별도 S6 조회 #4098 작업 보존. 기존 Writer/Controller 코드·정책/DB/설치 파일/실제 GitHub vars 변경 없음.

### 운영 격리 PC 단회 A 실측 — #4113

- [Issue #4113](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4113), 인증된 기존 `process-inventory-readonly`, `role=handoff`, 고정 `probe=ci-native-publisher-local-readonly`, requestId `4f9a148f-674d-4b35-a60e-2f1da75b15bd` **1회 생성**.
- 실제 [Run 45898829611](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45898829611) source HEAD `b441848f5295484b34e1141b8471e57cdb1be865`에서 격리 `zgmini-handoff-ci-spare-01` Job 140179327278 실행. 관측 `2026-11-26T21:33:18.936Z`.
- 원격 **2/2 원본 readback**: `results/pc-process-inventory-45898829611-1-handoff.json` blob `b2dda9cf0fc370f4ba92993d7a70cfee53f50e8f`, 대응 TXT blob `801ce188e9fe14d029a23fa41b6c8af91ab17b4e`. 해당 고유 Issue 댓글 [7203838960](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4113#issuecomment-7203838960)이 동일 result stem을 확인함.
- 실제 Native 관측 `READ_ONLY_OBSERVED / CI_NATIVE_LOCAL_ROOTS_NOT_CONFIGURED`:
  - `scopeRootConfigured=false`, `receiptRootConfigured=false`, `independentRootsVerified=false`.
  - Publisher A/Writer B, execution A/Writer B 4개 opt-in 모두 `UNSET_OR_INVALID`.
  - A와 Writer B의 `scopeFormatObserved=false`, `installedProofFormatObserved=false`, `policyBytesMatched=false`; 이들은 **Root 미설정으로 아직 관측하지 않은 상태**이지 파일 손상을 입증한 값이 아님.
  - `independentGitHubInstallationReceiptVerified=false`, `canPublish/canExecute/canInstall=false`, `operationalWrites=0`, 재시도 0. 실효과 실행/새 승인 없음.
- Workflow는 `completed/failure`이며 Job의 `Collect read-only runtime process snapshot on isolated handoff PC`가 `failure`. 로그 `PROCESS_INVENTORY_VERIFIED role=handoff status=READ_ONLY_OBSERVED code=CI_NATIVE_LOCAL_ROOTS_NOT_CONFIGURED` 이후 `exit code 2`. 원본/댓글 업로드 실패가 아니라 기존 `tools/pc-process-inventory-readonly.mjs`의 `status !== 'PASS'`이면 2로 fail-closed하는 계약의 정상 차단 동작. 안전 검사 완화나 가짜 PASS 처리하지 않음.
- 해당 A 진단 고유 결과 및 차단 범위를 [#4113 판정 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4113#issuecomment-7203853496)에 기록하고, 읽기 진단 Issue #4113을 **closed/completed**. 실제 자동화 승인 활성화가 완료된 것으로 표시하지 않음.

### 남은 실행

1. 격리 PC Native read-only scope 정책/독립 B-installed proof, 영구 단회 receipt root는 현재 Workflow 환경에서 모두 **미설정**. 기존 Owner 업무 승인 원본과 정확한 B 설치 proof 및 격리 PC 실제 Root/ACL preimage가 따로 증명되는지 확인하고, 기존 정규 설치/설정 변경 권한이 있는 범위에 한해서만 연결. 신뢰 root나 승인 원본을 GitHub Source fixture, 타 효과 영수증, CI 성공만으로 생성하지 않는다.
2. 실제 설정이 검증된 효과만 **Native A / Writer B** 자연 CI → 단회 발행 → 정규 Windows Receiver 실행 및 원본 JSON/TXT 확인. Controller B는 독립 #4100 CAS PASS를 유지하되 자동 발행 정책(#4029 미구성 당시)과 업무 Owner proof는 별도 검증.
3. 현재 Native/Controller B 실제 무인 종단 **0/3**. Runner 6/6 복구와 원래 S6 과거 UNKNOWN을 분리 유지. 이번 소스 CI/고정 A 발행 성공을 3개 무인 효과로 계산하지 않는다.

### Controller B 별도 현재 활성화 상태 — 중복 금지 대기 요청

- Native A/Writer B의 격리 Root 미설정과 **다른 효과**인 Controller B 자동 발행 상태를 구분하기 위해 기존 고정 Owner A `role=handoff`, `probe=ci-controller-b-activation-readonly` 단회 [Issue #4117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117)를 requestId `b0d6a8ce-c503-4651-b21c-7c830ce38c51`로 1회 접수.
- 등록된 [Run 45899164961](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45899164961)의 `handoff-process-snapshot`은 마지막 확인 시 `queued`/미배정, 원격 결과 댓글 0. 기존 #4029의 과거 `CI_CONTROLLER_B_AUTO_POLICY_NOT_CONFIGURED`를 **현재 설정의 직접 증거로 재사용하지 않음**.
- 이 Job이 실제 PC에서 완료되면 같은 Issue의 고유 JSON/TXT와 실제 상태코드를 읽고, Controller B의 현재 변수/업무 정책 상태만 판정한다. 같은 진단 이슈 반복 발행·CI 강제 재시도·활성화 변수 임의 설정 금지.

## 25. 스물한 번째 실행 기록 — Controller B 격리 변수 현재 로그 및 A ref 충돌 (2026-11-27 KST)

### 정확한 현장 관측 — #4117

- [Issue #4117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117) 고유 requestId `b0d6a8ce-c503-4651-b21c-7c830ce38c51`, `role=handoff`, `probe=ci-controller-b-activation-readonly`; 기존 단회 A read-only 요청 1회만 등록. [Run 45899164961](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45899164961), Job `140180412269`, checkout/setup-node 성공 후 **`completed/failure`**.
- GitHub Actions 실제 해당 격리 Job 로그: `ZGMINI_CI_CONTROLLER_B_ENABLED=false`, `ZGMINI_CI_CONTROLLER_B_POLICY` 값은 **빈 문자열**. 과거 #4029 결과를 소급 재사용하지 않고 실제 현재 실행의 설정 제공값을 확인. 값 자체에 비밀 원문/승인 데이터는 없음. 현재 정책 검사 `tools/ci-controller-b-activation-readonly.mjs` 기준 예상 진단은 `CI_CONTROLLER_B_AUTO_POLICY_NOT_CONFIGURED`이나, **정규 결과 JSON/TXT 미확보로 A 읽기 PASS 판정하지 않음**.
- 원격 결과 실패는 `RESULT_PAIR_REF_CONFLICT_UNTOUCHED`, 종료코드 1. 코드 `writer-config-b/result-pair-atomic.mjs`의 비강제 main ref/CAS, 변경 HEAD·목적지 비존재를 검사한 bounded 1회 조건부 새 커밋 경로에서도 성공 확인되지 않아 fail-closed. **두 대상 경로 `results/pc-process-inventory-45899164961-1-handoff.json/.txt` 모두 GitHub contents 404**. 댓글 인증 영수증도 0.
- 해당 오류는 Controller B 비즈니스 승인이 거부된 코드가 아니라, **업로드 CAS/영수증 생성 실패**. 정확 경쟁 시각 및 어떤 CAS 분기 실패인지는 미입증. 뒤이어 같은 요청의 새 Issue/Run을 만들거나 Writer 안전 검사를 제거하지 않는다. 기존 정상 #4100 설치 정책 CAS와도 별개.
- 원인/미완료 범위를 [#4117 실행 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117#issuecomment-7203943021)에 기록. #4117은 원격 2/2 영수증이 없는 동안 열린 상태 유지; 실제 진단 완료로 잘못 종료하지 않는다.

### Native A·Writer B와 Controller B의 남은 운영 경계

- [#4113 Native A/Writer 격리 A](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4113) 원본 readback 2/2 `CI_NATIVE_LOCAL_ROOTS_NOT_CONFIGURED`: 읽기 전용 Owner-B 설치 scope root, 영구 claim receipt root 변수 미설정, A/Writer 두 Publisher/Executor flag 모두 `UNSET_OR_INVALID`. 정책/증명 내용 자체는 **미관측**.
- Controller B는 **별도 설정이 명시적으로 비활성 `false`, business policy 변수 빈 값**. 기존 설치된 유지보수기 정책 #4100의 CAS/Workflow blob PASS는 유지하고, 자동 Publisher grant 또는 사용자의 실제 Owner 업무 승인과 구분. 소스 CI/병합을 정책 활성화 증거로 대체 불가.
- GitHub repository Actions variables의 직접 현재 관리자 조회는 연결된 GitHub 도구가 API `actions/variables`를 거부. 주어진 도구에서 현재 실제 설정을 변경할 정규 GitHub Actions 변수 API도 제공되지 않음. 별도 인증된 B 설치 proof/Owner grant 및 승인된 설정 경로 확인 전 `enabled=true`/임의 정책 파일 쓰기/보안 해제/자동 승인 생성 금지.
- 실제 무인 종단 **A·Writer B·Controller B = 0/3** 그대로. 금회 PC 운영 파일/DB/Task/보안 값 변경·추가 업무 실행 효과 0. 공통 Runner와 Native 소스 재개선 불필요.

### 다음 필요한 실제 행동

1. A/Writer: 기설치 B-native Owner scope/proof 원본·영수증의 존재/업무 승인 범위를 확인하고, **신규 권한 생성 없이** 독립 루트 설정을 기존 승인된 운영 경로로 연결할 수 있는지 판정. 현재 원본은 미관측이므로 실효과 없는 경로 플래그만 설정하는 작업 금지.
2. Controller B: 기존 승인 업무 grant의 정확한 정책 JSON 및 Installed Receiver pin과 현재 GitHub 자동 발행 Policy 변수의 **빈 값**을 구분. 실효과와 업무 원본이 명확한 경우에만 정규 설정 경로로 정확 등록; 비슷한 서류/CI PASS로 grant 허위 생성 금지.
3. 세 효과 중 승인·실제 설치·정규 CI 권한이 완전히 입증된 것부터 실제 workflow_run → 단회 dispatch → 운영 PC 수신·효과 적용 → 결과 JSON/TXT 및 설치 SHA readback으로 효과별 DONE을 판정. #4117은 업로드 실패의 고유 증거를 보존하고 **확실한 환경 변화 없이 동일 PC A를 재발행하지 않음**.

## 26. 스물두 번째 실행 기록 — 검증된 두 번째 Git ref 경합에서 결과 쌍 보존 (2026-11-27 KST)

### 현재 운영 상태 및 결과 업로드 실패 조건

- [#4117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117) [Run 45899164961](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45899164961) 고정 Controller B handoff A는 조회 PC에 제공된 `ZGMINI_CI_CONTROLLER_B_ENABLED=false`, `ZGMINI_CI_CONTROLLER_B_POLICY` 빈 값을 job 로그로 확인. 그러나 `RESULT_PAIR_REF_CONFLICT_UNTOUCHED`로 JSON/TXT 결과가 main에 0/2, Issue readback 미완료. 기존 A 영수증 PASS 또는 실제 Controller B 실효과 승인/실행으로 계산하지 않는다.
- Git main에서 결과 업로더 오류 2026-11-26 21:38:07 UTC 전, 21:37:52/54 및 21:38:00/02 UTC에 정상 결과 보고 커밋 `952dbfd`, `bbc1e52`, `5c5baac`, `66dd011` 4건 연속 반영 확인. 경쟁적인 head 이동 가설에 실증 근거는 있지만 정확 어떤 PATCH 반환 분기에서 첫/두 번째 422가 발생했는지는 당시 로그에 없으므로 **운영 원인 확정 아님**.
- `writer-config-b/result-pair-atomic.mjs` 원본은 처음 422 때만 후손 HEAD 증명/목적지 JSON/TXT 미존재를 검사한 뒤 ref rebuild 1회 허용. 재검증된 **두 번째 서로 다른 HEAD 이동**에는 재구성 경로가 없어 422 반환 시 최종 `RESULT_PAIR_REF_CONFLICT_UNTOUCHED`. 이 부분은 소스에서 안전하게 구별·재현 가능.

### 최소 소스 변경 PR #4126

- 별도 브랜치 `codex/ci-proof-pair-double-cas-20261127`; [PR #4126](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4126), 최초 정확 HEAD `7c4dde3ff0e472f96a4b356804dd617de898996d`.
- **변경 3개:** `writer-config-b/result-pair-atomic.mjs`, 동일 `result-pair-test-fixture.mjs` 및 `result-pair-atomic.test.mjs`. 운영 파일·PC 설치·DB·보안변수·승인 Owner/effect 비변경. Shared 결과 업로더 기존 JSON/TXT 스키마·소스 계약·non-force CAS·단회 requestId·보호 원장 유지.
- **증거에 따른 추가 1회만:** 첫 번째와 두 번째 각각 이전 기준 SHA보다 새로운 Git `main` HEAD가 확실한 후손 `compare.status=ahead`이고 대상 두 경로가 둘 다 404인 것을 재검증하면 같은 결과 쌍을 신규 base tree/commit으로 재구성. 최대 3번의 non-force PATCH. 같은 HEAD에서 다시 422·비후손·기존 목적지·증명 실패·PATCH 결과 불명/네트워크 오류는 즉시 fail-closed, 응답 불명 시 읽기 전용 reconcile만 수행. A/B 업무 작업 자체는 재실행하지 않는다.
- 회귀 추가: **2회의 독립 HEAD 이동 → JSON/TXT 2/2 readback**, **두 번째 이동 시 하나라도 기존 파일 → 작성 0**, **세 번째 확정 ref 거절 → 재구성 없이 종료**. 기존 `same HEAD 422`에서 두 번만 PATCH, lost PATCH/중복 파일/비후손/권한 오류 계약 보존.
- 정확 HEAD CI: [Secret Scan 45900597757](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45900597757) **completed/success**, [C996 45900597687](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45900597687) `queued`, [Process Source 45900597719](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45900597719) `queued` (최초 관측). CI 결과 전 main 병합/운영 적용 없음.
- [#4117 보완 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117#issuecomment-7204098323)에 독립적인 경합 증거·source PR·과거 영수증 미복구 경계를 연결. 동일 Issue 재실행 또는 기존 결과 바이트 재구성 금지.

### 남은 정규 필수 실행

1. 정확 HEAD의 Process Source/C996 결과 회수 → 검증 성공 시 타 담당자 main 변경을 보존하여 PR 병합·Git blob 확인, 실패 시 해당 source 원인만 최소 수정.
2. 새로운 소스 CI PASS를 기존 #4117 영수증 복구로 오인하지 않는다. 그 고유 원본은 불명/미발행 유지. 새 승인·변수/정책 root 생성/설치 없이 독립 원본 존재를 추가 읽기.
3. Native A/Writer B의 격리 PC 루트·Publisher/Executor 플래그 미설정(#4113)과 Controller B policy empty/flag false(#4117)를 별도 보존. 승인된 독립 policy root/업무 Owner grant 및 실제 적용 명세가 확인된 범위에서만 정규 활성화·실효과 종단 검증. **무인 A/Writer B/Controller B 0/3** 유지.

### #4126 동시 소스 PR 경합 정리 — #4125 선병합 확인

- 동일한 공유 결과 업로더 3파일을 다른 담당자가 먼저 [PR #4125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4125)로 검증·병합. 원본 PR 최종 HEAD `e23880d6714bfb474431a50696b7181174f861b7`, 정확 3 CI **SUCCESS**: [Secret 45900499978](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45900499978), [Process Source 45900499948](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45900499948), [C996 45900500055](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45900500055). 병합 `main=2022e2270690d83bbabda9196abcf7bc38ceeaf6`, `writer-config-b/result-pair-atomic.mjs` Git blob `1b89a7232d931ad8d6b185ca67f941fada16e6f7`.
- 해당 구현도 최초 422 후 매번 최신 SHA가 검증된 후손 `ahead`인 경우에만 재구성하며 두 결과 경로 404·non-force CAS·응답 불명 시 읽기만·기존 경로 보존을 유지한다. 소스의 `MAX_PROVEN_REBASES=3`은 우리 PR #4126의 2회보다 **기존 범위에서 추가 1회** 더 수용하지만, 횟수가 유한하고 매번 독립 조건을 확인한다. PR #4125의 시험과 exact head CI 3/3은 이미 운영 전 source 검증으로 유효.
- 우리 [PR #4126](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4126)은 최신 main과 `dirty` 충돌임을 확인해 무리한 동기화·소스 덮어쓰기/중복 병합 대신 [superseded 판정 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4126#issuecomment-7204145981)을 게시한 뒤 **closed/unmerged** 확인. 전용 브랜치 기록은 보존. 위 §26의 #4126 `queued` 상태는 최초 관측 기록이며 현재 정본은 #4125 main 구현.
- 해당 source fix는 #4117 과거 `RESULT_PAIR_REF_CONFLICT_UNTOUCHED` 결과 0/2를 소급 복원하지 않으며, 현재 Native A/Writer B root·플래그 미설정과 Controller B `false/empty` 업무 승인 미구성도 해소하지 않는다. 사용자 C급/보안 변경 추가 승인 없이 정책·변수를 작성·활성화하지 않는다. **실제 무인 종단 A·Writer B·Controller B 0/3** 유지.
- 다음 필수 실행: 기존 #4117 결과 미확정 보존 및 새로운 정규 승인 업무의 정확 소스/업무 원본과 독립 Owner B installed policy/proof readback. 기설치 승인·보안설정 범위가 실제로 입증된 효과부터 정규 workflow_run → 영구 단회 dispatch → PC 실행 → JSON/TXT 효과 원본을 확인. 미확인 효과를 다른 운영 프로세스의 복구 대기로 확대하지 않음.

## 27. 스물세 번째 실행 기록 — 승인 근거 경로와 실제 자동 발행 구현의 불일치 확인 (2026-11-27 KST)

### 원본 readback — Source PASS와 업무 승인 미연결 구분

- 담당 브랜치 시작 HEAD `a6677ef9f0266d99f2db921e4e9f1321c5e12d97` 및 계획 §26을 계승. [PR #4125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4125) 병합 `2022e2270690d83bbabda9196abcf7bc38ceeaf6`은 기존 결과 업로더의 source-only 수정이며 과거 [#4117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117)의 JSON/TXT 0/2를 복원하지 않는다. 원본 #4117 OPEN/결과 미발행 보존, 재실행 0.
- Native A/Writer B 실측 [#4113](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4113) `CI_NATIVE_LOCAL_ROOTS_NOT_CONFIGURED`는 독립 scope/receipt root, 4개 플래그의 미설정 증거이며 그 안의 승인 원본 파일이 존재하지 않는다고 단정하지 않는다.
- Controller B 현장 [#4117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117) 로그는 `ZGMINI_CI_CONTROLLER_B_ENABLED=false`, `ZGMINI_CI_CONTROLLER_B_POLICY` 빈 값. 설치된 Receiver 정책 CAS [#4100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4100) PASS와 구별. 설정 false/empty를 원본 승인 부재 또는 설치 실패로 치환하지 않는다.
- [#4038](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4038)은 `closed/not_planned`. 단일 Owner-native 수동 JSON 댓글을 기존 자동화의 필수 신규 Gate로 요구하지 않는다는 정정 댓글을 확인했다. 이를 재개하거나 사용자에게 수동 댓글을 요구하지 않는다. 다만 이 종결 자체가 운영 Publisher에게 신뢰 권한을 부여하지도 않는다.
- **현 소스에서 실질 조건 불일치 확인:** `ci-approval/completed-run-intake.mjs`의 `createAutoApprovalContextReader`, `createConfiguredSelectivePreparer`는 `policy.delegationPin`의 issue/comment/body SHA를 필수로 요구하고; `ci-approval/controller-candidate-review.mjs::prepareSelectiveApprovalPublication`은 `collectDelegatedScope`로 수동 Owner 출처·활성 Issue 및 시간/바이트를 대조한다. `tools/maintenance-request.mjs`의 자동 Controller B 제출은 `ctx.delegation` 없이 진행하지 않는다. **이것은 현 파일럿 경로의 소스 요구조건이지 기존 사용자 승인 A/B 전체의 유일하게 적법한 증명 방식이라는 뜻이 아니다.** 검사를 삭제하거나 CI/앱 댓글을 Owner로 위장하는 수정은 금지한다.
- [#4036](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4036)은 `SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, 실제 Controller `3c7d4cfefacf072fd35cb19706b352c64c5e4fd2`, JSON/TXT 발행이 확인된 **기존 수동 승인 운영 설치**다. 이 효과에 신규 CI 자동 발행 Issue를 제출하면 중복 실행 위험이 있으므로 최초 무인 실증에 사용하지 않는다.

### 후속 필수 실행 순서

1. **P1 소스 연결 최소 보완:** 기존 운영 Owner 승인·독립 설치 영수증·정확한 B manifest/업무 범위를 보호된 원본 바이트로 대조할 수 있는 경로가 있는지 확인한다. 기존 `delegationPin`만 강제하는 파일럿 경로와 별도로, 기존 수신기의 실제 인증/승인 증명을 그대로 충족하는 최소 구현이 가능할 때만 해당 코드와 범위별 거절 회귀를 추가한다. 검증 없이 위임 검사를 생략하지 않는다.
2. Native A/Writer B는 기존 승인된 B-installed proof와 독립 scope/receipt root의 운영 실체·Owner 범위가 확보된 효과부터 정규 설정 연결을 검증한다. 단순 `ENABLED=true` 또는 빈 root 생성으로 해결하지 않는다.
3. Controller B는 현재 설치된 정책 CAS PASS를 재사용한다. 새 **이미 승인된 미실행 업무**와 독립 업무 승인 원본, 정규 Publisher 인증·영구 receipt root가 검증될 때에만 정확 설정을 반영하고 자연 CI→단회 발행→독립 유지보수기 실행→JSON/TXT·SHA readback을 수행한다. #4036/#4117 재발행 금지.
4. 세 효과 모두 승인·발행·실제 실행이 관측된 경우에만 실운영 분자를 증가시킨다. 현시점 **실제 CI 무인 종단 0/3 (0%)**. 신규 PC 운영 쓰기/보안 설정 변경/Runner 재설치/새 예약 0.

**판정:** 진단으로 추가된 것은 특정 파일럿의 승인 증명 구현과 사용자 결정의 불일치다. 소스 교정·운영 설정 연결·신규 무인 실증은 각각 미완료이며, 현재 확인된 정보만으로 임의 정책을 발행하지 않는다.

## 28. 스물네 번째 실행 기록 — 기존 Owner 병합 승인 경로 재확인 및 불필요한 소스 교정 제외 (2026-11-27 KST)

### 실제 소스·테스트 경로 재확인 — §27의 과대 분류 정정

- §27의 "`delegationPin` 요구"는 **CI가 스스로 승인 PR을 생성/병합한 경로**에만 해당한다. 이를 Controller B 자동화 전체 또는 기존 Owner 승인 B 요청의 공통 필수조건으로 표현한 것은 범위가 지나쳤다.
- 현재 `tools/maintenance-request.mjs::submitExistingControllerApprovalFromCi`는 실제 승인 PR의 `merged_by`가 Owner로 확인되는 경우, `resolveControllerApprovalCI`를 사용해 기존 승인 source CI·정확 manifest·병합 provenance를 검증하고 **수동 Owner-native 위임 댓글/인증 pin 없이** 기존 요청 제출 경로로 진행한다. bot-merged approval PR은 별도 `readAutoApprovalContext`와 독립 `delegationPin` 검증을 유지한다. **이 구분은 신규 권한 우회가 아니다.**
- `tests/maintenance-request.test.mjs`의 `workloadPublisherFixture` 및 첫 `CI publisher creates exact existing B request once` 테스트는 Owner-merged PR을 사용하고 `readAutoApprovalContext` 없이 `REQUEST_READBACK_VERIFIED`·단회 등록·동일 효과 `EXISTING_REQUEST_REUSED`를 검사한다. 이미 유효한 테스트이므로 새로운 동등 테스트/소스 변경을 만들지 않는다.
- [#4038](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4038)의 수동 Owner 댓글 필수화 철회는 이 기존 Owner-merged 경로와 양립한다. bot-merged 경로의 독립 승인 검사를 단지 불편하다는 이유로 삭제하지 않는다.
- [#4036](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4036) B는 이미 `SUCCEEDED`/원격 JSON·TXT 완료되어 **새 CI 무인 발행 실증으로 재사용하지 않는다**. 최신 [PR #4130](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4130)은 **Writer B 승인 명세 source-only `main` 병합**이다. 원본 R2 설치 경로·Owner·운영 lease는 원담당 범위에 남으며, 해당 PR 병합을 CI native Writer B 발행/설치 PASS로 계산하지 않는다.

### 현재 실제 미연결과 다음 단계

1. **Native A/Writer B:** 이미 완료된 [#4113](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4113) 실제 격리 조회에서 scope/receipt root 모두 미설정, 4개 opt-in 플래그 모두 유효한 활성값 없음. 설치된 독립 B receipt/승인 request·approval 원본은 루트가 없어 미관측. 먼저 **기존 인가된 설치 원본·proof가 있는지** 정규 경로에서 확인하고, 증명 없는 policy 파일 생성이나 단순 `true` 변경을 하지 않는다.
2. **Controller B:** [#4100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4100) 현 설치 Receiver 정책 CAS PASS 재사용. [#4117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4117)의 독립 격리 환경은 `ENABLED=false`, 정책 empty (Job 로그 관측), 고유 JSON/TXT는 ref 경합으로 미발행. 기존 [#4125](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4125) source 수정 병합은 이 원본 결과를 소급 완료하지 않는다. 새로운 기존 승인·미실행 비즈니스 효과, 정규 CI Publisher 인증 및 독립 영구 영수증 root가 있는 경우에만 전용 변경/활성화 범위를 판단한다.
3. **작업 선택 수정:** 이미 존재하는 Owner-merged 승인 검증 코드를 재작성하는 PR은 생성하지 않는다. 신규 CI 승인/설치/보안 권한 없이 원본이 미충족된 경우에는 그 효과에만 `AUTOMATION_BLOCKED`를 적용하고, 다른 승인 업무를 중지시키지 않는다. Owner-native 댓글 #4038의 재개, #4036/#4117 재실행, 기존 GitHub 예약 변경 금지.

**현행 실제 무인 CI→발행→PC 효과→원격 영수증: A/Writer B/Controller B 0/3 (0%).** 이번 실행은 소스 경로 판별과 원장 정정이며 운영 변수·보안 설정·업무 파일/DB/D1/Task·요청 중복 생성 0건.

## 29. 스물다섯 번째 실행 기록 — 기존 Owner 병합 Controller B 진단 범위 최소 수정 (2026-11-27 KST)

- 직접 소스 재확인: `.github/workflows/ci-approval-controller-b.yml`에서 기존 Owner-merged 승인 `push` 이벤트는 `ENABLED=true`를 요구하지만 별도 `ZGMINI_CI_CONTROLLER_B_POLICY` 내용은 필수 조건이 아님. 그 변수는 `workflow_run` 자동 생성 승인 PR 경로에서 별도로 검사한다. `ci-approval/completed-run-intake.mjs`는 `push`의 기존 승인 readback 분기를 갖고 `tools/maintenance-request.mjs`는 `ownerMerged` 출처와 bot-merged 출처를 분리한다. 따라서 §27의 무차별 `delegationPin` 차단 판단을 §28에서 바로잡았다.
- 실제 표시 결함: 기존 고정 A `ci-controller-b-activation-readonly`가 `CI_CONTROLLER_B_AUTO_POLICY_NOT_CONFIGURED`만 보고할 때 `push` 기존 Owner 승인 효과의 POLICY 비필수성을 표현하지 못해 외부 의사결정이 불필요한 수동 댓글/새 정책을 요구할 수 있다.
- 기준 main `4ecf6e51c1d81f4c63dbf00c912f751aa9ac4da0`에서 별도 전용 소스 브랜치 `codex/pc-automation-process-improvement-20261119-b-push-policy-20261127`를 생성하고 [PR #4136](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4136), HEAD `a220a19de81cb60b87518d90866fe14f4d4ed861`을 발행. 수정 **2파일**: `tools/ci-controller-b-activation-readonly.mjs`, `tests/ci-controller-b-activation-readonly.test.mjs`.
- 읽기 결과에 고정 비민감 필드 `ownerMergedExistingApprovalPolicyRequired=false`, `ciGeneratedApprovalPolicyRequired=true`, `ownerMergedExistingSubmissionVerified=false`를 추가하고, 실제 Workflow 이벤트 분기와 Owner 승인 제출 소스에 묶인 회귀를 등록. 기존 `status/code`·보안 검증·root/flag·읽기 전용/미승인 필드 불변, PC 실행·운영 설정 변경 0.
- PR의 첫 Actions 조회 시 `ZGMINI PC Secret Scan` Run `45902012331` 및 `ZGMINI Two-PC Process Inventory Readonly` Run `45902012288` 둘 다 `queued`; **source CI PASS/병합·실PC 검증 미주장**. 정확 HEAD와 해당 파일을 실제 검사하는 CI의 완료 결과를 확인한 뒤 소스 병합 여부를 판단한다.
- 다른 효과: Native A/Writer B #4113 root 미설정과 Controller B #4117 ENABLED=false·empty 정책, #4100 Receiver CAS PASS는 각각 유지. `#4036`은 기존 완료된 B, `#4130`은 Writer B 명세 병합이고 새 자동 종단 영수증이 아니다. #4117 원본 0/2 및 #4125 소스 수정 구분 유지.
- **운영 자동 승인 실제 종단 0/3 (0%)**, CI 변수/권한/로그인/운영 PC·DB·D1/Task/승인 원본·기존 Issue 재실행 0.

**다음 필수 단계:** #4136의 정확 HEAD 검사 완료 → 안전한 소스 PR 병합(가능한 경우) → 기존 독립 설치 증명과 정확 Owner 승인 대상이 갖춰진 효과만 정규 발행 검토. 활성화는 이 PR의 자동 효과가 아니다.

### #4136 정확 HEAD CI 3/3 및 main 병합 확정

- [PR #4136](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4136) 최종 HEAD `a220a19de81cb60b87518d90866fe14f4d4ed861` 정확 일치:
  - [Secret Scan 45902012331](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45902012331): `completed/success`.
  - [C996 45902012311](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45902012311): `completed/success`.
  - [Two-PC Process Source 45902012288](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45902012288): `completed/success`; 해당 `process-source-tests` Job `140189790556`의 **Controller B policy read-only/redaction 회귀 스텝 성공** 포함. 나머지 Issue-only snapshot Job의 skipped는 이 PR의 소스시험 실패가 아니다.
- 정규 squash **`main` 병합 SHA `2a3344afd3e36fd797162620a49596cb1bfc44cc`**: PR `merged=true`, 최신 main 일치 재조회 확인.
- 정확 2파일 Git blob 원격 readback:
  - `tools/ci-controller-b-activation-readonly.mjs` — `6e9160954f055786bffba9b558362ddb1e34f52d`
  - `tests/ci-controller-b-activation-readonly.test.mjs` — `0464e1039672a838f84e8e29bd9bbedc8005f3bb`
- 기존 `CI_CONTROLLER_B_AUTO_POLICY_NOT_CONFIGURED` 상태 코드는 유지했으나 Owner-merged 기존 명세의 POLICY 비필수성 및 신규 CI 생성 승인 경로 POLICY 필수성을 **고정 비민감 필드로 분리**. 이 소스 정정은 자동 승인 활성화/업무 설치나 #4117 원본 JSON/TXT 복원 증거가 아니다.
- 운영 승인·GitHub variables·독립 scope/receipt roots·기존 maintenance 정책·PC 데이터/DB/D1/Task·예약 변경 **0건**. **무인 자동화 실제 효과 A/Writer B/Controller B 0/3(0%)**, 신규 요청 중복 0.
- 다음 직접 필수 실행은 효과별 **실제 B-installed 독립 정책/업무 원본·영구 claim root 확인**과 기존 허가된 실행 연결이다. Controller B는 이 수정을 이유로 수동 Owner 댓글을 새로 요구하거나 정책 변수를 강제 생성하지 않는다. 활성화 권한은 source-only PR과 별개.

### #4138 실제 격리 PC 신규 읽기 증거 및 라벨 오류 정정

- [Issue #4138](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4138) 새 고유 `process-inventory-readonly` handoff A (`requestId=a220a19d-e81c-4b60-b875-18d90866fe14`)는 PR #4136의 새 소스·기존 #4125 원격 결과 저장 구현이 main에 병합된 후 등록. 과거 #4117 동일 고유 요청 재실행이 아님.
- 정규 [Run 45902346176](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45902346176) `handoff-process-snapshot`, 격리 `DESKTOP-N62L0NG`/`zgmini-handoff-ci-spare-01`; 원격 `results/pc-process-inventory-45902346176-1-handoff.json` Git blob `e69e150e94120b91aa841fa5be850f3d98dc5635` 및 동명 TXT blob `d3a04f071ec16e7add91b2bc010b8ca8d416f8eb` **2/2 readback**. 2026-11-26T22:05:17.143Z 관측.
- 실제 응답 `PARTIAL/CI_CONTROLLER_B_AUTO_POLICY_NOT_CONFIGURED`: `variableEnabledVerified=true` (false 구성 확인), `policyConfigured=false`, `ownerMergedExistingApprovalPolicyRequired=false`, `ciGeneratedApprovalPolicyRequired=true`, `ownerMergedExistingSubmissionVerified=false`; `activationAuthorized=false`, operationalWrites/retries/provider/D1 모두 0. Workflow Job `completed/failure`는 PARTIAL 상태 시 기존 읽기 runner가 nonzero 종료하는 계약으로, **JSON/TXT 2/2 업로드 실패나 운영 B 실패가 아님**. 이 신규 영수증은 #4117 과거 결과 0/2를 소급 복원하지 않는다.
- **요청 생성 단계에서 제 책임인 범위 오류:** #4138에 불필요한 `pc-job` 라벨을 붙여 범용 [Run 45902346031](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45902346031)도 동시에 트리거. 이 요청은 정상적으로 `BLOCKED/REQUEST_FIELDS`(다른 스키마)로 거절됐고 operationalWrites 0. 해당 라벨을 곧바로 제거. 고정 process-inventory 워크플로는 **title·body로 접수하며 pc-job 라벨이 필요 없음**. 이후 같은 종류 요청에 라벨을 추가하지 않는다. 스키마 안전 검증을 완화하거나 재발행하지 않았다.
- 원본 [#4138 정정·종결 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4138#issuecomment-7204358435)에 두 실행 분리와 원격 blob 증거 연결; Issue `closed/completed`는 **읽기 진단 2/2 완료**를 뜻하며 자동 Publisher 활성화/설치 성공 아님.
- **실제 무인 CI 자동 발행→PC 효력→결과 대조: A/Writer B/Controller B 0/3 (0%)**. 새로운 보안 설정/승인 원본/운영 B 설치/Controller·Writer 교체/DB·D1/Task 변경 없음.

**다음 필수 실행:** 이미 확인된 Controller B Receiver CAS #4100 재사용, 기존 승인된 아직 실행되지 않은 업무의 원본·독립 영수증 저장 루트/인가된 opt-in 변경 경로가 실제로 확인될 때만 `push` 기반 기존 Owner 승인 업무의 CI 자동 발행 검증 진행. 별도 native A/Writer B의 #4113 루트·proof 미구성은 독립 대상이며 기존 원본 없이는 정책이나 `true`를 제조하지 않음. #4117 기존 실패는 개별 OPEN 원장으로 보존.

## 30. 스물여섯 번째 실행 기록 — Native 후보 경로 원본 관측으로 미설정과 미설치 구분 (2026-11-27 KST)

### 기존 구성 누락과 로컬 파일 부재를 구분한 최소 수정 및 실측

- 실측 기준 [#4113](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4113)에서는 handoff host의 `ZGMINI_CI_NATIVE_SCOPE_ROOT`·`ZGMINI_CI_NATIVE_RECEIPT_ROOT`와 Native A/Writer B publisher/execution opt-in 변수 미설정만 관측했으며, **실제 파일 부재는 미관측**이었다. 같은 A를 반복하지 않고 판단을 바꿀 고정 경로 존재 관측을 최소 추가.
- `main` `604cd8e22cf961521218e84f14af5193133a7754` 기준 별도 최소 소스 브랜치 `codex/pc-automation-process-improvement-native-scope-presence-20261127`에서 [PR #4142](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4142), 정확 HEAD `fab744e1e78d5668d2d74409e37622d290e8ea35`. 수정 2파일: `tools/ci-native-publisher-local-readonly.mjs`/해당 테스트. 이미 `readNativeScope`의 **표준 기본 후보**로 사용한 경로만 Windows `lstatSync`로 확인하며 symlink/reparse 및 파일 크기 검사, 경로·파일명·승인 원문·토큰 결과 출력 금지. 이 후보는 **권한 출처/실제 구성 root 자체가 아님**. 기존 `status/code`/검증기/opt-in/PC 동작 불변.
- exact HEAD CI **3/3 SUCCESS**:
  - [Two-PC Source Run 45903203736](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45903203736): `process-source-tests` 신규 고정경로 메타데이터 테스트 포함 SUCCESS.
  - [Secret Scan Run 45903203726](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45903203726): SUCCESS.
  - [C996 Run 45903203732](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45903203732): SUCCESS.
- `main` squash 병합 SHA **`82a44e22eeef153b06a7c9f196d39f5e7237f186`** GitHub readback. 본문 Git blob `aa22ed3dbd280dc02f7941cff810e9fa167e6b16`, 테스트 Git blob `806284b2ef3b39c8ece2e602409041b78deedfc1`; 원격 재조회 일치.

### 원본 격리 PC A — 추가 증거

- 새 고유 [Issue #4143](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4143)는 기존 `process-inventory-readonly`의 `role=handoff, probe=ci-native-publisher-local-readonly`를 **불필요한 pc-job 라벨 없이** 단회 요청. requestId `947b58c3-8fe4-4950-a85e-6e419d83da72`.
- 실제 [Run 45903559854](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45903559854), `DESKTOP-N62L0NG`/`zgmini-handoff-ci-spare-01`, observedAtUtc `2026-11-26T22:15:27.718Z`. GitHub `main` JSON `results/pc-process-inventory-45903559854-1-handoff.json` **Git blob `9df0aa76cde60559b36fdc8998f39c6ca47f1635`**; 대응 TXT **blob `c45c9656fd35c20ec2273e5bccea8c5115ca1101`**, 동일 고유 요청·상태 원격 **2/2 readback**.
- 관측 `READ_ONLY_OBSERVED/CI_NATIVE_LOCAL_ROOTS_NOT_CONFIGURED`: `scopeRootConfigured=false`, `receiptRootConfigured=false`, native opt-in **4개 모두 `UNSET_OR_INVALID`**. 추가한 `standardScopeCandidate.state=ROOT_ABSENT`는 **기존 default 후보 경로 또는 그 부모가 현재 격리 PC에 없음**을 실제 lstat으로 구분했다. **다른 비표준 경로에 설치된 승인 파일의 존재/미존재를 증명하지 않음.** 실제 독립 policy/설치 proof 바이트 및 GitHub B 설치 결과 검증은 여전히 미수행.
- `independentRootsVerified=false`, `independentGitHubInstallationReceiptVerified=false`, `canPublish/canExecute/canInstall=false`, `operationalWrites/providerCalls/d1Writes/retries=0`. A 상태가 PASS 아닌 까닭의 Job `completed/failure`는 원격 JSON/TXT 저장 실패가 아니라 fail-closed 종료 계약. #4143 정정 댓글 [#7204516561](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4143#issuecomment-7204516561), 조회 목적만 `closed/completed`.

### 업무 목표로 돌아가는 다음 실행

1. **Native A와 Writer B 개별:** `approvals/controller-updates/`의 기존 실제 Owner 승인 및 `ciNativeApproval` 연계 설치 원본이 존재하는지 대상 바이트/효과 단위로 판별. 단순 코드 검색에서 `ciNativeApproval`은 현행 validator/agent·테스트만 발견돼 **실제 설치 grant의 존재를 입증하지 못함**. 소스 검색 부재를 DB나 PC 파일 부재로 오판하지 않는다.
2. 기존 승인 효과가 실제 고정되면 **각 효과별** 독립 B 설치 결과(`ciNativeEffect`, `ciNativePolicySha256`), 권한 있는 격리 설치·readback, 분리된 영구 receipt root를 정규 CAS/lease/backup 계약으로 연결. 일반 CI PR 소스·디폴트 경로를 trust root로 승격시키지 않고, setup 인증·환경 변수 변경 등 권한 밖 효과는 독립 확인 전 실행 금지.
3. Controller B는 Owner-merged 기존 승인 `push` 경로에 별도 자동 생성 정책이 필요 없다는 #4136 수정 재사용. 다만 실제 `ENABLED=false`, 영구 receipt root/새 승인 미실행 효과 미확보 상태는 지속; #4036/#4117 재발행 금지.
4. 각 효과의 실제 자연 CI→고유 정규 발행→PC 실행→본 결과 검증에서만 0/3 분자 증가. 추가 리플레이·빈 정책 제조·보안 값 변경·임의 폴더 생성 금지.

**종료 진행률: 실제 무인 자동화 0/3(0%). 이번 턴 완료는 source CI/merge + 새 읽기 A 2/2 및 표준 후보 경로 부재의 근거 확보이며 운영 적용/승인 권한 부여/실제 PC 효과가 아니다.**

## 31. 스물일곱 번째 실행 기록 — Native 승인 설치 원본과 Controller B Root 문제 분리 (2026-11-27 KST)

### 원본 비교 — 실제 설치 성공과 CI Native 독립 설치 증명을 분리

- 현재 `main` 검토 기준 SHA `cb108b0ec62e72ccaee38db51f5d77a945c31973`. 정규 [#4036](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4036)의 실운영 B 결과 `results/maintenance-pc-update-86b98541-34f9-45f7-bfbb-62d278f00b46.json` Git blob **`6f95e0c7abb56dcc63b62ec22aba14baab203fa0`** 직접 재조회. `SUCCEEDED/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, target/actual Controller `3c7d4cfefacf072fd35cb19706b352c64c5e4fd2`, `protectedStateUnchanged=true`; **`ciNativeEffect`·`ciNativePolicySha256`은 이 실제 영수증에 없음**. 정상 B 설치는 유지하되 Native A/Writer B 발행 권한 또는 신규 설치 증명으로 재분류하지 않는다.
- `tools/maintenance-contract.mjs`는 Controller-only/selected B 승인 명세의 `ciNativeApproval`에 정확 `effect`와 `nativePolicySha256`를 요구하고, `tools/maintenance-agent.mjs::attachApprovedNativeBReceipt`는 **실제 Owner actor + Controller B SUCCESS + protected state + 정확 승인 annotation**을 만족한 결과에만 Native 필드를 추가한다. `ci-approval/native-publisher-entry.mjs::verifyNativeInstalledProof`는 GitHub에 저장된 동일 Native B 설치 영수증과 정책 해시를 다시 요구한다. unrelated #4036 성공 결과는 의도적으로 거절된다.
- 현재 저장소 코드 인덱스에서 `ciNativeApproval path:approvals/controller-updates`, `ciNativePolicySha256 path:approvals/controller-updates`, `ciNativeEffect path:results`, `ciNativePolicySha256 path:results`, `ci-native-a-approved.json path:approvals`, `ci-native-writer-b-approved.json path:approvals`는 **각 검색 결과 0건**. 파일 트리의 전체 Controller update 명세 **181개**, 유지보수 JSON 결과 **203개**를 확인했지만 모두 원문 바이트 단위 전수 검증한 것은 아니므로 **검색 미발견 = 전체 무존재**로 주장하지 않는다. 현 시점 사용 가능한 **정확 Native B 승인·성공 영수증은 미확보**.
- [#4143](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4143) 표준 후보 루트 `ROOT_ABSENT` + Native scope/receipt 변수 미구성 4 opt-in 확인은 Native A/Writer B에만 적용한다.

### 반대 증거 — Controller B의 receipt root를 일괄 미구성으로 취급하지 않음

- 기존 고유 [#3913](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3913) / [Run 45841959058](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45841959058) 2026-11-26T14:44:23Z 격리 PC 현장 결과 재사용. JSON `results/pc-process-inventory-45841959058-1-handoff.json`, blob **`696b3aaba9158e1bd94da705582fdbcb123a6f1a`**. 당시 `ciControllerBReceiptRoot: PARTIAL/CI_RECEIPT_ROOT_DIRECTORY_PRESENT_READONLY`, `configured=true`, `directoryPresent=true`, `readable=true`. 이전 사용자 직접 C 경로 준비 및 변수 등록을 거친 **Controller B root 후보는 그 시점 실제 존재·읽기**가 확인됐다. 따라서 Native A/Writer B의 별개 ROOT_ABSENT를 Controller B에 전파하지 않는다.
- 같은 결과에서 Controller B **`writableVerified=false`, `durableAcrossRunsVerified=false`**, 즉 한 번 읽기 확인이 지속 가능한 고유 영수증 저장 보장은 아니다. 이후 [#4138](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4138) 2026-11-26T22:05:17Z 격리 PC 조회에서는 `ZGMINI_CI_CONTROLLER_B_ENABLED=false`, 생성 승인 `POLICY` 미구성으로 확인됐고 새 읽기는 receipt root를 재조회하지 않았다. 과거 root 존재를 **현재 쓰기/내구성 PASS**로 승격시키지 않는다.
- [#4136](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4136)의 소스 교정대로 **Owner-merged 기존 B `push` 경로는 generated approval POLICY 값 없이도 소스 계약상 가능**하지만, 현재 `ENABLED=false` 및 지속 claim 영수증 쓰기, 실행되지 않은 승인 효과의 실제 이벤트가 별개 미충족. 보안/Actions 변수 임의 변경·기존 완료 B #4036 재실행 금지.

### 실행 결정 및 남은 실제 작업

1. Native A/Writer B는 기존에 사용 가능한 Native 전용 Owner B 승인 원본·CI policy exact hash·독립 proof를 먼저 확보해야 하며, 실제 무인 실행 권한 없이 임의 manifest·독립 scope 파일·해시를 제조하거나 단순 `true`로 바꾸지 않는다. 범위 밖 운영 인증·GitHub Actions 변수·격리 host trust-root 설치가 필요하면 기존 C급 직접 인증 계약을 보존한다. 관련 승인 없는 작업의 `AUTOMATION_BLOCKED`만 유지.
2. Controller B는 **과거 root 읽기 확인은 재사용**, 최신 ENABLED와 별도로 root 쓰기·내구성/정확 사용 가능성의 독립 증거가 있을 때만 기존 승인 자연 `push` 실증 진행. 현재 새로운 원본 B 효과와 CI receipt 설치/실행 승인 경계가 없으므로 완료된 #4036을 재발행하지 않는다. 무관한 B 업무/Runner 복구 중단 금지.
3. 이번에는 소스 변경·불필요한 PC 반복 A/B 요청·보안 변수 변경 없이 이미 있는 원본과 현행 코드의 실패 조건을 구분했다. **실제 무인 CI→승인 명세 발행→PC 실행→영수증 A/Writer B/Controller B 0/3 (0%)** 유지. 새로운 PR/설치 성공을 주장하지 않는다.

**다음 필요 행동:** 독립 Native B 설치·승인 원본이 있는 정확한 운영 scope 확보 또는 승인된 정규 설치 절차로 증명을 실제 생성·검증. Controller B는 현행 저장 root를 다시 만드는 대신 기존 경로의 영구 쓰기 검증 및 아직 실행되지 않은 구체 승인 효과 이벤트 확인. 보안/권한 변경의 직접 사용자 단계와 개발 단계는 구분한다.

## 32. 스물여덟 번째 실행 기록 — Controller B 격리 영수증 root Cross-Run 검증 기완료 증거 복원 (2026-11-27 KST)

### §31의 미검증 판정 명시 정정 — 역사적 실제 실행 로그 우선

- 앞선 §31 및 이전 응답에서 Controller B 수신/발행 영수증 root의 `writableVerified=false`/`durableAcrossRunsVerified=false`를 현재까지 **미검증**으로 보고한 판단은 잘못됐다. [#3913](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3913)처럼 *읽기 전용 A* 자체만으로는 증명되지 않지만, 그 이후 **동일 격리 Runner에서 이미 수행·종결된 C급 단회 쓰기와 별도 실행 A 검증**이 존재했다. 과거 조회 범위 누락이 원인이며, 이 수신 경로를 반복 검증해서는 안 된다.
- 실제 격리 PC `DESKTOP-N62L0NG`에서 Owner 직접 [#3925](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3925) 요청 `ZGMINI_CI_RECEIPT_PROOF_REQUEST_V1 / phase=write`, [Run 45846542819](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45846542819), Job `140001583324`, **completed/success**. Job 원문 `2026-11-26T15:12:08.043Z`: `PARTIAL/CI_RECEIPT_PROOF_WRITE_READBACK_VERIFIED`, `writableVerified=true`, `operationalWrites=1`, `controllerBPublished=false`, `recordSha256=9634b116be57dea2686d3f0d0dcd7a97e0ec650219ed357cc52878b7c111a1ab`. 승인된 고정 증명 파일 1개만 `wx + fsync + readback`했고 새 Controller B 효과/공급자/D1 쓰기 0.
- Owner [#3926](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3926) `phase=verify, sourceIssueNumber=3925`, **서로 다른 Run [45846758798](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45846758798)**, Job `140002327690`, **completed/success**, Job 원문 `2026-11-26T15:12:56.476Z`: `PASS/CI_RECEIPT_PROOF_CROSS_RUN_VERIFIED`, `writableVerified=true`, `durableAcrossRunsVerified=true`, `sourceRunId=45846542819`, `verificationRunId=45846758798`, **동일 SHA256** `9634b116be57dea2686d3f0d0dcd7a97e0ec650219ed357cc52878b7c111a1ab`, 2차 실행 operationalWrites=0. 두 Issue 모두 closed. 소스 `tools/ci-controller-b-receipt-proof.mjs`는 기존 고정 `C:\\ProgramData\\ZGMINI-CI\\ControllerBReceipts`, 고정 호스트·Runner·Owner·`ENABLED=false`를 강제하므로 이 결과는 **Controller B 격리 root에만** 해당한다. Native A/Writer B `E:` 후보 루트 부재를 해결한 것이 아님.
- Controller B 현 설치 receiver 정책 CAS [#4100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4100) **PASS**, Workflow blob `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3`, 설치 소스 SHA `5a85f803fd9cb280561395f88a3544ee8e7d4660`. 현재 `.github/workflows/ci-approval-controller-b.yml`는 기존 고정 publisher checkout `cfe57f3d720219613c87eff21338de0d35edbf6b`; 그 checkout의 `ci-approval/completed-run-intake.mjs` Git blob `2ace916847a47a22ee36bd558c76a6f932f3dc2d` 및 `tools/maintenance-request.mjs` `057fcd5892fda4bda91305a8b20f16f88f3399ad`는 현재 main 파일과 실제 동일. 최신 읽기 전용 설명 변경과 운영 고정 게시기 사이 소스 누락을 새 차단으로 만들지 않는다.
- Controller B **확정 보유 증거:** 승인된 설치 Receiver와 원격 workflow/manifest pin CAS + 격리 PC에서 영수증 root 쓰기·다른 Run에서 지속성 확인. 운영 PC #4036의 실제 B 성공은 Native 전용 설치 grant가 아니라는 §31 결과는 그대로 유효.
- Controller B **정확 남은 효과:** [#4138](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4138) 실제 격리 `ENABLED=false`; `ZGMINI_CI_CONTROLLER_B_POLICY`는 CI 신규 생성 승인 PR 경로용으로 미구성. 기존 **Owner-merged** 승인 manifest `push`는 §29/PR #4136대로 생성승인 policy 값 없이도 소스상 처리할 수 있지만, 활성 `ENABLED` 및 **이미 실행되지 않은 정확한 승인 B 대상이 향후 정상 이벤트로 나타나는지**를 별도로 확인해야 한다. 기존 성공 #4036 재발행·기존 #4117 실패 재실행 금지. 자동 활성 변수는 보안/운영 권한 조건 확인 전 임의 수정하지 않는다.
- **Native A/Writer B 별도:** #4143 표준 E: 후보 `ROOT_ABSENT`와 독립 scope/receipt root 미구성, 관련 Owner Native B 승인 설치 proof/효과의 확보가 실제 잔여. 이를 Controller B 발행 root 완료 증거로 해결했다고 주장하지 않는다.
- 이 실행은 완료된 정확한 두-run 증거를 회수·검증하고 잘못 분류한 차단을 바로잡은 작업이다. 새로운 GitHub/PC 설정·C급 쓰기·운영 파일·DB/D1·승인 Issue 재요청·source PR/CI 재실행 **0건**. **운영 CI 자동 발행→PC 효과→원격 영수증의 실제 종단 0/3 (0%)**는 유지한다.

**이후 실행:** Controller B에 새로운 구체 **Owner 승인·미실행** 자연 B 효과 및 기존 보안 활성화 경로가 확보되면 이미 유효한 root·receiver 증명은 재사용하고 단회 CI 발행/운영 설치 결과를 확인한다. Native A/Writer B는 B-installed 독립 scope·proof의 정규 설치 근거가 먼저 필요하다. 본문 31절의 과거 root 미검증은 이 32절 원본 로그로 정정한다.

## 33. 스물아홉 번째 실행 기록 — 기존 Owner 승인 PR의 늦은 Source CI 이벤트 누락 최소 수정 (2026-11-27 KST)

### 실제 코드 실패 조건

- `ci-approval/completed-run-intake.mjs::observePublishedControllerApprovals`의 기존 `main push`는 manifest가 추가된 시점에 **해당 PR 소스 CI SUCCESS**가 있어야 `submitExistingControllerApprovalFromCi`를 호출한다. Owner가 PR을 병합했을 때 source CI가 아직 진행 중이면 `SOURCE_CI_UNVERIFIED` → `NOT_SUBMITTED`로 종료된다.
- 해당 CI가 나중에 SUCCESS로 끝나도 기존 `workflow_run` job은 `ZGMINI_CI_CONTROLLER_B_POLICY != ''`를 추가 요구하고, 고정 실행기 `main({publish:true})`은 `workflow_run`을 오직 독립 자동 생성 정책 경로로 처리했다. **기존 Owner-merged 명세에는 별도 생성 정책이 필수 아님**(이전 #4136), 따라서 push/CI 완료 이벤트 순서가 바뀌면 승인 효과를 놓치는 구조적 공백. 이 오류는 현재 ENABLED=false/Owner 신규 효과 미확보 등 운영 차단과 독립된 **소스 경로 문제**로 분류한다.
- 이 수정은 [#3925/#3926](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3926)의 영수증 root CROSS_RUN PASS를 재사용하고, 기존 운영 설치에 관한 새 재진단·A 재요청/Owner 명세 재발행을 요구하지 않는다.

### 최소 소스 수정 및 HEAD CI

- 최신 `main` `25f1861392e1bc6caee08d8925d1457958b5101f`에서 별도 `codex/pc-automation-process-improvement-late-owner-ci-20261127` 소스 브랜치 생성. [PR #4147](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4147)에서 정확 **2파일**만 수정 (`ci-approval/completed-run-intake.mjs`, `tests/ci-approval-completed-run-intake.test.mjs`).
- 추가 `observeLateOwnerMergedControllerApproval`는 완료 event를 **실제 GitHub Actions REST `actions/runs/{id}`로 재검증**, 고정 Source CI `workflowId=416355595`, PR 이벤트, 비공개 저장소, 성공 run/head SHA와 run attempt 정합성 확인. `commits/{head_sha}/pulls` 결과는 단지 후보로 사용, 실제 PR `merged_by` Owner login+ID+type, base=head 저장소·main·head SHA, 승인 JSON `added` 상태, 정확 Git blob, **병합 SHA 시점과 현재 main의 동일 승인 원문 바이트** 및 manifest.target/ref 확인. URL/Issue 또는 bot/branch text를 Owner 승인으로 승격하지 않음.
- `publishLateOwnerMergedControllerApproval`는 위 exact 결과만 기존 `submitExistingControllerApprovalFromCi`로 전달하고, 실제 재검증·effect key·durable claim·Issue prior inventory 및 **unknown 시 재POST 금지**는 기존 엔진을 재사용. 관련 Owner 미병합/타 계정/타 저장소/변경 승인/CI 실패/불완전 API는 fail-closed, PC 설치·Provider·DB/D1 호출 없음.
- 첫 소스 CI 실패에서 새 정규식·Git blob NUL 구분자 표현 오류를 발견 후 수정. 두 번째 CI는 **배포 gating을 검사한 신규 테스트의 escape 오류**였고 기능 test는 통과했음. 해당 테스트 수정 후 정확 최종 HEAD **`14a86d57ee30c3223bbb6daf51a2399eed143169`**:
  - [ZGMINI Controller Maintenance Source Tests 45905381816](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45905381816) **completed/success**, 신규 owner/CI/manifest byte·가짜 Owner 거부 테스트 포함.
  - [ZGMINI PC Secret Scan 45905381781](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45905381781) **completed/success**.
  - [C996 R5 Readonly Source Checks 45905381812](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45905381812) **completed/success**.
- **exact HEAD CI 3/3 성공 → PR #4147 ready → squash merge `main` SHA `fcbbf12cd662544ee308295c13076d4ca2f4aeba`**. `main` readback에 신규 함수를 확인, source Git blob **`68045e68cd94635ea9fb4ba0e7a9bf486e062438`**, tests blob **`33f0033adb59894ba2a79544943f8d6489c1d04d`** 일치.

### 배포/운영은 별개의 정확 단계

- 현재 **Production** `.github/workflows/ci-approval-controller-b.yml` Git blob **`27e48ecde81bdf6f15cccffcffd9b3e70482a5f3`**, publisher **고정 checkout SHA `cfe57f3d720219613c87eff21338de0d35edbf6b`** 및 `workflow_run`의 `vars.ZGMINI_CI_CONTROLLER_B_POLICY != ''` gating을 **변경하지 않았다**. 따라서 `main`의 소스 수정만으로 이 늦은 Owner CI 경로가 **실운영에서 활성화되지 않는다**. 이 불변성은 receiver 기존 승인 Workflow pin/CAS를 깨뜨리지 않기 위한 보호다.
- 남은 정확 실행은 현재 Receiver pin과 대상 소스/설정의 정규 B approval, `ci-approval-controller-b.yml` job gate를 **기존 Owner-merged branch와 생성 approval branch로 구분**한 후 새 exact Workflow/blob·고정 publisher checkout의 공식 운영 설치·CAS/readback. 보안/Actions 변수 `ZGMINI_CI_CONTROLLER_B_ENABLED` 변경은 별도 기존 C급 권한 규칙 준수, 현재 false 임의 활성화 금지. 실제 신규/미소진 Owner 승인 B 효과 없으면 운영 POST/설치 완료로 오판하지 않는다.
- Native A 및 Native Writer B의 별개 Scope/root/Owner B-installed proof 미구성은 #4143 원본대로이며 이번 수정으로 완료되지 않았다. 이미 완료된 #4036 및 과거 #4117 재실행·영수증 소급 생성 금지.

**종료: 소스 결함 수정·관련 CI/병합 완료. 실제 무인 CI 자동 승인 발행→PC 실행→결과 검증 여전히 A·Writer B·Controller B `0/3 (0%)`이며, 이 기록 자체가 추가 인가·설치·활성화 완료가 아니다.**

## 34. 서른 번째 실행 기록 — #4147 늦은 Owner Source CI 발행기 Production 후보 Draft 완료 (2026-11-27 KST)

### 이번 실제 진전 — Source-only 배포 후보 exact HEAD 3/3

- #4147의 source function `publishLateOwnerMergedControllerApproval`는 병합·source CI 완료 순서 경합을 해결하지만, Production Workflow `.github/workflows/ci-approval-controller-b.yml`의 이전 고정 checkout `cfe57f3d720219613c87eff21338de0d35edbf6b` 및 `workflow_run`의 `ZGMINI_CI_CONTROLLER_B_POLICY != ''` 조건 때문에 실제 호출될 수 없었다. 생성 승인 policy가 없는 기존 Owner-merged approval PR의 지연 CI는 별도 정규 source event가 필요하다는 **배포 계약의 결합**을 확인.
- 현재 `main` `fcbbf12cd662544ee308295c13076d4ca2f4aeba`에서 신규 **격리 후보** 브랜치 `codex/pc-automation-process-controller-b-late-ci-workflow-20261127`를 생성하고 [Draft PR #4152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152)를 등록. **정확 2파일** 수정:
  1. `.github/workflows/ci-approval-controller-b.yml`에서 `workflow_run`용 추가 generated-policy 선행 Gate만 제거. 기존 `ENABLED == 'true'`, 정확 repo/private/main, CI 성공/원본 PR event/같은 repo, 격리 Windows 고정 host, 리소스/권한/의도된 concurrency 불변. 생성 approval branch의 실제 독립 policy pin/Owner 승인 범위/원본 바이트 검증은 **고정 게시기 내부에서 여전히 필수**.
  2. 고정 `checkout ref`를 source·CI 검증 완료된 **`fcbbf12cd662544ee308295c13076d4ca2f4aeba`**로 교체. `tests/ci-approval-completed-run-intake.test.mjs`의 동일 fixed pin, workflow gate, 원본 Owner/자동 생성 승인 정책 구별 회귀 추가. `actions/checkout` digest, `persist-credentials:false`, 타 PC/Token/DB/D1/승인 업무 계약 유지.
- **Draft HEAD `b8756c349043616a8d96de2bc1735537f37ebc46`**. GitHub 원격 파일 readback 후보 새 Workflow blob **`a31972f47badcd35b0ffffa61721a93308d23067`**. 이전 실제 설치 pin과 다른 값이며 아직 운영 승인·설치 정책 아님.
- 정확 HEAD 소스 CI:
  - [Controller Maintenance Source Run 45906181531](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45906181531) **completed/success**.
  - [C996 Run 45906181522](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45906181522) **completed/success**.
  - [Secret Scan Run 45906181496](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45906181496) **completed/success**.
- 이 3/3은 *오직* 해당 Draft HEAD 소스 검증이다. **PR #4152는 Draft/open을 유지하며 main 병합·Windows 정책 설치·GitHub 설정 활성화·새 Controller B effect POST를 실행하지 않았다.** 현재 Production blob은 앞선 #4100 정책 원본 `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3`로 남는다.

### 실제 인계용 target SHA 선택의 추가 필수 주의

- 설치된 정책은 [#4100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4100)의 `workflowId=430972394`, Workflow blob `27e48ecd...`, 설치 유지보수기 source SHA `5a85f803fd9cb280561395f88a3544ee8e7d4660` 및 유지보수기 manifest hash `0e1903fd9052b1e2c72812fde07c6338a79287e673a4cd9e715dedf23883f589`. 기존 [#3925/#3926](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3926) 격리 receipt root 쓰기·cross-run PASS 재사용.
- GitHub `compare_commits(5a85f803..., fcbbf12c...)`는 **ahead 245, behind 0**, `tools/maintenance-agent.mjs`, `tools/maintenance-apply.mjs`, `tools/maintenance-contract.mjs` 등 보호된 runtime source가 변경됐음을 보여준다. `fcbbf12...`은 **CI publisher checkout pin**이지 자동으로 안전한 정책-only `SEVEN_TO_SEVEN` **유지보수기 설치 target SHA가 아님**. 이를 source target으로 붙이면 원치 않은 유지보수기 실행 파일 교체 범위가 섞인다.
- 이전 [#4024/#4025](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4025)의 B 승인 명세 `approvals/maintenance-handoffs/5a85...json`은 **기존 `b568...`→`27e48...` 정책 pin 1회 교체만 허가**하고 이번 신규 `a31972...` pin 전환·보안 변수 ON·신규 B 업무 승인을 포함하지 않는다. 그 승인 효과를 임의 재사용하지 않음.
- 실제 다음 필요 단계는 설치된 **현재** maintainer SHA/manifest+9개 source 파일 CAS를 기준으로, 원본 실행 파일 바이트가 동일한 별도 immutable `targetSha`(installed와는 다른 SHA)를 찾거나 범위 명시한 새 B 변경 승인을 별도로 확보하는 것. `approvedPolicyOnlyHandoff`는 `installedSha !== targetSha`, 기존 root와 정확한 schema/ID/path/authorized policy pin만 교체할 때 `writes=[]`를 허용하며 실행 전 현재 lease·백업/rollback·원본 증거 필수. 후보 임의 Approved flag·과거 PC 성공 재사용 금지.
- 새 정확 Git workflow blob에 대한 **Owner의 독립 운영 정책 변경 승인 → 기존 정규 B 유지보수기 7→7 인계 원본 승인/설치/readback → 새 Production Workflow Draft PR 머지 → Source event/원격 B 영수증** 순서. 실제 CI B 활성화 `ZGMINI_CI_CONTROLLER_B_ENABLED=false`는 별도 권한 승인 없이는 불변. 타 자동화 A/Writer B의 미설치 root와 Owner Native grant 미확보도 변동 없음.

**이번 종료 증거:** Source Draft PR #4152 exact HEAD CI 3/3, 후보 blob·고정 source SHA 도출, 위험한 단순 설치 target 재사용을 차단. 실제 무인 A·Writer B·Controller B 종단 **0/3 (0%)** 변동 없음. 신규 PC A/B 요청·운영 설치·DB/D1·수집/게시·Runner 변경·기존 B 반복 실행 **0건**.

### §34 보충 — 정책-only 7→7 별도 설치 source 후보 정확 검증 (이번 실행에 이어 확인)

- `main` GitHub commit 목록에서 기존 격리 인계 정책 설치 SHA `5a85f803fd9cb280561395f88a3544ee8e7d4660`의 후속 **`5f085175e674b47f6c386ac5ab819875bc43242f`**(후속 Source 1 commit)를 찾아 실제 `compare_commits` 재조회. `status=ahead,ahead_by=1,behind_by=0`, 변경 파일은 오직 `results/pc-process-inventory-45865149029-1-operating.json` 및 `.txt` 2개로 **유지보수기 승인 source 9개 파일 불변**. 이어 `compare_commits(5f085...,fcbbf12...)`는 `ahead_by=244,behind_by=0`로 `#4147 main` 계보에도 속한다. 반대로 `fcbbf12`는 설치 기반 `5a85` 대비 보호 maintainer source 3개 이상 변경돼 정책-only target으로 사용 금지.
- **B 운영 정책-only target 후보 `5f085175e674b47f6c386ac5ab819875bc43242f`**와 **CI publisher 고정 checkout SHA `fcbbf12cd662544ee308295c13076d4ca2f4aeba`**를 명확히 분리. 후보 target용 기존 `approvals/maintenance-handoffs/5f085...json`은 GitHub main에 **없음**을 확인. 따라서 아직 Owner의 이번 정확 효과 승인/신규 manifest/원본 CAS/실행 권한이 존재하는 것으로 간주하지 않는다.
- 현재 운영 PC 설치 source SHA가 이전 [#4100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4100)의 `5a85` 상태 그대로인지 **신규 live readback은 수행하지 않음**. 운영 B 실행 직전 현재 source/manifest/9파일 CAS 검증은 필수. 안전 후보라 해도 Owner 이번 새 policy blob `a31972...` 승인, 새 정확 7→7 manifest·lease·backup/rollback, Windows 설치/readback 없이 [Draft PR #4152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152) 병합 금지.
- 본 보충 내용을 Draft PR #4152에도 원본 commit 비교·후보 SHA와 함께 반영하여 원격 저장을 확인. 실제 무인 0/3은 그대로, 기존 PC/Controller/Writer/승인 파일/활성화 변수 변경 **0건**.

## 35. 서른한 번째 실행 기록 — S6 이후 현 설치 CAS 정정 및 미승인 B 정책-only 명세 준비 (2026-11-27 KST)

### 먼저 정정 — 앞선 §34 `5a85...` 설치 원본은 현행이 아님

- [#4152 원본 PR 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152)에서 독립 Watchdog 담당이 이미 **S6 이후 현재 설치 SHA 변경**을 지적했다. 뒤늦게 검토한 실제 원본 [#4148](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4148)/[Run 45905232182](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45905232182), Git blob `2ba7f2cb24951af67caf3c7cfc20cf5f0b4b173a`: 2026-11-26T22:33:47.585Z, 운영 PC `PASS/CI_POLICY_CAS_READONLY_OBSERVED`, **installed source `b08f3a482e9bb39523f47675ae06bc6e02e01d2d`**, raw installed manifest SHA256 **`0b4a38f82a32021c358220c8a8fe49b11eb17c3752d55810fb2180bbea7ee378`**, installed workflow ID `430972394`, blob `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3`, 0 writes. 실운영 보조 유지보수기 7→7 변경 [#4146](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4146)의 원본과 일치. 과거 `5a85f803...`→`5f085175...` 후보는 **현행 설치 상태보다 뒤의 커밋이 아님**. §34의 해당 target 제안 **폐기**; 이 기록으로 명확하게 정정한다.
- 이 증거는 관측 당시의 실제 source+CAS이며 이후 B 실행 직전의 새 CAS를 대신하지 않는다. 실운영 Reviewer B 승인이나 enable 설정 근거도 아니다.

### 현행 설치 SHA를 기준으로 검증한 7→7 안전 소스 후보

- 설치 `b08f3a482e9bb39523f47675ae06bc6e02e01d2d` 바로 다음 `main` 커밋인 **`905c0b1806a3988f39400dc82536fd753b9ff764`** 선정. GitHub `compare_commits` **status=ahead, ahead_by=1, behind_by=0**이며 변경은 `results/pc-process-inventory-45896563100-1-operating.{json,txt}` 2개 **추가**뿐.
- 기존 승인된 `approvals/maintenance-handoffs/b08f3a482e9bb39523f47675ae06bc6e02e01d2d.json`의 **9개** 원본 소스 경로를 대상으로 설치 SHA와 후보 SHA의 실제 Git blob을 파일별 직접 대조하여 **9/9 동일**. 그 승인 원본의 9개 SHA-256 핀도 후속 미승인 명세에 그대로 사용. `#4147` 게시기 고정 checkout `fcbbf12cd662544ee308295c13076d4ca2f4aeba`은 여전히 **별개의 source SHA**이며 정책-only 설치 target으로 쓰지 않는다.

### 검증된 미승인 제안명세 (실행 불가능)

- 별도 `main` 기반 브랜치 `codex/pc-automation-process-controller-b-policy-only-proposal-20261127`; [**Draft PR #4155**](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4155), 정확 HEAD **`f2f761a347d75254b22942ac3b13b53186953b37`**.
- `proposals/maintenance-handoffs/905c0b1806a3988f39400dc82536fd753b9ff764.json`: `schema=ZGMINI_MAINTENANCE_HANDOFF_V2`, `SEVEN_TO_SEVEN`, `installedSha=b08f3a...`, `targetSha=905c0b...`, **`approved:false`**, `PROPOSED_NOT_APPROVED`; 9개 승인된 SHA-256 보호 파일 핀, `runtimeChangedFiles=[]`, `backup=BYTE_VERIFIED_MAINTENANCE_FILES_MANIFEST_AND_STARTUP`, `rollback=RESTORE_ONLY_AFTER_RECEIVER_PROVEN_STOPPED`, 별도 새 정책 `workflowBlobSha=a31972f47badcd35b0ffffa61721a93308d23067`, ID `430972394`/경로/정책 enabled shape 보존. GitHub Actions 변수 ON, Controller/Writer/Native/DB/D1/Runner/Watchdog 효과 일체 승인하지 않음.
- 이 `proposals/` 경로와 `approved:false`는 기존 `tools/handoff-maintenance.mjs`가 실제 설치에 사용하는 `approvals/maintenance-handoffs/{targetSha}.json`가 **아니며**, 신규 B 인가를 만들지 않는다. 승인된 정확한 원본을 생성하기 전에는 Windows C operator 실행을 시도하거나 기존 #4146 replay 금지.
- `tests/ci-controller-b-policy-only-proposal.test.mjs`에서 미승인 명세의 실제 계약 거부 `HANDOFF_APPROVAL_REQUIRED` 및 no-runtime-change 거부, 체크아웃 내 9개 SHA256 원본 검증, *메모리 속 가상의 Owner 승인으로만* `approvedPolicyOnlyHandoff= true` 및 `handoffFilePlan(...).writes=[]` 확인, 부정확한 workflow ID/경로/기존 동일 blob/no-op 등 거부. `.github/workflows/controller-maintenance-source-tests.yml`의 관련 path·고정 소스 시험 단계만 추가(운영 CI B Workflow 자체는 변경 없음).
- 정확 HEAD CI **3/3 실제 완료 성공**:
  - [Controller Source Run 45907245575](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907245575), **completed/success**. 신규 `Verify unapproved CI Controller B policy-only handoff candidate is non-executable` 단계 **success**.
  - [C996 R5 Readonly Run 45907245579](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907245579) **completed/success**.
  - [ZGMINI PC Secret Scan 45907245668](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907245668) **completed/success**.
- 기존 [Draft Workflow PR #4152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152)의 본문도 폐기된 source/target을 제거하고 `b08f...`→`905c...`, #4148 CAS, #4155 미승인 명세, 별도 publisher pin으로 정정했다. #4152는 **Draft/open/unmerged** 유지.

### 남은 실제 필수 실행 (승인 및 현재 CAS 분리)

1. 신규 Git Workflow blob `27e48ec...→a31972...` 정책 교체가 포함된 독립 **Owner B 효과 승인** 필요. 현재는 `approved:false` Source proposal만 존재하며, 보안 정책 변경을 모호한 source/CI 성공으로 대체하지 않는다. 정확 권한과 effect scope가 확인되면 공식 `approvals/maintenance-handoffs/905c...json`의 승인·해시 원본을 생성하고 관련 CI 재검증한다.
2. 변경 직전 운영 PC 현행 installed source/MAINTENANCE_INSTALL raw SHA256/9개 소스·Windows Receiver origin·직접 경로 안전·관련 lease/백업/복구 CAS 확인. #4148 과거 PASS를 현재 preflight PASS로 오판 금지. 기존 정규 독립 C-grade 7→7 유지보수기 인계만 사용.
3. 실제 `PASS/STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED` + 설치 새 source/policy raw readback 후에만 #4152 운영 Workflow 병합 가능. GitHub 변수 `ZGMINI_CI_CONTROLLER_B_ENABLED=false`는 별도 활성화 승인 없이는 그대로, 신규 Owner-approved 미소진 B 효과 없으면 신규 무인 PC 설치 성공으로 보고하지 않는다.
4. Native A/Writer B는 #4143 별도 trust roots, Owner Native B-installed 증명이 없으며 Controller B 정책 인계로 해결되지 않는다.

**이번 종료:** 신규 정확 S6 이후 후보·미승인 manifest·정적/격리 회귀시험·정확 HEAD CI 3/3·기존 PR 원본 정정까지 완료. 새 운영 PC A/B 요청, GitHub Actions 변수/운영 Workflow 병합, B 효과 발행, 설치·원자료/DB/D1/Runner 변경 **0건**. 종단 무인 실행 **0/3 (0%)** 유지.

## 36. 서른두 번째 실행 기록 — 미승인 B 정책-only 제안 소스 main 병합 (2026-11-27 KST)

### 범위 구분 — 운영 승인/설치 아님

- 현행 Controller B 인계 Receiver B 정책은 [#4148](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4148) 실제 설치 CAS **source `b08f3a482e9bb39523f47675ae06bc6e02e01d2d`**, installed manifest SHA256 `0b4a38f82a32021c358220c8a8fe49b11eb17c3752d55810fb2180bbea7ee378`, `workflowId=430972394`, `workflowBlobSha=27e48ecde81bdf6f15cccffcffd9b3e70482a5f3` (당시 2026-11-26T22:33:47.585Z). 기존 #4146 인계와 별개 새 Owner 정책-only 7→7 효과 승인은 현재 **미확보**, 동일 A와 기존 C/B 작업 재실행 금지.
- [Draft PR #4152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152)의 새 정책 Workflow SHA1 `a31972f47badcd35b0ffffa61721a93308d23067`, 고정 게시기 SHA `fcbbf12cd662544ee308295c13076d4ca2f4aeba`; **Draft/open/unmerged** 유지.
- 정책 인계 안전 후보 `905c0b1806a3988f39400dc82536fd753b9ff764`는 현 installed source `b08f...`의 단일 후손이며 9개 maintainer 파일 Git blob 9/9 동일하고 차이는 결과 JSON/TXT 2개만 추가. 해당 후보를 **이미 승인됨**으로 해석하지 않는다. 이 설치 source SHA를 CI publisher checkout SHA와 혼동 금지.

### 완료한 소스-only 통합

- [PR #4155](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4155) 정확 Source HEAD **`f2f761a347d75254b22942ac3b13b53186953b37`**, 변경 **3파일**: `proposals/maintenance-handoffs/905c0b1806a3988f39400dc82536fd753b9ff764.json`, `tests/ci-controller-b-policy-only-proposal.test.mjs`, `.github/workflows/controller-maintenance-source-tests.yml`. 실제 B 실행 계약 `approvals/maintenance-handoffs/` 경로와 Production `.github/workflows/ci-approval-controller-b.yml`는 변경하지 않음.
- 원본 proposal은 **`approved:false`**, `PROPOSED_NOT_APPROVED`, 정확 B 인계 대기 상태. CI source test는 `HANDOFF_APPROVAL_REQUIRED` 및 `HANDOFF_NO_RUNTIME_CHANGE` 실행 거부를 검증, 가상 메모리 Owner 승인일 때에만 9 source pin·0 executable write·정확 workflow policy 차이 수용을 독립 검증한다. 제안 파일은 운영 실행기에 입력되지 않음.
- 정확 HEAD CI 세 건 재확인:
  - [Source 45907245575](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907245575) `completed/success`.
  - [C996 45907245579](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907245579) `completed/success`.
  - [Secret Scan 45907245668](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907245668) `completed/success`.
- 위 정확 CI 3/3·3파일·`approved:false` 검증 후 PR #4155 ready → **squash merged `main` SHA `e21dec8fdfbd51d1aa8a5f04a90cf86e47fde0b6`**. `main` 원격 readback: `proposals/` blob `3368c2eef85a6fee7591677867989f8734121013`, `tests/ci-controller-b-policy-only-proposal.test.mjs` blob `3760ca0ce56402f1a002500f7ae588e58f13cc32` 확인. Production Workflow blob 원래 `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3` 그대로, PR #4152 여전히 Draft/unmerged.
- 이 병합은 **Source safety/proposal-only 변경**으로 **Owner의 신규 보안 정책 승인, Windows B 설치, ACTIVATE, 신규 B 업무/영수증 PASS**를 수행하지 않았다. 이미 설치된 영수증 root의 #3925/#3926 실제 CROSS_RUN PASS를 다시 요구하지 않는다.

### 정확한 다음 필수 작업

1. 이번 새 정책 blob `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3 → a31972f47badcd35b0ffffa61721a93308d23067`과 설치 source `b08f3a482e9bb39523f47675ae06bc6e02e01d2d → 905c0b1806a3988f39400dc82536fd753b9ff764`의 독립 **Owner B 효과 승인**을 실제로 확보해야 한다. 이미 명시된 단회 기존 #4024/#4025 승인 재사용 불가. 이 단계가 승인되기 전 `proposals/`를 `approvals/`로 복사하거나 `approved:true`로 전환하지 않는다.
2. 승인됐다면 기존 정규 independent Windows C handoff가 **직전 운영 PC installed source·manifest raw SHA256·9 source/Windows owner/lease/backup/rollback CAS**를 검증한 후 7→7 단회 실제 설치, 신규 설치 policy raw 영수증과 postcheck 회수; 완료 전 PR #4152 병합·GitHub publisher 활성화 금지.
3. 신규 Owner-approved 미소진 Controller B 업무의 정확한 source CI→신규 정책 영수증 검증 이후에만 Controller B 종단 1/3 반영. Native A/Writer B의 독립 trust roots와 실제 Native Owner B-installed 증명은 #4143 미확보 그대로.

**종료:** 실제 무인 CI→PC 효과→원격 readback **0/3 (0%)**. 소스 병합 1, 운영 승인/변경·PC 잡·B 실행·DB/D1/Reader/Writer/Runner 변경 0건.

## 37. 서른세 번째 실행 기록 — Owner 승인 보류 및 R6 Supervisor 부분 장애 보호 (2026-11-27 KST)

### 사용자 최신 명시 지시 — 기존 Controller B 정책 승인 보류 (이전 재개 계획 교체)

- **Controller B 정책 교체의 신규 Owner 승인은 보류**. 기존 실행 B/C 승인 또는 `작업해라`를 이번 정책 전환으로 확대하지 않는다. 기존 정책·운영 설치 파일·Runner 6개·Watchdog·lease·Supervisor·Controller/Writer/DB/D1·GitHub Actions 활성화 변수는 변경 금지. 운영 PC 요청/재활성화/기존 효과 재실행 금지. `approved:true` 명세 및 승인 Issue를 생성하지 않는다.
- 정책 검토 재개 전 3가지 **모두** 독립 Runtime 원본으로 확보: (1) Supervisor 실제 alive/fresh/children ownership 정상 복구, (2) R6 Watchdog HEALTHY·현행 owner/nonce와 fresh health 확인, (3) Standby IPC **2개 READY 2/2**. 이 조건 충족은 자동 승인이나 설치 허가가 아니며, 이후 **정확 정책 범위/현행 installed source 및 raw manifest SHA256 CAS·9개 소스·lease/backup**를 *다시 검토*하고 사용자 새 명시 B 승인을 받아야 한다.

### R6 운영 증거 구분 — 원본 3건 재조회 (신규 PC A 발행 없음)

- [#4157 / Run 45907705042](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907705042), 결과 JSON Git blob `785112f22f09ca070734b90743e15f0c381c0c65`: `naturalRestartObserved=true, watchdogOwnerVerified=true`로 R6 Watchdog 신규 Owner는 관측되지만 `status=STATE_UNKNOWN,watchdogHealthState=BLOCKED_OLD_RUNNER_EXECUTABLE_UNVERIFIED,activeSupervisorVerified=false,standbyReadyCount=0`. READY 0/2은 진단의 READY 증명 실패이며 전체 Standby 프로세스 부재 증거로 해석 금지.
- [#4158 / Run 45907709067](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907709067), Git blob `ed5792934c81e3de80d97497f7d50c96934d9d73`: 외부 `PASS/PROCESS_INVENTORY_COLLECTED`와 무관하게 `maintenance.runtimeSignals.supervisorAlive=false,supervisorFresh=false,supervisorChildrenVerified=false,runnerSetOnline=true`; `automationState=PARTIAL_OR_UNVERIFIED`. Runner 6 Online만으로 Supervisor HEALTHY를 입증하지 않는다.
- [#4159 / Run 45908087228](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908087228), Git blob `9bd3f617ed9411ec9a968f7f9a3f78fb9358a9d1`: WMI Controller Listener 6개, Worker 1개, 별도 Session0 unknown path 1개로 `STATE_UNKNOWN/STANDBY_WMI_EXECUTABLE_PATH_UNVERIFIED`. 보호된 실행 파일/서비스 기원 미입증 항목을 고치려고 프로세스 종료·lease 초기화 금지.
- [#4156](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4156) 원본 R6 Guardian 단회 ACTIVATE는 `STATE_UNKNOWN/WATCHDOG_ACTIVATION_NEW_PROCESS_NOT_CONFIRMED`; 이후 A에서 새 R6 Watchdog 관측됨. 승인 없는 ACTIVATE 반복나 동작 재시도 절대 금지. Supervisor 중단 원인/시각/인과관계는 여기서 단정하지 않는다.

### 완료된 비운영 소스 작업과 보류 원장

- 기존 [PR #4152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152) 본문에 Owner 승인 보류, Supervisor/R6/READY2 독립 증명, 재개 시 새 CAS/범위·Owner 승인 조건, 운영 불변을 명시. 정확 HEAD `b8756c349043616a8d96de2bc1735537f37ebc46`, `Draft/open/unmerged`. Production Workflow Git blob 기존 `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3` 불변.
- 현행 미승인 원본 `proposals/maintenance-handoffs/905c0b1806a3988f39400dc82536fd753b9ff764.json`은 `approved:false`. 별도 소스 브랜치 `codex/pc-automation-process-controller-b-hold-r6-20261127`와 [Draft PR #4160](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4160)에 `approvalHold.state=USER_DEFERRED,authorization=NONE` 기록. 3가지 회복 선행조건·후속 정책 재검토/Owner 승인, 변경 금지/기존 효과 재실행 금지, 원본 run 참조 포함. 기존 승인 파일 `approvals/`, 프로덕션 Workflow, B 설치 source/manifest, lease, S6 진행 원장 일체 불변.
- 원본 test `tests/ci-controller-b-policy-only-proposal.test.mjs`에서 **두 개 source-only 회귀시험** 추가: (1) R6 복구 주장·`approvalHold=REVIEW_ELIGIBLE`를 해도 `approved:false`가 공식 인계를 `HANDOFF_APPROVAL_REQUIRED`로 거부함; (2) 기존 R6 JSON 3건을 읽어 A 수집 PASS/Runner 6 Online과 Supervisor/R6 HEALTHY/READY2를 구분함. 보호 runtime 파일/버전/산식/DB/D1/Controller 원본 수정 없음.
- [PR #4160](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4160) exact source HEAD `540bc25f025bd559cb1ea3c28f6cdb342ae303ae`, diff **2파일**(`proposals/...json`, `tests/ci-controller-b-policy-only-proposal.test.mjs`), `Draft/open`. 신규 `Verify unapproved CI Controller B policy-only handoff candidate is non-executable` 단계 성공, [Controller Maintenance Source 45908757271](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757271) **completed/success**, [Secret Scan 45908757250](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757250) **completed/success**. [C996 45908757295](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757295)는 재조회 당시 **queued**, 신규 실패나 성공 판정 없음. 따라서 정확 HEAD 2/3 success, 1 queued이며 **3/3 완료로 표시하지 않는다**.
- 신규 PC 작업 0, 실제 B policy install 0, GitHub 변수/Workflow 변경 0, Writer/Watchdog/Runner/lease/운영 파일 변경 0. 기존 #3925/#3926 영수증 지속성 증명 재사용. **무인 A/Writer B/Controller B 실제 종단 0/3 (0%)** 유지.

### 허용된 다음 작업

- #4160 소스 CI의 정확 HEAD 결과만 회수하고 필요한 테스트 소스 수정/비운영 PR 정리 수행. 전용 진행 원장과 #4152 보류 상태 유지.
- Supervisor·R6·Standby 정상 복구 증거는 관련 운영 총괄/Watchdog 담당이 확보하는 기존 독립 경로에서만 읽어 비교. 이 역할에서 새로운 PC A를 반복 발행하거나 기존 Watchdog/Runner를 조작하지 않는다.
- 3조건의 실제 충족이 입증되고 사용자가 정책 범위·CAS 재검토를 지시할 때까지 **Controller B 정책 설치, Draft #4152 병합·활성화, Owner B 승인 원본 작성 작업은 보류**.

## 38. 서른네 번째 실행 기록 — Controller 복구 완료 통보 전 비운영 범위 고정 (2026-11-27 KST)

### 최신 사용자 지시/상태

- **Controller 담당자가 작업 완료를 직접 알려주기 전까지** R6 Supervisor 복구·Watchdog 승격·Standby 재확인에 대한 신규 PC A/B/C 작업 요청을 하지 않는다. 사용자에게 상태 확인을 반복 요구하지 않고, 활성화 Watchdog 재요청·Runner 종료·lease 초기화·운영 파일 변경을 하지 않는다. 이 대화에 새로운 Runtime 완료 통보가 아직 없으므로 Controller B 정책 교체는 **계속 보류**다.
- 앞선 [#4157 Run 45907705042](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907705042), [#4158 Run 45907709067](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45907709067), [#4159 Run 45908087228](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908087228) 결과의 R6 `BLOCKED_OLD_RUNNER_EXECUTABLE_UNVERIFIED`, Supervisor alive/fresh false, Runner Listener 6개라는 서로 다른 관측을 보존한다. **현재 복구 완료 여부에 대한 새로운 PC Runtime 관측·추정은 하지 않았다**.
- 승인 보류를 원본 소스에 반영하는 [Draft PR #4160](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4160), exact HEAD `540bc25f025bd559cb1ea3c28f6cdb342ae303ae`: diff는 `proposals/maintenance-handoffs/905c0b1806a3988f39400dc82536fd753b9ff764.json`와 `tests/ci-controller-b-policy-only-proposal.test.mjs` **2개 소스 파일만**. 명세는 `approved:false`, `approvalHold.state=USER_DEFERRED`, `approvalHold.authorization=NONE`. Supervisor 정상 alive/fresh, R6 current owner HEALTHY, Standby 2/2 READY 증거가 확보되더라도 **자동 승인/설치 없이 새 Owner 승인과 정확 CAS 검토**가 필요하다는 원래 계약 유지.

### CI 정확 결과 및 대기 대상

- [Controller Maintenance Source Tests Run 45908757271](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757271): exact HEAD `completed/success`, 보류 상태와 기존 JSON 원본 구분 회귀 포함.
- [PC Secret Scan Run 45908757250](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757250): exact HEAD `completed/success`.
- [C996 R5 Readonly Source Checks Run 45908757295](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757295): **queued**, Job `c996-source`의 `runner_name` 공란, 요구 label `[self-hosted,Windows,X64,zgmini-handoff-ci-isolated]`. 같은 격리 label의 Source CI 자체는 `zgmini-handoff-ci-spare-01`에서 실제 완료됨. C996 상태는 **실패 또는 성공으로 변환하지 않는다**. 호스트 배정이 늦는 이유를 R6 Supervisor 장애라고 단정할 증거는 없음.
- 이번 실행은 위 CI/PR/소스만 readback하고, [PR #4160](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4160) 본문에 **C996 queued와 사용자 복구 완료 통보 전 운영 작업 금지**를 반영했다. #4160은 Draft·미병합으로 유지한다. 운영 변경을 포함하는 [PR #4152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152) 역시 Draft·미병합이다.
- Production `.github/workflows/ci-approval-controller-b.yml` Git blob `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3` 및 publisher pin `cfe57f3d720219613c87eff21338de0d35edbf6b` unchanged. 현재 main의 승인 명세 `approvals/maintenance-handoffs/905c0b1806a3988f39400dc82536fd753b9ff764.json`는 **존재하지 않음**. Controller B 신규 승인/B 설치/CI 활성화·Native A/Writer B PC job 및 파일·DB/D1·Runner·Watchdog·lease 조작 0건.

### 다음 작업 경계

- 비운영 Source CI C996의 완료 증거는 다음 요청 시 정확 HEAD로 확인하고, 필요한 경우 이 **기존 Draft의 소스 검증만** 정리한다. C996가 오래 queued여도 격리 CI Runner나 Windows Supervisor를 강제 조작하지 않는다.
- **Controller 담당자 완료 통보 전** 운영 Runtime 추가 조회/설치·승인 범위 재협상을 시작하지 않는다. 완료 통보를 받은 뒤에도 Supervisor 정상, R6 HEALTHY, Standby 2/2 READY의 독립 증거를 검토하고 최신 원본 CAS·정책 범위를 **다시 판단**할 뿐 자동 승인·실행하지 않는다.

**종단 실제 무인 자동화 A/Writer B/Controller B 0/3 (0%) 변동 없음.**

## 39. 서른다섯 번째 실행 기록 — R6 장애 보류 안전 소스 PR #4160 CI 3/3 통과 및 main 병합 (2026-11-27 KST)

### 사용자 최신 경계

- **Controller 담당자가 작업 완료를 알려주기 전까지** 실제 운영 R6 복구/Runtime 조회, Controller B 설치·정책 변경·활성화, Runner·Watchdog·Supervisor·lease 조작, PC A/B/C 요청을 진행하지 않는다. 사용자 승인 보류 `USER_DEFERRED`는 변경 없음. 완료 통보도 신규 Owner B 승인이 아니다.
- Supervisor alive/fresh, R6 HEALTHY, Standby IPC READY 2/2 독립 원본의 **3조건 충족 검토 및 그 시점 정책 scope/현재 CAS 재검토**는 Controller 복구 담당 완료 통보 이후로 유예. 기존 #4157/#4158/#4159 과거 실패 관측을 새 성공으로 바꾸지 않았다.

### 소스-only PR #4160 정확 HEAD 실행

- 기존 [Draft PR #4160](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4160) Source HEAD **`540bc25f025bd559cb1ea3c28f6cdb342ae303ae`**가 이전 조회 시 C996 queued였으나, **이번 실제 GitHub 완료 readback에서 CI 3/3 성공**:
  - [Controller Maintenance Source 45908757271](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757271) `completed/success`
  - [ZGMINI PC Secret Scan 45908757250](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757250) `completed/success`
  - [C996 R5 Readonly Source 45908757295](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45908757295) `completed/success`
- 정확 변경 2파일로 제한됨: `proposals/maintenance-handoffs/905c0b1806a3988f39400dc82536fd753b9ff764.json`, `tests/ci-controller-b-policy-only-proposal.test.mjs`. 제안 원본은 `approved:false`·`approvalHold.state=USER_DEFERRED`·`approvalHold.authorization=NONE`, 기존 9개 SHA256 pin 보존. 회귀시험은 보류 해제를 가정하더라도 새 Owner 승인 없이 정규 설치 계약이 거부됨을 증명하고, 과거 Supervisor 중단/A 일반 수집 PASS/Runner 6 Online을 구분한다. **운영 workflows, approvals/, 설치 파일, Runner/Watchdog/lease 등에는 diff가 없다**.
- 정확 HEAD 3/3 PASS 및 source-only 2파일임을 검증 후 PR #4160을 Draft→Ready로 전환하고 **squash merge `73c384e67e62d22ded1de528d79cafa8dee5a020`**. 실제 GitHub `main` 재조회가 정확 병합 SHA, PR `merged=true`임을 확인. `main` 원본 `proposals/` blob `798e197bfc8e920d453fd49d02580fd3568a16be` (`approved:false`, `USER_DEFERRED`), test blob `46d0a035bcd720f71c1dbd7c729345dd7ea92aee` 확인.
- **Production `.github/workflows/ci-approval-controller-b.yml` blob `27e48ecde81bdf6f15cccffcffd9b3e70482a5f3` 유지**, [운영 후보 PR #4152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4152) `Draft/open/unmerged`; 실행용 `approvals/maintenance-handoffs/905c0b1806a3988f39400dc82536fd753b9ff764.json`는 `main`에 **없음**. PC job 신규 요청·운영 B 설치·보안 변수·Watchdog/Runner/Supervisor/lease/DB/D1 수정 **0건**.

### 다음 작업

- Controller 복구 담당자의 완료 통보가 올 때까지 **모든 운영 변경 보류**. 별도 PC 재진단·R6 재활성화·B 재시도 수행 금지.
- 승인 없이 가능한 것은 기존 원본 증거와 비운영 소스의 정합성 검토만. 복구 완료 통보 후에도 세 복구 조건 충족을 실제 원본으로 확인한 다음 새 CAS·정확 정책 범위 검토, Owner 명시적 새 승인 전 B 인계 불가.

**종료: 실제 무인 A/Writer B/Controller B 종단 0/3 (0%). 비운영 Source CI/병합은 별개 완료.**


## 40. 서른여섯 번째 실행 기록 — Public B 소스 통합 및 R3 잔여 실행 지시 반영 (2026-11-28 KST)

### 승인·소스 변경·검증 사실

- 사용자 임시 승인 위임 범위: [#4276 댓글 #7227666796](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4276#issuecomment-7227666796). 기존 #4283/#4287 효과별 승인은 실제 원본 확인 후 재사용하고, 이를 Windows 설치 인증·포괄 신규 B 승인으로 확대하지 않는다.
- [PR #4276](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4276) 정확 HEAD `d4e7b7130a558a380ae0be80bc8a20fc8031a86f` → **일반 merge commit** `da52580380885ea6c4ba3d68757b79cbe848ac0b`로 `main` 통합 완료. 기존 소스 PR CI [#46063748322](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46063748322) GitHub hosted `public-source-only=success`, `source-only=skipped`.
- 병합 직후 Public 고정 checkout `4d3fe664a90f2e8c3dea885559b1ec263df66a24` ↔ `main@da525803...` compare **ahead=46/behind=0, merge base=checkout SHA**로 기존 main 조상 인증 실패가 해결됨. 당시 Workflow blob `887cd36ee5ad438e634897f937b1a7c8958962e1`. 현재 실행 직전 main·정책 readback은 별도 필요.
- 병합 후 [Controller B Submission Run #46065042920](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46065042920) = completed/skipped; `submit-controller-b`, `observe-public-source` 모두 SKIPPED. 이는 실제 신규 B 운영 발행/설치 PASS가 아님. Windows 독립 정책·7파일 SHA·설치 CAS·lease·backup/restore·실제 단회 Issue/JSON/TXT는 **미확인**.
- 이 내용의 GitHub 실행 기록은 [#4276 댓글 #7227708327](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4276#issuecomment-7227708327).

### 사용자 지시 R3 실행계획

- [R3 잔여 작업 실행 지시](CI_AUTO_APPROVAL_REMAINING_WORK_DIRECTIVE_R3_20261128.md)를 전용 관리 브랜치에 등록. 기존 P0~P6의 완료 계약과 제1~39절 원장은 변경·삭제하지 않는다.
- **P0** 본 기록 및 R3 지시 원격 반영 → **P1** #4283/#4287 승인·병합/현행 독립 Windows V2 설치 정책·실제 CAS 확인 → **P2** 신규 승인 미소진 Controller B 효과 한 건만 정규 CI 발행/수신·결과 검증 → 독립 **P3 A / P4 Writer B** 무인 종단 실행 → **P5** 중복/오류 회귀 → **P6** 실제 3유형 종료 판정.
- 전용 관리 브랜치는 최신 `main`과 diverged이므로 통째로 main에 병합하지 않음. 코드 수정은 당시 최신 main 기반 최소 작업 브랜치로 처리. 과거 R6/정책 보류는 최신 정확 효과·승인·복구 증거를 비교해 판단하며, 임의로 해제 또는 무관한 기능 전역 중단으로 확대하지 않음.

**현 시점 운영 종단: 신규 무인 A/Controller B/Writer B 0/3 확인.** R3 계획 기록은 실제 운영 설치·실행 증명이 아니다.

## 41. 서른일곱 번째 실행 기록 — #4283/#4287 승인 명세 및 Windows 적용 경계 확인 (2026-11-28 KST)

### 이번 실행 원본 결과
- [#4283](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4283): merged=true, merge SHA `f96187723c25d2059a53e587d9b31717deaab277`. [정확 2파일 B 승인 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4283#issuecomment-7227602053) 확인.
- [#4287](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4287): merged=true, merge SHA `6f2afc8651702d966d52815e2976657488ee46d3`. [Public A old/new SHA 보호 변경 승인](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4287#issuecomment-7227602587) 확인. 기존 #68 승인 및 병합 증거 재사용.
- `main` 승인 명세 `approvals/controller-updates/cde1dd372210e4658ae348cb9e2577967cb11634.json` 및 선택 핀 `approvals/controller-selective-targets/cde1dd372210e4658ae348cb9e2577967cb11634.json` 원문 조회. 기존 installed SHA `555f95708984580cd7d5a0fd05a80b718e867710`→target `cde1dd372210e4658ae348cb9e2577967cb11634`, 정확 변경 파일 `config/operations.json` SHA256 `177cb15b40ca34fc415a091bf93f8f6ac6d607ce4d6f7f429a77d73c8abdcccf`, `controller/operations.mjs` SHA256 `0507663515206b97bb2cad72a2b3fb19032d5ab0f3c2bdd1305eaa6d225d5375`. Manifest 원본 SHA256은 [#68 기존 검토](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7227627783)에서 `211e833de94751b7577356c3304f30b5ddc81171d5ecb44136ee3e3ff41b8ce9`로 기록. 이번 조회에서는 실제 Windows 파일 바이트를 재계산하지 않음.
- 최신 [#68 기존 차단 분석](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7227675658) 대조: 기존 C급 단회 운영자는 #4260의 **과거 4파일 효과 전용**이고 #4283 2파일 효과용으로 SHA만 바꿔 사용할 수 없음. Public 일반 Issue/구 Private-only 제출기는 정확한 실행 경로가 아님. #4276의 main ancestry는 이번 대화에서 이미 해결됐지만 **독립 Windows V2 정책 실설치 및 현행 CAS/lease/backup/readback**은 여전히 입증되지 않음.
- 기존 실제 설치 마지막 관측은 `555f957...`이며, 최신 현장 readback을 새로 수행하지 못했다. #4156 추가 Standby/로컬 원장 2건 실측도 미확인. 과거 #4263 복구 성공 및 A 실행 8/8을 신규 B 운영 성공으로 바꾸지 않는다.

### 판정과 다음 필수 단계
- **P1 상태: SOURCE_AND_APPROVAL_VERIFIED / WINDOWS_RUNTIME_STATE_UNKNOWN**. #4283/#4287 소스·효과 승인 중복 요청 금지. Windows 설치 실행 및 B Issue POST 0건, 사용자 수동 작업 전가·비공식 shell 우회 없음.
- 다음: 기존 정규 독립 Windows 유지보수 경로의 정확한 #4283 2파일 운영 적용 지원·V2 설치 정책 readback·실제 host preimage와 lease 확인. 기존 C급 #4260 4파일 설치기 상수 교체는 금지. 보호 조건을 통과하고 실제 공식 적용 수단이 확인되기 전에는 B 발행·설치하지 않는다. 독립 A/Writer 작업을 이 제한으로 전역 보류하지 않는다.
- **무인 운영 종단 0/3 확인, P0 기록 완료, P1 운영 증거 미완료.**

## 42. 서른여덟 번째 실행 기록 — 설치 완료 증거 계승 및 CI 접수 오류 범위 분리 (2026-11-28 KST)

- 제41절의 이전 installed SHA 및 미설치 판단은 [중앙 #68 실제 완료 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7229602662)의 후속 증거로 갱신한다. #4307 closed, Controller `d3764580fdb08ecddd5f9b1064051eec30f90492` 독립 Owner 설치 및 83/83 CAS, #4308 사후검사, #4310 설치본 A 감사 PASS는 기존 담당자가 완료했다. 이번 신규 설치 실적이 아니며 반복 적용 금지. 독립 V2 유지보수기 정책의 최신 raw CAS·자동 발행 설정은 별개 미검증이다.
- [#4309](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4309#issuecomment-7229574389) 실제 제목은 설명형 `pc-job — installed Controller operating audit d376`. [Run 46078170019](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46078170019) hosted intake failure, 두 self-hosted job skipped. LAST PASS 대체 증거 [#4310 / Run 46078431643](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46078431643): public-readonly-intake 및 public-approved-a success. 원인은 요청 생성 형식이며 Worker/Runner 장애가 아니다. 기존 `tools/public-pc-job-candidate.mjs`와 `tests/public-pc-job-candidate.test.mjs` 및 GENERAL_CHAT_START의 원자적 title="pc-job"/label/body 생성 규칙이 이미 이 조건을 보호하므로 검사 완화·동일 요청 재실행·중복 구현을 하지 않는다.
- [#4312](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4312) merged, merge SHA `4fe6fc0705be0802b1674cb2cd8bec89f18f0b6d`; [Run 46085704726](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46085704726) public-source-only success, private source-only skipped 직접 조회. #68 최신 기록의 #4078 종결과 #4313 후속 PASS를 계승하되 원본 backlog 실행을 소급 인정하지 않는다. `results/46080544017-1-seat-1.json` 직접 조회: PASS, actualExecutionSha=d3764580..., requestId=pc-6b4df91a-0e76-4ad1-ae43-57fd213893c0. #4078 직접 Issue 상태 조회는 open, 중앙 최신 기록은 closed/completed로 상충하므로 원본 상태를 별도 재확인하기 전 종결/재발행을 직접 수행하지 않는다.
- Controller B [Run 46065042920](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46065042920) 두 job skipped 직접 확인. 현재 main의 CI Controller B workflow blob `887cd36ee5ad438e634897f937b1a7c8958962e1` 확인. #4143 격리 PC 원본 결과 `results/pc-process-inventory-45903559854-1-handoff.json`에는 scope/receipt root 미구성, A/Writer B opt-in UNSET_OR_INVALID, 독립 설치 proof 미검증이 기록되어 있다. 이는 11/27 관측이지 현재 상태의 새 실측이 아니다.
- 다음 첫 실행: P1과 P2의 정확 V2 정책/미소진 효과 및 P3/P4의 독립 trust root 설치 승인·원본 proof의 최신 증거를 비교해 실제 필요한 범위만 확인한다. 기존 Controller 설치/감사, #4078 replay, Writer B 원본 재실행은 하지 않는다. 새 승인 없는 정책/변수 변경 금지. 현재 main SHA 관측 `c36c51428d9d4ff78528187783a5b88d6c45f5f9`.
- 이번 실적: 기존 관리 원장 정합화 1건; 신규 결함 수정·회귀 실행·PR·운영 효과 0건. 무인 CI 종단 0/3 유지. 소스/설치/CI/영수증을 분리한다.

## 43. 서른아홉 번째 실행 기록 — Public native 발행·수신의 저장소 가시성 차단 확인 (2026-11-28 KST)

- 제42절의 복구 증거 및 #4309 형식 원인 처리는 이미 기록되어 재작성하지 않았다. R3의 후속 실행 지시를 [커밋 4473f736](https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/4473f736775e761070126ffd1c34364f06af9d0f)로 정정하고 원격 blob readback 일치 확인.
- P3/P4 실제 소스 차단: `ci-native-auto-publish.yml` 두 발행 Job의 private=true, `ci-approved-a-once.yml` / `ci-approved-writer-b-once.yml` 수신 Job의 private=true, `native-publisher-entry.mjs` / `native-receiver-observe.mjs`의 private===true가 모두 존재한다. 현 Public에서는 root/opt-in만 설정해도 진입 불가. 기존 Owner-only pc-job/Writer 경로는 유지. 과거 #4143 root/opt-in 미설정과 현재 소스의 가시성 차단은 별개의 조건이다.
- P1/P2: #4283 2파일은 #4299에서 이미 소비되었고 후속 d3764580 설치본 검사 PASS. 재발행 금지. #4321/#4322의 66b8a66c 3파일 효과는 #4069 총괄의 기존 독립 Windows Owner 적용 경로로 준비된 후보로 확인; 중복 적용하지 않는다. Public B V2 정책 설치와 현재 workflow identity 독립 readback은 미확인. 별도 미소진 효과를 확보하기 전 신규 P2 POST 없음.
- 이번 변경은 R3/원장 정합화에 한정. source 변경·신규 CI Run·운영 실행·설정 변경 0. P0 완료, P1/P5 부분, P2/P3/P4/P6 미완료, 실제 무인 종단 0/3.
- 다음: 기존 native A/Writer dispatcher 및 독립 설치 승인 증거를 보존하는 Public 전용 후보를 비운영 source-only로 설계/검증하고 정확한 보안 효과 경계를 분리한다. 현재 독립 V2 정책 readback 경로의 권한과 실행 대상도 확인한다. 기존 Private 보호 제거, 현재 다른 담당자의 B 효과 선점, 반복 진단은 금지.

## 44. 마흔 번째 실행 기록 — Native A 수신 effectKey 실제 입력 연결 결함 수정 (2026-11-28 KST)

- P3 Public native A 설계의 기존 실행기 재사용 분석에서 `readNativeScope()`가 policy/approvalBytes/requestBytes만 반환하므로, 기존 `inspectNativeAExecution()`의 `scope.effectKey!==undefined` 조건이 실제 입력에서 receiver effect identity 검사를 건너뛰는 코드 결함을 확인했다. 운영에서 이 결함이 실제 오실행을 일으켰다는 증거는 없다.
- 최신 main `a561b739a45ec17ee887c1e7c29305d2ebc00343`에서 별도 작업 브랜치 `codex/pc-automation-process-improvement-20261119-public-native-a-effect-binding-20261128` 생성. 기존 receiver/dispatcher와 동일한 [effect, businessApprovalSha256, approvedRequestSha256] 해시로 기대 effectKey를 도출하고 누락/불일치 및 상충 optional scope key를 거부. 기존 승인 원문·설치 hash·engine 검증은 유지.
- [Draft PR #4325](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4325), exact HEAD `8c5323bd7d68da6e2e6ac60e0b5edd16ed6f66fa`, 3파일 (+32/-3) 변경. 누락, 다른 요청/승인, forged optional scope field, 불일치 optional scope field의 5개 회귀 추가. 기존 hosted source suite에서 해당 시험을 import하므로 Workflow blob/권한은 변경하지 않는다.
- [Run 46090349868](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46090349868) public-source-only Job 140809551195: 최초 조회 in_progress, private source-only skipped. C996/Secret Scan skipped. 최종 CI와 원본 로그는 종료 후 exact HEAD로 판정. 아직 merge/install/운영 실행 0. Adapter SHA가 변경되므로 설치 정책의 기존 pin은 배포 전 정확히 재검토한다.
- 다음: #4325 최종 CI 확인 후 승인 범위의 소스 통합 여부 판단. 이후 Public용 독립 source-run/installed grant의 기존 수신·발행 연계 후보를 검증한다. Private gate·운영 권한·설정·DB/D1·예약 변경 없음. 무인 종단 0/3, P0 완료(1/7) 유지.

### #4325 최종 CI 및 소스 통합
- exact HEAD 8c5323bd의 [Run 46090349868](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46090349868), public-source-only Job 140809551195 **SUCCESS**. 원본 로그의 신규 effect binding 5/5 (ok 27~31) 및 관련 suite **74/74 PASS, 0 FAIL**. Private Windows source-only/C996/Secret Scan은 SKIPPED로 구분.
- main에 추가된 #4324 (adfd7f95)는 S6 journal/test 2파일이며 본 PR 3파일과 비중복임을 직접 확인. exact HEAD CI, mergeable 확인 후 #4325 squash merge `d9114b2156f6415930dc1f5e439bd5cb613622b2`. 실제 main의 변경 3개 blob 모두 일치, 기존 public source CI Workflow blob a8f49337 유지. #4324 포함 신규 통합 HEAD에서 별도 CI를 수행했다는 주장은 하지 않는다.
- 기존 Public 저장소에서 native 실행 Workflow는 여전히 Private 전용 조건. 운영 자동 발행/실행/설치 0, 권한·정책 활성화·PC 변경 없음. Adapter hash pin 재검토 필요. P3의 선행 실행기 결함 수정 완료, P3 자체는 미완료. 다음: Public A의 독립 승인/영수증 인증 후보 연계, Writer B 독립 경계 병행. 전체 무인 종단 0/3 유지.

## 45. 마흔한 번째 실행 기록 — Public Native A 독립 승인·CI 증거 연결 후보 (2026-11-28 KST)

- 이전 #4325 effectKey 결함 수정의 운영 권한·설치 상태는 변경하지 않았다. 최신 main `d27a914ebd0c7e2b917dec17649e72811e9eede4` 기반 별도 브랜치에서 기존 Public source Run/Job/Step/Workflow 바이트 확인기를 순수 검증 함수로 재사용하고 기존 Native 독립 설치 영수증 검증기와 연결한 A급 source-only 후보를 구현했다.
- [Draft PR #4327](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4327), exact HEAD `3127dcf0fbc095bd7bc9cc55cdd6601abe4deeb6`, 3파일 (+210/-12). Public 명시 scope, 실제 승인·요청 raw SHA, 기존 B 설치 proof/receipt와 정책 전체 일치, 정확 최초 Run 및 source/receiver workflow blob을 비교한다. Private/B/비승인 scope는 거부. 정합 결과도 CANDIDATE_ONLY이며 실제 실행 권한 없음. 기존 public observer event guard, Private admission, Workflow 및 pin 불변.
- 기존 Hosted source-only test entry에서 20개 synthetic fixture(정상 1, 부정 19)를 검증하도록 연결했다. 테스트 독립 파일 생성 도중 connector 응답 단절 발생, 원격 404 확인 후 기존 테스트 파일에 추가함. [Run 46091102308](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091102308) 조회 시 in_progress. C996/Secret Scan skipped. 실제 설치 정책·운영 PC의 새 증거로 간주하지 않는다.
- 이후 정확 HEAD 로그/CI 판정 → 소스 통합 판단 → 실제 독립 Public 승인 효과와 수신 연결 준비. 현재 Public Native A의 실행 진입점은 여전히 Private 전용이며 production caller 미연결이다. Writer B는 별도 효과·승인·설치 계약으로 진행. 신규 PC 요청/설치/변수/운영 권한/DB/D1/예약 변경 없음. 전체 무인 종단 0/3, P0 완료 1/7 유지.

### #4327 최종 CI 및 소스 통합
- [Run 46091102308](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091102308), public-source-only Job 140811931943, exact HEAD 3127dcf0 **SUCCESS**. 원본 로그 신규 Public Native A 후보 20/20 (ok 75~94), 관련 suite 94/94 PASS. Private source-only/C996/Secret Scan SKIPPED. 최신 main 비교 ahead=3, behind=0 및 정확 3파일 확인 후 squash merge `7c9736b7e018fc9ba5226463384d4546108215c5`. main 3파일 blob 및 기존 workflow blob 4/4 일치.
- 소스 후보 완료. 실제 독립 Public 설치 proof/영수증 및 실행 경로 연결 미입증, 현재 Private-only 수신·발행은 불변. 운영 적용·신규 요청·변수·권한 변경 0. 다음은 기존 독립 설치 승인 및 Public 결과 원본의 실제 공급 가능 여부 확인 후 보호된 정규 연결 준비, Writer B는 별도 효과 계약 적용. 전체 무인 종단 0/3 유지.

## 46. 마흔두 번째 실행 기록 — Public Native Writer B 공통 인증 후보 (2026-11-28 KST)

- P3/P4 실제 독립 설치 증거 공급 경로 확인: main의 `attachApprovedNativeBReceipt`는 Owner 승인 `ciNativeApproval` 및 SUCCEEDED/target/보호상태를 대조한 경우만 효과·정책 SHA를 정규 유지보수 결과에 붙인다. 현행 Public 전용 독립 Owner operator는 별도의 정확 과거 효과에 고정되어 있으며 그 경로의 일반 설치 성공을 native A/Writer 권한 설치 증거로 승격하지 않는다. 저장소 검색에서 native proof 파일은 reader/test만 발견; 실제 로컬 파일 부재를 단정하지 않는다. 현행 격리/운영 root 및 별도 승인 증거 미확인. 기존 Owner B 효과나 정책 보류 재사용/재실행 금지.
- 최신 main `7c9736b7e018fc9ba5226463384d4546108215c5` 기반 별도 작업 브랜치 `codex/pc-automation-process-improvement-20261119-public-native-writer-b-candidate-20261128`. 기존 Public Native A evidence 함수의 공통 부분을 재사용하고 Writer B 별도 효과의 승인/요청/설치 영수증/CI 원본을 대조한다. 기존 Writer manifest 검증기 재사용; extended maintenance 및 범위 밖 provider/DB/Task 변경 거부. 불변 control SHA의 정확 manifest·adapter·receiver bytes를 비교. 후보 일치도 CANDIDATE_ONLY이며 installer seal이나 실행 권한 없음.
- [Draft PR #4328](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4328), exact HEAD `04e9236799dd58c666cfd38d7dddb143eda5f8d0`, 2파일 (+136/-22), 신규 Writer B fixture 20개. 기존 A 회귀 포함, Workflow/Private admission/운영 정책 불변. [Run 46091623228](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091623228) 최초 in_progress, C996/Secret Scan skipped. 최종 CI/병합은 별도 검증.
- 다음 필수 실행: 실제 독립 설치 승인·proof 공급 경로를 정확 효과에 한해 연결하며, 단순 shadow 추가로 운영 진전율을 올리지 않는다. Public 자동 발행·수신의 보안 활성화 및 정규 수신 경로의 승인과 증거가 필요. 현재 운영 요청/설치/변수 변경 0, P0 완료 1/7, 무인 종단 0/3.

### #4328 최종 CI 및 소스 통합
- [Run 46091623228](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091623228), public-source-only Job 140813619336, exact HEAD 04e92367 SUCCESS. 원본 로그 신규 Writer B 후보 20/20 (ok 95~114), 기존 A 포함 관련 suite 114/114 PASS. Private source-only/C996/Secret Scan SKIPPED. 최신 main 비교 ahead=2, behind=0 및 정확 2파일 확인 후 squash merge `953665c4241910d657da87c7d24103f4d6d6966a`. main 변경 2개 blob 및 기존 workflow blob 3/3 일치.
- P4 비운영 후보 완료. A/Writer 두 후보 모두 실행 권한이 없는 소스 구성이다. 이후 우선 대상은 독립 설치 및 실제 공급 경로, 정확한 Public 인증 승인과 정규 수신 연결이며 같은 모의 검증을 반복하지 않는다. 기존 Controller B V2 정책과 실제 Windows 원본 상태는 별개로 미확인. 신규 운영 효과 0, 무인 종단 0/3.

## 47. 마흔세 번째 실행 기록 — 실제 자연 CI 발행 차단 및 독립 정책 공급 경계 (2026-11-28 KST)

- 새 자연 CI 원본 실행 증거 직접 회수: #4328 exact source CI 46091623228 이후 [Controller B Submission 46091661148](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091661148) hosted Job 140813740188 SUCCESS, 실제 log `OBSERVED_ONLY/PUBLIC_CI_COMPLETION_SOURCE_OBSERVED`, source Run 46091623228 attempt 1/head 04e9236799dd58c666cfd38d7dddb143eda5f8d0/source Job 140813619336/workflow ID 416355595/blob a8f49337200d2e7ce902ab3ecf23d42c811fabe2. B submit Job 140813741555 SKIPPED. 신규 [Run 46091826341](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091826341)에서도 hosted observer SUCCESS, B submit SKIPPED. [Native A/Writer publisher Run 46091826386](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46091826386) 양쪽 Job SKIPPED (140814262120, 140814302910). Workflow success는 observer 성공이며 운영 발행·수신 아님.
- 실제 마지막 독립 유지보수기 CAS 원본 #4148 [JSON](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/pc-process-inventory-45905232182-1-operating.json)/[TXT](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/pc-process-inventory-45905232182-1-operating.txt) 재조회. 2026-11-26T22:33:47.585Z, source b08f3a482e9bb39523f47675ae06bc6e02e01d2d, workflow ID 430972394, 당시 blob 27e48ecde81bdf6f15cccffcffd9b3e70482a5f3. 현 main 발행 workflow blob 887cd36ee5ad438e634897f937b1a7c8958962e1과 불일치. 그 사이 독립 policy 전환 실설치의 새 증거 미확인. Controller 본체 #4326 PASS(d3764580...)는 별도이며 유지보수기 설치 정책의 현재 proof로 대체하지 않는다.
- #4143 마지막 격리 host 관측은 root 변수 미구성·표준 후보 ROOT_ABSENT·4 opt-in UNSET_OR_INVALID, 진단 완료. 현 `.github/workflows/pc-process-inventory-readonly.yml` (blob b53c78a3c26c6a3bb5d207d9560cfe5d71418ece) operating/handoff 두 Job 모두 private==true; Public에서 이전 진단 Issue 재발행해도 정규 조회 경로에 진입하지 못함. 현재 일반 Public A 고정 allowlist에 해당 독립 정책 CAS probe가 없으므로 일반 A/core-status로 대체하지 않는다. 진단 반복 요청 0.
- #4152의 정확 과거 정책 교체 승인 보류 및 #4160 approved:false는 별개. #4038 수동 Owner 댓글 절차는 폐기된 정본을 유지하고 새 수동 댓글 gate를 만들지 않는다. #4283 소진·#4321/#4322 기존 총괄 효과는 선점하지 않는다. 새 미소진 Controller B 정확 사업 효과와 Public V2 설치 proof의 결합 미확보. Native A/Writer B는 #4327/#4328 후보만 존재하며 실제 독립 설치 proof 및 Public activation contract는 미확보. 기존 `attachApprovedNativeBReceipt` 정규 계약은 Owner 승인 manifest의 ciNativeApproval + 실제 해당 B 성공을 요구하므로 무관한 기존 성공으로 증거를 제조하지 않는다.
- 연결된 GitHub repo metadata는 public, admin/maintain/push true를 표시하나 이 연결에 Actions 변수 관리·독립 Windows 실행 API는 제공되지 않는다. 개별 workflow runs URL은 허용되지 않았고 허용된 repository actions/runs collection으로 실제 자연 실행 결과를 회수했다. repo 권한과 운영/보안 권한을 구분한다. RDC, 임의 shell/PC write, 우회, 신규 설정·발행 없음.
- 실제 다음 필수 행동: 기존 정규 독립 Windows 경로에서 현재 maintainer 정책/7파일/효과 pin의 redacted readback을 확보하고, 별도 Public 인증 변경의 승인 범위와 미소진 효과가 확인되면 기존 계약으로 설치·발행. A/Writer도 해당 독립 local scope/proof 및 정규 Public 수신 연결이 필요. 현재 **AUTOMATION_BLOCKED**(독립 정책/설치 읽기 및 활성화 경로), 실행 실패로 오판하지 않음. 현재 작업 패키지 1/7, 실제 무인 종단 0/3. 신규 소스 변경·PR·PC 요청·운영 변경 0. 이번은 신규 실제 자연 CI 원본 및 현행 경로 제한 확인이며 같은 조건 재조사/모의 후보 추가 금지.

## 48. 독립 Windows Owner 설치 및 공개 A 실제 경로 신규 증거 (2026-11-28 KST)

- 새 운영 증거 [#4069/7231606201](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4069#issuecomment-7231606201): 01:20:33.243Z 독립 Windows Owner 직접 실행 #4330, target/actualInstalledSha 66b8a66c6112441576917e0ac9fbe4d39cbd5eea, 보고된 PASS/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED 및 보호/Runner/postSource 검증 true. #4330 원본 Issue 요청 일치, 직접 결과 댓글은 아직 없음. 원본 S6 replay 없음. 이전 d3764580 Controller 관측을 현재값으로 재사용하지 않는다.
- 직접 GitHub Actions 및 Issue 결과 확인: [#4331](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4331#issuecomment-7231592405) Run 46092550651 / Job 140816570363 seat2 core-status, [#4332](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4332#issuecomment-7231609973) Run 46092679070 / Job 140816964333 seat3 controller-s6-4069-journal-readonly, 모두 public-approved-a SUCCESS, pinned installed Controller 확인/고정 allowlist 실행/결과 업로드 단계 SUCCESS, actualExecutionSha=66b8a66c6112441576917e0ac9fbe4d39cbd5eea, PASS/PUBLIC_RESULT_CODE_REDACTED, SUMMARY_ONLY. 실제 기존 Public A 수신 경로 정상 증거이며 CI native 자동발행이나 원장 세부값/독립 유지보수 정책 7파일 CAS의 원격 증거는 아님.
- 분리: #4330 직접 Owner 효과는 이미 실행되었으므로 CI B 파일럿으로 재소비하지 않는다. 기존 B 발행 workflow blob 887cd36ee5ad438e634897f937b1a7c8958962e1과 독립 inventory workflow b53c78a3c26c6a3bb5d207d9560cfe5d71418ece 불변. inventory의 독립 정책 조회는 private 조건, Public B는 ENABLED 및 PUBLIC_EFFECT_APPROVED 등 기존 명시 activation 조건을 유지한다. 별도 독립 V2 policy 설치/현재 7파일 해시/효과 pin은 신규 증거 없음. Public A의 실제 성공을 Native A/Writer B 권한으로 확대하지 않는다.
- 관리 브랜치와 main 비교 diverged (조회 시 ahead=136/behind=2561); 전체 병합하지 않음. 이번은 실제 신규 증거 반영만 수행. 신규 운영 변경/PC 요청/정책 변경/소스 후보 0. 작업 패키지 1/7 유지, 실제 CI 무인 종단 0/3. 다음 필수는 승인된 독립 Windows 정책 readback/정확 효과 확인 및 기존 계약의 설치·활성화; Public 권한 변경·기존 보호 우회·소진 효과 재실행 금지. AUTOMATION_BLOCKED는 이 실행 연결 범위에 한정.

## 49. 독립 V1→V2 실제 계약 구분 및 보호 소스 비교 (2026-11-28 KST)

- 마지막 실측 독립 정책 [#4148 원본 JSON](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/pc-process-inventory-45905232182-1-operating.json) source b08f3a482e9bb39523f47675ae06bc6e02e01d2d, workflow ID 430972394/blob 27e48ecd…, executionAuthorized=false. 해당 source의 installedControllerBPolicy는 V1만 수용. 현재 설치 상태로 소급하지 않음. #4330 실제 직접 Owner 설치 결과는 [원본 Issue 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4330#issuecomment-7231621966)에도 추가됨. Controller 본체와 유지보수기 독립 정책 구분 유지.
- 마지막 실측 maintenance source 대비 #4276 Public publisher pin 4d3fe664a90f2e8c3dea885559b1ec263df66a24 직접 Git blob 9/9 대조: runtime 7개 중 maintenance-contract (caa5209a→b9b9e94c), maintenance-agent (2ce5877b→50afb955), update (6d42ca04→e380c4f7) 3개 변경, 4개 동일. Handoff source 2개 중 handoff-maintenance (942b95dd→52f22c11) 변경, bootstrap 동일. 전체 4/9 변경, 5/9 동일. 두 SHA 계보 ahead=305/behind=0은 설치 승인 아님. Git blob은 현재 Windows raw SHA256/CAS 아님. 발행 pin을 곧바로 설치 target으로 선정하지 않음.
- 신규 확인한 구체적 제약: 해당 pin tools/handoff-maintenance.mjs의 approvedPolicyOnlyHandoff는 schema/enabled/workflowId/workflowPath 불변을 요구하며 V2일 때 visibility/installedSha/targetSha/manifestSha256도 불변. V1→V2 또는 새 effect pin은 단순 workflow byte rotation으로 처리 불가. 기존 일반 SEVEN_TO_SEVEN exact handoff 계약에서 실제 runtime 변경과 정확한 신규 승인 범위를 검토해야 함. #4152 closed/unmerged와 #4160 USER_DEFERRED/approved:false, #4276 소스 통합 위임은 이 운영 효과의 승인이 아님. 미소진 정확 효과 및 현행 Windows CAS 미확보 상태에서 승인 명세를 제조하지 않음.
- 기존 inspectCiControllerBPolicyCasReadonly는 Private inventory 인증 경로의 고정 읽기 함수이며 7개 파일 실측 전체를 반환하지 않음. 현재 연결에 독립 Windows 운영자 실행 수단 없음. Private 보호 제거, 임의 실행, 새 source candidate, 신규 PC 요청/운영 변경 0. 현재 1/7, 실제 무인 0/3. 다음 실제 필수는 정규 독립 Owner 경로의 신선한 installed manifest/7파일 CAS 및 미소진 정확 효과를 확보하여 일반 7→7 변경 범위를 확정하는 것. 정책-only 경로 반복 금지. AUTOMATION_BLOCKED (연결 및 정확 효과 승인); Runtime 실패 아님.

## 50. 중앙 실PC 증거 기반 독립 유지보수기 설치 기준 정정 (2026-11-28 KST)

- 제47~49절의 마지막 독립 정책 CAS 원본 #4148(b08f3a48…)은 역사 원본으로 유지하되, 이후 유지보수기 자체 설치 기준을 정정한다. 승인 이력에서 후속 exact 7→7 두 명세를 확인: [feaf0a38 승인](https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/f75559e7c19e962c1c4f52bb85a56a3d27f6033e), [3bed26ec 승인](https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/0c736ef39fbc7f090d96abba2d1404f67f836fa5). 중앙 #68 [첫 실제 C PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7223128772), [두 번째 실제 C PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7223684178), [실제 Windows 상태 2026-11-27T16:50:20.561Z](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7223794770)에서 maintenanceSourceSha=3bed26ecabde1ac9046e000b1b32d912fa1ab53b, maintenanceFilesVerified=true, receiverStatus=PUBLIC_SOURCE_ONLY, receiverPidMatches=true, source-only poll observed. 사용자 제공 실제 PC 출력의 기존 원장 기록을 재사용, 현 시각 실측이나 전체 raw manifest 회수로 표현하지 않음. 완료한 C 두 건 재실행 금지.
- 두 후속 approval은 ciControllerBPolicy 필드를 명시적으로 생략해 기존 policy 상속, Public B 효과는 별도 인가 필요. 실제 설치 source 3bed26ec의 installedControllerBPolicy는 V1만 수용. 따라서 과거 b08f3a48 정책 CAS는 fresh CAS가 아니지만 V1→V2 전환 필요 판단은 유지. 이후 #4330 Controller 본체 66b8a66c…는 별개 설치. 현재 독립 Windows 설치 manifest 원본 hash 및 새 V2 정책 미관측.
- 정정된 기준 3bed26ec → Public B publisher pin 4d3fe664a90f2e8c3dea885559b1ec263df66a24 compare ahead=125/behind=0. 두 immutable git trees truncated=false, 9/9 직접 비교: runtime 3/7 변경(maintenance-contract 238a533e→b9b9e94c, maintenance-agent 71ec5fa3→50afb955, update 7ff61e8c→e380c4f7), 4/7 동일; C 실행 helper handoff-maintenance 942b95dd→52f22c11 변경, bootstrap 동일. 총 4/9 변경. 이는 승인/현재 Windows CAS/선택된 최종 target이 아님. 단순 policy-only 전환이 아닌 정규 exact 7→7 handoff 필요. 현재 pin의 runtime 및 helper 외 추가 운영 효과는 추정하지 않음.
- 승인 폴더 최신 이력의 두 후속 C 명세는 source-only로, Public B policy 설치를 승인하지 않음. 승인 파일 전체 일괄 읽기는 도구 호출 제한으로 미완료, 좁힌 V2 code search 결과 0건(검색 색인 한계), 기존 명시 보류 및 exact effect 부족 상태를 유지. 새 승인을 생성하거나 포괄 승인 추정하지 않음. 최근 inventory Run 46092941591 네 Job SKIPPED, 신규 독립 정책 실측 증거 아님; 동일 Private 조회 재발행 없음.
- 다음 필수 행동: 기존 정규 C/operator-only 경로의 현재 manifest raw CAS/7 runtime 파일/startup hash와 현재 SOURCE_ONLY 상태 readback → 미소진 정확 B effect와 별도 Public policy 인가 원본 대조 → 정확 7→7 target/manifest/rollback 명세 → 실제 설치. 연결에는 독립 Windows 실행 기능이 없으므로 해당 C 효과를 대신 수행하지 못함. 기존 사용자 승인된 A 및 다른 기능의 전역 차단 아님. 이번 원장 정정 외 신규 운영 변경/PC 요청/후보/승인 0. 전체 1/7, 무인 0/3 유지. AUTOMATION_BLOCKED(독립 실행 연결 및 정확 효과 인가).


## 51. 공개 운영 감사 실제 영수증 및 P1 실행 조정 (2026-11-28 KST)

- 신규 인계 이후 #4333 [실제 Run 46092941676](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46092941676), public-approved-a Job 140817784680 SUCCESS. [JSON](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/46092941676-1-seat-2.json) 및 [TXT](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/46092941676-1-seat-2.txt) 직접 readback 2/2: requestId pc-66b8a66c-operating-audit-20261128-01, operation controller-operating-audit-readonly, PASS, actualExecutionSha 66b8a66c6112441576917e0ac9fbe4d39cbd5eea, SUMMARY_ONLY/PUBLIC_RESULT_CODE_REDACTED. 설치본 검사/고정 allowlist/결과 업로드 모두 SUCCESS. 직접 Owner A이며 CI native 발행 또는 유지보수 정책 raw CAS 증거 아님. 반복 감사 요청 없음.
- 과거 #3761 승인 원본 d482826c761e3d2ba3fcc77bed5b3b6bf35da3ff 직접 확인: installed 9a0378ff… → target 7d70161c…, handoff schema V2이나 ciControllerBPolicy schema V1, workflow blob c1d8dfe6…, publisher 활성화나 새 B 효과를 명시 제외. 최신 Public V2 exact-effect 승인으로 재사용 불가. #4152/#4160 보류 원본은 현재 closed, 보류 효과 자체를 소급 승인하지 않음. 현재 main workflow blob 887cd36ee5ad438e634897f937b1a7c8958962e1, Public 분기 ENABLED 및 PUBLIC_EFFECT_APPROVED 조건 유지; live 변수값/독립 현재 설치 상태 미확인. 신규 승인 manifest 작성 또는 변수 변경 없음.
- 관리 branch 비교 main a6568b0c27da28ec26f8ef66e6c4f5397c06e117 기준 ahead 139/behind 2564, 전체 병합 금지. P1 다음 실제 행동은 기존 독립 Owner 경로에서 fresh 7파일/manifest/startup CAS를 보호된 로컬 원장에 확인하고 허용된 최소 상태/영수증만 공유. #4283/#4330 등 소진 효과를 재사용하지 않음. 공개 권한 확장/미승인 exact-effect 적용 금지. 정규 실행 포트 미연결 및 미소진 정확 효과 미확보; 전체 1/7, 무인 종단 0/3. 운영 변경/신규 PC 요청 0. AUTOMATION_BLOCKED는 P1/P2 및 별도 Public native 활성화에 한정.


## 52. 유지보수 승인 명세 전수검증 및 P1 승인 경계 확정 (2026-11-28 KST)

- 제50절 미완료였던 승인 파일 전수 읽기를 완료. 고정 main a6568b0c27da28ec26f8ef66e6c4f5397c06e117의 approvals/maintenance-handoffs Git tree 18bed836c9f4aec27618e9d763ae1cbc16395838 (truncated=false) JSON 원본 40/40 직접 조회·파싱 성공. approved=true 39, false 1(pit04-successor-2340-DRAFT-NOT-APPROVED). ciControllerBPolicy 명시 4/40 모두 V1(08c0df1c, 5a85f803, 73f70de9, 7d70161c); 나머지 36/40 해당 schema 미명시, V2 0/40, ciNativeApproval 명시 0/40. 최신 실측 기준 3bed26ec… 명세의 approvalBasis도 Public SOURCE_ONLY 보존 및 Controller B 실행 미승인을 명시한다. 이 범위의 승인 명세에는 새 Public V2 exact-effect 인가가 없음을 확인. 별도 승인 저장 경로나 미래 승인 전체 부재로 확대하지 않는다. 원본: https://github.com/ansqhd5774-Choi/zgmini-pc-control/tree/a6568b0c27da28ec26f8ef66e6c4f5397c06e117/approvals/maintenance-handoffs
- #4069 최종 댓글 7231621493에서 5/5 완료 및 원본 S6 replay 없음 확인. #4330 소비 완료(closed), 기존 실제 A 결과 재사용. 최신 main workflow blob 887cd36ee5ad438e634897f937b1a7c8958962e1 불변. 실제 Public V2 정책·fresh Windows CAS는 미확인. 현재 연결은 정규 독립 Owner Windows 실행과 Actions 변수 설정 작업을 제공하지 않으며, 미승인 운영 변경은 수행하지 않는다. 승인 전수검증 완료를 정책 설치나 운영 종단 완료로 집계하지 않는다.
- 다음: 기존 정규 독립 Owner 실행에서 fresh 7파일/manifest/startup CAS 확보와 실제 신규 미소진 effect의 정확 승인 연결; 그 경우에만 정규 7→7 handoff 및 실제 발행 검증. 새 후보/보안 우회/기존 효과 반복/전체 관리 브랜치 병합 없음. 신규 PC 요청·운영 변경 0. P0 완료 1/7, 무인 종단 0/3 유지. AUTOMATION_BLOCKED(독립 실행 연결 및 Public V2 정확 효과 인가), RUNTIME_FAILED 아님.

## 53. Public Controller B 발행/수신 두 호스트 설치 정책의 분리 (2026-11-28 KST)

- 관리 branch compare main a6568b0c27da28ec26f8ef66e6c4f5397c06e117: ahead=141/behind=2564. 전체 병합 금지. 기존 P0~P6 및 제52절 40/40 승인 조회 결과 재사용.
- 신규 코드 연결 확인: [고정 Public 발행기](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/4d3fe664a90f2e8c3dea885559b1ec263df66a24/ci-approval/completed-run-intake.mjs#L181-L202)는 격리 host DESKTOP-N62L0NG/zgmini-handoff-ci-spare-01을 강제(L685~687)하며, 동일 host의 고정 maintenance root에서 manifest와 7 runtime SHA256 검증(L181~202), 영구 receipt root(L688~691), Public V2 정확 효과/Workflow ID/blob 검증(L710~734)을 요구한다. 운영 PC의 [수신기](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/4d3fe664a90f2e8c3dea885559b1ec263df66a24/tools/maintenance-agent.mjs#L1116-L1147)도 별도 자신의 설치 grant를 검증한다. 따라서 운영 PC #4330/3bed26ec 실측만으로 격리 발행기의 policy/receipt root 설치를 입증할 수 없다. 두 호스트 현행 로컬 상태는 미확인. 과거 #4143 ROOT_ABSENT를 현행값으로 복사하지 않는다.
- Public 발행 소스는 installPlan 자동 승인 staging도 명시 거부(CI_PUBLIC_APPROVAL_STAGING_NOT_AUTHORIZED); 기존 승인된 정확 효과 발행과 자동 신규 승인 생성은 별개다. 신규 policy-only 전환 또는 운영용 설치기 임의 복제/격리 PC 신규 설치 금지. 기존 정규 계약의 host 적합성과 별도 정확 효과 승인에 따라 판단.
- 실제 신규 중앙 조정 댓글 [#68/7231749375](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7231749375) 등록. 호스트별 독립 Owner의 local manifest/7파일/startup CAS 및 격리 영구 receipt root 상태 회수, 동일 미소진 정확 효과 연결을 요청했다. 댓글은 실제 타 대화 인수 또는 현장 실행이 아니다.
- 다음: 기존 정규 독립 Windows 경로에서 호스트별 비민감 readback 확보 → 미소진 승인 효과와 정확 V2 설치 명세 연결 → 해당 host에 승인된 정규 적용 → 기존 변수 설정 및 단회 실제 CI 발행/수신 검증. 별도 Native A/Writer 계약은 유지. 신규 운영 변경·PC 요청·변수 변경 0. P0 1/7, 실제 무인 0/3. AUTOMATION_BLOCKED(두 호스트 실측/정규 실행 연결 및 정확 V2 효과 승인); 실제 발행기 실행 실패를 관측한 것은 아니다.

## 54. Controller B 격리 영수증 저장소 기존 실증 재사용 (2026-11-28 KST)

- 제53절 및 후속 보고의 Controller B receipt root 쓰기/영구 보존 미입증 판정을 정정한다. 동일 원장 제30절 이후에 이미 기록된 #3925/#3926 원본 Issue(모두 closed)와 Actions 두 Job 로그를 직접 재조회했다. #3925 Run 45846542819/job 140001583324: `PARTIAL/CI_RECEIPT_PROOF_WRITE_READBACK_VERIFIED`, writableVerified=true, operationalWrites=1. #3926 Run 45846758798/job 140002327690: `PASS/CI_RECEIPT_PROOF_CROSS_RUN_VERIFIED`, writableVerified=true, durableAcrossRunsVerified=true, operationalWrites=0. 두 기록의 recordSha256 `9634b116be57dea2686d3f0d0dcd7a97e0ec650219ed357cc52878b7c111a1ab` 일치. 양쪽 controllerBPublished=false. 실제 관측 2026-11-26T15:12Z(11-27 KST). 기존 고정 Controller B 격리 receipt root의 유효한 실증이며 신규 실행 아님. https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/45846758798
- 이 증거는 Native A/Writer B의 다른 root, 현재 독립 V2 정책 또는 현재 변수 설정을 증명하지 않는다. 현재 root/환경 변경 증거 없이 동일 쓰기·교차 실행 시험 재요청 금지. 실제 발행 직전 정규 runtime 검사만 유지한다.
- main a6568b0c27da28ec26f8ef66e6c4f5397c06e117, 발행 workflow 및 기존 정확 효과 승인 조건 불변. 제53절 중앙 조정의 영수증 시험 부분은 기존 실증 재사용으로 대체한다. 남은 필수 행동은 양 PC 독립 Owner의 현재 정책 설치 CAS 및 미소진 정확 V2 효과 승인 연결, 그 후 정규 설치/활성화 및 실제 발행 검증이다. P0 1/7, 무인 0/3, 신규 운영 변경 0. AUTOMATION_BLOCKED(실행 연결 및 정확 V2 효과 승인).

## 55. 최신 자연 CI 제출 차단 조건 분리 및 #4334 보호 소스 변경 (2026-11-28 KST)

- main 313914d5ee49dd65cc7af5febc8d4463ae87119c, 기존 a6568b0c27da28ec26f8ef66e6c4f5397c06e117 대비 ahead=1/behind=0, #4334 merge. 실제 변경 tests/maintenance-agent.test.mjs, tests/maintenance-apply.test.mjs, tools/update.mjs 3개. #4334 exact PR HEAD d80016f8328e4d33d22af416cb4dd3253c8c25d3의 Run 46093639165 public-source-only Job 140819984613 SUCCESS, Windows source-only SKIPPED. Public backlog의 정확 A envelope/중복 및 uncertain POST readback 개선은 소스 검증이며 설치/실제 replay 또는 CI native 발행 실증 아님. tools/update.mjs main blob fffa93bd291517d2d794051aa1e16ad9f870c2d3 변경은 독립 유지보수 successor의 exact source 범위 검토 대상이다. 기존 승인 pin을 이동하는 main으로 교체하지 않는다.
- 신규 자연 실행 https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46094078636: observe-public-source Job 140821345800 SUCCESS, submit-controller-b Job 140821346981 SKIPPED. 관측 로그 PUBLIC_CI_COMPLETION_SOURCE_OBSERVED/OBSERVED_ONLY, approvalVerified=false/canPublish=false/canExecute=false/operationalWrites=0. 해당 원본 Run 46094030208 (#4335) REST 원본 workflow_id=416355595, event=pull_request, conclusion=success, head_repository.id=1442936296, headSha=b84a6dda99c8525f9544d47ecef90b6ad8f0a843 확인. 동일 Public workflow의 관측 job 조건 성공 및 해당 원본의 추가 head repository 조건 충족으로 submit skip은 현행 if 기준 ENABLED 또는 PUBLIC_EFFECT_APPROVED 조건 중 최소 하나 미충족으로 좁혀진다. 개별 변수 live 값은 미확인. Windows runtime 실행 실패가 아님. Native Run 46094078681의 issue-approved-native-a 및 issue-approved-native-writer-b 두 Job SKIPPED. Private 경계 유지.
- main 직접 Git tree: maintenance-handoffs tree 18bed836c9f4aec27618e9d763ae1cbc16395838로 제52절 40/40 전수 조회와 동일, Controller B workflow blob 887cd36ee5ad438e634897f937b1a7c8958962e1 불변. 승인 파일 재전수 검사 및 #3925/#3926 영수증 시험 반복 없음. #4334는 새로운 V2 운영 효과 승인 아님. 기존 source 후보만 추가하지 않으며 독립 Windows 실행 연결과 별도 exact 미소진 효과가 없으므로 임의 정책 변경/재발행/활성화 변수 변경 없음. 새 운영 요청/변경 0. P0 1/7, 실제 무인 0/3, AUTOMATION_BLOCKED. 다음 필수는 기존 독립 Owner 경로의 두 호스트 현재 보호 CAS 및 미소진 V2 effect 승인 원본 확보, 정확 7→7 명세에 연결, 정규 설치 후 실제 발행. #4334 변경은 successor manifest의 정확 승인 범위에 포함되는 경우에만 반영.

## 56. #4335 다중 pause 중복 발행 보호 검증 및 잔여 실행 범위 (2026-11-28 KST)

- main 8c6bc16fe5160ddc78608c4392ac16125187a8e5, #4335 병합, exact HEAD b84a6dda99c8525f9544d47ecef90b6ad8f0a843. 변경은 tools/update.mjs와 tests/maintenance-agent.test.mjs 두 개. 기존 DONE replay가 이후 rollback pause에 포함될 때 동일 원본/requestId/body hash/Issue identity를 대조하여 중복 재발행을 막는다. 원본 로그 https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46094030208 (public-source-only Job 140821194283): 해당 회귀 ok 161(정상·lost ACK·4종 변조 fixture), maintenance suite 161/161 PASS 및 Native 관련 suite 114/114 PASS; Private Windows source-only SKIPPED. P5에 재사용할 신규 source 증거이며 actual PC replay/무인 실행 성공 아님. 설치된 독립 유지보수기와 #4330 완료 효과는 변경하지 않는다.
- main tree의 tools/update.mjs blob 8c7fa6f4f120a84d955a5bd3a305f298b6150145로 전진. maintenance-handoffs tree 18bed836c9f4aec27618e9d763ae1cbc16395838, controller-updates tree e29c9c8a8d64aa758944e56debfa4eebc626d435 및 Public B/Native workflow blobs 887cd36e…/4f8babf8… 동일. 기존 승인 전수검증 재사용. 신규 V2 승인·운영 설정 변경 근거 없음. 중앙 #68의 updated_at 2026-11-28T01:33:20Z 및 제53절 기존 조정 댓글 확인; 동일 조정 재발행하지 않음.
- Native P3/P4의 이미 통합된 source-only 후보(#4327/#4328)와 기존 수신·발행 독립 설치 proof 계약은 유지. 현행 Public 실행은 Private-only 조건에 의해 차단되므로 단순 변수 설정이나 신규 후보 추가로 완료할 수 없다. 승인된 실제 독립 B 설치 proof와 Public 실행 경계의 정확 별도 승인이 없는 상태에서 보안 조건을 제거하지 않는다. P1/P2와 P3/P4의 해당 운영 효과는 분리. 신규 PR/PC 요청/운영 변경 없음. P0 1/7, 실제 무인 0/3. 다음 필수는 제53절 기존 중앙 조정의 호스트별 fresh CAS 및 정확 미소진 효과 원본을 확보하는 실제 정규 독립 Owner 실행; A/Writer도 독립 proof 및 Public 실행 인가를 확인한 후 기존 계약 연결. 같은 진단/영수증 시험/소진 효과 반복 금지.

## 57. Native A 수신 인증과 실제 실행 정책의 이중 읽기 결함 수정 (2026-11-28 KST)

- #4078 기존 공통 Public replay 소스 개선 증거를 댓글 7231867441에 연결하고 직접 readback 완료. OPEN 유지, 원본 재발행/운영 변경 없음.
- main 8c6bc16fe5160ddc78608c4392ac16125187a8e5의 native-a-execute.mjs 실제 main()은 observeNativeReceiver에서 로컬 scope를 읽은 후 다시 readNativeScope를 호출한다. 안정 effectKey는 effect/businessApprovalSha256/approvedRequestSha256만 포함하므로 동일 요청·승인 bytes의 두번째 scope에서 source/policyRevision/adapter/Controller pin 또는 실행 enablement가 달라져도 동일 effectKey일 수 있다. 실제 운영 오실행 증거는 없음. Writer B는 동일 scope를 전달하는 기존 정상 구조.
- 별도 최소 작업 branch codex/pc-automation-process-improvement-20261119-native-a-scope-snapshot-20261128, Draft [#4336](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4336), exact HEAD 6e07dab207ba8f7be965e0431865029382d52285. 2파일 49+/3-: 기존 observeNativeReceiver의 인증 후 단일 scope 읽기와 동일 객체 재사용, 거부 시 engine 준비 중단. 기존 event gate/approval/해시/운영 정책 유지. 실제 수신 fixture 재사용 3회귀(두번째 scope drift, forged event, missing scope). 기존 Hosted source CI가 해당 테스트를 수행한다. [Run 46094598091](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46094598091) 조회 당시 in_progress, Secret Scan skipped. exact HEAD 최종 결과 확인 후 소스 통합 판단; 신규 adapter pin은 별도 승인된 설치 때만 반영. 신규 PC 요청/설치/변수 변경 0. P0 1/7, 실제 무인 0/3 유지.

- 첫 Run 46094598091 public-source-only SUCCESS였으나 로그에서 신규 3회귀 미포함을 발견. 기존 Private source-only에서만 receiver-observe 테스트를 직접 호출하고 Public suite는 기존 A execute 테스트만 import함. 해당 PASS를 신규 시험 성공으로 사용하지 않음. 기존 Public source suite tests/ci-approval-public-completed-run-observe.test.mjs에 receiver-observe 시험 import 추가, 3파일로 변경, 새로운 exact HEAD 2006952c0ec0d21c6af2d73e2ac0fa698253ac02. Workflow/권한 변경 없이 실제 신규 회귀를 실행하도록 연결. 새 HEAD Run 등록 및 결과 확인 전 Draft 유지.

## 58. Native A 단일 인증 scope 회귀검증 및 main 통합 완료 (2026-11-28 KST)

- #4336 정확 HEAD 2006952c0ec0d21c6af2d73e2ac0fa698253ac02 [Run 46094660059](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46094660059), public-source-only Job 140823163964 SUCCESS. 원본 로그 ok 48~50 신규 3회귀 모두 실행 PASS, 해당 통합 suite 133/133 PASS, maintenance suite 161/161 PASS, 실패 0. Private Windows source-only/C996/Secret Scan SKIPPED. 제57절 첫 CI의 미포함 문제 해소 확인.
- main 기준 8c6bc16f 불변 및 mergeable, 정확 변경 파일 3개 확인 후 #4336 ready 및 exact-head squash merge. 실제 main d4873839a416ba9b6997ad7b1b74fe6bcf64f495. 변경 3파일 Git blob readback 일치 및 기존 CI workflow blob a8f49337200d2e7ce902ab3ecf23d42c811fabe2 불변. [PR #4336](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4336) closed/merged. Native A 실행기의 변경된 adapter pin은 해당 정확 운영 승인 시 검증할 사항; 기존 승인/설치 효과 변경 없음.
- 실제 운영 요청/설치/변수/권한 변경 0. P3의 독립 소스 결함 수정은 완료되었으나 Public 발행·수신의 실제 독립 proof/정확 승인 및 실행 경로는 미확보. P1/P2와 분리. P0~P6 완료 1/7, 실제 무인 종단 0/3. 다음 실제 필수는 기존 독립 Owner 경로를 통한 보호 CAS/미소진 정확 효과 및 native 독립 설치 proof 연결; 완료한 CI 및 기존 PC 설치 재실행 금지.

## 59. Native A/Writer B 공통 설치 proof 연결 검증 정합화 (2026-11-28 KST)

- main d4873839a416ba9b6997ad7b1b74fe6bcf64f495에서 실제 공통 native-publisher-entry.mjs의 verifyNativeInstalledProof는 caller의 proof schema/policy digest/path binding을 검증하지 않고 receipt를 조회. Public candidate는 별도 사전 확인하지만 공통 verifier 자체에는 누락. 실제 운영 오실행 증거 없음. 기존 local reader 또한 정확 request ID와 파일명, optional installedControllerSha 연결은 누락.
- [Draft #4337](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4337), branch codex/pc-automation-process-improvement-20261119-native-proof-binding-20261128, exact HEAD a064bc00655d9cfd58f105761052ebda678ddf81. 기존 두 entry의 공통 검사 재사용: proof schema/effect/hash, exact installationReceiptPath, policy SHA256, 명시된 Controller pin 일치. pin 없는 과거 transport-only scope 호환 유지, Public 기존 mandatory pin 유지. 실제 설치/운영 인가 생성 없음. A/Writer 두 effect, 정상 및 4부정 fixture 각각 양 entry에서 검증, 기존 Hosted suite import 연결. 변경 3파일(+56/-8). 최초 조회 시 CI run 미등록; 최종 exact HEAD CI 확인 전 Draft 유지.
- 독립 설치 proof 공급의 실제 운영 경로 자체는 미확보. P0 1/7, 운영 종단 0/3, 신규 PC 요청/권한/변수/설치 0. 다음은 #4337 정확 CI 결과 회수/통합 후 현재 독립 Owner 승인·실설치 proof 및 기존 계약 연결. 동일 완료 CI/receipt 재실행 금지.

## 60. Native 설치 proof 공통 검증 회귀 및 main 통합 완료 (2026-11-28 KST)

- #4337 exact HEAD a064bc00655d9cfd58f105761052ebda678ddf81 [Run 46094836960](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46094836960) public-source-only Job 140823707505 SUCCESS. 원본 로그 ok 73: A/Writer B 2 effect의 정상 및 4부정 scenario 각 5개, 양 entry 검증 PASS. 해당 통합 suite 156/156 PASS, maintenance suite 161/161 PASS, 실패 0. Private Windows source-only/C996/Secret Scan SKIPPED.
- main d4873839 기준 불변, 정확 3파일 및 mergeable 확인 후 #4337 ready 및 exact-head squash merge. 실제 main b1b09b99300af6047ec197df32315101032785ae. 변경 3파일 blob 및 기존 CI workflow blob a8f49337200d2e7ce902ab3ecf23d42c811fabe2 readback 일치. 기존 Native A/Writer B 정책 pin을 임의 갱신하지 않는다.
- 소스 수정·CI·통합 완료. 실제 독립 설치 proof 공급/인가/Windows 적용은 미완료이며 기존 설치 결과를 신규 승인으로 사용하지 않는다. P0 1/7, 실제 무인 0/3, 운영 변경 0. 다음 필수는 실제 두 host 보호 CAS, 정확 미소진 효과 및 native 독립 proof 확보, 기존 정규 연결로 설치/발행 검증. 동일 완료 CI/receipt 재실행 및 단순 후보 추가 지양.

## 61. 신규 Controller B 후보의 실제 필요성 및 운영 승인 경계 확인 (2026-11-28 KST)

- 총괄 중앙 [#68/7231920745](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7231920745) 최신 판정: 후보 ee8d8ea8fc7f29a64fb3636f4280e5c6ba51a5c9의 resumedAt nullish 처리 한 줄은 유효한 예방적 source fix이지만 현재 #4078 실측 NOT_RECORDED의 복원/재발행 포트가 아니며 운영 적용 필요성 미입증. 무인 B 실증을 위해 별도 실제 필요 없는 설치를 만들지 않는다. 후보 보존, #4069/#4146/#4330 재실행 금지.
- main b1b09b99300af6047ec197df32315101032785ae Git tree 직접 확인: approvals/controller-updates e29c9c8a8d64aa758944e56debfa4eebc626d435, approvals/maintenance-handoffs 18bed836c9f4aec27618e9d763ae1cbc16395838, Public Controller B workflow 887cd36ee5ad438e634897f937b1a7c8958962e1 및 Native workflow 4f8babf82910d3286d975bfbbb9218c193137759 불변. 기존 exact manifest 및 workflow pin 증거 재사용. 총괄 판정상 두 host raw CAS 및 미소진 B 효과 미확보, 독립 Windows 실행/Actions 변수 변경 불가. 새 권한 또는 정책 설치를 추정하지 않는다.
- 신규 소스 후보 추가/CI 반복/실제 운영 요청 없음. P0 1/7, 무인 종단 0/3. P1/P2는 정확한 실제 업무 효과 및 두 호스트 보호 CAS가 확보된 경우에만 정규 경로로 진행. P3/P4는 독립 승인 및 설치 proof 공급을 별도로 확보해야 하며 현재 Public 운영 경계를 우회하지 않는다. 새로운 운영 증거가 없는 동안 대기 상태를 반복 작업으로 포장하지 않는다.

## 62. 실제 Public Controller B 운영 종단 인수 및 Writer B CI 장애 분리 (2026-11-28 KST)

- 중앙 [#68/7237688160](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-7237688160) 실제 완료 증거: V2 독립 유지보수기 e588d2f4… 7/7, Controller 실제 84/84 파일 일치, 운영 6+격리 1 Runner Online, lease 없음. 해당 현장 실측은 총괄 원본 기록이며 이 턴 새 실측은 아님. [Run 46133002395](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46133002395) submit-controller-b Job 140942125821 SUCCESS, #4356 closed, 실제 target/installed 15c109dcc2e64a9d2d443f50efc7fe4ce06ff807 SUCCEEDED. JSON blob 78f5888680d245a91249251b8d45cf8ad357653f / TXT blob 65c15da0118158d8bf6f61eeaf09caad1019cd12 직접 readback: 동일 requestId/status/target/actual, protectedStateUnchanged=true, workflowEnabled=true. #4357 automatic postcheck [Run 46133404850](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46133404850) public-approved-a Job 140943337470 SUCCESS 및 댓글 7237655768 PASS, 동일 실행 SHA, SUMMARY_ONLY. 기존 #4345 원복/소비 효과 재실행 없음. P1/P2 완료 인수, P0 포함 3/7(42.9%), 실제 독립 무인 종단 1/3. 자동 core-status는 B 사후검사이며 독립 Native A P3 종단으로 중복 계산하지 않는다.
- 총괄의 02:26:58Z 원본 #68/7232369369로 이전 격리 PC 유지보수기 결합 원인과 #4340 수정 확인. 현재 독립 설치·발행 완료된 효과에 과거 V1/격리 CAS 장애를 계속 적용하지 않음.
- 현재 main 9ac37ca166b030bf773257e69242f79a506de2cf. Writer B 별도 담당 Draft #4372 exact HEAD d165feb49b2ee8da3b6fa11f5ef26ec35578d326, Maintenance 46141990232 SUCCESS, Secret Scan 46141990127 및 C996 46141990121 FAILURE. 실제 source 확인: HEAD scanner 3개 Windows-only guard, main #4369/#4370에서 Linux hosted 지원. main 대비 ahead 5 behind 6, merge base fdd18086, PR 7개 변경 파일에 scanner 없음. 운영 결함이나 실제 leak 발견이 아니라 소스 ancestry 불일치. 이전 46141858906 fixture 실패는 최신 Maintenance 성공으로 대체. [PR 조정 댓글 7238889070](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4372#issuecomment-7238889070) 등록, 담당 branch 보호. 최신 main 정상 통합 및 exact CI 필요; 스캔 guard 우회 금지.
- #4372의 독립 정책 설치 source는 진행 중이며 두 호스트 관리자 ACL/정책 실제 설치 및 Writer 효과 실행 미입증. P3 독립 A도 미완료. 이번 자체 운영 쓰기/변수/PC 요청 0, 관리 원장 갱신 및 CI 장애 근거 연결만 수행. P5/P6 실제 검증 미완료. 다음은 #4372 정규 CI 회복 및 승인된 두 호스트 설치·실행, Native A 독립 경로를 별도로 확인.

## 63. Writer B 최초 설치 소스 통합 및 Public CI 후속 실제 경로 검증 (2026-11-28 KST)

- main b2dead3c87f88b35f1a05de77d72f33e3a618a10에 #4372 병합 확인. 정확 PR HEAD d165feb49b2ee8da3b6fa11f5ef26ec35578d326의 Maintenance 46141990232 SUCCESS, Secret Scan 46141990127/C996 46141990121 FAILURE 보존. 사용자 승인 [#4135/7238358611](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7238358611)은 기존 4파일 단회 정책 설치/활성화에 한정되며 재승인 요구 금지. 실제 새 예약 ID db6a4814-d8ea-5343-9539-cf797835c231, 원본 소비 요청 재실행 금지. main docs/NATIVE_WRITER_B_4135_BOOTSTRAP.md의 prepare→두 호스트 독립 관리자 apply→finalize/remote readback→양쪽 proof install→activate→정확 신규 source PR 단회 CI 절차 확인. 실제 관리자 ACL/양 host 설치 및 변수 활성화 미검증, 현재 connector에서 독립 관리자 실행 불가. 준비 완료를 실제 Writer 실행으로 계산하지 않음.
- #4381 HEAD 17c141ebf06588b476f9f75a55f4c6440baa1fb5: [Secret Scan 46142060864](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46142060864) Job 140969947748 원본 Gitleaks PR commit-range PASS, Oxlint 변경 3파일 PASS. [C996 46142060925](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46142060925) Job 140969947844 SUCCESS, ZIZMOR_NO_CHANGED_WORKFLOWS (guard 정상, 실제 YAML scan 대상 없음). Maintenance 46142060903 Job 140969947754 SUCCESS, suite 221/221 및 255/255. 해당 HEAD는 #4372 통합 전이므로 통합 전체에 대한 새 CI라고 주장하지 않음. #4372 과거 실패는 최신 main 대비 구형 Windows-only scanner와 Public workflow의 계보 불일치. 과거 PASS 승격/재실행/guard 우회 금지.
- 실제 실패 Issue #4380 댓글 7238931073, #4382 댓글 7238931527, #4383 댓글 7238931922, #4375 댓글 7238932412에 원인/후속 검증 연결, 이슈 종결 담당 계약 보존. 신규 운영 변경/재실행 0. P0/P1/P2 3/7(42.9%), 무인 종단 1/3. 다음은 #4135 승인된 최초 설치의 정확한 두 호스트 관리자 실행 경로 및 Native A 별도 유효 범위 확보. Controller B 완료 증거를 그대로 유지.

## 64. Writer B 운영 PC 최초 정책 배치 증거 및 Public CI merge-tree 복구 (2026-11-28 KST)

- [#4135/7238937211](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7238937211)의 실제 운영 PC Owner 기록: UAC 확인 후 SCOPE_INSTALLED_VERIFIED, 원본 4파일 HEAD/config/CAS 일치, scope SHA256 df097365ebc641a551f6e0b233ad333662f4ae12b82a2180cfb97637656f5736, policy SHA256 03460ff9cc6effa88162bc4369f248a055f2346d9997a2535ee9bba9cbf44828, 관리자 소유 및 보호 ACL/Runner 쓰기 불가 재조회. 이 턴 자체 Windows 실측이 아닌 기존 Owner 증거 인수. 격리 host 최초 설치, 두 host proof, vars activation 미완료. 예약 UUID db6a4814-d8ea-5343-9539-cf797835c231 미사용 기록 보존. 준비 branch codex/writer-b-4135-prepared-source-20261128 / 55e40e183d5d85fa4897e6449f3c8a13161f9adf는 최종 활성화 확인 전 PR 생성 금지. 기존 #7238358611 승인 재요구 금지, Controller B 재설치 없음.
- #4384 main 7008170b6859b2b8c55faa6bbe3b1cc469858d45 병합 확인. 이전 stale head의 Windows scanner와 Public workflow mismatch를 GitHub 정확 PR merge-tree checkout 및 ordered parents/base/head 검증으로 정합화, 원래 Gitleaks base..head 보존. #4385 새 실패 46142396331 Job 140971013580, HEAD 6c79902d…의 실제 PUBLIC_CI_MERGE_TREE_MISMATCH 확인. 후속 정확 diff 6c79902d...23662b8e는 C996 fetch-depth: 2 한 줄만 변경하여 shallow parent 증거 확보. [C996 46142440324](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46142440324) Job 140971159360 원본 실제 zizmor audited 2 modified workflow/action files PASS, [Secret Scan 46142440376](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46142440376) Job 140971159671 SUCCESS. 기존 #4380의 Windows-only 거부 및 #4381 no-changed workflow 결과와 구분. #4385 댓글 7239043234에 원인·수정·실제 회귀 증거 연결. 기존 실패 보존, 자체 신규 PR/재실행/운영 변경 0.
- P0/P1/P2 3/7(42.9%), P4 실설치 부분 진전, 무인 종단 1/3. 다음: 격리 host 독립 관리자 승인 범위의 실제 설치→양 host proof→vars readback→기존 준비 source PR 단회 개설 및 Writer 결과 readback. Native A는 별도 독립 효과/경로 확인. 현재 연결 도구의 관리자 실행 제약을 기존 승인 부재로 혼동하지 않는다.

## 65. Writer B 최초 정책의 control SHA / 영수증 게시 구조 불일치 (2026-11-28 KST)

- 현재 main 7008170b6859b2b8c55faa6bbe3b1cc469858d45, 기존 준비 source 55e40e183d5d85fa4897e6449f3c8a13161f9adf 고정. main 대비 ahead 1 behind 3, 변경 1파일. source/Publisher/Receiver workflows, adapter, native-policy-install, package tool 6/6 blobs 일치. 기존 source HEAD 및 이미 설치된 policy를 변경하지 않음.
- 실제 code 조건: tools/native-writer-b-policy-package.mjs prepare에서 current main controlHead를 읽어 request-preview의 nativeWriterBControlSha/policyRevision 고정. finalize에서 신규 results/native-policy-*.json을 main에 create-only PUT하므로 정상 영수증 발행만으로도 main SHA 변경. ci-approved-writer-b-once.yml은 현재 dispatch github.sha checkout, writer-b/contract.mjs authorizeWriterBNative는 env.GITHUB_SHA===controlHead===p.nativeWriterBControlSha 요구. 그러므로 준비 이후 필수 영수증 게시와 같은 main commit을 요구하는 실행 계약이 구조적으로 양립하지 않음. 실제 #4135 dispatch 실패나 claim 소비 관측은 없으며, 현재 설치된 정책 원문의 control pin은 현장 보호 readback 필요.
- [#4135/7239096403](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7239096403) 정확 코드 경로 및 원인 연결. 다음은 독립 신뢰 정책의 검토 실행 source와 dispatch origin SHA를 분리하되 실행 전체 closure와 workflow blob/CI/receipt를 엄격 검증하는 정규 소스/설치 전환. 비교 제거, 최신 main 무조건 신뢰, 기존 scope 임의 overwrite 금지. 별도 담당이 실제 설치 중이므로 준비 branch와 운영 파일 직접 수정하지 않음. 활성화 및 예약 source PR 최초 개설 전에 해결 필요.
- [#4135/7239095539](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7239095539) 새 실제 격리 host 차단: PowerShell Effective Restricted, installer 미도달. 사용자는 이번 프로세스만 RemoteSigned 한시 적용 승인, R3 launcher와 UAC child에만 적용, 기존 installer/scope hashes 불변. 실제 격리 PC 재실행 성공 증거 없음. 이 승인/환경 장애와 위 source 계약 불일치는 독립 원인. 기존 operating host SCOPE_INSTALLED_VERIFIED 및 예약 UUID 유지.
- Native A workflow sender/receiver는 여전히 Private-only, Public exact candidate read-only. Writer의 기존 별도 승인 및 최초 정책 설치 계약을 A에 확대하지 않는다. P0/P1/P2 3/7(42.9%), 운영 종단 1/3. 자체 실제 운영 쓰기/변수/PC 요청/신규 source PR 0.

## 66. Writer B dispatch origin / immutable execution checkout 분리 후보 구현 (2026-11-28 KST)

- 기존 두 호스트 최초 정책 설치 증거: [#4135/7239237144](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7239237144), [7239238038](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7239238038). 사용자 제공 격리 JSON 및 운영 PC 기록의 scope/policy hashes 2/2 일치; 원본 패키지 독립 hash 검산은 담당 원본 기록 기준. 실제 installed policy pin b2dead3c87f88b35f1a05de77d72f33e3a618a10, sourceHead 55e40e18. 격리 원본 bytes/live readback 미확보, proof 미설치, 예약 ID 미발행. 최초 설치 반복 금지.
- 제65절 구조 결함 대응으로 별도 branch codex/pc-automation-process-improvement-20261119-writer-pinned-control-20261128, [Draft #4387](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4387) 생성. Public Writer 신규 명시 모드 PINNED_CHECKOUT_V1: 실제 event/main origin과 기존 receiver workflow hash 인증 유지, trusted scope의 정확 승인 control SHA를 resolve, 공식 checkout으로 별도 reviewed tree, actual workspace/main HEAD와 approved runtime HEAD/root/clean tracked tree 및 adapter SHA 각각 재확인. 기존 manifest bytes, Controller host SHA, CAS/lease/backup/rollback/claim 유지. Private/legacy 기존 HEAD equality 보존. Workflow 권한/실제 운영 활성화 변경 없음.
- 최초 HEAD 8d6b95a5a6fdf4a3bfbca4cebfec0e418f1c0c1a, Secret 46144765333 SUCCESS (Gitleaks PASS, Oxlint 5 files PASS), C996 46144765294 SUCCESS (Zizmor 1 file 실제 PASS), Maintenance 46144765339 SUCCESS (221/221 및 272 PASS/1 Windows SKIP/0 FAIL, 신규 ok189~190). 추가 legacy guard 보존 및 TEMP 내 실제 Git fixture(영수증 게시 전후 SHA 분리, 부모 repo 오인 거부, 정확 pin 정상, tracked drift 거부) 작성. 최종 HEAD fc182f9200edb3ba6c9ad9e92b793ec607b8075f, 6파일 +165/-12. 새 HEAD CI 최초 조회 미등록; 초기 HEAD 성공을 최종 증거로 사용하지 않음.
- 기존 설치된 policy와 신규 receiver workflow/adapter/mode hash가 달라 보호된 정확 전환 절차가 필요. 실제 두 호스트 이미 설치된 scope를 임의 변경/삭제/재설치하지 않으며, 전환 및 최종 CI 확인 전 Draft 유지, 활성화/준비 PR 개설/Writer 발행 금지. 기존 #7238358611 동일 효과 승인 유지. P0/P1/P2 3/7(42.9%), 무인 종단 1/3. 자체 실제 운영 변경 0.

- 최종 HEAD fc182f9200edb3ba6c9ad9e92b793ec607b8075f 실제 CI 결과 회수: [Secret 46144949218](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46144949218) Job 140978820259 SUCCESS, [C996 46144949262](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46144949262) Job 140978820437 SUCCESS, [Maintenance 46144949224](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46144949224) Job 140978820370 SUCCESS. 원본 Native suite 274개, 273 PASS/1 Windows SKIP/0 FAIL, maintenance suite 221/221 PASS; 신규 ok189~191 모두 PASS, 실제 TEMP Git checkout fixture 실행. 운영 Windows 적용 증거 아님. Draft 유지 및 양 host 보호 전환 선행.

## 67. #4387 기존 미활성 scope 정확 전환 구현 및 최신 main 병합 (2026-11-28 KST)

- #4135 두 최초 scope 설치 보고, 이전 scope/policy/source pins 및 기존 예약 UUID 그대로 유지. 신규 실행 모드의 변경 허용 필드(정확 control SHA/revision, adapter hash, receiver blob, PINNED_CHECKOUT_V1)만 허용하는 pure preimage/transition verifier, 기존 Owner package prepare-transition, 독립 관리자 installer의 정확 기존 scope/ACL/관측/claim 확인·원본 보호 backup·새 stage rename·실패 시 목적 경로 부재와 원본 ACL/hash 일치 조건의 복구, 양 host backup 증명·finalize/activate에서 source event 미시작 및 main ancestry/receiver/adapter pin 재검증 연결. 기존 활성화 flag false→true는 정확 Writer B 3개만 허용, 다른 root 변수 drift 거부. 기존 승인/4파일/Task/Controller 변경 없음. 실제 Windows 실행 또는 ACL/rename 성공 미입증. 최초 설치를 반복하지 않음.
- 초기 편집의 PowerShell JS replacement expansion 오류(1356줄)를 원본 기반 literal replacement로 정정(333줄, 원본 232줄); 해당 중간 HEAD는 통합하지 않음. exact HEAD 2bb179478ebbb13c18975579f33730fb79c45bf2, 10파일 +438/-27. [Maintenance 46146041156](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46146041156) Job 140982219070 SUCCESS: 221/221, Native 277개 중 276 PASS/1 Windows-only SKIP, 신규 ok89~91. Source-only 검증이며 Windows 관리자 전환 검증 아님.
- Secret 46146041175/C996 46146041166 실제 PUBLIC_CI_MERGE_TREE_MISMATCH 실패. 원본 run PR base 7008170b…와 GitHub checkout merge commit 33f0bdfc…의 실제 첫 parent b251fcd1… 불일치 확인. main의 별도 작업 7 commits/9파일과 우리 10파일 disjoint. exact GitHub merge tree 2b310d32… 대비 main 변경 10파일 및 branch 원본 10/10 blob 일치. 기존 전용 작업 branch에 normal two-parent merge (head 2bb17947…, main b251fcd1…) 후 non-force CAS update 성공, 최종 HEAD 2e35a38d3b8f8dd5ce6d15f84ce3d25dbf107315. [Secret 46146255354](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46146255354), [Maintenance 46146255418](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46146255418), [C996 46146255401](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46146255401) 최초 조회 in_progress. 기존 실패 보존, guard 완화 없음.
- Draft 유지, 기존 준비 source PR 개설/finalize/activate/Writer dispatch 없음. 다음 정확 HEAD CI 회수, 실제 Owner Windows 전환 가능성 및 기존 보호 root/old backup 검증, 승인 범위의 정규 적용. P0/P1/P2 3/7(42.9%), 운영 종단 1/3, 자체 운영 변경 0.
- 최종 HEAD 2e35a38d3b8f8dd5ce6d15f84ce3d25dbf107315 후속 CI 회수: Maintenance 46146255418 Job 140982861371 SUCCESS, Secret 46146255354 Job 140982861211 SUCCESS (Gitleaks/Oxlint 각 step SUCCESS), C996 46146255401 Job 140982861510 SUCCESS (Audit step SUCCESS). Private source jobs SKIPPED. 실제 Windows 전환 미실행, Draft 유지.

## 68. #4387 post-swap 실패 복구 경계 보완 (2026-11-28 KST)

- [#4135/7239441176](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7239441176) 독립 검토의 구체적 결함 수용: 이전 2e35a38d…에서 old root→backup/new stage→root 성공 후 ACL/readback/observation/output 실패는 기존 복구 catch 범위 밖. 기존 승인·두 host 최초 설치·예약 ID는 유지.
- 기존 PS installer에서 새 scope와 관측 파일을 첫 rename 이전 staging에 함께 생성, 각 파일/ACL/hash 검증. 원본 정확 CAS 검증 재사용 및 보호된 intent(원래/새 hash, 경로) create-only 기록. 교체 후 새 root, 원본 backup 검증, 결과 쓰기·readback을 하나의 catch 범위에 포함. 실패 시 원본 backup 정확 정책/관측/ACL 확인 및 현재 새 root의 정확 상태가 확인된 경우만 failed 경로로 보존 후 old root 복구·재조회. 새 root 부재인 rename 실패도 복구 대상. 불일치/불명은 RECOVERY_REQUIRED_STOP, 확인된 복구는 RESTORED_STOP, 자동 삭제/재실행 없음. 강제 종료는 catch가 실행되지 않으므로 intent 기반 독립 현장 상태 판별 필요. 실제 Windows 복구 성공을 주장하지 않음.
- [#4387](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4387) exact HEAD 5992018a4cf4e08af69e1559ffe5d216f3c93d8b. 새 PS blob a47bf07c97130e6c935263cdc0f91551d069f228 (373줄), 신규 source order regression 및 단일 param/strict 검사. [Maintenance 46146693204](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46146693204) Job 140984205934 SUCCESS: maintenance 221/221, Native 278개 277 PASS/1 SKIP, 신규 ok92 PASS. [Secret 46146693274](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46146693274) Job 140984221452 SUCCESS, [C996 46146693266](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46146693266) Job 140984203807 SUCCESS. 실제 Windows PowerShell 5.1 parser 및 관리자 TEMP 실패 주입/rollback 검증은 미실시. #4396 별도 검토/시험 branch 보호.
- 다음은 정확 최종 source의 Windows parser 및 독립 관리자 격리 시험으로 rollback/강제중단 상태 확인, 정규 병합 후 승인된 scope 전환. 이전 자동화 실패를 운영 실패로 보지 않고 신규 정책/Proof/변수/Writer 실제 실행 없음. P0/P1/P2 3/7(42.9%), 무인 종단 1/3, Draft 유지, 준비 source PR 개설 금지.

## 69. #4387 stale success output 및 claim 변동 시 자동 복구 금지 (2026-11-28 KST)

- [#4135/7239548546](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7239548546)의 실제 source 경계 수용. 5992018a…는 성공 JSON 생성 후 readback 실패에서 root 원복 가능, 원래 성공 JSON 잔존으로 finalize가 오인할 위험. 실제 발생 증거 없음. #4411은 담당자 CLOSED/NOT MERGED로 확인, 경쟁 구현 병합하지 않음.
- 정본 #4387에서 기존 preimage/new scope 검증을 그대로 재사용하는 Restore-VerifiedTransitionPreimage 및 Verify-TransitionClaimAbsent 함수. 외부 output이 이미 존재하면 복구 금지. 기존 Controller pin/Writer claim 또는 격리 receipt root ACL/publisher claim을 재검증, old/new protected root 검증, 결과/claim을 rename 직전 다시 확인. 안전할 때만 failed root 보존 및 old restore, 불명은 RECOVERY_REQUIRED_STOP. 기존 protected intent 및 승인/예약 ID 유지. Windows TEMP fixture 추가: 실제 helper의 rename, 출력 존재/claim 거부/안전 복구; ACL/byte/claim 검사 자체는 fixture port로 대체하며 실제 호스트 보안 증거 아님. Windows 5.1 parser 검사 포함, 실제 실행 미확보.
- 9dfbc9cb7e9335cca9386cf42f7600d67a592573의 C996 46147064160 실제 PUBLIC_CI_MERGE_TREE_MISMATCH. event PR base b251fcd1…와 actual merge commit e8197620… parents ff968e39…/9dfbc9cb… 불일치. main의 다른 담당 6파일 변경 보존, GitHub merge tree 54e03229… 기준 main 대비 우리 10파일 및 exact 10/10 blobs 확인, 정상 two-parent merge/fast-forward CAS 성공. 최종 HEAD 51c0bc512c6167f6f09843ce806ebd71f0521c3d, base ff968e396bc5994e04d5a4b637702b5d32811e14. Source 46147144949, Secret 46147144818, C996 46147144855 최초 조회 RUNNING. Guard 완화/과거 실패 덮어쓰기 없음.
- 기존 두 최초 scope/승인/미발행 UUID 유지, Draft. P0/P1/P2 3/7(42.9%), 무인 종단 1/3. 실제 운영 변경 0. 다음 정확 HEAD CI 및 기존 Owner Windows parser/TEMP 검증, 보호형 전환. #4396 별도 branch 변경 없음.
- 최종 HEAD 51c0bc512c6167f6f09843ce806ebd71f0521c3d CI 3/3 SUCCESS: Source 46147144949 Job 140985589387, maintenance 221/221, Native 279개 277 PASS/2 Windows-only SKIP/0 FAIL, 새 source guard ok92 PASS, 실제 Windows parser/TEMP rollback fixture ok93 SKIP. Secret 46147144818 SUCCESS, C996 46147144855 SUCCESS. 운영 Windows 결과 미확보, Draft 유지.

## 70. 실제 Windows 검증 인수 및 전환 lease/중단 복구/정확 reviewed pin 보완 (2026-11-28 KST)

- [#4135/7239602460](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7239602460) Codex 실제 Windows 증거 인수: 정확 이전 51c0bc51… PS 5.1 parser 0 errors, tests/ci-native-policy-install.test.mjs 21/21 PASS/0 SKIP, 운영 PC old scope/policy 및 Controller pin 일치, 4파일 CAS 4/4, 예약 Writer claim 부재, Native vars 5 미등록, 준비 CI 0. 격리 host 현재 CAS 미실측. fixture는 mock verifier이며 live ACL/전체 전환 증명 아님. 해당 source 변경 후 신규 HEAD Windows 성공으로 소급하지 않음.
- 실제 Codex 차단 3건 대응: #4387의 기존 Owner installer에 호스트별 Global mutex(Administrator/SYSTEM ACL 정확 확인, WaitOne(0), finally release, abandoned fail closed) 연결, 일반 설치/Proof/복구 직렬화. 기존 C 독립 관리자 계약 유지. 명시 RecoverIntent 모드로 exact 보호 intent 경로/host/request/output/old-new/observation hash 및 검증된 root/backup/stage/failed 상태를 읽어 원본 복원 또는 old root 그대로 검증. 출력 잔존/불명/claim 변화/활성 변수는 STOP. 새 실행이나 자동 재시도 아님. 기존 intent 있으면 일반 전환 중단, 정상 복구도 새 설치 성공으로 보고하지 않음. 기존 Owner gh 인증으로 전환·원복 시 Writer 전용 flag false/absent 조회. prepare-transition은 #4387의 실제 merged commit SHA 명시 및 clean checkout, main ancestry/receiver pin 확인; 움직이는 main을 runtime pin으로 자동 선택하지 않음.
- 새 Windows TEMP fixture: 이전/첫 rename 이후/두 번째 rename 이후/결과 잔존/intent drift 5상태, 실제 directory rename 및 보존(검증 ports mock), 별도 elevated synthetic mutex 실제 ACL/경합 시험. 현재 새 코드의 실제 Windows parser/fixture/ACL 검증은 아직 회수되지 않음. 기존 #4396 별도 branch 보존.
- 20939afbe7a4019f529cafb73055718a6e928194 C996 46147894019 Job 140987845385 실제 PUBLIC_CI_MERGE_TREE_MISMATCH: event base ff968e39… vs merge a72fbdb9… parent e8d38d16… (head 20939afb…). main 대비 10파일, 정확 변경 blobs 10/10 일치 확인 후 non-force CAS two-parent merge. 최종 HEAD 7d30a968efa2672355cbf5fd4067cbef6d16d7ba, base e8d38d16ddd5322fef1e5b7672a81a5384a91c15. 신규 C996 46147968035, Source 46147968036 최초 조회 RUNNING, Secret 미등록. 이전 실패 보존, 검사 완화 없음.
- Draft 유지, 운영 쓰기/최초 설치 재실행/Proof/vars/준비 PR/예약 발행 0. P0/P1/P2 3/7(42.9%), 무인 종단 1/3. 다음 정확 HEAD CI와 실제 Windows 독립 Owner parser 및 새 recovery/lease fixtures 회수 후 정규 병합·전환. 기존 승인/두 PC 최초 scope/예약 UUID 그대로.
- 최종 HEAD 7d30a968efa2672355cbf5fd4067cbef6d16d7ba CI 3/3 SUCCESS: Source 46147968036 Job 140988075078 (221/221 maintenance, Native 282개 278 PASS/4 Windows SKIP/0 FAIL, 신규 ok94 PASS, 실제 Windows ok95/96 SKIP), Secret 46147968247 Job 140988075696 SUCCESS, C996 46147968035 Job 140988075071 SUCCESS. 새 Windows 결과 미확보, 실제 운영 변경 0, Draft 유지.

## 71. #4387 source integration / 정확 실행 pin 확정 (2026-11-28 KST)

- #4387 실제 MERGED, HEAD 7d30a968efa2672355cbf5fd4067cbef6d16d7ba → merge 8c198b3e47e0f8607f080a186560991fbfd71152, compare files=[] 및 당시 main identical. 원본 #4135/7239786491, 7239792548. 검토 CI 3/3 및 두 리뷰 해결. 동시 담당자의 병합을 인수, 중복 적용 없음. Windows 실제 호스트 전환 및 활성화 미완료.


## 72. Writer B Windows hosted 실제 검증 인수 및 Native A 후보-실행기 좌석 계약 일치 (2026-11-28 KST)

- [#4135/7239839289](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7239839289) 동시 담당 원본의 [Windows hosted Run 46148784748](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46148784748) PS 5.1 Parser 0 / policy 24/24 PASS, FAIL/SKIP 0, TEMP intent / elevated synthetic mutex PASS를 인수. Installer blob 동일 4/4. Windows fixture 실패 원인 checkout LF→CRLF 17건, TEMP 8.3 alias 차이 1건은 hosted checkout 설정 및 fixture realpath 정규화로 해결. #4448 MERGED 60f4770b9382bf248ca157a3a6d0968812b47eea, 시험 1파일만 수정. #4444 CLOSED/NOT MERGED. 실제 운영/격리 호스트 보호 ACL/CAS/전체 전환과 별개. 기존 #4387 merge pin 8c198b3e47e0f8607f080a186560991fbfd71152 유지. 다음 Owner 정규 prepare-transition 및 두 host apply, proof/vars, 예약 Writer 단회 실행.
- 독립 P3: 기존 일반 Public A #4266/#4267 실행 PASS는 유지하되 CI→Native A 발행 종단으로 중복 계산 금지. 최신 main의 ci-native-auto-publish/ci-approved-a-once 및 native-visibility는 Public A 실행을 허용하지 않음. #4327의 source-only 후보는 positive fixture에 seats가 없는데 CANDIDATE_ONLY를 기대, 실제 inspectNativeAExecution은 positive integer seat count 없이 READY 불가. 기존 실행계약과 동일한 후보 범위 검증 한 줄 및 완전 재-attest된 missing/zero/negative/fractional/string 5 회귀 추가. [Draft #4453](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4453) HEAD ff1d1f4248f462158042a6c2b9e6b8eeab239114, 2파일 +22/-1. Source 46148996657, C996 46148996587, Secret 46148996596 최초 관측 in_progress. 운영 adapter/Workflow/권한/정책/변수/PC 변경 및 request 발행 0. Public A 독립 승인 정책과 자동 발행 계약은 미완료; 이번 수정은 후보 증거의 정확성만 개선.
- P0/P1/P2 3/7(42.9%), 실제 무인 종단 1/3. 다음 정확 #4453 CI 회수 및 필요한 소스 통합, 기존 승인된 #4135 실제 Owner 전환 결과 회수. 최초 정책 재설치, 예약 source PR 조기 개설 금지.
- Native A seat parity CI 3/3 SUCCESS: [Source 46148996657](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46148996657) job 140991191522 실제 로그 ok263~267 5/5 PASS, Native suite 287개 283 PASS/0 FAIL/4 Windows SKIP. Secret 46148996596, C996 46148996587 SUCCESS. PR #4453 Draft, main에 동시 작업 4파일 진전 확인, 소스 병합은 최신 통합 tree 확인 후. 운영 effect 0. 기존 #4135 Windows hosted 24/24 성공은 그대로 보존.

## 73. Native A 후보 좌석 계약 정규 통합 및 Writer B 실제 실행 경계 (2026-11-28 KST)

- #4453 기존 HEAD ff1d1f4248f462158042a6c2b9e6b8eeab239114 대비 최신 main bf5b1ec807d5e02385545ee0682147b06e91e57a의 독립 변경 4파일 disjoint 확인. 기존 두 변경 blob을 보존한 정상 two-parent merge 후 CAS non-force branch update, HEAD 21677c2eb7b5108af6ad22ede9520dd4a97cec85. 최신 base 대비 정확 2파일. [Source 46149340797](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46149340797) job 140992290705 원본 ok263~267 5/5 PASS, Native 287개 283 PASS/0 FAIL/4 Windows SKIP. Secret 46149340770 및 C996 46149340750 SUCCESS. 최신 base 일치 확인→Ready→expected HEAD CAS merge 성공. [#4453](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4453) actual merge 6492a70ff0697e1fad0eecb7e0c583414797ceae, PR readback merged=true 및 비교 files=[] 확인. 후보 검증 수정이며 Public Native A 실행 활성화/종단 성공은 아님.
- #4287 사용자 승인 #7227602587은 기존 Public issue A의 정확 두 Controller SHA와 파일 해시 admission 변경 범위임을 확인. Native CI bot 자동 발행이나 Public native receiver 권한으로 확대하지 않음. #4327 candidate-only 계약 유지. Native A의 별도 독립 정책/자동발행 승인 및 실제 종단 미완료.
- #4135 최신 #7239882256에 Owner checkout LF/CRLF 사전 주의점이 이미 등록됨. 실제 Windows hosted job 140990545466의 Parser/격리 TEMP/mutex 시험 steps SUCCESS 확인, 운영 호스트 전환·proof/vars 신규 증거 없음. #4387 기존 고정 merge pin 및 예약 UUID 보존. 다른 담당자 변경이나 실제 Owner 작업을 중복 수행하지 않음.
- P0/P1/P2 3/7(42.9%), 실제 무인 종단 1/3. 이번 자체 운영 정책/변수/PC 요청/예약 발행 0. 다음 기존 승인 #4135 Owner prepare-transition 및 양 호스트 실제 apply→proof→activate 증거 확보 후 예약 source PR 1회. Native A는 기존 후보·인증 계약을 기반으로 정확 별도 효과 범위를 확인. 동일 진단 반복 금지.

## 74. Native A 첫 CI 이전 정확 정책 후보 준비 및 소스 통합 (2026-11-28 KST)

- 기존 P3 경계: #4327 candidate는 설치 proof와 실제 완료 Run이 확보된 후 검증하며, 첫 CI 이전 정확 정책을 준비하는 A 전용 preview가 없어 기존 ci-approval/request-preview.mjs를 확장. 실제 설치 Controller 15c109dc...의 Git config/operations.json blob f159ec1061f580228041cb5d59a85e1fc409a1f4에서 seats=6, mutationsEnabled=false, core-status/runner-smoke A/light 확인(현장 신규 실측 아님). 기존 validateRequest, source workflow blob verifier 재사용; 입력 request bytes/미소진 상태, 설치 config SHA/immutable source+receiver+adapter 바이트 결합. 신규 자동 권한·승인·설치 proof·dispatch 없음. 독립 승인/검토 전 transport 변경 금지, Private-only operational barrier 보존. 후보는 PUBLIC_NATIVE_A_POLICY_PREVIEW_ONLY.
- [#4458](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4458) HEAD 6f82b5c22df7701e44f72875d2f5abcd4312093a, base b5557bef1d6a65622df60149ed2dac069db8e58b, 정확 3파일. [Source 46149938097](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46149938097) job 140994173985 실제 로그 ok135~148 14/14 PASS, maintenance 235/235 PASS, Native 283 PASS/0 FAIL/4 SKIP. Secret 46149938104, C996 46149938136 SUCCESS. base unchanged→Ready→expected HEAD merge, actual merge 473e3544d8e08bb94233dbeef003ef5ce8915835. PR merged=true, compare HEAD vs merge files=[] 확인. 운영 Workflow/권한/설치/변수 변경 0.
- #4135 마지막 기록 #7239882256에 추가 실제 운영 전환/Proof/activation 결과 없음. Windows hosted 24/24 및 #4387 fixed merge pin 8c198b3e... 유지. 독립 Windows Owner 접근 불가로 이번 전환 미수행. 기존 예약 UUID/준비 source PR 보존, 운영·예약 요청 발행 0. 동일 진단 반복 또는 새 Gate 금지.
- P0/P1/P2 3/7(42.9%), 실제 무인 종단 1/3. 다음 Writer B 기존 승인 실제 전환/증명/변수 readback 후 단회 실행, Native A 독립 정책에 해당할 정확 미소진 효과 및 승인 범위 확인 후 기존 publisher/receiver에 Public 전용 경로 연결. 본 source preview는 운영 성공이 아님.

## 75. Native A 기존 결과 재사용과 신규 실행 증거 구분 (2026-11-28 KST)

- #4135 신규 양호스트 운영 전환/Proof/변수 영수증 없음. #4387 immutable merge 및 hosted Windows 24/24 보존. Writer 예약 source/request 발행 없음. 현재 main 473e3544... 기준 #4458 병합 확인.
- 실제 설치 Controller source 15c109dcc2e64a9d2d443f50efc7fe4ce06ff807의 controller/engine.mjs L42, L51 비교: 기존 request ledger 재사용 시 새 workspace jobId와 이전 status/actualExecutionSha/protectedStateUnchanged를 반환, reused=true, reuseCode=DUPLICATE_REUSED_NO_EXECUTION. Native A runNativeAReadOnly는 이전 PASS를 새 PASS로 내보낼 수 있었음. 이는 소스에서 확인한 결함이며 실제 Native A 운영 오판 증거는 없음. 설치기/Native A의 controllerFiles 경로 규칙은 일치(불필요 수정 없음).
- [Draft #4459](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4459), HEAD 41b757e52ddea5f649e25e3ff8723f01111367bc, 정확 2파일. reused PASS는 BLOCKED/CI_NATIVE_A_PRIOR_PASS_REUSED_NO_NEW_EXECUTION, reused/ priorStatus 보존 및 과거 SHA/보호 상태를 신규 실측처럼 출력하지 않음. 기존 FAIL/BLOCKED/STATE_UNKNOWN 재사용 상태 유지. engine throw는 STATE_UNKNOWN으로 구분. 기존 engine/원장/claim 그대로, 운영 재실행 없음. 새 adapter hash는 향후 정확 Native A 독립 정책 후보 준비에 반영할 대상이며 설치된 정책을 임의 repin하지 않음. 기존 Private-only admission/Workflow/권한 불변. 4개 재사용 회귀 + 예외 상태 assertion; Source 46150681882, Secret 46150681745, C996 46150681836 최초 관측 in_progress.
- P0/P1/P2 3/7(42.9%), 실제 무인 종단 1/3. 새 PC 요청/운영 정책/변수 변경 0. 다음 정확 HEAD CI 회수/검토/병합 및 Native A 독립 Public transport 계약의 승인 범위 확인. #4135 기존 Owner 전환 실제 결과 이후 예약 source PR 단회 개설. 동일 운영 진단 반복 금지.
- 최종 #4459 CI 3/3 SUCCESS: Source 46150681882 job 140996445561 원본 로그 신규 재사용 4/4 PASS, 예외 상태 assertion PASS, Native suite 291 tests / 287 PASS / 0 FAIL / 4 Windows SKIP. Secret 46150681745, C996 46150681836 SUCCESS. 최신 base unchanged→Ready→expected HEAD merge 성공. actual merge 87ecaf615d03646dec2552021f416af66d2a71c8, 검토 HEAD와 merge 소스 diff 0파일, PR merged=true 확인. 운영 활성화/정책/요청 없음.

## 76. Writer B 실제 운영 PC 전환 성공 및 Native A immutable source 연결 (2026-11-28 KST)

- #4135 신규 실제 증거: [#7240120572](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240120572) 운영 PC package prepared, [#7240143903](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240143903) 운영 PC SCOPE_INSTALLED_VERIFIED, 관측 2026-11-28T13:42:47.2811394Z, ACL/independent operator/backup/claim 부재 true, scope 270193a4fd8b5ccd244bcd664cf3d5f2b4bdbba3a2008554b1ec213041f27e41, policy d16e0d0d80607afc3d899994fea0a8f8833c6a5c4b90989ffefdaa2d047841ec, 이전 scope df097365... 일치. 실제 사용자 화면을 받은 담당자의 원장 기록 계승(이 대화에서 직접 PC 원본을 읽은 것은 아님). 운영 PC 전환 재실행 금지.
- 격리 PC의 최초 실행 정책 Restricted 차단 #7240225785, process RemoteSigned 한정 사용자 승인 #7240256058, 사전 Get-FileHash 접근 거부 #7240277011. 최신 [#7240329156](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240329156) 관리자 ADMIN=True 및 기존 scope 정확 해시 일치로 접근 장애 해소, 다운로드된 PS1 서명 부재로 실행 전 차단. 현재 격리 PC 전환 미실행. 담당자가 기존 승인된 정확 Git checkout/원본 검증 경로를 수행하며 중복 지시/실행하지 않음. ACL/소유권/파일 출처 표시/영구 ExecutionPolicy 변경·Bypass 금지. 해당 경로도 정책 거부 시 STOP. 기존 #4387 pin/예약 UUID 그대로. Proof/vars/final Writer request는 미실행.
- Native A 후보 현재 코드가 독립 정책/설치 receipt를 검증하지만 A에서 설치 Controller config와 adapter/policy revision receiver 바이트의 immutable read가 빠져 있음(Writer에서는 이미 검증). 기존 getControlFile 공통 reader 재사용. [Draft #4460](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4460) HEAD 0538967b6c881987601959559a12cbe7c806c5af, 2파일, 4개 부정 회귀; A config at installedControllerSha, adapter+receiver at policyRevision, Writer 기존 revision/경계 보존. 후보 검증만, Private-only A admission/Workflow/권한/설치/운영 변경 0. Source 46152461206, Secret 46152461190 진행 중, C996 46152461240 SUCCESS 최초 확인.
- P0/P1/P2 3/7(42.9%) 유지, 운영 무인 종단 1/3. Writer B 양호스트 전환 세부 1/2, 실제 Writer 설치 완료로 세지 않음. 다음 격리 PC 전환 증거 후 finalize/proof/activate 및 정확 예약 source PR 1회. Native A는 정확 HEAD CI 결과 회수 후 통합, 별도 Public transport/독립 실행 정책 승인 미확인. 승인 효과 범위 확대 금지.
- 최종 #4460 exact HEAD CI 3/3 SUCCESS: Source 46152461206 job 141001840407 원본 ok266~269 4/4 PASS, Native 295 tests / 291 PASS / 0 FAIL / 4 Windows SKIP. Secret 46152461190, C996 46152461240 SUCCESS. 최신 base unchanged→Ready→expected HEAD merge 성공; actual merge 6a1dd53bb816dcbb2d75f0254acbf1abc17d413c; 검토 HEAD와 merge diff 0파일, PR merged=true. 실제 A transport 활성화나 Writer 설치 완료 아님.
- 추가 최신 운영 진전: [#7240358586](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240358586) 사용자 제출 격리 PC 실제 화면의 정규 전환 SCOPE_INSTALLED_VERIFIED, ACL/독립 관리자/backup/claim 부재 true, 동일 scope/policy/previousScope SHA 일치, process RemoteSigned 종료 후 Restricted 복귀. 양 호스트 전환 2/2 완료(담당자 원장 증거 계승). 앞의 격리 접근/서명 차단 상태 해소. 원본 DESKTOP-N62L0NG.json 전달→기존 두 원본 보고서 finalize→Proof/변수 readback→예약 Writer source PR 순서만 남음. 화면을 원본 JSON으로 재생성하지 않고 재전환하지 않는다. 실제 Writer 효과 아직 미실행, P4 미완료; 전체 3/7 및 운영 1/3 유지.

## 77. Writer 실제 원본 회수 계승 / Native A 정확 남은 권한 효과 (2026-11-28 KST)

- #4135 [#7240400632](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240400632) 담당자 원격 Git tree main 6a1dd53b... / results tree 13b495bdbdc9ab4ae03c16e17f5cc5ad74efdc12 전량 4008 entries, truncated=false, native-policy receipt 0. 이는 해당 Git revision의 원격 관측이며 로컬 finalize 미실행을 단독 증명하지 않는다.
- [#7240404963](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240404963) 실제 사용자 첨부 원본 PC.json SHA256 40ffc0f30f64c29cf75823730ff2abe79bcabefb99f45ed92a0182625104e2d7, DESKTOP-N62L0NG.json SHA256 1bba2a96375bbcce04513f476560568de9b321dae91ad47c144659023d50af10, 양 host/status/ACL/operator/claim/backup/old/new scope/policy 일치, 전달 4/4 바이트 일치. 담당자 원장 계승이며 본 대화에서 로컬 JSON 직접 접근하지 않았다. 이미 완료된 전환/패키지 재실행 금지. 기존 Owner 환경이 원본을 보유하고 정규 finalize/Proof/activate 진행할 단계; 이번 대화의 GitHub 권한으로 독립 Windows 작업을 중복 수행하지 않는다. 준비 source branch PR 없음, 예약 요청 미발행 유지.
- P3 실제 코드 연결 잔여 조건: publisher workflow A job과 receiver workflow 모두 private==true; native-visibility.mjs public 분기 Writer만; native-publisher-entry.mjs 및 native-receiver-observe.mjs 역시 Writer 전용 opt-in; native-policy-install.mjs 독립 Owner 설치 계약은 정확 #4135 Writer 효과 고정. A 기존 legacy proof 발행은 maintenance-contract.mjs L783~793 및 maintenance-agent.mjs attachApprovedNativeBReceipt에서 별도 Owner 승인 selective Controller B 및 nativePolicySha256를 요구함. #4356 완료 Controller B receipt나 #4357 postcheck, #4287 일반 Public A pin 승인으로 대체 불가. 현재 독립 Public A 운영 효과 명시 승인 미확인. 이미 완료된 Controller B를 단순 A proof 생산 때문에 다시 설치하지 않는다.
- **P3 좁은 권한 제안 (아직 승인/활성화 아님):** 정확히 하나의 새 고유 요청으로 기존 core-status A/light만, first-attempt 같은 repo의 승인된 Public source CI→기존 격리 publisher→Bot 독립 인증 및 기존 정규 수신기→기존 A engine→sanitized JSON/TXT. 검토된 exact source/receiver/adapter/설치 config pins, 독립 보호된 A 정책/Proof 양 호스트, A 전용 명시 opt-in, durable claim 및 재발행 금지, 원본 결과 readback. Controller/Writer/DB/provider/D1/Task/DNS/기타 A 작업·임의 명령·일반 owner-only admission 완화 없음. 기존 공통 native 정책·receipt/발행/수신/engine 재사용을 우선; 별도 A 정책 전환을 기존 Writer 정책 파일이나 권한과 혼용하지 않음. 새 Public self-hosted 허용/정책 설치 효과는 승인 후 정확 source 계약을 작성/시험/검토하여 적용한다. 현 시점 source/Workflow/권한/PC/변수/요청 변경 0.
- P0/P1/P2 3/7(42.9%), 실제 무인 종단 1/3 유지. Writer B 원본 회수 2/2 완료 진전. 다음 기존 #4135 finalize receipt/proof/activate 실제 결과 이후 준비 PR 단회 개설; 별도 P3 승인 범위 확보 후 최소 실제 transport 연결. 무의미한 후보 PR 또는 동일 원격 트리 재검사 반복 금지.

## 78. Writer B 실제 finalize/양 호스트 Proof 설치 완료 계승 (2026-11-28 KST)

- [#7240452196](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240452196) 실제 finalize 성공, proof 원본 SHA256 cb6b081441bc827ec9c5a9105cc2cf98bd57d881b4eb1b5b69dfd908856cf1a0, remote receipt SHA256 a5243e0fe55c1bca18def241ec08a66eaac79ce099ac610f0512e56947f26c57 (담당자 원본 검증). 본 대화에서 GitHub main results/native-policy-656f5fa9-5ba0-4b52-b70c-fc0c6e3576ab.json blob 8f35369790318f17cb1785ae538792ad4865c2c7 직접 재조회: POLICY_INSTALLED_VERIFIED, 정확 예약 requestId, Controller 15c109dc..., 승인/요청/정책/양 호스트 scope 및 old scope, ACL/independent operator/claim/backup=true; controllerChanged/writerChanged/variablesEnabled/dispatched=false는 설치 영수증 작성 시점의 상태. 새 설치·finalize 재실행 금지.
- [#7240478147](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240478147) PC.final.json SHA256 442abad62715aebe0de23517443c2ddc3302611d03607af8da32c263d4b3e784 및 [#7240510152](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240510152) DESKTOP-N62L0NG.final.json SHA256 5d026b28bc01a595df8c5448db172d060a6b1ac395f1ae14cef69722ad7b67f7, 각각 POLICY_PROOF_INSTALLED_VERIFIED / scope 270193a4... / proof cb6b0814... / ACL=true. 양쪽 Proof 2/2 실제 원본 검증 증거 계승(본 대화의 로컬 PC 직접 관측 아님). 기존 Owner 환경에서 원본 두 final JSON 및 activation-intent 상태를 확인해 정규 activate 1회만. 이미 실행했거나 응답 불명이면 reconcile. 본 대화에서 변수 쓰기 권한/현장 원본 경로 접근 불가, 운영 적용을 중복 수행하지 않음.
- 예약 source branch readback: 55e40e183d5d85fa4897e6449f3c8a13161f9adf 동일, 당시 main a29d85b1faaa46ca0e9f4f079ce433a5a07cdeb8 대비 ahead 1/behind 77, 3-dot diff 정확 ci-approval/writer-b-4135-prepared-source.json 1파일 (blob 5e59e17a6eac008f8b96b58c8cbf1051caf29670), source CI workflow blob a8f49337200d2e7ce902ab3ecf23d42c811fabe2, ci-approval/** trigger 포함. source CI runs 0, 준비 PR 없음. 최신 main Writer receiver blob 5dfd0a01c05fde78879c46237af8353b1e665f38; adapter current/pinned 8c198b3e... 동일 blob a0d59b2bc68bc1fbe759e95d49e8d7615bbb9488. 현행 source CI는 merge tree 시험이며 기존 고정 head를 최신 main으로 rebase/repin하지 않음. CI 실제 성공은 아직 미검증.
- 다음 #4135 기존 Owner activation-result.json POLICY_AND_VARIABLES_READY_NOT_EXECUTED 및 예약 claim 부재 실제 증거 확보→기존 준비 source PR 단회 개설, 다른 담당자가 이미 생성하면 기존 PR/Run 회수, 재발행 금지. P3 제77절 단일 Public core-status 범위의 별도 보안 효과 명시 승인 미확인; 계속 작업 지시를 임의 신규 권한 승인으로 확대하지 않음. 운영 source/PC/변수/요청 변경 0. 전체 P0~P2 3/7(42.9%) / 무인 운영 1/3, Writer 정책과 Proof 완료를 실제 Writer 설치 성공으로 세지 않음. 새 후보 PR/완료된 시험 반복 없음.

## 79. 실제 Native Writer B CI→단회 발행→수신 / preflight 승인 바이트 중단 (2026-11-28 KST)

- [#7240550996](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240550996) 사용자 원본 activation-result SHA256 7c0c7df0d66e2a668bf87fa631245a2c481b4df10a5aaf095966fbdafbc68063, POLICY_AND_VARIABLES_READY_NOT_EXECUTED, 5변수 실제 readback. 기존 정책/Proof 유지. 다른 담당자가 기존 [PR #4463](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4463) 단회 개설(#7240560475), head 55e40e183d5d85fa4897e6449f3c8a13161f9adf/base f11e2fb6740e526e2f859596733157a665442947. 본 대화에서 중복 개설 없음. Source Run 46153862987 직접 GET attempt 1 workflow 416355595 exact HEAD SUCCESS, job 141006106921 검사 steps PASS, Secret 46153862997/C996 46153863004 SUCCESS.
- 기존 허용 GitHub GET actions/runs collection에서 실제 workflow_run/dispatch 발견. [Publisher 46153904286](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46153904286) job 141006228732 actual DISPATCH_ACCEPTED_NOT_EXECUTED / CI_NATIVE_DISPATCH_WAKEUP_ONLY, downstreamRunId 46153936719, effectKey 287c32ba0ae695f2b17176b48bdbf1828797d04e53f5d6d346ae4f66c7b818b4, 14:17:58.941Z. [Receiver 46153936719](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46153936719), actor github-actions[bot], attempt 1, job 141006330811: CONTRACT_MATCH_ONLY, pinned 8c198b3e... checkout SUCCESS, preflight WRITER_B_NATIVE_CHECKOUT_APPROVAL_DRIFT_STOP (14:19:08.918Z), candidate checkout/execute SKIPPED, upload SUCCESS, job FAILURE. 본 대화에서 실제 artifact 15266608082 ZIP 다운로드 후 JSON/TXT 원본 추출. JSON SHA256 4069b3623e2ee900e3eebde7dae41802a741c0b04b65557bdf5ad27819026b73 / TXT SHA256 86647b1dcd6b659281f78adfe8da8ce2cca4c6c063363dac84909b99697fe3c0. WRITER_B_SETUP_STOP / installEffect=NOT_STARTED / retry=READ_ONLY_RECONCILE_NO_REEXECUTE / setup requestId=null. Publisher effectKey와 downstream ID로 연결. 실제 Writer 4파일 설치 진입 없음, 설치/lease/보호 최종 live readback은 아직 미확인.
- [#7240619757](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240619757) 담당자 동일 장애 기록 및 정확 격리 Git 재현을 계승: 승인 원본 5605 bytes/76 LF/0 CR, Git blob 0210ef4c201481346e9f39120ab55f8ef5beaafa, SHA256 c4f58408...; core.autocrlf=true fixture 5681 bytes SHA256 5ef21d50a6b90748f9c2a0dc05d0dbc6bfb0ddd88703ea61114bce39b5434d32, clean status에도 정확 바이트 불일치. pinned adapter safeApprovedManifest returns actual working-tree bytes; equality with protected scope approval fails. 실제 운영 작업트리 raw bytes/config 미확보이므로 LF→CRLF는 강한 가설(확정 원인 아님). #7240619757의 기존 Owner 읽기 진단을 중복 요청하지 않음. 실제 새 source correction은 실패 checkout byte evidence에 따라 최소 변경으로 준비, 기존 독립 정책 pin/영구 dispatch claim의 안전한 정규 reconcile 필요. 같은 PR/CI/dispatch 재실행 및 claim 삭제 금지. 기존 Controller B·양호스트 정책/Proof 완료 보존. 새 운영 writes/권한/변수/요청 0. Native A 별도 Public 운영 승인 미확인. 공식 P0/P1/P2 3/7=42.9%, 실제 무인 종단 1/3. Writer 자동 발행/수신 성공은 P4 설치 완료로 세지 않는다.

## 80. Writer B 운영 원인 확정 / 기존 수정 PR 독립 검토 (2026-11-28 KST)

- 실제 사용자 PC 관측 [#7240649539](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240649539): Seat04 failed nested checkout HEAD 8c198b3e47e0f8607f080a186560991fbfd71152, 승인 작업트리 5681B / LF76 CR76 / SHA256 5ef21d50a6b90748f9c2a0dc05d0dbc6bfb0ddd88703ea61114bce39b5434d32 / core.autocrlf=true / attributes 없음. 보호 원본 5605B LF76 CR0 c4f58408...과 이전 재현 완전 일치. 실제 Runtime 원인 LF→CRLF 확정. 추가 PC 원인 조사 불필요. 본 대화 컨테이너에서도 기존 artifact ZIP의 JSON/TXT 원본 직접 추출 및 제79절 SHA 2/2 일치, NOT_STARTED 및 READ_ONLY_RECONCILE_NO_REEXECUTE 확인.
- 기존 동시 작업 Draft [#4466](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4466) 검토: 원본 경로/reparse/파일 크기 검사 유지, Git pinned clean checkout과 승인 scope exact bytes/hash 검증 유지, raw Git blob 읽기로 작업트리 line ending 의존 제거. Windows adapter에 전달되는 auth/manifest는 기존 authenticated in-process grant; 현 native 실행기 main에서 manifest 파일을 다시 직접 읽는 경로는 해당 preflight 검사뿐. 기존 별도 owner issue CLI는 이번 수정 범위가 아님. 새 정책/운영 변경 없음.
- 이전 PR head e6c11410...의 3개 CI 실패 구분: Source 46154499095 job 141008039675 #204는 fixture git status M, C996 46154499093 및 Secret 46154499094는 BASE_PARENT eventBase 3ea1b63e... vs integration first parent 4a957b93... . 다른 실패 원인. 독립 로컬 TEMP Git 2.47.3 검증에서 checkout-index --force = status M, checkout-index -u --force = clean, 둘 모두 i/lf w/crlf. 실제 운영 guard를 변경할 필요 없음. 기존 PR [#7240660975](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4466#issuecomment-7240660975)에 fresh clone으로 동일 clean CRLF 시험 제안이 이미 있으므로 중복 댓글/브랜치 수정 없음. 최신 관측 HEAD 74a70cc35bdb445d6137de16b88394f5c448c589에서 직접 CRLF write/원본 blob 비교 시험으로 Source 46154658831 SUCCESS; C996 46154658888 job 141008539029 및 Secret 46154658809 job 141008538433는 동일 BASE_PARENT mismatch(원본 로그 확인). 최종 통합 CI 3/3 아직 아님. clean CRLF 통합 fixture는 fresh clone 또는 checkout-index -u로 보완 가능; 다른 담당자가 수정 중이므로 선점 금지. 기존 main/설치 pin 변경 금지.
- 재발행 계약: native-dispatch.mjs의 기존 영구 claim이면 CI_NATIVE_DISPATCH_PRIOR_EFFECT_NO_REPOST, 결과 불명/발행 성공 모두 단회 보호. 기존 예약 UUID/claim/원본 결과 유지. 소스 수정이 기존 실패 실행을 소급 복구하거나 새 실행 권한을 생성하지 않음. 다음 기존 PR CI 및 정확 수정 검토→실제 Writer 4파일 CAS/ledger/lease no-effect 확인→기존 정규 독립 승인 경로의 compatible successor pin 및 단회 실행 효과를 조정. 새 UUID 임의 생성, 재발행/claim 삭제, 신규 운영 파일/변수 변경 없음. P0~P2 3/7(42.9%), 실제 무인 종단 1/3 유지. Native A 별도 Public 운영 승인 미확인.

## 81. Writer CRLF 소스 병합 계승 / 실제 post-preflight A 조회 및 hosted 계약 차이 (2026-11-28 KST)

- [#4466](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4466) 실제 merged=true, reviewed HEAD 74a70cc35bdb445d6137de16b88394f5c448c589, actual merge e66574bf9b8508735089840e8c395d265a57a1bd, adapter blob 4cb54ed3a4931bd30b58a9a7dc9455744a395092 직접 재조회. Source 46154658831 PASS, Secret 46154658809/C996 46154658888 FAIL(BASE_PARENT). 담당자 [#7240729308](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240729308)의 실제 병합을 계승; 본 대화에서 3/3 성공으로 바꾸거나 병합하지 않았다. 이전 설치 scope는 8c198b3e...로 남으며 실제 Writer 설치 미완료. [#7240742029](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240742029) 최초 전환 계약의 활성 변수/최초 CI 소비/최초 scope preimage/기존 영구 claim 4조건을 기존 소스와 실제 기록으로 분리. 동일 최초 패키지/activate/UUID 재실행 금지.
- 실패 이후 4파일 실제 CAS 상태 확인에 기존 A manifest approvals/writer-preimage/us-breadth-r2-backfill-20261127.json, SHA256 2091a2efb32ccbf4f9304fc12935bb65196adaa6ac649060c8afa8417fd44d5d (기존 #4106 계약/현재 manifest 4파일 동일) 재사용. 신규 고유 A request pc-4135-post-preflight-cas-20261128-01, [Issue #4481](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4481) 단회 생성. [Run 46155089070](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46155089070) actual public-approved-a job 141009873299 all steps SUCCESS; [#7240741692](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4481#issuecomment-7240741692) 및 원본 public JSON/TXT results/46155089070-1-seat-5.* 직접 재조회 PASS, seat5, actualExecutionSha 15c109dcc2e64a9d2d443f50efc7fe4ce06ff807, PUBLIC_RESULT_CODE_REDACTED/SUMMARY_ONLY. 실제 4파일 raw hashes는 로컬에 보존; PASS만으로 before CAS 4/4 또는 lease/ledger 부재 확정하지 않는다. A 반복 실행/공개 원본 확대 금지. 기존 운영 효과 미실행 상태는 receiver preflight 결과 증거로 유지. Native A 무인 종단으로 집계 금지.
- 동일 Run 전체 FAILURE의 독립 원인은 hosted public-readonly-intake job 141009873094: PUBLIC_PC_JOB_CONTRACT_DENIED. source-only tools/public-pc-job-candidate.mjs가 7필드만 허용, 설치된 controller/common.mjs는 정확 paired preimage path/hash 포함 9필드의 해당 고정 A operation을 정상 지원. Runtime 실패나 Writer CAS 불일치가 아님. [Draft PR #4482](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4482), branch codex/pc-automation-process-improvement-20261119-scoped-a-intake-parity, HEAD 3c69a59a493358588ab918da17b662ed2c9689bd, 2파일. 해당 A와 pc-job title에 한해 정확 2 추가필드/경로/해시 형식 수용, 기존 compact JSON/owner/grade/host/no-authority 보호 유지. 기존 승인 원본 stager 및 공개 projection 수정 없음. 신규 10 회귀. 초기 CI Source 46155354698, Secret 46155354553, C996 46155354631 in_progress. 운영 변경/Writer 재발행/권한 변경 0.
- 다음 정확 #4482 CI 회수 및 소스 통합; #4481의 기존 로컬 result에서 4개 before SHA 및 필요한 기존 ledger/lease를 안전한 독립 Owner 경로로 대조(새 조회 반복 금지). #4135 같은 효과의 정규 successor 승인/정책 계약 구현과 검증 후에만 실제 설치. Native A 별도 Public 운영 승인 미확인. P0~P2 3/7(42.9%), 운영 무인 종단 1/3. 기존 소모 claim 그대로 보존.

## 82. 기존 scoped A CI 계약 통합 및 활성 Writer 후속 검토기 병합 (2026-11-28 KST)

- [#4482](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4482) exact HEAD 3c69a59a493358588ab918da17b662ed2c9689bd, base 6eeb0e6e2da2153df1a77841ca6767430c1e324f; Source 46155354698 job 141010694183 PASS, public-pc-job-candidate 24/24 (신규 ok15~24 10/10), Secret 46155354553 및 C996 46155354631 SUCCESS. Ready 및 expected HEAD CAS merge 실제 완료, merge b453e792d32fd93cfa52fbe038d75472b742a03b. Git commits 원본 조회로 시험 synthetic merge 9555f2fe82b0041bae765915e364214505cd9028과 실제 merge 동일 tree 9cb92c3629e8ff5a899608885dedb59e7a7b6d02 및 동일 두 부모 확인. HEAD 단독 비교에서 보이는 7개 파일은 최신 base의 독립 변경이며 실제 시험 통합 tree에 포함됨. 운영 실행 권한/설치/공개 projection 변경 없음. #4481 A 재실행 없음.
- [#4483](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4483) 다른 담당자가 실제 MERGED, HEAD af8b14a98e4901be45a958bc1bc28d9be62440b4, merge f4e15075894284f925cf6ce77b8cc58a73a8ca68, exact HEAD Source 46155589395/Secret 46155589459/C996 46155589417 SUCCESS 직접 확인. [#7240820580](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240820580) 원장 계승. 기존 native-policy-install.mjs의 successor review-only 함수 및 회귀시험은 기존 승인 동일성/별개 요청/첫 dispatch와 preflight 실패 연결의 자료 형식 검토만. 실제 권한/설치/원격 인증이 아니며 반환 canInstall=false/canDispatch=false. 기존 첫 설치기를 활성 정책에 재사용할 수 없는 제81절 조건 유지. 기존 담당 작업을 중복 수정하지 않음.
- 기존 #4481 실제 로컬 evidence 재사용 경로를 설치 SHA 15c109dc...의 controller/engine.mjs와 upload.mjs에서 확인: 실행 root 기준 ledger/pc-4135-post-preflight-cas-20261128-01.json의 report 또는 jobs/run-46155089070-1-seat-5/RESULT.json; 보고 포인터 reports/46155089070-1-5.json. 검증된 로컬 경로가 남아 있으면 report.requestId/actualExecutionSha/protectedStateUnchanged 및 result.scopedPreimage.files의 정확 4개 path+beforeSHA를 기존 승인 manifest와 읽기 전용 대조하고 필요한 기존 Writer claim/lease 상태만 별도 확인. 임시 job cleanup 가능성 때문에 workspace 존재를 가정하지 않음. 전체 private report 전송이나 재실행 불필요. 본 대화에서 로컬 raw CAS/Writer 원장 직접 접근 못했으므로 4/4 확인 아님.
- 다음 실제 필수 단계는 #4483 후보 검토 반복이 아니라 보호된 활성 scope/proof 전환과 기존 영구 claim 보존을 포함한 정규 successor Owner 설치·rollback 구현 및 검증, 기존 승인 효과 범위의 정확 후속 권한 연결. 현재 설치된 정책/Proof/변수/Writer/요청 변경 0. P0~P2 3/7(42.9%), 실제 무인 운영 1/3 유지, Native A 독립 Public 운영 승인 미확인.

## 83. 활성 Writer successor proof 연결의 독립 검토 (2026-11-28 KST)

- #4135 [원 승인 #7238358611](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7238358611) 재대조: 실제 4파일 설치 1회에 한정, 독립 Public 정책 활성화 승인, 기존 Issue UUID d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8 소비/재실행 금지 명시. 실패한 Native UUID db6a4814...의 실제 단회 dispatch도 보존. 기존 승인 자체를 신규 실행 proof나 확대 권한으로 해석하지 않음.
- [#7240888135](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240888135) 실제 source/publisher/receiver run 원본 연결 확인 및 #4483 3/3 통합 계승. 격리 호스트의 기존 durable publisher claim 원본은 아직 미회수. 실제 운영 4파일 raw CAS도 SUMMARY_ONLY 때문에 원격 미확인. 동일 #4481 A나 failed Receiver 재실행 없음. 기존 Owner 측의 고정 receipt 확인 진행과 중복하지 않음.
- 다른 담당자 신규 Draft [#4485](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4485) HEAD 81c4e2838870ab01136b67665c2749ebca652c62 확인. 정확 predecessor receipt SHA와 새 successor receipt/proof 검증을 기존 publisher에 연결하는 3파일 변경, 실제 Owner 활성 scope/proof swap은 미구현. 해당 HEAD C996 46156215379 PASS, Secret 46156215356 FAIL, Source 46156215332 FAIL. Source job 141013340541 test #101 Missing expected exception, fixture F.hosts[0]이 이미 PC인데 PC로 할당하는 no-op 음성시험 발견. 별도 검토 댓글 [#7240916923](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4485#issuecomment-7240916923) 등록: 두 기존 소비 UUID 모두 재사용 금지, successor receipt/proof ID와 보호 scope에서 파싱한 실제 request ID의 동일성 연결 필요(현재 verifier는 policy만 반환), fixture 실제 변경으로 음성검증. 현재 소스 변경만 검토하였으며 운영 취약점 악용/발생을 주장하지 않음. 담당 브랜치/PR 덮어쓰지 않음. 신규 권한/정책/변수/PC 변경 0.
- 다음 #4485 독립 검토 수정 및 정확 CI 확인 후 기존 보호형 Owner 설치/원복 경로 구현, 기존 로컬 CAS/old durable claim 확인 후 실제 적용. #4483/#4482 이미 완료 보존. P0~P2 3/7=42.9%, 실제 무인 종단 1/3, P3 독립 Public A 운영 권한 미확인. 신규 일회 효과 승인 또는 실제 host 증거 없이 successor 요청 발행 금지. 본 대화에서는 독립 관리자 PC 접근 권한이 없으므로 실제 설치 및 원장 회수를 완료하지 않았음.

## 84. 실제 격리 호스트 발행 원본 회수 / 후속 Proof 요청 바이트 연결 (2026-11-28 KST)

- [#7240934132](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240934132) 담당자의 사용자 첨부 원본 및 실제 관리자 화면 대조를 계승: prior-dispatch.json 639 bytes SHA256 80f77bca4cc689d2f5dbe5afabf9f6d0a700f7086b2b2e14d222b6baf016c8f7, DISPATCH_ACCEPTED_NOT_EXECUTED, source 46153862987 attempt1, receiver 46153936719, effectKey 일치. 본 대화에서 호스트 파일 직접 조회한 것이 아님. 기존 claim 보존, 동일 읽기/발행/설치 반복 불필요. 기존 Writer CAS raw 4파일 및 실제 lease는 아직 미확인.
- [#4490](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4490) 다른 담당자의 실제 병합 확인, reviewed HEAD 2e3242da7b2c8620b9fffa04724275d3b45c639b, merge 638568ee59f02547b3590ee657f796941dd22dd4, Source 46156484056/Secret 46156484128/C996 46156484034 SUCCESS. [#7240969439](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4135#issuecomment-7240969439) 계승: #4485의 fixture no-op 수정 및 commit range secret detector에 걸린 공개 effect hash를 원본 승인/request digest에서 계산하도록 고친 clean successor PR. 기존 #4485 CLOSED unmerged 기록 보존, 이력 재작성/검사 우회 없음. 실제 후속 Owner 설치는 아직 미구현.
- #4490 병합 소스 직접 확인 결과 제83절 나머지 2건(원 Issue 소비 ID d1e33802... 보호와 실제 requestBytes→successor receipt ID 일치)은 미반영. 기존 native-policy-install.mjs, native-publisher-entry.mjs 및 tests/ci-native-policy-install.test.mjs 3파일 최소 수정. [Draft #4492](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4492), branch codex/pc-automation-process-improvement-20261119-successor-request-binding, HEAD d7bfa6f2de402d4d6db772d5d697f6a5db2f8c82. 공통 isFresh4135SuccessorRequestId로 두 소비 UUID 거부; protected scope에서 실제 dispatch하는 requestBytes를 기존 proof verifier에 전달, exact hash/compact JSON/receipt ID 일치 및 ID만 원래 값으로 바꾼 원본 승인 request digest 일치 검증. 첫 설치 proof 계약 변경 없음. 신규 negative case 4개(기존 원 Issue ID, 다른 UUID, 다른 bytes, bytes 미제공)와 기존 fixture의 실제 request digest 사용. 초기 Source 46156913322/Secret 46156913286/C996 46156913317 진행 중. 운영 변경·새 요청/변수/정책/권한/claim 변경 0. 소스 수정은 후속 실행 권한이 아님.
- 다음 #4492 exact CI/통합 및 기존 보호된 Owner 활성 정책 교체·rollback 구현. 기존 #4481 로컬 CAS 원장 재사용, 원본 claim 실제 회수 완료를 계승. 별도 신규 운영 효과 승인/정규 설치 없이 새 dispatch 금지. P0~P2 3/7(42.9%) / 실제 무인 운영 1/3, P3 별도 Public Native A 승인 미확인.
- #4492 최종 정확 HEAD CI 3/3 SUCCESS. Source 46156913322 job 141015481474, Secret 46156913286, C996 46156913317. latest base e92e405321ae55d4734ea214c1fec529f3d6712e 일치 확인→Ready→expected HEAD merge 완료 686c4563949079ac303dbe43242738d941e91df1; 원본 Git tree 7159f4e81cb894286e54d702dfaa04f1e27959a4는 CI synthetic merge 39cd9138391ffe2a20dd3ad1a5751a73ff0c0e1f와 일치. 운영 적용 및 원본 4파일 설치는 아님. 다음 protected Owner 후속 설치/복구 경로의 실제 완성 및 기존 로컬 CAS 대조.

## 93. 현재 활성 Writer 세대의 consumed dispatch/Receiver 원장 판정 보강 (2026-11-29 KST)

- 이전 첫 설치 PREV 270193...에 고정된 기존 successor review만으로 현재 활성 Scope 1e1033730fd446614de924d64e42166620209e5fb068a52e61c8c9b7e8928f31 / Policy d06eeef8... / Proof ce488eba... / active receipt results/native-policy-99ff7015-ad04-470e-8b6d-36ea1adf850f.json / request 310c8035-7cbb-4158-afde-f759a95c852b의 consumed chain을 바로 판정할 수 없었다. review4135ConsumedActiveGeneration을 기존 Owner-side pure module에 추가하여 canonical Scope/Proof/receipt, 최초 receipt pin, 실제 Publisher effect key/dispatch ID, source/receiver ID, sanitized failed preflight report를 연결. 결과는 ACTIVE_GENERATION_CONSUMED_PREFLIGHT_FAILED, canPrepareNextRequest=false, canInstall=false, canDispatch=false, canReexecute=false, READ_ONLY_RECONCILE_ONLY. 어떠한 새 요청/패키지/Proof/Host IO/ACL/실행도 생성하지 않는다.
- [PR #4577](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4577) 실제 MERGED. Review HEAD 5239e226d08848177ff0a5dea8069e39088dbaf3, merge b8e94d36348614af708df1af92ca2798863e3ced, 2파일. Exact HEAD CI 3/3 SUCCESS: Source 46171937602 (new active-generation tests 8/8, native suite 313 tests / 309 PASS / 0 FAIL / 4 Windows SKIP, Windows PowerShell 5.1 parser PASS), Secret 46171937544 SUCCESS, C996 46171937538 SUCCESS. PR tree clean, main integration only source and tests.
- Actual run 46165285983 remains single failure after candidate checkout; artifact 15270829356 says request 310c..., WRITER_B_PREFLIGHT_STOP/WRITER_B_CANDIDATE_DRIFT_STOP, source SHA none, retry READ_ONLY_RECONCILE_NO_REEXECUTE. Publisher effect 897b1d234... consumed. Installer source order puts readCandidate before claimRequest, backup, Core pause, source/config change; these transaction effects did not start. The precise historical environment cause is not proven. #4543 Git environment isolation fix already merged and CI validated; it does not repair/replay prior run.
- No rerun/re-dispatch/reissue of #4535, 310c..., source 46165216148, publisher or receiver. #4535 remains OPEN/unmerged. Existing original approval bounds only 4 files and one B run; its successor dispatch is consumed. No second UUID/source PR/dispatch is authorized or prepared. Any further B attempt needs separate explicit one-time user authorization after current Owner CAS/claim/effect reconciliation. Native A separate Public approval status unchanged.
- This PR + Owner helper change only; live host Scope/Proof/ACL/variables/Writer 4 files/Core Task/config untouched. Official stages remain P0/P1/P2 3/7 (42.9%), actual unmanned operation 1/3. Next allowable work: source-side review/diagnostics, and when authorized Owner can provide actual current host bytes/CAS/claim evidence and a separately approved single effect, use canonical existing issue -> Actions -> fixed Runner -> artifact route. No new request in this cycle.
## 94. 기존 운영 PC의 승인된 A급 Writer preimage 결과 회수 (2026-11-29 KST)

- 기존 [#4481](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4481) / Run [46155089070](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46155089070)를 재사용. 신규 실행 없음. request `pc-4135-post-preflight-cas-20261128-01`, `writer-install-preimage-readonly`, 실제 운영 Runner seat 5, overall PASS, actualExecutionSha `15c109dcc2e64a9d2d443f50efc7fe4ce06ff807`.
- 기존 public-approved-a Run의 installed Public A Controller fixed-file validation SUCCESS, 승인 preimage manifest stage SUCCESS, allowlist entry SUCCESS, sanitized result upload SUCCESS. manifest `approvals/writer-preimage/us-breadth-r2-backfill-20261127.json`, SHA256 `2091a2efb32ccbf4f9304fc12935bb65196adaa6ac649060c8afa8417fd44d5d`; 승인 범위 네 파일은 기존 manifest와 동일.
- 결과 JSON/TXT의 유일한 readback은 PASS + actualExecutionSha + `reportTransfer: SUMMARY_ONLY / PUBLIC_REPOSITORY_REDACTED`. 실제 Run log 역시 `PUBLIC_LOCAL_RESULT_REDACTED`; artifactBytes 0, workflow artifact 없음. 따라서 A operation 성공만 입증. 실제 PC의 4개 개별 경로 exists/state/SHA256/trackedDirty 및 sourceHead/config/checkpoint와의 값 일치는 이 증거로 입증되지 않음. 해당 값을 추정하거나 redaction 해제/보호 원본 공개를 하지 않는다.
- 같은 A 조회를 다시 실행하지 않는다. PC Writer 4파일/Core Task/Config, Scope/Proof/ACL, claim, variables는 변경하지 않았다. `310c8035...` 및 Publisher effectKey `897b1d23...` 소비 상태 불변. Receiver 재실행·재발행·새 요청 생성 없음.
- 다음 실제 B 설치는 신규 명시 B급 단회 승인 이후에만 진행한다. 그 승인 범위에서 현재 Owner CAS/Claim/backup 및 정확한 4파일 원본 hash를 정규 protected evidence로 확인하고 기존 transaction 1회 수행. 기존 공개 A PASS는 개별 4파일 CAS 일치 또는 B 권한으로 확대 해석하지 않는다.