관련 이슈: [#7669](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7669)
작업 브랜치: `codex/controller-recurrence-prevention-20261216`
작성 기준 Main: `f0450cce0ff0ceb68fafae35bdef2419f1e13f43`

# Controller 반복 차단 구조 개선 — 작업지시문

## 목표와 승인 범위
현재 정상 운영을 유지하면서 같은 종류의 장애가 요청 생성·접수·조회·결과 회수·상태 집계에서 반복되지 않도록 기존 공통 구현을 개선한다. 지침만 추가하거나 요청별 예외 코드를 늘리는 것으로 완료 처리하지 않는다.
이번 등록은 구현 작업의 범위·검증·완료 기준을 확정하는 것이다. 이 문서 등록 자체는 코드 구현·배포·운영 검증 완료가 아니다.
기존 A/B 작업 승인 범위와 인증·무결성·CAS·단회 Claim·실제 활성 소유자 검증·복원 계약은 유지한다. 정상 업무에 새 인간 승인·전역 점검·새 인프라를 추가하지 않는다. 사용자가 중지한 다른 업무는 임의 재개하지 않는다.

## 검증된 기준선과 미확정 사항
- #7634: 후속 #7642 성공 후에도 열린 이전 요청이 남고, 접수 후 변경된 본문이 원래 Claim과 달라 REQUEST_CHANGED_AFTER_CLAIM이 반복 표시됐다. 실패 원장을 보존한 대체 종결 후 IDLE 복귀를 확인했다.
- #7655: source PR에 target pin이 없는 명세 출처 오류로 UPDATE_VALIDATE_FAILED. PREVALIDATION_UNTOUCHED_VERIFIED/mutationStarted=false. #7658 수정 후 #7660 실제 설치 성공. 이 실패는 작업 명세 작성 오류와 사전검증 범위 차이로 구분한다.
- #7649: Native envelope에 legacyInvocation이 없어 Legacy 전용 증명을 확보하지 못했다. 현재 Native 진단 #7651은 별도로 PASS. 이것을 과거 Legacy 증명 PASS 또는 현재 Core 실행 실패로 바꾸지 않는다.
- #7643/#7662: 약 1GB SQLite의 반복 batch 본문 검색 및 60초 제한. #7652 최적화, #7663 정확한 A/light 60→120초 이행, #7664 인계 명세, #7665 설정 설치 성공 후 #7667 원격 PASS/결과 전달 COMPLETE.
- 실제 Controller 0d335722bb1d86dafeea886ff951df2236ec5c2b, Receiver 23e4b9d41c450a7769ca71e8ced905f1c6cd96c8는 당시 운영 검증 증거다. 실행 전 현재 설치본을 짧게 대조하되, 변경되지 않은 성공 검사를 반복하지 않는다.
- 최종 확인 당시 Controller/CAS IDLE, Runner 6/6 online/idle. 전체 업무 데이터의 완전성까지 증명한 것은 아니다.
- GITHUB_ISSUE_INVENTORY_INCOMPLETE는 재관측 후 정상 전체 조회·접수로 회복했다. 정확히 어떤 predicate가 실패했는지는 미확정이다. 페이지 간 totalCount 변경을 실제 원인으로 단정하지 말고 재현·진단으로 확인한다.
- 근거: #6846, #7651, #7665, #7667, PR #7668 및 docs/operations/6846-remaining-work-20261215.md.

## 구현 전 한 번만 확인
1. 최신 Main, 해당 AGENTS.md, 현재 diff와 아래 관련 모듈을 확인하고 기존 공통 함수·테스트를 재사용한다.
2. 동일 목적의 최근 구현/진행 PR이 있으면 중복 개발하지 말고 이 이슈와 연결한다.
3. 변경은 이 브랜치에서 진행한다. 다른 작업의 미커밋 변경을 보존한다.
4. 아래 파일명은 현재 확인한 진입점이다. 실제 호출·소비 경로를 따라 변경 범위를 확정하고 15개 개별 예외나 사건 번호 하드코딩을 만들지 않는다.

## 작업 1 — 원래 실패 보존과 대체 완료의 자동 연결
관련 진입점:
- tools/independent-cas-watchdog-runtime.mjs: 기존 영수증 읽기, REQUEST_CHANGED_AFTER_CLAIM, isolatedIssues 및 현재 상태 집계.
- controller/issue-lifecycle-eligibility.mjs, issue-lifecycle-github-reader.mjs, issue-lifecycle-process-evidence.mjs, issue-lifecycle-review-evidence.mjs.
- tools/maintenance-agent.mjs: 검증된 untouched successor 및 원래 Claim/효과 관계.

구현:
- 기존 원본 요청/Claim/영수증을 기준으로 후속 요청의 대상·정확한 효과·보호 상태·실제 성공·사후검증을 연결하는 공통 resolver를 둔다. 변경된 현재 Issue 본문이나 제목·시간 근접성만으로 관계를 추정하지 않는다.
- 연결은 기존 검증된 successor/원장 계약을 우선 사용한다. 관계 증거가 없으면 자동 종결하지 않고 부족한 항목을 반환한다.
- 원래 FAIL/BLOCKED/UNKNOWN을 PASS로 덮어쓰지 않는다. 원본은 그대로 두고 별도 연결 기록에 predecessor/successor IDs, 원본 요청/영수증 해시, 성공 근거, 판정 시각을 기록한다.
- 검증된 대체 성공인 실행 요청만 기존 lifecycle 경로로 종결한다. 상위 프로젝트·데이터 복구 이슈나 다른 효과 요청은 자동 종결하지 않는다.
- 현재 실행 상태, 자원별 실제 차단, 미해결 실패, 대체 완료된 과거 실패를 구분한다. 과거 isolated issue 하나를 시스템 전체 BLOCKED로 대표하지 않는다.
- 본문 변조·실제 활성 lock·CAS 불일치는 해당 요청/자원에서 계속 거부하고 다른 독립 작업은 계속 접수한다.
- 자동 종결 API 실패는 결과 전달/정리 미완료로 표시하고, 저장된 성공 근거로 정리만 재개한다. 업무 효과를 재실행하지 않는다.
완료 조건: 원본 바이트 보존 + 검증된 후속 성공 자동 연결 + 대상 요청만 종결 + 정상 다른 업무의 접수 지속을 테스트와 운영 증거로 확인.

## 작업 2 — 실행 환경에 맞는 공통 조회 선택
관련 진입점:
- controller/operations.mjs의 coreSourceContextForDataRoot/nativeCoreForDataRoot 사용 경로.
- controller/legacy-core-invocation-readonly.mjs 및 기존 Native 소스·pin·manifest·Task/실행/완료 계보 검증기.
- 기존 요청 생성/준비·호환성 판정 및 결과 projection/소비 경로.

구현:
- 기존 공통 소스 식별 결과로 LEGACY/NATIVE/TRANSITION/UNKNOWN과 조회 목적을 함께 판정한다. GPT가 문서를 기억하는 것만으로 올바른 operation을 고르게 하지 않는다.
- 목적이 '현재 Core 상태/계보 확인'이면 검증된 환경과 지원되는 조회 경로를 기존 준비/라우팅 계층에서 선택하고 선택 근거·실제 operation을 결과에 기록한다.
- 명시적으로 요청된 '과거 Legacy invocation 증명'을 Native core-status 성공으로 자동 치환하지 않는다. 증거 부재/적용 대상 아님과 현재 운영 정상 여부를 분리해 반환한다.
- UNKNOWN이면 Legacy로 추측해 실행하지 말고 고정된 비민감 사유와 기존의 적합한 읽기 전용 확인 경로를 제시한다. 전환 중 선택 버전과 실행 pin 차이 자체를 오류로 만들지 않는다.
- Legacy 검증 자체, Native pin/manifest/Task/PID 생성 시각/완료 run 일치 검증은 유지한다.
완료 조건: 같은 일반 조회 목적이 Legacy/Native/전환 상태에서 적합한 실제 경로로 연결되며, 지원되지 않는 역사적 증명은 거짓 PASS나 현재 장애로 표시되지 않는다.

## 작업 3 — GitHub 목록 완전성 실패의 진단·회복
관련 진입점:
- tools/independent-cas-watchdog-runtime.mjs: graphqlInventoryPages, readGraphqlControllerInventory, createControllerDiscovery, lane별 캐시/백오프.
- tools/watchdog-discovery-probe.mjs 및 기존 installed recovery I/O의 bounded retry.

구현:
- 현재 하나의 GITHUB_ISSUE_INVENTORY_INCOMPLETE로 묶인 predicate를 고정 reason enum으로 구분한다. total 변화/중복 issue/closed node/라벨 부분 조회/누락 cursor/반복 cursor/최종 개수 불일치/페이지 한도 등을 식별한다.
- 비민감 진단만 필수 반환한다: reason, lane, pageIndex, expected/observed counts, attempt, observedAt, retryable, nextObservationAt. 자유 형식 원문·본문·인증정보·원본 cursor는 공개하지 않는다.
- 페이지 사이 목록 변화처럼 재시도 가능한 읽기 불일치는 기존 bounded retry를 재사용해 최대 1회 새 스냅샷을 읽는다. 이미 재시도되는 계층이면 중첩 재시도를 추가하지 않는다.
- API 권한·identity 오류나 실제 불완전 결과를 완전한 목록으로 승인하지 않는다. rate budget/resetAt과 기존 백오프를 지키고 무한 재조회하지 않는다.
- 마지막 완전 목록을 화면 참고로 재사용할 때 observedAt/stale를 명시한다. 오래된 목록이나 일부 페이지만으로 새 실행을 승인하지 않는다.
- 일시적 목록 관측 실패는 해당 lane의 접수 관측 상태로 표시하고, PC 실행 실패·전체 Controller 장애·다른 lane 장애로 확대하지 않는다.
완료 조건: 실제 실패 predicate를 원격 영수증만으로 식별하고, 읽기 변동은 정해진 횟수 내 회복하며, 불완전 목록 실행·API 호출 폭증·타 lane 차단이 없다.

## 작업 4 — DB 증가에 대응하는 고정 조회의 진행·예산 계약
관련 진입점:
- controller/source-inventory-runtime-readonly.mjs, controller/engine.mjs, controller/worker.mjs.
- config/operations.json, tools/maintenance-contract.mjs의 정확한 설정 이행.
- tests/source-inventory-runtime-readonly.test.mjs 및 기존 SQLite readonly 검사.

구현:
- 설치된 반복 검색 제거와 120초 예산의 성공 증거를 유지한다. 더 큰 고정 timeout으로 계속 넘기는 방식만으로 완료하지 않는다.
- 실제 쿼리 계획/측정으로 지배적 검색을 특정하고, 불필요한 본문 읽기·반복 집계를 추가하지 않는다. 같은 자료에 대한 대량 전체 hash/재조사를 반복하지 않는다.
- 기존 처리 경로에 고정 stage, 처리 수, lastProgressAt, elapsed/budget, 다음 재개 지점을 기록해 '실행 중/실제 timeout/상태 미확정'을 구별한다. 단순 heartbeat만으로 진행을 주장하지 않는다.
- 측정상 성장 시 예산 초과가 확인되는 구간은 bounded chunk/resume로 나눈다. checkpoint는 기존 workspace/원장 경로를 재사용하고 Issue로 임의 DB 경로나 SQL을 받지 않는다.
- chunk를 도입하면 DB identity/schema/유효한 snapshot 기준과 대상 범위를 연결하고, WAL 변경 시 다른 시점 데이터를 조용히 혼합하지 않는다. data_version은 연결 간 영구 snapshot ID로 오용하지 않는다. 일관성 미확정은 그대로 표시한다.
- 캐시가 실제로 필요한 경우에만 추가하고 정확한 무효화 증거를 설계한다. TTL·DB 파일 mtime만으로 WAL 변경을 무시하거나 stale 결과를 현재 PASS로 반환하지 않는다.
- hard cap·종료 확인·단일 자원 소유 규칙은 유지하고, timeout을 숨기거나 무제한으로 실행하지 않는다. timeout은 실제 고정 단계와 재개 가능 여부를 반환한다.
- SQLite 스키마/색인/자료를 운영에서 임의 변경하지 않는다. 별도 인프라·공급자 수집·Core/Writer 재실행을 만들지 않는다.
완료 조건: 대표 대형 저장자료에서 읽기 전용 조회 성공, 증가/예산 초과 테스트에서 구체적 진행·안전한 재개 또는 명확한 timeout, 같은 효과 중복 실행 없음.

## 함께 수정할 사전검증 누락 — 설치 전과 실제 설치기의 계약 일치
- tools/controller-update-approval-preflight.mjs가 검사한 범위와 실제 verifyControllerExecutionSource()의 출처·pin 읽기 범위를 일치시킨다.
- source PR에 target pin이 없는 경우를 설치 전에 고정 코드로 잡는다. commit ref/PR ref 각각의 실제 pin revision 규칙을 재사용하고 새로운 승인 게이트로 만들지 않는다.
- git/API 실패가 UPDATE_VALIDATE_FAILED 하나로 사라지지 않도록 해당 고정 단계·사유를 반환한다. 파일 존재/해시/정책/CAS 검사를 완화하지 않는다.
- 처음 이행 manifest가 아직 Main에 없는 CI와, Main 반영 후 실행 직전 preflight의 증거 범위를 구별한다. CI fixture 통과를 현재 Main pin 존재의 운영 증거로 주장하지 않는다.

## 검증 행렬 — 기존 테스트에 추가
1. 후속 성공/동일 효과/다른 효과/미확정 효과/본문 변경/종결 API 실패: 원본 불변, 대상만 처리, 업무 재실행 0.
2. Legacy/Native/전환/식별 실패/명시적 역사 증명: 선택과 의미 보존. Native PASS로 Legacy 증명 치환 0.
3. GraphQL 1페이지/다중 페이지/total 변화/중복·closed node/라벨 부분/커서 순환/한도/권한/429: 정확한 사유·bounded 호출 수·부분 목록 실행 0.
4. 빈/대형 DB, 최신 수집 시각 우선, 대소문자 LIKE 의미, WAL 갱신, 읽기 실패, 느린 단계, timeout/재개: 기존 집계·원본 자료·반환 계약 유지.
5. source PR pin 부재, commit/PR pin revision 차이, SHA1/SHA256 혼동, 설치본 drift, 정상 manifest: 실제 설치와 같은 판정.
6. 공통 반환기와 모니터 소비까지 통합 검증한다. reason/stage/hash가 다시 누락되거나 COMPLETE인데 필수 진단이 빠지면 실패다.

테스트는 실제 동작과 결과를 검증한다. source 문자열 일치만으로 대체하거나 assertion을 낮추지 않는다. Windows symlink 권한 등 도구 한계는 AUTOMATION_BLOCKED로 분리하고 동일 실패를 반복하지 않는다. 영향 없는 유효 검사와 #7665/#7667 성공은 재사용한다.

## 작업 순서와 최종 완료 기준
1. 위 구현을 기존 공통 함수 중심으로 최소 수정하고 회귀시험을 실행한다.
2. 실제 diff 기준 한국어 Draft PR을 작성한다. 최신 HEAD 관련 CI를 확인하고 사용자 승인 범위 내 기존 병합 정책으로 Main 반영한다. 무관한 신규 연구·독립 리뷰·전체 모듈 실행을 추가 완료조건으로 만들지 않는다.
3. 변경된 Runtime 구성요소만 기존 승인된 갱신/정상 종료 인계 경로로 반영한다. Main 병합만으로 설치 성공을 선언하지 않는다. 원본 bytes SHA256, 현재 installed SHA, import closure, 출처/pin, CAS/backup/rollback을 기존 계약대로 검증한다.
4. 과거 #7634/#7643/#7649/#7655/#7662를 재실행하지 않는다. 변경된 경로의 실PC 확인은 필요한 새 고유 요청만 제출하고 기존 요청·Run·결과와 연결한다. 실효과 재실행 없이 lifecycle 및 결과 전달만 재개 가능한지 확인한다.
5. 현재 상태와 과거 실패, Native와 역사적 Legacy 증거, 실행과 전달 상태가 일반챗/모니터에서 같은 의미로 보이는지 검증한다.
6. 실제 실패를 주입해 운영을 고장 내거나 정상 Core/Runner를 강제 종료하지 않는다. 오류 분기는 fixture로 재현하고 실PC에서는 필요한 정상 경로·무쓰기·실제 버전·결과 수신을 확인한다.
7. 원장에 변경 파일/commit/정확 HEAD CI/실제 설치 SHA/운영 요청·영수증/효과 카운터/잔여 미확정/다음 실행을 기록한다. 사례 번호별 예외나 설명 문구만 추가한 상태로 종결하지 않는다.

완료: 관련 구현·회귀·CI·필요 구성요소 운영 반영·새 요청의 원격 결과 소비까지 모두 확인되고, 네 가지 반복 경로와 설치 사전검증 누락이 위 행렬을 만족할 때만 이 이슈를 완료한다. 외부 서비스나 하드웨어 장애의 '절대 발생하지 않음'을 보장하지 않고 발생 시 정확한 범위·원인·자동 회복/재개가 확인됐다고 보고한다.

## 인수인계 형식
DONE / BLOCKED / AUTOMATION_BLOCKED:
핵심 변경:
검증:
Production/Manual Evidence:
중요 문제:
NEXT: 마지막 완료점과 정확한 다음 실행(민감정보 제외).

현재 재개 지점: 최신 Main에서 기존 resolver/조회 선택/discovery retry 구현을 대조하고, 작업 1의 변경 요청·후속 성공 fixture부터 추가한다. 운영 재설치나 과거 실패 재실행부터 시작하지 않는다.
