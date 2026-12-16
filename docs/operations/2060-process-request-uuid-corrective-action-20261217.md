# #2060 운영 조회 입력 오류 — UUID 재발 방지 및 정정 요청 원장

- **원본:** [zgmini #2060](https://github.com/ansqhd5774-Choi/zgmini/issues/2060) — CNN-Minute의 정상 최신 D1 보존을 오류로 처리하던 소스 결함.
- **기존 소스 수정:** [zgmini PR #2368](https://github.com/ansqhd5774-Choi/zgmini/pull/2368) MERGED, CI 3/3. 다시 수정하거나 강제 게시하지 않는다.
- **잘못된 운영 조회:** [PC #7895](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7895), Run 49850922033. 입력 ID `2060-cnn-minute-cadence-20261217-01`은 Host 인증기의 UUID 형식을 위반해 실행 단계에서 거부됐다. #7895는 역사 증거로 보존한다.
- **정정 요청:** [PC #7901](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7901), `requestId=f1862baf-a7ce-474d-98ab-08fb28198a89`, 승인된 `w06-cnn-task-cadence-readonly` 단회 읽기 전용. 완료 영수증 없이는 결과를 추정하지 않는다.
- **별도 범용 Writer 조회:** [PC #7896](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7896) 메타데이터 PASS. CNN 전용 설치·Task exit PASS를 뜻하지 않는다.

## 구현·운영 안전 조치

1. `tools/pc-process-inventory-request.mjs`는 승인된 `operating / w06-cnn-task-cadence-readonly`만 받아 `crypto.randomUUID()`로 새 ID를 생성한다. stdout에는 요청 JSON만 반환하며 Issue 생성·운영 변경은 하지 않는다.
2. Process 인입은 허용된 기존 scope/actor 확인을 보존하고, Host로 변환하기 전 UUID 형식을 명확한 `REQUEST_ID_INVALID`로 분리한다.
3. Host 인입도 다른 스키마·역할·추가 필드의 `REQUEST_SCOPE_INVALID`와 UUID 불량의 `REQUEST_ID_INVALID`를 구별한다. 권한/형식 검사를 완화하지 않는다.
4. 새 회귀시험은 실제 거부 문자열과 승인 UUID, 범위 외 probe, Host 인증기와 전송 형식에 대한 불변 검사를 포함한다.
5. 운영 PC 설치·Task 실행/변경·공급자 호출·SQLite/D1 변경·Cloudflare/UI 수정은 **이 변경 범위가 아니다**. PR/CI 통과와 실제 PC Controller 적용 및 #2060의 운영 해결은 서로 별개 증거다.

## 재사용 명령

`node tools/pc-process-inventory-request.mjs` — 검증된 현재 소스가 사용 가능한 환경에서만 새 JSON 생성. 발행 전 정본 `AGENTS.md`·`docs/PC_AUTOMATION_STANDARD.md`·허용라벨/적용된 Controller 호환성 확인. 생성기가 신규 요청을 자동 제출하지 않는다.

**최종 상태:** #2060 운영 종료는 정확한 CNN Task 최근 회차·수정된 Writer 설치 소스·Task exit를 별도로 확인할 때만 허용한다. 원본 실패 Run을 성공으로 재기록하지 않는다.
