# #6876 Native 중복 Archive 복구 범위

이 문서는 설치 명세이며 운영 완료 증거가 아니다. 현재 Owner 정책에 따라 일반 B에 추가 인간 동의를 요구하지 않으며, 기존 계정·저장소·Windows OPERATOR 인증과 정확한 소스·CAS·Claim·백업·복구는 유지한다.

## 실제 변경

1. `zgmini` PR #2390의 `scripts/pc-writer/core-release-native.mjs` 한 파일을 기존 Native overlay로 준비한다. `UPGRADE_ENTRY` 효과는 이 파일의 정확한 M 한 건만 허용한다. 기존 Writer A와 인증된 `single-pc-owner-once.mjs` B를 사용해 안정 진입점과 해당 설치 선택자를 함께 갱신한다. Task·VBS·Legacy source·DB 바인딩은 변경하지 않는다.
2. 새 진입점이 정확히 설치된 뒤 `sidecar-b/public-native-duplicate-owner-b-6876.mjs`로 현재 V3 `archive-run.mjs` 한 파일만 교체한다. 고정 manifest는 `approvals/sidecar-b/6876-native-duplicate-20261218.json`이다. 실제 Owner의 원본 B Issue, Main ancestry, 전체 모듈 closure, 설치된 OPERATOR 관측기 바이트, Windows 독립 부모 계보, 자연 idle, source/config/Task/wrapper/target CAS, 새 진입점 바이트를 확인한다.

후속 Archive는 실행 중인 같은 outer VBS, 실제 Core launcher/run/cycle, 같은 회차의 CNN current/observed 및 Composite 저장·게시 결과가 일치할 때만 `RETIRED_NATIVE_DUPLICATE`를 반환한다. 이때 SQLite/D1/Provider를 열거나 호출하지 않는다. 기존 두 last-run 영수증을 사용하므로 실행별 파일 누적이나 자동 삭제를 추가하지 않는다. 공유 Writer 영수증이 다른 lane에 덮어써져도 launcher가 고정한 필수 기능 요약을 사용한다.

Native 판정이 불명확하면 Native 성공으로 승격하지 않는다. 기존 V3의 Legacy source/config/clean/active 검사와 실패 반환을 보존한다. 현재 Legacy source와 옛 V3 승인 source가 다른 문제를 임의 repin하지 않으며, Legacy 복원 성공을 이번 Native 복구로 주장하지 않는다.

## 역사 자료와 checked-history

기존 V3 바이트·백업·Task XML/VBS·원자료·checked-history를 보존한다. Native 중복 대체는 새로운 checked-history 생산을 하지 않는 범위다. `checkedHistoryProduction=NOT_PRODUCED`를 명시하고 기존 `HISTORY_DIVERGENCE`를 catch-up/PASS로 바꾸지 않는다. 새 수집·backfill·자료 삭제·스키마 변경은 포함하지 않는다.

## 원복과 중단

- 진입점 B는 config와 entry 원본을 fsync하고 정확한 원본 hash를 유지한다. 갱신 실패 시 config/entry가 원본 또는 이 효과의 AFTER인 경우만 원복하고 두 파일을 재조회한다. 동시 변경·원복 readback 실패는 `RECOVERY_REQUIRED`로 남기고 lease를 보존한다.
- Sidecar B는 기존 어댑터의 원본 백업·단회 Claim·원자 교체·lease 내 readback·원복을 재사용한다. 원복 readback이나 lease release 실패를 깨끗한 rollback으로 표시하지 않는다.
- 두 효과가 모두 설치된 후 전체 원복이 필요하면 Archive V3 원본부터 복원한 뒤 안정 진입점/설치 선택자 원본을 복원한다. 이전 Native release와 실행 중 cycle은 삭제하거나 재작성하지 않는다.
- 결과가 불명확한 B는 같은 효과를 새 UUID로 재제출하지 않는다. 원본 journal·실제 파일·config부터 확인한다. Task를 강제 실행하거나 잠금을 삭제하지 않는다.

## 운영 완료 확인

자연 예약 실행 한 회에서 실제 새 entry/release source, `archiveOuterInvocation=VERIFIED`, 같은 launcher/run/cycle의 완료 및 필수 게시 요약, Archive `RETIRED_NATIVE_DUPLICATE` 영수증과 Task 반환을 대조한다. Core 원래 실패 exit는 계속 실패여야 한다. 기존 CNN/Composite 저장·게시 결과를 해당 회차의 영수증/공개 결과와 대조한다. 설치 readback이나 CI만으로 이 단계를 PASS로 기록하지 않는다. 강제 수집·DB 쓰기·Task 시작을 검증 수단으로 추가하지 않는다.
