# #6846 / #6876 공통 프로세스 후속 원장 — 2026-12-13

> 이 문서는 `codex/controller-ops-lessons-20261105`의 과거 계획·경과 보존 영역에 추가하는 후속 인덱스다. 이 브랜치의 오래된 계획을 현재 main 또는 운영 기준으로 승격하지 않는다. 실행 기준은 #6876과 전용 연구 브랜치의 실제 HEAD 및 별도 승인이다.

## 기준 브랜치·정합성

- 총괄 보존 브랜치: `codex/controller-ops-lessons-20261105`
- 조사 시점 main 대비: 256 commits ahead / 10,517 commits behind, `diverged`.
- 판정: 대규모 이력 차이가 있으므로 main 병합·리베이스·운영 배포 기준으로 사용하지 않는다. 이 브랜치에는 본 작업의 경과 링크/원장만 격리 보존한다.
- 후속 실행 이슈: [#6876](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876) (OPEN)
- 총괄 조사 이슈: [#6846](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6846) (CLOSED; 완료 상태 및 과거 원장 보존)
- 전용 연구 브랜치: `codex/6876-successor-contract-research-20261213`
- 연구 브랜치 기준 판별기 커밋: `6b2f364ef50a37da54eb38ac908ddf27b910690f`
- 후속 변경 1: `67387ee5ace00818461f774b1976b6193644d1f8` — 독립 Successor 계약 초안
- 후속 변경 2: `8458115faed465f7ff32d2d1b467203126958c14` — 비권한형 구조 검증 모듈
- 두 변경은 기준 판별기 이후 2 commits ahead / 0 behind. 두 파일만 추가 확인. 아직 시험·운영 통합·설치 없음.

## 현재 단계 및 증거

| 단계 | 상태 | 근거/범위 |
|---|---|---|
| 장애 원인 및 범위 조사 | DONE | #6846 최신 정정 계획 R3-03 |
| 기존 Windows 통합 회귀 | DONE | 64/64 PASS, 격리·무운영 쓰기 |
| 기존 설치 계약 / Windows Adapter / Receiver / Probe 검토 | DONE | #6876 기록의 실제 소스 검토 |
| V3 사전 이미지 판별기 | DONE | `6b2f364`, 실제 Windows 8/8 PASS |
| 독립 Successor 계약 초안 | DRAFT | `67387ee`, 문서만 작성 |
| 구조 검증 모듈 | IMPLEMENTED / UNVERIFIED | `8458115`, 시험 미작성·미실행 |
| Archive 실행 후보 및 Native/Legacy 결속 | NOT STARTED |
| 기존 Windows Adapter 연결 | NOT STARTED |
| 독립 효과 승인 / before-after hash 승인 | NOT STARTED |
| 회귀·교체·복원 검증 | NOT STARTED |
| 운영 PC 사전검증·별도 승인 설치 | NOT STARTED |
| 자연 예약 실행·CNN/composite·역사 자료 보존 확인 | NOT STARTED |
| 완료 원장 및 관련 PR 정리 | NOT STARTED |

**산정:** 기존 검증 8/14단계 완료 = 57.14%. 후속 문서/모듈 작성은 9단계 진행 중인 작업이며 검증 완료 단계로 계산하지 않는다. 구현 여부와 검증 완료 여부를 분리한다.

## 다음 작업 순서

1. 신규 모듈 입력 스키마를 실제 독립 Receiver/Admission 및 Adapter의 정규 계약과 대조한다. 현재 연구 초안의 필드가 실제 런타임 계약에 존재한다고 가정하지 않는다.
2. 승인 재사용, V3 승인 오용, SHA 불일치, 만료, 누락, 범위 확장, 잘못된 rollback hash를 포함한 회귀시험 작성 및 격리 환경에서 실제 실행한다.
3. 시험 통과 후 Native/Legacy의 동일 실행 증거 결속 방식을 실제 receipt 스키마에 맞춰 설계한다. 현행 Legacy 별도 receipt 미존재/미확정이면 UNKNOWN으로 유지한다.
4. 실행 후보와 Windows Adapter의 순수 격리 통합시험을 수행한다. 기존 V1–V3, Task/VBS, Legacy, R38, 데이터/API/차트는 보존한다.
5. 별도 독립 승인 없이는 운영 설치하지 않는다. 승인 전 자연 예약 실행을 유도하거나 provider/DB 호출을 하지 않는다.
6. #6876에 정확한 커밋·시험 로그·잔여 단계·실행 승인 상태를 기록하고, 최종적으로 PR/완료 원장을 정리한다.

## 불변 제약

- V3 pin-only 승인으로 실행 로직·효과를 승인한 것으로 취급하지 않는다.
- 기존 Legacy 기능, Task/VBS, V1–V3 승인, 원자료, DB 및 reader 보존.
- #2269 R38 독립 유지. 신규 provider 호출, 새 scheduler, 전역 lock/gate, DB schema/backfill 금지.
- 해시 고정, 승인 범위, 실제 운영 사전검증 및 별도 설치 승인 전 운영 파일 변경 금지.
- TinyFish 및 Browser Use 사용 금지.
- 과거 PASS는 새로운 실행 또는 운영 완료의 증거가 아니다.

마지막 확인: 2026-12-13 KST. 이 원장 작성은 기록 정합화이며, 운영 설치·Task 시작·DB/provider 호출은 수행하지 않는다.
