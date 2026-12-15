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
- Ollama 응답 시작 제한은 SDK의 `AgentConfig.apiTimeoutMs`만으로 설정되지 않는다. 실제 gateway는 별도 `ProviderConfig.timeoutMs`를 Ollama transport에 전달하며, 미설정 시 공급자 기본 300초가 Host 195초보다 길 수 있다. 개발 SDK는 두 필드를 동일한 canonical API timeout(180초)으로 결합해 Host 종료보다 먼저 공급자 timeout을 반환하도록 한다. timeout은 응답 시작 제한이며 전체 스트림 생성의 상한은 기존 Host가 유지한다.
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

## 2026-12-13 — Main 병합 및 운영 설치 순서 갱신

### 최신 source/CI 기준
- PR #7082는 merge SHA `f14f490994f10d61cba6ad13d717078b8b04057a`로 Main 병합됐다. 현재 Main `95dec1421b5565297471f8c4a9f89563f404ba7e`는 merge commit의 후손(ahead 3 / behind 0)이다. 045dd7f는 병합 직후 확인한 중간 Main이다. 위의 PR HEAD/CI 기록은 역사적 증거로 보존한다.
- 최종 HEAD `f050e13ca3fa8cd158a040bb9e0bde8c8c94e959`의 [Intake focused regression Run 49111072672](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49111072672)은 전체 Job SUCCESS. Cline 관련 22개 테스트 파일 통합 명령은 258 tests / 256 PASS / 0 FAIL / 2 SKIP. 2 SKIP은 Linux에서 실행할 수 없는 Windows Host/Child 테스트이며 Windows 실제 운영 검증을 대체하지 않는다.
- [D05 Readonly Source Tests Run 49111072636](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49111072636)은 실패. 변경하지 않은 `tests/writer-install-preimage-readonly.test.mjs:197`의 기존 `PREIMAGE_STAGE_MANIFEST_SCOPE_STOP`이다. Cline 변경과 다른 Writer preimage 범위이므로 본 작업에서 검사/manifest를 수정하거나 완화하지 않는다.

### 현재 운영 설치 및 공유 B 순서
- 가장 최근 완료된 Controller 설치는 [#7077](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7077), actual/target `9a9f56c92001795ba849d4ad87008233fd7b87d0`, protectedStateUnchanged=true, workflowEnabled=true이다.
- 별도 SEC 업무의 Controller B 요청 [#7106](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7106), requestId `pc-update-22920000-0000-4000-8000-000000000001`, target `ade0da5467ffc27e43ffb2b4d97954cfef4f6e24`가 installedSha `9a9f56c...`를 기준으로 접수·검증됐으며 현재 `QUEUED / INDEPENDENT_MAINTENANCE_PENDING`이다. 같은 Controller 설치 자원이므로 완료 또는 최종 실패/lease reconciliation 전 다른 B 설치를 제출하지 않는다.
- #7106은 `config/operations.json` 및 `controller/operations.mjs`를 포함한다. 그 target overlay의 operations 파일은 Main 파일과 다르고 #7082의 신규 Cline `developmentStages` 연결을 포함하지 않는다. 기존 immutable 요청/Manifest는 수정하지 않는다. #7106 완료 후 실제 설치 SHA와 파일 preimage를 재조회하고 그 새 SHA를 부모로 하는 단일-parent Cline overlay를 별도 구성한다.
- 다음 Cline overlay는 #7080에서 승인된 변경에 한정해 실제 target/controller diff·파일 SHA·import closure·rollback·postcheck를 구성한다. #7106 설치 후 바뀐 preimage에 맞춰 재계산하며 9a9f 기준 Manifest를 복사하지 않는다.

### 남은 운영 검증
1. #7106 원본 B receipt/Run/backup/install result 및 postcheck를 읽어 current installed SHA를 확정한다. QUEUED/UNKNOWN이면 원본 요청을 재전송하지 않고 기존 Claim·lease로 재개한다.
2. 새 baseline 위에 Cline capability 파일의 정확한 selective overlay/Manifest를 만들고 기존 independent Watchdog B 경로로 단회 반영한다.
3. 실제 installed source/readback 및 보호 상태를 확인한 후, 승인된 proposal-only 범위의 대표 Cline/Ollama 실행 1건으로 V2 부분 편집·요청/실행 capability stage 결과·private artifact 회수를 검증한다. 미실행 단계는 NOT_EXECUTED로 남기고 실제 적용/시험/PR 완료로 과장하지 않는다.

현재 판정: Main source merge 및 관련 회귀 완료; D05 Writer 실패는 NON_BLOCKING; 운영 Controller 반영 및 실제 신규 Cline 모델 왕복은 미완료.

## 2026-12-14 — SDK 0.2.2 Ollama provider timeout correction

- The prior SDK initializer passed `providerConfig` to `new Agent(...)`. In pinned SDK tag `sdk/sdk/v0.2.2`, `AgentRuntimeConfigWithProvider` does not define this property; the constructor resolves provider settings from the provider-mode fields and passes `providerId`, `apiKey`, `baseUrl`, `headers`, and `options` to `createGateway`.
- The SDK's `GatewayProviderSettings` separately defines `timeoutMs`. The fixed initializer now obtains `Llms.createGateway` from the pinned `@cline/sdk`, configures one fixed local Ollama provider with `timeoutMs=CLINE_DEVELOPMENT_CAPABILITIES.apiTimeoutMs`, creates the model through `gateway.createAgentModel`, then supplies that prebuilt model to `Agent`. Agent `apiTimeoutMs` stays 180000ms; Host timeout stays 195000ms with its existing close grace.
- The existing SDK integrity contract verifies four exact source files. Its SDK source hash was updated to SHA-256 `1bc0f03c9b711574b0a779aafb128e4ef7628710bed493817356ac9424c6f1a3` and verified against the exact branch file bytes. Historical approval manifests are immutable and retain the previous SHA; they are not rewritten. Any future B install must use a newly built exact manifest against the then-current installed preimage and the existing single-owner B/Watchdog path.
- `tests/controller-cline-development-capability-alignment.test.mjs` now asserts Gateway provider timeout, provider/model/base URL, model selection, prebuilt Agent model, Agent API timeout, one-iteration bound and disabled tools. `tests/controller-cline-development-child-failure-diagnostic.test.mjs` verifies both new binding failure codes survive the fixed diagnostic allowlist. Tests use a mocked SDK Gateway; no network/provider invocation is claimed.
- The branch `fix/cline-sdk-provider-timeout-20261214` is based directly on current `main` to avoid replaying the old, 169-commit-diverged feature branch. Most #7080 functionality files were confirmed byte-identical between old branch and current `main`; only the outstanding runtime timeout fix, its SDK pin, failure-code allowlist, focused tests and this record are carried forward.
- The previous B installation plan records #7106 as `QUEUED / INDEPENDENT_MAINTENANCE_PENDING` against the shared Controller installation resource. Do not submit a second overlapping B installation. Source PR/CI can proceed independently; Controller installation and live Ollama verification remain deferred until #7106 is reconciled and the new exact preimage/manifest is prepared.

## 2026-12-14 — Gateway SDK runtime selective overlay prepared

- Source fix PR [#7280](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7280) merged as `a8b2798897b9e7c206ad70ec28df54bb0fb011f2`; 8 PR checks succeeded, including Intake focused regression and Cline compatibility. This confirms source/CI only, not a live Controller deployment.
- Latest confirmed installed Controller preimage is #7278 successful B result `3c3fcd5e61c835f5d1959dc1630f8d0de6c5ef84`. Its SDK initializer still contains the older `providerConfig` argument; the correct Gateway runtime fix is therefore a separate four-file selective Controller overlay.
- Exact overlay branch `codex/cline-sdk-gateway-runtime-overlay-20261214`, sole base `3c3fcd5e61c835f5d1959dc1630f8d0de6c5ef84`, target `6e97b48bb659aad451501cbe6b734d52ea822f5e`. Changed files only: `controller/cline-development-child.mjs`, `controller/cline-development-sdk-integrity.mjs`, `controller/cline-development-sdk.mjs`, `controller/operations.mjs`. Installed-to-target compare contains exactly these four files.
- Exact file SHA-256 values are recorded in the matching `approvals/controller-selective-targets/<targetSha>.json` and `approvals/controller-updates/<targetSha>.json` files in the pin PR. No old approval manifest is modified.
- The operation updates only the existing Cline SDK provider-timeout binding, its four-file integrity pin, the approved-child test injection signature and bounded diagnostic allowlist. It does not alter Host deadline, model, iteration count, tool policy, proposal-only scope, approval, or operational business data.
- Controller B installation is DEFERRED while independent B request #7297 (`pc-update-2258a1b2-c3d4-4e5f-8a6b-14d61214a001`) remains QUEUED against the shared Controller resource. Do not submit a competing B request. After #7297 is reconciled, reread actual installed SHA and use this exact manifest only if its installedSha still matches; otherwise regenerate a child overlay and pin against the new exact preimage.
- After install, verify exact ACTUAL/TARGET Controller SHA, protected-state hash, workflow enabled, and `core-status` postcheck result. Then use a new unique approved A request (never #7271) to confirm Gateway SDK/Ollama inference, V2 Proposal validation, and private-delivery readback. A proposal PASS is not apply/test/commit/PR completion.

## 2026-12-14 — Gateway SDK overlay rebased to confirmed installed Controller

- Previous B candidate #7300 was pinned to `3c3fcd5e61c835f5d1959dc1630f8d0de6c5ef84`. Before it was submitted, another valid B #7297 installed `f7bbc855bf56d46f23e134365a9663b18959ff09`. Therefore the #7300 B manifest/PIN is stale and must not be used for installation; it is retained as historical evidence.
- #7297 actual result: `SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, target and actual SHA `f7bbc855bf56d46f23e134365a9663b18959ff09`, protected state unchanged, workflow enabled.
- Read-only postcheck #7302 / Run `49268367795` independently confirmed `controlSourceSha=f7bbc855bf56d46f23e134365a9663b18959ff09`, `CORE_READONLY_DIAGNOSIS=PASS`, protected state unchanged, operationalWrites=0 and d1Writes=0.
- Another B #7301 targeted `04a8611834023387c81a18da57103710f9a1e678` but was rejected before install with `UPDATE_INSTALLED_SOURCE_DRIFT`; its manifest expected installed `4a76d052...`, so it did not change the installed SHA.
- New exact installed-preimage branch: `codex/cline-sdk-gateway-runtime-f7bbc-20261214`; base `f7bbc855bf56d46f23e134365a9663b18959ff09`; target `963856644fb51ce9dc650d31a662758c0c83d552`. Compare confirms exactly four changed paths: child, SDK integrity, SDK Gateway initializer, and bounded Operations diagnostic allowlist. The first three files match current Main byte-for-byte; Operations preserves installed preimage and adds only `SDK_GATEWAY_MISSING`/`SDK_MODEL_BINDING_MISSING` allowlist codes.
- New B manifest/PIN must bind the exact `f7bbc...` preimage and this target. The prior #7300 manifest remains historical and is not to be retried. After this new pin PR merges, submit one unique B issue using its raw-file SHA and the exact installed SHA. Then verify actual target SHA, protected state, workflow enabled and core-status.
- After the new B installation succeeds, issue one unique approved A proposal request and verify real local Ollama inference, V2 patch validation and private proposal delivery. Do not replay #7271.

## 2026-12-14 — Corrected single-parent selective overlay

- #7309 was correctly blocked with `SELECTIVE_TARGET_PARENT_MISMATCH`; actual installed SHA remained `f7bbc855bf56d46f23e134365a9663b18959ff09`. I created four sequential Contents API commits, so the target's direct parent was the previous overlay commit instead of the installed preimage. No files were installed and protected-state outcome remained unverified in that blocked maintenance result.
- Corrected Git object construction: created the four file blobs, one tree based on installed commit tree `8f0d8ddc491ab93ce936e44cf4a3009eb278d33e`, then one commit `47d4d08434ab0e99a51222cfd28611a02b695cce` with exactly one parent `f7bbc855bf56d46f23e134365a9663b18959ff09`. Raw commit object readback confirmed the sole parent.
- Corrected target compare: ahead 1 / behind 0; exactly these four paths and no others: `controller/cline-development-child.mjs`, `controller/cline-development-sdk-integrity.mjs`, `controller/cline-development-sdk.mjs`, `controller/operations.mjs`.
- New immutable source branch `codex/cline-sdk-gateway-runtime-f7bbc-singlecommit-20261214` points directly to the corrected target. No existing branch history was rewritten and no force push used.
- Previous target `963856644fb51ce9dc650d31a662758c0c83d552`, branch `codex/cline-sdk-gateway-runtime-f7bbc-20261214`, and #7309 request are historical failed attempts; do not install or retry them.
- Next: obtain a fresh B approval PIN/manifest against this corrected target and sole-parent proof, merge its metadata PR, issue a new unique Controller B request, then verify exact install/readback and one fresh A proposal end-to-end.

## 2026-12-14 — Cline Gateway overlay: latest preimage and B admission

- Main source integration was already completed: #7082 and #7280 merged. #7280's exact-head CI Run `49264116461` passed, including the Cline capability regression. Redundant Draft PR #7275 was closed, not merged.
- Previous B requests #7317 and #7322 did not install: #7317 was blocked `APPROVAL_MANIFEST_HASH_MISMATCH`; #7322 was blocked `UPDATE_INSTALLED_SOURCE_DRIFT` because its preimage `f7bbc...` was stale. Do not replay either request.
- The latest proven successful Controller installation is B #7318: target/actual `d4f3e01044dd62abf2ebd0b0cfec33e2fa38e379`, protected state unchanged, workflow enabled. Independent readonly postcheck #7320 / Run `49272446746` returned `controlSourceSha=d4f3...`, CORE_READONLY_DIAGNOSIS PASS, protected before/after SHA equal, operationalWrites=0 and d1Writes=0.
- Rebuilt the overlay as target `81367d00e3125a9cb263be7d1782149aefb51023`, one commit with sole parent `d4f3e010...`. Its compare is ahead 1 / behind 0 with exactly four paths: child, SDK integrity, SDK Gateway runtime, Operations diagnostic allowlist. `operations.mjs` was reconciled against the installed d4f3 preimage; only the two SDK gateway/model binding diagnostic codes are added. No stale f7bbc base content is overwritten.
- Fresh PIN/Manifest for target `81367...` uses installedSha/rollback SHA `d4f3...`, exact four SHA-256 entries, source branch `codex/cline-sdk-gateway-runtime-d4f3-singlecommit-20261214`, sourceMainSha `9e26dd15e148470675ef9b08c2d74bd79dd32470`, approvalRef PR #7327. PR #7327 merged as `9601566b4b5042efc7bcb7a612f4cf4f4215c20b`; Intake focused regression Run `49274035289`, Agent Handoff PR Evidence CI Run `49274035392`, and Development lifecycle advisory Run `49274035447` succeeded. Current raw Manifest SHA-256: `f68850f010034c3cfed992641dbba4329c5b362c6b41f9aed204636a9507bd1c` (1751 bytes).
- Another Controller B request #7328 / requestId `pc-update-4b9c7e10-7e25-4c0e-8d42-202612140001`, target `108df08e7c4e5e0ef0fe22aea09fd0aa30fd7efc`, was already accepted and reached `REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED` at 2026-12-14T11:20:36Z. It is still the active shared Controller B work at this checkpoint; no new Cline B request has been submitted. Do not compete for its lease.
- Next: wait for #7328's existing terminal result and read back its exact actualControllerSha/protectedState/workflow outcome. If it succeeds, rebuild the Cline four-file selective target against that new installed SHA and create a fresh exact PIN/Manifest. If #7328 ends without install and independent current-source readback still confirms `d4f3...`, submit one B request using the exact raw manifest hash above. Only after successful install and a new independent postcheck should one new A proposal validate live Ollama inference, V2 patch, and private delivery.

## 2026-12-14 — Latest installed preimage reconciliation (108df)

- B #7328 / requestId `pc-update-4b9c7e10-7e25-4c0e-8d42-202612140001` completed `SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`; exact target=actual `108df08e7c4e5e0ef0fe22aea09fd0aa30fd7efc`, protected state unchanged, workflow enabled.
- Independent `core-status` #7330 / Run `49275367601` and postcheck #7331 / Run `49275368232` both returned `CORE_READONLY_DIAGNOSIS=PASS`, `controlSourceSha=108df08e7c4e5e0ef0fe22aea09fd0aa30fd7efc`, protected before/after SHA identical, operationalWrites=0 and d1Writes=0. Full technical evidence return complete.
- Other B request #7329 / requestId `pc-update-9c2e8b61-5f74-4da3-8b20-202612140006` targeted `50797...` against stale preimage `d4f3...`; it was blocked `UPDATE_INSTALLED_SOURCE_DRIFT` before mutation. Do not replay. This removes the previously observed competing B request from the active execution path.
- Reconstructed Cline overlay target `3c73d4d4ea489c93c451fe0b86c080807245cc79` from current installed tree `e9fc8500f16e6c7ef6571c80688491ff67c95528`; commit's sole parent is exactly `108df08e7c4e5e0ef0fe22aea09fd0aa30fd7efc`. Compare ahead 1 / behind 0 and exactly the four approved Cline files.
- New PIN/Manifest PR #7334 uses installedSha/rollback `108df...`, target `3c73d4...`, sourceMainSha `d66f676ee4ea44e8b1dfdd4c43b41f0d5d35d2ec`, source branch `codex/cline-sdk-gateway-runtime-108df-singlecommit-20261214`, exact four file SHA-256 entries, approval ref #7334. Exact Manifest byte SHA-256: `bc2df7b803c8e7b0f7bee23d50d4308ecf419f177200bde3ab1050e2c689b669` (1752 bytes).
- PR #7334 checks at the current head: Intake focused regression Run `49276049227` PASS; Development lifecycle advisory Run `49276049265` PASS; Agent Handoff PR Evidence Run `49276049259` still in progress at this note. Do not merge until that exact-head job completes successfully.
- After PR #7334 CI succeeds and merge, reconcile actual installed SHA again before submitting one new B request with raw Manifest SHA above. Then independently verify exact installed SHA, protected state, workflow enabled and core-status. Finally run one fresh approved A for real Ollama inference, V2 proposal validation and private delivery.

## 2026-12-14 — Cline B submitted against 108df preimage

- PR #7334 merged as `dbba549c5d52a03ee8cc1bfd782bd7c0ad2a9b0c`. Exact-head CI: Intake focused regression Run `49276049227` PASS; Development lifecycle Run `49276049265` PASS; Agent Handoff PR Evidence Run `49276049259` PASS.
- Main readback of PIN and Manifest matches target `3c73d4d4ea489c93c451fe0b86c080807245cc79`, installed/rollback `108df08e7c4e5e0ef0fe22aea09fd0aa30fd7efc`, source branch and PR #7334. Recomputed SHA-256 from exact 1752-byte raw Manifest: `b787f883e9a21c060f4b4c9989604d6bd27278ef46a9dc839eac28b9a36434a4`.
- One fresh unique B request #7336 / requestId `pc-update-6f35a9c2-bb28-4a83-8f19-202612140001` was created with that exact hash and target. Controller admission progress at `2026-12-14T11:32:51.193Z`: `REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED`. This is queued/accepted, not install success. No duplicate request is submitted.
- Latest competing request #7329 is terminal `BLOCKED / UPDATE_INSTALLED_SOURCE_DRIFT` against stale d4f3 preimage; it did not mutate Controller. No current success is inferred from its failure.
- Next: recover #7336's result JSON/TXT and verify exact TARGET=ACTUAL `3c73d4...`, protected state unchanged and workflow enabled; then read-only `core-status` postcheck. Only after B success and postcheck, issue one fresh A proposal for real Ollama inference, V2 proposal validation and private delivery readback.

## 2026-12-14 — #7336 source-hash failure corrected; exact 3-file PIN merged

- #7336 / requestId `pc-update-6f35a9c2-bb28-4a83-8f19-202612140001` was terminally blocked `SELECTIVE_MAIN_SOURCE_HASH_MISMATCH`. Result JSON/TXT confirmed `actualControllerSha=108df08e7c4e5e0ef0fe22aea09fd0aa30fd7efc`, `workflowEnabled=true`; `protectedStateUnchanged` was unverified in that B result, so it was not inferred.
- Root cause 1: `tools/update.mjs` validates SHA-256 of every non-custom allowFile at `selectiveSource.mainSha`. #7334's prior `sourceMainSha` included an Operations blob newer than the installed preimage; the 4-file overlay bundled a 57,937-byte old `operations.mjs` while the selected Main source had a 61,897-byte newer file. This produced the expected source-byte guard block.
- Root cause 2: the SDK runtime introduced `SDK_GATEWAY_MISSING` / `SDK_MODEL_BINDING_MISSING`, but the installed bounded Operations diagnostic allowlist did not include them. PR #7338 corrected those two failure returns to existing codes (`SDK_LOAD_FAILED`, `SDK_AGENT_CONSTRUCTION_FAILED`) and added focused tests. It updated the integrity module's pinned SDK content SHA-256 to `f0cee4e9e6a933ab35740c09c66467b1394ca1cc477bb1348be61eb94e8a2359`.
- PR #7338 merged as `4a164e3441126e6e0ff1e6b8b59467a2f67be6cd`. All exact-head checks passed: Intake focused regression Run `49277904803`, Agent Handoff PR Evidence Run `49277904805`, Development lifecycle advisory Run `49277904802`. Its regression job explicitly passed Cline capability and compatibility tests.
- Independent post-block A #7339 / Runs `49277617739` and `49277618017` confirmed `controlSourceSha=108df08e7c4e5e0ef0fe22aea09fd0aa30fd7efc`, `CORE_READONLY_DIAGNOSIS=PASS`, protected before/after hash equal, `operationalWrites=0`, `providerCalls=0`, `d1Writes=0`. This is the post-block evidence; #7336's own unverified protected-state field remains unchanged historically.
- Rebuilt minimal overlay target `08fc229c71a9859e782d24c1bd866f0e8c91c820`, one commit with sole parent exactly installed `108df...`. It changes only three approved files: child, SDK integrity, SDK runtime. `controller/operations.mjs` is excluded from overlay; bounded installed diagnostic allowlist is preserved. Compare from installed: ahead 1 / behind 0.
- `sourceMainSha=4a164e3441126e6e0ff1e6b8b59467a2f67be6cd` contains exact byte-equal copies of all three allowFiles. Direct readback from sourceMain and target branch confirmed identical Git blob SHA for all three. The source is an ancestor of current Main; installer source-byte guard is satisfied by construction.
- PIN/Manifest PR #7343 merged as `e05ff40f449aca3329498a8ca073bf364485fed7`. Current 3-file allowlist fingerprint: `b170c1d41db0b70245578c16aaf9d0a52b3e6415dd8d5bb4b0a0e0d59313857c`. Current 1619-byte raw Manifest SHA-256: `da5b530ae51c76c1603df6ad431432f6540f7d6676ddefeb17904af36042ba35`.
- Other Controller B request #7344 (`pc-update-9ad6e21f-7b38-4e9a-8e35-14ce20261214`, target `8e14ac186acae3c13d2bb9daaa2f350a711430a7`) has already reached `REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED` at 2026-12-14T11:44:58.820Z. It is the active shared Controller install request at this checkpoint; no Cline B request has been submitted for target `08fc...`. Wait for #7344's terminal result, read exact target/actual/protected/workflow JSON/TXT, then use its ACTUAL Controller SHA as the Cline B preimage. If it installed, rebuild the Cline target as a new single-parent overlay against its target; if it did not install and a new independent read-only probe still returns 108df, the just-merged #7343 PIN/Manifest remains exact and can be used once with a new requestId.
- After the Cline B install succeeds, independently verify exact actual SHA, protected state unchanged, workflow enabled and core-status; then use one fresh A proposal to test actual local Ollama inference, V2 patch validation and private delivery readback. Source PR/CI, B install and live E2E remain distinct.


## 2026-12-15 — SDK-run deadline and Agent abort

The existing proposal-only SDK run now has an internal deadline of min(provider API timeout, Host hard timeout minus 25 seconds), currently 170 seconds, followed by a 10-second bounded wait for the SDK run promise to settle after `Agent.abort()`. This does not alter provider/model, prompt, iteration, tool policy or Host's 195-second final kill boundary.

- A settled SDK run after abort returns `SDK_RUN_TIMEOUT`.
- A run that does not settle within grace returns `SDK_ABORT_UNCONFIRMED`; the Host hard stop remains the final termination boundary.
- Missing/throwing abort capability is separately reported. No second model call is issued.
- The SDK's documented `aborted` run status is treated as settlement, not successful proposal output.


## 2026-12-15 — #7080 최신 구현·운영 현황 및 잔여 작업

기준 Main: `bdeb3b36dd64b7eff5ce9a02ffb2c65f1f5b32a1`  
기준 운영 Controller: 마지막 독립 사후조회 #7535 / Run `49471076235`에서 `2be76cef5a08720a6cc38e674a5ecdc0df8ed97f` 확인. 이 값은 **2026-12-15 05:27 UTC 관측값**이며 현재 시각의 설치 SHA로 재사용하지 않는다.

### 확정 완료 — 소스/기능/CI

- #7080의 4-1~4-5 기능 계약은 최신 Main에 반영됐다. 단일 capability 계약, 요청·실행 한도 일치, proposal-only 단계 구분, exact-text 부분편집 V2와 기존 V1 호환, 안전한 `fix/…` 브랜치 지원, SDK 0.2.2 transcript 의미 검증, 단계별 결과·실패 진단을 유지한다.
- 실제 로컬 Ollama `qwen3:8b` 추론과 private proposal 독립 readback: #7526 / Run `49363111167` PASS, 92,615ms, 1 iteration, 1 change, 저장 proposal 4,953 bytes. private artifact의 provider/model, proposal hash, PATCH_VALID와 정확한 AFTER 내용까지 독립 readback. 이 요청은 proposal-only이며 그 자체가 소스 적용·시험 완료를 뜻하지 않는다.
- 사용자 승인 proposal의 단일 테스트 변경은 [zgmini PR #2310](https://github.com/ansqhd5774-Choi/zgmini/pull/2310)로 Main merge `c5a5b0379172cb50866b0ca8d17e0773d153787a`. Main Node CI Run `49468870850`: 6,999 tests, 6,989 pass, 0 fail, 7 skipped, 3 todo. Merge-commit CodeQL/Node/Secret Scan/Worker 검증도 성공.
- SDK 실행 제한: [#7610](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7610) merge commit `44ed3826ebda21d4e0998ac1bf847d48f3ca422a`. SDK 내부 run deadline 170초, `Agent.abort()`, 10초 settle grace, `SDK_RUN_TIMEOUT` / `SDK_ABORT_UNCONFIRMED` 구분 및 Host stage 전달. Provider timeout 180초와 Host hard stop 195초는 유지.
- #7610 merge-commit Actions Run group `49553048620`: Intake focused regression을 포함한 9개 연관 workflow 모두 completed/success. Intake regression job #152572178549 로그에서 Cline suite 274 tests, 272 pass, 0 fail, 2 skipped 확인. 7개 SDK deadline/abort 테스트와 Host abort-stage propagation test의 개별 TAP PASS는 PR exact-head CI 원장 #7736813919에 기록.

### 기존 운영 증거와 한계

- Controller B #7505는 target=actual `610863d16fc2b47d400a60daba1c109814562256`, protected state unchanged, workflow enabled, result upload verified로 성공. #7507 read-only postcheck PASS 및 Cline 실추론 #7526 PASS는 해당 설치 버전의 대표 제안 왕복을 입증한다.
- 이후 최신 설치 preimage를 기준으로 한 B #7534 / requestId `pc-update-0752b46c-ad51-461b-b6cf-4ccaa6f69bf7`가 target=actual `2be76cef5a08720a6cc38e674a5ecdc0df8ed97f`로 SUCCEEDED, protected state unchanged, workflow enabled, report upload verified. #7535 / Run `49471076235`의 독립 `core-status`는 PASS, `operationalWrites=0`, `providerCalls=0`, `d1Writes=0`, protected before/after hash 동일. #7535의 재사용 실행 `49471076751`도 같은 성공 증거를 재확인했다.
- **중요 미완료:** #7534의 target `2be76cef…`에 설치된 `controller/cline-development-sdk.mjs`는 이전 코드이며 `Agent.abort()` deadline 로직이 없다. SDK integrity pin도 이전 SDK SHA-256 `777f3f…`를 가리킨다. 따라서 Main PR #7610 병합과 CI 성공만으로 운영 abort 기능 설치를 주장하지 않는다.
- #7497은 잘못된 file SHA 입력으로 `UPDATE_FILE_SHA256_INVALID` 차단, 재요청하지 않는다. #7505와 #7534의 성공은 서로 다른 시점/목표의 증거로 보존한다.

### 잔여 필수 작업 — 다음 실행 순서

1. **운영 preimage 재확인:** 기존 독립 read-only Controller/Core 경로로 현재 실제 설치 SHA, 보호 상태, 활성 설치/lease 충돌을 읽는다. #7535의 과거 `2be76cef…`를 현재 preimage라고 가정하지 않는다.
2. **최소 overlay 작성:** 현재 설치 SHA를 유일한 직접 parent로 하는 새 단일 커밋을 만든다. 변경은 우선 `controller/cline-development-sdk.mjs`, `controller/cline-development-sdk-integrity.mjs`, `controller/operations.mjs` 3개만 포함한다. SDK 파일은 최신 Main의 170초 deadline/abort 구현을 취하고, integrity 파일은 정확한 SDK SHA-256을 핀하며, Operations에는 허용된 abort 오류코드와 stage만 추가한다. 나머지 운영 파일을 Main 버전으로 덮어쓰지 않는다.
3. **정규 승인/설치 명세:** 설치 preimage와 exact target, 3개 UTF-8 파일 SHA-256, 선택 source 핀, rollback SHA 및 raw manifest SHA-256을 기존 Controller B 절차로 산출·검증한다. import closure/설치 delta/기존 유지보수 Workflow의 focused CI를 확인하고 PR 및 pin/manifest를 Main에 등록한다. 과거 #7497 manifest/hash 재사용 금지.
4. **단회 B 설치 및 사후검사:** 기존 B 단일 책임 경로로 한 번 적용한다. terminal JSON/TXT의 target=actual, protected state unchanged, workflow enabled, report upload를 확인한 뒤 새 독립 read-only postcheck로 실제 Controller SHA와 보호 해시를 대조한다. 결과 불명 상태에서 재요청하지 않는다.
5. **실행 기능 검증:** 운영 Node와 설치된 SDK 0.2.2에서 정상 proposal 1건을 확인하고, 실제 deadline 경과 시 `Agent.abort()`가 호출되고 SDK promise settle 여부가 stage/code로 반환되는지 검증한다. 가능하면 이미 승인된 격리용 synthetic 입력/기존 테스트 경로를 사용하고 운영 업무 파일·데이터는 변경하지 않는다. 정상 실추론 #7526을 다시 반복하지 않는다.
6. **종결 원장:** 실행/종료 단계와 실제 abort 결과, 설치 SHA, Run/Issue/PR/CI 링크를 #7080과 이 문서에 반영한다. 그 전까지 #7080은 구현·Main CI 완료, 운영 적용·abort live 검증 미완료로 유지한다.

### 남은 작업의 완료 판정

- 소스/PR/CI: 완료.
- 기능 설계·부분편집·proposal 저장/회수·정상 실제 Ollama 왕복: 완료 증거 확보.
- 최신 SDK timeout/abort Controller 운영 설치: 미완료.
- 실PC SDK abort 실제 동작: 미완료.
- #7080 최종 완료: 위 두 운영 항목 및 원장 갱신까지 완료한 뒤 판정.


## 2026-12-16 KST — #7080 최종 완료 원장 (개발·운영 적용 DONE / 시운전 관찰)

이 절이 위 과거 checkpoint의 미완료 계획을 대체한다. 과거 실행·실패·SHA 증거는 그대로 보존한다.

- 완료 범위: 4-1~4-5 capability/request alignment, exact partial edits V2 + V1 compatibility, safe refs, SDK transcript validation, proposal-only/delivery recovery, bounded SDK abort and diagnostic propagation.
- 실제 정상 모델 왕복 [#7526](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7526), Run 49363111167: actual Controller `97cf5872b1149c5077f0c5e1d76a61c2bacde021` (정정: #7505 설치 SHA가 이 요청의 actual SHA는 아님), qwen3:8b, 92615ms, 1 iteration, proposal stored/private readback. 사용자 승인 테스트 변경 zgmini PR #2310, Main CI 6989 pass / 0 fail. 이 증거는 최종 abort 설치본의 실제 모델 실행으로 소급하지 않는다.
- #7372 syntax guard: PR #7374/#7377 merged, B #7381 SUCCEEDED; 최종 installed source에도 Node --check --input-type=module 유지.
- #7428 read-only timeout diagnosis: PR #7431/#7435 merged, B #7439 SUCCEEDED; A #7441 PASS, providerTimeout VALUE_NOT_FOUND, Ollama reachable and target model installed. 설정 override 가설을 사실로 확정하지 않는다.
- #7393 SDK deadline: PR #7610 merged `44ed3826ebda21d4e0998ac1bf847d48f3ca422a`; 274 Cline tests / 272 pass / 0 fail / 2 skip. PR #7395/#7605 closed superseded. Workflow 고정 blob 변경에 의한 이전 CI 실패는 수정 완료, 검사 완화 없음.
- #7616 independent A PASS, preimage `2be76cef5a08720a6cc38e674a5ecdc0df8ed97f`. 기존 3파일 계획은 Child/Host stage 전달을 포함한 5파일로 정정. Target `bf85f35fa76b058d800231666ef71f74defa2289` direct single-parent overlay, source Main `8cee438bd61cd27368b4dad79f80586a354a4d2a`와 5개 blob 일치.
- PIN/Manifest PR #7617 4 CI PASS, merged `ca5489680da079cf805ddd76711bf069db51d536`. Allowlist fingerprint `0ba43b014866c4a45085eb7f74fde3b06037a8d2245ea09d86ff7e9c2efccfc0`; raw manifest SHA256 `098f6f4e4d7482cd67862e5af08fa487205740785f15ca98c0b6169a4ee622c5`.
- [B #7618](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7618#issuecomment-7740056484) SUCCEEDED, APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED, target=actual `bf85f35fa76b058d800231666ef71f74defa2289`, protectedStateUnchanged=true, workflowEnabled=true, report upload verified, recovery=null.
- [정규 postcheck #7619](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7619), Run 49575614906 PASS at same SHA, protected before/after SHA equal, operationalWrites/providerCalls/d1Writes=0. [독립 postcheck #7620](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7620#issuecomment-7740090429) PASS, same actual SHA, technical return COMPLETE. Core publication gaps unrelated to Cline installation are not claimed fixed.

### 운영 인계 및 시운전 기준
- 기존 pc-job-request --prepare/--submit, requiredStages=proposal, exact source/manifest pins, private delivery recovery 사용. 제안은 검토 대상이며 apply/test/PR/deploy 자동 완료로 취급하지 않는다.
- SDK 170s / settle grace 10s / provider 180s / Host 195s. 실제 deadline expiry on production SDK: UNVERIFIED (시운전 관찰). Deterministic mocked abort tests PASS, deployed source and postcheck PASS. No assertion of actual live abort or universal fault-free operation.
- 기존 요청 계약에는 timeout injection이 없다. 인위적 장애, 모델 반복 호출, 운영 설정 변경, 새 감시 예약을 종결 조건으로 삼지 않는다. 사용자 요청에 따라 개발·운영 설치 종료, 실제 장애 발생 시 기존 결과 원장으로 별도 접수·원인 분석.
- 정상 사용을 계속한다. 동일 설치/검증 재실행 불필요. 과거 terminal 실패는 보존하고 상태를 성공으로 바꾸지 않는다. 실제 신규 장애가 발견되면 해당 requestId/actual SHA/stage/code 및 기존 증거를 사용한다.
