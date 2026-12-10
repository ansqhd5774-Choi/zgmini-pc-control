# #6705 Watchdog 설치 경합 재발 방지 — 작업 인계 및 완료 기준

## 범위 및 최종 목표
- 이슈 #6705, PR #6712, 브랜치 `fix/6705-watchdog-shared-transition-20261211`.
- #6700/#6702에서 확인된 동일 Watchdog 설치 자원(INSTALL.json, runner-watchdog.mjs)의 동시 변경 경합과 잘못된 복원/결과 불명 분류를 방지한다.
- 동일 자원 변경 작업만 조정하고, 기존 승인·CAS·영수증·독립 실행 및 일반 읽기 전용 경로를 유지한다.
- 기존 요청 재실행, 임의 잠금 삭제, 전체 자동화 차단, 모니터링 신규 개발, API 최적화(#6678 별도 담당), 다른 업무 기능 변경은 범위 밖이다. 기존 설치 경로의 호환성 확인은 이번 변경으로 인한 장애 방지에 필요한 범위로만 제한한다.

## 실제 장애 및 완료된 선행 작업
- #6700 CAS 완료 2026-12-10 15:11:20 UTC 이후 #6702가 15:11:28 UTC INSTALLED_PREIMAGE / RECOVERY_INSTALL_PREIMAGE_DRIFT로 중단. 동일 승인 preimage를 공유했으며 실제 운영 Watchdog/worker/verifier 바이트 변경 없이 다른 CAS 작업이 INSTALL.json을 변경했다.
- #6696 종료: #6704 설치 및 #6672 자동 성공 영수증 회수, 실제 PC 15/15 PASS. 별도 복구 요청 재실행 없음.
- #6707: 파일별 자기 변경 추적, 교체 전 실패 시 복원 금지, 전체 예상 바이트 및 소유권 확인. CI 5/5, Main 병합 완료.
- #6709: 증거로 확인된 설치 전 실패만 BLOCKED 분류, 불확실한 경우 UNKNOWN 및 기존 영수증 보존. CI 5/5, Main 001beecc900da008c9655c984d2bc3a57f1a11e0 병합 완료. 두 PR의 실제 운영 반영은 별도 검증 필요.

## 현재 제출 코드
- 검증된 코드 head: `24882b54d0015ca267bc1641f885cf4ba91d680f`. #6712는 Draft.
- 변경 파일: tools/independent-cas-install.mjs, tests/independent-recovery-lane.test.mjs, tests/independent-cas-refresh-prewrite.test.mjs.
- CAS 설치기의 기존 recovery-lane-install/active 공유, Maintenance 잠금과 획득 순서 유지, 자기 소유권 확인, 성공/복원 영수증 보존.
- 준비된 소유자 디렉터리의 Windows 원자적 게시, CAS 전용 연결된 Maintenance 잠금, 원장 생성 전 중단의 명시적 회수, 잠금 해제 전 POSTCHECK.json, 완료/복구 증거에 기반한 잔존 실행권 회수.
- 신규 테스트 57개(Windows 전용 포함). 이 head의 GitHub CI 5/5 PASS: 48588979103, 48588979224, 48588979088, 48588979119, 48588979040. Independent CAS Source Tests Linux job 149303268801 / Windows job 149303268375 모두 success. 이번 인계 문서 커밋은 기능 변경 없음; 해당 CI는 위 코드 head에 대한 결과이다.
- 운영 배포/실제 PC 적용 미실행. 격리 소스 테스트 통과를 운영 성공으로 간주하지 않는다.

## 잔여 작업 및 종료 기준
1. 기존 독립 복구 갱신기와 CAS 갱신기의 공통 실행권 호환성을 확인하고, 소유자 기록 누락/중간 원장 손상 등 이번 변경의 안전한 종료·회수에 필요한 결함만 수정한다. 기존 승인된 resume/reconcile 및 원격 고정 소스 경로에서 경합/결과 전달을 확인한다. 구버전 경로가 새 실행권을 준수한다고 가정하지 않는다.
2. 경합 발생 시 실제 효과 이전에 명확한 원인을 반환하고, 관련 없는 작업을 차단하지 않는다. 명확한 증거가 없는 상태는 UNKNOWN 유지. 역사적 요청 재실행 또는 자동 승인 갱신 금지.
3. 최종 코드 head의 Linux/Windows CI 및 양방향 경합·중단·외부 소유권 보호 검증을 통과시킨다. #6390/#6678 작업과 운영 변경 충돌을 피하고, 정확한 승인 소스와 설치 전 해시를 기준으로 기존 배포 경로만 사용한다.
4. 운영 반영 후 읽기 전용 검증으로 Watchdog HEALTHY, recovery LISTENING, standby 2, CAS/복구 파일 무결성, 승인된 정책/기존 영수증 보존, 관련 잔존 실행권 부재를 확인한다. 정상 운영 PC에 고의 장애를 발생시키지 않는다.
5. 위 조건 충족과 실제 결과 원장 기록 이후 #6705를 종료한다. 조건 미충족 시 Draft 유지, 사실과 미검증 항목만 보고한다.

## 진행 판단
선행 소스 개선 완료, 공통 실행권 및 핵심 회수 구현 완료(호환성·예외 구간 최종 검증 미완료), 실제 배포 0%. 이번 인계는 문서/메타데이터 갱신만 수행하며 신규 기능·이슈·브랜치·운영 요청을 추가하지 않는다.

## 2026-12-11 KST — 최종 소스 검증 및 배포 전 인계

- 이전 문서의 57개 테스트/24882b5는 초기 체크포인트다. 현재 검증된 통합 코드 head `3d40144b6551d2942af4642241061c015c203a4b`: 107개 신규 테스트 선언, CI 5/5 PASS, Independent CAS Source Tests [48593751448](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/48593751448), Linux 149320498002 / Windows 149320498700 success. `33c766b2e534ca2fc48ef34be61a85ccaa0096bf`는 최신 main `e25a67da3d079eeeac4fc1f64f3e8e7a75cdcdc2`의 승인/결과 9개 경로만 통합했다. 위 검증된 기능 파일은 변경하지 않았다. 새 head CI는 별도 확인.
- #6718 기존 설치 결과 UNKNOWN / WATCHDOG_REFRESH_CHILD_EXITED_WITHOUT_JOURNAL. 기존 원장 및 결과를 유지하고 재실행 금지. [실제 PC 및 53개 승인 대조](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6705#issuecomment-7593204815): 2026-12-10T16:37:35.666Z 관측 시 대상 child EXITED/DEAD/exit 1, journal/backup 없음, 공유 active와 두 Maintenance lease 없음, 현재 manifest와 watchdog은 #6718 승인 preimage 일치. HEALTHY/LISTENING/READY2, CAS 19/19, recovery/verifier 일치. 현재 지속 효과 없음의 관측 증거이지 역사적 효과 부재나 종료 원인의 증명은 아님. 53개 기존 승인 중 현재 두 preimage 일치는 종료된 #6718만 해당. 배포 직전 재관측 필요.

### 기존 운영 경로를 통한 순차 배포 준비

1. #6678의 #6718 진단 및 후속 공유 파일 갱신과 겹치지 않도록 담당자와 조정한다. 일반 읽기/독립 업무는 차단하지 않는다. 원래 #6705/#6712 Draft hold를 유지하며 별도 소스 병합 승인 전에는 main 변경 금지. 소스 병합만으로 운영 설치나 완료 판정이 되지 않는다.
2. 승인된 병합 소스 SHA를 고정한다. 기존 `pc-independent-cas-refresh-preimage`의 `current-bundle-refresh-preimage-readonly` 결과로 최신 19개 preimage, manifest/watchdog, bundle manifest, ACL, 외부 runtime pin, 보호 상태를 확보한다. 실행 중인 공유 writer 및 공유 active/maintenance lease가 없음을 실제 PC에서 확인한다. 이전 관측을 새로운 승인으로 전용하지 않는다.
3. 신규 UUID와 해당 소스의 정확한 32-file closure로 새 CAS 승인만 생성한다. 기존 Receiver가 main approval byte pin, isolated target checkout, 32-file hash, validateRemoteRefreshApproval, staged manifest, origin 및 issue binding을 검증한 뒤 고정 --apply를 호출한다. 원본 #6718 요청/승인/ledger는 불변. CAS terminal SUCCEEDED/HEALTHY_AFTER_RELEASE, 새 공유 claim release, 실제 19/19, HEALTHY/READY2/LISTENING 및 기존 recovery module 무결성 확인 후에만 다음 단계.
4. CAS postimage의 새 INSTALL.json/watchdog와 기존 recovery worker/verifier 해시를 읽고 독립적으로 새 6-file Recovery approval을 구성한다. 기존 `pc-recovery-lane-update` 경로 사용. CAS와 Recovery 병행 금지. 과거 preReconcile 승인 또는 interruptedInstall lease 재사용 금지. 새 Recovery Worker의 LISTENING, 정확한 소스/manifest 및 세 runtime 파일, CAS bundle 19/19, standby 2, 공유 active/lease 부재, 보호 정책과 과거 영수증 보존 확인. 각 단계 UNKNOWN/BLOCKED는 원래 증거 보존, 무효과 임의 단정/재실행 금지.
5. 양쪽 설치 경로의 실제 검증 완료 뒤 #6705 종료. 별도 운영 장애 유발 테스트 없음. #6718의 정확한 종료 원인 수정은 #6678 담당이며 본 작업에서 별도 구현하지 않는다.

이 체크포인트는 문서/브랜치 통합만 수행한다. 신규 승인서 발행, main 병합, PC 변경 및 설치 요청은 하지 않았다.
