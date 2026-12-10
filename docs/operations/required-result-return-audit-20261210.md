# 필수 결과 반환 계약 점검 — 2026-12-10

## 범위와 판정

기준 Main `18b7346bf`의 실제 전체 SHA는 이 PR의 base 및 재현 증거를 참조한다. 사용자 → GPT → GitHub → PC와 역방향 결과 전달 중 공통 PC Job, 독립 A/B, Maintenance, 연구 비공개 전달, 대용량 보고, 자동 종결의 생성·축약·전송·소비 경로를 점검했다. 모든 과거 사건/개별 operation의 실PC 재실행을 전수 수행한 결과는 아니다. PDF 설명서는 실행 계약 대신 사용하지 않았다.

실자료 1건과 공통 함수의 순수 재현을 사용했다. 공급자 호출, 설치, DB 수정, 요청 재실행은 0건이다. 이 문서는 점검 결과이며 아래 결함의 코드·운영 수정을 완료했다는 증거가 아니다. 비밀정보·원자료의 보호와 후속 업무 증거의 누락을 구분한다.

## 확인된 문제 8개

| ID | 발생 지점 / 원인 | 실제 영향 / 근거 | 조치 범위 |
| --- | --- | --- | --- |
| F01 | `controller/common.mjs:publicPcReportProjection`가 일반 공개 보고에서 실제 code와 result 전체를 제거 | **현재 원격 검증 BLOCKER**. #6549는 PC 원장에 scoped 5개 파일의 상태·해시 및 Native AFTER 증거가 있으나 공개 JSON은 PASS + SUMMARY_ONLY뿐. 코드도 `WRITER_APPROVED_PREIMAGE_READONLY` → `PUBLIC_RESULT_CODE_REDACTED` | 승인된 상대 경로·파일 상태·필요 해시·source 및 preview 판정을 operation별 필수 반환 계약으로 연결. Config 원문·절대 경로를 무차별 전송하지 않음 |
| F02 | `executeIndependentJob`가 일반 독립 A의 result를 반환하지 않음. 이후 `projectIndependentDiagnostic`는 고정 operation 집합만 지원 | **설계상 반환 누락 재현**. 유효한 A report의 result.files를 넣어도 executor 반환에는 result가 없음. Writer 고정 관측/연구/Native 전용 우회 외의 A 결과는 일반챗이 상세 판단하기 어려움 | A operation의 실제 필수 결과와 전달 위치를 공통 실행 결과에 연결. 임의 명령·무제한 raw payload 개방은 하지 않음 |
| F03 | `projectSourcePreflightReport`가 큰 파일 목록/prior를 hash와 개수로 축약 | **조건부 원격 검증 BLOCKER**. `fullInventoryTransferVerified:false`, `originalStored:PC_REQUEST_LEDGER`; 개별 목록을 회수할 원격 위치/페이지 계약이 이 함수에는 없음 | 기존 전달 경로의 분할/인증 전달로 목록 회수 보장. 요약 hash는 개별 파일 hash 목록을 대체하지 않음. 파일을 다시 읽거나 작업을 재실행하는 방식으로 해결하지 않음 |
| F04 | `controller/upload.mjs`의 최종 성공 출력은 SUMMARY_ONLY여도 `REPORT_UPLOADED`, resultFiles:2 | **완료 의미 불일치**. bytes 업로드 성공이지 다음 단계의 필수 증거 수신 성공이 아님. 댓글에는 SUMMARY_ONLY 경고가 있고 자동 종결기는 거부하므로 해당 보호는 정상 | 전송 성공·반환 완전성·업무 완료를 별도 표시. 실행 PASS를 실패로 바꾸거나 설치 Gate를 추가하지 않음 |
| F05 | `projectIndependentMaintenanceDiagnostics`가 최근 B 개선에서 code/단계/import만 보존 | **요약 누락 / 기존 상세 결과로 대체 가능**. writerManifestSha256, writerSourceSha, candidate source, 파일 수가 입력에 있어도 B 요약 projector에서 제거됨. Maintenance 상세 JSON/TXT에는 성공 식별값 검증·반환 경로가 있음 | B 요약에서 검증된 설치 식별값을 직접 제공하거나 검증된 상세 결과로 즉시 연결. 링크가 유효하면 전체 업무 BLOCKER로 확대하지 않음 |
| F06 | 같은 B projector가 `idleObservation`, `writerTiming`, 보호 상태·전달 상태를 전달하지 않음 | **대기/복구 진단 누락 / 상세 결과 대체 경로 있음**. Receiver 상세 댓글에는 idle/timing projector가 있으나 독립 요약에는 없음. 무변경 미검증과 실제 drift, 실행 대기와 전달 대기를 혼동할 수 있음 | 기존 고정 관측 계약을 재사용해 필수 상태를 보존하고 원래 UNKNOWN을 임의 PASS로 바꾸지 않음 |
| F07 | `independentPublicReceipt`의 status 집합에 FAILED·RECOVERY_REQUIRED가 없음 | **상태 의미 손실 재현**. 두 상태를 입력하면 제목이 UNKNOWN으로 바뀜. Maintenance는 FAILED를 실제로 생성하고 복구 코드를 별도로 보존함 | 원래 실행 상태와 복구 필요를 표현. 미확정 상태를 성공으로 바꾸거나 과거 영수증의 의미를 덮어쓰지 않음 |
| F08 | 일반 A/C의 공개 코드 집합 및 일반 PC 공개 변환에 코드별 숨김이 남음 | **잔여 반환 제약**. #6546은 Writer/Native/Maintenance 코드 가족을 개선했으나 모든 operation의 진단 반환을 통합하지 않음. 알 수 없는 code를 단순 정규식으로 모두 공개하면 자유 텍스트/인증정보를 code로 넣은 경우까지 노출 가능 | 설치된 코드가 정의한 오류 식별자와 비민감 structured 진단을 생성·전달 계약에 묶음. raw error 문자열 전체 공개와 구분 |

F01과 F08은 공통 공개 정책을 공유하지만, 전자는 업무 값/해시의 소실, 후자는 실패 원인의 소실이라는 서로 다른 반환 요건이다. F05/F06은 #6546 수정의 남은 범위다. 이 목록의 모든 항목을 현재 진행 중인 모든 업무의 BLOCKER로 취급하지 않는다.

## 현재 정상으로 확인한 경로 / 무분별하게 삭제하면 안 되는 조건

- 고정 Writer A 및 19모듈 refresh A 관측은 `validWriterObservation` / `validWriterBundleRefreshObservation`에서 파일 상태·해시·manifest digest를 검증하고 `formatWriterReceipt` 등으로 반환한다. **모든 해시가 비공개인 것은 아니다.** 고정 scope와 임의 scoped A는 서로 다른 계약이다.
- 연구 결과는 `resultSha256`, source SHA, 비공개 `repository/path/blobSha` 전달 계약이 존재한다. 공개 요약에 분석 원문이 없다는 이유만으로 반환 기능 부재로 단정하지 않는다. privateDelivery PENDING은 전달 미완료이고 계산 실패가 아니다. 이번 점검에서는 비공개 저장소 내용을 열거나 새 연구를 실행하지 않았다.
- 연구 checks의 32개 제한은 요청 검사도 같은 상한을 사용한다. `slice(0,32)`만 보고 실제 허용된 검사 결과가 임의 소실된다고 판정하지 않는다.
- JSON/TXT 원격 바이트 readback, 정확한 댓글 확인, 자동 종결기의 SUMMARY_ONLY 거부는 정상 보호다. F04를 고친다는 이유로 이 검사를 제거하지 않는다.
- Native source summary는 selected/active/completed의 검증된 source/manifest/run 식별값을 반환한다. 선택 버전과 현재 실행 버전 차이, ABSENT 파일의 null hash, 미확인 OS 종료 시각은 은폐 결함으로 취급하지 않는다.
- BEFORE/Config/Task의 상세 값이 PC에서 fresh CAS에 직접 쓰이고 원격 후속 입력이 아닌 경우, 검증된 대조 결과와 식별자가 충분할 수 있다. 모든 업무에 모든 원장 hash·원문을 강제 공개하지 않는다.

## 필수 반환의 공통 기준

1. 실행에 필요한 필드와 **다음 소비자가 필요한 필드**를 구분하고 생성자·수신자·의미·형식·대조 대상을 함께 정의한다.
2. PC 내부 대조로 끝나는 값은 대조 상태/증거 식별자를 반환한다. GPT의 후속 명세 작성에 필요한 파일 hash는 값 자체 또는 기존 인증 경로의 읽을 수 있는 위치를 반환한다. 'PC에 저장됨'만으로 원격 전달 완료라고 하지 않는다.
3. 필수 반환 누락은 **결과 전달 미완료**로 기록한다. 실행 성공, 보호 상태, 데이터 계산 결과는 원래 의미대로 보존한다. 읽기 조회·설치 효과를 새로 실행하거나 일반 작업 시작을 막는 새 전역 Gate를 만들지 않는다.
4. 대용량이면 기존 통신의 분할/재개를 사용하고 원본 digest·페이지 수·누락 수·전체 회수 여부를 구분한다. 요약만 전송했으면 전체 검증 완료라고 하지 않는다.
5. 과거 유효 원장/영수증에서 전달만 보완한다. 같은 requestId의 효과 재실행, 잠금 해제, 무조건 재설치는 하지 않는다.
6. 수정 완료는 생성 → 저장 → 변환 → GitHub → GPT 소비 단계의 실제 왕복 증거로 판정한다. 소스 테스트 통과는 운영 반영과 다르다.

## 우선순위 / 다음 실행

1. F01: #6549의 기존 원장에서 필요한 Native AFTER 해시를 포함한 안전한 구조화 결과 회수를 먼저 복구. 기존 A를 다시 실행하지 않음.
2. F02/F03/F04: 공통 반환 계약과 전송 완전성을 연결. 새 operation마다 별도 Controller를 등록하는 방식 지양.
3. F05/F06/F07/F08: 기존 B·A/C structured 진단과 상태의 공통 보존. 링크로 대체 가능한 항목은 본 작업과 병행.

## 직접 증거

- [#6549 공개 결과](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6549#issuecomment-7569457859): PASS, PUBLIC_RESULT_CODE_REDACTED, SUMMARY_ONLY.
- `results/48431760125-1-seat-2.json`: PC 원장과 공개 결과를 대조한 정확한 요청 `pc-2168-native-after-20261210-01`.
- [#6545 개선 후 실제 B 진단](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6545#issuecomment-7569218838): code/단계/import 회수는 복구됐으나 모든 hash/모든 operation 반환 개선의 증거가 아님.
- `results/required-result-return-audit-20261210.json`: 원문·인증정보·실제 해시 값 없이 필드 존재/제거와 순수 함수 재현 결과만 기록.
