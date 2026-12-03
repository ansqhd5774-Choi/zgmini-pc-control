# Writer 최소 효과·진단 호환 계약

## 실제 적용·재사용 증거 — 2026-12-03

[PR #5592](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5592)에서 구현했고 CI 9/9, Windows 관련 329 검사 PASS다. [운영 증거 JSON](../../results/writer-compatible-effects-20261203.json)을 재사용한다. 독립 수신기는 [#5594](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5594) PASS로 갱신됐고 Receiver도 기존 7파일 인계로 `aad7efd9a67a427f01e322ffefb68425a56c9fd6` 설치·Windows 출처 검증 PASS다. 해당 SHA의 전체 실행 소스 검증도 PASS했다.

실제 운영 원본이 저장된 A #5586의 해시와 같고 후보가 고정 SHA임을 확인한 읽기 전용 비교에서, 전체 `local-cycle.mjs` 교체는 `asset-r10-sp500-refresh.mjs`, `earnings-risk-provisional-r23-hook.mjs`를 NOT_FOUND로 재현했다. 메모리에서 주석 한 줄만 삽입한 비교 합성/import 검사는 PASS였다. 이 비교는 새 업무 코드·효과 명세나 Writer 설치 성공 증거가 아니다.

코드 변경 후의 새 읽기 전용 [#5595 실제 회신](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5595#issuecomment-7369949098)에서도 ORIGINAL/TASK/CANDIDATE는 PASS, IMPORT는 BLOCKED와 함께 위 두 상대 경로·사유를 자동 회수했다. 기존 전체 교체 명세를 그대로 사용했으므로 그 효과의 준비는 여전히 실패다. 기존 #5588/#5522는 재실행하지 않았고 업무 Writer·Provider·DB/D1을 변경하지 않았다. 해당 업무는 이 계약으로 최소 삽입 효과를 구성해 진행하며, 실패한 전체 교체를 반복하거나 무관한 두 기능을 임의 추가하지 않는다.

## 목적과 적용 범위

#5522/#5588처럼 운영 overlay와 Main의 공통 파일을 같은 기반으로 취급하여 다른 기능의 import까지 설치하려는 문제를 줄인다. 기존 설치기를 교체하지 않고 이미 #4871에서 실증된 삽입 합성을 독립 scoped effect에 연결한다. 새 Runner·Workflow·예약·Owner 승인 Gate는 없다. 새 기능의 구현 완료와 개별 업무의 설치 성공은 구분한다.

## 기존 형식과의 호환

`ZGMINI_WRITER_B_PREPARATION_EFFECT_V1`, 기존 준비/B 요청 envelope, M/A 의미 및 기존 3필드 파일 항목을 그대로 유지한다. 전체 교체와 신규 파일 추가는 기존 동작이다. M 파일에만 아래 두 필드를 선택적으로 추가할 수 있다. 지원 소스가 실제 Receiver에 반영된 뒤 사용하며, 구버전이 모르는 형식을 전체 교체로 해석하지 않는다.

```json
{
  "path": "scripts/pc-writer/local-cycle.mjs",
  "change": "M",
  "afterSha256": "<운영 원본에 정확 삽입 후 계산한 SHA256>",
  "candidateSha256": "<고정 후보 checkout의 해당 파일 전체 SHA256>",
  "insertions": [
    {"anchor": "<운영 원본의 고유한 한 줄>", "position": "before", "text": "// 검토된 최소 추가 코드\n"}
  ]
}
```

예시의 꺾쇠 값은 실제 값으로 치환한다. `afterSha256`는 Main 전체 파일의 해시가 아니다. `beforeSha256`는 공개 요청에서 받지 않고 기존 보호 A 원장에서 결합한다. candidate 해시는 후보의 출처를 고정할 뿐 후보 파일 전체를 복사하라는 지시가 아니다. 삽입은 기존 `validateInsertions`/`applyApprovedInsertions`/`materializeApprovedWriterFile`을 사용하며 고유 anchor, 순서, 원본 줄바꿈, 후보·원본·합성 결과 해시를 확인한다.

공통 `local-cycle.mjs`/`run-local.mjs`의 작은 기능 변경은 운영 원본 기준 삽입을 우선한다. 명시적인 전체 교체는 계속 지원하지만, 운영 원본과 Main의 차이 및 새 import 범위를 확인한다. 실패했다고 자동으로 파일을 추가하거나 다른 모드로 바꾸지는 않는다.

## 실행 흐름

1. 기존 A 원장·현재 HEAD/Config·대상 파일의 유효한 증거를 재사용한다. 파일 집합/M·A/후보/현재 원본이 그대로면 설치 방식만 바꾼다는 이유로 A를 반복 실행하지 않는다. 실제 범위·원본 변경만 해당 계약대로 확인한다.
2. 기존 `insert-preview-readonly`/`pc-writer-insert-preview-once`로 anchor와 합성 AFTER 해시를 구한다. 원본·Task XML·삽입 본문을 결과에 공개하지 않는다. 실패한 요청은 그대로 보존한다.
3. Main의 정확한 효과 명세에 M 삽입 항목을 연결한다. effect 해시와 새 B 요청은 새 효과에 맞게 작성하며, 과거 실패/소모 requestId를 재사용하지 않는다.
4. 기존 `pc-writer-prepare-readonly`가 보호 원본과 고정 후보에서 실제 AFTER를 합성한다. 의존성 검사는 이 합성 결과에 대해 수행하므로 Main 전체에만 있는 무관한 새 import를 의무화하지 않는다. 실제 삽입 코드에 필요한 새 import는 현재 원본 또는 같은 승인 파일 집합에 있어야 한다.
5. 독립 Receiver가 같은 명세·A·현재 원본을 다시 확인한 뒤 기존 설치기의 CAS·공유 lease·단회 Claim·백업·잠시 중지/복원·rollback을 사용한다. 삽입 메타데이터도 효과/manifest 해시에 포함하며 설치 중 바꿀 수 없다. 준비 성공은 설치 권한이나 설치 성공이 아니다.

## 실패 결과 호환

기존 `status/code`와 준비 그룹 요약은 유지한다. 실패 결과에는 선택적으로 `importDiagnostics`를 추가한다. `sourceKind=APPROVED_AFTER`, 승인된 후보의 상대 source/dependency 경로, 고정 reason만 최대 8개·omitted 수와 함께 제공한다. 절대 경로·원본 소스·환경변수·config·오류 메시지/stack은 포함하지 않는다.

준비 결과, 독립 B 정규화, 영구 원장 재조회, GitHub 댓글과 JSON/TXT는 같은 경로/사유를 보존한다. 새 공개 필드는 각 경계에서 다시 검증한다. 기존 `privateImportDiagnostics`는 계속 로컬 전용이며 이 필드만 존재한다고 공개로 승격하지 않는다. `NOT_FOUND`와 `READ_ERROR`/`OUTSIDE_ROOT` 등을 구분한다. 진단은 관찰이며 설치 통과 조건을 대신하지 않는다.

관련 구현: [효과 계약](../../writer-b/contract.mjs), [합성기](../../writer-b/insert-only-patch.mjs), [준비·설치 어댑터](../../writer-b/windows-adapter.mjs), [의존성 검사](../../writer-b/import-availability.mjs), [운영 진입점](writer-b-execution-routes.md).
