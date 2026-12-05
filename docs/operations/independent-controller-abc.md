# 독립 Controller A·B·C 실행

**2026-12-05 Native Core 운영:** [#5900 불변 Core 정본](immutable-core-release.md)에서 실제 최초 등록·전환·독립 B 복원 및 Receiver 지원 증거를 확인한다. 일반챗은 기존 `pc-writer-source-install` 7필드 요청으로 Native 효과를 연결한다. 등록 영수증과 Runtime/게시 성공은 구분한다. 기존 A의 Legacy source 확인을 Native 실행 pin 검증으로 확대하지 않는다.

**Writer B 지원 범위:** [실행 경로 정본](writer-b-execution-routes.md)을 따른다. 정책의 `grades=[A,B,C]`는 모든 operation의 구현 완료를 뜻하지 않는다. 일반 Writer B의 `pc-writer-source-install`은 현재 독립 B 라우터와 고정 Receiver에 연결됐다. 기존 Workflow 경로와 구분하고, 실제 설치된 Receiver 소스와 개별 Writer 실행 영수증을 확인한다. Writer A preimage 어댑터나 독립 복구 성공을 Writer B 설치 성공 증거로 사용하지 않는다.

**운영 진입점:** [Controller 운영·갱신 재사용 절차](controller-operation-runbook.md). 기존 도구·Manifest 구조·여섯 단계의 재사용 기준·실PC 증거·미완료 범위를 한곳에서 확인한다. 아래 설치 설명은 구축 이력이며 현재 완료 여부는 해당 증거 절과 실제 원장을 기준으로 판정한다.

2026-12-01 사용자는 독립 Controller에서 읽기·쓰기와 A/B/C 작업을 모두 처리하도록 지시했다. 등급을 이유로 접수를 차단하지 않고 기존 등록 실행기를 연결한다. 이전 #4751의 Candidate·Standing Policy·15분 Preflight 연쇄를 다시 만들지 않는다.

## 현재 실행 계약

- 설치 정책 `ZGMINI_INDEPENDENT_CONTROLLER_POLICY_V1`: `enabled=true`, `grades=[A,B,C]`, `read=true`, `write=true`, `system=true`.
- 독립 Watchdog가 `pc-independent` 라벨을 직접 조회한다. 일반 PC Job Workflow·운영 Runner를 시작하지 않는다. 기존 Runner 6개와 같은 물리 PC다.
- A: 제목 `pc-independent-job`, 본문은 기존 `ZGMINI_PC_JOB_V1` JSON. 설치된 Controller 정책의 등록 A 작업을 실행한다. 논리 실행 슬롯·요청 ledger·자원 잠금은 기존 실행기와 공유한다. 실제 실행 경로는 `INDEPENDENT_WATCHDOG`로 기록하고 GitHub Actions 실행으로 표시하지 않는다. Writer 전용 CAS 관측은 기존 `pc-independent-cas-readonly` 경로도 유지한다.
- B: 기존 `pc-controller-update`, `pc-r6-host-register`, `pc-theme-nine-r54-sixfile-install`, `pc-source-bundle-register` 제목·본문·`pc-maintenance` 라벨을 유지하고 `pc-independent` 라벨을 추가한다. 독립 Watchdog가 이 라벨의 요청을 추적하고, 설치된 쓰기·시스템 정책을 확인한 기존 독립 유지보수 Receiver가 실제 작업을 실행한다. Receiver의 기존 Windows Startup 출처 증명은 유지하며 Watchdog가 Updater를 직접 실행하지 않는다. 기존 정확한 명세·CAS·Claim·백업·복구 계약을 재사용한다.
- C 시스템 작업: 기존 `pc-controller-s6-once`, `pc-controller-installed-recovery`는 같은 독립 실행기에서 처리한다. `pc-maintenance-handoff`, `pc-independent-installed-recovery`는 기존 독립 Watchdog 트랜잭션과 원장을 그대로 사용한다. 해당 요청의 기존 본문·필수 라벨·정확한 효과 명세는 유지한다.
- 새 기능은 등급 허용목록을 추가 승인받지 않는다. 실제 작업 구현이 없는 임의 제목·명령을 자동으로 실행하지 않는다. Windows 관리자 권한이 필요한 작업은 Windows의 정상 관리자 실행·승인 경로가 필요하며 이 정책은 권한 상승을 우회하지 않는다.

## 설치 및 증거

초기 16개 모듈의 A/B/C 정책 활성화 후, 현재 Main의 분리된 관측 모듈과 외부 Runtime manifest 바인딩을 포함한 완전한 번들로 갱신한다. 새 설치 승인 scope는 `OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION`이며 기존 읽기 전용 승인 scope로 쓰기 기능을 활성화하지 않는다. 사용자의 이번 지시가 해당 확장의 승인 근거다. 기존 7파일 유지보수 실행기의 독립 접수 어댑터를 먼저 적용한 뒤 Watchdog 정책을 활성화한다.

상태: `INDEPENDENT_CONTROLLER_STATUS.json`. 개별 durable 영수증: 기존 보호 영수증 디렉터리의 `independent-job-<Issue 번호>.json`. 완전한 A 결과·B 실행 원장은 PC에 보존하고 GitHub에는 고정 상태만 게시한다. 전송 실패는 영수증부터 전송을 재개하며 실제 효과를 반복하지 않는다. RUNNING/UNKNOWN 결과는 자동 재실행하지 않는다. 실행 전 슬롯·설치 대기만 같은 요청으로 이어서 처리한다.

소스/fixture 검사와 실제 운영 설치·실행 확인은 구분한다. 이 문서만으로 운영 활성화를 완료했다고 판정하지 않는다.

## 독립 실행 신원

첫 실제 요청 #5075는 기존 Engine의 Supervisor nonce 검사에서 `SUPERVISOR_OWNERSHIP_UNVERIFIED`로 중단됐다. 원본은 재실행하지 않는다. 독립 Engine 연결은 Supervisor 환경변수를 위조하지 않고, 현재 Watchdog PID·nonce·설치 정책·실행 소스 해시를 직접 검증한다. 일반 PC Job의 Supervisor 검사와 공유 요청·자원 잠금은 그대로 유지한다.

B/C 실제 실행은 기존 독립 Receiver 프로세스에서 진행하고 Watchdog는 동일 요청의 검증된 원장만 추적한다. 결과 대기는 원장 관찰로 재개하며 Updater를 새로 실행하지 않는다. 실행기 출처 검사를 삭제하거나 Supervisor·Receiver 신원을 위조하지 않는다.

## 2026-12-04 작업 제한 적용 기준 및 결과 반환

사용자 지시에 따라 A/B/C 등급 자체, 과거 사건 전용 조건, 반복 Owner 승인, 일반챗 사용 여부를 추가 실행 제한으로 사용하지 않는다. 지원 여부는 현재 설치된 실행 어댑터로 판단하며, 미구현 기능을 권한 부족이라고 보고하지 않는다. 인증·민감정보 보호·무결성·자원별 잠금·중복 실행 방지는 유지한다. 임의 명령이나 모든 PC 파일의 공개를 허용하는 의미가 아니다.

기존 `pc-independent-job`의 `writer-publication-evidence-readonly` 결과는 실행 상태만으로 축약하지 않고 Writer의 실행 시각·소스와 물가 계산 상태·누락 지표·고정 실패 사유를 독립 영수증에 반환한다. 전달 실패는 저장된 영수증에서 회수하며 업무를 재실행하지 않는다. `PASS`는 조회 성공이며 `w01.status=PARTIAL`은 계산 미완성이다. 코드 병합과 실제 설치·회수 검증은 구분해 기록한다. 이 개선은 다른 미구현 읽기·쓰기 어댑터의 구현 완료를 뜻하지 않는다.

새 저장자료 연구 함수의 실행은 [공통 연구 실행 계약](independent-research-execution.md)을 사용한다. 기존 고정 A operation에 매번 함수를 추가하거나 운영 PC Codex 수동 실행을 기본 경로로 요구하지 않는다. 실행 소스와 입력 범위는 요청에 명시하며 비공개 결과 보호 및 실제 자동 회수 증거를 유지한다.
