# #6373 Writer B 원본 장애 — 승인된 읽기 전용 관측 절차

**상태:** 소스 설계. 운영 실행·배포 승인 아님. 원본 요청 재실행 금지.

## 대상과 확인된 사실

- Issue #6373; requestId `18830000-6371-4db6-9c31-202612080001`.
- effectSha256 `ab2e6a2c1048fab847a14c7feffdba4e64ffc236dd2e1a71c6129456e1baca0e`.
- 공개 JSON/TXT: `BLOCKED / WRITER_B_RECEIVER_PREPARATION_STOP`, `lastPass=REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED`, `automaticRetryAllowed=false`.
- 내부 최초 오류 단계, 설치된 Receiver source SHA, 보호 상태 불변 여부는 미확정.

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
