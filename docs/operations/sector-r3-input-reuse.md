# 섹터 공포·탐욕 동일 입력 재계산 방지 — 운영 적용

2026-12-05 [본체 #1976](https://github.com/ansqhd5774-Choi/zgmini/pull/1976), [관측 #5902](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5902), [3파일 설치 #5904](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5904), [실측 JSON](../../results/sector-r3-input-reuse-runtime-20261205.json).

기존 Core 5분 예약은 다른 지표에도 필요하므로 유지한다. 섹터 R3는 저장 입력·계산 의존 코드가 같으면 무거운 252일 계산을 재사용한다. 날짜만 바뀌었다는 이유로 재계산하지 않는다. 새 파일·수정·삭제·산식 변경·캐시 손상에는 재계산한다. 산식·가중치·공개 신선도·동일 날짜 점수 검증은 유지한다.

실제 독립 Maintenance Receiver에서 3파일 설치 성공과 Core Task 복원·결과 회수를 확인했다. 운영 source는 `122056a95f4c2e4de80c929f01f13bf7a21419e4`이다. Main 반영만으로 운영 적용을 판정하지 않는다.

운영 설치본 최초 계산은 9.98초/peak RSS719.77MiB, 같은 입력의 예약 기본 경로 실행은 0.573초/82.59MiB였다. 두 실행 모두 2026-12-03 관측의 11개 섹터·252개 이력 `UNCHANGED`, Provider/SQLite/D1 쓰기0이다. 로컬 rolling 캐시·실행 보고서 기록은 DB 쓰기와 구분한다. 이는 해당 실측이며 전체 PC 여유 메모리 보장이 아니다.

`local-sector-fear-greed-r3-last-run.json`의 `calculation=REUSED_UNCHANGED_INPUT`이 무거운 계산 생략 증거다. 모니터에서 짧게 나타나는 정기 실행을 신규 수집이나 전체 재계산으로 해석하지 않는다. E 드라이브와 사용자 홈 junction은 실제 경로로 통일해 같은 캐시를 재사용한다.

원본 A #5899는 제가 요청 식별자와 작업 파일 줄바꿈 기준 해시를 잘못 작성하여 설치 전에 중단됐다. 실패를 보존하고 Git blob 원문 해시·올바른 식별자의 새 A #5902를 사용했다. 같은 설치 효과를 반복하지 않았다. 본체의 전체 설명은 [본체 문서](https://github.com/ansqhd5774-Choi/zgmini/blob/main/docs/SECTOR_R3_INPUT_REUSE.md)에 있다.
