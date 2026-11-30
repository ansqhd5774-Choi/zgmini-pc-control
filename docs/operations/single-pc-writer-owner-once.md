# #4773 / #4135 단일 PC Owner Writer B

두 PC Native Publisher/보호 정책 교체를 재활성화하지 않는다. 기존 승인된 `us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json` (SHA256 `c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda`)의 4파일 설치만 현재 Owner 로컬 세션에서 수행한다. 신규 범용 Writer 입구가 아니다.

현재 Main의 깨끗한 제어 checkout에서만 `writer-b/single-pc-owner-once.mjs`를 사용한다. CLI는 실제 GitHub API에서 로그인 Owner, 고정 저장소 ID/Owner ID, 열린 Owner Issue, `pc-writer-single-pc-owner-once` 제목과 같은 이름의 opt-in 라벨을 확인한다. Issue body는 기존 7필드 Writer 요청이며 정확한 승인 경로·해시와 새로운 UUID를 포함한다. 과거 #4135 원요청, consumed 310c 요청, 철회 f893 요청은 거부한다.

후보 checkout은 기존 승인 candidate SHA에 정확히 고정된 별도 임시 경로여야 한다. Issue에 명령·파일 경로·실행 옵션을 추가하지 않는다. 로컬 CLI는 GitHub Actions/Runner 세션과 PC 외의 호스트를 거부한다. 기존 Private Issue / Native proof admission은 변경하지 않는다.

1. `node writer-b/single-pc-owner-once.mjs --preflight ISSUE_NUMBER ABSOLUTE_CANDIDATE_ROOT`: 실제 PC와 후보의 기존 preimage/import 검사를 수행하며 PC 설치 쓰기는 0이다.
2. preflight PASS 이후 같은 Issue에 대해 `--execute`를 정확히 한 번 실행한다. 기존 shared lease, natural-idle, 단회 journal, 백업, 최종 CAS, Task 복원, Config/4파일 검증과 rollback을 그대로 사용한다.
3. 불명/실패이면 journal·현재 상태부터 확인한다. 소비된 요청을 반복하지 않는다. Provider/DB/D1/Task 정의 변경·ACL·Native 보호 정책 교체 권한은 추가되지 않는다. Core Task의 기존 잠시 중지/원상복귀 계약은 유지한다.

Source/CI 성공은 실제 Writer 설치 성공이 아니다. 최종 상태는 `WRITER_B_INSTALLED_VERIFIED`와 실제 HEAD/Config/4파일/Task 복원 readback으로 확인한다.
