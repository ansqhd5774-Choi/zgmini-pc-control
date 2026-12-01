# Owner 승인 면제 — PR #5234 검증·재사용 사례 (2026-12-02)

## 범위와 원본 증거

- 원본 구현: [PR #5234](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5234) — MERGED/CLOSED.
- 정확한 PR HEAD: `fd8b255e68c43119eab346b5f83264f8f939b0df`.
- 병합 커밋: `25e5ade98d67dc76712f28bd0b868a49454854af`.
- 변경 범위: 32개 파일, +598/-99. 공식 정책 [owner-approval-policy.md](owner-approval-policy.md)가 현행 우선 정본.
- 코드 조사 인벤토리: [owner-approval-source-inventory-20261202.json](../../results/owner-approval-source-inventory-20261202.json). 480개 파일의 lexical 조사이며 보안 허가나 전체 의미 검증을 뜻하지 않는다.

## 재사용 가능한 실제 변경 사례

| 변경 전 병목 | PR #5234에서 확인된 수정 | 유지되는 보호 |
| --- | --- | --- |
| 코드·PR·Issue·A/B 업무의 인간 승인 대기 | 추가 Owner 승인 면제 정책을 AGENTS·공통 표준·정본과 테스트에 반영 | 변경 영향 CI, 호출자/저장소 신원 및 정확한 효과 검증 |
| B handoff·독립 CAS 설치/refresh에 `approved===true` 플래그 요구 | 일반 B 실행 명세 판정에서 인간 승인 boolean 의존성 제거 | 정확한 schema/scope/source/설치 preimage·CAS·백업/복구 |
| Controller B에 별도 승인 PR 필수 | 같은 저장소 기존 PR 또는 불변 `/commit/<40hex>` 출처 지원, Main ancestry·selective pin 대조 | 소스 출처·해시·정확한 대상, 설치 시 단회 효과 검증 |
| PR source CI가 `agent-handoff-ci` 수동 라벨 대기 | `opened`/`synchronize`/`reopened` 이벤트에서 동일 저장소·Owner 인증 범위의 read-only CI 실행 | 고정 repository/owner/head identity, hosted-only·read-only 경계 |

영향 테스트: [tests/owner-approval-exemption.test.mjs](../../tests/owner-approval-exemption.test.mjs). 면제 업무, 조건부 위험 효과, 불변 Commit, Main ancestry, selective pin 불일치 거부, 일반 B handoff의 승인 boolean 무관성을 확인한다.

## CI·완료 상태

- 위 정확 HEAD의 GitHub Check Runs: **13/13 success** (12개 Workflow run, 13개 check run). 이 숫자를 전체 테스트 함수 개수나 운영 PC 효과 성공 수로 바꾸어 보고하지 않는다.
- PR 본문의 집중 회귀: 204개 중 203 PASS, 1 SKIP, 0 FAIL. 더 넓은 로컬 검사 493개 중 3건의 symlink EPERM 실패가 보고되었으며 이를 임의로 PASS로 수정하지 않는다. 실제 PR HEAD의 GitHub CI 13/13 결과와 구분한다.
- **Main 소스·Workflow·지침 반영: 완료. 운영 PC 실행 파일의 갱신 및 새 승인 면제 정책으로 실제 B 운영 효과 수행: 미검증.** CI 성공/병합을 설치 PASS로 승격하지 않는다.

## 이후 담당자의 판단·실행 순서

1. [Owner 정책 정본](owner-approval-policy.md)에 따라 코드·PR·Issue·A/B 일반 업무의 **별도 Owner 승인**을 만들지 않는다. 기존 승인이 없다는 이유만으로 승인 대기를 재도입하지 않는다.
2. C급 관리자/보안, 신규 고위험 효과·권한 확대, 공개/민감정보 노출 확대, 핵심 보호 변경은 실제 효과별 조건부 판단을 유지한다. 파일명·작업 등급 자체는 추가 승인 사유가 아니다.
3. 현재 설치된 실행기 버전과 이번 변경의 실제 영향이 확인되는 경우에만 [Controller 운영 절차](controller-operation-runbook.md)의 기존 B handoff/Watchdog, 실제 preimage·CAS·백업/복구 경로로 필요한 파일만 갱신한다. 과거 설치 SHA/승인 이력을 신규 설치 권한으로 복사하지 않는다.
4. 영향받는 관련 테스트와 원본 결과만 재사용한다. 같은 소스의 13/13 CI, 완료된 소스 변경, 과거 성공 업무를 반복하지 않는다. 운영 실행이 생기면 원본 Issue/requestId·Watchdog/Receiver 영수증·JSON/TXT·사후검사를 별도로 기록한다.
5. legacy `approval`/ `approved` 필드 또는 과거 문서의 '승인 PR' 표현은 인간 추가 승인과 구별한다. 현재 실행 명세·source provenance·보호 검증이 필요한지 구체적 실패 조건으로 판단한다.

이 기록은 새 실행 권한, 승인 Gate, CI, 운영 설치를 만들지 않는다.
