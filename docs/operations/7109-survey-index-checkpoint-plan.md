# #7109 계획·진행 원장

기준: 2026-12-14 KST. 저장소 `ansqhd5774-Choi/zgmini-pc-control`, 전용 브랜치 `codex/7109-survey-index-checkpoint-20261213`.

## 진행 단계

- [x] 25%: 관련 이슈·지침·기존 색인 및 복구 코드 후보 조사.
- [x] 30%: 독립 작업 PR #7109 및 전용 브랜치 생성, 계획 원장 등록.
- [x] 45%: B75 기준 색인과 B76–164 원장 메타데이터 대조 및 통합 색인 정합성 확정.
- [x] 55%: 순수 Node 핵심 모듈 구현 및 14개 회귀 테스트 작성.
- [x] 70%: 기존 GitHub Contents API 포트를 주입받는 분리 어댑터 구현. 저장 전 SHA-CAS, 충돌 감지, write 응답 유실 후 원격 재조회, 저장 후 원격 readback을 구현.
- [x] 80%: 기존 source CI 테스트 체인에 색인 코어 14개 및 GitHub I/O 어댑터 11개 테스트를 편입하고 CI 회귀 통과.
- [x] 90%: PR #7109 merge ref에서 GitHub 저장 포트의 CAS/write/readback 시나리오를 포함한 전체 회귀 통과. 추가로 계획 원장 문서를 GitHub Contents API에 기존 blob SHA로 갱신하고 원격 readback을 확인.
- [ ] 100%: 실제 색인/체크포인트 자료에 대한 소규모 포트 호출 검증, B76–164 완료 커밋의 parent lineage 전수 재조회, #6869 재사용 예시와 완료 원장 확정.

현재 독립 개발 진행률: **90%**. #6869의 원 프로젝트 진행률과 별도 관리한다.

## 2026-12-14 원격 정합성 확인

확인 브랜치 HEAD(회귀 대상): `03ba1bab214c33e03dac248027e4d87ad9c6017f`.

- B75 원본 색인 기준: Controller 204 + Product 124 = **328 경로**.
- B76–164 통합 색인: 자산 버전 183건, VERIFIED 183 / UNKNOWN 0.
- 기준 대비 신규 고유 Controller 경로 88개 + Product 경로 94개 = **182개**. 328 + 182 = B164 누적 보고치 510.
- 183 자산 버전 중 기준 색인에 있던 경로의 별도 blob 버전 1건을 분리 계산. 자산 버전 수와 신규 고유 경로 수를 혼동하지 않는다.
- reconciliation=RECONCILED, unreconciledReportedDelta=0.
- B76–164 구간 89개 배치 번호 중 known-zero 4개(81, 83, 89, 98)를 제외한 manifest 85개가 completedLedgers 85개로 기록됨. nextSequence=85, nextLedger=null, status=COMPLETE.
- 색인 blob SHA `88bf0d514330f701bf518785629468a825225d48`와 checkpoint.indexBlobSha 일치. checkpoint 파일 blob SHA `ac149388804709bcf4614c0af35c56a22e860c0a`.
- 고정 source commit에서 Controller 자산 2개, Product 자산 2개의 원격 blob SHA를 대조해 색인 기록과 일치 확인. B76 및 B164 evidence 문서도 원격 readback SHA와 ledger manifest 값 일치.

## 구현 및 회귀 증거

- 순수 핵심 모듈: `controller/survey-index-checkpoint.mjs`, blob `61d1dc3f916eb134601c13ddca64b5e630344099`.
- GitHub I/O 어댑터: `controller/survey-index-github-io.mjs`, blob `221e51122f220c1b9a5006c26e757fd1fc3ec87f`.
- 핵심 회귀 테스트: `tests/survey-index-checkpoint.test.mjs`, blob `233103d4c37632a607e726251a37f9f385c224c8`.
- I/O 회귀 테스트: `tests/survey-index-github-io.test.mjs`, blob `6273a3d4dd94a6bef80825996c237e78bdf45a99`.
- `tests/source-ci-contract.test.mjs`에서 두 테스트 파일을 import하고, `ci-approval/source-ci-contract.mjs`의 회귀 테스트 digest 목록에도 신규 어댑터 테스트를 포함한다(목록 13개).
- PR #7109 CI: run `49234428734`, job `151465775291`, checkout `refs/remotes/pull/7109/merge`. 전체 source regression **906 tests / 901 pass / 5 skipped / 0 fail**. 동일 실행의 인접 회귀 suite도 52/52, 256 pass·2 skipped, 245/245, 275/275, 80/80 및 0 fail. 색인 코어 14개와 새 I/O 어댑터 11개 테스트 모두 PASS(신규 I/O 테스트 번호 838–848).
- 이전 두 차례 실행에서 발견한 테스트 픽스처의 중복 호출 카운터와 회귀 계약 목록 개수 오류를 수정한 후 최종 실행이 통과했다.

## 실제 원격 write/readback 기록

- 계획 원장 파일 자체를 GitHub Contents API의 기존 blob SHA 조건으로 갱신하고, 동일 브랜치에서 원격 readback하여 응답의 content SHA와 실제 blob SHA 및 파일 내용이 일치하는지 확인한다.
- 이 스모크는 문서 경로의 실제 Contents API CAS/readback을 입증한다. 아직 실제 통합 색인/체크포인트 파일을 새로 쓰거나 수정하지 않았으며, 기존 B75 색인과 B76–164 원장을 변경하지 않는다.
- I/O 어댑터의 실패/복구 행렬은 가짜 포트를 사용하는 자동 회귀로 검증됐다. 실제 자산 파일에 어댑터를 연결한 검증은 100% 완료 조건으로 남긴다.

## 다음 실행

1. 기존 색인과 원장 원본을 수정하지 않는 전용 테스트 경로에서 실제 GitHub 포트를 통해 어댑터를 호출한다.
2. branch head readback을 포함해 정상 저장, 동시 충돌, 응답 유실, 중복 재실행 시나리오를 원격 증거로 남긴다.
3. checkpoint에 기록된 85개 parentHeadSha/indexBlobSha 중 마지막 및 표본 커밋부터 원격 재조회하고, 범위와 증거가 확인되면 전수 검증한다.
4. #6869에서 재사용할 호출 예시 및 원장 상태를 확정하고 PR 검토 준비를 완료한다.

## 불변 계약

기존 #6869 조사 원장 및 B75 색인을 수정·재생성하지 않는다. 저장소+경로+blob SHA로 자산 버전을 식별하고 source commit 및 evidence path/blob SHA 연결을 유지한다. 과거 확인 불가 값은 UNKNOWN으로 둔다. GPT 내부 호출 누락 자동 탐지·자동 재개를 보장하지 않는다. #7057/#7080 Cline 운영 계약과 중복 구현하지 않는다. 기존 운영 Controller·Runner·Workflow·예약 변경 및 신규 전역 Gate를 추가하지 않는다.
