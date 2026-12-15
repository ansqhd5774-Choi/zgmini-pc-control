# Batch294 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: `codex/shared-skill-library-20261212`
- Product 저장소 고정 commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`
- Product tree SHA: `ddf902ad35713fd876843f0aacd2e61fb542e91d` (recursive tree, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0.
- 8개 파일을 동일한 pinned commit에서 2회 조회. Source Blob SHA와 pinned tree Blob SHA 일치 8/8.

## 조사 대상 및 분류

| Path | Blob SHA | 유형 / 주요 계약 |
|---|---|---|
| `lib/market-score/growth-r2-seed-r1.mjs` | `04cc804b85e75b19fd7919d70a036bbbbeee5dd6` | 대형 고정 seed data asset(796,871 chars). 1,065 rows, 24 candidate IDs, observation period 2018-01~2021-12, availability 2018-03~2022-01, pitEligible true 1,065/1,065, sourceRecordKey unique 1,065/1,065, sourceHash 64-hex shape 1,065/1,065. Generated source, no imports; data-only, executable skill 아님. 코드에 선언된 seed SHA는 존재하나 이 배치에서 그 digest를 독립 재계산·원본 산출물과 대조하지 않음. |
| `lib/market-score/inflation-legacy-public-domain.mjs` | `952ebaa15772a3b28620a99c30f52daeed1dc401` | 저장된 Inflation Stability 진단의 legacy four-factor projection. Core PCE 35%, Core CPI 25%, CPI 15%, expectations 25%; exact stored aggregate match가 없으면 PARTIAL, no reweight. 1Y chart도 current-vintage stored component history이며 PIT로 표시하지 않음. |
| `lib/market-score/inflation-r3-shadow.mjs` | `72458e84c4a1fd24c3f323695d38ddf4b0923f40` | Inflation R3.1 shadow. 목표 안정성/기초 모멘텀/기대/노동비용 지속성 40/30/15/15. 필수 축 누락 시 PARTIAL/null; SHADOW_ONLY, productionFormulaChanged=false. |
| `lib/market-score/sector-fear-greed-r3-public.mjs` | `43db2c44812f7be64975b610bca2f3b5bef47954` | Sector Fear & Greed public transformation. 11 sectors, per-sector exact 252 fiveRaw history, common date alignment, approved 756 reference and allowed source statuses; invalid status/history/date alignment rejects. |
| `lib/market-score/sector-fear-greed-r3-rolling.mjs` | `1142db953d512f04812712493bac0bd9921aaa4a` | Sector R3 rolling source calculation. 252-session rolling inputs, 11 sector ETFs + SPY, five axes, PIT GICS interval map, CSV parser, duplicate/revision guards, price conflict rejection and rolling percentile. Requires matching PIT membership history; domain-specific and not a general batch runner. |
| `lib/market-score/sp500-pit-universe-r1.mjs` | `118ec6f6d25dafb90651c03b023ebbc4e0a0662f` | S&P500 official change history parser/reconstructor. Normalizes dates/ticker aliases, constrains archive links to press.spglobal.com, parses membership events, reconciles current members and reverses additions/deletions to reconstruct target-date membership. Research/lineage input, not a data collector itself. |
| `lib/noncritical-startup.mjs` | `fdee882f5bcc05240ccb49da1c4bfdd643abd7ca` | UI startup scheduling helper. Waits for document load then requestIdleCallback (3s timeout) or cancellable setTimeout fallback; returns cleanup cancelling listener/timer. No data access or external side effect by itself. |
| `lib/outbreak-change.mjs` | `a09ac3b90783d390df0a4a797390543ce91b7b13` | Pure display delta helper. Null/nonfinite inputs return null; compares one-decimal displayed values and returns absolute amount/text plus direction. Presentation-only utility. |

## Tests and integration links

- Growth R2 seed: `tests/market-score-growth-r2-production-r1.test.mjs` — imports seed and declared hash; checks stored seed-backed domain, exact 24 features, deterministic snapshot and stale gating. Source file’s generated dataset is data, not executable behavior.
- Legacy inflation: `tests/economic12-inflation-original4-r35.test.mjs` — exact four-factor reconstruction, aggregate mismatch fail-closed, later/missing observation exclusion, zero-valid handling, independent Inflation R2 lineage and current-vintage history limits.
- Inflation R3: `tests/market-shadow-r1.test.mjs` — direct 2% target distance, momentum formula, fixed weights, SHADOW_ONLY and no production formula change.
- Sector public: `tests/sector-fear-greed-r3-public.test.mjs` — 11 sectors × 252 history, reject partial history, stored reader rejects stale observation and does not fetch providers.
- Sector rolling: `tests/sector-fear-greed-r3-rolling.test.mjs` — approved five-axis weights and 756 reference, rolling 252 source accepted by unchanged public transform, storage/provider boundary, collector request/cache bounds.
- S&P500 PIT universe: `tests/breadth-r7-pit-universe.test.mjs` — date/ticker normalization, official archive link filtering, release parsing, reverse-event PIT reconstruction, research-only/no-publish boundary and archive pagination.
- Noncritical startup: `tests/noncritical-startup.test.mjs` — load/idle timing, fallback timer and cleanup cancellation.
- Outbreak change: `tests/outbreak-change.test.mjs` — one-decimal boundary consistency, null/nonfinite rejection and React card labels/ARIA/arrow rendering.
- 8 related test files statically inspected. tests executed 0.

## Reuse candidates and explicit limits

- Generalizable patterns: strict source-domain allowlist before archive parsing; normalized date/ticker identity; source-record uniqueness and immutable source hash fields; explicit availability time separate from observation period; exact-history cardinality and cross-sector date alignment; fail-closed aggregate comparison; fixed/no-reweight composition; UI idle scheduling with cancellable cleanup; null-safe display calculation.
- Domain-bound assets: G010–G062 feature catalog and PIT seed; inflation series/weights/legacy methodology; sector GICS and ETF symbols, axes, rolling windows and historical reference count; S&P Global event syntax and ticker aliases. Do not promote these domain constants or whole pipelines into a shared general executable skill.
- Growth seed's `pitEligible` and source hash field shapes are recorded in the file; this static inspection does not prove upstream PIT provenance, independent source hash recomputation, full seed-to-D1 persistence, freshness or operational availability. Seed is generated data-only, and its ~797KB size warrants handling via the existing pinned asset path rather than chat-prompt copying.
- Legacy inflation history explicitly uses CURRENT_VINTAGE_ONLY; do not relabel as historical PIT. The R3 model is SHADOW_ONLY and requires complete inputs. These are distinct methods and must not be conflated.
- Sector public builder accepts only enumerated source statuses and requires all 11 sectors to provide exactly 252 aligned rows. Rolling builder requires PIT sector history and 252 observations; CSV membership intervals are checked for overlapping active intervals during PIT projection. A successful public projection alone is not evidence of provider freshness or production authorization.
- S&P PIT reconstruction reverses official addition/deletion events against a current universe. Its validity depends on completeness/effective dates and correctness of parsed official event history; ticker aliases are local mapping policy. No archive request or live membership validation performed.
- Noncritical startup is a narrow lifecycle helper; it does not itself define analytics consent or analytics payload policy. Outbreak change is strictly presentational and must not be used for raw precision calculations.
- No code promoted to global executable skill. No runtime/test execution, lint/build, network/provider fetch, DB/D1, PC, score, publication, workflow, schedule or production/config change.

## Cumulative inventory

| Metric | Batch293 | Batch294 |
|---|---:|---:|
| Product unique paths | 1,019 | 1,027 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,311 | 1,319 |
| MJS unique paths | 1,295 | 1,303 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 37.16% | 37.36% |
| Remaining MJS | 2,190 | 2,182 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next batch: Batch295 — next eight unregistered Product MJS assets, pinned-tree and double-fetch SHA validation, static test/integration review, then update all three ledgers and issue receipt.
- Evidence scope: pinned GitHub source tree static inspection only. Runtime/test pass, source provenance, PIT accuracy, public freshness, security audit or Production suitability are not claimed.
