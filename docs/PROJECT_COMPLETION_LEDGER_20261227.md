# 프로젝트 완료 원장 — 2026-12-27 KST

담당: `codex/issues-lifecycle-manager-20261118`. 사용자 확정 및 GitHub 이슈 상태 대조 기준. 프로젝트 완료와 하위 이슈/PR 정리 완료는 별도 집계한다.

| 프로젝트 | 작업 브랜치 | 상태 | GitHub 종결(KST) |
|---|---|---|---|
| [zgmini#2727](https://github.com/ansqhd5774-Choi/zgmini/issues/2727) 원자재 | `feat/2727-commodities-v11-redesign-20261225` | 완료 100% | 2026-12-27 11:02:29 |
| [zgmini#2731](https://github.com/ansqhd5774-Choi/zgmini/issues/2731) 종합시장산식2 | `feat/2731-composite-market-score-v2-20261225` | 완료 100% | 2026-12-26 17:21:56 |
| [zgmini-pc-control#8656](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8656) 자동화 | `codex/pc-automation-process-improvement-20261119` | 완료 100% | 2026-12-26 14:17:32 |
| [zgmini#2490](https://github.com/ansqhd5774-Choi/zgmini/issues/2490) 미국 자금 흐름 | `feat/2490-us-fund-flows-core8-20261222` | 완료 100% | 2026-12-25 04:47:42 |
| [zgmini#2535](https://github.com/ansqhd5774-Choi/zgmini/issues/2535) 한국 시장 공포탐욕지수 | `feat/2535-kr-fear-greed-commercial-data-20261222` | 진행 중 / 보호 | OPEN |

## 증거 및 제한
- 4개 완료는 사용자 명시 확정과 GitHub CLOSED 상태 일치. #2731 본문 70%, #2490 과거 미완료 문구는 잔존 기록으로 별도 확인 필요. 이번 원장 등록에서 운영 재검증을 수행한 것은 아니다.
- #8656 공식 원장 100%, [실행 51901232394](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/51901232394), 회귀 79/79, Controller 무결성 173/173. 자동 설치 범위 Controller-only.
- 완료 프로젝트 재설치/재실행 금지. 관련 미종결 항목은 실제 해결/대체 증거 확인 후 정리. #2535 활성 작업과 상시 운영 원장 보호.
- 프로젝트 전체 5 / 완료 4 / 진행 중 1. 하위 이슈·PR 전체 미확정 / 이번 처리 0 / 잔여 미확정. 기존 직접 처리 누계에 프로젝트 완료 4건을 중복 가산하지 않는다.
- 다음: #2727 → #2731 → #8656 → #2490 관련 잔존 이슈·PR 전수 대조 및 처리. 기존 [백로그 진행 원장](ISSUE_BACKLOG_CLEANUP_PROGRESS_20261118.md) 보존.

## 2026-12-27 잔존 정리 실행
- 두 저장소 프로젝트 번호 검색 및 PR 전용 OPEN 목록 조회(본체 2, 보조 5). 발견 관련 대상 8건: 이슈 7, PR 1. 전체 이슈 목록 전수 순회는 미완료.
- 직접 종결 7건: #8711(8109688442), #8719(8109689269), #8753(8109690196), #8758(8109691628), #8756(8109692795, not_planned), #8761(8109695450, not_planned), #8762(8109696809). 원본 결과 및 후속 증거 연결 완료. [#2731 최종 운영 증거](https://github.com/ansqhd5774-Choi/zgmini/issues/2731#issuecomment-8088555396).
- 잔여 PR [#8754](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/8754#issuecomment-8109469291): 공통 자동화 독립 검토 유지, exact HEAD 4ae29687b1948cd9ab109be6148261d8d71b9c75 기존 CI 5/5 보고, Owner 승인 대기. 병합/설치 없음.
- 전체 발견 8 / 처리 7 / 잔여 1. #8074 및 #2535 보호. 다음: #8754 독립 승인 확인 및 번호 외 교차 참조 추가 조사.
