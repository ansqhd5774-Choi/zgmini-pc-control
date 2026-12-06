# Native Core 소스 식별과 원격 결과 회수

## 공통 계약

`controller/core-native-readonly.mjs`는 보호 manifest, 안정 진입점, Task, 실행 pin과 PID/생성 시각을 검증한다. `controller/core-source-context.mjs`는 이 검증 결과를 기존 검사기에 연결한다. Legacy는 기존 `config.source` 기준을 유지한다. Native 선택 포인터와 진행 중 실행의 source가 달라도 실행 pin이 검증되면 정상 전환이다.

요청의 `sourceSha`는 기능 저장소의 승인 입력, `actualExecutionSha`는 Controller 설치본, Native `selected/active/completed.sourceSha`는 실제 Core 버전이다. 서로 다른 역할의 SHA를 동일해야 하는 값으로 비교하지 않는다. Korea/CNN과 Writer A의 논리적 checkout은 Legacy 범위를 유지한다.

## 15개 기능의 적용 범위

| 기능 | 적용 |
|---|---|
| core-runtime-source-readonly | Native manifest·Task·실행 pin 검증, Legacy 유지 |
| core-status | 공통 Native 선택·실행·완료 요약과 JSON/TXT 반환 |
| core-completed-lineage-readonly | Core 전용 완료 기록의 source·cycle·run·PID·시각 대조 |
| pc-source-preflight | 기존 정적 검사와 인증된 Native Runtime 결과를 구분 |
| pc-source-origin-readonly | 인증된 Native 버전 인벤토리 포함 |
| process-inventory-readonly | 프로세스 현황과 Native 인증을 구분, dataRoot 없는 호출 유지 |
| core-conflict-proof | 기존 격리 잠금 시험 유지. 실제 Runtime 인증으로 보고하지 않음 |
| 물가 Core 잠금 관측 | 공통 Runtime 조회 재사용 |
| 물가 Core 소유자 검사 | Native manifest·Task·PID pin 사용, Legacy Event129 경로 유지 |
| 공유 자원 해제 검사 | Legacy 설정 외 Native 선택 source·manifest·activation 변화도 검사 |
| 자산 R10 원본 검사 | 인증된 Native 버전의 실제 파일 바이트 검사 |
| 경제 발표 일정 Runtime | 인증된 Native 버전 디렉터리와 관련 파일 해시 포함 |
| D05 종합 계보 | 실행 또는 인증된 완료 source로 기록 집계 |
| 미국 Breadth R2 | idle에서는 완료 source를 사용, 새 선택 포인터와 과거 기록을 혼동하지 않음 |
| Writer A 원본 검사 | 논리적 Legacy 관측 유지. 실제 Native 설치 전 원본은 기존 Native B가 검증 |

`lineageVerified`는 업무 데이터 전체 정상과 다르다. `allBusinessDataVerified:false`와 PARTIAL을 숨기지 않는다. 최종 결과 작성 시각은 OS 프로세스 종료 시각이 아니며 후자가 미수집이면 null/false로 남긴다.

## 일반챗 실행 경로

기존 `pc-independent-job` Issue를 `pc-independent` 라벨과 **동시에** 생성한다. 승인된 기존 `ZGMINI_PC_JOB_V1` 요청의 `operation:"core-status"`를 사용한다. Watchdog가 설치된 Controller Engine을 직접 실행하고 원본 요청 식별값에 연결된 결과를 반환한다. 별도 Actions 실행, 새 Runner, Core 시작·전환·복원은 필요하지 않다.

실제 성공한 #6067의 본문은 다음과 같다. 새 업무에서는 requestId/chatId를 고유하게 만들며 아래 완료 요청을 재제출하지 않는다. sourceSha는 해당 업무의 유효한 승인 입력을 사용한다.

```json
{"schema":"ZGMINI_PC_JOB_V1","requestId":"pc-5900-native-source-remote-final-20261206-01","chatId":"chat-5900-native-source-final-20261206","operation":"core-status","sourceRepository":"ansqhd5774-Choi/zgmini","sourceBranch":"main","sourceSha":"5b63c7aea5f18bb7c972957356cf3161cda61901"}
```

영수증은 `executionRoute:INDEPENDENT_WATCHDOG`, 실제 Controller SHA, 원본 requestId와 Native source 역할을 대조한다. 결과의 JSON/TXT 두 링크는 원격 바이트 readback까지 확인한다. `run-90<issue>-1-seat-X`는 독립 결과의 논리 식별자이며 Actions Run으로 해석하지 않는다. 결과 전달 실패는 저장된 원본 결과의 전달만 재개하고 PC 효과를 재실행하지 않는다.

## 유지보수 장애와 API 낭비 방지

완료된 독립 요청은 목록의 Owner·라벨·상태·본문 digest와 기존 단회 영수증이 모두 동일한 경우에만 상세 GET을 생략한다. 신규·변경·대기 요청은 실제 상세 조회와 인증을 유지한다. 이 최적화는 실행 권한 확장이 아니다.

drain에서 정확한 UUID 형식의 `supervisor.dead-...` 보관 디렉터리는 활성 lease와 구분한다. 알 수 없는 lease나 경로 alias는 기존 보호를 유지한다. 정상 상태 관찰은 15초 간격이며 기존 관찰 상한은 유지한다.

설치 전환 이전 `INTAKE_PAUSED/waitForDrain` 실패는 `tools/controller-preswitch-reconcile.mjs --prepare <requestId>`의 실제 결과로 정확한 CAS 명세를 만든 뒤 기존 인증 환경에서 `--execute <requestId>`를 한 번 실행한다. 현재 설치본·운영자 계보·원본 원장·죽은 소유자·미전환 stage·보호 상태와 정확한 승인 명세를 검증한다. 접수/대기 원장만 복원하고 원본 잠금은 바이트 보존 보관한다. 과거 실패 원장을 PASS로 바꾸거나 원본 설치를 재실행하지 않는다. 전환 후 장애나 임의 잠금 제거에는 적용하지 않는다.

소스 병합, 설치, 실PC 검사, 일반챗 요청과 결과 회수는 각각 기록한다. 최신 설치 및 실제 회수 증거는 #5900 원장과 연결된 결과 파일을 따른다.

## 2026-12-06 실제 적용 및 회수

- Controller #6063: `801fdd5c223855b8866f18e113edb4c3d43c9b06`, `APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`. 자동 사후 검사 #6065 / Run 47604687796에서 Native 선택·실행·완료가 VERIFIED였다.
- Receiver: `166b93e983d47fd8f3266b2a6bb4ea61ce43a7b3`, Windows origin 검증 PASS.
- Watchdog: `8666635950d8df0c3b7a7e07527c38e18eeb5d05`, 19개 모듈 기존 CAS 갱신, `INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED/HEALTHY_AFTER_RELEASE` PASS.
- 일반챗 동일 독립 요청 [#6067](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6067): `INDEPENDENT_WATCHDOG`, 실제 실행 Controller SHA 일치, Native 선택·실행·완료 VERIFIED. [JSON](../../results/906067-1-seat-1.json) / [TXT](../../results/906067-1-seat-1.txt) 두 파일의 원격 바이트와 요청 식별값을 대조했다.
- [집계 증거](../../results/native-core-source-compatibility-5900-20261206.json)는 직접 관측 6개와 독립 원격 결과를 구분한다. 15개 기능을 각각 원격 재실행했다고 주장하지 않는다. 업무 데이터 PARTIAL과 프로세스 종료 시각 미수집은 별도 한계로 유지한다.
