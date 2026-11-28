# 이슈 담당자 브랜치 계보·이식 감사 — 2026-11-29

## 목적 및 안전 경계

기존 영구 담당 브랜치 `codex/issues-lifecycle-manager-20261118`의 분기 상태를 확인하고 최신 `main` 기반 후속 브랜치로 작업 기준을 정리한다.

- 기존 담당 브랜치와 과거 커밋은 삭제·강제 재설정·rebase하지 않는다.
- 기존 Branch HEAD: `6d0a17c3fa24aa73e0944004511193ea600dc2c4`.
- 감사 시점 main: `7a5691febba7e37b813b1e779c3816e5b16f71bd`.
- 구 브랜치 비교: `main...codex/issues-lifecycle-manager-20261118` = **ahead 57 / behind 4082 / diverged**.
- 후속 감사 브랜치: `codex/issues-lifecycle-manager-refresh-20261129`, 위 main SHA에서 분기.
- 이 문서는 소스 병합, 운영 설치, PC 변경 또는 새 운영 효과 승인을 의미하지 않는다.

## 확인한 구 브랜치 57개 선행 커밋의 성격

57개 선행 커밋을 커밋 목록 및 메시지 기준으로 검토했다. 주된 묶음은 다음과 같다.

1. 이슈 lifecycle 기준 및 누적 Open 이슈 정리 원장, 증거 기반 종료 이력(11월 18일).
2. PC resource-wait/handoff 분류 로직과 관련 회귀시험(11월 18일).
3. W04/W05/W03/R47 등 다른 담당 기능의 승인·실행 결과·보고 산출물 커밋(11월 18일).
4. #2738 eligible-source cap 관련 수정 및 시험(11월 23일).
5. 이슈 담당자 역할·권한·소속 관련 문서 및 최신 이슈 triage 기록(11월 23~28일).
6. #4135 Writer B 관련 기존 승인·후보 해시·공급자 결정 정정 기록, #4078 및 #4359 등 이슈/PR 증거 기록(11월 28일).
7. #4568 재사용 UUID 차단 변경·회귀 기록 및 #4568 병합 후속 원장(11월 28일).

이 커밋들은 성격이 서로 다르다. 이력·증거·소스·테스트·다른 담당의 보고 결과를 한 덩어리로 병합하지 않는다.

## 파일 단위 비교 및 이식 판정

구 브랜치와 main의 최종 트리 차이에서 확인된 파일은 10개다.

| 파일 | 관측 | 결정 |
|---|---|---|
| `AGENTS.md` | 구 브랜치에 과거 MarketParquet 사용 제거 문구 및 오래된 공통 기준이 남음. main에는 사용자의 유료 사용 유지 결정 및 이후 공통 기준이 반영됨 | 구 브랜치 파일 전체 이식 금지 |
| `agent-handoff/pc-result-to-incident.mjs` | main에 timeout/core-status 분류, candidate memory guard 및 10,000건 bounded inventory 보호가 존재. 구 브랜치는 이전 구현 | main 유지, 구 브랜치 소스 재적용 금지 |
| `controller/pc-source-origin-readonly.mjs` | main과 구 브랜치 blob 동일 | 추가 이식 불필요 |
| `shared-resource/lifecycle.mjs` | main과 구 브랜치 blob 동일 | 추가 이식 불필요 |
| `tests/agent-handoff-pc-resource-wait.test.mjs` | main에는 실제 게시 결과쌍 기반 #2307 검증과 ACK/POST 불명 readback 시험이 추가됨. 구 브랜치 테스트는 구버전 | main 테스트 유지 |
| `tests/pc-source-origin-readonly.test.mjs` | blob 동일 | 추가 이식 불필요 |
| `docs/ISSUE_BACKLOG_CLEANUP_PROGRESS_20261118.md` | 두 쪽 모두 이슈 이력이 있으나 main에는 11월 28일 최신 정정·브랜치 분기 분석이 포함되고 구 브랜치에는 일부 후속 기록이 별도로 남음 | 과거 기록은 보존하되 사실 시점과 현재 상태를 원본 Issue에서 재검증한 뒤 선택 기록만 반영 |
| `docs/ISSUE_LIFECYCLE_MANAGEMENT_STANDARD_20261118.md` | main 기준서는 최신 공통 실행 원칙과 현행 Issue 처리 절차를 포함. 구 브랜치에는 11월 28일 B급/독립 Windows Owner 업무 권한에 관한 사용자 지시 기록이 있음 | main을 기준으로 사용. 권한 이력은 증거로 보존하되 실제 Windows grant·인증 및 효과별 승인을 대체하지 않음 |
| `docs/ZGMINI_NORMALIZATION_LEDGER_20261129.md` | 구 브랜치에만 존재하며 일부 11월 29일 상태가 포함됨 | 전체 복사 금지. 원본 PR/Issue/Run을 재확인해 현행 원장으로 갱신 |
| `docs/ZGMINI_NORMALIZATION_PLAN_20261129.md` | 구 브랜치에만 존재하며 여러 담당자의 작업 범위를 한 계획에 연결 | 계획을 타 담당자 수신/승인으로 해석하지 않음. 이슈 담당자 책임 범위만 이 브랜치에서 관리 |

## 구 브랜치에서 계승할 유효한 작업 맥락

- 최신 생성 Issue와 PR을 각각 조회하고, 최신 장애부터 원본 결과·요청 ID·Run/Job·JSON/TXT를 교차 검증한다.
- 성공·실패·의도된 SKIPPED·취소를 분리하며, 조회 상한이나 일부 검색 결과를 전체 건수로 보고하지 않는다.
- 기존 요청 ID의 재실행, 완료된 PC 효과의 재실행, 과거 실패의 삭제·재작성, 다른 담당자의 브랜치 임의 수정은 금지한다.
- #4135는 기존 승인 4파일과 사용자가 확정한 MarketParquet 유료 사용 유지 결정이 기준이다. 기존 소비 요청을 재사용하지 않으며, 실제 정책/Scope/Proof 설치 및 양쪽 호스트 readback이 없으면 운영 완료로 처리하지 않는다.
- #4078의 이슈 종결 이력과 역사적 replay 미입증 여부는 별개다. 이미 종결된 상태를 재개하거나 기존 요청을 재실행하지 않는다.
- #4356 성공 기준선과 실제 설치 SHA는 별도 총괄 원장 및 원본 증거를 우선하며, 이슈 담당자 브랜치의 문서만으로 상태를 바꾸지 않는다.

## 다음 실행 순서

1. 최신 main에서 Open Issue 및 Open PR 전체 페이지를 각각 회수하고 생성 시각 기준으로 정렬한다.
2. 각 항목을 원본 Issue/PR, 관련 Run/Attempt/Job, 실제 변경 SHA, 결과쌍, 담당 브랜치와 연결한다.
3. 구 브랜치의 원장 중 main에 없는 유효 사실만 원본 증거와 재대조해 선택적으로 새 문서에 반영한다.
4. 현재 승인 범위에서 이슈 담당자가 직접 해결할 수 있는 최신 문제를 인수하고, 최소 수정·관련 회귀시험·정확 HEAD CI·PR 및 효과 readback을 진행한다.
5. 각 작업의 결과를 이 브랜치와 원본 Issue에 남긴다. 타 담당 작업은 실제 인계·충돌이 확인되기 전에는 수정하지 않는다.

## 이번 감사에서 확인된 상태

- 기존 담당 브랜치: 보존.
- 새 후속 브랜치: main 기준 생성.
- main 소스/운영 PC/설치 정책/Actions 설정: 변경하지 않음.
- 기존 PC 요청 재실행: 0.
- Issue 상태 변경 및 PR 병합: 0.
- 본 문서의 작성은 전수조사·운영 정상화의 완료로 계산하지 않는다.

## 최신 Open Issue/PR 1차 스냅샷 — 2026-11-29

조회는 GitHub REST `issues?state=open&per_page=100&sort=created&direction=desc` 및 `pulls?state=open&per_page=100&sort=created&direction=desc`를 사용했다. Issue 응답은 100건 상한의 첫 페이지이며 전체 Open Issue 총수로 간주하지 않는다. Open PR은 6건 전부 반환됐다.

### 최신 Open Issue 표본

최신 생성 Issue는 #4575, #4574, #4573이며 모두 자동 생성된 CI 인시던트 기록이다. 이어서 #4572는 PR #4572의 PR-issue 표현이다. #4571, #4570, #4569, #4567, #4566, #4564, #4563, #4560 등이 자동 생성 CI 기록이다. CI Issue는 원본 Run/Attempt/Job/Step와 최종 로그를 대조하기 전에는 같은 원인의 중복으로 종결하지 않는다.

### Open PR 6건

| PR | 담당 범위 | 현재 상태 | 이슈 담당자 조치 |
|---|---|---|---|
| #4572 | Gitleaks 단일 fingerprint 허용 목록 | OPEN, Draft, mergeable=true | 정확한 fingerprint·scanner 증거 독립 검토. 보안 담당 변경을 임의 수정하지 않음 |
| #4549 | Secret Scan/Zizmor 안전한 finding 위치 출력 | OPEN, Draft, mergeable=true | 민감값 비노출 및 fail-closed 검토 후 담당자 결과 확인 |
| #4539 | Writer B Receiver 실패의 공유 CI intake 편입 및 Git 환경 보호 | OPEN, Draft, mergeable=true | 워크플로우 담당자 소유. 정확 HEAD 검증 결과와 intake 중복 처리 계약 확인 |
| #4535 | #4135 successor UUID 310c8035-7cbb-4158-afde-f759a95c852b 단회 source event | OPEN, non-Draft, mergeable=false | 본문 금지사항 준수. 수동 merge/dispatch/replay/새 UUID 발행 금지. 실제 기존 Publisher/Receiver 및 JSON/TXT 결과만 대조 |
| #4463 | 과거 #4135 예약 UUID db6a4814-d8ea-5343-9539-cf797835c231 전용 | OPEN, non-Draft, mergeable=false | 기존 요청 소비 이력과 원본 증거 대조. 재실행 금지 |
| #4396 | #4135 Owner PowerShell installer parse regression | OPEN, non-Draft, mergeable=false | Native Writer 소유 범위. 설치 실행 없이 source/test 결과만 검토 |

위 PR의 head SHA는 각각 #4572 04ce82d6daa729be9f9674b0c75ac87dcbb41493, #4549 aae2c1e8a2bc9396f5278dcdb6995e002778e6b9, #4539 c0dc443af4d23e051fcb5d846aabdd4d58872cf2, #4535 b844f13a5b65144a2a7f341961917bc0c01952fa, #4463 55e40e183d5d85fa4897e6449f3c8a13161f9adf, #4396 52020daa809922701bcca6fe31db48f1dd46bf1a.

### 판정 제한 및 다음 이슈 작업

- PR metadata의 mergeable=false는 충돌/병합 불가 상태의 원인 상세를 뜻하지 않는다. 파일 diff와 최신 base/head 비교를 더 확인해야 한다.
- Combined commit status endpoint는 위 6개 HEAD에 대해 개별 status 항목을 반환하지 않았다. 이를 CI 성공·실패 또는 Checks 미실행의 증거로 취급하지 않는다. 다음에는 각 PR의 Check Runs/Workflow Runs/Job 로그를 exact head SHA로 재조회한다.
- 이번 1차 Issue 조회는 첫 100건이므로 전체 페이지·기간 분할 및 PR 제외 필터를 적용한 추가 회수가 필요하다.
- 자동 생성 CI 이슈를 종료하기 전에는 관련 Run/Attempt의 실제 conclusion, 실패 Job/Step, issue marker 중복 여부, 기존 실패 원장과의 연결을 확인한다.
- 다른 담당자의 PR은 소스 수정·merge·dispatch를 하지 않는다. 이슈 담당자는 evidence review, 원본 Issue/PR lifecycle 정합 및 명시적으로 인수한 문제만 직접 수정한다.


## CI 실행 증거 대조 후속 — 최신 PR/Issue

### Open PR exact-HEAD check 결과

| PR | Public/source 결과 | 기타 판정 |
|---|---|---|
| #4572 | Public Secret Scan PASS, Public Workflow Audit PASS | private secret-scan/C996 SKIPPED. Draft 유지 |
| #4549 | Public Secret Scan PASS, Public Workflow Audit PASS | private secret-scan/C996 SKIPPED. Draft 유지 |
| #4539 | Public Source-only PASS, Windows PowerShell parse PASS, Public Secret Scan PASS, Workflow Audit PASS | private source-only/secret-scan/C996 SKIPPED. Draft 유지 |
| #4535 | Public Source-only PASS, Windows PowerShell parse PASS, Public Secret Scan PASS, Workflow Audit PASS | CI 성공은 승인된 단회 실행 효과 완료가 아니다. PR 본문의 no-merge/no-dispatch/no-replay 조건 유지 |
| #4463 | Public Source-only PASS, Public Secret Scan PASS, Workflow Audit PASS | 과거 소비 요청이므로 재실행 금지 |
| #4396 | Public Source-only PASS | Public Secret Scan 및 C996 Workflow Audit 실패. 아래 exact 로그 원인 참고 |

Run/Job 직접 링크:
- #4572: [Secret Scan 46169531006](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46169531006), [C996 46169531021](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46169531021)
- #4549: [Secret Scan 46168124689](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46168124689), [C996 46168124865](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46168124865)
- #4539: [Source Tests 46170071310](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46170071310), [C996 46170071328](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46170071328), [Secret Scan 46170071327](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46170071327)
- #4535: [Source Tests 46165216148](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46165216148), [Secret Scan 46165216279](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46165216279), [C996 46165216172](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46165216172)
- #4463: [Source Tests 46153862987](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46153862987), [Secret Scan 46153862997](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46153862997), [C996 46153863004](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46153863004)
- #4396: [Source Tests 46147189242](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46147189242), [Secret Scan 46147188909](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46147188909), [C996 46147188853](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46147188853)

### #4575 실패 원인 식별

- Original failure: Run [46169709396](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46169709396), Job 141055125928, public-source-only, step 7.
- 235개 테스트 중 231 PASS / 4 FAIL. 실패 4건은 tests/ci-approval-request-preview.test.mjs의 Native A policy preview fixture다. 기대 상태는 PUBLIC_NATIVE_A_POLICY_PREVIEW_ONLY/REJECTED, 실제는 모두 EVIDENCE_MISSING.
- 실행 HEAD 867e6e258705917e8a37a2eb94ba95df73249075에서 .github/workflows/controller-maintenance-source-tests.yml 실제 blob은 9e0a9a413552eadd01e438b7e17082dff27a0f74였으나 observer의 고정 reviewed blob은 4f48158141dc5a63c2b2554a1e3f04fd4f71df66였다. exactReviewedWorkflowBlob 검증 불일치로 policy preview가 fail-closed EVIDENCE_MISSING을 반환한 것이 4개 테스트 공통 실패 원인이다.
- 현재 main의 해당 Workflow blob은 4f48158141dc5a63c2b2554a1e3f04fd4f71df66로 observer pin과 일치한다. 정적 main 파일 간 pin 정합은 회복됐지만, 최신 main exact HEAD에서 해당 테스트가 통과한 Actions Run은 아직 이번 조회에서 확보하지 못했다. #4575를 완료로 닫지 않고, 최신 main exact SHA source CI 증거 확보 후 재판정한다.
- #4575는 다른 담당의 PR 변경이나 운영 효과가 아닌 자동 생성 CI 실패 사건이다. 원본 실패 기록을 보존하고 같은 과거 Run을 재실행하지 않는다.

### #4396 실패의 현재 결론

Run 46147188909의 Gitleaks step 및 Run 46147188853의 Zizmor audit step이 모두 PUBLIC_CI_MERGE_TREE_MISMATCH로 실패했다. Public source-only test는 PASS다. 이 메시지는 Public PR merge-tree 검증이 일치하지 않았다는 직접 증거지만, 이번 로그만으로 stale base, merge ref 갱신 시점 또는 실제 tree 변경 중 어느 원인인지 확정하지 않는다. PR #4396은 현재 mergeable=false이고 base SHA가 e9d73d3447fffc72d46ab5147f80452841cbf1e5로 기록돼 있다. 담당자에게 exact base/head/merge commit 계보 대조가 필요하다. 이슈 담당자는 해당 PR을 임의 rebase하거나 수정하지 않는다.

## 2026-11-29 후속 검증 및 종결

### #4575 — 후속 regression PASS로 종결

- 원본 실패 사건은 Run 46169709396 / Job 141055125928 / head `867e6e258705917e8a37a2eb94ba95df73249075`. 235개 통합 테스트 중 231 PASS / 4 FAIL.
- 네 실패 공통 원인은 해당 head의 source workflow blob `9e0a9a413552eadd01e438b7e17082dff27a0f74`와 observer의 reviewed pin `4f48158141dc5a63c2b2554a1e3f04fd4f71df66` 불일치였다.
- 후속 PR #4539의 exact run [46170071310](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46170071310)은 base `7a5691febba7e37b813b1e779c3816e5b16f71bd`에서 실행됐고, public-source-only Job 141056253142에서 동일 `ci-approval-request-preview` 테스트 그룹 **235/235 PASS / fail 0**을 확인했다.
- 후속 Run의 workflow blob `4f48158141dc5a63c2b2554a1e3f04fd4f71df66`와 `public-completed-run-observe.mjs`의 reviewed blob pin은 일치했다.
- #4575 원본에 후속 근거를 댓글로 보존하고 2026-11-29 `completed`로 종결. 기록된 과거 실패를 삭제하거나 재실행하지 않았다.
- 주의: 이 증거는 main SHA를 base로 한 후속 PR exact run이며 main 단독 push Run으로 표시하지 않는다.

### #4396 — merge-tree 과거 실패 계보 확인 / 최신 CI 대기

- PR head `52020daa809922701bcca6fe31db48f1dd46bf1a`, recorded base `e9d73d3447fffc72d46ab5147f80452841cbf1e5`.
- 실패 merge commit `94c07751fa06f2467fd094d20fef101f4f90b547`의 첫 parent는 `ff968e396bc5994e04d5a4b637702b5d32811e14`, 두 번째 parent는 PR head였다.
- 현재 main `7a5691febba7e37b813b1e779c3816e5b16f71bd`과 해당 PR head 비교는 **ahead 6 / behind 211**, merge-base는 당시 base `e9d73d...`. 과거 Public Gitleaks/Zizmor run의 `PUBLIC_CI_MERGE_TREE_MISMATCH`는 옛 merge tree 결과이며 현재 실패 원인이나 현재 mergeability 상태를 뜻하지 않는다.
- 현재 GitHub PR metadata는 `mergeable=true`. 과거의 실패 Run을 재실행해도 최신 merge tree를 검증하지 않는다.
- PR에 exact merge base 갱신 및 Source Tests / Public Secret Scan / C996 Workflow Audit 재검증 요청을 댓글로 남겼다. 변경 파일 2개는 테스트 전용이며 운영 설치/Writer 요청을 실행하지 않는다. PR은 담당자 조치와 최신 exact-head checks 확보 전까지 OPEN 보존.

## 이번 후속 작업 변경 범위

- 신규 이슈 감사 브랜치만 갱신.
- #4575 원본 CI 관측 Issue: 실제 후속 회귀 PASS를 연결한 뒤 종결.
- #4396 PR: 계보 분석 결과 및 최신 base 기준 재검증 요청 댓글만 추가. PR 코드·브랜치·병합 상태는 변경하지 않음.
- main 및 운영 PC/Controller/Writer/Actions 설정 변경: 0.

## #4396 최신 main 동기화 및 CI 재검증 — 2026-11-29

- PR `codex/native-writer-4135-powershell-parser-guard-20261128`에 최신 main을 통합하고 기존 PR head 및 최신 main을 부모로 보존한 fast-forward merge commit을 생성했다.
- 최신 main: `ce4d466e7f35f994f6c34d9482b10e96136664eb`.
- 최종 PR HEAD: `da52b1048eaf34b374b763e4dab625d050828985`.
- 비교: ahead 8 / behind 0. PR 변경 범위: 테스트 파일 2개, additions 69, deletions 0. PR mergeable=true.
- 정확 HEAD Source Tests Run [46170859375](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46170859375) SUCCESS. Native A preview regression group 235/235 PASS, fail 0; 통합 로그의 각 그룹에서 failure 0.
- 동일 Run의 Windows PowerShell 5.1 parser job SUCCESS. [Public Secret Scan 46170859422](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46170859422) SUCCESS. [C996 Workflow Audit 46170859376](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46170859376) SUCCESS.
- Native Writer PowerShell installer, Controller, Writer, 정책/Proof/claim, Actions variables 또는 운영 PC는 수정·실행하지 않았다.
- PR #4396에 최신 증거와 independent review 필요사항을 댓글로 기록했다. PR은 OPEN 유지. Branch protection REST 조회는 GitHub integration의 403으로 제한되며, review/merge protection 요건을 확정하지 못했다. 이를 우회하거나 자체 승인하지 않는다.
- 다음: 독립 리뷰어의 검토 및 repo protection 조건 충족 후 병합 여부 재판정.


## 추가 Open CI 사건 10건 원인 분류 및 처리 — 2026-11-29

### 후속 검증으로 종결한 사건

| Issue | 과거 실패 | 근본 원인 | 후속 정확 증거 |
|---|---|---|---|
| #4574 | Run 46169603309 / public-source-only, 4/235 fail | Native A source Workflow blob vs reviewed pin 불일치 (#4575와 동일 원인) | #4539 Run 46170071310, 동일 그룹 235/235 PASS |
| #4573 | Run 46169603355 / public-workflow-audit | 과거 실패 HEAD에만 있던 별도 experimental workflow의 Zizmor excessive-permissions | 현재 main 및 기준 main에 해당 workflow 파일 없음. 공통 ci-failure-issue-intake로 경로 통합 |
| #4564 | Run 46168903556 / successor Owner guard import | isFresh4135SuccessorRequestId export 누락 | Run 46170859375에서 동일 successor Owner test 5/5 PASS |
| #4563 | Run 46168866553 / Native A preview 4/235 fail | Workflow blob pin 불일치 | Run 46170859375 Native A preview group 235/235 PASS |
| #4560 | Run 46168426179 / Native A preview 4/235 fail | Workflow blob pin 불일치 | Run 46170859375 Native A preview group 235/235 PASS |
| #4554 | Run 46167830541 / public-source-ci-guard SyntaxError | 당시 테스트 소스 정규식 구문 오류 | Run 46170859375 public-source-ci-guard suite 423/423 PASS |
| #4552 | Run 46167791179 / Native A preview 4/235 fail | Workflow blob pin 불일치 | Run 46170859375 Native A preview group 235/235 PASS |
| #4570 | Run 46169302712 / Gitleaks metadata test 1 fail | WIP finding metadata parser 테스트 실패 | PR #4576 exact head Public Secret Scan + C996 SUCCESS |
| #4569 | Run 46169287516 / Gitleaks metadata test 1 fail | WIP finding metadata parser 테스트 실패 | PR #4576 exact head Public Secret Scan + C996 SUCCESS |

각 원본 Issue에 개별 근거 댓글을 남긴 뒤 completed로 종결했다. 과거 Run을 재실행하거나 과거 결과를 수정하지 않았다.

### 현재 OPEN 보존한 Gitleaks finding 사건

| Issue | 원본 결과 | 원인 판정 | 수정 후보 |
|---|---|---|---|
| #4571 | generic-api-key at ci-approval/native-policy-install.mjs:251, exact fingerprint 6a0fb44bd2c5e5899f9b7b55faebaeaf86c1352f:ci-approval/native-policy-install.mjs:generic-api-key:251 | effect identity digest false positive 후보 | PR #4572 exact single-fingerprint .gitleaksignore exception; Public Secret Scan PASS |
| #4567 | same exact path/fingerprint | #4571과 일치하는 finding | PR #4572 |
| #4566 | sanitized generic-api-key rule only | 로그가 path/fingerprint를 노출하지 않아 동일 finding으로 단정 불가 | PR #4572를 후보로 참고하되 독립 사건 보존 |

PR #4572는 현재 Draft/OPEN이며 exact fingerprint exception은 Public Secret Scan run [46169531006](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46169531006)에서 PASS. 아직 main에 반영되지 않았으므로 #4571/#4567/#4566은 OPEN 상태를 유지하고 main 반영 이후 재대조한다.

### 보안 로그 관련 구분

- Zizmor #4573의 과거 run은 experimental standalone workflow에 contents:read/actions:read/issues:write가 넓게 설정됐던 것을 직접 검출. 해당 파일은 main에 없고, Native Writer B failure workflow 대상은 현재 공통 .github/workflows/ci-failure-issue-intake.yml에 합쳐져 있다.
- Gitleaks #4571/#4567의 exact fingerprint 예외는 단일 digest false positive에만 해당한다. 모든 generic-api-key 결과 또는 다른 scanner rule을 전역 무시하지 않는다.
- #4570/#4569 metadata parser 오류의 회복 PR #4576도 Draft/OPEN이므로 테스트 사건은 후속 성공을 기록해 종결하되, PR의 main 반영과 CI issue 처리 완료를 같은 뜻으로 취급하지 않는다.

## 이번 회차 Issue 수명주기 정리 요약

- 후속 exact regression 또는 main 파일 제거 증거로 종결: #4575, #4574, #4573, #4564, #4563, #4560, #4554, #4552, #4570, #4569.
- 원인 특정 및 PR 연결 후 OPEN 유지: #4571, #4567, #4566.
- #4396: 최신 main ce4d466e7f35f994f6c34d9482b10e96136664eb를 통합한 HEAD da52b1048eaf34b374b763e4dab625d050828985, ahead 8 / behind 0, exact HEAD Source/Parser/Secret/C996 checks PASS. PR은 OPEN/mergeable이며 independent review 및 branch-protection 확인을 기다린다.
- #4572/#4576: 보안 담당자의 Draft PR로 타 담당 브랜치를 임의 수정하지 않고 exact run evidence만 참조한다.
- main / 운영 PC / Controller / Writer / 승인·정책·Actions 변수 변경: 0.

## #4572 / #4576 최신 main 동기화와 보안 검증 — 2026-11-29

### #4572 — exact Gitleaks fingerprint 예외

- Latest main `ce4d466e7f35f994f6c34d9482b10e96136664eb` 통합 후 head `1b319e1e7de817b3f0539064c8a82f1485b630df`.
- Effective diff는 `.gitleaksignore` 단일 파일에 정확한 fingerprint 1개(+5줄).
- 허용 대상은 `generic-api-key` false positive로 검증한 effect identity digest의 정확 commit/path/rule/line fingerprint `6a0fb44bd2c5e5899f9b7b55faebaeaf86c1352f:ci-approval/native-policy-install.mjs:generic-api-key:251`.
- Wildcard, rule 전체, path 전체 허용 또는 scanner version/severity 변경 없음.
- [Public Secret Scan 46171471674](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171471674) SUCCESS, [C996 Workflow Audit 46171471717](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171471717) SUCCESS.
- PR Draft 유지: exact fingerprint의 독립 리뷰 미확보. #4571/#4567/#4566도 main 반영 전까지 OPEN 유지.

### #4576 — Gitleaks finding metadata 안전 출력

- Latest main `ce4d466e7f35f994f6c34d9482b10e96136664eb` 통합 후 head `ae70ff5045b148dba8dc5fe07f85695d45191260`.
- Zizmor JSON-v1 parser/test는 current main과 파일 SHA가 같아서 effective PR diff에서 자동 제외됨.
- Effective diff는 Gitleaks 도구 및 테스트 두 파일로 축소됨.
- Gitleaks parser는 validated rule ID, repository-relative file/line, exact fingerprint만 출력하고 matched bytes/snippet/unparsed scanner output은 출력하지 않는다. Invalid columns, traversal/absolute path, invalid line, fingerprint mismatch, malformed output은 fail-closed.
- [Public Secret Scan 46171488869](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171488869) SUCCESS: Gitleaks tests 8/8 PASS, actual source PR commit-range scan PASS, Oxlint 10 files PASS.
- [C996 Workflow Audit 46171488880](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171488880) SUCCESS: Zizmor tests 7/7 PASS and audit PASS.
- PR body updated to describe effective diff accurately. Draft 유지: independent review 미확보.

### 리뷰 게이트

#4572, #4576, #4396 모두 독립 PR review가 아직 등록되지 않았다. Review action tool provides no authenticated reviewer identity available for an independent approval; branch protection read is also restricted (403). Therefore no self-approval, Draft-to-ready transition or merge was attempted.


## Pull request base-ref 재확인 — 2026-11-29

#4572 및 #4576의 base를 `main`으로 명시 재확인한 직후 GitHub API가 일시적으로 `mergeable=false`를 반환했으나, 최신 compare 및 PR metadata 재조회에서 두 PR 모두 `mergeable=true`, `mergeable_state=clean`으로 수렴했다.

- main: `ce4d466e7f35f994f6c34d9482b10e96136664eb`.
- #4572 head: `1b319e1e7de817b3f0539064c8a82f1485b630df`, ahead 2 / behind 0, effective diff .gitleaksignore 단일 파일, mergeable clean.
- #4576 head: `ae70ff5045b148dba8dc5fe07f85695d45191260`, ahead 5 / behind 0, effective diff Gitleaks tool/test 2개 파일, mergeable clean.
- #4572 exact-head Public Secret Scan and C996 both PASS.
- #4576 exact-head Gitleaks tests 8/8, Gitleaks scan, Oxlint 10-file check, Zizmor tests 7/7, Zizmor audit all PASS.
- 두 PR 모두 Draft 상태, independent review 0건. Clean mergeability does not waive review requirements; no PR was marked ready or merged.

## #4577 consumed-active-generation CI 장애 후속 해결 — 2026-11-29

### 원인 계보

- #4578/#4579/#4580은 PR #4577 신규 consumed-active-generation fixture에서 발생한 동일 테스트 실패의 개별 Run 사건이었다.
- 최초 로그에서 누락된 predecessor constant import, 이후 proof helper import 누락을 확인했다.
- helper import 수정 후 fixture JSON에 실제 LF가 아닌 literal backslash+n을 넣은 문제가 확인되어 canonical scope/proof 검사에서 차단됐다.
- 이를 바로잡은 뒤 추가로 production verifier가 proof JSON 종결 문자를 비교할 때 double-escaped newline을 사용하고, publisher source_run_id 정규식도 \\d로 이중 escape된 것을 확인했다. 이 두 결함은 정상 canonical evidence를 잘못 거부하는 fail-closed false stop이었다.
- Source run ID 검증은 positive decimal integer 제한을 그대로 유지하고 올바른 digit regex escape만 수정했다.

### Main 반영 및 최종 검증

- PR #4577은 main에 병합됨: merge commit `b8e94d36348614af708df1af92ca2798863e3ced`.
- main commit 계보에는 helper imports, canonical LF fixture, canonical proof newline, decimal source-run ID validator 수정이 포함된다.
- 최종 exact main commit: `5239e226d08848177ff0a5dea8069e39088dbaf3`.
- Source Tests [Run 46171937602](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171937602) SUCCESS.
- Native policy successor Owner regression: **11/11 PASS, fail 0**.
- Windows PowerShell 5.1 parse: SUCCESS.
- Public Secret Scan [Run 46171937544](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171937544) SUCCESS.
- C996 Workflow Audit [Run 46171937538](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171937538) SUCCESS.
- Issues #4578/#4579/#4580 were individually commented with exact main evidence and closed as completed.
- Redundant follow-up PRs #4583/#4590/#4593/#4595 were commented and closed without merge. Their historical commits remain; no main regression was introduced.

### Safety boundary and current effect state

- Only code-level verifier and test fixture fixes were merged as part of main #4577 flow.
- No consumed Writer request was replayed.
- No new request UUID was created or dispatched.
- No Writer install, Controller change, policy/ACL/Proof/Claim/backup mutation, host operation or Actions variable change was performed.
- The reconciliation function's output remains non-authorizing: no next request, install, dispatch or reexecution permission.


## 2026-11-29 최신 이슈·보안 PR 후속 작업

### Security PR #4572 / #4576 병합 확인

- Latest main after these merges: `b6cc7bd6805cefa8e4a850cb4457f067dd6f3165`.
- PR #4572 merged: `903312b5940e253de97a760fa60eccb023ff29b0`. Effective change remains exact single `.gitleaksignore` fingerprint `6a0fb44bd2c5e5899f9b7b55faebaeaf86c1352f:ci-approval/native-policy-install.mjs:generic-api-key:251`; no wildcard/rule-wide/path-wide exception.
- PR #4576 merged: final merge SHA `b6cc7bd6805cefa8e4a850cb4457f067dd6f3165`. Gitleaks safe metadata changes are in main.
- #4571 and #4567 were separately commented and closed because their original Gitleaks finding matches the exact fingerprint in the merged ignore entry; exact-head Public Secret Scan [46171471674](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171471674) passed.
- #4566 remains OPEN: its sanitized result exposed only generic-api-key and did not reveal path/line/fingerprint. Do not assume it is the same finding or broaden the ignore.

### Zizmor sanitized rule-ID fallback — PR #4599

- Public Workflow Audit failure #4597's sanitizer could not extract rule IDs because its full location validator rejected an unsafe/incomplete location object, then attempted to parse JSON output as plain diagnostics.
- Created [PR #4599](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4599), head `92b964d4c212399743a67eb18cf681b1691a69b6`.
- The new fallback parses the JSON-v1 flat array, validates each rule ID against a fixed allowlist pattern and emits only rule IDs when location metadata is unsafe. Descriptions, paths, snippets, feature text and raw JSON are never printed. Invalid JSON/invalid IDs remain fail-closed.
- [Public Secret Scan 46172866531](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46172866531) SUCCESS; Gitleaks tests 8/8 PASS and lint PASS.
- [C996 46172866521](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46172866521) SUCCESS; Zizmor metadata tests 8/8 PASS. The audit itself reported `ZIZMOR_NO_CHANGED_WORKFLOWS` because this PR changes JS/tests only; it did not rerun #4581 workflow findings.
- #4597 remains OPEN pending independent review/merge of #4599 and exact #4581 rerun.

### Public Agent Handoff PR #4581 — current blockers

- Latest PR head under review: `6b4ff4266171d4a8108d12571274fe1853d08258`.
- The Agent Handoff suite itself passes 426/426 in Source Tests Run [46172212059](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46172212059).
- Native A preview suite still fails 4/235 because the modified `.github/workflows/controller-maintenance-source-tests.yml` blob `b6507d1efbd87b44eb1752f4ec6ec43e87260776` differs from the reviewed blob pin `4f48158141dc5a63c2b2554a1e3f04fd4f71df66` in `public-completed-run-observe.mjs`. #4598 stays OPEN. Required: exact reviewed-blob transition with tests, or relocate the new test invocation without changing the pinned workflow. Do not loosen exact equality.
- Public Workflow Audit Run [46172212040](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46172212040) failed with Zizmor status 1 and the prior sanitizer printed only `ZIZMOR_FINDING_RULE_IDS_UNAVAILABLE`. #4597 stays OPEN pending #4599 then a fresh exact-head audit.
- Public Secret Scan Run 46172212050 and Windows PowerShell parse succeeded.
- PR #4581 remains OPEN. No self-hosted Runner Group, Actions variable, PC or Writer enablement was changed.

### PR #4396 latest-base sync

- Branch `codex/native-writer-4135-powershell-parser-guard-20261128` synchronized to main `b6cc7bd6805cefa8e4a850cb4457f067dd6f3165`.
- Exact HEAD `21c1c172bd04b55430515b57211f65540f32238b`; ahead 9 / behind 0; two test files / 69 additions.
- Source Tests, Windows PowerShell 5.1 parse, Public Secret Scan, C996 checks are in progress at the time of this ledger update. PR remains OPEN.
- No installer body, Writer, Controller, PC or Actions variable was changed by this sync.

### Additional incident lifecycle closure

- #4582, #4585, #4586, #4587, #4589, #4594, #4596 closed after final main regression [46171937602](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46171937602) passed Native Successor Owner tests 11/11 and Source Tests, Windows parser, Public Secret Scan and C996 all succeeded.
- #4592 closed after current #4581 head run [46172212059](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46172212059) showed Agent Handoff suite 426/426 PASS; its unrelated Native A workflow blob and Zizmor blockers remain in #4598/#4597.
- #4598 and #4597 remain OPEN with distinct causes. #4566 remains OPEN pending exact fingerprint.
- Main and operations: no Runner Group, Actions variables, PC, Writer, Controller, policy, ACL, Proof, Claim or install effect was changed in this follow-up.

## Final exact-head CI update — 2026-11-29

### PR #4396

- Main at synchronization: `b6cc7bd6805cefa8e4a850cb4457f067dd6f3165`.
- Final head: `21c1c172bd04b55430515b57211f65540f32238b`; ahead 9 / behind 0.
- Diff: 2 test files, 69 additions.
- Source Tests [46173032827](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46173032827) SUCCESS.
- Windows PowerShell 5.1 parser job `141065484593` SUCCESS.
- Public Secret Scan [46173032834](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46173032834) SUCCESS.
- C996 Workflow Audit [46173032836](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46173032836) SUCCESS.
- PR is mergeable, but remains open for independent review. No merge performed.

### PR #4599 Zizmor safe-ID fallback

- Head `92b964d4c212399743a67eb18cf681b1691a69b6`, based on main `b6cc7bd6805cefa8e4a850cb4457f067dd6f3165`.
- Effective diff: two JS/test files, 37 additions / 3 deletions.
- Public Secret Scan [46172866531](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46172866531) SUCCESS; Gitleaks tests 8/8 PASS, source PR scan PASS, Oxlint PASS.
- C996 [46172866521](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46172866521) SUCCESS; Zizmor fallback tests 8/8 PASS. Because this PR changes only JS/tests, the audit correctly reported no changed workflows; it does not prove #4581's current workflow finding resolved.
- PR remains Draft/open for independent review.

### Current open blockers (do not auto-close)

| Item | State | Evidence needed |
|---|---|---|
| #4598 / #4581 | OPEN | Exact reviewed Workflow Blob transition for Native A preview; do not loosen pin equality |
| #4597 / #4581 | OPEN | Merge/review #4599, rerun #4581 exact-head Zizmor and identify/remediate the sanitized rule |
| #4566 | OPEN | Original finding path/line/fingerprint not recovered; no broad Gitleaks ignore |
| PR #4581 | OPEN | Clear both exact-head workflow audit blockers and obtain independent review |
| PR #4599 | OPEN/Draft | Independent review and then fresh #4581 audit |
| PR #4396 | OPEN | Exact checks pass; independent review outstanding |

### Resolved this turn

- PR #4572 and #4576 merged to main.
- #4571 and #4567 closed against exact fingerprint evidence.
- #4582, #4585, #4586, #4587, #4589, #4594, #4596 closed against final main Owner 11/11 PASS.
- #4592 closed against current Agent Handoff suite 426/426 PASS.
- Main HEAD at final check: `b6cc7bd6805cefa8e4a850cb4457f067dd6f3165`.

No Agent Handoff Runner Group, Actions variable, PC, Writer, Controller, policy, ACL, Proof, Claim or installation effect was enabled or changed.


## 2026-11-29 최종 통합 병합 및 이슈 종결 기록

### PR #4602 — Public Agent Handoff + exact provenance — main 병합

- Main merge commit: `3ccbc59bf40719ce4544966dc681d363b6e9d658`.
- Integrated changes: public owner/repository identity gate, existing isolated Windows Runner Group and least-privilege job permissions, exact source Workflow blob transition, sanitized Zizmor diagnostics, duplicate candidate-selector Job permissions removal.
- Reviewed Workflow blob: `b6507d1efbd87b44eb1752f4ec6ec43e87260776`. Observer and regression test pin the same exact blob. No wildcard / dynamic accept-any hash.
- Final exact-head Source Tests [46174320342](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46174320342) SUCCESS.
- Public Agent Handoff suite: 426/426 PASS; additional Agent Handoff queue/result regression suite: 185/185 PASS.
- Native A preview suite: 235/235 PASS.
- Windows PowerShell 5.1 parse: SUCCESS.
- Public Secret Scan [46174320304](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46174320304) SUCCESS.
- C996 / strict Zizmor [46174320317](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46174320317) SUCCESS; `PASS: zizmor audited 7 modified workflow/action file(s)`.
- PR #4602 is merged and closed. Superseded #4581 and #4600 were closed without merge; #4599 was merged to main before #4602 and its code was incorporated into the final PR tree.
- No Runner Group allowlist, Actions Variable, repository visibility, Windows host, PC, Controller, Writer, policy, ACL, Proof, Claim or installation effect was changed.

### #4597 / #4598 — 원본 CI 인시던트 종결

- #4598 Native A preview issue closed with exact Workflow observer blob evidence and the final 235/235 regression.
- #4597 Zizmor issue closed after removing the duplicate `permissions` mapping in the candidate-selector Board Job and passing strict audit across all seven changed workflows.
- Both Issues contain individual comments with exact main merge / CI evidence.
- #4566 remains OPEN because its sanitized original Gitleaks output provides no file, line or exact fingerprint. Do not infer it matches the exact allowlist entry.

### PR #4396 — 최신 main 재동기화 및 검증

- Main: `3ccbc59bf40719ce4544966dc681d363b6e9d658`.
- Final PR HEAD: `51ae31ec18b84429e43c366ef08663ea882e5256`.
- Ahead 10 / behind 0; effective diff: two test files, 69 additions.
- Source Tests [46174615767](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46174615767) SUCCESS.
- Windows PowerShell 5.1 parser: SUCCESS.
- Public Secret Scan [46174615691](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46174615691) SUCCESS.
- C996 Workflow Audit [46174615661](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46174615661) SUCCESS.
- PR remains OPEN / mergeable awaiting independent review. Review submissions were empty at the final check; no self-approval or merge was attempted.

### 현재 미종결 업무

| Item | State | Next action |
|---|---|---|
| #4566 | OPEN | Retrieve exact finding fingerprint from original scanner evidence or a new safe diagnostic source; no broad suppression |
| PR #4396 | OPEN | Obtain independent review; exact main checks already pass |
| issue-manager ledger branch | Active | Continue lifecycle triage against current main and preserve historical evidence |

### 최종 안전 경계

This work changed source, tests, CI reporting, and Issue lifecycle records only. It did not dispatch a Writer, replay a consumed request, perform a PC/Controller operation, change Runner Group access, alter Actions variables, install policy, modify ACL, create Proof/Claim/backup, or change host configuration.


## Section 109 — Gitleaks #4566 forensic resolution, Owner lifecycle PR, and consumed Writer trigger closeout (2026-11-29)

### #4566 and #4639 exact fingerprint recovery

- Original #4566 Run `46169124824`, historical head `d11b6a299e93007dc2f6139e5d663a58be1c7fbb`, first parent/base `13dbbfa5754a7d17989b559ea4ee985bf19862f4`.
- Temporary Public forensic PR #4637 preserved the historical ancestry and removed only the candidate #4488 fingerprint from its own `.gitleaksignore`; main was untouched.
- Exact replay [Run 46175547467](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46175547467) reported one safe metadata record:
  - rule: `generic-api-key`
  - location: `ci-approval/native-policy-install.mjs:251`
  - exact fingerprint: `6a0fb44bd2c5e5899f9b7b55faebaeaf86c1352f:ci-approval/native-policy-install.mjs:generic-api-key:251`
- This is the same exact fingerprint already allowed by merged PR #4572. Current main contains that exact one-entry allowlist; no rule-wide/path-wide/wildcard suppression.
- #4566 and duplicate diagnostic #4639 closed with individual evidence. #4637 closed without merge.

### More historical CI issues closed

- #4633: old exact source Workflow pin mismatch; final Native A preview 235/235 PASS in #4602.
- #4631: interim Public Owner identity/test-contract mismatches; final Agent Handoff 426/426 PASS in #4602.
- #4624: aggregate test log parser expectation stale; final Source suite passed.
- #4629, #4627, #4625, #4623: strict Zizmor failure from duplicate `permissions` declaration in candidate-selector Board Job. Removed duplicate and added a regression test; final C996 [46174320317](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46174320317) audited all seven changed workflows successfully.
- Each incident comment references its original Run; no historical failed Run was replayed.

### Latest main and PR closeout

- Current main: `987f83158cc4b1c5cfac02b3be09a91c21e757b8`.
- PR #4602 merged: Public Agent Handoff exact provenance integration, merge `3ccbc59bf40719ce4544966dc681d363b6e9d658`.
- PR #4635 merged: Public scheduled-runner exact Owner admission tests, merge `5a09efc0806d217559fc5dc42b37ce8fea1f7099`.
- PR #4396 merged: Owner PowerShell parser regression guard, merge `987f83158cc4b1c5cfac02b3be09a91c21e757b8`.
- PR #4531 merged earlier as `766f068f28e84fd9bf23f37f33a429952b213ff3`; previous #4533 “pending merge” wording is superseded by this state.

### PR #4535 / #4135 — consumed request retained, no replay

- PR #4535 was closed without merge because it is a one-time Source trigger and its Publisher effect was already consumed.
- Request: `310c8035-7cbb-4158-afde-f759a95c852b`.
- Consumed Publisher effect key: `897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65`.
- Source Run `46165216148`, Publisher `46165253530`, Receiver `46165285983`.
- Receiver failed closed at `WRITER_B_PREFLIGHT_STOP / WRITER_B_CANDIDATE_DRIFT_STOP`; artifact retry directive `READ_ONLY_RECONCILE_NO_REEXECUTE`.
- #4135 remains OPEN/incomplete. No re-run, re-dispatch, request ID reuse, installation, Claim, backup, host operation or new Receiver was performed. Any next attempt needs a fresh canonical Owner-prepared request and separate explicit approval after read-only reconciliation.

### PR #4638 — Public Owner lifecycle identity hardening

- Main base: `987f83158cc4b1c5cfac02b3be09a91c21e757b8`.
- HEAD: `07f99392440131b7938ee6a6dc699ef4ed4a2d95`; ahead 15 / behind 0; 8 files.
- Strengthens numeric Owner account ID readback across Issue intake, Result Broker and Work Progress Broker; rejects mismatched Public repository/Owner/Issue IDs, bot-created Public Issues and readback identity drift.
- Source Tests [46175686687](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46175686687) SUCCESS; Agent Handoff lifecycle tests 193/193 PASS; Native A preview 235/235 PASS.
- Public Secret Scan [46175686634](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46175686634) SUCCESS.
- C996 [46175686670](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46175686670) SUCCESS; no changed workflows in this diff.
- Windows PowerShell 5.1 parser SUCCESS.
- Marked Ready for Review; no independent review submission or thread currently exists. Keep OPEN and do not merge until an independent maintainer reviews the production-code identity changes.

### Current open work / second repository

- #4135 remains OPEN/incomplete.
- PR #4638 remains OPEN / Ready for Review.
- #4533 remains the append-only CI failure ledger.
- #2427 and #2426 remain monitoring shard records.
- Repository `ansqhd5774-Choi/zgmini` currently returned no OPEN PRs or Issues in the search performed this turn.
- No PC, Writer, Controller, Runner Group, Actions Variable, policy, ACL, Proof, Claim, backup or host effect occurred in this issue lifecycle pass.


## Section 110 — PR #4638 merge correction and latest main (2026-11-29)

PR #4638 was merged by the repository Owner at `2026-11-28T18:29:44Z`:
- Merge commit / current main: `cf8bf8b0a1acab9493a52d71fc2086ea58cc9235`.
- Final exact PR HEAD: `985fa15ffeb16e0a8ede796f9a1bb9d323d36089`.
- The final review identified a missing numeric Owner ID readback in `agent-handoff/work-progress-broker.mjs`; same-login/different-ID now fails before any progress receipt POST.
- Source Tests [46176039215](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46176039215) SUCCESS, Windows PowerShell 5.1 parse SUCCESS.
- Public Secret Scan [46176039317](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46176039317) SUCCESS.
- C996 [46176039220](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46176039220) SUCCESS.
- Source group counts: 430/430, Native A preview 235/235, Agent Handoff lifecycle/result 193/193; fail 0 across reported groups.
- This supersedes the earlier entry that left PR #4638 waiting for independent review.

Additional current state:
- #4566 and duplicate diagnostic #4639 closed after exact fingerprint recovery via #4637; exact finding matches the already merged #4572 fingerprint entry.
- PR #4637 forensic diagnostic closed without merge.
- PR #4535 closed without merge: request `310c8035-7cbb-4158-afde-f759a95c852b` and effect key `897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65` were already consumed; Receiver `46165285983` failed preflight; do not replay. Issue #4135 remains OPEN/incomplete.
- PR #4396 is merged at `987f83158cc4b1c5cfac02b3be09a91c21e757b8`.
- PR #4635 is merged at `5a09efc0806d217559fc5dc42b37ce8fea1f7099`.
- PR #4602 is merged at `3ccbc59bf40719ce4544966dc681d363b6e9d658`.
- Second repository `ansqhd5774-Choi/zgmini` had no OPEN PR or Issue returned in this checkpoint search.

No PC/Writer/Controller operations, Runner Group changes, Actions variable changes, policy/ACL/Proof/Claim/backup mutations or host effects occurred in this lifecycle update.
