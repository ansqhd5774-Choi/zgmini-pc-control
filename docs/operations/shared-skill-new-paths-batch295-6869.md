# Batch295 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: ddf902ad35713fd876843f0aacd2e61fb542e91d (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0.
- 각 source file을 같은 pinned commit에서 2회 조회. Source Blob SHA 일치 8/8 및 pinned tree Blob SHA 일치 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 정적 계약 |
|---|---|---|
| lib/pce/data.mjs | 89390c0c7b6dba1629b8eb3d48582023b2e989e0 | FRED/BEA core PCE 월간 YoY 교차검증, 양수·유일 날짜, 최신월 일치, 반올림 YoY 일치 및 최소 이력 검증. BEA ICS 공표 일정 파싱, KST 기준 D-day 표시. 데이터 수집·저장·점수 계산기는 아님. |
| lib/rate-sentiment-stored-display-r4.mjs | af1dac6bc507b41fe9883ed1a65ee3af3b52dd3b | 저장·공개된 H.15 금리 감성 표시의 read-only gate. READY/version/source/current-vintage, freshness, sourceStoredAt, 5개·22개 거래일 이력, 순서·중복·최종점 일치 검증. 점수·RSI·spread 계산이나 날짜 보간 없음. |
| lib/theme-visible-asof-r1.mjs | c218335ec0b70cb31ed8297628c3b98750bb2381 | visible theme ranking의 실제 점수 날짜 중 최신일 선택. 각 테마가 같은 날짜라는 주장은 하지 않으며 데이터 수집·점수 산술·게시·저장 없음. 날짜 검증은 strict helper에 위임. |
| postcss.config.mjs | 61e36849cf7cfa9f1f71b4a3964a4953e3e243d3 | Tailwind PostCSS plugin 선언 빌드 설정. 독립 실행 스킬/데이터 처리 모듈 아님. |
| scripts/api-site/compare-five-public-readbacks-r1.mjs | b83d673eaa75fc157288421e268dbe9c6e5a863d | W05 audit comparator의 compatibility entrypoint. canonical lib/w05-audit 모듈 재수출만 수행, 실행 side effect 없음. |
| scripts/api-site/five-key-inplace-readback-prework-r12.mjs | f8545cfbdc2b16187361f9049d2e7a3a7a6680d7 | W05 five-key SELECT-only prework adapter의 compatibility entrypoint. canonical lib 경로 재수출, 자체 로직 없음. |
| scripts/api-site/five-key-public-api-reader-r1.mjs | 93f625d0c2f908e97cd3706f1739a2ff3e89b7bc | W05 fixed public API reader의 compatibility entrypoint. canonical lib 경로 재수출, 자체 로직 없음. |
| scripts/audit-market-calendar-economic-inputs.mjs | aecca2b0770a66ea7773c941fa359324aba83d80 | 10개 경제 모델의 코드상 입력 등장 횟수와 provider/source/geography 키를 읽기 전용 census. provider series와 virtual model field 및 derived signal을 구분, unique/duplicate appearance manifest SHA 생성. live PC 저장·활성 여부나 독립 provider dataset 수로 해석하면 안 됨. |

## 상세 조사 및 경계

### PCE
- FRED와 BEA 양쪽의 월 1일 형식 observation, finite positive values, 중복 방지, as-of date cutoff, 양쪽 최신 월 동일 조건 확인.
- 교차 매칭 월마다 FRED/BEA 원값 오차 0.001 이내, YoY 1 decimal 반올림 비교를 수행하고 최소 2개 매칭 관측 및 최신월 포함을 요구.
- BEA calendar parser는 접힌 ICS continuation line을 처리하고 Personal Income and Outlays 이벤트를 UTC timestamp로 정리. KST 달력일 기준 D-DAY/D±N 표시.
- 주의: PCE helper가 실제 provider response를 검증·수집하는 것은 아님. validDate는 YYYY-MM-01 정규식 + asOf 비교 구조. 테스트도 실행하지 않음.

### Rate sentiment stored display
- 점수 0~100, H.15 source/method/historyMode 고정, weekday observation 및 최대 calendar lag, sourceStoredAt 과거성 검증.
- week 5개와 oneMonth 22개를 각각 엄격한 오름차순으로 검증하고 마지막 관측일·점수가 같아야 함. week는 oneMonth의 마지막 5개 관측과 동일해야 함.
- stored display validator는 scorer가 아니며 이미 게시된 payload 검증만 담당. Current-vintage history는 PIT 이력으로 승격하지 않음.

### Theme visible as-of
- ranking 내부에서 strict-valid 날짜 최대값만 반환. 점수 순위 1위 날짜나 legacy feed header를 그대로 표시하지 않음.
- 반환값은 최근 표시 점수 날짜 하나. 전 테마 동시성·원천 신선도·상류 출처는 증명하지 않음.

### W05 readback compatibility entrypoints
- 세 script 경로 모두 canonical lib/w05-audit로 export-forward만 수행. 중복 로직·독자적 authority 없는 forwarding wrappers.
- 연결된 canonical contracts: 고정 5개 공개 slot, 고정 D1 SELECT/table/key allowlist, source body byte cap, D1 read-before/API/D1 recheck 및 동일 시간창, raw body 비노출 sanitized receipt, bounded JSON/redirect error public GET.
- Prework는 owner-supplied reader만 허용하고 credential 획득·작업 승인·등록·자동 실행을 하지 않는다는 코드 경계 확인. 구조적 비교는 runtime identity/owner authorization 또는 production read 증명과 동일하지 않음.
- No HTTP/D1 reader invocation; no endpoint requests.

### Economic model-input census
- 10개 domain 별 appearance count를 고정해 drift 시 실패. provider/source/geography tuple로 unique를 묶고 multi-domain reuse 및 manifest SHA 산출.
- 코드는 input appearance inventory이며 independent raw release/source count, live enabled/stored data, PC filesystem, D1 상태를 검증하지 않는다고 명시.
- Provider request, DB read, publication이나 config write 호출은 수행하지 않음.

## 테스트 연결
- PCE: tests/core-pce.test.mjs — 월별 정규화의 invalid/duplicate/future inputs, 기간 키, ICS UTC/KST boundary.
- Rate display: tests/r4-rate-sentiment-stored-display-61.test.mjs — stored scorer/public writer consistency, freshness, tamper/duplicate/unordered/impossible date rejection, stored-only GET path.
- Theme as-of: tests/theme-visible-asof-r1.test.mjs — latest visible date, top rank vs newest observation distinction, invalid date rejection, UI header integration.
- W05 wrappers: tests/api-site-five-public-readback-r60.test.mjs — script/library export parity, exact five slots, read-only D1 + public payload structural comparator, time window and sanitized evidence.
- Economic census: tests/market-calendar-economic-input-283.test.mjs — imported census and source manifest/categorization boundary.
- Five test files identified and statically inspected. tests executed 0.

## Shared-skill candidates and classification
- Generalizable patterns: explicit source-vs-derived taxonomy, strict monthly input validation and cross-source corroboration, read-only stored-payload verification, exact endpoint/table/key allowlists, bounded response handling, pre/post source read drift checks, observation-date maximum from visible entities, UTC/KST calendar conversion.
- Domain-specific: PCE FRED/BEA series semantics and calendar, H.15 rate score display contract, W05 five fixed API/D1 slots and payload schemas, 10-domain input taxonomy. Keep them domain-scoped.
- Configuration: PostCSS config is build wiring, not a skill.
- Compatibility wrappers: do not register forwarding-only paths as independent reusable implementations; point consumers to canonical lib modules.
- No executable skill promoted to a global library in this batch.
- Runtime/test execution, lint/build, provider/API/HTTP, D1/DB/PC, score, publication, workflow, schedule and production/config changes: none.

## Cumulative inventory
| Metric | Batch294 | Batch295 |
|---|---:|---:|
| Product unique paths | 1,027 | 1,035 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,319 | 1,327 |
| MJS unique paths | 1,303 | 1,311 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 37.36% | 37.59% |
| Remaining MJS | 2,182 | 2,174 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch296 — next eight unregistered Product MJS, pinned-tree SHA + double-fetch, static source/test/authority review, update all ledgers and issue record.
- Evidence scope: pinned GitHub source tree static inspection only. No runtime/test pass, live freshness, D1/production identity, provider status, PIT accuracy or deployment authorization claimed.