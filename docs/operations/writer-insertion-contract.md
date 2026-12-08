# Writer 삽입 계약·운영 호환성 정본

## 같은 계약을 사용하는 실행 경로

검증의 정본은 `controller/preimage-manifest-contract.mjs`의 `validateInsertions`다. `controller/insert-only-patch.mjs`와 기존 `writer-b/insert-only-patch.mjs`는 그 **동일 함수**를 재사용한다. 독립 A의 기존 폐쇄 번들 경로 `tools/independent-writer/preimage-manifest-contract.mjs`는 정본의 바이트 동일 미러다. 별도 로직을 수정하지 않으며 CI가 바이트 불일치와 A/B 판정 불일치를 거부한다. 새 런타임 파일·Runner·예약을 추가하지 않는다.

## 의미와 안전 경계

삽입 문자열은 실제 LF로 끝나야 한다. 문자 두 개로 된 역슬래시+n은 LF가 아니다. 앵커에는 CR/LF/NUL이 없어야 한다. 정상 문자 r/n/0을 제어문자로 오인하지 않는다. 필드·개수·길이·전체 바이트·중복·허용 위치·파일 범위·원본/후보/결과 SHA·복구와 CAS는 유지한다.

실패 코드는 기존 `WRITER_B_INSERT_CONTRACT_STOP`을 유지하고 고정된 `WRITER_GUARD_CHECK`로 세부 원인을 반환한다. 원문 코드·앵커·원자료·인증정보를 공개하지 않는다. INSERT_OPERATION_SHAPE, INSERT_POSITION_UNSUPPORTED, INSERT_ANCHOR_RANGE, INSERT_ANCHOR_CONTROL_CHARACTER, INSERT_TEXT_RANGE, INSERT_TEXT_TERMINAL_LF, INSERT_TEXT_CONTROL_CHARACTER만 허용한다.

새 A의 Native AFTER 증거에 `insertionContractVersion=ZGMINI_WRITER_INSERTIONS_V1`을 기록한다. B는 명시된 미지원 버전을 효과 적용 전에 `WRITER_NATIVE_AFTER_CONTRACT_VERSION_STOP`으로 구분한다. 기존 유효한 버전 필드 없는 A 증거는 취소하거나 재검증을 강제하지 않는다. 이 계약은 해당 삽입 효과의 호환성 검사이며 무관한 개발·조회·다른 자원의 전역 Gate가 아니다.

## 운영 반영·검증 경로

1. 기존 Independent CAS Source Tests의 Linux·Windows 검사에서 정본/독립 미러, A/B 동일 함수, 정상·비정상 명세와 실제 #6433 명세의 판정 일치를 확인한다.
2. Main 병합을 운영 반영으로 간주하지 않는다. `MAINTENANCE_INSTALL.json.sourceSha`가 B의 격리 소스 checkout을 고정하므로 실제 Receiver source를 대조한다.
3. 기존 `ZGMINI_MAINTENANCE_HANDOFF_V2`, SEVEN_TO_SEVEN, 협조 종료·백업·원래 Startup 출처 검증을 사용한다. 기존 7파일 구조를 유지한다. 살아 있는 수신기를 강제 종료하거나 잠금·원장을 삭제하지 않는다.
4. 갱신 후 실제 설치된 Receiver source로 같은 승인 scope/effect 바이트의 **읽기 전용** 검증·AFTER 해시를 확인한다. 원본 #6433이나 같은 효과를 자동 재실행하지 않는다.
5. Controller A가 아직 구버전이더라도 이미 유효한 A 결과는 재사용한다. 같은 계약 버전의 실제 명세 판정 일치를 확인하고, 새 버전 필드가 운영 A에 반영됐는지는 별도로 보고한다.

## 실제 장애 원인 (#6433)

운영 Receiver source `f1f18cda3828b06993e926c9e89890df239699de`의 scope 검증기는 잘못 이스케이프된 별도 구현이었다. 실제 LF를 문자 역슬래시+n과 비교하고 앵커의 정상 r/n/0도 거부했다. 같은 checkout의 B 효과 삽입 검증기는 정상 구현이어서 scope와 effect 판정이 갈렸다. #6431 A는 PASS였고 #6433 B의 scope 단계에서 중단됐다. 이는 Owner 승인·PC 성능·공급자 거부가 아니다.

기존 오류 결과의 UNVERIFIED는 변경 없음이나 설치 성공의 증거로 취급하지 않는다. 실제 설치 원장·선택값·결과 회수를 확인한다. 이번 개선의 코드·검사·운영 반영 결과는 별도 최신 증거로 기록한다.

## 운영 반영·검증 완료 — 2026-12-09

- 구현 [PR #6435](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6435): 관련 검사 295/295 및 CI 12/12 PASS. 공통 검증과 폐쇄 번들 동일성은 기존 독립 소스 CI에서 계속 검사한다. 기존 권한 고정 Intake Workflow 바이트는 변경하지 않았다.
- 갱신 명세 [#6437](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6437), target `1584878c4bcfc22e1e012a0f5d2280d279374c57`. 기존 7파일 중 maintenance-contract.mjs 1개만 변경했다. 협조 종료·백업·Windows 출처·새 PID 재연결 결과는 `PASS / STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED`다.
- 실제 Receiver가 고정하는 source checkout을 기존 검증 경로로 만들고, #6433의 동일 승인 scope/effect를 읽기 전용으로 검사했다. A scope PASS, B effect PASS, 동일 함수 재사용 확인, 원본 2파일 BEFORE 및 AFTER 해시 모두 일치했다.
- Controller host·Writer config·Watchdog INSTALL·Core Task XML은 before/after 동일하다. 기존 7파일과 Startup 백업 해시 및 CI 정책 보존도 확인했다. 새 Receiver는 LISTENING이며 PID/Windows 출처가 확인됐다.
- 기존 #6431 A 증거를 재사용했다. A의 새 version 필드를 운영 Controller에 설치했다고 주장하지 않으며, 이를 위해 별도 Controller/Watchdog 갱신을 강제하지 않았다.
- **#6433 원본 Writer 설치는 재실행하지 않았다.** 이 완료는 공통 계약과 Receiver 개선 및 동일 명세의 비변경 검증이며 SEC 원자료 수집·설치 전체 완료를 뜻하지 않는다.
- [실제 검증 JSON](../../results/writer-insertion-runtime-parity-20261209.json). 과거 BLOCKED·UNVERIFIED 영수증은 보존하고 현재 개선 증거와 구분한다.

## Native Task 주기와 실행 인증 분리 — #6442

2026-12-09 #6442는 삽입 계약 통과 후 `WRITER_NATIVE_LAUNCHER_DRIFT_STOP`에서 중단됐다. 최초 Native 설치의 Task XML은 5분, 현재 Task는 30분 주기이며 나머지 XML과 launcher 파일은 동일했다. 주기 변경 주체는 확인하지 않았다.

Native 준비 단계는 설치 manifest가 인증하는 원본 `task.original.xml`의 해시를 먼저 검증한다. 유일한 Triggers/Repetition/Interval 값만 달라졌으면 현재 Task 전체 해시를 새 계획에 고정한다. Command·Arguments·Principal·Enabled·시작 시각·Duration 등 다른 변경은 계속 거부한다. 설치 직전에는 현재 XML 전체 해시를 다시 CAS 대조한다. Task를 수정하거나 이전 주기를 복원하지 않는다.

완료 검증은 삽입 검증만으로 끝내지 않고 기존 후보·A 영수증으로 `prepareNativeCoreRelease()` 전체와 `assertNativeAfterPreviewEvidence()`를 함께 실행한다. `PREPARED_NOT_AUTHORIZED`, `operationalWrites: 0`은 준비 성공이며 실제 설치 성공이 아니다. 중단된 원본 요청은 재실행하지 않는다. 코드 병합과 Receiver source 반영·실제 준비 결과는 각각 기록한다.

### #6442 실제 반영 증거

구현 PR #6443 (CI 9/9), source-only 갱신 명세 PR #6445 (CI 3/3) 병합 후 Receiver source `24a3b3c711d430ffe95af6e987f2822122ab9868` 반영을 완료했다. 기존 cooperative handoff는 `STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED` PASS이며 새 Receiver heartbeat는 LISTENING이다. 실제 설치 source의 격리 checkout 검증, 전체 Native prepare, 기존 A AFTER 증거 대조가 통과했다. 운영 쓰기 0건·Task 및 보호 파일 해시 보존·원본 요청 재실행 없음·실제 Writer 설치 미실행을 [증거 JSON](../../results/native-task-cadence-compatibility-6442-20261209.json)에 분리 기록했다.
