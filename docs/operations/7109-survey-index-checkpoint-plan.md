# #7109 계획·진행 원장

기준: 2026-12-14 KST. 저장소 `ansqhd5774-Choi/zgmini-pc-control`가 아니라 이 문서가 위치한 저장소 `ansqhd5774-Choi/zgmini-pc-control`. 전용 브랜치 `codex/7109-survey-index-checkpoint-20261213`.

## 진행 단계

- [x] 25%: 관련 이슈·지침·기존 색인 및 복구 코드 후보 조사.
- [x] 30%: 독립 작업 PR #7109 및 전용 브랜치 생성, 계획 원장 등록.
- [x] 45%: B75 기준 색인과 B76–164 원장 메타데이터 대조 및 통합 색인 정합성 확정.
- [x] 55%: 순수 Node 핵심 모듈 구현 및 14개 회귀 테스트 케이스 작성.
- [ ] 70%: 기존 GitHub 저장 경로와 분리된 어댑터 완성. 저장 전 SHA-CAS, 충돌/응답 유실 후 재조회, 저장 후 원격 readback 계약을 연결한다.
- [ ] 90%: #7109 전용 테스트 실행 및 실패 행렬 통과. 실제 GitHub 소규모 쓰기/readback 검증을 동일 테스트 대상으로 수행한다.
- [ ] 100%: #6869에서 재사용 가능한 호출 예시와 적용 증거, 완료 원장 및 PR 검토 준비. 운영 Controller·Runner·Workflow·예약 변경 없음.

현재 독립 개발 진행률: **55%**. #6869의 조사 누적 진행률과 별도 수치이며, 두 진행률을 합산하지 않는다.

## 2026-12-14 원격 정합성 확인

확인 브랜치 HEAD: `59e9c08334ef978bce57b8639f5b3ae8b099167e`.

- B75 원본 색인 기준: Controller 204 + Product 124 = **328 경로**.
- B76–164 통합 색인: 자산 버전 183건, 색인 상태 VERIFIED 183 / UNKNOWN 0.
- 기준 경로와 대조한 신규 고유 경로: Controller 88 + Product 94 = **182**. 따라서 328 + 182 = **510**으로 B164 누적 보고치와 일치한다.
- 자산 버전 183건과 신규 고유 경로 182개의 차이는 기준 색인에 이미 있던 경로의 별도 버전 1건이다. 자산 버전 수를 신규 고유 경로 수로 잘못 계산하지 않는다.
- 색인 reconciliation: RECONCILED, unreconciledReportedDelta 0.
- B76–164 구간은 89개 배치 번호 범위이며, checkpoint의 known-zero 배치 4개(81, 83, 89, 98)를 제외한 ledger manifest 85개가 completedLedgers 85개로 기록됨. nextSequence 85, nextLedger null, status COMPLETE.
- 통합 색인 blob SHA `88bf0d514330f701bf518785629468a825225d48`가 checkpoint의 indexBlobSha와 일치함. checkpoint 파일 blob SHA는 `ac149388804709bcf4614c0af35c56a22e860c0a`.
- 고정 source commit에서 Controller 자산 2개와 Product 자산 2개의 원격 파일 blob SHA를 대조했고 색인 기록과 모두 일치함. B76 및 B164 evidence 문서도 현재 브랜치 원격 readback SHA가 ledger manifest 값과 일치함.

## 검증 증거 및 한계

- 핵심 구현: `controller/survey-index-checkpoint.mjs` (blob `61d1dc3f916eb134601c13ddca64b5e630344099`).
- 테스트 소스: `tests/survey-index-checkpoint.test.mjs` (blob `233103d4c37632a607e726251a37f9f385c224c8`), 14개 테스트 케이스 정의 확인.
- 계획·체크포인트·색인 파일의 현재 브랜치 readback 완료.
- 검색된 성공 CI 실행 #49231568594의 로그는 #7109 전용 CI라는 직접 식별 증거가 없고, checkout ref도 pull/7129/merge로 나타남. 해당 실행의 PASS를 #7109 테스트 통과로 간주하지 않는다. 로그의 실제 node --test 명령에도 `tests/survey-index-checkpoint.test.mjs`가 포함되지 않았다.
- 따라서 핵심 모듈의 14개 테스트는 작성 여부만 확인됐고 **실행 결과는 미확인**이다. 85개 checkpoint ledger도 기록의 정합성은 확인했으나 각 개별 parent commit 전수 조회는 아직 하지 않았다.
- 순수 모듈에는 GitHub I/O 어댑터가 없으므로 실제 저장·재조회 절차가 모듈과 연결됐다고 판단하지 않는다.

## 다음 실행

1. 기존 GitHub 저장 API를 직접 호출하는 운영 Controller를 변경하지 않고, 주입형 read/write 포트를 가진 별도 테스트 어댑터를 설계한다.
2. 기준 SHA 불일치, 동시 갱신, write 응답 유실, 재조회 결과 일치/불일치, 저장 후 readback 불일치를 별도 테스트한다.
3. #7109 테스트를 직접 실행 가능한 경로로 검증한다. 현재 제공된 PR CI는 해당 테스트를 실행하지 않으므로 성공 근거로 대체하지 않는다.
4. 별도 소규모 원격 테스트 경로에서 SHA-CAS 쓰기와 readback을 검증하고, 결과를 다시 원격 원장에 기록한다.

## 불변 계약

기존 #6869 조사 원장 및 B75 색인을 수정·재생성하지 않는다. 저장소+경로+blob SHA로 자산 버전을 식별하고, source commit 및 evidence path/blob SHA의 연결을 유지한다. 과거 확인 불가 값은 UNKNOWN으로 둔다. GPT 내부 호출 누락 자동 탐지·자동 재개를 보장하지 않는다. #7057/#7080 Cline 운영 계약과 중복 구현하지 않는다. 신규 Runner, Workflow, 예약, 전역 Gate 및 운영 Controller 변경을 추가하지 않는다.
