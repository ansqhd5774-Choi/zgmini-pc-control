# VS Code ptyHost 유휴 PowerShell 누적 조사 및 재발 방지

- **관련 장애**: `ansqhd5774-Choi/zgmini#2258` (`INSUFFICIENT_FREE_MEMORY_FOR_FULL_YEAR_TEST`)
- **조사 일시**: 2026-12-12 17:36~17:40 KST

## 1. 생명주기 전수조사
- VS Code `ptyHost` (`Code.exe --utility-sub-type=node.mojom.NodeService`, PID `36116`)가 통합 터미널 세션마다 `powershell.exe -noexit -command "...shellIntegration.ps1..."` 및 1:1 쌍 `OpenConsole.exe`를 생성함.
- 작업이 종료된 뒤에도 `-noexit` 셸이 닫히지 않고 유지되어 2026-12-11 11:29 ~ 2026-12-12 16:00 사이 총 **104쌍**이 누적됨.

## 2. 정상 작업 · 유휴 세션 · 고아 프로세스 구분
- **유휴 누적 세션 (94쌍)**: `PPID=36116`, `-noexit` + `shellIntegration.ps1`, 비콘솔 자식 프로세스 0개, 경과 시간 5분 이상.
- **자식 보유 세션 (10개)**: `PPID=36116`이지만 `git.exe` 등 자식 프로세스가 존재해 회수 대상에서 자동 제외.
- **정상 사용자 터미널 (1개)**: `WindowsTerminal.exe` (`PID 32748`) 산하 `powershell.exe` (`PID 15384`) — 보호 유지.
- **운영 자동화 (전원 보호)**: `ZGMINI_PC_CONTROL.vbs`, `supervisor.mjs`, `Runner.Listener.exe` 6개(`01~06`), `standby.mjs` 2개, `local-cycle.mjs`/`collect-local.mjs`, `zg-ai-router.mjs`, `zg-mcp.mjs` — `ptyHost`와 무관하며 전수 생존 확인.

## 3. 작업 종료 후 회수 여부 및 4. 재발 방지
- **확인 결과**: 작업 종료 후 자동 회수되지 않고 `ptyHost`에 잔류하고 있었음.
- **재발 방지 1**: VS Code 사용자 설정(`settings.json`)에 `"terminal.integrated.enablePersistentSessions": false` 적용.
- **재발 방지 2**: `tools/vscode-powershell-hygiene.mjs`로 보호 대상·자식 보유·최근 생성(`minIdleMs`) 세션을 엄격히 제외한 뒤, 개별 PID 단위로만 선별 회수 가능하도록 구현(일괄 강제 종료 금지).

## 5. 개선 전후 실측 비교

| 항목 | 개선 전 | 개선 후 | 변화 |
| :--- | ---: | ---: | ---: |
| `powershell.exe` | 107개 / 3,955.8 MB | 12개 / 588.6 MB | -95개 / -3,367.2 MB |
| `OpenConsole.exe` | 105개 / 719.4 MB | 11개 / 73.2 MB | -94개 / -646.2 MB |
| 페이지 파일 사용량 | 4,989 MB | 3,885 MB | -1,104 MB |
| 가용 RAM (전체 23.75 GB) | 3.16 GB | 2.89 GB (스왑 회수 직후) | -0.27 GB |
