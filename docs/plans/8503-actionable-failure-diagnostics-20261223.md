# #8503 Maintenance BLOCKED 및 Controller REQUEST_FIELDS 상세 실패 진단 반환 개선

- **이슈**: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8503
- **브랜치**: `feat/8503-actionable-failure-diagnostics-20261223`
- **선행 완료(1순위)**: PR #8502 (`tools/controller-update-approval-preflight.mjs` `expected` vs `actual` 상세 출력)

## 1. 목적
실패 시 코드명 1줄만 반환하여 작업자가 `#8074` 재조회·진단 PR·재실행을 반복하는 낭비를 줄인다. 민감정보(시크릿·토큰·원본 예외 스택·절대 호스트 경로·요청 필드 값)는 절대 노출하지 않는다.

## 2. 작업 범위 및 검증된 파일 경로

### 2순위 — PC Maintenance `BLOCKED` 상세 진단 반환 *(소스 병합 후 Maintenance 설치 시 반영)*
- `tools/maintenance-agent.mjs` (line 1080 부근 `ACTUAL_CONTROLLER_SHA` 결과 조립)
- `tools/maintenance-contract.mjs` (line 9 부근 `writerImportDiagnosticProjection`)
- `tools/independent-cas-watchdog-runtime.mjs` (line 709 부근)
- `tools/independent-recovery-lane.mjs` (line 365 부근 `privateImportDiagnostics`)

구현 항목:
1. 모든 `BLOCKED` 결과에 현재 PC `host.json` 기준 `actualControllerSha`(40-hex 또는 읽기 실패 시 `null`)를 항상 포함해 `UNVERIFIED` 재조회를 제거한다.
2. `UPDATE_INSTALLED_SOURCE_DRIFT` 시 비민감 비교값 `manifestInstalledSha` · `actualControllerSha`를 동시 반환한다.
3. `WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP` 시 직접 누락 일부만이 아니라 전체 전이 누락 상대 경로 목록(안전 개수 상한 및 `diagnosticsOmitted` 유지)을 1회 응답으로 반환한다.

### 3순위 — Controller `pc-job` `REQUEST_FIELDS` 거부·누락 필드명 반환 *(소스 병합 후 Controller 설치 시 반영)*
- `controller/common.mjs` (line 290 `REQUEST_FIELDS`, line 430 오류 코드 목록)
- 관련 결과 직렬화·테스트 파일

구현 항목:
1. `REQUEST_FIELDS` 차단 시 비민감 필드명만 필터링한 `missingFields[]` / `rejectedFields[]`(길이·문자셋 제한 적용)를 반환한다.
2. 필드 값은 절대 반환하지 않는다.

## 3. 보안·보호 규칙
- 시크릿, 토큰, 원본 예외 스택, Windows 절대 호스트 경로, 요청 필드 값 노출 금지.
- 보호 운영 경로(`E:\ZGmini\automation\pc-control`, `pc-maintenance`, `pc-watchdog`, `shared-ops-8074`, `data\pc-writer`) 직접 수정 금지.
- 소스 PR/CI/병합 증거와 Maintenance·Controller 운영 설치 증거를 분리 기록한다.

## 4. 단계별 완료 조건
- [x] M0: 이슈(`#8503`)·전용 브랜치·작업 계획서 등록
- [x] M1: 2순위 구현 및 단위 테스트 통과
- [x] M2: 3순위 구현 및 단위 테스트 통과
- [x] M3: PR 전체 CI PASS → `main` 병합
- [ ] M4: Maintenance / Controller 별도 설치 후 실제 `BLOCKED` 회신 Readback 검증 및 종결

**진행률: 80% (M0–M3 최초 소스 병합 완료; 후속 Watchdog 수정 CI 및 M4 미완료)**

M1 source CI evidence: `71ca4c622eabace0ece88345a4fdd4d62d1fb97d`, PR #8506, 8/8 workflows PASS; native source review run 51354517620, Ubuntu 596 and Windows 596+13 tests, zero failures. Operational installation/readback remains M4.

M2 source CI evidence: `9af2e624570da06b89404374fcaf00598def2d55`, PR #8506, 12/12 workflows PASS; Independent CAS run 51358285541, Linux and Windows uploaded JSON diagnostic regression PASS. Final log regression also PASS on both platforms at `42b6d3b`. Actual Issue delivery and operational installation remain M4.

## 5. 작업 지시문
```text
이슈 #8503의 전용 브랜치(feat/8503-actionable-failure-diagnostics-20261223)에서 2·3순위 실패 진단 반환 개선을 구현해.
1. 2순위(Maintenance BLOCKED):
   - tools/maintenance-agent.mjs: 입구 검증 차단 시에도 host.json의 actualControllerSha(40-hex)를 항상 포함하고, UPDATE_INSTALLED_SOURCE_DRIFT에 manifestInstalledSha/actualControllerSha 비교값 추가.
   - tools/maintenance-contract.mjs, independent-cas-watchdog-runtime.mjs, independent-recovery-lane.mjs: WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP의 전이 누락 상대 경로 목록 반환 확장(안전 상한·diagnosticsOmitted 유지, 비민감 상대경로만 허용).
2. 3순위(Controller REQUEST_FIELDS):
   - controller/common.mjs: REQUEST_FIELDS 차단 시 필드 값은 제외하고 missingFields/rejectedFields 필드명 목록만 안전하게 반환.
3. 보안 규칙: 시크릿·스택·절대 호스트 경로·필드 값 노출 금지.
4. 단위 테스트 추가·통과 → PR 전체 CI PASS → main 병합. (운영 Maintenance/Controller 설치는 별도 승인 단계로 분리 기록.)
```

## Controller selective candidate verification
- Approval preflight HEAD `261a27d87d2cd2c5410310916415599a9ee96051`: 6/6 workflows PASS; run 51379885423.
- Baseline `c3a69ae996700325b417a9f4608e8d23d64a9852` vs candidate `6cfc073616078b61c7bcc25e27aecae35e9f0a27`: BASELINE_REGRESSION_PARITY_PASS 11; same three pre-existing authentication/credential tests fail on both. REQUEST_FIELDS exact merged diagnostic tests 3/3 PASS. No additional regression detected in compared suite.
- M3/M4 completion not advanced by this preflight alone; approval registration, installation and actual readback remain to be verified. Recorded progress remains 60% pending full milestone evidence.

## 2026-12-24 진행 갱신
- M3: PR #8506 최초 소스 병합 SHA 5c1c8b4da78c84ee459b5404576ae2dcab46850e. 후속 Watchdog 보완은 별도 PR #8547 검증 필요.
- Controller 승인 #8530 병합 및 #8535 설치 SUCCEEDED; actualControllerSha 6cfc073616078b61c7bcc25e27aecae35e9f0a27; #8074 167/167 일치, 보호 상태 유지.
- Maintenance #8522 BLOCKED: HANDOFF_SOURCE_ISOLATED_ANCESTRY_DENIED. 미설치.
- #8541 REQUEST_FIELDS 차단 확인, 공식 응답 상세 필드 누락. Watchdog adapter/terminal/public projection 누락 보완 b8eb4fb73b68177255af822ac8c95e37f24877fc; 회귀시험 3종 추가 f31671122840f10dbc0db3fb54735a2fe95557ac.
- #8547 마지막 확인 OPEN, mergeable=false, CI 0건. 충돌 원인 및 시험 결과 미확정. 병합/Watchdog 설치 미실행.
- 다음: Main 충돌 해소, CI 및 3종 시험 검증, 후속 PR 병합, Watchdog 승인 설치, Maintenance ancestry 해결 및 실제 응답 검증. M4 미완료, 80% 유지.
