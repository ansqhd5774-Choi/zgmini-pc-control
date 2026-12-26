# #8656 운영 시범 범위

원본 PR #8738의 순수 descriptor 1개를 현재 운영 Controller 기준 selective overlay로 추가한다.
기존 Maintenance Receiver의 승인·Owner 신원·CAS·잠금·무결성·백업·단회 실행을 유지한다.
SQLite/D1/Provider/Core/Writer/Task/주기는 변경하지 않는다.
최초 정책 병합 후 원본 PR 병합, 요청 활성화, 실제 설치 및 #8074 검증, 업무 #8656 원장과 종결까지 기존 연속 실행기가 담당한다.
최종 정책의 고정 SHA·파일·요청 범위를 벗어난 자동 실행 권한은 없다.
