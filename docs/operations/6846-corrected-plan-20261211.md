# #6846 정정 계획 R3-13 — 2026-12-16 KST

> R3-03을 대체하는 최신 총괄 계획이다. 과거 계획·실행 기록·원자료는 보존한다. 상위 #6846은 2026-12-12 CLOSED이나 후속 #6876, zgmini#2269은 OPEN이다. PR #7630/#7631/#7640은 Main MERGED, #7642 Controller B 및 #7647 postcheck는 PASS, #7649는 Native mode에서 Legacy proof N/A로 분류됐다. 부모 종료를 전체 완료로 해석하지 않는다.
>
> **통합 진행률: 20/35 관문 = 57.1%.** 동일 가중치 7개 트랙 × 5개 관문(증거·원인 / 설계·소스 / 회귀 CI / Main 반영 및 필요한 운영 승인·적용 / 실제 운영·자연 실행 PASS). 상세 근거는 6846-progress-ledger-20261215.md, 실행 체크리스트는 6846-remaining-work-20261215.md 참조.

## 1. 목표 및 범위

12월 11일 22:47 KST 관측에서 분리한 7개 작업 트랙의 증거를 정합화하고, 실제 확인된 결함만 최소 수정한다. 소스 구현·CI·승인·운영 설치·실시간 관측을 각각 별도 완료 조건으로 유지한다.

대상:
1. Legacy Core invocation receipt 판독 및 Archive 전환 증거
2. Archive 중복 Sidecar 실행 및 반환 계약 (#6876)
3. R38 잠정 실적 Native 호환 (ansqhd5774-Choi/zgmini#2269)
4. Controller Runner 06 연결 증거
5. Provider/HTTP 404 기능 상태와 통신 실패 귀속
6. GPT→GitHub→Cline/Ollama→GPT 왕복 (#6568)
7. A급 실행 증거 및 원장 범위(71개 모듈 / 1,376개 기록)

CNN 수집·계산·게시·차트 수정 및 신규 백필은 범위에서 제외한다. #2258 E1-R5 확정 실적 이력은 별도 보존한다.

## 2. 정량 진행 기준

| 트랙 | 완료 관문 | 진행률 | 현재 판정 |
|---|---:|---:|---|
| Legacy 영수증 | 4/5 | 80% | #7642 Reader 설치 SUCCEEDED, #7647 post-install core-status PASS / #7649는 NATIVE 모드에서 Legacy invocation 부재로 STATE_UNKNOWN, 과거 Legacy G5는 미확정 |
| Archive 전환 (#6876) | 1/5 | 20% | SOURCE_SHA_CHANGED 및 반환 계약 조사 / Owner-PC 계보·승인·자연 실행 미완료 |
| R38 (#2269) | 1/5 | 20% | Source inventory 및 읽기 전용 패킷 준비 / 실제 설치·receipt 증거 미수신 |
| Runner 06 | 4/5 | 80% | #6851 및 #7631 테스트 변경 Main 반영, Windows 130 assertion·CI 4/4 PASS / 실시간 연결 미완료 |
| Provider/HTTP 404 | 4/5 | 80% | #6837/#6845 모니터 범위 완료, 기능 집계 확인 / SEC 2·Fed 2 실패 경로 귀속·복구 미완료 |
| Cline (#6568) | 5/5 | 100% | 지정된 왕복 실증 및 지침 반영 완료; #7033 비차단 정리 경고는 별도 추적 |
| A급 실행 증거 | 1/5 | 20% | 분모·기존 기록 조사 및 이관 / 71개 현행 증거와 1,376개 표본 검증 미완료 |
| **합계** | **20/35** | **57.1%** | 지정 범위 운영 완료는 Cline 1개 트랙 |

관문 정의: G1 원인·증거 확인, G2 범위가 고정된 설계/소스, G3 회귀시험 및 정확 HEAD CI, G4 변경 유형별 정책에 따른 Main 반영 및 필요한 운영 효과 승인·적용, G5 실제 PC 운영 또는 자연 실행 PASS. 점수는 균등 단계 지수이며 완료까지 남은 시간이나 장애 위험도 점수가 아니다. 해당 없는 관문을 임의 완료 처리하지 않는다.

## 3. 최신 확인 사실

- Controller update #7521: target=actual 97cf5872b1149c5077f0c5e1d76a61c2bacde021, SUCCEEDED; 보호 상태 불변 및 결과 파일 업로드 확인.
- Postcheck #7522: CORE_READONLY_DIAGNOSIS PASS; 운영/provider/D1 쓰기 0, SQLite 미개방.
- 실제 read-only A #7524: STATE_UNKNOWN / LEGACY_RECEIPT_ENVELOPE_INVALID. 완료된 return contract는 영수증 PASS를 뜻하지 않는다. #7524 및 과거 #7184 재실행 금지.
- PR #7630: Legacy envelope 진단 Reader + 테스트 2파일을 Main에 병합(merge commit 7cd006a8229dafe39716cf2a2ad55ad3e1d62ff9). 두 파일은 기존 exact-blob CI 4/4 검증본과 동일하다. 운영 Controller 반영은 별도 B 단계다.
- Archive: #6876 OPEN. R5-11 predicate 21/21은 구조 시험이며 운영 실행 결속 증거가 아니다. 실제 Owner-PC sidecar/receipt/Native lineage 미확정.
- R38: zgmini#2269 OPEN. 12월 12일 패킷은 준비됐지만 실제 Owner-PC JSON 및 R20/R21/R22 파일·manifest·lock·R23 실행계보 미수신.
- Runner: #6851 MERGED. #7631 테스트 전용 변경 Main 병합(2199290fe3880b2e3190d304a2f504f6ea52950f); exact-head Windows 130 assertions 및 CI 4/4 SUCCESS. 실제 Runner 06 연결은 UNKNOWN.
- Provider: 기능별 집계 14/14 API, 22/22 HTTP 확인은 기능 상태 증거다. 별도 통신 기록은 30 hosts / 84 routes / 80 OK / 4 FAILED(SEC 2, Federal Reserve 2). 실패 4개 경로의 요청 소유자와 실제 복구 여부 미확정.
- Cline: #6568 CLOSED; 실제 Run #48989066399, qwen3:8b proposal 검증, JSON/TXT 게시, private delivery 및 GPT 원격 readback 확인. Patch 적용/자동 PR 생성/자동 채팅 재개까지 완료로 확대하지 않는다.
- A급: #6850은 이관을 위해 닫혔으며 현재 전수 PASS를 뜻하지 않는다. 71개 모듈 및 1,376개 기록을 현행 완료로 간주하지 않는다.

## 4. 실행 우선순위

1. **P0 — Legacy proof 분류 완료 / 과거 증거 보류:** B #7642는 target=actual `501284a28dd1411c94721bc2c00fcf5e68463934`, 보호 상태 불변·Workflow 활성·JSON/TXT 확인으로 SUCCEEDED; #7647 post-install `core-status` PASS. A #7649는 `LEGACY_RECEIPT_ENVELOPE_INVOCATION_MISSING` 반환. #7651이 현재 `nativeCore.mode=NATIVE` 및 Native lineage PASS를 재확인했으므로 Legacy 전용 검증은 현재 모드에서 N/A다. #7650은 분류 완료로 종료. 과거 Legacy G5 증거는 UNKNOWN 유지하며 #7649/#7524/#7184/#7634를 replay하지 않는다.
2. **P1 — Archive #6876:** 기존 exact read-only Owner-PC inventory / receipt 출력을 회수한다. Native와 Legacy의 same-invocation/source/cycle/parent-child/exit/result lineage를 확인하고 중복 Archive 억제 여부를 결정한다. 증거 없으면 UNKNOWN 및 보류 유지.
3. **P1 — R38 #2269:** 기존 read-only 패킷의 최신 Blob을 재확인한 후 Owner-PC에서 ZGMINI_PC_HOME=E:\ZGmini\data\pc-writer를 지정하여 R20/R21/R22 inventory, manifest, lock, receipt를 확인한다. 결과에 따라 Native 독립 실행/발행 권한을 설계한다.
4. **P2 — Runner 06:** 소스 및 lifetime/cache 회귀시험은 Main에 반영됐다. 자연 발생 연결/heartbeat/Listener lifetime의 현행 증거를 read-only로 확보한다. 실시간 PASS가 아니면 UNKNOWN 유지.
5. **P2 — Provider:** 기존 실패 기록을 보존하고 SEC/Fed 4개 실패 route의 실제 요청 ID·호출 소유자·시각·오류 귀속을 확보한다. 무근거 재호출·실패 삭제 금지.
6. **P2 — A급:** 71/1,376의 정의와 page/기간/현행성·중복·부분조회 상태를 확인하고 모듈별 PASS/FAILED/UNKNOWN/NOT_OBSERVED를 분리한다. 전 모듈 강제 실행 금지.
7. **DONE 유지 — Cline:** #6568 지정 완료 범위는 재실행하지 않는다. #7033 비차단 cleanup 이슈가 재발하거나 실제 영향이 확인되는 경우에만 별도 처리한다.

## 5. 불변 제약

- 기존 원자료·checked-history·CNN/composite 결과·#2258 E1-R5·R21 append-only 이력 보존.
- Archive/R38이 실제 소비자·게시 소유권을 갖는지 확인하기 전 삭제·폐기하지 않는다.
- V3 pin-only 승인을 runtime effect 승인으로 간주하지 않는다. 기존 승인·manifest·Task/VBS/XML·고정 SHA·guard 우회 금지.
- 공유 Controller B 적용 전 정확한 현행 installed SHA, ancestry, 파일 범위, manifest fingerprint, backup/rollback, shared queue와 승인 검토.
- #7524·#7184 및 terminal BLOCKED Request ID 재실행 금지. UNKNOWN을 PASS로 변환하지 않는다.
- Provider/DB/D1/SQLite/운영 데이터 접근 또는 쓰기는 명시된 read-only 경계 밖에서 수행하지 않는다.
- 신규 Scheduler/Runner/Workflow/수집기/전역 lock·gate·DB schema/backfill 금지.
- 설치·자연 실행·실시간 성공은 원본 JSON/TXT와 독립 readback이 있을 때만 PASS로 판정한다.

## 6. 종료 기준 및 보고

전체 완료는 35/35 관문이 독립 증거로 충족되고, 운영 변경 트랙은 보호 상태·사후검사·자연 실행이 검증된 경우에만 선언한다. 상위 #6846 CLOSED는 보존하며 신규 진행은 후속 PR·#6876·zgmini#2269 및 갱신 문서에 기록한다.

관련 링크: [#6846 원장](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6846#issuecomment-7738582873) · [PR #7630](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7630) · [#6876](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876) · [R38 #2269](https://github.com/ansqhd5774-Choi/zgmini/issues/2269) · [PR #7631](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7631)
\n\n## 7. 2026-12-16 Main 정합성 및 PR 정책 정정\n\n- Main이 이전 문서 브랜치보다 26 commits, 이전 #7530 소스 브랜치보다 158 commits 전진했음을 확인했다. 오래된 기준선의 브랜치를 그대로 병합하지 않는다.\n- #7530은 stale-base 이력으로 보존하고, 현재 Main에서 같은 두 파일만 재적용한 [PR #7630](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7630)을 새 정본으로 사용한다. 정확 HEAD CI 확인 후 일반 소스 PR 병합 절차를 적용한다. PC 운영 설치는 별도 효과 계약이다.\n- 이전 [PR #7615](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7615)는 stale-base로 닫혔고, 현재 Main 기반 문서 [PR #7629](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7629)가 Main에 병합됐다.\n- 일반 소스 PR 병합 지침(PC_AUTOMATION_STANDARD.md, 2026-11-29)에 따라 independent PR review는 필수 Gate가 아니다. 운영 설치·권한·고위험 효과 승인은 기존 정책대로 분리한다.\n

## 8. 2026-12-16 Main 병합 갱신

- #7630 Legacy 진단 Reader 및 fixture 테스트가 Main에 병합됐다. exact source/test Blob은 이전 #7628 CI 검증본과 일치하고, 이전 동일 Blob의 Intake·Development·Sidecar Source·Agent Handoff 4/4 SUCCESS 결과를 근거로 사용한다. PC Controller에는 미설치이며 실제 receipt A는 미실행.
- #7631 Runner lifetime/cache test-only 변경이 Main에 병합됐다. Exact-head CI Intake #49588212901, Development #49588212735, PC Work Monitor Windows #49588212904, Agent Handoff #49588212850 4/4 SUCCESS; Windows PowerShell 5.1 130 assertions PASS. 실제 Runner 06 연결은 UNKNOWN.
- 이전 #7530/#7628/#7437 및 문서 #7615 PR은 stale/superseded로 종료됐다. 최신 정본은 Main의 이 문서와 #7630/#7631 병합 커밋이다.
- Legacy 및 Runner의 Main 통합 관문 G4를 완료로 반영하여 전체 점수를 20/35 = 57.1%로 갱신. 양 트랙 G5 실제 운영 관측은 OPEN.


## 9. 2026-12-16 Legacy Reader overlay 최신 정합성 및 B 상태

### 소스·승인 메타데이터
- Reader 진단 소스 PR #7630은 Main MERGED (merge commit `7cd006a8229dafe39716cf2a2ad55ad3e1d62ff9`). 6개 envelope predicate별 sanitized fail code 및 회귀시험이 포함된다.
- 운영 target은 `501284a28dd1411c94721bc2c00fcf5e68463934`; installed preimage `bf85f35fa76b058d800231666ef71f74defa2289`의 직접 자식이며 변경 파일은 `controller/legacy-core-invocation-readonly.mjs` 1개다.
- 첫 B 요청 #7634는 `UPDATE_FILE_SHA256_INVALID`로 실행 전 차단됐다. 원인은 manifest의 allowFiles.sha256에 Git blob SHA-1 40자리를 raw-file SHA-256 64자리 대신 사용한 것이다. 실제 raw Reader SHA-256은 `0b84010016f344c88b3c1adeace478365869b8ce56077a96a6ff02a4b719e0c8`이다. #7634는 terminal BLOCKED 이력으로 보존하며 replay하지 않는다.
- PR #7640은 manifest/pin 두 파일의 해시와 selective-source provenance를 수정해 Main에 병합됐다 (merge commit `a8e2ef3adb93bbeef7c77d3cb9b2c8ca3e935040`). 수정 raw manifest SHA-256 `98eb7011701151a62e9a653dc0ecaa59d0644194a15c3b9e6d21990e86ccd116`, allow-file fingerprint `5365f95f184120f01c7718e88ec92b629dd2a8cb299a1abec15f186025c695f5`. Pin/manifest의 preimage, target, sourceMainSha, approvalRef, file SHA가 Main 재조회에서 모두 일치.
- PR #7640 exact-head 승인 preflight, Intake, Development, Agent Handoff CI 4/4 SUCCESS. 승인 preflight는 6 tests PASS / 0 fail 및 import closure 98 modules PASS. 병합 후 Approval Event Intake 및 Independent CAS Source Tests도 SUCCESS.

### 현행 설치 preimage와 요청
- 새 read-only Controller A #7641은 `OPERATING_AUDIT_READONLY_VERIFIED` PASS, actualExecutionSha `bf85f35fa76b058d800231666ef71f74defa2289`를 확인했다. Watchdog/standby pair, supervisor, postcheck ledger, runner smoke ledger, controller file evidence VERIFIED; operational/provider/D1 writes 0, SQLite unopened. [#7641 result](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7641#issuecomment-7742908989)
- 이전 B 이력 #7618 SUCCEEDED와 #7619/#7620 PASS는 동일 preimage의 이전 시점 증거다. #7641은 #7634 이후 현행 preimage를 재확인한 최신 관측이다.
- B #7642 (`pc-update-68460000-0000-4000-8000-202612160002`) SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED; target=actual `501284a28dd1411c94721bc2c00fcf5e68463934`, protectedStateUnchanged=true, workflowEnabled=true, report JSON/TXT VERIFIED. [#7642](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7642#issuecomment-7743226017)
- Post-install A #7647 `CORE_READONLY_DIAGNOSIS PASS`, actualExecutionSha=`501284...`, returnContract COMPLETE/DELIVERED; Native selected/active/completed lineage verified; operational/provider/D1 writes 0, SQLite unopened. [#7647](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7647#issuecomment-7743296750)
- Legacy proof A #7649 returned `STATE_UNKNOWN / LEGACY_RECEIPT_ENVELOPE_INVOCATION_MISSING`, COMPLETE/DELIVERED, effects 0. #7651 independently reconfirmed `nativeCore.mode=NATIVE` and Native lineage PASS. This is a Legacy-only proof not applicable to the current Native runtime, not a Native Core failure and not Legacy PASS. Use #7651 `core-status` for current Native status; do not replay #7649/#7524/#7184.
- #7650 closed as classification resolved. Historical Legacy G5 remains UNKNOWN until a genuine Legacy-mode invocation is observed or the requirement is formally retired. [#7650](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7650)
- Overall progress remains **20/35 = 57.1%**; G5 is not awarded from Native-mode evidence.
- 전체 진행률은 여전히 **20/35 = 57.1%**다. Legacy G4(Main source 및 승인 metadata 통합)는 완료됐으나 G5(운영 Reader 설치 후 신규 A proof)는 아직 미완료다.


## 10. 2026-12-16 Archive / R38 최신 Main 정합성 조사

### Archive #6876
- Current Controller Main: `fb72911daa82c964efcbe57176faa13cababe452`; installed Controller SHA recorded after #7642: `501284a28dd1411c94721bc2c00fcf5e68463934`.
- Historical Legacy/Archive overlay R3 is 1 ahead / 8,372 behind current Main; historical R8 is 3 ahead / 8,367 behind. Both are stale selective overlays tied to older preimages. Do not merge, replay, or install them.
- PR #7166 (12-file Legacy/Hybrid source stack) remains OPEN/unmerged/non-mergeable, 15 ahead / 830 behind current Main. PR #7310 is closed unmerged/superseded. Neither is a current installation path.
- The prior R3 TEMP packet and hosted CI results are source/fixture evidence; no exact Owner-PC combined TEMP stdout/JSON is present in #6876. No Archive transition or retirement is authorized.
- Latest reconciliation record: [#6876 comment](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876#issuecomment-7759071370).

### R38 #2269
- Current zgmini Main: `50511618c76fc1da69ade646e0226ad169bbe025`.
- R38 branch `fix/2269-earnings-r38-native-compatibility-20261212` is 5 ahead / 50 behind (diverged). Its only delta from Main consists of the R38 inventory design and read-only Owner-PC packet; do not blindly sync unrelated Main commits.
- Immutable packet `tools/operator-packets/INSPECT_R38_R23_INSTALLED_SIDECARS_READONLY.ps1`, Blob `78c6284a04ed8d50816e5bae573ecd68e398cfe0`, is unchanged. Static review confirms intended read-only scope: no file writes/deletes, task/process starts, provider calls or DB access; reparse-point content reads are blocked. `-IncludeSource` is needed for sidecar source bytes.
- Owner-PC JSON and exact R20/R21/R22 bytes/hash/manifest/lock plus R23 receipt are still absent; installed state, append/readback and producer lineage remain UNKNOWN.
- Latest reconciliation record: [zgmini#2269 comment](https://github.com/ansqhd5774-Choi/zgmini/issues/2269#issuecomment-7759072065).

**Decision:** keep Archive and R38 independent. No source/manifest/Task/VBS/XML/schedule/Archive/sidecar/DB/D1/provider/production-data change until the exact external evidence is received and analyzed. The total score stays 20/35 = 57.1%; the score does not award either workstream an operational PASS.


## 11. 2026-12-16 Runner 06 evidence-return correction

### Observed A results
- #7687 `process-service-task-inventory-readonly`: engine operation `SERVICE_TASK_INVENTORY_COLLECTED` PASS; return contract INCOMPLETE because service/task state fields were omitted. It is not a Runner 06 health PASS. [#7687](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7687#issuecomment-7759177338)
- #7688 `process-inventory-readonly`: operation PASS / return contract COMPLETE; 658 total processes, 173 selected, detail list truncated. Native Core selected/active/completed lineage PASS. Public projection omitted process names, so Runner.Listener/Worker could not be identified and live Runner 06 remains UNKNOWN. [#7688](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7688#issuecomment-7759194563)
- Both returned zero operational writes, provider calls and D1 writes. Original A requests are preserved; do not replay.

### Root cause and source correction
- Independent A `executeIndependentJob` treated an existing `{value, returnContract}` technical evidence envelope as a raw result and projected it again. The extra `/value` path depth bypassed bounded service/task name/state projection. Process executable names also lacked an explicit allowlist, and the fixed task fingerprint state was not explicitly exposed.
- PR #7709 merged Main as `813ee3aa8ca92b61a4bc41deb86ac08ff90fbd5e`.
- Updated the independent projection, A receipt runtime, Controller's embedded generated projection block and regression tests. Process names are exposed only from the fixed executable allowlist; unknown names remain omitted and mark evidence incomplete.
- Exact-head CI: Independent CAS source-only SUCCESS, Independent CAS Windows SUCCESS, D05 read-only SUCCESS, Intake SUCCESS, Development SUCCESS, Agent Handoff SUCCESS (**5 workflows / 6 jobs as configured; all terminal success**).

### Installation boundary
- #7706 last successful Watchdog install: source SHA `23b0e16fba0dbfec501cde51addb657adb0b65e0`, manifest `4278658d6111fe6b74c20018b7c720191099ce4e2b5dd655760678d5f878a0d2`, `SUCCEEDED / INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED`, `HEALTHY_AFTER_RELEASE`. [#7706](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7706)
- #7706 approval explicitly preserved all 19 installed CAS modules and replaced only Watchdog startup/recovery code. It does not authorize changing `tools/independent-cas-watchdog-runtime.mjs` or `tools/independent-cas-projection.mjs` in the installed 19-module bundle.
- Thus PR #7709 is Main source + CI complete, but the installed Watchdog still reflects pre-#7709 module bytes. No new 19-to-19 installation request has been submitted.
- Read-only current-bundle preimage #7711 PASS/COMPLETE on PC-04. Installed source SHA `1a7abae88751aca3c3c1c777ce5166b6f999bc36b25e395adf4ecede7bed2f60`; manifest `e61fad6ec39630f0d9d26b3da25071f9d9a6def3cb68a65564e31d5391fc6607`; bundle manifest `86fbfcafc65959c6e5feaad340b073968eb7a80b78f1e7614e8fc7f8bcd34941`; all 19 module hashes read; ACL and external runtime pins verified; active transition markers empty; effects 0. [#7711 receipt](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7711#issuecomment-7762191062)
- Exactly two of 19 installed module hashes differ from Main: projection installed `5f46f2e590f1cf08699971ba4500bf9c1920858b2552f586cf34f1f89632db17` vs Main `68e540bcdd3ccc3104c27cea8b94db01389c0d8bb1f7fde066a089741f2df20d`; watchdog runtime installed `8bbca0bbb64828d9c081df883a7a88f74e886c0f503116215e42a5f4a8b5a35d` vs Main `7a5b460724d462025d6ed0a821c88df40143c199070275ecbdb3536e5ec1f46d`. Other 17 bytes match.
- #7711 is a read-only preimage receipt, not install approval. #7706 cannot be reused because it explicitly preserves all 19 CAS module bytes. A distinct exact 19-to-19 activation manifest/approval is required; no B installation request is submitted.

**Progress:** remains 20/35 = 57.1%. Runner 06 remains 4/5 with G5 UNKNOWN. Source CI does not establish installed delivery or current Runner connectivity.


## 12. 2026-12-16 Runner 06 current bundle preimage result

- #7711 requestId `6846b600-0000-4000-8000-202612160001` completed PASS/COMPLETE on `zgmini-pc-04`; the exact 19-module preimage, Watchdog source, install manifest, bundle manifest, ACL and external runtime pins were read. No install/effect authorization was returned. [Receipt](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7711#issuecomment-7762191062)
- Installed preimage: source `1a7abae88751aca3c3c1c777ce5166b6f999bc36b25e395adf4ecede7bed2f60`; manifest `e61fad6ec39630f0d9d26b3da25071f9d9a6def3cb68a65564e31d5391fc6607`; bundle manifest `86fbfcafc65959c6e5feaad340b073968eb7a80b78f1e7614e8fc7f8bcd34941`.
- The only two module hashes differing from Main are the independent projection and watchdog runtime files; remaining 17 module hashes match. ACL verified, active transition markers empty, installedModuleCount 19, newModulePresent false, aclWrites 0, executionAuthorized false, installationAuthorized false.
- This closes the missing preimage observation only. New exact 19-to-19 activation approval is still required. Existing #7706 approval cannot be repurposed because it preserves all 19 module bytes.


## 13. 2026-12-16 Provider/HTTP activity A readback and return projection correction

### Read-only source evidence
- #7714 corrected read-only A used `provider-activity-runtime-readonly` against the fixed local `collection-events.jsonl` only. It returned `PROVIDER_ACTIVITY_OBSERVED` / PASS and `returnContract=COMPLETE` on actual Controller SHA `0d335722bb1d86dafeea886ff951df2236ec5c2b`.
- Observed scope: 14-day window; 9,802 log lines; tail 3,103,712 bytes; 32 observed hosts; no tail/line truncation; 0 invalid rows; 0 duplicates; provider calls 0; operational writes 0; D1 writes 0; SQLite unopened. [#7714 result](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7714#issuecomment-7762378073)
- #7713 is retained as a separate pre-execution BLOCKED request because my request used the wrong `sourceRepository`; it was not replayed. [#7713](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7713#issuecomment-7762355916)
- The old installed projection discarded public `hosts[].host`, `lastRunStatuses`, `lastRunResponses`, `statusCounts` and `http` summary buckets. Thus #7714 is not sufficient to attribute the four historic SEC/Fed failed routes or prove their recovery.

### Source correction
- Issue #7715 and PR #7717 added a bounded public projection: public DNS hostnames validated by the existing reader allowlist; fixed HTTP response keys (100–599, `NETWORK_ERROR`, `PROVIDER_QUOTA_GUARD`); fixed count buckets; enumerated `monitoringState` / `lastOutcome`. Invalid or unknown values make the return contract INCOMPLETE.
- Controller embedded and Independent CAS projection copies remain byte-identical; double-normalization, positive field-preservation and invalid-host/unknown-key regression tests added.
- PR #7717 merged Main as `4fda763bee09125e4c34e0370aa91ad0dd870cea`. Independent CAS source-only + Windows, D05 Readonly, Intake, Development and Agent Handoff CI all SUCCESS (5/5). [PR #7717](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7717)
- #7715 source acceptance is CLOSED. This is source/Main completion only; installed Controller remains at the older projection.

### Operating boundary and remaining proof
- Current installed Controller A #7714 still omitted host and response-code fields. Do not replay it against the unchanged installation.
- Applying `controller/core-source-context.mjs` requires a new exact installed-Controller preimage, selective manifest/pin and separate explicit B approval. Existing #7706 approval covers Watchdog startup/recovery only and cannot authorize this Controller source update or the 19-module bundle changes. No B request/install has been submitted.
- The existing activity reader stores host-level HTTP status only; it does not retain URL paths or endpoint-level route identifiers. Even after projection repair, route attribution is limited to host/status evidence. Do not claim path-level SEC/Fed attribution unless a separate existing authorized route-level record is found.
- Preserve the historic 4 FAILED route records and their request/time evidence. No provider retry, alert deletion, forced collection, schedule or DB/D1 mutation.

**Score unchanged:** Provider/HTTP remains 4/5, G5 OPEN. Overall remains **20/35 = 57.1%**.


## 14. 2026-12-16 Controller projection selective candidate — exact installed preimage

### Candidate prepared; not installed
- Latest installed Controller execution SHA confirmed by provider A #7714: `0d335722bb1d86dafeea886ff951df2236ec5c2b`.
- Preserved candidate branch: `codex/6846-controller-evidence-projection-0d335-20261216`.
- Candidate commit: `b7fc2abb0244f87d23687dee1ef81ff7e846633c`, direct child of the exact installed SHA (1 ahead / 0 behind).
- Exact tree delta: one modified path only, `controller/core-source-context.mjs` (+53 / -0). No config/operation registry/Task/schedule or other Controller file changed.
- Candidate file Git Blob matches Main's `0c82a6986035451fd87d07754efbfb8bc8ad3fc6`, which contains the source correction already tested and merged by #7717. It combines the previously Main-validated Runner process/task allowlist, the Provider public host/status/count projection and fixed technical stage handling.
- Temporary preimage-based PR #7720 was closed unmerged; it was for exact source-delta inspection only and is not a Main integration PR. Candidate branch is retained.
- Parent checkpoint: [#6846 candidate/preimage record](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6846#issuecomment-7762758869).

### Required before any installation
- Do not create or submit a Controller B request from this candidate until a separate explicit B scope approval exists, including exact manifest/pin, source/file hashes, original CAS, backup/rollback, lease and postcheck.
- Existing #7706 is Watchdog-only and protects the 19 CAS module bytes; it is not approval for this Controller projection file.
- After approval, only the single allowlisted Controller path may be updated from this exact installed preimage; then independently read back actual SHA/protected state/report and perform a new read-only A for process/service/task and Provider evidence.
- No deployment, Provider call, DB/D1 write, Task/schedule, Alert/UI, history or production data change has occurred.

**Progress remains:** Runner 06 4/5 with G5 UNKNOWN; Provider 4/5 with G5 OPEN; overall **20/35 = 57.1%**.

## 15. 2026-12-16 Archive A, current-feed return and V3 digest classification

### Actual read-only Owner-PC result
- Existing registered A operation `fear-greed-archive-status` was executed once as #7745; operation result PASS / `FEAR_GREED_ARCHIVE_READONLY_DIAGNOSIS`, actual Controller SHA `0d335722bb1d86dafeea886ff951df2236ec5c2b`. Technical return contract is INCOMPLETE for `/local/currentPublic/status`; keep both facts. [#7745 receipt](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7745#issuecomment-7766003503)
- Installed `archive-run.mjs` raw SHA256 is `894411dea16462c4ee305f7ec80102d81662063f5f76c8a8384f04977e860ac3`, matching historical V3 preimage evidence in #6876 R5-09. VBS / archive-core R10 / verified-checks R10 matched their recorded pins. The old classifier reported V3 as CHANGED only because its known-generation list omitted this digest.
- Original feed: 2,523 points, latest 2026-12-16; composite: 204 points, latest 2026-12-16; checked-history: 161 points, latest 2026-11-30. Alignment remains `HISTORY_DIVERGENCE`; sidecar ledger is UNATTESTED with no attributable status/code/firstFail/lastPass. Do not infer Archive failure or success from these facts.
- R38 auto-dispatch file is present at SHA256 `4346e5e4406f893ede75e994e3a1e7253bde2bb8eacd7656b365e3a82e3704f1`. This is presence/hash only, not R23 dispatch or publication proof. Original R38 inventory #2269 still reports `researchEarningsRiskProvisionalR23=null`.
- A result effects: operationalWrites/providerCalls/d1Writes=0; scope READ_ONLY_NO_PROVIDER_NO_PUBLICATION.

### Source corrections integrated
- PR #7747 added exact-path evidence projection for `local.currentPublic.status='verified'`, finite 0–100 score and positive safe-integer `storedAt`; Controller and Independent CAS generated copies remain byte-identical. Exact HEAD CI D05/Intake/Development 3/3 SUCCESS; Main merge `ac0885c531c55317343a192b018c97ad3c0106c9`. [PR #7747](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7747)
- PR #7752 added the observed installed V3 digest to the Archive reader's static source-attribution list only; it does not authorize execution, replace the sidecar protection gate or approve source. Exact HEAD CI PC Process Inventory Source/Agent Handoff/Intake/Development 4/4 SUCCESS; Main merge `915d1d9999fb0c58a310a0330e12648384e6dc93`. [PR #7752](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7752)
- Neither source merge changes installed Controller SHA or the prior #7745 receipt.

### Exact installed-preimage candidate / shared B constraint
- Current installed Controller SHA observed by #7745: `0d335722bb1d86dafeea886ff951df2236ec5c2b`.
- Candidate branch `codex/6846-controller-evidence-projection-live-0d335-20261216`, commit `c892133bde10ffa3e0e1201b2f7f5df4ba26ec65`, is exactly one direct child and changes only `controller/core-source-context.mjs` (+62/-0). Candidate Blob `80246875a7d5236eca60672dd46d92aed0d809e8` equals current Main; it carries Runner, Provider and CNN current-feed projection fixes already Main-tested. Source-only PR #7749 is not to be merged to Main.
- No B request for this candidate was submitted. Existing #7726 failed with `DRAIN_WAIT_TIMEOUT`; successor #7731 remained QUEUED at last observed receipt; #7735 is carrying the shared-intake recovery investigation. Do not reuse those request IDs, bypass six-seat drain, stop Runner/Supervisor, remove leases or submit an overlapping Controller B. [#7735 latest recovery evidence](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7735#issuecomment-7766112072)

**Progress remains 20/35 = 57.1%.** These are source/CI and read-only diagnostic advances only; no operational G5 was newly satisfied.
## 16. 2026-12-16 Archive post-lock CAS integrity correction

### Source defect and correction
- In the previous `coordinate7735ArchivePlan()` post-acquire path, `ports.assertOwned()` and a fresh `installLockHeld=true` readback were followed by rewriting the snapshot to `installLockHeld=false` before reusing `prepare7735ArchivePlan()`. That made the second CAS evaluate a synthetic unlocked snapshot instead of the actual held-lock observation.
- PR [#7773](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7773) corrected this in Main merge `d35e410cc90fcbb1aef3044038d2cb14a398c62f` (source HEAD `442535ff6a712a0c182a610624fc5f82d70e7211`).
- Preflight now accepts a held-lock snapshot only with explicit `ownerLockVerified=true`; the transaction sets it only after `ports.assertOwned()===true`. The actual `installLockHeld=true` readback is preserved. `installLockRecoveryRequired` must remain false. Default preflight still requires no lock.
- Added focused regression for default reject / Owner-attested held-lock pass / recovery-required held-lock reject.

### Exact-head source validation
- Intake focused regression [Run 49775859786](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49775859786): SUCCESS.
- Development lifecycle [Run 49775859863](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49775859863): SUCCESS.
- Agent Handoff PR Evidence [Run 49775859849](https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/49775859849): SUCCESS.

### Operational boundary
- This resolves a source-level false CAS input, not the #7726 shared-intake drain or Stage/Backlog recovery itself.
- No Owner archive adapter, archive authorization or execution grant was added. No Stage/Backlog rename, deletion, Claim/lease change, Controller installation, Runner stop, Task/schedule, DB/D1/Provider or production-data effect occurred.
- #7735 remains OPEN. Latest Owner `--prepare` after #7770 and original Effect Claim CAS readback remains required; even `EVIDENCE_READY` is read-only readiness and not permission to archive.

**Integrated score remains 20/35 = 57.1%; no operational G5 was newly satisfied.**

## 17. 2026-12-16 #7735 Owner lock retention correction

- PR [#7776](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7776) merged Main as `3c19cc6eac832747e89f82602b645b366f03d76b` from exact source HEAD `9f22c18e029b40c7970ba60fbe5e9f6d974a0ba0`.
- Exact-head CI: Intake `49777548342`, Development lifecycle `49777548444`, Agent Handoff `49777548328` — all SUCCESS.
- Corrected a failure-path gap: lock acquisition alone no longer permits release. The transaction separately records successful Owner attestation and fresh held-lock readback; unless both are verified, the acquired lock is retained. Journal/partial-effect failures continue to retain it.
- The change remains source/test only. No Owner archive filesystem adapter, archive authorization, Stage/Backlog move, claim/lease mutation, Controller install, Task, Runner or production effect was added.

**Integrated score remains 20/35 = 57.1%; no operational G5 changed.**

## R3-14 — 2026-12-17 KST: shared Controller recovery completion and current boundaries

This update supersedes only the stale shared-intake recovery blockers in R3-13. Earlier execution records and evidence remain historical and unchanged.

### Shared Controller recovery: resolved for the successor installation
- The original #7726 request remains a preserved terminal `BLOCKED / DRAIN_WAIT_TIMEOUT` record; it was not replayed. The intervening #7735 Owner-archive workaround/source-only path was not used to move or delete Stage/Backlog files.
- PR #7802 merged the narrow `verifiedUntouchedControllerSuccessor` correction: when the original waitForDrain request timed out before backup/transition, intake was restored, only pre-staging artifacts and a closed Backlog remained, and the real backup/transition/lease artifacts were absent, a normal successor could proceed. This removes the stale “must archive Stage/Backlog first” blocker; it does not weaken the six-seat drain or authorize unrelated file movement.
- The successor maintenance request #7807 (`pc-update-77160000-0000-4000-8000-202612160004`) completed `SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, target=actual Controller SHA `32ffa23f39c49a369be5e2569b01229cb75264b7`, protected state unchanged, Workflow enabled and report upload verified. The read-only postcheck #7813 returned `PASS / CORE_READONLY_DIAGNOSIS`; duplicate seat reuse is not a second execution. The source receiver fixes #7732/#7802/#7805/#7808 and receiver update #7809 were applied as recorded in #7735.
- Therefore #7726/#7731 shared recovery is no longer a blocker to independent follow-on work. Do not repeat Owner `--prepare`, recreate the archive workaround, replay #7726/#7731, or resubmit #7807.

### Exact current Controller projection boundary
- Current installed Controller execution SHA recorded by #7807/#7813: `32ffa23f39c49a369be5e2569b01229cb75264b7`.
- Git tree comparison for `controller/core-source-context.mjs`: installed-commit tree blob `5186a74c6724f77833c4fcc65e623eacfbd88604`; current Main blob `80246875a7d5236eca60672dd46d92aed0d809e8`. They differ. This proves the installed source commit tree predates the latest Runner/Provider projection code; it is not an on-disk Windows byte readback.
- The former direct-child candidate based on `0d335722...` is stale after #7807. Any future selective candidate must be rebased from the exact current installed preimage and retain the one-file scope, manifest/source hash checks, CAS, backup/rollback, maintenance lease and postcheck. No new Controller B was created or authorized by this documentation update.

### 7-track score and remaining distinctions
- Overall remains **20/35 = 57.1%**: Legacy 4/5, Archive 1/5, R38 1/5, Runner06 4/5, Provider 4/5, Cline 5/5, A-grade 1/5.
- #7813 is a successful Core read-only postcheck, not by itself a Runner06-specific Listener/process-name/lifetime proof. Keep Runner06 G5 UNKNOWN until the existing bounded inventory evidence binds the exact Listener identity and fresh heartbeat/lifetime.
- #7714 remains a historical host-level Provider read; it cannot attribute four route-level failures. #7717 projection source is in Main, but the #7807 installed Controller tree still has a different `core-source-context.mjs` blob. Keep Provider G5 OPEN and the historic SEC 2 / Federal Reserve 2 failures preserved; no retries or alert deletion.
- Archive #6876 and R38 zgmini#2269 remain independent OPEN workstreams. Do not combine their execution, approval, source or receipt lineage with the resolved #7726 Controller recovery.

### Next actions
1. Continue Archive only from #6876's exact installed-source and same-run Task→VBS→Core→Archive evidence; preserve V3, Task/VBS and checked-history until consumer ownership and ledger attribution are established.
2. Continue R38 only from the exact Owner-PC installed R20/R21/R22 source/manifest/lock and same-run R23 dispatch/append/readback evidence; no sidecar execution or inferred PASS.
3. Refresh Runner/Provider evidence only through the existing approved bounded read-only path after any exact installed-preimage update; no new B without its own exact effect approval and complete rollback contract.
4. Keep A-grade 71/1376 as an evidence-definition/sample task, not a bulk execution request. Cline #6568 remains complete.

No production data, Task/schedule, Provider, DB/D1, Cloudflare, Archive or R38 execution/write was performed by this update.


## R3-15 — 2026-12-17 KST: A-grade denominator reconciliation

The earlier `71 modules / 1,376 ledger entries` remains a historical monitor observation from #6850; its authoritative source population, paging, retention window and request/evidence schema have not yet been recovered. Do not reinterpret it as the current Controller operation registry.

- #6737 R2 independently records a different snapshot: 84/84 registered entries and 1,325/1,325 ledger rows, explicitly described as installed/state-row checks rather than per-module execution PASS. This does not validate or replace #6850's 71/1,376 population.
- Current Main `config/operations.json` at commit `133f21bd6ef8089e7beecc26be092602fb914ff1` contains 85 A-grade operation registrations. At the parent source snapshot `3e59305f73a16c6eb9036e07e89b35b11eb5ef10`, the file contained 84 entries. The latest commit adds `cline-development-isolated-verify`; its exact-head Independent CAS Source Tests run `49841802566` succeeded. These are operation registry entries, not proof that the 71 module inventory or 1,376 ledger entries use the same definition.
- Therefore no denominator conversion, 71→85 substitution, 1,325→1,376 reconciliation, or PASS promotion is justified. Keep A-grade at 1/5 until the exact monitor/original ledger source, scope/version, pagination and row identity can be recovered and compared.

Next evidence must be a bounded read-only original source/ledger definition or an existing A receipt that explicitly exposes the denominator, page/window/cursor and unique row identity. No bulk A execution, new polling, or synthetic records.


### Exact historic monitor snapshot (from the pre-R3-14 ledger)
#6850 was recorded as current PASS **4/71**, prior-inclusive PASS **13/71**, observed **15/71**, and ledger **178 valid / 1,376 total** at the original observation. These are the exact values to reconcile, not a current inventory. The source result and row identity mapping remain unavailable. Do not infer that 1,198 rows are failures; excluded, absent, partial, stale and unobserved states have not been resolved.
