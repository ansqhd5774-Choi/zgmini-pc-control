# #6568 — 제한적 Cline 위임 및 혼합 실행 방침
2026-12-11 사용자 확정 · 적용 범위: #6568 전용 개발 작업

## 목표
Cline 사용률이 아니라 전체 개발 시간, 사용자 개입 및 재작업 비용을 줄인다. 기존 GPT–GitHub–PC 자동화와 무료 로컬 SDK/Ollama 연결 목표 및 기존 성공 증거를 유지한다.

## 역할 및 전환 기준
- ChatGPT: 실제 원인 분석, 작업 분해, 복합 설계, 완성 코드·시험 설계, 결과 판정.
- Cline: 단일 목적의 지정 파일 조회·검색·완성 코드 삽입·정확한 부분 편집·지정 시험 실행. 초기 권장 범위 1~2 파일/함수, 필요시 더 작게 분할. 이는 강제 한도나 신규 Gate가 아니다. 독립 검증 가능한 범위만 위임한다.
- 복합 모듈 연결, 인증·보안·복구 설계, 자율 전체 구현, 최종 완료 판단은 Cline에 위임하지 않는다. 직접 처리하는 편이 효율적이면 Cline을 생략한다.
- PowerShell: 격리 개발의 정확한 소스 반영 및 독립 시험. 기존 등록 자동 실행이 가능한 작업은 Controller 우선. 임의 원격 shell 허용목록 우회 금지.
- 기존 Controller/Watchdog/독립 유지보수기/GitHub: 각각 승인된 실행, 복구, 설치·갱신, 소스·원장·결과 회수 계약 재사용.
- 실제 diff, 해시, 문법, 관련 시험 및 실행 결과로 판단한다. Cline의 완료 주장 자체는 증거가 아니다. 문법·계약·범위 오류를 원인별로 처리하며 동일 조건의 반복 실패는 직접 구현으로 전환한다. 범위 외 변경은 보호·격리하고 정상본을 보존한다.
- 별도 작업 분류기·분배기·Controller·Runner·예약·유료 서비스는 추가하지 않는다. 복잡도 판단은 담당 ChatGPT가 한다. 기존 공통 지침과 권한 보호를 유지한다.

## 마지막 유효 완료점
R15 실패 및 복구: #6568 comment 7619244926. Operations SHA256 9D1870104C254DF97888EE1A6EADCEEF9F79906A07ED244B531CA102D9CC5884 복원, Windows 관련 회귀 23/23 PASS. 161개 기존 고유 성공 시험 유지(현재 전체 suite 재실행 아님). 실패 R15 모듈은 격리 증거로 보존, 배포 제외. 개발 통합 7단계 중 2/7 완료(28.6%); 이슈 본문의 원래 7개 실행 과제 완료율과 별개. 실제 운영 설치·신규 SDK 통합 추론 미완료.

## 다음 필수 실행
1. R16: 기존 Stage/Entry/Engine/Worker 인증 경계를 실제 SDK 호출과 연결한다. JSON·환경변수 자기 주장만으로 권한 인정 금지. 기존 dedicated Worker, pinned SDK 및 source-reader 재사용; 직접 Child 실행 거부 유지. 신규 모듈 문제로 무관 operation 로딩이 차단되지 않게 한다. 모의 승인/위조/변조/결과 실패·기존 회귀 검증.
2. Patch 비공개 저장·회수: 기존 zgmini-private-results의 인증된 전달 계약 재사용 검토(연구 실행기의 권한 제한 우회 금지). 정확한 request/source/hash, 원격 readback, 충돌 금지, 전달만 재개, 공개 결과 원문 제외. Cline 전용 전달 권한 및 실제 회수는 미검증.
3. 통합 검증 후 최신 main과 전용 브랜치 변경분을 정합화하고 기존 정책·Workflow·독립 유지보수 설치 경로 적용. 개발/CI/병합/설치/실제 실행 구분.
4. 기존 승인 범위의 실제 SDK/Ollama 자동 왕복 및 결과 회수 확인. 추론 종료·lease 해제 계약 확인. 자동 수신 미지원은 별도 기록.

개발 경로: %TEMP%\\ZGMINI-6568-CONTROLLER-DEV (현재 미커밋 작업 보호), 제품 개발 E:\\ZGmini\\VScode\\zgmini 별도. 이 문서 반영은 로컬 작업공간 동기화, 운영 소스 변경, 설치, 모델 호출 또는 구현 완료가 아니다. 기존 no-live-model 제한은 해당 개발 단계에 유지한다. 원래 7개 기술 선별 결정 유지.

## Development Host 실패 진단

DEV_HOST_EXECUTION_FAILED는 단독 원인이 아니다. 기존 결과의 stage=DEVELOPMENT_HOST와 cause.code/status/exitCode/signal/terminationVerified/cleanupFailed를 함께 읽는다. 원래 호스트 코드가 없으면 UNVERIFIED 및 diagnosticComplete=false다. stdout·stderr·stack·프로젝트 원문은 공개하지 않는다. 기존 공통 기술 결과 반환을 사용하며 모델·timeout·권한을 바꾸지 않는다.

#7051은 기존 호출부가 Host 하위 코드를 보존하지 않았다. 총 실행 시간이나 Ollama HTTP 200만으로 당시 TIMEOUT 또는 SDK 성공을 확정하지 않는다. 원본 요청을 다시 실행해 과거 원인을 복원했다고 보고하지 않는다. 당시 요청은 codex/2258-reference-cycle-20261213의 tests/earnings-r5-reference-cycle-2258.test.mjs 한 파일만 승인한 제안이며, 다른 브랜치의 새 구현 명세로 확대하지 않는다.