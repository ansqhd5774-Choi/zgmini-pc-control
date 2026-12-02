# Writer B 원격 설치 경로와 지원 범위

2026-12-03 Main 소스 확인 기준이다. 소스의 지원 범위와 현재 운영 설치본의 지원 여부·실행 결과는 구분한다.

## 경로별 지원 범위

| 경로 | 확인된 구현 | 판정 |
| --- | --- | --- |
| 독립 Writer A 관측 | `pc-independent-cas-readonly`의 `writer-install-preimage-readonly` | 읽기 전용 preimage 관측이며 B 설치·실행 권한이나 지원 증거가 아니다. |
| 독립 Controller B | `pc-controller-update`, `pc-r6-host-register`, `pc-theme-nine-r54-sixfile-install`, `pc-source-bundle-register` | 등록된 작업만 처리한다. 특정 테마 설치 지원을 일반 Writer B 설치 지원으로 확대하지 않는다. |
| 기존 Writer B 설치 | `pc-writer-source-install` / `pc-writer-b-install` / `pc-writer-b-source-once.yml` | 기존 자체 Windows Runner 기반의 별도 설치 경로다. 독립 Watchdog 실행으로 표시하지 않는다. |
| 독립 Controller를 통한 일반 Writer B 설치 | 독립 B 라우터에 `pc-writer-source-install` 미등록 | 문서만 빠진 것이 아니라 해당 연결 구현이 없다. A/B/C 정책 활성화만으로 사용 가능하다고 판정하지 않는다. |

구현 근거: [독립 라우터·B 실행기](../../tools/independent-cas-watchdog-runtime.mjs), [Writer B Workflow](../../.github/workflows/pc-writer-b-source-once.yml), [Writer A 계약](independent-writer-preimage.md).

## 일반 ChatGPT의 실행 판단

1. 현재 연결 도구에서 Issue 생성·조회·라벨 동시 지정·결과 회수가 가능한지 필요한 기능만 확인한다. Windows 직접 세션이나 CLI가 없다는 이유만으로 일반 ChatGPT 전체가 설치 불가능하다고 결론내리지 않는다.
2. 기존 Writer B 경로를 쓸 때는 Workflow가 참조하는 실제 manifest 검증기와 해당 작업의 정확한 본문·소스·효과 명세를 재사용한다. 새 범용 JSON이나 임의 명령을 만들어 제출하지 않는다. 기존 요청·Claim·영수증을 먼저 확인한다.
3. 이 Workflow는 `issues.opened`만 감시하며 생성 이벤트에 `pc-writer-b-install` 라벨이 있어야 한다. 새 요청이 필요한 경우 제목·완성된 본문·필수 라벨을 한 번의 생성에 포함한다. 생성 후 라벨 추가, 닫기/재열기, 같은 효과의 새 요청으로 실행을 보장하려 하지 않는다. 도구가 이를 지원하지 않으면 해당 접수 기능의 `AUTOMATION_BLOCKED`로 한정한다.
4. 기존 경로의 저장소 공개 상태·호출자 인증·자원 잠금·실행 명세·무결성·단회 실행 조건은 실제 코드대로 확인한다. 일반 A/B 작업에 별도 Owner 재승인을 추가하지 않는다. 조건 미충족을 우회하거나 설치 성공으로 보고하지 않는다.
5. 요청 접수, Actions 실행, 운영 설치, 결과 영수증을 분리한다. 결과 불명에는 원본 요청/Run/원장을 조회하며 재전송하지 않는다. 현재 설치 가능 여부는 이번 문서의 정적 확인만으로 PASS 처리하지 않는다.

독립 Controller 경로만 필요한 작업에서 일반 Writer B 연결 부재는 **그 경로의 기능 누락**이다. 기존 Writer B 경로가 실제 사용 가능하면 전체 개발·운영의 BLOCKER로 확대하지 않는다. 도구 기능 부족과 운영 실행 실패도 구분한다.

## 독립 Writer B 연결을 구현하는 경우

기존 Writer B 명세 검증·설치 실행기·결과 회수를 재사용하여 독립 수신 계약과 실행 어댑터에 연결한다. 기존 경로와 효과 키·자원 잠금을 공유해 이중 설치를 막고, 어댑터 의존성을 설치 번들·무결성 검증에 포함한다. 소스/회귀 검사와 운영 설치·실제 독립 영수증을 각각 확인한 뒤 지원 표를 갱신한다. 이것은 현재 미구현 범위의 설명이며, 이 문서 갱신은 어댑터 구현·설치 완료 증거가 아니다.
