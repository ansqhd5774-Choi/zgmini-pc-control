## 승인된 업무의 자동 후속 처리 (#8656 · 공용 v2 확장)

CI 이후 **Controller 업데이트(`controller-update`) · `zgmini` 본체 Native Core B 설치(`native-core-b`) · 웹/Cloudflare 배포 검증(`web-cloudflare`)**이 필요한 모든 작업은 [공용 연속 실행 경로](operations/event-orchestration.md)(`ZGMINI_EVENT_ORCHESTRATION_JOB_V2` / 기존 `V1`)를 우선 재사용한다. 동시 설치 잠금 시 `WAITING_INSTALL_LOCK`으로 대기하며, 동일 종결 실패의 반복 `exit 1` 스팸을 자동 억제한다. 상세 진행과 실패 원인은 원래 업무 이슈의 관리 댓글에서 확인한다.

## 공통 스킬 재사용 — 2026-12-17 (#6869)

**GitHub CLI 미설치 오판 방지:** 운영 PC의 `gh.exe` 경로·버전·인증 조회 성공이 [공식 증거](operations/github-cli-environment-evidence.md)에 있다. 현재 대화에 셸/CLI 도구가 없다는 사실은 운영 PC 미설치의 증거가 아니다. CLI·PATH·실행환경·인증/권한을 구분하고, 기존 GitHub 연결 또는 정식 PC 실행 경로로 계속한다. 새 설치나 사용자 수동 실행을 기본 요구하지 않는다.

[공통 R2 지침](operations/ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md) · [마스터 색인](../skills/SKILL_INDEX.json) · [빠른 열람표](../skills/SKILL_INDEX.md).

새 스크립트·조회기를 작성하기 전에 해당 업무에 적합한 기존 스킬을 최대 1회 빠르게 찾는다. 적합한 스킬이 없거나 조회할 수 없으면 기존 허용 경로로 본업을 계속한다. PROD_VERIFIED는 해당 증거의 고정 범위에 한정하며 현행 설치 호환성·입력·권한·효과를 구분한다. 과거 실행 ID 재사용·후보 자동 실행·DESIGN_ONLY 레시피 자동 조합·새 승인 Gate는 금지한다. 기존 유효 결과를 재사용하고 실패 단계만 기존 정책에 따라 처리한다. 실제 본업에서 재사용한 경우 #6869의 기존 실증 기록에 스킬 ID·원 업무 증거·실측 지표를 남긴다. 색인 등록은 다른 GPT 자동 학습 또는 운영 실행을 의미하지 않는다.

## VS Code PowerShell 실행 코드 제공 방식 — 2026-12-09

일반챗은 [공통 실행 정본](PC_AUTOMATION_STANDARD.md#vs-code-powershell-실행-코드-제공-방식--2026-12-09)의 **VS Code PowerShell 실행 코드 제공 방식**을 활용한다. AI가 실제 실행 가능한 완성된 PowerShell 코드 블록을 제공하고 사용자가 VS Code 터미널에서 실행하며 AI가 반환 결과를 검증·후속 처리한다. 이 경로가 적합하면 설명·계획·대기 보고만 반복하지 말고 현재 응답에 코드를 제공한다. 개발 경로 `E:\ZGmini\VScode\zgmini`, PowerShell 5.1 호환, 명확한 대상/종료 코드/STOP/비민감 출력 기준을 적용한다. 기존 정상 자동화와 운영 보호 계약은 유지하고 새 수동 실행 Gate나 보안 우회를 만들지 않는다.

**2026-12-05 #5900 실제 불변 Core 운영:** Core 관련 개발·설치·조회·복원 전에 [불변 Core 운영 정본](operations/immutable-core-release.md)을 우선 적용한다. Native의 `config.coreRelease` 선택과 실행별 `local-cycle.lock.coreRelease`를 구분하고 `config.source`는 Legacy/Korea/CNN용으로 해석한다. 호환 변경은 기존 독립 Writer B의 Native 효과로 준비·전환하며 #6033/#6036/#6038 성공 증거를 재사용한다. 092/`core-runtime-source-readonly`는 기존 Legacy 승인 SHA 검사이므로 Native Runtime 검증으로 제출하지 않는다. 기존 `core-status` 등 조회는 실제 설치본이 Native를 지원하는지와 반환 범위를 확인한다. 정규 Task·DB·원장 보호를 유지하고 사용자 직접 Windows 접근·기존 Core 종료 대기·별도 승인·새 Workflow를 추가하지 않는다.

**2026-12-04 저장자료 연구 실행:** 새 연구 export는 [공통 독립 연구 실행](operations/independent-research-execution.md)의 `pc-independent-research`를 사용한다. 작업명별 어댑터 추가·Controller 재설치·#68 지원 대기를 선행조건으로 삼지 않는다. 기존 설치·게시·복구는 기존 효과별 경로를 유지한다.

## 최우선 조회·반환 규칙 — 2026-12-04

**모든 담당자·신규 대화는 첫 Issue/원장 조회 전에 이 규칙부터 적용한다.** `#issuecomment-<ID>`는 인증 REST `GET /repos/{owner}/{repo}/issues/comments/{ID}`로 해당 댓글만 읽는다. 일반 업무에서 공용 #68 전체 댓글/전체 스레드 조회(`fetch_issue_comments` 포함)를 금지한다. ID 미상은 자기 Issue/requestId·직접 링크부터 찾고 필요한 페이지를 제한 조회한 뒤 대화에 반환하기 전에 관련 필드만 선별한다. 지침/코드/로그도 필요한 구간만 조회한다. 전수조사가 실제 필요한 경우 페이지별 확인·중복 제거·누락 검증을 유지하되 전체 원문을 대화에 넣지 않는다. 마지막 유효 증거를 재사용하고 새 요청/회신에 정확한 직접 링크를 남긴다. 기존 인증·권한·안전·증거 보존은 유지하며 새 실행 Gate를 만들지 않는다. [상세 공통 정본](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/docs/PC_AUTOMATION_STANDARD.md#조회출력대화-인계의-범위-관리) · [#5688](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5688).

# 새 일반챗의 자동 작업 시작

**Controller 작업:** [운영·갱신 재사용 절차](operations/controller-operation-runbook.md)에서 시작한다. 기존 구현·운영 증거를 재사용하고 이번 변경분만 검증한다. 현행 대상은 [운영 PC 한 대](operations/single-operating-pc.md)이며 아래 과거 두 PC 안내를 현재 필수조건으로 적용하지 않는다.

**2026-11-30 승인된 Writer 4파일 A 조회:** `us-breadth-r2-backfill-20261127` 범위의 `writer-install-preimage-readonly`는 [독립 Watchdog 경로](operations/independent-writer-preimage.md)를 우선 사용한다. 제목 `pc-independent-cas-readonly`, `ZGMINI_INDEPENDENT_CAS_REQUEST_V1`의 새 UUID·현재 유지보수 manifest 해시로 요청한다. 경로/명령/Writer 승인 내용을 본문에 추가하지 않는다. 같은 제목의 진행 중 요청과 불변 영수증을 먼저 대조하며, 완료 요청은 원본 결과 회수 후 종료한다. #4844에서 Watchdog 직접 수신·조회·GitHub 자동 회신이 검증됐다. 이 고정 범위 조회를 이유 없이 일반 `pc-job`으로 반복 제출하지 않는다. 다른 Writer 범위와 B 설치·실행 권한은 확대하지 않는다.

**2026-11-24 Cloudflare 조회 공식 경로:** Cloudflare Production Deployment·Version·트래픽·도메인 읽기 확인에는 [기존 PC Wrangler OAuth·고정 GET 표준](CLOUDFLARE_OFFICIAL_PC_READONLY_STANDARD.md)을 사용한다. 운영 PC A [#3306](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/3306) 원본 결과가 유효하면 재조회하지 않는다. 웹 디버그와 수동 대시보드는 필수가 아니다. 읽기 경로를 Cloudflare 배포·설정 변경 승인으로 해석하지 않는다.

**2026-11-23 Controller 요청 작성:** 승인된 Controller 유지보수 요청은 [단회 제출 공통 경로](CONTROLLER_AUTO_UPDATE.md)의 `tools/maintenance-request.mjs`를 사용한다. 제목·라벨·본문을 함께 생성하고 생성 영수증과 원격 readback을 보존한다. 제출 timeout에는 같은 영수증의 `reconcile`만 수행하며 새 요청을 만들지 않는다. 원격 저장·수신·설치 성공은 구분한다. 기존 유효 승인·모듈 의존성 검사·롤백을 재사용하며 새 전역 Gate를 만들지 않는다.

**2026-11-22 반복 정체 방지:** 도구 접근 실패를 기능 장애로 확대하지 않는다. 원래 요청의 최신 결과·원장 단계를 먼저 확인하고, 승인 명세의 정확한 소스와 이동하는 main 끝을 구분한다. 기존 승인 효과는 실행 명세에 연결해 진행하고 실제 부족한 효과만 결정받는다. 독립 작업은 계속한다. [공통 정본의 승인·실행·결과 연결 기준](PC_AUTOMATION_STANDARD.md#승인실행결과-연결의-반복-정체-방지--2026-11-22)을 따른다.

**2026-11-21 정상본 복귀 우선:** 모든 승인된 변경 작업은 기존 manifest/journal에 해당 범위의 이전 정상 상태·복귀 방법·복귀 확인을 포함한다. 확정 실패 시 운영 복구를 원인 분석보다 우선하고, 검증된 정상본 복귀 후 기존 승인 업무를 계속한다. Controller/Writer뿐 아니라 배포·DB·게시에도 효과별 복원/보상 범위를 적용하되 읽기 전용에는 불필요한 롤백을 요구하지 않는다. 결과 불명·동시 변경은 실제 상태/CAS를 확인하며 임의 덮어쓰기·재실행을 하지 않는다. 새 승인·전역 Gate·예약 감시를 추가하는 지침이 아니다. [공통 실행 기준](ROLLBACK_FIRST_WORKFLOW.md).

**현행 우선순위(2026-11-19):** [실행 효과 중심 공통 정본](PC_AUTOMATION_STANDARD.md)과 [짧은 전달문](GENERAL_CHAT_PREWORK.md)을 먼저 적용한다. 이 문서의 과거 사건·설치 SHA·대기/승인 보류는 당시 범위의 증거다. 고정 순수 조회에 설치·게시·복구의 전체 조건을 붙이지 않는다. 실제 인수한 지원은 실행·결과 반환까지 이어가며 코드 수정 없는 진단에 PR/CI를 의무화하지 않는다.

**조회와 대화 계승(2026-11-19):** [공통 정본](PC_AUTOMATION_STANDARD.md)의 ‘조회·출력·대화 인계의 범위 관리’를 적용한다. 현재 목표·기존 증거를 기준으로 필요한 부분부터 읽고 근거에 따라 확장한다. 출력은 반환 전에 필요한 필드/구간으로 좁히되 완전한 검증과 중요한 원본 확인은 생략하지 않는다. 기존 대화 전체를 복사하거나 고정 파일 수·커넥터 끄기를 요구하지 않는다. 인계받은 실행 중/미확정 ID를 보존하고 새 실행 전에 기존 결과를 확인한다.

**장애 분석 방식(2026-11-19):** [공통 정본](PC_AUTOMATION_STANDARD.md)의 **증거 기반·가설 검증형 문제 해결**을 사용한다. 관측·실패 조건·비교 기준을 확인하고 원인 가설을 구분하는 최소 증거로 판단한다. 절차 준수·진단 반복을 문제 해결로 대신하지 않는다. 이미 입증된 원인은 재조사하지 않고 승인된 수정·실행으로 이어간다. 별도 승인/서류/예약이나 모든 작업의 전역 Gate를 만들지 않는다.

**자동화 연계(2026-11-19 통합):** 기존 PC/Writer 실패 자동 접수, 인계 라우팅·후보 선정·관제와 R1/R2/R3 보조 진단은 [공통 정본](PC_AUTOMATION_STANDARD.md)의 역할 구분으로 사용한다. 활성 변수·실제 실행·접수·인수·수정·운영 검증을 따로 확인한다. 소스에 NOT_CONFIGURED가 있거나 봇이 후보를 기록했다는 이유로 실제 처리자를 추정하지 않는다. 이미 인수한 작업은 직접 계속하며, 정상 업무의 시작 조건으로 자동화 전체 재검증이나 새 예약을 요구하지 않는다.

## 2026-11-15 마지막 완료점부터 실행 — 신규 대화 최초 진입 5단계

1. **마지막 완료점 계승:** **신규 대화 첫 진입에만** `main`의 [AGENTS.md](../AGENTS.md), [PC_AUTOMATION_STANDARD.md](PC_AUTOMATION_STANDARD.md), [PC_OPERATING_SYSTEMS_CANONICAL.md](PC_OPERATING_SYSTEMS_CANONICAL.md)의 관련 범위와 이 문서·[GENERAL_CHAT_PREWORK.md](GENERAL_CHAT_PREWORK.md)를 확인한다. **같은 대화에서 계속하라는 요청에는 문서·과거 검사·전체 PR을 재조회하지 않는다.** 이전 기능별 브랜치·승인·마지막 유효 실증을 재사용하고 미완료 필수 실행 하나를 바로 진행한다. 관련 변경·상충 증거가 있을 때만 영향 범위를 확인한다.
2. **PC 대상 고정:** 운영 호스트는 `PC` / `E:\ZGmini` 한 대다. 기존 6개 운영 Runner 및 독립 Watchdog를 사용하며 인계 메타데이터는 seat-06으로 처리한다. [단일 PC 운영 정본](PC_OPERATING_SYSTEMS_CANONICAL.md)을 기준으로 실제 호스트·등록·설치 경로와 논리적 분리를 확인한다. 별도 물리 격리 PC·두 호스트 설치 증명을 요구하지 않는다.
3. **기존 작업 경로 사용:** [독립 A/B/C 계약](operations/independent-controller-abc.md)과 [실증된 독립 복구](operations/independent-recovery-lanes.md)를 지원 효과에 우선 사용한다. 기존 등록 `pc-job`/Writer/유지보수 경로는 해당 기능의 정상 운영 또는 독립 경로 미지원 작업에 재사용한다. 인계 메타데이터는 기존 등록 Workflow의 seat-06 경로를 사용한다. 새 ZIP·CMD·Runner·예약을 기본 대체 수단으로 만들지 않고 명시된 사용자 직접 실행 계약은 유지한다.
4. **검증된 회수:** 각 업무의 원본 Issue/Run/attempt·실제 Runner/host·작업 status/code·JSON/TXT 원격 readback을 확인한다. queued/CI 성공/원본 댓글을 실제 기능 성공·다른 일반챗 자동 수신으로 오인하지 않는다. 불명확 결과는 기존 증거부터 재조회하며 같은 requestId를 자동 재실행하지 않는다.
5. **실행과 보호:** 현재 승인 범위의 기능 작업은 즉시 계속한다. #996은 2026-11-15 C 접수·잠금 복구 완료(`INTAKE_RECOVERED_ORIGINAL_INSTALL_ABORTED`)이며 원본 C 재실행 금지, 중단된 #996 원본 Controller 설치는 재실행하지 않는다. 이후 별도 승인된 [#1396](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1396#issuecomment-6884221298) Controller 15파일 설치와 [#1397](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1397#issuecomment-6884218522) 사후 `core-status` A는 실제 PC에서 PASS다(설치 SHA `8e2736a62a90798afe159ef4d96a8713265ca021`). 관련 source·설정·환경 변경이나 상충 증거가 없으면 이 완료 단계는 재실행·재검사하지 않는다. Core/Writer/DB/Task/산식·원자료/승인 게시 구조를 근거 없이 변경하지 않는다. **예약 검증 작업을 미완료·후속 작업·진행률 산정 항목으로 만들지 않는다.** 모든 ZGMINI 기능의 개발·PC 수집·저장·계산·D1 게시·API·홈페이지 적용을 작업자가 먼저 끝낸 뒤에만 사용자에게 **홈페이지 육안 최종 검증**을 요청한다. 사용자의 최종 확인 전에는 검증 요청을 하지 않으며, 예약 자체의 활성/중지/변경과 새로운 검증 예약 생성은 별도 명시 승인 없이 실행하지 않는다. 기능 구현 중 필수 코드 회귀시험·운영 보호 검증은 작업자가 수행하되 사용자에게 중간 육안 확인을 요구하지 않는다. 완료 보고에는 전체 목표 진행률·새 결과 증거·남은 실제 문제·다음 실행만 포함한다.

**공통 지원 요청/회신 기준(2026-11-17):** 공통 Controller·Runner·Writer 도구·공유 설치/승인 경로·공유 자원·인계 시스템의 구조적 결함은 기존 `agent-handoff` Issue에서 총괄에 요청한다. 원본 Issue/Run·requestId·branch/source SHA·LAST PASS/FIRST FAIL과 총괄에게 요청할 정확한 결과를 제시하고 `ZGMINI_AGENT_HANDOFF_V1`·`agent-handoff` 라벨을 사용한다. 자동 감지 사건은 담당자의 직접 의뢰와 구별한다. 봇의 접수·선별 기록은 실제 ChatGPT 전달·인수가 아니며, 결과는 원본 Issue에 인증된 회신으로 연결하되 요청자 실제 수신까지 별도로 판단한다. 기능별 수집·산식·설치·게시 업무는 원담당이 유지한다. #68 지원 요청이나 타 담당자의 미회신 자체를 작업 중단 조건으로 삼지 않는다. 사용자가 해결·운영 반영을 지시한 범위에서 현재 담당자가 가능한 최소 공통 개선·검증과 기존 정규 실행을 이어간다. 실제 권한·보안·자원 충돌만 해당 효과에 적용하며 다른 담당자의 변경·Claim 및 기존 실행 보호를 유지한다. 작업별 허용/제외 업무·접수·결과 반환 8단계는 [공통 작업 표준](PC_AUTOMATION_STANDARD.md#공통-프로세스-총괄--요청-가능-업무접수작업-회신-2026-11-17)을 참조한다.

<!-- zgmini-six-workstream-no-global-block-20261112 -->
**#996 장애로 인한 전체 업무 중단 금지 — 2026-11-12 원본 재대조:** 6개 기능(물가·시장 캘린더·테마 공포탐욕·고용·R10 Alpaca 제외·D05)이 #996 복구를 일괄 선행 조건으로 두고 3일간 정체됐다. **이 판정은 잘못된 범위 확장이다.** #996의 C급 `NO-GO` 및 과거 `blockScope=SHARED_INSTALL_ONLY`는 원본 Controller C 복구·정확히 동일한 공유 설치/잠금 쓰기 범위에만 적용한다. 기능 전체의 개발·기존 데이터 검증·공식 자료 확보·소스 테스트·독립 결과 조회를 정지시키지 않는다. 현재 설치 Controller의 작업별 allowlist와 실제 Workflow/원본 결과를 따로 대조한다. **과거 상태와 현행 설치를 구분:** 이전 Controller `badad912…`에서는 `source-inventory-runtime-readonly`·`d05-lineage-readonly`가 미등록이었으나, 실제 승인 설치 #1396의 고정 허용목록에는 두 A 작업이 등록되어 있다. 등록·dispatch 가능은 해당 A 개별 Runtime PASS와 다르다. 이전 `OPERATION_NOT_ALLOWED`를 현행 거부로 오인하지 말고, 원담당은 기존 성공 결과가 없다면 각자 해당 승인 A를 고유 requestId로 단회 실행·회수한다. 기존 정상 실행 증거는 [#1272](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1272)의 2026-11-12 운영 PC `runner-smoke` PASS/JSON·TXT 2/2, [#1234](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1234)의 Writer B 설치 VERIFIED, [#1235](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/1235)의 A급 조회 PASS다. 이들 성공은 #996 C 잠금 해제 증거가 아니다.

**기능별 바로 실행할 범위/실제 대기 지점:** [#68에 확인·기록한 6개 기능 분리표](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/68#issuecomment-6815766251)를 참고한다. 해당 업무의 원담당은 자기 브랜치·마지막 완료 증거를 재사용하고 **독립적으로 승인된 다음 기능 실행 1개를 실제 수행**한다. 특정 PC 작업이 막혔다면 정확한 operation/설치 여부/lease/Run/firstFail만 해당 단계에 `AUTOMATION_BLOCKED` 또는 `BLOCKED`로 기록한다. #996 `NO-GO`, 다른 채팅 수신 미확인, 공통 자연 장애 실증 4/5만으로 전체 기능 진행률을 묶거나 매번 동일한 계획서만 갱신하지 않는다. #996 C급 원본 실행·복구는 기존 단일 C 담당과 명시 승인·복구 증거가 있어야 하며 **이 문구가 설치·잠금 해제·중복 요청을 허가하지 않는다.** GitHub 문서·댓글 수정은 다른 일반챗을 자동 재개시키지 않는다.

**유의:** 위 문서가 GitHub에 있다고 ChatGPT 프로젝트 지침이 자동 수정되는 것은 아니다. 프로젝트 설정에 반영이 필요한 경우 기존 지침을 보존하고 이 시작 절차를 별도로 갱신해야 한다.

---

**실행 대상:** [단일 PC 운영 정본](PC_OPERATING_SYSTEMS_CANONICAL.md) 및 실제 등록·설치 상태를 사용한다. 과거 두 호스트 프로필은 역사 관측으로만 보존한다. 실제 경로·권한·Node 설치를 가정하지 않으며 불일치는 해당 효과에만 한정한다. 기존 전역 Gate나 C급 NO-GO를 복원하지 않는다.

2026-11-06 개정: 현재 업무의 마지막 유효 완료 지점부터 다음 실행으로 진행한다. 지침 확인만 보고하고 멈추지 않는다. 기존 증거 재사용과 이번 신규 성과를 구분한다.

**원담당 재개 원칙:** 이 지침을 실제로 받은 일반챗은 자신이 담당하던 구현·수집·계산·게시·검증을 기존 승인 범위에서 재개한다. 공용 총괄의 #434 자연 B 실증 대기나 다른 대화의 수신 미확인을 자기 업무의 선행 조건으로 삼지 않는다. 업무에 필요한 정상 승인 B급 작업은 정규 절차로 계속하고, #434만을 검증할 시험용 B는 생성하지 않는다. GitHub Issue·댓글의 인계 기록은 다른 일반챗을 깨우는 알림이 아니므로, 원담당 대화에서 실제 수신 사실과 다음 실행·결과를 구분해 기록한다. 수신 ACK 댓글을 새로운 Gate로 추가하지 않는다. 총괄은 원담당 기능 업무를 대신하지 않는다.

사용자가 작업 전에 전달할 짧은 지침은 [GENERAL_CHAT_PREWORK.md](GENERAL_CHAT_PREWORK.md)다. 현재 상태와 접수 문제는 [AUTOMATION_STATUS_AND_ADMISSION.md](AUTOMATION_STATUS_AND_ADMISSION.md)로 분류한다. 요약을 읽은 것만으로 최신 정본·실제 상태 확인을 대체하지 않는다.

**Writer B 인계:** 신규 대화 최초 진입 또는 관련 변경·상충 증거에만 최신 Main 관련 지침을 확인한다. 정규 Writer B의 수리 가능한 확정 실패는 기존 등록 인계 Workflow가 인증된 원본 결과를 검증하여 `agent-handoff`로 접수한다. 단일 PC의 메타데이터 처리와 실제 운영 적용을 구분한다. 원본 Issue 회신은 다른 일반챗 자동 수신·재개 또는 PC 운영 적용 증거가 아니다. 대기·성공·미확정은 수리 실패로 분류하지 않고 원담당의 독립 작업을 계속한다. [인계 운영 정본](AGENT_HANDOFF_CENTRAL_ORCHESTRATOR_V1.md).

**공통 장애 해결 결과 회수 — 원담당 읽기 전용 경로(2026-11-12):** 중앙 인계가 실제로 발생한 업무에 한하여 **자기 원본 Issue 번호 하나**를 기준으로 조회한다. 최신 `main`의 `agent-handoff/owner-return-review.mjs`는 **`readAndReviewOwnerReturn({originIssueNumber, io})`**로 기존 GitHub 조회 도구의 인증된 읽기 함수(`readIssue`, 완전한 페이지 확인을 포함한 `readIssueComments`, `readPullRequest`, `readRun`)를 연결한다. 자기 **원본 Issue 번호 하나만** 지정하면 해당 Issue에 실제 반환된 `handoffIssue`의 Incident·Owner 결과·PR·성공 Actions Run을 순서대로 읽고 기존 `reviewOwnerHandoffReturn`으로 교차검증한다. 입력된 IO는 인증된 GitHub GET 결과여야 하며 임의 생성 fixture나 페이지 일부를 실제 결과로 취급하지 않는다. **추가 Runner·예약·Workflow 없이 사용하는 순수 읽기 전용 경로**로서, 코드가 실행됐다는 사실만으로 다른 ChatGPT 대화의 자동 수신 또는 운영 PC 적용을 주장하지 않는다. 댓글이 많은 Issue는 pagination을 모두 확인하고, 완료 여부가 불명확하면 성공이나 ‘해당 없음’으로 치환하지 않는다. 자기 원본 Issue에 봇 `HANDOFF_ORIGIN_RESULT_RECORDED` 영수증이 없으면 `NO_RETURNED_RESULT`; 있다면 정확한 원본 `requestId/chatId`, Incident 본문·Owner 결과 댓글·중앙 봇 `HANDOFF_RESULT_RECORDED`, 원본 봇 댓글의 **전체 본문·봇 작성자·issue_url**, PR HEAD·CI SHA/결과를 대조한다. 어느 하나가 어긋나면 안전 중단한다. 순수 판정의 `RETURN_EVIDENCE_REVIEWABLE`은 **PR/CI를 검토할 수 있는 결과 반환 증거**일 뿐이며, `ownerChatReceived=UNKNOWN`, 실제 PC 설치/DB·D1/API/UI 적용 `NOT_VERIFIED`, 자동 PC 재실행·권한 승인 `0/FALSE`다. 원담당은 해당 이력과 자신의 마지막 유효 완료 단계를 확인해 **실제 허용된 다음 기능 작업**을 수행한다. 새 Owner ACK 댓글/자동 알림/ChatGPT 타 대화 기동을 필수 Gate로 만들지 않는다. 기존 완료된 원담당 작업의 성공 증거를 재조사하지 않는다. 이 안내만을 이유로 정상 기능 작업을 멈추지 않는다.

**인증된 GitHub GET 입력 연결(2026-11-12):** 기존 승인된 Node 22 읽기 실행환경에서는 `agent-handoff/owner-return-github-io.mjs`의 `createOwnerReturnGithubReadIo({token, fetchImpl})`를 기존 `readAndReviewOwnerReturn`의 `io`에 전달할 수 있다. 토큰은 기존 허용된 환경/권한에서만 사용하고 GitHub Issue·채팅·로그에 출력하지 않는다. 이 어댑터는 `GET`만 수행하며, 원본 Issue의 전체 댓글 수/페이지/수정시각을 대조하고 허용된 PR·Run 저장소만 조회한다. **이 소스를 추가했다고 기존 PC Runner에 새로운 작업이 자동 설치되거나 ChatGPT 커넥터에서 JavaScript 함수가 자동 실행되는 것은 아니다.** GitHub 연결 ChatGPT에서는 기존 읽기 도구로 같은 자료를 조회해 근거별로 대조한다. 실제 원담당 대화 재개 및 운영 기능 적용 성공은 별도 확인한다.

**원담당 다음 기능 작업 판단(2026-11-12, 읽기 전용):** 이미 검증된 원본 Issue 반환 결과를 출발점으로 신규 `agent-handoff/owner-resume-review.mjs`의 `readAndReviewOwnerNextStep({originIssueNumber, io, sourceEvidence, approvalEvidence, lastValidCheckpoint})`를 사용할 수 있다. `io`는 위 인증된 GitHub 읽기 경로를 그대로 사용한다. 나머지 세 입력은 **원담당이 별도로 실제 확인한** 현재 source/config SHA·승인 source SHA·기능별 마지막 유효 단계 및 원본 증거 참조다. 이 순수 판정기는 입력의 SHA·단계 일관성만 검사하며 자체 PC/DB/D1 네트워크 조회나 원본 증거 인증을 하지 않는다. 반환이 없으면 `NO_CENTRAL_RESULT`로 표시하되 독립 기능 진행을 막지 않는다. source/승인 불일치, checkpoint 부재 또는 checkpoint의 오래된 source는 재조회 대상으로 남기며 임의 재수집·재설치하지 않는다. 일치해도 `NEXT_FUNCTION_STEP_REVIEWABLE`은 **원담당의 검토 후보**일 뿐이며 `executionAuthorized=false`, `runtimeVerified=false`, PC 재시도 0이다. 실운영 증거·기존 범위의 승인·공유 자원 보호를 별도로 확인하고 기능 원담당이 실제 다음 실행을 결정한다. 완료 stage `UI_VERIFIED` 또한 입력 증거가 별도로 검증됐을 때만 종료 판단에 사용할 수 있다. #1063/#1068의 `checkpoint=OTHER`는 기능 원자료 저장 등 완료 단계의 입증이 아니므로 실제 마지막 유효 checkpoint로 대체 입력하지 않는다. 이 개선은 타 일반챗 자동 수신·기능 실행 기능이 아니다.  

완료 단계는 증거와 함께 닫고 다음 필수 실행 하나를 담당·입력·통과 조건과 함께 지정한다. 대기는 기존 ID 하나로 추적하며 같은 상태를 반복 보고하지 않는다. 사용자 중지 시 새 실행과 추적을 중단한다. [단계 종료와 다음 실행](PC_AUTOMATION_STANDARD.md#단계-종료와-다음-실행)을 따른다.

공통 정본은 [PC_AUTOMATION_STANDARD.md](PC_AUTOMATION_STANDARD.md)다. 기존 Runtime 증거는 필요한 대상·시각·source 범위에서 내부 전제로 재사용하고 현재 업무를 실행한다. 정상 업무마다 과거 설치·복구를 다시 확인하거나 이를 ‘가장 중요한 진전’으로 반복 보고하지 않는다. 보고는 이번 수행·검증·실제 미해결 조건·다음 행동에 한정한다.

다른 담당자의 변경이 공용 설치에 섞여 있으면 [적용 대기열 운영 방침](CONTROLLER_APPLY_QUEUE.md)에 따라 단일 조정 원장에 등록한다. Controller 외에도 동일 PC Core 실행 checkout·승인 source SHA에 실제 영향이 있는 기능 변경과 Sidecar 의존 관계를 해당 원장에서 함께 조정한다. 실제 설치 SHA와 각 변경의 승인·의존성을 적용 담당 한 명이 정리한다. 통합 또는 순차 적용을 정하고, 대기 보고에는 선행 항목·담당·다음 실행 조건을 명시한다. 독립 개발·검토는 계속한다.

실제 Runner 연결 장애가 있을 때 [RUNNER_RECOVERY.md](RUNNER_RECOVERY.md)를 따른다. Offline 상태에서 요청을 반복 생성하지 않는다. 정상 업무의 필수 시작 절차로 복구 검사를 추가하지 않는다.

Controller 설치 잠금·RECOVERY_REQUIRED는 [CONTROLLER_RECOVERY.md](CONTROLLER_RECOVERY.md)를 따른다. 기존 요청의 단계/소유자/실제 바이트/부작용을 확인한 뒤 지원되는 복구 도구를 사용하고 결과 회수·재개까지 담당한다. 진단 PASS나 잠금 보관을 업데이트 PASS로 보고하지 않는다.

2026-11-05 KST #319 설치 잠금은 공식 `ABORTED_UNTOUCHED`로 보관 완료됐다. #319 자체는 Controller 설치 성공을 뜻하지 않으며 이력은 [복구 지침](CONTROLLER_RECOVERY.md)에 있다. 일반 A급 조회·독립 Reader에는 #319 상태나 6개 Runner 전원 유휴를 반복 선행 조건으로 삼지 않는다. 실제 Controller 교체는 여전히 검증된 독립 유지보수기와 B manifest·원본 보호가 필요하다. PR #327 개선 코드는 `main`에 병합됐으며, 2026-11-05 KST 실제 PC에서 **유지보수기 자체 인계 PASS**(`5469548b05ba90f3855281e94234952bdb45fa4f`, 새 Receiver 출처 검증)를 확인했다. **그 유지보수기 인계만으로 Controller 설치·6 Runner 재연결·운영 정책 활성화를 판정하지 않는다**.
이후 별도 정규 B 요청 [#345](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/345#issuecomment-6640249328)에서 Controller `69c830275bd3fec75b17c8a98c46d689447fb1a7` 실제 설치가 `SUCCEEDED`로 검증됐고 보호 상태·Workflow 활성 상태가 유지됐다. [#346](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/346)·[#347](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/347) A급 진단 PASS는 각각 해당 시점의 실행 증거다. 승인되어 제거된 이란 R13 예약은 [PR #342](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/342)의 `APPROVED_RETIRED_ABSENT`를 적용하며, 임의 복원하거나 독립 A급 작업의 전역 차단 조건으로 삼지 않는다. Core·Korea 보호는 유지한다. 현재 운영을 확인할 때는 과거 SHA·상태를 최신값으로 고정하지 않는다.

이 문서는 사용자에게 매번 CMD를 전달하지 않고 GitHub 요청→PC 자동 실행→결과 읽기를 이어가기 위한 진입점이다.

작업 방향을 정할 때 공용 조정 이슈 #68에서는 **현재 업무와 겹치는 승인·설치 항목**만 원본 링크로 확인한다. #68은 조정 이력이지 개별 요청의 결과 API가 아니므로 매 작업마다 전체 댓글을 조회하지 않는다. 기존 원본 실PC 결과의 유효한 경로·SHA·해시 증거는 해당 고유 Issue/requestId에서 재사용한다. 새 BLOCKER에는 실행 코드/승인 계약의 필수 조건과 실제 미충족 증거를 제시한다. 독립 실행에 무관한 Core 전체 계보·폴더 탐색 오류를 선행 조건으로 확대하지 않는다. 상세 판단·정정 기준은 공통 정본 2절을 따른다.

## 필요한 최초 연결

반복 작업의 승인 판단은 [현행 Owner 정책](operations/owner-approval-policy.md)을 따른다. 일반 코드·PR·Issue·A/B 업무는 기존 승인 여부와 무관하게 별도 Owner 승인 없이 수행한다. 실제 관리자/보안, 새 고위험 효과·권한 확대, 공개 범위 확대·민감정보 노출·핵심 보호 변경만 조건부로 판단한다. 인증·정확한 효과 명세·CAS·단회 Claim·백업/복구·이용권을 유지한다. 업무 밖 효과는 임의로 추가하지 않는다.

GitHub 도구가 `ansqhd5774-Choi/zgmini-pc-control`에 접근할 수 있어야 한다. 새 대화가 이 지침을 자동으로 읽도록 ZGMINI 프로젝트 공통 지침에 다음 문장을 한 번 등록한다.

> ZGMINI PC 검사·진단이 필요하면 먼저 `ansqhd5774-Choi/zgmini-pc-control`의 `docs/GENERAL_CHAT_START.md`를 읽고 허용된 A급 작업을 직접 요청하고 결과까지 확인하라. 사용자가 승인한 범위의 단순 검사마다 재승인이나 CMD 수동 실행을 요구하지 마라.

2026-11-02 실제 ZGMINI 프로젝트 설정에 이 자동 시작 절차를 추가해 저장했고, 기존 지침7509자를 보존한 총7917자 저장값을 다시 열어 확인했다. 이 프로젝트의 새 일반챗은 위 연결 절차를 사용자에게 다시 요구하지 않는다.

**ChatGPT 프로젝트 설정과 GitHub 정본의 구분:** 2026-11-02 저장 확인은 당시 자동 시작 문구에 한정된다. 현재 프로젝트 상시 지침에는 최신 공통 기준만 유지하고 구 R6.0 추가 문구·폐기된 격리 PC 실행 지시를 복원하지 않는다. GitHub 업데이트만으로 기존 일반챗이나 실제 프로젝트 설정이 자동 변경되지 않는다.

현재 대화는 마지막 유효 완료점에서 계속한다. 신규 대화 첫 진입과 관련 변경·상충 증거가 있는 범위만 최신 정본을 확인한다. 인계 후보·ACK·댓글은 실제 대화 수신·실행과 구분한다.

프로젝트 밖의 새 일반챗이 이 저장소를 자동으로 알고 있다고 가정하지 않는다. GitHub 도구 미연결이면 연결이 필요한 범위만 안내한다. Runner 설치만으로 모든 대화에 지침·권한이 자동 주입되지는 않는다.

## 등록된 일반 pc-job A급 실행 방법 (해당 operation의 정상 경로일 때)

1. README의 현재 운영 상태와 config/operations.json을 읽는다. 필요한 작업을 허용목록에서 고른다.
2. `requestId`는 새 UUID 기반 영문 소문자 ID, `chatId`는 대화별 임의 식별자를 사용한다. 개인정보나 token을 넣지 않는다.
3. source 저장소·기존 브랜치·정확한40자리 SHA를 확인한다. 테스트 실행은 host에 승인된 SHA만 가능하다. source-audit은 해당 branch HEAD와 SHA가 같아야 한다.
4. 아래 형태의 JSON만 Issue 본문에 넣고, label `pc-job`으로 새 Issue를 **한 번** 생성한다. Markdown fence나 임의 실행 인수는 넣지 않는다.

```json
{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-REPLACE-WITH-UUID","chatId":"chat-REPLACE","operation":"runner-smoke","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"REPLACE_WITH_VERIFIED_40_CHARACTER_SHA"}
```

이것은 형식 예시이며 placeholder 그대로 요청하지 않는다. create_issue 도구의 `repository_full_name`, `title`, `body`, `labels` 등 실제 schema를 따른다.


**접수 유실·중복 방지:** `pc-job.yml`은 `opened`와 `labeled`를 수신하며 Private Job의 후속 라벨 실행은 `ZGMINI_PC_JOB_LATE_LABEL_ENABLED` 등 실제 조건부 admission을 적용한다. Public 경로는 해당 고정 인증 계약을 따른다. `create_issue`에서 `title="pc-job"`, `labels=["pc-job"]`, 검증된 본문을 같은 API 호출에 넣는다. 이미 접수된 원본은 Claim/결과를 확인하며 라벨 재부착·새 Issue로 중복 실행하지 않는다. 다른 등록 작업도 정확한 title/label/schema 계약을 따른다. 새 Runner/Workflow 요구가 아니다.

**실측 구분(2026-11-12):** 과거 #1213은 `ZGMINI PC Job` Run `42726083946`이 `skipped`, #1217·#1227은 당시 `issues` 이벤트 전체 검색 범위에서 해당 `ZGMINI PC Job` 실행이 확인되지 않았으며 원본 결과 영수증도 없다. 둘 다 Issue 생성 2초 뒤 `pc-job` 라벨 이벤트가 있었다. 단, #1231은 유사한 후속 라벨 기록이 있으면서도 Run `42925346948` 성공이므로 **라벨 이벤트 시각만으로 과거 사건의 단독 원인을 확정하지 않는다**. 결과 없는 원본은 `AUTOMATION_BLOCKED/PC_JOB_INTAKE_NOT_OBSERVED` 또는 `STATE_UNKNOWN`으로 범위를 한정하고 같은 requestId를 재실행하지 않는다. 후속 읽기가 실제 필요하면 **새 고유 A급 요청**을 검증된 동일 요청+라벨 생성 절차로 별도 진행한다.

5. **이번에 생성한 고유 Issue 번호·requestId 하나**만 추적한다. `pc-job`은 댓글이 없어도 해당 Issue의 Actions 실행 상태를 확인하고, `pc-maintenance`는 Actions가 아닌 독립 유지보수기 요청으로서 사용 가능한 기존 원장·결과 증거를 확인한다. 진행 중이면 예상 완료 시점이나 실제 상태 변화에 맞춰 제한적으로 재조회한다. queued/offline은 곧바로 실패가 아니다. #68 전체 댓글·다른 업무 Issue들을 주기적으로 전량 조회하거나 같은 요청을 새로 만들지 않는다.
6. 결과 회수는 댓글을 보조 알림으로 사용하고 **고정 결과 파일의 원격 재조회**를 우선한다. 일반 `pc-job`은 해당 Actions 실행의 `runId`/`attempt`/`seat`를 확인해 `results/<runId>-<attempt>-seat-<seat>.json/.txt`를 조회한다. `pc-maintenance`는 고유 `requestId`에 대응하는 `results/maintenance-<requestId>.json/.txt`와 영속 원장·댓글의 `REPORT_UPLOAD`를 구분해 대조한다. 댓글이 없으면 **`pc-job`에만** 해당 Actions run/jobs/logs를 확인한다. `pc-maintenance`에는 Actions jobs/logs가 없으므로 고정 결과쌍과 승인된 원장 조회 경로를 사용하고, 그 경로가 없으면 전달 상태 미확인으로 기록한다. 원격 전달 여부가 불명확해도 이미 확인된 PC 실행 `PASS`/`FAIL`/`BLOCKED`를 덮어쓰지 않고 **실행 상태와 결과 전달 상태를 분리**해 다음 확인 조건을 남긴다. 댓글 작성만으로 다른 GitHub Workflow나 독립 ChatGPT 대화가 자동 재개된다고 가정하지 않는다.

현재 연결 도구에서 실제 검증한 인수 이름은 create_issue의 `repository_full_name`, fetch_issue_comments의 `repo_full_name`+`issue_number`, fetch_file의 `repository_full_name`+`path`+`ref`다. 도구 schema가 바뀌면 실제 schema가 우선이다. 단순 Actions conclusion만 보지 말고 JSON의 status/code를 확인한다.
7. PASS이면 해당 실제 증거를 인용한다. FAIL/BLOCKED이면 code/lastPass/firstFail/actualExecutionSha를 근거로 영향 범위를 한정한다. 새 증거나 수정 없이 동일 실패를 재요청하지 않는다.

## 허용 작업

- runner-smoke: 자체 CMD→Node 경로 및 읽기 전용 상태.
- writer-install-preimage-readonly: 기존 7필드 요청은 실제 Windows의 고정 시장 캘린더 3파일·고용 R6 19파일 설치 전 존재/SHA-256, 운영 sourceRoot/HEAD/config.source 및 R6 설정 두 키 상태를 원본 변경 없이 조회한다. **승인된 신규 기능**은 동일 operation에서 `preimageManifestPath`·`preimageManifestSha256`만 추가할 수 있다. 고유 Issue가 임의 상대경로 배열을 입력하는 것은 불가하며, GitHub 인증 단계가 당시 `GITHUB_SHA`의 비공개 승인 JSON을 원본 SHA로 고정하고 고정 Writer sourceRoot·최대 32 `.mjs` 경로·M/A만 검증해 PC 작업에 비민감 범위만 전달한다. 기존 7필드 호출은 이 단계를 건너뛴다. 해당 고정 추가 조회 계약은 신규 Controller 소스가 실제 승인 설치된 후에만 사용 가능하며, GitHub 병합만으로 운영 A급 사용 가능하다고 간주하지 않는다. 실제 실행 중 Core source 확인과는 별도다.
- writer-publication-evidence-readonly: ER1 Writer의 최신 월별 로컬 공개 output·전체 원장과 (해당 게시 시 기록된 경우에만) 개별 공개 D1 key의 저장 시각·본문 SHA-256 대조를 비밀정보 없이 조회한다. [#883](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/883) Windows A PASS이나 현재 D1 개별 증거는 `NOT_RECORDED`다. 공유 Writer `run-local.mjs`와 `independent-publication.mjs`를 동일 승인 B로 설치하고 **정상 게시가 발생한 이후**에만 해당 key의 일치를 주장한다. 이 A가 Production D1을 새로 SELECT하거나 과거 불일치를 자동 판정하는 것은 아니다.
- fear-greed-archive-status: 실PC 설치·실행 검증된 Core SQLite 관측·검증 기록 및 실행 경로 읽기 전용 진단.
- core-status: 기존 task XML hash·config의 승인 SHA·checkpoint 상태만 요약. 원자료/키/전체 config는 미출력.
- source-audit: GitHub source SHA·branch HEAD 읽기 전용 대조. 후보 코드를 실행하지 않음.
- theme-common-tests: 설치 시 검증한 불변 source의 고정 공통 테스트. 승인 source 목록은 README 상태를 확인. 일반 request의 임의 SHA를 실행하지 않음.
- isolation-proof/core-conflict-proof/failure-proof/timeout-proof: 독립 fixture 검증. 실제 Core 중지·잠금 삭제·데이터 변경 없음.

요청 후 코드를 임의로 checkout하거나 Runner에 shell 명령을 전달하지 않는다. 목록에 없는 명령은 먼저 독립적인 operation adapter와 테스트/승인 범위를 준비한다.

## 최신 공용 개선 실PC 재사용 증거

- [Controller 정규 B #880](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/880): 승인 manifest 8파일+infra 2파일, 실제 `c6a3d15…` 설치·보호·Workflow PASS.
- [승인 scoped A #882](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/882): 신규 7파일 경로·A/M SHA 조회 PASS, `sourceRoot`·운영 HEAD 확인, 실행 중 Core 출처는 미입증.
- [ER1 Writer A #883](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/883): 최신 로컬 월별 결과·원장 PASS, 현재 개별 D1 원장은 `NOT_RECORDED`. 관련 원본 JSON/TXT·적용 범위는 [성공 실행물 색인](SUCCESS_EVIDENCE_REUSE.md)을 참고하고 신규 기능 완료 Gate로 확대하지 않는다.

## 동시 작업

6개 대화는 서로 다른 requestId/chatId로 요청한다. 각 Runner는 독립 작업공간에 기록하며 같은 requestId는 중복 실행하지 않는다. 같은 source를 다른 대화가 검사해도 PC 운영 checkout을 바꾸지 않는다. 무거운 작업의 자원 대기 또는 공용 운영 변경 승인 대기는 해당 작업만 제한한다.

## 비용과 결과 보관

PC 운영 결과는 기존 self-hosted/독립 경로와 공개 가능한 작은 TXT/JSON·Issue 보조 댓글을 사용한다. 기존 Public Hosted source CI 및 그 Artifact 계약을 금지하지 않는다. 비공개 원자료·인증정보는 게시하지 않는다. 현행 `pc-job` 업로더는 TXT·JSON **두 파일의 원격 GET 동일바이트 확인 후** 성공 댓글을 기록한다. 충돌·업로드 불명확 시 성공 댓글이나 **결과 전달 PASS**를 추정하지 않는다. `pc-job`은 Actions 실행·원격 파일을, `pc-maintenance`는 해당 고정 결과·지원되는 원장을 확인하되, 이미 입증된 실행 상태는 보존하며 계산·설치를 재실행하지 않는다. `pc-maintenance`도 해당 requestId의 원격 결과 검증·영속 원장을 구분한다. GitHub 자체 API·저장 한도와 PC 자원은 존재하므로 무제한·영구무료를 보장하지 않는다.

## Controller 자동 갱신 요청 — 최초 연결 이후에만

기존 A급 `pc-job` 7필드 요청과 별도로, 승인된 Controller 자체 갱신은 [CONTROLLER_AUTO_UPDATE.md](CONTROLLER_AUTO_UPDATE.md)의 `pc-maintenance` Issue와 raw-byte SHA-256으로 고정된 승인 manifest를 사용한다. Runner 내부에서 `tools/update.mjs`를 호출하거나 일반 작업 Issue에 임의 명령을 넣지 않는다. 최초 유지보수기 연결 상태가 검증되지 않았다면 `AUTOMATION_BLOCKED`로 분류하고 사용자에게 매번 CMD 실행을 부탁하지 않는다. 병합·Online만으로 설치 성공을 선언하지 않는다.

**2026-12-04 상세 연구 결과 전달:** [공통 연구 실행·회수](operations/independent-research-execution.md)의 비공개 저장소 전달을 사용한다. 공개 RESEARCH_RESULT의 privateDelivery.repository/path를 GitHub fetch_file로 읽으면 value 전체를 회수한다. 실행 성공만으로 상세 결과 수신 완료를 선언하지 않는다. 함수·결과 필드별 재등록/재설치와 기존 계산 재실행 없이 보존 결과 전달만 재개한다.
