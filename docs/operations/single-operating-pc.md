# 운영 PC 한 대 사용 — 2026-12-01

Owner 결정에 따라 현재 호스트는 `PC` / `E:\ZGmini` 한 대다. 물리 격리 PC의 GitHub Runner 등록을 폐기한다. 운영 Runner 6개는 같은 PC의 기존 병렬 좌석이며 PC 여섯 대를 뜻하지 않는다. 인계 진단·후보 선정·Queue Board는 동일 운영 PC의 기존 Runner 풀에 자동 배정한다. 그 외 기존 인계 접수 경로는 seat-06을 유지한다. 업무별 폴더·프로세스·lease와 기존 메모리 보호는 유지한다.

## 현재 실행 경로

- 일반 A 조회: 기존 `pc-job`과 운영 Controller.
- 지원되는 독립 A 조회 및 승인된 Controller 유지보수: 같은 PC의 독립 Watchdog / 유지보수기. 독립 Controller는 별도 물리 PC를 뜻하지 않는다.
- Writer B: 기존 운영 PC 승인 manifest / 정확한 preimage / 단회 실행 계약을 사용한다. 자동 CI Publisher의 과거 두 호스트 승인·소비된 요청을 재사용하지 않는다.
- 인계·진단·접수: 기존 Owner·저장소·이벤트·권한·중복 방지 조건을 유지하고 진단·후보 선정·Queue Board는 운영 Runner 풀을 사용하며 그 외 접수 경로는 기존 seat-06을 유지한다.
- PR 후보 소스 검사: 기존 Public source CI를 유지한다. 격리 PC 전용 Private PR CI 네 개는 폐기한다. 후보 PR 코드를 운영 PC에서 실행하도록 옮기지 않는다. 기존 Public CI 이외의 새 유료 서비스를 활성화하지 않는다.

## 폐기 범위

`ci-approval-controller-b.yml`, `ci-native-auto-publish.yml`과 격리 PC 전용 Private source CI 네 개를 실행 디렉터리에서 제거한다. 두 PC 인벤토리의 handoff·격리 서비스·WinPE 작업과 관련 PR 테스트 job도 제거하며 운영 PC 조회만 남긴다. 과거 Workflow 원문은 `tests/fixtures/retired-two-pc/workflows`의 역사 검증 fixture로만 보존한다. 현재 동작 검증은 `tests/single-operating-pc.test.mjs`로 구분한다.

`ZGMINI_CI_CONTROLLER_B_ENABLED`, Native A/B enabled와 Native B public/exec 플래그는 false다. 과거 `ci-approved-a-once.yml`, `ci-approved-writer-b-once.yml` 수신 Workflow도 비활성화한다. 폐기 Publisher의 원격 경로·정책 변수는 삭제한다. 기존 설치 정책·서명·영수증·원자료·복구 백업은 수정하거나 새 단일 PC 권한으로 재해석하지 않는다. 과거 두 호스트 설치 도구와 문서는 현재 설치 지시가 아니다. #4865와 기존 두 PC 관리자 패킷은 철회됐으며 실행하면 안 된다.

## 실제 확인과 남은 OS 정리

`single-operating-pc-readonly.yml`은 checkout이나 업무 실행 없이 `PC` / `zgmini-pc-06`과 기존 Node 실행 파일 존재만 확인한다. 이 PASS는 Writer 설치나 Provider/DB 작업 완료 증거가 아니다.

GitHub Runner 등록 삭제는 다른 물리 PC의 Windows 서비스·파일 삭제를 뜻하지 않는다. 원격 PC의 OS 정리는 아직 미검증이다. 이 호스트의 데이터·백업을 통째로 지우지 않는다. 현재 운영에 두 번째 PC가 필요하지 않으며, 원격 OS 정리는 현재 운영 PC 자동화의 완료 조건이 아니다.
