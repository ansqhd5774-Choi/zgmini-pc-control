# Writer 삽입 계약·운영 호환성 정본

## 같은 계약을 사용하는 실행 경로

검증의 정본은 `controller/preimage-manifest-contract.mjs`의 `validateInsertions`다. `controller/insert-only-patch.mjs`와 기존 `writer-b/insert-only-patch.mjs`는 그 **동일 함수**를 재사용한다. 독립 A의 기존 폐쇄 번들 경로 `tools/independent-writer/preimage-manifest-contract.mjs`는 정본의 바이트 동일 미러다. 별도 로직을 수정하지 않으며 CI가 바이트 불일치와 A/B 판정 불일치를 거부한다. 새 런타임 파일·Runner·예약을 추가하지 않는다.

## 의미와 안전 경계

삽입 문자열은 실제 LF로 끝나야 한다. 문자 두 개로 된 역슬래시+n은 LF가 아니다. 앵커에는 CR/LF/NUL이 없어야 한다. 정상 문자 r/n/0을 제어문자로 오인하지 않는다. 필드·개수·길이·전체 바이트·중복·허용 위치·파일 범위·원본/후보/결과 SHA·복구와 CAS는 유지한다.

실패 코드는 기존 `WRITER_B_INSERT_CONTRACT_STOP`을 유지하고 고정된 `WRITER_GUARD_CHECK`로 세부 원인을 반환한다. 원문 코드·앵커·원자료·인증정보를 공개하지 않는다. INSERT_OPERATION_SHAPE, INSERT_POSITION_UNSUPPORTED, INSERT_ANCHOR_RANGE, INSERT_ANCHOR_CONTROL_CHARACTER, INSERT_TEXT_RANGE, INSERT_TEXT_TERMINAL_LF, INSERT_TEXT_CONTROL_CHARACTER만 허용한다.

새 A의 Native AFTER 증거에 `insertionContractVersion=ZGMINI_WRITER_INSERTIONS_V1`을 기록한다. B는 명시된 미지원 버전을 효과 적용 전에 `WRITER_NATIVE_AFTER_CONTRACT_VERSION_STOP`으로 구분한다. 기존 유효한 버전 필드 없는 A 증거는 취소하거나 재검증을 강제하지 않는다. 이 계약은 해당 삽입 효과의 호환성 검사이며 무관한 개발·조회·다른 자원의 전역 Gate가 아니다.

## 운영 반영·검증 경로

1. 기존 focused regression에서 정본/독립 미러, A/B 동일 함수, 정상·비정상 명세와 실제 #6433 명세의 판정 일치를 확인한다.
2. Main 병합을 운영 반영으로 간주하지 않는다. `MAINTENANCE_INSTALL.json.sourceSha`가 B의 격리 소스 checkout을 고정하므로 실제 Receiver source를 대조한다.
3. 기존 `ZGMINI_MAINTENANCE_HANDOFF_V2`, SEVEN_TO_SEVEN, 협조 종료·백업·원래 Startup 출처 검증을 사용한다. 기존 7파일 구조를 유지한다. 살아 있는 수신기를 강제 종료하거나 잠금·원장을 삭제하지 않는다.
4. 갱신 후 실제 설치된 Receiver source로 같은 승인 scope/effect 바이트의 **읽기 전용** 검증·AFTER 해시를 확인한다. 원본 #6433이나 같은 효과를 자동 재실행하지 않는다.
5. Controller A가 아직 구버전이더라도 이미 유효한 A 결과는 재사용한다. 같은 계약 버전의 실제 명세 판정 일치를 확인하고, 새 버전 필드가 운영 A에 반영됐는지는 별도로 보고한다.

## 실제 장애 원인 (#6433)

운영 Receiver source `f1f18cda3828b06993e926c9e89890df239699de`의 scope 검증기는 잘못 이스케이프된 별도 구현이었다. 실제 LF를 문자 역슬래시+n과 비교하고 앵커의 정상 r/n/0도 거부했다. 같은 checkout의 B 효과 삽입 검증기는 정상 구현이어서 scope와 effect 판정이 갈렸다. #6431 A는 PASS였고 #6433 B의 scope 단계에서 중단됐다. 이는 Owner 승인·PC 성능·공급자 거부가 아니다.

기존 오류 결과의 UNVERIFIED는 변경 없음이나 설치 성공의 증거로 취급하지 않는다. 실제 설치 원장·선택값·결과 회수를 확인한다. 이번 개선의 코드·검사·운영 반영 결과는 별도 최신 증거로 기록한다.
