# Controller 업데이트의 6-seat 전역 Drain 의존 해소

상태: **설계/안전 경계 고정 단계 — 구현·실PC 적용 전**

연결 이슈: [#7466](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7466)

## 요약

현재 업데이트에서 6개 Runner 전체가 Idle이어야 하는 것은 단순한 설정값이나 불필요한 GitHub Runner 집합 조건이 아니다. 현재 Controller 런타임은 단일 Supervisor가 여섯 Listener 프로세스를 자식으로 소유하고, Supervisor 종료 시 여섯 자식 프로세스 트리를 함께 종료한다. 업데이트기는 동일한 Controller/config/host 파일 트리를 교체하므로 이 여섯 프로세스를 하나의 교체 코호트로 취급한다.

따라서 지금 `requiredRunners`를 5개로 줄이거나 Active 좌석을 무시하면 진행 중 작업을 종료할 수 있고, 실행 중인 프로세스가 구 버전 파일/설정을 참조하는 동안 공용 파일이 교체되는 혼합 상태를 만들 수 있다. 현재 B 설치 안전 조건에서는 이를 허용하지 않는다.

## 확인된 현재 구현

### 1. 단일 Supervisor의 6개 자식

`controller/supervisor.mjs`는 다음 구조를 사용한다.

- 공용 `controlRoot`와 `host.json`을 읽고 Controller source digest를 검증한다.
- `leases/supervisor` 아래 단일 Supervisor owner lease와 nonce를 확보한다.
- seat 번호 1~6에 대해 `runners/01..06/run.cmd`를 실행한다.
- 각 자식의 PID를 한 개의 `children` Map으로 추적하고 하나의 Supervisor 상태 파일에 기록한다.
- 종료 시 각 자식에 Windows `taskkill /PID /T /F`를 적용한다.

즉 GitHub Runner 목록의 6개 행은 현재 동일한 Supervisor 소유권·Controller source·shutdown 경계 아래 있는 여섯 Listener다. 별도 유지보수 Runner가 추가되어도 기존 여섯 좌석의 소유권이 자동 분리되지는 않는다.

### 2. 업데이트의 전역 Drain 및 Stop 재검사

`tools/update.mjs`는 다음을 확인한다.

- 정확히 한 개씩 존재하는 `zgmini-pc-01`~`zgmini-pc-06`
- 전체 여섯 좌석의 Online 상태
- 전체 여섯 좌석의 `busy === false`
- `supervisor`와 승인된 archived supervisor 기록을 제외한 blocking lease 0개
- `pc-job.yml`의 `in_progress`, `queued`, `waiting` 합계 0
- 15초 간격으로 두 번 연속 quiet 관측
- Supervisor stop 직전에도 owner, nonce, protected state 및 여섯 좌석 Idle을 재검증

그 뒤에만 Supervisor 전체 프로세스 트리를 종료하고 Controller/config/host를 전환한다. 재연결도 새로운 Supervisor PID/source SHA와 여섯 fresh listener를 확인한다.

## 목표: per-seat immutable release

전역 Drain을 줄이려면 Runner 수나 quorum만 변경하는 것이 아니라, **코드·설정·프로세스 소유권·복구 경계 자체를 좌석별로 분리**해야 한다.

### 필수 구조

1. **불변 release directory**
   - 각 Controller 버전은 별도 immutable 경로에 설치한다.
   - 이미 실행 중인 Listener는 시작 시 고정한 release 경로만 읽는다.
   - 공용 `controller/`, `config/`, `host.json`을 실행 중 덮어쓰지 않는다.

2. **좌석별 소유권**
   - 각 Listener/Supervisor에 고유 PID, parent PID, nonce, boot identity, source SHA, seat ID를 부여한다.
   - 한 좌석의 stop/restart가 다른 좌석의 process tree를 종료하지 않음을 OS 프로세스 트리로 증명한다.
   - 공용 Supervisor lease를 좌석별 lease로 분리하고 CAS로 소유권을 갱신한다.

3. **좌석별 원자적 버전 전환**
   - 대상 좌석의 새 release staging과 import/hash 검증을 먼저 끝낸다.
   - 대상 좌석의 자체 작업과 lease가 비어 있을 때에만 해당 좌석의 active-release pointer를 원자적으로 바꾼다.
   - 비대상 좌석의 실행 중 작업과 파일 경로는 그대로 유지한다.

4. **공유 상태 호환성**
   - Core/Writer/Task/SQLite/D1/API/lease 등 공유 상태를 쓰는 코드가 N과 N-1 버전 사이에서 호환되는지 별도 계약으로 증명한다.
   - 비호환 변경은 영향을 받는 모든 좌석을 하나의 Drain 코호트로 묶는다.
   - 공유 스키마 또는 설정 변경을 좌석별 버전 전환만으로 숨기지 않는다.

5. **독립 복구 경로**
   - 유지보수기는 기존 여섯 Listener의 자식이 아니어야 한다.
   - 유지보수기 프로세스가 중간에 죽어도 독립 Watchdog/복구 Owner가 이전 release pointer를 복구할 수 있어야 한다.
   - 복구 Owner의 독립성, lease CAS, owner death, 부분 전환 및 재시작 경로를 실PC와 동일한 Windows 환경에서 검증한다.

6. **선택 Drain 정책**
   - 대상 Runner/cohort는 외부 Issue 본문이 아니라 승인된 정적 정책과 설치된 host manifest에서만 선택한다.
   - 선택 Drain이 허용되는 것은 파일 경로, process tree, lease, shared state가 실제로 격리된 코호트에 한정한다.

7. **실패·복구**
   - 실패/rollback은 변경한 좌석만 이전 immutable release로 되돌린다.
   - 비대상 좌석과 진행 중인 작업은 건드리지 않는다.
   - 버전 혼합 상태를 수용할 수 없으면 모든 영향을 받는 좌석을 계속 Drain한다.

## 단계별 구현 계획

| 단계 | 작업 | 완료 증거 |
|---|---|---|
| S0 | 현재 공유 Controller/config/import/lease/Task/host 경로와 쓰기 지점 지도 작성 | 경로·소유자·쓰기 지점 원장 |
| S1 | immutable release layout과 seat manifest 설계 | version/seat/host schema 및 검증기 |
| S2 | 좌석별 Supervisor owner/lease 도입 | PID·nonce·parent·source CAS 테스트 |
| S3 | 독립 유지보수/복구 Owner 분리 | maintainer crash 후 rollback 증명 |
| S4 | N/N-1 공유 상태 호환 테스트 | Controller/Writer/DB/API contract |
| S5 | 단일 비운영 좌석 switch/rollback 시뮬레이션 | 중단/실패 주입 전체 결과 |
| S6 | 선택 Drain 정책 및 manifest 연결 | 고정 정책 외 임의 좌석 선택 불가 |
| S7 | 운영 승인 및 단계적 실제 적용 | 각 좌석 postcheck 및 unaffected seat 불변 |

## 설치 정책 변경 전까지 유지할 안전 경계

- 여섯 좌석 중 하나라도 Busy/Offline/Unverified이면 현재 updater는 기존대로 차단한다.
- Active 좌석을 강제 종료하거나 taskkill tree에서 예외 처리하지 않는다.
- 5/6 quorum 또는 사용자 입력 Runner 목록을 도입하지 않는다.
- 실행 중인 프로세스가 보는 Controller/config/host 파일을 덮어쓰지 않는다.
- 새 구조의 테스트 PASS만으로 실PC 적용 PASS를 주장하지 않는다.
- 새 운영 정책은 별도 Main 병합, 정확한 installed preimage, B 승인 manifest, 실PC 검증을 거친 뒤에만 활성화한다.

## 이번 PR 범위

이번 변경은 현행 동작을 변경하지 않는다. 향후 임의로 6-seat 조건을 약화시키는 회귀를 방지하기 위해 Supervisor의 6자식 소유권·전역 tree stop과 updater의 여섯 좌석 Drain 조건을 테스트로 고정하고, 목표 구조 및 단계별 완료조건을 문서화한다.
