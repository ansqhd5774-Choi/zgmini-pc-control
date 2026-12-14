# #7109 계획·진행 원장

기준: 2026-12-14 KST. 저장소 `ansqhd5774-Choi/zgmini-pc-control`, 작업 브랜치 `codex/7109-survey-index-checkpoint-20261213`. 독립 구현 PR은 #7129이며 base는 #6869 작업 브랜치 `codex/shared-skill-library-20261212`다. #7109 PR은 같은 head를 `main`에 직접 비교해 상위 #6869 변경을 함께 노출하는 중복·잘못된 base의 초안이다.

## 진행 단계

- [x] 25%: 관련 이슈·지침·기존 색인 및 복구 코드 후보 조사.
- [x] 30%: 독립 작업 브랜치와 구현 PR 등록, 계획 원장 작성.
- [x] 45%: B75 기준 색인 및 B76–164 원장 메타데이터 대조.
- [x] 55%: 순수 Node 핵심 모듈과 14개 회귀 테스트 구현.
- [x] 70%: GitHub Contents API 어댑터 구현. 저장 전 SHA-CAS, 충돌 감지, write 응답 유실 readback 복구, 저장 후 정확한 원격 readback.
- [x] 80%: 핵심 14개 + I/O 어댑터 14개, 총 28개 테스트를 source regression 체인에 편입.
- [x] 90%: 실제 격리 경로 Contents API create/update/readback 및 stale SHA 409 거부 확인.
- [x] 100%: crash-window 회귀 CI, 재사용 계약 문서, 자산 정합성, 85개 lineage 증거 및 최신 HEAD CI를 확정.

현재 독립 개발 진행률: **100% (구현·기능 검증 및 #6869 브랜치 통합 완료)**. #6869 원 프로젝트의 조사 누적률과 별도 관리한다.

## 2026-12-14 원격 자산 정합성 및 계보

- 고정 기준 #6869 HEAD: `3262f9ebe63954e564b560acb3ac51433e5987b2`.
- B75 기준: Controller 204 + Product 124 = **328 경로**.
- B76–164 통합 색인: 자산 버전 183, VERIFIED 183 / UNKNOWN 0.
- 신규 고유 경로: Controller 88 + Product 94 = **182**. 누적 고유 경로 510.
- reconciliation=RECONCILED, unreconciledReportedDelta=0.
- ledger manifest 85 / completed 85, nextSequence=85, nextLedger=null, status=COMPLETE. known-zero batches 81, 83, 89, 98은 별도 표시.
- 85개 completed record의 parentHeadSha를 feature branch 커밋 이력과 대조: **85/85 존재, 누락 0, batch 순서 역행 0, 중복 SHA 0**.
- 최종 index SHA `88bf0d514330f701bf518785629468a825225d48`는 마지막 ledger 단계 SHA `f5faef99850f115506e0d7ec24c676dfcb0fae21`와 별도 finalization으로 연결된다. B164 처리 완료 commit `6549d56ca3f17a03457b2ce591ed14934f7af624`, unique-path reconciliation commit `7a9efb9df7fa5497302f4a12cd5f15782e29bfe6`, checkpoint binding commit `59e9c08334ef978bce57b8639f5b3ae8b099167e`. 각 batch 완료 당시 SHA는 변경하지 않고 checkpoint의 `indexFinalization`에 별도 기록했다.
- 최종 통합 색인 파일 blob SHA와 checkpoint 최상위 indexBlobSha 일치.

## 구현 및 검증

- 핵심: `controller/survey-index-checkpoint.mjs` — 저장소+경로+blob SHA 식별, immutable version merge, provenance/evidence occurrence, UNKNOWN 분류, ordered checkpoint/resume/CAS.
- I/O: `controller/survey-index-github-io.mjs` — injected Contents API ports, pre-read SHA-CAS, no-op replay, collision refusal, lost-write 응답 복구, post-write exact content/blob readback.
- 테스트: `tests/survey-index-checkpoint.test.mjs` **14건** + `tests/survey-index-github-io.test.mjs` **14건**. `tests/source-ci-contract.test.mjs`에서 import되며 regression test contract 13개 파일에 포함된다.
- crash-window 결함 수정: exact payload가 이미 저장된 경우에도 readHead로 실제 branch HEAD를 회수한다. readHead 누락·실패·오염은 fail-closed. 재실행은 불필요한 재쓰기 없이 checkpoint parent를 복구한다.
- 새 회귀는 stale SHA exact replay checkpoint 전진, unchanged ledger-only replay, missing readHead 차단을 포함한다.
- 실제 Contents API smoke: 격리 파일 `docs/operations/survey-index-checkpoint-live-smoke-7109.json`. create commit `0daa71a22f9297bca32b3fa18e628a7bcb3b8e68`, conditional update commit `9ace85153d225791ab769a30125433410b617be0`. create→update→exact readback 성공, 과거 SHA 업데이트는 409 CONFLICT로 거부. 두 commit은 smoke 파일 하나만 변경했다. 운영 색인·원장 원본은 smoke 대상으로 사용하지 않았다.
- 실제 네트워크 단절을 강제해 GitHub write 응답 유실을 만들지는 않았다. 해당 경계는 단 한 번의 write 후 exact readback 및 branch-head 확인을 수행하는 결정적 fake-port 회귀로 검증했다.
- 재사용 계약: `docs/operations/7109-survey-index-checkpoint-reuse.md`. 재개 순서, exact replay, CAS conflict, checkpoint 전진, 자동 호출 보장 한계 및 #6869 재사용 경계를 기술한다.

## 최신 CI — 현재 코드 HEAD 고정 증거

- 검증 HEAD: `5b65b738097699128c1dd8e49270c5557e84298f`.
- GitHub Actions run **49236530061**, job **151472623698**, workflow `Intake focused regression`, attempt 1: completed / success.
- source regression **909 tests / 904 pass / 5 skipped / 0 fail**. 신규 checkpoint·I/O 테스트 총 28건이 동일 실행에서 통과했으며, crash-window 복구 테스트는 test 849–851에서 확인했다.
- 인접 회귀 suites: 52/52, 258 tests (256 pass / 2 skipped / 0 fail), 245/245, 275/275, 80/80. 모두 실패 0.
- regression artifact: `regression-evidence-49236530061-1`, artifact ID `16726643822`, SHA-256 `da1647a00391bdbfafae53633296d1793bd5e9653120a31c6316e512df21bd7a`. Artifact 내부 summary의 commit 및 run ID가 해당 HEAD/run과 일치하며 contract SHA-256은 `33404b9132218c1b7a90e827775b8e2bf2439abbc360982449eec380224830c3`.
- 이후 문서만 변경한 경우에도 코드·테스트 파일의 불변 digest는 위 증거로 추적한다. 최신 문서 커밋이 새 HEAD가 되면 해당 HEAD의 PR regression 결과를 다시 확인한다.

## PR 계보와 병합 결과

- 정식 구현 PR [#7129](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7129)는 base `codex/shared-skill-library-20261212`, 작업 HEAD `a72b5e8f6a8a1aee47694f642c15de803c82f04d`, 11개 변경 파일로 확정했고, 2026-12-14 squash 병합에 성공했다.
- 통합 commit: `59e876f16dbbadf4772a753c3e46962371f5d45a`. PR 상태 CLOSED / MERGED.
- 중복·잘못된 base PR #7109는 같은 head를 `main`에 직접 비교해 상위 #6869 변경까지 노출한 별도 초안이었다. 정식 경로 #7129로 안내하는 설명을 남기고 CLOSED 처리했다. 브랜치 또는 파일은 삭제하지 않았다.
- 병합 후 #6869 branch에서 계획 원장, 통합 색인, 체크포인트, 공통 CI contract 및 테스트 import를 원격 재조회해 반영 확인했다. 대상 브랜치에서 index blob `88bf0d514330f701bf518785629468a825225d48`, checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`, regression contract blob `6a363f4720f38ff158bbb10ff8a36a72258eb84b`, regression test file blob `de331de66503145eb67dbadce8f1c52bc6543b92`를 확인했다.
- #7129는 squash 방식으로 #6869 브랜치에만 통합했다. main에는 병합하지 않았다.

## 불변 계약 및 잔여 경계

기존 #6869 조사 원장과 B75 색인을 수정·재생성하지 않는다. repository+path+blob SHA로 자산 버전을 식별하고 source commit 및 evidence path/blob SHA 연결을 유지한다. 확인 불가 값은 UNKNOWN으로 둔다. GPT 내부 호출 누락 자동 탐지·자동 재개를 보장하지 않는다. #7057/#7080 Cline 운영 계약과 중복 구현하지 않는다. 운영 Controller·Runner·Workflow·예약 변경 및 신규 전역 Gate를 추가하지 않는다.

## 통합 후 검증 기록

- 기능 코드 고정 HEAD `5b65b738097699128c1dd8e49270c5557e84298f`: run `49236530061`, source regression 909 tests / 904 pass / 5 skipped / 0 fail.
- 계획 원장 최종화 HEAD `a72b5e8f6a8a1aee47694f642c15de803c82f04d`: run `49237163211`, job `151474697098`, success. Source regression 904 tests / 899 pass / 5 skipped / 0 fail. 변경분은 문서 및 완료 원장 정리다.
- #6869 브랜치 squash merge commit `59e876f16dbbadf4772a753c3e46962371f5d45a`에서 파일 원격 readback 확인. Combined status는 별도 항목을 반환하지 않았으므로 병합 commit의 독립 CI 완료 여부를 PASS로 주장하지 않는다.

기능 개발·검증 및 #6869 브랜치 통합: **완료**. #6869 후속 조사 Batch175도 완료했으며, 다음은 Batch180이다. Batch175는 B174까지의 원장·색인·체크포인트를 계승하고 신규 자산 9개만 조사했다.


## #6869 Batch175 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch175 ledger: `docs/operations/shared-skill-new-paths-batch175-6869.md`, blob SHA `595697bebd4f904a7fe1d22ca37cfb390aeb18ad`, create commit `39666b09970b62b60b8804f0d8add0215fa3dfb3`.
- Fixed Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior records: 100 checked (2 B75 indexes + 98 prior delta/evidence records), 9 candidates selected, 0 previous-path matches, 9 full source bodies reviewed.
- Accounting: 640/3,485 = 18.36%; Controller 292 / Product 348; remaining 2,845.
- Static-only: no source execution, tests, DB, provider, publication or operating changes. Asset bubble date-regex escaping is a validation candidate, not a confirmed defect.
- Next parent-project step: Batch176, exclude all nine Batch175 paths and preserve source pins/ledger history.


## #6869 Batch176 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch176 ledger: `docs/operations/shared-skill-new-paths-batch176-6869.md`, create commit `d547319477aab2db07fbe239f56c718bbafaf65f`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: 102 fetched records (2 B75 baseline indexes, 89 B76–164 records including four special zero-batch records, 11 B165–175 ledgers). Candidate exact-path matches 0 across this set and baseline indexes.
- Seven full Product source bodies reviewed. Batch176 ledger source blobs are recorded per row. No source execution, tests, DB/provider/publication or operational changes.
- Accounting: **647/3,485 = 18.57%**, Controller 292 / Product 355; remaining 2,838.
- Batch176 review focuses on published-domain intraday chart overlays, fund-flow shadow percentile, BLS bounded retry, current-vintage consumption backcast, stored-only B1-R3 breadth, public-feed scheduler boundaries and development-only composite archive lineage.
- Notable review boundary: public-feed-refresh uses temporary global fetch replacement only in explicitly dedicated CNN single-feed path; keep isolation. No confirmed runtime defect declared.
- Next parent-project step: **Batch178**, exclude all seven Batch176 paths and preserve the previous source/ledger pins.


## #6869 Batch177 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch177 ledger: `docs/operations/shared-skill-new-paths-batch177-6869.md`, initial create commit `50c8254168b6129ae04eca7cad368fcd47774312`; final corrected ledger blob `872846375bcee839853bee41d4d3357244286631` (correction commit `dfa0d81bd59e03e3488687b72f9e7d6276475775`).
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: 103 fetched records (2 B75 baseline indexes, 85 B76–164 manifest ledgers, 4 special zero-batch records B81/B83/B89/B98, 12 B165–176 delta ledgers), plus B75 exact-index checks. All eight selected paths had zero exact mentions. A possible candidate `growth-r2-bfs-forward-proof.mjs` was excluded because Batch174 had mentioned it.
- Eight complete Product source bodies reviewed; Content API Blob SHAs recorded in the Batch177 register. No runtime execution or tests.
- Accounting: **655/3,485 = 18.79%**, Controller 292 / Product 363; remaining 2,830.
- Survey topics: GROWTH R2 external provider collection and stored-only domain, SEC fund-flow prospective ledger, SEC release-vintage PIT/raw backtests and collection, ICI shadow collection, index-flow R3 shadow evaluation.
- Boundaries: no production formula or weight change; no score publication; raw N-PORT normalization is not official Table 3.2; temporary global fetch interception remains limited to isolated local collection scripts.
- Next: **Batch178**, exclude all eight Batch177 paths and preserve all prior pins.


## #6869 Batch178 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch178 ledger: `docs/operations/shared-skill-new-paths-batch178-6869.md`, create commit `b8f70ebd2b6611bd14d438a782701ec60760b965`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: 104 fetched records (2 B75 baseline indexes, 85 B76–164 manifest ledgers, 4 B81/B83/B89/B98 special records, 13 B165–177 ledgers). Selected paths had 0 exact mentions. Candidate `earnings-risk-four-raw-source-r1.mjs` excluded because Batch174 already mentions it.
- Eight complete Product source bodies reviewed; Contents API Blob SHAs recorded in Batch178 ledger.
- Accounting: **663/3,485 = 19.03%**, Controller 292 / Product 371; remaining 2,822.
- Survey scope: R10 raw/UI sidecar integration and publication lane; Inflation30 stored PC-side domain; Consumption R5 stored reader; B1 R3/R4 stored worker-domain adapters.
- Key boundaries: sidecar publication is multi-key/non-atomic and requires readback after unknown outcomes; current READY score is distinct from optional historical reconstruction; current-vintage is not PIT; R3/R4 public contracts remain version-specific.
- No source/test/DB/provider/publication/operating changes.
- Next: **Batch179**, preserve B75–178 evidence and exclude all eight Batch178 paths.


## #6869 Batch179 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch179 ledger: `docs/operations/shared-skill-new-paths-batch179-6869.md`, create commit `450dcd43c0df87cc6ac5917b03d43d7cb295f809`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: 105 fetched records (2 B75 baseline indexes, 85 B76–164 manifest ledgers, 4 B81/B83/B89/B98 special records, 14 B165–178 delta ledgers) plus exact checks of consolidated B76–164 index. All eight selected Product paths had zero exact mentions. Excluded QFR R4 draft and Rate R2 provider because they already occur in B75 product/asset index; excluded earnings-risk raw source because Batch174 had mentioned it.
- Eight complete Product source bodies reviewed; Contents API blob SHAs and technical boundaries are recorded in Batch179 ledger.
- Accounting: **671/3,485 = 19.25%**, Controller 292 / Product 379; remaining 2,814.
- Survey scope: Employment R4 BED quarterly provider/runtime; paid MarketParquet daily/hourly archive; GMH-only R178 rights/CAS publication boundary; AI semiconductor private readiness; optional theme cycle; archived R10 history one-shot path.
- Critical boundaries: commercial rights remain provider-specific; private parity is not publish authorization; BLS BED retrieval time is not PIT availability; CAS/one-shot D1 paths need independent approvals and readback.
- No source/test/DB/provider/publication/operational changes.
- Next: **Batch180**, exclude all eight Batch179 paths and preserve B75–179 pins.


## #6869 Batch180 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch180 ledger: `docs/operations/shared-skill-new-paths-batch180-6869.md`, create commit `1a79bd6f5e66a9226c041043eaf412d58e7e17a0`, readback blob `341b4d5b691e07f42e3498adc2587cd4554a8d29`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: 106 fetched records (2 B75 baseline indexes, 85 B76–164 manifest ledgers, 4 B81/B83/B89/B98 special evidence/receipt records, 15 B165–179 delta ledgers). Eight selected market-data fallback paths had zero exact matches.
- Eight complete Product source bodies reviewed: BLS/FRED consumer compatibility, fallback integration and policy, FRED API shadow/transport, BLS/FRED shadow normalization, live fallback adapter and payroll semantics.
- Accounting: **679/3,485 = 19.48%**, Controller 292 / Product 387; remaining 2,806.
- Main boundaries: source authority is distinct from transport provider; only eligible provider failures may reach fallback; latest-release state remains unknown for the inspected shadow source; route/worker deployment was not inferred.
- Static-only: no source/tests/DB/provider/publication/operating changes.
- Next: Batch181, exclude all eight Batch180 paths and preserve B75–180 evidence.

## #6869 Batch181 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch181 ledger: `docs/operations/shared-skill-new-paths-batch181-6869.md`, create commit `4d0b0950f93ed5977a136a16dc00659131efd134`, readback blob `87136c5a4abccd461262ed11d65bfd31a4b738b8`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: 107 records (2 B75 baseline indexes, all 85 B76–164 checkpoint ledgers, 4 B81/B83/B89/B98 special evidence/receipt records and 16 B165–180 delta ledgers). Eight selected paths had zero exact-path mentions and were absent from B75–B164 Product indexes.
- Eight complete Product source bodies reviewed: B1-R1 daily breadth, B1-R3 session gap audit, IEX B1-R3 provider, B1-R3 semantic hash contract, B1-R4 stored reader, B1-R5 stored reader and public worker-domain projection, plus B1-R2 candidate indicator functions.
- Accounting: **687/3,485 = 19.71%**, Controller 292 / Product 395; remaining 2,798.
- Main boundaries: B1 stored readers fail closed on coverage; close×volume is a turnover proxy, not exact exchange dollar volume; hash only binds canonical payload, not its source correctness; date/numeric validation differs across layers; R5 freshness/detail contract merits review; R2 final weights remain unapproved.
- Static-only: no source execution/tests, DB/provider/publication or operational changes.
- Next: **Batch182**, preserve B75–181 source/ledger pins and exclude all prior-mentioned paths.


## #6869 Batch182 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch182 ledger: `docs/operations/shared-skill-new-paths-batch182-6869.md`, create commit `5d4b1ecba199b25ef901472e726dddade5cbf375`, readback blob `ebc13ef6adebe1703be03709b73e08c2871dfcf9`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: **108 fetched records** (2 B75 baseline indexes, 85 B76–164 manifest ledgers, 4 B81/B83/B89/B98 special evidence/receipt records, and 17 B165–181 delta ledgers). Eight selected source paths had zero exact-path matches and are absent from B75–B164 Product indexes.
- Eight full Product source bodies reviewed: Commodities R3 shadow, Dollar FX R2.1/R2.2/R2.3/R2.4 shadows, Liquidity active public domain R1, Credit R2, and Breadth R2 provider client.
- Accounting: **695/3,485 = 19.94%**, Controller 292 / Product 403; remaining 2,790.
- Main boundaries: commodities and Dollar FX R2.1–R2.4 remain SHADOW_ONLY; R2.3/R2.4 expanding PIT percentile calculation still depends on upstream R54 source-vintage correctness; Credit R2 explicitly CURRENT_VINTAGE_ONLY/lookAheadSafe=false; SEC protected transport must be selected explicitly rather than assuming the native HTTPS helper participates in shared quota.
- Static-only: no source execution/tests, DB/provider/publication or operating changes.
- Next: **Batch183**, preserve B75–182 source/ledger pins and exclude all previously mentioned paths.


## #6869 Batch183 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch183 ledger: `docs/operations/shared-skill-new-paths-batch183-6869.md`, final update commit `9f474559588163d6cbaca77099e7bc9fc0e9810e`, readback blob `66a404160b7cc7056cf31a5780363f7ae86fb309`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: 109 fetched records (2 B75 baseline indexes, all 85 B76–164 checkpoint manifest ledgers, 4 B81/B83/B89/B98 special evidence/receipt records and 18 B165–182 delta ledgers). An initial R10/B1 candidate set was rejected after full scan revealed prior mentions in B168/B174; it receives no credit. Final eight paths had zero exact-path mentions and were absent from B75–B164 Product indexes.
- Eight complete Product source bodies reviewed: B1-R2 final-method contract, B1-R2 candidate runtime, Employment R4 runtime trigger, legacy inflation public projection, Equibles B1-R1 provider, Rate R2, Rate R3 and rate sentiment freshness helper.
- Accounting: **703/3,485 = 20.17%**, Controller 292 / Product 411; remaining 2,782.
- Main boundaries: B1 R2 equal weights approved only within a candidate method, while runtime remains productionWired=false; Employment R4 records collection/backfill but score/public score remain unchanged; Equibles PRO entitlement does not replace explicit public-display-rights attestation; inflation and Rate R2/R3 histories are CURRENT_VINTAGE_ONLY and not PIT-safe.
- Static-only: no source execution/tests, DB/provider requests, public reads, publication or operating changes.
- Next: **Batch184**, preserve B75–183 source/ledger pins and exclude all prior-mentioned paths.


## #6869 Batch184 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch184 ledger: `docs/operations/shared-skill-new-paths-batch184-6869.md`, commit `681b4cafd3d2f9619115fc7d52841f3255e77f05`, readback blob `de8aa0c8f731c2e675aa707469a6b8d8b22c518f`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: **110 fetched records** (2 B75 baseline indexes, all 85 B76–164 checkpoint manifest ledgers, 4 B81/B83/B89/B98 special records and 19 B165–183 ledgers). Eight selected Product paths had zero exact-path mentions and were absent from B75–B164 Product indexes.
- Eight full-source reviews: Rate Sentiment R1 research-only composite; Sector Fear & Greed R1 stored-input parser and shadow formula; Sector Fear & Greed R3 validated public projection and rolling PIT GICS source; S&P 500 official change-history PIT universe reconstruction; BEA manufacturing profit FRED-CSV preview; SEC fund-flow vintage catalog.
- Accounting: **711/3,485 = 20.40%**, Controller 292 / Product 419; remaining 2,774.
- Main boundaries: Rate Sentiment is research-only, not FedWatch and not production-approved; sector R1 inputs are current-universe-only/not PIT; sector R3 252-date alignment does not prove source historical availability; BEA manufacturing profits preview lacks official release date and is non-PIT; SEC catalog is research-only and requires independent workbook/content verification.
- Static-only: no source execution/tests, DB/provider requests, official downloads, publication, PC operation or configuration changes.
- Next: **Batch185**, preserve B75–184 source/ledger pins and exclude all previously mentioned paths.


## #6869 Batch185 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch185 ledger: `docs/operations/shared-skill-new-paths-batch185-6869.md`, commit `37412d70a92abb88134298bd006273fc1d3203f7`, readback blob `5f5ba82482c36fbfa1aa53e5bccdae9406ef8756`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: **111 fetched records** (2 B75 baseline indexes, all 85 B76–164 checkpoint manifest ledgers, 4 B81/B83/B89/B98 special records, and 20 B165–184 delta ledgers). Eight final source paths had zero exact-path mentions; all are absent from B75–B164 Product indexes. Prior E1-R5 CFO/guidance/forward assets and prior earnings-risk source references were excluded.
- Eight full-source reviews: Earnings E1-R1 score builder, E1-R2 frozen calibration and scorer, E1-R4 scorer, SEC E1-R2 provider, SEC E1-R3 stored collector/reader provider, SEC E1-R4 stored collector/reader provider, and BEA manufacturing profit stored sidecar worker.
- Accounting: **719/3,485 = 20.63%**, Controller 292 / Product 427; remaining 2,766.
- Main boundaries: E1-R2/R4 use frozen PIT calibration but a current S&P universe; E1-R4 removes margin coverage as a stop while retaining margin as a weighted factor; SEC providers follow redirects and do not locally enforce response size/time limits; collection STORED status is not score/publication status; BEA sidecar authenticates stored envelope but declares CURRENT_VINTAGE_NOT_PIT and has no official release date.
- Static-only: no source execution/tests, DB/provider requests, public route checks, publication, PC operation or configuration changes.
- Next: **Batch186**, preserve B75–185 source/ledger pins and exclude all previously mentioned paths.


## #6869 Batch186 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch186 ledger: `docs/operations/shared-skill-new-paths-batch186-6869.md`, commit `6612063004a9e72d544eb07909d2ae83d81929a4`, readback blob `9d8bb4b6eb64083f12e1f3ecacd352142be2d209`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: **112 fetched records** (2 B75 baseline indexes, 85 B76–164 checkpoint manifest ledgers, 4 B81/B83/B89/B98 special records and 21 B165–185 delta ledgers). Eight final Product paths had zero exact-path mentions and were absent from B75–B164 Product indexes. Growth R2 and Fund-flow R3 candidates with prior mentions were excluded.
- Eight full-source reviews: Inflation R3.1 shadow formula; Inflation30 V1 input normalization, V2 mixed-frequency input/vintage selection and V1 calculation/backcast contract; Fund Flows R2 shadow component; SEC registered fund flow JSON/XLSX provider and XLSX parser; ICI combined-flow provider.
- Accounting: **727/3,485 = 20.86%**, Controller 292 / Product 435; remaining 2,758.
- Main boundaries: Inflation R3.1 and Fund Flows R2 remain SHADOW_ONLY; Inflation30 backcast explicitly CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT; V2 date-only availability needs sourceStoredAt/release-day consistency guard; Fund Flows R2 sums finite short-window values and should fail closed on missing weekly fields; SEC JSON lacks local body cap while SEC redirects are followed; ICI parser lacks duplicate-row/date rejection.
- Static-only: no source execution/tests, DB/provider requests, official downloads, publication, PC operation or configuration changes.
- Next: **Batch187**, preserve B75–186 source/ledger pins and exclude all previously mentioned paths.


## #6869 Batch187 downstream survey reference

- Branch: `codex/shared-skill-library-20261212`.
- Batch187 ledger: `docs/operations/shared-skill-new-paths-batch187-6869.md`, commit `f6c262f2035af4a9af311e2928dbaaa7d66f955b`, readback blob `2e5d01a926be7d9abeae96fcee1ddc9f63b03e4f`.
- Product source pin: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Prior-path reconciliation: **113 fetched records** (2 B75 baseline indexes, 85 B76–164 checkpoint manifest ledgers, 4 B81/B83/B89/B98 special evidence records, and 22 B165–186 delta ledgers). Excluded indexed helper paths (score-transform, series-math, diagnostic input registry); final eight paths had zero exact-path mentions and were absent from B75–B164 Product indexes.
- Eight full-source reviews: full diagnostic orchestrator; company security identity; retained SEC filing source; stored company registry candidate; bounded SEC submissions refresh; shared company fiscal calendar; official macro FRED/BLS/BEA adapters; stagflation input display contract.
- Accounting: **735/3,485 = 21.09%**, Controller 292 / Product 443; remaining 2,750.
- Main boundaries: full diagnostics is CURRENT_VINTAGE_ONLY/lookAheadSafe=false; registry candidate does not verify listing or publication rights; SEC refresh requires shared guard and compare-and-replace readback; official macro adapters leave release/availableAt null until proven; stagflation input status/availability depends on upstream evidence validation.
- Static-only: no source execution/tests, DB/provider requests, SEC file reads, publication, PC operation or configuration changes.
- Next: **Batch188**, preserve B75–187 source/ledger pins and exclude all previously mentioned paths.
