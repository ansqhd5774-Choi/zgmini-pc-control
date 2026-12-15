# Batch301 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: ddf902ad35713fd876843f0aacd2e61fb542e91d (recursive, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0. Source double-fetch SHA and pinned tree SHA match 8/8.

## 조사 대상

| Path | Blob SHA | 분류 / 핵심 계약 |
|---|---|---|
| scripts/iran-progress/news-display-publication-r1.mjs | 2242ad17288e31b1a87589299e11b5029ff63fb8 | 단일 display snapshot key 게시기. 유효 payload 및 기존 저장값 검사, 최신 원격 데이터 보존, D1 UPSERT 후 authoritative readback. 불명확한 write error는 재시도 없이 readback 판정. D1 mutation 가능, 호출 안 함. |
| scripts/iran-progress/news-display-publish-once-r4.mjs | b498536738ead9c85e6d178aae785c6ed2cd51e7 | 단일 GOV.UK 뉴스의 first-run 게시기. PC cache에서 정확히 1개 사전 승인 기사·필드 매칭, D1 target key가 비어 있는지 read-only preflight 후 별도 approval env에서 한 번만 publish. R3/R5 score, PC cache, scheduler 변경하지 않음. |
| scripts/iran-progress/news-display-r1.mjs | c0aad9ec320cbdce1b66c5a40c4988ee7ae8a7c1 | display-only cache mapping/retention/public snapshot. GOV.UK OGL receipt 또는 publisher별 source-rights validator 통과가 필요. URL 기반 SHA ID, KST 30일 보존, 중복 병합, 공용 14일 snapshot 변환. |
| scripts/iran-progress/news-display-source-registry-r26.mjs | e6535c2622be89259583388fb375e84cd042cc12 | 별도 Private Display R26 feed registry: Tasnim, GOV.UK, Guardian, DW, BBC, Al Jazeera, UN 총 7개. IAEA의 비신뢰 discovery 경로는 display schedule에서 제외, scoring R3 feed registry와 분리. 데이터/설정 모듈이지 실행 skill 아님. |
| scripts/iran-progress/news-metadata-d1-once-r42.mjs | 2723cee410a31034820be1568ec600b1f6316d0d | 39개 고정 R41 metadata manifest 검증, R1 snapshot identity 사전 확인, 전용 metadata table/index DDL, R41 bounded UPSERT/readback, R1 변동 여부 재확인, public API readback. `--preflight`는 read-only, `--apply-approved`는 explicit env gate가 있는 일회성 D1 write. 오류 후 자동 재시도 금지. |
| scripts/iran-progress/news-metadata-stage-r41.mjs | 44ea4ca52117c6dfe1276dedb0754bf5cf6087d2 | R40 full-audit evidence에서 R41 metadata rows 준비. all-seven source evidence, candidate count, time validity, body+two-stage keyword proof, URL SHA, uniqueness 검증. `stageIranNewsMetadataR41`는 max 250, batch size max 20, checked_at monotonic upsert, 각 chunk readback. Staging 단계가 실제 D1 write 가능. |
| scripts/iran-progress/news-r26-ollama-drafts-r1.mjs | 6d0ac94c83ece02e5c70fce897dc2c1f1428bceb | Private Korean editorial draft generator. Evidence-to-review-queue exact URL/source/title/date match; local Ollama POST, strict JSON schema, verbatim support quotes, no new numerals, 1–3 Korean summary sentences. Private new file only; output remains PENDING_EDITORIAL_AND_RIGHTS_REVIEW, rightsVerified=false, displayEligible=false. |
| scripts/iran-progress/news-r26-source-evidence-r1.mjs | 6fdcc4bfaa2383ae3825cef01098509d25407ac8 | R26 private article-body evidence fetch. Direct fetch only GOV.UK/Tasnim, exact HTTPS host/path, redirect=error, max 1.2MB, publisher body/title/date exact match, strip scripts/navigation, require 120–18,000 chars. Then private Ollama draft; no queue/cache mutation, no rights promotion or public write. |

## 위험·권한·데이터 격리 검토

- Display publisher uses fixed display snapshot key and monotonic time behavior. It reads before and after D1 request; newer remote snapshot wins, same JSON is a no-op, and ambiguous transport failure is resolved by readback rather than blind replay. It is still a remote D1 write when invoked.
- R4 one-shot publisher is not a recurring writer. It requires exact reviewed item values and absence of an existing target R1 display key; it refuses an existing key. CLI publish additionally requires `ZG_IRAN_NEWS_R4_APPROVED=YES`, verified PC directory and configured Writer credential. No PC path or credential checked.
- Display mapper is security-sensitive: `rightsVerified` alone does not suffice for non-GOV.UK publishers; `validSourceRightsNews` enforces per-source rights/attribution. GOV.UK requires exact OGL v3 source/policy receipt. Retention removes expired entries only from the separate display cache and does not delete R3/R5 immutable event records.
- R26 registry is display-only. It explicitly excludes two IAEA feeds retired from scheduled display collection. That does not remove them from the R3 scoring registry. Do not merge display and scoring feed allowlists.
- R42 manifest is fixed at exactly 39 URL-hash identified records and expected source set. It requires an existing R1 snapshot as identity anchor, validates migration SQL contains only the named table/index, writes a separate R41 metadata table, then confirms R1 is unchanged and checks public API readiness. DDL/upsert may be partially committed; failure requires manual read-only triage, not automatic retry. `tests/iran-news-d1-once-r42.archived.mjs` is explicitly archived, not a current CI test.
- R41 row preparation rejects incomplete/partial source audit, requires all seven named sources and verified article-body/two-stage-keyword metadata. Stager writes up to 250 rows in batches of at most 20, then checks every row. It preserves the R1 snapshot and never writes body, summary, impact or score values. It remains a D1 mutation, not merely a local staging operation.
- R26 Ollama draft path reads private review queue and article body evidence, checks exact identity and quote substrings, restricts generated numbers to source material, and saves only a new private file with mode 0600. Model output is editorial draft only; quotes remain private review evidence and are not authorized for publication. Ollama endpoint is localhost but the request transmits the full article body to the local model runtime.
- Source-evidence fetch restricts direct requests to GOV.UK/Tasnim and rejects redirects. Other publishers require separate evidence. HTML extraction attempts to exclude navigation/script/style/sidebar content but is source-specific; successful parsing is not proof of publisher rights or complete article capture.
- No local PC/cache/SQLite path, model, network feed, D1, public API, scheduled task or credential was accessed. No files or operating code were modified in Product repo. No runtime/test execution and no global executable skill promoted.

## 테스트 및 문서 연결

- Display publication + display cache: tests/iran-news-display-r1.test.mjs — KST boundaries, rights validation, expiry/dedupe, preview and atomic cache behavior, publication readback.
- R4 first publication: tests/iran-news-display-r4.test.mjs — exact one-item PC cache preflight, target-key absence, one D1 write, exact readback, second publish refused.
- R42 one-time D1: tests/iran-news-d1-once-r42.archived.mjs — 39-row manifest, read-only preflight, two DDL statements, 39 metadata rows, unchanged R1 snapshot and public API readiness distinction. Archived test, not current CI assurance.
- R41 metadata stage: tests/iran-news-metadata-r41.archived.mjs — exactly 39 verified rows, two batches, monotonic checked_at, table isolation from R1 snapshot, off-topic filter without deleting rows. Archived test.
- R26 Ollama draft/source evidence: matching dedicated test filenames were not found in targeted search. Source path is wired from R26 evidence collection/draft CLI and docs; this is an identified test coverage gap, not assumed tested.
- Related docs reviewed: docs/OUTBREAK_IRAN_NEWS_IMPLEMENTATION_PLAN_R1.md, docs/OUTBREAK_IRAN_NEWS_SOURCE_RIGHTS_R1.md, docs/IRAN_NEWS_COLLECT_PUBLISH_R46.md and news-analysis publication docs.
- Four test files and four documentation references inspected; tests executed 0.

## 재사용 후보 및 분류

- Generalizable candidates: monotonic D1 snapshot upsert/readback, immutable record ID from canonical source URL, bounded batch writes/readback, explicit preview-vs-apply-vs-publish command modes, per-publisher rights validation, strict private draft evidence matching, exact host/redirect/size limits.
- Domain-bound: Iran display schema/key, GOV.UK OGL and publisher rights registry, R41 metadata table + seven-source set, fixed 39-row R42 manifest and CORE D1, R26 source list / body selectors / Ollama prompt.
- D1 writers and Ollama article drafting are side-effectful despite isolated key/private file boundaries. Require separate operator approval and evidence review; do not promote wholesale as general shared skills.
- No global skill created or copied. Batch is inventory/static analysis only.

## 누적 인벤토리
| 지표 | Batch300 | Batch301 |
|---|---:|---:|
| Product unique paths | 1,075 | 1,083 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,367 | 1,375 |
| MJS unique paths | 1,351 | 1,359 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 38.77% | 39.00% |
| Remaining MJS | 2,134 | 2,126 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch302 — next eight unregistered Product MJS, fixed tree + double-fetch SHA, classify D1/local/LLM side effects, map tests, update all ledgers and #6869 receipt.
- Evidence scope: pinned GitHub source tree static inspection only. No D1 state, licence, model installation, PC cache, task schedule, live API or public display verified.