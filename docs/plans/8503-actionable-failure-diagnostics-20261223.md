# #8503 Maintenance BLOCKED 및 Controller REQUEST_FIELDS 상세 실패 진단 반환 개선

- **이슈**: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8503
- **브랜치**: `feat/8503-actionable-failure-diagnostics-20261223`
- **선행 완료(1순위)**: PR #8502 (`tools/controller-update-approval-preflight.mjs` `expected` vs `actual` 상세 출력)

## 1. 목적
실패 시 코드명 1줄만 반환하여 작업자가 `#8074` 재조회·진단 PR·재실행을 반복하는 낭비를 줄인다. 민감정보(시크릿·토큰·원본 예외 스택·절대 호스트 경로·요청 필드 값)는 절대 노출하지 않는다.

## 2. 작업 범위 및 검증된 파일 경로

### 2순위 — PC Maintenance `BLOCKED` 상세 진단 반환 *(소스 병합 후 Maintenance 설치 시 반영)*
- `tools/maintenance-agent.mjs` (line 1080 부근 `ACTUAL_CONTROLLER_SHA` 결과 조립)
- `tools/maintenance-contract.mjs` (line 9 부근 `writerImportDiagnosticProjection`)
- `tools/independent-cas-watchdog-runtime.mjs` (line 709 부근)
- `tools/independent-recovery-lane.mjs` (line 365 부근 `privateImportDiagnostics`)

구현 항목:
1. 모든 `BLOCKED` 결과에 현재 PC `host.json` 기준 `actualControllerSha`(40-hex 또는 읽기 실패 시 `null`)를 항상 포함해 `UNVERIFIED` 재조회를 제거한다.
2. `UPDATE_INSTALLED_SOURCE_DRIFT` 시 비민감 비교값 `manifestInstalledSha` · `actualControllerSha`를 동시 반환한다.
3. `WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP` 시 직접 누락 일부만이 아니라 전체 전이 누락 상대 경로 목록(안전 개수 상한 및 `diagnosticsOmitted` 유지)을 1회 응답으로 반환한다.

### 3순위 — Controller `pc-job` `REQUEST_FIELDS` 거부·누락 필드명 반환 *(소스 병합 후 Controller 설치 시 반영)*
- `controller/common.mjs` (line 290 `REQUEST_FIELDS`, line 430 오류 코드 목록)
- 관련 결과 직렬화·테스트 파일

구현 항목:
1. `REQUEST_FIELDS` 차단 시 비민감 필드명만 필터링한 `missingFields[]` / `rejectedFields[]`(길이·문자셋 제한 적용)를 반환한다.
2. 필드 값은 절대 반환하지 않는다.

## 3. 보안·보호 규칙
- 시크릿, 토큰, 원본 예외 스택, Windows 절대 호스트 경로, 요청 필드 값 노출 금지.
- 보호 운영 경로(`E:\ZGmini\automation\pc-control`, `pc-maintenance`, `pc-watchdog`, `shared-ops-8074`, `data\pc-writer`) 직접 수정 금지.
- 소스 PR/CI/병합 증거와 Maintenance·Controller 운영 설치 증거를 분리 기록한다.

## 4. 단계별 완료 조건
- [x] M0: 이슈(`#8503`)·전용 브랜치·작업 계획서 등록
- [x] M1: 2순위 구현 및 단위 테스트 통과
- [x] M2: 3순위 구현 및 단위 테스트 통과
- [x] M3: PR 전체 CI PASS → `main` 병합
- [x] M4: Maintenance / Controller 별도 설치 후 실제 `BLOCKED` 회신 Readback 검증 및 종결

**진행률: 100% (M0–M4)**

M1 source CI evidence: `71ca4c622eabace0ece88345a4fdd4d62d1fb97d`, PR #8506, 8/8 workflows PASS; native source review run 51354517620, Ubuntu 596 and Windows 596+13 tests, zero failures. Operational installation/readback remains M4.

M2 source CI evidence: `9af2e624570da06b89404374fcaf00598def2d55`, PR #8506, 12/12 workflows PASS; Independent CAS run 51358285541, Linux and Windows uploaded JSON diagnostic regression PASS. Final log regression also PASS on both platforms at `42b6d3b`. Actual Issue delivery and operational installation remain M4.

M3 evidence: PR #8506 merged at `5c1c8b4da78c84ee459b5404576ae2dcab46850e`; exact premerge HEAD `1fbbd43c987a6c2dc9b6fd38a892ddffd8938eff` CI 12/12 PASS. Git compare shows no changes to any of the 16 PR paths after HEAD; 22 unrelated paths differ.

## M4 설치 준비 명세 (승인 전 초안)

공통 고정 소스: `5c1c8b4da78c84ee459b5404576ae2dcab46850e`. 아래는 변경 범위이며 실행 가능한 승인 Manifest가 아니다.

### Maintenance 별도 설치
- tools/maintenance-agent.mjs
- tools/maintenance-contract.mjs
- tools/independent-cas-watchdog-runtime.mjs
- tools/independent-recovery-lane.mjs
- writer-b/import-availability.mjs
- writer-b/native-core-release.mjs
- writer-b/windows-adapter.mjs

실제 설치 소유권 및 의존성에 따라 Maintenance/Watchdog/Writer 배치를 기존 승인 계약에서 확정한다. 설치 전 현재 SHA, 파일별 BEFORE/AFTER SHA256, 보호 상태, 실행 잠금 및 롤백 계약 확인. 성공 후 BLOCKED actualControllerSha, drift 비교값, 전이 누락 목록 및 omitted 검증.

### Controller 별도 설치
- controller/common.mjs
- controller/engine.mjs
- controller/entry.mjs
- controller/worker.mjs

기존 승인 Controller 설치 계약으로 현재 설치 SHA 및 파일 해시를 대조하고 별도 승인 요청을 작성한다. 성공 후 REQUEST_FIELDS 누락/거부 필드명, 게시 JSON 보존 및 민감정보 차단 검증. 테스트·문서는 운영 설치 대상에서 제외한다. 운영 직접 쓰기 금지. 두 설치의 영수증과 실제 readback 확보 전 M4 미완료.

## 5. 작업 지시문
```text
이슈 #8503의 전용 브랜치(feat/8503-actionable-failure-diagnostics-20261223)에서 2·3순위 실패 진단 반환 개선을 구현해.
1. 2순위(Maintenance BLOCKED):
   - tools/maintenance-agent.mjs: 입구 검증 차단 시에도 host.json의 actualControllerSha(40-hex)를 항상 포함하고, UPDATE_INSTALLED_SOURCE_DRIFT에 manifestInstalledSha/actualControllerSha 비교값 추가.
   - tools/maintenance-contract.mjs, independent-cas-watchdog-runtime.mjs, independent-recovery-lane.mjs: WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP의 전이 누락 상대 경로 목록 반환 확장(안전 상한·diagnosticsOmitted 유지, 비민감 상대경로만 허용).
2. 3순위(Controller REQUEST_FIELDS):
   - controller/common.mjs: REQUEST_FIELDS 차단 시 필드 값은 제외하고 missingFields/rejectedFields 필드명 목록만 안전하게 반환.
3. 보안 규칙: 시크릿·스택·절대 호스트 경로·필드 값 노출 금지.
4. 단위 테스트 추가·통과 → PR 전체 CI PASS → main 병합. (운영 Maintenance/Controller 설치는 별도 승인 단계로 분리 기록.)
```

### M4 실제 사전 관측 — #8515
- 운영 Controller: `c3a69ae996700325b417a9f4608e8d23d64a9852`.
- [독립 A 영수증 #8515](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/8515): 전체 STATE_UNKNOWN (watchdogReady=false, standbyPairReady=false), controllerFileEvidence VERIFIED, 기술 증거 COMPLETE, operationalWrites=0.
- `controller/common.mjs` BEFORE `6966c54c6b636de3f1a872b3a13ffae39c21c4da65792810778954fdb7e5d678` AFTER `e14d8695d54abdd0e31f8989ccf9e3055235396498f8b78fa870031e580e3394`.
- `controller/engine.mjs` BEFORE `9c1b4c071b9fc1c762624360c690725fb83f54342980867b9ac7eb414ef85516` AFTER `b8f3b4a27bbd1cfb2660a7c5bea84385e4c527938b22fb39a4e44573aefc570d`.
- 두 파일 actual/pin 일치. BEFORE 2/11, AFTER 11/11 (merge 5c1c8b4da78c84ee459b5404576ae2dcab46850e). 잔여 설치 소유권 및 실측 해시 미확정. M4 미완료, 전체 80% 유지.


### M4 구성요소별 배치 정정 (승인 전)
- Controller 고정 설치 4개: common, engine, entry, worker. #8515 actual 2개 확보.
- Maintenance 고정 설치 2개: maintenance-agent, maintenance-contract. 현재 SHA 확인 요청 #8518 (`w04-4938-maintenance-status-readonly`), 결과 대기. 기존 23e4b9d4 및 후속 d7a81e31 승인값은 실측 전 확정 금지.
- Watchdog 고정 설치 1개: independent-cas-watchdog-runtime.mjs. 운영 등록 SHA 23b0e16f, 승인 files SHA256 `8bbca0bbb64828d9c081df883a7a88f74e886c0f503116215e42a5f4a8b5a35d` (a2dd4455-f95c-4ff7-a406-e165c13382df). 실행 CAS 필요.
- Recovery Lane 고정 설치 1개: independent-recovery-lane.mjs. 운영 등록 SHA 0f8c6fd3, 승인 files SHA256 `93398b717a3d2f9f8b9b15e63126041ce73e09e8a95d9ab72fdd54b0491ee456`. 실행 CAS 필요.
- Writer B 의존성 3개: import-availability, native-core-release, windows-adapter. maintenance-contract independentWriterExecutionFiles 목록에 포함. Recovery prepareWriter는 인증된 Main detached checkout에서 실행하므로 준비 경로 별도 고정 설치 제외. 실제 B 실행은 설치 Receiver source pin으로 인증되는 closure이며 해당 pin 갱신 필요 여부 별도 확인. 세 파일을 Maintenance 고정 7개에 임의 추가하지 않는다.
- 기존 M4 초안의 Maintenance 7개 일괄 분류를 위 분류로 대체한다. 아직 실행 승인 명세 아님. 전체 80%, 실제 BEFORE 2/11, AFTER 11/11.


### M4 승인 준비 명세 — 실행 금지 상태
Evidence: #8518 / run 51363235900 / results/pc-process-inventory-51363235900-1-operating.json. PARTIAL W04_4938_IDENTITY_UNVERIFIED. Fixed historical #4938 request, not current Maintenance identity. Controller actual c3a69ae996700325b417a9f4608e8d23d64a9852; historical backup 84 files verified, not current Maintenance integrity. operationalWrites=0. Do not retry this historical probe for current identity.
Target source: 5c1c8b4da78c84ee459b5404576ae2dcab46850e (PR #8506 exact-head CI 12/12).
| Component | Path | AFTER SHA256 |
|---|---|---|
| Controller | controller/common.mjs | e14d8695d54abdd0e31f8989ccf9e3055235396498f8b78fa870031e580e3394 |
| Controller | controller/engine.mjs | b8f3b4a27bbd1cfb2660a7c5bea84385e4c527938b22fb39a4e44573aefc570d |
| Controller | controller/entry.mjs | 0959cf1be530843d2cee9d0c1dc07cc1e12f5b8b74da108d7a1aaf4f8659f0c2 |
| Controller | controller/worker.mjs | 0102cf4bec8c00cc2dd6f2707f54155dd5054df8c3956090cad7f96cebb6db38 |
| Maintenance | tools/maintenance-agent.mjs | 7620e525e8d9562995fafc7e18e5f01645b639bd4a0713dcc1ffd2636010fd51 |
| Maintenance | tools/maintenance-contract.mjs | 48d3dc689b423d633dcaa49900422cd976971ab82f0ae84a1a5c641f6cd6b735 |
| Watchdog | tools/independent-cas-watchdog-runtime.mjs | c9f04e8fdc529fa93bb57e959ccc3401f40fd59016e2a4f76dbd4c158b0c8c49 |
| Recovery | tools/independent-recovery-lane.mjs | 1ed91525a9cb7ac03cbb6eb231510f8c24838cac671ccf68d5c7d823e9df64a0 |
| Writer B | writer-b/import-availability.mjs | d4b75e9f82b3ee83ce044d296a4f820a211c3decee3d4fa0c2604e510638d5ae |
| Writer B | writer-b/native-core-release.mjs | 82895e1e6ae2f8ded31c739ed5d04427d6528a0598c916e790ef3a5fc8f8a5d0 |
| Writer B | writer-b/windows-adapter.mjs | ea28501fbc1f0266cf1694681a03ef798a3802a7efddaafc732fc6f68c886844 |
Approval gates: current installed identity, applicable approval manifest, exact preimage CAS, import closure, versioned backup and rollback, protected state unchanged, post-install readback. Controller selective update; Maintenance handoff; Watchdog independent update; Recovery lane separate update; Writer B authenticated source closure/pin verification. No approval or execution authorized by this draft. M4 remains incomplete, overall 80%. Next: use existing maintenance preparation contract to obtain current identity and CAS evidence rather than historical probe.

### M4 current receiver observation
#4938 historical probe discontinued. #8520 submitted using existing `maintenance-receiver-readonly` selector, request 85030000-1224-4a91-8b22-202612240002. Source `projectMaintenanceReceiverReadonly` returns current maintenanceSourceSha, maintenanceFilesVerified and lock evidence; no individual file hashes. Await actual receipt before matching approval and executing CAS. No installation authorized; progress 80%.

### M4 current Maintenance identity VERIFIED
#8520 / run 51364303612 / results/pc-process-inventory-51364303612-1-operating.json: PASS MAINTENANCE_RECEIVER_STATE_OBSERVED, observed 2026-12-23T15:07:47.943Z, maintenanceSourceSha `6478d1de779c1eab4a486fc73c62f91f757a4da2`, maintenanceFilesVerified=true, LISTENING/HEALTHY, receiverFresh=true, installLockReadbackVerified=true, installLockHeld=false, installLockRecoveryRequired=false, operationalWrites=0. Exact matching approval approvals/maintenance-handoffs/6478d1de779c1eab4a486fc73c62f91f757a4da2.json. Approved BEFORE maintenance-agent `96d5c7b39b54a5a6beae1c9ed8e68054cceff355b58283493e41f7d02761fa00`, maintenance-contract `685244458254b82af6e4c34e8e7931678e0386b14c95c867065f0e5a9b993f9e`. Supersedes historical 23e4b9d4/d7a81e31 candidates. Individual fresh CAS still required. M4 pending; 80%.

### M4 Maintenance exact blob comparison
Installed 6478d1de779c1eab4a486fc73c62f91f757a4da2 vs merged 5c1c8b4da78c84ee459b5404576ae2dcab46850e: all nine approval paths individually compared. Six unchanged: maintenance-apply, maintenance-lock, maintenance-ancestry, source-bundle-register, bootstrap-maintenance, handoff-maintenance. Three changed: maintenance-contract, maintenance-agent, and out-of-#8503-scope tools/update.mjs (old blob 83bcbdd393d96bf87d3cf27cef5e7b81f25543bc, target d2868e2875653083e9470e822a9f4d0e481cd264). Do not approve two-file handoff against full merge SHA without resolving extra delta. Existing handoff requires exact target SHA and installed SHA. No installation submitted; 80%.

### M4 Maintenance approved handoff submitted
Selective target `9c679e54985eabec254fe35c43ab73a905a18331`; PR #8521 CI 7/7 PASS, no merge. All nine candidate SHA256 verified; approval commit `2dfe2bb1cdc46de1895ddc09937ce51e25c2ad6d`, manifest SHA256 `5b54c12893a7f7bd93a822d182c9ca809ab7247f218548d2f8c29279efd9a574`. #8522 submitted with pc-maintenance label, request pc-handoff-85030000-1224-4a91-8b22-202612240003. Await execution CAS, official receipt and installed readback. Overall 80%.

### M4 #8522 terminal BLOCKED
Official comment confirms HANDOFF_SOURCE_ISOLATED_ANCESTRY_DENIED. Installed Watchdog 23b0e16f `verifyHandoffIsolatedSource` requires checkout branch main and `git merge-base --is-ancestor targetSha HEAD`, then exact approved file bytes in checkout. Unmerged selective candidate 9c679e54 violates ancestry. Do not retry or bypass; do not merge stale update.mjs into main. Resolve using main-compatible approved target and review extra update.mjs delta, or existing supported selective contract if applicable. No successful installation; 80%.

### M4 main-compatible candidate review
Installed update.mjs blob 83bcbdd393d96bf87d3cf27cef5e7b81f25543bc vs main d2868e2875653083e9470e822a9f4d0e481cd264: added catch diagnostics SELECTIVE_BRANCH_FETCH_FAILED, APPROVAL_PR_FETCH_FAILED (preserves safe existing codes), SELECTIVE_PIN_NOT_IN_APPROVAL_PR, SELECTIVE_PIN_JSON_INVALID. No success-path or admission relaxation identified. Historical installed approval 6478d1de pins old bytes; separate approval of new update blob not established. Main candidate 5c1c8b4da78c84ee459b5404576ae2dcab46850e is ancestor of current main (compare ahead, behind 0; only docs/approvals/results changed), push Independent CAS run 51359459416 PASS. Candidate scope three changed runtime files and six preserved approval paths; include update.mjs explicitly in new approval, not implicit reuse. Source compatibility review only; operating proof pending. 80%.

### M4 corrected Main handoff submitted
Approval d4b7544c32fb35f483b119e3695f3631e96ceb31, target 5c1c8b4da78c84ee459b5404576ae2dcab46850e, manifest SHA256 859bbf8197208ea5736f4a0d5772e6a2d8ee94fa22e66454a5a57498c437b8ac verified from committed and Main bytes. Nine target hashes verified against Main; three changed, six preserved. #8523 submitted with pc-maintenance, request pc-handoff-85030000-1224-4a91-8b22-202612240004. Await actual CAS and handoff receipt. Overall 80%.

### M4 Maintenance handoff PASS
#8523 official comment independently verified: request pc-handoff-85030000-1224-4a91-8b22-202612240004, target 5c1c8b4da78c84ee459b5404576ae2dcab46850e, PASS / STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED. Prior ancestry rejection resolved. #8525 maintenance-receiver-readonly submitted for post-install source SHA, integrity, receiver health and lock readback. M4 remains open; overall 80% pending remaining components and operational verification.

### M4 post-handoff readback correction
#8525 skipped: workflow literal contains '"role":"operating"' does not match pretty JSON. Corrected compact request #8526. #8074 15:39:39Z reports 31/31 VALID, receiver LISTENING, watchdog HEALTHY, supervisor active, Controller 167/167, no active installs/recoveries; does not establish Maintenance source SHA. Four Controller target files compared to installed c3a69ae9: no added or removed direct import specifiers; transitive closure and imported export compatibility pending. Overall 80%.

### M4 Maintenance post-install verification PASS
#8526 run 51372024515 official JSON/TXT read back. JSON maintenanceSourceSha 5c1c8b4da78c84ee459b5404576ae2dcab46850e, maintenanceFilesVerified true, receiver LISTENING/fresh, maintenance/automation/runtime HEALTHY, workflow active, installLockReadbackVerified true, held false, recoveryRequired false. Actual Controller remains c3a69ae996700325b417a9f4608e8d23d64a9852. Operational writes/provider calls/D1 writes/retries all zero. TXT summary omits detailed SHA/lock (UNKNOWN); JSON supplies them. Maintenance substage complete. M4 open, overall 80%.

### M4 Controller selective candidate
Branch codex/8503-controller-selective-c3a69ae9 based on installed c3a69ae996700325b417a9f4608e8d23d64a9852; head f0c2b7e5c0ab587b15bb285b3edb533596fbbca6. Four target Git blobs match #8506 merge source. Direct imports unchanged; transitive compatibility and CI pending. Candidate not approved or installed. Overall 80%.

### M4 atomic selective target correction
#8527 verification-only PR has no CI runs and is nonmergeable. Existing approval preflight requires target's sole direct parent equal installedSha; four sequential commits f0c2b7e5 are ineligible. Created atomic candidate 6cfc073616078b61c7bcc25e27aecae35e9f0a27 on codex/8503-controller-atomic-c3a69ae9, parent c3a69ae996700325b417a9f4608e8d23d64a9852, exact four previously SHA256-verified blobs, compare ahead 1 behind 0 and four paths only. Existing approval preflight checks transitive ESM closure via approval PR. CI and function compatibility pending; no approval or installation. Overall 80%.

### M4 Controller approval preflight PR #8530
Main-based branch codex/8503-controller-approval-6cfc0736; pin commit b44403ffdbff95bd592b7c2e6e439a29fb2672fe; approval commit/head 3ec7baa28b138d7e20ee2fa0df8a8a547fadfea7. Manifest fingerprint 80b9a778312ea7abd0e91ccb35ce7e176c54075f910bf45d7f1ba2154b71700e. Draft PR #8530 changes two approval files only. PASS field is preflight input, not verified CI outcome. Do not merge or install until preflight and function compatibility evidence verified. Overall 80%.

### M4 approval preflight evidence
PR #8530 head 3ec7baa28b138d7e20ee2fa0df8a8a547fadfea7: four workflows SUCCESS (51378352903, 51378353008, 51378352992, 51378352899). Preflight raw log PASS target 6cfc073616078b61c7bcc25e27aecae35e9f0a27 installed c3a69ae996700325b417a9f4608e8d23d64a9852 checkedFiles 4 checkedModules 125. Candidate static named import/export scan: 13 modules, 39 bindings, zero unresolved. Runtime argument/return compatibility not yet tested on exact candidate. Draft retained; no installation. Overall 80%.

### M4 exact candidate runtime verification
PR #8530 head 261a27d87d2cd2c5410310916415599a9ee96051 CI 6/6 SUCCESS; preflight run 51379885423. Exact candidate 6cfc0736 module loading PASS, preflight 13/13, 4 file hashes and 125 module closure PASS. Installed baseline c3a69ae9 and candidate both 7 tests, 4 pass/3 fail, identical named failures; BASELINE_REGRESSION_PARITY_PASS 11 log entries (not 11 tests). Existing stage failures retained, no new regression in compared suite. Exact #8506 REQUEST_FIELDS tests 3/3 PASS (bounded names, private/public log, uploaded JSON). Temporary workflow must be restored before approval merge; no operational installation yet. Overall 80%.

### M4 Controller installation PASS
PR #8530 final HEAD c217a541507a6b38cca9b1b681461f277c2e4c09 CI 4/4 PASS; merged 50a6a0244dc411d4c7dd75b6964786dccae85931. Approval raw SHA256 3d3b7dd932524531e165426aaa360b444a2b25cc1d23eb73362943dc8af006d6. #8535 official result JSON independently read from main: request pc-update-85030000-8503-4e7c-9a51-202612240001, SUCCEEDED / APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED, target and actual 6cfc073616078b61c7bcc25e27aecae35e9f0a27, lastPass PASS, firstFail NONE, recoverySha null, protectedStateUnchanged true, workflowEnabled true, supervisor retryCount 0. Controller installation complete; do not resubmit. Maintenance installation already verified #8526. Remaining: Watchdog/Recovery deployment and Writer B authenticated closure applicability, actual BLOCKED and REQUEST_FIELDS readback. M4 remains open; overall 80%.

### M4 Watchdog REQUEST_FIELDS follow-up — PR #8547
- #8541 REQUEST_FIELDS 상세 필드 누락: adapter/terminal/public projection 보완 b8eb4fb73b68177255af822ac8c95e37f24877fc; 회귀시험 3종 f31671122840f10dbc0db3fb54735a2fe95557ac.
- #8522 과거 실패는 #8523/#8526 성공으로 해소. Maintenance 재설치 금지. Controller #8535 및 #8074 167/167 증거 보존.
- 후속 Watchdog CI, 병합, 승인 설치 및 실제 상세 응답 검증 필요. M4 미완료, 80% 유지.

### M4 Watchdog preflight status — 2026-12-24 KST
- #8584 read-only observation PASS, Watchdog HEALTHY, standby 14/14, no other Controller leases; result publication b88ec5c9. No lease settlement performed.
- #8585 FAILED INSTALL_ENVIRONMENT_ERROR, run 51428949742; Owner identified absent legacy Local-Korea scheduled task and reported restoring it disabled. #8586 diagnostic-only PR CI 5/5 PASS, merged 681f75171251797dab8186015285fd7334a1b67e.
- New request #8587 (85030000-1224-4a91-8b22-202612240017) FAILED WATCHDOG_B_CORE_KOREA_TASK_DRIFT per supplied terminal receipt. No retry or installation authorization. Existing approval pins Core only; exact historical/current task digests must be observed before any reviewed approval change. Preserve disabled Korea task and historical protection snapshot; no CAS or scheduler query bypass.
- Maintenance and Controller prior installation evidence retained. Watchdog/Recovery installation and actual diagnostic verification outstanding. M4 remains unchecked; overall 80%, not 100%.

### M4 Korea task drift resolved
#8589 observed exact Core/Korea task digests. Owner authorized exact two-task approval loader; #8591 head de4f3b87530b132f56963cc85e68b297ec89f5b3 CI 5/5 PASS, regression Windows/Linux PASS, merged 864515185e55b911a87e8d19d4738ce0fb1b80ea. #8592 official read-only preflight PASS, 19 installed modules, maintenance VERIFIED, no active markers, ACL writes 0. Current Main source differs from installed bundle in five modules (projection, handlers, runtime, receipt-store, fixed-readonly-bytes); review scope before installation. Receipt grants no installation authorization. M4 remains open, 80%.

### M4 installation approval validation alignment
#8593 exact head a9bd76f3bbe7286c803ec9fdb501830460f9877c CI 5/5 PASS; new install approval regression PASS Windows/Linux; merged 62286ee32131964e403599dfcdec0991150ee2fb. Historical Core-only approvals retained, exact Korea pair permitted, unknown keys and malformed digests rejected. Fresh preflight #8595 submitted; deployment scope and installation remain pending. M4 open 80%.


### 2026-12-24 — Watchdog installation and observation delivery
- #8595: current refresh preimage PASS; target `62286ee32131964e403599dfcdec0991150ee2fb`.
- Approval manifest committed at `2dbcf41471013bd60bcd8ff31f9e57a99c96a7c2`; SHA256 `0ef277111307a864b3cd99e65ac352ccd47db866818b9c397de12dd1da921f31`.
- #8597: SUCCEEDED / INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED / HEALTHY_AFTER_RELEASE; protectedStateUnchanged=true; automaticRetryAllowed=false; workflowEnabled unverified. Installed Watchdog source `62286ee32131964e403599dfcdec0991150ee2fb`. Do not reinstall.
- #8598: Actions run 51496884923; owner reports observation succeeded but receipt delivery failed READ_ONLY_OBSERVATION_TASK_PROTECTION_INVALID (legacy Korea task intentionally Disabled). No title/label investigation or repeat installation. No post-install observation receipt asserted.
- M4 remains open (80%): prioritize actual BLOCKED / REQUEST_FIELDS diagnostic readback and workflow verification; do not expand unrelated intake investigations.

- #8601 official operational REQUEST_FIELDS negative test PASS: missingFields=[sourceBranch], rejectedFields=[diagnosticProbe]; synthetic values and sensitive field name absent from receipt. M4 remains open at 80% pending Maintenance BLOCKED actualControllerSha and current workflow verification.

- Workflow pc-job.yml state active verified via GitHub API. #8602 negative test rejected at REQUEST_ADMISSION / ISSUE_CONTRACT_INVALID before execution (owner receipt); operational effects 0. Missing approval field prevented reaching Maintenance diagnostic handler. Do not replay install. M4 remains open at 80% pending actual Maintenance BLOCKED readback.

- #8563 official result JSON (blob 4dd4feeee0b3c2af793000224f0914b861942787): FAILED / UPDATE_RECONNECT_FAILED, actualControllerSha and recoverySha 6cfc073616078b61c7bcc25e27aecae35e9f0a27, ROLLED_BACK / SWITCHED, protectedStateUnchanged=true, workflowEnabled=true. Actual FAILED diagnostic verified; not BLOCKED drift evidence. No installation replay. M4 remains 80%.

- Exact #8506 HEAD 1fbbd43c987a6c2dc9b6fd38a892ddffd8938eff, Native Writer B Source Review run 51358857116: original Linux job 158673501794 and Windows job 158673502451 both report ok 262 - #8503 blocked SHA comparison exposes only verified SHA values. Both SHA fields, invalid SHA null and secret exclusion regression verified. Existing CI reused; no operational installation. This is source-level normalization evidence, not live Maintenance BLOCKED receipt. M4 remains open at 80%.

## Final M4 closure — #8606
- Official JSON blob 02b67ca1e25bf79ceb028a41f9848514e65c4139: BLOCKED / UPDATE_INSTALLED_SOURCE_DRIFT, actualControllerSha 6cfc073616078b61c7bcc25e27aecae35e9f0a27, manifestInstalledSha c3a69ae996700325b417a9f4608e8d23d64a9852, lastPass NONE, recoverySha null. Both required live diagnostics PASS. Receipt protection/workflow fields null (not attested); #8074 post-request observation 2026-12-24T04:02:16.658Z confirms same installed Controller and five scheduled tasks present with expected enabled states (Korea disabled); pc-job.yml API active. No install phase evidenced; full protection byte equality not independently attested by this receipt. #8601 live REQUEST_FIELDS PASS, #8523 Maintenance and #8535 Controller installs verified, #8597 Watchdog install verified. Original M4 live diagnostic acceptance met; 100%. Recovery lane separate upgrade not claimed.

## Final issue/PR closure inventory
- Parent #8503 closed. Related request issues closed: #8515, #8518, #8520, #8522, #8523, #8525, #8526, #8535, #8537, #8539, #8541, #8542, #8549, #8553, #8555, #8566, #8568, #8571, #8578, #8584, #8585, #8587, #8589, #8590, #8592, #8595, #8597, #8598, #8601, #8602, #8606. Closure is administrative; failed/blocked historical outcomes remain unchanged.
- Unmerged verification candidates closed without merge: #8521, #8527, #8573.
- Previously closed PRs: #8506, #8530, #8543, #8547, #8551, #8554, #8569, #8583, #8586, #8591, #8593.
- Scope: request/chat IDs, title/body search and plan references in zgmini-pc-control; unrelated shared #8074, prior #8502 and other-project #8563 preserved. Final status 100%; no further deployment authorized.
