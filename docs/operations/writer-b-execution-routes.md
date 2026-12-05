# Writer B 원격 설치 경로와 지원 범위

공통 파일의 Main 전체 교체로 의존성 장애가 반복되면 [최소 삽입·진단 호환 계약](writer-compatible-effects.md)을 사용한다. 기존 방식과 병행하며 운영 원본 기준으로 실제 설치할 AFTER를 검사한다. 과거 부분 삽입 성공 사례를 매번 새 실행기로 재구현하지 않는다.

2026-12-05 현행 Native Core 경로는 [#5900 운영 정본](immutable-core-release.md)을 우선한다. 아래 2026-12-03 기존 Writer 경로와 Native 경로의 범위를 구분한다. 소스 지원·설치된 Receiver·개별 실행 결과는 별도로 판단한다.

## 경로별 지원 범위

| 경로 | 확인된 구현 | 판정 |
| --- | --- | --- |
| 독립 Writer A 관측 | `pc-independent-cas-readonly`의 `writer-install-preimage-readonly` | 읽기 전용 preimage 관측이며 B 설치·실행 권한이나 지원 증거가 아니다. |
| 독립 Controller B | `pc-controller-update`, `pc-r6-host-register`, `pc-theme-nine-r54-sixfile-install`, `pc-source-bundle-register` | 등록된 작업만 처리한다. 특정 테마 설치 지원을 일반 Writer B 설치 지원으로 확대하지 않는다. |
| 기존 Writer B 설치 | `pc-writer-source-install` / `pc-writer-b-install` / `pc-writer-b-source-once.yml` | 기존 자체 Windows Runner 기반의 별도 설치 경로다. 독립 Watchdog 실행으로 표시하지 않는다. |
| 독립 Controller를 통한 일반 Writer B 설치 | `pc-writer-source-install` 등록, 고정 독립 Receiver 실행 어댑터 존재 | 아래 Task 대체 검증 수정본을 Receiver에 반영했다. 개별 Writer 설치 성공은 별도 실행 영수증으로 판정한다. |
| Native Core 효과 | 기존 독립 `pc-writer-source-install` 7필드 요청 / `ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1` | #6033 BOOTSTRAP, #6036 ACTIVATE, #6038 독립 Receiver RESTORE 실PC 검증. 활성 Native에서 Legacy mutable 설치 대신 해당 효과를 사용한다. 정확한 실행 검증은 별도. |
| 독립 Writer 준비 관측 | `pc-writer-prepare-readonly` / `pc-maintenance` | 독립 Watchdog 프로세스가 기존 로컬 `--prepare`를 실행한다. 설치 실행은 지원하지 않는다. 소스 반영·운영 설치·실제 준비 영수증은 구분한다. |

구현 근거: [독립 라우터·B 실행기](../../tools/independent-cas-watchdog-runtime.mjs), [Writer B Workflow](../../.github/workflows/pc-writer-b-source-once.yml), [Writer A 계약](independent-writer-preimage.md).

## 일반 ChatGPT의 실행 판단

1. 현재 연결 도구에서 Issue 생성·조회·라벨 동시 지정·결과 회수가 가능한지 필요한 기능만 확인한다. Windows 직접 세션이나 CLI가 없다는 이유만으로 일반 ChatGPT 전체가 설치 불가능하다고 결론내리지 않는다.
2. 기존 Writer B 경로를 쓸 때는 Workflow가 참조하는 실제 manifest 검증기와 해당 작업의 정확한 본문·소스·효과 명세를 재사용한다. 새 범용 JSON이나 임의 명령을 만들어 제출하지 않는다. 기존 요청·Claim·영수증을 먼저 확인한다.
3. 이 Workflow는 `issues.opened`만 감시하며 생성 이벤트에 `pc-writer-b-install` 라벨이 있어야 한다. 새 요청이 필요한 경우 제목·완성된 본문·필수 라벨을 한 번의 생성에 포함한다. 생성 후 라벨 추가, 닫기/재열기, 같은 효과의 새 요청으로 실행을 보장하려 하지 않는다. 도구가 이를 지원하지 않으면 해당 접수 기능의 `AUTOMATION_BLOCKED`로 한정한다.
4. 기존 경로의 저장소 공개 상태·호출자 인증·자원 잠금·실행 명세·무결성·단회 실행 조건은 실제 코드대로 확인한다. 일반 A/B 작업에 별도 Owner 재승인을 추가하지 않는다. 조건 미충족을 우회하거나 설치 성공으로 보고하지 않는다.
5. 요청 접수, Actions 실행, 운영 설치, 결과 영수증을 분리한다. 결과 불명에는 원본 요청/Run/원장을 조회하며 재전송하지 않는다. 현재 설치 가능 여부는 이번 문서의 정적 확인만으로 PASS 처리하지 않는다.

독립 Controller 경로만 필요한 작업에서 일반 Writer B 연결 부재는 **그 경로의 기능 누락**이다. 기존 Writer B 경로가 실제 사용 가능하면 전체 개발·운영의 BLOCKER로 확대하지 않는다. 도구 기능 부족과 운영 실행 실패도 구분한다.

## 독립 Writer B 연결의 적용 확인

기존 Writer B 명세 검증·설치 실행기·결과 회수를 재사용하는 [독립 Receiver 진입점](../../writer-b/independent-receiver-entry.mjs)이 Main에 있다. 기존 경로와 효과 키·자원 잠금을 공유해 이중 설치를 막고, 어댑터 의존성을 설치 번들·무결성 검증에 포함한다. 설치된 Receiver는 자신의 불변 source SHA를 사용하므로 Main 병합만으로 해당 소스가 운영에 반영됐다고 판단하지 않는다. 소스/회귀 검사, Receiver 갱신, 개별 Writer 설치 영수증을 구분한다.

### 독립 Writer B 소스 연결 (초기 2026-12-03 구축 이력; 현재 운영 증거는 아래 및 #5900)

새 독립 Receiver 소스의 `pc-writer-source-install`은 기존 `pc-maintenance`, `pc-independent`, `pc-writer-b-install` 세 라벨을 요구한다. 정확한 새 7필드 `ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1` 본문은 schema, requestId, chatId, operation, controlRepository, preimageIssueNumber, effectSha256이다. 공개 Issue에는 원본 PC manifest 또는 개별 preimage를 기록하지 않는다. 실제 Owner/저장소 REST 인증과 기존 Startup-attested Receiver origin/설치된 독립 B 정책을 모두 유지한다. A 원장과 Main의 정확한 범위/효과 원문 해시를 검증하고 PC 내부에서 완전한 manifest와 안전한 digest를 생성한 뒤 기존 Installer를 호출한다. A/준비 명세 자체는 설치 권한이 아니다. 기존 로컬 scoped B와 정확한 effectSha256 및 기존 공유 Writer mutex를 사용하며 실제 claim 이후 동일 효과를 반복하지 않는다.

실행 코드의 출처는 Issue가 아닌 기존 7파일 유지보수 설치 명세의 sourceSha다. 그 불변 Main commit의 고정 의존성 전체와 설치본 해시를 격리 checkout에서 대조하고, 본체 후보는 기존 A가 지정한 정확 SHA의 별도 TEMP checkout을 사용한다. 기존 7파일 유지보수기 설치 범위, Private Workflow와 Native proof, 일반 Controller 설치 보호는 유지한다. 해당 Writer worker만 직렬화하며 다른 작업에 Writer 유휴 조건을 강제하지 않는다. 실행 불명 시 원래 원장을 보존하고 재실행하지 않는다.

소스 연결만으로 실제 설치 지원을 판정하지 않는다. #5900에서는 Receiver `8edb8d25284c1fe4b5cb63ef577cb499eacf90db`의 실제 갱신과 #6038 독립 B Native RESTORE/JSON·TXT 회수가 검증됐다. 현재 변경은 해당 설치본의 실제 지원 범위와 정본의 효과를 사용하며, 이미 검증된 경로를 새 미적용 상태로 되돌리지 않는다.

## 독립 읽기 전용 준비 요청

Task 추적은 `coreTaskSourceLinked` 단일 플래그를 필수조건으로 삼지 않는다. 기존 A 정적 추적 경로를 유지하며, 해석 불가 시 기존 Writer 명세의 고정 Task XML 해시·entrypoint 의존 관계와 R17의 알려진 VBS 체인을 현재 바이트로 검증한다. 현재 Task 첫 실행 경로·모든 관측 Launcher 해시·원본 A와 현재 HEAD/Config의 일치를 대조한다. 과거 명세의 소스 HEAD를 현재 운영 HEAD에 강제하지 않으며, 체크포인트와 `sourceIdentityConsistent`만으로 대체하지 않는다. 대체 검증은 준비용 의존성 증명이며 설치 권한이나 실제 실행 중 프로세스의 소스 증명이 아니다. CAS·잠금·백업·복구는 기존 설치기에서 유지한다.

일반 ChatGPT의 GitHub Issue 생성·조회 기능으로 실행한다. 저장소는 `ansqhd5774-Choi/zgmini-pc-control`, 제목은 `pc-writer-prepare-readonly`, 라벨은 `pc-maintenance`다. 기존 원본 A·정확한 Main 효과 명세·보호 로컬 원장을 재사용하며 새 A 조회를 실행하지 않는다. 아래 예시의 requestId는 새 UUID로 교체한다. 같은 요청/결과가 있으면 재사용한다.

```json
{
  "schema": "ZGMINI_WRITER_PREPARATION_REQUEST_V1",
  "operation": "writer-prepare-readonly",
  "requestId": "pc-11111111-2222-4333-8444-555555555555",
  "controlRepository": "ansqhd5774-Choi/zgmini-pc-control",
  "preimageIssueNumber": 5437
}
```

수신기는 요청 작성자·인증 계정·저장소 신원을 확인하고 인증된 Main의 깨끗한 임시 checkout을 준비한다. 원본 A에 연결된 `approvals/writer-effects/*.json`에서 후보 SHA를 결정하고 고정 저장소의 별도 후보 checkout을 확보한다. Issue가 경로·명령·후보 SHA·실행 옵션을 지정할 수 없다. 기존 CLI의 Windows/Owner·로컬 원장·파일·Task/launcher·후보 검증을 삭제하거나 환경 신원을 위조하지 않는다.

요청 Issue에 `executionRoute=INDEPENDENT_WATCHDOG`, `PREPARED_NOT_AUTHORIZED`, 원본 A 번호/requestId, controlSha, fileCount, effectSha256, manifestSha256, `operationalWrites=0`, `executionAuthorized=false`의 검증된 요약을 회신한다. 원본 manifest·절대 경로·원자료·인증정보는 공개하지 않는다. 임시 소스 확보·로컬 요청 영수증·GitHub 결과 기록은 운영 파일 쓰기 0과 구분한다.

실패하면 실제 고정 STOP code를 확인한다. RUNNING/UNKNOWN은 원본 영수증을 조회하고 재요청하지 않는다. 회신 실패는 결과 전송만 재개하며 관측을 반복하지 않는다. 준비 성공은 B 설치 요청·설치 실행·계산·게시 성공이 아니다. 별도 Owner 재승인·Runner·Workflow·예약 작업을 추가하지 않는다. 복구 요청을 우선 처리하며 준비 단계는 Controller/Receiver 설치 잠금을 취득·해제하거나 서비스/Task를 중단하지 않는다.

`WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP`은 실행 접근 부재가 아니라 필수 파일 부재다. 기존 A의 파일별 PRESENT/ABSENT와 효과의 M/A를 대조하며, A 조회가 PASS라는 이유로 모든 원본이 존재한다고 해석하지 않는다. M 원본이 없으면 임의 생성하거나 검사를 낮추지 않는다. 실제 오류 코드와 기존 증거로 해당 효과 명세의 불일치를 특정하고 관련 없는 작업은 계속한다.

## 실제 운영 경로 검증 — 2026-12-03

**Task 단일 조건 수정의 최신 증거:** [PR #5502](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5502), [안전한 운영 결과](../../results/writer-preparation-task-fallback-20261203.json)를 우선한다. 실제 Task/Launcher 8개에서 `coreTaskSourceLinked=false`인 상태로 등록 계약 대체 검증 PASS. Receiver를 `dca2fd351f8deb810d9bde40eeb5b4541bb96920`으로 갱신하고 실행 의존성 전체의 설치 소스 바이트 검증도 PASS했다. 독립 준비 #5503은 Task 검증을 통과했으나 별도의 신규 import 의존성 2개 부재로 `WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP`에 중단됐다. 준비·Writer 설치 성공으로 확대하지 않는다. 기존 #5497의 실패 요청은 반복하지 않았다.

누락된 신규 의존성은 `scripts/pc-writer/growth-r2-saved-factor-history.mjs`, `lib/score-history/d05-final-score-local-readback-r1.mjs`다. W01 후보 `run-local.mjs`의 새 import와 현재 운영 원본의 정합성 문제이며, Task 연결 플래그나 Owner 승인 대기가 아니다. 설치 범위 또는 후보의 최소 변경 구성을 해당 작업에서 정리해야 하며 다른 업무의 전역 Gate로 만들지 않는다. 이번 Task 검증 수정에서는 파일을 임의 복사하거나 import 검사를 낮추지 않았다.

[실제 증거 JSON](../../results/independent-writer-preparation-20261203.json)을 재사용한다. 일반챗과 같은 GitHub 연결 도구에서 [#5490](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5490)·[#5492](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5492)를 생성하여 독립 수신·실제 Owner CLI 실행·안전한 STOP 자동 회신을 확인했다. #5492는 진단 코드 수정본의 별도 검증이며 원본 #5490을 재실행하지 않았다. 실제 결과는 `BLOCKED / WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP`이다. 요청 전달·실행·결과 회수 경로는 검증됐지만 `PREPARED_NOT_AUTHORIZED`나 10파일 manifest 준비 성공은 아니다.

W01 효과에서 M으로 지정한 `lib/economic-inflation-stored-display-r4.mjs`가 실제로 없고 기존 A #5437의 보호 원장에도 ABSENT다. A 조회 PASS를 원본 존재로 오인하거나 로컬 실행 접근 문제로 되돌리지 않는다. 이는 W01 효과/원본 불일치이며 다른 Writer 준비·소스 개발의 전역 Gate가 아니다. 해당 명세·파일·원본 A는 이번 공통 경로 개선에서 변경하지 않았다.

갱신 중 #5488이 수신기 교체 후 STAGED에 남은 원인도 수정했다. 기존 설치를 반복하지 않고 누락된 활성화만 재개하여 #5488 PASS 영수증을 회수했다. 분리 갱신기 수정본 `25f7f44521eb49df99141123ad049d1ec642ace3`도 실제 운영 설치 PASS / LISTENING을 확인했다. Watchdog는 HEALTHY, 기존 Controller/Receiver·Writer·DB/D1은 변경하지 않았다. 소스·테스트·운영 적용과 W01 설치 성공을 구분한다.
