# #5871 Writer B 차단 조건 합리화 및 작업시간 단축

> **2026-12-05 후속 구조 변경:** #5871 당시 Legacy 유휴/drain 최적화와 검증 증거는 보존한다. #5900 이후 Native 호환 Core source 변경에는 [불변 Core 운영 정본](immutable-core-release.md)의 독립 B ACTIVATE/RESTORE를 적용한다. 아래 Legacy 유지보수 창을 Native 호환 변경의 기본 선행조건으로 재도입하지 않는다. 비호환 효과에는 해당 기존 보호 계약을 유지한다.

- 정본 이슈: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5871
- 담당: 프로세스 총괄 (zgmini / codex/controller-ops-lessons-20261105)
- 구현 저장소: ansqhd5774-Choi/zgmini-pc-control
- 전용 브랜치: codex/controller-ops-lessons-20261105-5871
- 분기 기준 main: b9eeb25cfb422dbe13bacc480306145a30cbd3aa
- 상태: 계획 및 검증된 경로 등록 완료. 실제 개발 0/6 (0%).
- 다음: 기존 유효 증거 재사용, 설치된 실제 실행 소스와 변경분 비교, 기준선 측정. 원본 요청 재실행 금지.

## 원본 요구사항

## 목적
정상 개발의 최단 실행 경로 확보. 불일치 자체가 아니라 실제 충돌·권한·운영 무결성 위험에 따라 판단하고, 중복 검증·대기·수동 재요청을 제거한다. 신규 공통 잠금, 신규 필수 선행 단계, 불필요한 인프라 추가 금지.

## 실제 장애 증거
- #5863: [PREIMAGE_BASE_STOP](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5863#issuecomment-7424037181). 기준 경로/HEAD/config/파일 목록·상태 복합 검사. #5850 PASS 이후 세부 실패 조건 미확정.
- #5862: [CORE_ACTIVE_WINDOW_DEFERRED](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5862#issuecomment-7423961178). PREFLIGHT_STOP으로 Claim 전 차단. Core 실행 인스턴스·관련 프로세스·상태·잠금 중 실제 원인 미확정.
- #5865: [PREPARATION_OWNER_STOP](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5865#issuecomment-7423999730). 선행 #5864는 읽기 PASS 2건이나 OPEN 상태로 closed 필수 조건 불충족 확인. 다른 로컬 인증 조건의 동시 실패 여부 미확정.
- 세 결과 모두 LAST_PASS/FIRST_FAIL=NONE. 메모리 부족으로 분류할 근거 없음.
- 검토 기준 [main 1fcae49b6](https://github.com/ansqhd5774-Choi/zgmini-pc-control/tree/1fcae49b6dbe4a132b2068e723e1c5ce04d762a3).

## 개선 요구사항
| 대상 | 합리화 방향 |
|---|---|
| 선행 이슈 | 승인·취소 여부 및 실제 보호 원장/영수증 검증 후 기존 종료 절차 자동 연계. OPEN 자체만으로 정상 작업 반복 금지. 제목·라벨이 권한/라우팅 경계이면 유지하고 기존 규칙으로 보정 |
| HEAD/config | 무관한 변경과 실제 충돌 분리. 관련 의존성·보호 대상·실행 설정을 확인하고 기존 승인 범위가 유지되는 경우만 안전하게 기준 갱신. 변경된 의미나 승인 범위 확대는 기존 승인 경로 적용 |
| 파일 | 불변 후보 검사 재사용. 실제 승인 대상·의존성·보호 파일 및 최종 CAS 유지. 서로 다른 변경도 안전한 병합과 승인 증거 검증 없이 적용 금지 |
| Core | 읽기/조사/독립 준비를 설치 보호와 분리. 후보 준비와 독립적인 읽기 관측을 겹치되 관측 결과를 최종 유휴 보증으로 사용 금지. 실제 설치 시 기존 잠금·정지/드레인·CAS 유지. 잔존 잠금은 기존 소유권 복구 경로로만 해소 |
| Receiver | 기존 진단 전달 구현 우선 재사용. 실제 운영 버전과 전달 경로 대조 후 누락된 단계·조건만 안전한 enum/집계 값으로 보존 |
| 인증·설치 경로 | 기존 보안·승인·요청 고유성·복구·운영 무결성 보존. 같은 요청 자동 재실행 금지 |

## 실행 구조
외부 절차 10단계 → 4단계 통합 목표(내부 필수 검사 삭제 아님):
1. 요청 접수·인증 및 기존 증거 확인
2. 기준 확인·후보 준비·Core 관측 중 독립 부분만 병렬 처리. 정상 경로는 즉시 진행, 변경된 부분만 재검증
3. 기존 원자적 잠금·최종 CAS·필수 Core 보호·설치
4. 사후 검증·통합 영수증 반환

## 코드 및 검증 경로
- writer-b/contract.mjs: assertWriterBPreimageBase / bindWriterBPreimage
- writer-b/single-pc-owner-once.mjs: validateScopedPreparationIssue
- writer-b/core-idle-window.mjs / windows-guards.mjs / windows-adapter.mjs / installer.mjs
- writer-b/independent-receiver-entry.mjs / tools/maintenance-contract.mjs / tools/maintenance-agent.mjs
- 기존 운영 성공 경로와 지침 재사용: writer-b/README.md, docs/operations/independent-research-execution.md. 기존 구현과 운영 설치 SHA 확인 후 변경 범위 결정. 과거 실패 요청 재실행 금지.

## 측정 및 완료 기준
기존/개선 동일 시나리오 비교: 정상 작업 총 소요시간(p50/p95), 검증 호출 횟수, 공유 잠금 점유시간, 재요청 횟수, 정상 작업 오차단율 및 실제 위험 차단율.
목표(미측정): 외부 절차 10→4, 중복 검증 70% 감소, 불필요한 재요청 90% 감소, 총 시간 40~60% 단축. 기준선 측정 후 현실적으로 조정하며 보안·운영 안전을 희생하지 않는다.
회귀: 무관한 HEAD 변경, config 형식 변경, 실제 설정 변경, 선행 PASS+OPEN, 취소/비인가, 파일 동일 부분 충돌, 독립 읽기, Core 실행 중 설치, 잔존 잠금, 최종 CAS 경쟁, 복구 및 다른 담당 작업 호환성. 정상 경로에 새 필수 단계/잠금/대기 추가 금지.

## 작업 계획 (0/6, 0%)
- [ ] 기존 구현·실제 운영 SHA·성공 경로 및 중복 개선 이력 확인, 기준선 측정
- [ ] 최소 변경 설계 및 위험/영향 범위 검토
- [ ] 기존 모듈 개선 및 조건별 회귀 테스트
- [ ] 기존 대비 시뮬레이션·성능/호환성 검증
- [ ] 기존 CI/PR 및 검증된 운영 적용 경로 사용
- [ ] 실제 운영 결과·소요시간·잠금·다른 업무 무영향 확인 및 종료

이번 이슈는 개선 계획 등록이며 설치 요청이나 재실행 요청이 아니다. 관련 기존 이슈의 상태 및 운영 설정은 변경하지 않는다.

---

출처: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5871#issuecomment-7424966955

## 프로세스 총괄 상세 실행 계획 (0/6, 0%)
담당: zgmini / codex/controller-ops-lessons-20261105. 실제 변경: zgmini-pc-control 최신 main 기반 전용 codex/controller-ops-lessons-20261105-5871 (아직 생성하지 않음). AGENTS.md의 역할/별도 지원 브랜치 기준 준수. 개별 담당자 요청 #5862/#5863/#5865 재실행·종료 금지.

1. **기준선·중복 확인 (0→10%)**: 마지막 유효 영수증과 관련 변경만 비교. #5865 선행 #5864 OPEN/PASS 증거 재사용; #5862/5863 보호 원장의 세부 진단 및 실제 Receiver 설치 SHA를 기존 등록 A/결과 조회 경로로 필요한 만큼만 확인. 기존 main 진단 전달/idle observation 및 설치 경로 차이 식별. 기존 시간 로그와 동일 fixture를 기준선으로 사용, 없는 시간은 미측정.
2. **최소 판단 설계 (10→25%)**: contract.mjs / single-pc-owner-once.mjs / windows-adapter.mjs / installer.mjs / windows-guards.mjs / core-idle-window.mjs / independent-receiver-entry.mjs / maintenance-contract.mjs / maintenance-agent.mjs 중 실제 변경 필요한 함수만 선정. 정상 경로 기존 검사 한 번, 불변 증거 재사용, 실제 drift에만 부분 재검증. 선행 A PASS 및 취소/권한/원장 확인 후 기존 완료 처리 연계; OPEN 무조건 허용 금지. HEAD/config는 동일 효과·대상/의존성/보호 상태·설정 의미를 증명할 수 있을 때만 fresh base 확정, 최종 CAS 유지. 후보 준비 중 독립 관측 가능, 실제 소스 교체 전 최종 유휴/드레인 유지. 기존 360s 승인 모드(#2234~#2236) 재사용 검토, 대기 상한 일괄 증가 금지. 신규 게이트/공통 잠금 없음.
3. **구현 (25→50%)**: 최신 main 기반 전용 브랜치 생성, 실패 조건 enum과 단계 전달부터 기존 코드 재사용/누락 수정; A 종료 연계 및 안전한 기준 갱신; 실제 중복 호출/대기 제거. 기존 명세·라벨·구형 결과 호환. 관련 없는 정책과 업무 파일 수정 금지.
4. **격리 회귀·시간 비교 (50→75%)**: 동일 fixture/동일 환경에서 정상·무관 HEAD 변경·config 표현 변경·실제 설정/대상 충돌·PASS+OPEN/취소·권한 오류·Core busy·잔존 lock·최종 CAS race·rollback·독립 작업을 기존/개선 비교. 실제 경과(p50/p95), 호출 수, 공유 lock 점유, 재요청 및 오차단 수를 기록. 신규 위험 허용 0건, 정상 경로 성능 악화 없음; 목표 미달 시 실제 병목만 재설계. 시뮬레이션을 실PC 측정으로 혼용 금지.
5. **CI·병합·필요한 운영 적용 (75→90%)**: 기존 영향 범위 CI, 정확 HEAD 병합/변경 blob 확인. 실제 설치된 Receiver/Watchdog 의존성 변경 시에만 기존 유지보수 갱신 및 handoff 경로 사용; 정상 Controller 재설치 금지. 기존 tools/maintenance-request.mjs prepare/submit/reconcile 및 실제 명세/CAS/Claim/복구 계약 재사용. 운영 적용 범위 변경/핵심 보호 변경은 기존 조건부 정책 준수. 실행 불명 재전송 금지.
6. **실PC 확인·종료 (90→100%)**: 기존 진행 중 요청은 원장 조회만, 필요한 신규 정상 효과가 있는 경우만 고유 요청으로 기존 독립 B 또는 기존 Workflow 중 하나 선택. 실제 설치 SHA/실행 결과/시간/보호 무변경/다른 업무 비차단 확인. 공통 지침은 계약 변경 부분만 갱신, #5871 완료 증거·잔존 문제 기록 후 종료.

공식 경로: [AGENTS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/AGENTS.md), [Writer B routes](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/writer-b-execution-routes.md), [Controller runbook](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/controller-operation-runbook.md), [갱신 계약](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/CONTROLLER_AUTO_UPDATE.md), [Writer B 성공 경로](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/writer-b/README.md). 문서상 경로 검증과 현재 설치 버전 확인은 구분한다.
위 단계별 %는 계획상 가중치이며 실제 완료 증거가 있어야 진척 반영한다. 이번에는 계획만 등록하고 브랜치/코드/운영 상태는 변경하지 않는다.

---

출처: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5871#issuecomment-7425030510

## 검증된 실제 작업 경로 보완 (2026-12-05)
기존 상세 계획(댓글 7424966955)의 실행 경로를 구체화한다. 문서/과거 실제 성공 증거를 재사용하고 현재 설치 SHA/권한/효과의 적합성은 필요한 범위에서만 확인한다. 작업 순서는 그대로 6단계이며 새 Gate를 추가하지 않는다.

### 1. 소속·분기·소스 검증
- AGENTS.md 33,52행: 총괄 소속 zgmini / codex/controller-ops-lessons-20261105, 실제 수정 zgmini-pc-control. 최신 main SHA를 조회하고 별도 codex/controller-ops-lessons-20261105-5871 분기. 기존 담당 브랜치 전체 merge/덮어쓰기 금지.
- 기존 관련 테스트 및 CI 선택, 정확 PR HEAD 검증, 병합 SHA/변경 blob readback. 전체 CI를 추가 필수 Gate로 강제하지 않는다. GitHub API 소스 조회·PR 사용. 실제 로컬 실행 환경이 없으면 기존 CI를 활용, 새 Runner/Workflow 생성 금지.
- 일반챗은 #68 전체 댓글 조회 금지. 원본 direct comment REST GET /repos/{owner}/{repo}/issues/comments/{id}, 관련 results JSON/TXT와 필요한 구간만 확보. 원본 실패 요청 재실행 금지.

### 2. 진단 및 실제 기준선
- 원본 #5863(7424037181), #5862(7423961178), #5865(7423999730) 및 선행 A #5850/#5857/#5864의 기존 보호 원장·실행 증거 우선. 현 main의 idleObservation projection 존재: 누락 원인이 운영 버전/전달 손실/관측 자체 부재 중 무엇인지 기존 증거로 구분. 공개 요약만으로 상세 원장 확인 완료 주장 금지.
- 실제 과거 결과 보관 재조회 #5431 PASS, 잠금 중 독립 읽기 #5427 PASS, 복구 #5429 PASS, 독립 A #5432 PASS: [독립 복구 정본](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/independent-recovery-lanes.md). 복구 inspect는 원래 등록된 복구 유형에만 적용하며 임의 Writer 원장 파일 조회 권한으로 확대하지 않는다.
- 기존 A급 preimage 성공 #5812: 제목 pc-job, 라벨 pc-job, schema ZGMINI_PC_JOB_V1, operation writer-install-preimage-readonly. 9필드 schema/requestId/chatId/operation/sourceRepository/sourceBranch/sourceSha/preimageManifestPath/preimageManifestSha256. 필요한 실제 변경 원본만 이 기존 경로로 관측하고 원본 완료 증거 재사용. #4844 독립 A는 승인된 한정 범위에서 검증된 사례이며 모든 manifest에 범용 적용된다고 추정하지 않는다.
- 기존 A가 유효하면 별도 준비 요청 없이 B의 내부 준비를 이용. 필요할 때만 pc-writer-prepare-readonly / pc-maintenance 기존 준비 계약 사용. #5490/#5492는 수신·STOP 회신 검증이지 준비 성공 아님. #5595는 ORIGINAL/TASK/CANDIDATE PASS 및 IMPORT BLOCKED 상세 회신 검증. 공개 불허 원문은 보호 원장에 유지.

### 3. 최소 수정 및 실행기 선택
- [최소 효과 계약](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/writer-compatible-effects.md): PR #5592/#5596, 운영 원본 기준 결정적 AFTER 합성·실제 import 검사 재사용. 새 preview Gate 금지. 기존 삽입 계약은 해당 Writer 기능 변경에 한정하며 제어 저장소 수정 자체의 선행조건 아님.
- 기존 7파일 Receiver 런타임 해시가 동일하고 실행 소스 pin만 변경되는 경우: 기존 Writer source-only handoff 우선. [실제 운영 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/writer-compatible-effects-20261203.json): Receiver source ad3bbf4a2ffb9f0eb20a1aa7bf42ca0019dc1abd, STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED, runtimeSevenHashesUnchanged=true, 4개 변경 실행 소스 및 전체 설치 소스 검증 PASS. #5594 독립 복구 갱신 PASS와 구분. 이 SHA는 과거 선례이지 현재 설치값이 아니다.
- Receiver 런타임 또는 Watchdog 실제 변경 시만 기존 갱신 명세/분리 handoff 사용. tools/handoff-maintenance.mjs --source-sha <실제 목표 SHA>는 인증된 기존 실행 환경의 명령이며 일반챗 수동 실행 필수 아님. 정상 Receiver/Controller/Watchdog 재설치 금지.
- 독립 복구 수신기 자체가 변경될 경우에만 기존 pc-recovery-lane-update / pc-maintenance, ZGMINI_RECOVERY_LANE_UPDATE_REQUEST_V1, operation=recovery-lane-update, requestId/controlRepository/sourceSha/manifestSha256의 기존 bootstrap 사용. #5433 같은 버전은 archive 재사용; #5488 STAGED는 기존 activation만 재개한 실제 선례. 동일 효과 재설치 금지.
- Controller 자체 변경이 실제 필요한 경우에만 [Controller runbook](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/controller-operation-runbook.md), [자동 갱신](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/CONTROLLER_AUTO_UPDATE.md) 사용. tools/maintenance-request.mjs prepare/submit/reconcile/verify 및 prepareMaintenanceIssue() 반환 봉투 그대로 사용. pc-controller-update + pc-maintenance/pc-independent. 기존 실제 설치 manifest와 변경 delta/import closure 검증. Controller 업데이트를 Writer source-only 작업의 전제 조건으로 요구하지 않는다.

### 4. 실제 Writer B 검증 (기존 기능 담당의 정상 신규 효과가 있을 때만)
- [#5814 실제 설치 성공 영수증](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5814#issuecomment-7406171456): SUCCEEDED / WRITER_B_INSTALLED_VERIFIED, INDEPENDENT_MAINTENANCE_RECEIVER, 2파일, reportUpload VERIFIED. 보호 상태와 Workflow 상태는 해당 영수증에서 UNVERIFIED이므로 별도 증거 필요. #5812 원본 A CLOSED. 정확한 기존 B 계약: 제목 pc-writer-source-install, 라벨 pc-maintenance + pc-independent + pc-writer-b-install 동시 생성, 7필드 schema=ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1, requestId, chatId, operation=pc-writer-source-install, controlRepository, preimageIssueNumber, effectSha256. 실제 새 효과가 필요할 때만 기존 검증기로 봉투 완성. 이전 ID/효과 해시 복사 금지. 같은 원본은 조회/resume.
- 대체 경로: 기존 .github/workflows/pc-writer-b-source-once.yml (issues.opened, pc-writer-b-install 생성 라벨). 정확한 Workflow 계약 선택. 독립 B와 동시 제출 금지, 불명 결과 시 전환 재제출 금지.
- 자연 유휴 반복 실패 시 #2234/#2235/#2236 실제 성공의 PAUSE_NEW_STARTS_DRAIN_360S_V1 경로가 현재 효과와 설치 버전에서 허용되는지 확인. 원본 Task XML 고정·신규 시작 억제·자연 drain·최종 CAS·복원. 독립 B에 해당 선택 모드가 실제 지원되는지 별도 확인; 구형 envelope에 임의 필드 추가 금지. 일괄 timeout 증가/강제 종료/lock 삭제 금지.
- 결과는 원본 issue의 최종 JSON/TXT/댓글, 실제 설치 source 및 해당 효과의 사후 확인으로 판정. 정상 PC를 고장 내거나 증거용 가짜 B 실행 금지. 기존 원담당 요청 인수·종결 금지. 실제 실PC 시험 대상/운영 SHA 미확보는 그대로 기록.

### 5. 시험과 작업시간 단축
- 기존 writer-b/* 관련 test 및 maintenance 관련 tests에서 실제 수정 함수만 회귀. mock 시계 기반 기존/개선 대기 비교와 실제 wall clock 측정 구분. 기존 독립 research는 등록 범위의 저장자료 분석에만 사용하며 운영 설치/임의 파일/테스트 실행기로 확대하지 않음.
- 정상 경로 호출 수/실제 경과/공유 lock 점유/재요청과 오차단 비교. 기존 CI 및 실PC 정상 효과의 유효 영수증 재사용. 실패 세부 enum/안전한 집계 외 민감 증거 공개 금지.
- 종료 조건: 정확 HEAD CI, 필요한 변경만 설치, 실제 source/효과/시간/보호 readback, 타업무 무차단 확인. 문서와 소스 병합만으로 운영 완료 처리 금지.

정본: [AGENTS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/AGENTS.md), [Writer B routes](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/writer-b-execution-routes.md), [compatible effects](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/writer-compatible-effects.md), [independent recovery](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/independent-recovery-lanes.md), [Writer README](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/writer-b/README.md), [independent research](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/operations/independent-research-execution.md).
이번 변경은 계획 보완만 수행. 브랜치/코드/운영 요청 미생성. 실제 개선 0/6 (0%), 다음 작업은 최신 main 전용 브랜치 분기 및 실제 병목/기준선 확인.

## 등록 시점 정정
전용 브랜치는 위 main SHA에서 생성했다. 앞선 댓글의 '미생성' 표현은 당시 이력이다. 계획 등록은 실제 코드/운영 적용이 아니다. 향후 검증된 완료점 및 다음 행동은 이슈와 이 문서에 기록한다.
