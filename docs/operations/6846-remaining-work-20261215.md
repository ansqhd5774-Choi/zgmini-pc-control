# #6846 남은작업 실행목록 — 2026-12-16 KST

> [계획서](6846-corrected-plan-20261211.md)와 [통합원장](6846-progress-ledger-20261215.md)의 57.1%(20/35) 기준. 완료 시 원본 Issue/PR 결과와 이 파일을 함께 갱신한다.

## P0 — Legacy receipt 운영 적용·재판독
- [x] PR #7630 Legacy diagnostic source/test Main 병합 완료. Reader/test Blob은 이전 exact-Blob CI 통과 파일과 동일.
- [x] PR #7630 diff는 Reader + 테스트 2파일이며 Main base/head와 exact Blob 확인 완료.
- [x] 실제 installed SHA와 공유 B queue 재조회: #7618/#7619/#7620으로 `bf85f35fa76b058d800231666ef71f74defa2289` 확인.
- [x] 직접 자식 selective target `501284a28dd1411c94721bc2c00fcf5e68463934` 생성; 정확 1파일 Reader 변경, 1 ahead / 0 behind.
- [x] manifest 및 selective pin 생성·원격 재조회: manifest SHA-256 `35096d85242f10e45b7337faf52f39cf850088d5c4136509d45aa7fee3283e3d`, file-set fingerprint `6d55c9ff4711dc45f9f611ec6d123fedfaae6895b8b8a70da2c257042ff331aa`.
- [x] 기존 B 경로로 #7634 단회 접수, requestId `pc-update-6846-legacy-reader-20261216-01`.
- [ ] #7634 terminal result 대기. target=actual, protected state unchanged, Workflow enabled, JSON/TXT 업로드 확인. 재요청 금지.
- [ ] #7634 성공 시 fresh `core-status PASS` 확인.
- [ ] 이후 신규 고유 read-only A로 세부 envelope code 판독. #7524/#7184 replay 금지.
- [ ] 수정된 A operation을 신규 고유 requestId로 1회 실행. #7524/#7184 재사용 금지.
- [ ] sanitized envelope code로 outer status / exitCode / source / runId / invocation status / nested object 중 실패 조건 판별. 민감 원문은 반환하지 않는다.
- [ ] producer/consumer 실제 schema와 대조하고 필요한 경우만 최소 수정.
- **완료 기준:** A가 PASS / LEGACY_CORE_INVOCATION_PROOF_VERIFIED를 반환하거나, 실제 실패 원인을 증명하고 보수적 처리 방향을 확정. 동일 실행의 Core/Legacy/receipt binding 확인.
- 근거: [PR #7630](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7630) · [#7524](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/7524)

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


## 2026-12-16 B request status
- Latest successful installed baseline: #7618 `bf85f35fa76b058d800231666ef71f74defa2289`; #7619/#7620 postchecks PASS.
- Exact one-file target `501284a28dd1411c94721bc2c00fcf5e68463934`; manifest and pin verified; #7634 request sent once.
- Current #7634 status: OPEN; progress/result comments not yet visible. PENDING. No duplicate request.
- Current overall score: 20/35 = 57.1%. Legacy G5 remains open.
