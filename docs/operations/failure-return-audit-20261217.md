# 실패 이력 전수 목록 조사와 원인 반환 결함 — 2026-12-17

추적 이슈: [#8005](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8005). **조사·재현·수정 명세 완료 / 런타임 수정·설치 미실시**. 이 문서의 반영을 F01~F06 수정 완료로 해석하지 않는다.

## 최종 집계

| 대상 | 확인 결과 |
| --- | --- |
| Issue / PR | 4,903 / 5,417개 |
| 댓글 | 21,333건 |
| 실패·취소 등 최신 종결 Run | 8,149개 (실제 운영 장애 건수가 아님) |
| 재시도·이전 관측을 포함한 Run/attempt index | 49,913개 |
| 실패·취소 등 로그 조회 | 8,256건: READ 7,714 / 접근 불가·삭제·만료 가능 539 / 수집 읽기 실패 3 |
| 저장 결과 | JSON 3,362개 파싱, 파싱 오류 0, 실패·불완전 후보 813파일 |
| 분류 원장 | 9,005개: terminal 실행 8,256 / 저장 영수증 후보 740 / 연구 실패 9. 고유 운영 장애 수가 아님 |
| 정합성 | 산출물 8개 SHA-256·바이트 수, Run/attempt 중복, 사례 ID 중복, 모든 terminal 사례의 조회 상태, Issue/PR 수 대조 PASS |

3건의 READ_FAILED는 감사 수집 단계의 읽기 실패로 근본 원인을 확정하지 못했다. 원래 운영 실행의 오류 코드로 확대하지 않는다. 모든 READ 로그의 인과관계를 수작업으로 확정했다는 뜻도 아니다. 원장은 안전한 enum·예외 class·미정의 symbol을 자동 추출했고, 개별 root cause가 확인되지 않은 사례는 UNVERIFIED로 남겼다. Source/Runtime 교차 추적과 격리 재현으로 확정한 공통 경로는 아래 표에 구분한다.

## 조사 목표와 판정 범위

두 저장소의 접근 가능한 Issue·PR·댓글·Actions 실행 목록과 현재 Main의 저장 결과를 수집하고, 실패 원인이 생성·보존·전달되는 지점을 대조한다. **목록 전수 분류와 모든 사건의 근본 원인 규명은 다르다.** 로그·원본 증거가 없는 사건은 미확정으로 남긴다. CLOSED·CI 성공·전송 완료는 업무 해결의 증거로 사용하지 않는다.

수집 기준시각·건수·누락 범위는 [scope.json](../../results/failure-return-audit-20261217/scope.json), 사건 분류는 [cases.jsonl](../../results/failure-return-audit-20261217/cases.jsonl), 댓글 증거는 [comment-evidence.jsonl](../../results/failure-return-audit-20261217/comment-evidence.jsonl), 핵심 재현은 [diagnostic-probe.json](../../results/failure-return-audit-20261217/diagnostic-probe.json)을 정본으로 사용한다. 모든 원문 댓글·API 응답·로그는 GitHub에 재게시하지 않고 기술 필드만 선별한다.

생성시각 상한은 2026-12-17 03:31:26 KST이다. API는 과거 시점 상태의 원자적 스냅샷을 제공하지 않으므로 조회 중 변경·삭제·댓글 수정과 이후 생성 건을 구분한다. 실패 종결 상태는 날짜·상태 분할로 전수 목록을 조회했고, 성공/neutral도 이전 실패 attempt 발견을 위해 조회한다. 최신 skipped 전체는 실패라고 간주해 수집하지 않았으며 그 안의 미발견 과거 attempt까지 전수 확인했다고 주장하지 않는다.

감사 중 Main `0ea697b026b0b850ebc6427433b43189306dc614`를 추가 대조했다. 연구 실행·연구 반환·Host 요청 검증 파일은 기준 소스와 동일했다. 두 기술 projection에는 Cline 격리 검증 schema 전용 보강 19줄씩이 추가됐으나 일반 연구 실패의 F03 경로는 바뀌지 않았다. 이는 소스 대조이며 새 실PC 설치/검증을 의미하지 않는다. 파일별 Blob 근거는 [latest-source-cross-check.json](../../results/failure-return-audit-20261217/latest-source-cross-check.json)에 있다.

## 코드와 실측으로 확인한 결함

| ID | 위치 | 확인된 문제 | 최소 수정 명세 |
| --- | --- | --- | --- |
| F01 | `tools/independent-cas-operation-handlers.mjs`, `independentResearchBootstrap` catch | ReferenceError·SyntaxError가 허용 목록에 없어 원본 결과부터 diagnosticCode=null. ENOENT는 Error로 축약. 예외 메시지·원인 코드·단계가 이 시점에 소실됨 | 기존 부트스트랩에서 안전한 error class·machine code·고정 실행 stage·불변 소스 내부 위치를 정규화. 원래 정보가 없으면 명시적 미확인 사유 반환. 원자료·인증정보·자유 메시지는 공개하지 않음 |
| F02 | 같은 파일 `pollIndependentResearch`, `tools/independent-cas-watchdog-runtime.mjs`의 `projectIndependentResearchReceipt` | 생성·부모 수신·외부 projection에 연구 전용 허용목록이 반복됨. 한 계층만 수정하면 다음 계층에서 새 원인이 다시 null이 될 수 있음 | 기존 설치 모듈 범위 안에서 하나의 진단 계약을 재사용하고 생성→수신→저장→댓글 동일 값 보존 시험. 오류 종류별 새 operation 등록·설치 불필요 |
| F03 | `tools/independent-cas-projection.mjs`와 `controller/core-source-context.mjs`의 `projectTechnicalEvidence` | 두 구현 모두 FAIL·일반 오류 코드·diagnosticCode=null인 결과가 COMPLETE로 판정됨. 필수 실패 진단 유무를 검사하지 않음 | 실행 상태는 유지하고 `transportStatus`와 `diagnosticStatus`를 구분. 필수 실패 stage/code가 없으면 diagnostic INCOMPLETE와 missingFields·고정 누락 사유 반환. 두 구현의 동일 계약을 유지하고 진단 불완전 때문에 동일 효과를 재실행하지 않음 |
| F04 | `pollIndependentResearch` launch/무결과 분기 | 자식 stdout/stderr를 버리고, error 이벤트를 빈 처리기로 수신. 원본 파일을 만들기 전 사망한 실행은 기한 후 RESEARCH_OUTCOME_UNVERIFIED로만 남을 수 있음 | 기존 state에 확인된 exitCode/signal/launch error와 마지막 stage 보존. 종료 미확인과 확인된 종료 실패를 구분. 원문 stderr의 무차별 공개 금지 |
| F05 | `deliverIndependentResearchReceipt` | completed=false 연구 실패는 결과 전달 대상에서 제외됨. 원본부터 상세 예외를 버린 경우 비공개 전달로도 복구 불가 | 성공 분석 결과 전달과 실패 진단 전달을 구분. 실패도 기존 보호 저장·안전한 기술 영수증으로 전달하고 원본 hash 연결. 이미 소실된 과거 예외를 복원했다고 주장하지 않음 |
| F06 | `tools/pc-host-inventory-readonly.mjs` authenticate 및 Process 호출부 | #7895는 UUID 아닌 requestId가 정규화 후 동일 검증기에서 거부됨. 여러 실패 조건이 REQUEST_SCOPE_INVALID 하나로 뭉침 | 요청 생성기의 UUID 자동 생성과 기존 검증 함수 재사용. request ID·schema·필드·role 오류를 고정 subcondition으로 구분. 생성 시 검증하되 별도 Owner 승인·PC 전역 Gate 추가 금지 |

F03은 현재 계약이 전송 형식의 완전성을 의미한다는 기존 의미와 구분해야 한다. 기존 COMPLETE를 과거 업무 성공으로 소급 해석하지 않고, 소비자가 진단 완전성으로 오독하지 못하게 분리한다.

## 과거 개선이 끊긴 지점

| 과거 개선 | 실제 범위 | 이번 확인 |
| --- | --- | --- |
| [#6546](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6546), `edabf3481` | 독립 B 오류 코드와 진단 결과 반환 | 별도의 연구 자식 프로세스 catch가 동일 계약으로 통합됐다는 증거가 아님 |
| [#6551](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6551), `fb92b5d4e` | 기술 증거 반환·저장 결과 회수 공통화 | 필드 형식 보존과 실패 필수 원인 생성 보장은 달랐음. F03 재현으로 범위 확인 |
| `5ee2d573e`, `ea6a0797d` (2026-12-13) | 연구 **준비 단계** stage·cause.code·상대 경로 보존. ENOENT/EACCES 등 준비 실패 회귀검사 | 연구 **함수 실행 단계**의 별도 catch·summary·projection은 그대로. #7928/#7930 실제 부트스트랩이 감사한 소스와 바이트 동일하여 현재 소스 자체에도 같은 누락이 있어 설치만 갱신하면 해결된다고 볼 수 없음 |
| [#7569](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7569), `c6aa38070` | Writer 소문자·하이픈 stage 반환 호환 | 별도의 개선 범위. 연구 예외 누락을 Writer stage 수정의 실패 또는 모든 개선의 롤백으로 단정하지 않음 |

## 핵심 사건의 증거와 한계

구조화된 RESEARCH_RESULT 댓글 208건 중 명시적 실패 요약은 9건이다. 그중 `RESEARCH_EFFECT_NOT_ALLOWED` 3건은 차단 코드가 남아 있고 해당 정책의 타당성까지 이 감사에서 확정하지 않는다. `RESEARCH_FUNCTION_FAILED` 6건은 `Error`만 2건(#5870/#7852), `TypeError`만 1건(#7031), 진단 코드 null 3건(#7907/#7928/#7930)이다. 이 수치를 전체 시스템 실패의 비공개 비율로 확대하지 않는다. 실제 댓글 링크는 `comment-evidence.jsonl`에서 이슈 번호로 찾을 수 있다.

- 작업 중 추가 접수된 `GitHub CLI 미설치` 보고는 운영 PC의 실제 관측과 다름: `Get-Command gh`가 `C:\Program Files\GitHub CLI\gh.exe`를 반환하고 `gh --version`은 2.102.0이다. 이 감사의 인증된 GitHub 조회도 실제 성공했다. 일반챗에 셸 도구가 없거나 다른 실행환경에서 PATH가 다르다는 사실을 운영 PC의 미설치로 확대하면 안 된다. 다른 작업자의 실행환경 자체는 확인하지 않았으므로 그 환경까지 설치됐다고 단정하지 않는다.

- [#7895](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7895), [Run 49850922033](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49850922033): REQUEST_SCOPE_INVALID. 실행 당시 요청 ID `2060-cnn-minute-cadence-20261217-01`은 UUID 계약 불충족. Process→Host 정규화는 코드에 존재한다. 검증기 연결 오류라는 초기 GPT 설명은 오판이며 정정됨. CNN API 수집 실패 증거가 아님.
- [#7928](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7928), [#7930](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7930): 보존된 PC 원본 JSON부터 FAILED / RESEARCH_FUNCTION_FAILED / diagnosticCode=null. 원본 hash가 공개 영수증과 일치하고 실제 invoke 부트스트랩이 감사한 소스와 동일함. **공개 projection만의 문제로 분류할 수 없다.** 원래 예외 종류는 소실되어 미확정이다.
- #7928→#7930 변경은 기간 제한뿐 아니라 forward 표본 처리 변경도 포함한다. 정확한 예외가 없는 상태에서 조회량을 근본 원인으로 확정할 수 없다. 새 source/ID를 사용했다는 사실만으로 원인에 근거한 수정이 입증되지는 않는다.
- `diagnostic-probe.json`: 운영 자료와 무관한 임시 fixture 4개로 ReferenceError/SyntaxError→null, ENOENT→Error, TypeError→TypeError 재현. 실제 과거 연구를 재실행하지 않았다. 이 재현을 근거로 #7928/#7930의 원래 예외를 ReferenceError라고 단정하지 않는다.

## 후속 구현 작업 지시

1. F01·F02를 하나의 연구 실패 진단 계약으로 먼저 수정한다. 기존 결과 schema와 Legacy reader를 유지하며 phase, cause.code/errorClass, 진단 완전성, source-relative 위치를 명시한다. 민감 원문과 안전한 기술 정보는 구분한다.
2. F03을 적용해 실패 진단 누락을 정상 전달로 오독하지 못하게 한다. 전송과 진단 상태는 별도이며 원래 실행 FAIL/UNKNOWN은 바꾸지 않는다. 누락이 보이면 다음 동일 효과를 실행하지 말고 기존 보존 증거를 우선 회수한다.
3. F04·F05에서 import 이전 실패, 함수 throw, 입력 해석, 직렬화, 결과 기록, child spawn/exit, timeout, 전달 실패를 서로 구분한다. 보호된 실패 진단은 성공 결과처럼 재회수 가능하게 하되 무차별 원문 공개를 하지 않는다.
4. F06은 현재 공통 생성기와 validator를 재사용해 UUID와 허용 필드를 자동 구성하고 정확 subcondition을 반환한다. 연구 requestId 계약은 UUID와 다르므로 전역 UUID 규칙을 추가하지 않는다.
5. 회귀검증: ReferenceError/SyntaxError/TypeError/RangeError/ENOENT/EACCES/ERR_ACCESS_DENIED/안전한 사용자 정의 code/문자열 throw/throw null/잘못된 export/import 실패/직렬화 실패/무결과 자식 종료/전달 중 누락을 검사한다. 모든 테스트에서 생성→부모→보존→projection→JSON/TXT·댓글 값과 diagnosticStatus를 대조한다. 인증정보·원자료 비노출도 확인한다.
6. 수정 코드·관련 검사·기존 CAS 적용·실제 비파괴 실패 fixture의 최종 회수는 각각 보고한다. CI/문서만으로 실PC 반영 완료를 주장하지 않는다. 과거 실패 원본·Claim·checkpoint를 변경하거나 다시 실행하지 않는다.

이번 감사는 조사·수정 명세까지이며 Controller·Watchdog·Receiver·운영 Task·DB·공급자·배포·토큰을 변경하지 않았다. F01~F06은 발견된 코드 경로이며 전체 과거 실패의 원인이 모두 이것이라는 뜻은 아니다.
