# PC Job 접수·실패 통지 정본

일반 A 요청은 제목 `pc-job`, 생성과 동시에 라벨 `pc-job`, 본문은 `ZGMINI_PC_JOB_V1`의 compact JSON이다. 설명을 제목에 붙이거나 JSON 밖에 넣지 않는다. 목적 설명은 별도 기록에 남긴다. 기존 유지보수 postcheck 제목 계약은 그대로다. 이 절차는 새 Owner 승인이나 PC 실행 권한을 추가하지 않는다.

## 요청 생성

기존 인증 CLI가 있으면 같은 검증기를 재사용하는 `tools/pc-job-request.mjs`를 사용한다. 입력 파일에는 기존 요청 JSON 객체만 넣는다.

```powershell
node tools/pc-job-request.mjs --prepare request.json
node tools/pc-job-request.mjs --submit request.json
node tools/pc-job-request.mjs --status 6422
```

`--prepare`는 로컬 계약 검사만 한다. `--submit`은 제목·동시 라벨·compact 본문을 고정하고 기존 requestId 검색 후 생성한다. 인증 계정은 기존 저장소 Owner여야 한다. `SUBMITTED_NOT_EXECUTED`는 생성만 완료한 상태다. 응답 불명은 자동 POST 재시도하지 않으며 기존 Issue/requestId를 조회한다. 검색·생성 사이 경합은 기존 Controller 단회 원장이 최종 중복 방지한다.

CLI가 없는 일반 ChatGPT는 기존 GitHub 연결 도구의 Issue 생성에 `title: pc-job`, `labels: [pc-job]`, `body: JSON.stringify(request)`를 그대로 전달한다. CLI 부재를 전체 차단으로 만들지 않는다. 같은 공식 본문 검증을 유지하고 임의 제목·추가 필드를 넣지 않는다.

## 생성 후 결과 확인

댓글만 기다리지 않는다. Issue 번호가 들어간 `ZGMINI PC Job issue #<번호>` Run과 Job 결과를 함께 확인한다. 실행 성공 판정은 기존 PC 결과 JSON/TXT로 따로 한다.

| 상태 | 판정·다음 행동 |
|---|---|
| public-readonly-intake 실패, 두 PC Job SKIPPED | INTAKE_REJECTED. 실행 대기나 PC 장애가 아니다. 고정 reason과 원본 Run을 확인한다. |
| 모든 Job SKIPPED | NOT_STARTED. 실행 중으로 보고하지 않는다. 제목·생성 시 라벨·이벤트를 확인한다. |
| Run 완료, PC Job 실패 | Workflow 실패와 실제 PC 결과·전달 실패를 구분한다. 댓글 부재를 실행 대기로 해석하지 않는다. |
| Workflow 성공 | WORKFLOW_COMPLETED_RESULT_REQUIRED. PC 영수증을 확인하기 전 Runtime PASS로 확대하지 않는다. |
| 실행 목록 조회 불가·최근 100개에서 미발견 | STATE_UNKNOWN. RUNNING으로 추정하거나 원본 요청을 재전송하지 않는다. |

기존 Public PC Failure Observer는 설치 Controller guard 실패 외에 **hosted 접수 검사 실패 + 두 PC Job SKIPPED**도 원본 이슈에 통지한다. 권한은 기존 GitHub 보고 Job에만 유지하며 read-only intake Job에는 Issues 쓰기 권한을 부여하지 않는다. 통지는 PC 실행 영수증·B 승인·자동 재시도가 아니다. 같은 Run marker가 이미 있으면 중복 댓글을 만들지 않는다.

## 기존 완료 Run의 통지 회수

기존 `agent-handoff-pc-failure-intake.yml`의 GitHub-hosted 보고 Job을 재사용한다. `confirmation=observe-completed-pc-run`, `source_run_id=<기존 Run>`, `mode=preview|apply`다. preview는 읽기만 하며 apply는 검증된 원본 이슈에 관측 댓글만 남긴다. 실제 Run·Workflow·Job·저장소·Owner·불변 run-name 계약을 재조회한다. PC 실행·설치·라벨 변경·원본 Run 재실행은 하지 않는다. 과거 #2307 전용 PC 복구 경로는 변경하지 않는다.

## 제목 오류 원본 요청의 복구

제목 수정만으로는 `issues.edited` 실행이 발생하지 않는다. 원본 Run의 두 PC Job SKIPPED, 동일 requestId 원장 부재, 현재 Issue 본문·requestId 불변을 확인한 경우에만 원본 Issue 제목을 `pc-job`으로 고친 뒤 기존 `pc-job` 라벨을 1회 제거·재부착해 기존 labeled 경로로 전달한다. 동일 요청의 원장이나 실행 흔적이 있으면 먼저 그 결과를 회수하고 효과를 재전송하지 않는다. 새 requestId·강제 잠금 해제·Actions rerun으로 단회 계약을 우회하지 않는다.

## 조사 증거

[2026-12-08 조사 JSON](../../results/pc-job-intake-recurrence-20261208.json): 2026-11-01~12-08 PC Job 실패 Run 72건의 Job 메타데이터와 그중 hosted 접수 실패 25건의 로그를 확인했다. identity 거부 7, 계약 거부 17, 본문 형식 1이다. 7개 identity 거부를 모두 제목 오류로 단정하지 않는다. 전체 Actions/모든 SKIPPED의 전수조사 완료를 뜻하지 않으며 #6390의 나머지 CI 조사는 별개다.

## 실제 적용·검증 완료 — 2026-12-08

- 구현 PR #6424, Main `c02faa8aa3743315cf591402de0937d2f4381f1e`. 관련 회귀검사 283/283 및 CI 8/8 PASS. Workflow YAML 파싱도 통과했다.
- 원본 #6422의 실제 실패 Run #48052268140을 기존 GitHub-only 보고 Job으로 관측했다. 실제 보고 Run [#48058676818](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/48058676818)은 SUCCESS, 로그 `reportState=REPORTED`다.
- [자동 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6422#issuecomment-7516740512)에 INTAKE_REJECTED, 현재 요청 TITLE_MISMATCH, PC 두 Job SKIPPED, 원본 Run을 남겼다. 보고 검증 Run의 self-hosted 관련 3개 Job은 모두 SKIPPED다. PC 작업·설치·자동 재실행 0건이다.
- 같은 operation·source SHA·명세의 #6423이 별도로 이미 접수·실행되어 기존 결과를 재사용했다. 실제 진단은 `BLOCKED / WRITER_NATIVE_AFTER_PREVIEW_UNVERIFIED`로, Workflow 성공과 구분한다. 해당 SEC/Native 진단이 완료됐다는 뜻이 아니며 #6422를 다시 실행하지 않았다.
- 실제 검증에 인위적인 잘못된 PC 요청을 만들지 않았다. 중복 통지 억제는 회귀검사로 검증했고 같은 보고 Run을 다시 제출하지 않았다.
- [실제 운영 증거 JSON](../../results/pc-job-intake-runtime-verification-20261208.json). #6390 전체 CI 조사는 이 접수 경로 수정과 별개다.
