# Batch292 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: `codex/shared-skill-library-20261212`
- Product 저장소 고정 commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`
- Product tree SHA: `ddf902ad35713fd876843f0aacd2e61fb542e91d` (recursive tree, not truncated)
- 신규 MJS: 8개. Exact-path duplicate: 0.
- 각 파일을 동일한 고정 commit에서 2회 조회. Source Blob SHA와 pinned tree Blob SHA 일치: 8/8.

## 조사 대상 및 분류

| Path | SHA | 분류 / 정적 조사 요약 |
|---|---|---|
| `app/earnings-recession/earnings-bea-s6.test.mjs` | `a23078fefb78438865f301a7571dcf2fecb6029a` | BEA S6 저장 관측치의 기존 실적 테이블·모바일 렌더링 및 E1 점수 분리 계약 테스트. TS adapter를 transpile해 계약 거부 케이스도 테스트 코드에 포함. |
| `app/earnings-recession/earnings-integrated-indicators.test.mjs` | `e927fc8e29e63a536e2844cefb5abb867704a3bf` | BLS 비용·BEA 제조업 이익 관측치의 기존 화면 통합, freshness 조건, 점수 미반영·별도 sidecar 계약 테스트. |
| `eslint.config.mjs` | `3d29a1f6655b1a2325be8958eddb2a1f21e2bde3` | Next core-web-vitals/TypeScript 기본 설정, 산출물 ignore, vendored UI 파일 예외, CJS 제한 예외. 전역 lint 비활성화는 확인되지 않음. |
| `lib/market-score/consumption-r4.mjs` | `15ba1333504cac072707e8f626d2b979235cacd0` | 저장된 월간 실질 PCE를 사용한 3개월 연율 70% + YoY 30% 계산. 월별 연속성·중복·as-of 검증, 누락은 PARTIAL 처리. CURRENT_VINTAGE_ONLY / lookAheadSafe=false. |
| `lib/market-score/consumption-r5.mjs` | `c7d8d08b915f03256d3e7bfadc171eac3fac9418` | 소비·소득·고용·가계 금융·확산 5축/13 지표 계산. 120개월 참조 백분위, 발표일 cutoff 및 고정 가중치. 공식 prior gap 예외가 제한 조건을 만족할 때만 재정규화. |
| `lib/market-score/consumption-r65.mjs` | `93fc663bcce592c9e4a1eceedb1faf50eb1e0512` | R5 호환 확장. 공식 누락의 독립 증거와 대체 lag 고정, 평가시점별 관측치, coverage/alternative weight 산출. PARTIAL 점수와 READY 출판을 구분. |
| `lib/market-score/credit-r2.mjs` | `0dd5c8342c44a5d8c56cd7b8e7c5578f6b4ef742` | HY/IG CMDI, NFCICREDIT, 국채 변동성 4요소 신용 스트레스 계산. 35/35/10/20 고정 가중치, 과거 260개 NFCI 최소 이력, 데이터 누락 시 재가중 없이 PARTIAL. |
| `lib/market-score/dollar-fx-r2-shadow.mjs` | `ff4510383de54857452f771f0a01baeb17a39b4a` | 달러 지수 R2.1 shadow 계산. 수준/단기·중기 모멘텀/가속도/변동성 고정 가중치, R5.4 baseline READY 및 warmup 조건. SHADOW_ONLY, productionFormulaChanged=false. |

## 공통 재사용 후보 및 경계

- 범용 후보: 엄격한 ISO 날짜 검증, as-of cutoff, duplicate rejection, finite numeric validation, 명시적 missing/partial 상태, 최소 표본 요건, tie-midpoint percentile, fixed-weight/no-silent-reweight, shadow/production 분리, 검증 가능한 static test 계약.
- 도메인 전용: PCE·BEA/BLS 지표 정의와 release cadence, R5/R6.5 소비 factor/weights/lag policy, NFCICREDIT·CMDI 및 Treasury 입력, 달러 스트레스 thresholds/weights. 별도 글로벌 skill로 승격하지 않음.
- `consumption-r5.mjs`에는 R6.5 official-gap 보정 블록이 중복으로 나타나는 구간이 확인됨. 현재 조사만으로 동작 결함으로 단정하지 않으며 후속 전용 중복/회귀 점검 대상으로 기록.
- 소비 R5/R6.5, credit R2 및 dollar FX shadow는 현재-vintage 또는 shadow 성격을 유지. PIT 안전성·Production 승인·실시간 provider 신뢰성을 이 정적 조사로 주장하지 않음.
- `eslint.config.mjs`는 프로젝트 설정 자산이지 독립 실행 스킬이 아님. 테스트 파일도 테스트 자산이며 runtime skill이 아님.

## 테스트·위험 검토

- `earnings-bea-s6.test.mjs` 내부 assertions를 정적 검토. BEA S6는 READY E1-R5 저장 sidecar일 때만 표시, 4-factor E1 위험 점수와 분리하는 테스트 계약 확인.
- `earnings-integrated-indicators.test.mjs` 내부 assertions를 정적 검토. BLS 관측치·BEA 제조업 이익은 저장·freshness 조건으로 화면에 추가되며 기존 위험점수에는 합산하지 않는 테스트 계약 확인.
- 검색으로 연관 테스트 경로를 식별: `tests/consumption-r4.test.mjs`, `tests/consumption-r65.test.mjs`, `tests/consumption-r65-backcast.test.mjs`, `tests/market-shadow-r1.test.mjs`. 해당 테스트 본문 전체 확인/실행은 이번 Batch 범위에서 수행하지 않음.
- tests executed: 0. Lint/build/runtime/benchmark/provider/API/DB/D1/PC/score/publication 실행 없음.
- 원본·트리 SHA double-fetch 8/8; exact-path duplicate 0; 신규 파일 source changes 0.
- 운영 코드, DB/D1, PC 파일, Workflow, schedule, Runner/Controller, production config 변경 없음.

## 누적 현황

| 구분 | Batch291 | Batch292 |
|---|---:|---:|
| Product 고유 경로 | 1,003 | 1,011 |
| Controller 고유 경로 | 292 | 292 |
| 전체 고유 경로 | 1,295 | 1,303 |
| MJS 고유 경로 | 1,279 | 1,287 |
| 비-MJS 고유 경로 | 16 | 16 |
| MJS 분모 | 3,485 | 3,485 |
| 진행률 | 36.73% | 36.93% |
| 잔여 MJS | 2,206 | 2,198 |

- 중복 register: 83개 경로 / 추가 출현 98건 (변경 없음).
- 다음 배치 목표: Batch293에서 다음 미등록 Product MJS 8개를 같은 고정 source-tree 기준으로 검토하고 SHA·중복·테스트 연결을 갱신.

## 증거 범위

이 기록은 pinned GitHub source tree의 정적 확인이다. 테스트 통과, 런타임 성공, 데이터 신선도, PIT 정확성, 운영 환경 적용 또는 보안 감사를 의미하지 않는다.