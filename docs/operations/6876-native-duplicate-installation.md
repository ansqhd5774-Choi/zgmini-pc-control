# #6876 Native 중복 Archive 복구 범위

이 문서는 설치 명세이며 운영 완료 증거가 아니다. 현재 Owner 정책에 따라 일반 B에 추가 인간 동의를 요구하지 않으며, 기존 계정·저장소·Windows OPERATOR 인증과 정확한 소스·CAS·Claim·백업·복구는 유지한다.

## 초기 V4 설치 명세 (역사 기록)

1. `zgmini` PR #2390의 `scripts/pc-writer/core-release-native.mjs` 한 파일을 기존 Native overlay로 준비한다. `UPGRADE_ENTRY` 효과는 이 파일의 정확한 M 한 건만 허용한다. 기존 Writer A와 인증된 `single-pc-owner-once.mjs` B를 사용해 안정 진입점과 해당 설치 선택자를 함께 갱신한다. Task·VBS·Legacy source·DB 바인딩은 변경하지 않는다.
2. 새 진입점이 정확히 설치된 뒤 `sidecar-b/public-native-duplicate-owner-b-6876.mjs`로 현재 V3 `archive-run.mjs` 한 파일만 교체한다. 고정 manifest는 `approvals/sidecar-b/6876-native-duplicate-20261218.json`이다. 실제 Owner의 원본 B Issue, Main ancestry, 전체 모듈 closure, 설치된 OPERATOR 관측기 바이트, Windows 독립 부모 계보, 자연 idle, source/config/Task/wrapper/target CAS, 새 진입점 바이트를 확인한다.

후속 Archive는 실행 중인 같은 outer VBS, 실제 Core launcher/run/cycle, 같은 회차의 CNN current/observed 및 Composite 저장·게시 결과가 일치할 때만 `RETIRED_NATIVE_DUPLICATE`를 반환한다. 이때 SQLite/D1/Provider를 열거나 호출하지 않는다. 기존 두 last-run 영수증을 사용하므로 실행별 파일 누적이나 자동 삭제를 추가하지 않는다. 공유 Writer 영수증이 다른 lane에 덮어써져도 launcher가 고정한 필수 기능 요약을 사용한다.

Native 판정이 불명확하면 Native 성공으로 승격하지 않는다. 기존 V3의 Legacy source/config/clean/active 검사와 실패 반환을 보존한다. 현재 Legacy source와 옛 V3 승인 source가 다른 문제를 임의 repin하지 않으며, Legacy 복원 성공을 이번 Native 복구로 주장하지 않는다.

## V5 후속 설치 계약 (2026-12-18)

첫 자연 실행에서 실제 Composite 저장기의 성공 상태는 `LOCAL_STORED`였으며, 초기 요약이 기대한 `STORED`와 달라 Task2가 반환됐다. 본체 #2396은 실제 저장기→SQLite readback→영수증 요약→소비 판단을 연결하는 회귀검사와 함께 `LOCAL_STORED`/`UNCHANGED`만 인정한다. `STORED`, 실패·부분·미확정 상태는 계속 거부한다. 같은 source/run/cycle 및 필수 게시 결속은 유지한다.

- 본체 후보 Main은 `1f3a3a86c2b6e574a09073b5854a37b793877076`, 실제 설치 overlay는 `2ae3a118cd6a944614dac8d221de9869878b84b7`이다. 두 SHA를 같은 것으로 기록하지 않는다.
- 새 entry SHA256은 `b3b7f888adfda832f71738a1a3078d2077d452ede0d1a12dde7caff3687bc3f5`이다. 후속 Native 효과는 `approvals/writer-effects/6876-native-status-20261218.json`이며, A #8033과 B #8035는 이미 완료·소비됐다.
- 후속 Archive 명세는 `approvals/sidecar-b/6876-native-status-20261218.json`, 후보는 `sidecar-b/approved/archive-run-native-aware-6876-v5.mjs`이다. 정확히 V4 `367ed6c58fee6f0b1a99d801cc33fcaa75bc130487e0ecad169d2244831c36ab`에서 V5 `fad81c6da054fd2a0a3894002588111ccbee05edd60d4e1e727de4c191cd2097`로 전환한다. V5의 entry pin을 V4 pin으로 역치환하면 V4 전체 바이트 hash와 일치해야 한다. 역사적 V3/V4 후보와 승인 명세를 덮어쓰지 않는다.
- Archive B #8036도 실제 한 파일 설치·readback을 완료하고 소비됐다. #8037은 실제 보호 관측기 factory가 V4/V5의 고정 entry를 모두 조회하도록 보완했다. 분류 함수 검사만으로 실제 factory 경로 검사를 대체하지 않는다.
- 위 A/B 요청을 재실행하지 않는다. claim 전 중단도 파일·config·공유 잠금과 해당 request journal부터 확인한다. 새 소스 또는 새 자원 관측 근거 없이 같은 실패를 반복하거나, 불명확한 효과를 새 UUID로 재제출하지 않는다.

설치 후 Task XML, outer/inner/leaf VBS, Legacy source, archive-core/checks 및 V3/V4 백업 hash 보존과 공유 잠금 해제를 직접 확인했다. 이는 설치·보호 readback 증거이며 자연 실행 성공 증거와 구분한다. 회차별 실제 Task 종료 코드와 Archive/공개 결과의 최종 증거는 [#6876](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876)에 남긴다.

## V6 시작 시각 정밀도 보정

19:20 자연 회차의 실제 Core는 exit0/COMPLETE였지만, WMI origin은 `19:20:06.000`, Native pin은 `19:20:06.474`로 기록됐다. 기존 WMI parser가 소수 초를 절삭하는데 Archive가 두 값을 동일 정밀도로 비교해 차단한 결함이다. 본체 후속은 정확한 Native PID/부모/밀리초 pin을 유지하고, WMI의 초 단위 표현만 같은 초의 표현으로 해석한다. 임의 오차 창을 허용하지 않는다.

- 부모는 Core 자식 종료 시 기존 완료 파일 원본 SHA256을 기존 기능 요약에 고정한다. 소비자는 원본 바이트를 대조하므로 같은 초의 pin 변조나 완료 기록 재작성도 거부한다. 별도 실행 파일/GC/Provider/DB 효과는 추가하지 않는다.
- 수정 entry SHA256은 `89579a7c24bfd95014eb1b30b1b1753561f3fada49c1ff6e16ed7e9b2b358aef`, V6 Archive는 `90657fa5331154d1a1e4574091e510ed2953f7fcd329ae9825d7e3167e061291`이다. 정확히 설치 V5에서 전환하는 별도 V6 schema/후보/효과를 사용하며 V3/V4/V5 승인을 수정하지 않는다.
- Native 실패는 실제 고정 predicate 코드로 보존한다. 선택 pointer는 실패 경로 분류에만 사용하며 retirement를 승인하지 않는다. Legacy source guard 이하의 기존 바이트는 V5와 동일하다. 현재 소스 후보와 실제 설치·자연 실행 증거는 구분한다.

사용자가 작업 반복 간격을 1시간으로 변경했다. 후속 설치는 실제 최신 Task XML을 읽어 이 설정을 보존하고 새 manifest에 결속해야 하며, 과거 30분 Task hash로 되돌리거나 이를 현재 preimage로 제출하지 않는다. 추가 자동 관측/자동 이슈 종료는 중지 상태를 유지한다.

## 역사 자료와 checked-history

기존 V3 바이트·백업·Task XML/VBS·원자료·checked-history를 보존한다. Native 중복 대체는 새로운 checked-history 생산을 하지 않는 범위다. `checkedHistoryProduction=NOT_PRODUCED`를 명시하고 기존 `HISTORY_DIVERGENCE`를 catch-up/PASS로 바꾸지 않는다. 새 수집·backfill·자료 삭제·스키마 변경은 포함하지 않는다.

## 원복과 중단

- 진입점 B는 config와 entry 원본을 fsync하고 정확한 원본 hash를 유지한다. 갱신 실패 시 config/entry가 원본 또는 이 효과의 AFTER인 경우만 원복하고 두 파일을 재조회한다. 동시 변경·원복 readback 실패는 `RECOVERY_REQUIRED`로 남기고 lease를 보존한다.
- Sidecar B는 기존 어댑터의 원본 백업·단회 Claim·원자 교체·lease 내 readback·원복을 재사용한다. 원복 readback이나 lease release 실패를 깨끗한 rollback으로 표시하지 않는다.
- 두 효과가 모두 설치된 후 전체 원복이 필요하면 Archive V3 원본부터 복원한 뒤 안정 진입점/설치 선택자 원본을 복원한다. 이전 Native release와 실행 중 cycle은 삭제하거나 재작성하지 않는다.
- 결과가 불명확한 B는 같은 효과를 새 UUID로 재제출하지 않는다. 원본 journal·실제 파일·config부터 확인한다. Task를 강제 실행하거나 잠금을 삭제하지 않는다.

## 운영 완료 확인

자연 예약 실행 한 회에서 실제 새 entry/release source, `archiveOuterInvocation=VERIFIED`, 같은 launcher/run/cycle의 완료 및 필수 게시 요약, Archive `RETIRED_NATIVE_DUPLICATE` 영수증과 Task 반환을 대조한다. Core 원래 실패 exit는 계속 실패여야 한다. 기존 CNN/Composite 저장·게시 결과를 해당 회차의 영수증/공개 결과와 대조한다. 설치 readback이나 CI만으로 이 단계를 PASS로 기록하지 않는다. 강제 수집·DB 쓰기·Task 시작을 검증 수단으로 추가하지 않는다.
