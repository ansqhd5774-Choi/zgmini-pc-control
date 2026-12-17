# #6846 남은작업 실행목록 — 2026-12-16 KST

> **2026-12-17 종결 정정 (우선 적용):** #6846 담당 범위는 R10-07에 따라 2026-12-12 100% 종료되었으며 12/17 재개는 철회했다. 아래 20/35 및 잔여 목록은 역사적 후속 조사 집계이며 #6846의 재개·추가 실행·완료 Gate 근거가 아니다. #6876 및 zgmini#2269는 독립 담당 범위로 유지한다. 기존 유효 증거와 설치는 보존한다. [원래 종료 원장](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6846#issuecomment-7646850018) · [정정 기록](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6846#issuecomment-7802336010)


> [계획서](6846-corrected-plan-20261211.md)와 [통합원장](6846-progress-ledger-20261215.md)의 57.1%(20/35) 기준. 완료 시 원본 Issue/PR 결과와 이 파일을 함께 갱신한다.

## P0 — Legacy receipt 운영 적용·재판독
- [x] PR #7630 Legacy diagnostic Reader/test Main 병합, exact Blob CI 4/4 검증.
- [x] 실제 installed SHA 및 공용 B 대기열 재조회: #7641 fresh read-only A PASS, actualExecutionSha `bf85f35fa76b058d800231666ef71f74defa2289`.
- [x] selective target `501284a28dd1411c94721bc2c00fcf5e68463934` direct child of installed preimage; exactly one changed Reader file.
- [x] #7634 차단 원인 확정: allowFiles.sha256에 Git blob SHA-1 40자리 사용, 계약은 raw-file SHA-256 64자리. #7634 terminal BLOCKED / UPDATE_FILE_SHA256_INVALID, no install. Do not replay.
- [x] PR #7640에서 approval metadata 2파일 수정 및 Main 병합. Correct raw file SHA-256 `0b84010016f344c88b3c1adeace478365869b8ce56077a96a6ff02a4b719e0c8`; file-set fingerprint `5365f95f184120f01c7718e88ec92b629dd2a8cb299a1abec15f186025c695f5`; raw manifest SHA-256 `98eb7011701151a62e9a653dc0ecaa59d0644194a15c3b9e6d21990e86ccd116`.
- [x] Main readback confirms pin/manifest installedSha, targetSha, sourceMainSha, approvalRef and allowFiles hash all agree.
- [x] PR #7640 exact-head Approval Preflight 6/6 and import closure 98 modules PASS; Intake, Development and Agent Handoff SUCCESS; post-merge Approval Event Intake and Independent CAS Source Tests SUCCESS.
- [x] 신규 corrected B #7642 단회 접수: requestId `pc-update-68460000-0000-4000-8000-202612160002`; labels pc-maintenance / pc-controller-update / pc-independent.
- [x] #7642 terminal SUCCEEDED: target=actual `501284...`, protected state unchanged, Workflow enabled, JSON/TXT upload VERIFIED.
- [x] fresh post-install `core-status` A #7647 PASS, actualExecutionSha `501284...`, COMPLETE/DELIVERED, Native lineage verified, operational/provider/D1 effects 0, SQLite unopened.
- [x] Legacy proof A #7649 returned `STATE_UNKNOWN / LEGACY_RECEIPT_ENVELOPE_INVOCATION_MISSING`; #7651 confirmed current `nativeCore.mode=NATIVE`. The Legacy-only proof is not applicable to the current Native runtime; not a Native failure and not a Legacy PASS.
- [x] #7650 closed with this classification. Use #7651 `core-status` for current Native status. Do not replay #7649/#7524/#7184/#7634.
- [ ] Historical Legacy G5: retain UNKNOWN until a genuine Legacy-mode invocation/receipt is observed or this historical requirement is formally retired.
- [ ] producer/consumer 실제 schema와 대조하고 필요한 경우에만 최소 수정.
- **완료 기준:** A가 PASS / LEGACY_CORE_INVOCATION_PROOF_VERIFIED 반환하거나, 실제 실패 원인을 증명하고 보수적 해결 방향 확정. 동일 실행의 Core/Legacy/receipt binding 확인.
- 근거: [PR #7630](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7630) · [PR #7640](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7640) · [#7641](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7641) · [#7642](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7642)

## P1 — Archive successor / sidecar 전환 (#6876)
- [ ] 최신 #6876 연구 브랜치와 Windows packet Blob을 재조회해 exact SHA 고정.
- [ ] Owner-PC read-only packet으로 archive-run 및 R20/R21/R22/Task/VBS/manifest/lock의 허용 정보와 receipt 회수. 대상 경로와 hash가 current installed source를 고정하는지 선검증.
- [ ] Native Core / Legacy Archive의 parent-child PID, creation time, source HEAD, config hash, Core cycle/runId, exit/status, result hash를 same invocation으로 묶는다.
- [ ] Native 저장/게시 완료 여부와 Archive의 독립 consumer·history·public output 소유권 확인.
- [ ] V3 pin-only를 runtime effect approval로 해석하지 않는다. 필요한 경우 별도 effect approval / trust root / one-shot anti-replay / restore 계약 설계 및 독립 검토.
- [ ] stale/mismatch/unknown/rollback/failure propagation/historical data preservation 회귀시험.
- [ ] 승인 뒤에만 backup/rollback, protected hash, fresh postcheck, natural scheduled execution 검증.
- **완료 기준:** 실행 계보·전환 결정·정확 effect approval·독립 회귀 PASS·자연 실행 후 Native/Archive history 및 CNN/composite preservation 확인.
- 금지: Task/VBS/XML 임의 변경, Archive 삭제, forced collection, history backfill, provider/DB/D1 부수 효과.
- 근거: [#6876](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6876)

## P1 — R38 Native 호환 (#2269)
- [ ] 전용 branch의 Main ancestry 및 INSPECT_R38_R23_INSTALLED_SIDECARS_READONLY.ps1 exact Blob 재검증.
- [ ] Owner-PC read-only inventory에서 Native 경로와 동일한 ZGMINI_PC_HOME=E:\ZGmini\data\pc-writer 사용.
- [ ] R20/R21/R22 source bytes·SHA·manifest·lock·mtime·receipt 및 Core dispatch envelope 허용 필드를 회수.
- [ ] R21 append/readback 성공, R22 lock의 실행 소유, R23 receipt same invocation 여부 분리 판정.
- [ ] R38 BEGIN APPROVED_CONFIG_DRIFT를 Archive SOURCE_SHA_CHANGED와 독립적으로 분석.
- [ ] #2258 E1-R5와 R21 append-only history, 500 Companyfacts 공유 경로를 보존한 Native execution/publication contract 설계.
- [ ] 별도 승인 최소 변경의 격리 회귀·성능·rollback 검증.
- [ ] 승인 설치 후 natural scheduled execution의 새 관측과 public API 재조회.
- **완료 기준:** Native 실행·발행 계약, 독립 회귀, 정확 설치, 자연 실행, 새 public API 관측.
- 금지: 신규 SEC collector, forced scan, 날짜 위조, config.source 임의 수정, lock 완화, duplicate publication, #2258 변경.
- 근거: [zgmini#2269](https://github.com/ansqhd5774-Choi/zgmini/issues/2269)

## P2 — Runner 06 live status
- [x] PR #7631 Runner lifetime/cache 회귀테스트 Main 병합 완료. Exact-head CI 4/4, Windows 130 assertions PASS.
- [ ] 최신 Controller/monitor source와 Runner 06 Listener identity/start-time/heartbeat read-only 확인.
- [ ] full-log vs tail400/cache expiry/Listener lifetime 차이가 현행 운영 데이터에서 재현되는지 확인.
- [ ] 신규 연결 근거 없으면 UNKNOWN 유지. 과거 CONNECTED_RECORDED를 current live PASS로 표시하지 않는다.
- **완료 기준:** fresh heartbeat/connection record가 정확한 Listener lifetime에 결속되고 승인된 판정 로직과 일치.
- 근거: [PR #7631](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7631), [PR #6851](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6851)

## P2 — Provider/HTTP 실패 4 routes
- [ ] 4 fingerprints / 74회 404 이력과 30 hosts / 84 routes / 80 OK / 4 FAILED를 구별하고 원본 시각/request ID 확인.
- [ ] SEC 2·Fed 2 실패 경로의 호출 owner, operation, response code, retry/repair owner 식별.
- [ ] API 14/14·HTTP 22/22 functional state와 transport 80/84 상태를 다른 지표로 유지.
- [ ] 실제 승인·호출 근거 없는 재시도 금지. 기존 실패 이력 삭제 금지.
- **완료 기준:** 각 4개 route에 owner·원인·복구 또는 지속 실패 사유를 연결한 증거.
- 근거: [#6845 final verification](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6845#issuecomment-7622386712)

## P2 — A-grade denominator / evidence quality
- [ ] 71 modules, 1,376 ledger entries counting definition 및 source-of-truth 확인.
- [ ] pagination/page limit/time window/duplicate filter/partial query semantics 검증.
- [ ] 모듈별 current PASS / historical PASS / observed / FAILED / BLOCKED / UNKNOWN / NOT OBSERVED 상태와 timestamp·requestId·evidence link 기록.
- [ ] 실제 결함이 확인된 모듈만 기존 승인 operation으로 단회 실행.
- **완료 기준:** 분모·분자·현행성·유효성·제외 사유를 독립 재계산하여 원장과 일치.
- 금지: 전체 모듈 강제 실행, 누락을 PASS로 치환.
- 근거: [#6850 transferred record](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6850)

## DONE 유지 — Cline #6568
- [x] GPT→GitHub→Cline/Ollama→JSON/TXT 및 private return→GPT remote readback 지정 범위 완료.
- [x] 공식 지침 업데이트 및 Issue 종료.
- [ ] #7033 cleanup 경고는 재발 또는 사용자 영향 증거가 있을 때만 별도 비차단 후속으로 처리.
- 재개 조건: 성공/전달/원격 회수 증거의 실제 훼손 또는 cleanup mismatch 재발.
- 근거: [#6568 final ledger](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6568#issuecomment-7654134229), [#7033](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7033)

## 매 회차 완료 보고 필수 항목
1. 실제 실행 작업과 파일/Issue/PR 링크
2. 정확한 branch/head SHA 및 base 비교
3. 정확한 HEAD CI run IDs/결과
4. 독립 리뷰 상태
5. 실제 installed SHA 및 A/B 결과(해당 시)
6. protected-state/effect counters/rollback
7. 남은 FIRST_FAIL 또는 외부 Owner-PC 증거
8. 진행률 분자/분모 및 갱신 근거

**다음 재개 지점:** P0 Legacy Reader 운영 설치. Main source is merged; read actual installed SHA and shared Controller B queue, validate the existing update manifest/backup/rollback contract, apply only the necessary minimum Controller change, then run one new unique read-only A to classify the envelope. Do not replay #7524/#7184.
\n\n## 2026-12-16 기준선 변경\n- 기존 문서 PR #7615는 Main 26 commits behind로 stale; 대체 PR #7629가 Main에 병합됐다.\n- 기존 코드 PR #7530/#7628은 stale로 종료. 대체 PR #7630이 Main에 병합됐다.\n- 일반 source PR에는 독립 PR review를 필수 Gate로 추가하지 않는다. 관련 exact-head CI와 diff 확인 후 Main 반영하고, 운영 Controller 변경은 별도 승인·CAS·rollback·사후 검증 경로로 처리한다.\n

## 2026-12-16 Main merge progress
- Legacy #7630 MERGED; Controller install and live A proof remain open.
- Runner test-only #7631 MERGED; live Runner 06 connection remains UNKNOWN.
- Superseded PRs #7530/#7628/#7437/#7615 are CLOSED. Current progress 20/35 = 57.1%.


## 2026-12-16 B request status — corrected

- #7634 terminal BLOCKED / UPDATE_FILE_SHA256_INVALID. Manifest file SHA used a 40-char Git blob ID instead of 64-char raw SHA-256. Preserve, do not replay.
- #7640 corrected approval manifest + selective pin and merged Main. PR approval preflight, 98-module import closure, Intake/Development/Agent Handoff CI and post-merge CAS/source tests passed.
- Fresh read-only A #7641 confirms actual installed Controller SHA is still `bf85f35fa76b058d800231666ef71f74defa2289`.
- Superseded pending note: #7642 later reached terminal SUCCEEDED, actual target installed, protected state unchanged and report uploaded; #7647 post-install core-status PASS. See final classification below. Do not duplicate the B request.
- Overall score remains 20/35 = 57.1%. Legacy G5 remains open until B/postcheck/new A proof complete.

## 2026-12-16 설치·접수 상태 정정

- B #7642는 PASS 및 사후검증 완료. 실제 Controller는 `501284a28dd1411c94721bc2c00fcf5e68463934`이다. 이전 pending 기록은 이 항목으로 대체한다.
- 기존 #7634는 실패 원장을 보존한 채 대체 완료로 종료했다. 접수 후 본문 변경으로 반복 표시되던 `REQUEST_CHANGED_AFTER_CLAIM`이 사라졌으며, Controller/CAS는 IDLE로 복귀했다. 잠금 삭제나 실패 요청 재실행은 하지 않았다.
- 새 A #7651은 `PASS / CORE_READONLY_DIAGNOSIS`. Native 선택·실행 source `51ed897bda4ab48fcc2718736dc29436ec176bf1`, Task 계보와 완료 계보를 확인했다. 운영 쓰기·공급자 호출·D1 쓰기 0건이다.
- A #7649는 결과 전달 COMPLETE이나 `STATE_UNKNOWN / LEGACY_RECEIPT_ENVELOPE_INVOCATION_MISSING`. 현재 envelope는 Native 실행 기록이고 `legacyInvocation`이 없다. 이를 Legacy 실행 증명 또는 Core 장애로 바꾸어 해석하지 않는다. 동일 Legacy 조회를 반복하지 않고, 현재 Native 상태 조회는 검증된 `core-status`를 사용한다. 과거 Legacy G5 증거는 별도로 미확정 유지한다.
- #7643 원자료 목록 조회의 timeout은 별개다. 대형 SQLite batch 본문을 종류별로 반복 검색·정렬하던 처리를 메타데이터 1회 분류 후 최신 본문만 PK로 조회하도록 변경한다. fixture 회귀 26/26 PASS. 운영 저장자료 읽기 전용 재현 PASS(59.410초), 운영 쓰기·공급자 호출·D1 쓰기 0건. 아직 새 코드 운영 설치·원격 조회 완료를 의미하지 않는다.
- 당시 GitHub inventory incomplete 경고는 현재 관측에서 재현되지 않았다. 목록 완전성 검사는 유지한다.
## 2026-12-16 접수·목록 조회 최종 복구 증거

- 기존 #7634/#7655는 수정 명세와 성공한 후속 설치로 대체 완료했다. 실패 영수증과 단회 Claim은 보존했고 재실행하지 않았다.
- PR #7652의 반복 batch 본문 검색 제거만으로는 운영 A #7662가 60초에 중단됐다. 로컬 재현 성공을 운영 성공으로 취급하지 않고, #7663에서 해당 고정 A/light operation만 120초로 정합화했다. 다른 operation/등급/자원 변경을 거부하는 회귀 및 CI 9/9 PASS를 확인했다.
- #7664의 기존 Receiver 인계는 `STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED` PASS. Receiver source는 `23e4b9d41c450a7769ca71e8ced905f1c6cd96c8`이다.
- 설정 단일 파일 B #7665: `SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`, Controller `0d335722bb1d86dafeea886ff951df2236ec5c2b`, 보호 상태 유지, Workflow 활성, 사후검사 PASS. 실제 설정 120초를 재조회했다.
- 새 A #7667: `PASS / SOURCE_INVENTORY_STORED_READONLY`, 실제 실행 SHA 위와 일치, 반환 계약 COMPLETE/missingFields=[]/protectedFieldCount=0, 운영·D1 쓰기 및 공급자 호출 0건. #7643/#7662는 이 결과로 대체 종결했다.
- 최종 관측: Controller `IDLE / NO_NEW_INDEPENDENT_REQUEST`, CAS `IDLE / NO_REQUEST`, Runner 6/6 online이며 busy=false. 중지된 다른 업무를 재개하지 않았다. GitHub inventory incomplete 경고는 회차 중 재관측됐으나 현재 전체 목록 249건 완전 조회와 정상 접수로 복구를 확인했다. 당시 실패 predicate 자체는 확정하지 않았으며 완전성 검사를 완화하지 않았다.
- 재사용 경로: 현재 Native 실행 진단은 #7651의 `core-status`, 저장 원자료 목록은 #7667의 `source-inventory-runtime-readonly`를 사용한다. Native envelope에 없는 Legacy invocation을 반복 요청하지 않는다. 과거 Legacy G5는 여전히 별도 미확정이며 현재 Core 장애로 확대하지 않는다.
- 설치 명세 작성 시 source PR에 아직 target pin이 없으면 그 PR ref는 설치 검증에서 실패한다. 명세의 실제 `verifyControllerExecutionSource()`까지 검증하고, 검증된 Main commit ref 및 동일 selective pin 계약을 재사용한다. Git Blob SHA1을 파일 SHA256으로 사용하지 않는다.
- 이후 재개는 해당 업무의 마지막 완료점부터 수행한다. 같은 Controller/Receiver를 다시 설치하거나 실패 요청을 재실행하는 것을 재개 조건으로 만들지 않는다.

## 2026-12-16 Native-mode classification decision
- The current Controller is Native-mode. #7649 Legacy-only proof returned the expected missing nested invocation evidence; #7651 independently verified Native selected/active/completed lineage.
- Do not change producer/consumer schemas merely to fabricate a Legacy receipt in Native mode. Current Native monitoring uses core-status. Historical Legacy receipt acceptance remains a separate gate.


## 2026-12-16 — Archive / R38 next actionable evidence

### Archive #6876
- [x] Recheck current Controller Main and installed baseline after #7642.
- [x] Compare historic R3/R8 branches and PR #7166 against current Main.
- [x] Mark old R3/R8 selective overlays and PR #7166 as stale; no merge/replay/install.
- [ ] Receive the exact Owner-PC TEMP result for a freshly pinned candidate based on the current installed Controller SHA. The previous R3 packet is tied to an obsolete preimage and cannot be used.
- [ ] Only after current-preimage TEMP verification, exact-head CI and source/pin parity are complete, reconsider a selective install. Any B requires its own manifest/approval, queue preflight and explicit effect scope.
- [ ] After any approved deployment, independently verify actual SHA/postcheck and only then test Archive/Native invocation binding and natural execution. No Archive retirement without history/publication preservation proof.

### R38 #2269
- [x] Revalidate immutable packet Blob `78c6284a04ed8d50816e5bae573ecd68e398cfe0` and perform static read-only-scope inspection.
- [x] Recheck R38 branch against current Main: 5 ahead / 50 behind. Do not bulk sync the 50 unrelated Main commits.
- [ ] Owner-PC run the pinned packet from branch `fix/2269-earnings-r38-native-compatibility-20261212` after locally verifying the exact Blob.
- [ ] Set `$env:ZGMINI_PC_HOME='E:\ZGmini\data\pc-writer'` for the Native runtime path.
- [ ] Capture complete JSON/stdout including config summary, all three sidecar filenames/SHA256/size/mtime, R22 lock metadata, and recent Core/dispatch evidence. Use `-IncludeSource` only for the three sidecar source bodies; redact secrets before posting.
- [ ] Reconcile exact R20/R21/R22 source bytes against manifest/pin, R21 append/readback, R22 lock owner/staleness and R23 receipt lineage before choosing any code change.
- [ ] No source branch rebase, collector, forced SEC scan, Task/schedule, sidecar install, DB/D1/provider or production-data change until evidence and effect approval.

**Current external dependency:** Owner-PC must return the immutable read-only packet output. GitHub-hosted CI or old source fixtures cannot replace installed-PC inventory.


## 2026-12-16 — Runner 06 evidence delivery fix and next gates
- [x] Fresh A #7687 and #7688 results received; preserved original requests and did not replay.
- [x] Root cause confirmed: the Independent A path double-projected an already wrapped technical evidence envelope, shifting paths and dropping fixed inventory fields.
- [x] PR #7709 merged Main as `813ee3aa8ca92b61a4bc41deb86ac08ff90fbd5e`; exact-head Independent CAS source/Windows, D05, Intake, Development and Agent Handoff all SUCCESS.
- [x] Added strict process executable allowlist and fixed task fingerprint name/state projection; synchronized Controller's embedded generated projection and regression tests.
- [x] Independently read back current installed Independent Watchdog bundle preimage via #7711: PC-04 source SHA, install manifest, bundle manifest, ACL/pins and all 19 module hashes captured. Exact result: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7711#issuecomment-7762191062.
- [ ] Obtain a distinct exact 19-to-19 activation manifest/approval for the two changed module hashes. Do not reuse #7706 approval; it explicitly preserves all 19 CAS module bytes. No B request has been submitted.
- [ ] After any separately approved bundle refresh, repeat one fresh read-only A for service/task and process inventories with new unique request IDs. Confirm full returnContract, Runner.Listener/Worker name counts and current listener lifetime/heartbeat before changing Runner 06 G5.
- [ ] Keep Runner 06 live status UNKNOWN until the exact Listener process and its fresh connection/heartbeat are bound. Prior #7687/#7688 results are retained and must not be replayed.



- Preimage comparison: installed source `1a7abae88751aca3c3c1c777ce5166b6f999bc36b25e395adf4ecede7bed2f60`; installed manifest `e61fad6ec39630f0d9d26b3da25071f9d9a6def3cb68a65564e31d5391fc6607`; bundle manifest `86fbfcafc65959c6e5feaad340b073968eb7a80b78f1e7614e8fc7f8bcd34941`. Only projection and watchdog runtime differ from Main; other 17 module hashes match. No writes/ACL/effect authorization.


## 2026-12-16 — Provider/HTTP failed route evidence and projection

- [x] Read saved Provider activity via #7714 A, fixed local JSONL only: 14-day window, 9,802 lines, 32 observed hosts, no truncation/invalid/duplicate rows, effects 0.
- [x] Identify evidence loss in old installed return projection: hostnames, HTTP code buckets and count buckets were removed from #7714 result; do not use it for four-route attribution or recovery proof.
- [x] Correct source projection in PR #7717 and merge Main. CI Independent CAS source-only + Windows, D05 Readonly, Intake, Development and Agent Handoff: 5/5 SUCCESS. #7715 source issue closed.
- [ ] Obtain a new exact installed Controller preimage for the updated `controller/core-source-context.mjs` and a separate explicit B approval/manifest. Existing #7706 approval cannot be reused; it protects all 19 Watchdog CAS modules.
- [ ] After an approved Controller projection update and independent postcheck, make one new unique A request for `provider-activity-runtime-readonly`; verify allowed public hostnames, last HTTP status codes, counts, returnContract COMPLETE and unchanged effect counters.
- [ ] Determine whether any existing approved local record contains route-level path/request identity. The current activity reader is host-level only; it cannot supply URL paths.
- [ ] Map SEC 2 / Federal Reserve 2 historic route failures to exact request/time/owner and verify retained recovery evidence. Keep route failures UNKNOWN until exact evidence exists.

**No provider retry, forced collection, alert deletion, schedule change, DB/D1 mutation or operational install is authorized by this checklist.** Provider remains 4/5; overall 20/35 = 57.1%.


## 2026-12-16 — Controller projection install candidate prepared

- [x] Reconfirm actual installed Controller SHA from a fresh post-#7665 A: `0d335722bb1d86dafeea886ff951df2236ec5c2b`.
- [x] Build exact direct-child selective candidate `b7fc2abb0244f87d23687dee1ef81ff7e846633c` from that SHA.
- [x] Verify 1 ahead / 0 behind and exactly one file `controller/core-source-context.mjs` changed (+53/-0); no Controller config/operation registry or Task/schedule change.
- [x] Verify candidate file blob equals current Main blob `0c82a6986035451fd87d07754efbfb8bc8ad3fc6`; its Runner and Provider projection code passed the exact Main tests on #7709/#7717 (five workflows on the #7717 head).
- [x] Close temporary preimage inspection PR #7720 unmerged and retain the candidate branch.
- [ ] Obtain separate explicit B authorization for this exact one-file Controller update. Do not reuse #7706 (Watchdog-only; protects all 19 CAS modules).
- [ ] After authorization only: generate the exact manifest/selective pin, verify source/manifest/file SHA parity and backup/rollback, acquire the existing maintenance lease and submit one B request.
- [ ] After B terminal result: verify target=actual, protected state, Workflow/report upload, run independent postcheck, then one fresh read-only A to confirm Runner process/task fields and Provider public host/status/counters reach the full technical envelope.

**No B installation request has been submitted.** No provider retry, DB/D1, Task/schedule, Alert/UI or production data effects. Overall remains 20/35 = 57.1%.

## 2026-12-16 — Archive live A, bounded source projection and current B blocker

- [x] Run the existing registered read-only `fear-greed-archive-status` once as #7745; retain the exact operation PASS / technical return INCOMPLETE distinction. [Receipt](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7745#issuecomment-7766003503)
- [x] Identify why `local.currentPublic.status` was omitted: generic technical projection did not permit the fixed CNN feed's lowercase `verified`, bounded score or integer `storedAt` at this exact path.
- [x] Merge PR #7747, exact HEAD CI 3/3 SUCCESS; add only path-specific allowlists and positive/negative tests. No generic status disclosure expansion.
- [x] Identify installed V3 SHA256 `894411dea16462c4ee305f7ec80102d81662063f5f76c8a8384f04977e860ac3` was missing from the Archive reader's static source-attribution list; merge PR #7752, exact HEAD CI 4/4 SUCCESS. This recognizes a known historical source only; it does not authorize execution or bypass sidecar guards.
- [x] Establish current installed-Controller preimage `0d335722bb1d86dafeea886ff951df2236ec5c2b` and prepare direct-child single-file candidate `c892133bde10ffa3e0e1201b2f7f5df4ba26ec65`; exactly one path changed, Blob identical to latest Main. Keep branch for later exact application.
- [ ] Do not submit a new Controller B while #7726/#7731 shared-intake recovery remains unresolved through #7735. Preserve six-seat drain; no quorum reduction, forced stop, lease deletion or duplicate B.
- [ ] Once the existing shared Controller maintenance path is safely available, complete the exact one-file manifest/pin/CAS/backup/rollback/lease/postcheck contract for the direct-child candidate, then install once. Do not reuse #7706 Watchdog-only approval.
- [ ] After successful installation only, perform one new read-only A for the fixed local archive status and confirm `currentPublic.status`, score and storedAt are present and returnContract COMPLETE; concurrently verify Runner process/service/task and Provider public projection fields. Original #7745 must not be replayed or upgraded retrospectively.
- [ ] Continue R38 independently: R20/R21/R22 source bodies remain uninspected; the installed R38 auto-dispatch file hash observed by #7745 is presence evidence only. R23 execution/append/readback remains UNKNOWN; do not execute sidecars or infer dispatch from Native Core COMPLETE.
- [ ] Archive remains OPEN until same-run Task→VBS→Core/sidecar identity, actual ledger consumer and history divergence cause are resolved. Preserve V3/Task/VBS and all original/checked-history data.

**Progress remains 20/35 = 57.1%.** Source merges and CI do not satisfy installed Runtime G5.

## 2026-12-16 — #7735 post-lock CAS correction

- [x] Identify false preflight input: actual `installLockHeld=true` after Owner lock acquisition had been rewritten to false before the second CAS check.
- [x] Merge [PR #7773](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7773) Main `d35e410cc90fcbb1aef3044038d2cb14a398c62f`; preserve actual post-lock snapshot and require explicit Owner lock attestation context.
- [x] Exact-head Intake / Development / Agent Handoff CI: 3/3 SUCCESS; focused regression verifies unverified held lock rejected, Owner-attested held lock accepted, recovery-required lock rejected.
- [ ] Run latest Main `tools/controller-7735-owner-prepare-readonly.mjs --prepare` once on actual Windows Desktop Owner. It now binds the normalized original Effect Claim CAS from #7766/#7770. Do not run from GitHub Actions or PC Runner.
- [ ] Use the new read-only Owner receipt and current fixed-byte CAS to determine eligibility; do not move files or alter Claim/lease until the separately reviewed archive adapter/transaction/authorization contract is established.

**No Stage/Backlog move, deletion, Claim/lease mutation, Controller install, Runner stop, Task/schedule, DB/D1/Provider or production-data effect.** #7735 remains OPEN; overall 20/35 = 57.1%.

## 2026-12-16 — #7735 lock-retention correction

- [x] Merge PR #7776 Main `3c19cc6eac832747e89f82602b645b366f03d76b`; exact-head Intake / Development / Agent Handoff CI 3/3 SUCCESS.
- [x] Require both Owner attestation and fresh held-lock readback before a pre-journal lock release is permitted.
- [x] Retain the lock after unverified ownership/readback and after journal/partial archive uncertainty.
- [ ] Build the actual Owner-only Stage/Backlog archive ports around an approved fixed archive manifest, same-volume atomic rename, byte/tree readback and retained recovery lease. Reuse existing maintenance resource contract; do not add a new lease name or bypass existing Controller maintenance lock.
- [ ] Establish a separate exact archive-effect approval manifest/issue. The original #7726 Controller update approval does not itself authorize moving Stage/Backlog.
- [ ] Obtain a fresh Windows Desktop Owner read-only CAS receipt on current Main before any effect request. No move/delete until the distinct archive approval and adapter preflight both pass.

**No Stage/Backlog move, deletion, Claim/lease mutation, Controller install, Runner stop, Task/schedule, DB/D1/Provider or production-data effect.** #7735 remains OPEN; overall 20/35 = 57.1%.

## 2026-12-17 — successor recovery correction after #7807/#7813

The earlier checklist sections below are historical snapshots. The following status supersedes their stale #7726/#7731/#7735 shared-recovery blocker:

- [x] PR #7802 merged the source correction for the specific untouched `DRAIN_WAIT_TIMEOUT` successor eligibility case; original #7726 remains preserved and was not replayed.
- [x] Successor #7807 request `pc-update-77160000-0000-4000-8000-202612160004` completed `SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`; target=actual Controller SHA `32ffa23f39c49a369be5e2569b01229cb75264b7`, protected state unchanged, Workflow enabled, report upload verified.
- [x] #7813 postcheck returned `PASS / CORE_READONLY_DIAGNOSIS`; it is a successful Core readonly postcheck, not a separate Runner06 Listener proof.
- [x] Related receiver/source corrections #7732/#7802/#7805/#7808 and receiver update #7809 completed. #7735's proposed Owner archive workaround is superseded; it did not move/delete Stage/Backlog and must not be resumed.
- [ ] Do not create/replay #7726/#7731/#7807, repeat Owner `--prepare`, move Stage/Backlog or remove claims/leases for this resolved shared-recovery incident.

### New exact preimage status for Runner/Provider projection
- Installed Controller commit from #7807/#7813: `32ffa23f39c49a369be5e2569b01229cb75264b7`.
- At `controller/core-source-context.mjs`, installed-commit tree blob `5186a74c6724f77833c4fcc65e623eacfbd88604` differs from current Main blob `80246875a7d5236eca60672dd46d92aed0d809e8`. The previous candidate based on `0d335722...` is obsolete; no Windows on-disk byte proof is implied.
- [ ] Where Runner/Provider evidence remains necessary, prepare a fresh one-file direct-child candidate from exact installed SHA `32ffa23...`; preserve exact manifest, source/file hashes, original CAS, maintenance lease, backup/rollback and postcheck. No B request or install has been created for this projection update.
- [ ] After any separately authorized update only, use new unique bounded A requests for Runner process/service/task fields and Provider host/status/count projection. Do not replay #7687, #7688, #7714 or #7745.

### Remaining independent work (unchanged)
- [ ] Archive #6876: establish same-run Task→VBS→Core→Archive invocation identity and attributable sidecar ledger result; resolve checked-history `HISTORY_DIVERGENCE` without discarding the existing 11/30 checked-history or 12/16 current/composite data. Preserve V3/Task/VBS and all historical rows.
- [ ] R38 zgmini#2269: obtain exact installed R20/R21/R22 source bodies, hashes, manifest/lock and same-run R23 dispatch/append/readback receipt. Keep separate from Archive and confirmed E1-R5 #2258.
- [ ] Runner06: bind exact Runner.Listener/Worker identity, current connection and lifetime/heartbeat from complete bounded result; do not infer PASS from aggregate 6/6 or #7813 Core status.
- [ ] Provider 404: retain four historical route failures; establish request/time/owner and recovery evidence from an existing route-level record. Current 32-host activity reader alone has no URL path/route identity; no provider retries or alert deletion.
- [ ] A-grade: validate meaning and coverage of 71 modules / 1,376 ledger records; classify PASS/FAILED/UNKNOWN/NOT_OBSERVED and avoid bulk execution.
- [x] Cline #6568: previously verified designated GPT↔GitHub↔Cline round-trip remains complete; no replay.

**Integrated index remains 20/35 = 57.1%.** The completed W05 successor installation resolves the shared Controller blocker but does not close the independent Archive, R38, Runner06, Provider or A-grade gates.


## 2026-12-17 — A-grade denominator: distinct populations, no promotion

- Historical #6850 monitor snapshot: 71 modules / 1,376 records; 178 valid rows at the observed time. The original registry and cursor/page/window semantics are still missing.
- #6737 R2 closed-scope evidence: 84/84 registration/state entries and 1,325/1,325 ledger rows. Its own completion record states this is not per-module execution PASS. Keep separate.
- Current Main operation policy at `133f21bd6ef8089e7beecc26be092602fb914ff1`: 85 A-grade registered operations. Parent inspected source `3e59305f73a16c6eb9036e07e89b35b11eb5ef10`: 84. New #7870 registration `cline-development-isolated-verify` has exact-head Independent CAS Source Tests SUCCESS, run `49841802566`. Operation count is not the historic 71-module denominator.
- [ ] Recover authoritative #6850 source population and unique module identities; compare against each historical snapshot without substituting other registries.
- [ ] Recover the 1,376-row ledger source and verify page count, cursor, time window, duplicates, exclusions, valid-row rule and unique row IDs.
- [ ] Classify each module with current PASS / historical PASS / observed / FAILED / BLOCKED / UNKNOWN / NOT_OBSERVED and bind timestamps, requestId and evidence references.
- No bulk execution or synthetic data. Keep A-grade at 1/5 until these source populations and counts reconcile.


Exact historic values to preserve while reconciling: #6850 current PASS **4/71**, prior-inclusive PASS **13/71**, observed **15/71**, ledger valid **178/1,376**. Do not convert the remaining 1,198 rows into FAILED/NOT_OBSERVED without retrieving the original row-state and query contract. The #6737 R2 84/84 / 1,325/1,325 scope and current 85 A-operation registry are distinct populations.


## 2026-12-17 — Archive reader install and postcheck; invocation/history gap remains

- [x] PR #7927 merged at `6052f8342a123350cfeba1eab1f964edf2e025a1`: recognize the three exact V3 terminal status strings in the bounded, unauthenticated sidecar status enum and add non-disclosure/readonly regression. No sidecar execution or history mutation.
- [x] PR #7929 exact installed-preimage B manifest/pin registered and merged at `de21e1736105fea4c774e3575b0cf68a043154e2`; preflight, focused regression, lifecycle and Agent Handoff source CI all SUCCESS.
- [x] Existing B #7931 completed `SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED`; requestId `pc-update-68460000-0000-4000-8000-202612170002`; exact target=actual Controller SHA `93027e758fd7233266a2ea4b0fd821c54e6c7f7f`; protected state unchanged; Workflow enabled; recoverySha null; JSON/TXT upload verified.
- [x] New installed-version A #7938 `fear-greed-archive-status` PASS on actual execution SHA `93027e758fd7233266a2ea4b0fd821c54e6c7f7f`; technical return COMPLETE (63/63 protected fields), protected-state digest unchanged, effects 0. Current public status `verified`, score 21.9142857142857, observedAt 2026-12-16T18:20:45Z. Original feed latest 2026-12-16 (2,627 points); checked-history latest 2026-11-30 (161 points).
- [ ] Archive alignment remains `HISTORY_DIVERGENCE` because current storedAt is newer than checked-history latest. Existing 11/30 checked-history and 12/16 current/composite data are preserved; no backfill or new checked-history production was performed.
- [ ] Sidecar ledger remains UNATTESTED: post-install A returned no attributable code/lastPass/firstFail/reason or actual/approved SHA relation; only bounded timestamp/digest and a generic reason-presence hint. The new enum recognizes known V3 values but the current stored record has not been proven to contain one of them.
- [ ] Same-run Task→VBS→Native Core→Archive invocation identity remains unproven. R5-12 established that a Native release receipt runId joins its completed receipt but does not bind the current outer VBS invocation. The V3 sidecar records no coreCycleId/nativeRunId. Do not infer linkage from timestamps.
- No V3 execution logic, Task XML, VBS, sidecar bytes, config, scheduler, Native Core, SQLite, Provider, D1, public publication or historical rows were changed. No new B or Archive execution is pending.

**Archive #6876 remains OPEN. Integrated progress remains 20/35 = 57.1%; no category is promoted until the same-run identity and checked-history gap are resolved under the existing R5-13 approval/legacy-restore constraints.**
