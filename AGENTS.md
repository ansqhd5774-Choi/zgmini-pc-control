## 공용 이벤트 오케스트레이션(`event-orchestration.yml`) 진행 중 개입 금지 규칙 (#8656)

- 이슈에 `<!-- zgmini-event-orchestration:<번호> -->` 관리 댓글이 있고 상태가 **`RUNNING` 또는 `WAITING_INSTALL_LOCK`**이면 **정상 자동 대기 상태**다.
- `observationWindowEnded: true`나 `awaitingEvent: true`를 누락·실패로 오인하여 **중복 이슈/PR 생성, 라벨·제목 수동 변경, 설치 재요청, 승인 JSON(`approvals/orchestration/*.json`) 해제·수정**을 하지 않는다.
- **`orchestration-preimage-*` / `orchestration-native-b-*` 제목의 라벨 없는 이슈**는 오케스트레이터가 자동 활성화하기 전 스테이징 이슈다. 수동으로 라벨을 붙이거나 닫지 않는다.
- 작업자는 **`FAILED` / `BLOCKED`** 배너가 표시된 경우에만 `firstFail`·`code` 기준으로 원인을 확인·조치한다.

## Selective Controller Update `approval.ref` 및 실패 확인 규칙 (2026-12-22)

- `approvals/controller-updates/<targetSha>.json`에서 `selectiveSource`를 사용할 때 `approval.ref`는 반드시 **`.../commit/<selectiveSource.mainSha>`** 또는 **`approvals/controller-selective-targets/<targetSha>.json`이 실제로 포함된 승인 PR**을 가리켜야 한다 (`#8327`처럼 코드 PR만 가리키면 `SELECTIVE_PIN_NOT_IN_APPROVAL_PR`로 차단됨).
- `pc-controller-update`/`pc-maintenance` 실패 시 이슈에 "정산/진단 회신 요청" 댓글만 남기고 대기하지 않는다(자동 회신 봇 없음). 결과 JSON/TXT와 명시적 실패 코드를 직접 확인하고, 이미 소비된 `targetSha`는 재시도하지 않는다.

## #8074 공통 최신 정보 창구 보호 및 우선 조회 (2026-12-22)

- **[#8074](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8074)**는 31개 공통 운영 상태·버전·자원 정보를 1회 조회하는 **읽기 전용 상시 창구**다. 일반 작업자는 중복 조회 전에 `#8074`를 먼저 참조한다.
- **임의 수정 금지**: `#8074` 게시자는 운영 PC 단일 읽기 전용 게시기(`tools/shared-ops-pc-local-publisher.mjs`, 예약 작업 `ZGMINI-Shared-Ops-8074`)로 고정된다. 일반 기능·장애 작업자는 자신의 업무 중 누락/`UNKNOWN`이 보이더라도 `tools/shared-ops-*` 또는 `.github/workflows/shared-ops-8074.yml`을 임의로 수정·우회·복제하지 않는다. 변경이 필요하면 보고만 하고 별도 승인된 공통 인프라 작업에서만 수정한다.

## 신규 Native Core 설치 직후 1회 자동 실행 (대기 병목 제거, 2026-12-22)

- **정기 수집 주기는 줄이지 않는다** (`ZGMINI-PC-Local-Core` 등을 5분 주기로 축소 금지 — 실행 시간 10~15분과 충돌해 대규모 병목 유발).
- **설치 직후 Idle 시 1회 자동 시작**: `tools/shared-ops-pc-watcher.mjs`가 `E:\ZGmini\data\pc-writer\config.json`의 `coreRelease.source` 변경을 감지하고 `ZGMINI-PC-Local-Core`가 `Ready(Idle)`일 때만 딱 1회 `Start-ScheduledTask`를 실행한다(이미 `Running`이면 기존 실행 완료를 기다리며 중복 실행·강제 종료 없음).
- 작업자는 신규 Core 설치 완료 후 다음 30분~수 시간 예약을 무작정 기다리거나 중복 설치를 요청하지 말고, 현재 실행 중이거나 자동 시작된 **첫 신규 SHA 회차**의 완료(`local-core-completed-last-run.json`) 및 실제 공개 API/화면 결과만 검증한다.

## ZGMINI 기술 사전 및 공통 스킬 라이브러리 (#6869)

**GitHub CLI 설치 확인 증거:** 운영 Windows PC에서 `C:\Program Files\GitHub CLI\gh.exe` / `2.102.0` 실행과 인증된 저장소 조회를 2026-12-17 직접 확인했다. 일반챗의 도구 미제공·다른 환경·PATH·인증 오류를 운영 PC의 `미설치`로 보고하지 않는다. [설치 증거와 환경별 판정 정본](docs/operations/github-cli-environment-evidence.md)을 재사용하고 실제 환경 변경 근거가 없으면 재설치·매 작업 사전점검을 요구하지 않는다.

[공통 R2 지침](docs/operations/ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md) · [마스터 색인](skills/SKILL_INDEX.json) · [기술 사전 빠른 열람표](skills/SKILL_INDEX.md).

새 스크립트·조회기를 작성하기 전에 해당 업무에 적합한 기존 스킬을 최대 1회 빠르게 찾는다. 적합한 스킬이 없거나 조회할 수 없으면 기존 허용 경로로 본업을 계속한다. PROD_VERIFIED는 해당 증거의 고정 범위에 한정하며 현행 설치 호환성·입력·권한·효과를 구분한다. 과거 실행 ID 재사용·후보 자동 실행·DESIGN_ONLY 레시피 자동 조합·새 승인 Gate는 금지한다. 기존 유효 결과를 재사용하고 실패 단계만 기존 정책에 따라 처리한다. 정상 사용에 별도 실적 등록·보고·모니터링을 요구하지 않는다. 실제 결함이나 개선 필요 사항은 별도 이슈로 접수한다. 색인 등록은 다른 GPT 자동 학습 또는 운영 실행을 의미하지 않는다.

## 2026-12-22 격리 패치 적용·테스트·개발 브랜치 커밋/푸시 (cline-development-isolated-publish)

운영 Controller `a9351f28` ([PR #8258](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/8258) / [#8262 SUCCEEDED](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8262))에 `cline-development-isolated-publish`(A급, `heavy`, `240s`, `minimumFreeMiB: 1536`)가 정식 설치됐다.

- **3단계 구분:** `cline-development-proposal`(제안 생성 전용) → `cline-development-isolated-verify`(격리 패치 적용·테스트 검증 전용, 커밋/푸시 없음) → **`cline-development-isolated-publish`**(격리 패치 적용·테스트 **`PASS` 시에만** 개발 브랜치 커밋·푸시).
- **필수 요청 필드:** `ZGMINI_PC_JOB_V1` 기본 필드 + `commitMessage`(단일 행 4~200자), `allowedFiles`, `testFiles`(`tests/*.test.mjs`, 최대 16개), `proposal`(`ZGMINI_CLINE_PATCH_V1`/`V2`).
- **안전 계약:** 임시 detached worktree(또는 명시 허용 시 격리 clone)에서만 적용·시크릿 차단 `node --test` 실행 후 `finally`에서 정리한다(`operationalWrites: 0`, `providerCalls: 0`, `d1Writes: 0`). **`codex/*`·`fix/*`·`feat/*` 브랜치만 허용**하며 `main`/`master`/`refs/*`/경로 이탈/`--force` push는 거부한다. 임의 `git merge`/`rebase` 명령은 지원하지 않으며 `deployment`는 `NOT_EXECUTED`다.
- 반환 스키마 `ZGMINI_CLINE_ISOLATED_PUBLISH_RESULT_V1` (`commitSha`, `pushed`, `developmentStages.commitOrPr: 'BRANCH_PUSHED'`). 상세 규격: [PC_AUTOMATION_STANDARD.md](docs/PC_AUTOMATION_STANDARD.md#cline-격리-적용테스트개발-브랜치-커밋푸시-cline-development-isolated-publish--2026-12-22).

## 2026-12-17 격리 패치 적용·테스트 검증 (cline-development-isolated-verify)

운영 Controller `8dc976e7` ([#7889 SUCCEEDED](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7889) / [#7890 PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7890))에 `cline-development-isolated-verify`(A급, `heavy`, `240s`, `minimumFreeMiB: 1536`)가 정식 설치됐다. 건별 `main` 승인 매니페스트 PR 없이 `pc-job` 요청(`ZGMINI_PC_JOB_V1` + `allowedFiles`, `testFiles`, `proposal` V1/V2)만으로 임시 detached worktree(`core.autocrlf=false`)에 패치를 적용하고 `tests/*.test.mjs` 허용목록만 시크릿 차단 환경에서 실행해 `ISOLATED_APPLY_AND_TEST_PASS` / `ISOLATED_TEST_FAILED` 및 `cleanupVerified`를 반환한다(`operationalWrites: 0`). 기존 `cline-development-proposal`(제안 생성 전용)과 구분하며, 이 오퍼레이션 자체는 `commitOrPr`/`deployment` 완료를 의미하지 않는다(**테스트 통과 후 개발 브랜치 커밋·푸시는 `cline-development-isolated-publish`를 사용**). 새 전역 실행 Gate가 아니며 [작업 순서 및 요청 규격 정본](docs/PC_AUTOMATION_STANDARD.md#cline-격리-적용테스트-검증-cline-development-isolated-verify--2026-12-17)을 따른다.

## 2026-12-10 필수 기술 증거 반환

해시·상대 경로·파일 상태·Native AFTER·실행 식별값·실패 단계는 [공통 반환 계약](docs/operations/required-result-return-contract.md)으로 생성부터 GPT 소비까지 보존한다. SUMMARY_ONLY·전송 성공을 전체 증거 수신 완료로 확대하지 않는다. 누락은 실행 실패와 구분해 전달 미완료로 표시하고, 기존 원장에서 전달만 재개한다. 새 승인·전체 재점검·동일 효과 재실행을 추가하지 않는다. 인증정보·설정 원문·원자료 보호는 유지한다.

## VS Code PowerShell 실행 코드 제공 방식 — 2026-12-09

일반챗은 [공통 실행 정본](docs/PC_AUTOMATION_STANDARD.md#vs-code-powershell-실행-코드-제공-방식--2026-12-09)의 **VS Code PowerShell 실행 코드 제공 방식**을 활용한다. AI가 실제 실행 가능한 완성된 PowerShell 코드 블록을 제공하고 사용자가 VS Code 터미널에서 실행하며 AI가 반환 결과를 검증·후속 처리한다. 이 경로가 적합하면 설명·계획·대기 보고만 반복하지 말고 현재 응답에 코드를 제공한다. 개발 경로 `E:\ZGmini\VScode\zgmini`, PowerShell 5.1 호환, 명확한 대상/종료 코드/STOP/비민감 출력 기준을 적용한다. 기존 정상 자동화와 운영 보호 계약은 유지하고 새 수동 실행 Gate나 보안 우회를 만들지 않는다.

## 2026-12-09 공급자 연결 집계 회귀 방지

무관한 Task 추가를 공급자 전체 판정 실패로 확대하지 않는다. 기능별 집계가 없을 때 구형 HTTP 호스트 집계로 분모를 바꾸지 않는다. 실제 소비 anchor의 검증된 저장 자료와 연결·계산 신선도를 구분한다. [최신 운영·화면 증거와 요청 계약 정본](docs/operations/functional-provider-health-1980.md)을 따른다.

## 2026-12-09 Cline 지시문 작성 기준

Cline 사용 시 담당자가 실제 소스·의존성·실패 조건을 먼저 확인하고 파일/함수/정확한 변경/회귀시험/단계 종료 조건을 명시한다. 기존 파일 수정은 Cline 내장 read_file/replace_in_file, 터미널 파일 수정 금지, PowerShell 5.1 호환 명령 및 종료 코드 확인을 적용한다. [공통 정본](docs/PC_AUTOMATION_STANDARD.md#cline-작업-지시문-작성-기준--2026-12-09)을 따른다. Cline 전용 규칙을 다른 자동화 도구나 추가 승인 Gate로 확대하지 않는다.

## 2026-12-09 Writer 삽입 검증 계약

A·B 삽입 검증은 하나의 정본과 바이트 동일 독립 번들을 사용한다. Main 통과와 실제 Receiver source 반영을 구분한다. 고정 실패 subcondition을 회수하며 기존 유효 A 증거를 소스 버전 차이만으로 취소하지 않는다. [계약·호환성·실제 갱신 검증 정본](docs/operations/writer-insertion-contract.md)을 따른다. Owner 재승인·새 예약·원본 중단 요청 자동 재실행을 추가하지 않는다.

## 2026-12-08 PC Job 접수·실패 통지

일반 A Issue는 제목 `pc-job`·생성 시 라벨 `pc-job`·compact JSON 본문을 고정한다. 기존 `tools/pc-job-request.mjs` 또는 같은 연결 도구 인자를 재사용한다. CLI 부재는 차단 조건이 아니다. 댓글만 기다리지 않고 해당 Issue 번호의 Actions Run/Job을 대조한다. 완료된 FAILURE/SKIPPED는 RUNNING·대기로 보고하지 않는다. 기존 실패 Observer의 접수 거부 통지와 [원본 요청 복구·검증 정본](docs/operations/pc-job-intake-reliability.md)을 따른다. PC 영수증·인증·단회 원장은 유지하며 추가 Owner 승인이나 자동 PC 재시도는 없다.

## 2026-12-08 셧다운 공식 미제공은 연결·수집 정상 (#1980 정정)

검증된 2025년 10월 CPS/CPI 공식 미제공을 PC 장애·개발 BLOCKER로 재사용하지 않는다. 연결·응답 처리·저장이 정상이며 셧다운 사유가 확인된 이 사례는 NORMAL이다. 소비 계산의 PARTIAL은 별개의 내부 데이터 상태로 보존하고 추가 경고 문구·복구 요청·재수집·재설치·승인 요구를 만들지 않는다. [공통 정본](docs/operations/functional-provider-health-1980.md#공식-셧다운-자료-미제공-판정-정정--2026-12-08)이 과거 API 13/14·부분 1개 기록보다 우선한다. 실제 요청·파싱·저장 실패나 확인되지 않은 결측까지 정상으로 바꾸지는 않는다.

## Native 실행과 원격 관측의 구현 범위 — 2026-12-06

**실PC 원격 관측 적용 완료:** Controller #6063 (`801fdd5…`), Receiver `166b93e…`, Watchdog `8666635…`가 설치됐고 일반챗 동일 독립 A [#6067](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6067)의 Native 선택·실행·완료와 JSON/TXT 원격 회수가 검증됐다. [실제 요청·15개 기능 적용 범위·증거 정본](docs/operations/native-source-compatibility.md)을 재사용한다. 과거 구형 조회의 Native 미지원 보고를 현재 상태로 복원하거나 같은 수명주기 시험을 반복하지 않는다. 업무 PARTIAL과 정확한 OS 종료 시각 미수집은 별도로 유지한다.

Native 실행·전환·복원과 함께 일반챗의 기존 독립 A `core-status`에서 `nativeCore.selected/active/completed` 결과를 반환하는 기능을 구현 범위에 포함한다. 이를 불필요한 검증이나 후속 고도화로 제외하지 않는다. 선택 source와 실행 source의 차이는 정상 전환일 수 있으며 실행 pin으로 인증한다. 완료 계보 `lineageVerified`와 업무 데이터의 `allBusinessDataVerified`를 구분한다. 소스 병합과 실제 설치·원격 결과 반환은 각각 보고한다. 세부 지원 상태와 실제 증거는 아래 운영 정본을 따른다. 이 기준을 무관한 업무의 새 전역 실행 Gate로 사용하지 않는다.

## 2026-12-05 실제 불변 Core 버전 운영 (#5900)

Core source 갱신은 [실제 경로·명세·복원 정본](docs/operations/immutable-core-release.md)을 따른다. #6033 최초 등록, #6036 실행 중 다음 버전 선택, #6038 기존 독립 B 복원 및 JSON/TXT 회수의 실PC 증거를 재사용한다. mutable checkout helper 선설치·Core 종료 대기·사용자 Windows 수동 실행·추가 Owner 승인을 새 필수조건으로 만들지 않는다. 진행 중 실행의 source pin과 공유 DB 단일 Core 진입은 유지한다. 등록 영수증, 실제 Task 실행, 시장 게시/업무 입력 PARTIAL을 구분한다. Native 선택 `config.coreRelease`, 최초 설치 `coreReleaseInstall`, 실행별 `local-cycle.lock.coreRelease`, Legacy `config.source`를 서로 구분한다. 실행 중 포인터가 바뀌어도 기존 실행의 pin을 기준으로 검증한다. 구형 092의 Legacy HEAD=config.source 비교와 새 Native 인증 경로를 구분한다. [15개 기능의 공통 소스 식별·원격 회수 정본](docs/operations/native-source-compatibility.md)을 따르며 설치 SHA와 실제 영수증으로 지원 상태를 판정한다. #6041의 과거 UNKNOWN은 #5900 완료를 무효화하지 않는다. 일반챗은 성공한 Native 효과/증거 회수 절차를 재사용하고 지원되지 않는 조회를 임의 실행하거나 새 운영 변경으로 검증하지 않는다.

## 최우선 조회·반환 규칙 — 2026-12-04

**모든 담당자·신규 대화는 첫 Issue/원장 조회 전에 이 규칙부터 적용한다.** `#issuecomment-<ID>`는 인증 REST `GET /repos/{owner}/{repo}/issues/comments/{ID}`로 해당 댓글만 읽는다. 일반 업무에서 공용 #68 전체 댓글/전체 스레드 조회(`fetch_issue_comments` 포함)를 금지한다. ID 미상은 자기 Issue/requestId·직접 링크부터 찾고 필요한 페이지를 제한 조회한 뒤 대화에 반환하기 전에 관련 필드만 선별한다. 지침/코드/로그도 필요한 구간만 조회한다. 전수조사가 실제 필요한 경우 페이지별 확인·중복 제거·누락 검증을 유지하되 전체 원문을 대화에 넣지 않는다. 마지막 유효 증거를 재사용하고 새 요청/회신에 정확한 직접 링크를 남긴다. 기존 인증·권한·안전·증거 보존은 유지하며 새 실행 Gate를 만들지 않는다. [상세 공통 정본](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/PC_AUTOMATION_STANDARD.md#조회출력대화-인계의-범위-관리) · [#5688](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5688).

## Writer B 경로 판정 — 2026-12-03

공통 Writer 파일의 작은 변경은 [최소 삽입·진단 호환 계약](docs/operations/writer-compatible-effects.md)을 우선한다. 운영 overlay를 Main 전체 파일과 같은 기반으로 간주하지 않는다. 기존 전체 교체/M·A/요청 envelope는 유지하며 합성 AFTER의 신규 의존성을 기존 준비 단계에서 검사한다. 실패는 승인 후보의 상대 import 경로와 고정 사유까지 회수하고 비공개 증거는 공개로 자동 승격하지 않는다. 실패한 원본 요청을 반복하지 않으며 추가 Owner 승인·전역 사전검사 Gate를 만들지 않는다.

Writer 준비의 Task 연결은 단일 `coreTaskSourceLinked` 플래그로 차단하지 않는다. [기존 명세 기반 대체 검증](docs/operations/writer-b-execution-routes.md#독립-읽기-전용-준비-요청)을 사용하되 현재 Task/Launcher 바이트와 원본 소스·Config 검증을 유지한다. 추적기 미지원과 실제 연결 불일치를 구분하며 과거 PASS·식별값 일치만으로 설치를 허용하지 않는다.

Writer 설치 전 `--prepare`는 [독립 고정 읽기 전용 요청](docs/operations/writer-b-execution-routes.md#독립-읽기-전용-준비-요청)으로 전달한다. 기존 로컬 CLI를 실제 Owner 환경에서 실행하는 연결이므로 일반 ChatGPT의 Windows 직접 접근을 준비 단계의 선행조건으로 요구하지 않는다. #68 협력 댓글은 실행 접수가 아니다. 원본 A와 실제 영수증을 재사용하고 준비 성공을 설치 권한/설치 성공으로 확대하지 않는다.

[Writer B 실행 경로 정본](docs/operations/writer-b-execution-routes.md)을 따른다. A/B/C 정책 활성화는 모든 operation의 구현 완료를 뜻하지 않는다. 독립 Writer A 관측과 일반 Writer B 설치를 구분한다. 현재 일반 Writer B는 기존 Workflow와 독립 B 라우터/Receiver 진입점이 있다. 정본의 실제 설치 소스·영수증을 재사용하며 과거 미구현 보고를 현재 상태로 복원하지 않는다. 기존 경로의 실제 명세·인증·접수 기능을 확인하고 해당 범위만 차단 판정한다. `issues.opened` 경로의 필수 라벨은 요청 생성과 동시에 지정하며 결과 불명 효과는 재전송하지 않는다. 이 지침은 추가 승인 Gate나 개별 Writer 설치 완료 증거가 아니다.

## 개발·운영·복구 장애 범위 분리 — 2026-12-03

**실PC 적용 완료:** [공통 실행 계약과 성공 사례](docs/operations/independent-recovery-lanes.md#실제-운영-적용성공-사례--2026-12-03), [증거 JSON](results/independent-recovery-lanes-20261203.json)을 우선 재사용한다. #5427 설치 잠금 중 독립 조회, #5429 #5363 실제 복구, #5431 보관 재조회, #5432 기존 독립 A, #5433 같은 버전 갱신 기록 재사용이 PASS했다. Source 병합만으로 완료 처리한 기록이 아니다. 과거 #5363의 Windows 수동 실행 인계와 구버전 Receiver 제약을 현재 필수조건으로 복원하지 않는다.

개발/CI는 운영 설치 잠금과 독립 진행한다. Controller/Receiver가 구버전·종료·복구 보류여도 독립 복구 요청 수신과 진단을 전체 차단하지 않는다. Watchdog의 별도 복구 프로세스, 기존 V2 명세·CAS·단회 효과 키, 복구 경로 자체의 고정 갱신, 결과 영수증 회수는 [독립 복구 경로](docs/operations/independent-recovery-lanes.md)를 따른다. 일반 ChatGPT는 해당 등록 Issue 경로를 사용하며 Windows 직접 접속을 필수조건으로 만들지 않는다. 소스 Main 반영과 실제 설치/복구 영수증은 구분하고, 원본 ledger·과거 UNKNOWN을 임의 성공으로 바꾸거나 요청을 반복하지 않는다. 실제 활성 소유자·CAS 불일치는 해당 자원의 효과만 중단한다.

## GitHub 기능 부재와 자동 대체 경로 — 2026-12-03

GitHub 연결 도구의 신규 Workflow 실행 기능 미지원을 연결 전체 부재로 보고 중단하지 않는다. 필요한 기능별로 현재 도구를 확인하고, 지원되는 연결 도구 → 기존 인증 gh CLI → 등록된 고정 Workflow Issue 경로를 선택한다. 결과 불명에는 원본 요청/Run을 먼저 대조하며 같은 효과를 재전송하지 않는다. 실제 인증·권한 거부는 우회하지 않는다. [기능별 대체 절차](docs/operations/github-capability-fallback.md)에 W06의 정확한 저장소·제목·JSON·결과 회수 방법이 있다. 일반 ChatGPT에 CLI가 없다는 이유로 사용자 클릭을 먼저 요구하지 않는다. W06 고정 Issue 자동 경로는 #1813 Run 46938073095에서 실제 실행·결과 회수까지 성공했다. 해당 등록 범위에만 적용하며 접수만으로 실행 성공을 주장하거나 필수 경로로 강제하지 않는다.

## 복구·장애 해결 요청의 실행 종료 기준 — 2026-12-02

사용자 목표가 실제 복구·문제 해결·운영 반영이면 필요한 독립 진단→최소 구현→기존 B 반영→실제 결과 반환까지 수행한다. 소스 전용 요청이 아닌 작업을 임의로 문서·PR 완료에서 끝내거나, 사건 전용 실행기 제한을 발견하고도 개선 없이 보고만 반복하지 않는다. 추가 Owner 승인·일괄 수동 실행을 새 선행조건으로 만들지 않는다. 원담당자의 진행 중 요청·Claim은 보존하고 같은 효과를 중복 실행하지 않는다. 실제 조건부 고위험 결정·Windows/도구 보안 경계는 유지한다. [실행·종료 기준](docs/operations/controller-operation-runbook.md#복구장애-개선은-실제-실행-결과까지-이어간다)을 따른다.

## 이슈 담당자 지원·장애 개선의 작업 경계 — 2026-12-02

- **실행 소유자:** `codex/issues-lifecycle-manager-20261118` 담당자는 자신이 인수한 Issue·PR의 수정·검증·병합·운영 적용·종결을 직접 수행한다.
- **지원 작업자:** 진행 중인 원담당자의 개별 업무를 무단 인수·종결하거나 중복 실행하지 않는다. 다만 **지원자에게 배정된 공통 문제**는 조사·보고에서 멈추지 않고 최소 수정·회귀와 그 문제 해결에 필요한 기존 독립 경로의 실제 진단·운영 적용까지 수행한다. 역할 경계를 공통 병목의 실PC 검증 금지나 추가 Owner 승인 조건으로 확대하지 않는다. 원본 Issue/PR에 실제 수행 결과·원인·증거·남은 범위를 반환하고 원담당자의 개별 업무 재개와 구분한다.
- 담당자 전용 브랜치가 최신 main에서 분기된 경우, 담당자의 다수 커밋을 통째로 병합하거나 덮어쓰지 않는다. 먼저 기 반영 여부와 실제 충돌 파일을 판별하고 공통 정책 수정은 **최신 main 기반 별도 지원 브랜치**에서 작성한다.
- `pc-job`, `pc-independent-job`, `pc-process-inventory-readonly`처럼 작업 요청용 Issue는 소유자의 원본 요청·실행 Run·불변 영수증을 확인하기 전에는 일반 소프트웨어 결함 Issue로 인수하거나 닫거나 재실행하지 않는다. 정규 실패·재발 사건과 PR을 분리해 진단하되 검색 결과 일부를 전체 건수로 보고하지 않는다.
- 최신 main의 운영 PC 구성, 독립 Controller/Watchdog 경로 및 Owner 승인 정책이 담당자 브랜치의 과거 지침과 충돌하면 **최신 공통 정본의 실제 적용 범위**를 우선한다. 과거 두 PC·별도 Owner 승인 대기를 새 전역 차단 사유로 복원하지 않는다. 인증·CAS·Claim·무결성·백업·복구·실제 영수증은 유지한다.
- 단순 보고·문서 변경·PR 생성은 운영 병목 해소 완료가 아니다. 영향 범위의 실제 회귀/운영 검증과 담당자 재개 가능성을 구분해 보고한다. 사용자가 특정 이슈의 해결·복구를 직접 지시하면 그 요청 자체를 해당 범위의 작업 지시로 적용하며 별도의 소유권 변경 문구나 재승인을 요구하지 않는다. 이미 진행 중인 다른 담당자의 효과는 원본 Claim·요청·checkpoint를 재사용하고 동일 효과를 중복 실행하지 않는다. 지원만 요청된 경우에는 그 범위를 넘어 원담당자의 개별 업무를 무단 인수·종결하지 않는다.

## 2026-12-02 Owner 승인 면제 — 현행 우선 정책

코드·PR·Issue·A급 읽기/진단·B급 쓰기/설치/갱신은 별도 Owner 승인 없이 진행하며 기존 승인 부재를 예외 사유로 삼지 않는다. 일반 Public 작업도 동일하다. 실제 관리자/보안 변경·새 고위험 효과/권한 확대·공개 범위/민감정보 노출·핵심 보호 변경만 조건부 승인을 적용한다. 호출자 인증·정확한 효과 명세·무결성·CAS·단회 Claim·백업/복구는 유지한다. 기술적 증거 부족을 승인 요청으로 바꾸지 않는다. 이 정책 자체의 적용 승인은 재요청하지 않는다. [승인 정책 정본](docs/operations/owner-approval-policy.md)을 우선한다. [PR #5234 소스 변경 사례·CI·운영 미적용 증거](docs/operations/owner-approval-pr5234-case.md)를 재사용하고 완료된 검사를 반복하지 않는다.

## 실행 환경 전환·소스 재사용·작업 재개 — 2026-12-02

환경 변경 시 완료 증거 계승, API 소스의 실행 파일 저장, 대량 의존성 batch/resume, 대상 SHA별 소스·검사 재사용, 로컬 제약 시 기존 승인 Runner 전환, 마지막 완료점·실제 cwd·다음 완전한 명령 기록은 [공통 정본의 6가지 실행 기준](docs/PC_AUTOMATION_STANDARD.md#실행-환경소스-확보작업-재개의-6가지-실행-기준--2026-12-02)을 따른다. 확보한 파일·유효 검증·원래 Claim/checkpoint를 재사용하고 같은 조사·다운로드·미확정 효과를 반복하지 않는다. 새 실행 권한·전역 Gate를 만들지 않는다.

## 2026-12-01 사용자 확정: 운영 PC 한 대

현재 운용 호스트는 `PC` / `E:\ZGmini` 한 대다. 별도 물리 격리 PC·Runner·두 호스트 설치 증명을 새 작업의 필수 조건으로 요구하지 않는다. 기존 6개 운영 Runner와 독립 Watchdog를 재사용하고 인계 메타데이터는 seat-06으로 처리한다. 폴더·프로세스·lease·승인 범위의 논리적 분리는 유지한다. 과거 두 PC 전용 설치 패킷과 PR #4865는 철회됐다. 두 PC 전용 자동 Publisher와 Private PR 테스트 Workflow는 폐기하며 이미 존재하는 Public 소스 CI는 유지한다. 과거 영수증·원자료·복구 백업은 삭제하거나 새 단일 PC 승인으로 재해석하지 않는다. 상세: [단일 PC 전환](docs/operations/single-operating-pc.md).

## 저장소·담당 소속 — 2026-11-23 사용자 지정

프로세스 총괄은 **`zgmini` / `codex/controller-ops-lessons-20261105`**, 이슈 담당자는 **`zgmini-pc-control` / `codex/issues-lifecycle-manager-20261118`**, 자동화 담당자는 **`zgmini-pc-control` / `codex/pc-automation-process-improvement-20261119`**에 소속된다. [역할 정본](https://github.com/ansqhd5774-Choi/zgmini/blob/main/docs/REPOSITORY_ROLES.md)을 따른다. 아래 과거 소속·호칭과 충돌하면 이 결정을 우선한다. 업무 소속과 실제 코드 변경 저장소는 구분하며 기존 승인·운영 보호·기능 담당자의 독립 작업은 유지한다. 새 승인 Gate를 추가하지 않는다.

# ZGMINI PC 자동 실행 공통 기준

**유료 플러그인 사용 금지:** 유료 플러그인·유료 브라우저·유료 자동화 도구는 호출하거나 연결하지 않는다. 상세 적용은 아래 2026-12-01 사용자 결정을 따른다. 무료 대체 실행 순서·업무별 경로·실패 처리·완료 증거는 [무료 대체 실행 절차](docs/FREE_TOOL_FALLBACK_RUNBOOK.md)를 따른다.

**2026-11-30 독립 Writer A 경로:** 승인된 `us-breadth-r2-backfill-20261127` 4파일의 `writer-install-preimage-readonly`는 [독립 Watchdog 계약](docs/operations/independent-writer-preimage.md)을 우선 사용한다. `pc-independent-cas-readonly` / `ZGMINI_INDEPENDENT_CAS_REQUEST_V1`이며 #4844에서 독립 수신·조회·안전한 영수증·GitHub 자동 회신까지 실PC PASS했다. 진행 중 요청/기존 영수증을 확인하고 새 고유 요청만 제출하며, 불확실한 실행을 일반 pc-job으로 중복 제출하지 않는다. 이 지원 범위를 다른 manifest/Writer B 설치·실행으로 확대하지 않는다. 기존 Core Task 직접 연결 여부와 A 조회 완료를 구분한다.

**CI 1·2차 채택 19개 사용 기준(2026-11-26):** 기존 R1 **8개 검사 영역**(Lint·Type Check·Build·Unit·Integration·E2E·Security·Secret)과 R2 **11개 기술**(#1·#6·#12·#15·#19·#20·#23·#24·#25·#29·#36)은 변경 영향에 맞춰 기존 워크플로/검사를 선택 사용한다. 적용 대상·N/A·트리거·정확 PR HEAD CI·병합 SHA 확인 기준은 [공통 작업 표준의 CI 19개 사용 계약](docs/PC_AUTOMATION_STANDARD.md#ci-19개-공통-사용-계약--2026-11-26-사용자-확정)과 [최종 19개 목록](docs/CI_R1_R2_FINAL_LIST_20261126.md)을 따른다. R2 **#8 웹 Good/P75 Performance Budget은 사용자 제외·삭제**(성공으로 집계하지 않음)이며 #24 격리 Chromium Lab은 유지한다. 19종을 모든 PR/조회/설치의 신규 전역 Gate로 만들거나 CI PASS를 운영 완료로 표현하지 않는다.

**Cloudflare 공식 PC 조회 경로(2026-11-24):** 기존 운영 PC Wrangler OAuth와 등록된 A급 `w05-cloudflare-deployment-readonly`를 재사용하는 고정 Cloudflare 공식 API GET이 [#3306 실제 PC PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3306)로 검증됐다. Cloudflare 활성 배포·Version·트래픽·도메인 **읽기 확인의 1차 표준 경로**는 [공식 PC 읽기 절차](docs/CLOUDFLARE_OFFICIAL_PC_READONLY_STANDARD.md)다. 웹 디버그·수동 Cloudflare 대시보드·유료 브라우저를 필수조건으로 두지 않는다. 다른 Worker 조회나 배포/DNS/D1 쓰기 권한은 자동 확대하지 않고, 기존 유효 증거를 반복 실행하지 않는다. GitHub 기록은 다른 대화·PC를 자동 변경하지 않는다.

**자동화 프로세스 전문가 작업 기준(2026-11-22):** [AUTOMATION_PROCESS_EXPERT_WORK_STANDARD.md](docs/AUTOMATION_PROCESS_EXPERT_WORK_STANDARD.md)를 공통 실행 기준의 보완 지침으로 적용한다. 기존 승인·안전 보호를 유지하면서 실제 실패 조건 → 최소 수정 → 범위에 맞는 결과 검증을 우선한다. 조회 가시성·idle·실패를 구분하고 092의 이미 완료된 운영 증거를 재사용한다. 새 승인 Gate·무관한 기능 변경·반복 진단을 만들지 않는다.

**GitHub 15분 예약 장애 조사 종료(2026-11-23 사용자 결정):** 예약 누락은 기술적으로 미해결이지만 외부 사례 재검증·GitHub Support 재문의·외부 스케줄러·Cron 반복 실험은 사용자 명시 재지시 전까지 **중단한 작업**이다. #1743·#2427 OPEN 원장은 조사 재개 근거가 아니다. 기존 예약·정상 자동화·운영 증거를 보존하고, 독립적으로 승인된 Runner·인계 최적화만 계속한다. 정확한 범위는 [자동화 담당 전용 정본](docs/AUTOMATION_PROCESS_EXPERT_WORK_STANDARD.md#2026-11-23-사용자-최종-결정--github-actions-15분-예약-장애-조사-종료)을 따른다.


**2026-11-21 정상본 복귀 우선:** 모든 승인된 변경 작업은 기존 manifest/journal에 해당 범위의 이전 정상 상태·복귀 방법·복귀 확인을 포함한다. 확정 실패 시 운영 복구를 원인 분석보다 우선하고, 검증된 정상본 복귀 후 기존 승인 업무를 계속한다. Controller/Writer뿐 아니라 배포·DB·게시에도 효과별 복원/보상 범위를 적용하되 읽기 전용에는 불필요한 롤백을 요구하지 않는다. 결과 불명·동시 변경은 실제 상태/CAS를 확인하며 임의 덮어쓰기·재실행을 하지 않는다. 새 승인·전역 Gate·예약 감시를 추가하는 지침이 아니다. [공통 실행 기준](docs/ROLLBACK_FIRST_WORKFLOW.md).

**2026-11-19 실행 효과 중심 개편:** 공통 규칙의 현재 정본은 [PC_AUTOMATION_STANDARD.md](docs/PC_AUTOMATION_STANDARD.md)이다. 아래에 남은 개별 사건의 날짜·승인 보류·관측 SHA는 역사 증거이며 현행 사용자 승인·설치 계약과 충돌하면 현재 정본의 적용 범위를 우선한다. 순수 조회·설치·게시·복구의 조건을 구분하고 과거 상태를 다른 업무의 전역 Gate로 적용하지 않는다. 코드/CI만으로 개편 완료를 선언하지 않으며 실제 공통 경로 적용·결과 회수까지 검증한다.

**조회·출력 범위(2026-11-19):** [공통 정본](docs/PC_AUTOMATION_STANDARD.md)의 ‘조회·출력·대화 인계의 범위 관리’를 따른다. 현재 대상과 관련 구간부터 조회하고 필요한 의존성으로 확장한다. 반환 전 필터·필드 선택으로 중복·대량 출력을 줄이며 원본 위치와 실행 중 ID를 보존한다. 잘린 출력·요약을 전체 확인으로 쓰지 않고 필요한 승인·현재 상태 검증을 유지한다. 고정 조회량·새 승인·반복 새 대화·커넥터 해제 조건은 만들지 않는다.

**장애 해결의 기본 분석 방식(2026-11-19):** [공통 정본](docs/PC_AUTOMATION_STANDARD.md)의 ‘증거 기반·가설 검증형 문제 해결’을 따른다. 오류명이 아닌 실제 실패 조건을 추적하고 독립 문제·비교 기준을 구분하며, 가설을 구분할 증거로 원인을 좁혀 최소 수정과 실제 결과 확인까지 진행한다. 이미 확정된 원인의 재조사나 동일 진단·설치 반복으로 대체하지 않는다. 이 원칙은 추가 승인·필수 문서·새 실행 Gate가 아니다.

## 2026-12-01 사용자 결정 — 유료 플러그인·외부 도구 사용 금지

- ZGMINI 업무에서는 유료 플러그인과 유료 브라우저·자동화 도구를 사용·호출·연결·구매·활성화하지 않는다. 구독·크레딧·사용량 과금·무료 체험 여부와 관계없이 유료 기능을 호출하지 않는다.
- 유료 도구가 필요해 보이는 경우 유료 도구로 우회하거나 비용 승인을 요청하지 않는다. 기존 무료 GitHub 연결·로컬/운영 Runner·공식 무료 API·저장소 자료를 사용한다. 무료 경로가 없으면 해당 단계만 BLOCKED로 기록하고 독립적으로 가능한 작업은 계속한다.
- 과거 문서·승인·이력에 남은 유료 도구의 허용·권고는 역사 기록일 뿐 현재 사용 권한이 아니다. 본 금지는 도구·담당자·저장소·업무 종류와 무관하게 적용한다.

## MarketParquet — 승인된 유료 연결 유지 (2026-12-03 재확정)

- 2026-11-20 승인된 Complete Archive + Keep Current 유료 계약과 이후 확정된 유료 입력 연결을 유지한다. [공급자 결정 정본](https://github.com/ansqhd5774-Choi/zgmini/blob/main/docs/MARKETPARQUET_REMOVAL.md)을 적용한다. 11/16 제거 지시는 무료 계약·무료 파생 공개에 한정된 역사 기록이며 현재 유료 연결을 제거하거나 복구를 차단하는 조건이 아니다.
- 과거 무료 실행기·무료 공개·위험 수용 플래그를 복원하지 않는다. 기존 유료 공급자·수집·저장·산식·게시 범위와 권리 증거를 보존한다. 같은 권리 재문의, 신규 구매·추가 과금·임의 공급처 도입은 하지 않는다. 원가격 비공개 및 승인된 파생 공개 계약을 유지한다.
- 과거 자료·DB/D1·실행 증거를 보존하고 GMH 파일이 함께 든 `marketparquet-r167` 폴더를 통째로 삭제하지 않는다. 공급자 장애는 해당 의존 작업에만 한정한다. 소스 변경과 실제 설치·실행은 구분하며 이번 지침 정정은 운영 변경 지시가 아니다.

- **2026-11-15 마지막 유효 완료점 우선:** 신규 대화 첫 진입에 한해 최신 `main`의 이 파일·[신규 일반챗 시작 지침](docs/GENERAL_CHAT_START.md)·[공통 작업 표준](docs/PC_AUTOMATION_STANDARD.md)·[단일 PC 운영·프로세스 정본](docs/PC_OPERATING_SYSTEMS_CANONICAL.md)의 필요한 부분만 확인한다. **같은 대화의 후속 실행에는 전 문서·과거 Issue·CI·해시를 처음부터 다시 조회하지 않는다.** 마지막 유효 완료 증거와 미완료 필수 실행 하나를 재사용하며, source·설정·환경 변화나 상충 증거가 있을 때만 영향 범위를 확인한다. 기존 담당 기능의 마지막 실제 증거와 현재 브랜치/승인 → 대상 PC/Runner label/실제 호스트 → 재사용할 기존 Issue·Workflow·설치 실행기 → 고유 결과 JSON/TXT 원격 readback 순서로 일한다. **단일 운영 PC `PC`와 6개 등록 Runner, 독립 Watchdog 및 논리적 작업·권한 분리**를 적용한다. 전체 Listener 수를 전용 좌석으로 오인하지 않는다. 기존 경로가 있는데 독립 ZIP/CMD·Runner/예약을 새 기본 방식으로 만들지 않는다. **Remote Desktop Commander(리무트 데스크톱 컨트롤)는 장치 조회·접속·진단·승인 요청을 포함하여 ZGMINI 업무에 사용하지 않는다.** 지원되는 독립 Controller/Watchdog·Maintenance Receiver 또는 기존 등록 Issue→Actions→Runner 경로와 원본 JSON/TXT/원장을 사용하며, `queued`를 근거로 외부 원격 제어를 호출하지 않는다. `queued`/CI PASS/원본 Issue 댓글은 PC 실제 성공이나 타 ChatGPT 자동 수신을 의미하지 않는다. #996 C급 접수·잠금 복구는 2026-11-15 `INTAKE_RECOVERED_ORIGINAL_INSTALL_ABORTED`로 **완료**됐으며 원본 요청은 재실행하지 않는다. 후속 **별도 승인 Controller 15파일 설치 [#1396](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1396#issuecomment-6884221298)**는 2026-11-15 KST 실제 운영 PC에서 `SUCCEEDED/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`(실제 SHA `8e2736a62a90798afe159ef4d96a8713265ca021`), **자동 사후 검사 [#1397](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1397#issuecomment-6884218522)**는 동일 실행 SHA에서 `PASS/CORE_READONLY_DIAGNOSIS`를 확인했다. 따라서 #996 원본 설치는 재실행하지 않으며 **이 Controller 설치·사후 검사 완료 단계는 관련 source·설정·환경 변경이나 상충 증거가 없으면 재검사하지 않는다.** 원본 승인·산식·DB/D1 보호 계약은 유지하고, 기능별 수집·계산·게시·Production 검증은 별도 단계다.

- **실행 대상 식별:** [단일 운영 PC 정본](docs/operations/single-operating-pc.md) 및 [PC 운영·프로세스 정본](docs/PC_OPERATING_SYSTEMS_CANONICAL.md)을 적용한다. 운영 호스트/설치 source/등록 operation/실제 실행 SHA는 해당 효과의 최신 관측으로 확인한다. 과거 두 호스트 인벤토리는 당시 증거이며 신규 호스트 증명·격리 Runner 복원을 요구하지 않는다. GitHub 수정만으로 다른 대화·프로젝트 설정에 자동 적용되지 않는다.

**Issues·PR 해결 담당자 현행 R2 역할 — 2026-11-23 사용자 지정:** 저장소 `zgmini-pc-control`, 전용 브랜치 `codex/issues-lifecycle-manager-20261118`. 담당자는 최신 Open Issue·PR부터 명시적으로 인수하여 원인 분석·최소 코드/설정 수정·관련 시험·승인된 병합·필요한 운영 적용·실제 결과 재조회·원본 종결까지 직접 처리한다. **[ISSUE_LIFECYCLE_MANAGEMENT_STANDARD_20261118.md](docs/ISSUE_LIFECYCLE_MANAGEMENT_STANDARD_20261118.md)가 현행 전용 작업 정본**이다. 과거의 '검토·인계만', '운영 PC 변경 권한 없음', '격리 PC에서만 업무 수행', '기능 원담당에게 반드시 운영 설치 인계'는 **이 담당자의 현행 역할 제한으로 적용하지 않는다**. 인수한 업무에 대해서는 총괄과 동등한 작업 권한을 가지지만 총괄 직책을 대신하지 않으며, 인수하지 않은 다른 기능 담당자의 소스/브랜치를 임의 변경하지 않는다. 실제 호스트·Runner의 논리적 격리, 현행 효과별 인증·조건부 승인, 보안/원자료/설치 CAS·lease·백업/복구, C급 사용자 직접 실행, 요청별 실제 검증은 유지한다. 이 문구는 2026-11-18 이전 역할 제한을 최신 승인으로 대체하며 그 시점의 실행 증거를 소급 취소하지 않는다.

**`zgmini` Issue 2주체 인계·인수·종결(2026-11-18 사용자 확정):** 이슈를 발견·등록하는 기존 일반 작업 대화는 **인계자**, 이를 받아 원인 분석·수정·모의/회귀시험·CI·PR 병합·수정 승인·결과 기록을 수행하는 `zgmini` 프로세스 총괄은 **인수자**다. `기능 원담당`·`Writer 담당자`·`설치 담당자` 등 **실제 지정·인수 사실이 없는 제3의 책임 주체를 만들어 책임을 넘기는 행위는 금지**한다. 인수자는 수정 범위의 해결 증거를 원본 Issue 댓글에 남기고 해당 수정 요청을 **Closed** 처리한다. 운영 PC 미적용·D1/API/UI 미확인은 별도 상태로 명시하며 Closed를 운영 완료로 주장하지 않는다. 인계자는 기존 Issue 번호로 Closed/댓글을 재조회해 승인된 후속 운영 작업을 계속하고, 미적용·재발·적용 실패는 원본 기록 재개 또는 새 Issue로 다시 인계한다. **코드 수정이 미완료거나 본래 요청이 운영 복구 완료 자체인 경우에는 수정만으로 해결 완료 처리하지 않는다.** 기존 A/B/C 승인·운영 보호, 공통 자동 `agent-handoff` 계약, 실제 타 대화 수신 검증은 유지한다. [세부 종료 기준](docs/PC_AUTOMATION_STANDARD.md#zgmini-issue-인계인수수정-종결-2026-11-18-사용자-확정).

**공통 총괄에 지원 요청 가능한 업무(2026-11-17):** 공통 Controller·Runner/GitHub Actions·공통 Writer 수신기·승인/manifest·공유 자원 경합·공통 진단·접수/배분/회신 구조의 결함은 공통 총괄이 진단·최소 수정·관련 검증한다. 기능별 수집·산식·게시·설치는 원담당 책임으로 유지한다. 실제 공통 오류가 발생하면 `ansqhd5774-Choi/zgmini-pc-control`의 기존 `agent-handoff` GitHub Issue(`ZGMINI_AGENT_HANDOFF_V1`, `agent-handoff` 라벨)로 원본 Issue/Run·requestId·branch/source SHA·LAST PASS/FIRST FAIL·필요한 공통 지원 결과를 연결해 요청한다. 접수 봇 기록과 실제 총괄/원담당 ChatGPT 대화 수신은 다르다. 결과는 원본 Issue에 회신하고 원담당의 실제 수신·운영 적용을 별도 확인한다. 상세 목록과 8단계 요청→접수→분류→실제 전달→인수→처리→회신→요청자 확인 계약: [공통 작업 표준](docs/PC_AUTOMATION_STANDARD.md#공통-프로세스-총괄--요청-가능-업무접수작업-회신-2026-11-17). GitHub 댓글만으로 자동 전달/수신이 완료됐다고 판단하지 않는다.

**공통 총괄 접수의 두 원천(2026-11-17):** 정규 `agent-handoff` Incident/미완료 라벨은 **자동 장애 인계**만 집계한다. 기능 원담당이 공용 Controller·Writer 승인/설치 지원을 중앙 [#68](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68)에 직접 남긴 **인계·검토 요청 댓글도 별도의 실접수 채널**이다. 총괄이 신규 요청/현황을 보고할 때에는 **두 원천을 모두** 읽어 기능별 고유 작업으로 중복 제거하고 각각 근거 댓글·PR·실제 회신/미완료 조건을 대조한다. `handoff-agent-pending=1`을 총괄 전체 대기 1건으로 말하지 않는다. 댓글·봇 ACK는 타 ChatGPT 대화 자동 수신이나 사용자 B 승인 증거가 아니다. #68은 공통 협력·조정 채널이지 원담당의 실행 승인 또는 회신 대기 Gate가 아니다. 공통 총괄은 기능별 설치를 대신 수행하지 않으며 원담당은 가능한 후속 작업을 계속한다.


- **원담당 업무 재개(2026-11-06):** 이 지침을 받은 각 일반챗은 자기 원래 기능 업무의 마지막 유효 완료 지점에서 승인된 다음 실행으로 바로 진행한다. 공용 #434 자연 B 실증 대기·다른 대화의 인계 미수신은 독립 업무의 전역 Gate가 아니다. 실제 업무에 필요한 정상 B는 기존 승인·보호 계약으로 진행하되 #434 확인만 위한 인위적 B는 만들지 않는다. 프로세스 총괄은 담당자의 기능 구현·설치를 대신하지 않는다.

- **성공 실행물 재사용(2026-11-08):** 새 업무의 필수 실행에 참고할 동일 유형 성공 사례가 있으면 [docs/SUCCESS_EVIDENCE_REUSE.md](docs/SUCCESS_EVIDENCE_REUSE.md)의 승인 manifest·실제 Windows Issue/Run·원격 JSON/TXT·검증 효과를 **관련 범위만** 조회하고 검증된 공통 구조를 재사용한다. 성공 증거는 기존 `approvals/`·`results/`에 한 번 보존하고, 새로운 재사용 패턴이 검증될 때만 색인을 갱신한다. 과거 해시·승인을 현행값으로 복사하거나 별도 Gate·예약·민감 파일 업로드를 만들지 않는다. GitHub 반영은 다른 대화·PC의 자동 학습/적용이 아니다.

- 최우선은 현재 사용자 업무의 **마지막 완료점 다음 미실행 동작 하나**다. 기존 성공 증거는 내부 전제로 재사용하며 지침 학습·환경 재확인·과거 Controller 복구를 신규 성과나 핵심 진전으로 반복 보고하지 않는다. **동일 실패 코드·동일 승인·동일 해시를 다시 조회한 것은 신규 성과가 아니다.** 이미 확인한 차단 사유만 남았다면 중복 진단으로 복귀하지 않고 그 차단을 해소하는 허용된 구현·실행으로 진행한다. 검사·문서·PR은 실제 기능 진전과 별도 지표로 기록한다. 보고는 이번 수행·검증·실제 미해결 조건·다음 행동에 한정한다. 현재 업무를 막거나 이번에 바뀐 상태, 사용자가 요청한 상태 점검만 필요한 범위로 보고한다.

- 승인 범위의 manifest·해시·누적 diff·실행 명세·검증 자료는 현재 담당자가 완성하고 다음 지원 행동까지 수행한다. 미작성 자료·브랜치 분기·과거 대기 보고만으로 중단하지 않는다. 공용 담당 미지정·실제 경합 없음이면 원장에 등록해 조정을 맡고, 기존 담당 변경은 명시적으로 인계한다. 실제 접근 거부·활성 경합·범위 밖 결정·검증 실패의 영향 단계만 중단하며 안전 검사는 우회하지 않는다.

- 단계 종료·재개·중지는 공통 정본 2절을 따른다. 완료 단계는 증거와 함께 닫고 다음 필수 실행 하나를 담당·입력·통과 조건과 함께 지정한다. 대기는 기존 ID 하나로 추적하며 같은 상태를 반복 보고하지 않는다. 사용자 중지 시 새 실행과 추적을 중단한다.

- 공통 실패 보완: `docs/COMMON_FAILURE_HARDENING_20261103.md`. 실패 중복 조회를 PASS로 바꾸지 않고, 종료 불명확은 STATE_UNKNOWN으로 격리한다. Controller와 유지보수기 정상 상태를 구분하며 부분 전환 복구는 정확한 승인/백업 계약으로 수행한다.

- 공통 정본: `docs/PC_AUTOMATION_STANDARD.md` (2026-11-05). 조회/독립 A급, 등록·설정, 실제 Controller 교체의 위험도별 검증을 구분한다. 정상 업무마다 전체 Controller 건강 검사나 과거 복구 이력을 다시 조회하지 않는다. 다음 실행에 필요한 조건만 확인하며 실제 오류·불명확 상태가 있으면 관련 진단으로 전환한다. 과거 기록은 원본 관측 시각·적용 범위에서 재사용하고 현재 상태로 고정하지 않는다.
- 실제 설치 장애가 발생했을 때 `docs/CONTROLLER_RECOVERY.md`를 적용한다. 원장 없는 UNKNOWN·관리 좌석 불일치는 `docs/INSTALL_FAILURE_120_20261103.md`를 참조한다. 단일 담당이 상태 판정→검증된 복구→회수→재개를 수행하며 과거 복구 완료를 현재 업무의 신규 성과로 보고하지 않는다.
- #319는 2026-11-05 KST `ABORTED_UNTOUCHED`로 실패 설치 lease를 보관했다. **#319 자체는 새 Controller 설치 PASS 증거가 아니다.** 효율 개선 코드는 PR #327로 `main`에 병합됐고, 2026-11-05 KST 실제 PC 유지보수기 자체 인계(`dbe072206a599f7ac3c4eb9d86afd89cd4fdbd54` → `5469548b05ba90f3855281e94234952bdb45fa4f`)는 `PASS` 및 새 Receiver Windows 출처 검증으로 확인됐다. 이는 새 Controller 설치·Runner 재연결·운영 정책 활성화 증거는 아니다. 문서나 source 병합을 근거로 현행 실행기 안전 검사를 우회하지 않는다. 실제 교체의 B 승인·원본 해시·전환/복구 보호는 유지한다.
- **후속 실제 설치 확인(2026-11-05 KST):** 별도 B 요청 [#345](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/345#issuecomment-6640249328)에서 Controller `69c830275bd3fec75b17c8a98c46d689447fb1a7`가 `SUCCEEDED/APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`로 설치됐고 보호 상태 유지·Workflow 활성 상태가 확인됐다. [#346](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/346)·[#347](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/347)에서 서로 다른 Runner 좌석의 A급 진단 PASS와 #347 시점 Core 실행 전진이 확인됐다. 이 증거는 #319 보관·유지보수기 인계와 별개이며 해당 관측 시점에만 유효하다. 새 작업은 실제 관련 변경이 있을 때만 영향 범위를 재검증한다.
- 작업 전 요약: `docs/GENERAL_CHAT_PREWORK.md`. 상태/접수 판정: `docs/AUTOMATION_STATUS_AND_ADMISSION.md`. 과거 실패를 현재 활성 잠금으로 오인하거나 외부 도구 안전 거부를 PC 장애로 확대하지 않는다. 거부된 행동을 다른 도구로 우회하지 않는다.
- 실행 범위·증거 재사용·BLOCKER 판단은 공통 정본 2절을 따른다. 다른 담당자의 유효한 실PC 결과를 원본 링크와 적용 범위로 재사용하고, 현재 실행에 무관한 전체 경로 진단을 새 선행 조건으로 만들지 않는다. 잘못된 조건은 원래 대기열에서 정정한다.
- 공용 적용 조정: `docs/CONTROLLER_APPLY_QUEUE.md`. 기능 개발은 병렬로 유지하되 Controller·유지보수기 및 동일 PC Core 운영 source lane에 **실제로 겹치는 쓰기**는 단일 조정 원장과 자원별 적용 담당 한 명으로 순서를 정한다. Core 승인 SHA를 직접 검증하는 보조 기록기의 호환성·사후 실제 기록 결과도 영향 범위에 포함한다. 승인된 누적 변경을 정확한 manifest로 묶거나 순차 적용하고, 서로 다른 담당자를 무기한 기다리지 않는다. 기존 PC lease·승인 검사는 그대로 유지한다.
- **모든 현재·미래 공용 자원 경합의 동일 수명주기(2026-11-10):** [docs/SHARED_RESOURCE_LIFECYCLE_V1.md](docs/SHARED_RESOURCE_LIFECYCLE_V1.md)를 재사용한다. Writer·Controller·Core source·Runner 메모리/seat/lease·공용 결과/원장 등 **실제로 공유 자원을 쓰는 실행**에서만 승인된 입구/자원 키/원본 요청/결과 JSON·TXT/복구 증거/재계획 상태를 연결한다. 신규 자원·실행 종류는 기존 공통 계약에 인증 어댑터를 등록하고, 기능 전용 우회 대기·임의 재실행·같은 requestId 재사용을 만들지 않는다. Writer B의 청구 전 무변경과 pc-job의 요청 소모 후 작업자 실행 전 무변경, 복구 필요를 구분한다. #68 대기 원장은 PC 잠금·일반챗 자동 수신이 아니며, 자원 해제는 실제 운영·승인·source readback 후 새 고유 요청으로 재계획한다. 문서/CI 통과는 운영 적용 PASS가 아니다. **독립 업무의 전역 Gate로 확대하지 않는다.**

- **Writer B 자동 장애 인계 — 현행 단일 PC 메타데이터 경로:** 정규 승인 Writer B 원본 Issue/실행에서만 기존 등록 인계 Workflow의 `workflow_run` intake가 원본 bot receipt·manifest SHA·JSON/TXT 결과를 검증해 **수리 가능한 확정 실패**를 `agent-handoff` Incident로 접수한다. 기존 단일 중앙 ChatGPT가 사건을 확인·수정·회귀/PR/CI 후 **원본 GitHub Issue**에 결과를 반환한다. 인계 메타데이터는 단일 PC의 seat-06을 사용하며 운영 데이터 쓰기 권한과 구분한다. `WAIT_RECORDED`·성공·미확정은 자동 수리 사건이 아니다. 원본 Issue 회신은 다른 일반챗의 자동 수신/재개·PC 운영 적용이 아니다. 이미 검증된 안전 대기를 실패 실증으로 바꾸거나 검증 전용 인위적 B를 만들지 않는다. 기존 중앙 사고 E2E 8/8과 **당시 intake의 자연 유효 실패 전체 왕복 미실증(DEFERRED, 역사 범위)**은 다른 범위다. 원담당은 기존 기능 작업을 계속하며 [단일 중앙 인계 정본](docs/AGENT_HANDOFF_CENTRAL_ORCHESTRATOR_V1.md)과 [공통 실행 지침](docs/PC_AUTOMATION_STANDARD.md)을 참고한다.

- 신규 기능 공통 경로(R2 #622): 실제 PC 적용 초기에 기존 등록·A급 진단·B급 Writer 수신 지원 범위를 짧게 확인하고, 미지원 경로는 공통 도구 개선 문제로 분리하되, 역할 분리나 지원 요청을 작업 중단 사유로 삼지 않는다. 2026-12-02 현행 실행 책임 및 Owner 승인 정책에 따라 사용자가 해결·운영 반영을 지시한 현재 담당자는 지시 범위의 최소 공통 계약/어댑터 개선과 관련 검증을 직접 진행할 수 있으며, 다른 담당자의 진행 중 변경·Claim을 보존한다. 실제 기술적·권한 제한으로 불가능한 효과만 차단하고 독립 작업은 계속한다. 기존 기능 전용 B 수신기 우회 재목적 사용과 인증·CAS·단회 Claim·백업/복구 보호 완화는 금지한다. 실제 source/파일 해시·잠금·복구가 연결된 최소 manifest를 사용하고 단순 코드 병합을 PC 설치 성공으로 보고하지 않는다. 세부 계약은 `docs/PC_AUTOMATION_STANDARD.md` 2·5·8절을 따른다.

- 한국어로 보고한다. 이 저장소는 비공개 PC 제어 전용이다. 공개 `zgmini`의 개발 source, PC 승인 source, controller source를 구분한다.
- 새 일반챗은 먼저 README.md와 docs/GENERAL_CHAT_START.md를 읽고 해당 작업을 자동 요청한다. 사용자가 매번 CMD를 실행하고 파일을 전달하도록 되돌리지 않는다.
- 기본 요청은 `pc-job` label의 새 Issue JSON이다. 현재 GitHub 연결 도구에 workflow_dispatch가 없어도 이 경로를 쓴다. 임의 CMD 문자열은 받지 않는다.
- 6개 Runner는 checkout/작업폴더/TEMP/캐시/출력/요청 원장을 분리한다. 공통 실행기로 처리 가능한 일을 기능별 임시 명령·예약으로 중복 구현하지 않는다. 업무상 필요한 예약 변경은 해당 업무 승인 범위를 따른다. 운영 데이터 공유 쓰기를 병렬 실행하지 않는다.
- 일반 pc-job은 설치된 A급 고정 허용목록으로 실행한다. 승인된 B급 갱신은 별도 유지보수 경로를 사용한다. 원격 source의 임의 스크립트는 실행하지 않는다. PC 고정 테스트 adapter는 설치 시 검증된 source SHA의 suite를 실행한다. 이 제한을 개발용 격리 테스트까지 확대하지 않는다. 요청 SHA와 실제 테스트 SHA를 섞지 않는다.
- 공통 정본 5절은 사용자에 의해 기능 구분 없이 승인된 공통 필수 절차의 상시 승인 기록이다. 승인된 업무에 필요한 등록·격리 복원·최소 실행 정책·Controller 설치 및 유지보수기 정책 인계를 B급이라는 이유만으로 다시 승인받지 않는다. 정확한 manifest·검증·보호 조건은 유지한다. 게시·배포 등 업무 효과는 해당 업무의 기존 승인을 적용하고 범위 밖 변경만 확인한다. C급 관리자·보안·시스템 설정은 사용자 직접 수행한다.
- 자동화 인프라 보완만을 근거로 Core/Korea/Iran의 task, 운영 source, 기존 lock/SQLite/공급처 호출 한도를 변경하지 않는다. 해당 자원을 변경하는 별도 승인 업무는 그 범위와 보호 계약을 따른다. controller lease가 Core lock을 대체하지 않는다. 일반 pc-job의 B급 운영 쓰기는 비활성이다. 별도의 승인 manifest를 사용하는 독립 유지보수기의 Controller 갱신은 실PC 검증됐으며, 기존 승인 범위에서 재사용한다.
- **승인된 이란 R13 제거 예외:** 사용자가 의도적으로 제거한 `ZGMINI-PC-Iran-Progress-R13` 예약은 [PR #342](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/342) 이후 `APPROVED_RETIRED_ABSENT`로 확인한다. Core·Korea 예약의 기존 보호는 유지한다. 이란 예약을 무조건 존재해야 하는 필수 조건으로 취급하거나 임의로 재등록·복원하지 않는다. 실제 상태가 승인 계약과 다르면 해당 범위만 진단한다.
- 6개 일반챗의 독립 A급 작업을 수신하되 무거운 작업은 메모리·전용 lease를 확인해 기다린다. 이 대기를 수집 장애로 보고하지 않는다.
- 같은 작업 요청의 자동 재실행은 0회다. 중복 requestId는 기존 결과를 재사용하고 내용 변경을 거부한다. timeout/불확실한 결과를 무조건 재실행하지 않는다. 상태 조회·멱등 업로드 회수·승인된 watchdog 프로세스 복구는 작업 재실행과 구분하고 각 계약을 따른다.
- 무료 운영: 모든 job은 자체 Runner만 사용한다. 유료 hosted runner/서버/Artifact/cache를 켜지 않는다. 결과는 용량 제한된 private TXT/JSON과 Issue 댓글로 회수한다. API/저장소 자체 제한까지 무제한이라 주장하지 않는다.
- **E: 기록 보존 최소화(2026-11-05 사용자 지시):** 일회성 CMD·사전검증·진단·시뮬레이션의 TXT/JSON·콘솔 로그를 `E:\ZGmini`에 계속 누적하지 않는다. 기본은 사용자별 `%TEMP%` 또는 기존 GitHub Issue 댓글·결과 회수 경로이며, 목적 달성 후 불필요한 임시 출력은 보존 대상으로 취급하지 않는다. E:에는 승인된 원자료·DB·checkpoint·설치 상태 원장·복구에 필요한 백업·영구 운용 증거 등 실제 지속성이 필요한 것만 기존 경로/계약대로 저장한다. 이미 생성된 기록과 백업은 임의 삭제하지 않고 필요성·대상 경로·복구 상태를 확인한 뒤 승인 범위에서 정리한다.
- token/키/원자료/전체 config/환경변수/개인정보를 로그·결과·commit에 넣지 않는다. runner 등록 token은 메모리에서만 전달하고 공식 runner의 credential 파일을 열거나 업로드하지 않는다.
- 구현/모의 검사/등록/Online/실제 Actions 실행/결과 회수/자연 재연결을 별개로 검증한다. AUTOMATION_BLOCKED와 RUNTIME_FAILED를 구분한다.
- 실제 작업에 관련된 경우 공개 zgmini main AGENTS.md와 PC_CORE_5MIN_CONFLICT_RUNBOOK.md, PC_WRITER_R2.md, PC_STORAGE_E_DRIVE.md를 참조한다. 테마 업무에만 `codex/theme-fear-greed-integration-20261025`의 THEME_PLATFORM_STANDARD.md를 추가 참조한다. 특정 기능 문서의 제한을 다른 업무의 공통 조건으로 확대하지 않는다.

### 일반 소스 PR 병합 절차 (2026-11-29)
일반 소스 PR 생성·수정·Main 병합은 기존 Owner 승인 여부와 무관하게 별도 Owner 승인 없이 수행한다. 일반 소스 PR에는 자체 독립 리뷰 Gate, 운영 승인 manifest, 승인 댓글 재조회 또는 Owner 직접 병합을 필수 조건으로 적용하지 않는다. 기존 관련 CI와 GitHub 기본 보호 규칙을 사용하며, 병합 API에는 검증한 HEAD를 지정한다. 별도 독립 리뷰 도구는 선택적 검토에만 사용한다. 운영 PC 설치·실행·권한 변경 계약은 이 절차와 분리하여 유지한다. 승인 범위 확대는 기존 권한 규칙을 따른다.
## 2026-12-01 개발 차단 제거 — 현재 적용 범위

일반 소스 개발·PR에 운영 PC ACL/Task/설치 영수증·B 재승인·별도 독립 리뷰·CI 19종 전체를 전역 선행조건으로 요구하지 않는다. 소속 브랜치와 실제 Source 정본은 구분하며 최신 Main의 작업 브랜치를 사용할 수 있다. Main 뒤처짐은 실제 충돌과 구분하고, 과거 Workflow/Job 총수와 역사 승인 해시를 미래 코드의 개발 Gate로 쓰지 않는다. 이미 승인된 B 실행은 실제 검증한 명세를 재사용하며 정확한 효과·CAS·Claim·백업·복구·Public 인증은 유지한다. [현행 적용 기준](docs/operations/development-unblock-standard.md)을 우선하며 과거 사건별 지시는 역사 기록으로 해석한다.

## 2026-12-01 사용자 지시 — #4751 중복 검증 체계 폐기

Candidate/Standing Policy 추가 승인·15분 Preflight·중복 classifier·전용 중복 CI를 개발 또는 기존 승인 업무의 선행조건으로 다시 도입하지 않는다. 기존 Owner 인증·정확한 효과 명세·CAS·단회 Claim·백업/복구만 실제 효과 범위에서 유지한다. 과거 #4751 진행률·댓글의 추가 자동 설치 계획은 현행 완료 조건이 아니다.

## 2026-12-01 사용자 지시 — 독립 Controller A·B·C 전체 작업

독립 Controller를 읽기 전용 관측에 한정하지 않는다. A·B·C 읽기·쓰기·시스템 작업을 기존 등록 실행기에 연결하고 등급만으로 차단하지 않는다. `pc-independent` 요청은 독립 Watchdog가 처리한다. 이전 C 자동 허용목록 비활성은 이 독립 Controller의 등록 실행 경로를 차단하는 규칙으로 확대하지 않는다. 실제 Windows 권한·Owner 인증·정확한 효과 명세·공유 잠금·단회 Claim·백업·복구는 유지한다. [실행 계약](docs/operations/independent-controller-abc.md)을 따른다.

## Controller 작업의 재사용 진입점

Controller 설치·갱신·새 operation 작업은 [운영·갱신 재사용 절차](docs/operations/controller-operation-runbook.md)에서 시작한다. 기존 Manifest/요청 도구·완료된 실PC 증거를 재사용하고 실제 변경분만 검사한다. 매번 과거 이슈에서 생성 구조를 재조사하거나 완료된 공통 설치를 새 미완료 단계로 만들지 않는다. 이 문서 연결은 새 승인·전역 Gate가 아니다.

## 2026-12-01 GitHub DNS 제한 환경의 회귀 검증 (#5064)

GitHub 직접 접속이 DNS 제한으로 실패한 동일 실행 환경에서는 기존 인증 GitHub 연결 API를 첫 소스 확보 경로로 사용한다. 환경 변경 또는 직접 접속이 실제로 필요한 새 증거가 없는 한 git clone/fetch 및 직접 HTTPS 실패를 반복하지 않는다. 정확한 commit SHA의 소스·테스트·필요 의존성을 확보하여 로컬 Node.js로 검증하고, 불가능한 범위만 기존 Runner/CI로 분리한다. 상세는 [무료 대체 실행 절차](docs/FREE_TOOL_FALLBACK_RUNBOOK.md)를 따른다. 새 승인·Runner·Workflow·사전검사 Gate를 만들지 않는다.

불변 Git Tree·Blob 조회는 [무료 대체 실행 절차의 Git Tree·Blob 조회 대체 절차](docs/FREE_TOOL_FALLBACK_RUNBOOK.md#불변-git-treeblob-조회-대체-절차)를 따른다. 개별 파일 확보와 전체 Tree 완전성 검증을 구분하고, 조회 실패 범위만 격리하여 확보한 원본으로 작업을 계속한다.

**2026-12-04 공통 연구 실행:** 저장자료를 읽는 새로운 연구 export는 [공통 연구 실행 계약](docs/operations/independent-research-execution.md)의 `pc-independent-research`를 사용한다. 불변 source SHA·함수·인자·입력 읽기 범위를 요청에 담고 작업별 Controller 등록/설치·지원 요청 대기를 반복하지 않는다. 기존 쓰기·게시·복구는 기존 효과별 경로를 유지한다. 실제 실행 결과 회수 전에는 기능 완료나 데이터 부족을 단정하지 않는다.

**2026-12-04 상세 연구 결과 전달:** [공통 연구 실행·회수](docs/operations/independent-research-execution.md)의 비공개 저장소 전달을 사용한다. 공개 RESEARCH_RESULT의 privateDelivery.repository/path를 GitHub fetch_file로 읽으면 value 전체를 회수한다. 실행 성공만으로 상세 결과 수신 완료를 선언하지 않는다. 함수·결과 필드별 재등록/재설치와 기존 계산 재실행 없이 보존 결과 전달만 재개한다.

**시운전 종료·정규 운영 전환(2026-12-13):** 요청 범위 실제 기능 검증 완료 후 원장·Issue/PR을 정리하고 종료한다. 미래 반복 검증·비차단 개선은 추가 Gate가 아니다. 필수 기능 실패와 안전·무결성 위험은 제외하며 미입증 범위는 명시한다. [공통 정본](docs/PC_AUTOMATION_STANDARD.md#시운전-종료와-정규-운영-전환--2026-12-13-사용자-확정)을 따른다.
