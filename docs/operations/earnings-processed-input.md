# 어닝 동일 입력 반복 계산 방지

2026-12-05 운영 적용: [본체 #1966](https://github.com/ansqhd5774-Choi/zgmini/pull/1966), [구성요소 재사용 #1967](https://github.com/ansqhd5774-Choi/zgmini/pull/1967), [Writer 설치 #5856](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5856#issuecomment-7423413863), [실측 증거](../../results/earnings-processed-input-runtime-20261205.json).

Core 예약 실행은 유지한다. `earnings-r5-forward-prospective-cycle-r1.mjs`는 스냅샷 추가 여부와 별개로 검증 완료한 입력을 기존 `local-earnings-r5-forward-prospective-last-run.json`의 `processedInputs`에 기록한다. SNAPSHOT_NOOP은 같은 원본의 검증을 매번 다시 하라는 뜻이 아니다.

동일 입력이면 NOOP_UNCHANGED / UNCHANGED_PROCESSED_INPUT / heavyValidationReused=true로 종료한다. UTC 날짜·입력 파일과 하위 파일 메타데이터·검증 코드가 바뀌면 필요한 검증을 다시 한다. 실행 중 바뀐 입력이나 실패는 완료로 기록하지 않는다. 스냅샷 원장이 사라지거나 상태 기록이 손상되면 재사용하지 않는다.

G4의 SEC·BEA·CFO 입력과 시장 Growth 입력은 분리한다. 시장 DB만 갱신되면 최신 시장 값은 다시 읽되, 해당 원본·날짜·검증 코드가 같은 SEC/BEA/CFO 구성요소를 재사용한다. 캐시에 전체 companyfacts 원자료를 넣지 않는다. 산식·가중치·누락값·게시 정책은 바꾸지 않았다.

## 완료된 운영 증거 재사용

- 단일 파일 Writer B 설치 성공: 실제 overlay f380079b1aca205b61cc42a3efc4212be28bd4d8, 후보 8c637056ddd5946e9bf366f98dd010acaf0a6b7c.
- 첫 실제 검증 160.66초, SNAPSHOT_NOOP, 검증 완료 입력·SEC 구성요소 기록 확인.
- 동일 입력 재실행 2.25초, NOOP_UNCHANGED, 무거운 검증 재사용. 200ms 샘플링에서 전용 메모리 최대 168MB, 실제 RAM 최대 164MB 관찰.
- 두 실행의 외부 호출·DB 쓰기 0. 기존 보호 로컬 결과/상태 기록 쓰기와 구분한다. 이 수치는 해당 실측 사례이며 모든 환경·신규 입력의 성능 보장이 아니다.

일반챗/Actions가 쉬고 있어도 예약 Core는 실행된다. [전체 PC 모니터](pc-work-monitor.md)의 정기 반복 작업과 최근 결과에서 관찰한다. 진행 기록이 없는 실행을 완료나 정체로 임의 판정하지 않는다. 정상 신규 입력·새 UTC 날짜의 1회 재검증과 동일 입력 반복 낭비를 구분한다.

최초 #5848은 A 종결 상태 검증에서 설치 전에 중단됐고 원본 기록을 보존했다. 최종 완료 A #5853의 Owner/종결 상태를 검증한 새 요청 #5856으로 설치했다. 과거 중단 요청이나 설치 효과를 반복하지 않는다. 이미 완료한 원본 수집·설치·검증을 이 문서 확인 때문에 다시 실행하지 않는다.
