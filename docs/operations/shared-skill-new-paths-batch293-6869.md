# Batch293 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: `codex/shared-skill-library-20261212`
- Product 저장소 고정 commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`
- Product tree SHA: `ddf902ad35713fd876843f0aacd2e61fb542e91d` (recursive tree, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0.
- 각 파일을 같은 pinned commit에서 2회 fetch. Source Blob SHA와 pinned tree Blob SHA 일치 8/8.

## 조사 대상 및 결과

| Path | Blob SHA | 분류 / 주요 계약 |
|---|---|---|
| `lib/market-score/dollar-fx-r22-shadow.mjs` | `2fc10e290b53184582df66a29cd062ea73e5ec1a` | Dollar R2.2 asymmetric shock shadow. 상승·하락 충격 임계값을 비대칭으로 분리하고 단기/중기/가속/변동성 가중치를 고정. baseline R5.4 READY 및 SHADOW_ONLY. |
| `lib/market-score/dollar-fx-r23-shadow.mjs` | `ffb93a15aab5328d0b2b1c18cad3cfa31b81d43e` | Dollar R2.3 magnitude-only expanding empirical percentile. 방향/수준 제외, 변동성 포함, baseline R5.4 minimum 252, SHADOW_ONLY. |
| `lib/market-score/dollar-fx-r24-shadow.mjs` | `25ad23bb560d51b60ddf5ef9da6aa22a1393804a` | Dollar R2.4 two-factor shadow. short-momentum magnitude와 20D acceleration magnitude를 50/50으로 결합, R2.3 percentile helper 재사용, SHADOW_ONLY. |
| `lib/market-score/earnings-bea-manufacturing-profit-source-r1.mjs` | `4fcd41887151f8aefe16cb9d47ab5949bca8ed8d` | Captured FRED CSV에서 BEA 제조업 이익 미리보기 생성. 고정 series/header, 크기 제한, 분기 연속성, 양의 전년 기준, source checkpoint/future observation 검사. 네트워크·저장·점수·출판 없음. CURRENT_VINTAGE_NOT_PIT; officialReleaseDate 미제공. |
| `lib/market-score/earnings-e1-r1.mjs` | `a674581a5d4f4ebc176c704dcf7c7b3d61be9a8f` | Equibles 연계 S&P tracking-fund universe 기반 E1-R1. link weight 99%, component count 80%, market-cap coverage 95%, stale 2 sessions/cache 7 days, median 기반 35/25/20/20. historical PIT safety false. |
| `lib/market-score/earnings-e1-r2-calibration.mjs` | `991d2837bd2821b5a8a627c0a6eeb30f5003e4dc` | E1-R2의 frozen calibration rows 41개와 metadata. through 2026-03-31, mode PIT_RESEARCH_FROZEN. 내장 자료·출처 해시는 기록되나 이 정적 점검만으로 원본 데이터/독립 재현을 검증한 것은 아님. |
| `lib/market-score/earnings-e1-r2.mjs` | `a37fab5c1876ce7f5c22a7066fb5ad06d0a1012e` | SEC issuer rows의 CIK 중복 차단, 480 issuer 최소, EPS/revenue/margin/breadth coverage, calibration 최소 8점, 고정 35/25/20/20 percentile. Current S&P universe, lookAheadSafeHistorical=false/currentOnly=true. |
| `lib/market-score/earnings-e1-r4.mjs` | `0239ebd61c27b35f8e35d7d0920815dfacd0969d` | E1-R2 기반 R4. 480 issuer와 EPS/revenue/breadth 80% gate 유지, margin 65% gate만 제거. margin 25% 산식 가중치는 유지. 현재 구성 종목·현재 빈티지 한계 유지. |

## 테스트 연결 및 정적 검토

- Dollar R2.2: `tests/dollar-r22-pit-backtest.test.mjs` — 비대칭 임계값, 35/30/15/20 고정 가중치, 충분한 이력 미달 시 PARTIAL, 출판 경로 부재 테스트.
- Dollar R2.3: `tests/dollar-r23-pit-backtest.test.mjs` — 35/40/25, percentile 순서, 설계 샘플 이전 외부 검증 날짜, research-only, 충분한 이력 제한.
- Dollar R2.4: `tests/dollar-r24-pit-backtest.test.mjs` — 50/50, 외부 샘플 이전 final holdout 500개, unused holdout 표시, research-only 및 충분한 이력 제한.
- BEA 제조업 이익: `tests/earnings-bea-manufacturing-profit-source-r1.test.mjs` — 5개 분기 YoY, 잘못된 series/값/연속성, 0·음수 기준값, source checkpoint 및 미래 관측 거부.
- E1-R1: `tests/market-score-earnings-e1-r1.test.mjs` — 고정 공식, median, breadth, count/market-cap coverage, duplicate ticker, freshness, 과거 날짜의 현재 universe 재사용 금지.
- E1-R2: `tests/market-score-earnings-e1-r2.test.mjs` — 35/25/20/20, CIK dedupe, margin 65% coverage gate, breadth.
- E1-R4: `tests/market-score-earnings-e1-r4-margin-gate.test.mjs` — margin 65% gate만 제거하고 가중치 유지, 다른 coverage gate 유지.
- 위 테스트 7개는 본문을 정적으로 확인했으며 실행하지 않음. tests executed 0.

## 재사용 후보 및 제한

- 후보 공통 패턴: monotonic source checkpoint, strict CSV/header/date validation, contiguous time-series constraints, duplicate entity rejection, minimum universe/history gates, explicit PARTIAL/null, fixed weights/no silent reweight, holdout isolation, research-vs-production separation.
- 도메인 전용: Dollar R2.2/R2.3/R2.4 scoring weights and thresholds, R5.4 baseline/market series semantics, BEA NIPA Table 6.16D definition, SEC/XBRL tags and E1 calibration/issuer-universe methodology. 별도 범용 실행 스킬로 승격하지 않음.
- R2.2/R2.3/R2.4는 각기 다른 shadow formula이며 테스트 파일의 backtest/holdout 계약이 모델 자체의 전체 PIT 정확성이나 통계적 유효성을 대신 입증하지 않는다. R2.3/R2.4의 expanding percentile은 해당 모델 코드에서 사용되지만 baseline/입력 vintage의 완전성을 별도 검증한 것이 아니다.
- BEA source 모듈은 captured CSV projection only. official release date가 null이므로 실제 공표 시점 기준 PIT로 주장하지 않음.
- E1-R1은 Equibles/tracking-fund linked universe 기반 구형 계산 계약, E1-R2/R4는 SEC CIK 기반 current S&P issuer 계산 계약. 서로의 universe/methodology를 동일하다고 취급하지 않음.
- E1-R2 frozen calibration은 41개 분기 row, through 2026-03-31로 기록되지만 original PIT evidence를 이 Batch가 재수집·검증하지 않음. R2/R4는 current-only, lookAheadSafeHistorical=false. R4의 margin gate 제거는 margin weight 제거가 아님.
- 어떤 점수/계산도 실행하지 않았으며 운영 승격, CI·Workflow 변경, DB/D1 write, provider/network request, PC, publication 또는 production 변경은 없음.

## 누적 집계

| 지표 | Batch292 | Batch293 |
|---|---:|---:|
| Product unique paths | 1,011 | 1,019 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,303 | 1,311 |
| MJS unique paths | 1,287 | 1,295 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 36.93% | 37.16% |
| Remaining MJS | 2,198 | 2,190 |

- 중복 register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch294 — next eight unregistered Product MJS paths, pinned-tree SHA and duplicate check, static test mapping, three ledgers and issue receipt.
- Evidence scope: pinned GitHub source tree static inspection only. Runtime/test pass, PIT accuracy, security audit, Production suitability or live data freshness are not claimed.
