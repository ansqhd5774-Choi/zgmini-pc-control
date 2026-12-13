# #7057 Cline 운영 개선 — 초기 진행 원장 및 인수인계

작업 브랜치: `codex/7057-cline-operations-improvement-20261213`

## 목적
#6568 운영 전환 이후 독립 점검 담당으로 실적·장애·재발 방지 개선 과제를 발굴하고 검증한다. 기존 #7033 직접 수정 및 #6568 재개는 범위 제외. #6846 기존 담당과 중복 구현 금지.

## 관측 증거 (2026-12-13 KST)
- #7033: 00:12:51 등록, 00:14:05 원인 기록. Cline 결과 생성과 정리 규격 불일치; Run 48989066399 후처리 SKIPPED / WORKSPACE_FILES_UNEXPECTED. 기존 담당자 해결 유지.
- 자동 감시 기록: 하위 이슈 전수 조회 불완전, 08:32부터 비공개 artifact 목록 미반환 보고, 12:32 양쪽 저장소 읽기 미확인. 직접 재조회에서는 인증 및 PC-Control 소스 읽기 정상. 권한 장애로 단정하지 않는다.
- 독립 SHA-256 재계산 완료 증거 없음. 기록상 전달 성공과 독립 검증 성공을 분리한다.

## 개선 과제 및 완료 조건
- [ ] 기존 지침·원장·담당 경계 확인, 중복 과제 제거.
- [ ] 신규 operation의 생성/전달/보존/정리 계약 및 통합 회귀시험 누락 점검, 재발 방지 기준 발굴. #7033 자체 구현 제외.
- [ ] 인증·저장소·하위 이슈·artifact 목록 조회 실패 원인 분리, 페이지네이션 및 조회 완전성 검증. 빈 결과를 성공으로 간주하지 않음.
- [ ] 정확한 원본 바이트 기반 SHA-256/크기/requestId/source SHA/전달 영수증 대조 및 중복 방지 지속성 검증. 비공개 내용 공개 금지.
- [ ] PASS/BLOCKED/FAILED/RUNNING/INCOMPLETE/NO_UPDATE 분리, 발생·발견·보고·해결 시각 및 실제 실적 집계 개선.
- [ ] 개선안별 담당·검증 경로·회귀 증거·운영 확인·완료 원장 기록. 미확인 항목은 PARTIAL 유지.

## 작업 제약
정기 감시는 읽기 전용 유지. 본 이슈와 전용 브랜치는 사용자 승인에 따른 별도 개선 업무이다. 기존 이슈 변경, PC job 재실행, 강제 정리, 운영 설정/권한 변경, 무단 설치 금지. 실제 결함만 기존 승인 경로로 개선하며 운영 변경은 별도 승인·검증을 따른다. 최초 진행률 0% (등록 단계, 구현 미착수).

## 초기 원장
등록 및 브랜치 생성 완료. 개선 구현 0%. 기존 #7033 원인 기록: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7033#issuecomment-7654038055
직접 확인한 Main blob: report-temp-retention.mjs 904175ea079d1be69a3026480d7659ebaca891a0; cline-development-proposal-store.mjs 56728107aa56446d3ee3bd50e47588e8dfd44078; cline-development-private-delivery.mjs 765093fd1c585564553e06350d1be52369a7de5f. 운영 PC 실제 잔류 목록 미확인. 감시 실패 근본 원인 미확정.

## 다음 작업 순서
1. 기존 지침과 담당 경계 조사 (15%).
2. 통합 계약 및 재발 방지 점검 (20%).
3. 조회 완전성 및 오류 분류 검증 (20%).
4. 독립 무결성·중복 검증 (20%).
5. 보고 체계 개선 및 회귀 검증 (15%).
6. 운영 증거 및 완료 원장 정리 (10%).
가중치는 초기 계획이며 실측 완료율 아님. 각 단계 증거 확보 후 갱신. 정기 감시 설정은 변경하지 않는다.

## 후속 구현 및 검증 기록
- Host 진단 개선 commit 02c1e8cf5a5aeca4056e2fe915fd3c59d32ad245; 격리 시험 9/9, 재현 fixture 73df9a8a42d48499b09dfc2ad57097ed6075cb0c. 실제 Node 통합시험 미실행.
- 반환 경계: report-upload-verified.mjs의 TXT 렌더는 result/prior 제외. JSON은 전체 projection, upload.mjs 이슈 댓글은 JSON/TXT 포함. 대용량은 분할 envelope 및 해시 조립. 감시는 TXT 단독 판정 금지, JSON 및 필요 시 전체 parts 검증을 기준으로 설계. TXT 누락은 기존 의도된 형식이며 운영 감시가 실제 TXT만 사용하는지는 미확인.
- 기존 지침 및 담당 경계는 부분 확인, 중복 PR 전체 검증 미완료. 공식 단계 완료율 0% 유지. 다음 실제 Node 회귀 및 감시 조회 경로 확인. 운영 변경 없음.

- 자동 감시 saved definition 조회: Automation_bb1030eb417c8191baab6972d4c15155 get 호출 HTTP 404 Action not found (호출 전 오류). 자동화 삭제/중단 또는 권한 실패로 단정 금지. 실제 prompt 전체 및 최신 결과 미확인. GitHub branch에서 기존 두 JSON 결과 직접 조회 성공(blob 2a5a74c0e23392f9ae3c7b424cf6ce6c89d9ae6d, a3340a52d4adf16ca11329f6c275ba3cf05c1905). 현재 연결 도구 목록에 subissue 조회 전용 기능 미발견. 전수 조회 완료 주장 금지. 자동화 설정 변경 없음. 다음 조회 완전성 판정 규칙 및 독립 검증 fixture 작성. Node 통합시험 미실행.

## 2026-12-13 16:40 KST — 누적 원장 동기화
- 감시 후보 모듈 6개: coverage, verdict, integrity, dedup, execution, cycle. 통합 코드 e63b90b75049f8aded7f12b406272f69167ca261; 실행 증거 없는 PASS 차단. Host 개선 포함 구현 파일 7개.
- 격리시험 누적 보고 58/58; 실제 Node 무결성 13/13은 기존 댓글 보고 기준이며 본 갱신에서 재실행하지 않음. 신규 통합 fixture 936114229622733221549846a1b235f1b2e6feed, 11건 작성/실행 미확인.
- 병목: 운영 감시 adapter 및 원본 인증, RUNNING 증거, 지속 원장 연결 미확보. 후보 함수만으로 운영 개선 완료 주장 금지.
- 다음: 정확한 6개 모듈 및 fixture를 독립 Node 환경에 확보, blob 대조 후 신규 11건 실행. 이후 기존 감시 호출 경로 확보 및 연결 검증. 기존 시험 반복 금지.
- 공식 가중 단계 완료율 0% 유지, 부분 구현 실적 별도 기록. 운영 변경 및 타 이슈 작업 없음.

## 신규 통합시험 실행 증거
- 독립 Linux Node v22.16.0, 6개 모듈 및 시험 파일 Git blob SHA 7/7 일치. 시험 blob f41dd3c6cde99291ed59b86da1e0e2e2f458e567.
- node --test tests/controller-7057-monitor-cycle.test.mjs: 11/11 PASS, fail/skip/cancel 0, 135.632331ms. 합성 fixture 기반이며 운영 인증/adapter 검증 아님.
- 기존 Node 무결성 13건과 합계 24개 시험 항목. 공식 단계 완료율 0% 유지. 다음 기존 운영 감시 호출 경로 확보 및 연결 검증. 운영 변경 없음.

## 실제 예약 감시 조회 경로 정정
- get 404는 호출 경로 문제로 한정. peek(jawbone_id, include_recent_runs:true) 성공, 예약 active, 기록 18/18 completed. 최신 16:32 KST 결과 INCOMPLETE / DEDUP_STATE_UNAVAILABLE, 양 저장소 조회 및 독립 체크섬 미완료. 권한 장애 미확정. 예약 완료와 업무 성공 분리.
- 실제 저장 지침: 읽기 전용 GitHub, #6568 및 하위 이슈, 원본 바이트 검증, 과거 baseline 제외, requestId+content SHA256 중복 방지, prior run history 사용. 기존 후보 dedup의 requestId/sourceSha/hash 키는 원본 정합성용이며 감시 알림 중복 기준과 구분 필요. 기존 baseline 제외 fixture 및 과거 기록 불완전 시 알림 억제 검증 필요.
- 예약 작업은 JS 모듈을 직접 실행하는 경로로 확인되지 않음. 별도 운영 adapter 존재를 가정하지 않는다. 자동화 변경 없이 Cline Controller 접수/실행/반환 병목 개선을 계속한다. 공식 진행률 0%, 이번 갱신 신규 시험 없음.

## Controller 실행 시간 경계 대조
- 실제 성공 48971456653: 전체 165687ms, 내부 89333ms, 차이 76354ms. 48989066399: 전체 196326ms, 내부 114428ms, 차이 81898ms. 차이는 병목 후보이지 낭비 확정 아님.
- operations.mjs에서 loadPinnedSdk → acquireDevelopmentOriginals → bindApprovedDevelopmentInput → runDevelopmentHost; child에서 다시 loadPinnedSdk → structuredClone → prepare → sdk.run. 별도 프로세스의 검증이므로 중복 제거 보류. Host 195000ms는 child 초기화 포함. 단계별 단조 시간 계측 및 고정 숫자 필드 반환 설계가 다음 작업. 기존 승인/종료/시간 제한 유지. 신규 시험 없음.

## Controller 계측 후보 검증
- 7d41dda0502fff87cca0391e016d8ddedfbb1362 계측 7개 구현, d89ca95d7433a04315f3e4008436f345ba7d572c 승인/입력 거절 및 SDK import 귀속 수정. 원문 검증 완료.
- 실제 projection 함수 추출 격리 시험 6/6 PASS: PASS/BLOCKED/STATE_UNKNOWN 숫자 7개 보존 및 stdout 제외, NaN/Infinity/문자열 제외. 실제 Worker 실행/Node 회귀시험 아님. Child 내부 및 외부 엔진 시간은 미계측. 공식 진행률 0%. 다음: 실제 회귀시험과 Child 내부 계측 설계.

## Host lifecycle 계측 및 격리 회귀시험
- Host d360502a20fbe2b3fb3d938cc161a97655ede357, Controller d16d0af46e6fee8ea1cecdadf6d24074732f5b7b, 시험 1a827cc898003d6693b73e18401a4a215985355f.
- 실제 브랜치 소스/시험 추출, JS 모의 EventEmitter/Buffer/monotonic clock 및 경로 검증 환경에서 23/23 PASS (기존20+신규3). Node 네이티브 실행 및 운영 증거 아님. 공식 0%. 다음: 실제 Node 시험 경로 확보, 반환 통합 검증. 기존 timeout/SDK/운영 설정 불변.

- Controller 실제 필터 및 공개 projection 연결 격리시험 6/6 PASS: 정상, 음수/소수/미등록 키, 부분값, Infinity, 문자열, 미존재. Node/운영 실행 미확인.

## 2026-12-13 21:38 KST — PR #7085 main 병합 충돌 해소 · 네이티브 Node/CI 검증 · 무관 실패 분리
- `origin/main` 병합 충돌(`controller/operations.mjs`) 해소: `developmentHostFailureEvidence`와 `hostFailure` 동시 보존, `tests/controller-7057-host-failure-projection.test.mjs` 인자 정합 반영 (커밋 `b6756b98897270441ede2fa951420dddce38478b`).
- 로컬 Node v24.19.0 네이티브 실행 8개 시험 파일 **68/68 PASS** (`fail/skip/cancel/todo 0`, `exit 0`): Host lifecycle 23/23, failure projection 9/9, monitor cycle 11/11, monitor integrity 13/13, child failure diagnostic, audit/workflow 회귀 포함.
- Draft PR #7085 hosted CI (`b6756b98897270441ede2fa951420dddce38478b`): **7/8 PASS** (`ZGMINI Controller Audit Contract Source Tests / source-only`, `regression`, `audit`, `handoff-source-tests`, `maintain-source-and-receipts`, `hosted-negative-contracts`, `consumption-readback`).
- 1건 실패(`ZGMINI D05 Readonly Source Tests / source-only`, 206/207, `PREIMAGE_STAGE_MANIFEST_SCOPE_STOP`) 원인 분리: `main`에 기존 존재하는 `#7057` 무관 manifest 2건(`approvals/writer-preimage/chart-2028-credit-supply-20261210.json` 내 `.ts` 경로, `approvals/writer-preimage/d249-rpo-1883-20261212.json` 내 `scripts/research/` 경로)이 `preimage-manifest-contract.mjs` 허용 규칙과 불일치. `#7057` 범위 외이므로 수정하지 않음.
- Draft PR #7085 미병합 유지, 운영 런타임/설정 변경 없음.
