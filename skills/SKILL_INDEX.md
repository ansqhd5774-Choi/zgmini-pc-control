# ZGMINI 공통 스킬 색인 R2.0

현행 [R2.0 지침](../docs/operations/ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md) · 단일 정본 [SKILL_INDEX.json](SKILL_INDEX.json). 이 표는 JSON의 빠른 열람용 요약이며 독립 실행 정책이 아니다. main 공식 등록 28개; 기존 운영 경로를 바꾸지 않는다. 기존 증거와 원본은 재사용하고 새 실행 또는 조합 승격으로 해석하지 않는다.

| 스킬 ID | 목적 | 기존 operation | 효과 | 검증 |
|---|---|---|---|---|
| GH-SOURCE-AUDIT-R1 | 소스 커밋·브랜치 확인 | `source-audit` | READ_ONLY | PROD_VERIFIED |
| PC-PROCESS-INVENTORY-R1 | PC 프로세스 조회 | `process-inventory-readonly` | READ_ONLY | PROD_VERIFIED |
| PC-SERVICE-TASK-INVENTORY-R1 | 서비스·예약 작업 조회 | `process-service-task-inventory-readonly` | READ_ONLY | PROD_VERIFIED |
| PC-SOURCE-PREFLIGHT-R1 | PC 정적 소스 사전 진단 | `pc-source-preflight` | READ_ONLY | PROD_VERIFIED |
| PC-SOURCE-ORIGIN-R1 | PC 소스 위치 확인 | `pc-source-origin-readonly` | READ_ONLY | CANDIDATE |
| WR-INSTALL-PREIMAGE-R1 | Writer 설치 전 원본 검증 | `writer-install-preimage-readonly` | READ_ONLY | PROD_VERIFIED |
| WR-CORE-STATUS-R1 | Core 상태 확인 | `core-status` | WRITE_LOCAL | PROD_VERIFIED |
| PC-SHARED-RESOURCE-OBSERVE-R1 | 공유 자원 상태 관측 | `shared-resource-release-readonly` | READ_ONLY | PROD_VERIFIED |
| PC-CONTROLLER-AUDIT-R1 | Controller 운영 증거 조회 | `controller-operating-audit-readonly` | READ_ONLY | PROD_VERIFIED |
| WR-CORE-RUNTIME-SOURCE-R1 | Core 실행 소스 관측 (092, 현행 지침상 Legacy 용도 제한) | `core-runtime-source-readonly` | READ_ONLY | PROD_VERIFIED |
| PC-RUNNER-SMOKE-R1 | Runner 실행 경로 확인 | `runner-smoke` | READ_ONLY | PROD_VERIFIED |
| PC-RUNNER-STATUS-R1 | 전용 Runner 상태 원장 조회 | 기존 결과 조회 | READ_ONLY | PROD_VERIFIED |
| MON-BLOCKED-CHECK-R1 | 기존 유지보수 차단 영수증 조회 | 기존 결과 조회 | READ_ONLY | CANDIDATE |
| MON-PROVIDER-HEALTH-R1 | 공급자 기능별 공개 집계 조회 | 공개 GET | READ_ONLY | CANDIDATE |
| GH-PR-FILES-SHA-R1 | 병합 PR 수정 파일 및 Blob SHA 대조 | 기존 GitHub REST GET | READ_ONLY | PROD_VERIFIED |
| CF-W05-VERSION-PARITY-R1 | Cloudflare 빌드·활성 버전 동일성 검증 | `w05-cloudflare-build-active-parity-readonly` | READ_ONLY | CANDIDATE |
| UI-LIVE-DOM-CHECK-R1 | 운영 홈 공급자 팝업 PC·모바일 검증 | 기존 Playwright 스크립트 | WRITE_LOCAL | PROD_VERIFIED |
| GH-WRITER-SOURCE-TEST-R1 | Writer 기존 CI 증거 조회 | GitHub CI GET | READ_ONLY | PROD_VERIFIED |
| PC-WRITER-INSTALL-R1 | 기존 독립 B Native Writer 선택 설치 | `pc-writer-source-install` | WRITE_PROD | CANDIDATE |
| WR-LAST-RUN-INSPECT-R1 | Writer 최근 저장 결과 및 게시 영수증 관측 | `writer-publication-evidence-readonly` | READ_ONLY | PROD_VERIFIED |
| UI-MARKET-SCORE-CHECK-R1 | 고용 R54 저장 이벤트·D1·공개 시장 점수 대조 | `market-r54-d1-api-readback-readonly` | READ_ONLY | PROD_VERIFIED |
| PC-CLINE-ISOLATED-VERIFY-R1 | Cline 격리 패치 적용·회귀시험 | `cline-development-isolated-verify` | WRITE_LOCAL | TEST_VERIFIED |
| CF-LIVE-BUNDLE-DIFF-R1 | 공개 스크립트 후보 문자열 관측 | `inspectLiveBundle` | READ_ONLY | TEST_VERIFIED |
| CF-W05-LOCAL-ATTESTATION-R1 | 기존 인증 기반 활성 Worker 출처 검증 | `w05-live-source-attestation.mjs` | READ_ONLY | PROD_VERIFIED |

| MON-RECEIPT-BIND-R1 | 공통 작업 영수증 연결 | `bindReobservedReceipt` | READ_ONLY | TEST_VERIFIED |
| MON-NOTIFICATION-IDENTITY-R1 | 공통 알림 식별 | `createNotificationIdentity` | READ_ONLY | TEST_VERIFIED |
| GH-MONITOR-SNAPSHOT-R1 | 공통 저장소 스냅샷 조회 | `createRepositoryReader` | READ_ONLY | TEST_VERIFIED |
| MON-GITHUB-CAS-R1 | 공통 원장 CAS 저장 | `createGithubCasStorage` | WRITE_PROD | TEST_VERIFIED |

- 검색: 작업 목적에 맞는 행을 찾고 JSON의 해당 항목과 원본 경로를 확인한다. 없으면 본업을 계속한다.
- 실행: 기존 pc-job 계약 및 인증·CAS·Claim·자원 조건을 유지한다. 제출은 실제 성공이 아니다. 원본 요청의 결과를 회수하며 효과가 불명확할 때 재제출하지 않는다.
- 검증: 17개 PROD_VERIFIED는 역사적 실행 SHA·정확 스크립트 바이트·기존 GitHub 조회 계약 중 각 JSON에 기록된 증거 범위에 한정한다. GH-PR-FILES-SHA-R1 및 GH-WRITER-SOURCE-TEST-R1은 연결 도구의 구현 SHA가 아니라 실제 조회 결과를 검증했다. #7543은 제한된 프로세스 수·PID/PPID만, #7420은 서비스 1개·Task 16개 이름/상태만, #7560은 두 표본 관측만, #7574는 Watchdog·Supervisor 로컬 6 child 및 고정 원장 2개와 별도 파일 핀 2개만 입증한다. #7560은 자원 해제·승인 권한이 아니며 #7574는 GitHub Runner 연결/Drain 또는 전체 보호 상태 검증이 아니다. #7577 probe unavailable, #7387 감사 불완전, #7545/#7687 반환 INCOMPLETE 및 #7709 소스 병합 이력을 보존한다. 최신 설치본 호환은 UNKNOWN; 구형 Controller 설치·롤백을 지시하지 않는다. 나머지 5개 CANDIDATE. core-status의 private workspace stage 쓰기를 WRITE_LOCAL로 보수 분류했다. 병렬·멱등성은 확인 전 비허용으로 기록했다.
- Runner smoke: #7243 독립 Watchdog A의 실행 성공 및 메모리 수치 반환만 입증. #7122 반환 누락과 #7123 병합 이력을 보존하며 GitHub Runner 전체 연결·CMD 실행 추적·현재 메모리 admission으로 확대하지 않는다.
- 092 제한: #7561의 역사적 Native 관측 PASS와 현행 [GENERAL_CHAT_START](../docs/GENERAL_CHAT_START.md)의 실행 지침을 분리한다. 092를 Native Runtime 검증으로 제출하지 않는다. Native 지원 설치본의 `core-status` 및 불변 Core 운영 정본을 우선 적용한다. #7561의 3402개 manifest 검증 보고는 28개 반환 파일의 제한된 증거이며 전체 원격 파일 대조나 동일 cycle 게시 성공이 아니다.
- PC-SOURCE-ORIGIN-R1: 과거 15개 결과가 후보 0·설정 일치 0·탐색 잘림으로 확인되어 CANDIDATE 유지. #2738 소스 수정 병합은 확인했으나 완전한 운영 결과는 미확보. 기존 #7370의 Native 비교 개발과 중복하지 않는다.
- 실행 명령은 공개 pc-job 제출 템플릿으로만 해석하며 독립 Watchdog A의 실제 실행 경로와 구분한다. 역사적 실행 SHA는 설치·롤백 지시가 아니다.
- 장애 진단 추가 기술 3개는 기존 원장/공개 API 조회만 참조한다. Runner REST 직접 조회는 현재 연결 도구에서 지원되지 않으므로 기존 maintenance-full-status-readonly 영수증을 사용한다. 공급자 집계는 과거 관측이며 현재 상태가 아니다. Runner 상태 조회는 역사적 workflow checkout 및 영수증 범위에 한해 PROD_VERIFIED. 나머지 두 후보는 정확한 실행 계약 검증 전 자동 조합에 투입하지 않는다. 나머지 예시 스킬은 원본·실증 확인 후 등록한다.
- R2.0 1단계 기준: 28개 등록; Cline 및 W05 대체 경로 등록, PROD_VERIFIED 17, TEST_VERIFIED 6 (각 증거 범위 한정), 독립 세션 재사용 실증 0/2. 2단계 운영 레시피 및 실측은 미완료.

- W05 parity: #7821/#7838 실제 판정 STATE_UNKNOWN, #7839 소스 수정은 병합만 확인. STRUCTURAL_CANDIDATE_ONLY의 MISMATCH는 실제 불일치 증명이 아니다. 부모 #7716의 기존 범위를 중복하지 않는다. 2026-12-17 #7854 추가 독립 실행(`79971cd5`)도 STATE_UNKNOWN / CLOUDFLARE_READ_UNVERIFIED, 원본 JSON/TXT 핵심 7개 필드 일치 및 반환 COMPLETE; 재사용 영수증 제외. #7859 설치 SUCCEEDED 및 #7860 Core 사후검사 PASS는 W05 동일성 증명이 아니므로 원격 Builds 경로만 CANDIDATE 유지. #7716은 기존 인증 대체 경로로 CLOSED/COMPLETED; 추가 복구 대상 아님.

- UI DOM: 공급자 팝업 고정 홈 경로, PC 1440×900 및 모바일 390×844, 역사적 script SHA256 직접 일치. 임의 페이지·순환매·배포 identity 증명이 아니다. 결과 파일 및 스크린샷 생성으로 WRITE_LOCAL 분류. 전체 실행 checkout SHA나 현재 Worker 버전은 미확정.

- Writer CI 증거 조회: 정확 SHA의 check/job/관련 성공 단계와 workflow를 대조한다. 테스트 자체의 신규 실행·운영 설치 증명이 아니다. 대상별 시험 범위를 확인한다.

- Native Writer B: #6498 등록 SUCCEEDED, 원본 effect/preimage SHA256 및 후보 AFTER 4/4 일치. 설치 실행기 SHA는 공개 영수증에서 null, A 실행 SHA와 구분. CANDIDATE 상태 유지, 생산 효과 자동 조합 금지. 등록 성공은 실행·게시 성공이 아니다.

- Writer 최근 결과: #7576 역사적 COMPLETE, 실제 Writer VERIFIED_WITH_GAPS·ledger PARTIAL, 로컬과 저장 D1 해시 일치만 입증. 새 D1/API 조회 및 동일 Native cycle 증명이 아니다. #7549/#7645 INCOMPLETE 보존. 요청 source와 실제 Writer source를 구분한다.

- 시장 점수 대조: #2808 고용 R54 고정 도메인 역사적 PASS, 로컬 이벤트·D1 current/day·공개 API projection 일치. 전체 도메인·본문 바이트 동치·DOM·현재 Native 호환 및 S6 동일 cycle 증명 아님.

- MON-BLOCKED 후속: #7859 유지보수 SUCCEEDED 원본 JSON/TXT 핵심 9개 필드 일치, 실제/목표 Controller SHA 동일. 기존 #7726 BLOCKED 원인·생성기 버전과 별개이며 현재 Drain 정상 증명이 아니다. CANDIDATE 유지.

- MON-PROVIDER 후속: zgmini #1980 최종 원장(2026-12-13T12:57:16.645Z)에서 SQLite→Writer→공개 GET API 14/14·HTTP 22/22 정상 보고 확인. 운영자 반환 로그 요약이며 원본 로그 독립 회수 및 활성 Worker identity 미확인. 이번 검토에서 신규 GET 미실행(기존 #1980 원장의 웹 리더 접근 불가 기록); 현재 상태 단정 금지, CANDIDATE 유지.

- Native Writer B 후속: #7837 등록 SUCCEEDED, 원본 JSON/TXT 12개 필드 일치. #7860 별도 사후검사에서 동일 selected requestId·source·manifest와 완료 lineage 일치, 해당 회차 Writer VERIFIED 및 collection/publication exit 0/0 확인. 등록 시 runtimeVerified=false 및 보호 상태 null 보존. #7860 진단 Controller SHA는 B 설치 실행기 SHA가 아니며 이후 checkpoint PUBLICATION_NOT_VERIFIED와도 구분. CANDIDATE 유지, 재실행/운영 조합 금지.

- PC-SOURCE-ORIGIN 후속: 2026-12-17 제한 검색에서 신규 직접 실행 증거 없음. #7370의 #7817/#7819/#7820 소스·CI 통합은 별도 Native 비교 기능이며 기존 정적 inventory 성공이나 실PC 비교 증명이 아니다. CANDIDATE 유지. 후보 5/5 후속 검토 완료; #7875 main 반영 완료. 독립 세션 실증은 별도.

- Cline 2단계: #7889 SUCCEEDED / #7890 PASS, #7891 정본 main 반영. 기존 A급 경로로 즉시 사용 가능; 건별 main 승인 PR 없음. V1/V2 임시 worktree 적용·지정 테스트, cleanupVerified 확인, 운영 쓰기 0, commitOrPr/deployment NOT_EXECUTED. 실제 업무의 첫 패치/시험 영수증은 해당 업무에서 기록하며 설치 재검증을 요구하지 않는다. [조합 실행 순서](recipes/cline-isolated-prepr-r1.json).

- W05 기존 인증 대체 경로: #7716 완료 및 #7879 운영 PASS를 그대로 재사용한다. 원격 Builds 인증 오류는 별도 비차단 상태이며 새로운 권한 승인·재설치·배포·반복 시험을 요구하지 않는다.

- CF-LIVE-BUNDLE-DIFF-R1: #7948 소스 병합 확인. 정확한 소스·시험 Blob 대조 및 로컬 모의시험 12/12 PASS. 실제 운영 검증 미확정. 배포 동일성·DOM 판정 및 자동 조합 금지.

- #7057 공통 모니터 4개: #8064–#8067 main 반영 및 fixture CI 검증. 실제 운영 인증·CAS·독립 재사용 미확인. 기존 모듈 참조만 등록하며 자동 조합 및 신규 실행 권한을 부여하지 않는다.
