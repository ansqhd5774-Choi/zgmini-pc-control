# 불변 Core 다중 버전 운영 정본 (#5900)

운영 PC 한 대에서 진행 중 Core는 원래 버전에 고정하고, 새 버전 준비와 다음 실행 선택을 독립 진행한다. 공유 SQLite/D1에는 기존 `local-cycle.lock`으로 Core 한 개만 진입한다. 별도 PC·Runner·예약·Owner 재승인은 필요 없다.

## 실제 실행·저장 경로

`ZGMINI-PC-Local-Core` → 기존 archive/R38 VBS 체인 → 기존 leaf의 Node 인수 `E:\ZGmini\data\pc-writer\core-release-entry.mjs --publish` → `config.json.coreRelease` → `E:\ZGmini\projects\core-releases\<실제 release SHA>\scripts\pc-writer\local-cycle.mjs --publish`.

Task XML, archive 순서, cwd, cycle 잠금, `E:\ZGmini\data\pc-writer`의 DB/checkpoint를 보존한다. 실제 Node PID·생성시각·부모 계보와 등록 Task origin으로 source를 고정한다. 포인터 변경은 진행 중 실행과 자식의 source를 변경하지 않는다.

Config의 기존 `source`는 독립 Korea/CNN·legacy 경로용으로 보존한다. Native 선택은 `coreRelease`, 안정 진입점은 `coreReleaseInstall`에 기록한다. 후보 Main SHA와 실제 overlay release SHA는 다를 수 있다. 운영 overlay에 정확한 변경만 합성하기 때문이다. Native 코드는 기존 `readCoreConfig`/D1 모듈로 자기 실행의 source를 읽는다. enabled·quota·기능 설정은 live이며 account/core/history/collectionTarget 데이터 바인딩만 고정한다.

## 일반 ChatGPT의 실제 검증된 요청 경로

1. 후보 source SHA와 상대 파일 범위로 기존 `writer-install-preimage-readonly` A를 제출한다. 필수 라벨은 생성과 함께 지정한다. 원본 A와 보호 ledger를 재사용한다.
2. A의 `approvals/writer-preimage/<name>.json`과 같은 이름으로 `approvals/writer-effects/<name>.json`을 Main에 기록한다. 정확한 M/A AFTER·선택적 삽입을 지정한다. Receiver가 현재 버전·Config·Task·의존성을 직접 관측해 준비한다.
3. 제목 `pc-writer-source-install`, 라벨 **pc-maintenance + pc-independent + pc-writer-b-install**을 생성 시 함께 지정하고 기존 7필드 JSON을 제출한다.

```json
{
  "schema": "ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1",
  "requestId": "<새 UUID>",
  "chatId": "<UUID>",
  "operation": "pc-writer-source-install",
  "controlRepository": "ansqhd5774-Choi/zgmini-pc-control",
  "preimageIssueNumber": 6031,
  "effectSha256": "<Main의 정확한 effect Git Blob SHA256>"
}
```

4. 동일 요청의 GitHub 댓글과 `results/maintenance-<requestId>.json/.txt`를 회수한다. UNKNOWN/미회수는 원본 request·Claim·journal부터 대조하고 효과를 재전송하지 않는다.
5. 실제 Core 검증은 아래 실행 증거로 별도 확인한다. 등록 영수증을 계산·게시 전체 성공으로 확대하지 않는다.

6031은 이번 사례다. 다음 변경은 자신의 유효한 A와 정확한 효과를 사용한다. #6033/#6036/#6038의 성공 UUID를 재실행하지 않는다. 일반챗에 Windows 수동 실행·별도 Workflow·함수별 Controller 재등록을 요구하지 않는다.

### Native effect의 정확한 필드

```json
{
  "schema": "ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1",
  "mode": "ACTIVATE",
  "sourceRepository": "ansqhd5774-Choi/zgmini",
  "candidateSourceSha": "<A의 40hex sourceSha>",
  "preimageIssueNumber": 6031,
  "preimageRequestId": "<A requestId>",
  "preimageManifestPath": "approvals/writer-preimage/<name>.json",
  "preimageManifestSha256": "<정확한 A scope Blob SHA256>",
  "preimageExecutionSha": "<실제 A 실행 SHA>",
  "files": [{"path":"scripts/pc-writer/<file>.mjs","change":"M","afterSha256":"<64hex>"}]
}
```

- **BOOTSTRAP:** 최초 진입점과 불변 버전 구성. 필요한 M/A를 바로 새 worktree에 overlay한다. mutable checkout에 helper를 먼저 설치하거나 Core 종료를 기다리는 단계를 필수로 만들지 않는다.
- **ACTIVATE:** 승인 파일 1~32개를 기존 builder로 새 버전에 합성한다. 진행 중 Core·legacy checkout은 보존한다.
- **RESTORE:** `files: []`와 `restoreRequestId: "<보존 버전의 원본 Writer UUID>"`로 이전 버전을 새 activationId로 선택한다.
- **RESTORE_LEGACY:** `files: []`로 기존 source를 선택한다. 보존 Native 버전·journal은 삭제하지 않는다.

삽입은 기존 `candidateSha256`·`insertions` 계약을 사용한다. A는 논리적 승인 범위이며 실제 Native BEFORE는 현재 보호 manifest와 fresh 준비에서 검증한다. 최초 BOOTSTRAP은 원본 A의 source·Config·파일 바이트도 대조한다. DDL 변경은 이 호환 경로에 포함하지 않는다.

### 해시·Windows 호환

`effectSha256`는 **원본 Git Blob 바이트**의 SHA256이다. 정규화 plan hash나 CRLF working file hash를 대신 쓰지 않는다. #6035는 이 요청 작성 오류를 실행 전에 거부했고 Claim·운영 변경은 없었다.

```powershell
& E:\ZGmini\runtime\node.exe -e "const cp=require('node:child_process');const b=cp.execFileSync('git',['cat-file','blob','HEAD:approvals/writer-effects/<name>.json']);console.log(require('node:crypto').createHash('sha256').update(b).digest('hex'))"
```

후보 worktree는 `core.autocrlf=false`로 확보한다. 기존 CRLF 원본은 보존하고 신규 worktree 정규화는 정확한 Git Blob OID와 일치할 때만 허용한다. node_modules junction은 canonical 원본을 관측해 독립 복사한다. 실행 코드·승인 AFTER의 bare import와 Wrangler에서 설치 dependency/optional/peer 및 가장 가까운 nested 버전을 추적한다. 개발용 Next/TypeScript 전체를 복사하지 않는다. 필수 누락·package symlink·바이트 불일치는 중단하며 npm 설치나 provider 호출은 하지 않는다.

## Native 원격 관측 보완 상태 (2026-12-06)

실행·전환·복원만으로 운영 기능 전체가 완성된 것은 아니다. 일반챗이 기존 독립 A `pc-independent-job` / `core-status`로 선택·실행·완료 버전을 인증해서 조회하고 결과를 받는 기능도 구현 범위다. 이것은 불필요한 사전검사나 별도 고도화가 아니다. 아래 이전 조회 제한은 당시 설치본의 상태이며 영구적인 기능 제한으로 해석하지 않는다.

- 소스: [Source #2020](https://github.com/ansqhd5774-Choi/zgmini/pull/2020), [Controller #6043](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6043) CI 통과·Main 병합.
- 조회 계약: `core.nativeCore.selected`는 다음 선택, `active`는 실제 실행 pin·PID·생성 시각·Task 계보, `completed`는 동일 Core cycle의 collection/writer/source·생산자 해시·최종 보고 시각을 반환한다. 선택·실행 source가 다르더라도 각각 인증되면 정상 전환이다.
- 완료 자료: 새 Native producer가 `local-core-completed-last-run.json`을 기록한다. Korea가 공유 last-run을 덮어써도 Core 기록은 유지한다. `lineageVerified`는 실행 계보이며 `allBusinessDataVerified`와 다르다. 최종 보고 시각을 OS 종료 시각으로 표시하지 않는다.
- 반환: 기존 Watchdog `projectIndependentDiagnostic()`의 Native 고정 projection을 확장했다. 새 Workflow·명령 실행·임의 파일 경로 입력은 추가하지 않는다. 기존 Legacy Writer A 준비 경로와 고정 snapshot 바이트 계약은 보존한다.
- 실제 반영: [#6048](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6048)의 Native ACTIVATE는 FINALIZED, source `9bd35e0085facf0fa6074c93a2eac5082714a3b3`. 새 Observer를 인증된 로컬 환경에서 실행하여 선택=새 버전, 실행=기존 `0b765b4…`인 전환 상태의 실제 Task 계보를 확인했다.
- **미완료:** Controller/Watchdog 설치와 일반챗 원격 결과 반환. #6047은 Writer 설치와 겹쳐 `PRE_INSTALL_REJECTED / CONTROLLER_WRITER_MUTATION_BUSY`, #6049는 `DUPLICATE_EFFECT_SUPPRESSED`, 실행 전 중단이다. 원본 Claim·잠금·영수증을 보존한다. 반복 요청·명세 식별값 변경으로 중복 방지를 우회하지 않는다. 실제 설치본 Controller는 `f26d3c07ee4db79270659e4b048592904bbf6537`이다.

이 상태는 #5900 기존 실행·전환·복원 증거를 취소하지 않는다. 원격 관측 보완은 미완료로 별도 명시하며 [정확한 재개점](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5900#issuecomment-7446886738)을 따른다.

## 조회·검증 경로의 이전 적용 범위 (2026-12-05 설치본)

- 일반챗의 검증은 실제 #6033/#6036/#6038 영수증과 이 정본의 Native 실행 증거부터 대조한다. 신규 시험 요청에는 사용 목적과 실제 설치된 경로의 지원 범위를 맞춘다. 구형 092의 Legacy HEAD=config.source 승인 비교만으로 Native를 인증하지 않는다. 새 공통 Native 인증과 15개 기존 기능의 적용 범위는 [호환 정본](native-source-compatibility.md)을 따른다. `core-status`의 요약도 실제 Native 지원이 입증되지 않으면 Native Runtime 성공/실패 증거로 확대하지 않는다.
- `config.source`(Legacy/Korea/CNN), `config.coreRelease`(다음 선택), `coreReleaseInstall`(안정 진입점 설치), 실행별 `local-cycle.lock.coreRelease`(실행 pin)를 구분한다. 실행 중인 Core는 선택 포인터가 바뀌어도 자기 manifest/source와 실제 PID/생성시각/Task 계보를 검증한다. 공유 last-run은 source/PID 또는 cycle ID/시각을 대조하고 publication event 및 D1 readback으로 연결한다. 최종 결과 작성은 OS 프로세스 종료 시각이 아니다.
- [#6041](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6041)은 잘못 선택한 구형 조회의 공개 STATE_UNKNOWN/SUMMARY_ONLY 결과다. 해당 검사기에는 `config.source` 비교가 존재하고 Native/Legacy SHA가 다른 성공 표본에 대해 불일치를 재현했다. 실제 이번 UNKNOWN의 정확한 내부 조건은 공개 결과로 입증하지 못했다. #5900 운영 성공을 취소하거나 Core 장애로 해석하지 않으며 같은 조회를 반복하지 않는다.
- 현재 확보된 직접 Native 실PC 증거와 일반챗 독립 B 효과 경로를 재사용한다. 원격 Native 전용 읽기 검사의 추가 지원은 별도 구현·운영 증거가 있을 때만 인정한다. 기존 조회 제한을 우회해 임의 shell/연구 코드로 보호 데이터를 읽거나 시험을 위해 ACTIVATE/RESTORE·재설치·Task 실행을 임의 수행하지 않는다. 미지원 조회만 미검증으로 남긴다. 기존 승인 및 안전 계약 이외에 새 Gate는 추가하지 않는다.

## 보호와 결과 해석

기존 Writer mutex·단회 Claim·journal·백업·Config CAS를 사용한다. ACL은 Owner/SYSTEM 쓰기 범위를 읽어서 확인하며 변경하지 않는다. 불변/활성 버전·journal을 임의 GC하지 않는다. 활성 Native 상태에서 legacy mutable 설치를 반복하지 말고 Native effect를 사용한다 (`WRITER_B_NATIVE_RELEASE_ROUTE_REQUIRED`).

`WRITER_NATIVE_CORE_REGISTERED`는 설치/선택 readback이다. `runtimeVerified:false`는 자동화 차단이 아니다. Config 변경이 의도된 B의 전역 `PROTECTED_STATE_UNCHANGED: UNVERIFIED`를 전체 실패로 확대하지 않는다. 실제 Task 해시·legacy source 보존·CAS·journal과 실행 결과를 확인한다.

- 보호 manifest: `E:\ZGmini\data\pc-writer\writer-b-install-once\<UUID>\core-runtime.json`
- 선택/계보: 기존 `local-cycle.lock`의 PID·생성시각·runId·coreRelease·nativeOriginVerified
- 실제 Core: `local-cycle-last-run.json`의 coreProcessPid/coreCheckoutSourceSha/coreOriginEvidence
- 실제 게시: `local-writer-last-run.json`의 source·market·D1 readback·failures
- 진입점 종료: `local-core-release-last-run.json`. exitCode 0만으로 계산 완료를 판정하지 않는다. 기존 Core가 바쁘면 자식은 안전 종료할 수 있다.

## 2026-12-05 실제 증거

[증거 JSON](../../results/core-release-5900-live-20261205.json)과 [#5900](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5900)을 재사용한다.

| 단계 | 실제 증거 |
|---|---|
| 최초 등록 | #6033, 0b765b4da63ab759c31d794bc0857646cc1b2c71 |
| 실제 예약 실행 | 18:20 Task origin PASS, 이후 동일 버전 실행 지속 |
| 다음 버전 전환 | #6036, d5ec4a279d20bd4b1fff867697ef1047dd74d073, 22:25:30 CAS |
| 기존 실행 유지 | PID 2140은 0b765b4 유지, 22:25:49 게시/대조 및 22:28:37 최종 Core 결과 작성 |
| 다음 실제 실행 | 22:30 PID 19604, d5ec4a2, Task origin PASS |
| Receiver 갱신 | 8edb8d25284c1fe4b5cb63ef577cb499eacf90db, Windows origin PASS |
| 독립 B 복원 | #6038 SUCCEEDED, JSON/TXT 업로드 VERIFIED, 선택 0b765b4 / 진행 중 PID 19604는 d5ec4a2 유지 |
| 복원 후 예약 실행 | 22:40 PID 31984, 0b765b4, Task origin PASS / 실행 중 |

준비 22.946초(운영 쓰기 0), 버전별 3,339파일/약 180.4MB. 최초 등록 Claim 47.664초, 다음 버전 77.404초이며 두 번 모두 Task pause가 없었다. 해당 실행의 실측이며 모든 작업의 성능 보장이 아니다.

실제 Owner checkout은 `%TEMP%\zgmini-native-main-5900`, 후보는 `%TEMP%\zgmini-native-candidate-5900`의 f1e5008f76b1057ab02dcfd86e7333bcaf62b01c였다. 일반챗은 위 독립 B 경로를 사용하며 이 임시 폴더 수동 접근을 요구하지 않는다.

소비 도메인의 현재 PARTIAL로 `COMPOSITE_OBSERVATION_UNVERIFIED`가 남아 있다. 시장 게시 자체는 VERIFIED, 달력 D1 readback은 MATCHED다. legacy/native의 관련 계산·archive 모듈이 동일하며 종합 점수 검증을 완화하지 않았다. #5900 수명주기와 분리한 NON_BLOCKING 데이터 문제이며 전체 지표 정상화로 보고하지 않는다.

초기 가변 설치 #6029는 재개 검사 중단 후 원본으로 복원했고, d1.mjs EOL도 백업 바이트와 일치시킨 뒤 기존 잠금을 정상 해제했다. 동일 요청을 재실행하지 않고 최초 Native overlay 직접 구성으로 전환했다. 실패·복구 증거는 보존한다.

#5900 수명주기 검증은 PASS다. 복원한 동일 source/manifest/Node/DB 바인딩의 기존 시장·D1 검증을 재사용하며, 복원 후 Task 시작은 별도로 직접 확인했다. 복원한 Core는 정상 예약에 따라 실행 중이며 전체 사업 지표 COMPLETE를 주장하지 않는다.

### 실제 추가 검증 부담과 API 대조

두 버전의 설치 후 read-only 시작 검증은 0b765b4가 702ms / CPU user 219ms+system 360ms / 관측 RSS 74,010,624 bytes, d5ec4a2가 652ms / CPU user 141ms+system 438ms / 관측 RSS 73,641,984 bytes였다. 동일 호스트의 단회 표본이며 peak나 Core 전체 계산 성능 비교가 아니다. 이 검사에는 provider 호출·운영 쓰기가 없었다.

등록된 Production URL https://zgmini.kr/api/market-score 를 1회 GET했다. HTTP 200뿐 아니라 SUCCESS/12도메인 스키마와 날짜·종합 상태·도메인별 상태/점수/산식 버전 projection이 저장된 SQLite current와 정확히 일치했다. API와 local updatedAt은 2026-12-05T13:44:46.811Z로 같고 overall PARTIAL도 숨기지 않았다. 복원 후 Writer의 source 0b765b4 및 시장 VERIFIED/D1 MATCHED도 다시 확인했다.

공유 last-run 파일은 다른 lane이 덮어쓸 수 있다. at/source/coreCycleId 또는 Core PID가 해당 실행과 맞는지 대조하고, 보존된 publication-events.jsonl의 동일 source·시각으로 확인한다. 다른 lane의 최근 결과를 현재 버전의 성공·실패로 오인하지 않는다.

### 종료 증거 집계 정정

증거 JSON의 newVersionFinishedAfterRestore에는 처음에 공유 last-run을 덮어쓴 Korea PID 25548/source 72e78ff 기록이 잘못 들어갔다. 이 항목을 집계한 담당자의 source/PID 대조 누락이다. 당시 22:38:43에 직접 조회한 Core 결과의 PID 19604/source d5ec4a2/22:36:09.563 최종 Core 결과 기록으로 정정하고, 잘못 들어간 Korea 기록은 excludedObservations로 분리했다. pid/source/origin 및 시작·복원·다음 Task 사이의 시간 순서를 대조했으며 Korea 표본의 거부도 확인했다. 신규 운영 실행을 하거나 기존 검증 결과를 성공으로 변경하지 않았다.

정확한 Windows 프로세스 종료 시각은 별도로 수집되지 않았다. 증거의 at은 Core 최종 결과 작성 시각이며 processExitAt은 null/processExitTimeVerified는 false다. 실행 source 유지·게시·복원 후 Task 증거와 이 시각 한계를 구분한다.
