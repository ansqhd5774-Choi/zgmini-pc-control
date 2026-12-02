# Controller 보호 범위 — 현행 기준

일반 개발·소스 CI는 운영 Task/ACL/설치 영수증을 요구하지 않는다. 운영 PC의 고정 A 조회와 실제 B 설치 보호를 구분한다.

| 대상 | 고정 A 조회 (mutationsEnabled=false) | 운영 쓰기·설치·복구 |
| --- | --- | --- |
| Core/Korea Task | 전후 관측 유지. 조회 불가는 해당 보호 증명만 미확인으로 표시하며 Worker 읽기를 보존한다. 실제 변경은 차단한다. | 필수 검증, 불명·변경은 차단 |
| Writer Config/CMD | 전역 Gate에서 제외. 해당 내용을 읽는 Observer가 자신의 관측 결과를 판정한다. 부가적인 Core source 조회 실패는 다른 작업을 막지 않는다. | 해당 효과의 기존 CAS·해시·백업·복원 검증 유지 |
| 퇴역 R13 | 일반 실행에서 조회하지 않는다. 명시적 core-status에서만 부재를 관측한다. Scheduler 오류는 부재로 간주하지 않고 진단 미확인으로 기록한다. | 일반 Controller 공통 Gate 아님. 설치·복구의 기존 별도 baseline 검증은 유지 |

A 범위는 설치된 정책의 grade와 mutationsEnabled로 결정하며 요청에서 바꿀 수 없다. 결과 라벨 `POLICY_A_MUTATIONS_DISABLED`는 설치 정책상의 A 분류만 뜻한다. 일부 A 작업은 작업별 고정 계약 안에서 D1/API GET·Query 읽기를 수행할 수 있으므로 "DB/API 읽기 0"이라는 뜻이 아니다. 이 라벨은 쓰기 승인이나 임의 읽기 범위를 부여하지 않는다. 보호 증명이 없으면 시스템 정상/쓰기 승인으로 해석하지 않는다. Lease·6개 Runner·Core/Korea 실제 변경 검출·B Claim/CAS/백업·독립 Watchdog는 유지한다.
