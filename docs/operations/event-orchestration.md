# 승인된 이벤트 연속 실행 운영 지침 (#8656)

## 실행 범위

`ZGMINI Approved Event Orchestration`은 GitHub-hosted Ubuntu에서 실행한다.
최초 버전의 자동 설치 범위는 정확히 승인된 `controller/*.mjs` Controller-only 변경이다.
Writer/Native Core 효과 생성기는 기존 M2 모듈을 재사용하되, 임의 효과의 자동 실행 권한으로 확대하지 않는다.
정상 경로는 exact HEAD CI → 원본 PR 병합 → A/M·SHA256·import/export 검증 → 기존 Owner 요청 활성화 → 기존 Receiver 설치 영수증 → #8074 운영 검증 → 업무 원장 → 종결이다.

## 최초 승인 및 재개

1. 원본 PR의 base/head, 파일별 이전·이후 SHA256, CI workflow ID를 고정한다.
2. 기존 selective Controller 계약으로 설치 manifest와 pin을 만든다. 설치본의 실제 SHA를 base로 사용한다.
3. 기존 Owner가 발행한 Maintenance JSON을 그대로 보존하는 준비 요청을 만든다. 제목은 `orchestration-staged-<업무번호>`, 실행 라벨은 아직 붙이지 않는다.
4. `approvals/orchestration/<업무번호>.json`을 Owner 작성·Owner 병합 PR에서 승인한다. 아래 항목을 고정한다.
   - schema: `ZGMINI_EVENT_ORCHESTRATION_JOB_V1`
   - issue, approvalPr
   - source: repository, pr, headSha, baseSha, workflowId, files(path/change/beforeSha256/afterSha256)
   - installation: issue, installedSha, targetSha, manifestPath, manifestSha256, requestId
   - workflowBlobSha: 검토된 `.github/workflows/event-orchestration.yml`의 Git Blob SHA
   - verification: coreSha, marketStatus `VERIFIED`
   - closeOnSuccess: true
5. 승인 파일 Main 반영이 자동 실행을 시작한다. 봇은 원래 Owner 요청의 본문을 바꾸지 않고 제목·실행 라벨만 활성화한다. 기존 Receiver가 Owner·manifest·CAS·잠금·단회 실행을 다시 검증한다.
6. 원장/설치 결과 변경 이벤트 또는 기존 CI 완료 이벤트가 같은 업무를 재개한다. 필요시 기존 Workflow의 dispatch만 사용하며 신규 설치 요청을 중복 생성하지 않는다.

## 실패와 증거

- 업무별 concurrency이며 전역 잠금은 추가하지 않는다.
- 매번 실제 PR·CI attempt·승인 bytes·원래 요청·영수증을 다시 읽는다. 별도 체크포인트 DB는 없다. 기본 실행은 이벤트당 1회 관찰하며, 설치 결과 또는 #8074 갱신 이벤트에서 이어간다. 대기 중 15초 간격으로 전체 CI·소스·승인을 반복 조회하지 않는다.
- 성공 영수증은 재사용한다. 실패 영수증은 원인 코드와 FIRST_FAIL을 기록하고 설치를 재시도하지 않는다.
- 관찰 창 종료는 RUNNING으로 유지한다. 운영 실행 실패로 바꾸지 않는다.
- 관리 댓글 전달 실패는 `ORCHESTRATION_LEDGER_DELIVERY_UNVERIFIED`; 같은 호출에서 불확실한 댓글 POST를 반복하지 않으며 업무를 닫지 않는다.
- Controller-only 갱신은 선택 Core SHA가 동일하고 성공한 게시 증거가 유효하면 기존 Core 완료를 재사용한다. 새 3시간 Core 실행을 요구하지 않는다.
- #8074 Controller 설치 SHA·원래 requestId·전체 파일 무결성·Core 게시 상태가 일치해야 종결한다.
- 이미 닫힌 업무는 SKIPPED 처리하며 실제 실행 성공을 새로 주장하지 않는다.

## 검증

`node --experimental-vm-modules --test tests/8656-m0-workflow-matrix.test.mjs tests/event-orchestration.test.mjs tests/continuous-orchestration.test.mjs tests/event-orchestration-cli.test.mjs`

실제 npm archive 검증에는 기존 CI와 동일하게 `HYPARQUET_TEST_ARCHIVE`를 지정한다.
Source/fixture 통과는 운영 적용 증거가 아니다. 실제 pilot의 CI Run·설치 request·결과·#8074 관측을 업무 원장에 남겨야 한다.

## 실제 운영 완료 증거 (2026-12-26)

- 구현 PR #8737, 정책 PR #8739 Main 반영 후 [Run 51901232394](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/51901232394)가 SUCCESS로 완료됐다.
- 원본 PR #8738은 GitHub Actions가 exact HEAD로 병합했고, 기존 Owner 요청 #8740의 본문을 보존한 채 실행 라벨을 활성화했다.
- 기존 Receiver 설치 결과: `APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, target `2d11e2888e714711f06412e4837e42f82c272b4d`, protectedStateUnchanged=true, workflowEnabled=true.
- #8074에서 Controller 무결성 173/173 및 변경 없는 Core `7557450c7e22b6e688bd81d5430446a1855a248a`의 기존 성공 게시 증거를 확인했다. Core 재실행은 하지 않았다.
- [관리 댓글](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8656#issuecomment-8085266771)은 `SUCCESS / COMPLETE / APPROVED_JOB_COMPLETED`로 갱신됐다. 업무 #8656은 자동으로 2026-12-26T05:17:32Z에 COMPLETED 종결됐다.
- [고정 증거 JSON](../evidence/8656/live-orchestration-20261226.json)에 실제 Run·CI·원본/설치 SHA·영수증·관측 hash를 보존했다.

이 증거는 Controller-only 단일 시범의 완료이다.

## 공용 v2 확장 (`ZGMINI_EVENT_ORCHESTRATION_JOB_V2`) — 2026-12-26

단일 `.github/workflows/event-orchestration.yml`이 **모든 주요 작업 유형**을 공용으로 연속 실행하도록 확장했다 (`orchestration/universal-job-v2.mjs`). 기존 `V1` 정책 파일과 하위 호환을 100% 유지한다.

| 작업 유형 (`kind`) | 대상 | 자동 연속 실행 단계 |
|---|---|---|
| **`controller-update`** | `zgmini-pc-control` | CI → 병합 → 잠금 확인 → `pc-controller-update` → `#8074` 검증 → 종결 (기존 V1 위임) |
| **`native-core-b`** | `zgmini` 본체 · PC Writer (`#2727`, `#2731`, `#2535`, `#2490` 등) | staged Preimage(A) 활성화·영수증 검증 → Effect/Preimage **1:1 경로 일치 사전 검증** → 잠금 확인(`WAITING_INSTALL_LOCK`) → Native Core B 활성화·`WRITER_NATIVE_CORE_REGISTERED` → `#8074` + Cloudflare + 라이브 API 확인 → 종결 |
| **`web-cloudflare`** | `zgmini` UI · Worker 전용 | PR CI → 병합(또는 기존 `mergeSha`) → Cloudflare Workers Build PASS → 라이브 API 확인 → 종결 |

### 운영 결함 보완 (2026-12-26)
1. **동시 설치 잠금 완충 (`#8761` 재발 방지)**: `#8074` 20번(`activeInstallProcessCount > 0`) 또는 `WRITER_NATIVE_CONTROLLER_INSTALL_ACTIVE` 수신 시 실패로 끊지 않고 `RUNNING / WAITING_INSTALL_LOCK`으로 대기한다.
2. **반복 `FAILED`/`BLOCKED` 스팸 방지 (`#8750` 재발 방지)**: 동일한 종결 실패 영수증이 이미 관리 댓글에 기록된 상태(`publish().changed === false`)면 `repeatedTerminalSuppressed: true`로 표시하고 후속 `#8074` 이벤트에서 `exit 1`을 반복하지 않는다(최초 실패 1회만 `exit 1`).
3. **크로스 저장소 토큰**: `zgmini` PR/check-runs 조회·병합 시 `ZGMINI_ORCHESTRATION_TOKEN` 시크릿이 있으면 우선 사용하고, 없으면 `GITHUB_TOKEN`으로 폴백한다.

### 공용 v2 검증
`node --experimental-vm-modules --test tests/continuous-orchestration.test.mjs tests/universal-orchestration-v2.test.mjs`
