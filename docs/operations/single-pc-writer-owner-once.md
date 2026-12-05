# #4773 / #4135 단일 PC Owner Writer B

**2026-12-05 Native Core 경로 (#5900):** 아래 기존 Owner/준비 CLI 이력은 보존한다. 실제 #6033 최초 등록과 #6036 전환은 로컬 Owner Native 경로, #6038 복원은 일반챗이 제출할 수 있는 기존 독립 B 7필드 경로로 검증됐다. 현행 Native 효과 명세·A·정확한 Git Blob SHA256·Receiver·실행 증거는 [불변 Core 운영 정본](immutable-core-release.md)을 따른다. 일반챗에 Windows 직접 접근, 가변 source helper 선설치 또는 기존 Core 종료를 요구하지 않는다. `--prepare`의 기존 범용 준비 결과만으로 Native 등록/Runtime 성공을 판정하지 않는다.

**2026-12-03 준비 단계의 원격 진입점:** 일반 ChatGPT는 [고정 독립 준비 요청](writer-b-execution-routes.md#독립-읽기-전용-준비-요청)을 사용한다. Watchdog의 독립 프로세스가 같은 인증된 Windows Owner 환경에서 기존 `--prepare`만 실행한다. 사용자에게 로컬 세션을 먼저 요구하거나 #68 협력 댓글을 실행 접수로 간주하지 않는다. 아래 로컬 전용 제약은 호출자 도구에 Windows 접근을 강제하는 조건이 아니라 실제 실행기의 신원·호스트 검증으로 유지한다. 설치 `--preflight`/`--execute`의 원격 수신은 이 준비 요청에 포함되지 않는다.

두 PC Native Publisher/보호 정책 교체를 재활성화하지 않는다. 기존 승인된 `us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json` (SHA256 `c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda`)의 4파일 설치만 현재 Owner 로컬 세션에서 수행한다. 이 기존 4파일 계약은 그대로 보존한다. 아래의 범위 명세 연결은 동일 로컬 Owner 인증에 한정하며 원격 Public B 수신 권한을 새로 열지 않는다.

현재 Main의 깨끗한 제어 checkout에서만 `writer-b/single-pc-owner-once.mjs`를 사용한다. CLI는 실제 GitHub API에서 로그인 Owner, 고정 저장소 ID/Owner ID, 열린 Owner Issue, `pc-writer-single-pc-owner-once` 제목과 같은 이름의 opt-in 라벨을 확인한다. Issue body는 기존 7필드 Writer 요청이며 정확한 승인 경로·해시와 새로운 UUID를 포함한다. 과거 #4135 원요청, consumed 310c 요청, 철회 f893 요청은 거부한다.

후보 checkout은 기존 승인 candidate SHA에 정확히 고정된 별도 임시 경로여야 한다. Issue에 명령·파일 경로·실행 옵션을 추가하지 않는다. 로컬 CLI는 GitHub Actions/Runner 세션과 PC 외의 호스트를 거부한다. 기존 Private Issue / Native proof admission은 변경하지 않는다.

1. `node writer-b/single-pc-owner-once.mjs --preflight ISSUE_NUMBER ABSOLUTE_CANDIDATE_ROOT`: 실제 PC와 후보의 기존 preimage/import 검사를 수행하며 PC 설치 쓰기는 0이다.
2. preflight PASS 이후 같은 Issue에 대해 `--execute`를 정확히 한 번 실행한다. 기존 shared lease, natural-idle, 단회 journal, 백업, 최종 CAS, Task 복원, Config/4파일 검증과 rollback을 그대로 사용한다.
3. 불명/실패이면 journal·현재 상태부터 확인한다. 소비된 요청을 반복하지 않는다. Provider/DB/D1/Task 정의 변경·ACL·Native 보호 정책 교체 권한은 추가되지 않는다. Core Task의 기존 잠시 중지/원상복귀 계약은 유지한다.

Source/CI 성공은 실제 Writer 설치 성공이 아니다. 최종 상태는 `WRITER_B_INSTALLED_VERIFIED`와 실제 HEAD/Config/4파일/Task 복원 readback으로 확인한다.

## 신규 범위 명세의 기존 로컬 Writer B 연결

기존 동일 Owner/저장소 ID/PC 호스트/깨끗한 Main checkout 조건을 유지한다. `--prepare`는 완료된 scoped A Issue를 받아 기존 보호 로컬 원장과 실제 현재 원본·후보·Task/launcher를 대조하여 전체 설치 명세를 메모리에서 준비한다. 출력은 `PREPARED_NOT_AUTHORIZED`, effectSha256 및 manifestSha256 등 안전한 요약만 포함한다.

기존 `pc-writer-single-pc-owner-once` 제목/라벨의 새 단회 B Issue는 `ZGMINI_PC_WRITER_SCOPED_LOCAL_B_REQUEST_V1`의 정확한 8필드(schema, requestId, chatId, operation, controlRepository, preimageIssueNumber, effectSha256, approvalManifestSha256)를 사용한다. 기존 UUID/Owner 인증과 철회/소모 요청 금지, 실행 전 정확한 두 해시 확인을 유지한다. approvalManifestSha256은 `--prepare`에서 산출한 완전한 로컬 명세의 해시이며 effectSha256은 Main의 대응하는 writer-effects 원문 해시다. 원본 PC 해시나 명세 본문을 공개 Issue에 넣지 않는다. A 조회는 기존 결과를 재사용하며 새 A 실행을 요청하지 않는다.

기존 `--preflight` 및 `--execute`는 이 명세를 같은 로컬 환경에서 재구성하고 B Issue 본문/신원을 재조회한 뒤 기존 Installer의 단회 실행을 사용한다. 준비 결과나 공개 명세만으로는 실행 불가하다. 변경된 원본/후보/Task/해시, 임의 추가 필드, 다른 Owner, 과거 소모 요청, 긴 drain opt-in은 거부한다. 기존 인증된 Windows 로컬 실행 환경 외에서는 실행하지 않는다. 별도 Runner/Workflow/원격 수신기/권한을 추가하지 않는다.

W01 #1832의 대상은 `approvals/writer-effects/w01-inflation30-1832.json` 및 기존 A #5437이다. 이 소스 계약의 CI와 실제 운영 준비/설치 성공은 구분한다.
