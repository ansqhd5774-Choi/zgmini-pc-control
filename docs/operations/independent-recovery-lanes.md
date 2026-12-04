# 개발·운영·복구 경로 분리

## 수신기 자체 갱신의 프로세스 생존

수신기는 설치된 자신의 바이트가 바뀌면 무결성 검사에 따라 종료한다. 따라서 갱신기는 숨김·분리 프로세스로 시작하고, 요청 처리기는 기존 영구 설치 원장으로 결과를 관찰한다. 수신기 종료/Watchdog 전환으로 갱신기까지 종료되지 않아야 한다. 새 요청으로 같은 설치 효과를 반복하지 않는다.

이미 `STAGED`에서 기존 갱신기가 사라진 경우, 인증된 운영 실행 환경에서 `node tools/install-recovery-lane.mjs --resume-activation SOURCE_SHA`로 **누락된 활성화만** 재개할 수 있다. Main 명세, 기존 설치 원장/백업, 설치된 소스·유지보수·보호 상태, 죽은 원래 갱신기, 기존 Watchdog의 실제 신원을 모두 대조한다. 새 설치나 잠금 강제 해제가 아니며, 활성 효과·바이트 불일치에는 중단한다. 이후 독립 수신기가 원래 요청의 완료 상태를 재조정하고 회신한다. 이 절차를 일반챗의 수동 실행 선행조건으로 확대하지 않는다.

## 원칙

개발/CI는 PC 설치 잠금·복구 영수증·Windows 세션을 선행조건으로 요구하지 않는다.
일반 운영은 기존 자원별 잠금과 실행 원장을 유지한다. 복구 요청은 독립 Watchdog의
별도 Node 프로세스 수신기로 처리하며 Controller/Receiver의 실행·설치 버전과 설치 잠금을 수신 조건으로 쓰지 않는다.
일반 폴링의 동기 I/O가 복구 수신기와 heartbeat를 멈추지 않게 IPC로 소유자를 인증한다.
Watchdog·Guardian·PC·GitHub 자체의 가용성을 영구 보장한다는 의미는 아니다.

## 독립 복구 요청

저장소 `ansqhd5774-Choi/zgmini-pc-control`, 라벨 `pc-maintenance`.
제목은 실제 복구 `pc-independent-controller-recovery`, 조회 `pc-controller-recovery-inspect`.
본문은 아래 JSON만 사용하며 requestId는 새 UUID다. 기존 진행 요청/원장을 먼저 조회한다.

```json
{
  "schema": "ZGMINI_PC_MAINTENANCE_REQUEST_V1",
  "requestId": "pc-새 UUID",
  "chatId": "chat-recovery-work",
  "operation": "controller-installed-recovery",
  "controlRepository": "ansqhd5774-Choi/zgmini-pc-control",
  "targetControllerSha": "원본 설치의 목표 SHA",
  "approvalManifestSha256": "Main의 원본 installed.json 바이트 SHA256",
  "originalRequestId": "pc-update-원본 UUID"
}
```

조회 제목은 operation도 `controller-recovery-inspect`로 바꾼다.
일반 ChatGPT는 기존 Issue 도구로 요청하고 같은 Issue의 최종 영수증을 회수한다.
접수/RUNNING과 성공은 구분한다. 추가 Owner 승인·Runner·예약·임의 명령을 요구하지 않는다.

## 실행·중복·복구

기존 V2 명세와 네 실행 소스 해시를 재사용한다. 사건 번호를 코드에 추가하지 않는다.
독립 수신기가 Main의 소스를 별도 작업 폴더에 확보하고 원본 계보·백업·보호 상태·7 CAS를 검사한다.
효과 직전 Issue 본문과 명세 해시를 재조회하고 기존 Receiver와 동일한 원본 효과 키를 원자 확보한다.
정상 설치 파일이 검증됐는데 Supervisor만 종료됐다면 종료된 소유자와 모든 자식 PID를 확인한 뒤
기존 Supervisor 잠금을 보관하고 원래 실행 파일을 재연결한다. 프로세스 강제 종료는 하지 않는다.
기존 reconcile-installed가 최종 Windows 운영자·source·실제 상태/CAS를 다시 검증하여
설치 잠금 전체를 보관한다. 원본 ledger와 사후검사 UNKNOWN, DB·Writer·Task는 보존한다.

실행 중단/timeout이면 효과를 재호출하지 않는다. 완료 기록·보관 바이트·원본 CAS로 결과를 재조정한다.
GitHub 업로드 실패는 PC의 영구 영수증을 재전송한다. 실행 자체를 반복하지 않는다.
증거 불일치와 실제 활성 소유자는 해당 효과만 중단한다. 개발·CI와 독립 진단을 전체 차단하지 않는다.

## 복구 경로 자체 갱신

`tools/install-recovery-lane.mjs <sourceSha>`는 인증된 Windows 운영자에서 Main의
`approvals/recovery-lanes/<sourceSha>.json`을 검증하는 기존 Watchdog 범위의 B bootstrap이다.
Controller 설치 잠금을 획득/삭제하지 않는다. 기존 잠금이 있으면 정확한 원본/marker/ledger 해시와
소유자 종료를 검증한다. 별도 갱신 claim, 백업, 파일/ACL CAS, 보호 상태, 기존 Guardian rotation을 사용한다.
Controller·Receiver·Startup·Core Task를 변경하지 않는다.
최초 기존 Watchdog 전환은 검증된 Guardian rotation을 재사용하며, 이후 갱신은 진행 중인
일반 요청을 비운 뒤 종료 코드 10의 협력적 교체를 사용해 정상 갱신을 재시작 실패로 누적하지 않는다. 새 Watchdog와 독립 수신 heartbeat를 확인한다.

설치 후 일반 ChatGPT도 제목 `pc-recovery-lane-update`, 라벨 `pc-maintenance`, 다음 본문으로
고정 bootstrap을 호출할 수 있다. 현재 Controller/Receiver의 갱신 기능을 경유하지 않는다.

```json
{
  "schema": "ZGMINI_RECOVERY_LANE_UPDATE_REQUEST_V1",
  "operation": "recovery-lane-update",
  "requestId": "pc-새 UUID",
  "controlRepository": "ansqhd5774-Choi/zgmini-pc-control",
  "sourceSha": "Main에 포함된 갱신 실행 소스 SHA",
  "manifestSha256": "해당 recovery-lanes 명세 바이트 SHA256"
}
```

이미 설치된 같은 source는 기존 완료 기록을 재사용한다. 다른 revision의 동시 갱신은 전용 claim으로 직렬화한다.
활성 복구 효과와 충돌하는 교체는 진행하지 않는다. 갱신 결과 불명은 자동 재실행/강제 잠금 해제가 아니다. 현재 소스·실제 활성 프로세스·보호 상태·Receiver manifest를
다시 확인해 이미 완료된 갱신만 별도 완료 기록으로 재조정하고, 종료된 해당 갱신 claim을 보관한다.

## 정상 운영의 버전 연결

Watchdog의 과거 Controller/Receiver 전체 manifest 핀을 새 버전의 영구 차단 조건으로 쓰지 않는다.
정확히 같은 manifest는 기존 핀을 재사용한다. 바뀐 Controller는 기존 불변 Main 명세·Git Tree/Blob
검증기를, Receiver는 해당 Main handoff 명세와 실제 7파일을 대조한다. 확인 결과는 SHA별 재사용한다.
인증·소스 무결성을 생략하지 않고 기존 실행기가 실행 직전 파일과 manifest를 다시 확인한다.
한 구성요소의 검증 실패가 다른 구성요소와 독립 복구 수신을 중지하지 않는다.

## 검증과 완료 기록

fixture의 Controller/Receiver 종료·기존 잠금·CAS 불일치·중복·중단·전송 실패를 검사한다.
운영 검증을 위해 정상 PC를 고장 내지 않는다. 실제 설치/원장/영수증과 fixture 결과를 구분한다.
운영 반영 및 실제 복구 결과는 이 문서의 소스 병합과 별도로 기록한다.

## 실제 운영 적용·성공 사례 — 2026-12-03

구현 [PR #5422](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5422),
실행 환경 보정 [PR #5424](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5424)을 Main에 반영했다.
현재 설치된 독립 복구 소스는 `487e54e4e7119cabf311a0adca2c12d3fea94fec`다.
[운영 증거 JSON](../../results/independent-recovery-lanes-20261203.json)을 우선 재사용한다.

| 검증 | 실제 결과 |
| --- | --- |
| 별도 B bootstrap | PASS / INDEPENDENT_RECOVERY_LANE_INSTALLED_AND_LISTENING. 기존 설치 잠금과 Receiver를 유지한 채 복구 프로세스 추가 |
| [#5427 독립 조회](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5427) | PASS / RECOVERY_LANE_READONLY_VERIFIED. Watchdog PAUSED·설치 잠금 존재 상태에서도 결과 자동 회신 |
| [#5429 실제 복구](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5429) | PASS / INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN. #5363 잠금 전체 보관, 원본 B 재실행 없음 |
| [#5431 보관 증거 재조회](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5431) | PASS / RECOVERY_LANE_EXISTING_ARCHIVE_RECONCILED. 복구 효과를 다시 실행하지 않음 |
| [#5432 기존 독립 A](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5432) | PASS / INDEPENDENT_WATCHDOG. 상세 코드는 기존 공개 정책에 따라 RESULT_REDACTED |
| [#5433 자체 갱신 요청](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5433) | PASS / RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED. 같은 버전의 설치 완료 기록을 재사용, 재설치 없음 |

모든 요청은 기존 GitHub 연결 도구의 Issue 생성으로 제출했고 PC 실행과 최종 댓글을 회수했다.
일반 ChatGPT가 Windows 운영자 세션에 직접 접속할 필요는 없다. 등록된 명세·계약 범위에 한정한다.
기존 Receiver는 `5bffa8a4…`, Controller는 `2c667d7a…`를 그대로 유지했다.
최종 Watchdog HEALTHY, 복구 수신 LISTENING, 기존 운영 Runner 6/6 online을 확인했다.

검사: 관련 로컬 162 PASS, 기능 PR 정확 HEAD CI 10 PASS, 환경 보정 PR CI 4 PASS.
Controller/Receiver 종료·중단·전송 실패는 fixture 검사이며 정상 PC를 고장 내서 검증하지 않았다.
같은 버전 재조회가 새로운 버전의 실제 재설치를 검증한 것은 아니다. 최초 B 설치와 #5363 실제 복구 증거를 구분한다.
원본 #5363 ledger와 역사 사후검사 UNKNOWN은 그대로다. 현재 설치 잠금 해제 사실과 혼동하지 않는다.

## Watchdog CAS 설치 지연 검증의 자동 회수 (소스 구현)

기존 `pc-watchdog-current-refresh` 원본 요청의 6필드 본문·Owner·두 라벨·manifest SHA를 그대로 사용한다. 새 복구 Issue, 새 Owner 승인, 새 Runner/Workflow, 임의 명령은 없다. 기존 독립 복구 수신기가 원본 `STATE_UNKNOWN / NEW_ORIGIN_VERIFIED / INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED`만 관측한다. 원래 journal·backup과 dead-owner nonce/생성 시각, 설치 목표 source, 실제 READY2 및 새 Watchdog를 확인한다. 다른 stage, 활성/미확인 소유자, 명시 PAUSE/DRAIN/GUARDIAN_STOP, 새 lease에는 기존 보호를 유지한다.

수신기는 준비가 확인될 때만 인증된 Main의 정확 revision을 고정 checkout하고, 원본 명세 SHA와 실행기 출처·원본 Issue 재조회를 확인한 뒤 기존 실행기의 `--reconcile-auto <원본 UUID> <원본 manifest SHA256>`만 호출한다. 기존 CLI의 CAS, ACL, Guardian, 19파일, 정책·외부 핀·보호 상태 검사를 그대로 유지한다. Writer config source만 달라졌다면 실제 원본 백업·FINALIZED 원장·성공 영수증·현재 HEAD로 유일하게 검증되는 후속 설치만 자동 선택한다. 다중 승계나 다른 설정 변화는 자동 허용하지 않는다. 확인 불명은 해당 최종 검증에 한정하며 120초 backoff를 둔다.

잠금은 원본 백업의 기존 archive에 단회 보관하고 원래 journal은 변경하지 않는다. archive 이후 중단은 post-release 검증부터 재개한다. 새 lease·명시 중지·journal 변화는 재검증한다. 완성 영수증은 fsync 및 no-replace link로 발행하며, 기존 `.reconciled.json`을 원본 요청에 묶어 재사용한다. stdout PASS만으로 완료하지 않는다. 결과 회신 실패는 저장 영수증만 다시 전달한다. 원본 UNKNOWN 이력은 유지하며 같은 Issue에 별도 WATCHDOG_RECONCILIATION 결과를 남긴다.

실제 배포 전에는 설치된 수신기가 이 자동 회수 계약을 지원한다고 간주하지 않는다. 기존 recovery-lane bootstrap의 현재 CAS journal lease 유형 지원은 별도 실제 검증 대상이다. 기존 수신기의 controller-installed-recovery 계약에 Watchdog UUID를 억지로 넣거나 보호를 끄지 않는다. 이 변경은 현재 운영 잠금을 임의 회수하는 명령이 아니다. 해당 경로의 Windows 통합/운영 검증 전까지 기존 인증된 수동 reconcile 계약도 유지한다.
