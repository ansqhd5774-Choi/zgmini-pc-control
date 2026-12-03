# ZGMINI 공통 오류 인계 — Agent Handoff V1

## 목적과 범위

기존 `pc-job`, 6개 Runner, Controller, Writer 및 B급 승인·설치 경로를 변경하지 않고, 구조화된 장애 인계·중복 방지·진행 기록·검증 결과 반환을 연결한다. 공용 Controller 적용 대기열 #68과는 별도다.

이 경로는 장애를 분류하고 승인된 증거를 연결하는 GitHub 기반 인계 계층이다. 일반 ChatGPT 대화를 깨우거나, AI가 자동으로 코드를 수정·테스트·PR 생성하거나, PC 작업을 자동 재시도하는 실행기가 아니다.

## 저장소와 이벤트 인증

- 대상은 `ansqhd5774-Choi/zgmini-pc-control` 하나다. 다른 저장소에서 동일 라벨이나 JSON을 사용해도 이 Workflow의 접수 권한을 얻지 못한다.
- 같은 저장소가 Private인 경우 기존 Private 경로의 저장소 식별·Owner 이벤트 제한을 따른다.
- Public 경로는 저장소 ID `1442936296`, 소유자 ID `327938088`, 소유자 로그인 `ansqhd5774-Choi`가 모두 일치해야 한다. Public Issue 작성자도 로그인과 숫자 계정 ID가 모두 일치하는 Owner여야 한다.
- Public 경로는 Owner가 만든 Issue에 `agent-handoff` 라벨을 붙였을 때만 접수한다. 제3자 작성 Issue, 포크, 다른 저장소, 비슷한 로그인 문자열, 저장소 ID·Owner ID 불일치는 거부한다.
- 결과 및 진행 업데이트 댓글은 Owner 계정이 실제 작성한 `issue_comment.created` 이벤트여야 한다. Public 경로의 Issue 역시 정확한 Owner 작성자 ID를 다시 확인한다. 봇 작성 Public Issue나 임의 사용자의 댓글은 접수하지 않는다.
- `ZGMINI_AGENT_HANDOFF_ENABLED=true`는 접수 Workflow 실행의 기능 스위치다. 저장소 공개 여부, Owner 신원, Issue 작성자, 원본 요청, 결과 PR/Run 증명을 대체하지 않는다.
- Handoff 메타데이터 Worker는 현행 `agent-handoff.yml`의 `zgmini-pc-control`, `zgmini-seat-06` 라벨을 사용한다. Public 경로도 실제 저장소/actor/원작성자 인증과 활성 변수를 적용한다. 과거 별도 격리 Runner를 복원하지 않는다. Workflow별 최소 권한을 사용하고, checkout 자격 증명을 보존하지 않는다.

## 접수와 중복 방지

- Owner는 실제 원본 업무 Issue·요청 ID·Chat ID·브랜치·Source SHA·최초 실패 checkpoint를 확인해 별도 `agent-handoff` Issue에 V1 JSON을 기록한다.
- 원본 업무 Issue와 인계 Issue를 혼동하지 않는다. 원본 참조는 데이터 계보이며, 다른 저장소의 쓰기 권한이나 실제 담당자 수신을 뜻하지 않는다.
- 중복 기준은 `origin.repository + issueNumber + requestId + sourceSha + code + firstFail`의 SHA-256이다. 동일 실패는 기존 검증된 인계 증거를 재사용하고 별도 AI/PC 실행을 만들지 않는다.
- 접수 Broker는 대상 Issue의 작성자·본문·라벨·열림 상태를 재조회하고, 기존 댓글 원장을 전부 확인한다. 댓글 POST가 성공했는지 불확실하면 정확한 봇 댓글을 다시 읽어 확인하며 맹목적으로 재전송하지 않는다.
- 결과 댓글과 Owner 진행 댓글은 별도 계약으로 검증한다. 일반 자연어 댓글, 본문에 복사된 마커, 사용자 작성 봇 영수증은 인증 증거가 아니다.

## 발행할 JSON

아래는 스키마 모양의 예시다. 실제 Issue·requestId·chatId·sourceSha·checkpoint를 대조해 사용해야 하며, 예시 번호·식별자·해시를 운영 요청에 복사하지 않는다.

```json
{
  "schema": "ZGMINI_AGENT_HANDOFF_V1",
  "incidentId": "handoff-123456789abc",
  "origin": {
    "repository": "ansqhd5774-Choi/zgmini",
    "issueNumber": 1009,
    "requestId": "pc-123456789abc",
    "chatId": "chat-theme1",
    "branch": "codex/theme-fear-greed-integration-20261025",
    "sourceSha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "checkpoint": "COLLECT"
  },
  "failure": {
    "kind": "COMMON_CONTROLLER",
    "code": "RUNNER_IMPORT_STOP",
    "lastPass": "SOURCE_CHECKED",
    "firstFail": "RUNTIME_IMPORT",
    "fileRefs": ["controller/engine.mjs"],
    "evidenceIssueNumber": 908
  }
}
```

허용된 필드·형식은 `agent-handoff/contract.mjs`가 최종 기준이다. 자유형 원문 오류, 토큰·인증 URL, 절대경로, 비공개 원자료를 본문이나 로그에 포함하지 않는다.

## 담당과 진행 상태

1. `COMMON_CONTROLLER / COMMON_RUNNER / COMMON_WRITER`는 공통 프로세스 담당, `FEATURE`는 원래 기능 담당으로 분류한다.
2. AI 실행기가 연결되지 않았으면 `AWAITING_AGENT_CONFIGURATION`으로 보류한다. `ASSIGNED` 표시만으로 실제 담당자나 AI가 일을 시작했다고 간주하지 않는다.
3. 단계 전이는 `QUEUED → AWAITING_AGENT_CONFIGURATION / ASSIGNED → FIX_PROPOSED → TESTED → APPLIED_VERIFIED → RETURNED → OWNER_RESUMED` 증거를 요구한다. 허용되지 않은 단계 건너뛰기는 거부한다.
4. `TESTED`에는 실제 승인된 CI 증거, `APPLIED_VERIFIED`에는 대상 Runtime 설치·효과 검증, `OWNER_RESUMED`에는 원담당의 실제 수신·재개 확인이 필요하다.
5. GitHub 댓글이 `RETURNED`를 기록해도 일반 ChatGPT 대화가 자동 실행되지는 않는다. 댓글 작성자와 원담당 세션의 동일성을 추정하지 않는다.
6. 자동 PC 재시도는 0회이며 자동 AI 호출도 0회다. Handoff는 PC Job, Controller·Writer 요청 생성, 승인, Claim, Lease 또는 설치를 자동 수행하지 않는다.

## 결과 반환 계약

동일 `agent-handoff` Issue의 Owner 작성 댓글에 `ZGMINI_AGENT_HANDOFF_RESULT_V1` 결과를 기록한다. Broker는 다음을 다시 확인한다.

- 이벤트 저장소·Owner·Issue 작성자·댓글 작성자 및 Issue 라벨/상태
- 원래 handoff의 `incidentId`, fingerprint와 requestId/Chat ID/Source SHA 연결
- 같은 저장소 내 PR 및 승인된 Handoff CI Run의 실제 조회 결과
- PR의 실제 HEAD SHA와 성공 완료 Run의 HEAD SHA 일치, 허용 Workflow 이름·`pull_request` 이벤트
- 원본 Issue가 같은 제어 저장소에 있고, Owner 작성자 ID·요청 schema·requestId·Chat ID·원본 SHA·브랜치가 일치하는지
- 중앙 Handoff Issue와 원본 Issue 양쪽의 봇 댓글 원장·결과 ID·digest·readback 및 중복/충돌 여부

결과 PR/Run이 다른 공개 기능 저장소 `ansqhd5774-Choi/zgmini`에 있는 경우, 해당 두 메타데이터 조회만 공개 익명 GET으로 수행한다. 그 저장소의 비공개 자료를 읽거나 다른 저장소에 댓글을 쓰는 권한을 가정하지 않는다. 원본 업무 Issue가 이 제어 저장소에 있지 않으면 그 저장소에 자동으로 반환하지 않는다.

결과 JSON 예시:

```json
{"schema":"ZGMINI_AGENT_HANDOFF_RESULT_V1","resultId":"result-123456789abc","incidentId":"handoff-123456789abc","fingerprint":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","pullRequest":{"repository":"ansqhd5774-Choi/zgmini-pc-control","number":920,"headSha":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"},"testRun":{"repository":"ansqhd5774-Choi/zgmini-pc-control","runId":42450377234,"headSha":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}}
```

PR/CI 증거가 검증되어도 결과는 `RUNTIME_VERIFICATION_PENDING`이다. PC 버전, 설치 SHA, 백업, 원자료·저장·게시 결과 등 실제 Runtime 증거 없이 `APPLIED_VERIFIED` 또는 `OWNER_RESUMED`로 진행하지 않는다.

## 현재 검증 경계 (2026-11-29)

- Main 병합본 `3ccbc59bf40719ce4544966dc681d363b6e9d658`에서 Public Candidate Selector와 읽기 전용 Board가 기존 격리 Runner에서 실행된 사실을 확인했다.
- 당시 후보 스캔은 0건, Board readback은 `VERIFIED`, 미검증 Issue는 0건이었다. PC 운영 쓰기·자동 PC 재시도·AI 호출은 모두 0이었다.
- 이는 공개 이벤트 경로의 Runner 할당과 읽기 전용 조회가 실행됐다는 증거다. 실제 자연 장애의 접수 → 담당자 작업 → 결과 반환 → 원본 업무 복귀를 입증한 것은 아니다. 유효한 자연 이벤트가 없을 때 실제 운영 Issue를 만들어 시험하지 않는다.
- 운영 Runner 설정·Actions Variables·PC/Writer 설치·Controller 운영 상태는 이 계약의 소스/테스트 변경만으로 수정되지 않는다.

관련 회귀시험:
- `node --test tests/agent-handoff.test.mjs`
- `node --test tests/agent-handoff-work-progress.test.mjs`
- `node --test tests/agent-handoff-result.test.mjs`
