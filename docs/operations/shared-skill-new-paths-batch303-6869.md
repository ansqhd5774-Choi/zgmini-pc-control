# Batch303 — Product MJS 정적 조사 및 인벤토리 갱신

- 작업 이슈: #6869
- 전용 브랜치: codex/shared-skill-library-20261212
- Product 저장소 pinned commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022
- Product tree SHA: 584c3aec41edb91ca0b3a51c467fcddc9efa9022 (recursive tree, not truncated)
- 신규 Product MJS 8개, exact-path duplicate 0. All source files were fetched twice at the pinned commit; source Blob SHA and tree SHA match 8/8.

## 조사 대상

| Path | Blob SHA | 정적 분류 / 핵심 계약 |
|---|---|---|
| scripts/iran-progress/published-news-score-input-r1.mjs | d3a550bdf49825140bff6d9fbdb8beaccc34fb03 | Reads the same public R41/R1 news APIs used by the UI; R41 preferred only when READY, 7 sources, valid count/version/displayDays, else validated R1 snapshot. Maps published article metadata to R5 score candidates, reuses original title classifier/duplicate/backlog gate, and creates snapshot-hash provenance. Network GET plus local store/checkpoint writes when sync apply is invoked; no collection/translation/news publishing. |
| scripts/iran-progress/published-news-watch-r1.mjs | 81caf05678400547a45948e7a9dc688b7cd7634d | PC-only public-news snapshot change detector. If hash changes, runs existing R5 wrapper and accepts outcome only when score publication and news-input sync readbacks are verified. Persists state/health files; continuous loop with exponential backoff, SIGTERM/SIGINT stop handlers. Executes scoring/publication wrapper; not a passive monitor. |
| scripts/iran-progress/published-updates-r1.mjs | 686cd22cc33e299a157351582178acd0ce3c652e | Read/attach immutable R5 publication-history records from local store; append only after D1 result VERIFIED/UNCHANGED and matching body hash. Writes existing publication ledger through store.publication; no table creation/pruning. |
| scripts/iran-progress/qatar-observation-input-r14.mjs | 0cdc2520c7c4ffe5b18a9f11b3410a38d645e732 | Fixed historical Qatar mediator assertion adapter. Requires exact source URL/class/date/axis/excerpt/hash/sourceId and explicitly keeps mutualEndAgreementVerified, implementationVerified and currentStateVerified false. Emits a historical D-stage mediator-contact input; not a current-state or ceasefire verifier. |
| scripts/iran-progress/reality-audit-r4.mjs | 47acef2738c058e052e64279fe023fb08682e698 | Local SQLite read-only audit of R3 queue/checkpoints, AI decisions, verified input coverage and event revisions. No provider/Ollama/DB writes; outputs aggregate counts/coverage gaps, not real-world conflict assessment. Requires protected local DB access when invoked. |
| scripts/iran-progress/reality-event-window-r4.mjs | 7660afedd299d11624d51ba4ddaff15517e3aa97 | Read-only aggregate of latest event revisions as-of timestamp; selected axis/status/date/severity and four verification flags only. Counts recent/previous 7-day windows, pending/retracted/invalid/missing event dates. Explicitly `completeCoverageProven=false`; zero events do not prove peace. |
| scripts/iran-progress/reference-flow-r2.mjs | 2707377ac4d58882767eeccb3093c45ddb190517 | Historical R2 read-only replay from existing SQLite source receipts, validates immutable hash IDs, latest per URL, reclassifies with R2 model, compares to R1 checkpoint and writes a separate output JSON. Opens DatabaseSync readOnly; no store/checkpoint/publication/production write; `productionReady:false`. |
| scripts/iran-progress/reference-flow.mjs | 67f15d469330ff971b8a94a96f3d2a5ed9590123 | Legacy R1 operational calculation/publication coordinator. Requires PASS AI evaluation and fresh MOFA/GOV.UK or news storage, reads decisions/receipts, combines reviewed and stored signals, acquires/releases SQLite lease; `--preview` writes local checkpoint, `--publish` writes D1 R1 key and local checkpoints. Side-effectful. |

## 핵심 동작·권한 분석

- Published-news input uses public display payload only; it never consumes private candidate cache, translates, or infers from impact labels. Public metadata is mapped back to source IDs and canonical URLs, then original-title event classification is applied. Intake timestamp is explicitly not a freshness proof. The checkpoint remains unchanged for empty/invalid API inputs.
- R41 endpoint preference requires READY, exactly seven sources, matching itemCount and displayDays=14; otherwise R1 snapshot contract is required. R41 metadata source set/URL canonicalization and item URL SHA are revalidated before planning. `applyPublishedNewsInput` uses a local SQLite transaction and writes source/provenance/checkpoint records only when `dryRun:false`.
- Published news watcher is event-driven by public snapshot hash but not a passive file observer. On changed hash it invokes the R5 wrapper, accepts only score/D1/API and news-input synchronization success, writes state/health JSON, and retries with bounded exponential backoff. A running watcher can cause score recalculation and public D1/score-arrow publication; schedule/service activation requires separate authorization.
- `published-updates-r1` records only body-hash-matched verified D1 publications in the immutable local publication ledger. Its read method does not rewrite old records; no pruning. This ties the chart history to verified as-published data, not historical backcast or independently observed real-world timing.
- Qatar R14 is an exact, narrow historical assertion. It validates a pre-existing immutable mediator evidence receipt and records that talks were ongoing on 2026-10-06. It expressly does not prove agreement, implementation, current state or post-date continuation. No broader diplomatic claim should be inferred.
- R4 reality audit runs read-only SQLite with zero provider/Ollama/write flags, but still exposes protected local DB metadata and therefore requires explicit authorization to run on a user's PC. It reports queue counts and verified-input coverage gaps; no score calculation or coverage attestation is performed.
- R4 event window queries latest revision as-of a supplied instant and counts only rows with explicit occurrence/actor/connection/severity verification flags. It states incomplete coverage and rejects use of zero counts as proof no events occurred. This is a DB aggregation primitive, not a comprehensive incident feed.
- R2 replay uses DatabaseSync readOnly and only writes the report to a separate output file. It compares current R2 replay with an R1 baseline and leaves `productionReady:false`, with remaining gates. It does not fetch news, claim a complete historical event universe or write D1.
- Legacy R1 reference-flow script is not equivalent to R2 read-only replay: it opens operational store, claims a lease, may preview-write checkpoints, and publish mode writes D1 plus local result checkpoints. It requires a passing model evaluation and current collection receipts. Do not call it read-only.
- No local PC/database, watcher, API fetch, D1, score calculation, credentials, Ollama, schedule or publication was accessed or executed.

## 테스트·문서 연결

- Published news scoring input: tests/iran-published-news-score-input-r1.test.mjs — R41/R1 endpoint selection, published-only admission, duplicate/old backlog gates, dry-run vs transactional apply, failure preservation and R5 freshness isolation.
- Watcher: tests/iran-published-news-watch-r1.test.mjs — changed/unchanged snapshot hash, verified scoring/publication response, no handled marker on failure and retry behavior.
- Published updates: tests/iran-intraday-history-r1.test.mjs — D1-readback hash prerequisite, immutable append/read/attach and history window.
- Qatar R14: tests/iran-progress-qatar-input-r14.test.mjs and tests/iran-progress-facts-r15.test.mjs — exact fixed receipt and historical-only/current-state-false assertions.
- Reality audit: tests/iran-r4-readonly-audit.test.mjs — queue vs matched rule counts, AI decisions, coverage gaps and local read-only audit contract.
- Event window: imported by reality audit R4 test and described in docs/IRAN_R4_REALITY_ANCHOR_SHADOW.md. No independent dedicated event-window test file found in targeted search.
- R2 replay: tests/iran-reference-flow-r2.test.mjs — receipt hashes, historical replay, R1 comparison, remaining-gates and productionReady false.
- R1 flow: tests/iran-reference-public.test.mjs — stored flow calculation/public contract and public view path.
- Eight related test/doc paths were mapped; test bodies inspected selectively. Tests executed 0.

## 공통 스킬 재사용 후보 및 분류

- Generalizable patterns: same-public-source selection with strict fallback, snapshot hash as change trigger, only-verified-action checkpoint advancement, immutable publication history keyed by verified body hash, fixed-evidence historical assertion, read-only as-of SQL aggregation, immutable receipt replay, explicit productionReady=false and remaining-gates output.
- Domain-specific: R41/R1 endpoint schemas, Iran event classifier and score inputs, Qatar 2026-10-06 assertion, R4 axis/severity/verification fields, R1/R2/R5 D1 keys and PC SQLite checkpoints.
- `published-news-watch-r1` and `reference-flow.mjs` are privileged active coordinators, not generic helpers. `reality-audit-r4` needs protected PC DB access even when read-only. `reference-flow-r2` is a safer isolated replay but still requires a specific database path and writes a report file.
- `published-updates-r1` is small and reusable only within a verified publication contract. Qatar adapter is intentionally one factual receipt, not an expandable general assertion engine.
- No global executable skill promoted. No runtime/test/build, DB access, public API, D1, PC, schedule, model, score, publication or production action.

## 누적 인벤토리
| 지표 | Batch302 | Batch303 |
|---|---:|---:|
| Product unique paths | 1,091 | 1,099 |
| Controller unique paths | 292 | 292 |
| Total unique paths | 1,383 | 1,391 |
| MJS unique paths | 1,367 | 1,375 |
| Non-MJS unique paths | 16 | 16 |
| MJS denominator | 3,485 | 3,485 |
| Completion | 39.23% | 39.46% |
| Remaining MJS | 2,118 | 2,110 |

- Duplicate register: 83 paths / 98 additional occurrences (unchanged).
- Next: Batch304 — next eight unregistered Product MJS; verify source pin and blob hashes, classify local DB/network/publication side effects, map tests and update all ledgers plus #6869 receipt.
- Evidence scope: pinned GitHub source tree static inspection only. No active watcher, local DB state, current news, Qatar current-state verification, D1 publication, operational schedule or Production readiness verified.