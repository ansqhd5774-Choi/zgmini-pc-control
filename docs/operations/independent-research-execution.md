# 독립 Controller 공통 연구 실행

새로운 저장자료 연구 함수를 추가할 때 Controller 작업명·함수별 어댑터·Workflow를 새로 설치하지 않는다. 기존 독립 Watchdog의 `pc-independent-research` 요청으로 불변 코드의 export를 실행한다. 기존 A/B/C 설치·게시·복구 경로는 변경하지 않는다.

## 일반챗 요청 방법

제어 저장소에 제목 `pc-independent-research`, 라벨 `pc-independent`를 가진 새 Issue를 생성한다. 본문은 아래 JSON이다. `sourceSha`는 실행할 코드의 정확한 40자리 커밋이며 연구 브랜치도 사용할 수 있다. 함수가 변경되면 새 SHA와 고유 requestId를 사용한다. 별도 Owner 재승인이나 작업별 Controller 등록은 필요하지 않다.

```json
{
  "schema": "ZGMINI_INDEPENDENT_RESEARCH_V1",
  "requestId": "pc-w06-r3-research-20261204-01",
  "sourceRepository": "ansqhd5774-Choi/zgmini",
  "sourceSha": "ea976ff401785aa0e9e98c5b0d5787fb54b058ee",
  "entry": "scripts/pc-writer/etf-market-fear-greed-r3-research.mjs",
  "exportName": "compareStoredEtfMarketCandidates",
  "args": [{"$dataPath": "pc-writer"}, {"throughDate": "2026-12-02"}],
  "readPaths": ["pc-writer/marketparquet-paid/etf_daily"],
  "packages": ["hyparquet"],
  "timeoutSeconds": 300,
  "checks": [
    {"id":"nasdaq-250-scores","pointer":"/reports/nasdaq/points","length":250,"finiteFields":["A","B","C","D","E"]},
    {"id":"dow-250-scores","pointer":"/reports/dow/points","length":250,"finiteFields":["A","B","C","D","E"]},
    {"id":"russell-250-scores","pointer":"/reports/russell/points","length":250,"finiteFields":["A","B","C","D","E"]}
  ]
}
```

공개 Issue와 `args`에 인증정보·원자료·비공개 점수를 넣지 않는다. 저장자료는 `readPaths`로 지정하고 일반 실행 인자만 전달한다.

`args`는 JSON 인자 배열이다. 단일 키 `$dataPath` 객체는 운영 data root 아래의 상대 경로로 치환된다. 이것은 읽기 권한을 부여하지 않으며 실제 읽기 권한은 `readPaths`에 한정된다. `packages`는 현재 운영 연구 환경에 설치된 패키지를 재사용하며 npm 설치나 의존성 업데이트를 수행하지 않는다. 기본 ESM 상대 import는 불변 Git Tree/Blob에서 자동 확보하고 Blob SHA를 확인한다. 패키지 파일은 기존 설치본에서 실행 임시 공간으로 복사한다. 보호 데이터·설정·인증은 코드 checkout에 복사하지 않는다.

## 연구 메모리 예산 — #6128

연구 자원은 공통 `heavy` 작업 lease와 별도다. Controller의 `maxHeavyJobs=1` 및 동일 DB·파일·설치 대상을 보호하는 lease를 메모리 증설만으로 늘리지 않는다.

#6128 후보 실행기는 다음 하나의 예산 객체를 사용한다.

| 예산 | 후보값 |
|---|---:|
| 독립 연구 최대 동시 자식 | 2개 |
| 자식별 Node old-space 상한 | 1,536MiB |
| 자식별 native/비-heap 예산 | 1,024MiB |
| 운영체제·기타 작업 보존 여유 | 1,024MiB |

여유 물리 메모리를 MiB로 읽어 아래와 같이 새 연구 접수 가능 수를 계산한다.

단독 연구는 기존 호환 기준인 여유 RAM 1GiB 이상에서 1개를 허용한다. 추가 병렬 실행은 현재 여유 RAM에서 시스템 여유 1GiB와 신규 자식 예산 2.5GiB를 확보한 경우에만 허용하며 최대 2개를 유지한다. 실행 중 자식의 메모리는 이미 현재 free RAM에 반영되므로 다시 차감하지 않는다. launch claim과 durable state로 중복·동시 실행을 제한한다. 여유 RAM 1.5GiB에서는 한 작업씩 기존 요청을 순차 처리한다. 1GiB 미만에서는 신규 시작만 대기하며 기존 실행을 메모리 변화만으로 종료하지 않는다.

1,536MiB는 V8 old-space 상한이지 프로세스 RSS 또는 Windows 전용 커밋 상한이 아니다. 실제 적용 전·중·후에는 기존 PC 모니터로 전체 가용 RAM, 연구별 RSS/전용 커밋, 시작·종료 시각을 측정한다. 후보값은 실PC 검증 전 운영값으로 간주하지 않는다. 측정 중 OOM·paging 급증·결과 회수 장애가 발생하면 새 연구 투입을 멈추고 해당 변경만 복원한다.

이 예산은 #6128의 코드 후보 기준이다. Main 병합, PC 설치/CAS 갱신, 실PC 동시 실행 및 일반챗 상세 결과 회수까지 각각 확인하기 전에는 운영 반영 완료로 보고하지 않는다.

## 실행과 결과

- Owner·대상 저장소 인증 및 설치 번들 검증 이후에만 요청을 처리한다.
- 연구는 별도 제한된 Node 프로세스로 실행한다. 운영 파일 쓰기, 자식 프로세스, 기본 네트워크 진입점은 허용하지 않는다. source와 명시된 저장자료만 읽고 결과 파일만 작성한다. 기존 인증 환경변수를 자식에 전달하지 않는다.
- 신뢰하는 사용자 저장소 코드를 위한 연구 경로다. 임의 외부의 적대적 코드를 실행하기 위한 보안 격리 서비스로 취급하지 않는다. 모든 권한의 운영 작업을 읽기 전용으로 위장하는 경로도 아니다.
- 함수·서명·연구 코드 변경은 새 요청의 데이터이며 새로운 Controller operation 또는 설치 조건이 아니다. 네이티브 애드온·외부 서비스·운영 쓰기가 필요한 작업은 기존 효과별 경로를 사용한다.
- 계산은 비동기로 진행한다. 실제 연구 자원의 메모리·동시 실행 수만 제한하며, 대기 연구가 다른 A/B/C 요청의 접수를 차단하지 않는다.
- `QUEUED / RESEARCH_RUNNING`은 실행 중이다. 조회 시간 종료를 계산 실패로 판정하지 않는다. 원래 요청을 관찰하며 같은 계산을 재제출하지 않는다.
- 완료 결과 전체는 기존 보호 영수증 디렉터리의 `research-result-<원본이슈번호>.json`에 보존하고 아래 인증된 비공개 저장소로 자동 전달한다. 공개 댓글에는 실행·검사 요약과 `privateDelivery` 조회 위치만 반환한다. 원자료·점수 배열·자유 텍스트는 공개하지 않는다.
- `PASS`는 함수 실행과 지정한 결과 체크 통과다. 산식 선택·설치·게시·서비스 반영 완료를 뜻하지 않는다.
- 전달 오류는 저장 영수증으로 회수한다. 같은 requestId·같은 본문은 기존 결과를 재사용하고, 본문 변경이나 실행 불명은 재실행하지 않는다. `UNKNOWN`은 실제 실패와 구분한다.

### 완료된 연구 결과를 후속 입력으로 사용

동일한 비교 계산을 반복하지 않고 보호 영수증을 후속 연구의 입력으로 전달하려면 `args`의 직접 원소에 단일 키 `$researchResult`를 지정한다. 값은 이전 원본 Issue 번호, requestId, sourceSha, 공개 실행 영수증의 resultSha256 네 필드만 포함한다. 한 요청에서 최대 4개의 서로 다른 완료 결과를 지정할 수 있다. 기존 V1 요청은 변경 없이 작동한다.

```json
{"$researchResult":{"issueNumber":5701,"requestId":"pc-w06-r3-research-20261204-01","sourceSha":"ea976ff401785aa0e9e98c5b0d5787fb54b058ee","resultSha256":"f5e867faf6c9d636bfb2efc3ca52c015da976348f2f6745b9e4420a42945a86f"}}
```

Watchdog은 기존 인증 요청의 원장과 실행 완료 종결 상태(PASS/RESEARCH_COMPLETED 또는 FAIL/RESEARCH_RESULT_CHECK_FAILED), nonce, 정확한 파일 해시 및 완료 wrapper를 대조한다. 검사 실패의 기존 판정은 보존하며 후속 연구 입력으로만 허용한다. child의 읽기 권한은 해당 원본 파일 하나에만 부여하고 전체 보호 디렉터리는 허용하지 않는다. child도 읽은 바이트의 해시와 wrapper를 검증하고 함수에 `value`만 전달한다. 일반 데이터 접근 범위와 기존 단회 실행·출력 보호는 그대로 유지한다. 원본 파일이나 상태를 변경하지 않으며 임의 경로·실제 함수 실행 실패/실행 중 결과·다른 요청의 결과로 바꿔치기·자기 참조·중복 참조는 허용하지 않는다. 후속 결과도 동일한 비공개 영수증 보관과 공개 메타데이터 계약을 따른다. 분석값이나 후보 추천을 공개 체크 메타데이터에 인코딩하지 않는다.

소스 구현/시험 통과와 실제 운영 설치는 별개다. 이 계약의 운영 적용 증거가 확보되기 전에는 해당 입력을 실제 요청에 사용하지 않는다.

## 재발 방지 검증

### 일반챗의 상세 결과 회수 — 항목별 재개발 불필요

상세 연구 결과는 `ansqhd5774-Choi/zgmini-private-results` **비공개** 저장소에 전체 JSON으로 전달한다. 시장·산식·상관계수·가중치·추후 추가 필드도 별도 반환 허용목록이나 Controller 재등록 없이 그대로 전달한다. 기존 요청 schema와 실행 권한은 바꾸지 않는다. 공개 댓글의 `RESEARCH_RESULT.privateDelivery`에서 `status: DELIVERED`, `repository`, `path`, `resultSha256`, `blobSha`를 읽고 GitHub 연결 도구 `fetch_file(repository_full_name: repository, path: path)`로 조회한다. CLI나 Windows 직접 접근을 일반챗의 필수조건으로 만들지 않는다.

결과는 원본 wrapper의 `value`에 있으며 JSON 원문 SHA256과 Git Blob SHA를 영수증에 연결한다. 요청 원장·nonce·완료 상태·원본 바이트를 대조하고 동일 결과는 같은 경로를 재사용한다. 검사 실패라도 함수가 완료한 결과는 기존 FAIL 판정을 보존하면서 회수할 수 있다. 실행 실패/미완료를 성공으로 바꾸지 않는다. GitHub API의 파일 크기·도구 출력 한도는 무제한으로 보장하지 않는다. 큰 결과는 확보한 파일의 필요한 부분을 읽고 전체 내용을 대화에 반복 출력하지 않는다.

업로드는 기존 부모 프로세스 인증을 사용하며 자식 연구 코드에 인증정보를 전달하지 않는다. 저장소 ID·Owner·private 상태·쓰기 권한을 매번 대조한다. 비공개 전달 실패는 `privateDelivery.status: PENDING`이며 계산의 실패와 구분한다. 기존 Watchdog은 저장된 종결 영수증에서 **전달만** 재개한다. 업로드 응답 불명은 원격 Blob을 먼저 확인하고, 파일 충돌은 덮어쓰지 않는다. 다른 A/B/C 작업을 이 전송의 전역 완료 대기로 묶지 않는다. 완료 전에는 ‘실행 성공’과 ‘상세 결과 수신 완료’를 구분한다.

기존 완료 결과도 계산 재실행 없이 같은 전달 함수를 사용할 수 있다. 이미 종료된 요청을 다시 실행 요청으로 만들지 않는다. 신규 계정/환경의 GitHub 연결이 비공개 저장소를 읽지 못하면 실제 연결 권한 문제로 구분하고 공개 댓글로 우회하지 않는다. 이 경로는 연구 **출력** 전체의 인증 전달이며, 인증정보나 임의 운영 파일을 공개/수집하는 권한을 추가하지 않는다.

실제 연결 확인: 비공개 저장소 ID `1483026037`의 무민감 probe를 일반챗 GitHub 연결 도구로 읽었고, 보존된 #5718 결과 전체를 같은 연결 도구로 회수했다. 재계산 0회. [실제 운영 증거](../../results/research-private-delivery-20261204.json): PR #5729 반영 후 기존 #5718 영수증의 자동 비공개 상세 결과 전달이 확인됐다. 최종 HEALTHY·READY2, 설치 잠금 없음, Runner 6/6 온라인. 설치기의 일시 STATE_UNKNOWN은 원본 보존 후 별도 최종 검증으로 회수했으며 설치/재시작을 반복하지 않았다.

운영 적용 중 `INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED / NEW_ORIGIN_VERIFIED`가 발생하고 나중에 READY2가 확인되면 설치를 재실행하지 않는다. 기존 인증된 Owner 실행 경로에서 `node tools/independent-cas-install.mjs --reconcile <원본 설치 requestId>`로 최종 검증만 재개한다. 정확한 원본 명세·Snapshot·설치 바이트·ACL·보호 상태·새 Guardian 계보·종료된 원래 설치 소유자·잠금 nonce가 모두 일치할 때만 잠금 전체를 원본 백업에 보관하고 HEALTHY를 확인한다. 원래 STATE_UNKNOWN은 보존하고 별도 `.reconciled.json`에 실제 복구 결과를 기록한다. 회수 실패는 계산/설치 재실행 사유가 아니다.

이후 정상 완료된 Writer B 설치로 `config.json`의 `source`만 변경됐다면 원래 설정으로 되돌리지 않는다. `--reconcile <원본 설치 requestId> --writer-successor <성공한 Writer requestId>`를 사용한다. Git에 보관된 SUCCEEDED/WRITER_B_INSTALLED_VERIFIED 결과, 로컬 원본 설정 백업·preimage·provenance·FINALIZED 원장, 실제 운영 HEAD를 대조한다. 원본 설정 해시는 Controller Snapshot과 같아야 하고 현재 설정 바이트는 그 원본의 source SHA만 정확히 바뀐 값이어야 한다. 다른 키·공백·추가 변경, 실패/다른 요청의 영수증, HEAD 불일치는 계속 중단한다. 다른 보호 대상·ACL·설치 소유자 검사는 그대로 유지하며 검증된 설정 승계 해시를 별도 복구 영수증에 기록한다. 설정·Task·운영 source를 이 복구 명령으로 수정하거나 설치를 반복하지 않는다.

실제 사례: #5756 (`18830000-5736-4d04-8a01-202612040002`)은 후속 #5763 (`19280000-5761-4db6-9c31-202612040004`)의 정상 source 전환을 대조해 HEALTHY_AFTER_RELEASE로 복구했다. [복구 증거](../../results/independent-cas-writer-successor-recovery-20261204.json)를 재사용한다.

새 함수·다른 인자에 대한 같은 실행기 재사용, 소스 변조·잘린 Tree 거부, 비공개 결과 보존, 운영 파일 쓰기·통신·자식 실행 차단, 결과 재사용과 전송 재개, 실행 불명 무재실행, 연구 중 다른 요청 진행을 기존 독립 CAS 회귀검사에 포함한다. 소스/fixture 검증과 운영 갱신·실자료 실행·자동 회수 증거는 별도로 기록한다.

## 실제 운영 검증 — 2026-12-04

- [공통 연구 #5701](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5701#issuecomment-7395359230): 일반챗 GitHub 연결 도구로 요청하여 독립 Watchdog에서 `compareStoredEtfMarketCandidates`를 단회 실행했다. 정확 연구 SHA `ea976ff401785aa0e9e98c5b0d5787fb54b058ee`, 세 시장 각 250×5 유한 점수, 합계 3,750점, CANDIDATE. 보호 결과의 0~100 범위와 summary/diagnostics/factorCorrelations/regimeEvaluation 존재를 확인했다. 공급자 호출·D1 쓰기·게시 0. 산식 최종 선정이나 서비스 반영은 하지 않았다.
- [다른 순수 export #5703](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5703#issuecomment-7395943255): 같은 계약으로 `isMarketSession` 실행·자동 회수 PASS. 데이터 읽기 범위 없이도 실행되며 기존 3,750점 계산을 반복하지 않았다.
- [기존 저장 인덱스 export #5705](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5705#issuecomment-7396145562): `paidDates` 실행·자동 회수 PASS. 명시한 2단계 폴더 경로를 불필요한 깊이 제한 없이 사용했고 보호 결과 754개 유효·정렬 날짜를 확인했다. 원본 날짜 배열은 공개하지 않았다.
- 최종 실행기 source `150292f738576e8782765cd0a1679580c0c985e0`, 기존 19모듈 갱신 요청 `7a228ed9-9b4f-42c1-ace9-05ebed0dd3bf`: `PASS / INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED / HEALTHY_AFTER_RELEASE`.
- 운영 갱신 전에 발견한 #5667 접수 복구는 [#5697](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5697#issuecomment-7395181388)에서 완료했다. 기존 Controller와 실패 원장을 유지하고, 이미 재개한 Workflow나 완료된 backlog를 반복하지 않고 잔여 잠금만 보존 회수했다. 최종 Controller·유지보수기 HEALTHY, 여섯 Runner 온라인, Workflow active, 설치 잠금 없음.
- 원자적 결과 보관·부분 기록 대기·단회 실행·읽기 전용 SQLite/스키마 조회·파일 쓰기/통신/자식 실행 거부·연구 중 다른 요청 진행의 회귀를 수행했다. 구현·CI·운영 반영·실자료·순수 export 검증을 구분한 [메타데이터 증거](../../results/common-research-operating-20261204.json)를 참조한다.

마지막 완료점은 운영 갱신과 위 세 요청의 자동 결과 회수다. 새 함수는 이 문서의 요청 JSON에서 정확한 SHA·export·args·readPaths를 정해 새 고유 요청으로 실행한다. 완료된 #5701·#5703·#5705를 재실행하거나 source/설치 사전점검을 반복하지 않는다. #1910은 실제 비교 단계까지 완료했으며 남은 스트레스·편향·표본 외 평가와 추천은 확보한 보호 결과를 재사용한다.

## 2026-12-09 단독 실행 회귀 수정 및 실제 반영

PR #6475로 단독 1GiB 진입 기준을 복원하고 추가 병렬만 현재 여유량 기준으로 판단한다. 설치 진입에서 발견한 최초 Task 5분/현재 30분 해시 불일치는 PR #6477에서 기존 19→19 명세의 정확한 Core Task preimage를 결합하여 해결했다. 최초 보호 원장과 Task 자체는 변경하지 않고, 설치 중 현재 전체 보호 상태 불변을 확인한다. Task preimage 없는 다른 경로는 기존 drift 거부를 유지한다. 새 승인 절차·예약·Runner를 추가하지 않는다.

PR #6478 명세의 단회 CAS 설치는 `PASS / INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED / HEALTHY_AFTER_RELEASE`다. 실제 19개 설치 파일 해시와 Watchdog HEALTHY·standby 2개·현재 30분 Task 보존을 확인했다. 설치된 실제 함수의 1.5GiB 진입 검사와 회귀시험은 통과했으나 새 정책 하의 저메모리 실제 업무 부하 시험은 미실행이다. #6472·#6474는 원본 요청으로 실행·비공개 결과 전달 완료됐지만 갱신 완료 전 결과이므로 새 정책의 실측 증거로 재분류하지 않는다. [검증 JSON](../../results/research-memory-admission-20261209.json)을 재사용한다.
