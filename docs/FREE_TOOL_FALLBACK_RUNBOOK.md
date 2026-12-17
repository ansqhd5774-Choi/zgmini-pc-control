# 유료 도구 미사용 시 무료 대체 실행 절차 — 2026-12-01

## 운영 PC GitHub CLI 증거 재사용 — 2026-12-17

운영 PC의 GitHub CLI는 설치·실행·특정 저장소 인증 조회가 확인돼 있다. [환경별 판정과 실제 경로·버전](operations/github-cli-environment-evidence.md)을 따른다. 일반챗의 연결 도구 한계, 다른 컨테이너의 `command not found`, PATH 차이, GitHub API 401/403/404를 PC의 미설치로 확대하지 않는다. 실제 변경 근거가 없으면 이 증거와 기존 연결을 재사용하며 CLI 재설치·추가 승인·매번 설치 점검을 선행조건으로 만들지 않는다.

## 목적과 원칙

유료 플러그인·유료 브라우저·구독형/크레딧 과금 도구 없이 ZGMINI 개발·진단·운영을 계속하기 위한 절차다.

- 무료 체험·기존 구독·보유 크레딧도 유료 기능 사용 예외가 아니다.
- 새 유료 서비스, 외부 계정, hosted Runner, Workflow, 예약/폴링, 중계기, 서비스 계정을 대체 수단으로 신설하지 않는다.
- 기존 연결·설치·검증된 무료 경로와 유효한 성공 증거를 우선 재사용한다.
- 대체 경로가 없으면 해당 단계만 `AUTOMATION_BLOCKED` 또는 `BLOCKED`로 기록한다. 독립적인 분석·코드 수정·로컬 테스트·문서 작업은 계속한다.
- 기존 승인 효과, A/B/C 범위, 고정 allowlist, Owner 인증, CAS, 단회 Claim, 백업·복구, 비밀정보 보호를 우회하지 않는다. 이 문서는 새 실행 권한을 부여하지 않는다.

## 업무별 무료 대체 경로

| 업무 | 1차 무료 경로 | 실패 시 대체 | 완료 증거 / 한계 |
|---|---|---|---|
| 저장소 코드·문서 읽기 | 기존 GitHub 연결 | 이미 인증된 로컬 checkout에서 정확 branch/SHA 확인. 공개 저장소는 GitHub 공식 API 또는 raw 파일 HTTPS GET으로 읽기 전용 조회 | 저장소·branch·SHA·경로. 비공개 저장소는 공개 HTTPS로 우회할 수 없음 |
| Issue·PR 조회 | 기존 GitHub 연결 | 공개 자료만 공식 GitHub 웹/API 읽기 전용 | Issue/PR 번호, 댓글, HEAD/merge SHA |
| Issue·PR 쓰기 | 기존 인증 GitHub 연결 | 이미 인증된 로컬 git/API 경로가 있을 때만 사용 | 원본 Issue/PR readback. 인증 쓰기 경로가 없으면 쓰기만 BLOCKED; 수정·댓글·병합을 주장하지 않음 |
| 코드 구현·단위시험 | 기존 checkout, 고정 런타임/패키지, 저장소 테스트 | 기존 Node test/lint/검증 스크립트와 로컬 도구. 의존성 설치는 lockfile·기존 CI 절차만 사용 | 명령·테스트·종료 코드·branch/SHA. 새 유료 IDE·테스트 SaaS 금지 |
| 소스 PR CI | 기존 GitHub Actions와 필수 검사 | 동일 SHA의 유효한 성공 결과 재사용, 영향받는 누락 검사만 기존 Workflow에서 실행 | 정확 PR HEAD Run/Job과 merge SHA. 전체 CI를 새 Gate로 만들지 않음 |
| 독립 Controller A·B·C (운영 PC 기본) | 기존 `pc-independent` 요청 → 독립 Watchdog → 등록된 A operation/기존 B Maintenance Receiver/등록된 C 실행기 | 기존 receipt/Claim reconcile → 동일 등록 범위 내 필요한 신규 고유 요청만 제출. 추가 권한·임의 명령 금지 | 기존 영수증·requestId·executionRoute 및 A 결과 또는 B/C 설치·실제 효과 증거. 독립 Controller 활성화가 모든 operation의 PASS는 아님 |
| 일반 운영 PC A급 읽기 (기존 허용 경로 유지) | 기존 `pc-job` Issue → Actions → 고정 Controller → 운영 Runner 6개 → JSON/TXT 회수 | 독립 경로에서 해당 operation이 등록되지 않았고 일반 경로의 정확한 허용 계약이 확인된 경우에만 기존 경로 이용 | 원본 Issue/Run/attempt, 실제 Runner/host, status/code, JSON/TXT. queued/CI PASS는 기능 PASS가 아님 |
| 승인 B급 설치/갱신 | 기존 승인 manifest와 설치된 독립 유지보수 Receiver | 승인 범위 안에서 manifest/source SHA/CAS/백업·복구와 Receiver 지원 operation 재사용 | manifest SHA, source SHA, Claim/lease, pre/postimage, 설치·사후검사. A 경로로 B 권한 우회 금지 |
| C급 관리자·보안·시스템 효과 | 현행 C급 승인·실행 계약 | 계약이 사용자 직접 인증/실행을 요구하는 단계만 사용자 직접 처리. 독립 코드·문서·격리 테스트는 계속 | 효과별 승인과 실제 결과. 무료 대체를 이유로 C급 자동 실행/A·B 위장 금지 |
| Cloudflare 읽기 | 운영 PC `w05-cloudflare-deployment-readonly`와 기존 Wrangler OAuth의 고정 공식 REST API GET | 유효한 JSON/TXT 재사용. 새 조회가 꼭 필요할 때만 기존 등록 경로로 고유 요청 1회 | Deployment/Version/traffic/domain 결과. 읽기를 배포/DNS/D1 쓰기로 확대 금지 |
| 공개 기술 조사 | 공식 공급자 문서·공개 API·기본 제공 무료 웹 검색 | 공식 URL 직접 HTTPS GET 또는 저장소에 보존된 원본 자료 | 출처 URL·조회 시각·버전. 로그인/유료 자료는 확인된 공개 범위와 미확인 범위 분리 |
| 결과 회수 | 원본 GitHub Issue 댓글 및 기존 JSON/TXT 경로 | 기존 Run/artifact/receipt 조회·재사용. 댓글 실패 시 원본 상태를 재조회한 뒤 기존 계약으로 기록 | 원본 Issue/Run/requestId와 결과 식별자/SHA. 댓글 ACK는 실행/타 대화 수신 증거가 아님 |

**운영 PC 자동화 우선순위:** 이미 실제 A·B·C 수신 경로가 실증된 독립 Controller를 먼저 확인한다. 해당 작업이 미등록이면 일반 Runner의 기존 허용 operation 또는 기존 유지보수 Receiver 계약을 조사한다. 어느 인증된 경로도 해당 효과를 지원하지 않으면 해당 단계만 `AUTOMATION_BLOCKED`로 남기고 최소 소스/계약 개선을 진행한다. 사용자 CMD·ZIP 실행은 일반 자동화 대체 경로가 아니며, 실제 사용자 Windows 인증이 필요한 C급 단계 또는 사용자가 별도 요청한 수동 작업만 예외다. [공통 표준 §4](PC_AUTOMATION_STANDARD.md#4-pc-직접-접근이-없는-경우--독립-controller-상용-운영-우선-2026-12-02)를 따른다.

## 표준 실행 순서

1. **효과 분류:** 코드/문서, GitHub 조회·쓰기, PC A 읽기, 독립 Controller, B 설치, C급 효과, 공개 조사 중 하나로 분류한다.
2. **기존 증거 확인:** 동일 대상·효과·SHA·시점의 Issue/Run/receipt/JSON/TXT가 있으면 재사용한다.
3. **1차 무료 경로:** 실제 연결·권한·대상 호스트·지원 operation을 확인하고 표의 1차 경로를 사용한다.
4. **무료 대체 경로:** 도구 가시성/연결 문제에 한해 표의 대체 경로를 선택한다. 동일 권한·대상·효과를 제공하는지 확인한다.
5. **실패 범위 격리:** 대체 경로가 없거나 권한이 없으면 정확한 실패 단계와 코드를 기록한다. 비공개 데이터 접근을 공개 API로 우회하거나 새 인증을 만들지 않는다.
6. **독립 작업 계속:** 막힌 운영 실행/비공개 쓰기와 무관한 분석·패치·로컬 테스트·공개 문서 조사·Issue 정리는 진행한다.
7. **실제 결과 확인:** 코드, CI, 병합, 설치, Runtime, 저장, 게시, API/UI 완료를 서로 구분해 원본 증거로 검증한다.

## 실패 상태별 조치

| 상태 | 판정 | 다음 행동 |
|---|---|---|
| GitHub 연결 도구 일시 오류 | `AUTOMATION_BLOCKED` (연결 단계) | 공개 자료만 공식 HTTPS 읽기로 대체. 비공개 쓰기는 기존 인증 경로 복구 전까지 해당 단계만 보류 |
| GitHub API 401/403 | `ACCESS_DENIED` 또는 `AUTOMATION_BLOCKED` | API·권한·저장소 공개 여부 구분. 토큰/권한 신규 발급이나 보호 우회 금지 |
| Runner offline/queued | 실행 미확정 | 기존 Run/attempt·Runner/host·receipt 확인. PC 기능 실패로 단정하지 않고 독립 소스 작업 계속 |
| 미지원 Controller operation | 실제 반환 코드(예: `OPERATION_NOT_ALLOWED`) | 설치 allowlist/지원 operation 확인. 승인된 등록·소스 개선은 진행하되 임의 shell/다른 operation 우회 금지 |
| timeout/응답 불명 | `STATE_UNKNOWN` | 같은 requestId 재제출 금지. 기존 receipt·Issue·Run·결과를 reconcile |
| 무료 공개 근거 부족 | `UNVERIFIED` | 입증된 범위만 보고하고 미확인 사실 추정 금지 |
| 대체 경로 없음 | 단계별 `BLOCKED` | 차단 대상·필요 연결/권한·영향만 기록하고 독립 작업 계속 |

## 불변 Git Tree·Blob 조회 대체 절차

기존 인증과 이미 확보한 원본을 재사용한다. 다음은 조회 방법 선택 기준이며 새 승인이나 필수 실행 Gate가 아니다.

1. 기존 checkout·Git 객체·저장 원본에서 대상 commit SHA와 필요한 경로를 확인한다. 전체 목록이 필요하면 기존 Git 객체에서 `git ls-tree -r --full-tree <commit> -- <scope>`, 원본은 `git cat-file blob <blob-sha>`를 사용한다. Git 객체가 없는 환경에서 같은 DNS 실패를 반복하지 않는다.
2. 기존 인증 GitHub 연결에서 commit의 root tree SHA와 Tree API 조회 기능을 확인한다. recursive 응답의 truncated=true이면 하위 tree SHA별 비재귀 조회로 필요한 범위를 완성한다. 도구가 Tree 읽기를 지원하지 않으면 생성 API로 대체하지 않는다.
3. Tree 조회가 불가능하면 불변 commit SHA 기준 Contents API로 필요한 파일을 확보하고 반환된 Blob SHA로 기존 Blob API를 이용한다. 디렉터리 목록이 지원되면 필요한 하위 디렉터리까지 조회한다. 개별 파일 성공을 전체 Tree 완전성으로 간주하지 않는다.
4. 확보한 원본 바이트를 실행 환경에 저장하고 Git blob 해시와 파일 SHA-256을 구분하여 검증한다. 출력 잘림·요약·오류 응답은 원본으로 사용하지 않는다. 이미 확보한 증거를 재사용하여 변경분 분석과 독립 작업을 계속한다.
5. 전체 Tree가 필요한데 증거가 불완전하면 해당 검증만 미완료로 기록한다. 기존 인증 경로와 기존 checkout/Runner의 적합한 조회 경로가 모두 불가능할 때만 해당 단계의 AUTOMATION_BLOCKED를 기록한다. HTTP 400만으로 권한 차단을 확정하지 않는다.

기존 작업 원장에 저장소, commit SHA, 조회 범위, root/subtree SHA(확보 시), 경로별 Blob SHA, 원본 SHA-256 및 로컬 경로(확보 시), 조회 방법, 실제 응답/오류, 누락 범위와 다음 실행을 기록한다. 결과는 전체 범위 검증 완료 / 개별 파일 확보 / 부분 조회 / 조회 불가로 구분한다. 파일 존재 확인은 승인 계보 또는 운영 설치 검증을 대신하지 않는다.

실제 사례: #5137의 d3cdc35afaf0d741b51ff29e7890b2a2372372a6 조회에서 기존 인증 API로 필수 파일 9개와 Blob SHA를 확보했으나 연결 도구에 Tree 읽기 기능이 없고 commit 응답에 root tree SHA가 없었다. 결과는 개별 파일 확보 9/9이며 전체 Tree 미검증이다. 기존 Git 객체 조회는 후속 경로이며 성공으로 기록하지 않는다. [작업 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5137#issuecomment-7317270019).

## 금지되는 대체 방식

- 다른 유료 브라우저/플러그인/크레딧 서비스로 전환
- 인증 실패를 이유로 새 토큰·계정·외부 중계 서비스 임의 생성
- Runner 대기를 이유로 새 hosted Runner·예약·Workflow·폴링·원격 제어 신설
- A 읽기 경로로 B/C 쓰기, 다른 효과에 B manifest 재사용
- 불명확한 요청을 같은 ID로 재실행하거나 일반 `pc-job`으로 중복 제출
- 도구 연결 실패를 PC 기능 장애로 보고하거나 queued/CI/댓글만으로 운영 성공 선언
- 대체 수단 탐색 중 운영 데이터·승인 범위·보안 설정·정상 상태 변경

## 결과 보고 형식

- **원래 작업:** 수행하려던 기능/효과
- **무료 경로:** 실제 기존 도구·실행기·공식 API와 대상
- **대체 이유:** 1차 경로의 실패 단계와 실제 코드
- **결과:** 성공/부분 성공/BLOCKED/STATE_UNKNOWN
- **증거:** branch/SHA, Issue/Run/requestId, JSON/TXT 또는 공식 URL
- **남은 작업:** 막힌 단계와 계속 진행하는 독립 작업

**완료 기준:** 기존 무료 경로로 실제 결과를 확인했거나, 대체 경로 부재를 정확한 단계에 한정해 기록하고 독립 작업을 계속하는 상태다. 문서 추가만으로 모든 경로가 실PC에서 성공한다고 주장하지 않는다.

## GitHub DNS 제한 환경의 회귀 검증 (#5064)

- 기존 인증 GitHub 연결 API를 우선 사용한다. 동일 실행 환경에서 확인된 DNS 실패는 재사용하고 환경 변경 또는 직접 접속이 필요한 새 증거가 없으면 git clone/fetch, 직접 HTTPS 접속을 반복하지 않는다.
- 검증 대상 commit SHA를 고정하고 해당 SHA의 원본 소스·테스트·전이 의존성 및 필요한 설정을 확보한다. 일부 파일만 확보한 경우 전체 checkout이나 전체 회귀 PASS로 표현하지 않는다.
- 로컬 Node.js에서 가능한 관련 회귀 검증을 실행한다. Git 메타데이터, 미확보 의존성 또는 실제 Windows 환경이 필요한 검사만 기존 승인 Runner/CI 경로로 분리한다. 인증·운영 보호 및 정확한 HEAD 검증은 유지한다.
- DNS 제한은 해당 접근 경로의 환경 제약으로 기록하며 기능 장애나 전체 작업 BLOCKED로 확대하지 않는다. 이미 확인한 제한을 매 작업마다 새 장애로 보고하지 않는다. 새 승인·Runner·Workflow·사전검사 Gate 또는 유료 도구를 추가하지 않는다.

## Contents API 실패 시 Git Tree/Blob 대체 조회 (2026-12-02)

- Contents API 404/400 또는 조회 제한만으로 권한 차단·Controller 장애를 확정하지 않는다. 병렬 조회는 파일별 결과를 보존한다. 같은 실패 명령을 반복하지 말고 기존 인증 경로로 대상 commit SHA를 고정하여 `GET /repos/{owner}/{repo}/git/trees/{commitSha}?recursive=1`을 즉시 조회한다.
- `truncated=true`이면 필요한 하위 tree SHA를 `GET /repos/{owner}/{repo}/git/trees/{treeSha}`로 좁혀 조회한다. 완전한 해당 경로 tree에서만 파일 부재를 확정한다. tree 접근 실패는 파일 부재와 구분한다.
- 존재하는 파일의 정확한 blob SHA를 확보하고 기존 인증 `GET /repos/{owner}/{repo}/git/blobs/{blobSha}` 또는 고정 commit의 Contents API로 원본을 읽는다. base64는 원본 바이트로 복원한다. 확보한 파일과 기존 증거로 변경분 분석을 같은 작업에서 계속하고 실행 검증이 필요하면 공통 정본의 소스 materialization 기준을 적용한다.
- 대체 경로까지 실패한 경우에만 해당 단계의 응답 코드·대상 SHA/경로·영향 범위·다음 실행 명령을 기록하고 독립 작업을 계속한다. 새 인증·권한·Runner·Workflow·Gate를 만들지 않는다.

실제 #5064 사례: 기존 운영 기준 `d3cdc35afaf0d741b51ff29e7890b2a2372372a6`와 Main 당시 `613a2623aff2f8305bd4ed367e8567a16194addb`의 recursive tree 조회가 모두 성공했고 truncated=false였다. 기존 tree에는 `controller/process-inventory-readonly.mjs`가 없었고 Main에는 blob `25c105aadd5d86c8e5f05cf38cfd19ac57badc44`가 존재했다. 기존 config/dispatcher와 Main의 원본 조회를 계속해 신규 operation 2개 및 최소 변경 후보를 식별했다. 이는 Git 소스 관측이며 현재 PC preimage 또는 설치 성공 증거가 아니다. 최초 병렬 404의 개별 실패 응답은 보존되지 않았으므로 그 요청의 정확한 원인을 단정하지 않는다.

## 예약 자동화 조회의 Action not found 처리

### 대상과 실패 위치 분리

ChatGPT 예약 작업, Codex 앱 자동화, GitHub Actions를 먼저 구분한다. 현재 도구 목록은 대화마다 다를 수 있으며 다른 대화의 도구 이름이 현재도 존재한다고 가정하지 않는다. 내부 도구 이름을 영구 계약으로 만들지 않는다.

- 실제 반환이 HTTP error prior to action invocation 및 404: Action not found이면 기능 호출 전 연결·등록·라우팅 단계의 실패로 기록한다. 원격 내부 원인은 미확정이다.
- 특정 작업을 찾지 못했다는 정상적인 업무 응답과 위 호출 전 오류를 구분한다. 404만 보고 작업 ID 오류라고 확정하지 않는다.
- 인증·연결·승인이 필요하다는 응답은 해당 도구의 공식 안내를 따르며 다른 도구로 권한을 우회하지 않는다.

### 기존 읽기 전용 대체 경로

1. 기존 실패 기록의 도구 이름, 대상 종류, 전달 ID, 비민감 인자, 오류 코드·문구를 확인한다. 동일한 실패 호출은 반복하지 않는다.
2. 현재 제공되는 공식 도구에서 동일 대상의 조회 기능을 확인한다. ChatGPT 예약 작업의 공식 automations_peek가 제공된다면 현재 스키마의 jawbone_id에 정확한 기존 ID를 넣고 필요한 경우 include_recent_runs:true로 조회한다. 다른 환경의 get/automation_id 규격을 그대로 복사하지 않는다. 기능이 노출되지 않으면 이름을 만들어 호출하지 않는다.
3. Codex 자동화는 앱의 실제 제공 조회 기능과 기존 ID를 사용한다. GitHub Actions는 기존 GitHub Run/Job 조회를 사용한다. 다른 대상의 조회 결과를 대체 증거로 삼지 않는다.
4. 동일 ID 조회가 성공하면 ID 유효성과 그 시점의 실제 상태를 증거로 남긴다. 연결 문제로 삭제·소실됐다고 한 과거 추정은 정정한다. 유효한 증거는 도구·관측 시각·범위와 함께 재사용하고 무관한 개발을 계속한다.
5. 공식 대체 조회가 없으면 해당 대화의 조회만 AUTOMATION_BLOCKED로 표시한다. 결과 확인이 필수인 단계만 제한하며 독립적인 코드·시험·PR·문서 작업을 중지하지 않는다. 실제 접근 제한을 무시하거나 조회되지 않은 실행을 성공으로 가정하지 않는다.

### 결과 해석과 금지 행동

예약 활성화는 실행 성공이 아니다. 실행 기록 completed는 스케줄러의 종료 상태이며 감시 대상 Cline 구현·시험·배포 성공이 아니다. 최신 결과의 실패 표시 없음도 업무 완료를 증명하지 않는다. 별도 실제 업무 증거가 있어야 업무 상태를 판정한다.

조회 실패만으로 예약을 생성·삭제·재생성·중지·재개·수정하거나 업무를 재실행하지 않는다. 연결 조회를 고치기 위해 Controller 설치, Runner 추가, 새 Workflow/폴링/예약, 사용자 수동 실행, Owner 재승인을 추가하지 않는다. 기존 일정·프롬프트·실행 환경을 유지한다.

### 확인된 사례와 미해결 범위

원래 일반챗은 mcp__Automations__get에 automation_id를 전달했고 호출 전 Action not found를 보고했다. 그 대화의 규격과 일치했다는 사용자 제공 기록은 있으나 원격 내부 로그는 확인하지 못했다. GPT의 잘못된 인자 작성이나 서버 전체 장애로 확정하지 않는다.

이 대화에서는 공식 peek 조회가 동일한 기존 예약 ID를 찾았으며 활성 상태와 최근 실행 completed를 확인했다. 관측된 최근 실행 완료 시각은 2026-12-13T07:32:33.759352Z였다. 이는 해당 관측 시점의 증거이며 이후 상태를 고정하지 않는다. 예약 프롬프트·개인 작업 목록·원문 결과·작업 ID는 공개 문서에 복사하지 않는다.

정상 대체 조회가 확인된 것은 기존 get 연결 복구를 뜻하지 않는다. 이 지침은 호출 선택·오류 분류·반복 방지의 프로젝트 측 보완이며, OpenAI 서버 도구 등록·라우팅을 수정하거나 모든 GPT의 준수를 강제하지 못한다. 해당 제공 측 문제는 실제 실패 기록을 보존해 #7057에서 추적한다. 공식 지원 접수 경로가 현재 도구에 제공되지 않으면 외부 신고 완료로 보고하지 않는다.
