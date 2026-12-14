# #7109 계획·진행 원장

기준: 2026-12-14 KST. 저장소 `ansqhd5774-Choi/zgmini-pc-control`, 전용 브랜치 `codex/7109-survey-index-checkpoint-20261213`.

## 진행 단계

- [x] 25%: 관련 이슈·지침·기존 색인 및 복구 코드 후보 조사.
- [x] 30%: 독립 작업 PR #7109 및 전용 브랜치 생성, 계획 원장 등록.
- [x] 45%: B75 기준 색인과 B76–164 원장 메타데이터 대조 및 통합 색인 정합성 확정.
- [x] 55%: 순수 Node 핵심 모듈 구현 및 14개 회귀 테스트 작성.
- [x] 70%: GitHub Contents API 포트를 주입받는 분리 어댑터 구현. 저장 전 SHA-CAS, 충돌 감지, write 응답 유실 후 재조회, 저장 후 원격 readback 구현.
- [x] 80%: 기존 source CI 테스트 체인에 색인 코어 14개 및 GitHub I/O 어댑터 14개 테스트를 편입.
- [x] 90%: #7109 PR 회귀 실행 성공 기록 확보, 실제 격리 경로 Contents API create/update/readback 및 stale SHA 409 거부 검증.
- [ ] 100%: 최신 crash-window 복구 보완 코드의 CI 결과 확정, #6869 재사용 예시·데이터 정합성·85개 lineage 증거를 최종 원장으로 고정.

현재 독립 개발 진행률: **95% (최신 CI 진행 중)**. #6869 원 프로젝트의 조사 누적률과 별도 관리한다.

## 2026-12-14 원격 자산 정합성 및 계보 검증

- B75 기준: Controller 204 + Product 124 = **328 경로**.
- B76–164 통합 색인: 자산 버전 183, VERIFIED 183 / UNKNOWN 0.
- 신규 고유 경로: Controller 88 + Product 94 = **182**. 누적 고유 경로 510.
- reconciliation=RECONCILED, unreconciledReportedDelta=0.
- ledger manifest 85 / completed 85, nextSequence=85, nextLedger=null, status=COMPLETE. known-zero batches 81, 83, 89, 98은 별도 표시.
- 85개 completed record의 parentHeadSha를 feature branch 커밋 이력 400개와 대조: **85/85 존재, 누락 0, batch 순서 역행 0, 중복 SHA 0**.
- 최종 index SHA `88bf0d514330f701bf518785629468a825225d48`는 마지막 ledger 단계 index SHA `f5faef99850f115506e0d7ec24c676dfcb0fae21`와 별도 finalization으로 연결된다. B164 처리 완료(commit `6549d56ca3f17a03457b2ce591ed14934f7af624`) 뒤 unique-path reconciliation(commit `7a9efb9df7fa5497302f4a12cd5f15782e29bfe6`)을 거쳐 checkpoint pointer를 최종 index에 결속(commit `59e9c08334ef978bce57b8639f5b3ae8b099167e`)했다. 각 batch 완료 당시 SHA는 변경하지 않고 checkpoint의 `indexFinalization`에 별도 기록했다.
- 최종 통합 색인 파일 readback SHA와 checkpoint 최상위 indexBlobSha가 일치함.

## 구현 및 재현 가능한 검증

- 핵심: `controller/survey-index-checkpoint.mjs` — repository/path/blob identity, immutable version merge, provenance occurrence, UNKNOWN 분류, ordered checkpoint/resume/CAS.
- I/O: `controller/survey-index-github-io.mjs` — injected Contents API ports, pre-read SHA-CAS, no-op replay, collision refusal, lost-write response recovery, post-write exact content/blob readback.
- 회귀: `tests/survey-index-checkpoint.test.mjs` 14건 + `tests/survey-index-github-io.test.mjs` 14건. 둘 다 `tests/source-ci-contract.test.mjs`에서 import되며 source regression digest manifest 13개 파일에 포함된다.
- 발견·수정한 crash window: 이전에는 동일 payload가 이미 저장된 경우 `ALREADY_PRESENT`가 branchHeadSha=null을 반환해 index 저장과 checkpoint 갱신 사이에 중단된 실행의 checkpoint parent를 복구하지 못했다. 이제 exact replay에서는 변경 여부와 무관하게 readHead로 현재 branch HEAD를 조회하고 SHA 형식까지 검사한다. readHead 누락·실패·오염은 fail-closed다.
- 새 회귀: stale SHA의 exact payload replay에서 head를 돌려 checkpoint를 전진시키는 재실행, 동일 SHA의 ledger-only no-change batch replay, readHead 부재 차단. 재실행 시 불필요한 두 번째 write가 발생하지 않는다.
- 실제 GitHub Contents API smoke 파일: `docs/operations/survey-index-checkpoint-live-smoke-7109.json`. 격리 파일 생성 commit `0daa71a22f9297bca32b3fa18e628a7bcb3b8e68`, update commit `9ace85153d225791ab769a30125433410b617be0`. 생성→조건부 update→정확한 원격 readback 성공. 이전 blob SHA로 재시도한 update는 GitHub 409 CONFLICT로 거부됐고 이후 readback 내용/blob SHA는 그대로였다. 운영 색인 원본은 smoke 대상으로 쓰지 않았다.
- 실제 네트워크 단절로 write 응답 유실을 강제로 만들지는 않았다. 해당 분기는 단 한 번의 write 후 exact readback 및 branch head 확인하는 가짜 포트 회귀로 검증한다.
- 재사용 안내: `docs/operations/7109-survey-index-checkpoint-reuse.md`. 재개 순서, exact replay, CAS conflict, checkpoint 전진 조건, 자동 호출 보장 한계를 포함한다.
- 이전 CI 증거: run `49234428734` / job `151465775291`, 전체 source regression 906 tests / 901 pass / 5 skipped / 0 fail. 해당 run 이후 코드 변경은 이번 보완사항의 신규 CI 검증 결과로 별도 관리한다.
- 현재 최신 HEAD CI: `6efc718e2e71562fd3a868e760170fc9a1bd9a9a`를 대상으로 실행 중이다. 완료 결과를 확인하기 전까지 신규 28개 테스트의 최신 CI 통과 및 100% 완료를 선언하지 않는다.

## 2026-12-14 변경 목록

- `controller/survey-index-github-io.mjs`: exact payload replay에서도 branch HEAD를 읽어 반환하도록 crash-window 복구 보완.
- `tests/survey-index-github-io.test.mjs`: 14개 테스트. replay parent recovery, no-change replay, missing readHead fail-closed 보강.
- `docs/operations/survey-index-checkpoint-b76-b164.json`: immutable ledger completion과 post-ledger final index finalization의 연결 증거를 별도 기록.
- `docs/operations/survey-index-checkpoint-live-smoke-7109.json`: Contents API 실증용 격리 파일.
- `docs/operations/7109-survey-index-checkpoint-reuse.md`: #6869 재사용 절차.
- 운영 Controller/Runner/Workflow/예약 설정은 변경하지 않았다.
 
## 불변 계약

기존 #6869 조사 원장 및 B75 색인을 수정·재생성하지 않는다. 저장소+경로+blob SHA로 자산 버전을 식별하고 source commit 및 evidence path/blob SHA 연결을 유지한다. 과거 확인 불가 값은 UNKNOWN으로 둔다. GPT 내부 호출 누락 자동 탐지·자동 재개를 보장하지 않는다. #7057/#7080 Cline 운영 계약과 중복 구현하지 않는다. 기존 운영 Controller·Runner·Workflow·예약 변경 및 신규 전역 Gate를 추가하지 않는다.
