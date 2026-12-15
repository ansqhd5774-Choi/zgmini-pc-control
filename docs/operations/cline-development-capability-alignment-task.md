# Cline 개발 요청·실행 능력 정합화 — 전체 작업지시문

## 1. 목적과 승인 범위

저장소: `ansqhd5774-Choi/zgmini-pc-control`
작업 브랜치: `codex/cline-development-capability-alignment`
작업 이슈: [#7080](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7080)
원격 작업지시문: [브랜치 내 정본](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/codex/cline-development-capability-alignment/docs/operations/cline-development-capability-alignment-task.md)
분석 기준 Main: `aa528b2440799e4022fba36a5fcbbbf46c421036`

GPT의 주의력이나 지침 암기에 의존하지 않고, 실제 지원하지 않는 개발 작업이 Cline 제안 생성 경로로 접수되어 대기·실패·재요청을 반복하는 문제를 개선한다. 기존 요청·실행·결과 반환 경로를 재사용하고 최소 변경으로 구현한다. 본 문서 등록은 구현·운영 실행 완료가 아니다. 지금 수행한 범위는 이슈·브랜치·작업지시문 생성이며 아래 구현은 후속 담당자의 작업 범위다.

필수 결과:
- 요청 생성 측과 실행 측이 동일한 실제 기능·제한 정보를 사용한다.
- 제안 생성 성공과 파일 적용·시험·업무 완료를 명확히 구분한다.
- 작은 수정에 파일 전체 재출력을 요구하는 낭비를 줄인다.
- 안전과 무관한 형식 제약 및 SDK 응답 형태의 과도한 가정을 개선한다.
- 원래 오류·중간 결과를 보존해 원인 재조사와 동일 효과 재실행을 줄인다.

## 2. 확인된 사실과 확정하지 않은 사항

현재 관련 핵심 파일 6개는 분석 당시 Main과 운영 설치본 바이트가 동일했다.

| 구분 | 실제 코드 및 의미 |
| --- | --- |
| 역할 | `cline-development-proposal`은 제안을 생성·검증·저장한다. 성공 결과는 `proposalOnly:true`이며 업무 구현·시험 완료가 아니다. |
| 파일 범위 | 계약상 최대 64파일. #7051의 한 파일 제한은 해당 명세 범위이며 시스템 전체가 한 파일만 지원한다는 뜻이 아니다. |
| 입력·출력 | prompt 전체 48KiB, SDK `maxTokensPerTurn:2048`, 전체 파일 교체문 반환. 다중 파일 계약과 실질 출력 능력이 불일치할 수 있다. |
| 반복·도구 | `maxIterations:1`, tools/modelTools 비활성화. 자율 탐색·수정·시험 반복 기능이 아니다. |
| 시간 | SDK API 180초, Host 195초. 유한 제한은 필요하나 모든 작업에 충분하다는 검증은 없다. |
| 응답 | SDK transcript를 user/assistant 정확히 두 메시지로 가정한다. 정상 SDK 응답을 거부할 가능성은 있으나 실제 발생 사례로 확정하지 않는다. |
| 브랜치 | `codex/`만 허용한다. main/master 직접 변경 금지와 일반 작업 브랜치 접두사 제한을 구분해야 한다. |
| 시험 | testProfile은 명세 검증에 사용되지만 그 자체로 실제 시험 실행을 증명하지 않는다. |

#7051은 Host 하위 오류가 원장에서 소실되어 당시 직접 원인은 미확정이다. 실행시간과 HTTP 200만으로 TIMEOUT이나 SDK 성공을 단정하지 않는다. 진단 누락은 #7073에서 수정, #7076/#7077로 Controller 운영 반영, #7079로 독립 Watchdog 참조 갱신을 완료했다. 이 유효 증거를 다시 개발·재검증할 과제로 만들지 않는다.

#7051의 실제 대상은 `codex/2258-reference-cycle-20261213`의 `tests/earnings-r5-reference-cycle-2258.test.mjs` 한 파일이다. `fix/earnings-score-history-20261211`의 새 구현 작업과 혼동하지 않는다.

## 3. 작업 경계와 재사용할 코드

우선 확인할 파일:
- `controller/cline-development-request-contract.mjs`
- `controller/cline-development-adapter.mjs`
- `controller/cline-development-patch-validator.mjs`
- `controller/cline-development-sdk.mjs`
- `controller/cline-development-host.mjs`
- `controller/cline-development-result-contract.mjs`
- `controller/cline-development-proposal-store.mjs`
- `controller/cline-development-private-delivery.mjs`
- `controller/cline-development-delivery-recovery.mjs`
- `controller/operations.mjs`의 해당 operation 분기
- 기존 요청 생성 경로 `tools/pc-job-request.mjs` 및 해당 개발 명세 생성 호출부
- `docs/operations/cline-development-execution-plan.md`

현재 필요한 구간만 확인한다. 최신 authoritative source, 실제 운영 source와 적용할 변경분을 구분한다. 무관한 파일·미커밋 변경은 보존한다.

#7057은 자동 감시·전달 무결성 조사, #7033은 WORKSPACE_FILES_UNEXPECTED 정리 호환성 문제다. 해당 담당자의 수정이나 과거 운영 검증을 중복 수행하지 않는다. 연계가 필요하면 변경 파일·기능 경계만 기록한다.

## 4. 구현 지시

### 4-1. 단일 기능·제한 정의와 요청 생성 연결

기존 계약 모듈을 정본으로 사용해 supported mode, 실제 입력/출력 한도, 파일 지원 범위, 반복·도구 지원, 시험 실행 지원 여부를 구조화한다. 기존 값과 분리된 숫자를 복사하지 않는다. 요청 생성 측과 실행 측이 같은 정의를 참조하도록 연결한다.

제안 생성 요청은 제안 생성으로 명시한다. 파일 적용·시험·PR까지 필요한 작업을 이 operation 하나가 끝낼 수 있다고 표시하지 않는다. 구현 완료가 목표라면 기존 검증된 개발 경로의 실제 지원 여부를 확인해 사용한다. 지원되지 않으면 부족한 기능을 구체적으로 반환하며 접수되지 않은 작업을 RUNNING으로 표시하지 않는다. 새 작업 분배기나 자연어 목표 심사기는 만들지 않는다.

제목·라벨·compact JSON·필수 필드 생성은 기존 요청 도구를 재사용한다. 입력 크기·파일 수 등 확정 가능한 조건은 기존 준비 단계에서 확인한다. 새 승인·전체 환경 건강 검사·추가 네트워크 점검을 선행조건으로 붙이지 않는다.

### 4-2. 부분 변경 출력과 기존 계약 호환

작은 코드 변경마다 원본 파일 전체를 출력하는 구조를 개선한다. 기존 exact source SHA·beforeSha256·허용 경로 검증을 유지하면서 정확한 원문 매칭 기반 부분 편집을 지원한다. 한 가지 최소 편집 형식을 선택하며 여러 패치 엔진을 만들지 않는다.

- 모델 출력은 데이터로만 파싱하고 명령으로 실행하지 않는다.
- 원문 매칭 0건/복수건, 겹치는 편집, 순서 모호성, 경로 이탈, 변경 전 해시 불일치를 구체적으로 거부한다.
- 합성된 최종 파일 바이트와 after 해시를 기존 검증·보관·전달 경로에 연결한다.
- 기존 V1 전체 교체 명세와 보관 proposal의 전달·재조회 호환성을 유지한다. 과거 원장 재작성·일괄 변환은 하지 않는다.
- JSON 출력 한도와 SDK 토큰 한도를 동일한 단위라고 간주하지 않는다. 임의 환산값으로 새 차단 기준을 만들지 않는다.

### 4-3. 과도한 형식 가정 개선

브랜치 검증은 안전한 작업 브랜치를 허용하도록 개선한다. main/master 직접 변경 금지, 잘못된 Git ref·경로 이탈·예약 이름 등 실제 보호는 유지한다. `fix/…` 등 정상 브랜치를 접두사만으로 거부하지 않는다.

SDK transcript는 실제 사용 중인 SDK 0.2.2의 반환 계약을 필요한 범위에서 확인한다. 메시지 수가 정확히 2개라는 가정보다 실제 요청·최종 응답 일치, 금지 도구 호출 부재, 상태·사용량·출력 타입 등 의미 있는 검증을 적용한다. 알 수 없는 응답을 무조건 성공시키거나 실제 도구 호출 증거를 무시하지 않는다.

### 4-4. 시간·반복·출력 제한의 조정 기준

제한값을 일괄 삭제하거나 무조건 늘리지 않는다. 우선 부분 출력으로 낭비를 줄이고 실제 지원 범위를 정합화한다. 관련 기존 측정치와 필요한 최소 대표 실행을 사용해 조정이 필요한 값만 변경한다. 유료 모델·추가 서비스·새 Runner는 도입하지 않는다.

1회 생성 및 도구 비활성화는 제안 생성이라는 현재 역할과 일치한다. 이를 유지하는 경우 자율 개발 완료를 약속하지 않는다. 다회 반복·도구 실행을 단순 설정 변경으로 켜지 않는다. 실제 코드 적용·시험이 필요하면 기존 격리 개발 경로와 연결하며 임의 원격 shell이나 운영 데이터 쓰기를 허용하는 방식으로 해결하지 않는다.

### 4-5. 결과·실패·재개 계약

제안 생성, 소스 적용, 시험, commit/PR, 운영 반영의 실제 수행 단계를 구분해 반환한다. 기존 `proposalOnly`와 소비자 호환성을 유지하며 testProfile을 시험 PASS로 해석하지 않는다. 실제 수행하지 않은 단계는 미실행으로 표시한다.

#7073의 Host 하위 code/stage/exitCode/terminationVerified/cleanupFailed/diagnosticComplete 전달을 유지한다. 새로운 실패 분기에도 구체적인 원인·실패 단계·누락 항목을 보존한다. 원인이 없으면 UNVERIFIED이며 추정 코드로 채우지 않는다.

결과 전달 실패는 보존된 proposal과 기존 private delivery/recovery를 통해 전달만 재개한다. 이미 생성한 제안을 다시 모델에 생성시키지 않는다. 범위 부족은 누락 경로와 지원하지 않는 기능을 표시해 다음 명세를 정확히 보정할 수 있게 한다. 이전 requestId의 명세를 바꾸거나 실패 요청을 자동 재실행하지 않는다. 같은 실패를 확인하기 위한 중복 원장·동일 효과 요청도 만들지 않는다.

## 5. 반드시 유지할 보호와 추가하지 않을 작업

유지: 격리 개발 작업공간, 인증, source pin·변경 전/후 해시, 경로 보호, 운영 상태 분리, 비공개 코드 전달, 중복 효과 방지, 유한 실행, 실제 결과 증거.

추가하지 않음: 자연어 목표 자동 재심사, AI 기반 파일 범위 완전성 보증, 전역 요청 분류기, 새 Controller/Runner/Workflow/예약, Owner 재승인 병목, 모든 작업의 사전 시간·토큰 예측, 무관한 전체 건강 검사, 기존 성공 사례 반복 재현, 일반화된 자율 실행 인프라.

과거 #7051 재실행, #2258 업무 기능 변경, 모델 교체, 권한 확대, 보호 해제, 무관한 SDK/의존성 일괄 갱신은 이 개선의 기본 범위에 포함하지 않는다. 실제 필요가 입증되면 그 영향 범위만 별도 명시한다.

## 6. 검증 경로

새 보호 체계를 만드는 시험이 아니라 실제 변경의 동작과 회귀만 검증한다.

1. 순수 계약·출력 처리:
   - 요청 생성과 실행이 동일 기능·제한 정의를 사용한다.
   - 큰 파일의 작은 부분 수정이 전체 파일 재출력 없이 정확한 AFTER를 만든다.
   - 매칭 없음/중복/겹침/해시 불일치/경로 이탈은 구체적 실패이며 쓰기 0이다.
   - 기존 V1 전체 교체와 저장 proposal을 계속 읽고 전달할 수 있다.
   - 안전한 fix 브랜치는 허용, 보호 브랜치·잘못된 ref는 거부한다.
   - 정상 SDK text 응답의 허용 범위를 검증하고 실제 도구 호출/타입 불명/요청 불일치는 거부한다.
2. 흐름과 결과:
   - proposal 성공만으로 실제 시험·업무 완료를 주장하지 않는다.
   - 지원되지 않는 실행 목표와 확정 가능한 크기 초과를 준비 단계에서 구체적으로 알린다.
   - 전달만 재개할 때 모델 호출 증가·중복 생성·중복 효과가 없다.
   - Host 하위 오류 보존 회귀를 유지한다.
3. 기존 회귀:
   - 변경된 모듈의 관련 `tests/controller-cline-development-*.test.mjs`를 실행한다.
   - 필요한 전체 Cline 회귀는 운영 Node `E:/ZGmini/runtime/node.exe`로 `--test`를 실행한다. 기존 235개 PASS는 같은 source 증거로 재사용하며 변경 영향만 재검증한다.
   - 기존 Writer preimage 명세의 `PREIMAGE_STAGE_MANIFEST_SCOPE_STOP`은 이번 변경으로 발생한 오류와 분리한다. 검사를 낮춰 CI를 통과시키지 않는다.
4. 실제 실행 및 운영:
   - 변경 코드의 CI와 운영 설치본 반영을 구분한다. 현재 설치본과 Main 전체 파일이 다르면 기존 선택 overlay 갱신을 재사용하며 무관한 변경을 덮어쓰지 않는다.
   - 필요한 경우 기존 B 설치 명세와 독립 Watchdog runtime pin 갱신을 함께 마무리한다. 새 승인 절차를 만들지 않는다.
   - 실제 모델 호출이 필요한 검증은 구현·오프라인 시험 후 대표 격리 작업 1건으로 수행한다. #7051 재실행이나 운영 업무 데이터 변경은 사용하지 않는다. 호출이 미실행이면 실제 모델 왕복은 미검증으로 보고한다.
   - 실행 결과·편집 AFTER·실제 시험 결과·비공개 전달 readback 중 해당 구현 범위의 증거를 확인한다. 제안 생성 전용 범위를 구현·배포 완료로 과장하지 않는다.

## 7. 종결·인계 기준

구현 완료 조건:
- 동일 기능 정의가 기존 요청 생성과 실행에 실제 연결됨.
- 부분 편집과 기존 전체 교체의 호환성이 시험됨.
- 브랜치·SDK 응답 형식 제약이 의미 있는 검증으로 개선됨.
- 단계별 실제 결과와 구체적인 실패 원인을 회수할 수 있음.
- 관련 회귀와 필요한 CI 확인, PR 검토·Main 반영 여부를 정확히 기록함.

운영 완료 조건:
- 운영에 영향을 주는 변경은 기존 경로로 설치하고 실제 사용 버전·결과 회수를 확인함.
- 대표 실제 모델 실행이 필요한 변경은 해당 실행 증거를 확보함. 미확인 시 운영 완료로 종결하지 않음.
- 지침에 정확한 호출 경로, 지원/미지원 범위, 결과 해석, 마지막 완료점과 다음 실행 명령을 기록함.
- 사용자 보고는 원인·핵심 변경·검증·미완료 범위·직접 증거 링크만 짧게 작성함.

기존 성공을 취소하거나 비차단 고도화를 새 종결 조건으로 추가하지 않는다. 불확실한 성능 향상률·절대 재발 없음은 약속하지 않는다. 범위 밖 문제는 NON_BLOCKING/DEFERRED로 기록하고 본 작업을 계속한다.

다음 실행: 이 브랜치의 현재 Main 대비 diff와 본 문서를 확인한 뒤, `cline-development-request-contract.mjs`와 기존 요청 생성 호출부부터 단일 기능 정의를 연결한다. 이슈·브랜치 등록만으로 코드 구현을 시작했다고 보고하지 않는다.


## 2026-12-15 — 현재 구현 상태 및 최신 운영 잔여분

본 작업지시문의 4-1~4-5 소스 구현과 Main CI는 완료됐다. 정본 진행·운영 원장은 [cline-development-execution-plan.md](cline-development-execution-plan.md)의 “2026-12-15 — #7080 최신 구현·운영 현황 및 잔여 작업” 절이다.

- 기능 구현/호환 회귀: Main 반영 및 완료. Main 기준 capability·V2 부분편집/V1 호환·fix 브랜치·SDK transcript 검증·proposal-only 결과 단계는 유지.
- 실제 Ollama 정상 제안 왕복/private readback: #7526 PASS. 사용자 승인 proposal 테스트 변경은 zgmini PR #2310으로 Main 반영, Main Node CI 6,989 PASS / 0 FAIL.
- SDK 내부 170초 deadline + Agent.abort + 10초 settle grace 개선: Controller PR #7610 merge `44ed3826ebda21d4e0998ac1bf847d48f3ca422a`; exact merge commit 연관 9개 Workflow 성공, Cline suite 274 / 272 PASS / 0 FAIL / 2 SKIP.
- 마지막 관측 Controller 설치 SHA `2be76cef5a08720a6cc38e674a5ecdc0df8ed97f`는 #7535 / Run `49471076235`에서 2026-12-15 05:27 UTC에 확인된 값이다. 당시 보호 상태 불변·workflow 정상·read-only PASS였지만 이 설치본의 SDK에는 새 abort 구현이 없다. 현재 preimage는 설치 직전 다시 읽어야 한다.
- 운영 완료 잔여: 현재 설치 preimage 기반 3파일 최소 overlay → 정확한 B manifest/선택 source pin/PR CI → 단회 B 설치 → 독립 postcheck → 실PC SDK abort 실제 동작 검증. 이 절차 외에 정상 Ollama 왕복이나 업무 proposal을 반복하지 않는다.


## 2026-12-16 KST — 최종 완료 상태

개발·운영 적용 DONE. #7618 B SUCCEEDED, #7619/#7620 postcheck PASS, actual Controller `bf85f35fa76b058d800231666ef71f74defa2289`. 기존 3파일 잔여 계획은 5파일 overlay로 정정 후 완료. 실제 production SDK timeout 종료는 UNVERIFIED 시운전 관찰 항목으로 보존하며 인위적 재실행하지 않는다. 정상 proposal #7526의 actual Controller는 `97cf5872b1149c5077f0c5e1d76a61c2bacde021`이며 최종 설치본의 실추론 증거로 소급하지 않는다. 상세 완료·운영 인계는 [실행계획 원장](cline-development-execution-plan.md)의 최종 절 참조.
