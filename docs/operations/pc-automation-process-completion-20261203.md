# 자동화 프로세스 개선 — 완료 원장 (2026-12-03 KST)

- 담당: 자동화 프로세스 전문가
- 저장소: ansqhd5774-Choi/zgmini-pc-control
- 전용 브랜치: `codex/pc-automation-process-improvement-20261119`
- 기록 기준: 2026-12-03 05:37:18 KST까지 확인된 운영 증거
- 확인한 Main: `bd06115ac7bc44a00ea6e9c4bfdece6a618759ee`
- 원장 반영 전 전용 브랜치: `980ff9bd780b8fcb960f1f453f3a05d3d467f192`
- 적용 범위: 이번 담당 업무 5건 및 #5420 교차 검증. 전체 프로젝트나 모든 과거 자동화 과제의 종료 선언이 아니다.
- 상태: **개발 개선 완료 (5/5), 담당 PR 병합 9/9, 이슈 종료 4/5, 예외 운영 실증 DEFERRED 1건 (#5396).**
- 과거 보고의 98.4%는 진행 관리용 추정치였다. 본 원장은 구현·검증·이슈 종료·운영 실증을 분리해 실제 건수로 관리한다.

## 1. 최종 완료표

| 이슈 | 실제 개선 | 병합 PR | 검증 및 상태 |
| --- | --- | --- | --- |
| [#5374](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5374) | Handoff 과잉 실행 및 Intake 증거 결합 개선 | #5384, #5386 | CLOSED / completed |
| [#5399](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5399) | 운영 Job 선언 순서에 결합된 테스트 수정 | #5400 | CLOSED / completed |
| [#5391](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5391) | 과거 완료 이벤트 분리, exact evidence 검증, bounded metadata 재조회 | #5393, #5410, #5412, #5414 | CLOSED / completed |
| [#5406](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5406) | PC Failure Observer 부분 Job 응답 진단·제한 재조회 | #5407 | CLOSED / completed |
| [#5396](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5396) | 동적 PC Job 이름 인증 호환 | #5397 | SOURCE DONE / OPERATIONAL ACCEPTANCE DEFERRED, Issue OPEN |

이슈 상태와 PR 병합 상태는 이번 원장 작성에서 GitHub API로 직접 재조회했다. 과거 이슈 번호만으로 현재 상태를 추정하지 않는다.

## 2. 병합 증거 (담당 PR 9건)

| PR | Main 병합 SHA |
| --- | --- |
| [#5384](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5384) | `12aea62ffe46fd569018b5fa411268c737a5f457` |
| [#5386](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5386) | `5dfc5e9ede39393225e5cb723ed1ac2f5ecd7229` |
| [#5400](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5400) | `c2b555e680c67ca98b297ce87f5a52b13fef9f69` |
| [#5393](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5393) | `a25756f8af7bf6f10715cd71288f84e2d360f05d` |
| [#5410](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5410) | `ae62f7524b37652bb6dcc6d339d48b65207cb809` |
| [#5412](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5412) | `d32814632bdb396ae8cd9ad0701d5433a095db34` |
| [#5414](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5414) | `f8231fedda7c60ff43e00963c9289fc7082555a3` |
| [#5407](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5407) | `bcd6f0f709350e421758ca4522ef079614d38e0e` |
| [#5397](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5397) | `32b54190a874d02e83cc932851ae9b685d85f899` |

## 3. 완료 증거 및 제한

### #5374 — CI 성능 개선
- #5384 정확 HEAD CI 4/4, Linux/Windows 관련 검사 188/188. Git 조회 감소율 92.97%, Linux preflight 9.281s → 5.307s (42.8% 감소; 전체 CI 소요시간으로 확대 해석하지 않는다).
- #5386 CI 6/6, Handoff 700/700.
- 자연 fixture-only 선택 사례는 미관측. [최종 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5374#issuecomment-7353437744).

### #5399 — 공통 CI 장애
- `tests/single-operating-pc.test.mjs`의 첫 Job 선언 순서 강제를 제거하고 실제 운영 Job 존재 여부 검사로 수정. 보호 조건 자체는 유지.
- #5400 CI 3/3. 영향 받은 기존 #5392의 새로운 정확 HEAD CI 7/7; [Intake 46946059066](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46946059066) 1296/1301 PASS, 5 skip, fail=0.
- [종료 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5399#issuecomment-7355544349).

### #5391 — Intake Observer
- #5393: 인증된 동일 merged PR, ancestry 및 successor 전체 증거를 요구하는 SUPERSEDED_UNOBSERVED 분리, 실패 source identity 및 진단.
- #5410: 일치하는 부분 응답의 pending/null metadata만 재조회, 명시적 실패와 중복/외부 증거는 그대로 거부.
- #5412: 실제 즉시 재조회 실패를 근거로 30초 간격 적용.
- #5414: 실제 30초 재조회 후 실패를 근거로 두 번째 응답도 pending인 경우에만 최종 1회 추가. 최대 GET 3회, 누적 sleep 60초, 재조회 예산 120초, 기존 Workflow 3분 제한. 정상 경로 1회 GET; 명시적 오류 추가 대기 없음.
- [최종 CI 46957084853](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46957084853): 4/4 checks, 1332/1337 PASS, 5 skip, fail=0, 신규 3/3 PASS.
- 최종 개선본의 자연 운영: [46958416137](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46958416137), [46959369643](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46959369643) OBSERVED_ONLY 2/2, exact observer blob `17ba546c7c96c9821137038562911a7a0d142d93`, source/PR/Job/artifact 연결 정상, 운영 쓰기 및 실행 권한 0/false.
- [종료 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5391#issuecomment-7357244718).
- 미실증: 자연 SUPERSEDED_UNOBSERVED, 실제 세 번째 GET 사용/복구, API 내부 불일치 원인 및 수렴 SLA. 성공 출력에 읽기 횟수가 없어 해당 예외의 운영 실증이라고 주장하지 않는다.
- 개별 Job 단계 조회 경로는 사후 동일 Job 13/13 단계 일치를 확인했으나 장애 당시 더 빠른 수렴 또는 독립 full identity 증거는 미확인. 향후 재발 시 동일 대상 인증 full response 비교를 우선하고 시간/횟수의 반복 증량은 금지.

### #5406 — Public PC Failure Observer
- #5407 정확 HEAD CI 7/7, [Source CI 46947458763](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46947458763) 33/33 PASS(신규 5/5).
- [실제 Observer 46949306094](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46949306094) SOURCE_JOBS_ALL_SKIPPED, 원본 3/3 skipped, incident authority/운영 쓰기/자동 재실행 없음.
- [종료 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5406#issuecomment-7356209619). 이전 JOBS_INCOMPLETE 원본 응답 및 자연 부분 조회 회복은 미실증.

### #5396 — 개발 완료, 예외 운영 실증 분리
- PC Job 고정 이름 또는 정확한 동적 이름 형식의 호환을 구현. 이름에 포함된 Issue 번호를 원본 선택·운영 권한에 사용하지 않는다. 기존 owner/repo/workflow/run/attempt 및 receipt 검증 유지.
- #5397 병합 및 [Handoff 46954884100](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46954884100) 702/702 PASS, 동적 이름 회귀 PASS, fail=0, skip=0.
- 자연 비대상 완료 이벤트: 원본 46947104292 / 46957893114 / 46960335282 모두 skipped; 대응 Observer 46949306094 / 46957943203 / 46960358785 모두 SOURCE_JOBS_ALL_SKIPPED. 실제 장애 접수 Workflow도 skipped, PC 실행/쓰기 없음.
- [기존 운영 증거](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5396#issuecomment-7357167307).
- **남은 조건:** 자연 발생한 eligible PC failure를 기존 Producer가 검증하고 정확한 원본과 접수 결과를 연결하는 실제 증거. 현재 미관측. 비대상 제외 성공은 실제 Producer failure 접수 성공과 구분한다. 활성화 변수의 현재 값은 연결 도구에서 직접 조회할 수 없었으며 임의 변경하지 않는다.
- 기존 Issue #5396은 OPEN / DEFERRED로 유지한다. 실제 eligible failure가 관측될 때만 해당 Issue에서 실행 증거를 회수한다. #2307 전용 수동 dispatch를 범용 검증으로 사용하거나 인위적으로 장애/PC 실행을 발생시키지 않는다.
- 이 잔여 조건은 다른 완료 업무·신규 업무의 전역 차단 조건이 아니다.

## 4. 다른 담당 업무 #5420 교차 검증 (별도 집계)

- [#5420](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5420)은 workflow lifecycle 담당 #5389의 변경. 담당 PR 9건에 포함하지 않는다.
- [이전 Observer 46963844775](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46963844775)는 신규 Workflow hash 미허용으로 정확히 fail-closed. 단계 metadata 재발이 아니다.
- #5420 정확 HEAD CI 6/6, 새 Workflow와 pin 함께 병합, 이전 2개 reviewed blob 유지. Main `bd06115ac7bc44a00ea6e9c4bfdece6a618759ee`, 새 blob `551fb71716c985489b9d2e78c6e3680ba8b4dd70`.
- **새 운영 실증:** [Observer 46965286257](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46965286257), Job 143764369304, 05:37:18 KST, 정확 Main bd06115a, OBSERVED_ONLY, 원본 46965183192 attempt1, PR5421, Job143763988124, artifact15651102413, head/base workflow 신규 blob 일치, 운영 쓰기·provider·D1 0, 승인/실행 권한 false.
- 별도 패치·실패 Run 재실행·타 담당 PR 병합 없음. #5420 관련 교차 검증 완료. [교차 검증 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5420#issuecomment-7357863381).

## 5. 인계 및 종료 기준

- 이번 범위의 개발 업무는 DONE. 기존 정상 완료 및 증거를 보존하고 동일 조건의 반복 조회/진단/수정 작업을 종료한다.
- #5396의 실제 운영 실증만 DEFERRED. 기존 Issue와 Runner/Workflow 계약을 재사용한다. 새로운 예약, Gate, 승인, Runner, 인위적 실패, 일괄 재실행을 추가하지 않는다.
- 새 실제 장애가 발생하면 원인 가설과 동일 대상 증거를 근거로 독립 처리한다. 다른 담당자의 업무를 대신하지 않는다.
- 이 원장은 전용 브랜치에 기록하는 문서 변경이며, 이전 브랜치의 소스나 Main을 덮어쓰거나 운영 PC 설치/배포/데이터 변경을 의미하지 않는다. Main과 전용 브랜치의 SHA를 구분한다.

## 6. 후속 상태 갱신 및 신규 작업 등록 — 2026-12-03 KST

- 앞선 절은 작성 당시 이력으로 보존한다. #5396은 이후 구현 범위 CLOSED (7358452287); 실제 eligible failure의 성공 접수는 미입증. #5450/#5461은 별도 후속 Selector 계약 공통화, source/CI/Main 완료, 자연 eligible 이벤트 미입증. 중복 수정하지 않는다.
- #5423 완료: [최종 원장](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5423#issuecomment-7359213916), #5428 exact HEAD 5012a1dc8419ca31d89e29e6ee77b64926fa6fb1, Main 028e1a97aa4c1214fe846be1ca90afa161dacf60, 8/8 check runs, Handoff 703/703, Main 8/8 blobs. CLOSED, 기존 운영 변경 없음.
- **신규 담당 이슈 [#5479](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5479) — OPEN / DESIGN_VERIFIED / IMPLEMENTATION_PENDING.** Main 조사 기준 03cb1a0b2d37881187566e2cbee52d9380704a34. 별도 최신 main 기반 지원 브랜치에서 A/B 독립 코드 통합.
  - A: Proactive Diagnostics 46814627336의 10페이지 포화 전체 중단. UTC 시간 구간 분할, 구간별 부분 진행, 기존 exact Run/attempt 및 인증 원장 재사용, 총 시간/호출 예산, pending+gap 재개 및 공정성. 기존 보고 cap 3, schedule, shared auth/unknown write 보호 유지.
  - B: Observer 46971739921의 HEAD_MISMATCH, source 46971662920 attempt1 / PR5428. OPEN PR에서 완전히 검증된 후속 실행만 SUPERSEDED_UNOBSERVED로 연결, 과거 증거 미검증 보존. 기존 repo/PR/ancestry/Job/artifact/hash 보호 유지. #5391 종료 이후 신규 사건; 기존 완료 재개 아님.
  - 독립 설계 모델 Node v22.16.0 42/42 PASS, 현재 턴 재실행 동일. 1570 fixture: 기존 0, 개선 3, 목록 read 11, pending 2. 설계 원본 SHA256 ff99f7b7f059372cc20652f13fa9592d58714427f5da3c1dc6421ef8dd1e8e6d, 결과 SHA256 2068a42389e4647f1c33c0f47e7e9b62be763698dbdb4d529de425fec64155b9. 가상 대역 시험, 운영 통합 미완료. 실제 원장 지속 재개·gap·공정성·시간 예산·기존 실제 테스트 결합 필요.
  - 다음 필수 행동: 최신 main 기준 해당 함수와 기존 테스트를 수정하고 관련 CI exact HEAD, Main readback 및 실제 자연 실행 증거를 회수. 새 Runner/예약/Gate/승인/유료 도구 없음. 원래 장애를 인위적으로 재발시키거나 PC 실행을 재요청하지 않는다. 독립 작업을 차단하지 않는다.

### #5479 구현·CI·Main 반영 — 2026-12-03 KST

- [PR #5483](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5483) 병합, exact HEAD `8255e0d3ddcb1cb7a52675144647c8fa5438be05`, merge/main `d6e00483d9c38e7d73d13baf8ad15dcc4d0ecc40` (08:53:37 KST). PR merged=true / closed, Main 4/4 reviewed blobs 일치. 별도 최신 main 기반 지원 브랜치 `codex/pc-automation-process-improvement-20261119-5479` 사용, 타 작업 유지.
- A: 기존 runner에서 UTC 12시간 단위 비중첩 구간, status별 1000건 이상 자동 분할, 최소 초 포화/개별 조회 drift gap, 최대 목록 GET 32회, 작업 270초 + 60초 readback 여유(330초 hard API deadline), report cap=3 보존. 기존 인증된 Run/attempt 영수증을 durable 완료점으로 재사용; 별도 cursor 저장소·추가 checkpoint 댓글 없이 rolling 범위를 재도출, 기존 15분 슬롯 4회 중 1회 과거 구간 우선. pending/gaps/unverifiedRuns 및 진단 상태·중단 이유 출력. pre-effect 예산 종료는 부분 결과, effect 후 확인 불명은 안전 중단. 공유 인증·원장·중복 방지·POST readback 유지.
- B: 기존 closed+merged 후속 증거 검증을 open PR로 확장. 동일 PR/상태/HEAD/base/저장소·ancestry·exact successor/attempt/job/workflow/artifact 재사용 및 OPEN PR 최종 binding 1회 재조회. 기존 SUPERSEDED_UNOBSERVED, historicalEvidenceVerified=false, replacementPrState 추가, 권한 false, 운영 writes=0. 후속 실패/변동/모호한 증거는 성공 아님.
- 최종 CI 5/5, 신규 실제 Node 회귀 31/31 (A 18, B 13) [Public Event CI 46998413622 / Job 143884031347](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46998413622), Handoff 658+63=721/721 fail=0 [46998413510](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46998413510), Intake 1346 tests, 1341 PASS/5 existing SKIP/0 FAIL [46998413491](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46998413491), Group D 46998413657, Lifecycle 46998413586. 기존 42개 독립 모델과 최종 신규 실제 저장소 fixture 시험을 구분.
- Main blobs: runner 660608f72d3ca54acbcb167bae3d3bd297eff386, diagnostics test 2577794fcd312a5f4930c16023a1b7aa6229f9b4, observer 62777b6f2450316bfc6f1ec06e30a643b3d25cd8, observer test 179a3fd1575ecf7ac7cb78b76aa8bfea11c6c9fc. Main 전진 중 대상/정책/두 workflow 7개 원본 blob 동일 확인, 다른 작업과 충돌 없음.
- 제한: 기존 영수증 기반 재도출은 미처리 구간의 영구적 exact cursor를 기록·읽는 기능과 다르다. pending/gap은 실행 결과에 기록하고 다음 실행에서 rolling 범위를 재조회한다. 실제 예약 불규칙/지속 과부하/7일 범위 만료/동일 초 한계에서 모든 backlog 처리를 보장하지 않는다. 새 영구 checkpoint 쓰기는 원장 포화와 결합을 피하기 위해 이번 구현에서 도입하지 않음; 추가 실제 근거가 필요하다. 신규 자연 진단 및 open PR supersession 운영 사례는 병합 직후 조회 미관측. 소스/CI/Main DONE, 실제 운영 실증 UNOBSERVED, #5479 OPEN. 독립 작업 차단 금지. 새 Workflow/Runner/예약/승인/운영 PC/DB/D1 변경 없음. 원본 실패 재실행 없음.

### #5479 종료 상태 정정 및 병합 후 확인 — 2026-12-03 08:58 KST

- GitHub 재조회: #5479 CLOSED/completed, closed_at 2026-12-02T23:53:39Z. 앞선 OPEN 표기는 정정하며 이미 닫힌 이슈를 중복 종료하거나 재개하지 않는다.
- 실제 Main d6e00483d9c38e7d73d13baf8ad15dcc4d0ecc40의 push CI [Public Event Negative Contract 46998670968](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46998670968) SUCCESS (Job143884959459), [Independent CAS Source Tests 46998670945](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/46998670945) SUCCESS (Windows 143884958253 / source-only 143884958590). 병합 후 2 workflow/3 job 성공. Intake issue_comment 46998986061 skipped는 대상 실행 아님.
- 병합 이후 실제 Proactive GitHub Diagnostics 및 Public Intake Regression Completion Observer 신규 실행 0건(조회 시점). 운영 원장 신규 진단/OPEN PR 대체 증거는 UNOBSERVED, 별도 exact 지속 cursor와 과부하 처리 보장은 미입증 그대로 유지. 소스 개선 종료와 자연 실행 미관측을 분리하고 정상 개발의 대기 조건으로 삼지 않는다. 해당 자연 사례가 실제 발생하면 기존 증거에 연결한다. 신규 예약/인위적 실패/재실행/설치 없음.


### #5513 — Writer B 독립 준비 진단 및 공유 잠금 비용 개선 완료 (2026-12-03 KST)

- 최초 PR #5517 merged 6e0c721ae6a901b3ea0788d97b8ab1b8b312c00e. 추가 상세 진단 보존 및 불변 AFTER 파싱 분리 PR #5535 exact HEAD 33a9882859054d055d3ecea488d29096d946cbf9 CI 6/6 PASS, merged 330a68720bcf3b054c1c07f35af0c2a97b4b47f3.
- 원본/Task/후보/Import 독립 관측과 미검증 분리, primary STOP 유지. 기존 안전 상대경로 진단 최대 8건을 보호 로컬 영수증에 저장, 공개 projection은 기존 코드/건수 유지. 재사용 시 실행 없이 기존 영수증 게시만. 불변 전체교체 AFTER의 순수 파싱만 잠금 전 수행; 파일/바이트 SHA-256에 결합된 opaque token; 잠금 내 HEAD/clean/hash, 원본 및 insert-only 합성, 실제 운영 의존성 확인 유지. 운영 존재 cache는 검증 호출 내부만.
- #5523 실제 Watchdog source/manifest CAS PASS, 나머지 예상 CAS는 마지막 성공 설치 25f7f445에서 재사용. 명세 PR #5537 exact HEAD 5bd31385cd627c17544d222c603c29cce2c80d2a CI 3/3 PASS, merged 84402bccb3f36ce34a482df9a4f9c4077ba73400. Manifest SHA256 53803f35ea107d9cae46dd36378caf4af30023b6e94b31ac686e3da0c52ef999. 대상 bundle 6개 중 변경 module 1개, 5개 동일.
- 실제 독립 갱신 #5540 request pc-55130000-5537-4e98-8c21-202612030001, target 330a68720bcf3b054c1c07f35af0c2a97b4b47f3. [RUNNING](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5540#issuecomment-7367200685) → [PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5540#issuecomment-7367209581) RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED. 실제 source/설치 archive/활성화 계약 검증 성공, leaseArchived=false, originalRequestRetried=false, historicalPostcheck=UNCHANGED. 기존 Receiver/Writer B 기능별 운영 설치는 별개; 이번 요청은 독립 Watchdog 복구 모듈 갱신.
- 상세 진단 보존/비공개 전달/잘못된 경로 제거 실제 fixture PASS [47030961961](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/47030961961), hosted-source 444/444. 누락된 기존 import-availability.test.mjs 실행 목록을 기존 Native source review에 추가한 PR #5547 exact HEAD e72c5a3806863d07bf96eeeae86bb12b9a1b1c8d, CI 6/6 PASS, merged b6fa5af39710ae594025e7b70cb21880dbf0641d. [47033172871](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/47033172871) Linux 409 PASS/5 platform SKIP, Windows 414/414 + Windows policy 13/13, fail=0. 새 후보 token/changed bytes/fresh dependency 및 동일 경로 중복조회 시험 양 OS PASS. Workflow test list-only 변경으로 재설치 불필요.
- 제한: 실제 자연 발생 상세 Import STOP의 보호 원장 readback은 신규 미관측, 과거 #5522 누락 이름은 미확인 보존. W06은 변경된 범위 #5530으로 설치 성공했으므로 과거 실패 요청 또는 A 재실행하지 않음. 실제 잠금 시간 절감량 미측정. 인위적 실패/추가 예약/새 Gate/Runner/유료 서비스 없음. 본 개선의 source/CI/Main 및 독립 갱신 완료; 자연 사례 미관측은 독립 작업의 대기조건 아님.


### #5551 — Receiver 운영 반영 완료, 잔여 검증 분리 (2026-12-03 KST)

- #5556 Base 조기 검사 CI 5/5, Main 182dc012809c54e0c4f99260fac56778b2b44e3e; #5569 기존 opaque AFTER token 재사용 CI 5/5, Main c419d39fbd9c0dd669a0522ccf5d2e8fb77a980b; #5573 실제 Writer 실행 closure만 변경된 V2 source-pin 전환 지원 CI 6/6, Main e2bf6202dd11b2cdd202a64b327636c3f35ef238. Windows job 144038869530의 handoff 33/33, policy-only 4/4, preflight 199/199, source 1/1 PASS. #5577 exact 9 source hash V2 명세 CI 3/3, Main da2d5f9b60bbf708a40a4d6b10011c2dd4b5c23b.
- 실제 #5580 [원본 PASS](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5580#issuecomment-7369131424), requestId pc-handoff-55510000-5577-4b81-9c31-202612030001, targetSha e2bf6202dd11b2cdd202a64b327636c3f35ef238, STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED. 사용자 화면과 직접 API 일치. 기존 Watchdog verifyHandoffPass는 exit=0, 실제 로컬 설치 ledger PASS/target/PID 및 installed.sourceSha 일치를 요구한다. 운영 갱신 완료, #5580 closed/completed. 재설치 없음. 기존 7개 runtime 파일 중 contract/agent 2개 변경, 기존 Task/Writer/DB/D1 변경 없음(요청 범위). 실제 이후 신규 B의 early Base/parse token 사용 및 시간 절감은 미관측. 과거 W01/W06 설치 재실행 없음.
- #5582 독립 read-only 준비의 별도 A_IDENTITY_STOP 확인. 원본 #5579 A PASS, 현재 closed (05:52:24Z), #5582 접수 05:50:12Z. 원본 A close 시점 경합 후보이며 실패 정확 비교값/실행 시각은 미확인. 독립 recovery lane prepareWriter의 A identity check는 후보 staging 및 Receiver B early Base 검사 이전의 다른 경로. W01 업무를 재실행하거나 원담당 범위를 변경하지 않음. #5551 기능 장애 또는 신규 Receiver 설치 실패로 해석 금지.
- #5551은 OPEN: source/CI/운영 Receiver 갱신 완료(6/8 단계), 기존 #5559 상세 회수 계약은 별도 작업으로 연계, stale 원본 자동 rebind 또는 안전한 scoped preimage 재관측 호출 자체를 줄이는 구조는 미구현. 기존 원장/effect claim identity 보존, 새 A가 필요한 경우 기존 경로 재사용. 실제 새 B 자연 실행 확인과 잔여 개선은 구분하며 무관한 작업의 Gate로 사용하지 않는다. 다음: stale 발생 전 기존 fresh A 준비 시점 및 승인된 재관측 경로 검토, #5559 기존 회수 결과 활용. 새로운 권한·공개 범위·예약·Runner·재실행 금지.


### #5551 — 공통 최소 효과 및 진단 결과 개선 계승 (2026-12-03 KST)

- #5591 exact head 18e34398ec727abefa5241ff3cd081a960d59a1d CI 4/4 PASS, Native Writer B Source Review 47049842200 Windows/Ubuntu jobs PASS. 동시 #5592/#5596이 동일 3파일을 수정하고 더 넓은 공통 기능을 실제 적용하여 #5591을 SUPERSEDED/closed without merge 처리. 별도 private sibling 구현은 미병합이며 설치 주장 없음. 기존 브랜치/CI 증거 유지.
- #5592 merged f3d955abef0780dfc75e0bf199df10daa1cdbc0e CI 9/9, #5596 merged 45090e3b7458ded44a9197e9a075b2a126f0d7c8 CI 8/8. 기존 공식 docs/operations/writer-compatible-effects.md와 results/writer-compatible-effects-20261203.json의 운영 기록 직접 확인. Receiver source ad3bbf4a2ffb9f0eb20a1aa7bf42ca0019dc1abd의 실제 소스에서 #5556 early Base와 #5569 preparedReferences 유지 확인. 기록상 source-only handoff PASS, 7 runtime hash unchanged, 격리 실행 소스 바이트 검증 PASS. #5594 실제 복구 lane PASS 7369913693, #5595 실제 read-only 결과 7369949098: ORIGINAL/TASK/CANDIDATE PASS, IMPORT BLOCKED, bounded approved AFTER 상대 의존성 2개/NOT_FOUND 반환. 기존 private field 자동 공개 승격 없음. 원래 #5588 재실행 없음. 실제 원본 A #5586 재사용한 최소 삽입 2파일 AFTER 자동 계산/Task/import PASS는 공식 운영 증거이며 업무 설치가 아님.
- 재사용으로 별도 A/preview가 필요하지 않은 경우 감소. 독립 변경으로 실제 HEAD/Config Base가 변한 경우 old receipt를 허용하거나 새 관측을 자동 바인딩하지 않음. 현재 고정 effect identity/정확 CAS가 유지된다. 진단 공개 범위는 동시 작업의 기존 승인된 계약을 재사용했으며 이 작업에서 추가 공개 권한 변경 없음. #5559 일반 보호 결과 조회 범위 별도, 완료 여부 미확인. #5551 잔여는 동일 대상의 stale preimage 재관측 비용(새 A의 정확한 기존 승인 경로에서 현재 Base 관측을 최소화할 수 있는지) 및 정리. 실제 성능 실측 미확인, 신규 B 업무 재실행 금지. 추가 설치 요청 0. #5598 별도 담당자의 handoff 요청은 건드리지 않음.


### #5551 — scoped A 최적화 및 독립 실행기 운영 적용 (2026-12-03 KST)

- #5601 exact HEAD 3b0526aec4530a9f54d50cb610d006008719cb88; CI Run 47060408682 Ubuntu 144329536836 및 Windows 144329537387 각 431/431 PASS, snapshot parity 및 legacy/scoped contract PASS. Direct trace 30→4 reads (86.7%), historical 29→3 (89.7%) 격리 fixture 관측, 운영 latency/total I/O는 미측정. Intake/Public Event PASS, 나머지 3 skipped. Main 696a03c235dc7be13e22d863a49c1fd3c895ef92. CI action_required 해소 후 병합; 보안 설정 변경 없음.
- 실제 #5606 read-only preflight PASS [7381776812](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5606#issuecomment-7381776812): installed 19개와 target source 32개 hash, 실제 변경 2개, Controller 4b96d79b30e56e3f8afad146bf28ed1243f1fcd8/Receiver ad3bbf4a2ffb9f0eb20a1aa7bf42ca0019dc1abd pins 검증. #5608 CI 3/3, merge 14b2b5bf85b08743dca8c3a54b4246ab8cffac58. #5609 actual [SUCCEEDED](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5609#issuecomment-7382015820), INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED / HEALTHY_AFTER_RELEASE, target 696a03c…, manifest ee96a35e…, protectedStateUnchanged=true, JSON ae973eff08324c3a9ef54bc03af7a696245f751a 및 TXT c48ac065f5fbf2a33fdf31c9c1f8f0760e299cb7 readback. Workflow enabled는 미검증 보존. #5606/#5609 closed, 재설치 없음.
- 일반 Controller 선택 후보 164262a4544d1e7f04964505fdc877c9a7435fc4 (parent actual installed 4b96d79…, 2 file diff, atomic publisher/entry/upload 및 import 의존성 보존). #5611 CI 3/3, merge 43796a15bc6c6d4a3bd0c4fc6c580b377df92071. #5612 단회 B request pc-update-55510000-5611-4ea8-9a61-202612030003, manifest SHA256 92b59ecab17c31d24c9c36e0ed7a0ba7c677514438b63d4bbecac4121c0d1ff2. Owner/title/body/labels readback PASS; connector에서 기존 prepare 형식 재현, Node helper 미호출. 실제 [progress 7382311225](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5612#issuecomment-7382311225) REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED, terminal 미회수. 설치 성공으로 처리하지 않음. 원본 CAS/백업/진단은 기존 실행기 책임. 다음: #5612 terminal JSON/TXT 및 actual SHA 확인→기존 scoped A 읽기 전용 실행으로 결과 확인→최종 원장/종료. 동일 B 중복 제출 금지. #5559 공통 보호 결과 회수 별도 업무, 공개 정책 변경 없음.


### #5551 — 일반 Controller 설치 완료 및 최종 읽기 검증 (2026-12-03 KST)

- #5612 실제 [최종 영수증 7382474460](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5612#issuecomment-7382474460) SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED; target/actual Controller SHA 164262a4544d1e7f04964505fdc877c9a7435fc4 일치. JSON a355d1545256084253a1261487f60561a66a8df0, TXT 5c568fc872ec6c5779732609f6e1eec490aac2d8 원문 재조회. protectedStateUnchanged=true, workflowEnabled=true, supervisorIdleWait retryCount=0/elapsedMs=3436/observedBusy=false. 복구 없음. #5612 closed/completed. #5580 Receiver, #5609 independent CAS와 일반 Controller 세 영역의 설치 완료.
- 실제 scoped A 실행 검증을 위해 기존 고정 4파일 독립 Watchdog read-only 계약으로 #5614 단회 제출. requestId 55510000-5612-4ea8-9a61-202612030004, maintenance manifest pin 49228d5596a7c049bdb26fb9ef640d6c263ef10081e066e69cbf39f04ba4c0d7 (#5606 실측, #5612 보호 상태 불변). 기존 operation, Owner/title, 고정 scope, pre/post CAS 유지. W01/W06 업무 재실행 없음. 별도 업무 설치/원자료 수집/DB/D1 쓰기 없음. 결과 미회수이며 #5551 최종 기능 검증 미완료; 중복 제출 금지. 실제 운영 전체 지연 감소율은 측정하지 않았으며 격리 read count와 구분한다. #5559 범용 보호 결과 회수 별도.


### #5551 — 최종 완료 (2026-12-04 KST)

- #5614 실제 [최종 영수증](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5614#issuecomment-7382560783), 2026-12-04 00:05:59.900 KST, request 55510000-5612-4ea8-9a61-202612030004, PASS / WRITER_PREIMAGE_READONLY_OBSERVED. 승인된 고정 scope 2091a2ef… 네 파일 모두 PRESENT, SHA256 존재, trackedDirty=false. HEAD/config/checkpoint 모두 0a8cf3342b4f4ac9011f8202cb88ffb7b5083ccf, taskLinked=true, Task/config digest 관측. executionAuthorized=false, installationAuthorized=false. 설치된 코드의 pre/post maintenance CAS 및 읽기 전용 완료 조건에 따른 실제 결과 회수.
- source.identityConsistent=false는 그대로 보존. 원본 코드 L163–164는 candidate.clean, config 및 checkpoint SHA 일치와 lastWriterEvidence.status===VERIFIED를 모두 요구한다. 세 SHA는 일치하지만 전체 tracked checkout clean 또는 마지막 evidence VERIFIED 여부는 제한된 projection만으로 확정할 수 없다. 선택한 네 파일 clean을 전체 checkout clean으로 해석하지 않음. 관측 PASS는 Writer B 설치 승인이나 live Core process 정상 증거가 아니다. 이번 최적화가 이 flag의 원인이라는 증거 없음; 원인 미확인으로 남김. 기존 B 안전 조건을 유지하고 별도 업무에 자동 rebind하지 않는다.
- 최종 범위: #5556 조기 Base 검사, #5569 준비 참조 재사용, #5573/#5580 실제 Receiver 반영, #5592/#5596 계승한 최소 효과/상세 진단, #5601 scoped A 불필요한 inventory 제거, #5609 독립 A 및 #5612 일반 Controller 설치, #5614 실제 read-only 실행 검증 완료. 오래된 A를 자동 갱신하거나 B 재시도하는 기능은 구현하지 않음; 현행 정확 Base 재관측 및 명세 생성 경로 유지. 독립 변경 후 기존 fresh A 경로의 비용 최소화로 처리. #5559 범용 보호 원장 회수는 별도, 실제 운영 지연 감소율/과거 실패 predicate 미입증. 격리 source reads 30→4 / 29→3만 실측. 추가 설치/업무 재실행/권한 확대 없음. 본 작업의 구현·검증 범위 8/8 완료; 전체 Writer 업무 정상/전역 무장애를 주장하지 않음.
