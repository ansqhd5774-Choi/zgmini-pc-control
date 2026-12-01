# 개발·실행·상태 관리의 적용 범위

**2026-12-02 현행 우선:** [Owner 승인 면제·조건부 승인 정본](owner-approval-policy.md)을 적용한다. 코드·PR·Issue·A/B 작업의 추가 승인 조건은 폐기하며 기술적 인증·정확한 실행 명세·CAS·단회 실행·백업/복구는 유지한다. 아래 과거 승인 보류는 현행 면제 작업의 선행조건이 아니다.

2026-12-01 Owner 지시를 적용한다. 일반 개발에서 운영 PC 관측과 중복 승인을 요구하지 않는다. 이 문서와 충돌하는 과거 사건별 보류·설치 SHA·역사 인벤토리는 현재 개발 Gate가 아니다.

- **소스 개발/PR:** 변경에 필요한 source CI만 사용한다. live PC ACL/Task/설치 영수증·새 B 승인·별도 독립 리뷰를 일반 소스 병합의 선행조건으로 만들지 않는다. 기존 GitHub 보호 규칙은 유지한다. CI 19종을 모든 PR에 강제하지 않는다.
- **역할과 checkout:** 담당 소속 브랜치는 조직상 역할이며 실행 Source 정본을 대체하지 않는다. 최신 Main에서 작업 브랜치를 만들어 진행할 수 있다. 거대한 Main→장기 역할 브랜치 동기화 PR은 일반 개발의 필수조건이 아니다.
- **A 조회:** 무관한 R13/Writer 파일/부가 Core 메타데이터 오류는 해당 읽기를 막지 않는다. Core/Korea 실제 변경은 검출하고, 증명이 없으면 미확인으로 기록한다. 관측 미확인을 정상/쓰기 권한으로 바꾸지 않는다.
- **B 실행:** 실제 Owner/정확 manifest/대상·source/CAS/Claim/백업·복원 검증을 재사용한다. 이미 검증한 승인을 별도 boolean이나 재승인으로 다시 요구하지 않는다. Public Owner는 검증된 좁은 Controller 명세 경로를 사용하며 다른 고위험 효과로 확대하지 않는다.
- **PR 동기화:** 뒤처짐과 실제 충돌은 다르다. hosted 자동화는 동기화 계획만 제시한다. GitHub Bot의 branch 갱신이 action_required를 만들 수 있어 쓰기 토큰으로 PR 브랜치를 자동 갱신하지 않는다. 실제 동기화는 기존 Owner 인증 CLI에서 `node tools/development-lifecycle.mjs --sync <PR번호>`로 같은 저장소/Main 대상 PR의 예상 HEAD를 지정해 한 번 수행한다. 별도 사용자 재승인은 요구하지 않는다. 충돌·HEAD 변경·결과 불명은 덮어쓰기/force/rebase/자동 재시도 없이 표시한다. 새 HEAD의 CI를 사용한다. Draft 전체를 Ready로 바꾸거나 자동 병합하지 않는다.
- **Issue 완료:** 병합만으로 업무를 완료 처리하지 않는다. 기존에 허용된 세 가지 독립 A 진단만 actual Owner PC Job/JSON·TXT·봇 댓글/정확한 요청·source·무변경 증명과 현재 원래 목적을 대조해 자동 종료한다. Parent 업무/B/C·부분 결과·불명 결과는 닫지 않는다.
- **문서 인벤토리:** 실제 YAML에서 생성하는 source snapshot이다. Workflow/Job 총수 또는 새 hosted source CI의 Markdown 행 누락을 일반 개발 실패로 만들지 않는다. 운영 Runner의 권한·효과별 disposition 검증은 유지한다. 두 문서는 같은 workflow source digest를 사용한다.

`Development lifecycle advisory`는 신뢰된 Main 코드만 실행한다. 그 자동화의 API/관측 실패는 일반 개발 admission을 차단하지 않는다. 관련 source 계약 검사는 해당 파일 변경에만 연결된다. 생성은 `node tools/development-job-inventory.mjs --write`, 현재 열린 PR 분류는 `node tools/development-lifecycle.mjs --audit`로 확인한다.

6개 운영 Runner, 독립 Watchdog, Core/Korea 보호, Writer B CAS, 백업·복구, 단회 Claim, 승인 원본, Public 인증은 유지한다. 격리 PC는 사용하지 않는다.
