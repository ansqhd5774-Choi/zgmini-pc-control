# 독립 Controller 결과 진단

독립 B 요약은 실제 Writer/Native/Maintenance 오류 코드, 마지막 통과·최초 실패·세부 guard, 승인 후보의 누락 import 경로와 고정 사유를 함께 반환한다. 새 Writer 오류 코드를 Watchdog의 개별 허용 목록에 매번 등록하지 않는다. 요청 UUID와 기존 결과 JSON/TXT 링크를 제공하며 결과 업로드 전에는 원본 Issue의 Maintenance 댓글을 확인한다. 링크 존재가 업로드 성공 증거는 아니다.

Receiver의 바인딩 검증된 ledger에서 진단을 가져와 executor → 영수증 → 공개 댓글 전 구간에 보존한다. 구형 BLOCKED 영수증은 저장된 결과만 조회해 진단 댓글을 보완하며 설치 효과·Claim·requestId를 재실행하지 않는다. 일반 코드/메시지 원문, 인증정보, 운영 절대 경로, Config 및 원자료는 공개하지 않는다. 기존 연구 결과 전달 및 인증·CAS·단회 실행은 변경하지 않는다.

Main/CI 통과는 운영 Watchdog 갱신과 별개다. 기존 19-to-19 갱신 정본과 CAS/Guardian 계약으로 반영하고 실제 Issue 댓글을 확인한다. 원래 #6545의 설치 차단은 `WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP`이며 반환 개선만으로 설치 성공으로 변경하지 않는다.
