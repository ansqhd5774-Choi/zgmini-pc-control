# Batch298 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: ddf902ad35713fd876843f0aacd2e61fb542e91d (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0.
- 각 source file을 같은 pinned commit에서 2회 조회. Source Blob SHA 일치 8/8, pinned tree Blob SHA 일치 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 정적 계약 |
|---|---|---|
| scripts/consumption-r4-saved-audit.mjs | 792df3b9867f01cd69ccf988e1f29bce1b12f29f | PC home의 저장 PCEC96 JSON을 읽어 Consumption R4 계산 후 요약·추세·지표를 stdout으로 출력. providerRequests/remoteWrites=0 표시. Local PC filesystem read가 필요하고 output은 개인 저장 데이터 요약이므로 범용 스킬이 아니라 운영 진단 스크립트. |
| scripts/consumption-r5-saved-audit.mjs | 03cd5b0ae5c101a07b6e39b349fa3cfbb838ef2c | local core.sqlite의 consumption-r5-pending을 operational store로 조회해 R5 계산·지표·추세 출력. employmentRatio/realPayroll 표본과 고정 2026-10-10 이후 availableDate를 추가 출력. DB close는 finally에서 보장. DB read는 수행 시점에만 발생하며 이 배치에서는 실행하지 않음. |
| scripts/earnings-ui-chart-gate.mjs | 0fb806c75df68e653401f0c6fc8a6cc4f3c7d8b6 | Browser DOM에서 earnings chart X축 tick labels를 화면 표시 상태/크기 기준 수집하고 API trend의 unique YYYY/MM 월 목록과 비교. API 미수집/label 미수집은 AUTOMATION_BLOCKED, 중복·불일치는 FAIL. Y축은 수집하지 않음. |
| scripts/indexnow-notify.mjs | 8fdfe77eb728d756fd6d9e0843d18a82b14223f5 | GitHub commit diff→sitemap affected URL 매핑, Cloudflare check-run 성공 대기, IndexNow 키 live 확인 후 api.indexnow.org/indexnow로 POST 제출. GitHub GET, 사이트 verify GET, 외부 IndexNow POST 및 최대 10분 polling 포함. 명백한 publish/notification side effect. 이번 조사에서 실행하지 않음. |
| scripts/iran-progress/ai.mjs | bec35893c53eb51790bef4d61afce684ec1bd996 | Ollama structured-output candidate extractor. prompt는 source를 untrusted evidence로 취급하고 quote verbatim/unknown date null을 요구. 20개 이하, 원문 substring exact match, schema strict validation 후 PENDING_REVIEW/verified=false 반환. Local Ollama 127.0.0.1:11434에 POST할 수 있음. 실행하지 않음. |
| scripts/iran-progress/audit-daily-shadow-r5.mjs | 5b0919bd7da4a2da162d324941b110900fd317f7 | Existing PC SQLite evidence를 readOnly DatabaseSync, query_only=ON으로 R5 shadow replay. R3 checkpoints/source receipts 분석 및 numeric summary 반환; publisher/dbWrite/providerCalls disabled. CLI는 지정 경로의 iran.sqlite를 읽음. 명시적 read-only라 해도 개인정보·보호 DB 접근이므로 승인된 읽기 작업 없이 실행하지 않음. |
| scripts/iran-progress/candidate-batch.mjs | 8983e4dd2ee64e6643e3f177b60d4b7590eb61d5 | SQLite discovery_candidates에서 최대 20개씩 선택하고 Ollama candidate interpretation을 decisions/checkpoints에 저장, candidate 상태를 REVIEW_PENDING/INTERPRETED로 바꿈. durable cursor, failure isolation/resume, CANDIDATE_ONLY/NOT_PERFORMED fact verification contract. 실행 시 local DB writes 및 model network 요청. 실행하지 않음. |
| scripts/iran-progress/continuous-news-r2.mjs | 9d49f99e623f524e252af74f514efe2819ff984b | Tasnim/GOV.UK/IAEA RSS/Atom 또는 HTML bounded fetch, 13일 창 후보 큐, persisted source receipts 재분류, R2 classifier, SQLite sources/decisions/checkpoints writes. Provider/news requests and local DB mutations; event remains single-source report. 실행하지 않음. |

## 세부 검토 / 위험 및 재사용 경계

- Consumption R4/R5 saved audits는 계산 함수 재사용을 위한 thin operational scripts이나, local PC path/SQLite read 및 potentially identifying source rows/score output을 노출할 수 있다. General skill로 승격하지 않는다. R4 test validates saved data/network-free compute and no silent reweight. R5 test validates 13 indicators/weights, release-date as-of cutoff, minimum coverage, and partial withholding; domain methodology remains specific.
- R4 saved audit reads JSON from ZGMINI_PC_HOME or user home. R5 saved audit opens user's local core.sqlite and reads consumption-r5-pending; it does not write, but this batch did not inspect any actual PC file/database.
- Earnings chart gate uses getComputedStyle/getBoundingClientRect and the Recharts X-axis sibling-label layer. Distinguishes blocked instrumentation from real UI data mismatch; it checks visible text labels against stored trend labels, not the chart's data values or user-visible correctness in all viewports.
- IndexNow notification is high-side-effect: it waits for Cloudflare CI and then POSTs affected URLs to a third-party indexing service. Changed-file mapping uses explicit shared-route expansion and sitemap origin filtering; workflow is main push only. A successful IndexNow response is not a guarantee a search engine indexed URLs. Never execute without an explicit authorized notification request.
- AI candidate extractor explicitly cannot verify facts, score events or declare peace. Exact quote substring guard and schema prevent invented direct quotes, but model still proposes candidate text; candidates stay pending and unverified. Source input must remain untrusted.
- R5 daily shadow audit runs SQLite in read-only mode and query_only=ON, returns only numeric metadata/history, and prohibits D1/provider/publication. It still reads a named local operational database when invoked; no local path was accessed here.
- Candidate batch advances a durable cursor after each attempted item, reuses matching persisted decision on retry, keeps failed records DISCOVERED, limits each pass to 20 and records factVerification=NOT_PERFORMED. It does write candidate decisions/checkpoints and sends Ollama request unless modelDigest unavailable. Candidate output is not event verification.
- Continuous R2 news collector fetches four feed sources and may additionally fetch Tasnim article pages; stores metadata/decision/queue/checkpoints in SQLite. Source receipt hash integrity and classifier re-evaluation are checked, published date preferred over updated date, trusted source URLs required, stale correction should not masquerade as newly published event. Still single-source report, not independent incident proof or operational public score authorization.
- No source file changed and no global executable skill promoted. Operational scripts, DB audits, network collectors and external notification remain purpose-bound.

## Test linkage

- Consumption R4: tests/consumption-r4.test.mjs — zero/2%/decline/saturation arithmetic, no data gaps/duplicates/zero reweighting, local collection/store readback/network-free compute and legacy R3 rows preserved.
- Consumption R5: tests/consumption-r5.test.mjs — fixed weights and midpoint percentile, 13 observations, missing inputs withheld, release availability cutoff, future append invariance, partial reference coverage and card representatives.
- Earnings chart gate: tests/earnings-ui-chart-gate.test.mjs — six observations may represent five unique months, no DOM labels blocks automation, duplicate/missing labels fail, selector reads X-axis labels only.
- IndexNow: tests/indexnow-r1.test.mjs — sitemap origin/36 URLs, route-to-affected URL mapping, shared surfaces, root key contract and main-only workflow.
- AI candidate batch: tests/iran-progress-candidate-batch.test.mjs — 50 items in 20+20+10, failed item does not starve others, cursor resume, no-model queue preservation and unverified candidate status.
- R5 shadow audit: tests/iran-r5-daily-anchored-shadow.test.mjs — daily anchor, adverse-event veto, KST discovery timing, casualty revisions and DB read-only audit receipt handling.
- Continuous news R2: tests/iran-continuous-news-r2.test.mjs — RSS/Atom date and trusted URL parsing, correction reclassification, discovery failure preserves prior signals, checksum integrity and bounded backlog resume.
- Seven related test files were statically inspected. Tests executed 0.

## Reuse classification

- Generalizable pattern candidates: evidence-vs-claim separation, exact quoted evidence validation, durable bounded-batch cursor/retry, read-only SQLite connection contract, explicit automation-blocked versus failed distinction, visible DOM labels versus API data comparison, explicit affected-URL mapping.
- Domain-specific: Consumption R4/R5 data IDs/weights/PC storage layout, earnings Recharts selectors, IndexNow key/site/sitemap/workflow, Iran source allowlist/classifier/event schema/score shadow methodology. No wholesale shared-skill promotion.
- Side effects requiring separate authorization: IndexNow POST; Ollama POST; candidate batch SQLite writes; continuous-news provider GET + SQLite writes. Read-only audit scripts still require permission to inspect protected local database/files.
- Runtime/test/build/network/provider/Ollama/IndexNow/PC SQLite/D1/score/publication/workflow/schedule/production operation: none.

## Cumulative inventory
| Metric | Batch297 | Batch298 |
|---|---:|---:|
| Product unique paths | 1,051 | 1,059 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,343 | 1,351 |
| MJS unique paths | 1,327 | 1,335 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 38.08% | 38.31% |
| Remaining MJS | 2,158 | 2,150 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch299 — next eight unregistered Product MJS, SHA double-fetch/pinned tree, static security/side-effect/test mapping, update all ledgers and #6869 issue receipt.
- Evidence scope: pinned GitHub source tree static inspection only. No runtime/test pass, no local PC data read, no IndexNow/Ollama/provider call, no DB mutation, no publication or deployment claim.