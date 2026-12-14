# #6568 — 제한적 Cline 위임 및 혼합 실행 방침
2026-12-11 사용자 확정 · 적용 범위: #6568 전용 개발 작업

## 목표
Cline 사용률이 아니라 전체 개발 시간, 사용자 개입 및 재작업 비용을 줄인다. 기존 GPT–GitHub–PC 자동화와 무료 로컬 SDK/Ollama 연결 목표 및 기존 성공 증거를 유지한다.

## 역할 및 전환 기준
- ChatGPT: 실제 원인 분석, 작업 분해, 복합 설계, 완성 코드·시험 설계, 결과 판정.
- Cline: 단일 목적의 지정 파일 조회·검색·완성 코드 삽입·정확한 부분 편집·지정 시험 실행. 초기 권장 범위 1~2 파일/함수, 필요시 더 작게 분할. 이는 강제 한도나 신규 Gate가 아니다. 독립 검증 가능한 범위만 위임한다.
- 복합 모듈 연결, 인증·보안·복구 설계, 자율 전체 구현, 최종 완료 판단은 Cline에 위임하지 않는다. 직접 처리하는 편이 효율적이면 Cline을 생략한다.
- PowerShell: 격리 개발의 정확한 소스 반영 및 독립 시험. 기존 등록 자동 실행이 가능한 작업은 Controller 우선. 임의 원격 shell 허용목록 우회 금지.
- 기존 Controller/Watchdog/독립 유지보수기/GitHub: 각각 승인된 실행, 복구, 설치·갱신, 소스·원장·결과 회수 계약 재사용.
- 실제 diff, 해시, 문법, 관련 시험 및 실행 결과로 판단한다. Cline의 완료 주장 자체는 증거가 아니다. 문법·계약·범위 오류를 원인별로 처리하며 동일 조건의 반복 실패는 직접 구현으로 전환한다. 범위 외 변경은 보호·격리하고 정상본을 보존한다.
- 별도 작업 분류기·분배기·Controller·Runner·예약·유료 서비스는 추가하지 않는다. 복잡도 판단은 담당 ChatGPT가 한다. 기존 공통 지침과 권한 보호를 유지한다.

## 마지막 유효 완료점
R15 실패 및 복구: #6568 comment 7619244926. Operations SHA256 9D1870104C254DF97888EE1A6EADCEEF9F79906A07ED244B531CA102D9CC5884 복원, Windows 관련 회귀 23/23 PASS. 161개 기존 고유 성공 시험 유지(현재 전체 suite 재실행 아님). 실패 R15 모듈은 격리 증거로 보존, 배포 제외. 개발 통합 7단계 중 2/7 완료(28.6%); 이슈 본문의 원래 7개 실행 과제 완료율과 별개. 실제 운영 설치·신규 SDK 통합 추론 미완료.

## 다음 필수 실행
1. R16: 기존 Stage/Entry/Engine/Worker 인증 경계를 실제 SDK 호출과 연결한다. JSON·환경변수 자기 주장만으로 권한 인정 금지. 기존 dedicated Worker, pinned SDK 및 source-reader 재사용; 직접 Child 실행 거부 유지. 신규 모듈 문제로 무관 operation 로딩이 차단되지 않게 한다. 모의 승인/위조/변조/결과 실패·기존 회귀 검증.
2. Patch 비공개 저장·회수: 기존 zgmini-private-results의 인증된 전달 계약 재사용 검토(연구 실행기의 권한 제한 우회 금지). 정확한 request/source/hash, 원격 readback, 충돌 금지, 전달만 재개, 공개 결과 원문 제외. Cline 전용 전달 권한 및 실제 회수는 미검증.
3. 통합 검증 후 최신 main과 전용 브랜치 변경분을 정합화하고 기존 정책·Workflow·독립 유지보수 설치 경로 적용. 개발/CI/병합/설치/실제 실행 구분.
4. 기존 승인 범위의 실제 SDK/Ollama 자동 왕복 및 결과 회수 확인. 추론 종료·lease 해제 계약 확인. 자동 수신 미지원은 별도 기록.

개발 경로: %TEMP%\\ZGMINI-6568-CONTROLLER-DEV (현재 미커밋 작업 보호), 제품 개발 E:\\ZGmini\\VScode\\zgmini 별도. 이 문서 반영은 로컬 작업공간 동기화, 운영 소스 변경, 설치, 모델 호출 또는 구현 완료가 아니다. 기존 no-live-model 제한은 해당 개발 단계에 유지한다. 원래 7개 기술 선별 결정 유지.

## Development Host 실패 진단

DEV_HOST_EXECUTION_FAILED는 단독 원인이 아니다. 기존 결과의 stage=DEVELOPMENT_HOST와 cause.code/status/exitCode/signal/terminationVerified/cleanupFailed를 함께 읽는다. 원래 호스트 코드가 없으면 UNVERIFIED 및 diagnosticComplete=false다. stdout·stderr·stack·프로젝트 원문은 공개하지 않는다. 기존 공통 기술 결과 반환을 사용하며 모델·timeout·권한을 바꾸지 않는다.

#7051은 기존 호출부가 Host 하위 코드를 보존하지 않았다. 총 실행 시간이나 Ollama HTTP 200만으로 당시 TIMEOUT 또는 SDK 성공을 확정하지 않는다. 원본 요청을 다시 실행해 과거 원인을 복원했다고 보고하지 않는다. 당시 요청은 codex/2258-reference-cycle-20261213의 tests/earnings-r5-reference-cycle-2258.test.mjs 한 파일만 승인한 제안이며, 다른 브랜치의 새 구현 명세로 확대하지 않는다.
 
## 2026-12-13 — 요청·실행 capability 정합화 현행 기준

이 절은 위 2026-12-11 기록의 역사적 마지막 완료점과 당시 다음 계획을 보존하면서, #7080의 현재 구현·검증 계약을 명시한다.

### 정본 및 호출 경로
- 단일 기능 정의: `controller/cline-development-request-contract.mjs`의 `CLINE_DEVELOPMENT_CAPABILITIES`. 요청 준비 측 `tools/pc-job-request.mjs`, 실행/결과 측 `controller/operations.mjs` 및 Adapter/SDK가 같은 정의를 import한다. 한도·지원 상태를 각 호출부에서 별도 복사하지 않는다.
- 일반 GPT 채팅은 실제 분석과 작업 분해 후 기존 연결 GitHub 경로로 Owner-authenticated `pc-job` Issue를 제출한다. canonical title `pc-job`, label `pc-job`, compact `ZGMINI_PC_JOB_V1` body 및 고유 requestId를 사용한다. 요청에는 source repository/branch/SHA 및 exact approval manifest path/SHA를 연결한다.
- 기존 Controller Stager는 이벤트 Owner/Issue/manifest byte hash 및 scope를 확인하고 Stage→Entry→Engine→Worker→fixed Host→Child 순으로 실행한다. 새 요청 분배기·workflow·Runner를 추가하지 않는다.
- 기존 requester CLI는 `--prepare` 또는 `--submit`을 사용한다. Cline operation의 requiredStages는 현재 `proposal`만 허용한다. 예시: `node tools/pc-job-request.mjs --prepare <request.json> --required-stages proposal`. `test`, `apply`, `commit`, `pr`, `deployment`를 동시에 요구하면 API 호출 전 `DEVELOPMENT_CAPABILITY_UNSUPPORTED`로 거부한다. 제출 결과 SUBMITTED는 접수이지 실행·완료 증거가 아니다.
- 요청 JSON 작성과 제출은 동일 요청·manifest를 재사용한다. 결과/전달이 불명확할 때 기존 requestId·Issue·ledger·private delivery recovery를 먼저 읽고, 동일 효과를 재제출하거나 모델을 다시 실행하지 않는다.

### 실제 지원 범위와 한도
- 현재 operation은 **proposal-only**다. 최대 승인 파일 64개, instruction 16KiB, prompt 48KiB, output 256KiB, SDK maxTokensPerTurn 2048, maxIterations 1, tools/modelTools disabled. API timeout 180초, Host timeout 195초; Host input 512KiB, output 1MiB. 이 값은 서로 다른 단위이며 토큰/JSON byte를 임의 환산하지 않는다.
- Ollama 로컬 `qwen3:8b`와 pinned SDK 0.2.2 경로만 사용한다. 유료 API/fallback, 무단 모델 변경 또는 새 Runner는 추가하지 않는다.
- Branch `codex/…`와 `fix/…`의 안전한 중첩 경로를 허용한다. main/master, 잘못된 ref, 예약 이름, traversal, 절대경로, Git 메타데이터·승인 외 경로는 계속 거부한다.
- V2 partial edit은 각 파일의 pinned before SHA와 exact original text 매칭을 사용한다. 각 oldText는 정확히 한 번만 존재해야 하고 중복·겹침·누락·해시 불일치·승인 외 경로는 거부한다. 합성된 전체 after content와 hash는 기존 저장/전달 계약으로 반환한다. 기존 V1 full-file replacement도 계속 허용한다.
- SDK 0.2.2 transcript는 user prompt와 assistant text-only 응답을 검증한다. 여러 assistant text block은 순서대로 결합해 outputText와 대조한다. tool event, 잘못된 role/type, 요청 prompt 불일치, 최종 응답 불일치는 거부한다. 정확히 두 메시지만 허용하는 과도한 가정은 사용하지 않는다.
- capability 정의의 `proposalOnly=true`, `appliesFiles=false`, `executesTests=false`, `createsCommitOrPr=false`는 필수 표시다. Proposal 생성/검증은 실제 적용·시험·commit/PR·배포 완료가 아니다. 자동 채팅 재개도 보장하지 않는다.

### 결과 판정
- 결과 envelope의 기존 V1 호환성을 유지한다. `developmentStages`는 proposal 상태와 apply/test/commit-or-PR/deployment 상태를 각각 표시하며 실제 미실행 단계는 `NOT_EXECUTED`로 남긴다. `testProfile` 또는 요청에 적힌 시험 명칭은 시험 실행 PASS를 뜻하지 않는다.
- Stage/Host/Child 하위 원인, 단계, exit code, signal, terminationVerified, cleanupFailed, diagnosticComplete를 보존한다. 증거가 없으면 UNVERIFIED이며 추정 원인으로 채우지 않는다.
- private proposal 전달은 기존 비공개 저장소·requestId/source SHA/proposal SHA-256/byte count 기반 경로를 재사용한다. upload 실패는 보존된 proposal 전달만 복구하며 모델 재생성을 하지 않는다. 공개 결과에는 proposal source/patch를 노출하지 않는다.

### 2026-12-13 검증 현황
- 기존 Intake focused workflow에 Cline 전용 regression step을 추가했다. 새 Workflow/Runner는 만들지 않았다.
- SDK 무결성 pin 누락을 발견하고 request contract / patch validator / adapter / sdk 4개 파일의 실측 SHA-256으로 갱신했다. 해시 계산은 변경 전 Main 4개 파일의 기존 pin과 4/4 일치로 검증했다.
- Linux CI에서 고정 Windows Node 경로를 호출하는 2개 테스트는 Linux에서 명시적으로 skip하고 Windows에서 실행하도록 유지했다.
- PR HEAD `ac94599619febe03abcbe8aa7cadbe8fc1c77b07`의 Intake focused regression Run `49110819277`: Cline capability/compatibility step PASS, 전체 Intake regression PASS, existing approval, maintenance preflight, independent CAS suites PASS. Public Event Negative Contract, Public PC Failure Observer, Controller Audit, Agent Handoff Evidence, Consumption R5, Migration Inventory, Development lifecycle advisory도 해당 HEAD에서 PASS.
- D05 Readonly Source Tests Run `49110819256`은 실패했다. 실패는 변경하지 않은 `tests/writer-install-preimage-readonly.test.mjs:197`의 기존 Writer preimage manifest inventory가 `PREIMAGE_STAGE_MANIFEST_SCOPE_STOP`을 반환한 것이다. Cline 파일/테스트 범위 밖이며 해당 Writer manifest나 검사를 약화하지 않았다.
- Cline SDK/Ollama mocked CI와 Linux skip은 실제 등록 Windows PC의 Cline/Ollama 운영 추론 실행을 대체하지 않는다. Controller 설치 및 대표 실사용 왕복은 별도 기존 승인 B 설치/사후검사 경로 완료 후 확인한다.

### 마지막 완료점과 다음 행동
- 최신 Cline 전용 regression step 및 전체 Intake regression PASS: Run `49110819277`, HEAD `ac94599619febe03abcbe8aa7cadbe8fc1c77b07`.
- Public Intake 관측 pin과 필수 단계 목록은 새 workflow blob/8개 단계로 갱신했다. observer test fixture의 historical 7-step workflow 변환은 이전 Cline step line을 제거해 과거 pin을 보존한다.
- 다음 필수 행동: 해당 최신 관측 정합화 commit의 CI 결과를 확인한다. 변경 영향 내 CI가 통과하면 Draft PR #7082를 검토 후 일반 소스 PR 절차로 Main 병합한다. 운영 변경이 실제 필요하면 그 뒤 현재 설치 preimage와 보호 상태를 읽고 기존 승인 manifest/CAS/backup/independent Watchdog B 절차로 선택 설치한다. 설치 완료 전 실제 모델 run을 운영 완료로 주장하지 않는다.

## 2026-12-14 — #7271 실사용 TIMEOUT 원인과 수정 상태

- 원본 [#7271 결과](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7271#issuecomment-7694696903): Run 49259570999, Job 151549836824. Host 하위 결과 stage=DEVELOPMENT_HOST, cause.code=TIMEOUT, SIGTERM, terminationVerified=true, cleanupFailed=false. 시작/종료 시각 기준 약 198초. 모델 호출 수는 null이며 추론 완료·실패를 구분할 수 없다. 운영 쓰기/D1 쓰기 0, 보호 상태 해시 불변.
- 운영 소스 89e90e7c2677ca5a9d36e4e3abb381a9fbc9836e의 Host는 TIMEOUT_MS=195000, 종료 유예 5000ms. SDK API timeout capability는 180000ms.
- Cline SDK 공식 sdk/sdk/v0.2.2의 AgentRuntimeConfigWithProvider에는 providerConfig 필드가 없다. Agent provider-mode 생성자는 providerId, modelId, apiKey, baseUrl, headers, options를 분해해 createGateway({providerConfigs:[...]})에 전달한다. 따라서 Agent 생성자에 전달한 임의 providerConfig는 Gateway 공급자 설정으로 전달되지 않는다. GatewayProviderSettings에는 별도 timeoutMs가 정의되어 있다.
- 실제 수정: controller/cline-development-sdk.mjs에서 SDK Llms.createGateway를 사용하고, 고정 Ollama provider/model/baseUrl 및 canonical 180000ms timeout을 providerConfigs에 직접 바인딩한 뒤 prebuilt model을 Agent에 전달한다. Agent runtime의 apiTimeoutMs도 180000ms로 유지한다. Host 195초 한도는 유지하여 공급자 요청 timeout 뒤 종료/정리 여유를 둔다. 무조건 timeout 상향·모델 변경·fallback 추가 없음.
- 신규 테스트 tests/controller-cline-development-capability-alignment.test.mjs는 Gateway provider timeout, model binding, Agent API timeout, no-tool/max iteration 구성을 검증한다. 실제 네트워크/provider 호출은 하지 않는다.
- controller/operations.mjs child failure classifier에 SDK_GATEWAY_MISSING, SDK_MODEL_BINDING_MISSING를 추가해 binding failure가 구체 코드로 보존되도록 했다.
- 변경 커밋: 0364256b14e9b70d9a4a5c95bc626a7c3c190049, d55a82173ddc85e11564ac27a6be7b15ad8174e0, ca6b1c24a124ddb5c0a768114060028d19b5e17c.
- Draft PR [#7275](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7275) 생성. PR head ca6b1c24a124ddb5c0a768114060028d19b5e17c; 변경 파일 20개. PR 생성 직후 해당 SHA의 status/check 조회는 비어 있어 CI 실행 증거는 아직 없다.
- 통합 위험: 전용 브랜치는 현재 Main 대비 32 commits ahead / 168 commits behind, merge base aa528b2440799e4022fba36a5fcbbbf46c421036. PR은 draft이며 GitHub mergeable=false. 최신 Main과의 통합/충돌 검토 및 PR CI가 선행되어야 한다. 오래된 브랜치를 강제 rebase/병합하거나 운영 설치하지 않는다.
- 다음: PR workflow run/status를 확인하고 Cline focused regression 실행 결과를 확보한다. CI가 통과하고 최신 Main 통합을 안전하게 해결한 뒤에만 기존 승인된 Controller 선택 설치/운영 검증으로 이어간다. #7271 원본 요청을 재실행하지 않는다.

### 2026-12-14 회귀 보강 및 CI 재조회
- `tests/controller-cline-development-child-failure-diagnostic.test.mjs`에도 `SDK_GATEWAY_MISSING`, `SDK_MODEL_BINDING_MISSING`의 실제 보존 검증을 추가했다. commit `ed471eb871be0364328b42b956b71a9ab38eeee3`.
- Draft PR #7275 최신 head `6a0b28936f818fd5266f0106edcc692c40532899`에 대해 Checks API는 `total_count=0`, Actions runs API의 `event=pull_request`도 `total_count=0`. status/check PASS가 아니라 현재 실행 기록 자체가 없다.
- 브랜치 최신 head는 후속 테스트 커밋 반영 뒤 다시 확인해야 한다. PR draft/mergeable=false 유지. 수동 workflow dispatch 도구가 연결되어 있지 않아 이 대화에서 강제 CI 실행은 불가능하다.

### 2026-12-14 최종 원장 스냅샷
- diagnostic regression commit `ed471eb871be0364328b42b956b71a9ab38eeee3`; 실행계획 문서/CI readback 기록 commit `c7f64a62679e2b8395544eb293bebd947485e118` 이전 내용까지 반영.
- 최신 비교 시점 branch `codex/cline-development-capability-alignment`: ahead 35 / behind 169, merge base `aa528b2440799e4022fba36a5fcbbbf46c421036`; Draft PR #7275의 base SHA `12e24aa5180b91d617c19d93216678fa257164ef`, head SHA `c7f64a62679e2b8395544eb293bebd947485e118`, mergeable=false.
- 최신 head의 Checks API `total_count=0`, Actions runs API `event=pull_request` `total_count=0`. CI 미실행 상태이며 PASS로 표시하지 않는다. 현행 도구 연결에는 workflow_dispatch 실행 기능이 없다.
- 다음 담당 실행은 최신 Main과 21개 변경 파일의 3-way 영향 검토 후 안전한 통합 기준을 확보하는 것. 단순히 branch behind 수치가 큰 이유로 reset/rebase/cherry-pick을 자동 수행하지 않는다.
