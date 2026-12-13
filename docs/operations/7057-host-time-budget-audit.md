# #7057 시간 예산 병목 감사
실제 실행 SHA 46b587b82e0473b8a9fbde3b794d8c3cb4fbb561 및 cc7bba988ee6a2c6b727567805de1ae9dcea2390의 controller/cline-development-host.mjs 동일 blob 41fd9681bdb2e4520d38557bfc68fba146b6fc2d. TIMEOUT_MS=195000, CLOSE_GRACE_MS=5000. TIMEOUT은 kill 요청 후 close 확인 시 FAILED/TIMEOUT, close 미확인 시 STATE_UNKNOWN. Controller는 세부 원인을 일반 오류로 축약.
실측 operation 전체 199.124초 및 197.297초, 종료 확인 true. 시간 초과 유력하나 Host 자체 소요 시간 및 실제 원인 코드 부재로 확정 불가.
cc7bba...의 controller/cline-development-child.mjs는 pinned SDK 실행을 await. controller/cline-development-sdk.mjs는 maxIterations=1, maxTokensPerTurn=2048, apiTimeoutMs=180000. Host와 API 설정 차이 15초. API 제한이 실제 SDK에서 적용되는지, 초기화/추론/종료 소요는 미검증. 시간 제한 증액 금지(근거 확보 전).
개선 검증: 안전한 원인 코드 및 단계별 elapsedMs 전달, 기존 타이머 주입 테스트로 TIMEOUT/close/STATE_UNKNOWN/cleanup/nonzero 구분, SDK API 제한 실제 동작 및 시간 예산 확인. 원본 stdout/stderr/프롬프트 공개 금지. #6846 담당 경계 확인 후 공통 개선 경로 결정. 개별 이슈 직접 수정 및 재실행 금지.
기존 진행률 0% 유지(조사 부분 수행). 운영 변경 없음.