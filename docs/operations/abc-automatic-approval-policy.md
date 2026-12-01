# 기존 실행 경로만 사용 — #4751 중복 검증 체계 폐기

**2026-12-02 현행 우선:** [Owner 승인 면제·조건부 승인 정본](owner-approval-policy.md)을 적용한다. 코드·PR·Issue·A/B 작업의 추가 승인 조건은 폐기하며 기술적 인증·정확한 실행 명세·CAS·단회 실행·백업/복구는 유지한다. 아래 과거 승인 보류는 현행 면제 작업의 선행조건이 아니다.

2026-12-01 사용자 지시: 불필요한 검증 체계를 모두 삭제한다.

- Candidate 발행/게시, Standing Policy digest 재승인, 추가 CI 연쇄, 15분 Preflight, activation artifact 및 bootstrap 자동 설치 체계를 폐기했다.
- A 별도 classifier 다운로드·재분류·advisory 단계와 B의 검증 사실 재포장·두 번째 승인 판정은 삭제했다.
- 전용 중복 Policy CI와 Main Intake Regression을 삭제했다. 기존 영향 범위별 소스 검사는 유지한다.
- A는 기존 Owner 인증 → 설치된 허용목록 → 고정 작업 실행 → 결과 회수 경로를 사용한다.
- B는 기존 정확한 승인 명세를 한 번 검증하고 CAS·단회 Claim·백업·실행 후 확인을 수행한다. 별도 Owner 플래그나 재승인을 덧붙이지 않는다.
- Public Owner 신원·정확한 효과 범위와 Core/Korea 실제 변경 보호는 유지한다.
- C 자동 실행 목록은 비활성 상태를 유지한다. 새로운 자동 설치나 C 권한을 부여하지 않는다.

과거 승인·실행·복구 원장은 보존한다. 기존 정상 Runtime을 Source 정리만을 위해 다시 설치하지 않는다.
