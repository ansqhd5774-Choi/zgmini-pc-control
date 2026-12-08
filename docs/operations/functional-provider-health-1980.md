## 2026-12-09 집계 회귀 복구 완료 — 현재 정본

DONE: 실제 SQLite·D1·공개 API·PC/모바일에서 API 14/14·HTTP 22/22, 부분 정상·장애·미확인 0 확인. 관측 시각 2026-12-09 07:07:44 KST.

- 원인: 기존 공급자 Task 7개의 실행 설정은 동일했으나 무관한 Router Task 추가로 전체 개수 검사가 실패했다. 기능별 집계가 사라지자 구형 31호스트 통신 집계가 같은 표시에 사용됐다. 고의 롤백이나 Task 등록자는 확인하지 않았다.
- 소스 [zgmini #2175](https://github.com/ansqhd5774-Choi/zgmini/pull/2175), Main 39ee397f725a2f7e729efcf22624fed114365e9f, CI 4/4 PASS. 필수 Task 누락·변경·중복은 거부하되 추가 Task만으로 실패하지 않는다. 미등록 공급자 호스트 검증 유지.
- 공개 표시는 기능별 집계만 사용한다. 증거 누락·만료·불완전 시 미확인으로 반환하며 다른 분모의 통신 집계로 대체하지 않는다. 정상 숫자를 상수로 만들거나 공급자를 삭제하지 않는다.
- MarketParquet 원자료는 실제 소비한 동일 anchor의 stock/ETF 파일·해시·행·영수증·기존 4일 유효기간을 검증한다. 장 마감과 공급 시차를 연결 장애로 취급하지 않는다. 가격 신선도·계산 검증은 별도로 유지한다.
- 명세 A [#6496](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6496) PASS, 독립 B [#6498](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6498) SUCCEEDED / WRITER_NATIVE_CORE_REGISTERED / FINALIZED. Native 4eccbd2aaee6da90c81dd7ba62a66a0511279620, 4파일 해시 일치·JSON/TXT 업로드 VERIFIED.
- 기존 Core 자연 종료 후 연결 집계 출력 2행만 기존 인증으로 게시·readback했다. 공급자 신규 호출·Task/주기/산식/원자료 변경 없음.
- 실제 PC 1440×900 hover/Escape, 모바일 390×844 tap 열기/닫기·시각·수치·넘침 PASS. [JSON](../../results/provider-health-regression-recovery-20261209.json), [PC](../../results/provider-health-regression-1440-20261209.png), [모바일](../../results/provider-health-regression-390-20261209.png).

### 이번 요청 오류 재발 방지

B 명세 A는 pc-job 제목·pc-job 라벨과 WRITER_APPROVED_PREIMAGE_READONLY·scopedPreimage 영수증을 사용한다. 독립 고정 조회 WRITER_FIXED_PREIMAGE_READONLY PASS로 대체하지 않는다. 제출 전 기존 validateScopedPreparationIssue, validateWriterBPreimageReceiptIdentity, 전체 Native prepare, validateIndependentWriterIssueEnvelope를 확인한다. B chatId는 UUID이고 라벨은 pc-maintenance·pc-writer-b-install·pc-independent다. 새 승인 Gate나 새 실행기를 추가하는 규칙이 아니다.

제가 작성한 #6493의 라벨/chatId와 #6491의 조회 경로 선택 오류는 정정했다. #6493 미실행 종료 및 #6495 OWNER_ISSUE_TITLE 설치 전 중단 기록을 보존하고 재실행하지 않았다. 최종 #6498은 실제 B 영수증 identity와 전체 준비 검사 통과 후 제출했다. 자동화 요청 작성 오류를 PC 장애로 기록하지 않는다.

---

# 기능별 API·HTTP 집계 운영 정본 (#1980)

## HTTP 잔여 3건 해결·운영 검증 완료 — 2026-12-08

**이 절이 아래 과거 HTTP 19/22·장애 1·미확인 2 기록보다 우선한다.** 3개 공급자는 모두 사용 중이므로 등록을 삭제하거나 분모를 줄이지 않고 원인을 수정했다.

| 공급자·역할 | 실제 원인 | 수정·운영 결과 |
|---|---|---|
| CFTC · cftc-calendar | 공식 표가 th 헤더인데 td만 읽어 CFTC_MONTH_ROW_UNRECOGNIZED 발생 | th/td 헤더 호환, 월·날짜·휴일 검증 유지. 실제 공식 원본 52건 저장, READY |
| GitHub raw · breadth-universe | 최근 정상 수집·성공 기록이 있어도 주가 최신 거래일과 다른 anchor를 미확인 처리 | 실제 소비한 구성종목의 최근 retrieved_at·성공 기록·정확한 개수/중복 검사로 NORMAL |
| S&P · pit-universe | PIT도 주가 최신 거래일과 강제 비교 | 같은 소비 anchor·보고서·현재 구성종목 해시·이벤트 digest·재구성 결과 검증으로 NORMAL |

- 소스 [PR #2151](https://github.com/ansqhd5774-Choi/zgmini/pull/2151), 후보 Main `d8e970dffb272c7cd9d0d71127ebce21d445064f`. 관련 회귀검사 **55/55**, 소스 CI **4/4 PASS**. 오래된/다른 anchor·중복·해시 변조는 계속 거부한다. 주가·점수 자체의 최신성 검사는 변경하지 않았다.
- CFTC 수정 전 실패 캐시는 해당 공급자만 버전당 1회 재조회한다. 다른 공급자와 기존 6시간 주기를 유지하며, 실패 시 과거 일정을 보존한다. 성공 후 같은 캐시에서 다시 요청하지 않는 회귀검사 PASS.
- 기존 범위 #6361 → 읽기 전용 A #6364 → 효과 #6366 → 독립 B #6367 사용. B는 FINALIZED/WRITER_NATIVE_CORE_REGISTERED, GitHub JSON/TXT **2/2 VERIFIED**. 3파일 AFTER 해시, 실행 설정·entry·Node·Task 연결 보존을 확인했다.
- 실제 Native `01b0bb6f13cdda62d36d216999a167057513ad07`, manifest `84748950b421a0907b78031bfdcf3bf20a961e0bda8dea61e1ad05b8b8b61a1d`. 기존 실행을 종료하지 않고 자연 종료 후 기존 Core Task를 1회 시작했다. 실행 pin과 실제 결과를 대조했다.
- **2026-12-08 15:05:21 KST 관측의 운영 저장·공개 API: API 14/14, HTTP 22/22, 장애·부분 정상·미확인 모두 0.** 등록 22개를 유지했으며 공급자·원자료·산식 삭제나 새 경고 문구는 없다. 공식 셧다운 계산 결측 보존 정책도 유지한다.
- 실제 PC 1440×900과 모바일 390×844에서 API/화면 수치·시각 일치, 열기·닫기, 넘침 검사 **PASS**.
- [검증 JSON](../../results/http-three-1980-20261208.json), [PC 화면](../../results/http-three-1980-desktop.png), [모바일 화면](../../results/http-three-1980-mobile.png). 과거 영수증은 이력으로 보존하며 최신 장애로 재사용하지 않는다. 이 완료 증거는 해당 관측·수정 범위의 결과이며 이후 실제 공급자 오류를 정상으로 덮는 규칙은 아니다.

## 공식 셧다운 자료 미제공 판정 정정 — 2026-12-08

**이 절이 아래 과거 API 13/14·부분 1개 기록보다 우선한다.** 2025년 10월 CPS/CPI는 셧다운으로 공식 자료가 제공되지 않았다. 정상 응답을 처리하고 저장한 수집 시스템의 장애가 아니다. 검증된 이 사례의 연결·수집 판정은 **NORMAL**이다. 이전에 FRED 연결을 PARTIAL로 남긴 것은 잘못된 분류였으며 현재 장애로 재사용하지 않는다.

내부 사유 코드는 `OFFICIAL_OCT2025_CPS_CPI_NOT_PUBLISHED`다. 공식 셧다운 사유와 수집 성공을 함께 기록하여 다른 작업자가 다시 복구·재수집·재설치·승인을 요구하지 않도록 한다. 추가 경고 문구를 만들지 않는다. 소비 계산의 결측·산출 상태와 원자료는 그대로 보존하고 0·보간·대체값으로 채우지 않는다. 예상하지 못한 다른 월 결측·실제 요청·파싱·저장 실패는 이 예외로 정상 처리하지 않는다.

공식 근거: [BLS CPS 셧다운 영향](https://www.bls.gov/cps/methods/2025-federal-government-shutdown-impact-cps.htm), [BLS CPI 셧다운 FAQ](https://www.bls.gov/cpi/additional-resources/2025-federal-government-shutdown-impact-cpi-faq.htm). 과거 영수증은 이력을 위해 보존하며 그 당시 오분류를 현재 판정으로 가져오지 않는다. 코드 반영과 운영 검증은 아래 새 실행 증거를 기준으로 구분한다.

### 정정 완료 및 실제 운영 증거

- 소스 [PR #2143](https://github.com/ansqhd5774-Choi/zgmini/pull/2143), 공통 지침 #6349, 단일 파일 효과 명세 #6352를 Main에 반영했다. 관련 소스 검사 22/22 및 각 PR CI가 통과했다.
- 기존 A #6351 → 독립 B #6353으로 1파일을 반영했다. B는 FINALIZED/WRITER_NATIVE_CORE_REGISTERED, 결과 JSON/TXT 2/2다. Native source는 `10198292a1789527e1acf24d8acf32962f5ccb0f`다.
- 기존 실행 종료 후 기존 Core Task를 1회 시작했다. 2026-12-08 14:18:34 KST의 실제 저장·공개 집계는 **API 14/14, 부분 정상 0, 장애 0, 미확인 0**이다. 소비 역할은 NORMAL, 계산 PARTIAL과 공식 미제공 null은 그대로다. 실행 설정·entry·Node·Task 연결은 기존 값과 일치한다.
- PC 1440×900 및 모바일 390×844에서 실제 API 수치·시각과 팝업 표시/닫기·넘침 검사가 PASS다. 새 경고 문구는 추가하지 않았다.
- 같은 관측의 HTTP는 19/22, 장애 1·미확인 2다. 이는 셧다운 정정과 별개이며 이 기록으로 전체 #1980 정상 종결을 주장하지 않는다.
- [운영 검증 JSON](../../results/shutdown-source-normal-1980-20261208.json), [PC 화면](../../results/shutdown-source-normal-1980-desktop.png), [모바일 화면](../../results/shutdown-source-normal-1980-mobile.png).

대상: `zgmini.kr`의 기존 연결 상태 표시. 통신 성공과 실제 목적 데이터의 정상 판정을 구분한다. 정상 수를 올리기 위해 실패·미확인을 정상으로 바꾸거나 사용 중 공급자를 분모에서 숨기지 않는다.

## 실제 코드와 전달 경로

소스 저장소는 `ansqhd5774-Choi/zgmini`이다.

1. 기존 Core `storeLocalApiConnectionHealth`가 `scripts/pc-writer/functional-provider-runtime.mjs`를 호출한다. 역할 목록과 Task action 범위, 기존 소스별 입력 검증기·저장 결과·readback·수집 영수증을 재사용한다. Task 메타데이터나 HTTP 200만으로 NORMAL을 만들지 않는다.
2. private input `functional-provider-evidence-v1`은 PC에만 보존한다. 공개 가능한 집계만 기존 `public_feed_snapshots_v1`의 output `functional-connection-health-v1`에 기록한다. 새 테이블·예약·수집기는 없다.
3. 기존 게시 루프가 output을 D1에 게시하고 readback한다. Legacy Korea가 transport 행을 다시 써도 독립 집계 행과 관측 시각은 보존된다.
4. `worker/api-connection-health.mjs`는 SELECT로 시작하는 조회 **1회**로 두 output 행을 읽는다. 기존 `readOnlyDatabase` 보호를 완화하지 않는다. 공개 응답은 수치·시각·고정 출처만 반환한다.
5. `components/collection-health-indicator.tsx`와 `functional-connection-display.mjs`가 유효한 기능별 집계를 표시한다. PARTIAL/FAILED/UNKNOWN을 구분하며 미확인만 있으면 중립 표시다. 기존 PC 통신 경고는 독립 유지한다.

상세 구현·기존 증거: [소스 실행 계획](https://github.com/ansqhd5774-Choi/zgmini/blob/main/docs/API_HTTP_FUNCTIONAL_PLAN_1980_20261206.md).

## 실제 설치 경로

[Native 운영 정본](immutable-core-release.md)의 기존 A와 독립 Receiver B를 사용한다. 추가 Owner 승인·Core 종료·mutable checkout 선설치를 새 필수조건으로 만들지 않는다. 진행 중 실행은 자기 pin을 유지한다.

| 범위 | A / B | 실제 Native source |
|---|---|---|
| 실자료 입력·집계 8파일 | #6301 / #6303 | `9c5184c10c5e7c6f600b6de8d5e5cbc0aa334e4c` |
| NYFed 실제 미게시 이동 응답 1파일 | #6305 / #6307 | `52789a5fdd82c77058417853acb83d6c13e82cdd` |
| 미사용 GMH 생명주기 관측 1파일 | #6309 / #6311 | `e2087c8f3ebf0df16dcea8e09405c1a79ae656de` |

각 B는 `FINALIZED`와 실제 선택값을 확인했다. JSON/TXT는 각각 `results/maintenance-<B requestId>.json/.txt`다. 등록 영수증은 실제 실행·게시 성공과 구분한다. 설치 파일 해시, Core Task의 동일 Schtasks 원본 바이트, 의도한 selector 외 Config 보존을 확인했다. Legacy source `72e78ff…`와 정상 MarketParquet 경로는 유지한다.

명세 위치는 `approvals/writer-preimage/`와 같은 이름의 `approvals/writer-effects/`다. 최초 7파일 명세 #6299는 누락 의존성 때문에 준비 중단했다. 원본을 재실행하지 않고 순수 `lib/collection-resource-assessment.mjs`를 포함한 v2로 수정했다. 후보 AFTER와 **현재 선택 Native root**에 기존 `writer-b/import-availability.mjs`를 적용하여 신규 참조뿐 아니라 전체 literal 상대 참조의 존재도 확인한다. 무관한 Main 전체 설치로 해결하지 않는다.

Native 전용 파일은 Legacy A에서 ABSENT로 관측될 수 있다. A의 논리 범위와 현재 Native manifest의 실제 BEFORE를 구분한다. #6309의 M/Legacy ABSENT와 #6311의 현재 Native M 설치 성공이 실제 사례다. 이 관측만으로 전체 작업을 차단하지 않는다.

## GMH 미사용 등록 제거

Owner가 유료 시간봉 사용권이 없고 미사용 등록을 제거하라고 명시했다. 개인 `ai-software`는 공개 게시 연결 없이 이전 HTTP_404로 중단돼 있었다.

- 정확한 등록 파일만 active `theme-config/definitions`에서 private `theme-config/retired`로 보존 이동했다. 소비자 `listRegistered`의 활성 등록은 0이다.
- 원본 해시가 같은 archive와 `theme-config/retired/getmarkethistory-1980.json`에 정책 제외 증거를 보존한다. 과거 가격·결과를 삭제하지 않았다.
- Observer는 실제 등록 부재·archive 해시·공개 게시 연결 부재를 확인한 경우만 OWNER_POLICY로 제외한다. 재등록하면 자동으로 활성 분모에 복귀한다. 변조·불명확한 증거로 제외하지 않는다.
- 같은 Configured-Themes Task의 다른 저장자료 처리와 유료 MarketParquet는 유지한다. 공급자 자체 폐업/복구 불가 삭제/정상 복구로 위장하지 않는다.

[실제 제거 증거](../../results/unused-gmh-retirement-1980-20261207.json). 기존 GMH ETF Task #6292의 원본 STATE_UNKNOWN은 [별도 관측 증거](../../results/gmh-retire-1980-supplemental-observation-20261207.json)와 구분해 보존한다.

## NYFed와 웹 호환 결함

NYFed는 미게시 다음 달을 공식 동일 origin의 정확한 `/errors/404`로 302 이동시켰다. 정책2는 `redirect:manual`로 이 응답만 결측으로 해석한다. **다음 달만** 선택 항목이며 현재 달·다른/외부 이동·403/429/5xx는 계속 실패다. 기존 lease/cache에서 이전 정책의 실패만 단회 복구하고 다른 소스와 전체 수집 시계를 유지한다. 실제 정기 실행의 READY를 확인했다. SF Fed XLSX는 기존 완료 증거를 재사용했다.

공개 API의 WITH 시작 조회는 기존 SELECT 전용 경계에서 거부됐다. 보호를 풀지 않고 SELECT 하위 조회로 수정하고 실제 wrapper를 SQLite→Worker 회귀에 연결했다. 모바일 첫 tap은 synthetic mouse-enter와 click이 겹쳐 팝업을 닫았다. mouse pointer hover와 touch click을 분리했으며 Native를 재설치하지 않는다.

## 재사용 가능한 검증

1. source·의존성·설정이 같은 완료 증거는 재사용한다. 등록, Runtime, D1, API, UI를 따로 판정한다. 업무 데이터의 기존 PARTIAL이나 별도 source 조회 권한 부족을 전체 장애로 확대하지 않는다.
2. 현재 Native 실제 실행 source와 PC output, D1의 body·stored_at, 공개 API의 기능별 수치·관측 시각을 대조한다. 공개 결과에 private input·공급자 원문·인증정보를 넣지 않는다.
3. 실제 UI는 소스의 `node tests/functional-provider-production-ui-readonly.mjs`로 확인한다. 기존 Playwright와 브라우저 도구를 쓴다. 임시 실행 폴더를 쓰면 정확한 Git Blob bytes를 복사하고 결과의 script SHA256을 대조한다.
4. PC 1440×900의 hover/Escape, 모바일 390×844의 첫 tap 열기/두번째 tap 닫기, 각 화면 실제 API 응답과 표시 수치·시각, 팝업 경계를 확인한다. 응답을 mock하거나 NORMAL 수를 고정하지 않는다. UI 변경 없는 PC observer 갱신에 전체 웹 재설치를 추가하지 않는다.

[실제 Production 검증 JSON](../../results/functional-provider-production-1980-20261207.json) · [PC 화면](../../results/functional-provider-production-1980-desktop.png) · [모바일 화면](../../results/functional-provider-production-1980-mobile.png).

발견은 API 15 / HTTP 22(혼합 host 2개, 합집합 35개)다. GMH 정책 제외 1개 후 활성은 API 14 / HTTP 22, 합집합 34개다. 실제 정상·미확인 수와 시각은 위 영수증을 따른다. 미확인은 데이터 장애나 정상으로 바꾸지 않는다. 이 정본은 모든 공급자가 항상 정상이라는 보장이 아니다.

## 공급처별 결론과 종결 기준 — 2026-12-07 재개

위 API 8/14·HTTP 17/22는 당시의 집계 전달 증거다. 11개 미확인을 남긴 채 #1980을 전체 완료로 종결한 판단은 철회했다. 사용 여부와 실제 저장·계산 결과를 판정하고, 코드 장애를 복구하거나 실제 미사용 등록을 제거한 후 종결한다. 정상 수를 높이려고 사용 중 공급자를 분모에서 삭제하지 않는다.

- 독립·캐시 수집은 공유 job의 최신 `finished_at`과 분리한다. `SKIPPED_FRESH`가 이전에 검증된 분기 자료를 지우지는 않는다. 기존 보존 기한과 순수 계산 검증을 재사용한다.
- EarningsAPI는 기존 R30 날짜별 원본 검증, 유료 MarketParquet은 최신 거래일 원본·projection 해시, Korea는 History DB 행 수·daily series·동일 일자 READY 결과, GitHub는 구성 목록·동일 거래일 성공 계산으로 증명한다.
- Census BFS CSV는 저장된 공식 forward 발표 월과 기존 차트 record hash를 대조한다. 매일 재다운로드하지 않는다. S&P는 발표 출처·event digest·현재 구성 hash·전체 PIT 역산 결과를 검증한다. 별도 prospective benchmark 실패를 S&P 통신 실패로 표시하지 않는다.
- R6 BLS는 기존 공식 일정의 동일 RELEASE 성공을 재사용한다. PPI는 raw series와 저장 값 및 정확한 발표 checkpoint를 대조하며, 격리한 계열은 PARTIAL로 유지한다.
- 전체 발표 일정 수가 많다는 이유로 특정 공급자의 발표가 없다고 판단하지 않는다. 실제 2,474개 일정이 1,000개 제한 때문에 무시된 결함을 수정했다. 출처·발표일·쿼터·checkpoint 보호는 유지한다.
- DOL은 공식 PDF의 `Thursday ,` 공백을 처리하되 정확한 요일·월·일·연도와 4개 계열 검증을 유지한다. HTTP 성공만으로 정상 처리하지 않는다.
- 소비의 2025년 10월 CPS/CPI 공식 결측은 보간하지 않는다. 검증된 BEA 입력과 FRED 소비 계산의 PARTIAL을 분리한다. [CPS 공식 설명](https://www.bls.gov/cps/methods/2025-federal-government-shutdown-impact-cps.htm), [CPI 공식 설명](https://www.bls.gov/cpi/additional-resources/2025-federal-government-shutdown-impact-cpi-faq.htm)을 원인 근거로 사용한다.

### Native 최소 변경 사전 확인

새 효과의 모든 상대 참조(기존 참조 포함), 실제 설치본과 overlay의 named export, 설치기와 동일한 스키마 변경 차단을 함께 확인한다. 스키마 초기화가 있는 저장 모듈을 읽기 전용 함수 하나 때문에 통째로 교체하지 않는다. 필요한 SELECT 함수를 순수 모듈로 분리하고 기존 저장 모듈에서 재노출한다. #6316은 이 사전 확인 누락으로 변경 전에 중단됐으며 재실행하지 않았다. #6318은 수정 범위의 새 A급 조회다. 보호를 완화하거나 같은 단회 요청을 반복하지 않는다.

종결에는 실제 설치, 정기 실행, 공급처별 판정, SQLite→공개 API 집계와 화면 전달을 구분해 증거를 남긴다. **미확인 0과 모든 공급자 정상은 다르다.** 외부 공식 결측은 근거와 범위를 명시한 PARTIAL로 결론을 내리며, 실제 코드 실패나 미회수 결과를 정상으로 표시하지 않는다.

## 수정된 실제 운영 경로

- 소스: [#2072](https://github.com/ansqhd5774-Choi/zgmini/pull/2072), [#2079](https://github.com/ansqhd5774-Choi/zgmini/pull/2079), [#2082](https://github.com/ansqhd5774-Choi/zgmini/pull/2082). 최종 후보 Main `cfec773df58ecda97bef2e8a316a17c9595e3e96`. 관련 회귀 60/60 및 각 PR CI 통과.
- 정확한 범위: [A #6318](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6318), [scope](../../approvals/writer-preimage/provider-verdicts-v2-1980-20261207.json), [effect](../../approvals/writer-effects/provider-verdicts-v2-1980-20261207.json). 6파일, 기존 상대 참조까지 28개 가용성·실제 Native fallback named import·스키마 변경 차단 확인. A PASS·보호 상태 동일·운영 변경 0.
- 기존 독립 B: [#6320](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6320), requestId `19800000-6318-4db6-9c31-202612070001`, `WRITER_NATIVE_CORE_REGISTERED`, `FINALIZED`. [결과 JSON](../../results/maintenance-19800000-6318-4db6-9c31-202612070001.json)·[TXT](../../results/maintenance-19800000-6318-4db6-9c31-202612070001.txt) 원격 회수 2/2.
- 실제 Native `24136bc4d9dabaec0f7c298e0480ba01329c9fe8`, manifest SHA256 `91597815931eb523b1856f1987d3d181c65b8090fdddd947896fda75e2f45dec`. 대상 6파일 해시 일치, Task 바인딩·안정 진입점·실행 Config 동일. Legacy source `72e78ff9fa311840b573973198db2a48fdda76ad` 보존.
- 기존 Core 종료와 잠금 해제를 확인한 뒤 기존 Task를 총 2회 검증 기동했다. 강제 종료·잠금 제거·스케줄 변경은 없다. 실제 실행 pin이 새 Native를 가리켰고 첫 결과 기록은 2026-12-07 18:31:37 KST다. 이 시각을 별도 OS 종료 증명으로 확대하지 않는다.
- PPI `SAVED_READBACK`·SCE `STORED`, 실제 호출 각 1회, 실패·partial 0. 기존 발표 checkpoint가 갱신됐다.
- DOL은 기존 재시도 허용 시각(18:26:19 KST) 이후 같은 Task의 수집에서 SUCCESS. 실제 처리 3,064행·거부 0·missing series 0. 전국 4개 행과 공식 PDF 원본 바이트 계보가 `LINEAGE_VERIFIED`. initial/4W는 2026-11-28, continued/rate는 2026-11-21이다. [실제 읽기 전용 검증 결과](../../results/functional-provider-dol-1980-20261207.json).

설치 성공과 원자료 저장 증거를 웹 전달 완료로 대신하지 않는다. 최종 집계·화면 영수증을 함께 확인한다.

## 최종 전달 검증과 남은 공식 결측

[최종 JSON](../../results/functional-provider-final-1980-20261207.json) · [PC 화면](../../results/functional-provider-final-1980-desktop.png) · [모바일 화면](../../results/functional-provider-final-1980-mobile.png).

2026-12-07 18:35:00.029 KST 관측 집계가 SQLite와 실제 공개 API에서 동일했다. API는 **정상 13·부분 1·실패 0·미확인 0 / 활성 14**, HTTP는 **정상 22·부분 0·실패 0·미확인 0 / 활성 22**다. PC 1440×900 hover/Escape와 모바일 390×844 첫 tap 열기/두번째 tap 닫기, 각 실제 응답의 수치·시각·팝업 경계가 모두 PASS했다. 기존 동일 검증 스크립트 SHA256 `8af596b1bf5af9376eab077c30ae3da2b68c46dcad935b24557387ba043c1cd8`를 재사용했으며 응답을 mock하지 않았다.

남은 API 부분 1개는 FRED 소비 입력의 2025년 10월 CPS/CPI 공식 결측이다. 2026년 10월 소비 계산에 필요한 비교 월이 없어 PARTIAL이며, 통신 장애·미검증·정상으로 바꾸지 않는다. **전체 공급자 정상 또는 전체 업무 데이터 완료를 선언하지 않는다.** BEA 소비 입력은 별도로 정상 검증됐다. GMH는 실제 미사용 등록 삭제·보관 결과를 유지하고, 사용 중인 11개를 경고 제거 목적으로 삭제하지 않았다.

별도로 발견한 R7의 오래된 SP500 비교지수는 기존 FRED 수집 1회로 갱신했다. 기존 검증된 과거 prefix를 병합하여 2016-10-07~2026-12-03의 2,553행을 보존했다. 추가 다운로드 없이 저장 자료만 사용한 실제 R7 실행이 PASS·providerCalls 0·publicMutation false였다. 재수집 시에는 최신 Main의 `mergeSp500ShadowHistory` 보존 계약을 재사용하고, 구형 설치본의 이동하는 10년 창으로 과거 검증 구간을 버리지 않는다.

#1980의 종결 범위는 사용처 판정·확인된 수집 결함 복구·실제 집계 전달 검증이다. 공식 결측을 숨겨 14/14로 표시하는 작업은 종결 조건이 아니다. 새 코드·설정·원자료 변화가 없는 완료 증거를 다시 수집하거나 같은 설치를 반복하지 않는다.
