# 사용자·GPT·GitHub·PC의 필수 기술 증거 반환

사용자 요청의 후속 작업에 필요한 기술 증거는 선택적 부가 정보가 아니다. 실행 결과를 PC에 기록하는 것과 GPT에게 전달하는 것은 별개다. 인증·CAS·Claim·잠금·백업 보호는 유지하고, 새 승인·예약·전체 재점검 Gate는 추가하지 않는다.

## 공통 계약과 단계별 책임

- PC: 원래 실행 결과와 전체 원장을 보존하고 source/Manifest/파일 해시, 상대 경로, PRESENT/ABSENT, Native AFTER, 단계·오류 코드·실행 식별값을 생성한다.
- 반환 처리: `ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1`로 기술 필드를 보존한다. 필수 값이 잘못됐거나 scoped PRESENT/Native AFTER hash가 누락되면 `returnContract.status: INCOMPLETE`, `missingFields`를 반환한다. 원래 실행 PASS/FAIL은 바꾸지 않는다.
- GitHub: JSON/TXT 및 필요한 분할 파일의 실제 바이트를 원격 확인한다. 요약/미완료는 `REPORT_SUMMARY_UPLOADED`, 완전한 기술 증거는 `REPORT_UPLOADED`로 구분하며 실행·설치·업무 완료와 혼동하지 않는다.
- GPT: 전달받은 증거로 다음 명세·검증·판정을 수행한다. 사용자에게 보호 원장을 찾아달라고 하거나 동일 효과를 다시 실행하지 않는다. 실행·전달·목표 완료를 나눠 보고한다.

Config/환경변수 원문, 인증정보, 명령행, 자유 오류 메시지, 절대 경로, 공급자 원자료는 공개 기술 증거가 아니다. 이 값들을 무차별 공개하지 않고, 진단 가능한 machine code·고정 사유·상대 경로와 해시는 보존한다. 연구 분석 원문은 기존 인증된 비공개 결과 저장소 전달 계약을 그대로 사용한다.

## 공통 구현과 기존 설치 호환

- `tools/independent-cas-projection.mjs`: `publicTechnicalCode`, `projectTechnicalEvidence`, `normalizeTechnicalEnvelope`.
- Controller의 기존 `controller/core-source-context.mjs`에도 같은 순수 계약을 내장한다. 기존 Controller 파일 범위와 독립 19개 모듈을 유지하기 위한 배치이며, 두 구현의 바이트 일치를 회귀 테스트로 검증한다. 변경 시 동일 블록을 함께 갱신한다. 새 설치 파일이나 별도 실행기를 추가하지 않는다.
- 일반 PC Job의 `publicPcReportProjection`과 독립 A 실행기가 같은 기술 계약을 적용한다. 과거 SUMMARY_ONLY는 이력으로 유지하며 기존 사후검사는 과거 형식과 원장 hash가 결합된 새 형식을 함께 지원한다.
- B 요약은 원래 실패 상태(FAILED/RECOVERY_REQUIRED 포함), 설치 식별 해시·파일 수, 대기·시간·보호·전달 정보를 보존한다. null/UNKNOWN은 실제 PASS가 아니다.

## 대용량 결과

일반 PC Job은 요약 hash로 파일 목록을 대체하지 않는다. `renderCompleteReport`가 전체 기술 결과를 분할하고 기존 atomic uploader가 JSON/TXT와 모든 part를 같은 commit에 저장·readback한다.

`reportTransfer.status: PAGED`이면 `partCount`, `pathPattern`의 1부터 마지막까지 전부 읽는다. 각 `ZGMINI_REPORT_PART_V1`의 index/count/jobId/fullSha256, base64 canonical encoding, chunkSha256를 확인하고 순서대로 합친다. 최종 bytes/fullSha256를 확인한 뒤 JSON으로 해석한다. `assembleReportParts(envelope,parts)`가 이 절차를 수행한다. 부분 회수나 재정렬·변조를 완료로 처리하지 않는다.

독립 A는 큰 결과를 보호 receipt와 분리된 content-addressed 파일에 보존하므로 영수증 16KiB 제한에 걸려 결과를 잃지 않는다. 작은 결과는 `OPERATION_EVIDENCE`, 큰 결과는 `OPERATION_EVIDENCE_DELIVERY`의 markerPrefix/partCount/sha256와 동일 Issue의 `ZGMINI_OPERATION_EVIDENCE_PART_V1` 댓글로 반환한다. 모든 part의 chunkSha256/index/count와 최종 sha256를 확인한다. 전송 재시도는 저장 결과만 사용하고 작업을 다시 실행하지 않는다.

## 과거 일반 PC Job 결과의 보완 전달

원래 요청이 SUMMARY_ONLY지만 보호 원장에 필수 증거가 있다면, 기존 인증된 운영 실행 도구로 아래 **전달 전용** 유틸리티를 사용한다. 일반챗의 필수 사용자 수동 단계나 새 설치 요청이 아니다.

```powershell
& E:\ZGmini\runtime\node.exe tools/return-retained-pc-result.mjs --issue 6549
```

6549는 이번 사건이다. 다른 작업은 실제 원본 Issue 번호를 사용한다. 도구는 인증된 Owner/저장소·원본 Issue·요청 digest·원장 source/operation/jobId와 무변경 읽기 결과를 대조한다. 원래 실행 파일·DB·Task·Claim은 변경하지 않는다. 원래 공개 artifact는 덮어쓰지 않고, 별도의 `results/retained-pc-evidence-<issue>-<sha256>.json` 및 원본 Issue 댓글로 회수한다. 동일 bytes는 재사용하고 write 응답 불명은 GET으로 대조한다.

`status: DELIVERED`는 전달 성공이며 `executionStatus`, `evidenceStatus`, `missingFields`를 함께 읽는다. 충돌·검증 실패 시 원래 효과를 재실행하지 않고 정확한 전달 실패를 해결한다.

## 확인 범위

[점검 결과](required-result-return-audit-20261210.md)의 F01~F08을 공통 기술 반환·전송·상태 계약으로 보완한다. Source/CI, 기존 원장 보완 전달, Controller·Receiver·Watchdog 운영 반영, 실제 원격 소비 검증은 각각 별도 증거다. 이 문서 자체를 전체 운영 적용 완료 증거로 사용하지 않는다.

## 연구 준비 실패의 필수 진단

2026-12-17 [실패 이력·반환 경로 감사](failure-return-audit-20261217.md)에서 이 보강이 연구 **함수 실행 예외**까지 적용된 것은 아님을 확인했다. 원본 `diagnosticCode=null`을 공개 처리만의 문제로 단정하지 않고 생성 단계부터 대조한다. 기존 `returnContract=COMPLETE`는 실제 실패 원인 규명 완료를 뜻하지 않는다. 감사·수정 명세와 실제 코드 수정·운영 적용은 구분한다.

연구 준비의 예외는 기존 `result` → `operationEvidence` → 보호 영수증 → GitHub 댓글 경로로 반환한다. `stage`, `cause.code`, 해당 단계의 선언된 상대 `cause.path`, `executionStarted`, `diagnosticComplete`를 보존한다. 원래 코드가 없으면 `cause.code=UNVERIFIED`, `diagnosticComplete=false`로 표시한다. 전송 완전성과 원인 확인 여부는 서로 다르다. 메시지·stack·절대 error.path·인증정보는 공개하지 않는다.

준비 단계의 조회·소스 확보·파일 접근 실패는 새 오류명마다 별도 반환 기능을 등록하지 않는다. 전달 실패는 보존된 진단만 재전달한다. #7070의 과거 영수증에는 원래 예외가 없으므로 이 변경으로 당시 원인을 복원했다고 주장하거나 해당 연구를 재실행하지 않는다.
