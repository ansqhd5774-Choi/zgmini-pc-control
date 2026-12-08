# #6373 Writer B 원본 장애 — 승인된 읽기 전용 관측 절차

**상태:** 소스 설계. 운영 실행·배포 승인 아님. 원본 요청 재실행 금지.

## 대상과 확인된 사실

- Issue #6373; requestId `18830000-6371-4db6-9c31-202612080001`.
- effectSha256 `ab2e6a2c1048fab847a14c7feffdba4e64ffc236dd2e1a71c6129456e1baca0e`.
- 공개 JSON/TXT: `BLOCKED / WRITER_B_RECEIVER_PREPARATION_STOP`, `lastPass=REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED`, `automaticRetryAllowed=false`.
- 내부 최초 오류 단계 및 설치 파일 7개 각각의 바이트 무결성은 미확정. 사용자 제공 PC 읽기 전용 관측에서 설치 manifest의 `sourceSha=166b93e983d47fd8f3266b2a6bb4ea61ce43a7b3` 및 요청 원장 `BLOCKED / WRITER_B_RECEIVER_PREPARATION_STOP` 일치가 확인되었으나, 이것만으로 전체 파일 무결성이나 보호 상태 불변을 증명하지 않는다.

## 검증된 소스 경로

1. `tools/maintenance-agent.mjs`: `createMaintenanceAgent`는 검증된 `stateDir` 아래 `requests`에 원장을 보존한다.
2. `ledgerPath(requestId)`는 `sha256(requestId)+'.json'`을 사용한다. `loadLedger`는 requestId·issueNumber·bodyDigest·fingerprint를 검증한다.
3. `MAINTENANCE_INSTALL.json`의 `sourceSha`는 설치 소스 식별자다. Main/PR HEAD를 설치 SHA로 간주하지 않는다.
4. `tools/ci-controller-b-host-state-readonly.mjs`는 설치 SHA·런타임 파일 일치 수만 관측한다. Writer 요청별 보호 원장 조회 기능은 없다.

## 기존 승인된 PC 읽기 전용 경로가 존재할 때만 수행

1. 승인된 읽기 전용 세션의 존재·권한·원래 작업 범위를 확인한다. 없다면 중단. 새 Issue/Workflow/Receiver를 임의 생성하지 않는다.
2. 로컬 `stateDir`·`requests` 및 원장 파일의 실경로·파일 종류·링크 여부를 확인한다. 고정 requestId만 사용한다.
3. 보호 원장에서 `requestId`, `issueNumber=6373`, `writerEffectSha256`, `status`, `result.code`, `result.firstFail`, `result.lastPass`, `result.automaticRetryAllowed`를 대조한다.
4. 설치 manifest의 `sourceSha` 및 파일 무결성을 별도로 확인한다. PR #6393의 새 단계 코드를 과거 영수증에 소급 적용하지 않는다.
5. **외부 보고 허용:** requestId, 고정 상태/단계 코드, 설치 source SHA, 무결성 PASS/FAIL/UNVERIFIED, 공개 결과와의 일치 여부. 원장 원문·절대 경로·환경변수·예외 메시지/스택·토큰·후보 파일 목록은 공개하지 않는다.
6. 기존 원장에 단계 정보가 없으면 `STAGE_NOT_RECORDED_IN_INSTALLED_VERSION`으로 판정하고 실제 최초 단계는 미확정으로 유지한다.

## 금지 및 종료 기준

- `processIssue`, `writerSourceCheckout`, `executeIndependentWriterB`, `onInstallStart` 실행 금지.
- 중복 request/claim, 자동 재시도, 설치, 서비스/Task 조작 금지.
- 원장 부재·손상·접근 불가 시 성공 판정 금지.
- 보호 원장에 단계가 있으면 해당 고정 코드만 근거로 원인 범위를 좁힌다. 없으면 과거 원인 미확정으로 남긴다.
- PR #6393은 향후 관측 개선이며 운영 장애 해결·배포 완료를 의미하지 않는다.

## PR #6393 회귀 검증 현황 (2026-12-08)

- `d22d076d71305fa85b822a8f3e9b28086cdcbfc0`: GitHub Actions 3개 `success` (48029897194, 48029897558, 48029897077).
- `8b30347e167b2874cb1625c8b4af42765ef853e5`: GitHub Actions 3개 `success` (48030331675, 48030331684, 48030331646).
- 실제 Receiver Worker 경로의 uncoded 예외 주입 테스트 작성: `CONTROL_STAGE`, `MAIN_SHA`, `ADAPTER_LOAD`, `ADAPTER_EXECUTION` (설치 시작 전). 설치 시작 후 오류의 `UNKNOWN / WRITER_B_OUTCOME_UNKNOWN_NO_REPLAY` 별도 테스트 유지.
- 고정 결과 코드의 정규화 확인은 8단계 전체이나, 실제 Worker 예외 주입 확인과 동일하지 않다.

| 단계 | 실제 CI에서 확인된 경로 | 결과 |
| --- | --- | --- |
| ACCEPT_REQUEST | 진행 영수증 생성 예외 | PASS — PREP_ACCEPT_REQUEST_STOP |
| INSTALLED_SOURCE | 설치 manifest JSON 파싱 예외 | PASS — PREP_INSTALLED_SOURCE_STOP |
| ORIGIN_VERIFY | claim 이전 Origin 차단 | PASS — INDEPENDENT_ORIGIN_STOP (명시적 guard) |
| CONTROL_STAGE | Checkout uncoded 예외 | PASS — PREP_CONTROL_STAGE_STOP |
| MAIN_SHA | GitHub REST 예외 | PASS — INDEPENDENT_REST_STOP (기존 REST guard) |
| ADAPTER_LOAD | Adapter import uncoded 예외 | PASS — PREP_ADAPTER_LOAD_STOP |
| REPLAN_VALIDATION | 원본 원장 파일 부재 시 lstat 예외 | PASS — PREP_REPLAN_VALIDATION_STOP |
| ADAPTER_EXECUTION | 설치 시작 전 예외 / 시작 후 예외 | PASS — BLOCKED / UNKNOWN(no-replay) |

**판정 범위:** `83950cef3b01472b577bdcfdd1655fab1276c4d4`의 CI 실행 로그에서 8단계와 설치 시작 후 UNKNOWN을 포함한 **9개 사례 전부 PASS**. 운영 배포나 원본 장애 해결을 뜻하지 않는다.

- `dfa51b6052775456cc9febfe0ff1582a1670900b`: GitHub Actions 3개 `success` (48031977976, 48031977865, 48031977876). 전체 8단계 Worker 경로 테스트 **작성** 확인; 이 중 ORIGIN_VERIFY/REPLAN_VALIDATION은 기존 명시적 guard 검증이다.
- **2026-12-08 CI 로그 전수 확인 정정:** 최신 HEAD `d5a1918`의 성공한 3개 작업 로그에서 `tests/independent-writer-receiver.test.mjs` 실행 명령이 확인되지 않았다. Intake focused regression은 `tests/maintenance-request.test.mjs`를 실행했으나, 별도 8단계 Worker 테스트 파일을 실행하지 않았다. 따라서 8단계 Worker 테스트를 **CI PASS로 판정하지 않는다**. 실제 해당 파일을 실행하는 검증 경로 확보 전에는 회귀 검증 미완료.

**종료 판정:** 이 표의 CI 합격은 진단 개선 코드의 테스트 결과다. 원본 #6373의 최초 예외 단계가 확인되거나 설치가 완료되었다는 뜻이 아니다. 원본 요청 자동 재실행 금지.

## 2026-12-08 — 실제 Worker-path CI 재검증

- 연결 경로: `tests/maintenance-request.test.mjs`에서 `tests/independent-writer-receiver.test.mjs`를 import하여 기존 고정 Intake CI에서 실행한다. Workflow bytes 변경 없음.
- 첫 실행 `a6d047749ffdb14db877c7e24def628a9e8a6b1f` / run `48033171478`: Worker-path 테스트 3건 실패. 실제 guard 우선순위 및 원본 원장 파일 누락 시 uncoded 예외가 테스트 기대값과 달랐음.
- 수정 `83950cef3b01472b577bdcfdd1655fab1276c4d4` / run `48033578827` / job `147364516261`: #6373 Worker 테스트 **9/9 PASS**, 전체 Intake CI SUCCESS. 다른 두 workflow `48033578843`, `48033579025`도 SUCCESS (3/3).
- 실제 테스트별 코드: CONTROL_STAGE, MAIN_SHA REST guard, ADAPTER_LOAD, ADAPTER_EXECUTION pre-install, INSTALLED_SOURCE, ORIGIN_VERIFY admission guard, REPLAN_VALIDATION missing original ledger, ACCEPT_REQUEST, ADAPTER_EXECUTION invoked UNKNOWN/no-replay.
- 원본 운영 이슈 #6373의 역사적 실패 단계와 설치 파일 무결성은 여전히 미확정. 소스 회귀 검증 성공을 운영 장애 해결로 해석하지 않는다.

## 2026-12-08 — 운영 PC 관측 경로 한계 확인

- `tools/ci-controller-b-host-state-readonly.mjs` 소스 확인: 설치 manifest, 7개 런타임 파일 일치 개수, Controller B 정책만 조회. Writer B requestId별 보호 원장은 조회하지 않는다.
- 스크립트 실행에는 고정 `issues.opened` 이벤트, 제목/본문, runner/host, source SHA 검증이 필요하다. #6373 원본 원장 검증을 위해 새 이벤트를 임의 생성하지 않는다.
- 현재 연결된 도구에서 운영 PC의 보호 원장을 승인된 기존 읽기 전용 세션으로 조회할 경로가 확인되지 않았다. 판정: `PC_PROTECTED_LEDGER_UNVERIFIED`, `INSTALLED_RUNTIME_BYTES_UNVERIFIED`.
- 기존 승인된 PC 읽기 전용 관측 결과 확보 후 고정 requestId 필드 대조. 새 Issue/Workflow/Receiver 생성·재실행·배포 금지.

## 2026-12-08 — 세 원본 요청의 공개 증거 교차 검증

| 요청 Issue | 요청 ID 끝자리 | Preimage Issue | Effect SHA256 앞 12자리 | 공개 결과 |
| --- | --- | --- | --- | --- |
| #6373 | `6371-...0001` | #6371 | `ab2e6a2c1048` | BLOCKED / WRITER_B_RECEIVER_PREPARATION_STOP |
| #6376 | `6374-...0001` | #6374 | `83d096419878` | BLOCKED / WRITER_B_RECEIVER_PREPARATION_STOP |
| #6379 | `6374-...0002` | #6374 | `83d096419878` | BLOCKED / WRITER_B_RECEIVER_PREPARATION_STOP |

- 세 요청 모두 `lastPass=REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED`, `firstFail=WRITER_B_RECEIVER_PREPARATION_STOP`, `automaticRetryAllowed=false`. 공개 결과의 `writerSourceSha`, `writerManifestSha256`, `writerFileCount`, `protectedStateUnchanged`는 모두 null이다.
- #6374는 **요청 Issue가 아니라** #6376·#6379가 참조하는 preimage Issue이며, 그 자체는 `pc-job / writer-install-preimage-readonly` 요청이다. 이전 진행 보고의 '#6374 요청 2건' 표현은 부정확했으며 정확히는 '#6374를 preimage로 참조하는 #6376·#6379 두 요청'이다.
- 동일 공개 실패 코드와 단계는 재현성 있는 **공개 증상** 증거이나, PC 설치 SHA가 각 시점에 동일했는지, 같은 내부 예외인지, 보호 상태가 동일한지는 확인되지 않았다. 두 요청의 동일 Effect SHA도 동일 PC 내부 실패 원인을 증명하지 않는다.
- 원본 요청 재실행·신규 요청 생성 없이 세 결과 파일과 요청 Issue의 정적 필드만 비교했다.
