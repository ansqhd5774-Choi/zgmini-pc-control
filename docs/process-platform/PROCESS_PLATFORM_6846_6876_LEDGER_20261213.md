# #6846 / #6876 공통 프로세스 후속 원장 — 2026-12-13

> 이 문서는 `codex/controller-ops-lessons-20261105`의 과거 계획·경과 보존 영역에 추가하는 후속 인덱스다. 이 브랜치의 오래된 계획을 현재 main 또는 운영 기준으로 승격하지 않는다. 실행 기준은 #6876과 전용 연구 브랜치의 실제 HEAD 및 별도 승인이다.

## 기준 브랜치·정합성

- 총괄 보존 브랜치: `codex/controller-ops-lessons-20261105`
- 조사 시점 main 대비: 257 commits ahead / 10,517 commits behind, `diverged`.
- 판정: 대규모 이력 차이가 있으므로 main 병합·리베이스·운영 배포 기준으로 사용하지 않는다. 이 브랜치에는 본 작업의 경과 링크/원장만 격리 보존한다.
- 후속 실행 이슈: [#6876](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876) (OPEN)
- 총괄 조사 이슈: [#6846](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6846) (CLOSED; 완료 상태 및 과거 원장 보존)
- 전용 연구 브랜치: `codex/6876-successor-contract-research-20261213`
- 연구 브랜치 기준 판별기 커밋: `6b2f364ef50a37da54eb38ac908ddf27b910690f`
- 후속 변경 1: `67387ee5ace00818461f774b1976b6193644d1f8` — 독립 Successor 계약 초안
- 후속 변경 2: `8458115faed465f7ff32d2d1b467203126958c14` — 비권한형 구조 검증 모듈
- 후속 변경 3: `7427ed1f88fb5b4a3328c8d594dca140452f6e29` — 27개 회귀시험 파일 추가.
- 후속 변경 4: `aa9de04dda2de30e77ba001171bf80b52b1d4e44` — Windows 격리 검증 패킷 추가.
- 후속 변경 5: `ec6eb646aded9be21e143b5e247064b53a4fcc1b`, `2070c258c10ec99fad66cfd85baca678bea2e87b`, `587b90547528599a887cb0778cccf843d5b623cf` — 비권한형 별도 effect-approval draft와 33개 시험, fixture 수정.
- 후속 변경 6: `d3f6c54f927766918b0ffc2f974a0f725e84ba9d`, `20e0a4ffd1f49949baf2e3c606a7668bed1d82fd` — 설계 문서와 Windows 검증 패킷.
- 후속 변경 7: `4d9919d2615f1dacabd08a00bc6007bf75af6126`, `c4de2ac4150bb688679eeef23f49ca4a22a21889` — 실제 W06 승인 precedent 기반 분리 아키텍처와 기존 초안 경계 보완.
- 현재 연구 브랜치 HEAD는 기준 판별기 대비 27 commits ahead / 0 behind (GitHub compare 재조회). 변경 파일 9개. 기존 모듈·시험 외에 effect approval draft, 33개 시험, 전용 Windows 패킷, 실제 W06 승인 precedent 문서를 추가했다. 27/27 및 33/33 기록은 로컬 Node 시험이라고 이전 보고됐으나 현재 회차에서 실행환경 로그를 직접 재수집하지 않았으므로 별도 운영 Windows 검증과 구분한다. Windows 패킷은 owner 실행 대기. Receiver/Admission의 기존 V3 manifest는 Archive runtime effect 승인이 아니므로 호환·재사용하지 않는다. 별도 Candidate-source PR, Effect-approval PR, 전용 Windows owner runner가 필요하다. Adapter·운영 적용은 미실행.

## 현재 단계 및 증거

| 단계 | 상태 | 근거/범위 |
|---|---|---|
| 장애 원인 및 범위 조사 | DONE | #6846 최신 정정 계획 R3-03 |
| 기존 Windows 통합 회귀 | DONE | 64/64 PASS, 격리·무운영 쓰기 |
| 기존 설치 계약 / Windows Adapter / Receiver / Probe 검토 | DONE | #6876 기록의 실제 소스 검토 |
| V3 사전 이미지 판별기 | DONE | `6b2f364`, 실제 Windows 8/8 PASS |
| 독립 Successor 계약 초안 | DRAFT | `67387ee`, 문서만 작성 |
| 구조 검증 모듈 | IMPLEMENTED / TESTED (projection only) | `8458115`, 27/27 PASS; `7427ed1` |
| 실제 Receiver V3 승인 스키마 호환 | BLOCKED / INCOMPATIBLE | 27번 시험에서 기존 V3 manifest 차단 확인; 승인 연동 금지 |
| Windows 전용 격리 검증 패킷 | READY / NOT RUN ON OWNER PC | `aa9de04`; 실행 결과 별도 회수 필요 |
| Archive 실행 후보 및 Native/Legacy 결속 | NOT STARTED |
| 기존 Windows Adapter 연결 | NOT STARTED |
| 독립 효과 승인 / before-after hash 승인 | NOT STARTED |
| 회귀·교체·복원 검증 | NOT STARTED |
| 운영 PC 사전검증·별도 승인 설치 | NOT STARTED |
| 자연 예약 실행·CNN/composite·역사 자료 보존 확인 | NOT STARTED |
| 완료 원장 및 관련 PR 정리 | NOT STARTED |

**산정:** 기존 검증 8/14단계 완료 = 57.14%. 후속 문서/모듈 작성은 9단계 진행 중인 작업이며 검증 완료 단계로 계산하지 않는다. 구현 여부와 검증 완료 여부를 분리한다.

## 다음 작업 순서

1. 기존 Receiver/Admission manifest의 정규 스키마를 기준으로 독립 effect approval 설계를 새로 수립한다. 현 연구 draft는 운영 Receiver에 직접 연결하지 않는다.
2. 작성한 27/27 구조 시험은 초안 판정만 검증한다. Windows 패킷 `tools/operator-packets/VERIFY_SUCCESSOR_CONTRACT_6876.ps1`을 운영자가 격리 임시 경로에서 실행하고 원본 출력·Node 버전·Blob 일치를 회수한다.
3. 정규 Receiver에서 별도 effect approval을 처리할 수 있는 안전한 경로가 있는지 source-only 설계·검증한다. 기존 V1–V3 승인 계약을 수정하거나 재사용하지 않는다.
4. Native/Legacy 동일 실행 결속은 실제 receipt schema에 근거해 설계한다. Legacy receipt가 없거나 미확정이면 UNKNOWN 유지.
5. 위 전제 통과 후 별도 연구 실행 후보와 Windows Adapter의 격리 통합시험을 진행한다. 기존 V1–V3, Task/VBS, Legacy, R38, 데이터/API/차트 보존.
6. 별도 독립 효과 승인 없이는 운영 설치하지 않는다. 최종 증거·잔여 단계·승인 상태를 #6876에 기록하고 PR/완료 원장을 정리한다.

## 불변 제약

- V3 pin-only 승인으로 실행 로직·효과를 승인한 것으로 취급하지 않는다.
- 기존 Legacy 기능, Task/VBS, V1–V3 승인, 원자료, DB 및 reader 보존.
- #2269 R38 독립 유지. 신규 provider 호출, 새 scheduler, 전역 lock/gate, DB schema/backfill 금지.
- 해시 고정, 승인 범위, 실제 운영 사전검증 및 별도 설치 승인 전 운영 파일 변경 금지.
- TinyFish 및 Browser Use 사용 금지.
- 과거 PASS는 새로운 실행 또는 운영 완료의 증거가 아니다.


## 최신 추가 — 독립 효과 승인 스키마 초안 (2026-12-13 KST)

- 새 research-only 모듈: `sidecar-b/research/successor-effect-approval-shape-6876.mjs`, Blob `2102aa1e3aa605c54c0ce64d807e014580ca5056`.
- 독립 스키마 설계: `ZGMINI_ARCHIVE_SUCCESSOR_EFFECT_REQUEST_DRAFT_6876_V1` 및 `ZGMINI_ARCHIVE_SUCCESSOR_EFFECT_DRAFT_6876_V1`. 기존 Sidecar B V3 요청/Manifest 스키마와 분리.
- Manifest 핵심 결속: 단일 Archive source 교체 목적, 대상 경로, 기존 V3 before/rollback pin, candidate commit/source hash, installed HEAD/config source, Task/Wrapper hash, 1회 실행, 최대 24시간 draft expiry, provider/DB/D1/Task 변경 금지.
- 생성 문서: `successor-effect-approval-shape-6876.md`, Blob `1430349f6bd7eb9d0d686632e6e26cd164d94a18`.
- 테스트: 33개 경계 사례, Blob `182b938140d76ff3273ade0f751c00cce781ad2c`. Node v22.16.0 격리 로컬 검증 33 pass / 0 fail. 검증한 효과는 구조/바이트 투영에 한정되며 positive outcome도 `effectAuthorized:false`.
- Windows 패킷: `VERIFY_SUCCESSOR_EFFECT_APPROVAL_DRAFT_6876.ps1`, Blob `73ba61fdf8003447c6ae42246a37b2ca563303fe`; Windows owner 실행 결과는 아직 없음.
- 기존 Receiver 경로에는 새 draft를 연결하지 않음. 기존 V3 workflow의 event/title/label/request schema 그대로는 수용 불가; 전용 독립 workflow·독립 승인 trust root·anti-replay·별도 receiver가 필요하다.
- **진행률 8/14 (57.14%) 유지.** 별도 승인 주체의 인증 키/자격, 승인 이벤트, anti-replay 저장소, Windows 실제 영수증 스키마와 Native/Legacy 증거가 정해지지 않았으므로 effect approval/Receiver integration/Adapter/운영 단계는 미착수.


## 최신 추가 — 기존 실제 승인 경로 선례 조사 (2026-12-13 KST)

- 실제 W06 전례 확인: [승인 PR #4289](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4289) merge `1c0e8b2e3b032548548b42df535dc060a40ff64c`, 승인 파일 `approvals/sidecar-b/w06-cnn-v2-to-v3-20261128.json`, Manifest SHA256 `1a3225c73c6cb474d215a570661ea132c6a05083fd64ae69548403c1672e09e9`, owner ID 327938088의 병합 후 동의 댓글 [#7227805440](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4289#issuecomment-7227805440).
- 별도 실행 소스 PR #4293 및 고정 Windows Owner runner `sidecar-b/public-v3-independent-owner-b-once.mjs` 실제 조회. Runner는 승인 PR #4289 merge와 별도 source PR #4293, 두 ancestry, exact manifest+comment, Windows owner/현재 CAS/lease/natural idle/backup/readback/rollback을 따로 검사한다.
- 실제 #4270에 이 정확 승인·runner 사용 완료, 1파일 V2→V3 pin 설치 및 이후 자연 예약 실행과 SQLite/D1/API read-only 일치까지 보고돼 있다: [#4270 최종 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4270#issuecomment-7228413877).
- 한정: 이 전례는 오직 W06의 `eb3c...`→`8944...` pin-only 변경이다. requestId, Manifest, PR pins, consent text, owner runner를 #6876 Archive runtime effect에 재사용/확장하면 안 된다.
- #6876 설계 문서 `archive-successor-approval-architecture-6876.md` 작성, Blob/파일 원격 확인. 핵심은 candidate-source PR과 effect-approval PR 분리; 후속 전용 runner가 두 immutable merge를 독립 검증.
- 신규 코드/승인/Workflow/Receiver/Windows 실행/운영 설치는 만들거나 수행하지 않음. 8/14 (57.14%) 유지.


## 최신 추가 — Native/Legacy 분기 정책 projection (2026-12-13 KST)

- 정책 모듈 `sidecar-b/research/archive-successor-action-policy-6876.mjs`, 원격 Blob `88cfd183a04f4429ea2b644d2865c16680c6f55f`; 테스트 `archive-successor-action-policy-6876.test.mjs`, Blob `ff1bc9162c5d0135b045e732620c54537092246a`.
- 테스트: Node v22.16.0 로컬 mirror 29/29 PASS, 0 fail. **로컬 mirror Git Blob SHA가 GitHub 원격 Blob과 일치하지 않아 원격 바이트 자체의 실행 PASS로 보고하지 않는다.** 정규 원격 바이트 Blob 확인 후 실행할 Windows packet `VERIFY_ARCHIVE_SUCCESSOR_ACTION_POLICY_6876.ps1` 추가; packet Blob `47b54fe23e9bdf042484651abb41c8d8b483ee43`, immutable input commit `390b1e9e721bcee48ecf53705095880e289c79e0`.
- Projection 규칙: Native same-invocation source/run/Cycle + Core release receipt + result lineage + required effects + consumer ownership 일치 시 중복 Archive 억제 후보; 명시적 Legacy invocation receipt가 있어야 Legacy Archive 보존 후보; Native/Legacy 증거 누락·충돌은 UNKNOWN; Core failed/partial/cancelled는 실패 전파 보존. 모든 positive outcome은 `effectAuthorized:false`.
- **중요 제한:** 이 모듈의 필드 구성은 normalized research projection이다. raw production receipt의 완전한 스키마로 검증된 것이 아니다. Legacy receipt schema는 미래에 필요한 proof contract이며 현재 현장 발급 영수증으로 확인되지 않았다. 원본 소유 저장소 commit을 이번 세션에서 다시 fetch하는 데 실패해 정확 raw adapter 구현 금지 유지.
- 설명 문서 `archive-successor-action-policy-6876.md`에 이 한계를 명시. Windows packet 실행 및 exact-blob PASS 대기.
- 운영 변경/Task/DB/Provider/설치 0. 전체 단계 완료율 **8/14 (57.14%) 유지**, 실행 정책·raw adapter·Windows 통합은 미완료.


## 최신 추가 — 실제 Core 영수증 스키마 재확보 및 판정기 정합화 (2026-12-13 KST)

- 실제 소유 저장소 `ansqhd5774-Choi/zgmini`에서 exact source를 재조회.
  - 현행 main `scripts/pc-writer/core-release-native.mjs` Blob `09347ac6e56a331a69e795b762b5620e1eb03683`: Legacy fallback은 고정 Legacy checkout HEAD를 확인한 뒤 `local-cycle.mjs --publish`를 spawnSync로 실행하고 결과 exit code를 반환한다. 별도 `ZGMINI_LEGACY_CORE_INVOCATION_V1` 발행 로직은 없음.
  - 후보 commit `8afa93f97078ca02da35358858a7298cbf5fd1be`의 source Blob `6818d035a51933607551da7498b4ce62e47cb3c5`, test Blob `742d43dbd8c7c1fc834da0d893a498c0d23a6fa3`. 이 후보는 main 대비 25 ahead / 8 behind, 3 files changed이며 미병합·미설치.
- 후보 Legacy receipt 정확 필드 확인: fixed parent/child PID·creation time, Legacy HEAD before/after, tracked worktree clean before/after, config byte SHA stable, fresh `local-cycle-last-run.json` completion SHA, same Core Cycle/source/status, Task Engine WMI origin, `coreEntrypointSha256` 및 3개 proof-file hashes. receipt는 고정 `local-core-release-last-run.json`의 `legacyInvocation`에 기록. fixed writer는 single-link/path identity, O_EXCL temp, fsync, atomic rename, exact readback 및 rollback가 아닌 write verification을 수행.
- 기존 #6876 통합 Windows 실측 [comment #7654034485](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876#issuecomment-7654034485): Node v24.19.0, 정확 Blob 4/4, syntax 4/4, Legacy 25/25 + Hybrid 39/39 = 64/64 PASS, operationalWrites 0. 이 기록은 과거 operator 실행 증거이며 이번 회차에서 새로 재실행한 결과가 아니다. 후보 source의 운영 설치 증거도 아니다.
- 현 research branch의 잘못된 합성 top-level receipt projection은 폐기하고, 기존 검증 Hybrid policy의 exact source/test blobs `97c3d900a26cceafe8ac1b88e420b8b0ccbff531` / `2ab7380d96a2c7ca74df03c7e754e7150f38629f`를 바이트 그대로 가져왔다. Thin adapter는 실제 Native nested `coreReleaseExecution.coreRelease` 및 Legacy nested `launchReceipt.legacyInvocation`를 사용하는 기존 `decideHybridArchive`로 연결한다.
- Adapter 전용 6개 테스트 추가. Windows packet `VERIFY_ARCHIVE_SUCCESSOR_ACTION_POLICY_6876.ps1`는 immutable source commit `9015588ff130c069891e593e685d2144b6bdfc0e` 아래 네 Blob(정책·정책시험·adapter·adapter시험)을 hash-object로 확인하고 39+6=45 tests를 실행하도록 갱신. 현재 새 45-test Windows 결과는 대기.
- 연구 branch compare: 기준 `6b2f364e...` 대비 23 ahead / 0 behind, 15 diff paths.
- 상태 판정: 정확 Native/Legacy schema source 재확보 및 정책 코드 정합화 완료. 단 Legacy receipt writer는 별도 미병합 후보이며 stable `zgmini/main`에는 없음. Stable Entry manifest delta, approval, restore/rollback, 운영 PC read-only 및 Windows 신규 45 test 미완료. 8/14 (57.14%) 유지. 생산 코드/Task/VBS/config/V3/DB/D1/provider/예약 변경 0.


## 최신 추가 — 45개 검증 패킷 정확한 TAP 수용 조건 강화 (2026-12-13 KST)

- 현재 패킷 `tools/operator-packets/VERIFY_ARCHIVE_SUCCESSOR_ACTION_POLICY_6876.ps1`, Blob `17daf660c96818e0775499e45e58a87ff6bd668e`, commit `c42f7079ae8cd62adca9eb8e3bd1c3ba63ca378a`.
- immutable 입력 commit `9015588ff130c069891e593e685d2144b6bdfc0e`의 원격 네 파일 SHA를 각각 재조회: Hybrid policy `97c3d900a26cceafe8ac1b88e420b8b0ccbff531`, Hybrid test `2ab7380d96a2c7ca74df03c7e754e7150f38629f`, adapter `0d2a35aabe68fca69baac8166eb8d7dc21191976`, adapter test `8ae661b29e713dcbc4b2fea2f6b3a20707f3d057`. 선언 테스트 수는 각각 39 + 6 = 45.
- 이전 패킷은 exit code만 확인했다. 새 패킷은 각 TAP의 `# pass`와 `# fail`을 개별 확인하고 정확히 39/0 및 6/0을 충족해야 전체 PASS를 반환하도록 수정.
- GitHub 원격 파일과 예상 Blob/테스트 선언 수는 재확인 완료. **실제 Windows 실행 결과는 여전히 미수신**. 본 회차에서 Windows 실행을 했다고 주장하지 않는다.
- 전체 연구 브랜치 compare는 기준 판별기 대비 25 ahead / 0 behind, 15 diff paths. 총괄 보존 원장 작성 외 production/Task/VBS/DB/provider/예약 실행 효과 0.
- 8/14 단계 (57.14%) 유지. 다음 게이트는 소유자 PC에서 이 최신 패킷을 실행해 네 Blob, 네 syntax, 45/45 TAP 전문 및 JSON 결과를 회수하는 것.


## 최신 추가 — Legacy 영수증 생성기·Hybrid 소비기·Successor Adapter 통합 70-case 패킷 (2026-12-13 KST)

- 신규 패킷 `tools/operator-packets/VERIFY_HYBRID_LEGACY_SUCCESSOR_6876.ps1`, Blob `f4016ebe9b026d4a54f3f0ae3b532f01eb5d3551`.
- Legacy producer 소스/시험은 `zgmini` commit `1fa7eee3958ab22e223c3317c1ddc1dc1361df53`에서 고정: Blob `6818d035a51933607551da7498b4ce62e47cb3c5` / `b8a88f54edb4a06787afa7dbac91e39b366fa711`, 25 tests.
- Hybrid consumer / successor adapter는 `zgmini-pc-control` commit `9015588ff130c069891e593e685d2144b6bdfc0e`에서 고정: Blob `97c3d900a26cceafe8ac1b88e420b8b0ccbff531` / `2ab7380d96a2c7ca74df03c7e754e7150f38629f` (39 tests), `0d2a35aabe68fca69baac8166eb8d7dc21191976` / `8ae661b29e713dcbc4b2fea2f6b3a20707f3d057` (6 tests).
- 6개 remote Blob 모두 고정 commit에서 재조회 후 정확히 일치. 패킷은 각각의 TAP 결과 정확 pass 수/0 fail을 확인하고 25+39+6=70, JS syntax 6/6, Blob 6/6을 요구한다.
- 신규 70-case packet Windows 실행 결과는 아직 없음. 이전 64/64 Windows 결과는 다른 Legacy test pin에 대한 것으로 신규 70-case 결과를 대체하지 못한다.
- Legacy source commit은 main 대비 25 ahead / 8 behind의 미병합 분기다. TEMP 검증과 운영 통합/병합/설치 권한은 별개.
- 연구 branch compare: 기준 V3 판별기 대비 27 ahead / 0 behind, 16 changed paths. 총괄 원장 변경 외 운영 Source/Task/VBS/config/V3/DB/D1/provider/예약 작업 변경 0.
- 완료 단계 8/14 (57.14%) 유지. 다음 필수 게이트: Windows Owner PC에서 신규 패킷을 실제 실행해 6 Blob, 6 syntax, 70/70 TAP 및 operationalWrites 0 증거를 회수.

마지막 확인: 2026-12-13 KST. 이 원장 작성은 기록 정합화이며, 운영 설치·Task 시작·DB/provider 호출은 수행하지 않는다.


## 최신 추가 — Legacy 영수증 후보를 최신 main 기준 Draft PR로 분리 (2026-12-13 KST)

- 새 소스 브랜치: `ansqhd5774-Choi/zgmini:codex/6876-legacy-receipt-mainline-20261213`.
- 이 브랜치는 최신 `zgmini/main`에서 시작. 이전 연구 브랜치가 25 ahead / 8 behind로 갈라진 원인을 역비교해 확인: main의 뒤처진 8개 커밋은 모두 Earnings R5 파일 8개이며 Legacy 대상 3개 파일과 겹치지 않았다.
- 기존 Legacy receipt 후보에서 대상 3개 파일만 새 mainline 브랜치로 이식: `scripts/pc-writer/core-release-native.mjs`, `scripts/pc-writer/core-release-native.test.mjs`, `tools/operator-packets/VERIFY_LEGACY_CORE_INVOCATION_6876.ps1`. Source/test Git Blob은 기존 후보와 동일(`6818d035...`, `b8a88f54...`). Packet pin을 새 branch source/test를 포함하는 immutable commit `306625077a1dfd85d9b2861d6b90e78abe7f4538`으로 변경.
- 새 브랜치 compare: current `zgmini/main` 대비 4 commits ahead / 0 behind, 정확히 3 changed files (+501/-5). 다른 8개 최신 Earnings R5 커밋은 보존됨.
- Draft PR [zgmini #2296](https://github.com/ansqhd5774-Choi/zgmini/pull/2296) 생성. Draft/open, unmerged. 부모 추적 이슈 #6876. PR은 25/25 Windows 패킷 실행과 독립 검토 전 merge 금지를 명시.
- **현재-main PR 후보의 실제 Windows 25개 재시험은 아직 미실행/미회수.** 신규 70-case packet도 Windows 결과 없음. 과거 64/64 결과는 다른 소스 핀 증거이므로 재사용 금지.
- 운영 효과 0: 병합/설치/Task/VBS/config/V3/DB/D1/provider/data/scheduler 변경 없음.
- #6876 전체 완료율 8/14 (57.14%) 유지. Source PR #2296의 Draft는 작업 경로 정리일 뿐 검증·설치 완료가 아니다.


## 최신 추가 — PR #2296 CI 실패 원인 분리 및 #2298 수정 PR (2026-12-13 KST)

- #2296 Node CI run `49121133932`: 6,989 tests / 6,978 pass / 1 fail / 7 skipped / 3 todo. 실패는 Legacy 파일이 아닌 기존 BEA test fixture `tests/earnings-bea-unit-nipa-public-projection-r1.test.mjs:126`에서 발생. 결과 로그 `BEA_UNIT_OBSERVATION_STALE`.
- Base main Node CI run `48991208796` (2026-12-12)는 해당 테스트 PASS. 현재 제품 freshness 정책은 `MAX_AGE=165*DAY`; fixture의 마지막 관측은 2026Q2 종료(2026-06-30)였고 2026-12-13 실행 시 165일 초과. 날짜 경과로 시험이 실패하는 기존 fixture 문제로 분리.
- 별도 이슈 [zgmini #2298](https://github.com/ansqhd5774-Choi/zgmini/issues/2298), branch `fix/2298-bea-fixture-rolling-freshness-20261213`, commit `cea32fd40345ae29acd40443da44d0928619c474`, Draft PR [#2299](https://github.com/ansqhd5774-Choi/zgmini/pull/2299) 생성.
- 변경은 test fixture 1개 파일뿐. 2026Q2에서 2026Q3로 마지막 관측기간을 이동하고, 5분기 history/current/previous/change assertions 동기화. 제품 MAX_AGE, source, provider, D1, runtime, scheduler는 불변.
- PR #2299 Node CI run `49122650190` 및 CodeQL run `49122650179` 실행 중으로 확인. 아직 결과 미확정.
- PR #2296에 CI 실패가 BEA fixture에 한정됨을 comment `7674245597`로 보고. PR #2298에도 수정/CI 진행을 comment `7674246083`. #6876에도 전체 영향 및 분리 조치 comment `7674246561`.
- PR #2296은 Draft/unmerged 유지. 별도 Windows 25-test, 통합 70-test, 독립 리뷰 대기. CI full regression 장애의 원인과 후속 수정 PR을 분리했으며, 설치 완료율은 증가시키지 않음.
- 운영/제품 변경 0; 전체 8/14 (57.14%) 유지.


## 보완 — PR #2296 신규 25개 시험 자동 CI 누락 수정 (2026-12-13 KST)

- 로그·워크플로 원문에서 기존 `PC publication recovery tests` 명령이 `scripts/pc-writer/core-release-native.test.mjs`를 실행하지 않는 것을 확인했다. 신규 receipt 시험 25개가 자동 CI 경로에서 빠져 있었다.
- PR #2296의 기존 workflow 단계 명령에 해당 테스트 파일 하나를 추가. 신규 Job/Workflow는 생성하지 않음.
- #2296 최신 HEAD `f48446a363a576ef155a3ddac0cac92ecf13386f`, current main 대비 5 ahead / 0 behind, 변경 4 files.
- 최신 HEAD의 CI: Node `49122929199`, CodeQL `49122929176`, Secret Scan `49122929147` 실행 중. PASS 증거 미확보.
- #2296 이전 Node CI `49121133932` failure는 BEA fixture의 날짜 경과 `BEA_UNIT_OBSERVATION_STALE` 하나로 확인. 별도 #2298 / Draft PR #2299로 2026Q3 fixture만 변경; 제품 165일 freshness 규칙은 그대로. PR #2299 CI Node `49122650190`, CodeQL `49122650179` 실행 중.
- #2296은 Draft/unmerged 유지, Legacy 25-test exact Windows verifier 및 70-test 통합 Windows verifier 아직 미실행/미회수. 운영 변경 0. #6876 8/14 (57.14%) 유지.


## CI 확정 및 현재 HEAD 대기 상태 — 2026-12-13 KST

- BEA 픽스처 분리 PR #2299 HEAD `cea32fd40345ae29acd40443da44d0928619c474`: Node CI `49122650190` SUCCESS, CodeQL `49122650179` SUCCESS, Source Secret Scan `49122650191` SUCCESS. 단일 테스트 fixture 변경이 기준 165일 freshness 조건 안에 복귀함. 제품 규칙/운영 데이터 변경은 없음. Draft/unmerged 유지.
- Legacy PR #2296 최신 HEAD `f48446a363a576ef155a3ddac0cac92ecf13386f`: 기존 Node CI workflow의 `PC publication recovery tests` 명령에 `scripts/pc-writer/core-release-native.test.mjs` 추가. 이로써 신규 25개 receipt 시험이 자동 CI에 포함됨. PR changed files 4개, base 대비 5 ahead / 0 behind.
- 최신 PR #2296 CI: Node `49122929199`에서 현재 Regression tests step 실행 중이며 PC publication recovery step 대기. CodeQL `49122929176` 실행 중, Secret Scan `49122929147` SUCCESS. 아직 전체 CI PASS/FAIL 확정되지 않았으므로 성공으로 보고하지 않는다.
- 과거 Node CI failure `49121133932`의 BEA stale fixture 문제는 #2299에서 별도 수정했으며 #2299 자체 CI 전부 SUCCESS. 그러나 #2296 최신 head CI가 해당 fix를 base에 포함하지 않는 동안에는 동일 baseline failure 재발 가능. Merge 전에 PR #2299의 별도 승인/merge와 #2296 base 재검증이 필요할 수 있다.
- PR #2296 Draft/open/unmerged. Legacy 25-case exact Windows verifier, combined 70-case Windows verifier 및 독립 코드 검토 미확보. 설치 권한 없음.
- 총괄 보존 브랜치 원장 최신 추가 커밋은 본 갱신 후 기록. #6876 전체 진행률은 8/14 (57.14%) 유지.


## 최신 #2296 25-case 자동 CI 실패 2건의 테스트 정정 (2026-12-13 KST)

- Head `f48446a...`의 Node CI run `49122929199`에서 PC publication recovery tests 134개 중 132 PASS / 2 FAIL. Legacy 새 25개 테스트 가운데 2개 assertions가 현재 source 구현을 오래된 문자열 형태로 가정한 문제.
- 실패 1: HEAD/worktree/config 증거를 receipt builder에 넘기는 object property ordering을 잘못 가정. 실제 source는 `headBefore,headAfter,worktreeCleanBefore,worktreeCleanAfter,configSha256,configStable,completion` 구조.
- 실패 2: `local-core-release-last-run.json` 대상 경로가 Legacy branch 안에 직접 선언된 것으로 가정. 실제 구현은 shared `writeFixedCoreLastRunReceipt` helper가 `path.join(root,'local-core-release-last-run.json')`로 fixed target을 소유.
- 테스트 파일만 수정: latest commit `672499108a1be6054d56acf59e31cbfb3342a1dd`, Blob `a28eca6fc6ce0cf27b2423fc3bd4fa4b2d35f6df`. 시험 선언 수 25 유지, source 파일 변경 없음.
- 신규 CI: Node `49123293504` / CodeQL `49123293482` 진행 중, Secret Scan `49123293481` SUCCESS. 최종 PASS는 아직 확인되지 않음.
- #6876 전체 8/14 (57.14%) 유지. Legacy 25-case Windows packet과 integrated 70-case Windows packet은 별도 owner 실행 필요.

## 최신 추가 — 25-case 테스트 정정 및 Windows 검증 핀 갱신 (2026-12-13 KST)

- 최신 #2296 head 이전 CI `49122929199`의 PC recovery step: 134 tests, 132 pass / 2 fail. 두 실패는 새 Legacy test assertions가 실제 helper/argument layout과 맞지 않은 test-only 오류.
- 수정된 시험 commit `672499108a1be6054d56acf59e31cbfb3342a1dd`, test Blob `a28eca6fc6ce0cf27b2423fc3bd4fa4b2d35f6df`; 시험 25개 유지. `buildLegacyCoreInvocationReceipt` 실행기 코드는 변경하지 않음.
- Windows TEMP verifier repin: commit pin `672499108a1be6054d56acf59e31cbfb3342a1dd`, source Blob `6818d035a51933607551da7498b4ce62e47cb3c5`, corrected test Blob `a28eca6fc6ce0cf27b2423fc3bd4fa4b2d35f6df`, verifier Blob `2cc2fe69045cb6553b9d9cd5ee43e3a1c02beaa4`.
- Latest #2296 branch HEAD `ce882f1b49e09315efded0681334b79d1bd26cdd`, current main 7 ahead / 0 behind, 4 changed files. Includes existing Node workflow step 16 adding the new PC recovery test.
- Latest CI check: CodeQL `49123522790` SUCCESS and Secret Scan `49123522759` SUCCESS; Node `49123522755` remains in Regression tests, PC recovery stage pending. Latest current-head Node CI is not complete; no full PASS claimed.
- Previous 2-failure report and BEA stale report remain historical; BEA fixture-only Draft PR #2299 had Node/CodeQL/Secret all SUCCESS, but remains unmerged and does not yet alter #2296 base.
- 25-case Windows verifier and 70-case cross-repo Windows verifier still require owner PC execution. #6876 remains 8/14 (57.14%); no production/Task/VBS/DB/provider/scheduler/install change.

## 최신 #2296 CI 결과 확정 — PC recovery 134/134 PASS (2026-12-13 KST)

- 최신 head `ce882f1b49e09315efded0681334b79d1bd26cdd` Node CI run `49123522755`: 전체 FAILURE. Regression tests 6,989 / 6,978 pass / 1 fail / 7 skipped / 3 todo. 유일 실패는 BEA test fixture의 `BEA_UNIT_OBSERVATION_STALE` (`tests/earnings-bea-unit-nipa-public-projection-r1.test.mjs:126`). 이는 별도 #2299 fixture-only 수정 영역이며, 해당 PR의 Node CI / CodeQL / Secret scan은 모두 SUCCESS지만 아직 Draft/unmerged.
- 같은 최신 head의 기존 `PC publication recovery tests` step **SUCCESS 134/134 PASS, 0 failed**. 이 step에 `scripts/pc-writer/core-release-native.test.mjs`를 추가했으며, 신규 Legacy Core receipt 25개 테스트도 이 134개에서 통과.
- CodeQL run `49123522790` SUCCESS, Source Secret Scan `49123522759` SUCCESS.
- 결론: Legacy producer 소스/25 tests/자동 CI 실행 경로는 GitHub Linux Node CI의 PC recovery group에서 PASS. 전체 Node workflow는 BEA fixture stale 1건 때문에 실패로 남음. BEA 픽스처 fix를 #2296에 섞지 않으며 별도 PR 유지.
- Windows exact-Blob 25-case packet은 여전히 실제 owner PC 실행 결과 미확보. Cross-repo 70-case packet도 Windows 실행 미확보. PR #2296 Draft/unmerged 및 독립 코드 리뷰·별도 effect approval 대기.
- #6876 전체 완료 단계 8/14 = 57.14% 유지. 운영 파일/Task/VBS/config/V3/DB/D1/provider/data/scheduler 변경 0.
- 관련 보고 댓글: #2296 [comment 7674432801](https://github.com/ansqhd5774-Choi/zgmini/pull/2296#issuecomment-7674432801), #6876 [comment 7674433246](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876#issuecomment-7674433246).

## 70-case Windows packet Legacy source/test pin refresh (2026-12-13 KST)

- `VERIFY_HYBRID_LEGACY_SUCCESSOR_6876.ps1` updated to use latest-mainline-aligned Legacy source/test pin `672499108a1be6054d56acf59e31cbfb3342a1dd` with source Blob `6818d035a51933607551da7498b4ce62e47cb3c5` and corrected 25-test Blob `a28eca6fc6ce0cf27b2423fc3bd4fa4b2d35f6df`.
- Packet new Blob `b4aec22b91e205fa12ade741a06abb5866b0305c`. Existing Hybrid policy/test and adapter/test remain pinned at control repo commit `9015588ff130c069891e593e685d2144b6bdfc0e`.
- Six remote input files fetched from immutable pins and matched expected blobs 6/6. Combined expected tests remain 25+39+6=70. Exact Windows execution still outstanding; no 70/70 claim.
- #6876 comment added with this source-pin alignment evidence. Overall completion remains 8/14 (57.14%); no operating file, Task, DB, provider, scheduler or install changed.


## #7140 independent Legacy receipt proof consumer — 2026-12-14 KST

- #7140 is implemented in `codex/7140-legacy-receipt-proof-reader-20261213`; PR #7150 remains open/unmerged. It independently reads the nested `legacyInvocation` envelope, approved source/config/worktree, completion record, entrypoint and three Core proof files; it compares exact Git blobs and rejects changed reads.
- Hybrid Legacy mode requires the reader proof; Adapter entry `projectArchiveSuccessorActionWithIndependentProof` obtains proof itself, does not trust caller proof, and preserves `executionAuthorized:false` / `effectAuthorized:false`.
- Scope coverage: 11 Reader + 43 Hybrid + 9 Adapter = 63; Windows-hosted CI has been run. Earlier run #49130766359 had 60/63 due three tests; run #49222033547 62/63 due one unchanged negative-test fixture value. Fixture was corrected (`core-origin-wmi` hash mutation now differs from fixture), and Adapter tests were routed through independent reader entry with valid/missing proof variants.
- Latest HEAD `f66e06e5b56af9dc3aae67924166d8b776f3dca5`; hosted Windows Sidecar B CI run #49222233549 / Job `151426293171`: SUCCESS, syntax check passed, existing suite 100/100 PASS and new Legacy proof/Hybrid consumer suite **63/63 PASS, 0 FAIL**. This is hosted PR Windows CI, not the owner PC TEMP packet.
- Owner PC TEMP-only verifier pins 10 blobs and expects 10 syntax checks + 63 tests; no owner-PC execution evidence received yet. #2296 producer PR and 25/70 Windows packets remain outstanding. No Task/VBS/XML/config/DB/D1/provider/live-data/scheduler/install/Archive-retirement effect performed.


## #7140 Owner PC verifier exact-pin reconciliation — 2026-12-14 KST

- Latest hosted Windows CI-passing code commit `f66e06e5b56af9dc3aae67924166d8b776f3dca5` was fixed as the immutable input pin in `tools/operator-packets/VERIFY_LEGACY_CORE_RECEIPT_PROOF_7140.ps1`.
- The packet's 10 file paths were re-fetched from that exact commit. Every expected Git Blob SHA matched 10/10. Packet Blob: `31e9f2ea4c71bee981c4e01590367807ca02fe19`. Packet/PR latest head: `404f6618fff5172eaa6ed1b0c493927c6d805984`.
- Hosted Windows Sidecar B CI on the pinned code head remains 63/63 PASS (11 Reader + 43 Hybrid + 9 Adapter) and original suite 100/100 PASS.
- Generic `pc-independent-research` is contractually limited to trusted Node stored-data research exports and denies OS child-process execution; therefore it is not a valid route for running the exact PowerShell TEMP packet. No unsupported `pc-job` operation, arbitrary process runner, new workflow or bypass was invented.
- Owner-PC execution and independent code review remain outstanding. #7140/PR #7150 remains open/unmerged; #2296 producer 25-case and #6876 integrated 70-case Owner-PC packets remain separate outstanding items. No installation, Task/VBS/XML/config, DB/D1/provider, scheduler, Legacy restore or Archive retirement effect occurred.
- Comments/links recorded in #7140 (`7689148302`), #6876 (`7689148870`) and #6846 (`7689149384`).

## #7150 TEMP packet final pin commit — 2026-12-14 KST

- PR #7150 latest HEAD after verifier pin and PR description update: `404f6618fff5172eaa6ed1b0c493927c6d805984`, open/unmerged.
- The verifier script itself is pinned to immutable code HEAD `f66e06e5b56af9dc3aae67924166d8b776f3dca5`, where hosted Windows CI passed 63/63 (11 Reader, 43 Hybrid, 9 Adapter) and prior Sidecar B suite 100/100.
- Latest verifier Git Blob: `31e9f2ea4c71bee981c4e01590367807ca02fe19`. Its ten input blobs were re-fetched from the pinned code commit and matched 10/10. Exact checks: 10 Git blobs, 10 Node syntax, 11+43+9 TAP; TEMP-only, 0 operational writes.
- Actual owner PC run still unreceived. `pc-independent-research` cannot be used to launch arbitrary PowerShell/OS child processes; this limitation was confirmed from the existing execution contract, so no invalid job was submitted. The exact Owner PC invocation command is provided in the active task response for execution on the user's Windows PC.
- No code/install/Task/VBS/config/DB/D1/provider/scheduler/Archive effect performed. Producer PR #2296 Windows 25/70 packets remain separate outstanding checks.


## #7140 Owner PC TEMP 회귀 패킷 실증 완료 — 2026-12-14 KST

- 사용자가 운영 Windows PC에서 `VERIFY_LEGACY_CORE_RECEIPT_PROOF_7140.ps1` 실행 결과를 제출. JSON `checkedAt=2026-12-14T15:05:33.9179574+09:00`, Node v24.19.0.
- 패킷 Blob `31e9f2ea4c71bee981c4e01590367807ca02fe19` 일치 후 immutable code commit `f66e06e5b56af9dc3aae67924166d8b776f3dca5` 기준 입력 10개 Blob 10/10, Node syntax 10/10, Reader 11/11, Hybrid 43/43, Adapter 9/9, 총 63/63 PASS / 0 fail.
- JSON counters: `productionFilesChanged=0`, `taskStarts=0`, `databaseWrites=0`, `providerCalls=0`, `operationalWrites=0`; `FINAL_STATUS PASS`.
- PR #7150 latest head remains `404f6618fff5172eaa6ed1b0c493927c6d805984`, open/unmerged, draft=false; review list remains empty. Current main comparison 41 ahead / 4 behind. Latest PR-head CI runs observed: Windows Migration Tests, Public Event Negative Contract, Development Lifecycle Advisory, Public Migration Inventory Audit, Intake Focused Regression, CNN Sidecar B, Agent Handoff Evidence — all SUCCESS.
- **Evidence boundary:** this is a real Owner PC TEMP-only Blob/syntax/fixture-regression run, not proof that deployed production currently has a valid `local-core-release-last-run.json` or that the live Legacy launcher issued a receipt. No production data or operating receipt was read by the packet. Live read-only receipt observation remains separate.
- Report saved in #7140 comment [7689388117](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7140#issuecomment-7689388117), PR #7150 [7689388791](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7150#issuecomment-7689388791), #6876 [7689389595](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876#issuecomment-7689389595), #6846 [7689390500](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6846#issuecomment-7689390500).
- PR #7150 requires independent review and base synchronization (4 commits behind) before merge evaluation. No merge/install/Task/VBS/DB/provider/scheduler/Archive effect. #6876 overall completion remains 8/14 (57.14%); one Owner-PC verification gate under #7140 is now satisfied, but this does not complete the full #6876 rollout.


## 총괄 상태 갱신 — 2026-12-15 KST 기준점 (2026-12-14 18:50 KST 조회)

### 상태 확인 기준
- 이 갱신의 대상은 총괄 보존 브랜치 `codex/controller-ops-lessons-20261105`이며, 갱신 직전 HEAD는 `b33a41f7d22e43d97d196113e56404105e1fb1ca`이다.
- #6846은 CLOSED 상태를 유지한다. 정정 계획 R3-03과 기존 5개 조사 기록은 변경하지 않는다.
- #6876은 OPEN이며, 후속 실행·검증 추적의 기준 이슈다. #6846의 종결을 #6876 운영 복구 완료로 해석하지 않는다.
- 총괄 보존 브랜치는 과거 대규모 분기 이력이 있으므로 운영 기준 브랜치로 사용하지 않는다. 이 문서는 이력/절차 인덱스 전용이며 main 병합·리베이스·운영 배포 대상으로 취급하지 않는다.

### 최근 증거의 정확한 범위
1. **#7140 / PR #7150**
   - Owner PC TEMP packet: immutable code commit `f66e06e5b56af9dc3aae67924166d8b776f3dca5`, packet Blob `31e9f2ea4c71bee981c4e01590367807ca02fe19`.
   - 실제 Owner PC 실행은 2026-12-14 15:05:33 KST, Git Blob 10/10, syntax 10/10, Reader 11/11, Hybrid 43/43, Adapter 9/9, aggregate 63/63 PASS.
   - 보호 카운터 productionFilesChanged/taskStarts/databaseWrites/providerCalls/operationalWrites 모두 0.
   - 범위는 TEMP fixture·Blob·구문 회귀시험이다. 실제 deployed Controller가 live 운영 Legacy receipt를 읽었다는 증거가 아니다.
   - PR #7150은 현재 CLOSED이며 merged=false로 확인됐다. 이를 병합 완료로 기록하지 않는다. 후속 통합은 #7162의 병합 기록과 #7202의 현재 상태를 각각 구분한다.

2. **#6876 / #7162**
   - #7162는 #6876 하위 구현 PR로 병합 기록이 있다. hosted Windows 회귀 71/71 및 기존 public-safe suite 100/100 PASS가 보고됐고, Owner PC의 TEMP 증거와 live receipt/deployed Controller 증거는 별개다.
   - 병합 후 고정 읽기 helper의 Windows reparse-point 교체 구간이 추가 보강 대상으로 분리되어 #7202로 추적된다.
   - #6876 전체 단계 완료율은 마지막 원장 기록 기준 8/14(57.14%)이며, #7202 검증·실 운영 영수증 관측·승인된 전환 및 자연 예약 실행 전까지 높이지 않는다.

3. **#7202 Windows fixed-read / reparse race hardening**
   - 현재 PR: [#7202](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7202), OPEN / DRAFT / UNMERGED, mergeable=true, independent review 0으로 조회됐다.
   - 현재 PR branch: `codex/7202-reparse-race-hardening-20261214`; 현재 HEAD `0597d87fc6479d9435e7268c72733fed200ab829` (2026-12-14 18:46 KST 생성). Main의 최신 승인 증거를 보존하는 merge commit이다.
   - 직전 정확 HEAD `6c51dfad034ec79213525fa9d4a42bdf065fcf1a`에 대한 Hosted Windows run `49254871293`은 PS 5.1 parser PASS, helper 10/10(0 skip), BigInt file identity available, junction race PASS, Legacy/Hybrid/A-operation 71/71, public-safe 100/100로 성공했다.
   - 현재 HEAD `0597d87fc6479d9435e7268c72733fed200ab829`에 대해 2026-12-14 18:52 KST 조회한 PR 이벤트 Workflow Runs 9개가 모두 completed/success였다. 확인 run IDs: `49257715025`, `49257714615`, `49257714282`, `49257714640`, `49257714575`, `49257714693`, `49257714614`(CNN Sidecar B Public Source CI), `49257714273`, `49257714270`. 따라서 Main 동기화 이후 정확-head Hosted CI 게이트는 PASS로 갱신한다.
   - 현재 Owner PC 패킷은 `tools/operator-packets/VERIFY_FIXED_READONLY_REPARSE_RACE_7202.ps1`, Blob `e77b2928262ad32c25529a622699dbe2091560a1`, source pin `438a570f25c9bc08105dbf0203db984b78c70f40`. 요구 검증은 14 Blob, 13 JS syntax, 77 TAP(Helper 10 + Reader 11 + Hybrid 43 + Adapter 9 + A-operation 4).
   - 이 최신 패킷의 Owner PC 실행 증거는 미수신이다. 이전 두 번의 FAIL 및 구형 패킷 ParserError는 이미 교체된 packet/source 기준이며, 최신 `e77b...` 결과로 혼합하지 않는다.
   - #7202의 기능적·fixture 검증은 생산 코드 설치나 live receipt proof가 아니다. 운영 효과·설치·Task·DB/D1·provider·Archive 변경 권한은 생성되지 않았다.

### 다음 실행 순서 — 선행 조건 유지
1. 현재 PR HEAD `0597d87...`의 PR 이벤트 Workflow Runs 9개는 모두 SUCCESS로 확인했다. 새로운 commit이 추가되면 해당 새 HEAD의 CI 결과를 다시 확인한다.
2. Owner PC에서는 **최신 packet Blob `e77b2928262ad32c25529a622699dbe2091560a1`만** VS Code의 문서화된 PowerShell 5.1 경로로 실행한다. 이전 `4a539...`, `db054...` packet을 재사용하지 않는다. 결과 전문에서 14/14 Blob, 13/13 syntax, helper 10/10, Reader 11/11, Hybrid 43/43, Adapter 9/9, A-operation 4/4, 총 77/77 및 보호 카운터 0을 각각 대조한다. 실행 stdout/stderr와 결과 JSON을 보존한다.
3. #7202의 exact-head CI와 최신 Owner PC packet이 모두 통과한 뒤에도 PR은 독립 reviewer의 실질 검토를 받아야 한다. 본인 COMMENT 리뷰나 hosted/owner fixture PASS를 독립 APPROVE로 취급하지 않는다.
4. 별도 단계로 deployed Controller의 실제 live Legacy receipt 및 현재 실행 경로를 read-only로 확인한다. TEMP fixture 결과를 대체 증거로 쓰지 않는다. 미존재·불일치·불안정은 UNKNOWN/BLOCK으로 유지한다.
5. 위 증거와 독립 승인, exact before/after hash 및 복구·rollback 계약이 모두 확정되기 전에는 #6876 Archive 전환 후보의 운영 설치·Task/VBS/config 변경·Archive retirement를 하지 않는다. 이후에만 #6876의 자연 예약 실행과 기존 CNN/composite/API/history 보존 여부를 검증한다.

### 현재 판정
- #6846 조사/계획: CLOSED (역사 보존).
- #7140 TEMP 회귀 packet: 63/63 PASS (해당 고정 revision만).
- #7162 하위 구현: MERGED; hosted/fixture 범위에 한함.
- #7202: OPEN/DRAFT; latest exact-head CI 9/9 SUCCESS. Owner PC 77-case packet과 독립 리뷰는 미확보.
- #6876 운영 전환: 미완료. 전체 완료율 8/14 유지.
- 운영 설치/Task/DB/D1/provider/Archive/생산 데이터 변경: 이 갱신에서 수행하지 않았다.


## #7202 Owner PC TEMP packet result — 2026-12-14 18:56 KST

- User-submitted execution log confirms latest packet Git Blob `e77b2928262ad32c25529a622699dbe2091560a1`; code pin `438a570f25c9bc08105dbf0203db984b78c70f40`; Node v24.19.0; Windows PowerShell 5.1.
- Input Git blobs **14/14 PASS**; JS syntax **13/13 PASS**.
- Fixed-read helper: **9 PASS / 0 FAIL / 1 SKIP**. The only skip is the symlink fixture because Windows refused symlink creation with EPERM. This is a completed permitted skip, not a PASS.
- Mandatory Windows equal-size directory-junction swap test **PASS**; `WINDOWS_HANDLE_IDENTITY=AVAILABLE_BIGINT`; result confirms no bytes from outside root were returned.
- Legacy Reader **11/11**, Hybrid policy **43/43**, Successor Adapter **9/9**, A-operation **4/4** PASS.
- Aggregate: **76 PASS / 0 FAIL / 1 permitted SKIP; 77/77 completed**; result JSON `status=PASS`, process exit code 0, `checkedAt=2026-12-14T18:56:00.6172138+09:00`.
- Protection counters: productionFilesChanged=0, taskStarts=0, databaseWrites=0, providerCalls=0, operationalWrites=0; sqliteOpened=false.
- Result recorded in [#7202 comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7202#issuecomment-7694607381) and [#6876 comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876#issuecomment-7694608332).
- Evidence scope remains TEMP source/syntax/fixture verification. It does **not** establish deployed Controller behavior or live production Legacy receipt readback.
- PR #7202 stays OPEN/DRAFT/UNMERGED pending independent review. The previously verified exact-head CI 9/9 PASS remains valid for head `0597d87fc6479d9435e7268c72733fed200ab829`. No code change was made by this Owner packet run.
- #6876 stays at **8/14 (57.14%)**. The next work item is independent PR review, followed separately by read-only live receipt/installed Controller evidence. Do not authorize production installation, Task/config changes or Archive retirement from this TEMP result.


## #7202 post-verification integration status — 2026-12-14 KST

- Owner PC packet execution is complete at the exact reported scope: 14/14 Git blobs, 13/13 syntax, Helper 9 PASS / 0 FAIL / 1 permitted EPERM symlink SKIP, mandatory junction race PASS, Reader 11/11, Hybrid 43/43, Adapter 9/9, A-operation 4/4; aggregate 76 PASS / 0 FAIL / 1 SKIP, 77/77 completed, process exit 0. Evidence is linked in #7202 comment 7694607381 and #6876 comment 7694608332.
- Current #7202 PR head remains `0597d87fc6479d9435e7268c72733fed200ab829`; all 9 PR-event workflows on that exact SHA are completed SUCCESS.
- **New integration finding:** compare `main...` vs PR branch is DIVERGED, 39 ahead / 8 behind. Reverse compare confirms the 8 Main-only commits add one Cline approval manifest and result artifacts only; there is no filename overlap with the PR's four changed paths (.github workflow, fixed-read helper, its tests, Owner TEMP packet). This establishes non-overlap, not a completed merge/sync.
- GitHub PR state is OPEN / DRAFT / UNMERGED and currently reports `mergeable=false`. Independent review list is empty (0). Do not mark ready or merge while the branch is behind and mergeability is false.
- Next work: synchronize the 8 non-overlapping Main commits into the existing PR branch without force-push/reset/rebase; verify exact branch HEAD and run required CI; then obtain independent review. Preserve Owner PC result above—do not rerun the same immutable packet unless relevant source/input bytes change.
- Live installed Controller receipt observation remains a separate read-only operation. TEMP evidence does not prove deployment or live receipt. #6876 stays 8/14 (57.14%); no production install, Task/config change, DB/D1/provider or Archive retirement is authorized by this record.


## #7202 Main synchronization and new exact-head CI — 2026-12-14 KST

- The PR branch was 8 commits behind Main. Git compare established those Main-only changes were 13 approval/result artifact files with no path overlap against the four #7202 feature paths. The branch was updated by a two-parent merge commit, not force-push/reset/rebase.
- Sync merge commit: `c106667ba5644fb57f51763b6034fdada3077d04`; parents: Main `8d61dee5591f0fa58edc81f4a68acaa92c5f51bd` and previous PR HEAD `0597d87fc6479d9435e7268c72733fed200ab829`.
- Post-sync compare: **40 ahead / 0 behind**, status AHEAD; GitHub PR mergeable=true. The four changed paths remain the workflow, fixed-read helper, helper tests and TEMP packet.
- New PR event CI on exact head `c106667...`: 9 runs created. At last readback 2 completed SUCCESS and 7 IN_PROGRESS. Run IDs: `49259983436`, `49259983407`, `49259983487`, `49259983485`, `49259983492`, `49259983354`, `49259983449`, `49259983378`, `49259983515`. Completed runs `49259983378` and `49259983515` are SUCCESS. Sidecar B Public Source CI `49259983449` remains IN_PROGRESS at this checkpoint.
- Owner PC TEMP evidence remains 14/14 Blob, 13/13 syntax, 76 PASS / 0 FAIL / 1 permitted SKIP, 77/77 completed, junction race PASS. Source blobs tested remain unchanged by sync.
- Independent reviews remain 0; PR stays OPEN/DRAFT/UNMERGED until exact-head CI completes and independent review is recorded. Live installed Controller receipt remains a separate read-only proof. #6876 completion remains 8/14 (57.14%); no installation/Task/DB/D1/provider/Archive effect.


## #7184 live Legacy receipt admission result — 2026-12-14 KST

- Existing issue [#7184](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7184) uses requestId `pc-6846-legacy-receipt-live-a-20261214-01` and operation `legacy-core-invocation-proof-readonly`. It was already submitted; no duplicate request was created.
- Independent Watchdog returned `BLOCKED / REGISTERED_A_OPERATION_REQUIRED` (comment [7691211119](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7184#issuecomment-7691211119)). This is an admission failure before executing the read operation; no live production receipt was read.
- Source diagnosis: installed independent executor loads `E:/ZGmini/automation/pc-control/config/operations.json` and checks `policy.operations[request.operation]?.grade === 'A'` before invoking Controller `executeJob`. Current Main's `config/operations.json` registers `legacy-core-invocation-proof-readonly` as Grade A / 60 seconds / light, and `controller/operations.mjs` routes it to the fixed Legacy receipt reader. The installed PC policy does not currently expose that Grade A registration (or is not the expected revision). Main source registration is not proof of PC deployment.
- Same requestId must not be replayed; its durable result is BLOCKED. After the approved installation path updates the PC, a new requestId is required for another live read.
- This result is recorded in [#7184 comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7184#issuecomment-7694823488) and [#6876 comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876#issuecomment-7694824290).

## #7202 latest branch/CI status — 2026-12-14 KST

- Latest observed PR head: `9f9aeb630b1bc5d0c323d6700b56115d17b649f1`; PR OPEN / READY FOR REVIEW / UNMERGED; mergeable=true; Main compare 42 ahead / 0 behind.
- Exact-head CI snapshot: 9 workflow runs; 8 completed SUCCESS and Agent Handoff PR Evidence CI `49260743725` was still IN_PROGRESS at the last readback. Independent review submissions: 0.
- Owner PC TEMP proof remains valid for the exact immutable blobs it ran: 14/14 blobs, 13/13 syntax, Helper 9 PASS / 0 FAIL / 1 permitted EPERM symlink SKIP, junction race PASS, Reader 11/11, Hybrid 43/43, Adapter 9/9, A-operation 4/4; 76 PASS / 0 FAIL / 1 SKIP, 77/77 completed, all operational counters 0. It does not establish deployed Controller or live receipt behavior.
- Do not merge while the latest exact-head CI or independent review remains incomplete. Do not install the PR branch directly. After independent review and merge, use the existing approved Controller B deployment route to update the installed PC, verify the installed A-operation registry/implementation, then create a fresh requestId for live receipt readback.
- #6876 stays at **8/14 (57.14%)**. No production installation, Task/config mutation, DB/D1/provider action or Archive retirement occurred in this step.


## Final #7202 exact-head CI and #7184 runtime admission result — 2026-12-14 KST

- Latest #7202 PR HEAD `9f9aeb630b1bc5d0c323d6700b56115d17b649f1`; Main `2136debd9e7a7ec0f5ef39b385b3bad8331501e0`; compare **42 ahead / 0 behind**, mergeable=true. PR OPEN / READY FOR REVIEW / UNMERGED.
- Latest exact-head PR-event workflows: **9/9 completed SUCCESS** (run IDs: `49260743716`, `49260743780`, `49260743728`, `49260743882`, `49260743715`, `49260743734`, `49260743770`, `49260743720`, `49260743725`). Receipt appended in [#7202 comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7202#issuecomment-7694849957).
- Independent review submissions remain **0**. The same-session COMMENT review on #7162 is neither an independent review nor an APPROVE. No qualified independent reviewer was identified among the latest reviewed PR sample; do not self-approve or merge without independent review.
- Existing #7184 live receipt request was inspected. Its only reported result is `BLOCKED / REGISTERED_A_OPERATION_REQUIRED`, which is an admission rejection before the A operation was invoked. The installed independent executor reads the installed PC `config/operations.json` and requires `policy.operations[request.operation].grade === 'A'`. The current Main source config registers `legacy-core-invocation-proof-readonly` as Grade A / 60s / light, so the installed PC policy is missing that registration or is not the expected revision.
- #7184's original requestId is already durably BLOCKED and must not be replayed. No live receipt was read. After #7202 independent review/merge and the existing Controller B deployment path updates the installed PC, verify the installed operation registration and implementation, then create a fresh requestId for the read-only live proof.
- #7202 Owner PC TEMP proof remains **14/14 Blob, 13/13 syntax, 76 PASS / 0 FAIL / 1 permitted EPERM skip; 77/77 completed**, mandatory junction race PASS, operational counters all zero. It is not deployed Controller/live receipt evidence.
- #6876 overall completion remains **8/14 (57.14%)**. Next dependency: independent review → merge → approved existing Controller B update/install → installed A-operation registry proof → fresh live receipt A request → result receipt verification. No production installation, Task/config mutation, DB/D1/provider action or Archive retirement was performed.


## Latest Main sync with verified #7202 overlap resolution — 2026-12-14 KST

- Main advanced to `12e24aa5180b91d617c19d93216678fa257164ef`. The 11-commit Main delta included 3 paths also changed on the #7202 feature: CNN Sidecar B Public Source workflow, fixed-read helper, helper tests.
- Direct file comparison established Main held the pre-hardening versions: workflow `c27baf6b...` lacked the Owner packet parser/helper regression hooks; helper `94927a3f...` lacked Windows BigInt identity + path containment hardening; tests `83d22e2b...` lacked the Windows BigInt identity and junction race tests. The #7202 exact blobs `25ccddf0...`, `44658aa7...`, `a89f42b9...` were retained in the merged tree. Owner packet `e77b2928...` was retained. Thus the Main result/artifact and unrelated source changes are preserved, while the verified #7202 hardening remains in the three overlapping paths.
- Sync commit: `ff11ad07a23f040f4301b3cbd369de4bc9387415`; parents Main `12e24aa5180b91d617c19d93216678fa257164ef` and prior PR head `9f9aeb630b1bc5d0c323d6700b56115d17b649f1`. PR compare **43 ahead / 0 behind**, mergeable=true, ready for review.
- Exact-head CI on `ff11ad0...`: 9 runs created; at first readback, Windows Migration tests run `49261445817` SUCCESS and 8 remaining workflows were IN_PROGRESS. Final exact-head outcome remains pending.
- PR independent review submissions remain 0. PR remains OPEN/READY FOR REVIEW/UNMERGED. Owner TEMP result is unchanged and remains valid for its exact immutable blobs; rerun only if those source/test/packet bytes change.
- #7184 remains BLOCKED because installed PC operation policy did not report the Main-registered Grade A operation. Do not replay its requestId. After #7202 is independently reviewed and merged, deploy via existing Controller B update procedure, verify installed operation registry, then submit a fresh read-only receipt request.
- #6876 stays 8/14 (57.14%). No live receipt was observed; no production install, Task/config mutation, DB/D1/provider action, or Archive retirement was performed.


## Final exact-head verification after overlap-safe Main sync — 2026-12-14 KST

- Latest sync commit `ff11ad07a23f040f4301b3cbd369de4bc9387415`; current Main `12e24aa5180b91d617c19d93216678fa257164ef`; feature branch compare **43 ahead / 0 behind**; status AHEAD; PR mergeable=true.
- Exact current HEAD `ff11ad0...` PR-event CI is **9/9 completed SUCCESS**:
  - `49261445908` Development lifecycle advisory
  - `49261445817` Public Source CI Windows Migration Tests
  - `49261446026` Public Migration Job Inventory Audit
  - `49261445954` Public Event Negative Contract CI
  - `49261445870` Intake focused regression
  - `49261445968` CNN Sidecar B Public Source CI
  - `49261445863` D05 Readonly Source Tests
  - `49261445883` PC Process Inventory Public Hosted Source CI
  - `49261445871` Agent Handoff PR Evidence CI
- PR #7202 is OPEN / READY FOR REVIEW / UNMERGED. Independent review submissions remain 0. Exact-head CI plus Owner PC TEMP result do not replace independent review.
- Owner PC TEMP packet remains **14/14 Blob, 13/13 syntax, 76 PASS / 0 FAIL / 1 permitted EPERM symlink SKIP, 77/77 completed**, mandatory Windows junction race PASS, process exit 0, and all production/Task/DB/provider/operational effect counters 0.
- PR verification/comment receipt: [#7202 final CI comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7202#issuecomment-7694927928).
- #7184 remains a durable `BLOCKED / REGISTERED_A_OPERATION_REQUIRED` request due to the installed PC's missing/not-current Grade A operation registration. It must not be replayed. After independent review and merge of #7202, use the approved existing Controller B deployment route, verify the installed operation registry, then issue a new requestId for the live read-only receipt proof.
- #6876 remains **8/14 (57.14%)**. No live receipt observation, production installation, Task/config mutation, DB/D1/provider operation or Archive retirement has been performed.


## #7202 latest Main synchronization and exact-head CI — 2026-12-14 KST

- Main at synchronization: `2fe01ebb38466431a151d253361f20616073bc07`.
- Main-only delta: 2 commits / 3 files — one selective-target approval pin, one Controller B update manifest, one registration note. None overlaps the four #7202 feature paths.
- Two-parent synchronization commit: `842641d8f0ea21ec0173184eeced1a05ea189389`; compare **45 ahead / 0 behind**; current PR reports mergeable=true.
- Exact-head PR event CI: **9/9 completed SUCCESS** (runs `49263172880`, `49263172914`, `49263172846`, `49263172873`, `49263172863`, `49263172951`, `49263172865`, `49263172782`, `49263172814`).
- PR #7202 OPEN / READY FOR REVIEW / UNMERGED. Independent review count remains 0; do not self-approve or merge until a genuine independent review is present.
- Owner PC TEMP evidence still 14/14 Blob, 13/13 syntax, 76 PASS / 0 FAIL / 1 permitted EPERM symlink SKIP, 77/77 complete, mandatory Windows junction race PASS, process exit 0, all production/Task/DB/provider/operational counters 0.
- [Latest PR verification comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7202#issuecomment-7695221204).

## Controller B sequencing dependency for #7184

- Exact PC Controller SHA observed in #7268/#7267: `89e90e7c2677ca5a9d36e4e3abb381a9fbc9836e`.
- Actual old installed `config/operations.json` lacks `legacy-core-invocation-proof-readonly`; old installed `controller/operations.mjs` lacks the dispatch; `controller/legacy-core-invocation-readonly.mjs` is absent at that installed SHA. The Main operation is Grade A / 60s / light and is implemented in Main.
- Existing selective Controller B update #7278 for the separate Core publication observer is already QUEUED with validated unique Claim, target `3c3fcd5e61c835f5d1959dc1630f8d0de6c5ef84`. Do not submit another Controller update while this effect is in flight. It will establish a new installed preimage if it succeeds.
- After #7278 reaches a terminal receipt and its exact installed SHA is observed, prepare the Legacy proof operation as a separate minimal selective Controller B overlay on that then-current installed preimage. Required source closure includes the merged Legacy reader/dispatch/config registration and the #7202 hardened fixed-read helper; preserve all existing installed operations and rollback to the actual preimage. Do not replace the whole Controller tree with Main or reuse the stale 89e90e preimage.
- #7184 remains durably BLOCKED and must not be replayed. Once the Legacy selective overlay is installed and verified, create a new requestId and execute the live read-only receipt A operation.


## Shared Controller deployment coordination — 2026-12-14 KST

- #7202 exact current HEAD `842641d8f0ea21ec0173184eeced1a05ea189389`, Main `2fe01ebb38466431a151d253361f20616073bc07`, **45 ahead / 0 behind**, Ready for Review, exact-head CI **9/9 SUCCESS**, independent review count 0. PR remains unmerged.
- Actual installed Controller observed by A receipts #7268/#7267: `89e90e7c2677ca5a9d36e4e3abb381a9fbc9836e`. At this SHA: old config lacks `legacy-core-invocation-proof-readonly`; old `controller/operations.mjs` lacks its dispatch; the Legacy reader module is absent. This confirms the #7184 admission block was caused by missing installed implementation/registration, not by a bad live Legacy receipt.
- Prior B update #7264 completed at installed SHA 89e90e and postcheck PASS; it did not include the now-merged #7162 reader operation.
- A separate Controller B update is now pending in [#7278](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7278): requestId `pc-update-22580000-0000-4000-8000-202612140001`, target `3c3fcd5e61c835f5d1959dc1630f8d0de6c5ef84`, LAST_PASS `REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED`; no terminal installation receipt had been observed at this checkpoint. This is the #2258 Core publication observer update; do not submit a concurrent Controller B request or replay #7278.
- After #7278 terminates, re-read the actual installed Controller SHA and build the next Legacy A operation as a selective overlay on that exact preimage. Preserve the existing installed operations; include Legacy reader, dispatch, A registration, and #7202 hardened fixed-read helper (after #7202 is independently reviewed/merged). Do not wholesale replace the PC Controller with Main.
- #7184 remains durably BLOCKED and must not be replayed. Only after the selective B install + postcheck succeed should a fresh requestId be created for the live Legacy receipt A read.
- #6876 remains **8/14 (57.14%)**. No new Legacy live receipt read, no second B update and no Archive retirement occurred in this step.


## #7202 policy correction and latest Main sync — 2026-12-14 KST

- Existing Main policy docs/operations/pr-approval-bottleneck-policy.md requires independent review only when an active repository rule or named pre-existing policy explicitly requires it for the exact PR. The risk classifier returns REVIEW_EFFECTS for controller/fixed-readonly-bytes.mjs, but defaults to ownerDecisionRequired=false, independentReviewRequired=false. Owner approval policy exempts code/PR work unless an actual conditional high-risk effect exists.
- The earlier attempt to make independent reviewer availability a blocking prerequisite for #7202 was incorrect and is withdrawn. This PR remains subject to real effect assessment, existing repository rules and required exact-head CI; no synthetic self-review/approval is recorded.
- Focused effect assessment: only fixed-read boundary hardening; no operation grade, allowed actor, mutation enablement, permission, Task, DB/provider, install or Archive authority changes. Windows handle identity is matched before bytes are read and checked again after read; same-size junction swap regression returns no bytes. Owner TEMP proof remains 14/14 blobs, 13/13 syntax, 76 PASS / 0 FAIL / 1 permitted symlink EPERM skip, junction race PASS, 77/77 complete, all operating-effect counters zero.
- Latest Main ccbb170b744d6e14a7c4c423d5cd782587c2a967, sync merge df843aaae8db865c2672280e1264bb749226dd80; 48 ahead / 0 behind, mergeable=true. Nine exact-head CI checks were created and were running at this checkpoint. Merge only after required CI is successful.
- PR effect assessment and correction recorded at [#7202 comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7202#issuecomment-7695735925).
