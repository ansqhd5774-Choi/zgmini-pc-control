# 독립 Controller A·B·C 실행

2026-12-01 사용자는 독립 Controller에서 읽기·쓰기와 A/B/C 작업을 모두 처리하도록 지시했다. 등급을 이유로 접수를 차단하지 않고 기존 등록 실행기를 연결한다. 이전 #4751의 Candidate·Standing Policy·15분 Preflight 연쇄를 다시 만들지 않는다.

## 현재 실행 계약

- 설치 정책 `ZGMINI_INDEPENDENT_CONTROLLER_POLICY_V1`: `enabled=true`, `grades=[A,B,C]`, `read=true`, `write=true`, `system=true`.
- 독립 Watchdog가 `pc-independent` 라벨을 직접 조회한다. 일반 PC Job Workflow·운영 Runner를 시작하지 않는다. 기존 Runner 6개와 같은 물리 PC다.
- A: 제목 `pc-independent-job`, 본문은 기존 `ZGMINI_PC_JOB_V1` JSON. 설치된 Controller 정책의 등록 A 작업을 실행한다. 논리 실행 슬롯·요청 ledger·자원 잠금은 기존 실행기와 공유한다. 실제 실행 경로는 `INDEPENDENT_WATCHDOG`로 기록하고 GitHub Actions 실행으로 표시하지 않는다. Writer 전용 CAS 관측은 기존 `pc-independent-cas-readonly` 경로도 유지한다.
- B: 기존 `pc-controller-update`, `pc-r6-host-register`, `pc-theme-nine-r54-sixfile-install`, `pc-source-bundle-register` 제목·본문·`pc-maintenance` 라벨을 유지하고 `pc-independent` 라벨을 추가한다. 일반 유지보수 Receiver는 이 라벨의 요청을 처리하지 않고 독립 Watchdog가 설치된 유지보수 실행기에 전달한다. 기존 정확한 명세·CAS·Claim·백업·복구 계약을 재사용한다.
- C 시스템 작업: 기존 `pc-controller-s6-once`, `pc-controller-installed-recovery`는 같은 독립 실행기에서 처리한다. `pc-maintenance-handoff`, `pc-independent-installed-recovery`는 기존 독립 Watchdog 트랜잭션과 원장을 그대로 사용한다. 해당 요청의 기존 본문·필수 라벨·정확한 효과 명세는 유지한다.
- 새 기능은 등급 허용목록을 추가 승인받지 않는다. 실제 작업 구현이 없는 임의 제목·명령을 자동으로 실행하지 않는다. Windows 관리자 권한이 필요한 작업은 Windows의 정상 관리자 실행·승인 경로가 필요하며 이 정책은 권한 상승을 우회하지 않는다.

## 설치 및 증거

기존 16개 모듈을 같은 16개 모듈로 갱신한다. 새 설치 승인 scope는 `OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION`이며 기존 읽기 전용 승인 scope로 쓰기 기능을 활성화하지 않는다. 사용자의 이번 지시가 해당 확장의 승인 근거다. 기존 7파일 유지보수 실행기의 독립 접수 어댑터를 먼저 적용한 뒤 Watchdog 정책을 활성화한다.

상태: `INDEPENDENT_CONTROLLER_STATUS.json`. 개별 durable 영수증: 기존 보호 영수증 디렉터리의 `independent-job-<Issue 번호>.json`. 완전한 A 결과·B 실행 원장은 PC에 보존하고 GitHub에는 고정 상태만 게시한다. 전송 실패는 영수증부터 전송을 재개하며 실제 효과를 반복하지 않는다. RUNNING/UNKNOWN 결과는 자동 재실행하지 않는다. 실행 전 슬롯·설치 대기만 같은 요청으로 이어서 처리한다.

소스/fixture 검사와 실제 운영 설치·실행 확인은 구분한다. 이 문서만으로 운영 활성화를 완료했다고 판정하지 않는다.

## 독립 실행 신원

첫 실제 요청 #5075는 기존 Engine의 Supervisor nonce 검사에서 `SUPERVISOR_OWNERSHIP_UNVERIFIED`로 중단됐다. 원본은 재실행하지 않는다. 독립 Engine 연결은 Supervisor 환경변수를 위조하지 않고, 현재 Watchdog PID·nonce·설치 정책·실행 소스 해시를 직접 검증한다. 일반 PC Job의 Supervisor 검사와 공유 요청·자원 잠금은 그대로 유지한다.
