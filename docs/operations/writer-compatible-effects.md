# Writer 최소 효과·진단 호환 계약

**2026-12-05 #5900:** [불변 Core 운영 정본](immutable-core-release.md)의 Native 효과는 기존 정확 삽입/AFTER 해시를 새 release overlay에 적용한다. 현재 선택/보호 manifest를 기반으로 기존 Claim/백업/CAS를 사용하며 진행 중 실행을 drain하거나 mutable 파일을 교체하지 않는다. 아래 기존 설치기 일시 중지/복원 설명은 Legacy 효과 범위다. #6033/#6036/#6038 성공을 재사용하며 후보 전체 파일 복사로 무관한 import를 끌어들이지 않는다.

## 실제 적용·재사용 증거 — 2026-12-03

[구현 PR #5592](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5592), [AFTER 자동 계산 PR #5596](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5596), [안전한 운영 증거](../../results/writer-compatible-effects-20261203.json)를 재사용한다. 초기 관련 Windows 329 PASS/CI 9개 성공, 최종 관련 365 PASS/실패 0/기존 symlink 권한 검사 1 skip 및 추가 CI 8개 성공이다.

독립 수신기는 #5594 PASS로 갱신했고 Receiver는 최종 `ad3bbf4a2ffb9f0eb20a1aa7bf42ca0019dc1abd`로 기존 Writer source-only 인계를 완료했다. 실제 설치된 7파일 해시는 같고, 변경된 실행 소스 4개 Blob과 Source pin만 연결했다. 현재 설치 SHA의 전체 실행 소스 검증도 PASS다. 기능 반영을 위해 의미 없는 런타임 변경을 만들지 않았다.

원본 A #5586·실제 두 운영 파일·고정 후보·Task를 사용한 **미등록 읽기 전용 커널 검사**에서 삽입 AFTER 2개를 사전 해시 없이 계산하고 Task/import 검증이 PASS했다. 검증용 삽입은 메모리상의 주석이며 업무 효과 명세가 아니다. 설치 권한은 발행되지 않았고 원본/Writer/Provider/DB/D1 쓰기는 0이다. 이 결과를 업무 설치 성공으로 해석하지 않는다.

기존 전체 교체 효과를 그대로 사용한 코드 변경 후 읽기 전용 [#5595 자동 회신](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5595#issuecomment-7369949098)은 ORIGINAL/TASK/CANDIDATE PASS, IMPORT BLOCKED 및 정확한 누락 경로 2개를 보존했다: `scripts/pc-writer/asset-r10-sp500-refresh.mjs`, `scripts/pc-writer/earnings-risk-provisional-r23-hook.mjs`(둘 다 NOT_FOUND). 이제 Main 전체 교체를 반복하거나 이 두 무관한 기능을 복사하는 대신 해당 업무의 최소 삽입 효과를 구성할 수 있다. #5588/#5522/원본 A는 재실행하지 않았다.

## 목적과 적용 범위

#5522/#5588처럼 운영 overlay와 Main의 공통 파일을 같은 기반으로 취급하여 다른 기능의 import까지 설치하려는 문제를 줄인다. 기존 설치기를 교체하지 않고 이미 #4871에서 실증된 삽입 합성을 독립 scoped effect에 연결한다. 새 Runner·Workflow·예약·Owner 승인 Gate는 없다. 새 기능의 구현 완료와 개별 업무의 설치 성공은 구분한다.

## 기존 형식과의 호환

`ZGMINI_WRITER_B_PREPARATION_EFFECT_V1`, 기존 준비/B 요청 envelope, M/A 의미 및 기존 3필드 파일 항목을 그대로 유지한다. 전체 교체와 신규 파일 추가는 기존 동작이다. M 파일에만 아래 두 필드를 선택적으로 추가할 수 있다. 지원 소스가 실제 Receiver에 반영된 뒤 사용하며, 구버전이 모르는 형식을 전체 교체로 해석하지 않는다.

```json
{
  "path": "scripts/pc-writer/local-cycle.mjs",
  "change": "M",
  "afterSha256": null,
  "candidateSha256": "<고정 후보 checkout의 해당 파일 전체 SHA256>",
  "insertions": [
    {"anchor": "<운영 원본의 고유한 한 줄>", "position": "before", "text": "// 검토된 최소 추가 코드\n"}
  ]
}
```

예시의 꺾쇠 값은 실제 값으로 치환한다. 삽입 모드의 `afterSha256:null`은 정확한 삽입 목록과 보호 A 원본으로 준비 단계에서 AFTER 해시를 계산한다는 뜻이다. 일반챗이 비공개 원본/AFTER 해시를 미리 얻어야 하는 조건이 아니다. 이미 확인한 합성 AFTER SHA256을 명시하는 기존 방식도 지원한다. 전체 교체/A 파일의 null은 허용하지 않는다. `beforeSha256`는 공개 요청에서 받지 않고 기존 보호 A 원장에서 결합한다. candidate 해시는 후보의 출처를 고정할 뿐 후보 파일 전체를 복사하라는 지시가 아니다. 삽입은 기존 합성기를 재사용하며 고유 anchor, 순서, 원본 줄바꿈, 후보·원본 해시를 확인한다. 완성 manifest에는 반드시 구체적인 AFTER SHA256을 넣고 기존 설치기가 이를 다시 검증한다.

공통 `local-cycle.mjs`/`run-local.mjs`의 작은 기능 변경은 운영 원본 기준 삽입을 우선한다. 명시적인 전체 교체는 계속 지원하지만, 운영 원본과 Main의 차이 및 새 import 범위를 확인한다. 실패했다고 자동으로 파일을 추가하거나 다른 모드로 바꾸지는 않는다.

## 실행 흐름

1. 기존 A 원장·현재 HEAD/Config·대상 파일의 유효한 증거를 재사용한다. 파일 집합/M·A/후보/현재 원본이 그대로면 설치 방식만 바꾼다는 이유로 A를 반복 실행하지 않는다. 실제 범위·원본 변경만 해당 계약대로 확인한다.
2. 검토된 정확한 삽입 목록을 준비한다. 기존 `insert-preview-readonly`/`pc-writer-insert-preview-once` 결과는 있으면 재사용한다. 해시 사전 확보가 불가능하면 삽입 항목의 `afterSha256:null`로 동일 검증을 기존 준비 단계 안에서 수행한다. 별도의 preview 성공을 새 필수 Gate로 만들지 않는다. 원본·Task XML·삽입 본문을 결과에 공개하지 않는다.
3. Main의 정확한 효과 명세에 M 삽입 항목을 연결한다. effect 해시와 새 B 요청은 새 효과에 맞게 작성하며, 과거 실패/소모 requestId를 재사용하지 않는다.
4. 기존 `pc-writer-prepare-readonly`가 보호 원본과 고정 후보에서 실제 AFTER를 합성한다. 의존성 검사는 이 합성 결과에 대해 수행하므로 Main 전체에만 있는 무관한 새 import를 의무화하지 않는다. 실제 삽입 코드에 필요한 새 import는 현재 원본 또는 같은 승인 파일 집합에 있어야 한다.
5. 독립 Receiver가 같은 명세·A·현재 원본에서 AFTER를 다시 결정적으로 계산한 뒤 기존 설치기의 CAS·공유 lease·단회 Claim·백업·잠시 중지/복원·rollback을 사용한다. 삽입 메타데이터도 효과/manifest 해시에 포함하며 설치 중 바꿀 수 없다. 준비 성공은 설치 권한이나 설치 성공이 아니다. 실행 모듈만 바뀌고 설치된 7파일은 같으면 기존 Writer source-only 인계를 사용한다. 런타임 파일에 의미 없는 변경을 넣어 소스 핀 갱신 조건을 맞추지 않는다.

## 실패 결과 호환

기존 `status/code`와 준비 그룹 요약은 유지한다. 실패 결과에는 선택적으로 `importDiagnostics`를 추가한다. `sourceKind=APPROVED_AFTER`, 승인된 후보의 상대 source/dependency 경로, 고정 reason만 최대 8개·omitted 수와 함께 제공한다. 절대 경로·원본 소스·환경변수·config·오류 메시지/stack은 포함하지 않는다.

준비 결과, 독립 B 정규화, 영구 원장 재조회, GitHub 댓글과 JSON/TXT는 같은 경로/사유를 보존한다. 새 공개 필드는 각 경계에서 다시 검증한다. 기존 `privateImportDiagnostics`는 계속 로컬 전용이며 이 필드만 존재한다고 공개로 승격하지 않는다. `NOT_FOUND`와 `READ_ERROR`/`OUTSIDE_ROOT` 등을 구분한다. 진단은 관찰이며 설치 통과 조건을 대신하지 않는다.

관련 구현: [효과 계약](../../writer-b/contract.mjs), [합성기](../../writer-b/insert-only-patch.mjs), [준비·설치 어댑터](../../writer-b/windows-adapter.mjs), [의존성 검사](../../writer-b/import-availability.mjs), [운영 진입점](writer-b-execution-routes.md).
