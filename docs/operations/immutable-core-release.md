# 불변 Core 다중 버전 운영 경로 (#5900)

한 운영 PC에서 구버전 Core가 끝나는 동안 새 버전을 준비하고 다음 실행부터 선택한다. 공유 SQLite/D1에 Core 두 개를 동시에 쓰게 하는 기능이 아니다.

## 실제 실행 경로

`ZGMINI-PC-Local-Core` → 기존 archive/R38 VBS 체인 → 기존 leaf의 Node 인수 `E:\ZGmini\data\pc-writer\core-release-entry.mjs --publish` → `config.json.coreRelease` → `E:\ZGmini\projects\core-releases\<SHA>\scripts\pc-writer\local-cycle.mjs --publish`.

Task XML, archive 순서, cwd, 기존 `local-cycle.lock`은 유지한다. 실행별 선택은 실제 Node PID/생성시각/부모 계보와 기존 Core origin 증거로 고정한다. 포인터 변경은 진행 중인 실행의 source를 변경하지 않는다. `source`는 기존 독립 Korea/CNN 경로용으로 보존한다. `account/core/history/collectionTarget`만 실행 데이터 바인딩으로 고정하며 enabled·quota·기능 설정은 계속 실제 Config에서 읽는다.

## 기존 독립 B 접수

제목 `pc-writer-source-install`, 라벨 `pc-maintenance`, `pc-independent`, `pc-writer-b-install`을 생성 시 함께 지정한다. 기존 `ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1` 7필드 envelope를 재사용한다. 연결 A의 `approvals/writer-preimage/<name>.json`과 같은 이름의 `approvals/writer-effects/<name>.json`을 Main에 기록한다.

Native effect의 정확한 필드:

```json
{"schema":"ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1","mode":"BOOTSTRAP","sourceRepository":"ansqhd5774-Choi/zgmini","candidateSourceSha":"<A 요청의 40hex sourceSha>","preimageIssueNumber":0,"preimageRequestId":"<실제 A requestId>","preimageManifestPath":"approvals/writer-preimage/<name>.json","preimageManifestSha256":"<원본 Git Blob 바이트 SHA256>","preimageExecutionSha":"<실제 A 실행 SHA>","files":[]}
```

숫자 0과 꺾쇠 부분은 실제 증거로 치환한다. `BOOTSTRAP`은 최초 안정 진입점을 구성한다. `ACTIVATE`는 승인 파일 1~32개의 정확한 AFTER 해시/선택적 삽입을 기존 overlay builder로 새 불변 worktree에 구성한다. `RESTORE`는 `restoreRequestId` 필드를 추가해 보존된 Writer journal의 버전을 선택한다. `RESTORE_LEGACY`는 기존 source를 다시 선택한다. 복원 세 모드 중 ACTIVATE 외에는 files가 빈 배열이다. 요청마다 새 UUID를 사용하며 미확정 원본은 재전송하지 않는다.

원본/의존성은 설치 때 검증하고 독립 복사한다. 실행 때 보호된 manifest 및 파일 identity/stamp를 재사용하고 변경된 파일만 재해시한다. 기존 Writer 잠금·단회 Claim·journal·백업·Config CAS를 사용한다. Core idle을 새 릴리스 준비의 조건으로 만들지 않는다. DDL 변경은 이 호환 경로로 적용하지 않는다. 활성/보존 릴리스와 journal을 임의 정리하지 않는다.

기존 legacy effect로 mutable source를 바꾸면 활성 Native Core에 반영되지 않으므로 `WRITER_B_NATIVE_RELEASE_ROUTE_REQUIRED`로 해당 요청만 중단하고 위 Native effect를 사용한다. 추가 인간 승인은 요구하지 않는다.

## 현장 검증과 종료

`WRITER_NATIVE_CORE_REGISTERED`는 버전 등록·포인터 readback만 증명한다. `runtimeVerified:false`를 유지하며 실제 작업 성공으로 확대하지 않는다. 기존 Task의 실제 실행에서 PID/생성시각/선택 source, 원본 Core 결과와 DB/checkpoint를 확인한다. 구버전 진행 중 ACTIVATE → 구버전 완료 → 다음 Task 신버전 시작, 복원, 기존 로컬 저장/D1/API 결과를 별도로 증명한다.

진입점 영수증은 `E:\ZGmini\data\pc-writer\local-core-release-last-run.json`, 비공개 버전 명세는 기존 `writer-b-install-once\<UUID>\core-runtime.json`이다. 공개 기록에 Config/토큰/원자료를 복사하지 않는다.

## 검증 상태

구현·회귀검사 단계다. 운영 설치/실제 구·신버전 인계 완료 증거는 아직 없으며 소스 CI로 대체하지 않는다. 실제 실행 후 이 절과 #5900에 요청·SHA·영수증·측정값을 기록한다.

최초 설치도 BOOTSTRAP.files에 정확한 M/A overlay를 포함하여 바로 불변 worktree에 구성할 수 있다. 운영 mutable checkout에 helper를 먼저 설치하거나 Core 종료를 기다리는 단계를 필수로 만들지 않는다. 최초 안정 entry는 새 worktree의 검증된 native 모듈에서 복사한다. 원본 legacy source/Config.source는 보존한다. 후보 worktree는 core.autocrlf=false로 확보해 Git Blob 바이트와 동일하게 검증한다.
