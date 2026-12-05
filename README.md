# ZGMINI PC Control

**Core 실행 버전·설치·복원 (#5900):** [실PC 검증된 불변 Core 운영 정본](docs/operations/immutable-core-release.md). 일반챗은 기존 독립 B Native 효과 및 검증된 영수증을 재사용한다. Legacy 조회/설치와 Native 경로를 구분한다.

**어닝 반복 계산 방지:** [검증 완료 입력 재사용과 실제 운영 증거](docs/operations/earnings-processed-input.md). SNAPSHOT_NOOP이어도 검증 완료 상태를 유지하며, 시장 DB 갱신만으로 SEC 대용량 원자료를 다시 읽지 않는다.

**전체 PC 작업 모니터:** [PowerShell/CMD 모니터](docs/operations/pc-work-monitor.md)에서 전체 메모리, 실행 작업·하위 단계·최근 활동, Controller/Runner·예약 작업·최근 결과를 확인한다. 실제 처리량을 보고하는 작업만 진행률을 표시하며 GitHub 반복 호출과 작업 재실행은 없다.

**새 저장자료 연구 함수 실행·상세 결과 회수:** [공통 독립 연구 실행](docs/operations/independent-research-execution.md)의 `pc-independent-research`를 사용한다. 함수별 Controller 등록·설치나 운영 PC 수동 전달을 반복하지 않는다. 상세 결과 전체는 비공개 `zgmini-private-results`로 자동 전달하며, 일반챗은 영수증의 `privateDelivery.repository/path`를 GitHub `fetch_file`로 읽는다. 항목별 반환 개발·기존 계산 재실행은 불필요하다.

**Controller 작업의 공식 진입점:** [운영·갱신 재사용 절차](docs/operations/controller-operation-runbook.md) — Manifest 구성, 의존성, 최소 변경, 독립 운영 반영, 실제 실행, 기록의 재사용 기준과 완료 증거. 현행 대상은 [운영 PC 한 대](docs/operations/single-operating-pc.md), 실행은 [독립 A·B·C 계약](docs/operations/independent-controller-abc.md)을 따른다. 아래 날짜가 있는 설치·두 PC 설명은 당시 이력이며 현행 계약을 대신하지 않는다.

일반챗의 GitHub 작업 요청을 사용자 Windows PC에서 실행하고 결과를 자동 회수하는 제어 저장소. Public 운영에서도 원자료·비밀정보·민감 경로를 게시하지 않으며 실제 요청별 인증·보호 계약을 적용한다.

**공통 정본:** [docs/PC_AUTOMATION_STANDARD.md](docs/PC_AUTOMATION_STANDARD.md) (현행 단일 PC·효과별 인증 및 Owner 승인 정책). 현재 업무를 수행하고 이번 결과를 보고한다. 과거 설치·복구 증거는 필요한 범위에서 재사용하며 신규 성과로 반복 보고하지 않는다.

**시작 지침:** [docs/GENERAL_CHAT_START.md](docs/GENERAL_CHAT_START.md) · [단일 PC 운영·프로세스 정본](docs/PC_OPERATING_SYSTEMS_CANONICAL.md) · [허용목록](config/operations.json)

**여러 작업의 공용 설치:** [적용 대기열 운영 방침](docs/CONTROLLER_APPLY_QUEUE.md). 독립 개발·실행은 병렬로, 공용 Controller·유지보수기 및 동일 PC Core 운영 checkout의 공유 변경만 단일 원장·자원별 담당으로 조정한다.

## 구조

일반챗 → 등록 GitHub Issue → 지원되는 독립 Controller/Watchdog·Maintenance Receiver 또는 기존 Actions/운영 Runner 6개 → 고정 실행 계약 → 원본 원장·JSON/TXT·Issue 보조 댓글.

- 자동화 인프라 작업만으로 기존 공개 zgmini·Core/Korea 및 별도 승인 기능·SQLite·D1·자동배포를 변경하지 않는다. 별도로 승인된 업무의 게시·배포 등은 해당 업무 계약과 검증된 실행 경로를 따른다.
- Runner별 `_work`, job workspace, TEMP, 결과 및 request 원장을 분리한다.
- 독립 A급 진단은 병렬 가능하며 heavy 테스트는 별도 lease와 메모리 gate를 사용한다.
- 임의 CMD/스크립트/테스트 파일/작업 경로를 요청 인수로 받지 않는다.
- 원격 제어 저장소의 write 권한은 신뢰 경계다. 이 계정 권한을 가진 사용자는 workflow도 바꿀 수 있으므로 Windows sandbox와 동일하다고 주장하지 않는다.
- PC 운영 효과는 기존 self-hosted/독립 경로를 사용하고 작은 결과 파일·댓글을 쓴다. 기존 Public Hosted source CI의 검사·Artifact 계약은 유지하며 유료 도구나 추가 비용 저장을 임의 도입하지 않는다.

## 운영 상태

**2026-11-02: A급 자동 실행 기반 실PC 검증 완료.** Runner6개 Online, 6좌석 실제 동시 실행, 고정 테스트18개, Core 읽기 전용 조회, TXT/JSON·댓글 자동 회수, 오류·timeout·중복 차단, 전용 listener 재시작/재연결을 확인했다. 세부 증거는 [docs/INSTALLATION_RESULT.md](docs/INSTALLATION_RESULT.md), 설치·중지는 [docs/INSTALL_AND_ROLLBACK.md](docs/INSTALL_AND_ROLLBACK.md)를 따른다.

2026-11-02 당시 ZGMINI ChatGPT 프로젝트 공통 지침에 자동 요청 경로를 저장·재조회했다. 이는 당시 증거이며 GitHub 변경이 현재 프로젝트 설정에 자동 반영된다는 의미가 아니다. **ZGMINI 프로젝트 안의 새 일반챗**에서 GitHub 도구와 이 지침을 사용한다. 프로젝트 밖 새 대화에 권한/지침이 자동 주입됐다고 주장하지 않는다.

승인된 공통 테스트 source: `a735e4edff07409f952dcb6cd09a03791a95c094` (`codex/theme-fear-greed-integration-20261025`). 실제 host manifest와 같을 때만 실행한다. 새 작업 코드는 별도의 executable 승인/설치 검증 없이 PC에서 자동 실행하지 않는다.

## 중지·복구

먼저 GitHub Actions에서 `ZGMINI PC Job` workflow를 비활성화하면 해당 Workflow의 새 요청 수신이 멈춘다. 독립 수신 경로의 중지는 해당 운영 계약을 따른다. 실행 중인 job은 결과를 먼저 확인한다. 기존 Core 프로세스나 lock은 건드리지 않는다.

PC 부팅 후 자동 연결 방식, 사용자 최초 설정, 전용 supervisor와 Startup 해제 방법은 `docs/INSTALLATION_RESULT.md`의 실제 설치 방식을 따른다. 기존 CMD 수동 경로는 폐기하지 않는다.

## 승인된 Controller 자동 갱신 — 실PC PASS

2026-11-03 [Issue #44](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/44)에서 GitHub 요청만으로 Controller `b77a333…` 갱신, 새 Listener 6개 연결, Core 보호 및 [진단 #45](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/45)의 PASS와 TXT/JSON/댓글 회수를 확인했다. 당시 유지보수 실행 source는 `c96d4ac…`다. 이후 작업은 [자동 업데이트 계약](docs/CONTROLLER_AUTO_UPDATE.md)을 재사용하며 최초 설치를 반복하지 않는다. 일반 pc-job에 updater 명령을 넣지 않는다.
