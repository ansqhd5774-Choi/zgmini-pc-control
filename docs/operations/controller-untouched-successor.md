# Controller 무변경 실패 후 동일 효과 이어받기 (#6881)

이미 인증된 별도 Owner 설치 요청이 동일 baseline·target·Manifest를 가리키는 경우, 최초 요청의 검증된 무변경 validation 실패를 기존 Receiver에서 이어받는다. 원본 요청을 재실행하거나 승인 명세를 변경하지 않는다. 별도 승인·Workflow·사용자 수동 실행은 추가하지 않는다.

## 허용 범위

- 원본 Owner Issue의 작성자 숫자 ID, 제목·라벨·본문 digest와 보존 Receiver ledger/승인 package를 대조한다.
- 원본 updater ledger의 `BLOCKED / PREVALIDATION_UNTOUCHED_VERIFIED` 및 Receiver와 updater의 동일한 고정 오류 코드, `failureOperation=validate`, `mutationStarted=false`, `affectedScope=REQUEST_ONLY`, 원래 baseline·target·fingerprint·Issue를 모두 확인한다.
- 현재 설치 baseline 일치, 민감 경로 clean, 설치 lease 없음, backup/stage/snapshot/이전 host/보호 snapshot/backlog 없음이 실제 읽기에서 확인돼야 한다. `false`와 `UNVERIFIED`는 다르다.
- 정상 updater의 명세·실행 계보·CAS·잠금·백업·Runner 재연결·사후검사는 그대로 수행한다. 성공·진행 중·불확실·변경 시작·복구 보류는 이어받을 수 없다.

## 기록 및 경합

원본 `effect-<key>.json`, Receiver/updater ledger 및 승인 package를 보존한다. 부모 requestId별 `effect-<key>-successor-<parent digest>.json`을 `wx`로 단 한 번 생성한다. 두 새 요청이 경합해도 한 자식만 소유하며, 성공한 자식 뒤에 다른 요청이 설치를 반복할 수 없다. 다시 무변경 실패한 경우에만 다음 인증된 Owner 요청이 동일 방식으로 다음 자식이 될 수 있다. 손상·기록 누락·경합은 권한을 부여하지 않는다.

결과 JSON/TXT/댓글의 `CONTINUATION_OF`, 원본 Issue 번호 및 continuation 증거 SHA256로 소비자가 이력을 확인한다. 같은 요청의 후속 poll은 결과 전달만 재개한다.

## 이번 적용

원본 #6879, 이미 등록된 후속 요청 #6880, 승인 #6878을 재사용한다. #6881은 결함 처리 원장이며 실행 요청이 아니다. 소스 구현·CI와 운영 반영·실제 설치 성공은 구분한다. 실제 결과 확보 전에는 이 문서를 설치 완료 증거로 사용하지 않는다.
오류 이름별 새 허용목록을 만들지 않는다. 현재 clean/CAS/무변경 증거 확인 뒤에도 기존 updater의 전체 validate를 다시 거치므로, 해소되지 않은 정책은 변경 전에 그대로 중단한다. #6880의 Cline 신규 B급 operation 정책 거부는 #6568 범위이며 이 개선이 해당 권한을 부여하지 않는다.

## 2026-12-12 실제 승인 경로 검증

PR #6882·#6885 구현과 Receiver 85b641b 운영 반영을 확인했다. Windows 유지보수 회귀는 417/417 PASS다. 기존 #6880이 #6879의 동일 승인 효과를 이어받아 실제 validate까지 진행했으며 원본 4개 기록의 해시가 보존됐다. #6880의 최종 결과는 CONTROLLER_NEW_OPERATION_NOT_READONLY_A / PREVALIDATION_UNTOUCHED_VERIFIED이며 설치 성공이 아니다. Cline 신규 B급 operation 정책은 #6568에서 처리한다. 추가 설치 요청을 만들거나 정책을 우회하지 않는다. Watchdog는 코드·19모듈을 보존하고 실제 Receiver manifest 연결만 갱신한다. [최종 운영 증거·원장](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6881)을 따른다.
