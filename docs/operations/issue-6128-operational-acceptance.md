# #6128 운영 수용 계획 — 24GB 메모리 증설

- 원본 이슈: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6128
- 구현 PR: https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6133
- 실행 브랜치: https://github.com/ansqhd5774-Choi/zgmini-pc-control/tree/fix/6128-operational-acceptance
- 운영 target source: `3fba859d360d46610337cd93a993d907a0e9d7ee` (19→19 승인 명세 기준)
- 실제 PC 설치 Preimage: [#6159](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6159), requestId `61280000-0000-4000-8000-202612060001`

## 목표

24GB RAM에서 이미 구현된 독립 연구 동적 0/1/2 슬롯과 자식 Node old-space 1,536MiB 설정이 실제 PC에서 안전하게 적용되고, 동일한 저장 입력의 2개 동시 연구가 단독 실행과 같은 결과를 반환하는지 확인한다.

이번 남은 범위는 **Watchdog 19→19 번들 갱신 + 실PC 연구 2-slot 수용 검증**이다. 새로운 스케줄러나 공통 중량 작업 병렬화는 목표가 아니다.

## 이미 완료되어 재실행하지 않을 근거

1. [PR #6133](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6133) squash 병합 완료. Main 병합 SHA `ef73ddf1f0fdb4d33d00b6eb43f2cad4df5da291`.
2. PR HEAD `99ae735279c724641e75f12f4fa4ed69b465411f` 기준 CI 4개 성공. Independent CAS Source Tests Windows 실행 포함.
3. 코드에는 연구 예산 최대 2개, 자식별 old-space 1,536MiB, 비-heap 예산 1,024MiB/자식, OS·다른 작업 보존 예산 1,024MiB, 메모리 상태별 0/1/2 슬롯 산정 및 동시 poll claim이 반영됐다.
4. [#6159](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6159) 실제 운영 Runner `zgmini-pc-04`에서 `REFRESH_19_TO_19_CAS` 읽기 전용 사전관측 PASS:
   - 설치 모듈 19개, Main 대상 파일 인벤토리 32개.
   - #6159 source `c50d635173ea29b0f1a79a05851edd4bbb65513d`에서 target `3fba859d360d46610337cd93a993d907a0e9d7ee`까지 8커밋 전진. 32개 source 중 2개가 갱신됐고, 19개 설치 모듈의 목표 차이는 3개 변경·16개 동일.
   - 실제 차이 3개: `tools/independent-cas-operation-handlers.mjs` (`deee16073efc253a301fd46f1eb0351a803b21acd407dea1a5f13a1c8eb8c7ea` → `ac22ee268dc6173e7800beb556400431a49a8388034e385d317762228c9121c1`), `tools/independent-writer/preimage-manifest-contract.mjs` (`c59d5d36f0024b7a4b1781ea6eef9351f6275db33c8799bec05bf99abebbfcc1` → `f888b1c24e8ccaf7df36ba6bbefe8d55f56ba6a9580cbdd4cae81b8bf843abff`), `tools/independent-writer/writer-install-preimage-readonly.mjs` (`c6c2cd434c58713813e0dd6ba1468fd0e120d91bdfb9351d7b3814670cbd2026` → `6f5a9c0d3cc35f0b862f53fdac879d9b28fd35e164d4f012a784490764953b3d`).
   - Maintenance preimage VERIFIED, 활성 전환 마커 없음, 신규 모듈 없음, ACL 변경 0.
   - `executionAuthorized=false`, `installationAuthorized=false`: 관측만 성공했고 설치 권한은 발급되지 않았다.
5. [#6147](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6147)의 두 `writer-install-preimage-readonly` 결과는 SUMMARY_ONLY다. 번들별 상세 증거가 아니므로 19→19 비교에는 사용하지 않는다.

## 실행 계획 — 필수 작업 4단계

### 1. 설치 명세를 정확히 구성한다

<badge>완료 — Manifest Main readback 확인</badge>

- Main approval: `approvals/independent-cas-activations/61280000-0000-4000-8000-202612060002.json`, SHA-256 `86c7671ad4b969896787b6d909ff0064863cfc93463e421429391ddace581e89`.
- Target source: `3fba859d360d46610337cd93a993d907a0e9d7ee`; 32개 source hashes 및 19개 installed preimage hashes 결합 완료.
- #6159의 19개 설치 preimage, 번들 manifest SHA, 설치 source SHA, receipt ACL SHA, Controller/Maintenance runtime pin을 입력 증거로 사용한다.
- 계획 브랜치 기준 Main 및 현재 최신 Main에서 설치 대상 32개 source 파일을 대조한다. #6159 이후 해당 32개 파일에 변화가 없다면 저장된 source hashes를 재사용한다. 관련 파일이 달라졌으면 달라진 source hash만 갱신하며, 설치 PC 상태가 바뀌지 않았으면 19개 preimage 관측을 무조건 반복하지 않는다.
- 기존 `ZGMINI_INDEPENDENT_CAS_INSTALL_V1` 검증기와 `REFRESH_19_TO_19_CAS` 계약에 맞춰 정확한 target/source/preimage/19개 파일 hash/32개 설치 source hash/runtime pin을 하나의 설치 명세로 묶는다.
- 설치 대상은 기존 19개 경로 그대로다. 새 모듈 추가·삭제, ACL 변경, Controller/Maintenance 교체, DB·D1 변경은 포함하지 않는다.
- **완료 증거:** 명세 검증기 PASS, source ancestry 및 전체 파일 hash 일치, target과 설치 preimage 각 19개 경로의 명확한 대조.

- 현재 PC 상태: [#6176](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6176), Run `47658521575`, 2026-12-06 14:03:54 UTC. Maintenance Receiver `LISTENING`, Maintenance/Automation/Runtime `HEALTHY`, `installLockHeld=false`, `installLockRecoveryRequired=false`, `operationalWrites=0`. [JSON](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/pc-process-inventory-47658521575-1-operating.json) / [TXT](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/pc-process-inventory-47658521575-1-operating.txt).

### 2. 기존 보호 경로로 19→19 설치한다

- 기존 `maintenance-agent.mjs`의 `pc-watchdog-current-refresh` B route를 확인했다. 새 Workflow/Runner 없이 PC 독립 Maintenance Receiver가 Owner 요청을 REST 재확인·단회 Claim한 뒤 고정 source checkout에서 `independent-cas-install.mjs --apply <requestId>`를 호출한다.
- 실제 단회 요청: [#6175](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6175), requestId `61280000-0000-4000-8000-202612060002`. 현재 공개 결과는 OPEN/무댓글이며 설치 완료는 아직 미확인.
- 기존 독립 Watchdog/Maintenance 실행 계약에 연결된 경로가 있으면 그 경로만 사용한다. 실행 어댑터가 없으면 기존 실행기의 단회 Claim·정확한 Manifest 검증·Lease/CAS·백업/rollback·Guardian 회전을 유지하는 최소 연결만 설계·구현한다. 새 Workflow, 새 Runner, 예약, 임의 shell 원격 실행을 만들지 않는다.
- 적용 직전 설치기의 기존 `ready()`와 19개 전체 파일 CAS 검사가 현재 Preimage를 다시 대조하도록 한다. 하나라도 달라졌거나 lease/transition marker가 생기면 해당 설치 효과만 중단하고 현재 원장부터 재조정한다.
- 동일 requestId의 설치 효과는 한 번만 수행한다. 결과 전달 실패는 PC 설치를 재실행하지 않고 기존 terminal receipt 전달만 복구한다.
- **완료 증거:** 원본 request/manifest SHA, 단회 Claim, 백업/복구 기록, 설치 결과 영수증 및 Guardian 회전 후 HEALTHY 상태.

### 3. 설치 결과를 파일 단위로 readback 한다

- 설치된 19개 파일의 SHA-256을 승인된 목표와 각각 비교한다. 19/19 일치가 설치 완료 기준이다.
- 기존 18개가 불필요하게 바뀌지 않았는지, 변경 대상 1개가 목표 hash로 바뀌었는지 확인한다.
- Watchdog HEALTHY, Controller/Maintenance runtime pin 및 receipt ACL 불변, 활성 transition marker 없음, 설치 lease 종료/정상 archive를 함께 대조한다.
- **완료 증거:** PC 설치 원장의 세부 JSON/TXT와 파일별 SHA readback. GitHub 공개 SUMMARY만으로 설치 상세 검증을 대체하지 않는다.

### 4. 실제 2-slot 연구를 단회 검증한다

- 기존 독립 연구 실행 계약과 이미 저장된 동일 source/input을 사용한다. 공급자 재호출, 새 데이터 다운로드, DB/D1 write, 게시 효과는 시험에서 제외한다.
- 단독 기준 실행 1건을 확보한 다음, 서로 다른 고유 requestId를 가진 연구 2건을 동시에 한 번 접수한다. 동일 requestId 중복 접수는 시험하지 않는다.
- 실제 동적 admission이 가용 메모리에 따라 2개를 허용했는지, 실제 자식 PID 2개가 겹쳐 실행됐는지 확인한다. 실행 전·중·후 가용 RAM과 각 자식 RSS/Private Commit, 시작·종료 시각을 기록한다.
- 단독/동시 결과의 처리 개수, 산출값, 결측·상태, 결과 해시를 대조한다. 결과 본문 및 기존 JSON/TXT 전달 파일까지 회수한다.
- **완료 증거:** 두 실행의 requestId·actualExecutionSha·PID/시각·결과 해시·처리 개수·소요시간·메모리 계측 및 일반챗 결과 회수 링크.

## 중단·복구 기준

- OOM, paging 급증, 예약 Core/다른 업무의 신규 장애, 결과 불일치 또는 결과 회수 실패가 나타나면 신규 시험 접수를 중단한다. 이미 실행 중인 타 업무를 강제 종료하지 않는다.
- 설치 hash/CAS drift는 추정값으로 덮지 않는다. 원본 request·lease·journal을 확인하고 기존 백업/rollback 계약만 사용한다.
- 설치 전환 실패 시 변경 대상은 기존 19개 번들 갱신 범위에 한정한다. DB·D1·Writer 데이터·Core 버전·공급자 입력을 복구 시험 대상으로 끌어들이지 않는다.
- 실제 관측값과 이전 성공 영수증을 구분하고 UNKNOWN을 PASS로 바꾸지 않는다.

## 이번 작업에서 제외할 항목

- `maxHeavyJobs=1` 및 공통 heavy lease 변경
- DB/파일/설치 lease, SQLite/D1 보호, API quota/호출 제한 변경
- Theme 384/1536MiB, R6 1536MiB, 기타 전용 검사 128/160/384MiB 힙 제한 일괄 수정
- 전체 스케줄러 재개발, Runner/Workflow/예약 추가, 다른 업무의 병렬화
- 이미 PASS인 PR CI, #6147, #6159의 동일 조회·동일 실행 반복
- 새로운 공급자 다운로드, DB 쓰기, 점수 계산·게시, 공개 API/UI 변경
- 추가 Owner 재승인 또는 사용자에게 일반 수동 실행을 기본 선행조건으로 요구하는 절차

## 현재 완료점 / 다음 실행

- 완료: 코드 Main 병합, 관련 CI 4개, #6159 실제 19개 Preimage 및 18/1 차이 확인.
- 미완료: 정확한 설치 명세 및 지원되는 실제 `--apply` 경로, Watchdog 19→19 운영 반영/readback, 실PC 2-slot 연구 결과 회수.
- 다음 첫 행동: #6159의 19개/32개 해시 증거를 최신 Main의 관련 32개 파일과 대조하고, 기존 설치 계약으로 정확한 갱신 Manifest 및 실제 적용 경로를 확정한다. Preimage/Claim이 달라진 경우에만 해당 범위의 관측·조정을 추가한다.

이 문서는 계획 정본이다. 이 브랜치의 계획 기록과 실제 소스/운영 변경, PC 설치, 연구 결과 검증을 서로 다른 완료 상태로 보고한다.


## 실제 운영 요청 결과 및 source pin 정정 — 2026-12-06/07

### 기존 요청 #6175 결과

- requestId `61280000-0000-4000-8000-202612060002`는 terminal `BLOCKED / WATCHDOG_REFRESH_ISOLATED_SOURCE_INVALID`로 종결됐다.
- Issue envelope와 manifest digest는 정정 후 정상 검증됐다. PC Receiver는 `REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED`까지 통과했지만, 설치 전 32개 source 파일 대조에서 2개 mismatch로 중단했다.
- 19→19 설치 효과, Guardian 회전, 운영 번들 교체는 실행되지 않았다. 이 requestId는 terminal 이력으로 보존하며 재사용하지 않는다.

### 32개 source SHA 재대조

고정 source `3fba859d360d46610337cd93a993d907a0e9d7ee`의 실제 파일 바이트를 GitHub source ref에서 다시 읽어 UTF-8 SHA-256을 계산했다. 32개 중 30개 일치, 아래 2개만 승인 `files` map과 불일치했다. 두 파일의 Main/source ref 내용은 동일하다.

| 파일 | 기존 manifest pin | 실제 source SHA-256 |
|---|---|---|
| `tools/independent-writer/writer-install-preimage-readonly.mjs` | `6f5a9c0d3cc35f0b862f53fdac879d9b28fd35e164d4f012a784490764953b3d` | `a73e94f63ca6ee05679b7a32ff561b22bc26960f5944a8b89736a5cfbef09852` |
| `tools/independent-writer/preimage-manifest-contract.mjs` | `f888b1c24e8ccaf7df36ba6bbefe8d55f56ba6a9580cbdd4cae81b8bf843abff` | `e10ae8063a01aecc98199ad8bf0bd2d8ceabf76994f51575dbfb9358c0395dde` |

### 재개 요청 #6199

- 기존 19개 installed preimage, 19개 범위, source SHA, Runner, ACL 및 runtime pins는 그대로 유지했다. 승인 manifest의 `files` map에서 위 두 source SHA만 실제 값으로 정정했다.
- 새 one-shot approval: `approvals/independent-cas-activations/61280000-0000-4000-8000-202612070001.json`
- 새 manifest SHA-256: `acd4f89000f218fc9beff6553afa13c8c4af5f7c837dee6654448e878b769f77`
- 새 issue: [#6199](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6199), requestId `61280000-0000-4000-8000-202612070001`.
- PC Receiver는 2026-12-06 15:10:03 UTC에 `REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED`를 게시했다. 이는 설치 준비/Claim 검증이며 설치 완료 증거가 아니다.

### 현재 다음 작업

1. 동일 #6199의 terminal result 및 JSON/TXT 회수
2. 성공 시 19개 파일별 installed hash, runtime pin, ACL, Guardian/Watchdog 상태, lease/journal 사후검증
3. 설치 완료가 입증된 경우에만 동일 저장 입력의 실PC 2-slot 연구 시험 진행
4. 단독/동시 결과 동등성·PID 중첩·메모리 계측·JSON/TXT 회수

중복 요청 생성, source 검증 약화, 실제 source를 manifest에 맞춘 덮어쓰기, 19개 범위 확대는 금지한다.


## 2026-12-07 재개 상태 — #6199 UNKNOWN 원장 대조 및 재관측

### #6199의 실제 read-only 관측

- #6199 requestId `61280000-0000-4000-8000-202612070001`은 terminal `UNKNOWN / WATCHDOG_REFRESH_INSTALL_OUTCOME_UNKNOWN`이다. 저장된 JSON/TXT는 결과 전달 `VERIFIED`이나 설치 성공 영수증이 아니다.
- PC-04 고정 read-only probe [#6237](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6237), Run `47673296863`, 2026-12-06 16:29:50 UTC의 결과:
  - 정확한 maintenance ledger 읽기, terminal UNKNOWN, 생성→완료 약 54초.
  - 해당 requestId의 install journal ABSENT.
  - controller-install lease owner ABSENT, recovery marker ABSENT.
  - Receiver LISTENING.
  - `installSuccessProven=false`, `automaticRetryAllowed=false`, operationalWrites 0.
- 이 결과는 #6199의 설치 성공을 부정하며, 동시에 PC의 19개 설치 파일이 모두 기존 preimage 그대로라고 증명하지는 않는다. 파일별 현재 해시를 별도로 읽어야 한다.
- 상세 JSON/TXT: [JSON](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/pc-process-inventory-47673296863-1-operating.json) / [TXT](https://github.com/ansqhd5774-Choi/zgmini-pc-control/blob/main/results/pc-process-inventory-47673296863-1-operating.txt).

### 실행 경로 개선의 현재 상태

- [PR #6231](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6231) 병합: 기존 Maintenance ledger에 apply child STARTING/SPAWNED(PID·시각)/EXITED(exit code·시각)/SPAWN_FAILED를 연결하고 Receiver 재시작 시 같은 child의 PID와 Windows process start time을 대조한다. 과거 #6199의 누락된 PID/exit 기록을 소급 복구하지 않는다.
- [PR #6234](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6234) 병합: installer의 실제 초기 RUNNING journal `{requestId,status:"RUNNING",stage:"CLAIMED"}` 형식을 허용하고 terminal journal 검증은 엄격하게 유지한다.
- 이 개선은 향후 요청의 실행 증거 판별을 보완한다. #6199를 성공으로 바꾸거나 재실행을 허용하지 않는다.

### 최신 source 비교

- 현재 Main HEAD 관측: `e44d344283c0493ba703c43e4ca0c94a2ca59ffc`.
- 기존 승인 target `3fba859d360d46610337cd93a993d907a0e9d7ee` 이후 Main은 68커밋 전진했다.
- 기존 manifest의 32개 source 경로 중 Main에서 후속 변경된 경로는 2개다: `tools/independent-writer/writer-install-preimage-readonly.mjs`, `tools/independent-writer/preimage-manifest-contract.mjs`.
- 승인 target/source pin을 최신 Main으로 자동 이동하거나 32개 검사 조건을 완화하지 않는다. 새 target이 필요하면 바뀐 파일의 실제 바이트·SHA와 정확한 범위를 다시 묶어 별도 검증한다.

### 현재 재관측 요청

- [#6247](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6247): `current-bundle-refresh-preimage-readonly`
- requestId `61280000-0000-4000-8000-202612070005`, Workflow run `47674768654`.
- 2026-12-07 확인 시 `refresh-preimage-readonly` job은 IN_PROGRESS. 완료 결과나 실제 Runner identity는 아직 확인되지 않았다.
- 해당 결과가 PC-04에서 수행됐고 19개 설치 파일·manifest·ACL·runtime pin이 유효하게 회수됐을 때만 #6199 이후의 현행 preimage로 인정한다. 다른 PC 결과는 PC-04의 설치 preimage 증거로 사용하지 않는다.
- 이 요청은 read-only이며 설치·적용·재시도 권한이 없다.

### 다음 실행 순서

1. #6247의 동일 Run 결과를 회수하고 실제 Runner가 PC-04인지 확인한다. 완료된 조회를 재실행하지 않는다.
2. 19개 현행 preimage 및 32개 source map, ACL, Controller/Maintenance pin을 기존 #6159·승인 target과 대조한다. 불일치 파일만 원인과 바이트 기준을 확인한다.
3. #6199를 replay하지 않는다. 새 설치가 정당화되는 경우에만 정확한 현행 preimage·target SHA·고유 requestId를 결합한 새 one-shot 명세를 준비하고 기존 CAS/backup/rollback/Guardian 보호 경로를 사용한다.
4. 실제 19/19 파일별 readback과 HEALTHY 사후 상태가 확인된 뒤에만 단독 1건 → 고유 requestId 2건 동시 시험으로 진행한다.



## 2026-12-07 최종 운영 상태 갱신 — 설치/readback 완료, 2-slot만 미완료

이 섹션은 앞선 계획 및 당시의 미완료 기록을 현재 시점에서 정정한다. 과거 UNKNOWN/BLOCKED 요청 이력은 보존하며 별도 성공 요청의 증거로 덮지 않는다.

### 1. 19→19 설치 수용은 별도 단회 요청으로 이미 완료

- [#6218](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6218), requestId `61280000-0000-4000-8000-202612070004`:
  - terminal `SUCCEEDED / INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED`
  - `LAST_PASS=HEALTHY_AFTER_RELEASE`, `FIRST_FAIL=NONE`, `PROTECTED_STATE_UNCHANGED=true`
  - 승인 source `3b6b56506282165f0b532c0e3b7bf24ca83364a7`, approval SHA-256 `93791bef98f6e8e971f9fec51fe0ab2ca1f5e1c954be52c949ec067aa70095bf`
- [#6223](https://github.com/ansqhd5774-Choi/zgmini-pc-control), Run `47670980316`: 설치 19개 모듈 SHA가 승인 target과 19/19 MATCH, mismatch 0.
- [#6224](https://github.com/ansqhd5774-Choi/zgmini-pc-control): Watchdog/Startup/19개 bundle/receipt ACL readback 일치, active marker 0, controller-install lease 및 recovery marker ABSENT.
- [#6225](https://github.com/ansqhd5774-Choi/zgmini-pc-control): Receiver LISTENING/fresh, Maintenance/Automation/Runtime HEALTHY, install lock 및 recovery 요구 없음.
- 따라서 이 문서 상단의 설치 대기 단계와 #6199 재시도 가능성을 암시하는 문장은 과거 시점 기록이다. 현재 설치 효과는 #6218로 완료됐으며 #6199는 별도 UNKNOWN 이력으로 유지한다.

### 2. 최신 Main/PC-04 현행 파일 교차확인

- PC-04 전용 current-bundle read-only route를 [PR #6249](https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/6249)로 추가해 Main에 병합했다. Main SHA `69daa859c79e39f17e942da8934886c90106b78e`.
- [#6262](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6262), requestId `61280000-0000-4000-8000-202612070006`, Run `47675608066`은 실제 Runner `zgmini-pc-04`에서 `PASS`.
- 현행 PC-04 설치 파일 19개와 #6262의 동일 Main source file hashes를 직접 대조한 결과 **19/19 MATCH, mismatch 0**. 승인 기준 preimage 대비 16개 동일, 3개 변경이며 변경된 3개 모두 현재 Main target hash와 일치한다.
- Maintenance preimage `VERIFIED`, active markers 0, 신규 모듈 0, ACL writes 0. Controller/Maintenance runtime pins도 현재 PC 관측값으로 보존했다.
- #6262는 read-only이며 `installationAuthorized=false`. 이미 완료된 #6218 설치를 반복하지 않는다.

### 3. 고정 입력 결과 동등성은 PASS, 실제 동시 실행은 미입증

- baseline [#6236](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6236), A [#6240](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6240), B [#6241](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/6241)은 모두 source `ea976ff401785aa0e9e98c5b0d5787fb54b058ee`, 같은 `compareStoredEtfMarketCandidates` 함수, 같은 paid ETF archive read-only 입력 및 `throughDate=2026-12-02`를 사용했다.
- 세 private result의 Nasdaq/Dow/Russell 각 250 points 및 각 point의 A~E 5개 수치가 전체 일치했다. 결과 데이터 동등성 PASS.
- 실제 겹침은 없다. A 완료 `16:34:03Z`, B RUNNING `16:34:16Z`; B는 최초 poll에서 `RESEARCH_RESOURCE_WAIT`였다. #6242 process snapshot은 PID와 연구 request identity 연결이 없으므로 child PID 증거로 승격하지 않는다.
- 기존 read-only host inventory:
  - [#6243](https://github.com/ansqhd5774-Choi/zgmini-pc-control), Runner PC-06: total `24,314MiB`, free `5,169MiB`.
  - [#6245](https://github.com/ansqhd5774-Choi/zgmini-pc-control), Runner PC-03: total `24,314MiB`, free `5,332MiB`.
- 기존 실행기 예산 공식 `min(2, floor(max(0, freeMiB - 1024) / 2560))`에서 2-slot admission에 필요한 실제 가용 RAM은 `6,144MiB` 이상이다. 위 두 관측은 모두 capacity 1이다.
- 새 read-only inventory [#6267](https://github.com/ansqhd5774-Choi/zgmini-pc-control)은 Run `47675607978`에서 relevant jobs SKIPPED로 종료됐고, host result JSON/TXT가 없다. 새 메모리 수치로 해석하지 않으며 같은 요청을 재발행하지 않는다.

### 현재 유일한 미완료 조건

같은 실제 실행 호스트에서 free RAM `>= 6,144MiB`가 read-only로 입증된 이후에만, 고유 requestId 2건을 기존 독립 연구 경로로 동시에 한 번 접수한다. 두 연구 child의 PID·시작/종료 시각을 request lifecycle과 연결하고 실행 구간 중첩, 전·중·후 가용 RAM 및 각 child RSS/Private Commit, 단독 대비 결과 해시/값 동등성을 확인한다. 공급자 호출·다운로드·DB/D1 쓰기·게시, 메모리 threshold 완화, 타 업무/프로세스 강제 종료는 금지한다.

#6128은 실제 2-child overlap 증거만 남아 OPEN이다. 동일 #6236/#6240/#6241 재실행은 하지 않는다.

## 최종 승인 범위 및 종결 — 2026-12-07

사용자 승인에 따라 실제 2-child overlap을 필수 완료조건에서 제외한다. 기존 동적 0/1/2 슬롯과 6144MiB 2-slot 기준은 변경하지 않는다. #6267 실제 Run 47676083093 PASS, total 24314MiB/free 5612MiB, capacity 1, 부족 532MiB. 이전 SKIPPED Run 연결은 오류였다. #6218 설치, #6223 및 #6262 19/19 readback, #6224/#6225 HEALTHY, #6236/#6240/#6241 결과 동등성 PASS를 최종 수용한다. 실제 동시 child overlap은 미입증이며 PASS로 표시하지 않는다. 강제 병렬 시험, 메모리 확보를 위한 타 업무 종료, 임계치 완화, 재설치 및 추가 예약은 하지 않는다. 변경된 승인 범위의 필수 작업은 완료이며 #6128 종결한다. 이 최종 결정은 앞선 미완료/재개 계획을 대체한다.
