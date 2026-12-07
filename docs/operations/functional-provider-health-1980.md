# 기능별 API·HTTP 집계 운영 정본 (#1980)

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
