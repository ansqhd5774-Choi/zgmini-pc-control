# ZGMINI 통합 정상화 진행 원장
기준일 2026-11-29. 계획: [ZGMINI_NORMALIZATION_PLAN_20261129.md](ZGMINI_NORMALIZATION_PLAN_20261129.md). 기존 원장을 대체하지 않고 연결한다.
## 단계별 상태
| ID | 단계 | 가중치 | 상태 | 증거 및 다음 작업 |
|---|---|---:|---|---|
| N1 | 전수조사 | 10 | PARTIAL | PC OPEN Issue 100건 조회 상한, PR 7건; 서비스 검색 OPEN 0/0. 전체 페이지·브랜치·Actions 조사 남음 |
| N2 | #4135 | 30 | PARTIAL | #4543 병합, 승인 및 신규 초안 완료. 전환기 확장부터 진행 |
| N3 | CI/보안 | 20 | PARTIAL | #4543 CI 4/4 성공; #4560 등 최신 실패 원인 미확인 |
| N4 | Workflow | 15 | STATE_UNKNOWN | #4539 및 공통 intake/API 비용 조사, 담당 원장 대조 |
| N5 | Issue/PR | 10 | PARTIAL | OPEN PR 7건 확인, 개별 종결 증거 대조 필요 |
| N6 | Controller | 10 | PARTIAL | #4356 기존 성공 유지, #68 및 현재 runtime 대조 필요 |
| N7 | 통합 검증 | 5 | STATE_UNKNOWN | 관련 운영 결과 미검증 |
전체 가중 진행률: 미산정. 세부 완료 기준과 실제 증거 대조 후 산출. 문서 생성은 운영 진행률에 포함하지 않는다.
## N2 세부 원장
| 작업 | 상태 | 근거 |
|---|---|---|
| Git 환경 격리 | DONE | PR #4543, merge 13dbbfa5754a7d17989b559ea4ee985bf19862f4 |
| 정확한 HEAD CI | DONE | 46167826734, 46167826669, 46167826792, 46167826655 성공 |
| 승인 manifest 및 4파일 검증 | DONE | #4135 comment 7242668018, 5/5 일치 기록 |
| 신규 단회 승인 | DONE | #4135 comment 7242668018 |
| 신규 요청 초안 | DONE (초안 한정) | comment 7242723614, febb424e1a857932d9104d93fd260c4380f66ac2, 49428fe3-8667-4589-b1a2-8a067dfb536e |
| 후속 전환기 구현 | PENDING | 직전 활성 정책 검증 확장 필요 |
| 회귀시험 및 병합 | PENDING | 신규 구현 후 |
| 최종 pin 및 Scope 준비 | PENDING | 신규 구현 후 |
| 양쪽 호스트 Scope 설치 | PENDING | 정규 Owner 경로 확인 |
| 영수증 및 Proof 설치 | PENDING | 실제 readback |
| 단회 Publisher/Receiver | PENDING | 기존 소비 요청 재사용 금지 |
| 실제 4파일/Config/Core/lease 검증 및 종결 | PENDING | 운영 결과 필요 |
N2 세부 단계 5/12 완료(초안 포함, 동일 가중 단계 수 기준 41.7%; 전체 가중 진행률 아님).
직전 Receiver 46165285983, job 141041350511: WRITER_B_CANDIDATE_DRIFT_STOP, exit 1. 승인 검증 및 checkout 성공, 실행 단계 실패. 과거 세부 원인 미입증. 기존 요청 소비됨. RDC Offline을 차단 조건으로 삼지 않는다.
## 우선 조사 큐
- #4560 최신 Source Tests; #4539 intake; #4549/#4558/#4559 보안 진단; #4488/#4540/#4557/#4556 실패 증거.
- #4533 CI 실패 원장, #68 Controller 대기열.
- OPEN PR 조회 스냅샷: #4559, #4558, #4549, #4539, #4535, #4463, #4396. #4535/#4463 소비 요청 재실행 금지.
## 갱신 규칙
각 담당자는 기존 원장에 실제 시작/종료 상태, Commit/PR/Run/Receipt, 검증 결과, 직접 차단, 다음 행동을 기록하고 본 원장에 연결한다. 완료 증거를 삭제하거나 과거 실패를 현재 실패로 복사하지 않는다. 공유 쓰기 충돌만 직렬화. 담당자 수신 및 운영 실행은 별도 실제 증거 필요.
## 다음 실행
N2 전환기 구현 및 회귀시험, N3 #4560 로그 확인, N1 전체 페이지 조회를 독립 진행. 신규 승인 요구 없음(기존 승인 범위 한정).

## 후속 실행 기록 — PR #4568
신규 Owner 요청 준비에서 소비 UUID 310c8035-7cbb-4158-afde-f759a95c852b 재사용 차단 및 기존 회귀시험 확장. 소스 59560aabaf91d03007968c2aa6ba7720619d7b79, 시험 18c154ede572f5ebd3fae4320e74b91109865247, PR #4568 OPEN. 기존 Proof 검증 변경 없음. CI/병합/두 번째 전환기 전체 구현/운영 설치 미완료. N2 5/12 유지. 다음: CI 확인 및 직전 활성 정책 검증 확장.

## #4568 검증 및 병합
정확한 HEAD 18c154ede572f5ebd3fae4320e74b91109865247 CI 3/3 SUCCESS: 46169265910, 46169265857, 46169265935. main 병합 7a5691febba7e37b813b1e779c3816e5b16f71bd. 신규 Owner 요청 재사용 방지 부분 수정 완료. 두 번째 전환 전체 구현 및 실제 설치 미완료, N2 5/12 유지. 다음: 직전 successor Proof 및 실제 preinstall artifact 연결 검증 확장.

## 2026-11-29 최신 Issue·PR 처리 기록
최신 Main 기준 OPEN Issue 검색 30건, OPEN PR 검색 11건 반환. 상위 최신 항목에는 #4780/#4778/#4776/#4771 등 Controller B receipt CI 이슈와 #4784 Wide Scout checkpoint, #4783 PR risk classification, #4782 C-AUTO admission/readback 분리, #4774 Controller recovery contract, #4772 local maintenance preflight가 포함됨. 전체 저장소가 아닌 해당 검색 결과 페이지의 반환 건수로 기록.
- #4784 실패 Run 46268043248 / Job 141362365777: resume test 실패 `Cannot access 'windowKey' before initialization`. 실제 원인은 checkpoint restore가 windowKey 선언보다 먼저 참조한 TDZ.
- #4784 head `codex/wide-scout-checkpoint-artifact-20261129`에 선언 순서 수정 후 중복 선언 제거. 수정 Commit `45c8c03793c9c71014e15176e32b4e474b17b215`, `8ab173b2cef6bee40bf3cdd25159faadff46328c`. PR #4784 OPEN, mergeable true. 최신 수정 SHA의 PR CI Run은 아직 반환되지 않음. CI 검증 전 병합 금지.
- 이슈 담당 브랜치 `codex/issues-lifecycle-manager-20261118`는 Main 대비 ahead 57 / behind 4454, diverged. 강제 동기화·rebase 금지. 해당 브랜치의 변경 57개를 파일 단위로 분류하기 전 main 병합 또는 대규모 동기화하지 않음.
- #4135 최신 원장 댓글에는 PR #4746 정책 전이 기능 이미 병합, #4755/#4758/#4760 진단 개선 병합, 실제 Receiver drift는 checkout requested SHA와 execute-time compare 차이로 국소화됐으나 observed HEAD 미기록으로 정확한 mismatch 미입증이라고 기재됨. 기존 PR #4568 부분 수정은 main에 병합. 따라서 과거 전환기 한정 설명은 최신 증거와 대조해 갱신 필요.

## 2026-11-30 03:16 KST — CRLF lifecycle reconciliation
- PR #4821 merged at `097836406f9f3fb6abb1a4ad8e34a97708af51f8`; exact tested head `675a3572b5f4393367906c4085f6d7d225cc6edb`. PR records Windows Source 46282697726 and Intake 46282697707 SUCCESS, preflight 48/48. #4819/#4820/#4822 directly re-read as closed, unmerged; do not reopen or duplicate the fix.
- #4819 comment 7258749801 records live operator PRE_HANDOFF_READY, operationalWrites=0. This is a reported read-only receipt, not installation evidence. #4821 changes target/prior approval manifest blob comparison; source/runtime SHA checks remain unchanged.
- #4770 directly re-read OPEN/Draft, mergeable=false, head `32359da75f60e69b2982f9ff34c8b04aeb22774b`. Do not infer Controller B recovery from CRLF preflight.
- Search returned ten PC-control open issue records and zero service records; is:pr and is:issue returned identical PC results despite #4770 being open. PR inventory is therefore incomplete; do not treat search as authoritative count.
- Branch compare before this ledger update: 80 ahead / 4488 behind, ten changed paths. Preserve history; no force push or wholesale merge. Next: classify each branch-only source/test change against Main and verify #4770 current-base compatibility separately.
