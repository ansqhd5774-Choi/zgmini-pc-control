# 두 PC 프로세스 운영 상태 관측 — 역사 보관

> **현행 실행 지침 아님 (2026-12-03 정리):** 단일 PC의 필요한 프로세스·등록 상태만 현행 허용 operation으로 관측한다. [PC 운영 정본](PC_OPERATING_SYSTEMS_CANONICAL.md). 이전 두 호스트의 프로세스 수·PID는 관측 시점 증거다. [개정 전 불변 원문](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/f180552c56b9a84ff1fc75e140814a4e35a11953/docs/PC_PROCESS_INVENTORY_READONLY.md). 아래는 당시 관측·계획·실행 기록이며 새 요청·설치·승인·검증의 근거로 사용하지 않는다.

## 당시 기록

## 목적과 범위
기존 운영 PC와 격리 공통 대기열 PC의 프로세스·시작 등록·서비스·예약 작업을 **각 PC의 기존 Runner**에서 읽기 전용으로 한 번 조회한다. CPU/RAM/스토리지/Windows 버전의 이전 확정값은 docs/PC_HOST_INVENTORY_READONLY.md 및 각 Issue 원본을 재사용한다. 기능 개발/Controller 변경/수집/DB/D1 게시/운영 Task 변경은 수행하지 않는다.

## 정식 요청
- 제목: pc-process-inventory-readonly
- 운영 PC: {"schema":"ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1","operation":"process-inventory-readonly","requestId":"<FRESH_UUID>","role":"operating"}
- 공통 인계 PC: 동일하되 role=handoff, 다른 고유 UUID를 사용한다.
- 요청 본문 필드는 정확히 schema/operation/requestId/role 네 개다. Issue·요청은 승인된 user만 작성한다.
- 기본적 Runner/호스트 검증은 기존 도구에서 재사용한다. 운영 PC는 호스트 PC + zgmini-pc-01~06, 공통 인계 PC는 DESKTOP-N62L0NG + zgmini-handoff-ci-spare-01 고정.

## 실측 필드와 정보 최소화
- Windows 표준 CIM 읽기 전용 Win32_Process: **전체 프로세스 개수 + 지정한 프로세스 이름별 전체 집계(processCounts) + 실행 프로세스 이름/PID/PPID/session/Working Set MiB(최대 60 상세)**. 상세 60개는 Runner.Listener/Worker → WScript → Node → PowerShell → CMD 순 우선한다. 전체 지정 프로세스가 60개를 넘더라도 이름별 전체 집계는 보존한다.
- 동일 CIM의 ZGMINI/Actions Runner 관련 서비스명·상태·시작 형태(최대 24).
- 이름이 ZGMINI로 시작하는 예약 작업 이름·상태(최대 48). 명령·인수·트리거 원문을 게시하지 않는다.
- #1018 기존 공급자 제거 판정에 필요한 고정 `ZGMINI-PC-MarketParquet-ETF` Task XML의 로컬 해시, Enabled 상태, 정확 단일 E: 데이터/프로젝트 launcher 파일의 SHA256·basename·실행형식만 `marketParquetTaskSource`에 추가한다. 원본 XML·명령행·인수·비밀·파일 바이트는 반환하지 않는다. 경로/작업이 모호하면 `STATE_UNKNOWN`. Task 수정·정지·재설정·Provider 접근은 절대 수행하지 않는다.
- 사용자 Startup 폴더에서 ZGMINI로 시작하는 **파일 이름만**(최대 24). 파일 본문, 전체 경로, 계정명은 반환하지 않는다.
- 명령줄, 환경변수, 프로세스 토큰, 시리얼번호, IP/MAC, 사용자 개인정보, 계정 식별자, 인증·원자료·DB는 조회·전송하지 않는다.
- PowerShell/CIM에서 접근 실패 시 PARTIAL과 안전 코드만 반환한다. 실패 stderr 원문을 로그/결과로 내보내지 않는다.
- JSON/TXT는 GitHub 원자적 게시기에서 단일 commit + 원격 동일바이트 2/2 재조회한다. 원본 Issue 댓글은 부가 수신증거다. 자동 재시도 0회.

## 결과 분류
PASS/PROCESS_INVENTORY_COLLECTED는 **한 시점에 프로세스 정보를 수집**했다는 증거다. Windows Service 관리/전체 프로세스 인과관계/실제 복구 성공/부팅 후 자동 시작을 증명하지 않는다. 해당 도메인의 부분 실패는 결과의 serviceStatus,taskStatus,startupStatus로 별도 기록한다.

본 도구는 #996의 C급 NO-GO, ISO_ONLY_PASS, Controller 설정, WIM/ISO, Core 및 Writer 운영을 변경하지 않는다.
## W06 고정 Task 트리거/액션/최근 실행 읽기 — 별도 선택형 probe

운영 PC의 기존 `pc-process-inventory-readonly` Issue 계약에 `"probe":"w06-cnn-task-cadence-readonly"` 하나만 추가한 별도 단회 A를 사용한다. `role=operating`만 허용하고 Task 이름·경로·명령어를 요청에서 입력받지 않는다. 기존 Workflow와 Runner만 사용하며 Windows Task/주기/액션을 변경하지 않는다.

`Get-ScheduledTask`와 `Get-ScheduledTaskInfo`로 이름이 ZGMINI로 시작하는 최대 48개 Task의 Enabled/State, trigger 개수와 반복 초, 실행 파일의 범주, 액션 인수에 `local-cycle.mjs --cnn-minute` 두 리터럴이 존재하는지, 최근/다음 실행시각 및 종료 코드를 조회한다. 전체 인수·경로·XML·환경변수·계정·공급자 정보는 출력하지 않는다. 간접 VBS/CMD 호출의 내부 실행 경로는 이 조회로 확정되지 않는다. 간격 60초와 인수 리터럴 확인은 **실제 60초 자연 실행, 성공적인 HTTP·SQLite·D1 게시 증거가 아니다**. 불명확한 trigger/Task 정보는 PARTIAL/STATE_UNKNOWN으로 유지한다. 승인 없는 신규 Task·기존 Task 변경·공급자 호출·DB/D1 쓰기는 0건.

## W05 #2821 과거 복구 CAS 및 Checkout 해시 — 별도 선택형 probe

일반 프로세스 인벤토리에서는 과거 #2821의 고정 Ledger/Owner/Recovery marker/Host/백업 스냅샷과 로컬 Checkout 5개 소스 해시를 읽지 않는다. 일반 인벤토리는 현재 maintenance 및 Lease 상태를 계속 관찰한다. 과거 #2821의 상세 증거가 실제로 필요할 때만 운영 PC에서 다음 고정 probe를 별도 요청한다.

```json
{"schema":"ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1","operation":"process-inventory-readonly","requestId":"<FRESH_UUID>","role":"operating","probe":"w05-2821-recovery-cas-readonly"}
```

이 probe는 고정된 #2821 CAS와 승인 파일 및 5개 Checkout 소스의 SHA-256을 읽기 전용으로 확인한다. 활성 `controller-install` 복구 Lease가 확인되지 않으면 CAS는 `STATE_UNKNOWN`으로 종료한다. 일반 인벤토리에서는 이 과거 증거를 자동 재수집하지 않는다. 복구 실행·Lease 해제·파일 변경 권한은 없다.

## C3160 Snapshot 이중 읽기 — 유지 사유

`c3160-rollback-cas-readonly`는 별도 명시 요청에서만 실행되며 일반 인벤토리 경로에 포함되지 않는다. Snapshot 및 현재 파일의 두 번 읽기는 각 읽기 바이트가 같은지 확인하는 변경 감지(CAS)다. 이를 제거하면 읽기 도중 파일 변경을 탐지하지 못하므로 현재 유지한다. 이 코드는 파일을 두 번 읽지만 SHA-256은 검증된 첫 번째 바이트에 대해 한 번만 계산한다. 따라서 이중 해시가 아니라 안정성 확인을 위한 이중 읽기다.


## #6200 고정 활성 Task 액션 지문 조회 — 별도 선택형 read-only probe

운영 PC의 기존 `pc-process-inventory-readonly` Issue 계약에 `"probe":"active-task-action-fingerprints-readonly"` 하나만 추가한다. 호출자는 Task 이름, 경로, 명령, 인수, 파일을 지정할 수 없다. 도구 내부의 고정 8개 allowlist만 순회한다.

Allowlist:
- `ZGMINI-PC-Breadth-R10V9-Publication`
- `ZGMINI-PC-Breadth-R10V9-Shadow`
- `ZGMINI-PC-CNN-Minute`
- `ZGMINI-PC-Configured-Themes`
- `ZGMINI-PC-GetMarketHistory-ETF`
- `ZGMINI-PC-Local-Core`
- `ZGMINI-PC-Local-Korea`
- `ZGMINI-PC-US-Breadth-R1`

반환은 Task 이름/상태/Enabled, trigger 수와 반복 초, 마지막·다음 실행시각 및 LastTaskResult, action 수와 안전한 action kind, Task XML SHA-256, Execute+Arguments 조합의 SHA-256, 그리고 인수에서 유일하게 추출된 script 후보의 허용 root class·확장자·basename·파일 SHA-256으로 제한한다. 파일은 DATA/PROJECT/RUNTIME/SYSTEM의 고정 범위만 읽고 1MiB 제한, reparse-point 거부, 길이·시간·SHA 이중 읽기 일치를 요구한다. 후보 경로가 없거나 여러 개면 NOT_FOUND/AMBIGUOUS/UNKNOWN으로 남긴다. 원문 XML·Execute·Arguments·전체 경로·WorkingDirectory·계정·환경변수·명령행·파일 내용은 결과에 포함하지 않는다.

이 probe는 조회 당시의 Task action identity와 bounded launcher/source 후보만 확인한다. Task 실행 성공, 공급자 통신 성공, 수집·파싱·저장·계산·게시 성공을 뜻하지 않는다. 이 증거를 #1980 활성 공급처 레지스트리에 연결할 때도 consumer role/result lineage는 별도 증거가 필요하다.

금지: Task 실행·활성/비활성·등록/수정, 프로세스 종료, 공급자 호출, SQLite/DB/D1 열기·쓰기, 네트워크 조회, 스케줄 변경, 공개 집계/화면 반영. 운영 읽기 결과는 기존 JSON/TXT 원자적 결과쌍과 requestId/runId/Runner provenance 계약을 그대로 사용한다.
