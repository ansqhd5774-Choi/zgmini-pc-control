# 전체 PC 작업 모니터

특정 연구에 한정하지 않는 로컬 읽기 전용 모니터다. ZGmini 수집·계산·게시 프로세스, Controller/Watchdog/유지보수 수신기, Runner, 최근 결과와 예약 작업, 전체 PC 메모리를 한 화면에서 관찰한다. 일반챗이나 Actions 요청이 없어도 실행되는 예약 작업을 포함한다.

운영 PC의 설치 위치:

```powershell
& 'E:\ZGmini\automation\pc-monitor\pc-work-monitor.ps1'
```

CMD에서는 `E:\ZGmini\automation\pc-monitor\pc-work-monitor.cmd`를 실행한다. 탐색기에서 CMD 파일을 더블클릭해도 된다. 기본 5초 간격이며 `Ctrl+C`는 모니터만 종료한다. 관리자 권한·GitHub 연결·새 서비스·Runner·예약 등록은 필요하지 않다. 작업 종료·재실행·설정 변경·원자료 다운로드를 수행하지 않는다.

한 번만 조회하거나 기계적으로 읽으려면:

```powershell
& 'E:\ZGmini\automation\pc-monitor\pc-work-monitor.ps1' -Once
& 'E:\ZGmini\automation\pc-monitor\pc-work-monitor.ps1' -Once -Json
```

## 화면 해석

- 실행 중 작업: PID·부모 PID, 작업명·현재 하위 실행 단계, 경과 시간, 실제 RAM·전용 커밋, 최근 CPU/입출력 변화.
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

GitHub/API 폴링은 0회다. 파일은 지정된 상태 디렉터리만 조회하고, 원자료 디렉터리를 재귀 탐색하지 않는다. 256KiB 초과 JSON·reparse 경로는 읽지 않고 파일 변경 시각 캐시를 사용한다. 상태 파일 일부가 없거나 기록 중이어도 다른 관찰을 계속한다. JSON 출력에도 전체 CommandLine·환경변수·설정·원자료를 넣지 않는다.

회귀 검사는 `powershell.exe -NoProfile -File tests/pc-work-monitor.test.ps1`로 실행한다. 설치 후 `-Once -Json`과 실제 콘솔 화면을 확인한다. 이 모니터는 관찰 도구이며 설치/수집/계산의 새로운 선행조건이 아니다.
