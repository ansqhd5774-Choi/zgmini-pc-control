# 전체 PC 작업 모니터

특정 연구에 한정하지 않는 로컬 읽기 전용 모니터다. ZGmini 수집·계산·게시 프로세스, Controller/Watchdog/유지보수 수신기, Runner, 최근 결과와 예약 작업, 전체 PC 메모리를 한 화면에서 관찰한다. 일반챗이나 Actions 요청이 없어도 실행되는 예약 작업을 포함한다.

운영 PC의 설치 위치:

```powershell
& 'E:\ZGmini\automation\pc-monitor\pc-work-monitor.ps1'
```

CMD에서는 `E:\ZGmini\automation\pc-monitor\pc-work-monitor.cmd`를 실행한다. 탐색기에서 CMD 파일을 더블클릭해도 된다. 기본 5초 간격이며 `Ctrl+C`는 모니터만 종료한다. 관리자 권한·새 서비스·Runner·예약 등록은 필요하지 않다. GitHub 한도 표시에는 기존 gh CLI 인증이 필요하며, 조회가 실패해도 로컬 관찰은 계속한다. 운영 작업 종료·재실행·설정 변경·원자료 다운로드를 수행하지 않는다. 연속 콘솔 모니터는 세션 내 mutex로 중복 실행을 방지한다.

한 번만 조회하거나 기계적으로 읽으려면:

```powershell
& 'E:\ZGmini\automation\pc-monitor\pc-work-monitor.ps1' -Once
& 'E:\ZGmini\automation\pc-monitor\pc-work-monitor.ps1' -Once -Json
```

## 화면 해석

- 실행 중 작업: PID·부모 PID, 작업명·현재 하위 실행 단계, 경과 시간, 실제 RAM·전용 커밋, 최근 CPU/입출력 변화.
- 화면을 `현재 업무·기타 실행`, `정기 반복 작업`, `상주 감시·대기`로 분리한다. 정기 작업은 실제 실행 중인 예약의 실행 경로·시작 시각과 프로세스 부모 계보를 대조해 자식까지 같은 묶음으로 표시한다. 공통 node.exe나 파일명만으로 분류하지 않으며, 출처가 확인되지 않은 실행은 현재 업무·기타에 남긴다. 정기 작업의 주기·묶음 시작 시각·메모리 합계를 표시한다.
- 작업별 화면 번호는 모니터 세션 안에서 고정되며 GitHub Issue 번호와 다르다. 각 작업에 실제 프로세스 시작 시각·PID를 함께 표시하고, 검증된 진행 기록이 issueNumber를 제공할 때만 GitHub 요청 번호를 추가한다. 모니터를 다시 열면 화면 번호는 새로 부여된다.
- Controller·수신기: 기존 상태와 기록 경과 시간. 오래된 HEALTHY는 현재 정상으로 단정하지 않는다.
- 최근 결과: 기존 last-run·독립 작업 영수증·유지보수 원장을 수정 시각순으로 제한 조회한다. 과거 결과를 현재 실행의 진행률로 붙이지 않는다.
- 전체 메모리: Chrome·ChatGPT 등 다른 앱도 함께 표시한다. PrivateMB는 페이지 파일을 포함하는 전용 커밋이며 물리 RAM과 다르다.
- 예약 작업: 실제 Windows 예약 상태, 마지막 실행·다음 실행 시각, 마지막 반환값. Runner Listener의 존재는 온라인 통신이나 실제 Actions 실행 성공의 증거가 아니다.

현재 단계는 실행 중인 자식 스크립트까지 자동 표시한다. CPU/IO 활동은 계산 활동의 관찰이며 정상 진행·완료의 증거는 아니다. 변화가 없으면 `대기/정체 미확정`으로 표시한다. 모니터를 켜기 전의 활동 시각은 추정하지 않는다.

## 공통 진행 기록 연결

처리량을 기록하는 어떤 작업도 다음 공통 구조를 제공하면 같은 모니터에서 표시된다. 작업마다 별도 모니터를 만들거나 등록할 필요가 없다. 아직 기록을 제공하지 않는 기존 작업은 `진행 기록 미제공`이며 임의 퍼센트를 생성하지 않는다. 이 모니터 설치가 모든 기존 프로그램 내부에 세부 진행 계측을 삽입했다는 의미는 아니다.

생산자가 `E:\ZGmini\automation\work-progress\<PID>.json`에 원자적으로 최신 상태만 기록한다. 로그를 계속 추가하지 않는다. 원자료·인증정보·전체 실행 인자를 넣지 않는다.

```json
{
  "schema": "ZGMINI_WORK_PROGRESS_V1",
  "pid": 1234,
  "startedAt": "2026-12-04T09:00:00.000Z",
  "at": "2026-12-04T09:00:30.000Z",
  "title": "공식자료 처리",
  "stage": "종목 식별자 대조",
  "completed": 250,
  "total": 1000
}
```

`startedAt`은 실제 프로세스 시작 시각이다. PID와 시작 시각이 현재 프로세스와 일치해야 한다. 최근 진행 보고가 90초를 넘으면 오래된 보고로 표시하며 과거 퍼센트를 현재 진행으로 표시하지 않는다. 전체 처리량을 모르면 total을 생략한다. 0건 처리·전체 0건·미제공을 구분하며 음수·초과·문자열·비정상 수는 진행률로 사용하지 않는다.

## 부하와 검증

콘솔 화면은 기존 GitHub CLI로 `api --hostname github.com rate_limit`을 비동기 조회한다(60초 간격, 10초 제한, 자체 조회 자식만 종료). REST/GraphQL 잔여량 및 캐시의 관측 소모 속도를 표시한다. Ollama `/api/version` 및 AI Router `/health`의 localhost HTTP 확인도 60초 간격으로 수행한다. `-Json`은 화면 렌더링을 호출하지 않으므로 이 화면 전용 네트워크 확인을 시작하지 않는다. 운영본의 기존 하단 안내 `GitHub 호출 없음`은 구형 문구이며 실제 동작은 위 조회 계약을 따른다. 파일은 지정된 상태 디렉터리만 조회하고, 원자료 디렉터리를 재귀 탐색하지 않는다. 256KiB 초과 JSON·reparse 경로는 읽지 않고 파일 변경 시각 캐시를 사용한다. 상태 파일 일부가 없거나 기록 중이어도 다른 관찰을 계속한다. JSON 출력에도 전체 CommandLine·환경변수·설정·원자료를 넣지 않는다.

회귀 검사는 `powershell.exe -NoProfile -File tests/pc-work-monitor.test.ps1`로 실행한다. 설치 후 `-Once -Json`과 실제 콘솔 화면을 확인한다. 이 모니터는 관찰 도구이며 설치/수집/계산의 새로운 선행조건이 아니다.

## R1 — 일시적 차단의 관측 분류 (#6727)

`Get-ZgV8StatusRow`에서 다음 두 가지 정확한 component/status/code 조합만 별도 분류한다. 실행기의 원본 상태, admission, ACL, lease, CAS, claim 및 복구 권한은 변경하지 않는다.

| 대상과 코드 (BLOCKED) | 첫 관측 | 지속 관측 |
| --- | --- | --- |
| 독립 CAS / CONTROLLER_TRANSITION_ACTIVE | OBSERVED | 생산자 보고 시각 기준 240초 이상 WARNING |
| 설치 복구 실행기 / INSTALLED_RECOVERY_ISSUE_INVENTORY_INVALID | OBSERVED | 두 번째 별도 보고부터 WARNING, 3개 이상 별도 보고 및 최초~최신 보고 120초 이상이면 FAULT |

보고 파일의 수정 시각 및 생산자 `at`의 유효 범위를 확인한다. 같은 `at`의 반복 읽기는 카운트하지 않으며 컴포넌트별 메모리에서 관측 이력을 유지한다. 정상·다른 상태, 누락 또는 유효 범위 이탈 시 기존 이력은 초기화될 수 있다. 모니터를 재시작하면 이력이 초기화된다. 관측 사이에 발생했다가 사라진 보고까지 복원하거나 실제 연속 실행 실패를 단정하지 않는다. 다른 오류와 과거/event-only 기록은 기존 분류를 유지한다.

운영 검증: 2026-12-11 KST 설치 전 SHA256 `F636ED1F95C941F7303A3DB1FDD8DC544493D38918F5328CA81BD584864332DD`, 설치 후 `6BA1ACF319369E5B541C8657608A5F3B42DFDCD46228896BC363EAD9FFBAAFF9`. 사용자 Windows 구문 및 13개 R1 시뮬레이션 통과, 02:07:10 콘솔 장애 0건, 설치 잠금 없음. 실제 재발 시 분류 동작은 미관측. 소스 동기화는 해당 운영 파일 바이트를 보존하고 회귀 테스트를 추가한다. 운영 재설치는 하지 않는다.

## 공급자 기능 판정과 통신 요청 이력 분리

기본 공급자 화면의 API/HTTP 정상·장애·부분·미확인 수와 상세 원인은 같은 functional-provider 증거를 사용한다. data-alert-state.json의 미해제 route 기록을 별도 장애 목록으로 합치지 않는다. 같은 route의 후속 성공이 없으면 보존되는 원장이므로, 현재 기능 전체 장애나 복구 실패를 뜻하지 않는다. 개별 요청 실패를 정상으로 바꾸거나 원장을 삭제하지 않는다.

통신 이력 조사는 기존 실행에 `-TransportDetails`를 추가한다. 예: `powershell.exe -NoProfile -File E:\ZGmini\automation\pc-monitor\pc-work-monitor.ps1 -TransportDetails`. 해당 보기에는 호스트·HTTP/transport 코드·미해제 경로 수·마지막 실제 관측 시각을 출력하며 기능 장애와 별도라고 명시한다. 기본 화면은 이 원장을 추가로 읽지 않는다. 실제 functional FAILED/PARTIAL/UNKNOWN 상세와 기능 증거 조회 실패는 계속 표시한다.

원인 확인: 운영 원장 8개 route가 SEC/Fed/CNN 3개 호스트로 묶여 기능 장애 0과 함께 붉은 장애 3개로 중복 출력됐다. SEC 4개는 SalesRevenueNet CY2025/2026 Q2/Q3 frame의 404, CNN은 /index/fearandgreed/graphdata TIMEOUT에 해당하는 fingerprint를 확인했다. Fed 3개는 코드 404와 관측 시각만 확인했으며 정확한 원문 경로·실제 기능 영향은 미확정이다. 기능 정상 집계는 이 개별 endpoint의 복구 증거가 아니다.

변경 검증: Windows PowerShell 모니터 회귀 126개 PASS. 정상 집계에 미해제 route를 장애로 추가하지 않음, 명시적 상세에서 코드·시각 보존, 실제 기능 실패 상세 유지, functional 조회 실패를 정상으로 표시하지 않음을 확인했다. 운영 원장·기능 판정 producer·Core·공급자 요청은 변경하지 않는다. 새 예약·설치 승인 Gate·provider 재호출은 필요 없다.
