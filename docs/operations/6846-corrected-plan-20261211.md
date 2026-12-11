# #6846 정정 계획 R3-03 — 2026-12-11 KST
이 문서와 이슈 본문 최신 계획이 R3-02의 CNN PC 재확인 신규 생산 복구 제안을 대체한다. 과거 댓글 및 증거는 삭제하지 않는다.

## 판정 및 범위
- 사용자 화면 CNN 1D 정상, 실제 API 1D/1W/1M HTTP200 READY, Native Core COMPLETE/Writer VERIFIED, CNN observed 18일 및 composite 34일 VERIFIED. CNN 수집·계산·게시·차트 수정 및 재확인 기록 신규 생산 복구/백필은 범위 제외.
- 기존 fear-greed-verified-checks 11일분, 1M API 53개 기록 및 원자료 보존. 현재 차트 정상은 전체 소비자 의존성 부재의 증명이 아니다.
- Local-Core 결과2: Archive BLOCKED SOURCE_SHA_CHANGED 23:03:51.780, Native exit0 23:03:51.261, 외부 VBS 반환 계약 및 실제 HEAD/config 불일치 확인. OS instance history disabled; 정확한 인스턴스 독립 결속 제한. R38 BEGIN APPROVED_CONFIG_DRIFT 별개이며 결과2 직접 원인으로 단정 금지.
- 구형 Archive/R38은 현재 소비자, 실행 및 게시 소유권, 대체 기능, 승인 및 롤백 계약을 대조한 후 불필요하다고 입증된 경로만 승인된 방식으로 정리. 고정 SHA 임의 교체/guard 우회/exit2 숨김/데이터 삭제 금지. R38 필요성 미확정, 임의 제거 금지.
- Runner06: full CONNECTED_RECORDED vs tail400 UNKNOWN, 2141947 bytes, lifetime/stable true. 모니터 담당과 중복 확인 후 제한된 메모리로 최신 결정 증거 검색, 32MiB cap/60s cache/lifetime/UNKNOWN 보존. 현재 실시간 연결 PASS로 승격 금지.
- 공급자: 4 fingerprints 74회 404 (SEC24/Fed50), 정확한 요청 소유자 미확정; 기능별 집계와 통신 경보 별개. 기존 실패 보존, 실제 요청만 조사, 불필요한 재호출 금지.
- Cline: #6568 기존 담당 범위 유지, 과거 PASS와 현재 미검증 구분. A급: 71/1376 분모 확인, 완료 표본 판정만 확인; 강제 실행 금지.

## 순서 및 완료 조건
1. 기존 Archive/R38 소비자 및 승인된 전환 이력 확인, 폐기 가능 범위 결정.
2. Runner 수정 담당 경계 확인 및 격리 회귀시험.
3. 승인된 최소 실행 경로 변경만 별도 검증; 자연 예약 실행 결과0 및 Core/Writer 계보, 기존 데이터/API/차트 정상 확인. 실제 필요한 기능이 남아 있으면 폐기 보류 및 사용자에게 근거 보고.
4. 공급자 요청 귀속 및 Cline/A급 정상 관찰 여부 판정, 필요한 실제 결함만 담당자 연계.
5. PR/CI/운영 증거/완료 원장 #6846 한 곳에 기록. 기존 #6737 및 중복 종료 #6847~6850 유지.
현재 원인 증거 확보 2/5, 운영 개선 완료 0/5. 이 문서는 계획 변경만이며 설치/실행 승인 아님. 신규 기능 개발 금지.
