# 2026-12-17 실패 반환 감사 재현·재개 도구

기존 `gh` 인증을 재사용하는 읽기 전용 조사 도구다. 결과 캐시는 `%TEMP%/zgmini-failure-return-audit-20261217`에 저장한다. 원문 API 캐시·댓글·로그를 Git에 추가하지 않는다. 기준시각은 최초 `cutoff.json` 생성 시 고정되고 기존 페이지는 재사용한다. 새 시각의 조사는 별도 디렉터리·기준시각을 사용해야 하며 기존 감사 증거를 덮어쓰지 않는다.

저장소 루트에서 Node로 다음 순서로 실행한다. 이미 완료된 증거가 있으면 다시 실행하지 않고 아래 산출물을 읽는다.

1. `collect-audit.mjs`: 두 저장소 Issue·PR·댓글, 실패·취소 등 Actions 종결 상태의 전수 목록. 성공/neutral도 이전 실패 attempt 발견을 위해 조회한다. 최신 skipped 전체는 실패로 간주하지 않으며 별도 전수 목록을 주장하지 않는다. 필터 최대 개수를 넘지 않도록 날짜 구간을 나눈다. 수집 예외·건수 불일치는 `progress.json`에 기록한다. 호출 예산 도달은 완료가 아니며 캐시에서 재개한다.
2. `reconcile-gaps.mjs`: 목록 건수 불일치 구간을 다른 페이지 크기로 대조한다. count 변동과 실제 누락을 구분한다.
3. `collect-attempts.mjs`: 재실행된 Run의 이전 attempt를 별도로 조회한다.
4. `collect-failure-logs.mjs`: 실패·취소 등 terminal Run/attempt의 로그를 읽는다. 기존 JSONL의 동일 Run/attempt는 재조회하지 않는다. enum·예외 class·미정의 symbol·archive hash만 보존한다. 원문 로그는 결과물에 저장하지 않는다. READ는 근본 원인 분석 완료가 아니다.
5. `scan-results.mjs`: 현재 checkout의 저장된 결과를 구조적으로 분류한다. UNKNOWN/INCOMPLETE와 취소·건너뜀을 운영 장애로 자동 승격하지 않는다.
6. `probe-diagnostics.mjs`: 임시 synthetic throw fixture와 #7928/#7930 보존 원본의 기술 필드만 확인한다. 과거 연구·PC 운영 작업은 실행하지 않는다. 이 실제 보존 파일이 없어졌다면 기존 `diagnostic-probe.json` 증거를 재사용한다.
7. `build-artifacts.mjs`: 원문을 제외한 전수 index gzip·JSONL 원장·scope/hash를 결과 디렉터리에 만든다. 이 감사의 소스 기준은 고정 커밋이며 새 소스에 그대로 재사용하지 않는다.

`run-inventory.jsonl.gz`, `issue-pr-inventory.jsonl.gz`는 표준 gzip으로 압축한 UTF-8 JSONL이다. 일반 gzip 라이브러리로 해제하여 한 줄당 한 기록을 읽는다. `scope.json`에 파일별 SHA-256·건수가 있다. 수집 결과에 없는 로그와 소실된 원인은 UNVERIFIED로 보존하며 원래 실행을 재시도하지 않는다. 이 도구들은 Controller/Watchdog/Receiver 설치 모듈이 아니고 운영 실행 경로를 변경하지 않는다.
