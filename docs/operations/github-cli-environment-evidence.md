# GitHub CLI 설치 증거와 실행환경별 판정

## 직접 확인한 사실 — 2026-12-17 / 운영 Windows PC

| 관측 | 실제 결과 | 증명 범위 |
| --- | --- | --- |
| `Get-Command gh` | Application, `C:\Program Files\GitHub CLI\gh.exe` | 이 PC·해당 셸에서 실행 파일 탐색 성공 |
| 해당 경로의 `Test-Path` | True | 해당 실행 파일 존재 |
| `gh --version` 및 절대 경로 `gh.exe --version` | `gh version 2.102.0 (2026-09-30)` | 실제 실행 성공. 버전은 관측값이며 고정 허용 버전 조건이 아님 |
| 절대 경로의 `gh api repos/ansqhd5774-Choi/zgmini-pc-control/pulls/8006` | `merged: true`, `merge_commit_sha: 5a72df3326cb01f07f07649f446e18f9bebd0b43` | 기존 인증으로 해당 저장소·읽기 endpoint 조회 성공. 모든 저장소·쓰기 권한을 증명하지 않음 |

선행 증거: [#8005 실제 완료 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8005#issuecomment-7805733399), [감사 보고서](failure-return-audit-20261217.md), [조회한 PR #8006](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/8006). 위 설치·실행·조회는 이번 지침 작성 때도 직접 확인했다. 새 설치·로그인·토큰 변경은 하지 않았다.

## 일반챗·Codex 공통 판정 규칙

1. 현재 대화에 CLI/셸 도구가 없으면 **현재 대화에서 CLI 직접 실행 미지원**으로 보고한다. 운영 PC의 미설치·오프라인·전체 실행 경로 부재로 확대하지 않는다. 기존 GitHub 연결 도구와 승인된 PC 실행 경로를 재사용한다.
2. 다른 컨테이너·원격 셸·격리 테스트의 `gh: command not found`는 **그 실행환경의 탐색 실패**다. Windows PC의 설치 상태를 대체하지 않는다.
3. 같은 PC에서도 `Get-Command gh` 실패는 먼저 PATH 탐색 실패로 구분한다. 필요할 때만 위의 이미 확인된 절대 경로를 확인한다. 파일이 보이지 않더라도 **해당 경로 미확인**과 **PC 전체 미설치**는 다르다.
4. 바이너리 실행 실패는 실행 권한·OS·파일 오류로, API 401/403/429는 해당 endpoint의 인증·권한·호출 제한 등 응답 문제로, 404는 대상·접근 범위 미확인으로 구분한다. 상태 코드만으로 정확한 원인을 확정하거나 재로그인·토큰 발급을 요구하지 않는다. 어느 것도 CLI 미설치의 증거가 아니다.
5. **미설치** 판정은 해당 PC에 대한 직접 조사·명시적 제거 이력 등 실제 근거가 있을 때만 갱신한다. 설치 상태를 직접 볼 수 없으면 **현재 환경에서 확인 불가**라고 범위를 한정한다. 다른 PC·계정·세션의 설치·인증을 보장하지 않는다.
6. 실제 제거·경로 변경·실행환경 변경 근거가 없으면 위 완료 증거를 재사용한다. 모든 작업마다 재검사·재인증·재설치를 요구하지 않는다. 새 승인·예약·Runner·Workflow·실행 Gate를 추가하지 않는다.

## 필요한 경우에만 사용하는 읽기 전용 확인

다음 예시는 Windows PowerShell 5.1용이다. 현재 증거를 확인한 작업을 다시 수행하라는 요구가 아니며, 실제 환경 변화가 있을 때만 같은 PC의 인증된 실행환경에서 사용한다.

```powershell
$ghCommand = Get-Command gh -CommandType Application -ErrorAction SilentlyContinue
$ghPath = if ($ghCommand) { $ghCommand.Source } else { 'C:\Program Files\GitHub CLI\gh.exe' }
if (Test-Path -LiteralPath $ghPath -PathType Leaf) {
    & $ghPath --version
} else {
    'CLI_PATH_UNVERIFIED' # 시스템 전체 미설치 판정이 아님
}
```

토큰·인증 헤더·환경변수 전체·자격증명 파일은 출력하거나 제출하지 않는다. 원래 인증된 읽기·쓰기 범위를 유지한다. 이 지침은 새로운 권한 부여가 아니다.
