# Runner 재부팅 후 시작 복구

- 현상: 2026-12-16 부팅 후 운영 Runner 0/6. 이전 Supervisor PID와 기록된 두 자식은 모두 종료됐지만 마지막 heartbeat가 2/6이어서 Watchdog가 영구 대기했다. 수동 실행기는 과거 9a9f56c9 manifest pin을 현재 0d335722 설치본에 강제해 오류를 숨긴 채 거부했다.
- 수정: 이전 부팅 증거·원래 소유자/기록된 자식 종료·별도 WMI 운영 Listener/Worker 부재를 함께 확인할 때만 부분 기록을 복구한다. 같은 부팅/살아 있거나 재사용된 PID/확인 불가 프로세스는 계속 중단한다.
- 현재 Controller는 기존 독립 복구 경로의 hash-pinned public-controller-tree-readonly 검증기로 Main 명세·Git Tree/Blob·실제 파일을 확인한다. 과거 pin 자체를 새 버전의 영구 차단 조건으로 쓰지 않는다.
- 자동 복구와 수동 시작은 같은 검증 함수 및 runner-start-admission/원래 supervisor lease를 사용한다. 원래 종료 기록은 보관하며 다른 프로세스를 강제 종료하지 않는다.
- 수동 배포 파일: tools/runner-launcher/start-runners.cmd, start-runners.ps1, tools/runner-start-preflight.mjs를 기존 E:/ZGmini/automation/pc-launcher에 배치한다. 바탕화면 바로가기 대상은 유지한다. PS1은 Windows PowerShell 5.1용 UTF-8 BOM을 유지한다.
- Watchdog는 기존 승인된 current-bundle-refresh CAS/정상 Guardian 회전 경로로 반영한다. 무관한 설치 모듈 변경은 포함하지 않는다. 배포 전후 소스/manifest/ACL/복원 증거를 확인한다.
- 결과 기록: pc-launcher/last-start-result.json. 화면에 고정 실패 코드를 표시한다. 로컬 시작과 GitHub 연결 대기를 구분하며 6개 온라인 확인을 성공 기준으로 삼는다.

## 검증 범위

- 자동 검사: 부분 이전 부팅, 같은 부팅, PID 재사용/불명, 잘못된 source/helper/실행 파일, 중복 시작·Claim 보존, 무쓰기 사전검사, 기존 Standby 회귀.
- 현재 PC 읽기 전용 사전검사: 승인된 현재 Controller 검증 PASS, priorBootExit=true, NO_CONTROLLER_RUNNER_PROCESS를 확인했다. 이는 프로그램 실행 성공 증거가 아니다.
- 기존 회귀의 현재 보호 분기를 반영한 문자열 검사를 정정했다. 새 판단은 실제 반환값/바이트 보존/중복 배제로 검사한다.
- 최종 사용자 검증은 사용자가 기존 바탕화면 프로그램을 직접 실행한다. 자동화가 이를 대신 수행하거나 사용자 검증 PASS로 기록하지 않는다.

## 사용자 최종 확인

기존 'ZGmini 러너 실행' 바로가기를 한 번 실행한다. 상단의 '부팅 이력 · 현재 승인본 공통 검증 (2026-12-16)' 표시를 확인한다. 연결 대기 중에는 같은 프로그램을 반복 실행하지 않고 최대 4분 관찰한다. 정상은 'GitHub 6개 온라인 확인 완료' 및 6개 online이다. 이미 6개가 정상 실행 중이면 중복 시작 없이 같은 정상 판정이 나와야 한다.
실패/중단 코드가 나오면 추가 실행·관리자 실행·잠금 삭제를 하지 않고 화면의 코드와 last-start-result.json을 전달한다. 재부팅은 현재 열려 있는 작업을 보존해야 하므로 본 검증의 필수조건으로 요구하지 않는다. 사용자 확인 전 최종 상태는 MANUAL_VALIDATION_PENDING이다.
## 운영 반영 준비

- Main의 수정은 PR #7698에서 검증했다. Runtime artifact 23b0e16fba0dbfec501cde51addb657adb0b65e0은 현재 설치된 19개 CAS 모듈을 모두 그대로 보존하고 runner-watchdog.mjs만 바꾸는 선별 소스다.
- Main에만 있는 projection/fixed-readonly-bytes의 별도 변경은 운영에 섞지 않았다. Main의 해당 최신 코드를 되돌리지 않고, 검토된 artifact commit을 Main의 소스 계보에 명시적으로 연결한다.
- 기존 32파일 current-bundle-refresh 명세, 실제 19모듈 preimage, ACL, 현재 Controller/Receiver manifest, Core Task의 정확한 preimage를 사용한다. 새로운 Installer나 실행 경로를 만들지 않는다.
- 배포 준비 중 공통 함수로 서비스 시작을 요청했고, 현재 Supervisor 자식 6개/Watchdog HEALTHY를 확인했다. 바탕화면 바로가기를 실행하거나 사용자 최종 검증으로 대신 기록하지 않았다.
## 배포 전 남은 갱신 Claim 처리

#7700은 설치 원장 생성 전 종료했고 기존 버전·32파일 source·19모듈·ACL·현재 보호 상태는 변하지 않았다. 전역 active Claim이 2026-12-13 #7138의 종료된 PID를 가리킨다. 해당 원장은 READY2_AND_POSTCHECK_VERIFIED 이후 종료 확인이 미확정이며 당시 manifest/snapshot/owner를 묶은 POSTCHECK 증거가 있다.
기존 --reconcile-prior-admission 경로를 추가해 Main의 새 후속 명세가 지정한 원본 owner/approval/journal/checkpoint/snapshot 및 현재 보호 상태 해시를 모두 대조한 경우에만 전역 admission Claim을 보관한다. 현재 설치 bytes와 19모듈은 원래 목표 및 새 preimage와 같아야 하며 Guardian·정상 감시·비활성 설치 lease를 재확인한다. 과거 UNKNOWN을 PASS로 바꾸거나 설치·회전을 재실행하지 않는다. 완료 영수증은 재사용한다.