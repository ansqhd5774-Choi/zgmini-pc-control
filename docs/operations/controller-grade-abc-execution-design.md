# Controller A/B/C 실행 권한 통합 설계

상태: IMPLEMENTATION_REQUIRED
기준일: 2026-12-01

## 목적

독립 Controller가 A급 조회만 수행하고 B/C급 작업을 일반 실행 경로 밖으로 밀어내는 구조를 개선한다. A/B/C는 실행 효과와 승인 강도를 나타내며, Runner resource(light/heavy)는 자원 스케줄링만 나타낸다. 두 분류를 혼합하지 않는다.

## 목표 동작

- A: 등록된 고정 조회·진단 작업. 기존 Owner 인증과 operation allowlist를 유지한다.
- B: 등록된 제한적 변경 작업. 공통 Controller가 처리하며 정확한 변경 대상·효과·source/manifest·사용자 또는 기존 승인 근거를 검증한다. 별도 유지보수 경로에만 가두지 않는다.
- C: 등록된 관리자·보안·시스템 변경 작업. Controller가 실행할 수 있는 등급으로 지원하되, 매 요청마다 Owner의 명시적이고 해당 효과에 한정된 승인 증거를 필수로 한다. 자동 승인·포괄 승인·다른 요청에서의 승인 승계는 금지한다.

## 필수 실행 계약

1. config/operations.json의 각 operation은 grade와 resource를 독립적으로 선언한다.
2. 실행기는 A/B/C 모두를 동일한 요청 접수·원장·결과 회수 경로로 처리한다. 등급별로 중복된 전체 실행 파이프라인을 만들지 않는다.
3. 요청은 operation 이름과 스키마에 선언된 제한된 인자만 받는다. 임의 shell, CMD, PowerShell, SQL, URL, 경로, 코드 문자열은 실행 입력으로 받지 않는다.
4. B/C 변경 작업은 operation별 고정 adapter와 명시적 효과 선언을 사용한다. mutationsEnabled 같은 전역 boolean 하나로 A/B/C 전체를 켜거나 끄지 않는다.
5. C 승인 증거는 Owner 계정, 고유 requestId, operation, 대상, 변경 효과, source/manifest fingerprint, 만료/단회 사용을 서로 결합한다. 승인되지 않은 인자 변경·대상 변경·재사용은 거부한다.
6. C 작업은 사전 상태 스냅샷, 해당 자원 범위의 lease/CAS, 백업 또는 복구 방법, 변경 후 readback을 요구한다. 이 검증은 해당 작업 효과에만 적용하고 무관한 Runner·Core·다른 PC의 유휴 상태를 전역 선행조건으로 확대하지 않는다.
7. Controller가 직접 수행할 수 없는 OS 대화형 관리자 동의, 자격 증명 입력, 물리적 확인은 자동으로 우회하지 않는다. 이 경우 정확한 단계에서 사용자 직접 조작을 요청하고, 완료 후 Controller가 검증을 이어간다.
8. 같은 requestId의 재실행은 금지한다. 결과 불명확 시 원장과 실제 효과를 먼저 조정하고, 성공/실패를 추측하지 않는다.
9. 등급을 올리는 것은 operation의 명시적 등록과 해당 adapter 테스트를 통해서만 가능하다. 요청 payload가 스스로 등급을 지정하거나 낮출 수 없다.
10. 기존 A급 동작, B급 승인/설치 계약, 백업·복구·보안 보호를 약화하지 않는다.

## 구현 순서

1. controller/entry.mjs의 PUBLIC A-only 분기와 validateRequest/executeJob 경계를 추적한다.
2. config/operations.json 스키마 및 테스트에서 등급별 효과 분류를 정의한다. 현재 A operation은 전부 A로 유지한다.
3. 공통 Controller에 B/C 승인 판정 인터페이스를 추가한다. 기존 B manifest 검증·CAS·단회 Claim을 재사용하고 중복 승인기를 만들지 않는다.
4. B/C operation adapter 등록 형식을 추가하되, 미등록 operation은 계속 거부한다.
5. C는 기본 비활성으로 두고, 테스트 fixture 전용 C operation으로 승인 누락·대상 불일치·만료·중복·복구 실패 분기를 검증한다.
6. 실제 업무 C operation은 각 작업의 정확한 Owner 승인 후 개별 등록한다. C 전체 자동 실행 목록을 한 번에 활성화하지 않는다.
7. 기존 A 회귀, 기존 B 유지보수, C 테스트를 영향 범위에 따라 검증한다. 모든 PR에 CI 전체를 중복 실행하지 않는다.
8. PR 병합과 운영 Controller 적용을 구분해 보고한다. 소스 병합만으로 운영 Controller가 C 실행 가능해졌다고 주장하지 않는다.

## 금지하는 잘못된 단순화

- mutationsEnabled=true로 전역 변경 허용
- A 작업을 B/C로 승격하거나 A의 읽기 전용 계약을 변경
- C 작업에 임의 명령 실행 기능 부여
- C 승인 없이 Owner 계정명만으로 고위험 변경 실행
- 모든 B/C 작업에 전체 시스템 idle·모든 Runner 정상·전역 복구 완료를 요구
- 격리 PC 또는 유료 Runner/서비스 추가
- 문서 수정만으로 기능 구현·운영 활성화 완료 처리

## 완료 판정

- A/B/C가 동일한 공통 실행 진입점과 결과 회수 경로를 사용한다.
- B/C는 정확한 승인 및 operation별 효과 계약이 없으면 실행되지 않는다.
- C 테스트가 승인 누락·범위 불일치·재실행·복구 실패를 검증한다.
- 기존 A 및 B 동작의 회귀가 없다.
- 실제 운영 Controller 적용 전까지 상태는 SOURCE_READY 또는 MERGED_NOT_INSTALLED로 구분한다.


## 2026-12-01 후속 작업 기록 — #5075

- #5072 A/B/C 소스 구현과 Main 반영 확인. 기존 설계와 실제 구현을 구분한다.
- #5075 원본 댓글 재조회: `Independent Controller A — BLOCKED`, `executionRoute=INDEPENDENT_WATCHDOG; issue=5075`만 존재. 구체적 code 미공개.
- 저장소에서 `independent-job-5075` 검색 결과 없음. 운영 로컬 receipt의 실제 내용은 미확보.
- 상태: AUTOMATION_BLOCKED (운영 receipt 회수 단계). 차단 원인 미확정. 원본 Claim 및 결과 보존, 재실행 금지.
- 다음: 기존 승인된 읽기 경로로 해당 receipt의 status/code만 회수하고 실제 차단 조건에 한해 수정 여부 판단.
- 유료 플러그인·격리 PC·신규 Runner·신규 승인 Gate 사용 없음. 이번 차수 운영 변경 및 CI 실행 없음.

### #5087 진단 회신 개선
- 기존 회신에서 code 누락 확인. 고정 공개 허용 코드만 출력하고 기타 값은 RESULT_REDACTED 처리.
- 기존 terminal receipt의 진단 회신을 효과 재실행 없이 보완하는 소스 및 테스트 커밋: 27dadd1d537211cd7e1d19ef77d1807a481f3ea8, ec6f551a77bc9091134e34831b29c92ca6125155.
- PR #5087 OPEN. CI, 병합, 운영 설치, #5075 실제 원인 회수 미확인. 기존 open issue에 대한 poll 경로만 적용.

- #5087 CI 3/3 PASS (46562741461, 46562741466, 46562741477), Main squash 30f570478f24d62f68249411832f4de2012c66c6. SOURCE_MERGED_NOT_INSTALLED. 운영 preimage와 정확한 갱신 경로 확인 필요; #5075 재실행 없음.

- 설치 경로 정정: #5072 승인 b70a400a-0d50-4fb9-9ec1-f01b6e00406a.json은 16개 운영 모듈 및 29개 소스 검증 파일이며 UPGRADE_16_TO_16_WRITER_A 사용. 기존 설치기 재사용 가능. 현재 운영 preimage 미회수, 기존 소비된 승인 재사용 금지. 운영 적용 미완료.

- 독립 A급 writer-bundle-refresh-preimage-readonly 조회 요청 https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5091 생성. 기존 관측 manifest pin 04b9657c... 사용(현재 일치 여부 미확인). remote refresh binding은 순수 검증이며 실제 apply 연결 미확인. 운영 변경 없음; 응답 확인 후 갱신 경로 결정.
