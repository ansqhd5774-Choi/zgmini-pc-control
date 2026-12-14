# #7109 조사 자산 증분 색인 재사용 계약

기준 브랜치: `codex/7109-survey-index-checkpoint-20261213`  
대상 코어: `controller/survey-index-checkpoint.mjs`  
저장 어댑터: `controller/survey-index-github-io.mjs`

## 적용 범위

이 문서는 #6869 조사 담당 코드에서 재사용할 데이터 계약이다. 자체로 조사 실행기나 GPT 호출 감시기를 만들지 않는다. GPT 내부 도구 호출 누락을 자동 감지하거나 대화를 자동 이어서 실행한다고 보장하지 않는다.

기존 B75 색인과 B76–164 원장을 원본으로 보존한다. 다음 누적 배치가 생기면 기존 manifest와 원격 파일을 다시 읽고, 새 증거만 추가한다. Controller·Runner·Workflow·예약·전역 Gate의 운영 설정은 변경하지 않는다.

## 고정 입력과 식별자

- 기준 source commit은 프로젝트 원장에 고정된 SHA를 쓴다.
- baseline Controller/Product 색인은 각 저장소, 경로, blob SHA, 경로 목록을 그대로 핀한다.
- 조사 자산 버전의 기본 키는 `repository + path + blobSha`다. 같은 경로의 변경 blob은 별도 버전이며, 동일 버전에 연결된 여러 batch/evidence/source commit은 provenance occurrence로 보존한다.
- 원장 또는 source commit의 연결을 입증하지 못하면 VERIFIED로 추정하지 않고 UNKNOWN으로 둔다.
- batch 81, 83, 89, 98처럼 근거로 확인된 zero batch는 manifest에 임의의 파일을 만들어 채우지 않는다.

## 재개 순서

1. 원격 checkpoint, index, ledger manifest를 읽고 현재 blob SHA를 수집한다.
2. `verifyCheckpointResume(checkpoint, remoteIndexBlobSha, manifest)`를 실행한다. index SHA 또는 manifest가 어긋나면 재개를 중단하고 원격 자료를 다시 대조한다.
3. `checkpoint.nextLedger` 한 건만 가져온다. 이미 완료된 원장은 재조사하지 않는다.
4. 각 후보는 source tree의 실제 blob SHA와 대조해 `verifySurveyCandidate` 결과를 만든다. 확인할 수 없는 값은 UNKNOWN으로 유지한다.
5. 새 항목만 `mergeSurveyEntries(existing.entries, candidates)`로 통합한다. 이후 `createSurveyIndex`로 기존 baseline 호환 구조를 유지하며 통합 색인을 생성한다.
6. index를 저장하기 전에 현재 원격 blob SHA를 다시 읽는다. `saveSurveyFileCAS`에 저장소·경로·브랜치·expectedBlobSha와 직렬화된 정확한 내용을 넘긴다. 어댑터에는 인증된 GitHub Contents API의 `readFile`, `writeFile`, `readHead` 포트를 주입한다.
7. 저장 결과의 blob SHA와 branch head SHA를 확보하고, 원격 readback 내용이 저장 payload와 정확히 같은 것을 확인한 경우에만 `advanceSurveyCheckpoint`를 호출한다. 완료 상태, 미해결 건수 0, partial=false, 이전 index SHA 일치, readback blob SHA, parent head SHA를 모두 충족해야 한다.
8. checkpoint 자체도 별도 원격 SHA-CAS로 저장하고 다시 읽어 blob SHA와 내용을 확인한다. 실패하면 저장을 반복하지 말고 원격 index/checkpoint를 재조회한 뒤 상태를 재구성한다.

## 중단·중복·충돌 처리

- `WRITTEN_VERIFIED`: 단 한 번 저장하고 원격 내용 및 receipt blob SHA가 일치한 상태다.
- `ALREADY_PRESENT`: payload가 이미 정확히 원격에 있다. 최근 보완된 어댑터는 이 경우에도 `readHead`를 호출해 현재 branch head SHA를 반환한다. 따라서 이전 실행에서 index 쓰기 이후 checkpoint 저장 전에 중단된 경우, 동일 payload를 다시 쓰지 않고 checkpoint 완료 레코드를 복구할 수 있다. 동일 payload가 이전 expected SHA와 같은 blob인 무변경 batch에서도 head SHA를 확인한다.
- `WRITE_RESPONSE_LOST_RECOVERED` 또는 `WRITE_RECEIPT_RECOVERED`: 쓰기 응답이 불명확했던 경우 exact-content readback 및 branch-head read를 통해 결과만 복구한다. 어댑터는 쓰기를 자동 재시도하지 않는다.
- `SURVEY_SAVE_CAS_MISMATCH`, `SURVEY_SAVE_READBACK_CONFLICT`, `SURVEY_SAVE_CONCURRENT_WRITE_CONFLICT`: 다른 변경이 감지된 경우다. 재조회·대조 전에는 재시도하거나 checkpoint를 전진시키지 않는다.
- exact replay에서 `readHead`가 누락·실패·잘못된 SHA를 반환하면 중단한다. branch head 없이 checkpoint parent를 추측하지 않는다.
- checkpoint의 동일 ledger 재호출은 정확한 동일 path/blob/batch일 때만 NOOP다. 변경된 ledger, 순서 역행, stale index pointer는 거부한다.

## B76–164 완료 자료의 최종 색인 결속

85개 batch ledger 진행 중 마지막 B164 처리 직후 기록된 index blob은 `f5faef99850f115506e0d7ec24c676dfcb0fae21`이다. 이후 B75 baseline 대비 고유 경로 최종 reconciliation으로 index blob이 `88bf0d514330f701bf518785629468a825225d48`로 확정되었다. 이는 ledger 처리 중간 readback을 덮어쓴 것이 아니다. 각 completed ledger의 index SHA는 당시 증거 그대로 보존하고, checkpoint 최상위 index pointer 및 `indexFinalization`에 post-ledger finalization을 별도 기록한다.

## 검증 경계

- 오프라인 회귀는 ordering, immutable asset version, provenance merge, UNKNOWN 보존, duplicate replay, CAS 충돌, 응답 유실, readback mismatch를 검증한다.
- 실제 GitHub Contents API smoke는 전용 테스트 경로에서 create/update/readback/stale SHA 409 거부를 확인한다. 운영 색인 원본을 smoke 대상으로 사용하지 않는다.
- 실제 네트워크 단절로 write 응답이 유실되는 상황은 GitHub API에 의도적으로 발생시키지 않는다. 해당 복구 분기는 결정적 가짜 포트 회귀로 검증한다.
- 이 계약은 재개 가능한 데이터 상태와 저장 프로토콜이다. 작업 호출, 대화 상태, 외부 에이전트의 스케줄·자동 지속성을 대신하지 않는다.
