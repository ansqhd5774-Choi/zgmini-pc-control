# #8072 운영 설치 증거 연결 계약 R1
- Controller: 인증된 현행 설치 readback 및 host pin/파일 무결성, supervisor source 일치. controller-operating-audit-readonly의 boolean 및 고정 과거 postcheck만으로 SHA를 만들지 않는다. actualExecutionSha는 Controller 실행본이며 요청 sourceSha와 다르다.
- Writer A: independent-writer-preimage.md의 preimage/prepare는 설치 증거가 아니다. 실제 독립 설치 단위가 확인되지 않으면 UNKNOWN; 별도 설치가 없는 것이 인증되면 향후 N/A 계약 적용.
- Writer B: MAINTENANCE_INSTALL.json.sourceSha, 실제 Receiver checkout 및 인증된 설치 영수증의 일치 필요. 대상 기능 설치 SHA와 Receiver 실행기 SHA 구분.
- Core: core-status / pc-source-origin-readonly의 Native selected/active/completed를 구분. coreReleaseInstall 진입점과 selected release 별도. selected를 active로 추정하지 않는다.
- 이전 설치: 인증된 전환 원장과 현재 설치의 연속성 필요.
- 인증/회수: required-result-return-contract.md의 원본 요청 digest, 원장 source/operation/jobId, part 및 최종 SHA256 검증 재사용. 공개 댓글 단독 또는 임의 boolean 인증 금지.
- 현재 실제 운영 provider와 인증된 원장 접근 경로는 미확정. 운영 실행·권한 확대 없이 UNKNOWN 유지. #7057 인증 계약 및 #8053 인벤토리 범위 유지.
- 회귀시험: 기준 2371563845b50fe11f7ceaef0b89f01dcc4df99e, Node v22.16.0, 7/7 PASS, 105.562558ms, source/test blob 8937541bc4535be97674c9e9d16b4fbab690b943 / 1d47216a04198492fa2e0e44fc04d94b4eee787e 일치.
